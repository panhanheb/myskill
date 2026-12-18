// Calm Portfolio UI starter. Copy to the project root (replaces the scaffolded nuxt.config.ts).
// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: ['@nuxtjs/tailwindcss', '@nuxt/icon'],

  // Add '~/assets/css/khmer.css' after main.css when the site has Khmer text.
  css: ['~/assets/css/main.css'],

  // main.css already contains the @tailwind directives: don't let the module inject a second copy.
  tailwindcss: { cssPath: false },

  // Bundle the Material Design Icons used by the footer, so icons render on the server without a network call.
  icon: { serverBundle: { collections: ['mdi'] } },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Site title',
      meta: [
        { name: 'description', content: 'One-sentence description.' },
        { name: 'theme-color', content: '#ffffff', media: '(prefers-color-scheme: light)' },
        { name: 'theme-color', content: '#09090b', media: '(prefers-color-scheme: dark)' },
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
        // Apply the saved or system theme before first paint (no light-mode flash).
        innerHTML: "try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}",
        tagPosition: 'head',
      }],
    },
  },
})
