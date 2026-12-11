/**
 * Types shared by the registry website (client + server), the registry
 * builder script and the panha-skills CLI. Keep this file free of runtime code
 * and of Node/Vue/Nitro imports: it is used everywhere.
 */

/** YAML frontmatter of a SKILL.md, as defined by the Agent Skills specification. */
export interface SkillFrontmatter {
  name: string
  description: string
  license?: string
  compatibility?: string
  /** Free-form string map. The registry reads `version`, `author`, `category`, `tags`, `title`, `homepage`. */
  metadata?: Record<string, string>
  'allowed-tools'?: string
  /** Agent-specific extensions (e.g. Claude Code fields) are kept but not interpreted. */
  [extra: string]: unknown
}

export interface SkillFile {
  /** Path relative to the skill directory, always with forward slashes. */
  path: string
  size: number
  /** Lower-case hex SHA-256 of the file bytes. Empty when unknown (skill not indexed yet). */
  sha256: string
}

export interface ChangelogEntry {
  version: string
  date?: string
  notes: string
}

/** One skill as recorded in registry/skills.json. */
export interface RegistrySkill {
  /** Skill name and URL slug; equal to its directory name. */
  name: string
  title: string
  description: string
  version: string
  author: string
  category: string
  tags: string[]
  license?: string
  compatibility?: string
  allowedTools?: string[]
  homepage?: string
  /** Path of the skill directory in the repository, e.g. "skills/nuxt-development". */
  path: string
  files: SkillFile[]
  /** Git blob SHA-1 of SKILL.md, used by the website to detect changes not yet indexed. */
  skillMdBlobSha?: string
  /** ISO date of the last commit touching the skill directory. */
  updatedAt?: string
  changelog: ChangelogEntry[]
  hasReadme: boolean
  hasScripts: boolean
}

/** registry/skills.json */
export interface RegistryIndex {
  schemaVersion: 1
  name: string
  /** "owner/repo" on GitHub. */
  repository: string
  branch: string
  /**
   * Latest commit that changed skills/. Files listed in `skills[].files` match
   * this commit exactly, so clients download from it (immutable URLs).
   * null when the index was built from uncommitted changes.
   */
  sourceCommit: string | null
  generatedAt: string
  skills: RegistrySkill[]
}

export interface SkillStats {
  installs: number
  favorites: number
}

/** What the website lists: a skill without its file list. */
export interface SkillSummary extends Omit<RegistrySkill, 'files' | 'changelog'> {
  stats: SkillStats
  featured: boolean
  /** false when the skill was detected on GitHub but is not in registry/skills.json yet. */
  indexed: boolean
  fileCount: number
  latestChange?: ChangelogEntry
}

export interface SkillDetail extends SkillSummary {
  files: SkillFile[]
  changelog: ChangelogEntry[]
  /** SKILL.md body (without frontmatter) rendered to safe HTML. */
  html: string
  /** Raw SKILL.md including frontmatter. */
  raw: string
  readmeHtml?: string
  toc: { id: string; text: string; level: number }[]
  related: SkillSummary[]
  links: { repository: string; source: string; raw: string; history: string }
  install: InstallCommands
  commit: string
}

export interface InstallCommands {
  panha: string
  npxSkills: string
  npxSkillsAll: string
}

export interface CategoryInfo {
  slug: string
  title: string
  description: string
  icon: string
  position: number
  count: number
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  pages: number
}

export type SkillSort = 'relevance' | 'popular' | 'recent' | 'name'

export interface SearchParams {
  q?: string
  category?: string
  tag?: string
  sort?: SkillSort
  page?: number
  pageSize?: number
}

export interface SearchResult extends Paginated<SkillSummary> {
  query: string
  facets: {
    categories: { slug: string; count: number }[]
    tags: { tag: string; count: number }[]
  }
}

export type IssueSeverity = 'error' | 'warning'

export interface ValidationIssue {
  severity: IssueSeverity
  code: string
  message: string
  field?: string
  line?: number
}

export interface ValidationResult {
  valid: boolean
  errors: ValidationIssue[]
  warnings: ValidationIssue[]
  frontmatter?: SkillFrontmatter
  body?: string
}

export type InstallScope = 'project' | 'global'
