import type { Directive } from 'vue'

/**
 * v-sk-reveal (fade up on scroll, optional delay in ms) and v-sk-tilt (3D tilt
 * with a cursor spotlight). Same motion language as the portfolio, under
 * registry-specific names so they never clash with the host's directives.
 * Elements already on screen at mount are not hidden (no flash), and nothing
 * moves when the user prefers reduced motion.
 */
const reducedMotion = () => typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches

type RevealEl = HTMLElement & { __skReveal?: IntersectionObserver }
const reveal: Directive<RevealEl, number | string | undefined> = {
  getSSRProps: () => ({}),
  mounted(el, binding) {
    if (reducedMotion()) return
    const rect = el.getBoundingClientRect()
    if (rect.top < window.innerHeight && rect.bottom > 0) return // already visible: don't hide it
    el.classList.add('sk-reveal')
    const delay = Math.min(Number(binding.value) || 0, 400)
    if (delay) el.style.setProperty('--sk-delay', `${delay}ms`)
    const io = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) {
        el.classList.add('is-revealed')
        io.disconnect()
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })
    io.observe(el)
    el.__skReveal = io
  },
  beforeUnmount(el) {
    el.__skReveal?.disconnect()
  },
}

type TiltEl = HTMLElement & { __skTilt?: { move: (e: PointerEvent) => void; leave: () => void } }
const tilt: Directive<TiltEl, number | undefined> = {
  getSSRProps: () => ({}),
  mounted(el, binding) {
    if (reducedMotion()) return
    const max = binding.value ?? 5
    el.classList.add('sk-tilt')
    let frame = 0
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect()
        const x = (e.clientX - r.left) / r.width
        const y = (e.clientY - r.top) / r.height
        el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`)
        el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`)
        el.style.transition = 'transform 0.18s ease-out, border-color 0.2s, box-shadow 0.3s'
        el.style.transform = `perspective(900px) rotateX(${((0.5 - y) * max).toFixed(2)}deg) rotateY(${((x - 0.5) * max).toFixed(2)}deg) translateY(-3px)`
      })
    }
    const leave = () => {
      cancelAnimationFrame(frame)
      el.style.transition = 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s, box-shadow 0.3s'
      el.style.transform = ''
    }
    el.__skTilt = { move, leave }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
  },
  beforeUnmount(el) {
    if (!el.__skTilt) return
    el.removeEventListener('pointermove', el.__skTilt.move)
    el.removeEventListener('pointerleave', el.__skTilt.leave)
  },
}

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive('sk-reveal', reveal)
  nuxtApp.vueApp.directive('sk-tilt', tilt)
})
