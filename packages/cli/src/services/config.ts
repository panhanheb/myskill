import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Context } from '../context'

/** Per-OS folder for the CLI's own config and cache (never inside a project). */
export function configDir(ctx: Pick<Context, 'env' | 'home' | 'platform'>): string {
  if (ctx.env.PANHA_SKILLS_HOME) return ctx.env.PANHA_SKILLS_HOME
  if (ctx.platform === 'win32') return join(ctx.env.APPDATA || join(ctx.home, 'AppData', 'Roaming'), 'panha-skills')
  if (ctx.platform === 'darwin') return join(ctx.home, 'Library', 'Application Support', 'panha-skills')
  return join(ctx.env.XDG_CONFIG_HOME || join(ctx.home, '.config'), 'panha-skills')
}

export function cacheDir(ctx: Pick<Context, 'env' | 'home' | 'platform'>): string {
  return join(configDir(ctx), 'cache')
}

export interface CliConfig {
  /** Personal API token from the website dashboard, used to sync installs. */
  token?: string
  login?: string
}

const file = (ctx: Context) => join(configDir(ctx), 'config.json')

export async function readConfig(ctx: Context): Promise<CliConfig> {
  try {
    const data = JSON.parse(await readFile(file(ctx), 'utf8')) as CliConfig
    return typeof data === 'object' && data ? data : {}
  } catch {
    return {}
  }
}

export async function writeConfig(ctx: Context, config: CliConfig): Promise<void> {
  await mkdir(configDir(ctx), { recursive: true })
  // 0o600: the token is readable only by the current user (ignored on Windows, where %APPDATA% is per-user).
  await writeFile(file(ctx), `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 })
}

export async function clearConfig(ctx: Context): Promise<void> {
  await rm(file(ctx), { force: true })
}

/** Token from env (for CI) or from `panha-skills login`. */
export async function getToken(ctx: Context): Promise<string | undefined> {
  return ctx.env.PANHA_SKILLS_TOKEN || (await readConfig(ctx)).token
}
