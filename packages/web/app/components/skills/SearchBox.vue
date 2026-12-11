<template>
  <form role="search" class="relative" @submit.prevent="emit('submit', local)">
    <label :for="id" class="sr-only">{{ label }}</label>
    <span class="material-symbols-outlined pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant" :class="large ? 'text-[22px]' : 'text-[20px]'" aria-hidden="true">search</span>
    <input
      :id="id"
      v-model="local"
      data-skills-search
      type="search"
      autocomplete="off"
      spellcheck="false"
      maxlength="100"
      :placeholder="placeholder"
      :class="['input sk-glass-card', large ? '!h-14 !rounded-xl !pl-12 !pr-16 !text-base' : '!pl-10 !pr-12']"
      @keydown.esc="local = ''"
    >
    <kbd class="sk-kbd pointer-events-none absolute right-3.5 top-1/2 hidden -translate-y-1/2 sm:inline-flex">/</kbd>
  </form>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{ modelValue?: string; placeholder?: string; label?: string; large?: boolean; debounce?: number }>(), {
  modelValue: '',
  placeholder: 'Search skills: flutter, nuxt, image…',
  label: 'Search skills',
  debounce: 250,
})
const emit = defineEmits<{ 'update:modelValue': [value: string]; submit: [value: string] }>()
const id = useId()
const local = ref(props.modelValue)

let timer: ReturnType<typeof setTimeout> | undefined
watch(local, (value) => {
  clearTimeout(timer)
  timer = setTimeout(() => emit('update:modelValue', value.trim()), props.debounce)
})
watch(() => props.modelValue, (value) => {
  if (value !== local.value.trim()) local.value = value
})
onBeforeUnmount(() => clearTimeout(timer))
</script>
