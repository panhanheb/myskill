<template>
  <section class="card overflow-hidden" aria-labelledby="install-heading">
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
      <h2 id="install-heading" class="text-sm font-semibold text-on-surface">Install</h2>
      <div role="tablist" aria-label="Installer" class="flex gap-1 rounded-lg bg-surface p-1">
        <button
          v-for="tab in tabs"
          :id="`install-tab-${tab.id}`"
          :key="tab.id"
          type="button"
          role="tab"
          :aria-selected="active === tab.id"
          :aria-controls="`install-panel-${tab.id}`"
          :tabindex="active === tab.id ? 0 : -1"
          :class="['rounded-md px-3 py-1 text-xs font-medium transition-colors', active === tab.id ? 'bg-background text-on-surface shadow-sm' : 'text-on-surface-variant hover:text-on-surface']"
          @click="active = tab.id"
          @keydown.right.prevent="move(1)"
          @keydown.left.prevent="move(-1)"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>
    <div :id="`install-panel-${active}`" role="tabpanel" :aria-labelledby="`install-tab-${active}`" class="space-y-3 p-5">
      <template v-if="active === 'panha'">
        <SkillsCommandBox :command="commands.panha" />
        <p class="text-xs leading-relaxed text-on-surface-variant">
          Detects your agents and asks where to install. Add <code class="font-mono">--agent claude-code</code>,
          <code class="font-mono">--global</code> or <code class="font-mono">-y</code> to skip the questions.
        </p>
      </template>
      <template v-else-if="active === 'skills'">
        <SkillsCommandBox :command="commands.npxSkills" />
        <p class="text-xs leading-relaxed text-on-surface-variant">
          Uses the open <a href="https://skills.sh" target="_blank" rel="noopener" class="text-primary hover:underline">skills</a> CLI. Install every skill in the repository with
          <code class="font-mono">{{ commands.npxSkillsAll }}</code>.
        </p>
      </template>
      <template v-else>
        <ol class="list-decimal space-y-1.5 pl-5 text-sm text-on-surface-variant">
          <li>Download the <a :href="sourceUrl" target="_blank" rel="noopener" class="text-primary hover:underline">skill folder</a> from GitHub.</li>
          <li>Copy it to your agent's skills folder, e.g. <code class="font-mono text-on-surface">.claude/skills/{{ name }}/</code> or <code class="font-mono text-on-surface">.agents/skills/{{ name }}/</code>.</li>
          <li>Start a new agent session. See <NuxtLink to="/docs#agents" class="text-primary hover:underline">agent folders</NuxtLink>.</li>
        </ol>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { InstallCommands } from '#skills-core'

defineProps<{ name: string; commands: InstallCommands; sourceUrl: string }>()
const tabs = [
  { id: 'panha', label: 'panha-skills' },
  { id: 'skills', label: 'npx skills' },
  { id: 'manual', label: 'Manual' },
] as const
type TabId = typeof tabs[number]['id']
const active = ref<TabId>('panha')

function move(step: number) {
  const i = tabs.findIndex(t => t.id === active.value)
  active.value = tabs[(i + step + tabs.length) % tabs.length]!.id
  nextTick(() => document.getElementById(`install-tab-${active.value}`)?.focus())
}
</script>
