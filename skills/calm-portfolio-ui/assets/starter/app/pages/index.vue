<template>
  <div>
    <!-- Hero -->
    <section class="hero relative overflow-hidden pb-20 pt-32 md:pb-28 md:pt-40">
      <div class="hero-backdrop pointer-events-none absolute inset-0" aria-hidden="true" />
      <div class="container-page relative grid items-center gap-12 lg:grid-cols-12">
        <div class="lg:col-span-7">
          <p class="hero-in inline-flex items-center gap-2 rounded-full border border-line bg-background px-3 py-1 text-sm text-on-surface-variant" style="--d: 0ms">
            <span class="relative flex h-2 w-2" aria-hidden="true">
              <span class="ping-soft absolute inline-flex h-full w-full rounded-full bg-emerald-500" />
              <span class="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            Available for new projects
          </p>
          <h1 class="hero-in mt-6 text-5xl font-bold tracking-tight text-on-surface sm:text-6xl" style="--d: 60ms">{{ site.name }}</h1>
          <p class="hero-in mt-4 text-xl text-on-surface-variant sm:text-2xl" style="--d: 120ms">{{ site.role }}</p>
          <p class="hero-in mt-6 max-w-xl leading-relaxed text-on-surface-variant md:text-lg" style="--d: 180ms">{{ site.tagline }}</p>
          <div class="hero-in mt-8 flex flex-wrap gap-3" style="--d: 240ms">
            <a href="#work" class="btn-primary group">
              See my work
              <span class="material-symbols-outlined text-[18px] transition-transform group-hover:translate-x-0.5" aria-hidden="true">arrow_forward</span>
            </a>
            <a :href="site.cta.href" class="btn-secondary">{{ site.cta.label }}</a>
          </div>
          <dl class="hero-in mt-10 grid max-w-md grid-cols-3 border-t border-line pt-6" style="--d: 300ms">
            <div v-for="fact in facts" :key="fact.label">
              <dt class="text-xs uppercase tracking-wider text-on-surface-variant">{{ fact.label }}</dt>
              <dd class="mt-1 text-sm font-semibold text-on-surface">{{ fact.value }}</dd>
            </div>
          </dl>
        </div>

        <div class="lg:col-span-5">
          <div class="float-soft relative mx-auto max-w-sm">
            <div class="glow-pulse absolute -inset-6 rounded-full bg-primary/20 blur-3xl" aria-hidden="true" />
            <!--
              Swap the placeholder for the real photo (put it in public/), keeping the frame:
              <img src="/portrait.jpg" :alt="site.name" width="640" height="640" fetchpriority="high"
                   class="relative aspect-square w-full rounded-3xl border border-line object-cover">
            -->
            <div class="relative grid aspect-square place-items-center rounded-3xl border border-line bg-surface text-6xl font-semibold text-primary" role="img" :aria-label="site.name">
              {{ site.initials }}
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Plain section -->
    <section id="services" class="section border-t border-line">
      <div class="container-page">
        <SectionHeading eyebrow="Services" title="What I do" lead="One calm sentence that frames the cards below." />
        <div class="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <article v-for="(item, i) in services" :key="item.title" v-reveal="i * 70" v-tilt class="card card-hover p-6">
            <span class="material-symbols-outlined text-[24px] text-primary" aria-hidden="true">{{ item.icon }}</span>
            <h3 class="mt-4 text-lg font-semibold text-on-surface">{{ item.title }}</h3>
            <p class="mt-2 text-sm leading-relaxed text-on-surface-variant">{{ item.body }}</p>
          </article>
        </div>
      </div>
    </section>

    <!-- Alternate section -->
    <section id="work" class="section section-alt">
      <div class="container-page">
        <SectionHeading eyebrow="Work" title="Selected projects" lead="A few projects, each with the problem, the result and the stack." />
        <div class="mt-12 grid gap-5 md:grid-cols-2">
          <article v-for="(project, i) in projects" :key="project.title" v-reveal="i * 70" v-tilt="4" class="relative overflow-hidden rounded-3xl border border-line bg-background p-6 sm:p-7">
            <div class="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-primary/[0.06] to-transparent" aria-hidden="true" />
            <div class="relative">
              <div class="flex items-start justify-between gap-4">
                <div class="grid h-16 w-16 place-items-center rounded-2xl bg-white shadow-md ring-1 ring-black/5 dark:ring-white/10">
                  <span class="material-symbols-outlined text-[28px] text-primary" aria-hidden="true">{{ project.icon }}</span>
                </div>
                <span class="rounded-full border border-line bg-surface px-2.5 py-0.5 text-[11px] font-medium text-on-surface-variant">{{ project.status }}</span>
              </div>
              <p class="mt-5 text-xs font-semibold uppercase tracking-wider text-primary">{{ project.category }}</p>
              <h3 class="mt-2 text-xl font-semibold tracking-tight text-on-surface">{{ project.title }}</h3>
              <p class="mt-2 text-sm leading-relaxed text-on-surface-variant">{{ project.body }}</p>
              <ul class="mt-5 flex flex-wrap gap-2" aria-label="Tech stack">
                <li v-for="tag in project.tags" :key="tag" class="chip">{{ tag }}</li>
              </ul>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Plain section -->
    <section id="contact" class="section border-t border-line">
      <div class="container-page">
        <SectionHeading center eyebrow="Contact" title="Let's work together" lead="Tell me about your project. I usually reply within two working days." />
        <div v-reveal class="mt-10 flex flex-wrap justify-center gap-3">
          <a :href="`mailto:${site.email}`" class="btn-primary group">
            Email me
            <span class="material-symbols-outlined text-[18px] transition-transform group-hover:translate-x-0.5" aria-hidden="true">arrow_forward</span>
          </a>
          <a v-for="item in site.social" :key="item.href" :href="item.href" target="_blank" rel="noopener noreferrer" class="btn-secondary">
            <Icon :name="item.icon" size="18" aria-hidden="true" />
            {{ item.label }}
          </a>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
const site = useAppConfig().site

useSeoMeta({
  title: `${site.name}: ${site.role}`,
  description: site.tagline,
  ogTitle: `${site.name}: ${site.role}`,
  ogDescription: site.tagline,
})

// Placeholder content: replace with the real facts, services and projects.
const facts = [
  { label: 'Experience', value: '5+ years' },
  { label: 'Projects', value: '40+' },
  { label: 'Based in', value: 'City' },
]

const services = [
  { icon: 'code', title: 'Web development', body: 'Fast, accessible websites and web apps with Nuxt and TypeScript.' },
  { icon: 'smartphone', title: 'Mobile apps', body: 'Cross-platform apps that feel native on iOS and Android.' },
  { icon: 'palette', title: 'UI/UX design', body: 'Calm, consistent interfaces built on a small design system.' },
]

const projects = [
  { icon: 'storefront', category: 'E-commerce', status: 'Live', title: 'Project one', body: 'The problem, what you built, and the measurable result.', tags: ['Nuxt', 'Tailwind', 'Cloudflare'] },
  { icon: 'insights', category: 'Dashboard', status: 'In progress', title: 'Project two', body: 'The problem, what you built, and the measurable result.', tags: ['Vue', 'TypeScript', 'Supabase'] },
]
</script>

<style scoped>
/* Hero backdrop: a static accent glow plus a 56px grid, masked to fade out. */
.hero { contain: paint; }
.hero-backdrop {
  background-image:
    radial-gradient(ellipse 60% 55% at 50% -5%, rgb(var(--accent-rgb) / 0.14), transparent 70%),
    linear-gradient(to right, rgb(var(--border-rgb) / 0.55) 1px, transparent 1px),
    linear-gradient(to bottom, rgb(var(--border-rgb) / 0.55) 1px, transparent 1px);
  background-size: 100% 100%, 56px 56px, 56px 56px;
  -webkit-mask-image: radial-gradient(ellipse 75% 65% at 50% 0%, #000 35%, transparent 80%);
  mask-image: radial-gradient(ellipse 75% 65% at 50% 0%, #000 35%, transparent 80%);
}
/* Entrance stagger: set --d per line (0, 60, 120, 180, 240, 300ms). */
.hero-in { animation: hero-in 0.7s cubic-bezier(0.22, 1, 0.36, 1) both; animation-delay: var(--d, 0ms); }
@keyframes hero-in { from { opacity: 0; transform: translate3d(0, 12px, 0); } to { opacity: 1; transform: none; } }
</style>
