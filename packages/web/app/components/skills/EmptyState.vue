<template>
  <div class="card flex flex-col items-center px-6 py-14 text-center" :role="tone === 'error' ? 'alert' : undefined">
    <span
      class="grid h-12 w-12 place-items-center rounded-xl border border-line"
      :class="tone === 'error' ? 'bg-red-500/10 text-red-500' : 'bg-surface text-on-surface-variant'"
    >
      <span class="material-symbols-outlined text-[24px]" aria-hidden="true">{{ icon }}</span>
    </span>
    <h3 class="mt-4 text-base font-semibold text-on-surface">{{ title }}</h3>
    <p v-if="body" class="mt-1.5 max-w-md text-sm leading-relaxed text-on-surface-variant">{{ body }}</p>
    <div v-if="$slots.default" class="mt-5 flex flex-wrap justify-center gap-2">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ title: string; body?: string; icon?: string; tone?: 'neutral' | 'error' }>(), { icon: 'search_off', tone: 'neutral' })
</script>
