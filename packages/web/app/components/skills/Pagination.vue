<template>
  <nav v-if="pages > 1" class="flex items-center justify-center gap-1.5" aria-label="Pagination">
    <button type="button" class="btn-secondary !px-3 !py-2" :disabled="page <= 1" aria-label="Previous page" @click="go(page - 1)">
      <span class="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_left</span>
    </button>
    <template v-for="(p, i) in items" :key="`${p}-${i}`">
      <span v-if="p === 0" class="px-2 text-on-surface-variant" aria-hidden="true">…</span>
      <button
        v-else
        type="button"
        :class="['h-9 min-w-9 rounded-lg px-3 text-sm font-medium transition-colors', p === page ? 'bg-on-surface text-background' : 'text-on-surface-variant hover:bg-surface hover:text-on-surface']"
        :aria-current="p === page ? 'page' : undefined"
        :aria-label="`Page ${p}`"
        @click="go(p)"
      >
        {{ p }}
      </button>
    </template>
    <button type="button" class="btn-secondary !px-3 !py-2" :disabled="page >= pages" aria-label="Next page" @click="go(page + 1)">
      <span class="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_right</span>
    </button>
  </nav>
</template>

<script setup lang="ts">
const props = defineProps<{ page: number; pages: number }>()
const emit = defineEmits<{ 'update:page': [page: number] }>()

/** Page numbers with 0 as an ellipsis: 1 … 4 5 6 … 12 */
const items = computed(() => {
  const { page, pages } = props
  const set = new Set([1, pages, page - 1, page, page + 1].filter(p => p >= 1 && p <= pages))
  const sorted = [...set].sort((a, b) => a - b)
  const out: number[] = []
  for (const [i, p] of sorted.entries()) {
    if (i && p - sorted[i - 1]! > 1) out.push(0)
    out.push(p)
  }
  return out
})

function go(p: number) {
  if (p >= 1 && p <= props.pages && p !== props.page) emit('update:page', p)
}
</script>
