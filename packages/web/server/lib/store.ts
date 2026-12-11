import type { Database } from 'db0'
import { sha256Hex } from '../../shared/core/index'
import type { InstallScope } from '../../shared/core/index'

/**
 * Data access. Every function takes the database, so the same code runs on
 * node:sqlite, D1 and libsql, and tests can use an in-memory database.
 */

const now = () => new Date().toISOString()

export interface UserRow {
  id: number
  github_id: number
  login: string
  name: string | null
  avatar_url: string | null
}

export async function upsertUser(db: Database, u: { githubId: number; login: string; name?: string | null; avatarUrl?: string | null }): Promise<UserRow> {
  const t = now()
  await db.prepare(
    `INSERT INTO skills_users (github_id, login, name, avatar_url, created_at, last_login_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (github_id) DO UPDATE SET login = excluded.login, name = excluded.name, avatar_url = excluded.avatar_url, last_login_at = excluded.last_login_at`,
  ).run(u.githubId, u.login, u.name ?? null, u.avatarUrl ?? null, t, t)
  return (await db.prepare(`SELECT id, github_id, login, name, avatar_url FROM skills_users WHERE github_id = ?`).get(u.githubId)) as UserRow
}

export async function getUser(db: Database, id: number): Promise<UserRow | null> {
  return ((await db.prepare(`SELECT id, github_id, login, name, avatar_url FROM skills_users WHERE id = ?`).get(id)) as UserRow | undefined) ?? null
}

// Favorites

export async function listFavorites(db: Database, userId: number): Promise<{ skill: string; created_at: string }[]> {
  return (await db.prepare(`SELECT skill, created_at FROM skills_favorites WHERE user_id = ? ORDER BY created_at DESC`).all(userId)) as { skill: string; created_at: string }[]
}

export async function addFavorite(db: Database, userId: number, skill: string): Promise<void> {
  await db.prepare(`INSERT OR IGNORE INTO skills_favorites (user_id, skill, created_at) VALUES (?, ?, ?)`).run(userId, skill, now())
}

export async function removeFavorite(db: Database, userId: number, skill: string): Promise<void> {
  await db.prepare(`DELETE FROM skills_favorites WHERE user_id = ? AND skill = ?`).run(userId, skill)
}

// Installs synced from the CLI

export interface InstallRow {
  skill: string
  agent: string
  scope: InstallScope
  version: string | null
  installed_at: string
  updated_at: string
}

export async function listInstalls(db: Database, userId: number): Promise<InstallRow[]> {
  return (await db.prepare(`SELECT skill, agent, scope, version, installed_at, updated_at FROM skills_installs WHERE user_id = ? ORDER BY updated_at DESC`).all(userId)) as InstallRow[]
}

export async function upsertInstall(db: Database, userId: number, i: { skill: string; agent: string; scope: InstallScope; version?: string | null }): Promise<void> {
  const t = now()
  await db.prepare(
    `INSERT INTO skills_installs (user_id, skill, agent, scope, version, installed_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (user_id, skill, agent, scope) DO UPDATE SET version = excluded.version, updated_at = excluded.updated_at`,
  ).run(userId, i.skill, i.agent, i.scope, i.version ?? null, t, t)
}

export async function removeInstall(db: Database, userId: number, i: { skill: string; agent?: string; scope?: InstallScope }): Promise<void> {
  if (i.agent && i.scope) {
    await db.prepare(`DELETE FROM skills_installs WHERE user_id = ? AND skill = ? AND agent = ? AND scope = ?`).run(userId, i.skill, i.agent, i.scope)
  } else {
    await db.prepare(`DELETE FROM skills_installs WHERE user_id = ? AND skill = ?`).run(userId, i.skill)
  }
}

// API tokens for the CLI. Only a SHA-256 hash is stored; the token is shown once.

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

export function generateToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(40))
  // 62 does not divide 256 evenly; reject bytes >= 248 to avoid modulo bias.
  let out = ''
  for (const b of bytes) if (b < 248) out += ALPHABET[b % 62]
  while (out.length < 40) {
    const [b] = crypto.getRandomValues(new Uint8Array(1))
    if (b! < 248) out += ALPHABET[b! % 62]
  }
  return `psk_${out.slice(0, 40)}`
}

export interface TokenRow {
  id: number
  name: string
  prefix: string
  created_at: string
  last_used_at: string | null
}

export async function createToken(db: Database, userId: number, name: string): Promise<{ token: string; record: TokenRow }> {
  const token = generateToken()
  const t = now()
  await db.prepare(`INSERT INTO skills_api_tokens (user_id, name, token_hash, prefix, created_at) VALUES (?, ?, ?, ?, ?)`)
    .run(userId, name, await sha256Hex(token), token.slice(0, 8), t)
  const record = (await db.prepare(`SELECT id, name, prefix, created_at, last_used_at FROM skills_api_tokens WHERE user_id = ? ORDER BY id DESC LIMIT 1`).get(userId)) as TokenRow
  return { token, record }
}

export async function listTokens(db: Database, userId: number): Promise<TokenRow[]> {
  return (await db.prepare(`SELECT id, name, prefix, created_at, last_used_at FROM skills_api_tokens WHERE user_id = ? ORDER BY id DESC`).all(userId)) as TokenRow[]
}

export async function revokeToken(db: Database, userId: number, id: number): Promise<boolean> {
  const before = await listTokens(db, userId)
  await db.prepare(`DELETE FROM skills_api_tokens WHERE user_id = ? AND id = ?`).run(userId, id)
  return before.some(t => t.id === id)
}

export async function userForToken(db: Database, token: string): Promise<UserRow | null> {
  if (!/^psk_[A-Za-z0-9]{40}$/.test(token)) return null
  const hash = await sha256Hex(token)
  const row = (await db.prepare(
    `SELECT u.id, u.github_id, u.login, u.name, u.avatar_url, t.id AS token_id FROM skills_api_tokens t JOIN skills_users u ON u.id = t.user_id WHERE t.token_hash = ?`,
  ).get(hash)) as (UserRow & { token_id: number }) | undefined
  if (!row) return null
  await db.prepare(`UPDATE skills_api_tokens SET last_used_at = ? WHERE id = ?`).run(now(), row.token_id)
  const { token_id: _, ...user } = row
  return user
}

// Install counters (anonymous, from CLI telemetry)

export async function recordInstall(db: Database, skill: string, day = now().slice(0, 10)): Promise<void> {
  await db.prepare(
    `INSERT INTO skills_install_stats (skill, day, count) VALUES (?, ?, 1) ON CONFLICT (skill, day) DO UPDATE SET count = count + 1`,
  ).run(skill, day)
}

export async function installCounts(db: Database): Promise<Map<string, number>> {
  const rows = (await db.prepare(`SELECT skill, SUM(count) AS total FROM skills_install_stats GROUP BY skill`).all()) as { skill: string; total: number }[]
  return new Map(rows.map(r => [r.skill, Number(r.total)]))
}

export async function favoriteCounts(db: Database): Promise<Map<string, number>> {
  const rows = (await db.prepare(`SELECT skill, COUNT(*) AS total FROM skills_favorites GROUP BY skill`).all()) as { skill: string; total: number }[]
  return new Map(rows.map(r => [r.skill, Number(r.total)]))
}

export async function installTrend(db: Database, skill: string, days = 30): Promise<{ day: string; count: number }[]> {
  const since = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10)
  return (await db.prepare(`SELECT day, count FROM skills_install_stats WHERE skill = ? AND day >= ? ORDER BY day`).all(skill, since)) as { day: string; count: number }[]
}

// Categories and featured skills (admin)

export interface CategoryRow {
  slug: string
  title: string
  description: string
  icon: string
  position: number
}

export async function listCategories(db: Database): Promise<CategoryRow[]> {
  return (await db.prepare(`SELECT slug, title, description, icon, position FROM skills_categories ORDER BY position, title`).all()) as CategoryRow[]
}

export async function upsertCategory(db: Database, c: CategoryRow): Promise<void> {
  await db.prepare(
    `INSERT INTO skills_categories (slug, title, description, icon, position) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (slug) DO UPDATE SET title = excluded.title, description = excluded.description, icon = excluded.icon, position = excluded.position`,
  ).run(c.slug, c.title, c.description, c.icon, c.position)
}

export async function deleteCategory(db: Database, slug: string): Promise<void> {
  await db.prepare(`DELETE FROM skills_categories WHERE slug = ?`).run(slug)
}

export async function listFeatured(db: Database): Promise<string[]> {
  return ((await db.prepare(`SELECT skill FROM skills_featured ORDER BY position`).all()) as { skill: string }[]).map(r => r.skill)
}

export async function replaceFeatured(db: Database, skills: string[]): Promise<void> {
  await db.prepare(`DELETE FROM skills_featured`).run()
  for (const [i, skill] of skills.entries()) {
    await db.prepare(`INSERT INTO skills_featured (skill, position) VALUES (?, ?)`).run(skill, i)
  }
}

// Audit log

export interface AuditRow {
  id: number
  actor: string
  action: string
  target: string | null
  detail: string | null
  created_at: string
}

export async function audit(db: Database, actor: { id?: number; login: string }, action: string, target?: string, detail?: unknown): Promise<void> {
  await db.prepare(`INSERT INTO skills_audit_log (user_id, actor, action, target, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)`)
    .run(actor.id ?? null, actor.login, action, target ?? null, detail === undefined ? null : JSON.stringify(detail).slice(0, 4000), now())
}

export async function listAudit(db: Database, limit = 100): Promise<AuditRow[]> {
  return (await db.prepare(`SELECT id, actor, action, target, detail, created_at FROM skills_audit_log ORDER BY id DESC LIMIT ?`).all(limit)) as AuditRow[]
}
