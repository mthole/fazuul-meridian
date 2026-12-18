import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { posts, removePost } from '../field/commons.js'
import { Game } from '../field/engine.js'
import { rooms } from '../field/catalog.js'
import { Accounts, atomic, check, DAY } from './accounts.js'
import { Snapshots } from './snapshots.js'

export const capacity = 32
export class Island {
  constructor(folder) {
    mkdirSync(folder, { recursive: true, mode: 0o700 })
    this.started = Date.now()
    this.db = new DatabaseSync(join(folder, 'island.sqlite'))
    this.db.exec('PRAGMA locking_mode=EXCLUSIVE; PRAGMA busy_timeout=2000; PRAGMA synchronous=FULL')
    this.accounts = new Accounts(this.db)
    this.game = new Game(this.db)
    this.current = new Map()
    this.snapshots = new Snapshots(join(folder, 'backups'))
    this.bytes = 0
    this.high = 0
    this.maintenance()
  }
  maintenance() {
    try {
      this.accounts.cleanup()
      if (this.db.prepare('SELECT 1 FROM accounts LIMIT 1').get()) {
        this.game.save()
        this.snapshots.write(this.db)
      }
    } catch {
      this.snapshots.problem = true
      console.error('Check the private disk and snapshots in the host dashboard.')
    }
  }
  join(account, ws) {
    const game = this.game
    const playing = this.current.get(account.id)
    if (this.accounts.paused) return ws.close(4004, 'Paused')
    if (!playing && game.people.size >= capacity) return ws.close(1013, 'Full')
    const send = (message) => {
      if (ws.readyState !== 1 || ws.bufferedAmount >= 262144) return false
      // Account binding and the guest lookup key stay server-side.
      const frame = JSON.stringify(
        message.t === 'hello' ? { t: 'hello', id: message.id, fresh: message.fresh } : message,
      )
      this.bytes += Buffer.byteLength(frame)
      ws.send(frame)
      return true
    }
    const p = game.join(send, account.guest, playing?.p.id, account.handle)
    p.retire = () => ws.close(4001, 'Moved to another device')
    const entry = { p, ws, game }
    this.current.set(account.id, entry)
    this.high = Math.max(this.high, this.current.size)
    this.db
      .prepare('UPDATE accounts SET pilot=?,lastPlay=?,visits=visits+1 WHERE id=?')
      .run(p.key, Date.now(), account.id)
    if (account.assisted) this.rescue(account.id)
    if (!this.hasSnapshot) {
      this.maintenance()
      this.hasSnapshot = !this.snapshots.problem
    }
    ws.once('close', () => {
      if (this.current.get(account.id) !== entry) return
      this.current.delete(account.id)
      game.leave(p)
    })
    return (m) => {
      if (this.current.get(account.id) === entry) game.receive(p, m)
    }
  }
  drop(id, code = 4003) {
    const entry = this.current.get(id)
    if (!entry) return
    this.current.delete(id)
    entry.game.leave(entry.p)
    entry.ws.close(code)
  }
  rescue(id) {
    const entry = this.current.get(id)
    if (entry) entry.game.receive(entry.p, { t: 'cmd', text: 'return to port' })
    this.db.prepare('UPDATE accounts SET assisted=? WHERE id=?').run(+!entry, id)
  }
  report() {
    const now = Date.now()
    const rows = this.db
      .prepare(
        'SELECT id,handle,pilot AS guest,joined,visits,lastPlay,suspended,assisted FROM accounts ORDER BY lastPlay DESC,joined DESC',
      )
      .all()
    const users = rows
      .map(({ guest, ...account }) => {
        const active = this.current.get(account.id)
        const d = active?.p.d || (guest && this.game.load(guest))
        return { ...account, online: !!active, alias: d?.name, location: d ? rooms[d.room]?.title : null }
      })
      .sort((a, b) => Number(b.online) - Number(a.online))
    return {
      users,
      passes: this.accounts.list(),
      posts: posts(this.game),
      paused: this.accounts.paused,
      updated: now,
      started: this.started,
      traffic: this.bytes,
      capacity,
      peak: this.high,
      today: users.filter((u) => u.lastPlay > now - DAY).length,
      saves: this.snapshots.all(),
      warning: this.snapshots.problem,
    }
  }
  control(action, data) {
    const a = this.accounts
    if (action === 'erase-post') {
      check(typeof data.id === 'string' && removePost(this.game, data.id), 'That entry has changed.', 404)
      return
    }
    if (action === 'invite') return a.issue(data.seats, data.days)
    if (action === 'revoke') {
      a.revoke(data.id)
      return
    }
    if (action === 'pause' || action === 'resume') {
      a.paused = action === 'pause'
      if (a.paused) for (const id of this.current.keys()) this.drop(id, 4004)
      return
    }
    if (action === 'backup') {
      this.game.save()
      return { name: this.snapshots.write(this.db, 'manual') }
    }
    if (action === 'reset') {
      check(data.confirm === 'RESET ISLAND', 'Type RESET ISLAND to confirm.')
      this.game.save()
      const name = this.snapshots.write(this.db, 'reset')
      for (const id of this.current.keys()) this.drop(id, 4005)
      atomic(this.db, () => {
        this.db.exec('UPDATE accounts SET pilot=NULL,assisted=0; DELETE FROM field;')
      })
      this.game = new Game(this.db)
      return { name }
    }
    const { id } = data
    check(Number.isSafeInteger(id) && a.account(id), 'Guest not found.', 404)
    if (action === 'rescue') return this.rescue(id)
    if (action === 'recover') return a.issue(1, 1, id)
    if (['suspend', 'reinstate', 'disconnect'].includes(action)) {
      if (action !== 'disconnect')
        this.db.prepare('UPDATE accounts SET suspended=? WHERE id=?').run(+(action === 'suspend'), id)
      if (action !== 'reinstate') {
        a.signOutAll(id)
        this.drop(id, 4006)
      }
      return
    }
    check(false, 'Unknown control.', 404)
  }
  shutdown() {
    this.game.save()
    for (const { ws } of this.current.values()) ws.terminate()
    this.current.clear()
    this.db.close()
  }
}
