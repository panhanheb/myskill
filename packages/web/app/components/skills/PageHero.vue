<template>
  <section class="sk-hero relative overflow-hidden pb-10 pt-28 md:pb-14 md:pt-36">
    <div class="sk-hero-backdrop pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
    <div class="container-page">
      <nav v-if="crumbs?.length" aria-label="Breadcrumb" class="sk-in mb-5" style="--d: 0ms">
        <ol class="flex flex-wrap items-center gap-1.5 text-xs text-on-surface-variant">
          <li v-for="(c, i) in crumbs" :key="c.label" class="flex items-center gap-1.5">
            <NuxtLink v-if="c.to" :to="c.to" class="hover:text-on-surface">{{ c.label }}</NuxtLink>
            <span v-else aria-current="page" class="text-on-surface">{{ c.label }}</span>
            <span v-if="i < crumbs.length - 1" class="material-symbols-outlined text-[14px]" aria-hidden="true">chevron_right</span>
          </li>
        </ol>
      </nav>
      <span class="eyebrow sk-in" style="--d: 40ms">{{ eyebrow }}</span>
      <h1 class="sk-in mt-3 max-w-3xl text-4xl font-bold tracking-tight text-on-surface sm:text-5xl" style="--d: 100ms">{{ title }}</h1>
      <p v-if="lead" class="sk-in mt-4 max-w-2xl text-base leading-relaxed text-on-surface-variant md:text-lg" style="--d: 160ms">{{ lead }}</p>
      <div v-if="$slots.default" class="sk-in mt-8" style="--d: 220ms">
        <slot />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
defineProps<{ eyebrow: string; title: string; lead?: string; crumbs?: { label: string; to?: string }[] }>()
</script>
