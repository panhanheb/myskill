import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { gitBlobSha, setSkillVersion, sha256Hex, type RegistryIndex } from '../src/core'
import { main } from '../src/index'
import type { Context } from '../src/context'
import { asCommitted, scanSkillsDir } from '../../web/shared/node/scan-skills'

const ROOT = join(__dirname, '../../..')
const REPO = 'panhanheb/myskill'
const SKILL = 'nuxt-development'

/**
 * A stand-in for raw.githubusercontent.com that serves this repository's
 * skills plus an index built from them. Tests can change served files
 * (`serve`), tamper with bytes (`tamper`) or edit the index (`editIndex`).
 */
async function fakeRegistry() {
  const files = new Map<string, Uint8Array>()
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
    const full = join(dir, n)
    return statSync(full).isDirectory() ? walk(full) : [relative(ROOT, full).replace(/\\/g, '/')]
  })
  for (const p of walk(join(ROOT, 'skills'))) files.set(p, asCommitted(readFileSync(join(ROOT, p))))
  const scan = await scanSkillsDir(ROOT, { git: false })
  const index: RegistryIndex = { schemaVersion: 1, name: 'nhebpanha-skills', repository: REPO, branch: 'main', generatedAt: '2026-12-11T00:00:00Z', sourceCommit: null, skills: scan.skills }
  const tampered = new Set<string>()
  const requests: { url: string; headers: Headers; body?: string }[] = []

  const fetch = (async (input: string | URL, init?: RequestInit) => {
    const url = new URL(String(input))
    requests.push({ url: url.toString(), headers: new Headers(init?.headers), body: typeof init?.body === 'string' ? init.body : undefined })
    if (url.pathname.startsWith('/api/')) return new Response('{}', { status: 202 })
    const prefix = `/${REPO}/main/`
    if (!url.pathname.startsWith(prefix)) return new Response('404', { status: 404 })
    const path = decodeURIComponent(url.pathname.slice(prefix.length))
    if (path === 'registry/skills.json') return new Response(JSON.stringify(index))
    const bytes = files.get(path)
    if (!bytes) return new Response('404', { status: 404 })
    return new Response((tampered.has(path) ? new Uint8Array([...bytes, 33]) : bytes) as BodyInit)
  }) as typeof globalThis.fetch

  return {
    fetch,
    requests,
    index,
    tamper: (path: string) => tampered.add(path),
    /** Publishes new content for a file and updates the index entry to match. */
    async serve(skillName: string, relPath: string, text: string, version?: string) {
      const bytes = new TextEncoder().encode(text)
      files.set(`skills/${skillName}/${relPath}`, bytes)
      const skill = index.skills.find(s => s.name === skillName)!
      const entry = skill.files.find(f => f.path === relPath)!
      entry.sha256 = await sha256Hex(bytes)
      entry.size = bytes.length
      if (relPath === 'SKILL.md') skill.skillMdBlobSha = await gitBlobSha(bytes)
      if (version) skill.version = version
    },
  }
}

let dir: string
let cwd: string
let home: string
let out: string[]
let registry: Awaited<ReturnType<typeof fakeRegistry>>

async function run(args: string[], env: Record<string, string> = {}, overrides: Partial<Context> = {}) {
  out = []
  const code = await main(args, {
    cwd,
    home,
    env: { PANHA_SKILLS_HOME: join(dir, 'config'), PANHA_SKILLS_TELEMETRY: '0', ...env },
    fetch: registry.fetch,
    interactive: false,
    ...overrides,
  })
  return { code, json: () => JSON.parse(out.join('\n')) }
}

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'panha-skills-test-'))
  cwd = join(dir, 'project')
  home = join(dir, 'home')
  mkdirSync(cwd, { recursive: true })
  mkdirSync(home, { recursive: true })
  registry = await fakeRegistry()
  vi.spyOn(console, 'log').mockImplementation((...a) => void out.push(a.join(' ')))
  vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => { out.push(String(chunk)); return true })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  rmSync(dir, { recursive: true, force: true })
})

const claudeDir = () => join(cwd, '.claude/skills', SKILL)
const cursorDir = () => join(cwd, '.cursor/skills', SKILL)

describe('add', () => {
  it('installs into each agent folder, verified and marked', async () => {
    const r = await run(['add', SKILL, '-a', 'claude-code,cursor', '-p', '-y', '--json'])
    expect(r.code).toBe(0)
    expect(r.json().results.map((x: { status: string }) => x.status)).toEqual(['installed', 'installed'])
    expect(readFileSync(join(claudeDir(), 'SKILL.md'), 'utf8')).toContain(`name: ${SKILL}`)
    expect(existsSync(join(cursorDir(), 'SKILL.md'))).toBe(true)
    const marker = JSON.parse(readFileSync(join(claudeDir(), '.panha-skills.json'), 'utf8'))
    expect(marker).toMatchObject({ name: SKILL, repository: REPO })
  })

  it('writes a shared folder once for agents that read the same path', async () => {
    const r = await run(['add', SKILL, '-a', 'codex,universal', '-p', '-y', '--json'])
    expect(r.json().results).toHaveLength(1)
    expect(existsSync(join(cwd, '.agents/skills', SKILL, 'SKILL.md'))).toBe(true)
  })

  it('reports up-to-date on a second run', async () => {
    await run(['add', SKILL, '-a', 'claude-code', '-p', '-y'])
    const r = await run(['add', SKILL, '-a', 'claude-code', '-p', '-y', '--json'])
    expect(r.json().results[0].status).toBe('up-to-date')
  })

  it('rejects invalid names before any request', async () => {
    const r = await run(['add', '../../etc', '-a', 'claude-code', '-p', '-y'])
    expect(r.code).toBe(1)
    expect(registry.requests).toEqual([])
  })

  it('aborts on a checksum mismatch and writes nothing', async () => {
    registry.tamper(`skills/${SKILL}/SKILL.md`)
    const r = await run(['add', SKILL, '-a', 'claude-code', '-p', '-y'])
    expect(r.code).toBe(1)
    expect(existsSync(claudeDir())).toBe(false)
  })

  it('aborts when SKILL.md declares another name', async () => {
    const original = readFileSync(join(ROOT, 'skills', SKILL, 'SKILL.md'), 'utf8').replace(/\r\n/g, '\n')
    await registry.serve(SKILL, 'SKILL.md', original.replace(`name: ${SKILL}`, 'name: impostor'))
    const r = await run(['add', SKILL, '-a', 'claude-code', '-p', '-y'])
    expect(r.code).toBe(1)
    expect(existsSync(claudeDir())).toBe(false)
  })

  it('drops index entries with unsafe paths', async () => {
    registry.index.skills.find(s => s.name === SKILL)!.files.push({ path: '../../../.bashrc', size: 1, sha256: 'a'.repeat(64) })
    const r = await run(['add', SKILL, '-a', 'claude-code', '-p', '-y'])
    expect(r.code).toBe(1) // the skill is removed from the index as malformed: "not found"
    expect(existsSync(join(cwd, '.bashrc'))).toBe(false)
    expect(existsSync(join(dir, '.bashrc'))).toBe(false)
  })

  it('never overwrites local edits without --force', async () => {
    await run(['add', SKILL, '-a', 'claude-code', '-p', '-y'])
    const file = join(claudeDir(), 'SKILL.md')
    writeFileSync(file, `${readFileSync(file, 'utf8')}\nMy notes.\n`)

    const skipped = await run(['add', SKILL, '-a', 'claude-code', '-p', '-y', '--json'])
    expect(skipped.code).toBe(2)
    expect(skipped.json().results[0].status).toBe('skipped')
    expect(readFileSync(file, 'utf8')).toContain('My notes.')

    const forced = await run(['add', SKILL, '-a', 'claude-code', '-p', '-y', '--force', '--json'])
    expect(forced.json().results[0].status).toBe('installed')
    expect(readFileSync(file, 'utf8')).not.toContain('My notes.')
  })

  it('never replaces a folder it did not install without --force', async () => {
    mkdirSync(claudeDir(), { recursive: true })
    writeFileSync(join(claudeDir(), 'SKILL.md'), '---\nname: nuxt-development\ndescription: mine\n---\nmine')
    const r = await run(['add', SKILL, '-a', 'claude-code', '-p', '-y'])
    expect(r.code).toBe(2)
    expect(readFileSync(join(claudeDir(), 'SKILL.md'), 'utf8')).toContain('mine')
  })

  it('--dry-run writes nothing', async () => {
    const r = await run(['add', SKILL, '-a', 'claude-code', '-p', '--dry-run', '--json'])
    expect(r.json().results[0].status).toBe('would-install')
    expect(existsSync(claudeDir())).toBe(false)
  })

  it('installs globally into CLAUDE_CONFIG_DIR when set', async () => {
    const claudeHome = join(dir, 'claude-config')
    await run(['add', SKILL, '-a', 'claude-code', '-g', '-y'], { CLAUDE_CONFIG_DIR: claudeHome })
    expect(existsSync(join(claudeHome, 'skills', SKILL, 'SKILL.md'))).toBe(true)
  })
})

describe('update, list and remove', () => {
  it('finds and applies a new version, keeping other skills untouched', async () => {
    await run(['add', SKILL, 'flutter-development', '-a', 'claude-code', '-p', '-y'])
    const original = readFileSync(join(ROOT, 'skills', SKILL, 'SKILL.md'), 'utf8').replace(/\r\n/g, '\n')
    await registry.serve(SKILL, 'SKILL.md', setSkillVersion(original, '9.0.0'), '9.0.0')

    const outdated = await run(['list', '-a', 'claude-code', '-p', '--outdated', '--json'])
    expect(JSON.stringify(outdated.json())).toContain('9.0.0')

    const r = await run(['update', '-a', 'claude-code', '-p', '-y', '--json'])
    expect(r.code).toBe(0)
    const marker = JSON.parse(readFileSync(join(claudeDir(), '.panha-skills.json'), 'utf8'))
    expect(marker.version).toBe('9.0.0')
    expect(readFileSync(join(claudeDir(), 'SKILL.md'), 'utf8')).toContain('9.0.0')
  })

  it('remove needs --yes when not interactive, then deletes the folder', async () => {
    await run(['add', SKILL, '-a', 'claude-code', '-p', '-y'])
    expect((await run(['remove', SKILL, '-a', 'claude-code', '-p'])).code).toBe(1)
    expect(existsSync(claudeDir())).toBe(true)
    expect((await run(['remove', SKILL, '-a', 'claude-code', '-p', '-y'])).code).toBe(0)
    expect(existsSync(claudeDir())).toBe(false)
  })
})

describe('network hygiene', () => {
  it('sends GITHUB_TOKEN to GitHub hosts only', async () => {
    await run(['search', 'nuxt'], { GITHUB_TOKEN: 'ghp_secret' })
    expect(registry.requests.every(r => r.headers.get('authorization') === 'Bearer ghp_secret')).toBe(true)

    registry.requests.length = 0
    await run(['search', 'nuxt'], { GITHUB_TOKEN: 'ghp_secret', PANHA_SKILLS_RAW_BASE: 'http://localhost:4321', PANHA_SKILLS_HOME: join(dir, 'config2') })
    expect(registry.requests.length).toBeGreaterThan(0)
    expect(registry.requests.some(r => r.headers.has('authorization'))).toBe(false)
  })

  it('refuses plain-http download hosts other than localhost', async () => {
    const r = await run(['search'], { PANHA_SKILLS_RAW_BASE: 'http://example.com' })
    expect(r.code).toBe(1)
    expect(registry.requests).toEqual([])
  })

  it('reports anonymous install counts unless telemetry is off', async () => {
    await run(['add', SKILL, '-a', 'claude-code', '-p', '-y'], { PANHA_SKILLS_TELEMETRY: '' })
    const hit = registry.requests.find(r => r.url.endsWith('/api/registry/telemetry/install'))
    expect(hit).toBeDefined()
    const body = JSON.parse(hit!.body!)
    expect(Object.keys(body).sort()).toEqual(['agents', 'cli', 'skill', 'version'])
    expect(hit!.body).not.toContain(dir.replace(/\\/g, '\\\\'))

    registry.requests.length = 0
    await run(['add', SKILL, '-a', 'cursor', '-p', '-y'], { PANHA_SKILLS_TELEMETRY: '', DO_NOT_TRACK: '1' })
    expect(registry.requests.some(r => r.url.includes('/api/'))).toBe(false)
  })
})
