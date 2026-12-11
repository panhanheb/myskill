import { getCurrentUser } from '../../../lib/auth'

/**
 * GET /api/registry/me: the current user, from the session or a CLI token
 * (`panha-skills login` uses this to verify a token).
 */
export default defineEventHandler(async (event) => {
  const user = await getCurrentUser(event, { allowToken: true })
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Not signed in' })
  return { user: { login: user.login, name: user.name, avatarUrl: user.avatarUrl, admin: user.admin } }
})
