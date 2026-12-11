import { z } from 'zod'
import { requireUser } from '../../../../lib/auth'
import { getDb } from '../../../../lib/runtime'
import { revokeToken } from '../../../../lib/store'

const Params = z.object({ id: z.coerce.number().int().positive() })

/** DELETE /api/registry/me/tokens/:id */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const { id } = await getValidatedRouterParams(event, Params.parse)
  if (!(await revokeToken(await getDb(), user.id, id))) throw createError({ statusCode: 404, statusMessage: 'Token not found' })
  return { ok: true }
})
