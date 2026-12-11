import { completeLogin, rememberRedirect } from '../../../lib/login'

/**
 * GET /api/registry/auth/github: "Sign in with GitHub" (OAuth via nuxt-auth-utils).
 * Register this URL as the callback of a GitHub OAuth App and set
 * NUXT_OAUTH_GITHUB_CLIENT_ID / NUXT_OAUTH_GITHUB_CLIENT_SECRET.
 * No scopes are requested: only the public profile is read.
 */
const oauth = defineOAuthGitHubEventHandler({
  config: { scope: [] },
  async onSuccess(event, { user }) {
    return completeLogin(event, user)
  },
  onError(event, error) {
    console.error('[skills] GitHub OAuth error:', error.message)
    return sendRedirect(event, '/skills?login=failed')
  },
})

export default defineEventHandler((event) => {
  const query = getQuery(event)
  if (!query.code && query.redirect) rememberRedirect(event, query.redirect)
  return oauth(event)
})
