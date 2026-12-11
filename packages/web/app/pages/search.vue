<template>
  <div>
    <SkillsPageHero eyebrow="Search" title="Find a skill" :crumbs="[{ label: 'Skills', to: '/skills' }, { label: 'Search' }]">
      <div class="max-w-2xl">
        <SkillsSearchBox :model-value="q" large :debounce="200" @update:model-value="setQuery({ q: $event || undefined, page: undefined })" />
        <p class="mt-3 text-xs text-on-surface-variant">
          Matches names, titles, tags, categories and descriptions. Several words narrow the results.
        </p>
      </div>
    </SkillsPageHero>

    <section class="container-page grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside class="space-y-6" aria-label="Filters">
        <div>
          <h2 class="text-xs font-semibold uppercase tracking-[0.14em] text-on-surface-variant">Category</h2>
          <ul class="mt-3 space-y-1">
            <li>
              <button type="button" :class="facetClass(!category)" :aria-pressed="!category" @click="setQuery({ category: undefined, page: undefined })">
                All <span class="ml-auto text-xs opacity-70">{{ allCount }}</span>
              </button>
            </li>
            <li v-for="f in data?.facets.categories ?? []" :key="f.slug">
              <button type="button" :class="facetClass(category === f.slug)" :aria-pressed="category === f.slug" @click="setQuery({ category: category === f.slug ? undefined : f.slug, page: undefined })">
                <span class="material-symbols-outlined text-[16px]" aria-hidden="true">{{ skCategoryIcon(f.slug) }}</span>
                {{ f.slug }} <span class="ml-auto text-xs opacity-70">{{ f.count }}</span>
              </button>
            </li>
          </ul>
        </div>
        <div v-if="data?.facets.tags.length">
          <h2 class="text-xs font-semibold uppercase tracking-[0.14em] text-on-surface-variant">Tags</h2>
          <div class="mt-3 flex flex-wrap gap-1.5">
            <button
              v-for="t in data.facets.tags.slice(0, 18)"
              :key="t.tag"
              type="button"
              :class="['chip transition-colors', tag === t.tag ? '!border-primary/40 !bg-primary/10 !text-primary' : 'hover:text-on-surface']"
              :aria-pressed="tag === t.tag"
              @click="setQuery({ tag: tag === t.tag ? undefined : t.tag, page: undefined })"
            >
              {{ t.tag }}
            </button>
          </div>
        </div>
      </aside>

      <div>
        <p class="text-sm text-on-surface-variant" aria-live="polite">
          <template v-if="data">
            {{ data.total }} result{{ data.total === 1 ? '' : 's' }}<template v-if="q"> for <span class="font-medium text-on-surface">“{{ q }}”</span></template>
            <template v-if="tag"> tagged <span class="font-medium text-on-surface">{{ tag }}</span></template>
          </template>
          <template v-else>Searching…</template>
        </p>
        <div class="mt-5">
          <SkillsEmptyState v-if="error" tone="error" icon="cloud_off" title="Search failed" :body="skillsErrorMessage(error)" />
          <SkillsEmptyState v-else-if="data && !data.total" title="Nothing found" :body="q ? `No skill matches “${q}”. Try fewer words or a broader term.` : 'No skills yet.'">
            <NuxtLink to="/skills" class="btn-secondary">Browse all skills</NuxtLink>
          </SkillsEmptyState>
          <div v-else-if="data" class="grid gap-5 sm:grid-cols-2" :class="{ 'opacity-60 transition-opacity': status === 'pending' }">
            <SkillsCard v-for="skill in data.items" :key="skill.name" :skill="skill" />
          </div>
          <div v-else class="grid gap-5 sm:grid-cols-2"><SkillsCardSkeleton v-for="i in 4" :key="i" /></div>
        </div>
        <div class="mt-10">
          <SkillsPagination v-if="data" :page="data.page" :pages="data.pages" @update:page="setQuery({ page: $event > 1 ? String($event) : undefined })" />
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { SearchResult } from '#skills-core'

definePageMeta({ layout: 'skills' })
const route = useRoute()
const router = useRouter()
const str = (v: unknown) => (typeof v === 'string' ? v : '')
const q = computed(() => str(route.query.q))
const category = computed(() => str(route.query.category))
const tag = computed(() => str(route.query.tag))
const page = computed(() => Math.max(1, Number(route.query.page) || 1))

function setQuery(patch: Record<string, string | undefined>) {
  const next = { ...route.query, ...patch }
  for (const k of Object.keys(next)) if (next[k] === undefined || next[k] === '') delete next[k]
  router.replace({ query: next })
}

const { data, status, error } = await useFetch<SearchResult>('/api/registry/skills', {
  query: computed(() => ({
    q: q.value || undefined,
    category: category.value || undefined,
    tag: tag.value || undefined,
    sort: q.value ? 'relevance' : 'popular',
    page: page.value,
    pageSize: 12,
  })),
})
const allCount = computed(() => (data.value?.facets.categories ?? []).reduce((n, c) => n + c.count, 0))
const facetClass = (active: boolean) => [
  'flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm transition-colors',
  active ? 'bg-on-surface text-background' : 'text-on-surface-variant hover:bg-surface hover:text-on-surface',
]

onMounted(() => document.querySelector<HTMLInputElement>('[data-skills-search]')?.focus())
useSeoMeta({ title: () => (q.value ? `Search: ${q.value}` : 'Search'), description: 'Search Agent Skills by name, tag or keyword.', robots: () => (q.value ? 'noindex' : 'index, follow') })
</script>
