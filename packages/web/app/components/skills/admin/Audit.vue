<template>
  <div class="card overflow-x-auto">
    <table class="w-full min-w-[640px] text-sm">
      <caption class="sr-only">Audit log</caption>
      <thead>
        <tr class="border-b border-line text-left text-xs uppercase tracking-wider text-on-surface-variant">
          <th scope="col" class="px-5 py-3 font-semibold">When</th>
          <th scope="col" class="px-5 py-3 font-semibold">Who</th>
          <th scope="col" class="px-5 py-3 font-semibold">Action</th>
          <th scope="col" class="px-5 py-3 font-semibold">Target</th>
          <th scope="col" class="px-5 py-3 font-semibold">Details</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-line">
        <tr v-if="!rows?.length"><td colspan="5" class="px-5 py-6 text-center text-on-surface-variant">No admin actions yet.</td></tr>
        <tr v-for="r in rows" :key="r.id">
          <td class="whitespace-nowrap px-5 py-3 text-on-surface-variant">{{ new Date(r.created_at).toISOString().replace('T', ' ').slice(0, 16) }}</td>
          <td class="px-5 py-3 font-medium text-on-surface">@{{ r.actor }}</td>
          <td class="px-5 py-3"><span class="chip font-mono">{{ r.action }}</span></td>
          <td class="px-5 py-3 font-mono text-xs">{{ r.target ?? '' }}</td>
          <td class="max-w-xs truncate px-5 py-3 font-mono text-xs text-on-surface-variant" :title="r.detail ?? ''">{{ r.detail ?? '' }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
const { data: rows } = await useFetch<{ id: number; actor: string; action: string; target: string | null; detail: string | null; created_at: string }[]>(
  '/api/registry/admin/audit',
  { headers: useRequestHeaders(['cookie']), key: 'admin-audit' },
)
</script>
