<template>
  <div class="sk-terminal flex items-center gap-3 py-2.5 pl-4 pr-2">
    <span class="sk-prompt" aria-hidden="true">$</span>
    <code class="min-w-0 flex-1 overflow-x-auto whitespace-nowrap py-1">{{ command }}</code>
    <button
      type="button"
      class="grid h-8 w-8 shrink-0 place-items-center rounded-md text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
      :aria-label="copied ? 'Copied' : `Copy command: ${command}`"
      @click="copy(command, 'Command copied')"
    >
      <span class="material-symbols-outlined text-[18px]" aria-hidden="true">{{ copied ? 'check' : 'content_copy' }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps<{ command: string }>()
const { copied, copy } = useSkillsCopy()
</script>
