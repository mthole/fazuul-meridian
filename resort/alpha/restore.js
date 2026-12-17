// Cold restore only. The running island holds an exclusive SQLite lock.
// Revoke browser sessions and pending invites after restoring older credentials.
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { copyFileSync, renameSync, chmodSync, constants, existsSync, rmSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { Snapshots, verifyBackup } from './snapshots.js'
import { Accounts } from './accounts.js'

export function restore(folder, name) {
  if (!/^(daily|manual|reset|restore)-[\dTZ-]+-[\da-f]{8}\.sqlite$/.test(name))
    throw Error('Choose a backup by its filename.')
  const from = join(folder, 'backups', name),
    current = join(folder, 'island.sqlite')
  verifyBackup(from)
  const temp = current + '.' + randomUUID()
  try {
    copyFileSync(from, temp, constants.COPYFILE_EXCL)
    chmodSync(temp, 0o600)
    const copy = new DatabaseSync(temp)
    try {
      new Accounts(copy)
      copy.exec('BEGIN IMMEDIATE; DELETE FROM sessions; UPDATE passes SET revoked=1; COMMIT;')
    } finally {
      copy.close()
    }
    verifyBackup(temp)
    if (existsSync(current)) {
      const active = new DatabaseSync(current)
      try {
        active.exec('PRAGMA locking_mode=EXCLUSIVE; BEGIN EXCLUSIVE; COMMIT;')
        new Snapshots(join(folder, 'backups')).write(active, 'restore')
      } finally {
        active.close()
      }
    }
    for (const suffix of ['-wal', '-shm', '-journal'])
      if (existsSync(current + suffix)) throw Error('Check pending SQLite transactions before restoring.')
    renameSync(temp, current)
  } finally {
    rmSync(temp, { force: true })
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.umask(0o077)
  const folder = resolve(
    process.env.FAZUUL_HOME || fileURLToPath(new URL('./.runtime/alpha/', import.meta.url)),
  )
  if (process.argv[3] !== '--confirm')
    throw Error('Stop the host first. Run node restore.js filename.sqlite --confirm')
  restore(folder, process.argv[2])
  console.log('Backup restored. Sign in again and issue new invitations.')
}
