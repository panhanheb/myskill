import { requireAdmin } from '../../../lib/auth'
import { getDb } from '../../../lib/runtime'
import { listAudit } from '../../../lib/store'

/** GET /api/registry/admin/audit: the last 100 admin actions. */
export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  return listAudit(await getDb(), 100)
})
