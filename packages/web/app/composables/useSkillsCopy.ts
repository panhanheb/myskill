/** Copy text to the clipboard with a toast and a short "copied" state for the button. */
export function useSkillsCopy() {
  const copied = ref(false)
  const { push } = useSkillsToast()
  let timer: ReturnType<typeof setTimeout> | undefined

  async function copy(text: string, label = 'Copied to clipboard') {
    try {
      await navigator.clipboard.writeText(text)
      copied.value = true
      push(label)
      clearTimeout(timer)
      timer = setTimeout(() => (copied.value = false), 1600)
    } catch {
      push('Copy failed. Select the text and copy it manually.', 'error')
    }
  }
  return { copied, copy }
}
