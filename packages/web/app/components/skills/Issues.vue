<template>
  <ul v-if="issues.length" class="space-y-2" :aria-label="label">
    <li
      v-for="(issue, i) in issues"
      :key="`${issue.code}-${i}`"
      class="flex items-start gap-2.5 rounded-lg border px-3 py-2 text-sm"
      :class="issue.severity === 'error' ? 'border-red-500/30 bg-red-500/5 text-on-surface' : 'border-amber-500/30 bg-amber-500/5 text-on-surface'"
    >
      <span
        class="material-symbols-outlined mt-px text-[18px]"
        :class="issue.severity === 'error' ? 'text-red-500' : 'text-amber-500'"
        aria-hidden="true"
      >{{ issue.severity === 'error' ? 'error' : 'warning' }}</span>
      <span class="flex-1">
        <span class="sr-only">{{ issue.severity }}: </span>{{ issue.message }}
        <span v-if="issue.line || issue.field" class="ml-1 font-mono text-xs text-on-surface-variant">
          {{ issue.field ?? '' }}{{ issue.line ? ` line ${issue.line}` : '' }}
        </span>
      </span>
    </li>
  </ul>
</template>

<script setup lang="ts">
import type { ValidationIssue } from '#skills-core'

withDefaults(defineProps<{ issues: ValidationIssue[]; label?: string }>(), { label: 'Validation results' })
</script>
