import { randomBytes } from 'node:crypto'
import { canSign, maxLeaves, limitFor, plans, residues, cooling } from './public/waybook.js'

const stamp = () => randomBytes(12).toString('hex')
const callTime = 10 * 60 * 1000
const fail = (g, p, text) => g.tell(p, text, 'error')
const tickets = (g) => (g.world.winners || []).slice(0, 10).map(({ name, when }) => ({ name, when }))

// The anonymous residue belongs to the room. No player, solution or item
// identifier is stored, and a private inspection cannot leave a trace.
export function touched(g, p) {
  const id = p.d.room
  if (p.d.timers[62] || !residues[id]) return
  ;(g.world.traces ??= {})[id] = g.now()
  g.touch(id)
}
export function fadeTraces(g) {
  const traces = g.world.traces
  if (!traces) return
  for (const [id, when] of Object.entries(traces)) {
    if (g.now() - when < cooling) continue
    delete traces[id]
    g.touch(Number(id))
  }
}
export function traceView(g, id) {
  const when = g.world.traces?.[id]
  if (when == null || !residues[id] || g.now() - when >= cooling) return
  return { when, age: Math.max(0, g.now() - when) }
}

// Present only while physically in the room. Signatures are random,
// server-only ownership tokens, separate from accounts, sessions and saves.
export function readBook(g, p) {
  const id = p.d.room
  if (!canSign(id)) return
  const hidden = p.d.hiddenSignatures || []
  const list = g.world.books?.[id] || []
  return {
    entries: list.flatMap(({ signature, ...entry }) =>
      hidden.includes(signature) ? [] : [{ ...entry, mine: signature === p.d.signature }],
    ),
    muted: hidden.length,
    ...(id === 1 && { departures: tickets(g) }),
  }
}

export function writeBook(g, p, m) {
  const d = p.d,
    id = d.room,
    now = g.now()
  if (!canSign(id) || m.token !== p.token || m.room !== id) return
  const list = g.world.books?.[id] || []
  const chosen = list.find((n) => n.id === m.id)
  if (m.op === 'sign') {
    if (d.timers[62]) return fail(g, p, 'Turn off your cloak before signing your name.')
    if (typeof m.text !== 'string') return
    const text = m.text
      .normalize('NFC')
      .replace(/[\p{Cc}\p{Cf}\p{Cs}]/gu, ' ')
      .replace(/\s+/gu, ' ')
      .trim()
    if (!text || text.length > limitFor(id)) return fail(g, p, 'Write a short message first.')
    if (typeof d.lastSigned === 'number' && now - d.lastSigned < 5000)
      return fail(g, p, 'Give the ink a few seconds to dry.')
    d.signature ??= stamp()
    const prior = list.find((n) => n.signature === d.signature)
    if ((prior?.id ?? '') !== m.previous) return fail(g, p, 'Your entry changed. Open the page again.')
    d.lastSigned = now
    const record = { signature: d.signature, id: stamp(), text, when: now, name: d.name, color: d.color }
    ;(g.world.books ??= {})[id] = [record, ...list.filter((n) => n !== prior)].slice(0, maxLeaves(id))
    g.fx(p, 'sign')
  } else if (m.op === 'erase' && chosen && chosen.signature === d.signature) {
    g.world.books[id] = list.filter((n) => n !== chosen)
  } else if (m.op === 'hide' && chosen && chosen.signature !== d.signature) {
    if (d.hiddenSignatures?.includes(chosen.signature)) return
    d.hiddenSignatures = [...(d.hiddenSignatures || []), chosen.signature].slice(-128)
  } else if (m.op === 'show' && d.hiddenSignatures?.length) {
    d.hiddenSignatures = []
  } else return
  // Personal visibility is independent of the room and other readers.
  if (m.op === 'show' || m.op === 'hide') {
    g.save()
    p.send({ ...g.description(id), book: readBook(g, p) })
  } else {
    g.touch(id)
    g.save()
    g.flush()
  }
  p.send({ t: 'signed', room: id, op: m.op })
}

// Used only by the private host dashboard. ID refers to this revision of
// the entry so a stale moderation dialog can't remove a replacement.
export function posts(g) {
  return Object.entries(g.world.books || {})
    .flatMap(([id, list]) =>
      list.map(({ id: post, name, text, when }) => ({ id: post, room: Number(id), name, text, when })),
    )
    .sort((a, b) => b.when - a.when)
}
export function removePost(g, id) {
  const entry = posts(g).find((p) => p.id === id)
  if (!entry) return false
  const { room } = entry
  g.world.books[room] = g.world.books[room].filter((p) => p.id !== id)
  g.touch(room)
  g.save()
  g.flush()
  return true
}

// Crew calls live on the connection. They never modify the map, move
// anyone or cross a reconnect. All meetings have one fixed public place.
function clearCall(p) {
  delete p.call
  delete p.answer
}
export function expireCalls(g) {
  let changed = false
  for (const p of g.people.values()) {
    if ((p.call || p.answer) && (p.d.timers[62] || p.call?.until <= g.now())) {
      clearCall(p)
      changed = true
    }
  }
  for (const p of g.people.values()) {
    if (p.answer && !g.people.get(p.answer)?.call) {
      clearCall(p)
      changed = true
    }
  }
  return changed
}
export function broadcast(g) {
  expireCalls(g)
  const peers = [...g.people.values()]
  const calls = peers
    .filter((p) => p.call)
    .map((p) => ({
      id: p.id,
      name: p.d.name,
      color: p.d.color,
      plan: p.call.plan,
      until: p.call.until,
      crew: peers.filter((u) => u.answer === p.id).map((u) => ({ id: u.id, name: u.d.name })),
    }))
  for (const u of peers)
    u.send({ t: 'online', count: peers.length, now: g.now(), ...(calls.length && { calls }) })
}
export function callCrew(g, p, m) {
  if (m.token !== p.token) return
  if (expireCalls(g)) broadcast(g)
  if (m.op === 'leave') {
    if (!p.call && !p.answer) return
    clearCall(p)
  } else {
    if (p.d.timers[62]) return fail(g, p, 'Turn off your cloak before signalling.')
    if (p.call || p.answer) return fail(g, p, 'Leave your current crew first.')
    if (p.nextCall > g.now()) return fail(g, p, 'Let the radio clear for a few seconds.')
    if (m.op === 'start' && typeof m.plan === 'string' && Object.hasOwn(plans, m.plan)) {
      p.call = { plan: m.plan, until: g.now() + callTime }
    } else if (m.op === 'join' && m.id !== p.id && g.people.get(m.id)?.call) {
      p.answer = m.id
    } else return fail(g, p, 'That crew call has ended.')
    p.nextCall = g.now() + 8000
    g.fx(p, 'salute')
  }
  broadcast(g)
}
