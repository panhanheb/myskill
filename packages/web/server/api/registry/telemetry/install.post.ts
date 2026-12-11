import { z } from 'zod'
import { AGENT_IDS, isValidSkillName } from '../../../../shared/core/index'
import { getSnapshot, tryDb } from '../../../lib/runtime'
import { recordInstall } from '../../../lib/store'

const Body = z.object({
  skill: z.string().refine(isValidSkillName),
  version: z.string().max(40).optional(),
  agents: z.array(z.string().max(40)).max(10).optional(),
  cli: z.string().max(40).optional(),
})

/**
 * POST /api/registry/telemetry/install: anonymous install counter from the
 * CLI. Only skills that exist are counted; nothing identifying is stored.
 * Rate-limited per IP by the registry guard.
 */
export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, Body.parse)
  const snapshot = await getSnapshot(event)
  if (!snapshot.skills.some(s => s.name === body.skill)) {
    throw createError({ statusCode: 404, statusMessage: 'Unknown skill' })
  }
  const db = await tryDb()
  if (db) await recordInstall(db, body.skill) // totals refresh within a minute (stats cache)
  setResponseStatus(event, 202)
  return { ok: true, agents: (body.agents ?? []).filter(a => AGENT_IDS.includes(a)) }
})
