import { CLI_VERSION, type Context } from '../context'
import { MAX_FILE_BYTES } from '../core'
import { CliError, NotFoundError } from '../errors'
import { debug } from '../ui'

const GITHUB_HOSTS = new Set(['raw.githubusercontent.com', 'api.github.com', 'github.com'])

/** URL of a file in the skills repository, served by raw.githubusercontent.com (or a mirror). */
export function rawUrl(ctx: Context, ref: string, path: string): string {
  const segments = path.split('/').map(encodeURIComponent).join('/')
  return `${ctx.rawBase}/${ctx.repo}/${encodeURIComponent(ref)}/${segments}`
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export interface FetchOptions {
  maxBytes?: number
  timeoutMs?: number
  retries?: number
}

/**
 * Downloads a file with a timeout, a hard size cap (enforced while streaming)
 * and retries on transient errors. A GitHub token from the environment is
 * sent only to GitHub hosts.
 */
export async function fetchBytes(ctx: Context, url: string, opts: FetchOptions = {}): Promise<Uint8Array> {
  const maxBytes = opts.maxBytes ?? MAX_FILE_BYTES
  const retries = opts.retries ?? 2
  const host = new URL(url).hostname
  const headers: Record<string, string> = { 'user-agent': `panha-skills/${CLI_VERSION}` }
  const token = ctx.env.PANHA_SKILLS_GITHUB_TOKEN || ctx.env.GITHUB_TOKEN
  if (token && GITHUB_HOSTS.has(host)) headers.authorization = `Bearer ${token}`

  let lastError: unknown
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt) await sleep(300 * 2 ** (attempt - 1))
    debug(ctx, `GET ${url}${attempt ? ` (retry ${attempt})` : ''}`)
    let res: Response
    try {
      res = await ctx.fetch(url, { headers, signal: AbortSignal.timeout(opts.timeoutMs ?? 15_000) })
    } catch (error) {
      lastError = error
      continue
    }
    if (res.status === 404) throw new NotFoundError(`Not found: ${url}`)
    if (res.status === 429 || res.status >= 500) {
      lastError = new CliError(`GitHub responded ${res.status} for ${url}`)
      continue
    }
    if (!res.ok) throw new CliError(`Download failed (${res.status}) for ${url}`)

    const declared = Number(res.headers.get('content-length'))
    if (declared > maxBytes) throw new CliError(`Refusing to download ${url}: ${declared} bytes is over the ${maxBytes}-byte limit.`)

    if (!res.body) return new Uint8Array(await res.arrayBuffer())
    const reader = res.body.getReader()
    const chunks: Uint8Array[] = []
    let total = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > maxBytes) {
        await reader.cancel()
        throw new CliError(`Refusing to download ${url}: larger than ${maxBytes} bytes.`)
      }
      chunks.push(value)
    }
    const out = new Uint8Array(total)
    let offset = 0
    for (const c of chunks) {
      out.set(c, offset)
      offset += c.byteLength
    }
    return out
  }
  const reason = lastError instanceof Error ? lastError.message : String(lastError)
  throw new CliError(`Could not reach ${host}: ${reason}`, 'Check your internet connection and try again.')
}

export async function fetchJson(ctx: Context, url: string, opts: FetchOptions = {}): Promise<unknown> {
  const bytes = await fetchBytes(ctx, url, { maxBytes: 5 * 1024 * 1024, ...opts })
  try {
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    throw new CliError(`Invalid JSON from ${url}`)
  }
}
