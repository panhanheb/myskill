import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Context } from '../context'
import { parseRegistryIndex, skillNameProblem, type RegistryIndex, type RegistrySkill } from '../core'
import { CliError, NotFoundError } from '../errors'
import { debug, ui } from '../ui'
import { cacheDir } from './config'
import { fetchJson, rawUrl } from './github'

const CACHE_TTL_MS = 5 * 60 * 1000
const REGISTRY_PATH = 'registry/skills.json'

interface CachedRegistry {
  fetchedAt: number
  index: unknown
}

function cacheFile(ctx: Context) {
  return join(cacheDir(ctx), `registry-${ctx.repo.replace('/', '__')}-${ctx.ref.replace(/[^A-Za-z0-9._-]/g, '_')}.json`)
}

/**
 * Loads registry/skills.json from the skills repository on GitHub. Cached for
 * five minutes; if GitHub is unreachable, a stale cache is used with a warning.
 */
export async function loadRegistry(ctx: Context, opts: { refresh?: boolean } = {}): Promise<RegistryIndex> {
  const file = cacheFile(ctx)
  let cached: CachedRegistry | null = null
  try {
    cached = JSON.parse(await readFile(file, 'utf8')) as CachedRegistry
  } catch { /* no cache yet */ }

  const parse = (raw: unknown) => {
    const { index, problems } = parseRegistryIndex(raw)
    for (const p of problems) debug(ctx, `registry: ${p}`)
    return index
  }

  if (cached && !opts.refresh && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    try {
      return parse(cached.index)
    } catch { /* corrupt cache: refetch */ }
  }

  try {
    const raw = await fetchJson(ctx, rawUrl(ctx, ctx.ref, REGISTRY_PATH))
    const index = parse(raw)
    if (index.repository.toLowerCase() !== ctx.repo.toLowerCase()) {
      debug(ctx, `registry says repository ${index.repository}, using ${ctx.repo} for downloads`)
    }
    await mkdir(cacheDir(ctx), { recursive: true })
    await writeFile(file, JSON.stringify({ fetchedAt: Date.now(), index: raw } satisfies CachedRegistry))
    return index
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw new CliError(
        `No registry found at ${ctx.repo}@${ctx.ref} (${REGISTRY_PATH}).`,
        'Check --repo/--ref, and that the repository is public.',
      )
    }
    if (cached) {
      ui.warn('Could not refresh the registry; using the cached copy.')
      return parse(cached.index)
    }
    throw error
  }
}

/** Git ref that the files listed in the index match exactly. */
export function downloadRef(index: RegistryIndex, ctx: Context): string {
  return index.sourceCommit ?? ctx.ref
}

/** Small edit distance for "did you mean" suggestions. */
function distance(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]!
    dp[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j]!
      dp[j] = Math.min(dp[j]! + 1, dp[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = tmp
    }
  }
  return dp[b.length]!
}

export function suggest(name: string, index: RegistryIndex): string[] {
  return index.skills
    .map(s => ({ s: s.name, d: s.name.includes(name) || name.includes(s.name) ? 0 : distance(name, s.name) }))
    .filter(x => x.d <= Math.max(3, Math.floor(name.length / 3)))
    .sort((a, b) => a.d - b.d)
    .slice(0, 3)
    .map(x => x.s)
}

export function requireSkillName(name: string): string {
  const problem = skillNameProblem(name)
  if (problem) throw new CliError(`"${name}" is not a valid skill name. ${problem}`)
  return name
}

export function findSkill(index: RegistryIndex, name: string): RegistrySkill {
  requireSkillName(name)
  const skill = index.skills.find(s => s.name === name)
  if (!skill) {
    const ideas = suggest(name, index)
    throw new CliError(
      `Skill "${name}" was not found in ${index.repository}.`,
      ideas.length ? `Did you mean: ${ideas.join(', ')}?` : 'Run `npx panha-skills search` to see all skills.',
    )
  }
  return skill
}
