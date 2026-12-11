/**
 * Node-only: builds registry entries from a local checkout of the skills
 * repository. Used by scripts/build-registry.ts and by the website's "local"
 * source in development. Never imported by browser or Workers code paths.
 */
import { execFile } from 'node:child_process'
import { lstat, readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import {
  MAX_FILE_BYTES,
  MAX_SKILL_BYTES,
  MAX_SKILL_FILES,
  gitBlobSha,
  isAllowedSkillFile,
  isScriptFile,
  parseChangelog,
  safeRelativePathProblem,
  sha256Hex,
  skillFromFrontmatter,
  skillNameProblem,
  validateSkillMd,
  type RegistrySkill,
  type SkillFile,
  type ValidationIssue,
} from '../core/index'

const run = promisify(execFile)

export interface SkillScanFailure {
  dir: string
  errors: ValidationIssue[]
}

export interface SkillScanResult {
  skills: RegistrySkill[]
  failures: SkillScanFailure[]
  warnings: { dir: string; issues: ValidationIssue[] }[]
}

/** Same heuristic as git: a NUL byte in the first 8000 bytes means binary. */
function isBinary(bytes: Uint8Array): boolean {
  const n = Math.min(bytes.length, 8000)
  for (let i = 0; i < n; i++) if (bytes[i] === 0) return true
  return false
}

/**
 * The repository's .gitattributes sets `text=auto eol=lf`, so git stores text
 * files with LF endings even when a Windows checkout has CRLF. Hash what git
 * stores, because that is what clients download from GitHub.
 */
export function asCommitted(bytes: Uint8Array): Uint8Array {
  if (isBinary(bytes) || !bytes.includes(13)) return bytes
  const out: number[] = []
  for (let i = 0; i < bytes.length; i++) {
    if (bytes[i] === 13 && bytes[i + 1] === 10) continue
    out.push(bytes[i]!)
  }
  return Uint8Array.from(out)
}

async function walk(root: string, rel = ''): Promise<{ path: string; abs: string; error?: string }[]> {
  const out: { path: string; abs: string; error?: string }[] = []
  const entries = await readdir(join(root, rel), { withFileTypes: true })
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name.startsWith('.')) continue // dotfiles (.DS_Store, install markers) are never published
    const path = rel ? `${rel}/${entry.name}` : entry.name
    const abs = join(root, rel, entry.name)
    const info = await lstat(abs)
    if (info.isSymbolicLink()) out.push({ path, abs, error: 'Symbolic links are not allowed in skills.' })
    else if (info.isDirectory()) out.push(...(await walk(root, path)))
    else if (info.isFile()) out.push({ path, abs })
  }
  return out
}

async function git(cwd: string, args: string[]): Promise<string | null> {
  try {
    const { stdout } = await run('git', args, { cwd, windowsHide: true })
    return stdout.trim()
  } catch {
    return null
  }
}

export async function lastCommitDate(repoRoot: string, path: string): Promise<string | undefined> {
  const out = await git(repoRoot, ['log', '-1', '--format=%cI', '--', path])
  return out ? new Date(out).toISOString() : undefined
}

/** Latest commit that touched skills/, or null when skills/ has uncommitted changes. */
export async function skillsSourceCommit(repoRoot: string): Promise<{ commit: string | null; date: string | null }> {
  const dirty = await git(repoRoot, ['status', '--porcelain', '--', 'skills'])
  if (dirty === null || dirty !== '') return { commit: null, date: null }
  const out = await git(repoRoot, ['log', '-1', '--format=%H %cI', '--', 'skills'])
  if (!out) return { commit: null, date: null }
  const [commit, date] = out.split(' ')
  return { commit: commit ?? null, date: date ? new Date(date).toISOString() : null }
}

export async function scanSkill(repoRoot: string, dirName: string, options: { git?: boolean } = {}): Promise<
  { ok: true; skill: RegistrySkill; warnings: ValidationIssue[] } | { ok: false; errors: ValidationIssue[] }
> {
  const fail = (message: string, code = 'scan'): { ok: false; errors: ValidationIssue[] } => ({ ok: false, errors: [{ severity: 'error', code, message }] })
  const nameProblem = skillNameProblem(dirName)
  if (nameProblem) return fail(`Folder name "${dirName}" is not a valid skill name: ${nameProblem}`, 'name-invalid')

  const dir = join(repoRoot, 'skills', dirName)
  let skillMdBytes: Uint8Array
  try {
    skillMdBytes = asCommitted(await readFile(join(dir, 'SKILL.md')))
  } catch {
    return fail('SKILL.md is missing.', 'skill-md-missing')
  }
  const source = new TextDecoder().decode(skillMdBytes)
  const result = validateSkillMd(source, { dirName })
  if (!result.valid || !result.frontmatter) return { ok: false, errors: result.errors }

  const errors: ValidationIssue[] = []
  const files: SkillFile[] = []
  let total = 0
  let changelogText: string | null = null
  for (const f of await walk(dir)) {
    if (f.error) {
      errors.push({ severity: 'error', code: 'file-symlink', message: `${f.path}: ${f.error}` })
      continue
    }
    const pathProblem = safeRelativePathProblem(f.path)
    if (pathProblem) {
      errors.push({ severity: 'error', code: 'file-path', message: `${f.path}: ${pathProblem}` })
      continue
    }
    if (!isAllowedSkillFile(f.path)) {
      errors.push({ severity: 'error', code: 'file-type', message: `${f.path}: this file type is not allowed in skills.` })
      continue
    }
    const bytes = asCommitted(await readFile(f.abs))
    if (bytes.byteLength > MAX_FILE_BYTES) {
      errors.push({ severity: 'error', code: 'file-size', message: `${f.path}: larger than ${MAX_FILE_BYTES / 1024} KiB.` })
      continue
    }
    total += bytes.byteLength
    files.push({ path: f.path, size: bytes.byteLength, sha256: await sha256Hex(bytes) })
    if (f.path === 'CHANGELOG.md') changelogText = new TextDecoder().decode(bytes)
  }
  if (files.length > MAX_SKILL_FILES) errors.push({ severity: 'error', code: 'too-many-files', message: `More than ${MAX_SKILL_FILES} files.` })
  if (total > MAX_SKILL_BYTES) errors.push({ severity: 'error', code: 'too-large', message: `Skill is larger than ${MAX_SKILL_BYTES / 1024 / 1024} MiB.` })
  if (errors.length) return { ok: false, errors }

  const changelog = parseChangelog(changelogText)
  const skill = skillFromFrontmatter(result.frontmatter, {
    files,
    skillMdBlobSha: await gitBlobSha(skillMdBytes),
    updatedAt: options.git === false ? undefined : await lastCommitDate(repoRoot, `skills/${dirName}`),
    changelog,
    hasReadme: files.some(f => f.path === 'README.md'),
    hasScripts: files.some(f => isScriptFile(f.path)),
  })
  const warnings = [...result.warnings]
  if (changelog[0] && changelog[0].version !== skill.version) {
    warnings.push({ severity: 'warning', code: 'changelog-version', message: `CHANGELOG.md's latest entry is ${changelog[0].version} but metadata.version is ${skill.version}.` })
  }
  return { ok: true, skill, warnings }
}

export async function scanSkillsDir(repoRoot: string, options: { git?: boolean } = {}): Promise<SkillScanResult> {
  const result: SkillScanResult = { skills: [], failures: [], warnings: [] }
  let entries: string[]
  try {
    entries = (await readdir(join(repoRoot, 'skills'), { withFileTypes: true }))
      .filter(e => e.isDirectory() && !e.name.startsWith('.'))
      .map(e => e.name)
      .sort()
  } catch {
    throw new Error(`No skills/ folder found in ${repoRoot}.`)
  }
  for (const dir of entries) {
    const scanned = await scanSkill(repoRoot, dir, options)
    if (scanned.ok) {
      result.skills.push(scanned.skill)
      if (scanned.warnings.length) result.warnings.push({ dir, issues: scanned.warnings })
    } else {
      result.failures.push({ dir, errors: scanned.errors })
    }
  }
  return result
}
