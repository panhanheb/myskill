<template>
  <div>
    <SkillsPageHero
      eyebrow="About"
      title="Skills that make AI agents better at real work"
      lead="Nheb Panha Skills is an open registry of Agent Skills: tested instructions for Flutter, Nuxt, C++ AI, image processing and portfolio work, installable into any major coding agent with one command."
      :crumbs="[{ label: 'Skills', to: '/skills' }, { label: 'About' }]"
    >
      <div class="flex flex-wrap gap-3">
        <NuxtLink to="/skills" class="btn-primary">Browse skills</NuxtLink>
        <a :href="`https://github.com/${cfg.repo}`" target="_blank" rel="noopener" class="btn-secondary">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">code</span> Source on GitHub
        </a>
      </div>
    </SkillsPageHero>

    <div class="container-page space-y-20 pb-24">
      <section v-if="stats" aria-label="Registry in numbers" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div v-for="(item, i) in numbers" :key="item.label" v-sk-reveal class="sk-glass-card p-6" :style="{ '--d': `${i * 60}ms` }">
          <p class="text-3xl font-semibold tracking-tight text-on-surface">{{ item.value }}</p>
          <p class="mt-1 text-sm text-on-surface-variant">{{ item.label }}</p>
        </div>
      </section>

      <section class="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div>
          <p class="eyebrow">Why</p>
          <h2 class="mt-3 text-2xl font-semibold tracking-tight text-on-surface sm:text-3xl">Agents are only as good as the context you give them</h2>
        </div>
        <div class="space-y-4 text-base leading-relaxed text-on-surface-variant">
          <p>
            Coding agents are fast, but they don't know your conventions: how you structure a Flutter feature, which Nuxt patterns you trust, how you profile
            an inference loop in C++. A skill writes that knowledge down once, in plain Markdown, and every agent session can use it.
          </p>
          <p>
            These skills come from shipping real projects. Each one is versioned, reviewed before release, and published in the open, so you can read exactly
            what your agent will be told before you install it.
          </p>
        </div>
      </section>

      <section>
        <p class="eyebrow">Principles</p>
        <div class="mt-6 grid gap-4 md:grid-cols-3">
          <div v-for="(p, i) in principles" :key="p.title" v-sk-reveal v-sk-tilt class="card p-6" :style="{ '--d': `${i * 80}ms` }">
            <span class="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
              <span class="material-symbols-outlined text-[22px]" aria-hidden="true">{{ p.icon }}</span>
            </span>
            <h3 class="mt-4 text-base font-semibold text-on-surface">{{ p.title }}</h3>
            <p class="mt-2 text-sm leading-relaxed text-on-surface-variant">{{ p.body }}</p>
          </div>
        </div>
      </section>

      <section class="sk-glass-card grid gap-8 p-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-10">
        <div>
          <p class="eyebrow">Built by</p>
          <h2 class="mt-3 text-2xl font-semibold tracking-tight text-on-surface">Nheb Panha</h2>
          <p class="mt-3 max-w-2xl text-on-surface-variant">
            Developer behind this registry and the projects these skills come from. Suggestions, fixes and new skills are welcome as issues or pull requests.
          </p>
        </div>
        <div class="flex flex-wrap gap-3">
          <NuxtLink to="/" class="btn-secondary">Portfolio</NuxtLink>
          <a :href="`https://github.com/${cfg.repo}/issues/new`" target="_blank" rel="noopener" class="btn-secondary">Suggest a skill</a>
          <NuxtLink to="/docs#publish" class="btn-primary">Publish a skill</NuxtLink>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'skills' })

const cfg = useRuntimeConfig().public.skills
const { data: stats } = await useFetch<{ skills: number; categories: number; installs: number; authors: number }>('/api/registry/stats', { key: 'skills-stats' })

const numbers = computed(() => (stats.value
  ? [
      { label: 'Skills', value: skFmt.count(stats.value.skills) },
      { label: 'Categories', value: skFmt.count(stats.value.categories) },
      { label: 'Installs', value: skFmt.count(stats.value.installs) },
      { label: 'Supported agents', value: '6+' },
    ]
  : []))

const principles = [
  { icon: 'lock', title: 'Safe by default', body: 'Downloads are pinned to a commit and checked against SHA-256 hashes. Nothing from a skill is ever executed by the registry or the CLI.' },
  { icon: 'hub', title: 'Works with every agent', body: 'One open format (Agent Skills), installed into the folder each agent actually reads: Claude Code, Cursor, Codex, OpenCode, Copilot, Gemini CLI.' },
  { icon: 'public', title: 'Open and versioned', body: 'Every skill is plain Markdown on GitHub with semantic versions and a changelog, so updates are visible and reversible.' },
]

useSeoMeta({
  title: 'About',
  description: 'Nheb Panha Skills is an open registry of Agent Skills for Flutter, Nuxt, C++ AI, image processing and portfolio development.',
})
</script>
