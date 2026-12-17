// Offline transcription of the supplied MajorBBS 6.2 game data. This script
// reads only static records and message resources. It never loads a DLL.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const base = new URL('./fazuul-master/game-data-files/', import.meta.url)
const file = (name) => readFileSync(new URL('GALFAZ.' + name, base))
const read = (name) => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url), 'utf8'))
const hash = (b) => createHash('sha256').update(b).digest('hex')
const dll = file('DLL'),
  header = file('H'),
  words = file('MSG')
const archive = readFileSync(new URL('fazuul-master.zip', import.meta.url))
assert.equal(hash(archive), 'b55626fa31ca32337346e3bec02944f7553ac31a02b80258e1485e95cb0495d2')
const w = (i) => dll.readUInt16LE(i)
const ne = dll.readUInt32LE(60)
assert.equal(dll.toString('ascii', ne, ne + 2), 'NE')
function segment(i) {
  const p = ne + w(ne + 34) + 8 * (i - 1)
  assert(i > 0 && i <= w(ne + 28))
  return { start: w(p) * 2 ** w(ne + 50), length: w(p + 2), flags: w(p + 4) }
}
// Each record has two description strings, a message index, handler,
// flags, object count, six object slots and four compass pointers. The linker
// recorded cross references as 16:16 pointers in the NE relocation table.
const block = 13,
  text = segment(block),
  size = 60,
  count = 353
assert((text.flags & 0x101) === 0x101 && text.length > size * count)
const table = text.start + text.length
const refs = new Map()
for (let i = 0; i < w(table); i++) {
  const p = table + 2 + i * 8,
    src = w(p + 2)
  if (src >= size * count) continue
  assert.equal(w(p), 3)
  assert.equal(w(text.start + src), 65535)
  assert(!refs.has(src))
  refs.set(src, { segment: w(p + 4), value: w(p + 6) })
}
function ref(at, seg, step, max) {
  const r = refs.get(at)
  if (!r) {
    assert.equal(dll.readUInt32LE(text.start + at), 0)
    return null
  }
  assert.equal(r.segment, seg)
  const index = r.value / step
  assert(Number.isInteger(index) && index < max)
  return index
}
function phrase(at) {
  const start = text.start + ref(at, block, 1, text.length)
  const end = dll.indexOf(0, start)
  assert(end > start && end < text.start + text.length)
  return dll.toString('latin1', start, end)
}
const codes = new Map(
  [...header.toString('ascii').matchAll(/^#define\s+(\w+)\s+(\d+)/gm)].map(([, k, v]) => [+v, k]),
)
const messages = new Map(
  [...words.toString('latin1').matchAll(/^(\w+) \{([\s\S]*?)\} [A-Z]/gm)].map(([, key, body]) => [
    key,
    body
      .replace(/\x1b\[[0-9;]*m/g, '')
      .replace(/^\s*\.\.\./, '')
      .replace(/\s+/g, ' ')
      .trim(),
  ]),
)
// Preserve line breaks on inscribed verse instead of wrapping them as prose.
function inscription(key) {
  const body = words
    .toString('latin1')
    .split('\n' + key + ' {')[1]
    .split('}')[0]
  const lines = body
    .replace(/\x1b\[[0-9;]*m/g, '')
    .replace(/^\s*(?:\.\.\.|\*\*\*)/, '')
    .trim()
    .split(/\r?\n/)
  const cut = lines.findIndex((v, i) => i > 0 && (/^\s{5}/.test(v) || /^COORDINATE/.test(v)))
  assert(cut > 0)
  return (
    lines.slice(0, cut).join(' ').trim() +
    '\n' +
    lines
      .slice(cut)
      .map((v) => v.trim())
      .join('\n')
  )
}
const statues = {}
for (const r of [104, 109, 113, 116]) {
  const handler = segment(6).start + ref(r * size + 10, 6, 1, segment(6).length)
  assert.equal(dll[handler + 6], 0x68)
  const key = codes.get(w(handler + 7))
  assert(/^FAZ47[0-3]$/.test(key))
  statues[r] = inscription(key)
}
// Three immediate operands in the original landing check. The second
// comparison uses a signed byte. Keep this in server-only data.
const cmp = 65667
assert.equal(
  [0, 7, 13].map((offset) => dll.toString('hex', cmp + offset, cmp + offset + 3)).join(' '),
  '817efe 837efc 817efa',
)
const address = [w(cmp + 3), dll[cmp + 10], w(cmp + 16)].map(String)
assert.deepEqual(
  address.map((s) => s.length),
  [4, 3, 4],
)
const descriptions = {}
const rooms = Array.from({ length: count }, (_, id) => {
  const at = id * size,
    message = codes.get(w(text.start + at + 8))
  assert(messages.has(message))
  descriptions[message] = messages.get(message)
  const exits = Object.fromEntries([...'NSEW'].map((d, i) => [d, ref(at + 44 + 4 * i, block, size, count)]))
  const objects = Array.from({ length: 6 }, (_, i) => ref(at + 20 + i * 4, 12, 48, 154)).filter(
    (k) => k !== null,
  )
  assert.equal(objects.length, w(text.start + at + 18))
  return { id, message, at: phrase(at), floor: phrase(at + 4), exits, objects }
})
const known = read('rooms'),
  seeds = read('initial-placements').placements
const partial = [...known.first_states, ...known.city_states]
for (const r of partial) {
  assert.deepEqual(rooms[r.id].exits, r.exits)
  if (r.message_key) assert.equal(rooms[r.id].message, r.message_key)
}
for (const p of seeds)
  assert.deepEqual(
    rooms[p.state].objects,
    p.objects.map((o) => o.id),
  )
const objects = rooms.flatMap((r) => r.objects)
const edges = rooms.flatMap((r) => Object.values(r.exits).filter((x) => x != null))
assert.equal(edges.length, 1274)
assert.equal(objects.length, 269)
assert.equal(objects.filter((k) => k < 5).length, 173)
const details = {}
for (const k of new Set(objects)) {
  const description = messages.get('FAZ' + (1000 + k))
  if (k > 0 && description && !description.includes('%')) details[k] = description
}
for (const k of [127, 142, 145, 146, 147, 148, 149, 150, 151]) details[k] = inscription('FAZ' + (1000 + k))
// Server-only source for changing room states, films and visions. Only the
// specific frame or fragment a player actually encounters goes over the wire.
const scenes = {}
for (const [a, b] of [
  [346, 346],
  [400, 465],
  [768, 783],
  [835, 848],
  [890, 899],
  [1000, 1068],
  [1132, 1132],
  [1204, 1204],
  [1300, 1319],
  [1350, 1354],
  [1506, 1506],
  [1511, 1511],
  [1526, 1526],
  [1544, 1544],
]) {
  for (let n = a; n <= b; n++) {
    const line = messages.get('FAZ' + n)
    if (line && !line.includes('%')) scenes[n] = line
  }
}
for (const n of [465, 768, 783, 835, 838, 840, 843, 845, 848, 890, 899, 1006, 1204, 1300, 1312, 1350])
  assert.ok(scenes[n], n + ' not found')
const imported = {
  source: {
    game: 'FAZUUL · MajorBBS 6.2',
    archive: hash(archive),
    files: { dll: hash(dll), header: hash(header), messages: hash(words) },
  },
  rooms,
  descriptions,
  details,
  statues,
  address,
  scenes,
}
const output = new URL('../data/majorbbs.json', import.meta.url)
const json = JSON.stringify(imported, null, 2) + '\n'
if (process.argv.includes('--check')) assert.equal(readFileSync(output, 'utf8'), json)
else writeFileSync(output, json)
console.log(
  count +
    ' rooms, ' +
    edges.length +
    ' directed exits, ' +
    objects.length +
    ' initial objects, ' +
    Object.keys(descriptions).length +
    ' room messages',
)
console.log(
  'Matched all ' +
    partial.length +
    ' known exit tables and all ' +
    seeds.length +
    ' existing placement lists.',
)
