/**
 * Fixed-window rate limiter over any key-value store (Nitro storage: memory
 * in development, Cloudflare KV or Redis in production).
 */

export interface RateStore {
  getItem<T = unknown>(key: string): Promise<T | null>
  setItem<T = unknown>(key: string, value: T, opts?: { ttl?: number }): Promise<void>
}

export interface RateResult {
  allowed: boolean
  limit: number
  remaining: number
  /** Epoch ms when the window resets. */
  reset: number
}

export async function hitRateLimit(store: RateStore, key: string, limit: number, windowSec: number, now = Date.now()): Promise<RateResult> {
  const windowMs = windowSec * 1000
  const windowStart = Math.floor(now / windowMs) * windowMs
  const storeKey = `${key}:${windowStart}`
  const current = (await store.getItem<number>(storeKey)) ?? 0
  const reset = windowStart + windowMs
  if (current >= limit) return { allowed: false, limit, remaining: 0, reset }
  await store.setItem(storeKey, current + 1, { ttl: windowSec + 1 })
  return { allowed: true, limit, remaining: Math.max(0, limit - current - 1), reset }
}

export interface RateRule {
  name: string
  limit: number
  windowSec: number
}

/** Limits per API area. Writes and unauthenticated counters are the strictest. */
export function ruleFor(path: string, method: string): RateRule {
  if (path.startsWith('/api/registry/telemetry')) return { name: 'telemetry', limit: 30, windowSec: 60 }
  if (path.startsWith('/api/registry/auth')) return { name: 'auth', limit: 20, windowSec: 60 }
  if (path.startsWith('/api/registry/webhooks')) return { name: 'webhook', limit: 30, windowSec: 60 }
  if (path.startsWith('/api/registry/admin')) return { name: 'admin', limit: 120, windowSec: 60 }
  if (method !== 'GET' && method !== 'HEAD') return { name: 'write', limit: 60, windowSec: 60 }
  return { name: 'read', limit: 240, windowSec: 60 }
}
