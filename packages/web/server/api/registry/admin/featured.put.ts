import { z } from 'zod'
import { isValidSkillName } from '../../../../shared/core/index'
import { requireAdmin } from '../../../lib/auth'
import { getDb, getSnapshot, invalidateStats } from '../../../lib/runtime'
import { audit, replaceFeatured } from '../../../lib/store'

const Body = z.object({ skills: z.array(z.string().refine(isValidSkillName)).max(12) })

/** PUT /api/registry/admin/featured { skills: [...] }: ordered list of featured skills. */
export default defineEventHandler(async (event) => {
  const user = await requireAdmin(event)
  const { skills } = await readValidatedBody(event, Body.parse)
  const snapshot = await getSnapshot(event)
  const unknown = skills.filter(s => !snapshot.skills.some(x => x.name === s))
  if (unknown.length) throw createError({ statusCode: 422, statusMessage: `Unknown skills: ${unknown.join(', ')}` })
  const unique = [...new Set(skills)]
  const db = await getDb()
  await replaceFeatured(db, unique)
  invalidateStats()
  await audit(db, user, 'featured.update', undefined, unique)
  return { skills: unique }
})
