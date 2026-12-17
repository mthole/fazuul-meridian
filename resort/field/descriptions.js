import { rooms, archive, accounts, label, scenes } from './catalog.js'
import { cardinal, dockWalls } from './public/layout.js'

// Substitute the appropriate historic variant when a machine changes state.
// The source archive's 352 message is an operator diagnostic, not game text.
export function sceneText(g, id, panel) {
  const w = g.world,
    a = w.games
  if (id === 352) return 'The horizon folds away. Beyond it, a voice asks for three coordinates.'
  if (id === 238)
    return w.freed
      ? 'The roots have unfolded. The hollow beneath them is empty.'
      : 'Something stirs beneath the roots. For a moment you can hear it breathing.'
  const variants = {
    287: a.osmo && 1526,
    290: w.ship === 290 && 400,
    291: a.word && 1511,
    298: a.ball && 1506,
    299: w.wall && 455,
    302: w.green && (w.green === 3 ? 438 : 437),
    304: w.wall && 456,
    305: w.lock && 411,
    307: w.lock && 410,
    308: w.lock && 412,
    318: 768 + (panel?.reduce((n, v, i) => n + (+v << i), 0) ?? 0),
    320: w.lab && 416,
    321: w.lab ? 415 : w.globes === 5 ? 422 : w.ring !== null ? 420 : false,
    322: w.lab && 417,
    323: w.globes > 0 && 424 + w.globes,
    330: w.ship === 330 && 401,
    336: w.hallLit && 435,
    341: w.coils && 442,
    342: w.coils && 440,
    343: w.coils && 441,
    345: w.coils ? 445 : w.coil === 4 ? 444 : w.coil > 0 ? 443 : false,
    346: w.ship !== 346 && 346,
    351: w.ship === 290 ? 405 : w.ship === 330 ? 406 : false,
  }
  return scenes[variants[id]] ?? archive[rooms[id].message]
}
// These details describe visible surfaces. Notes that require reading a
// monument, cipher, map or hull still require that interaction first.
const readable = new Set([73, 120, 121, 122, 127, 136, 142, 145, 146, 147, 148, 149, 150, 151])
export function observations(r, g) {
  const lines = []
  for (const k of r.props) {
    if (r.id === 336 && k === 83 && !g?.world.hallLit) continue
    const text = propText(r, k, g)
    if (!text || readable.has(k) || lines.some((l) => l.text === text)) continue
    const name = label(k)
    lines.push({ name: name[0].toUpperCase() + name.slice(1), text })
  }
  return lines
}
function propText(r, k, g) {
  if (k === 131 && g?.world.springAt > g.now()) return scenes[1132]
  if (k === 83 && r.id === 336 && !g?.world.hallLit) return
  return accounts[k]
}
export function inspectProp(r, term, g) {
  const name = term.replace(/^(?:at )?(?:the )?/, '')
  const id = r.props.find((k) => label(k) === name || label(k) + 's' === name || label(k) === name + 's')
  return id && !readable.has(id) ? propText(r, id, g) : undefined
}
export const recorded = {
  7: ['Wall etching', accounts[120]],
  24: ['Brass plaque', accounts[121]],
  68: ['Silver hemisphere', accounts[126]],
  86: ['Green cylinder', accounts[125]],
  152: ['Sweenars', accounts[134]],
  172: ['Stone spur', accounts[135]],
  202: ['Inscribed hull', accounts[136]],
  262: ['Alien runes', accounts[122]],
  294: ['City survey', accounts[73]],
  319: ['On the scale', 'One visitor. One passenger with a green crown. Nothing else.'],
}
export function film(w) {
  const s = w.show
  if (!s?.step) return
  const n = [835, 840, 845][s.i] + s.step - 1
  return {
    frame: n,
    text: scenes[n],
    title: ['X-gazax-bit assembly', 'Desert expedition', 'In the saloon'][s.i] + ' · ' + s.step + ' / 4',
  }
}
export function channelFor(ship) {
  return cardinal[dockWalls[ship]].back
}

export function recordTitle(r) {
  if (r.stone !== undefined) return 'Marker ' + (r.stone + 1) + ' / 9'
  if (r.site?.[1] === 'statue') return 'Stone voice · ' + r.title
  return recorded[r.id]?.[0]
}
