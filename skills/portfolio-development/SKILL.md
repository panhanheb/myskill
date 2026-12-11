---
name: portfolio-development
description: Plan, build and ship a developer portfolio site end to end - content structure (hero, projects, experience, services, contact), project case studies, SEO and Open Graph, performance budgets, accessibility, an optional English/Khmer bilingual setup, a contact form with spam protection, and deployment to Cloudflare. Use when the user creates or improves a personal portfolio, writes project case studies, or asks how to make their portfolio faster, more discoverable or more convincing to clients and employers.
license: MIT
compatibility: Framework-agnostic guidance; code examples use Nuxt 4 and Tailwind CSS.
metadata:
  title: "Portfolio Development"
  version: "1.0.0"
  author: "Nheb Panha"
  category: "web"
  tags: "portfolio, nuxt, seo, accessibility, performance, content"
---

# Portfolio development

A portfolio has one job: make the right visitor take one action (hire, contact, download CV). Every section either builds trust toward that action or goes.

For the visual system (tokens, cards, buttons, motion), use the **calm-portfolio-ui** skill if it is installed. This skill covers content, structure, SEO, performance and shipping.

## 1. Content structure

Order sections by what a visitor needs to decide:

1. **Hero**: name, one-line role ("Full-stack developer building Flutter and Nuxt products"), one primary CTA, one secondary CTA, a real photo.
2. **Proof**: 3–6 selected projects, each a card linking to a case study.
3. **Services or skills**: grouped by what you deliver, not by a wall of logos.
4. **Experience**: roles with outcomes, newest first.
5. **Testimonials** (only real ones, with name and role).
6. **Contact**: form plus direct email and social links.

## 2. Project case studies

Use this template for each project page:

```markdown
# Project name
One sentence: what it is and who it is for.

**Role:** Lead developer · **Stack:** Flutter, Nuxt, Supabase · **Year:** 2026 · [Live](https://...) · [Source](https://...)

## Problem
## What I built
## Hard parts and decisions
## Results  (numbers: users, speed, revenue, time saved)
## Screenshots
```

Lead with outcomes. Show the decision you made and why, not a list of features.

## 3. SEO

- One unique `<title>` (≤ 60 chars) and meta description (≤ 155 chars) per page.
- Open Graph and Twitter tags with a 1200×630 image per page.
- Canonical URL on every page; `sitemap.xml` and `robots.txt` served per host.
- JSON-LD: `Person` on the home page, `CreativeWork`/`SoftwareSourceCode` on project pages.
- Bilingual sites: separate hosts or paths per language, `hreflang` for each plus `x-default`, and a `lang` attribute that matches the content.

## 4. Performance budget

| Metric | Budget |
|---|---|
| LCP | < 2.0 s on 4G mobile |
| CLS | < 0.05 |
| INP | < 200 ms |
| JS on first load | < 120 KB gzipped |

How:
- Hero image: modern format (AVIF/WebP), explicit `width`/`height`, `fetchpriority="high"`, no lazy loading.
- Everything below the fold: `loading="lazy"`.
- Fonts: preconnect, `font-display: swap`, metric-matched fallback, subset by `unicode-range` (e.g. Khmer only when needed).
- Animations: only `transform` and `opacity`; respect `prefers-reduced-motion`.

## 5. Accessibility

- Skip link, landmarks (`header`, `main`, `footer`), one `h1` per page, headings in order.
- Visible focus ring; every icon button has an `aria-label`.
- Text contrast ≥ 4.5:1 in both light and dark themes.
- Forms: real `<label>`s, errors announced with `aria-live`, no placeholder-only labels.

## 6. Contact form

- Validate on the server (length limits, email format); never trust the client.
- Spam protection: a honeypot field plus Cloudflare Turnstile; rate-limit by IP.
- Send through a transactional email API from a server route; keep API keys in server-only runtime config.
- Show a clear success state and an alternative (direct email) if sending fails.

## 7. Ship

- [ ] Lighthouse ≥ 95 for Performance, Accessibility, Best Practices and SEO on mobile.
- [ ] Both themes and both languages checked on a real phone.
- [ ] 404 page, favicon set, `theme-color`, social preview verified with a card validator.
- [ ] Analytics that respect privacy (no cookie banner needed): Cloudflare Web Analytics or Plausible.
- [ ] Deploy (Cloudflare Workers: `nitro.preset: 'cloudflare_module'`, custom domains in `wrangler.jsonc`).
