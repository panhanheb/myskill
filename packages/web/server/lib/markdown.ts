import MarkdownIt from 'markdown-it'

/**
 * Renders skill Markdown (SKILL.md, README.md, references) to HTML for the
 * website. Content comes from GitHub and is untrusted:
 *  - raw HTML is disabled (escaped as text), so <script> and event handlers can't run;
 *  - markdown-it's validateLink drops javascript:, vbscript:, file: and data: URLs;
 *  - relative links are rewritten to GitHub, so they can't point into this site;
 *  - external links open in a new tab with rel="noopener noreferrer nofollow ugc";
 *  - images load lazily with no referrer.
 */

export interface TocItem {
  id: string
  text: string
  level: number
}

export interface RenderOptions {
  repo: string
  /** Commit or branch the links should point at. */
  ref: string
  /** Folder of the Markdown file inside the repo, e.g. "skills/nuxt-development". */
  baseDir: string
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 80) || 'section'
}

/**
 * Resolves "../x/y.md" against a folder, and "/x/y.md" against the repository
 * root (as GitHub does); returns null if it would leave the repository.
 */
export function resolveRepoPath(baseDir: string, href: string): string | null {
  const parts = href.startsWith('/') ? [] : baseDir.split('/').filter(Boolean)
  for (const seg of href.split('/')) {
    if (seg === '' || seg === '.') continue
    if (seg === '..') {
      if (!parts.length) return null
      parts.pop()
    } else {
      parts.push(seg)
    }
  }
  return parts.join('/')
}

const isExternal = (href: string) => /^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//')

const md = new MarkdownIt({ html: false, linkify: true, typographer: false, breaks: false })

const escapeHtml = md.utils.escapeHtml

md.renderer.rules.fence = (tokens, idx) => {
  const token = tokens[idx]!
  const lang = token.info.trim().split(/\s+/)[0]?.replace(/[^\w+#.-]/g, '') ?? ''
  const label = lang ? `<span class="sk-code-lang">${escapeHtml(lang)}</span>` : ''
  return `<div class="sk-codeblock">${label}<button type="button" class="sk-copy" data-copy aria-label="Copy code">Copy</button><pre><code${lang ? ` class="language-${escapeHtml(lang)}"` : ''}>${escapeHtml(token.content)}</code></pre></div>\n`
}

md.renderer.rules.table_open = () => '<div class="sk-table"><table>\n'
md.renderer.rules.table_close = () => '</table></div>\n'

export function renderMarkdown(source: string, opts: RenderOptions): { html: string; toc: TocItem[] } {
  const env: { toc: TocItem[]; ids: Map<string, number> } = { toc: [], ids: new Map() }
  const tokens = md.parse(source, env)

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!
    if (token.type === 'heading_open') {
      const inline = tokens[i + 1]
      const text = inline?.children?.filter(c => c.type === 'text' || c.type === 'code_inline').map(c => c.content).join('') ?? ''
      const base = slugify(text)
      const n = env.ids.get(base) ?? 0
      env.ids.set(base, n + 1)
      const id = n ? `${base}-${n}` : base
      token.attrSet('id', id)
      const level = Number(token.tag.slice(1))
      if (level >= 2 && level <= 3) env.toc.push({ id, text, level })
    }
    for (const child of token.children ?? []) {
      if (child.type === 'link_open') {
        const href = String(child.attrGet('href') ?? '')
        if (href.startsWith('#')) continue
        if (isExternal(href)) {
          child.attrSet('target', '_blank')
          child.attrSet('rel', 'noopener noreferrer nofollow ugc')
        } else {
          const [path = '', hash = ''] = href.split('#')
          const resolved = resolveRepoPath(opts.baseDir, path.split('?')[0]!)
          child.attrSet('href', resolved === null
            ? '#'
            : `https://github.com/${opts.repo}/blob/${encodeURIComponent(opts.ref)}/${resolved}${hash ? `#${hash}` : ''}`)
          child.attrSet('target', '_blank')
          child.attrSet('rel', 'noopener noreferrer')
        }
      } else if (child.type === 'image') {
        const src = String(child.attrGet('src') ?? '')
        if (!isExternal(src)) {
          const resolved = resolveRepoPath(opts.baseDir, src)
          child.attrSet('src', resolved === null ? '' : `https://raw.githubusercontent.com/${opts.repo}/${encodeURIComponent(opts.ref)}/${resolved}`)
        } else if (!src.startsWith('https://')) {
          child.attrSet('src', '')
        }
        child.attrSet('loading', 'lazy')
        child.attrSet('referrerpolicy', 'no-referrer')
      }
    }
  }

  return { html: md.renderer.render(tokens, md.options, env), toc: env.toc }
}
