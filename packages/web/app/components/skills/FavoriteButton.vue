<template>
  <button
    type="button"
    :class="['btn-secondary', active ? '!border-primary/40 !text-primary' : '']"
    :aria-pressed="active"
    :aria-label="active ? `Remove ${name} from favorites` : `Add ${name} to favorites`"
    @click="toggle(name)"
  >
    <span class="material-symbols-outlined text-[18px]" :style="active ? 'font-variation-settings: \'FILL\' 1' : ''" aria-hidden="true">star</span>
    {{ active ? 'Favorited' : 'Favorite' }}
    <span v-if="count !== undefined" class="text-on-surface-variant">{{ skFmt.count(count + (active && !initiallyActive ? 1 : 0) - (!active && initiallyActive ? 1 : 0)) }}</span>
  </button>
</template>

<script setup lang="ts">
const props = defineProps<{ name: string; count?: number }>()
const { isFavorite, toggle, load, names } = useSkillsFavorites()
onMounted(() => load())
const active = computed(() => isFavorite(props.name))
// Server count already includes the user's own favorite; adjust only for changes made on this page.
const initiallyActive = ref<boolean | null>(null)
watch(names, (list) => {
  if (initiallyActive.value === null && list) initiallyActive.value = list.includes(props.name)
}, { immediate: true })
</script>
