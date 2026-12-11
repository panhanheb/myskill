<template>
  <div class="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
    <button
      type="button"
      :class="['filter-btn', !modelValue ? 'filter-btn-active' : 'filter-btn-idle']"
      :aria-pressed="!modelValue"
      @click="emit('update:modelValue', '')"
    >
      All <span class="ml-1 opacity-60">{{ total }}</span>
    </button>
    <button
      v-for="c in categories"
      :key="c.slug"
      type="button"
      :class="['filter-btn inline-flex items-center gap-1.5', modelValue === c.slug ? 'filter-btn-active' : 'filter-btn-idle']"
      :aria-pressed="modelValue === c.slug"
      @click="emit('update:modelValue', modelValue === c.slug ? '' : c.slug)"
    >
      <span class="material-symbols-outlined text-[16px]" aria-hidden="true">{{ c.icon || skCategoryIcon(c.slug) }}</span>
      {{ c.title }} <span class="opacity-60">{{ c.count }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  modelValue: string
  categories: { slug: string; title: string; icon?: string; count: number }[]
  total: number
}>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
</script>
