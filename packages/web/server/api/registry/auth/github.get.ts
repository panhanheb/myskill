import type { H3Event } from 'h3'
import { defineEventHandler, getQuery, sendRedirect } from 'h3'
import { completeLogin, rememberRedirect } from '../../../lib/login'

/**
 * GET /api/registry/auth/github: "Sign in with GitHub" (OAuth via nuxt-auth-utils).
 * Register this URL as the callback of a GitHub OAuth App and set
 * NUXT_OAUTH_GITHUB_CLIENT_ID / NUXT_OAUTH_GITHUB_CLIENT_SECRET.
 * No scopes are requested: only the public profile is read.
 */

/*
 * nuxt-auth-utils 0.6 types its callbacks with Nuxt's portable `RequestEvent`.
 * On the Nitro server Nuxt hands them a Proxy over the h3 v1 event, which
 * still is an H3Event at runtime, so the h3 helpers below accept it.
 */
type PortableEvent = Parameters<Parameters<typeof defineOAuthGitHubEventHandler>[0]['onSuccess']>[0]
const asH3 = (event: PortableEvent) => event as unknown as H3Event
const asPortable = (event: H3Event) => event as unknown as PortableEvent

const oauth = defineOAuthGitHubEventHandler({
  config: { scope: [] },
  async onSuccess(event, { user }) {
    return completeLogin(asH3(event), user)
  },
  onError(event, error) {
    console.error('[skills] GitHub OAuth error:', error.message)
    return sendRedirect(asH3(event), '/skills?login=failed')
  },
})

export default defineEventHandler((event) => {
  const query = getQuery(event)
  if (!query.code && query.redirect) rememberRedirect(event, query.redirect)
  return oauth(asPortable(event))
})
