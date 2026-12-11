<template>
  <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
    <div class="card overflow-x-auto">
      <table class="w-full min-w-[520px] text-sm">
        <caption class="sr-only">Categories</caption>
        <thead>
          <tr class="border-b border-line text-left text-xs uppercase tracking-wider text-on-surface-variant">
            <th scope="col" class="px-5 py-3 font-semibold">Category</th>
            <th scope="col" class="px-5 py-3 font-semibold">Skills</th>
            <th scope="col" class="px-5 py-3 font-semibold">Order</th>
            <th scope="col" class="px-5 py-3"><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr v-for="c in categories" :key="c.slug">
            <td class="px-5 py-3">
              <span class="flex items-center gap-2.5">
                <span class="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">{{ c.icon }}</span>
                <span>
                  <span class="font-medium text-on-surface">{{ c.title }}</span>
                  <span class="block font-mono text-xs text-on-surface-variant">{{ c.slug }}</span>
                </span>
              </span>
            </td>
            <td class="px-5 py-3">{{ c.count }}</td>
            <td class="px-5 py-3">{{ c.position }}</td>
            <td class="px-5 py-3 text-right">
              <button type="button" class="text-sm text-primary hover:underline" @click="edit(c)">Edit</button>
              <button type="button" class="ml-3 text-sm text-on-surface-variant hover:text-red-500" @click="remove(c.slug)">Delete</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <form class="card space-y-4 p-5" @submit.prevent="save">
      <h2 class="text-sm font-semibold text-on-surface">{{ editing ? `Edit ${form.slug}` : 'New category' }}</h2>
      <label class="block"><span class="label">Slug</span><input v-model="form.slug" class="input font-mono" required maxlength="64" pattern="[a-z0-9]+(-[a-z0-9]+)*" :readonly="editing" placeholder="devops"></label>
      <label class="block"><span class="label">Title</span><input v-model="form.title" class="input" required maxlength="60"></label>
      <label class="block"><span class="label">Description</span><textarea v-model="form.description" class="input min-h-[72px]" maxlength="300" /></label>
      <div class="grid grid-cols-2 gap-3">
        <label class="block"><span class="label">Icon</span><input v-model="form.icon" class="input font-mono" maxlength="40" pattern="[a-z0-9_]+" placeholder="extension"></label>
        <label class="block"><span class="label">Order</span><input v-model.number="form.position" type="number" min="0" max="10000" class="input"></label>
      </div>
      <p class="text-xs text-on-surface-variant">Icons are <a href="https://fonts.google.com/icons" target="_blank" rel="noopener" class="text-primary hover:underline">Material Symbols</a> names. Skills pick a category with <code class="font-mono">metadata.category</code>.</p>
      <div class="flex gap-2">
        <button type="submit" class="btn-primary" :disabled="saving">{{ saving ? 'Saving…' : 'Save' }}</button>
        <button v-if="editing" type="button" class="btn-secondary" @click="reset">Cancel</button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import type { CategoryInfo } from '#skills-core'

const { push } = useSkillsToast()
const { data: categories, refresh } = await useFetch<CategoryInfo[]>('/api/registry/categories', { key: 'admin-categories' })
const blank = () => ({ slug: '', title: '', description: '', icon: 'extension', position: 100 })
const form = reactive(blank())
const editing = ref(false)
const saving = ref(false)

function edit(c: CategoryInfo) {
  Object.assign(form, { slug: c.slug, title: c.title, description: c.description, icon: c.icon, position: c.position })
  editing.value = true
}
function reset() {
  Object.assign(form, blank())
  editing.value = false
}
async function save() {
  saving.value = true
  try {
    await $fetch('/api/registry/admin/categories', { method: 'POST', body: { ...form } })
    push(`Saved ${form.slug}`)
    reset()
    await refresh()
  } catch (e) {
    push(skillsErrorMessage(e), 'error')
  } finally {
    saving.value = false
  }
}
async function remove(slug: string) {
  if (!confirm(`Delete category "${slug}"? Skills keep their category value.`)) return
  try {
    await $fetch(`/api/registry/admin/categories/${slug}`, { method: 'DELETE' })
    push(`Deleted ${slug}`)
    await refresh()
  } catch (e) {
    push(skillsErrorMessage(e), 'error')
  }
}
</script>
