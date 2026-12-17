import { fileURLToPath } from 'node:url'
import { join, resolve } from 'node:path'
import { archive } from './bundle.js'
import { startAlpha } from './service.js'
import { connectTunnel } from './tunnel.js'

process.umask(0o077)
const remote = process.argv.includes('--tunnel')
const folder = resolve(
  process.env.FAZUUL_HOME || fileURLToPath(new URL('./.runtime/alpha/', import.meta.url)),
)
const port = Number(process.env.PORT || 4280)
const hostPort = Number(process.env.HOST_PORT || 4281)
const tunnel = { enabled: remote }
const repo = process.env.FAZUUL_REPOSITORY
if (repo && !/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+(?:\/tree\/[\da-f]{40})?$/.test(repo))
  throw Error('Use an HTTPS GitHub repository or commit URL.')
const { source, revision } = archive(join(folder, 'release'))
const alpha = await startAlpha({ folder, port, hostPort, source, tunnel, repository: repo })
console.log('Fazuul · release', revision.slice(0, 12))
console.log('Host dashboard', alpha.desk)
console.log('Local player view', alpha.play)
const stop = remote ? connectTunnel(alpha.play, tunnel) : null
if (!remote) console.log('Local only. To host a Quick Tunnel run npm start -- --tunnel.')
let closing = false
for (const sig of ['SIGINT', 'SIGTERM'])
  process.on(sig, () => {
    if (closing) return
    closing = true
    stop?.()
    alpha.close()
    setTimeout(() => process.exit(0), 2200).unref()
  })
