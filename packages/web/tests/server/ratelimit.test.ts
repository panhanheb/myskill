import { describe, expect, it } from 'vitest'
import { hitRateLimit, ruleFor, type RateStore } from '../../server/lib/ratelimit'

function memoryStore(): RateStore {
  const map = new Map<string, unknown>()
  return {
    getItem: async <T>(k: string) => (map.has(k) ? (map.get(k) as T) : null),
    setItem: async (k, v) => void map.set(k, v),
  }
}

describe('hitRateLimit', () => {
  it('allows up to the limit within a window, then blocks', async () => {
    const store = memoryStore()
    const now = 1_000_000
    const results = []
    for (let i = 0; i < 4; i++) results.push(await hitRateLimit(store, 'ip', 3, 60, now))
    expect(results.map(r => r.allowed)).toEqual([true, true, true, false])
    expect(results[2]!.remaining).toBe(0)
  })

  it('starts a fresh window', async () => {
    const store = memoryStore()
    for (let i = 0; i < 3; i++) await hitRateLimit(store, 'ip', 3, 60, 0)
    expect((await hitRateLimit(store, 'ip', 3, 60, 59_999)).allowed).toBe(false)
    expect((await hitRateLimit(store, 'ip', 3, 60, 60_000)).allowed).toBe(true)
  })

  it('keeps clients separate', async () => {
    const store = memoryStore()
    await hitRateLimit(store, 'a', 1, 60, 0)
    expect((await hitRateLimit(store, 'b', 1, 60, 0)).allowed).toBe(true)
  })
})

describe('ruleFor', () => {
  it('is strictest for telemetry and auth, and separates reads from writes', () => {
    expect(ruleFor('/api/registry/telemetry/install', 'POST').name).toBe('telemetry')
    expect(ruleFor('/api/registry/auth/github', 'GET').name).toBe('auth')
    expect(ruleFor('/api/registry/admin/publish', 'POST').name).toBe('admin')
    expect(ruleFor('/api/registry/me/favorites', 'POST').name).toBe('write')
    expect(ruleFor('/api/registry/skills', 'GET').name).toBe('read')
  })
})
