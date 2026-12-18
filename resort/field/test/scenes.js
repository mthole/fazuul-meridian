// Coverage test for layouts, instancing, custom meshes, shaders and disposal.
// Runs in a disposable tab with the actual client rendering modules.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import assert from 'node:assert/strict'
import { Game } from '../engine.js'
import { rooms } from '../catalog.js'

const db = new DatabaseSync(':memory:')
const game = new Game(db, () => 1000)
let last
const traveler = game.join((m) => {
  if (m.t === 'room') last = m
})
const descriptors = rooms.map((r) => {
  traveler.d.room = r.id
  game.touch(r.id)
  game.flush()
  assert.equal(last.id, r.id)
  return last
})
db.close()
const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, DB: ':memory:', PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
const errors = []
const sample = [
  7, 77, 108, 128, 129, 193, 202, 215, 238, 290, 291, 298, 299, 302, 306, 310, 318, 322, 342, 345, 351, 352,
]
try {
  const [stdout] = await once(server.stdout, 'data')
  const url = stdout.toString().match(/http:\/\/[^\s]+/)[0]
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  const p = await browser.newPage({ viewport: { width: 512, height: 320 } })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 256))
  })
  await p.route('**/main.js', (r) => r.fulfill({ body: '', contentType: 'text/javascript' }))
  await p.goto(url)
  const count = await p.evaluate(async () => {
    // Keep the real game's status nodes connected for the renderer.
    // Hide the HUD without deleting the targets of incoming events.
    for (const el of document.body.children)
      if (el.id !== 'scene' && el.id !== 'tags') el.style.setProperty('display', 'none', 'important')
    const art = await import('/view.js')
    const catalog = await fetch('/items.json').then((r) => r.json())
    const { cardinal } = await import('/layout.js')
    const keys = [...Array.from({ length: 69 }, (_, i) => i), 116, 117, 128, 129, 130]
    for (const k of keys) if (art.thumbnail(k).length < 1250) throw Error('Empty icon ' + k)
    const pose = { id: 'test', x: 0, z: 4.1, name: 'Pilot', color: 0, angle: 0 }
    art.sync([pose], pose.id, () => {})
    const surface = document.querySelector('#scene')
    const sample = document.createElement('canvas')
    sample.width = 32
    sample.height = 20
    const ctx = sample.getContext('2d', { willReadFrequently: true })
    window.visit = async (r) => {
      await new Promise(requestAnimationFrame)
      if (surface.width !== innerWidth || surface.height !== innerHeight) art.fit()
      const direction =
        {
          7: 'N',
          77: 'N',
          108: 'N',
          202: 'E',
          290: 'N',
          291: 'N',
          298: 'W',
          302: 'N',
          306: 'S',
          318: 'N',
          322: 'N',
          342: 'W',
          351: 'N',
        }[r.id] || 'N'
      const yaw = cardinal[direction].angle
      art.rebuild(r, catalog, () => {})
      art.draw(1.432, 0.033, {
        id: pose.id,
        pos: { x: -4.1 * Math.sin(yaw), z: 4.1 * Math.cos(yaw), angle: yaw },
        yaw,
        pitch: 0.11,
        zoom: 6.5,
        first: false,
      })
      ctx.drawImage(surface, 0, 0, sample.width, sample.height)
      const pixels = ctx.getImageData(0, 0, sample.width, sample.height).data
      let min = 765,
        max = 0
      for (let i = 0; i < pixels.length; i += 4) {
        const sum = pixels[i] + pixels[i + 1] + pixels[i + 2]
        min = Math.min(min, sum)
        max = Math.max(max, sum)
      }
      if (max - min < 48) throw Error('Missing scenery in room ' + r.id)
    }
    return keys.length
  })
  console.log(count, 'portable models and icons rendered')
  for (const room of descriptors) {
    const featured = sample.includes(room.id)
    if (featured) await p.setViewportSize({ width: 1040, height: 664 })
    await p.evaluate((r) => window.visit(r), room)
    if (featured) {
      await p.screenshot({ path: join(tmpdir(), 'resort-fieldRoom' + room.id + '.jpg'), quality: 90 })
      await p.setViewportSize({ width: 512, height: 320 })
    }
    if (room.id % 70 === 0) console.log('Covered through station', room.id)
    if (errors.length) throw Error('Room ' + room.id + ' · ' + errors[0])
  }
  assert.deepEqual(errors, [])
  assert.equal(
    await p.evaluate(() => document.querySelector('#scene').getContext('webgl2').isContextLost()),
    false,
  )
  console.log('All', descriptors.length, 'room views rendered with visible detail. WebGL context held.')
} finally {
  await browser?.close()
  server.kill()
}
