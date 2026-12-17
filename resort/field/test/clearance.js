// Test the physical meshes, independently of navigation and server collision.
// Intersect pilot-sized boxes down each centre line with world-space triangles.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { DatabaseSync } from 'node:sqlite'
import assert from 'node:assert/strict'
import { Game } from '../engine.js'
import { rooms } from '../catalog.js'
const db = new DatabaseSync(':memory:'),
  game = new Game(db, () => 68000)
game.world.wall = true
const all = rooms.map((r) => game.description(r.id)),
  areas = rooms.map((r) => game.surroundings(r.id))
db.close()
const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, DB: ':memory:', PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
try {
  const [out] = await once(server.stdout, 'data')
  const url = out.toString().match(/http:\/\/[^\s]+/)[0]
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome', headless: true })
  const p = await browser.newPage()
  await p.route('**/main.js', (r) => r.fulfill({ body: '', contentType: 'text/javascript' }))
  await p.goto(url)
  const report = await p.evaluate(
    async ({ all, areas, mode }) => {
      const T = await import('/three.js')
      const { island } = await import('/island.js')
      const { worldPoint, offset, cardinal } = await import('/layout.js')
      const { boundary, lead } = await import('/paths.js')
      const { roomArt } = await import('/land.js')
      const { meridian } = await import('/meridian.js')
      const { skyline } = await import('/city.js')
      const { wonders } = await import('/wonders.js')
      const { stand } = await import('/flora.js')
      let count = 0,
        roads = 0
      const layers = new Map()
      const ndx = (u, v) => u + v * 2048
      const cell = (n) => Math.floor(n / 2)
      for (const r of all) {
        const { level } = r.center
        if (!layers.has(level)) layers.set(level, new Map())
        const grid = layers.get(level)
        for (const [d, road] of Object.entries(r.roads || {})) {
          const c = cardinal[d],
            end = boundary(road)
          roads++
          const steps = Math.ceil(end / 0.41)
          for (let k = 0; k <= steps; k++) {
            const n = (k / steps) * end
            // In a clearing the furniture collision rules apply. Check both
            // shoulders of the constrained bends as well as the centre line.
            for (const lateral of road.curve && n > lead ? [-road.width, 0, road.width] : [0]) {
              const dx = offset(road, n) + lateral
              const point = worldPoint(r, { x: c.x * n - c.z * dx, z: c.z * n + c.x * dx })
              const { x, z } = point
              const y = level === 'surface' ? island.heightAt(point) : 0
              const id = ndx(cell(x), cell(z))
              const a = grid.get(id) ?? []
              const bounds = new T.Box3(
                new T.Vector3(x - 0.314, y + 0.417, z - 0.314),
                new T.Vector3(x + 0.314, y + 1.857, z + 0.314),
              )
              a.push({ id: r.id, d, x, z, y, bounds, arc: road.arc, i: count++ })
              grid.set(id, a)
            }
          }
        }
      }
      const tri = new T.Triangle(),
        box = new T.Box3()
      const found = new Map()
      function inspect(root, type, level = 'surface', id = -1) {
        const grid = layers.get(level)
        if (!grid) return
        const mat = new T.Matrix4()
        root.updateMatrixWorld(true)
        root.traverse((o) => {
          if (!o.isMesh || o.material.transparent || !o.geometry.attributes.position) return
          for (let n = o; n; n = n.parent) if (n.userData.passThrough) return
          const geo = o.geometry,
            pts = geo.attributes.position,
            index = geo.index?.array
          const vertices = Array.from({ length: pts.count }, () => new T.Vector3())
          for (let j = 0; j < (o.isInstancedMesh ? o.count : 1); j++) {
            if (o.isInstancedMesh) {
              o.getMatrixAt(j, mat)
              mat.premultiply(o.matrixWorld)
            } else mat.copy(o.matrixWorld)
            for (let k = 0; k < pts.count; k++) vertices[k].fromBufferAttribute(pts, k).applyMatrix4(mat)
            for (let i = 0; i < (index?.length ?? pts.count); i += 3) {
              tri.a = vertices[index?.[i] ?? i]
              tri.b = vertices[index?.[i + 1] ?? i + 1]
              tri.c = vertices[index?.[i + 2] ?? i + 2]
              const m = box.makeEmpty().expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c)
              if (level !== 'surface' && (m.max.y < 0.416 || m.min.y > 1.86)) continue
              const x0 = cell(m.min.x - 0.33),
                x1 = cell(m.max.x + 0.33)
              const z0 = cell(m.min.z - 0.33),
                z1 = cell(m.max.z + 0.33)
              for (let u = x0; u <= x1; u++)
                for (let v = z0; v <= z1; v++) {
                  const row = grid.get(ndx(u, v))
                  if (!row) continue
                  for (const a of row) {
                    if (!a.bounds.intersectsBox(m) || !a.bounds.intersectsTriangle(tri)) continue
                    if (id >= 0 && a.id !== id && !areas[a.id].includes(id)) continue
                    const key = type + ' ' + a.id + a.d + (a.arc == null ? '' : '~')
                    if (!found.has(key))
                      found.set(key, { set: new Set(), at: [a.x, a.y, a.z].map(Math.round) })
                    found.get(key).set.add(a.i)
                  }
                }
            }
          }
        })
      }
      if (mode !== 'trees') {
        for (const [k, make] of Object.entries({ meridian, skyline, wonders })) {
          const root = new T.Group()
          const update = make(root)
          if (k === 'meridian') update(2.23, 'surface', 0, 0)
          inspect(root, k)
        }
        for (const r of all) {
          const root = new T.Group()
          const q = roomArt(root, r)
          root.position.set(r.center.x, island.altitude(r.center), r.center.z)
          q.update(2.23, 0, 0, true)
          inspect(root, 'site' + r.id, r.center.level, r.id)
        }
      }
      if (mode !== 'city') {
        const tiles = new Set()
        for (const pts of layers.get('surface').values()) {
          const { x, z } = pts[0],
            i = Math.floor(x / 32),
            j = Math.floor(z / 32)
          for (const a of [i - 1, i, i + 1]) for (const b of [j - 1, j, j + 1]) tiles.add(a + ',' + b)
        }
        for (const tag of tiles) {
          const [i, j] = tag.split(',').map(Number)
          const root = stand(i, j, 1)
          if (root) inspect(root, 'trees')
        }
      }
      const lines = [...found].map(([k, a]) => k + ' ' + a.set.size + ' at ' + a.at.join(','))
      return { count, roads, lines }
    },
    { all, areas, mode: process.argv[2] },
  )
  console.log(report.roads, 'directed paths,', report.count, 'body samples,', report.lines.length, 'contacts')
  if (report.lines.length) console.log(report.lines.slice(0, 120).join('\n'))
  assert.equal(report.lines.length, 0)
} finally {
  await browser?.close()
  server.kill()
}
