import { z } from 'zod'
import { isValidSkillName } from '../../../../../shared/core/index'
import { requireUser } from '../../../../lib/auth'
import { getDb, getSnapshot, invalidateStats } from '../../../../lib/runtime'
import { addFavorite } from '../../../../lib/store'

const Body = z.object({ skill: z.string().refine(isValidSkillName, 'Invalid skill name') })

/** POST /api/registry/me/favorites { skill } */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const { skill } = await readValidatedBody(event, Body.parse)
  const snapshot = await getSnapshot(event)
  if (!snapshot.skills.some(s => s.name === skill)) throw createError({ statusCode: 404, statusMessage: 'Unknown skill' })
  await addFavorite(await getDb(), user.id, skill)
  invalidateStats()
  return { ok: true }
})
