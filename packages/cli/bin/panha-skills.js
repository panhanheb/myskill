#!/usr/bin/env node
// Entry point for `npx panha-skills`. Checks the Node version before loading the CLI.
const [major] = process.versions.node.split('.').map(Number)
if (major < 20) {
  console.error(`panha-skills needs Node.js 20 or newer (you have ${process.versions.node}).`)
  process.exit(1)
}

import('../dist/index.js')
  .then(({ main }) => main(process.argv.slice(2)))
  .then((code) => { process.exitCode = code ?? 0 })
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
