<template>
  <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
    <div class="space-y-4">
      <div class="flex flex-wrap items-end gap-3">
        <label class="min-w-[220px] flex-1">
          <span class="label">Skill</span>
          <select v-model="selected" class="input">
            <option value="">+ New skill</option>
            <option v-for="name in allNames" :key="name" :value="name">{{ name }}</option>
          </select>
        </label>
        <label v-if="!selected" class="min-w-[220px] flex-1">
          <span class="label">Folder name</span>
          <input v-model="newName" class="input font-mono" placeholder="my-new-skill" maxlength="64" @input="syncNameIntoTemplate">
        </label>
      </div>
      <p v-if="newName && nameProblem" class="text-sm text-red-500" role="alert">{{ nameProblem }}</p>

      <label class="block">
        <span class="label flex items-center justify-between">
          SKILL.md
          <span class="text-xs font-normal text-on-surface-variant">{{ content.split('\n').length }} lines</span>
        </span>
        <textarea
          v-model="content"
          class="input min-h-[520px] resize-y font-mono !text-[13px] leading-relaxed"
          spellcheck="false"
          :aria-describedby="'editor-validation'"
          :disabled="loading"
        />
      </label>
    </div>

    <div class="space-y-5 lg:sticky lg:top-24 lg:self-start">
      <section id="editor-validation" class="card p-5" aria-live="polite">
        <h2 class="flex items-center gap-2 text-sm font-semibold text-on-surface">
          <span class="material-symbols-outlined text-[18px]" :class="result.valid ? 'text-emerald-500' : 'text-red-500'" aria-hidden="true">{{ result.valid ? 'check_circle' : 'error' }}</span>
          {{ result.valid ? 'Valid SKILL.md' : `${result.errors.length} error${result.errors.length === 1 ? '' : 's'}` }}
          <span v-if="result.warnings.length" class="font-normal text-on-surface-variant">· {{ result.warnings.length }} warning{{ result.warnings.length === 1 ? '' : 's' }}</span>
        </h2>
        <div class="mt-3 max-h-64 overflow-auto"><SkillsIssues :issues="[...result.errors, ...result.warnings]" /></div>
      </section>

      <section class="card space-y-4 p-5">
        <div>
          <p class="label">Version</p>
          <div class="flex items-center gap-2">
            <span class="font-mono text-sm text-on-surface">{{ version || 'none' }}</span>
            <span v-if="current" class="text-xs text-on-surface-variant">(published {{ current }})</span>
          </div>
          <div class="mt-2 flex gap-1.5">
            <button v-for="k in (['patch', 'minor', 'major'] as const)" :key="k" type="button" class="btn-secondary !px-2.5 !py-1 text-xs" :disabled="!current" @click="bump(k)">+ {{ k }}</button>
          </div>
        </div>
        <label class="block">
          <span class="label">Changelog notes {{ needsNotes ? '(required)' : '' }}</span>
          <textarea v-model="notes" class="input min-h-[96px] text-sm" maxlength="5000" placeholder="- What changed and why" />
        </label>
        <fieldset class="space-y-1.5 text-sm">
          <legend class="label">Apply as</legend>
          <label class="flex items-center gap-2"><input v-model="mode" type="radio" value="pull-request" class="form-radio text-primary"> Pull request (review first)</label>
          <label class="flex items-center gap-2"><input v-model="mode" type="radio" value="commit" class="form-radio text-primary"> Commit to {{ data.branch }}</label>
        </fieldset>
        <button type="button" class="btn-primary w-full" :disabled="!canPublish || publishing" @click="publish">
          {{ publishing ? 'Publishing…' : publishLabel }}
        </button>
        <p v-if="!data.publishing" class="text-xs text-on-surface-variant">
          Publishing is off. Validation still works; set NUXT_SKILLS_GITHUB_WRITE_TOKEN to publish from here.
        </p>
        <p v-if="lastResult" class="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm" role="status">
          Done.
          <a :href="lastResult.pullRequestUrl ?? lastResult.commitUrl" target="_blank" rel="noopener" class="text-primary hover:underline">
            {{ lastResult.pullRequestUrl ? 'Open the pull request' : 'View the commit' }}
          </a>
        </p>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { compareSemver, parseFrontmatter, parseSemver, setSkillVersion, skillNameProblem, validateSkillMd } from '#skills-core'
import type { AdminOverview } from './types'

const props = defineProps<{ data: AdminOverview }>()
const emit = defineEmits<{ published: [] }>()
const route = useRoute()
const { push } = useSkillsToast()

const allNames = computed(() => [...new Set([...props.data.skills.map(s => s.name), ...props.data.invalid.map(s => s.name)])].sort())
const selected = ref(typeof route.query.edit === 'string' && allNames.value.includes(route.query.edit) ? route.query.edit : '')
const newName = ref('')
const content = ref('')
const notes = ref('')
const mode = ref<'pull-request' | 'commit'>('pull-request')
const loading = ref(false)
const publishing = ref(false)
const lastResult = ref<{ commitUrl: string; pullRequestUrl?: string } | null>(null)

const TEMPLATE = (name: string) => `---
name: ${name || 'my-new-skill'}
description: Describe what this skill does and when the agent should use it, in one or two sentences.
license: MIT
metadata:
  title: ""
  version: "1.0.0"
  author: "Nheb Panha"
  category: "general"
  tags: ""
---

# Title

## When to use

## Steps

1. …
`

const skillName = computed(() => selected.value || newName.value.trim())
const nameProblem = computed(() => (skillName.value ? skillNameProblem(skillName.value) : 'Choose a folder name.'))
const current = computed(() => props.data.skills.find(s => s.name === selected.value)?.version ?? null)
const result = computed(() => validateSkillMd(content.value, { dirName: skillName.value || undefined }))
const version = computed(() => {
  const meta = parseFrontmatter(content.value).data?.metadata as Record<string, unknown> | undefined
  return meta?.version ? String(meta.version) : ''
})
const isRelease = computed(() => !!current.value && !!version.value && compareSemver(version.value, current.value) > 0)
const needsNotes = computed(() => isRelease.value)
const canPublish = computed(() => props.data.publishing && result.value.valid && !nameProblem.value && (!needsNotes.value || !!notes.value.trim()) && (!current.value || compareSemver(version.value, current.value) >= 0))
const isInvalid = computed(() => props.data.invalid.some(s => s.name === selected.value))
const publishLabel = computed(() => (isInvalid.value ? 'Publish fix' : !current.value ? 'Add skill' : isRelease.value ? `Release v${version.value}` : 'Update metadata'))

// The source endpoint needs the admin cookie, which SSR $fetch does not forward: load on the client only.
onMounted(load)
watch(selected, load)

async function load() {
  lastResult.value = null
  notes.value = ''
  if (!selected.value) {
    content.value = TEMPLATE(newName.value)
    return
  }
  loading.value = true
  try {
    const src = await $fetch<{ content: string }>(`/api/registry/admin/skills/${selected.value}/source`)
    content.value = src.content
  } catch (e) {
    push(skillsErrorMessage(e), 'error')
  } finally {
    loading.value = false
  }
}

function syncNameIntoTemplate() {
  content.value = content.value.replace(/^name:.*$/m, `name: ${newName.value.trim() || 'my-new-skill'}`)
}

function bump(kind: 'patch' | 'minor' | 'major') {
  const v = parseSemver(current.value ?? version.value)
  if (!v) return
  const next = kind === 'major' ? `${v.major + 1}.0.0` : kind === 'minor' ? `${v.major}.${v.minor + 1}.0` : `${v.major}.${v.minor}.${v.patch + 1}`
  try {
    content.value = setSkillVersion(content.value, next)
  } catch (e) {
    push((e as Error).message, 'error')
  }
}

async function publish() {
  publishing.value = true
  try {
    lastResult.value = await $fetch('/api/registry/admin/publish', {
      method: 'POST',
      body: { skill: skillName.value, content: content.value, changelog: notes.value || undefined, mode: mode.value },
    })
    push(mode.value === 'commit' ? 'Published to GitHub' : 'Pull request opened')
    emit('published')
  } catch (e) {
    const issues = (e as { data?: { data?: { issues?: unknown[] } } }).data?.data?.issues
    push(`${skillsErrorMessage(e)}${issues?.length ? ` (${issues.length} issue${issues.length === 1 ? '' : 's'})` : ''}`, 'error', 6000)
  } finally {
    publishing.value = false
  }
}
</script>
