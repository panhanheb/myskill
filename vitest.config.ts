import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['packages/*/tests/**/*.test.ts', 'scripts/**/*.test.ts'],
    environment: 'node',
    // CLI tests write to temp folders and use an injected fetch: nothing touches the network.
    testTimeout: 20_000,
  },
})
