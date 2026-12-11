import type { H3Event } from 'h3'
import { deleteCookie, getCookie, sendRedirect, setCookie } from 'h3'
import { isAdminLogin } from './auth'
import { getDb } from './runtime'
import { upsertUser } from './store'

const REDIRECT_COOKIE = 'skills_login_redirect'

/** Only same-site paths are allowed as post-login destinations (no open redirects). */
export function safeRedirect(value: unknown, fallback = '/dashboard'): string {
  if (typeof value !== 'string') return fallback
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\') || value.length > 300) return fallback
  if (/[\r\n]/.test(value)) return fallback
  return value
}

export function rememberRedirect(event: H3Event, value: unknown) {
  setCookie(event, REDIRECT_COOKIE, safeRedirect(value), { httpOnly: true, sameSite: 'lax', secure: !import.meta.dev, maxAge: 600, path: '/' })
}

/**
 * Creates/updates the user, starts the session and returns to where the user
 * started: `redirect` when given (single-request flows), else the cookie set
 * by rememberRedirect() before the OAuth round trip.
 */
export async function completeLogin(event: H3Event, gh: { id: number; login: string; name?: string | null; avatar_url?: string | null }, redirect?: unknown) {
  const row = await upsertUser(await getDb(), { githubId: gh.id, login: gh.login, name: gh.name, avatarUrl: gh.avatar_url })
  await setUserSession(event, {
    user: { id: row.id, githubId: row.github_id, login: row.login, name: row.name, avatarUrl: row.avatar_url, admin: isAdminLogin(row.login) },
    loggedInAt: Date.now(),
  })
  const to = safeRedirect(redirect ?? getCookie(event, REDIRECT_COOKIE))
  deleteCookie(event, REDIRECT_COOKIE, { path: '/' })
  return sendRedirect(event, to)
}
