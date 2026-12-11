<template>
  <div class="max-w-2xl space-y-5">
    <p class="text-sm text-on-surface-variant">Featured skills appear first on the marketplace (up to 3 shown, 12 allowed), in this order.</p>
    <ol class="card divide-y divide-line">
      <li v-if="!list.length" class="px-5 py-4 text-sm text-on-surface-variant">No featured skills yet.</li>
      <li v-for="(name, i) in list" :key="name" class="flex items-center gap-3 px-5 py-3">
        <span class="w-5 text-sm text-on-surface-variant">{{ i + 1 }}</span>
        <span class="flex-1 font-mono text-sm text-on-surface">{{ name }}</span>
        <button type="button" class="btn-secondary !px-2 !py-1" :disabled="i === 0" :aria-label="`Move ${name} up`" @click="move(i, -1)"><span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_upward</span></button>
        <button type="button" class="btn-secondary !px-2 !py-1" :disabled="i === list.length - 1" :aria-label="`Move ${name} down`" @click="move(i, 1)"><span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_downward</span></button>
        <button type="button" class="btn-secondary !px-2 !py-1" :aria-label="`Remove ${name}`" @click="list.splice(i, 1)"><span class="material-symbols-outlined text-[18px]" aria-hidden="true">close</span></button>
      </li>
    </ol>
    <div class="flex flex-wrap items-end gap-2">
      <label class="flex-1">
        <span class="label">Add a skill</span>
        <select v-model="adding" class="input">
          <option value="">Choose…</option>
          <option v-for="s in available" :key="s" :value="s">{{ s }}</option>
        </select>
      </label>
      <button type="button" class="btn-secondary" :disabled="!adding || list.length >= 12" @click="add">Add</button>
      <button type="button" class="btn-primary" :disabled="saving || !dirty" @click="save">{{ saving ? 'Saving…' : 'Save order' }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AdminOverview } from './types'

const props = defineProps<{ data: AdminOverview }>()
const emit = defineEmits<{ changed: [] }>()
const { push } = useSkillsToast()
const list = ref([...props.data.featured])
const adding = ref('')
const saving = ref(false)
watch(() => props.data.featured, v => (list.value = [...v]))

const available = computed(() => props.data.skills.map(s => s.name).filter(n => !list.value.includes(n)))
const dirty = computed(() => list.value.join() !== props.data.featured.join())

function move(i: number, d: number) {
  const next = [...list.value]
  ;[next[i], next[i + d]] = [next[i + d]!, next[i]!]
  list.value = next
}
function add() {
  if (adding.value) list.value.push(adding.value)
  adding.value = ''
}
async function save() {
  saving.value = true
  try {
    await $fetch('/api/registry/admin/featured', { method: 'PUT', body: { skills: list.value } })
    push('Featured skills saved')
    emit('changed')
  } catch (e) {
    push(skillsErrorMessage(e), 'error')
  } finally {
    saving.value = false
  }
}
</script>
