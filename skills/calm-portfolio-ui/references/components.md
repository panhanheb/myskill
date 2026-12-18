# Building blocks

Compose every page from these patterns. The starter's `app/pages/index.vue` already uses the hero,
service cards, rich project cards and the contact block; copy markup from there or from below.

## Contents

- Section shell
- Section heading
- Card
- Rich feature or project card
- Filters and search
- Buttons
- Forms
- Pills, chips and facts
- Page header for inner pages

## Section shell

Alternate plain and `section-alt` down the page. Every section has an `id`.

```vue
<section id="services" class="section border-t border-line">   <!-- plain -->
<section id="work" class="section section-alt">                <!-- alternate background -->
  <div class="container-page">
    <SectionHeading eyebrow="Services" title="What I do" lead="One calm sentence." />
    <div class="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      <!-- cards -->
    </div>
  </div>
</section>
```

## Section heading

`<SectionHeading eyebrow="..." title="..." lead="..." />` (`app/components/SectionHeading.vue`).
Add `center` for centered sections such as contact or call-to-action blocks. The eyebrow is one or two
words; the title is a short sentence in sentence case; the lead is a single sentence.

## Card

```vue
<article v-for="(item, i) in items" :key="item.title" v-reveal="i * 70" v-tilt class="card card-hover p-6">
  <span class="material-symbols-outlined text-[24px] text-primary" aria-hidden="true">{{ item.icon }}</span>
  <h3 class="mt-4 text-lg font-semibold text-on-surface">{{ item.title }}</h3>
  <p class="mt-2 text-sm leading-relaxed text-on-surface-variant">{{ item.body }}</p>
</article>
```

Stagger reveals with `i * 70` and keep grids to about six cards. Use `v-tilt` only on cards that
are, or contain, a link or button.

## Rich feature or project card

```vue
<article v-tilt="4" class="relative overflow-hidden rounded-3xl border border-line bg-background p-6 sm:p-7">
  <div class="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-primary/[0.06] to-transparent" aria-hidden="true" />
  <div class="relative">
    <div class="flex items-start justify-between gap-4">
      <div class="grid h-16 w-16 place-items-center rounded-2xl bg-white shadow-md ring-1 ring-black/5 dark:ring-white/10">
        <img :src="project.logo" alt="" width="40" height="40" loading="lazy">
      </div>
      <span class="rounded-full border border-line bg-surface px-2.5 py-0.5 text-[11px] font-medium text-on-surface-variant">Live</span>
    </div>
    <p class="mt-5 text-xs font-semibold uppercase tracking-wider text-primary">{{ project.category }}</p>
    <h3 class="mt-2 text-xl font-semibold tracking-tight text-on-surface">
      <NuxtLink :to="project.to" class="after:absolute after:inset-0">{{ project.title }}</NuxtLink>
    </h3>
    <p class="mt-2 text-sm leading-relaxed text-on-surface-variant">{{ project.body }}</p>
    <ul class="mt-5 flex flex-wrap gap-2" aria-label="Tech stack">
      <li v-for="tag in project.tags" :key="tag" class="chip">{{ tag }}</li>
    </ul>
  </div>
</article>
```

The `after:absolute after:inset-0` link makes the whole card clickable while keeping one accessible link name.

## Filters and search

```vue
<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
  <div class="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
    <button
      v-for="c in categories" :key="c" type="button"
      :class="['filter-btn', active === c ? 'filter-btn-active' : 'filter-btn-idle']"
      :aria-pressed="active === c"
      @click="active = c"
    >{{ c }}</button>
  </div>
  <label class="relative block sm:w-72">
    <span class="sr-only">Search projects</span>
    <span class="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant" aria-hidden="true">search</span>
    <input v-model="query" type="search" class="input !pl-10" placeholder="Search projects">
  </label>
</div>
```

Show an empty state (`card p-10 text-center text-on-surface-variant`) when nothing matches, with a
`btn-secondary` that clears the filters.

## Buttons

| Button | Classes | Use |
|---|---|---|
| Primary | `btn-primary` | the one main action of a section (the header CTA is the only extra) |
| Secondary | `btn-secondary` | every other action |
| Icon only | `grid h-9 w-9 place-items-center rounded-lg border border-line` + `aria-label` | theme, menu, social |
| With arrow | add `group` and an `arrow_forward` symbol with `transition-transform group-hover:translate-x-0.5` | forward actions |

Use `<a>`/`<NuxtLink>` for navigation and `<button type="button">` for actions; never a clickable `<div>`.

## Forms

```vue
<form class="grid gap-4 sm:grid-cols-2" @submit.prevent="submit">
  <label>
    <span class="label">Name</span>
    <input v-model="form.name" class="input" name="name" autocomplete="name" required>
  </label>
  <label>
    <span class="label">Email</span>
    <input v-model="form.email" class="input" type="email" name="email" autocomplete="email" required>
  </label>
  <label class="sm:col-span-2">
    <span class="label">Message</span>
    <textarea v-model="form.message" class="input min-h-[140px]" name="message" required />
  </label>
  <!-- Honeypot: hidden from people, filled by bots; reject submissions where it has a value. -->
  <input v-model="form.website" class="hidden" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
  <div class="sm:col-span-2 flex items-center gap-4">
    <button type="submit" class="btn-primary" :disabled="sending">{{ sending ? 'Sending…' : 'Send message' }}</button>
    <p class="text-sm text-on-surface-variant" role="status" aria-live="polite">{{ status }}</p>
  </div>
</form>
```

- Error state: add `border-red-500/60 focus:ring-red-500/20` to the input and a
  `<p class="mt-1.5 text-xs text-red-600 dark:text-red-400">` linked with `aria-describedby`.
- Submit to a server route (`server/api/contact.post.ts`) that validates input and rate-limits; never put
  mail-service keys in client code.

## Pills, chips and facts

- Availability pill: `inline-flex items-center gap-2 rounded-full border border-line bg-background px-3 py-1 text-sm`
  with an emerald dot that has a `ping-soft` ring (see the hero in the starter page).
- Status pill: `rounded-full border border-line bg-surface px-2.5 py-0.5 text-[11px] font-medium text-on-surface-variant`.
- Tech tags: `<li class="chip">` inside a `<ul class="flex flex-wrap gap-2">`.
- Facts row: `<dl class="grid grid-cols-3 border-t border-line pt-6">` with `dt` `text-xs uppercase tracking-wider`
  and `dd` `text-sm font-semibold`.

## Page header for inner pages

Inner pages (`/projects`, `/blog/...`) start with a smaller hero, not the home hero:

```vue
<section class="relative overflow-hidden pb-12 pt-32 md:pt-36">
  <div class="container-page">
    <nav aria-label="Breadcrumb" class="text-sm text-on-surface-variant">
      <NuxtLink to="/" class="hover:text-on-surface">Home</NuxtLink> <span aria-hidden="true">/</span> Projects
    </nav>
    <h1 class="mt-4 text-4xl font-bold tracking-tight text-on-surface sm:text-5xl">Projects</h1>
    <p class="section-lead">One calm sentence about this page.</p>
  </div>
</section>
```

Set `useSeoMeta({ title, description })` on every page.
