/**
 * Nitro glue: the only server module that touches runtime config, storage and
 * the database binding. Everything it calls (github, snapshot, store, search)
 * is pure and unit-tested.
 */
import type { Database } from 'db0'
import type { H3Event } from 'h3'
import { getHeader, getRequestIP, setHeader } from 'h3'
import { useDatabase, useRuntimeConfig, useStorage } from 'nitropack/runtime'
import { toSummary, type SkillSummary } from '../../shared/core/index'
import { createGitHubClient, type GitHubClient, type KeyValueCache } from './github'
import { migrate } from './schema'
import { loadGitHubSnapshot, type Snapshot } from './snapshot'
import { favoriteCounts, installCounts, listFeatured } from './store'

// ---------- config ----------

export interface SkillsServerConfig {
  source: 'github' | 'local'
  localDir: string
  githubToken: string
  githubWriteToken: string
  webhookSecret: string
  adminLogins: string
  cacheTtl: number
  trustProxy: 'none' | 'cloudflare' | 'x-forwarded-for'
  devLogin: string
  repo: string
  branch: string
  siteUrl: string
  cliName: string
}

export function skillsConfig(): SkillsServerConfig {
  const c = useRuntimeConfig()
  const s = c.skills as Record<string, unknown>
  const p = c.public.skills as Record<string, unknown>
  return {
    source: s.source === 'local' ? 'local' : 'github',
    localDir: String(s.localDir ?? ''),
    githubToken: String(s.githubToken ?? ''),
    githubWriteToken: String(s.githubWriteToken ?? ''),
    webhookSecret: String(s.webhookSecret ?? ''),
    adminLogins: String(s.adminLogins ?? ''),
    cacheTtl: Math.max(5, Number(s.cacheTtl) || 600),
    trustProxy: (['cloudflare', 'x-forwarded-for'].includes(String(s.trustProxy)) ? s.trustProxy : 'none') as SkillsServerConfig['trustProxy'],
    devLogin: String(s.devLogin ?? ''),
    repo: String(p.repo),
    branch: String(p.branch || 'main'),
    siteUrl: String(p.siteUrl || ''),
    cliName: String(p.cliName || 'panha-skills'),
  }
}

// ---------- database ----------

let dbReady: Promise<Database> | null = null

/** The registry database, migrated on first use in each server instance. */
export function getDb(): Promise<Database> {
  if (dbReady) return dbReady
  const ready = (async () => {
    const db = useDatabase('skills')
    await migrate(db)
    return db
  })().catch((error) => {
    dbReady = null // retry on the next request
    throw error
  })
  dbReady = ready
  return ready
}

/** For read paths that should keep working (without stats) if the database is down. */
export async function tryDb(): Promise<Database | null> {
  try {
    return await getDb()
  } catch (error) {
    console.warn('[skills] database unavailable:', (error as Error).message)
    return null
  }
}

// ---------- GitHub + snapshot cache ----------

/** Small LRU used for ETags and immutable raw files, so memory stays bounded. */
function lru(max = 500): KeyValueCache {
  const map = new Map<string, unknown>()
  return {
    async get<T>(key: string) {
      if (!map.has(key)) return null
      const v = map.get(key)
      map.delete(key)
      map.set(key, v)
      return v as T
    },
    async set<T>(key: string, value: T) {
      map.delete(key)
      map.set(key, value)
      if (map.size > max) map.delete(map.keys().next().value!)
    },
  }
}

const githubCache = lru()

export function githubClient(write = false): GitHubClient {
  const cfg = skillsConfig()
  return createGitHubClient({
    repo: cfg.repo,
    token: write ? cfg.githubWriteToken : cfg.githubToken || undefined,
    cache: githubCache,
    userAgent: `nhebpanha-skills-registry (+${cfg.siteUrl})`,
  })
}

const SNAPSHOT_KEY = 'skills:snapshot'
let memory: Snapshot | null = null
let inflight: Promise<Snapshot> | null = null
let lastError: { message: string; at: number } | null = null

async function loadFresh(previous: Snapshot | null): Promise<Snapshot> {
  const cfg = skillsConfig()
  if (cfg.source === 'local') {
    const { loadLocalSnapshot } = await import('./snapshot-local')
    return loadLocalSnapshot(cfg.localDir || '.', cfg.repo, cfg.branch)
  }
  return loadGitHubSnapshot(githubClient(), cfg.branch, previous)
}

/** Rebuilds the snapshot now. Concurrent callers share one refresh. */
export function refreshSnapshot(force = false): Promise<Snapshot> {
  inflight ??= (async () => {
    try {
      const snapshot = await loadFresh(force ? null : memory)
      memory = snapshot
      lastError = null
      await useStorage().setItem(SNAPSHOT_KEY, snapshot).catch(() => {})
      return snapshot
    } catch (error) {
      lastError = { message: (error as Error).message, at: Date.now() }
      throw error
    } finally {
      inflight = null
    }
  })()
  return inflight
}

/**
 * Current snapshot with stale-while-revalidate: a stale snapshot is returned
 * immediately while a refresh runs in the background. If GitHub is down or
 * rate-limited, the last good snapshot keeps being served.
 */
export async function getSnapshot(event?: H3Event): Promise<Snapshot> {
  if (!memory) memory = await useStorage().getItem<Snapshot>(SNAPSHOT_KEY).catch(() => null)
  const ttl = skillsConfig().cacheTtl * 1000
  if (memory && Date.now() - memory.fetchedAt < ttl) return memory
  if (memory) {
    const pending = refreshSnapshot().catch(error => console.warn('[skills] refresh failed, serving stale data:', (error as Error).message))
    event?.waitUntil?.(pending)
    return memory
  }
  return refreshSnapshot()
}

export async function invalidateSnapshot(): Promise<Snapshot> {
  await useStorage().removeItem(SNAPSHOT_KEY).catch(() => {})
  return refreshSnapshot(true)
}

export function snapshotHealth() {
  return { lastError, rateLimit: githubClient().rateLimit(), cachedAt: memory?.fetchedAt ?? null }
}

// ---------- catalog (snapshot + stats) ----------

interface Stats {
  at: number
  installs: Map<string, number>
  favorites: Map<string, number>
  featured: string[]
}
let stats: Stats | null = null

export function invalidateStats() {
  stats = null
}

async function getStats(): Promise<Stats> {
  if (stats && Date.now() - stats.at < 60_000) return stats
  const db = await tryDb()
  if (!db) return { at: Date.now(), installs: new Map(), favorites: new Map(), featured: [] }
  try {
    const [installs, favorites, featured] = await Promise.all([installCounts(db), favoriteCounts(db), listFeatured(db)])
    stats = { at: Date.now(), installs, favorites, featured }
  } catch (error) {
    console.warn('[skills] could not load stats:', (error as Error).message)
    stats = { at: Date.now(), installs: new Map(), favorites: new Map(), featured: [] }
  }
  return stats
}

export interface Catalog {
  snapshot: Snapshot
  summaries: SkillSummary[]
  featured: string[]
}

export async function getCatalog(event?: H3Event): Promise<Catalog> {
  const [snapshot, s] = await Promise.all([getSnapshot(event), getStats()])
  const unindexed = new Set(snapshot.unindexed)
  const summaries = snapshot.skills.map(skill => toSummary(skill, {
    stats: { installs: s.installs.get(skill.name) ?? 0, favorites: s.favorites.get(skill.name) ?? 0 },
    featured: s.featured.includes(skill.name),
    indexed: !unindexed.has(skill.name),
  }))
  return { snapshot, summaries, featured: s.featured.filter(name => summaries.some(x => x.name === name)) }
}

// ---------- HTTP helpers ----------

/** Client IP for rate limiting. Proxy headers are trusted only when configured. */
export function clientIp(event: H3Event): string {
  const mode = skillsConfig().trustProxy
  if (mode === 'cloudflare') return getHeader(event, 'cf-connecting-ip') || getRequestIP(event) || 'unknown'
  return getRequestIP(event, { xForwardedFor: mode === 'x-forwarded-for' }) || 'unknown'
}

/** CDN-friendly caching for public, non-personal responses. */
export function cachePublic(event: H3Event, maxAge = 60, sMaxAge = 300) {
  setHeader(event, 'cache-control', `public, max-age=${maxAge}, s-maxage=${sMaxAge}, stale-while-revalidate=${sMaxAge * 2}`)
}
