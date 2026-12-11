<template>
  <div>
    <SkillsPageHero
      eyebrow="Browse"
      title="Categories"
      lead="Skills grouped by what they help your agent do. Pick a category to see its skills."
      :crumbs="[{ label: 'Skills', to: '/skills' }, { label: 'Categories' }]"
    />
    <section class="container-page">
      <SkillsEmptyState v-if="error" tone="error" icon="cloud_off" title="Couldn't load categories" :body="skillsErrorMessage(error)">
        <button type="button" class="btn-secondary" @click="refresh()">Try again</button>
      </SkillsEmptyState>
      <div v-else class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <NuxtLink
          v-for="(c, i) in categories"
          :key="c.slug"
          v-sk-reveal="Math.min(i, 5) * 70"
          v-sk-tilt
          :to="{ path: '/skills', query: { category: c.slug } }"
          :class="['card card-hover group relative flex flex-col overflow-hidden p-6', c.count ? '' : 'opacity-60']"
        >
          <div class="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-primary/[0.06] to-transparent" aria-hidden="true" />
          <div class="relative flex items-center justify-between">
            <span class="grid h-12 w-12 place-items-center rounded-xl border border-line bg-background text-primary shadow-sm">
              <span class="material-symbols-outlined text-[24px]" aria-hidden="true">{{ c.icon || skCategoryIcon(c.slug) }}</span>
            </span>
            <span class="rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-medium text-on-surface-variant">
              {{ c.count }} skill{{ c.count === 1 ? '' : 's' }}
            </span>
          </div>
          <h2 class="relative mt-5 text-lg font-semibold text-on-surface group-hover:text-primary">{{ c.title }}</h2>
          <p class="relative mt-1.5 text-sm leading-relaxed text-on-surface-variant">{{ c.description || `Skills in the ${c.title} category.` }}</p>
          <span class="relative mt-5 inline-flex items-center gap-1 text-sm font-medium text-primary">
            Browse
            <span class="material-symbols-outlined text-[18px] transition-transform group-hover:translate-x-0.5" aria-hidden="true">arrow_forward</span>
          </span>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { CategoryInfo } from '#skills-core'

definePageMeta({ layout: 'skills' })
const { data: categories, error, refresh } = await useFetch<CategoryInfo[]>('/api/registry/categories')
useSeoMeta({ title: 'Categories', description: 'Browse Agent Skills by category: mobile, web, AI, image processing, design and more.' })
</script>
