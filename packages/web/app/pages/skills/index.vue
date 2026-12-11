<template>
  <div>
    <SkillsPageHero
      eyebrow="Agent Skills registry"
      title="Skills for your AI coding agents"
      lead="Reusable, versioned instructions for Claude Code, Cursor, Codex, OpenCode and more. Published on GitHub, installed with one command."
    >
      <div class="max-w-2xl">
        <SkillsSearchBox :model-value="q" large @update:model-value="setQuery({ q: $event || undefined, page: undefined })" />
        <div class="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-on-surface-variant">
          <span class="inline-flex items-center gap-1.5"><span class="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">extension</span>{{ stats?.skills ?? '–' }} skills</span>
          <span class="inline-flex items-center gap-1.5"><span class="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">category</span>{{ stats?.categories ?? '–' }} categories</span>
          <span class="inline-flex items-center gap-1.5"><span class="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">download</span>{{ skFmt.count(stats?.installs ?? 0) }} installs</span>
        </div>
      </div>
      <div class="mt-8 max-w-xl">
        <SkillsCommandBox command="npx panha-skills add flutter-development" />
      </div>
    </SkillsPageHero>

    <section v-if="showFeatured" class="container-page" aria-labelledby="featured-heading">
      <div class="flex items-end justify-between gap-4">
        <h2 id="featured-heading" class="text-lg font-semibold tracking-tight text-on-surface">Featured</h2>
      </div>
      <div class="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <SkillsCard v-for="(skill, i) in data!.featured.slice(0, 3)" :key="skill.name" v-sk-reveal="i * 70" :skill="skill" />
      </div>
    </section>

    <section class="container-page mt-14" aria-labelledby="all-heading">
      <div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 id="all-heading" class="text-lg font-semibold tracking-tight text-on-surface">
            {{ q ? `Results for “${q}”` : category ? categoryTitle(category) : 'All skills' }}
          </h2>
          <p class="mt-1 text-sm text-on-surface-variant" aria-live="polite">
            {{ data ? `${data.total} skill${data.total === 1 ? '' : 's'}` : 'Loading…' }}
          </p>
        </div>
        <label class="flex items-center gap-2 text-sm text-on-surface-variant">
          Sort by
          <select :value="sort" class="input !w-auto !py-2 !pr-9" @change="setQuery({ sort: ($event.target as HTMLSelectElement).value, page: undefined })">
            <option v-if="q" value="relevance">Relevance</option>
            <option value="popular">Most installed</option>
            <option value="recent">Recently updated</option>
            <option value="name">Name</option>
          </select>
        </label>
      </div>

      <div class="mt-5">
        <SkillsCategoryChips
          :model-value="category"
          :categories="chipCategories"
          :total="chipTotal"
          @update:model-value="setQuery({ category: $event || undefined, page: undefined })"
        />
      </div>

      <div class="mt-8">
        <SkillsEmptyState v-if="error" tone="error" icon="cloud_off" title="Couldn't load skills" :body="skillsErrorMessage(error)">
          <button type="button" class="btn-secondary" @click="refresh()">Try again</button>
        </SkillsEmptyState>
        <div v-else-if="status === 'pending' && !data" class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <SkillsCardSkeleton v-for="i in 6" :key="i" />
        </div>
        <SkillsEmptyState
          v-else-if="data && !data.items.length"
          title="No skills match"
          body="Try a shorter search, another category, or browse everything."
        >
          <button type="button" class="btn-secondary" @click="setQuery({ q: undefined, category: undefined, page: undefined })">Clear filters</button>
        </SkillsEmptyState>
        <div v-else-if="data" class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" :class="{ 'opacity-60 transition-opacity': status === 'pending' }">
          <SkillsCard v-for="(skill, i) in data.items" :key="skill.name" v-sk-reveal="Math.min(i, 5) * 70" :skill="skill" />
        </div>
      </div>

      <div class="mt-10">
        <SkillsPagination v-if="data" :page="data.page" :pages="data.pages" @update:page="setQuery({ page: $event > 1 ? String($event) : undefined }); scrollToList()" />
      </div>
    </section>

    <section class="container-page mt-20">
      <div class="card relative grid gap-8 overflow-hidden p-8 md:grid-cols-2 md:p-10">
        <div class="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/20 blur-3xl" aria-hidden="true" />
        <div class="relative">
          <span class="eyebrow">Publish</span>
          <h2 class="mt-3 text-2xl font-semibold tracking-tight text-on-surface">Share a skill in one pull request</h2>
          <p class="mt-3 text-sm leading-relaxed text-on-surface-variant">
            Add a folder with a SKILL.md to the skills repository. It is validated in CI, listed here within minutes,
            and installable from every supported agent.
          </p>
          <div class="mt-6 flex flex-wrap gap-3">
            <NuxtLink to="/docs#publish" class="btn-primary group">
              How to publish
              <span class="material-symbols-outlined text-[18px] transition-transform group-hover:translate-x-0.5" aria-hidden="true">arrow_forward</span>
            </NuxtLink>
            <a :href="`https://github.com/${cfg.repo}`" target="_blank" rel="noopener" class="btn-secondary">
              <Icon name="mdi:github" class="h-4 w-4" aria-hidden="true" /> Repository
            </a>
          </div>
        </div>
        <div class="relative space-y-2 self-center">
          <SkillsCommandBox command="npx panha-skills search" />
          <SkillsCommandBox command="npx panha-skills update" />
          <SkillsCommandBox :command="`npx skills add ${cfg.repo}`" />
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { CategoryInfo, SearchResult, SkillSummary } from '#skills-core'

definePageMeta({ layout: 'skills' })

const cfg = useRuntimeConfig().public.skills
const route = useRoute()
const router = useRouter()

const str = (v: unknown) => (typeof v === 'string' ? v : '')
const q = computed(() => str(route.query.q))
const category = computed(() => str(route.query.category))
const sort = computed(() => str(route.query.sort) || (q.value ? 'relevance' : 'popular'))
const page = computed(() => Math.max(1, Number(route.query.page) || 1))

function setQuery(patch: Record<string, string | undefined>) {
  const next = { ...route.query, ...patch }
  for (const k of Object.keys(next)) if (next[k] === undefined || next[k] === '') delete next[k]
  router.replace({ query: next })
}

type ListResponse = SearchResult & { featured: SkillSummary[] }
const { data, status, error, refresh } = await useFetch<ListResponse>('/api/registry/skills', {
  query: computed(() => ({ q: q.value || undefined, category: category.value || undefined, sort: sort.value, page: page.value, pageSize: 12 })),
})
const { data: categories } = await useFetch<CategoryInfo[]>('/api/registry/categories')
const { data: stats } = await useFetch<{ skills: number; categories: number; installs: number }>('/api/registry/stats')

const showFeatured = computed(() => !q.value && !category.value && page.value === 1 && !!data.value?.featured.length)

const chipCategories = computed(() => (data.value?.facets.categories ?? []).map((f) => {
  const info = categories.value?.find(c => c.slug === f.slug)
  return { slug: f.slug, title: info?.title ?? f.slug, icon: info?.icon, count: f.count, position: info?.position ?? 1000 }
}).sort((a, b) => a.position - b.position))
const chipTotal = computed(() => (data.value?.facets.categories ?? []).reduce((n, c) => n + c.count, 0))
const categoryTitle = (slug: string) => categories.value?.find(c => c.slug === slug)?.title ?? slug

function scrollToList() {
  document.getElementById('all-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

useSeoMeta({
  title: 'Agent Skills for AI coding agents',
  description: 'Discover and install Agent Skills for Claude Code, Cursor, Codex, OpenCode and more with one command: npx panha-skills add <skill>.',
  ogTitle: 'Nheb Panha Skills',
  ogDescription: 'Agent Skills for AI coding agents, installed with one command.',
})
</script>
