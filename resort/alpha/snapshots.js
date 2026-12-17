import { mkdirSync, readdirSync, statSync, renameSync, rmSync, chmodSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { randomBytes } from 'node:crypto'
import { check } from './accounts.js'
export function verifyBackup(file) {
  const copy = new DatabaseSync(file, { readOnly: true })
  try {
    check(
      copy.prepare('PRAGMA integrity_check').get().integrity_check === 'ok',
      'Backup integrity check failed.',
    )
    check(copy.prepare('PRAGMA foreign_key_check').all().length === 0, 'Backup contains invalid references.')
    check(copy.prepare("SELECT 1 FROM field WHERE id='world'").get(), 'World missing from backup.')
    check(
      !copy
        .prepare('SELECT 1 FROM accounts WHERE pilot IS NOT NULL AND pilot NOT IN (SELECT id FROM field)')
        .get(),
      'Player missing from backup.',
    )
  } finally {
    copy.close()
  }
}
export class Snapshots {
  constructor(folder) {
    this.folder = folder
    mkdirSync(folder, { recursive: true, mode: 0o700 })
    this.problem = false
  }
  all() {
    return readdirSync(this.folder)
      .filter((name) => /^(daily|manual|reset|restore)-[\dTZ-]+-[a-f0-9]{8}\.sqlite$/.test(name))
      .map((name) => {
        const info = statSync(join(this.folder, name))
        return { name, bytes: info.size, created: info.mtimeMs }
      })
      .sort((a, b) => b.created - a.created)
  }
  write(db, kind = 'daily', now = new Date()) {
    const day = now.toISOString().slice(0, 10)
    const files = this.all()
    if (kind === 'daily' && files.some((f) => f.name.startsWith('daily-' + day + '-'))) return
    const name = kind + '-' + day + '-' + randomBytes(4).toString('hex') + '.sqlite'
    const file = join(this.folder, name),
      temp = file + '.part'
    try {
      db.prepare('VACUUM INTO ?').run(temp)
      chmodSync(temp, 0o600)
      verifyBackup(temp)
      renameSync(temp, file)
      if (kind === 'daily') {
        for (const f of files.filter((f) => f.name.startsWith('daily-')).slice(13))
          rmSync(join(this.folder, f.name))
      }
      this.problem = false
      return name
    } catch (error) {
      this.problem = true
      rmSync(temp, { force: true })
      throw error
    }
  }
}
