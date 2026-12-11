import { z } from 'zod'
import { isValidSkillName } from '../../../../../shared/core/index'
import { requireAdmin } from '../../../../lib/auth'
import { getDb } from '../../../../lib/runtime'
import { audit, deleteCategory } from '../../../../lib/store'

const Params = z.object({ slug: z.string().refine(isValidSkillName, 'Invalid slug') })

/** DELETE /api/registry/admin/categories/:slug: skills keep their category; it just loses its title/icon. */
export default defineEventHandler(async (event) => {
  const user = await requireAdmin(event)
  const { slug } = await getValidatedRouterParams(event, Params.parse)
  const db = await getDb()
  await deleteCategory(db, slug)
  await audit(db, user, 'category.delete', slug)
  return { ok: true }
})
