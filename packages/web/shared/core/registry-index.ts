import { DEFAULT_CATEGORY, DEFAULT_VERSION, MAX_FILE_BYTES, MAX_SKILL_BYTES, MAX_SKILL_FILES } from './constants'
import { isAllowedSkillFile, isSafeRelativePath, isValidRef, isValidRepo, isValidSkillName, skillNameProblem } from './paths'
import { isValidSemver } from './semver'
import type {
  ChangelogEntry,
  InstallCommands,
  RegistryIndex,
  RegistrySkill,
  SkillFile,
  SkillFrontmatter,
  SkillStats,
  SkillSummary,
} from './types'

const ACRONYMS: Record<string, string> = { ai: 'AI', ui: 'UI', ux: 'UX', api: 'API', cpp: 'C++', css: 'CSS', cli: 'CLI', seo: 'SEO', sql: 'SQL', ml: 'ML' }

/** "cpp-ai-development" -> "C++ AI Development" */
export function titleize(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map(w => ACRONYMS[w] ?? w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

export function splitTags(value: unknown): string[] {
  if (typeof value !== 'string') return []
  const seen = new Set<string>()
  for (const raw of value.split(/[,\s]+/)) {
    const tag = raw.trim().toLowerCase()
    if (tag && tag.length <= 40 && /^[a-z0-9+#.-]+$/.test(tag)) seen.add(tag)
  }
  return [...seen].slice(0, 20)
}

const clip = (value: unknown, max: number): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : undefined

export interface SkillExtras {
  files?: SkillFile[]
  skillMdBlobSha?: string
  updatedAt?: string
  changelog?: ChangelogEntry[]
  hasReadme?: boolean
  hasScripts?: boolean
}

/** Builds a registry entry from a validated SKILL.md frontmatter. */
export function skillFromFrontmatter(fm: SkillFrontmatter, extras: SkillExtras = {}): RegistrySkill {
  const meta = (fm.metadata ?? {}) as Record<string, unknown>
  const str = (v: unknown) => (v === undefined || v === null ? undefined : String(v))
  const version = str(meta.version)
  const category = str(meta.category)
  const allowed = typeof fm['allowed-tools'] === 'string' ? fm['allowed-tools'].split(/\s+/).filter(Boolean) : undefined
  return {
    name: fm.name,
    title: clip(str(meta.title), 80) ?? titleize(fm.name),
    description: fm.description.trim(),
    version: version && isValidSemver(version) ? version : DEFAULT_VERSION,
    author: clip(str(meta.author), 80) ?? 'Unknown',
    category: category && !skillNameProblem(category) ? category : DEFAULT_CATEGORY,
    tags: splitTags(str(meta.tags)),
    license: clip(fm.license, 120),
    compatibility: clip(fm.compatibility, 500),
    allowedTools: allowed?.length ? allowed : undefined,
    homepage: clip(str(meta.homepage), 300),
    path: `skills/${fm.name}`,
    files: extras.files ?? [],
    skillMdBlobSha: extras.skillMdBlobSha,
    updatedAt: extras.updatedAt,
    changelog: extras.changelog ?? [],
    hasReadme: extras.hasReadme ?? false,
    hasScripts: extras.hasScripts ?? false,
  }
}

export class RegistryFormatError extends Error {
  override name = 'RegistryFormatError'
}

function checkFiles(files: unknown, problems: string[], skill: string): SkillFile[] | null {
  if (!Array.isArray(files)) {
    problems.push(`${skill}: files is not a list`)
    return null
  }
  if (files.length > MAX_SKILL_FILES) {
    problems.push(`${skill}: more than ${MAX_SKILL_FILES} files`)
    return null
  }
  const out: SkillFile[] = []
  let total = 0
  for (const f of files as Record<string, unknown>[]) {
    if (!f || typeof f !== 'object' || !isSafeRelativePath(f.path) || !isAllowedSkillFile(f.path as string)) {
      problems.push(`${skill}: unsafe or disallowed file path ${JSON.stringify(f?.path)}`)
      return null
    }
    const size = Number(f.size)
    if (!Number.isInteger(size) || size < 0 || size > MAX_FILE_BYTES) {
      problems.push(`${skill}: ${String(f.path)} has an invalid size`)
      return null
    }
    const sha = typeof f.sha256 === 'string' ? f.sha256.toLowerCase() : ''
    if (sha && !/^[0-9a-f]{64}$/.test(sha)) {
      problems.push(`${skill}: ${String(f.path)} has an invalid sha256`)
      return null
    }
    total += size
    out.push({ path: f.path as string, size, sha256: sha })
  }
  if (total > MAX_SKILL_BYTES) {
    problems.push(`${skill}: total size exceeds ${MAX_SKILL_BYTES / 1024 / 1024} MiB`)
    return null
  }
  if (!out.some(f => f.path === 'SKILL.md')) {
    problems.push(`${skill}: SKILL.md missing from files`)
    return null
  }
  return out
}

function checkChangelog(value: unknown): ChangelogEntry[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((e): e is Record<string, unknown> => !!e && typeof e === 'object')
    .filter(e => typeof e.version === 'string' && isValidSemver(e.version))
    .slice(0, 50)
    .map(e => ({
      version: e.version as string,
      date: typeof e.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date) ? e.date : undefined,
      notes: typeof e.notes === 'string' ? e.notes.slice(0, 5000) : '',
    }))
}

/**
 * Validates registry/skills.json fetched from the network. Throws on a broken
 * document; drops individual bad skills and reports them in `problems`.
 */
export function parseRegistryIndex(input: unknown): { index: RegistryIndex; problems: string[] } {
  if (!input || typeof input !== 'object') throw new RegistryFormatError('Registry index is not a JSON object.')
  const raw = input as Record<string, unknown>
  if (raw.schemaVersion !== 1) throw new RegistryFormatError(`Unsupported registry schemaVersion ${JSON.stringify(raw.schemaVersion)}.`)
  if (!isValidRepo(raw.repository)) throw new RegistryFormatError('Registry index has an invalid repository.')
  if (!isValidRef(raw.branch)) throw new RegistryFormatError('Registry index has an invalid branch.')
  const sourceCommit = raw.sourceCommit === null || raw.sourceCommit === undefined
    ? null
    : typeof raw.sourceCommit === 'string' && /^[0-9a-f]{40}$/.test(raw.sourceCommit) ? raw.sourceCommit : undefined
  if (sourceCommit === undefined) throw new RegistryFormatError('Registry index has an invalid sourceCommit.')
  if (!Array.isArray(raw.skills)) throw new RegistryFormatError('Registry index has no skills list.')

  const problems: string[] = []
  const skills: RegistrySkill[] = []
  const seen = new Set<string>()
  for (const s of raw.skills as Record<string, unknown>[]) {
    const name = s?.name
    if (!isValidSkillName(name)) {
      problems.push(`skipped a skill with invalid name ${JSON.stringify(name)}`)
      continue
    }
    if (seen.has(name)) {
      problems.push(`${name}: duplicate entry`)
      continue
    }
    if (s.path !== `skills/${name}`) {
      problems.push(`${name}: path must be skills/${name}`)
      continue
    }
    if (typeof s.description !== 'string' || typeof s.version !== 'string' || !isValidSemver(s.version)) {
      problems.push(`${name}: missing description or invalid version`)
      continue
    }
    const files = checkFiles(s.files, problems, name)
    if (!files) continue
    seen.add(name)
    skills.push({
      name,
      title: clip(s.title, 80) ?? titleize(name),
      description: s.description.slice(0, 1024),
      version: s.version,
      author: clip(s.author, 80) ?? 'Unknown',
      category: typeof s.category === 'string' && isValidSkillName(s.category) ? s.category : DEFAULT_CATEGORY,
      tags: Array.isArray(s.tags) ? splitTags((s.tags as unknown[]).filter(t => typeof t === 'string').join(',')) : [],
      license: clip(s.license, 120),
      compatibility: clip(s.compatibility, 500),
      allowedTools: Array.isArray(s.allowedTools) ? (s.allowedTools as unknown[]).filter((t): t is string => typeof t === 'string').slice(0, 50) : undefined,
      homepage: clip(s.homepage, 300),
      path: `skills/${name}`,
      files,
      skillMdBlobSha: typeof s.skillMdBlobSha === 'string' && /^[0-9a-f]{40}$/.test(s.skillMdBlobSha) ? s.skillMdBlobSha : undefined,
      updatedAt: typeof s.updatedAt === 'string' && !Number.isNaN(Date.parse(s.updatedAt)) ? s.updatedAt : undefined,
      changelog: checkChangelog(s.changelog),
      hasReadme: s.hasReadme === true,
      hasScripts: s.hasScripts === true,
    })
  }

  return {
    index: {
      schemaVersion: 1,
      name: typeof raw.name === 'string' ? raw.name.slice(0, 100) : 'skills',
      repository: raw.repository as string,
      branch: raw.branch as string,
      sourceCommit,
      generatedAt: typeof raw.generatedAt === 'string' ? raw.generatedAt : new Date(0).toISOString(),
      skills,
    },
    problems,
  }
}

export function toSummary(
  skill: RegistrySkill,
  opts: { stats?: SkillStats; featured?: boolean; indexed?: boolean } = {},
): SkillSummary {
  const { files, changelog, ...rest } = skill
  return {
    ...rest,
    stats: opts.stats ?? { installs: 0, favorites: 0 },
    featured: opts.featured ?? false,
    indexed: opts.indexed ?? true,
    fileCount: files.length,
    latestChange: changelog[0],
  }
}

export function installCommands(name: string, repo: string, cli = 'panha-skills'): InstallCommands {
  return {
    panha: `npx ${cli} add ${name}`,
    npxSkills: `npx skills add ${repo} --skill ${name}`,
    npxSkillsAll: `npx skills add ${repo}`,
  }
}
