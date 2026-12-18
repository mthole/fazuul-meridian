import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
const derive = promisify(scrypt)
const hash = (raw) => createHash('sha256').update(raw).digest('hex')
export const DAY = 86400000
const normalize = (code) =>
  String(code ?? '')
    .toUpperCase()
    .replace(/[-\s]/g, '')
export class Problem extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}
export function check(condition, message, status) {
  if (!condition) throw new Problem(message, status)
}
export function atomic(db, work) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = work()
    db.exec('COMMIT')
    return result
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}

export class Accounts {
  constructor(db, clock = Date.now) {
    this.db = db
    this.now = clock
    this.running = 0
    db.exec(`PRAGMA foreign_keys=ON;
  CREATE TABLE IF NOT EXISTS accounts(
    id INTEGER PRIMARY KEY, handle TEXT NOT NULL UNIQUE COLLATE NOCASE,
    salt TEXT NOT NULL, verifier BLOB NOT NULL, pilot TEXT UNIQUE,
    joined INTEGER NOT NULL, lastPlay INTEGER, visits INTEGER NOT NULL DEFAULT 0,
    suspended INTEGER NOT NULL DEFAULT 0, assisted INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS passes(
    id INTEGER PRIMARY KEY, digest TEXT UNIQUE NOT NULL, usesLeft INTEGER NOT NULL,
    seats INTEGER NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL,
    recovery INTEGER REFERENCES accounts(id), revoked INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS sessions(
    digest TEXT PRIMARY KEY, account INTEGER NOT NULL REFERENCES accounts(id), expires INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_account ON sessions(account);
  CREATE TABLE IF NOT EXISTS settings(name TEXT PRIMARY KEY, value TEXT NOT NULL);`)
    this.cleanup()
  }
  cleanup() {
    this.db.prepare('DELETE FROM sessions WHERE expires<=?').run(this.now())
    this.db.prepare('DELETE FROM passes WHERE expires<?').run(this.now() - 30 * DAY)
  }
  account(id) {
    return this.db
      .prepare('SELECT id,handle,pilot AS guest,suspended,assisted FROM accounts WHERE id=?')
      .get(id)
  }
  get paused() {
    return this.db.prepare("SELECT value FROM settings WHERE name='paused'").get()?.value === '1'
  }
  set paused(v) {
    this.db.prepare("INSERT OR REPLACE INTO settings VALUES ('paused',?)").run(v ? '1' : '0')
  }
  issue(seats = 1, days = 7, recovery = null) {
    check(Number.isSafeInteger(seats) && seats > 0 && seats <= 32, 'Choose between 1 and 32 invitations.')
    check([1, 7, 14, 30].includes(days), 'Choose a valid expiry.')
    if (recovery !== null) {
      check(!!this.account(recovery), 'Guest not found.', 404)
      this.db.prepare('UPDATE passes SET revoked=1 WHERE recovery=?').run(recovery)
      seats = 1
    }
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    const plain = Array.from(randomBytes(20), (n) => alphabet[n % 32]).join('')
    const expires = this.now() + (recovery === null ? days * DAY : 30 * 60000)
    const result = this.db
      .prepare('INSERT INTO passes (digest,usesLeft,seats,created,expires,recovery) VALUES (?,?,?,?,?,?)')
      .run(hash(plain), seats, seats, this.now(), expires, recovery)
    return { id: result.lastInsertRowid, code: plain.match(/.{5}/g).join('-'), expires }
  }
  revoke(id) {
    check(
      this.db.prepare('UPDATE passes SET revoked=1 WHERE id=?').run(id).changes,
      'No such invitation.',
      404,
    )
  }
  list() {
    return this.db
      .prepare(
        'SELECT p.id,p.usesLeft,p.seats,p.expires,a.handle AS recovery FROM passes p LEFT JOIN accounts a ON p.recovery=a.id WHERE p.revoked=0 AND p.expires>? AND p.usesLeft>0 ORDER BY p.id DESC',
      )
      .all(this.now())
  }
  findPass(code, reset) {
    const row = this.db
      .prepare('SELECT id,recovery FROM passes WHERE digest=? AND usesLeft>0 AND expires>? AND revoked=0')
      .get(hash(normalize(code)), this.now())
    check(
      row && (row.recovery !== null) === reset,
      reset
        ? 'That recovery link is invalid or expired.'
        : 'That invite is invalid, expired or already used.',
      403,
    )
    return row
  }
  async key(passphrase, salt) {
    check(this.running < 3, 'The sign-in desk is busy. Try again in a moment.', 429)
    this.running++
    try {
      return await derive(passphrase, salt, 32, { N: 65536, r: 8, p: 2, maxmem: 96 * 1024 * 1024 })
    } finally {
      this.running--
    }
  }
  async authenticate(mode, { handle, password, code }) {
    const reset = mode === 'recover',
      login = mode === 'login'
    check(login || reset || mode === 'join', 'Unknown action.')
    check(
      typeof password === 'string' && password.length >= 12 && password.length <= 128,
      'Use a password of 12 to 128 characters.',
    )
    if (!reset) {
      check(
        typeof handle === 'string' &&
          /^[a-z][a-z0-9_-]{2,15}$/i.test(handle.trim()) &&
          !/^sysop$/i.test(handle.trim()),
        'Start with a letter and use 3–16 letters, numbers, hyphens or underscores.',
      )
      handle = handle.trim()
    }
    const db = this.db
    if (login) {
      const record = db.prepare('SELECT id,salt,verifier FROM accounts WHERE handle=?').get(handle)
      const result = await this.key(password, record?.salt ?? randomBytes(16).toString('hex'))
      check(record && timingSafeEqual(result, record.verifier), 'Check your guest ID and password.', 401)
      const current = db.prepare('SELECT id,suspended,salt FROM accounts WHERE id=?').get(record.id)
      check(
        current && record.salt === current.salt && !current.suspended,
        'Access is unavailable. Contact your host.',
        403,
      )
      return current.id
    }
    this.findPass(code, reset)
    const salt = randomBytes(16).toString('hex')
    const verifier = await this.key(password, salt)
    return atomic(db, () => {
      const pass = this.findPass(code, reset) // Another browser may have redeemed it during scrypt.
      let id = pass.recovery
      if (reset) {
        this.signOutAll(id)
        db.prepare('UPDATE accounts SET salt=?,verifier=? WHERE id=?').run(salt, verifier, id)
      } else {
        check(
          !db.prepare('SELECT id FROM accounts WHERE handle=?').get(handle),
          'That guest ID is taken. Try another.',
          409,
        )
        id = db
          .prepare('INSERT INTO accounts(handle,salt,verifier,joined) VALUES(?,?,?,?)')
          .run(handle, salt, verifier, this.now()).lastInsertRowid
      }
      db.prepare('UPDATE passes SET usesLeft=usesLeft-1 WHERE id=?').run(pass.id)
      return id
    })
  }
  session(id) {
    const value = randomBytes(32).toString('hex')
    this.db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(hash(value), id, this.now() + 30 * DAY)
    this.db
      .prepare(
        'DELETE FROM sessions WHERE account=? AND rowid NOT IN (SELECT rowid FROM sessions WHERE account=? ORDER BY rowid DESC LIMIT 10)',
      )
      .run(id, id)
    return value
  }
  resolve(token) {
    if (!/^[0-9a-f]{64}$/.test(token || '')) return
    return this.db
      .prepare(
        'SELECT a.id,a.handle,a.pilot AS guest,a.assisted FROM accounts a JOIN sessions s ON a.id=s.account WHERE s.digest=? AND s.expires>? AND a.suspended=0',
      )
      .get(hash(token), this.now())
  }
  signOut(token) {
    if (token) this.db.prepare('DELETE FROM sessions WHERE digest=?').run(hash(token))
  }
  signOutAll(id) {
    this.db.prepare('DELETE FROM sessions WHERE account=?').run(id)
  }
}
