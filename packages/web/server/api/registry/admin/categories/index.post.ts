import { z } from 'zod'
import { isValidSkillName } from '../../../../../shared/core/index'
import { requireAdmin } from '../../../../lib/auth'
import { getDb } from '../../../../lib/runtime'
import { audit, upsertCategory } from '../../../../lib/store'

const Body = z.object({
  slug: z.string().refine(isValidSkillName, 'Use a lowercase slug such as "mobile"'),
  title: z.string().trim().min(1).max(60),
  description: z.string().trim().max(300).default(''),
  icon: z.string().regex(/^[a-z0-9_]{1,40}$/, 'Use a Material Symbols name, e.g. "smartphone"').default('extension'),
  position: z.coerce.number().int().min(0).max(10_000).default(100),
})

/** POST /api/registry/admin/categories: create or update a category. */
export default defineEventHandler(async (event) => {
  const user = await requireAdmin(event)
  const category = await readValidatedBody(event, Body.parse)
  const db = await getDb()
  await upsertCategory(db, category)
  await audit(db, user, 'category.upsert', category.slug, category)
  return category
})
