import type { Config } from 'tailwindcss'
import forms from '@tailwindcss/forms'
import containerQueries from '@tailwindcss/container-queries'

// Copied from the portfolio (calm-portfolio-ui skill: assets/starter/tailwind.config.ts).
// Theme colors read RGB channels from CSS variables, so `bg-primary/10` works in both themes.
const themed = (name: string) => `rgb(var(--${name}) / <alpha-value>)`

export default <Partial<Config>>{
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: themed('accent-rgb'),
        'primary-strong': themed('accent-strong-rgb'),
        background: themed('bg-rgb'),
        surface: themed('surface-rgb'),
        line: themed('border-rgb'),
        'on-background': themed('text-rgb'),
        'on-surface': themed('text-rgb'),
        'on-surface-variant': themed('muted-rgb'),
      },
      fontFamily: {
        headline: ['Inter', '"Battambang"', '"Inter Fallback"', 'system-ui', 'sans-serif'],
        body: ['Inter', '"Battambang"', '"Inter Fallback"', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      maxWidth: { page: '72rem' },
    },
  },
  plugins: [forms({ strategy: 'class' }), containerQueries],
}
