import type { H3Event } from 'h3'
import { createError, getHeader } from 'h3'
import { getUserSession } from '#imports'
import { getDb, skillsConfig } from './runtime'
import { userForToken } from './store'

export interface CurrentUser {
  id: number
  githubId: number
  login: string
  name: string | null
  avatarUrl: string | null
  admin: boolean
  via: 'session' | 'token'
}

/** Admins are listed by GitHub login in config, checked on every request (revocable by redeploying). */
export function isAdminLogin(login: string): boolean {
  const list = skillsConfig().adminLogins.split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
  return list.includes(login.toLowerCase())
}

/**
 * The signed-in user from the session cookie, or, when `allowToken` is set,
 * from an `Authorization: Bearer psk_…` CLI token. Tokens never grant admin.
 */
export async function getCurrentUser(event: H3Event, opts: { allowToken?: boolean } = {}): Promise<CurrentUser | null> {
  const auth = getHeader(event, 'authorization')
  if (auth?.startsWith('Bearer ')) {
    if (!opts.allowToken) return null
    const row = await userForToken(await getDb(), auth.slice(7).trim())
    if (!row) return null
    return { id: row.id, githubId: row.github_id, login: row.login, name: row.name, avatarUrl: row.avatar_url, admin: false, via: 'token' }
  }
  const session = await getUserSession(event)
  const u = session.user as Partial<CurrentUser> | undefined
  if (!u?.id || !u.login) return null
  return {
    id: u.id,
    githubId: u.githubId ?? 0,
    login: u.login,
    name: u.name ?? null,
    avatarUrl: u.avatarUrl ?? null,
    admin: isAdminLogin(u.login),
    via: 'session',
  }
}

export async function requireUser(event: H3Event, opts: { allowToken?: boolean } = {}): Promise<CurrentUser> {
  const user = await getCurrentUser(event, opts)
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Sign in required' })
  return user
}

export async function requireAdmin(event: H3Event): Promise<CurrentUser> {
  const user = await requireUser(event)
  if (!user.admin) throw createError({ statusCode: 403, statusMessage: 'Admins only' })
  return user
}
