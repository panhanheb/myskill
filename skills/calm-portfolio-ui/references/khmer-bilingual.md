# Khmer and English / Khmer sites

Read this only when the site has Khmer text.

## Contents

- Khmer typography (any site with Khmer text)
- English and Khmer by domain (bilingual sites)
- Checklist

## Khmer typography

1. Download Battambang Regular and Bold (SIL Open Font License) from https://fonts.google.com/specimen/Battambang
   and save them as `app/assets/fonts/Battambang-Regular.ttf` and `app/assets/fonts/Battambang-Bold.ttf`.
   If the files can't be downloaded, add `&family=Battambang:wght@400;700` to the Inter stylesheet URL in
   `nuxt.config.ts` and delete the two `@font-face` blocks from `khmer.css` instead.
2. Add `'~/assets/css/khmer.css'` to `css` in `nuxt.config.ts`, after `main.css`.
3. Set `lang="km"` on `<html>` for Khmer pages, or `lang="km"` on the element that holds Khmer text.

What `khmer.css` does:

- Loads Battambang only for Khmer code points (`unicode-range`), so English pages never download it.
- Sets `line-height: 1.75` for body text and `1.45` for headings (Khmer has tall stacked vowels and subscripts).
- Removes negative letter-spacing and uppercase tracking, which break Khmer character clusters.

Don't apply `uppercase`, `tracking-tight` or `font-bold` faux styles to Khmer text, and don't set
`line-height` below 1.4 on Khmer headings.

## English and Khmer by domain

The portfolio serves each language on its own host, which is best for SEO:

- `example.com` serves English (the default); `km.example.com` serves Khmer.
- The language comes from the request host. It is never stored in localStorage or a cookie.

| File | Purpose |
|---|---|
| `shared/locale.ts` | `localeFromHost(host)`, `hostForLocale(locale)`, `originForLocale(locale)`, and per-language `SEO` text (title, description, `og:locale`) |
| `server/plugins/localeHead.ts` | Nitro `render:html` hook: writes `lang`, title, description, Open Graph tags, the canonical URL and `hreflang` links (`en`, `km`, `x-default`) into the HTML for each host |
| `server/routes/sitemap.xml.ts` | sitemap per host |
| `server/routes/robots.txt.ts` | robots.txt per host; don't also ship `public/robots.txt`, which would be served instead |

```ts
// shared/locale.ts
export type Locale = 'en' | 'km'
export const SITE_HOST = 'example.com'

export function localeFromHost(host: string | undefined): Locale {
  return host?.toLowerCase().startsWith('km.') ? 'km' : 'en'
}
export function hostForLocale(locale: Locale): string {
  return locale === 'km' ? `km.${SITE_HOST}` : SITE_HOST
}
export function originForLocale(locale: Locale): string {
  return `https://${hostForLocale(locale)}`
}
```

Content and switching:

- English decides list structure (items, order, logos, icons). Khmer overrides only text, matched by index; an
  empty Khmer string falls back to English.
- The language switch is a real link to the other host that keeps the path and hash:
  `<a :href="originForLocale(other) + route.fullPath" :hreflang="other" :lang="other">ខ្មែរ</a>`.
- On Cloudflare Workers, add both hosts as custom domains in `wrangler.jsonc` `routes`, and set
  `NUXT_PUBLIC_SITE_URL` to the English origin.

## Checklist

- [ ] Khmer pages have `lang="km"` on `<html>` and Battambang loads (Network panel shows the font only on Khmer pages).
- [ ] No negative letter-spacing or uppercase on Khmer text; stacked vowels are not clipped in headings or buttons.
- [ ] Each host has its own canonical URL, `hreflang` set (`en`, `km`, `x-default`), sitemap and robots.txt.
- [ ] The language switch keeps the current path and hash.
