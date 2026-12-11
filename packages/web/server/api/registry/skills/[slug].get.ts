import { z } from 'zod'
import { isValidSkillName } from '../../../../shared/core/index'
import { getSkillDetail } from '../../../lib/content'
import { cachePublic } from '../../../lib/runtime'

const Params = z.object({ slug: z.string().refine(isValidSkillName, 'Invalid skill name') })

/** GET /api/registry/skills/:slug: everything the skill page shows. */
export default defineEventHandler(async (event) => {
  const { slug } = await getValidatedRouterParams(event, Params.parse)
  const detail = await getSkillDetail(event, slug)
  if (!detail) throw createError({ statusCode: 404, statusMessage: `Skill "${slug}" not found` })
  cachePublic(event, 60, 300)
  return detail
})
