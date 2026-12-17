// An offline design reference. Nothing in review/ is served by the game.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { rooms, objects, accounts, archive, statues } from '../catalog.js'
import { cardinal, offset } from '../public/layout.js'
import { alongCurve } from '../public/paths.js'
import { regionAt, regions, pitch, minX, minZ, width } from '../public/terrain.js'
import { guide } from './guide.js'
import { template, inspector } from './inspector.js'

const source = JSON.parse(readFileSync(new URL('../../../data/majorbbs.json', import.meta.url), 'utf8'))
const bytes = (file) => readFileSync(file).toString('base64')
const font = (face, name, w) =>
  '@font-face{font-family:' +
  face +
  ';font-weight:' +
  w +
  ';src:url(data:font/woff2;base64,' +
  bytes(
    new URL(
      '../../node_modules/@fontsource/' + name + '/files/' + name + '-latin-' + w + '-normal.woff2',
      import.meta.url,
    ),
  ) +
  ") format('woff2')}"
const special = { limbo: -52, capsule: 0, return: 52 }
function roads(r) {
  return Object.entries(r.roads).map(([d, road]) => {
    const c = cardinal[d],
      n = road.bend || road.curve ? Math.ceil(road.length / 2) : 1
    const points = []
    for (let i = 0; i <= n; i++) {
      const t = (road.length * i) / n,
        side = offset(road, t)
      const u = road.curve ? alongCurve(road, c, t) : { x: t * c.x - side * c.z, z: t * c.z + side * c.x }
      points.push(Math.round(10 * (r.center.x + u.x)) / 10, Math.round(10 * (r.center.z + u.z)) / 10)
    }
    const target = rooms[road.id]
    if (points.at(-2) !== target.center.x || points.at(-1) !== target.center.z)
      throw Error('Path endpoint ' + r.id + d)
    return { d, id: road.id, arc: !!road.curve, locked: r.id === 299 && d === 'E', points }
  })
}
export function reviewRooms() {
  return rooms.map((r) => {
    const {
      id,
      title,
      center: { x, z, level },
      message,
      site,
      exits,
    } = r
    const record = source.rooms[id]
    const layer = level in special ? 'other' : level
    const spot = layer === 'surface' ? regions[regionAt(x, z)].name : r.region
    const details = record.objects.map((k) => ({
      id: k,
      name: objects[k].name,
      text: accounts[k] ?? objects[k].appearance,
    }))
    return {
      id,
      title,
      x: layer === 'other' ? special[level] : x,
      z,
      layer,
      spot,
      site: site?.[0],
      message,
      exits,
      streets: roads(r),
      details,
      description:
        id === 352
          ? 'The archived entry is a diagnostic. The game uses a flight prompt instead.'
          : archive[message],
      note: guide(r, record),
      voice: statues[id],
      cue: r.cue?.type,
    }
  })
}
export async function atlas(p, out) {
  const entries = reviewRooms()
  const imageData = entries.map(
    ({ id }) => 'data:image/jpeg;base64,' + bytes(join(out, 'room-' + id + '.jpg')),
  )
  await p.route('**/reliefmap.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: readFileSync(new URL('reliefmap.js', import.meta.url), 'utf8'),
    }),
  )
  const relief = await p.evaluate(async () =>
    (await import('/reliefmap.js')).reliefMap().toDataURL('image/jpeg', 0.96),
  )
  const data = JSON.stringify({ entries, imageData, relief, pitch, minX, minZ, width }).replaceAll(
    '<',
    '\\u003c',
  )
  const fonts =
    font('Face', 'space-grotesk', 500) +
    font('Face', 'space-grotesk', 700) +
    font('Mono', 'ibm-plex-mono', 500)
  const content = template
    .replace('/*fonts*/', () => fonts)
    .replace('/*index*/', () => '<script>(' + inspector.toString() + ')(' + data + ')</script>')
  const folder = new URL('../review/', import.meta.url)
  mkdirSync(folder, { recursive: true })
  writeFileSync(new URL('Fazuul.html', folder), content)
  console.log('Saved review/Fazuul.html', Math.round((content.length / 1048576) * 10) / 10, 'MiB')
}
