// Produce a visual proof of every place without writing to or joining a live save.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdirSync, writeFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import assert from 'node:assert/strict'
import { Game } from '../engine.js'
import { rooms } from '../catalog.js'

const publish = process.argv.includes('--atlas')
if (publish && (process.env.TABLEAU === 'on' || process.env.DETAIL === 'off'))
  throw Error('Use normal scenes with all details for the atlas')
const out = process.env.REVIEW || join(tmpdir(), 'meridian-review')
mkdirSync(out, { recursive: true })
const save = (key, data) => writeFileSync(join(out, key + '.jpg'), Buffer.from(data.split(',')[1], 'base64'))
const db = new DatabaseSync(':memory:'),
  game = new Game(db, () => 68000)
if (process.env.TABLEAU === 'on')
  Object.assign(game.world, {
    stage: [3, 3, 2],
    sparks: false,
    green: 3,
    greenAt: 95000,
    coil: 4,
    coils: true,
    ring: 128,
    globes: 5,
    lab: true,
    show: { i: 0, step: 2 },
    wheel: 17,
    wall: true,
    hallLit: true,
  })
const all = rooms.map((r) => game.description(r.id))
const areas = rooms.map((r) => game.surroundings(r.id))
db.close()
const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, DB: ':memory:', PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
const errors = []
try {
  const [outText] = await once(server.stdout, 'data')
  const url = outText.toString().match(/http:\/\/[^\s]+/)[0]
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  const p = await browser.newPage({ viewport: { width: 640, height: 380 } })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 250))
  })
  await p.route('**/main.js', (r) => r.fulfill({ body: '', contentType: 'text/javascript' }))
  await p.goto(url)
  await p.evaluate(
    async ({ all, areas, phase }) => {
      // Keep the real game's status nodes connected for the renderer.
      // Hide the HUD without deleting the targets of incoming events.
      for (const el of document.body.children)
        if (el.id !== 'scene' && el.id !== 'tags') el.style.setProperty('display', 'none', 'important')
      const v = await import('/view.js')
      const { cardinal } = await import('/layout.js')
      const catalog = await fetch('/items.json').then((r) => r.json())
      await document.fonts.load('700 14px Field')
      const canvas = document.querySelector('#scene')
      const sheet = document.createElement('canvas')
      const cellW = 320,
        cellH = 190
      sheet.width = 5 * cellW
      sheet.height = 4 * cellH
      const ctx = sheet.getContext('2d', { alpha: false })
      window.capture = (id, slot) => {
        if (!slot) {
          ctx.fillStyle = '#08202c'
          ctx.fillRect(0, 0, sheet.width, sheet.height)
        }
        const r = all[id]
        const aim = r.cue
          ? (r.cue.heading * Math.PI) / 4
          : {
              0: 0,
              1: 'W',
              2: 'S',
              3: 'E',
              7: 'N',
              24: 'S',
              69: 0.785,
              77: 'N',
              108: 0,
              128: 'W',
              140: 0,
              153: 'W',
              164: 'W',
              172: 'N',
              177: 'W',
              193: 'N',
              202: 'N',
              238: 0,
              246: 'N',
              247: 'S',
              258: 'S',
              262: 'N',
              265: 'W',
              285: 'N',
              286: 'W',
              287: 'S',
              288: 'N',
              289: 2.42,
              290: -0.6,
              291: 0.016,
              292: -0.48,
              293: 0,
              294: 0,
              296: 'W',
              297: 2.98,
              298: 0,
              301: 0,
              302: -0.44,
              304: -1.5,
              305: 1.22,
              306: 0,
              307: 0,
              308: 0,
              309: 2.88,
              310: 0,
              313: 0,
              314: 0,
              315: 0,
              316: Math.PI,
              317: 0,
              318: 1.39,
              319: 0.1,
              322: 3.15,
              323: 0,
              325: 'S',
              328: 'N',
              324: -0.56,
              330: 1.57,
              332: 0,
              335: -0.97,
              340: 2.49,
              341: 'E',
              342: 0,
              345: -0.82,
              346: 0,
              351: 0,
            }[id]
        const yaw = typeof aim === 'string' ? cardinal[aim].angle : (aim ?? (r.site ? 0.166 : 0))
        const back = [319, 335, 337, 350].includes(id) ? 1.6 : [296, 347].includes(id) ? 4.44 : 3.75
        const pos = {
          id: 'test',
          x: -back * Math.sin(yaw),
          z: back * Math.cos(yaw),
          angle: yaw,
          name: 'Surveyor',
          color: 0,
        }
        v.rebuild(r, catalog, () => {})
        v.district(areas[id].map((n) => all[n]))
        v.sync([pos], pos.id, () => {})
        for (let f = 0; f < 3; f++)
          v.draw(11.33 + f * 0.04, f ? 0.04 : 2.5, {
            id: pos.id,
            sunrise: phase + 0.45 * r.center.x + 0.19 * r.center.z - 11.33,
            pos,
            yaw,
            pitch:
              {
                296: -0.287,
                347: -0.198,
                317: -0.077,
                24: 0.131,
                77: 0.123,
                323: -0.064,
                104: -0.083,
                109: -0.083,
                113: -0.083,
                116: -0.083,
              }[id] ?? (r.site ? 0.1 : 0.072),
            zoom: 6.7,
            first: false,
          })
        const x = (slot % 5) * cellW,
          y = Math.floor(slot / 5) * cellH
        ctx.drawImage(canvas, x, y, cellW, cellH)
        ctx.fillStyle = '#062431ef'
        ctx.fillRect(x, y, 40, 21)
        ctx.font = 'bold 14px Field'
        ctx.fillStyle = r.site ? '#ffd88a' : '#fcfbef'
        ctx.fillText(String(id).padStart(3, '0'), x + 7, y + 15)
        ctx.strokeStyle = '#103443'
        ctx.strokeRect(x + 0.5, y + 0.5, cellW - 1, cellH - 1)
        if (canvas.getContext('webgl2').isContextLost()) throw Error('WebGL failed at ' + id)
        return canvas.toDataURL('image/jpeg', 0.86)
      }
      window.sheet = () => sheet.toDataURL('image/jpeg', 0.92)
    },
    { all, areas, phase: process.env.WEATHER === 'wet' ? 215 : 60 },
  )
  const keys = process.argv[2] && !publish ? process.argv[2].split(',').map(Number) : all.map((r) => r.id)
  for (const [i, id] of keys.entries()) {
    const jpeg = await p.evaluate(([id, slot]) => window.capture(id, slot), [id, i % 20])
    if (process.env.DETAIL !== 'off') save('room-' + id, jpeg)
    if (i % 20 === 19 || i === keys.length - 1) {
      const n = String(Math.floor(i / 20)).padStart(2, '0')
      save('sheet-' + n, await p.evaluate(() => window.sheet()))
      console.log('Proof ' + n + ' through ' + id)
    }
    assert.deepEqual(errors, [])
  }
  console.log(keys.length, 'views', out)
  if (publish) await (await import('./atlas.js')).atlas(p, out)
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  server.kill()
}
