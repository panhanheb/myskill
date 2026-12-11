/**
 * Minimal GitHub client for the registry. Pure: takes fetch and a cache, so it
 * runs on Node and Cloudflare Workers and is unit-testable.
 *
 * Rate limits:
 *  - API calls send If-None-Match with the last ETag. A 304 answer does not
 *    count against GitHub's rate limit.
 *  - File contents come from raw.githubusercontent.com by commit SHA, which is
 *    not subject to the REST API limit and is immutable (cached forever).
 *  - When the limit is exhausted, calls fail fast with RateLimitError until
 *    the reset time instead of hammering GitHub.
 */

export class GitHubError extends Error {
  override name = 'GitHubError'
  constructor(message: string, readonly status: number) {
    super(message)
  }
}

export class RateLimitError extends GitHubError {
  override name = 'RateLimitError'
  constructor(readonly resetAt: number) {
    super(`GitHub API rate limit exceeded until ${new Date(resetAt).toISOString()}`, 429)
  }
}

export interface KeyValueCache {
  get<T>(key: string): Promise<T | null>
  set<T>(key: string, value: T): Promise<void>
}

export interface GitHubClientOptions {
  repo: string
  token?: string
  fetch?: typeof fetch
  cache?: KeyValueCache
  userAgent?: string
  apiBase?: string
  rawBase?: string
  timeoutMs?: number
}

export interface TreeEntry {
  path: string
  type: 'blob' | 'tree' | 'commit'
  sha: string
  size?: number
}

export interface RateLimitState {
  limit: number | null
  remaining: number | null
  resetAt: number | null
}

export interface FileChange {
  path: string
  /** New content, or null to delete the file. */
  content: string | null
}

const memoryCache = (): KeyValueCache => {
  const map = new Map<string, unknown>()
  return {
    get: async <T>(k: string) => (map.has(k) ? (map.get(k) as T) : null),
    set: async <T>(k: string, v: T) => void map.set(k, v),
  }
}

/** Shared per process: all clients for the same token share one view of the limit. */
const rateStates = new Map<string, RateLimitState>()

export function createGitHubClient(opts: GitHubClientOptions) {
  const doFetch = opts.fetch ?? globalThis.fetch.bind(globalThis)
  const cache = opts.cache ?? memoryCache()
  const apiBase = opts.apiBase ?? 'https://api.github.com'
  const rawBase = opts.rawBase ?? 'https://raw.githubusercontent.com'
  const timeoutMs = opts.timeoutMs ?? 10_000
  const stateKey = opts.token ? `token:${opts.token.slice(-6)}` : 'anonymous'
  const rate: RateLimitState = rateStates.get(stateKey) ?? { limit: null, remaining: null, resetAt: null }
  rateStates.set(stateKey, rate)

  const baseHeaders = (): Record<string, string> => ({
    'user-agent': opts.userAgent ?? 'nhebpanha-skills-registry',
    ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}),
  })

  function readRate(res: Response) {
    const limit = res.headers.get('x-ratelimit-limit')
    const remaining = res.headers.get('x-ratelimit-remaining')
    const reset = res.headers.get('x-ratelimit-reset')
    if (limit) rate.limit = Number(limit)
    if (remaining) rate.remaining = Number(remaining)
    if (reset) rate.resetAt = Number(reset) * 1000
  }

  async function send(url: string, init: RequestInit, attempt = 0): Promise<Response> {
    let res: Response
    try {
      res = await doFetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) })
    } catch (error) {
      if (attempt < 2) {
        await new Promise(r => setTimeout(r, 250 * 2 ** attempt))
        return send(url, init, attempt + 1)
      }
      throw new GitHubError(`GitHub request failed: ${(error as Error).message}`, 0)
    }
    if (res.status >= 500 && attempt < 2) {
      await new Promise(r => setTimeout(r, 250 * 2 ** attempt))
      return send(url, init, attempt + 1)
    }
    return res
  }

  async function api<T>(path: string, init: { method?: string; body?: unknown; conditional?: boolean } = {}): Promise<T> {
    if (rate.remaining === 0 && rate.resetAt && Date.now() < rate.resetAt) throw new RateLimitError(rate.resetAt)
    const method = init.method ?? 'GET'
    const conditional = method === 'GET' && init.conditional !== false
    const cacheKey = `etag:${path}`
    const cached = conditional ? await cache.get<{ etag: string; body: T }>(cacheKey) : null
    const res = await send(`${apiBase}${path}`, {
      method,
      headers: {
        ...baseHeaders(),
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
        ...(cached ? { 'if-none-match': cached.etag } : {}),
        ...(init.body ? { 'content-type': 'application/json' } : {}),
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
    })
    readRate(res)
    if (res.status === 304 && cached) return cached.body
    if ((res.status === 403 || res.status === 429) && (rate.remaining === 0 || res.headers.has('retry-after'))) {
      const retryAfter = Number(res.headers.get('retry-after'))
      throw new RateLimitError(retryAfter ? Date.now() + retryAfter * 1000 : rate.resetAt ?? Date.now() + 60_000)
    }
    if (!res.ok) {
      let detail = ''
      try { detail = ((await res.json()) as { message?: string }).message ?? '' } catch { /* not JSON */ }
      throw new GitHubError(`GitHub ${method} ${path} failed (${res.status})${detail ? `: ${detail}` : ''}`, res.status)
    }
    const body = (res.status === 204 ? null : await res.json()) as T
    const etag = res.headers.get('etag')
    if (conditional && etag) await cache.set(cacheKey, { etag, body })
    return body
  }

  const repoPath = `/repos/${opts.repo}`

  return {
    repo: opts.repo,
    rateLimit: (): RateLimitState => ({ ...rate }),

    /** SHA of the latest commit on a branch. */
    async headCommit(branch: string): Promise<string> {
      const data = await api<{ sha: string }>(`${repoPath}/commits/${encodeURIComponent(branch)}`)
      return data.sha
    },

    /** Every path in the repository at a commit. */
    async tree(commit: string): Promise<{ entries: TreeEntry[]; truncated: boolean }> {
      const data = await api<{ tree: TreeEntry[]; truncated: boolean }>(`${repoPath}/git/trees/${commit}?recursive=1`)
      return { entries: data.tree, truncated: data.truncated }
    },

    /** Text file from raw.githubusercontent.com, or null when it does not exist. Cached by commit. */
    async raw(ref: string, path: string, maxBytes = 2 * 1024 * 1024): Promise<string | null> {
      const immutable = /^[0-9a-f]{40}$/.test(ref)
      const key = `raw:${ref}:${path}`
      if (immutable) {
        const hit = await cache.get<{ text: string | null }>(key)
        if (hit) return hit.text
      }
      const url = `${rawBase}/${opts.repo}/${encodeURIComponent(ref)}/${path.split('/').map(encodeURIComponent).join('/')}`
      const res = await send(url, { headers: baseHeaders() })
      if (res.status === 404) {
        if (immutable) await cache.set(key, { text: null })
        return null
      }
      if (!res.ok) throw new GitHubError(`Could not read ${path} (${res.status})`, res.status)
      if (Number(res.headers.get('content-length')) > maxBytes) throw new GitHubError(`${path} is too large`, 413)
      const text = await res.text()
      if (text.length > maxBytes) throw new GitHubError(`${path} is too large`, 413)
      if (immutable) await cache.set(key, { text })
      return text
    },

    /**
     * Creates one commit that writes and deletes several files, on an existing
     * branch or a new one created from `base`. Uses the Git Data API so the
     * whole change is atomic.
     */
    async commitFiles(input: { message: string; changes: FileChange[]; branch: string; base?: string }): Promise<{ commit: string; branch: string; url: string }> {
      const from = input.base ?? input.branch
      const ref = await api<{ object: { sha: string } }>(`${repoPath}/git/ref/heads/${encodeURIComponent(from)}`, { conditional: false })
      const parent = ref.object.sha
      const parentCommit = await api<{ tree: { sha: string } }>(`${repoPath}/git/commits/${parent}`, { conditional: false })
      const tree = await api<{ sha: string }>(`${repoPath}/git/trees`, {
        method: 'POST',
        body: {
          base_tree: parentCommit.tree.sha,
          tree: input.changes.map(c => c.content === null
            ? { path: c.path, mode: '100644', type: 'blob', sha: null }
            : { path: c.path, mode: '100644', type: 'blob', content: c.content }),
        },
      })
      const commit = await api<{ sha: string; html_url: string }>(`${repoPath}/git/commits`, {
        method: 'POST',
        body: { message: input.message, tree: tree.sha, parents: [parent] },
      })
      if (input.base && input.base !== input.branch) {
        await api(`${repoPath}/git/refs`, { method: 'POST', body: { ref: `refs/heads/${input.branch}`, sha: commit.sha } })
      } else {
        await api(`${repoPath}/git/refs/heads/${encodeURIComponent(input.branch)}`, { method: 'PATCH', body: { sha: commit.sha, force: false } })
      }
      return { commit: commit.sha, branch: input.branch, url: commit.html_url }
    },

    async createPullRequest(input: { head: string; base: string; title: string; body: string }): Promise<{ url: string; number: number }> {
      const pr = await api<{ html_url: string; number: number }>(`${repoPath}/pulls`, { method: 'POST', body: input })
      return { url: pr.html_url, number: pr.number }
    },
  }
}

export type GitHubClient = ReturnType<typeof createGitHubClient>
