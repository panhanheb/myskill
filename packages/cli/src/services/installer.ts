import { randomBytes } from 'node:crypto'
import { lstat, mkdir, readdir, readFile, rename, rm, stat, unlink, writeFile } from 'node:fs/promises'
import { basename, dirname, join, relative, resolve, sep } from 'node:path'
import type { Context } from '../context'
import {
  INSTALL_MARKER,
  MAX_SKILL_BYTES,
  isAllowedSkillFile,
  isScriptFile,
  parseFrontmatter,
  safeRelativePathProblem,
  sha256Hex,
  skillNameProblem,
  type RegistryIndex,
  type RegistrySkill,
} from '../core'
import { CliError, IntegrityError } from '../errors'
import { fetchBytes, rawUrl } from './github'
import { downloadRef } from './registry'

/** Written into every skill folder the CLI installs, so it can update and remove safely later. */
export interface InstallMarker {
  schemaVersion: 1
  source: 'panha-skills'
  name: string
  version: string
  repository: string
  ref: string
  installedAt: string
  updatedAt: string
  files: { path: string; sha256: string }[]
}

export type DownloadedSkill = { skill: RegistrySkill; ref: string; files: Map<string, Uint8Array> }

/**
 * Joins a registry path onto a base folder and proves the result stays inside
 * it. Defense in depth on top of `safeRelativePathProblem`.
 */
export function resolveInside(base: string, relPath: string): string {
  const problem = safeRelativePathProblem(relPath)
  if (problem) throw new IntegrityError(`Unsafe path "${relPath}": ${problem}`)
  const root = resolve(base)
  const target = resolve(root, ...relPath.split('/'))
  const rel = relative(root, target)
  if (!rel || rel.startsWith('..') || resolve(root, rel) !== target || rel.split(sep).includes('..')) {
    throw new IntegrityError(`Path "${relPath}" escapes the skill folder.`)
  }
  return target
}

async function pool<T, R>(items: T[], size: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length)
  let next = 0
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (next < items.length) {
      const i = next++
      out[i] = await fn(items[i]!)
    }
  }))
  return out
}

/**
 * Downloads every file of a skill and checks each one against the SHA-256 in
 * the registry. Nothing is written to disk here.
 */
export async function downloadSkill(ctx: Context, index: RegistryIndex, skill: RegistrySkill): Promise<DownloadedSkill> {
  const nameProblem = skillNameProblem(skill.name)
  if (nameProblem) throw new IntegrityError(`Invalid skill name "${skill.name}".`)
  const total = skill.files.reduce((n, f) => n + f.size, 0)
  if (total > MAX_SKILL_BYTES) throw new IntegrityError(`${skill.name} is larger than the ${MAX_SKILL_BYTES / 1024 / 1024} MiB limit.`)
  if (!skill.files.some(f => f.path === 'SKILL.md')) throw new IntegrityError(`${skill.name} has no SKILL.md.`)

  const ref = downloadRef(index, ctx)
  const files = new Map<string, Uint8Array>()
  await pool(skill.files, 4, async (file) => {
    const problem = safeRelativePathProblem(file.path)
    if (problem || !isAllowedSkillFile(file.path)) throw new IntegrityError(`${skill.name}: refusing file "${file.path}".`)
    if (!/^[0-9a-f]{64}$/.test(file.sha256)) throw new IntegrityError(`${skill.name}: ${file.path} has no checksum in the registry.`)
    const bytes = await fetchBytes(ctx, rawUrl(ctx, ref, `${skill.path}/${file.path}`), { maxBytes: file.size + 1 })
    const actual = await sha256Hex(bytes)
    if (actual !== file.sha256) {
      throw new IntegrityError(
        `${skill.name}: checksum mismatch for ${file.path}.`,
        'The file on GitHub does not match the registry index. The index may be out of date (try again in a minute) or the file was tampered with.',
      )
    }
    files.set(file.path, bytes)
  })

  // The downloaded SKILL.md must declare the same name, so a renamed/hijacked folder can't masquerade.
  const fm = parseFrontmatter(new TextDecoder().decode(files.get('SKILL.md')!))
  if (fm.data?.name !== skill.name) throw new IntegrityError(`${skill.name}: SKILL.md declares name "${String(fm.data?.name)}".`)
  return { skill, ref, files }
}

export type TargetState =
  | { kind: 'missing' }
  | { kind: 'managed'; marker: InstallMarker; modified: string[]; extra: string[] }
  | { kind: 'unmanaged'; version?: string }
  | { kind: 'symlink' }
  | { kind: 'not-a-folder' }

async function listFiles(dir: string, rel = ''): Promise<string[]> {
  const out: string[] = []
  for (const entry of await readdir(join(dir, rel), { withFileTypes: true })) {
    const path = rel ? `${rel}/${entry.name}` : entry.name
    if (entry.isDirectory()) out.push(...(await listFiles(dir, path)))
    else out.push(path)
  }
  return out
}

export async function readMarker(skillDir: string): Promise<InstallMarker | null> {
  try {
    const data = JSON.parse(await readFile(join(skillDir, INSTALL_MARKER), 'utf8')) as InstallMarker
    if (data?.source !== 'panha-skills' || !Array.isArray(data.files) || typeof data.version !== 'string') return null
    return data
  } catch {
    return null
  }
}

/** What is currently at `<skillsDir>/<name>`, and whether the user changed it since we installed it. */
export async function inspectSkillDir(skillDir: string): Promise<TargetState> {
  let info
  try {
    info = await lstat(skillDir)
  } catch {
    return { kind: 'missing' }
  }
  if (info.isSymbolicLink()) return { kind: 'symlink' }
  if (!info.isDirectory()) return { kind: 'not-a-folder' }

  const marker = await readMarker(skillDir)
  if (!marker) {
    let version: string | undefined
    try {
      const fm = parseFrontmatter(await readFile(join(skillDir, 'SKILL.md'), 'utf8'))
      const v = (fm.data?.metadata as Record<string, unknown> | undefined)?.version
      version = v === undefined ? undefined : String(v)
    } catch { /* no SKILL.md */ }
    return { kind: 'unmanaged', version }
  }

  const modified: string[] = []
  for (const f of marker.files) {
    try {
      const bytes = await readFile(resolveInside(skillDir, f.path))
      if ((await sha256Hex(bytes)) !== f.sha256) modified.push(f.path)
    } catch {
      modified.push(f.path) // deleted or unreadable counts as modified
    }
  }
  const known = new Set([...marker.files.map(f => f.path), INSTALL_MARKER])
  const extra = (await listFiles(skillDir)).filter(p => !known.has(p))
  return { kind: 'managed', marker, modified, extra }
}

export function isUpToDate(state: TargetState, download: DownloadedSkill): boolean {
  if (state.kind !== 'managed' || state.modified.length) return false
  const want = download.skill.files.map(f => `${f.path}:${f.sha256}`).sort().join('|')
  const have = state.marker.files.map(f => `${f.path}:${f.sha256}`).sort().join('|')
  return want === have
}

const RETRYABLE = new Set(['EPERM', 'EBUSY', 'EACCES', 'ENOTEMPTY'])

/** Windows antivirus and indexers briefly lock new folders; retry renames for about a second. */
async function renameWithRetry(from: string, to: string) {
  for (let attempt = 0; ; attempt++) {
    try {
      await rename(from, to)
      return
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code ?? ''
      if (attempt >= 8 || !RETRYABLE.has(code)) throw error
      await new Promise(r => setTimeout(r, 25 * 2 ** Math.min(attempt, 5)))
    }
  }
}

/**
 * Writes a downloaded skill to `<skillsDir>/<name>`. Files go into a fresh
 * temporary folder next to the target first, then the folder is swapped in, so
 * a failed install never leaves a half-written skill behind.
 */
export async function writeSkill(skillsDir: string, download: DownloadedSkill, repository: string, previous?: InstallMarker): Promise<string> {
  const { skill } = download
  const target = resolveInside(skillsDir, skill.name)
  await mkdir(skillsDir, { recursive: true })
  const parentInfo = await stat(skillsDir)
  if (!parentInfo.isDirectory()) throw new CliError(`${skillsDir} is not a folder.`)

  const tag = randomBytes(4).toString('hex')
  const staging = join(skillsDir, `.${skill.name}.installing-${tag}`)
  const backup = join(skillsDir, `.${skill.name}.previous-${tag}`)
  await mkdir(staging)
  try {
    for (const [path, bytes] of download.files) {
      const file = resolveInside(staging, path)
      await mkdir(dirname(file), { recursive: true })
      await writeFile(file, bytes, { flag: 'wx' }) // wx: never follow or overwrite an existing entry
    }
    const now = new Date().toISOString()
    const marker: InstallMarker = {
      schemaVersion: 1,
      source: 'panha-skills',
      name: skill.name,
      version: skill.version,
      repository,
      ref: download.ref,
      installedAt: previous?.installedAt ?? now,
      updatedAt: now,
      files: skill.files.map(f => ({ path: f.path, sha256: f.sha256 })),
    }
    await writeFile(join(staging, INSTALL_MARKER), `${JSON.stringify(marker, null, 2)}\n`, { flag: 'wx' })

    const state = await inspectSkillDir(target)
    if (state.kind === 'symlink') await unlink(target) // replace the link itself, never what it points to
    else if (state.kind === 'not-a-folder') throw new CliError(`${target} exists and is not a folder.`)

    if (state.kind === 'managed' || state.kind === 'unmanaged') {
      await renameWithRetry(target, backup)
      try {
        await renameWithRetry(staging, target)
      } catch (error) {
        await renameWithRetry(backup, target) // put the old version back
        throw error
      }
      await rm(backup, { recursive: true, force: true })
    } else {
      await renameWithRetry(staging, target)
    }
    return target
  } finally {
    await rm(staging, { recursive: true, force: true })
  }
}

/** Removes `<skillsDir>/<name>`. For a symlink, only the link is removed. */
export async function removeSkillDir(skillsDir: string, name: string): Promise<void> {
  if (skillNameProblem(name)) throw new CliError(`Invalid skill name "${name}".`)
  const target = resolveInside(skillsDir, name)
  if (basename(target) !== name) throw new CliError('Refusing to remove an unexpected path.')
  const state = await inspectSkillDir(target)
  if (state.kind === 'missing') return
  if (state.kind === 'symlink') return unlink(target)
  if (state.kind === 'not-a-folder') throw new CliError(`${target} is not a skill folder.`)
  await rm(target, { recursive: true, force: true, maxRetries: 3 })
}

export interface InstalledSkill {
  name: string
  dir: string
  skillsDir: string
  state: TargetState
  version?: string
}

/** Skill folders (containing SKILL.md) inside one agent skills folder. */
export async function listInstalled(skillsDir: string): Promise<InstalledSkill[]> {
  let entries
  try {
    entries = await readdir(skillsDir, { withFileTypes: true })
  } catch {
    return []
  }
  const out: InstalledSkill[] = []
  for (const entry of entries) {
    if (entry.name.startsWith('.') || skillNameProblem(entry.name)) continue
    const dir = join(skillsDir, entry.name)
    try {
      await stat(join(dir, 'SKILL.md'))
    } catch {
      continue
    }
    const state = await inspectSkillDir(dir)
    const version = state.kind === 'managed' ? state.marker.version : state.kind === 'unmanaged' ? state.version : undefined
    out.push({ name: entry.name, dir, skillsDir, state, version })
  }
  return out.sort((a, b) => a.name.localeCompare(b.name))
}

export function hasScripts(skill: RegistrySkill): boolean {
  return skill.hasScripts || skill.files.some(f => isScriptFile(f.path))
}
