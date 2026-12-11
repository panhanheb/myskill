<template>
  <div class="sk-codeblock">
    <span v-if="lang" class="sk-code-lang">{{ lang }}</span>
    <button type="button" class="sk-copy" :aria-label="copied ? 'Copied' : 'Copy code'" @click="copy(code.trim(), 'Copied')">
      <span class="material-symbols-outlined text-[16px]" aria-hidden="true">{{ copied ? 'check' : 'content_copy' }}</span>
    </button>
    <pre><code>{{ code.trim() }}</code></pre>
  </div>
</template>

<script setup lang="ts">
/** A static code sample with a copy button, styled like rendered markdown code. */
defineProps<{ code: string; lang?: string }>()
const { copied, copy } = useSkillsCopy()
</script>
