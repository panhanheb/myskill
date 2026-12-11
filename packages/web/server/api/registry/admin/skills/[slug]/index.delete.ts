import { z } from 'zod'
import { isValidSkillName } from '../../../../../../shared/core/index'
import { requireAdmin } from '../../../../../lib/auth'
import { removeSkill } from '../../../../../lib/publish'

const Params = z.object({ slug: z.string().refine(isValidSkillName, 'Invalid skill name') })
const Query = z.object({ mode: z.enum(['commit', 'pull-request']).default('pull-request') })

/** DELETE /api/registry/admin/skills/:slug?mode=pull-request|commit: removes the skill folder on GitHub. */
export default defineEventHandler(async (event) => {
  const user = await requireAdmin(event)
  const { slug } = await getValidatedRouterParams(event, Params.parse)
  const { mode } = await getValidatedQuery(event, Query.parse)
  return removeSkill(user, slug, mode)
})
