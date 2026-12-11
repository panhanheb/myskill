import { requireUser } from '../../../../lib/auth'
import { getDb } from '../../../../lib/runtime'
import { listTokens } from '../../../../lib/store'

/** GET /api/registry/me/tokens: CLI tokens (prefix only; the secret is never shown again). */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  return listTokens(await getDb(), user.id)
})
