// A named Cloudflare Tunnel can share just the player socket. The game needs
// no IP interface and the host keeps the second socket on a separate mount.
import { once } from 'node:events'
import { chmod, lstat, mkdir, unlink } from 'node:fs/promises'
import { createConnection } from 'node:net'
import { dirname, isAbsolute, join } from 'node:path'

export function publication(origin, root, quick = false) {
  if (origin === undefined && root === undefined) return null
  if (quick) throw Error('Choose a fixed origin or --tunnel.')
  if (
    typeof origin !== 'string' ||
    origin.length > 261 ||
    !/^https:\/\/(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(origin) ||
    new URL(origin).origin !== origin
  )
    throw Error('FAZUUL_PUBLIC_ORIGIN must be an exact lowercase HTTPS origin without a path.')
  if (!root || !isAbsolute(root)) throw Error('Use an absolute FAZUUL_SOCKET_DIR with a fixed origin.')
  const player = join(root, 'player', 'http.sock')
  const desk = join(root, 'host', 'http.sock')
  if (Buffer.byteLength(player) >= 104) throw Error('Choose a shorter socket directory.')
  return { origin, player, desk }
}

async function clearStaleSocket(path) {
  const file = await lstat(path).catch((e) => {
    if (e.code !== 'ENOENT') throw e
  })
  if (!file) return
  if (!file.isSocket() || file.uid !== process.getuid()) throw Error('Unexpected file at socket path.')
  const probe = createConnection({ path })
  try {
    await once(probe, 'connect')
    throw Error('This socket is already serving a world.')
  } catch (error) {
    if (error.code === 'ENOENT') return
    if (error.code !== 'ECONNREFUSED') throw error
    // SIGKILL, power failure or a crashed process can leave a stale socket.
    const current = await lstat(path)
    if (current.ino !== file.ino || current.dev !== file.dev) throw Error('Socket changed during startup.')
    await unlink(path)
  } finally {
    probe.destroy()
  }
}

export async function listenPrivate(server, path) {
  const dir = dirname(path)
  await mkdir(dir, { recursive: true, mode: 0o700 })
  const info = await lstat(dir)
  if (!info.isDirectory() || info.uid !== process.getuid() || (info.mode & 0o077) !== 0)
    throw Error('Socket directories must be private (0700) and owned by the host.')
  await clearStaleSocket(path)
  await once(server.listen(path), 'listening')
  await chmod(path, 0o600)
}
