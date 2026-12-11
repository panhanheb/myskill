import { z } from 'zod'
import { isValidSkillName } from '../../../../shared/core/index'
import { requireAdmin } from '../../../lib/auth'
import { publishSkill } from '../../../lib/publish'

const Body = z.object({
  skill: z.string().refine(isValidSkillName, 'Invalid skill name'),
  content: z.string().min(1).max(512 * 1024),
  changelog: z.string().max(5000).optional(),
  mode: z.enum(['commit', 'pull-request']).default('pull-request'),
  message: z.string().max(200).optional(),
})

/**
 * POST /api/registry/admin/publish: add a skill, edit its metadata or release
 * a new version. Writes to GitHub (the source of truth); CI then rebuilds
 * registry/skills.json.
 */
export default defineEventHandler(async (event) => {
  const user = await requireAdmin(event)
  const body = await readValidatedBody(event, Body.parse)
  return publishSkill(user, body)
})
