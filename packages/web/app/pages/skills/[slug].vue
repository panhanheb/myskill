<template>
  <div>
    <div v-if="error || !skill" class="container-page pt-32">
      <SkillsEmptyState
        :tone="notFound ? 'neutral' : 'error'"
        :icon="notFound ? 'help' : 'cloud_off'"
        :title="notFound ? 'Skill not found' : 'Couldn\'t load this skill'"
        :body="notFound ? `There is no skill named “${slug}”. It may have been renamed or removed.` : skillsErrorMessage(error)"
      >
        <NuxtLink to="/skills" class="btn-primary">Browse skills</NuxtLink>
        <NuxtLink :to="{ path: '/search', query: { q: slug } }" class="btn-secondary">Search for “{{ slug }}”</NuxtLink>
      </SkillsEmptyState>
    </div>

    <template v-else>
      <section class="sk-hero relative overflow-hidden pb-10 pt-28 md:pt-32">
        <div class="sk-hero-backdrop pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
        <div class="container-page">
          <nav aria-label="Breadcrumb" class="sk-in">
            <ol class="flex flex-wrap items-center gap-1.5 text-xs text-on-surface-variant">
              <li><NuxtLink to="/skills" class="hover:text-on-surface">Skills</NuxtLink></li>
              <li aria-hidden="true" class="material-symbols-outlined text-[14px]">chevron_right</li>
              <li><NuxtLink :to="{ path: '/skills', query: { category: skill.category } }" class="hover:text-on-surface">{{ skill.category }}</NuxtLink></li>
              <li aria-hidden="true" class="material-symbols-outlined text-[14px]">chevron_right</li>
              <li aria-current="page" class="text-on-surface">{{ skill.name }}</li>
            </ol>
          </nav>

          <div class="mt-6 flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div class="flex items-start gap-5">
              <span class="sk-in hidden h-16 w-16 shrink-0 place-items-center rounded-2xl border border-line bg-background text-primary shadow-md sm:grid" style="--d: 40ms">
                <span class="material-symbols-outlined text-[30px]" aria-hidden="true">{{ skCategoryIcon(skill.category) }}</span>
              </span>
              <div>
                <h1 class="sk-in text-3xl font-bold tracking-tight text-on-surface sm:text-4xl" style="--d: 80ms">{{ skill.title }}</h1>
                <p class="sk-in mt-1.5 flex flex-wrap items-center gap-2 font-mono text-sm text-on-surface-variant" style="--d: 120ms">
                  {{ skill.name }}
                  <span class="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs text-primary">v{{ skill.version }}</span>
                  <span v-if="!skill.indexed" class="rounded-full border border-line bg-surface px-2 py-0.5 font-sans text-xs">Just published</span>
                </p>
                <p class="sk-in mt-4 max-w-3xl text-base leading-relaxed text-on-surface-variant" style="--d: 160ms">{{ skill.description }}</p>
                <dl class="sk-in mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm" style="--d: 200ms">
                  <div class="flex gap-1.5"><dt class="text-on-surface-variant">By</dt><dd class="font-medium text-on-surface">{{ skill.author }}</dd></div>
                  <div v-if="skill.license" class="flex gap-1.5"><dt class="text-on-surface-variant">License</dt><dd class="font-medium text-on-surface">{{ skill.license }}</dd></div>
                  <div class="flex gap-1.5"><dt class="text-on-surface-variant">Updated</dt><dd class="font-medium text-on-surface">{{ skFmt.date(skill.updatedAt) }}</dd></div>
                </dl>
              </div>
            </div>
            <div class="sk-in flex shrink-0 gap-2" style="--d: 240ms">
              <SkillsFavoriteButton :name="skill.name" :count="skill.stats.favorites" />
              <a :href="skill.links.source" target="_blank" rel="noopener" class="btn-secondary">
                <Icon name="mdi:github" class="h-4 w-4" aria-hidden="true" /> Source
              </a>
            </div>
          </div>
        </div>
      </section>

      <div class="container-page grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div class="min-w-0 space-y-6">
          <SkillsInstallTabs :name="skill.name" :commands="skill.install" :source-url="skill.links.source" />

          <p v-if="skill.hasScripts" class="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-on-surface">
            <span class="material-symbols-outlined text-[18px] text-amber-500" aria-hidden="true">warning</span>
            This skill includes scripts. Installers never run them, but your agent may ask to. Read them before allowing it.
          </p>

          <section class="card overflow-hidden">
            <div role="tablist" aria-label="Skill content" class="flex gap-1 overflow-x-auto border-b border-line px-3 pt-2">
              <button
                v-for="tab in tabs"
                :id="`tab-${tab.id}`"
                :key="tab.id"
                type="button"
                role="tab"
                :aria-selected="activeTab === tab.id"
                :aria-controls="`panel-${tab.id}`"
                :class="['-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors', activeTab === tab.id ? 'border-primary text-on-surface' : 'border-transparent text-on-surface-variant hover:text-on-surface']"
                @click="activeTab = tab.id"
              >
                {{ tab.label }}<span v-if="tab.count !== undefined" class="ml-1.5 text-xs text-on-surface-variant">{{ tab.count }}</span>
              </button>
            </div>

            <div :id="`panel-${activeTab}`" role="tabpanel" :aria-labelledby="`tab-${activeTab}`" class="p-5 sm:p-7">
              <SkillsMarkdown v-if="activeTab === 'instructions'" :html="skill.html" />
              <SkillsMarkdown v-else-if="activeTab === 'readme' && skill.readmeHtml" :html="skill.readmeHtml" />
              <div v-else-if="activeTab === 'files'">
                <ul class="divide-y divide-line rounded-xl border border-line">
                  <li v-for="f in skill.files" :key="f.path" class="flex items-center gap-3 px-4 py-2.5 text-sm">
                    <span class="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">{{ f.path.includes('/') ? 'folder_open' : 'description' }}</span>
                    <a :href="fileUrl(f.path)" target="_blank" rel="noopener" class="min-w-0 flex-1 truncate font-mono text-on-surface hover:text-primary">{{ f.path }}</a>
                    <span class="text-xs text-on-surface-variant">{{ skFmt.bytes(f.size) }}</span>
                  </li>
                </ul>
                <p class="mt-3 text-xs text-on-surface-variant">
                  {{ skill.files.length }} files, {{ skFmt.bytes(totalSize) }}. The CLI verifies each file's SHA-256 against the registry before writing it.
                </p>
              </div>
              <div v-else-if="activeTab === 'changelog'">
                <p v-if="!skill.changelog.length" class="text-sm text-on-surface-variant">No changelog yet.</p>
                <ol v-else class="relative space-y-8 border-l border-line pl-6">
                  <li v-for="entry in skill.changelog" :key="entry.version" class="relative">
                    <span class="absolute -left-[31px] top-1 h-3 w-3 rounded-full border-2 border-background bg-primary" aria-hidden="true" />
                    <h3 class="flex items-baseline gap-3 text-base font-semibold text-on-surface">
                      v{{ entry.version }}
                      <span v-if="entry.date" class="text-xs font-normal text-on-surface-variant">{{ skFmt.date(entry.date) }}</span>
                    </h3>
                    <p class="mt-2 whitespace-pre-line text-sm leading-relaxed text-on-surface-variant">{{ entry.notes || 'No notes.' }}</p>
                  </li>
                </ol>
              </div>
              <div v-else-if="activeTab === 'source'">
                <pre class="sk-codeblock max-h-[70vh] overflow-auto !p-4 font-mono text-xs leading-relaxed text-zinc-200">{{ skill.raw }}</pre>
              </div>
            </div>
          </section>
        </div>

        <aside class="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div class="card p-5">
            <h2 class="text-xs font-semibold uppercase tracking-[0.14em] text-on-surface-variant">Stats</h2>
            <dl class="mt-4 grid grid-cols-3 gap-3 text-center">
              <div><dt class="text-xs text-on-surface-variant">Installs</dt><dd class="mt-1 text-lg font-semibold text-on-surface">{{ skFmt.count(skill.stats.installs) }}</dd></div>
              <div><dt class="text-xs text-on-surface-variant">Favorites</dt><dd class="mt-1 text-lg font-semibold text-on-surface">{{ skFmt.count(skill.stats.favorites) }}</dd></div>
              <div><dt class="text-xs text-on-surface-variant">Files</dt><dd class="mt-1 text-lg font-semibold text-on-surface">{{ skill.files.length }}</dd></div>
            </dl>
          </div>

          <div class="card p-5">
            <h2 class="text-xs font-semibold uppercase tracking-[0.14em] text-on-surface-variant">Details</h2>
            <dl class="mt-4 space-y-3 text-sm">
              <div class="flex justify-between gap-4"><dt class="text-on-surface-variant">Version</dt><dd class="font-mono text-on-surface">{{ skill.version }}</dd></div>
              <div class="flex justify-between gap-4"><dt class="text-on-surface-variant">Category</dt><dd><NuxtLink :to="{ path: '/skills', query: { category: skill.category } }" class="text-primary hover:underline">{{ skill.category }}</NuxtLink></dd></div>
              <div v-if="skill.compatibility"><dt class="text-on-surface-variant">Requires</dt><dd class="mt-1 text-on-surface">{{ skill.compatibility }}</dd></div>
              <div v-if="skill.allowedTools?.length"><dt class="text-on-surface-variant">Allowed tools</dt><dd class="mt-1 font-mono text-xs text-on-surface">{{ skill.allowedTools.join(' ') }}</dd></div>
            </dl>
            <div v-if="skill.tags.length" class="mt-4 flex flex-wrap gap-1.5 border-t border-line pt-4">
              <NuxtLink v-for="tag in skill.tags" :key="tag" :to="{ path: '/search', query: { q: tag } }" class="chip hover:text-on-surface">{{ tag }}</NuxtLink>
            </div>
          </div>

          <nav v-if="skill.toc.length && activeTab === 'instructions'" class="card p-5" aria-label="On this page">
            <h2 class="text-xs font-semibold uppercase tracking-[0.14em] text-on-surface-variant">On this page</h2>
            <ul class="mt-3 space-y-1.5 text-sm">
              <li v-for="item in skill.toc" :key="item.id" :class="item.level === 3 ? 'pl-3' : ''">
                <a :href="`#${item.id}`" class="text-on-surface-variant hover:text-primary">{{ item.text }}</a>
              </li>
            </ul>
          </nav>

          <div class="card p-5">
            <h2 class="text-xs font-semibold uppercase tracking-[0.14em] text-on-surface-variant">Links</h2>
            <ul class="mt-3 space-y-2 text-sm">
              <li><a :href="skill.links.source" target="_blank" rel="noopener" class="inline-flex items-center gap-2 text-on-surface hover:text-primary"><span class="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">folder_open</span>Folder on GitHub</a></li>
              <li><a :href="skill.links.raw" target="_blank" rel="noopener" class="inline-flex items-center gap-2 text-on-surface hover:text-primary"><span class="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">description</span>Raw SKILL.md</a></li>
              <li><a :href="skill.links.history" target="_blank" rel="noopener" class="inline-flex items-center gap-2 text-on-surface hover:text-primary"><span class="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">history</span>Commit history</a></li>
              <li v-if="skill.homepage"><a :href="skill.homepage" target="_blank" rel="noopener nofollow" class="inline-flex items-center gap-2 text-on-surface hover:text-primary"><span class="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">public</span>Homepage</a></li>
            </ul>
          </div>

          <div v-if="skill.related.length" class="card p-5">
            <h2 class="text-xs font-semibold uppercase tracking-[0.14em] text-on-surface-variant">Related skills</h2>
            <ul class="mt-3 space-y-3">
              <li v-for="r in skill.related" :key="r.name">
                <NuxtLink :to="`/skills/${r.name}`" class="group block">
                  <span class="text-sm font-medium text-on-surface group-hover:text-primary">{{ r.title }}</span>
                  <span class="mt-0.5 line-clamp-2 block text-xs text-on-surface-variant">{{ r.description }}</span>
                </NuxtLink>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { SkillDetail } from '#skills-core'

definePageMeta({ layout: 'skills' })

const route = useRoute()
const slug = computed(() => String(route.params.slug))
const { data: skill, error } = await useFetch<SkillDetail>(() => `/api/registry/skills/${slug.value}`)

const notFound = computed(() => error.value?.statusCode === 404 || error.value?.statusCode === 400)
if (import.meta.server && error.value) {
  const event = useRequestEvent()
  if (event) setResponseStatus(event, notFound.value ? 404 : 502)
}

type Tab = 'instructions' | 'readme' | 'files' | 'changelog' | 'source'
const activeTab = ref<Tab>('instructions')
const tabs = computed(() => {
  const s = skill.value
  if (!s) return []
  return [
    { id: 'instructions' as Tab, label: 'Instructions' },
    ...(s.readmeHtml ? [{ id: 'readme' as Tab, label: 'README' }] : []),
    { id: 'files' as Tab, label: 'Files', count: s.files.length },
    { id: 'changelog' as Tab, label: 'Changelog', count: s.changelog.length || undefined },
    { id: 'source' as Tab, label: 'SKILL.md' },
  ]
})
const totalSize = computed(() => skill.value?.files.reduce((n, f) => n + f.size, 0) ?? 0)
const fileUrl = (path: string) => `${skill.value!.links.source.replace('/tree/', '/blob/')}/${path}`

const cfg = useRuntimeConfig().public.skills
useSeoMeta({
  title: () => skill.value ? `${skill.value.title} (${skill.value.name})` : 'Skill not found',
  description: () => skill.value?.description.slice(0, 160) ?? '',
  ogTitle: () => skill.value?.title ?? 'Skill',
  ogDescription: () => skill.value?.description.slice(0, 200) ?? '',
  ogType: 'article',
  robots: () => (skill.value ? 'index, follow' : 'noindex'),
})
useHead(() => ({
  script: skill.value
    ? [{
        type: 'application/ld+json',
        // JSON.stringify escapes quotes; replace "<" so the JSON can't close the script tag.
        innerHTML: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'SoftwareSourceCode',
          name: skill.value.title,
          description: skill.value.description,
          version: skill.value.version,
          author: { '@type': 'Person', name: skill.value.author },
          license: skill.value.license,
          codeRepository: skill.value.links.source,
          programmingLanguage: 'Markdown',
          keywords: skill.value.tags.join(', '),
          url: `${cfg.siteUrl}/skills/${skill.value.name}`,
        }).replace(/</g, '\\u003c'),
      }]
    : [],
}))
</script>
