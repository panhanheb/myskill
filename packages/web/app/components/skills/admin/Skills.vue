<template>
  <div class="space-y-6">
    <div v-if="data.invalid.length" class="card border-red-500/30 p-6">
      <h2 class="text-base font-semibold text-on-surface">Invalid skills ({{ data.invalid.length }})</h2>
      <p class="mt-1 text-sm text-on-surface-variant">These SKILL.md files fail validation and are hidden (or show their last valid version).</p>
      <div v-for="s in data.invalid" :key="s.name" class="mt-4">
        <div class="flex items-center justify-between gap-3">
          <p class="font-mono text-sm font-medium text-on-surface">{{ s.name }}</p>
          <NuxtLink :to="{ query: { tab: 'editor', edit: s.name } }" class="text-sm text-primary hover:underline">Fix in editor</NuxtLink>
        </div>
        <div class="mt-2"><SkillsIssues :issues="s.errors" /></div>
      </div>
    </div>

    <div class="card overflow-x-auto">
      <table class="w-full min-w-[760px] text-sm">
        <caption class="sr-only">All skills</caption>
        <thead>
          <tr class="border-b border-line text-left text-xs uppercase tracking-wider text-on-surface-variant">
            <th scope="col" class="px-5 py-3 font-semibold">Skill</th>
            <th scope="col" class="px-5 py-3 font-semibold">Version</th>
            <th scope="col" class="px-5 py-3 font-semibold">Category</th>
            <th scope="col" class="px-5 py-3 font-semibold">Installs</th>
            <th scope="col" class="px-5 py-3 font-semibold">Status</th>
            <th scope="col" class="px-5 py-3 text-right font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr v-for="s in data.skills" :key="s.name">
            <td class="px-5 py-3">
              <NuxtLink :to="`/skills/${s.name}`" class="font-medium text-on-surface hover:text-primary">{{ s.title }}</NuxtLink>
              <p class="font-mono text-xs text-on-surface-variant">{{ s.name }}</p>
            </td>
            <td class="px-5 py-3 font-mono">{{ s.version }}</td>
            <td class="px-5 py-3">{{ s.category }}</td>
            <td class="px-5 py-3">{{ s.stats.installs }}</td>
            <td class="px-5 py-3">
              <span v-if="!s.indexed" class="chip">unindexed</span>
              <span v-else class="chip !text-emerald-600 dark:!text-emerald-400">indexed</span>
            </td>
            <td class="px-5 py-3">
              <div class="flex justify-end gap-1.5">
                <button
                  type="button"
                  class="btn-secondary !px-2.5 !py-1.5"
                  :aria-pressed="data.featured.includes(s.name)"
                  :aria-label="data.featured.includes(s.name) ? `Unfeature ${s.name}` : `Feature ${s.name}`"
                  :title="data.featured.includes(s.name) ? 'Featured' : 'Feature'"
                  @click="toggleFeatured(s.name)"
                >
                  <span class="material-symbols-outlined text-[18px]" :class="data.featured.includes(s.name) ? 'text-primary' : ''" :style="data.featured.includes(s.name) ? 'font-variation-settings: \'FILL\' 1' : ''" aria-hidden="true">star</span>
                </button>
                <NuxtLink :to="{ query: { tab: 'editor', edit: s.name } }" class="btn-secondary !px-2.5 !py-1.5" :aria-label="`Edit ${s.name}`" title="Edit / release">
                  <span class="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
                </NuxtLink>
                <button type="button" class="btn-secondary !px-2.5 !py-1.5 hover:!border-red-500/40 hover:!text-red-500" :disabled="!data.publishing" :aria-label="`Remove ${s.name}`" title="Remove" @click="removing = s.name">
                  <span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="removing" class="card border-red-500/30 p-6" role="alertdialog" aria-labelledby="remove-title">
      <h2 id="remove-title" class="text-base font-semibold text-on-surface">Remove {{ removing }}?</h2>
      <p class="mt-1 text-sm text-on-surface-variant">This deletes <code class="font-mono">skills/{{ removing }}/</code> on GitHub. Installed copies on users' machines are not touched.</p>
      <fieldset class="mt-4 space-y-2 text-sm">
        <legend class="sr-only">How to apply</legend>
        <label class="flex items-center gap-2"><input v-model="mode" type="radio" value="pull-request" class="form-radio text-primary"> Open a pull request (recommended)</label>
        <label class="flex items-center gap-2"><input v-model="mode" type="radio" value="commit" class="form-radio text-primary"> Commit directly to {{ data.branch }}</label>
      </fieldset>
      <div class="mt-5 flex gap-2">
        <button type="button" class="btn !bg-red-600 !text-white hover:!bg-red-700" :disabled="busy" @click="confirmRemove">{{ busy ? 'Working…' : 'Remove skill' }}</button>
        <button type="button" class="btn-secondary" @click="removing = null">Cancel</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AdminOverview } from './types'

const props = defineProps<{ data: AdminOverview }>()
const emit = defineEmits<{ changed: [] }>()
const { push } = useSkillsToast()
const removing = ref<string | null>(null)
const mode = ref<'pull-request' | 'commit'>('pull-request')
const busy = ref(false)

async function toggleFeatured(name: string) {
  const list = props.data.featured.includes(name) ? props.data.featured.filter(n => n !== name) : [...props.data.featured, name]
  try {
    await $fetch('/api/registry/admin/featured', { method: 'PUT', body: { skills: list } })
    push(props.data.featured.includes(name) ? `${name} is no longer featured` : `${name} is featured`)
    emit('changed')
  } catch (e) {
    push(skillsErrorMessage(e), 'error')
  }
}

async function confirmRemove() {
  if (!removing.value) return
  busy.value = true
  try {
    const res = await $fetch<{ pullRequestUrl?: string; commitUrl: string }>(`/api/registry/admin/skills/${removing.value}`, { method: 'DELETE', query: { mode: mode.value } })
    push(res.pullRequestUrl ? 'Pull request opened' : 'Skill removed')
    if (res.pullRequestUrl) window.open(res.pullRequestUrl, '_blank', 'noopener')
    removing.value = null
    emit('changed')
  } catch (e) {
    push(skillsErrorMessage(e), 'error')
  } finally {
    busy.value = false
  }
}
</script>
