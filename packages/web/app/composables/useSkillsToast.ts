export interface SkillsToast {
  id: number
  message: string
  tone: 'success' | 'error' | 'info'
}

/** Tiny toast queue for registry feedback ("Copied", "Saved", errors). Rendered by <SkillsToaster>. */
export function useSkillsToast() {
  const toasts = useState<SkillsToast[]>('skills-toasts', () => [])
  let seq = 0
  function push(message: string, tone: SkillsToast['tone'] = 'success', ms = 3200) {
    const id = Date.now() + seq++
    toasts.value = [...toasts.value.slice(-3), { id, message, tone }]
    if (import.meta.client) setTimeout(() => dismiss(id), ms)
  }
  function dismiss(id: number) {
    toasts.value = toasts.value.filter(t => t.id !== id)
  }
  return { toasts, push, dismiss }
}

/** Extracts a readable message from a $fetch/useFetch error. */
export function skillsErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  const e = error as { data?: { statusMessage?: string; message?: string }; statusMessage?: string; message?: string } | null
  return e?.data?.statusMessage || e?.data?.message || e?.statusMessage || e?.message || fallback
}
