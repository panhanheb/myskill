import { createError, defineEventHandler, getHeader, getRequestHost, setHeader } from 'h3'
import { useStorage } from 'nitropack/runtime'
import { clientIp } from '../lib/runtime'
import { hitRateLimit, ruleFor } from '../lib/ratelimit'

/**
 * Runs only for the registry API (/api/registry/*); the portfolio's own
 * routes are untouched.
 *  - per-IP rate limits by area (reads, writes, telemetry, admin, auth);
 *  - same-origin check for cookie-authenticated writes (CSRF defense on top
 *    of the SameSite=Lax session cookie);
 *  - security headers.
 */
export default defineEventHandler(async (event) => {
  const path = event.path.split('?')[0] ?? ''
  if (!path.startsWith('/api/registry/')) return

  setHeader(event, 'x-content-type-options', 'nosniff')
  setHeader(event, 'referrer-policy', 'strict-origin-when-cross-origin')

  const method = event.method.toUpperCase()
  const rule = ruleFor(path, method)
  const result = await hitRateLimit(useStorage('skills-ratelimit'), `${rule.name}:${clientIp(event)}`, rule.limit, rule.windowSec)
  setHeader(event, 'x-ratelimit-limit', String(result.limit))
  setHeader(event, 'x-ratelimit-remaining', String(result.remaining))
  setHeader(event, 'x-ratelimit-reset', String(Math.ceil(result.reset / 1000)))
  if (!result.allowed) {
    setHeader(event, 'retry-after', Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)))
    throw createError({ statusCode: 429, statusMessage: 'Too many requests. Slow down and try again shortly.' })
  }

  const isWrite = !['GET', 'HEAD', 'OPTIONS'].includes(method)
  const usesBearer = getHeader(event, 'authorization')?.startsWith('Bearer ')
  const exempt = path.startsWith('/api/registry/webhooks/') || path.startsWith('/api/registry/telemetry/')
  if (isWrite && !usesBearer && !exempt) {
    const origin = getHeader(event, 'origin') ?? getHeader(event, 'referer')
    const host = getRequestHost(event, { xForwardedHost: false })
    let sameOrigin = false
    try {
      sameOrigin = !!origin && new URL(origin).host === host
    } catch { /* malformed origin */ }
    if (!sameOrigin) throw createError({ statusCode: 403, statusMessage: 'Cross-site request blocked' })
  }
})
