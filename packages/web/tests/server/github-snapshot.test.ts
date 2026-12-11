import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { gitBlobSha, type RegistryIndex } from '../../shared/core/index'
import { asCommitted, scanSkillsDir } from '../../shared/node/scan-skills'
import { createGitHubClient, RateLimitError } from '../../server/lib/github'
import { loadGitHubSnapshot } from '../../server/lib/snapshot'

const ROOT = join(__dirname, '../../../..')
const HEAD = 'c'.repeat(40)
const REPO = 'acme/skills'

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    return statSync(full).isDirectory() ? walk(full) : [relative(ROOT, full).replace(/\\/g, '/')]
  })
}

/** A fake api.github.com + raw.githubusercontent.com serving this repository at commit HEAD. */
async function fakeGitHub(extra: Record<string, string> = {}) {
  const files = new Map<string, Uint8Array>()
  for (const path of walk(join(ROOT, 'skills'))) files.set(path, asCommitted(readFileSync(join(ROOT, path))))
  const scan = await scanSkillsDir(ROOT, { git: false })
  const index: RegistryIndex = { schemaVersion: 1, name: 'nhebpanha-skills', repository: REPO, branch: 'main', generatedAt: '2026-12-11T00:00:00Z', sourceCommit: HEAD, skills: scan.skills }
  files.set('registry/skills.json', new TextEncoder().encode(JSON.stringify(index)))
  for (const [path, text] of Object.entries(extra)) files.set(path, new TextEncoder().encode(text))

  const tree = await Promise.all([...files].map(async ([path, bytes]) => ({ path, type: 'blob', sha: await gitBlobSha(bytes), size: bytes.length })))
  const calls: string[] = []
  const state = { rateLimited: false }

  const fetch = (async (input: string | URL, init?: RequestInit) => {
    const url = new URL(String(input))
    calls.push(`${url.host}${url.pathname}`)
    const headers = new Headers(init?.headers)
    const json = (body: unknown, extraHeaders: Record<string, string> = {}) =>
      new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json', 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': '59', ...extraHeaders } })

    if (url.host === 'api.github.com') {
      if (state.rateLimited) {
        return new Response('{"message":"API rate limit exceeded"}', { status: 403, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 3600) } })
      }
      if (url.pathname === `/repos/${REPO}/commits/main`) {
        if (headers.get('if-none-match') === '"head-etag"') return new Response(null, { status: 304 })
        return json({ sha: HEAD }, { etag: '"head-etag"' })
      }
      if (url.pathname === `/repos/${REPO}/git/trees/${HEAD}`) return json({ tree, truncated: false })
    }
    if (url.host === 'raw.githubusercontent.com') {
      const prefix = `/${REPO}/${HEAD}/`
      const path = decodeURIComponent(url.pathname.slice(prefix.length))
      const bytes = url.pathname.startsWith(prefix) ? files.get(path) : undefined
      return bytes ? new Response(bytes as BodyInit) : new Response('404: Not Found', { status: 404 })
    }
    return new Response('not found', { status: 404 })
  }) as typeof globalThis.fetch

  return { fetch, calls, state, scan }
}

// Each client gets its own token so the per-token rate-limit state does not leak between tests.
let n = 0
const client = (fetch: typeof globalThis.fetch) => createGitHubClient({ repo: REPO, fetch, token: `test-token-${String(++n).padStart(6, '0')}` })

describe('loadGitHubSnapshot', () => {
  it('serves indexed skills straight from registry/skills.json', async () => {
    const gh = await fakeGitHub()
    const snap = await loadGitHubSnapshot(client(gh.fetch), 'main')
    expect(snap.skills.map(s => s.name)).toEqual(gh.scan.skills.map(s => s.name).sort())
    expect(snap.unindexed).toEqual([])
    expect(snap.invalid).toEqual([])
    expect(snap.indexCommit).toBe(HEAD)
    // Only the index is read from raw: no SKILL.md downloads when blob SHAs match.
    expect(gh.calls.filter(c => c.startsWith('raw.')).length).toBe(1)
  })

  it('detects a new skill pushed after the index was built', async () => {
    const gh = await fakeGitHub({
      'skills/brand-new/SKILL.md': '---\nname: brand-new\ndescription: A skill that was just pushed and is not in the index yet.\nmetadata:\n  version: "0.1.0"\n---\n\n# New\n\nBody.\n',
    })
    const snap = await loadGitHubSnapshot(client(gh.fetch), 'main')
    expect(snap.skills.find(s => s.name === 'brand-new')?.version).toBe('0.1.0')
    expect(snap.unindexed).toEqual(['brand-new'])
  })

  it('reports invalid skills instead of publishing them', async () => {
    const gh = await fakeGitHub({ 'skills/broken-one/SKILL.md': '---\nname: Broken_One\n---\nno description\n' })
    const snap = await loadGitHubSnapshot(client(gh.fetch), 'main')
    expect(snap.skills.some(s => s.name === 'broken-one')).toBe(false)
    expect(snap.invalid.map(i => i.name)).toEqual(['broken-one'])
  })

  it('ignores files that are unsafe or not allowed', async () => {
    const gh = await fakeGitHub({
      'skills/brand-new/SKILL.md': '---\nname: brand-new\ndescription: A skill with some files that must not be listed.\n---\n\n# New\n',
      'skills/brand-new/tool.exe': 'MZ',
      'skills/brand-new/.env': 'SECRET=1',
    })
    const snap = await loadGitHubSnapshot(client(gh.fetch), 'main')
    expect(snap.skills.find(s => s.name === 'brand-new')!.files.map(f => f.path)).toEqual(['SKILL.md'])
  })

  it('reuses the previous snapshot when the head commit is unchanged', async () => {
    const gh = await fakeGitHub()
    const c = client(gh.fetch)
    const first = await loadGitHubSnapshot(c, 'main')
    gh.calls.length = 0
    const second = await loadGitHubSnapshot(c, 'main', first)
    expect(second.skills).toBe(first.skills)
    expect(gh.calls).toEqual([`api.github.com/repos/${REPO}/commits/main`]) // a free 304
  })
})

describe('GitHub client', () => {
  it('fails fast once the rate limit is exhausted', async () => {
    const gh = await fakeGitHub()
    const c = client(gh.fetch)
    gh.state.rateLimited = true
    await expect(c.headCommit('main')).rejects.toBeInstanceOf(RateLimitError)
    gh.calls.length = 0
    await expect(c.headCommit('main')).rejects.toBeInstanceOf(RateLimitError)
    expect(gh.calls).toEqual([]) // no request sent while limited
    expect(c.rateLimit().remaining).toBe(0)
  })

})
