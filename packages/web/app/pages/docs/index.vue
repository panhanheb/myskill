<template>
  <div>
    <SkillsPageHero
      eyebrow="Documentation"
      title="Install, use and publish skills"
      lead="Everything about the registry: the panha-skills CLI, where each agent reads skills from, the SKILL.md format, publishing, and the public API."
      :crumbs="[{ label: 'Skills', to: '/skills' }, { label: 'Docs' }]"
    />

    <div class="container-page grid gap-12 pb-24 lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside class="hidden lg:block">
        <nav class="sticky top-24" aria-label="On this page">
          <p class="eyebrow">On this page</p>
          <ul class="mt-3 space-y-1 border-l border-line text-sm">
            <li v-for="s in sections" :key="s.id">
              <a :href="`#${s.id}`" :class="['-ml-px block border-l-2 py-1 pl-3 transition-colors', active === s.id ? 'border-primary text-on-surface' : 'border-transparent text-on-surface-variant hover:text-on-surface']">{{ s.label }}</a>
            </li>
          </ul>
        </nav>
      </aside>

      <article class="sk-prose max-w-3xl">
        <section id="getting-started" data-doc-section>
          <h2 class="!mt-0 !border-0 !pt-0">Getting started</h2>
          <p>
            A <strong>skill</strong> is a folder with a <code>SKILL.md</code> file: instructions, plus optional references and templates, that an AI coding agent
            loads when a task matches. Skills follow the open <a href="https://agentskills.io/specification" target="_blank" rel="noopener">Agent Skills specification</a>,
            so the same folder works in Claude Code, Cursor, Codex, OpenCode, GitHub Copilot, Gemini CLI and others.
          </p>
          <p>Install one from this registry with a single command. You need Node.js 20 or newer; nothing is installed globally.</p>
          <SkillsCodeBlock lang="bash" :code="`npx ${cli} add flutter-development`" />
          <p>
            The CLI asks which agents to install for (it detects the ones you use) and whether to install for this project or for every project.
            Start a new agent session afterwards: agents read skills when a session starts.
          </p>
        </section>

        <section id="npx-skills" data-doc-section>
          <h2>Using npx skills</h2>
          <p>
            The registry is a plain GitHub repository, so the community <code>skills</code> CLI works too. It installs every skill in the repository unless you pick
            one with <code>--skill</code>:
          </p>
          <SkillsCodeBlock lang="bash" :code="`npx skills add ${repo}\nnpx skills add ${repo} --skill nuxt-development`" />
          <p>
            Use <code>{{ cli }}</code> when you want hash-verified downloads, update checks and protection for files you edited; use <code>npx skills</code> if you
            already have it in your workflow.
          </p>
        </section>

        <section id="cli" data-doc-section>
          <h2>CLI reference</h2>
          <p>
            Run any command with <code>npx {{ cli }}</code>, or install it once with <code>npm i -g {{ cli }}</code>. Add <code>--help</code> to a command for details.
          </p>
          <div class="sk-table">
            <table>
              <thead><tr><th scope="col">Command</th><th scope="col">What it does</th></tr></thead>
              <tbody>
                <tr v-for="c in commands" :key="c.cmd">
                  <td class="whitespace-nowrap"><code>{{ c.cmd }}</code></td>
                  <td>{{ c.desc }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h3>Options</h3>
          <div class="sk-table">
            <table>
              <thead><tr><th scope="col">Option</th><th scope="col">Applies to</th><th scope="col">Meaning</th></tr></thead>
              <tbody>
                <tr v-for="o in options" :key="o.flag">
                  <td class="whitespace-nowrap"><code>{{ o.flag }}</code></td>
                  <td class="whitespace-nowrap">{{ o.on }}</td>
                  <td>{{ o.desc }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h3>Examples</h3>
          <SkillsCodeBlock
            lang="bash"
            :code="`# Several skills, for Claude Code and Cursor, in this project
npx ${cli} add nuxt-development portfolio-development -a claude-code,cursor -p

# Every agent this machine uses, for all projects, without prompts (CI)
npx ${cli} add image-processing --agent all --global --yes

# See what would change, then update everything that is outdated
npx ${cli} update --dry-run
npx ${cli} update`"
          />

          <h3>Safety rules the CLI follows</h3>
          <ul>
            <li>Skill names are validated before any request is made, and every file path in the registry is checked so it cannot leave the skill folder.</li>
            <li>Every downloaded file must match the SHA-256 recorded in the registry index, and <code>SKILL.md</code> must declare the requested name. One mismatch aborts the install and nothing is written.</li>
            <li>Files are written to a temporary folder first and swapped in at the end. Symlinks in the target are replaced, never followed.</li>
            <li>It never overwrites a folder it did not install, or a skill you edited, unless you confirm or pass <code>--force</code>. <code>--yes</code> alone does not overwrite your changes.</li>
            <li>It never runs anything it downloads. Skills that ship scripts are flagged on their page, in <code>info</code>, and again after install.</li>
          </ul>

          <h3>Environment variables</h3>
          <div class="sk-table">
            <table>
              <thead><tr><th scope="col">Variable</th><th scope="col">Meaning</th></tr></thead>
              <tbody>
                <tr v-for="e in envVars" :key="e.name">
                  <td class="whitespace-nowrap"><code>{{ e.name }}</code></td>
                  <td>{{ e.desc }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section id="agents" data-doc-section>
          <h2>Supported agents</h2>
          <p>
            Agents do not share one skills folder. The CLI installs into the folder each agent documents. When two agents read the same folder,
            the skill is written once.
          </p>
          <div class="sk-table">
            <table>
              <thead>
                <tr><th scope="col">Agent</th><th scope="col"><code>--agent</code></th><th scope="col">Project folder</th><th scope="col">Global folder</th></tr>
              </thead>
              <tbody>
                <tr v-for="a in AGENTS" :key="a.id">
                  <td>
                    <a :href="a.docsUrl" target="_blank" rel="noopener">{{ a.name }}</a>
                    <span v-if="a.note" class="mt-1 block text-xs">{{ a.note }}</span>
                    <span v-if="a.alsoReads?.length" class="mt-1 block text-xs">Also reads {{ a.alsoReads.join(', ') }}</span>
                  </td>
                  <td><code>{{ a.id }}</code></td>
                  <td class="whitespace-nowrap"><code>{{ a.projectDir }}</code></td>
                  <td class="whitespace-nowrap"><code>{{ displayGlobalDir(a) }}</code></td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            On Windows, <code>~</code> is your user folder (<code>%USERPROFILE%</code>). Run <code>npx {{ cli }} agents</code> to see the exact folders on your
            machine and which agents were detected.
          </p>
        </section>

        <section id="skill-format" data-doc-section>
          <h2>SKILL.md format</h2>
          <p>
            A skill lives in <code>skills/&lt;name&gt;/</code>. <code>SKILL.md</code> starts with YAML frontmatter, followed by the instructions in Markdown.
            The registry reads its own fields from <code>metadata</code>, so the file stays valid for every agent.
          </p>
          <SkillsCodeBlock lang="markdown" :code="example" />
          <div class="sk-table">
            <table>
              <thead><tr><th scope="col">Field</th><th scope="col">Rules</th></tr></thead>
              <tbody>
                <tr v-for="f in fields" :key="f.field">
                  <td class="whitespace-nowrap"><code>{{ f.field }}</code></td>
                  <td>{{ f.rule }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            Keep <code>SKILL.md</code> under 500 lines and move detail into <code>references/*.md</code>, which the agent reads only when needed. An optional
            <code>CHANGELOG.md</code> using <a href="https://keepachangelog.com" target="_blank" rel="noopener">Keep a Changelog</a> headings
            (<code>## [1.1.0] - 2026-12-01</code>) appears on the skill page.
          </p>
          <p>
            Allowed files: Markdown, text, JSON, YAML, TOML, CSV, common source files and images, up to 1 MiB each, 200 files and 5 MiB per skill. The validator
            rejects hidden Unicode direction characters and warns about pipe-to-shell commands, destructive commands and prompt-injection phrases.
          </p>
        </section>

        <section id="publish" data-doc-section>
          <h2>Publishing a skill</h2>
          <ol>
            <li>Fork <a :href="`https://github.com/${repo}`" target="_blank" rel="noopener">{{ repo }}</a> and add <code>skills/your-skill/SKILL.md</code>. The folder name must equal <code>name</code>.</li>
            <li>Validate locally: <code>npm install</code>, then <code>npm run registry:validate</code>.</li>
            <li>Open a pull request. CI validates every skill; after merge it rebuilds <code>registry/skills.json</code> with file hashes and versions.</li>
            <li>The site picks up the change within seconds (push webhook) or within ten minutes (cache).</li>
          </ol>
          <p>
            To release a new version, raise <code>metadata.version</code> following <a href="https://semver.org" target="_blank" rel="noopener">semver</a> and add a
            changelog entry. Users see the update in <code>npx {{ cli }} list --outdated</code> and on their dashboard.
          </p>
          <p>
            Maintainers can do all of this from the admin page: edit <code>SKILL.md</code> with live validation, bump the version, write changelog notes and
            commit directly or open a pull request.
          </p>
        </section>

        <section id="api" data-doc-section>
          <h2>Registry API</h2>
          <p>
            Public, read-only JSON endpoints. No key is needed; requests are rate-limited per IP (240 per minute) and responses are cached at the edge for 30 to
            60 seconds. The raw index is also available as
            <a :href="`https://raw.githubusercontent.com/${repo}/main/registry/skills.json`" target="_blank" rel="noopener">registry/skills.json</a>.
          </p>
          <div class="sk-table">
            <table>
              <thead><tr><th scope="col">Endpoint</th><th scope="col">Returns</th></tr></thead>
              <tbody>
                <tr v-for="e in endpoints" :key="e.path">
                  <td class="whitespace-nowrap"><code>{{ e.path }}</code></td>
                  <td>{{ e.desc }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <SkillsCodeBlock lang="bash" :code="`curl '${site}/api/registry/skills?q=flutter&sort=popular&pageSize=5'`" />
        </section>

        <section id="security" data-doc-section>
          <h2>Security</h2>
          <ul>
            <li><strong>Skills are instructions, not programs.</strong> Neither the site nor the CLI executes anything from a skill. Read a skill before you install it, especially one that ships scripts: your agent may run them when it follows the instructions.</li>
            <li><strong>Everything from GitHub is validated.</strong> Frontmatter is parsed with a strict YAML schema, file paths are checked against traversal, and rendered Markdown never includes raw HTML.</li>
            <li><strong>Downloads are pinned.</strong> The CLI downloads files by commit and checks each one against its SHA-256.</li>
            <li><strong>Accounts.</strong> GitHub sign-in asks for no permissions beyond your public profile. CLI tokens are stored only as hashes, can be revoked from your dashboard, and cannot reach admin endpoints.</li>
          </ul>
          <p>Report a vulnerability privately through <a :href="`https://github.com/${repo}/security/advisories/new`" target="_blank" rel="noopener">GitHub security advisories</a>.</p>
        </section>

        <section id="telemetry" data-doc-section>
          <h2>Install counts and privacy</h2>
          <p>
            After a successful install the CLI sends the skill name, its version, the agent ids and the CLI version, so the registry can show install counts.
            No paths, user names or machine identifiers are sent, and the server stores only a daily count per skill.
          </p>
          <p>Turn it off with either variable:</p>
          <SkillsCodeBlock lang="bash" code="export PANHA_SKILLS_TELEMETRY=0   # or DO_NOT_TRACK=1" />
          <p>
            If you run <code>npx {{ cli }} login</code> with a token from your <NuxtLink to="/dashboard">dashboard</NuxtLink>, installs and removals are also
            added to your own installed list. That sync is opt-in and uses only your token.
          </p>
        </section>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
import { AGENTS, displayGlobalDir } from '#skills-core'

definePageMeta({ layout: 'skills' })

const cfg = useRuntimeConfig().public.skills
const repo = cfg.repo
const cli = cfg.cliName
const site = cfg.siteUrl

const sections = [
  { id: 'getting-started', label: 'Getting started' },
  { id: 'npx-skills', label: 'Using npx skills' },
  { id: 'cli', label: 'CLI reference' },
  { id: 'agents', label: 'Supported agents' },
  { id: 'skill-format', label: 'SKILL.md format' },
  { id: 'publish', label: 'Publishing' },
  { id: 'api', label: 'Registry API' },
  { id: 'security', label: 'Security' },
  { id: 'telemetry', label: 'Privacy' },
]

const commands = [
  { cmd: 'search [query]', desc: 'Search the registry. Filter with --category and --tag.' },
  { cmd: 'list', desc: 'List skills installed for your agents; --outdated shows only those with a newer version.' },
  { cmd: 'info <skill>', desc: 'Show version, author, files and install commands for one skill.' },
  { cmd: 'add <skill...>', desc: 'Install one or more skills. Aliases: install, i.' },
  { cmd: 'update [skill...]', desc: 'Update installed skills (all when no name is given). Keeps your edits unless you confirm.' },
  { cmd: 'remove <skill...>', desc: 'Remove installed skills. Aliases: rm, uninstall.' },
  { cmd: 'agents', desc: 'Show supported agents, their folders on this machine, and which are detected.' },
  { cmd: 'login / logout', desc: 'Store or delete a personal token so installs sync to your dashboard.' },
]

const options = [
  { flag: '-a, --agent <ids>', on: 'add, list, update, remove', desc: 'Agents to target: comma-separated ids, or all. Default: detected agents, or a prompt.' },
  { flag: '-p, --project', on: 'add, list, update, remove', desc: 'Use the project folder (current directory).' },
  { flag: '-g, --global', on: 'add, list, update, remove', desc: 'Use the folder for all your projects.' },
  { flag: '-f, --force', on: 'add, update', desc: 'Replace folders that have local changes or were not installed by the CLI.' },
  { flag: '--dry-run', on: 'add, update', desc: 'Show the plan and write nothing.' },
  { flag: '-y, --yes', on: 'all', desc: 'Skip confirmation prompts. Does not imply --force.' },
  { flag: '--json', on: 'all', desc: 'Machine-readable output.' },
  { flag: '--repo <owner/name>', on: 'all', desc: 'Use another registry repository.' },
  { flag: '--ref <branch|tag|sha>', on: 'all', desc: 'Use a branch, tag or commit of the registry.' },
]

const envVars = [
  { name: 'PANHA_SKILLS_REPO', desc: `Registry repository (default ${repo}).` },
  { name: 'PANHA_SKILLS_REF', desc: 'Branch, tag or commit to read (default main).' },
  { name: 'PANHA_SKILLS_TOKEN', desc: 'Personal token for install sync; overrides the one saved by login.' },
  { name: 'GITHUB_TOKEN', desc: 'Optional, raises GitHub rate limits. Sent only to GitHub hosts.' },
  { name: 'PANHA_SKILLS_TELEMETRY=0', desc: 'Disable anonymous install counts (DO_NOT_TRACK=1 works too).' },
  { name: 'NO_COLOR', desc: 'Disable colours.' },
]

const fields = [
  { field: 'name', rule: 'Required. 1 to 64 characters: lowercase letters, digits and single hyphens. Must equal the folder name.' },
  { field: 'description', rule: 'Required. Up to 1024 characters: what the skill does and when to use it. Agents choose skills from this text.' },
  { field: 'license', rule: 'Optional. SPDX id or a file name, e.g. MIT.' },
  { field: 'compatibility', rule: 'Optional. Up to 500 characters about required tools or environments.' },
  { field: 'metadata.version', rule: 'Registry: semver, e.g. 1.2.0. Defaults to 0.0.0.' },
  { field: 'metadata.title', rule: 'Registry: display name. Defaults to the name in title case.' },
  { field: 'metadata.category', rule: 'Registry: category slug, e.g. web, mobile, ai. Defaults to general.' },
  { field: 'metadata.tags', rule: 'Registry: comma-separated tags.' },
  { field: 'metadata.author', rule: 'Registry: author name.' },
]

const endpoints = [
  { path: 'GET /api/registry/skills', desc: 'Paginated skills. Query: q, category, tag, sort (relevance, popular, recent, name), page, pageSize (max 48).' },
  { path: 'GET /api/registry/skills/:name', desc: 'One skill: metadata, files, changelog, rendered instructions, related skills and install commands.' },
  { path: 'GET /api/registry/search?q=', desc: 'Fast typeahead results (up to 20).' },
  { path: 'GET /api/registry/categories', desc: 'Categories with skill counts.' },
  { path: 'GET /api/registry/stats', desc: 'Totals: skills, categories, installs, authors and the source commit.' },
]

const example = `---
name: nuxt-development
description: Build Nuxt 4 apps with the Composition API, server routes and SEO. Use when creating or changing a Nuxt project.
license: MIT
metadata:
  title: "Nuxt Development"
  version: "1.0.0"
  author: "Nheb Panha"
  category: "web"
  tags: "nuxt, vue, typescript"
---

# Nuxt Development

## When to use
...`

// Highlight the section being read in the sidebar.
const active = ref('getting-started')
let observer: IntersectionObserver | undefined
onBeforeUnmount(() => observer?.disconnect())
onMounted(() => {
  observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
      if (visible) active.value = visible.target.id
    },
    { rootMargin: '-96px 0px -60% 0px' },
  )
  document.querySelectorAll('[data-doc-section]').forEach(el => observer!.observe(el))
})

useSeoMeta({
  title: 'Documentation',
  description: 'Install agent skills with the panha-skills CLI or npx skills, see where each AI agent reads skills from, and publish your own SKILL.md.',
})
</script>
