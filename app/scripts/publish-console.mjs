// Copies the single-file console build to /console/index.html so GitHub Pages serves it.
import { copyFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const here = (p) => fileURLToPath(new URL(p, import.meta.url))
mkdirSync(here('../../console'), { recursive: true })
copyFileSync(here('../dist-console/console.html'), here('../../console/index.html'))
console.log('Copied dist-console/console.html to console/index.html')
