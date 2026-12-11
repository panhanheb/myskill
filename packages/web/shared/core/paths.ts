import {
  ALLOWED_BARE_FILES,
  ALLOWED_EXTENSIONS,
  MAX_PATH_DEPTH,
  MAX_PATH_LENGTH,
  SKILL_NAME_MAX,
  WINDOWS_RESERVED,
} from './constants'

/** Agent Skills spec: lowercase letters, digits and single hyphens, 1-64 chars, no leading/trailing hyphen. */
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function isValidSkillName(name: unknown): name is string {
  return typeof name === 'string' && name.length >= 1 && name.length <= SKILL_NAME_MAX && SKILL_NAME.test(name)
}

/** Explains why a skill name is invalid, or returns null. */
export function skillNameProblem(name: string): string | null {
  if (!name) return 'Name is empty.'
  if (name.length > SKILL_NAME_MAX) return `Name is longer than ${SKILL_NAME_MAX} characters.`
  if (/[A-Z]/.test(name)) return 'Name must be lowercase.'
  if (name.startsWith('-') || name.endsWith('-')) return 'Name must not start or end with a hyphen.'
  if (name.includes('--')) return 'Name must not contain consecutive hyphens.'
  if (!SKILL_NAME.test(name)) return 'Name may only contain a-z, 0-9 and hyphens.'
  return null
}

const SEGMENT = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/

/**
 * A file path inside a skill, as it appears in the registry. It must be
 * relative, use forward slashes and contain only conservative characters, so
 * it is safe on Windows, macOS and Linux and cannot escape the skill folder.
 */
export function safeRelativePathProblem(path: unknown): string | null {
  if (typeof path !== 'string' || !path) return 'Path is empty.'
  if (path.length > MAX_PATH_LENGTH) return 'Path is too long.'
  if (path.includes('\0')) return 'Path contains a NUL byte.'
  if (path.includes('\\')) return 'Path must use forward slashes.'
  if (path.startsWith('/') || /^[A-Za-z]:/.test(path)) return 'Path must be relative.'
  const segments = path.split('/')
  if (segments.length > MAX_PATH_DEPTH) return 'Path is nested too deeply.'
  for (const seg of segments) {
    if (seg === '' || seg === '.' || seg === '..') return 'Path contains an empty, "." or ".." segment.'
    if (!SEGMENT.test(seg)) return `Path segment "${seg}" contains characters that are not allowed.`
    if (WINDOWS_RESERVED.test(seg)) return `Path segment "${seg}" is a reserved name on Windows.`
    if (/[. ]$/.test(seg)) return `Path segment "${seg}" ends with a dot or space.`
  }
  return null
}

export function isSafeRelativePath(path: unknown): path is string {
  return safeRelativePathProblem(path) === null
}

export function fileExtension(path: string): string {
  const base = path.split('/').pop() ?? ''
  const dot = base.lastIndexOf('.')
  return dot > 0 ? base.slice(dot + 1).toLowerCase() : ''
}

export function isAllowedSkillFile(path: string): boolean {
  const base = path.split('/').pop() ?? ''
  if (ALLOWED_BARE_FILES.has(base)) return true
  return ALLOWED_EXTENSIONS.has(fileExtension(path))
}

/** True for files under scripts/ or with a script extension. Used to warn users; never to execute. */
export function isScriptFile(path: string): boolean {
  return path.startsWith('scripts/') || ['sh', 'bash', 'ps1', 'py', 'rb', 'js', 'mjs', 'cjs'].includes(fileExtension(path))
}

/** Validates "owner/repo" for GitHub. */
export function isValidRepo(repo: unknown): repo is string {
  return typeof repo === 'string' && /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9._-]{1,100}$/.test(repo) && !repo.endsWith('.git')
}

/** Validates a git ref (branch, tag or commit SHA) conservatively. */
export function isValidRef(ref: unknown): ref is string {
  return typeof ref === 'string' && /^[A-Za-z0-9][A-Za-z0-9._/-]{0,99}$/.test(ref) && !ref.includes('..') && !ref.endsWith('/')
}
