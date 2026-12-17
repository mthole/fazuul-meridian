import { skyCue } from './public/terrain.js'
import { namePlaces } from './places.js'
import { survey } from './geography.js'
import { readFileSync } from 'node:fs'
import { cardinal, directions } from './public/layout.js'

// The supplied tables define the items, room identities and historical exits.
// Nothing from another server, external game repository or upstream binary is loaded.
const file = (name) => readFileSync(new URL('../../data/' + name, import.meta.url), 'utf8')
const table = (name) => JSON.parse(file(name + '.json'))
export const objects = table('objects').objects
const raw = table('rooms')
const original = table('majorbbs')
export const archive = original.descriptions
export const scenes = original.scenes
export const accounts = original.details
export const statues = original.statues
export const landing = original.address
export function inscription(room) {
  return accounts[room.props.find((k) => k === 127 || k === 142 || (k >= 145 && k <= 151))]
}
export const placements = table('initial-placements').placements
export const label = (k) => objects[k]?.name || 'object'
export const combinations = new Map()
export const pair = (a, b) => Math.min(a, b) + ',' + Math.max(a, b)
for (const row of file('recipes.csv').trim().split(/\r?\n/).slice(1)) {
  const [, k, , a, , b] = row.split(',')
  const src = objects[k]
  if (!src || pair(...src.components) !== pair(a, b) || combinations.has(pair(a, b)))
    throw Error('Invalid recipe at ' + k)
  combinations.set(pair(a, b), +k)
}
export const activations = { ACTBUT: 'press', ACTKCK: 'kick', ACTTNK: 'think', ACTPNT: 'aim', OBJRDA: 'read' }
export const items = objects.map((o) => ({
  name: o.name,
  look: ((o.id < 69 && scenes[1000 + o.id]) || o.appearance || '').replace(
    /\s*\(.*?(verify|reading).*?\)\.?/gi,
    '.',
  ),
  tier: o.tier,
  verbs: o.flags.filter((f) => activations[f]).map((f) => activations[f]),
  canSplit: !!o.components,
}))
for (const [i, color] of ['blue', 'red', 'purple'].entries())
  items[i + 128].look = 'A smooth ' + color + ' ring. Hairline ripples run against the grain.'
items[61].verbs.push('teleport')
items[59].verbs.push('crack')

const clean = (s) =>
  s
    .replace(/ \(new players start here\)/, '')
    .replace(/^standing (near |before )?(the )?/i, '')
    .replace(/^room with (the |a )?/i, '')
    .replace(/\b\w/g, (x) => x.toUpperCase())
    .replace(/\b(With|To|Of|The|By)\b/g, (x) => x.toLowerCase())
export const rooms = []
for (const s of [...raw.first_states, ...raw.city_states]) {
  rooms[s.id] = {
    id: s.id,
    title: clean(s.name),
    exits: Object.fromEntries(Object.entries(s.exits).filter(([, v]) => v != null)),
    mapped: true,
  }
}
// Read the complete historical compass table first. The physical survey
// replaces only outdoor paths, after identifying fixtures and puzzle sites.
const special = new Map(raw.special_states.filter((r) => r.id < 285).map((r) => [r.id, clean(r.name)]))
const monoliths = [214, 239, 218, 226, 148, 237, 215, 234, 48]
export const storms = new Set(original.rooms.filter((r) => r.message === 'FAZ160').map((r) => r.id))
const customTitles = {
  1: 'Spaceport Tarmac',
  286: 'East Gate Walkway',
  288: 'West Reception',
  285: 'South Reception',
  287: 'North Gate Walkway',
  294: 'Cartography Hall',
  296: 'Sphere Atrium',
  299: 'Ozone Chamber',
  302: 'Dome of Lights',
  307: 'Grinfrazzitz',
  313: 'Gold Chamber',
  318: 'Control Chamber',
  319: 'Transfer Chamber',
  320: 'Laboratory Hopper',
  322: 'Five Buttons',
  323: 'Globe Chamber',
  333: 'Ribbenfratz',
  343: 'Coil Hopper',
  345: 'Coil Console',
  349: 'Wall Box',
  351: 'Transporter',
  352: 'Nowhere',
}
for (const source of original.rooms) {
  const { id, exits, message } = source
  const title = customTitles[id] ?? rooms[id]?.title ?? special.get(id) ?? clean(source.at)
  const r = (rooms[id] = {
    id,
    title,
    mapped: true,
    exits: Object.fromEntries(Object.entries(exits).filter(([, v]) => v !== null)),
    message,
  })
  r.cue = skyCue(r)
  r.zone =
    id === 1
      ? 'port'
      : id < 285
        ? storms.has(id)
          ? 'storm'
          : 'jungle'
        : id <= 303
          ? 'city'
          : id <= 312
            ? 'spark'
            : id <= 319
              ? 'spire'
              : id <= 333
                ? 'lab'
                : id === 334 || id === 352
                  ? 'void'
                  : 'coils'
  r.props = source.objects.filter((k) => k >= 69 && k !== 116 && k !== 117)
}
export function initialFloor() {
  return original.rooms.map((r) => r.objects.filter((k) => k < 5))
}
export const devices = {
  24: ['Read the plaque', 'read plaque'],
  68: ['Examine hemisphere', 'look hemisphere'],
  86: ['Examine cylinder', 'look cylinder'],
  152: ['Inspect the sweenars', 'look sweenars'],
  172: ['Study the rock', 'look rock'],
  262: ['Read the runes', 'read spaceship'],
  7: ['Study the carvings', 'read wall'],
  77: ['Stand on platform', 'stand'],
  108: ['Freenish', 'drink'],
  137: ['Nofzinger', 'feed'],
  193: ['Touch the orb', 'touch orb'],
  202: ['Search the wreck', 'read hull'],
  238: ['Examine the roots', 'look roots'],
  251: ['Oddlewokkus', 'feed'],
  284: ['Blub', 'feed'],
  290: ['Hexagonal slot', 'feed'],
  291: ['Umflungoo', 'word'],
  293: ['Call the lift', 'lift'],
  294: ['Read the map', 'read map'],
  298: ['Foon-Ball', 'ball'],
  299: ['Osmotic', 'osmotic'],
  301: ['Vertical shaft', 'shaft'],
  302: ['Dome of lights', 'green'],
  303: ['Listen', 'listen'],
  306: ['Spin the wheel', 'spin'],
  307: ['Grinfrazzitz', 'press machine'],
  310: ['Dance', 'dance'],
  311: ['Dance', 'dance'],
  312: ['Dance', 'dance'],
  318: ['Transfer panel', 'panel'],
  319: ['Transfer pad', 'look pad'],
  320: ['Golden hopper', 'feed'],
  321: ['Globe console', 'press console'],
  322: ['Five buttons', 'buttons'],
  323: ['Count the globes', 'look globes'],
  330: ['Hexagonal slot', 'feed'],
  331: ['Granfalloon', 'feed'],
  333: ['Ribbenfratz', 'feed'],
  335: ['Call the lift', 'lift'],
  336: ['Stone chute', 'chute'],
  340: ['Call the lift', 'lift'],
  341: ['Inspect the coils', 'look coils'],
  342: ['Inspect the coils', 'look coils'],
  343: ['Coil hopper', 'feed'],
  345: ['Coil console', 'press console'],
  346: ['Docking station', 'feed'],
  349: ['Wall box', 'box'],
  351: ['Navigation slot', 'feed'],
  352: ['Set coordinates', 'coordinates'],
}
for (const k of [104, 109, 113, 116]) devices[k] = ['Speak to statue', 'statue']
for (const [i, k] of monoliths.entries()) {
  rooms[k].stone = i
  if (!inscription(rooms[k])) throw Error('Missing monolith at ' + k)
  devices[k] = ['Read inscription', 'read monolith']
}
devices[316] = ['Shaft lift', 'down']
// Furnishings can be examined directly, without a floating verb over each.
for (const [id, caption] of Object.entries({
  285: 'Examine desk',
  288: 'Examine desk',
  295: 'Examine cases',
  296: 'Study the sphere',
  297: 'Examine gate',
  308: 'Examine tables',
  314: 'Feel the carpet',
  315: 'Study the stars',
  317: 'Examine machinery',
  324: 'Inspect gold desk',
  329: 'Watch the pattern',
  332: 'Watch the screen',
  337: 'Watch globules',
  338: 'Study the light',
  344: 'Examine desks',
  347: 'Look up',
}))
  devices[id] = [caption, 'observe']
for (const r of rooms) r.site = devices[r.id] || null
// The terrain, commands, neighbor updates and collision rules must all
// agree. Choose the layout once for this island, before a client joins.
export const physicalJungle = process.env.FAZUUL_JUNGLE !== 'original'
survey(rooms, physicalJungle)
namePlaces(rooms, original.rooms)
export const mapPublic = (r) => ({
  id: r.id,
  center: r.center,
  title: r.title,
  zone: r.zone,
  region: r.region,
  mapped: r.mapped,
})
export function shortest(start, target, exits = (id) => rooms[id].exits) {
  const queue = [[start, []]],
    seen = new Set([start])
  for (const [id, steps] of queue) {
    if (id === target) return steps
    for (const d of directions) {
      const n = exits(id)[d]
      if (n != null && !seen.has(n)) {
        seen.add(n)
        queue.push([n, [...steps, d]])
      }
    }
  }
  return null
}
