import { z } from 'zod'
import { requireUser } from '../../../../lib/auth'
import { getDb } from '../../../../lib/runtime'
import { createToken, listTokens } from '../../../../lib/store'

const Body = z.object({ name: z.string().trim().min(1).max(60) })
const MAX_TOKENS = 10

/** POST /api/registry/me/tokens { name }: returns the token once. Session only (a token can't mint tokens). */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const { name } = await readValidatedBody(event, Body.parse)
  const db = await getDb()
  if ((await listTokens(db, user.id)).length >= MAX_TOKENS) {
    throw createError({ statusCode: 409, statusMessage: `You can have up to ${MAX_TOKENS} tokens. Revoke one first.` })
  }
  return createToken(db, user.id, name)
})
