import { fileURLToPath } from 'node:url'

/**
 * Nheb Panha Skills Registry, as a Nuxt layer.
 *
 * The portfolio adds the whole registry with one line, without changing its
 * own pages, layout or styles:
 *
 *   export default defineNuxtConfig({ extends: ['../nhebpanha-skills/packages/web'] })
 *
 * Every route, component, API path, DB table and CSS class of the layer is
 * namespaced (/skills, /api/registry/*, <Skills…>, skills_* tables, .sk-*) so
 * it cannot collide with the host app. Styling builds on the host's
 * calm-portfolio-ui tokens (bg-background, text-primary, .btn-primary, …).
 */
const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineNuxtConfig({
  $meta: { name: 'skills' },

  modules: ['@nuxtjs/tailwindcss', '@nuxt/icon', 'nuxt-auth-utils'],

  css: [here('./app/assets/css/skills.css')],

  alias: {
    '#skills-core': here('./shared/core/index.ts'),
  },

  runtimeConfig: {
    skills: {
      /** "github" (production) or "local" (read ./skills from a checkout, for development). */
      source: 'github',
      /** Repository root for the local source. Relative paths resolve from the process cwd. */
      localDir: '',
      /** Read-only GitHub token: raises the API rate limit from 60 to 5000 requests/hour. Server-only. */
      githubToken: '',
      /** Token with contents:write (and pull-requests:write) on the skills repo, for admin publishing. */
      githubWriteToken: '',
      /** Secret of the GitHub webhook that refreshes the registry on push. */
      webhookSecret: '',
      /** Comma-separated GitHub logins that may use /admin. */
      adminLogins: '',
      /** Seconds before the registry snapshot is refreshed in the background. */
      cacheTtl: 600,
      /** Which client IP header to trust for rate limiting: "none", "cloudflare" or "x-forwarded-for". */
      trustProxy: 'none',
      /** Development only: GitHub login to sign in as without OAuth (/api/registry/auth/dev). */
      devLogin: '',
    },
    oauth: {
      github: { clientId: '', clientSecret: '' },
    },
    public: {
      skills: {
        repo: 'panhanheb/myskill',
        branch: 'main',
        siteUrl: 'https://nhebpanha.cyou',
        cliName: 'panha-skills',
        npmUrl: 'https://www.npmjs.com/package/panha-skills',
      },
    },
  },

  nitro: {
    experimental: { database: true },
    // Local/Node default. On Cloudflare, override in the host app:
    //   nitro: { database: { skills: { connector: 'cloudflare-d1', options: { bindingName: 'SKILLS_DB' } } } }
    database: {
      skills: { connector: 'sqlite', options: { name: 'skills' } },
    },
  },

  routeRules: {
    '/api/registry/**': { headers: { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' } },
    '/api/registry/me/**': { headers: { 'cache-control': 'no-store' } },
    '/api/registry/admin/**': { headers: { 'cache-control': 'no-store' } },
    '/dashboard/**': { headers: { 'x-frame-options': 'DENY', 'cache-control': 'no-store' } },
    '/admin/**': { headers: { 'x-frame-options': 'DENY', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } },
  },

  icon: {
    serverBundle: { collections: ['mdi'] },
  },
})
