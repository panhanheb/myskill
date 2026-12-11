<template>
  <!--
    `html` is produced by the server's Markdown renderer with raw HTML disabled
    and unsafe URLs removed (server/lib/markdown.ts), so v-html is safe here.
  -->
  <!-- eslint-disable-next-line vue/no-v-html -->
  <div ref="root" class="sk-prose" v-html="html" @click="onClick" />
</template>

<script setup lang="ts">
defineProps<{ html: string }>()
const { copy } = useSkillsCopy()

function onClick(e: MouseEvent) {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-copy]')
  if (!button) return
  const code = button.parentElement?.querySelector('pre code')?.textContent ?? ''
  copy(code, 'Code copied')
  button.textContent = 'Copied'
  setTimeout(() => (button.textContent = 'Copy'), 1500)
}
</script>
