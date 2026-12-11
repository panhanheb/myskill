import { describe, expect, it } from 'vitest'
import { renderMarkdown, resolveRepoPath } from '../../server/lib/markdown'

const opts = { repo: 'o/r', ref: 'abc123', baseDir: 'skills/demo' }
const html = (md: string) => renderMarkdown(md, opts).html

describe('renderMarkdown', () => {
  it('never passes raw HTML through', () => {
    const out = html('<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n<iframe src="https://x"></iframe>')
    // Only escaped text survives: no real <script>, <img onerror> or <iframe> element.
    expect(out).not.toMatch(/<script|<img src=x|<iframe/i)
    expect(out).toContain('&lt;script&gt;')
  })

  it('drops javascript:, data: and vbscript: links', () => {
    for (const url of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,<b>x</b>', 'vbscript:msgbox(1)']) {
      expect(html(`[click](${url})`)).not.toMatch(/href="(?:javascript|data|vbscript):/i)
    }
  })

  it('hardens external links and lazy-loads images without a referrer', () => {
    const out = html('[ext](https://example.com) ![pic](https://example.com/a.png)')
    expect(out).toContain('rel="noopener noreferrer nofollow ugc"')
    expect(out).toContain('target="_blank"')
    expect(out).toContain('loading="lazy"')
    expect(out).toContain('referrerpolicy="no-referrer"')
  })

  it('rewrites relative links to GitHub at the pinned commit, and refuses to escape the repo', () => {
    expect(html('[ref](references/testing.md)')).toContain('href="https://github.com/o/r/blob/abc123/skills/demo/references/testing.md"')
    expect(html('![img](./img/a.png)')).toContain('src="https://raw.githubusercontent.com/o/r/abc123/skills/demo/img/a.png"')
    expect(html('[up](../../../../etc/passwd)')).toContain('href="#"')
  })

  it('removes plain-http images (mixed content)', () => {
    expect(html('![a](http://example.com/a.png)')).not.toContain('http://example.com/a.png')
  })

  it('builds a table of contents with unique heading ids', () => {
    const { html: out, toc } = renderMarkdown('# Title\n\n## Setup\n\n## Setup\n\n### Deep\n', opts)
    expect(toc.map(t => t.id)).toEqual(['setup', 'setup-1', 'deep'])
    expect(out).toContain('id="setup-1"')
  })

  it('escapes code and adds a copy button', () => {
    const out = html('```html\n<b>x</b>\n```')
    expect(out).toContain('&lt;b&gt;x&lt;/b&gt;')
    expect(out).toContain('sk-copy')
  })
})

describe('resolveRepoPath', () => {
  it('resolves within the repository only', () => {
    expect(resolveRepoPath('skills/demo', 'a/b.md')).toBe('skills/demo/a/b.md')
    expect(resolveRepoPath('skills/demo', '../other/SKILL.md')).toBe('skills/other/SKILL.md')
    expect(resolveRepoPath('skills/demo', '../../../x')).toBeNull()
    expect(resolveRepoPath('skills/demo', '/abs')).toBe('abs')
  })
})
