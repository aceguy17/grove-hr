import { homedir } from 'node:os'
import { join } from 'node:path'
import { mkdirSync } from 'node:fs'
import { createApp } from './app.mjs'
process.umask(0o077)
const directory = process.env.GROVE_DATA || join(homedir(), '.grove-hr')
mkdirSync(directory, { recursive: true, mode: 0o700 })
const port = Number(process.env.PORT || 4177)
const origin = process.env.APP_ORIGIN || 'http://localhost:' + port
const host = process.env.HOST || '127.0.0.1'
if ((host !== '127.0.0.1' || process.env.NODE_ENV === 'production') && !origin.startsWith('https://'))
  throw Error('HTTPS origin required')
const app = createApp({ path: join(directory, 'grove.sqlite'), origin })
app.listen(port, host, () => console.log('Grove workspace at ' + origin))
