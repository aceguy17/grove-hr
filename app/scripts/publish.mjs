// Copies the single-file build to the repository root so GitHub Pages serves it.
import { copyFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const here = (p) => fileURLToPath(new URL(p, import.meta.url))
copyFileSync(here('../dist/index.html'), here('../../index.html'))
console.log('Copied dist/index.html to repository root')
