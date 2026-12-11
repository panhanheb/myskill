import { requireAdmin } from '../../../lib/auth'
import { getDb, invalidateSnapshot, invalidateStats } from '../../../lib/runtime'
import { audit } from '../../../lib/store'

/** POST /api/registry/admin/refresh: re-read the repository now instead of waiting for the cache. */
export default defineEventHandler(async (event) => {
  const user = await requireAdmin(event)
  const snapshot = await invalidateSnapshot()
  invalidateStats()
  await audit(await getDb(), user, 'registry.refresh', snapshot.commit)
  return { commit: snapshot.commit, skills: snapshot.skills.length, invalid: snapshot.invalid.length, fetchedAt: snapshot.fetchedAt }
})
