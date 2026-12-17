import { lstatSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { join, resolve } from 'node:path'
import { publication } from './publication.js'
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
const published = publication(process.env.FAZUUL_PUBLIC_ORIGIN, process.env.FAZUUL_SOCKET_DIR, remote)
const tunnel = { enabled: remote }
const repo = process.env.FAZUUL_REPOSITORY
if (repo && !/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+(?:\/tree\/[\da-f]{40})?$/.test(repo))
  throw Error('Use an HTTPS GitHub repository or commit URL.')
// A redeploy with an incorrect volume must never replace the world with a blank one.
if (process.env.FAZUUL_REQUIRE_SAVE === '1') {
  const path = join(folder, 'island.sqlite')
  if (!lstatSync(path).isFile()) throw Error('Missing island database.')
  const db = new DatabaseSync(path)
  try {
    if (!db.prepare("SELECT 1 FROM field WHERE id='world'").get()) throw Error('Saved world missing.')
  } finally {
    db.close()
  }
}
const { source, revision } = archive(join(folder, 'release'))
const alpha = await startAlpha({ folder, port, hostPort, source, tunnel, published, repository: repo })
console.log('Fazuul · release', revision.slice(0, 12))
console.log(published ? 'Private dashboard socket' : 'Host dashboard', published?.desk || alpha.desk)
console.log(published ? 'Public player address' : 'Local player view', alpha.play)
const stop = remote ? connectTunnel(alpha.play, tunnel) : null
if (!remote && !published) console.log('Local only. To host a Quick Tunnel run npm start -- --tunnel.')
let closing = false
for (const sig of ['SIGINT', 'SIGTERM'])
  process.on(sig, () => {
    if (closing) return
    closing = true
    stop?.()
    alpha.close()
    setTimeout(() => process.exit(0), 2200).unref()
  })
