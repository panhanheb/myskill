import { readFileSync } from 'node:fs'
import { defineConfig } from 'tsup'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

export default defineConfig({
  entry: { index: 'src/index.ts' },
  format: ['esm'],
  platform: 'node',
  target: 'node20',
  outDir: 'dist',
  clean: true,
  splitting: false,
  sourcemap: false,
  minify: false,
  // The shared skills core (../web/shared/core) is bundled in; npm deps stay external.
  external: ['@clack/prompts', 'picocolors', 'yaml'],
  define: { __CLI_VERSION__: JSON.stringify(pkg.version) },
})
