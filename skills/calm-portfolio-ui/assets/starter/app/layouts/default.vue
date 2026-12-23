<template>
  <!-- One root element: Nuxt needs it for layout transitions. -->
  <div>
    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white dark:focus:text-zinc-950"
    >Skip to content</a>
    <ScrollProgress />
    <SiteHeader />
    <main id="main" tabindex="-1" class="outline-none">
      <slot />
    </main>
    <SiteFooter />
  </div>
</template>
