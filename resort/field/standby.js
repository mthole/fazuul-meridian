// A boarding pass can point to a nearby street. It never moves a pilot,
// reserves an object, records a recipe or opens a puzzle on their behalf.
import { objects, rooms } from './catalog.js'

export const concourse = (id) => id === 1 || (id >= 285 && id <= 303)
const streets = new Map()
function from(room) {
  if (streets.has(room)) return streets.get(room)
  // Only the original public streets are fixed. No gates into the jungle,
  // annex, lift or parked transporter, even when they happen to be open.
  const next = new Map([[room, null]])
  for (const [i, first] of next)
    for (const [dir, { id }] of Object.entries(rooms[i].roads))
      if (concourse(id) && rooms[i].exits[dir] === id && !next.has(id)) next.set(id, first || dir)
  streets.set(room, next)
  return next
}
const visions = [11, 8]
const marks = { 11: 'tower', 8: 'coils' }

// Called only by the game's private notebook writer. A forged ticket
// message, another pilot's broadcast or replaying a note earns nothing.
export function stamp(p, title, thought) {
  const { ticket, room } = p.d
  if (!ticket?.mode || ticket.mode === 'file' || !concourse(room)) return
  const seal =
    ticket.mode === 'parts' && visions.includes(thought)
      ? marks[thought]
      : room === 294 && title === 'City survey' && ticket.mode === 'chart'
        ? 'chart'
        : room === 303 && title === 'Hall of Voices' && (ticket.mode === 'voices' || ticket.mode === 'parts')
          ? 'voices'
          : null
  if (!seal) return
  ticket.mode = 'file'
  ticket.stamps = [...(ticket.stamps || []).filter((s) => s !== seal), seal]
}

export function changeTicket(g, p, m) {
  if (m.token !== p.token || !['parts', 'chart', 'voices', 'hide'].includes(m.op)) return
  const ticket = (p.d.ticket ??= {})
  const mode = m.op === 'hide' ? null : m.op
  if (ticket.mode === mode) return sendTicket(g, p, true)
  ticket.mode = mode
  delete p.button
  g.save()
  sendTicket(g, p, true)
}

function lead(g, p) {
  const { room, bag, ticket } = p.d
  if (!ticket.mode || !concourse(room)) return {}
  if (ticket.mode === 'file') return { goal: 'file' }
  const streets = from(room)
  const site = (goal, id) => ({ goal, dir: streets.get(id) })
  if (ticket.mode === 'chart') return site('chart', 294)
  if (ticket.mode === 'voices') return site('voices', 303)
  const unseen = visions.filter((k) => !ticket.stamps?.includes(marks[k]))
  const choices = unseen.length ? unseen : visions
  const k = choices.find((k) => bag.includes(k))
  if (k !== undefined) return { goal: 'think', k }
  // Prefer continuing with what's in hand. In a shared world another
  // passenger (or the gwirg) can pick up the last copy at any moment.
  const floor = new Map()
  for (const [id, dir] of streets) for (const k of g.world.floor[id]) if (!floor.has(k)) floor.set(k, dir)
  let best
  for (const kind of choices) {
    const pair = objects[kind].components
    const need = pair.filter((k) => !bag.includes(k))
    if (!need.length) return { goal: 'fit', pair }
    if (!need.every((k) => floor.has(k))) continue
    if (!best || need.length < best.length) best = need
  }
  if (!best) {
    const ready = choices.find((k) => floor.has(k))
    if (ready === undefined) {
      // A depleted city still has a first discovery. After that, lead a
      // scavenger only to the nearest public gate. No wilderness search.
      if (ticket.stamps?.includes('voices')) {
        if (bag.length >= 6) return { goal: 'full' }
        for (const [at, dir] of streets) {
          const gate = Object.entries(rooms[at].roads).find(([, road]) => rooms[road.id].zone === 'jungle')
          if (gate) return dir ? { goal: 'edge', dir } : { goal: 'scout', out: gate[0] }
        }
      }
      return site('voices', 303)
    }
    best = [ready]
  }
  if (p.button === room && bag.includes(0) && best.includes(3))
    return { goal: 'button', k: 0, dir: floor.get(3) }
  if (bag.length >= 6) return { goal: 'full' }
  const part = best.find((k) => floor.get(k) === null)
  if (part !== undefined) return { goal: 'take', k: part }
  return {
    goal: room === 1 ? 'gate' : visions.includes(best[0]) ? 'device' : best.length === 2 ? 'seek' : 'match',
    dir: floor.get(best[0]),
  }
}

export function sendTicket(g, p, force = false) {
  const { room, ticket } = p.d
  if (!ticket) return
  if (p.button !== room || !p.d.bag.includes(0)) delete p.button
  const view = {
    t: 'ticket',
    mode: ticket.mode,
    stamps: ticket.stamps || [],
    ...(ticket.mode && concourse(room) && { room, ...lead(g, p) }),
  }
  const key = JSON.stringify(view)
  if (force || p.lastTicket !== key) p.lastTicket = p.send(view) === false ? undefined : key
}
