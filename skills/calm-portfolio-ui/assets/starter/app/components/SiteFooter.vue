<template>
  <footer class="border-t border-line bg-surface">
    <div class="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <a href="/" class="font-semibold tracking-tight text-on-surface">{{ site.name }}</a>
        <p class="mt-3 text-sm leading-relaxed text-on-surface-variant">{{ site.tagline }}</p>
        <ul class="mt-5 flex gap-2">
          <li v-for="item in site.social" :key="item.href">
            <a
              :href="item.href"
              :aria-label="item.label"
              target="_blank"
              rel="noopener noreferrer"
              class="grid h-9 w-9 place-items-center rounded-lg border border-line bg-background text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary"
            >
              <Icon :name="item.icon" size="18" aria-hidden="true" />
            </a>
          </li>
        </ul>
      </div>

      <nav aria-labelledby="footer-links">
        <h2 id="footer-links" class="text-sm font-semibold text-on-surface">Quick links</h2>
        <ul class="mt-4 space-y-2.5 text-sm">
          <li v-for="link in site.nav" :key="link.href">
            <a :href="link.href" class="text-on-surface-variant transition-colors hover:text-primary">{{ link.label }}</a>
          </li>
        </ul>
      </nav>

      <div>
        <h2 class="text-sm font-semibold text-on-surface">Services</h2>
        <ul class="mt-4 space-y-2.5 text-sm text-on-surface-variant">
          <li v-for="service in site.services" :key="service">{{ service }}</li>
        </ul>
      </div>

      <div>
        <h2 class="text-sm font-semibold text-on-surface">Contact</h2>
        <ul class="mt-4 space-y-3 text-sm text-on-surface-variant">
          <li class="flex items-center gap-2.5">
            <Icon name="mdi:email-outline" size="16" class="text-primary" aria-hidden="true" />
            <a :href="`mailto:${site.email}`" class="transition-colors hover:text-primary">{{ site.email }}</a>
          </li>
          <li class="flex items-center gap-2.5">
            <Icon name="mdi:map-marker-outline" size="16" class="text-primary" aria-hidden="true" />
            <span>{{ site.location }}</span>
          </li>
        </ul>
      </div>
    </div>

    <div class="border-t border-line">
      <p class="container-page py-6 text-xs text-on-surface-variant">© {{ year }} {{ site.name }}. All rights reserved.</p>
    </div>
  </footer>
</template>

<script setup lang="ts">
const site = useAppConfig().site
const year = new Date().getFullYear()
</script>
