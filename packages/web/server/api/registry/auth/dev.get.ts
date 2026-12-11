import { completeLogin, rememberRedirect } from '../../../lib/login'
import { skillsConfig } from '../../../lib/runtime'

/**
 * GET /api/registry/auth/dev: development-only sign-in, so the dashboard and
 * admin can be tried without a GitHub OAuth App. `import.meta.dev` is false
 * in production builds, so this route always 404s there.
 */
export default defineEventHandler((event) => {
  const login = skillsConfig().devLogin
  if (!import.meta.dev || !login) throw createError({ statusCode: 404, statusMessage: 'Not found' })
  rememberRedirect(event, getQuery(event).redirect)
  return completeLogin(event, { id: -1, login, name: `${login} (dev)`, avatar_url: null })
})
