import { homedir } from 'node:os'
import { isValidRef, isValidRepo } from './core'
import { CliError } from './errors'

declare const __CLI_VERSION__: string
export const CLI_VERSION = typeof __CLI_VERSION__ === 'string' ? __CLI_VERSION__ : '0.0.0-dev'

export const DEFAULT_REPO = 'panhanheb/myskill'
export const DEFAULT_REF = 'main'
export const DEFAULT_RAW_BASE = 'https://raw.githubusercontent.com'
export const DEFAULT_API_BASE = 'https://nhebpanha.cyou'

/**
 * Everything a command needs from the outside world. Commands receive it
 * instead of reading globals, so tests can point them at temp folders and a
 * fake fetch.
 */
export interface Context {
  repo: string
  ref: string
  cwd: string
  home: string
  env: Record<string, string | undefined>
  platform: NodeJS.Platform
  rawBase: string
  apiBase: string
  fetch: typeof fetch
  interactive: boolean
  json: boolean
  yes: boolean
  verbose: boolean
}

/** Only https, or plain http to localhost (for local testing), is accepted for download hosts. */
export function checkBaseUrl(value: string, name: string): string {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new CliError(`${name} is not a valid URL: ${value}`)
  }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) {
    throw new CliError(`${name} must use https:// (got ${url.protocol}).`)
  }
  if (url.username || url.password) throw new CliError(`${name} must not contain credentials.`)
  return url.toString().replace(/\/+$/, '')
}

export interface ContextOptions {
  repo?: string
  ref?: string
  json?: boolean
  yes?: boolean
  verbose?: boolean
}

export function createContext(opts: ContextOptions = {}, overrides: Partial<Context> = {}): Context {
  const env = overrides.env ?? process.env
  const repo = opts.repo ?? env.PANHA_SKILLS_REPO ?? DEFAULT_REPO
  const ref = opts.ref ?? env.PANHA_SKILLS_REF ?? DEFAULT_REF
  if (!isValidRepo(repo)) throw new CliError(`Invalid repository "${repo}". Use owner/repo.`)
  if (!isValidRef(ref)) throw new CliError(`Invalid git ref "${ref}".`)
  const json = opts.json ?? false
  const interactive = !json && !!process.stdin.isTTY && !!process.stdout.isTTY && !env.CI
  return {
    repo,
    ref,
    cwd: process.cwd(),
    home: homedir(),
    env,
    platform: process.platform,
    rawBase: checkBaseUrl(env.PANHA_SKILLS_RAW_BASE ?? DEFAULT_RAW_BASE, 'PANHA_SKILLS_RAW_BASE'),
    apiBase: checkBaseUrl(env.PANHA_SKILLS_API ?? DEFAULT_API_BASE, 'PANHA_SKILLS_API'),
    fetch: globalThis.fetch.bind(globalThis),
    interactive,
    json,
    yes: opts.yes ?? false,
    verbose: opts.verbose ?? !!env.PANHA_SKILLS_DEBUG,
    ...overrides,
  }
}
