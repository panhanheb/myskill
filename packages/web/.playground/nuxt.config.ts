import { fileURLToPath } from 'node:url'

/**
 * Stand-in for the Nheb Panha portfolio, used to develop and test the skills
 * layer. It reproduces the portfolio's setup from the calm-portfolio-ui skill
 * (tokens, Tailwind config, fonts, theme script) and extends the layer exactly
 * the way the real portfolio does.
 */
export default defineNuxtConfig({
  extends: ['..'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  modules: ['@nuxtjs/tailwindcss', '@nuxt/icon'],
  css: ['~/assets/css/main.css'],
  // main.css already contains the @tailwind directives; don't inject the module's default file too.
  tailwindcss: { cssPath: false },

  runtimeConfig: {
    skills: {
      // Development reads ./skills from this repository; production reads GitHub.
      source: 'local',
      localDir: fileURLToPath(new URL('../../..', import.meta.url)),
      cacheTtl: 5,
    },
  },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Nheb Panha',
      meta: [
        { name: 'description', content: 'Nheb Panha: full-stack developer.' },
        { name: 'theme-color', content: '#030712' },
        { property: 'og:type', content: 'website' },
        { name: 'twitter:card', content: 'summary_large_image' },
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,400,0..1,0&display=block' },
      ],
      script: [{
        // Apply the saved/system theme before first paint (no light-mode flash).
        innerHTML: "try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}",
        tagPosition: 'head',
      }],
    },
  },
})
