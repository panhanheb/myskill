import {
  isAllowedSkillFile,
  isScriptFile,
  parseChangelog,
  parseRegistryIndex,
  safeRelativePathProblem,
  skillFromFrontmatter,
  validateSkillMd,
  type RegistrySkill,
  type SkillFile,
  type ValidationIssue,
} from '../../shared/core/index'
import type { GitHubClient, TreeEntry } from './github'

/**
 * A point-in-time view of the skills repository. Built from GitHub (or a
 * local checkout in development) and cached; every public page is served
 * from it, so GitHub is contacted at most once per cache period.
 */
export interface Snapshot {
  source: 'github' | 'local'
  repository: string
  branch: string
  /** Commit the snapshot was built from ("local" for the local source). */
  commit: string
  /** registry/skills.json's sourceCommit, if any. */
  indexCommit: string | null
  fetchedAt: number
  skills: RegistrySkill[]
  /** Skill names found in the repo but not yet in registry/skills.json. */
  unindexed: string[]
  /** Skills whose SKILL.md fails validation (shown to admins only). */
  invalid: { name: string; errors: ValidationIssue[] }[]
  warnings: string[]
  /** Paths of every file under skills/, for admin removal. */
  files: string[]
}

const SKILL_MD = /^skills\/([^/]+)\/SKILL\.md$/
/** Upper bound on SKILL.md files fetched per refresh for skills not in the index yet. */
const MAX_LIVE_PARSE = 40

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length)
  let i = 0
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const n = i++
      out[n] = await fn(items[n]!)
    }
  }))
  return out
}

function filesFromTree(entries: TreeEntry[], skillPath: string): SkillFile[] {
  const prefix = `${skillPath}/`
  return entries
    .filter(e => e.type === 'blob' && e.path.startsWith(prefix))
    .map(e => ({ path: e.path.slice(prefix.length), size: e.size ?? 0, sha256: '' }))
    .filter(f => !f.path.split('/').some(seg => seg.startsWith('.')))
    .filter(f => !safeRelativePathProblem(f.path) && isAllowedSkillFile(f.path))
    .sort((a, b) => a.path.localeCompare(b.path))
}

/**
 * Builds a snapshot from GitHub:
 *  1. head commit of the branch (conditional request: free when unchanged);
 *  2. registry/skills.json at that commit (raw, not rate limited);
 *  3. the git tree, to detect skills that were added or changed after the
 *     index was last built. Those SKILL.md files are parsed live, so a new
 *     skill appears on the site as soon as it is pushed.
 */
export async function loadGitHubSnapshot(client: GitHubClient, branch: string, previous?: Snapshot | null): Promise<Snapshot> {
  const commit = await client.headCommit(branch)
  if (previous && previous.source === 'github' && previous.commit === commit && previous.repository === client.repo) {
    return { ...previous, fetchedAt: Date.now() }
  }

  const warnings: string[] = []
  const invalid: Snapshot['invalid'] = []

  let indexed = new Map<string, RegistrySkill>()
  let indexCommit: string | null = null
  try {
    const text = await client.raw(commit, 'registry/skills.json')
    if (text) {
      const { index, problems } = parseRegistryIndex(JSON.parse(text))
      indexed = new Map(index.skills.map(s => [s.name, s]))
      indexCommit = index.sourceCommit
      warnings.push(...problems.map(p => `registry/skills.json: ${p}`))
    } else {
      warnings.push('registry/skills.json is missing; skills are read from SKILL.md files directly.')
    }
  } catch (error) {
    warnings.push(`registry/skills.json could not be read: ${(error as Error).message}`)
  }

  let entries: TreeEntry[] | null = null
  try {
    const tree = await client.tree(commit)
    entries = tree.entries
    if (tree.truncated) warnings.push('The repository tree is truncated; some skills may be missing.')
  } catch (error) {
    if (!indexed.size) throw error
    warnings.push(`Could not list the repository (${(error as Error).message}); showing indexed skills only.`)
  }

  if (!entries) {
    return {
      source: 'github', repository: client.repo, branch, commit, indexCommit, fetchedAt: Date.now(),
      skills: [...indexed.values()], unindexed: [], invalid, warnings, files: [],
    }
  }

  const skillMds = entries.filter(e => e.type === 'blob' && SKILL_MD.test(e.path))
  const fresh: { name: string; entry: TreeEntry }[] = []
  const skills: RegistrySkill[] = []
  for (const entry of skillMds) {
    const name = SKILL_MD.exec(entry.path)![1]!
    const known = indexed.get(name)
    if (known && known.skillMdBlobSha === entry.sha) skills.push(known)
    else fresh.push({ name, entry })
  }

  if (fresh.length > MAX_LIVE_PARSE) warnings.push(`${fresh.length - MAX_LIVE_PARSE} new skills will appear after the next registry build.`)
  const parsed = await mapLimit(fresh.slice(0, MAX_LIVE_PARSE), 4, async ({ name, entry }) => {
    const source = await client.raw(commit, entry.path)
    if (source === null) return null
    const result = validateSkillMd(source, { dirName: name })
    if (!result.valid || !result.frontmatter) {
      invalid.push({ name, errors: result.errors })
      // Keep serving the last good indexed version rather than dropping the skill.
      return indexed.get(name) ?? null
    }
    const files = filesFromTree(entries!, `skills/${name}`)
    const changelog = files.some(f => f.path === 'CHANGELOG.md') ? parseChangelog(await client.raw(commit, `skills/${name}/CHANGELOG.md`)) : []
    return skillFromFrontmatter(result.frontmatter, {
      files,
      skillMdBlobSha: entry.sha,
      updatedAt: indexed.get(name)?.updatedAt,
      changelog,
      hasReadme: files.some(f => f.path === 'README.md'),
      hasScripts: files.some(f => isScriptFile(f.path)),
    })
  })
  const unindexed: string[] = []
  for (const skill of parsed) {
    if (!skill) continue
    skills.push(skill)
    if (indexed.get(skill.name)?.skillMdBlobSha !== skill.skillMdBlobSha) unindexed.push(skill.name)
  }

  return {
    source: 'github',
    repository: client.repo,
    branch,
    commit,
    indexCommit,
    fetchedAt: Date.now(),
    skills: skills.sort((a, b) => a.name.localeCompare(b.name)),
    unindexed,
    invalid,
    warnings,
    files: entries.filter(e => e.type === 'blob' && e.path.startsWith('skills/')).map(e => e.path),
  }
}
