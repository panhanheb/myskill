import { CLI_VERSION, type Context } from '../context'
import type { InstallScope } from '../core'
import { debug } from '../ui'
import { getToken } from './config'

/**
 * Talks to the registry website (nhebpanha.cyou). Everything here is optional
 * and best-effort: installs never fail because the website is down.
 */

export function telemetryEnabled(ctx: Context): boolean {
  const off = (v?: string) => !!v && ['0', 'false', 'off', 'no'].includes(v.toLowerCase())
  return !off(ctx.env.PANHA_SKILLS_TELEMETRY) && !ctx.env.DO_NOT_TRACK
}

async function post(ctx: Context, path: string, body: unknown, token?: string): Promise<Response | null> {
  try {
    const res = await ctx.fetch(`${ctx.apiBase}${path}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'user-agent': `panha-skills/${CLI_VERSION}`,
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(3000),
    })
    debug(ctx, `POST ${path} -> ${res.status}`)
    return res
  } catch (error) {
    debug(ctx, `POST ${path} failed: ${(error as Error).message}`)
    return null
  }
}

/**
 * Anonymous install counter shown on the website. Sends only the skill name,
 * version, agent ids and CLI version: no paths, usernames or machine ids.
 * Disable with PANHA_SKILLS_TELEMETRY=0 or DO_NOT_TRACK=1.
 */
export async function reportInstall(ctx: Context, skill: string, version: string, agents: string[]) {
  if (!telemetryEnabled(ctx)) return
  await post(ctx, '/api/registry/telemetry/install', { skill, version, agents, cli: CLI_VERSION })
}

/** When logged in, keeps the "Installed skills" dashboard in sync. */
export async function syncInstall(
  ctx: Context,
  action: 'add' | 'remove',
  entry: { skill: string; version?: string; agent: string; scope: InstallScope },
) {
  const token = await getToken(ctx)
  if (!token) return
  await post(ctx, '/api/registry/me/installs', { action, ...entry }, token)
}

export interface Me {
  login: string
  name?: string
}

export async function whoami(ctx: Context, token: string): Promise<Me | null> {
  try {
    const res = await ctx.fetch(`${ctx.apiBase}/api/registry/me`, {
      headers: { authorization: `Bearer ${token}`, 'user-agent': `panha-skills/${CLI_VERSION}` },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return null
    const data = await res.json() as { user?: Me }
    return data.user ?? null
  } catch {
    return null
  }
}
