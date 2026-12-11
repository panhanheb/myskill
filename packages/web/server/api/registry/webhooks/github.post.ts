import { timingSafeEqual } from '../../../../shared/core/index'
import { getDb, invalidateSnapshot, skillsConfig } from '../../../lib/runtime'
import { audit } from '../../../lib/store'

async function hmacSha256Hex(secret: string, body: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(body))
  return Array.from(new Uint8Array(sig), b => b.toString(16).padStart(2, '0')).join('')
}

/**
 * POST /api/registry/webhooks/github: GitHub "push" webhook. Verifies the
 * X-Hub-Signature-256 HMAC, then refreshes the registry so new or changed
 * skills show up within seconds of a push.
 */
export default defineEventHandler(async (event) => {
  const cfg = skillsConfig()
  if (!cfg.webhookSecret) throw createError({ statusCode: 404, statusMessage: 'Webhook not configured' })

  const body = (await readRawBody(event, 'utf8')) ?? ''
  if (body.length > 5 * 1024 * 1024) throw createError({ statusCode: 413, statusMessage: 'Payload too large' })
  const signature = getHeader(event, 'x-hub-signature-256') ?? ''
  const expected = `sha256=${await hmacSha256Hex(cfg.webhookSecret, body)}`
  if (!timingSafeEqual(signature, expected)) throw createError({ statusCode: 401, statusMessage: 'Invalid signature' })

  const kind = getHeader(event, 'x-github-event')
  if (kind === 'ping') return { ok: true, pong: true }
  if (kind !== 'push') return { ok: true, ignored: kind }

  let payload: { ref?: string; repository?: { full_name?: string } }
  try {
    payload = JSON.parse(body)
  } catch {
    throw createError({ statusCode: 400, statusMessage: 'Invalid JSON' })
  }
  if (payload.repository?.full_name?.toLowerCase() !== cfg.repo.toLowerCase() || payload.ref !== `refs/heads/${cfg.branch}`) {
    return { ok: true, ignored: 'other repository or branch' }
  }
  const snapshot = await invalidateSnapshot()
  const db = await getDb().catch(() => null)
  if (db) await audit(db, { login: 'github-webhook' }, 'registry.webhook', snapshot.commit)
  return { ok: true, commit: snapshot.commit, skills: snapshot.skills.length }
})
