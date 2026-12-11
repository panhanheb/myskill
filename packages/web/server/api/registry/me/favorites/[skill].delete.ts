import { z } from 'zod'
import { isValidSkillName } from '../../../../../shared/core/index'
import { requireUser } from '../../../../lib/auth'
import { getDb, invalidateStats } from '../../../../lib/runtime'
import { removeFavorite } from '../../../../lib/store'

const Params = z.object({ skill: z.string().refine(isValidSkillName, 'Invalid skill name') })

/** DELETE /api/registry/me/favorites/:skill */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const { skill } = await getValidatedRouterParams(event, Params.parse)
  await removeFavorite(await getDb(), user.id, skill)
  invalidateStats()
  return { ok: true }
})
