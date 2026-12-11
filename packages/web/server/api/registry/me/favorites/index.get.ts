import { requireUser } from '../../../../lib/auth'
import { getCatalog, getDb } from '../../../../lib/runtime'
import { listFavorites } from '../../../../lib/store'

/** GET /api/registry/me/favorites: favorite skills, newest first (skills removed from the registry are dropped). */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const [rows, { summaries }] = await Promise.all([listFavorites(await getDb(), user.id), getCatalog(event)])
  return rows
    .map(r => ({ favoritedAt: r.created_at, skill: summaries.find(s => s.name === r.skill) }))
    .filter((r): r is { favoritedAt: string; skill: NonNullable<typeof r.skill> } => !!r.skill)
})
