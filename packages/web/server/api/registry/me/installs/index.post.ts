import { z } from 'zod'
import { AGENT_IDS, isValidSemver, isValidSkillName } from '../../../../../shared/core/index'
import { requireUser } from '../../../../lib/auth'
import { getDb } from '../../../../lib/runtime'
import { removeInstall, upsertInstall } from '../../../../lib/store'

const Body = z.object({
  action: z.enum(['add', 'remove']),
  skill: z.string().refine(isValidSkillName, 'Invalid skill name'),
  agent: z.string().refine(a => AGENT_IDS.includes(a), 'Unknown agent').optional(),
  scope: z.enum(['project', 'global']).optional(),
  version: z.string().refine(isValidSemver, 'Invalid version').optional(),
})

/**
 * POST /api/registry/me/installs: called by `panha-skills add/update/remove`
 * when the user is logged in (Bearer token), and by the dashboard to forget an entry.
 */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event, { allowToken: true })
  const body = await readValidatedBody(event, Body.parse)
  const db = await getDb()
  if (body.action === 'add') {
    if (!body.agent || !body.scope) throw createError({ statusCode: 400, statusMessage: 'agent and scope are required' })
    await upsertInstall(db, user.id, { skill: body.skill, agent: body.agent, scope: body.scope, version: body.version })
  } else {
    await removeInstall(db, user.id, { skill: body.skill, agent: body.agent, scope: body.scope })
  }
  return { ok: true }
})
