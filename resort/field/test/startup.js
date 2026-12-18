import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { launchBrowser } from './browser-engine.js'
import { cardinal } from '../public/layout.js'
import { alongCurve } from '../public/paths.js'
import { makeLand, bakeLand } from '../public/terrain.js'

const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, PORT: '0', DB: ':memory:' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
try {
  const [out] = await once(server.stdout, 'data')
  const base = out.toString().match(/http:\/\/[^\s]+/)[0]
  const survey = await fetch(base + '/land.json')
  const path = survey.headers.get('x-surface')
  assert.match(path, /^\/surface-[a-f0-9]{24}\.bin$/)
  const plan = await survey.json()
  const response = await fetch(base + path, { headers: { 'accept-encoding': 'gzip' } })
  assert.equal(response.headers.get('content-encoding'), 'gzip')
  assert.match(response.headers.get('cache-control'), /immutable/)
  const bytes = await response.arrayBuffer()
  assert.ok(Buffer.from(bytes).equals(Buffer.from(bakeLand(plan))), 'Compressed download changed the terrain')
  assert.throws(() => makeLand(plan, new ArrayBuffer(16)), /Incomplete/)
  const island = makeLand(plan, bytes)
  const midpoints = plan.arcs.map((road) => {
    const p = alongCurve(road, cardinal[road.d], road.length / 2)
    return { x: road.x + p.x, z: road.z + p.z }
  })
  const samples = midpoints.map((p) => island.ground(p.x, p.z))
  assert.equal(samples.length, plan.physicalJungle ? 1 : 327)
  console.log(
    'Verified terrain bytes and paths with ' + response.headers.get('content-length') + ' compressed bytes.',
  )
  browser = await launchBrowser()
  // Exercise the real entry point, with only the unavailable capabilities removed.
  for (const branch of ['retry', 'surface', 'offline', 'graphics']) {
    const page = await browser.newPage({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 844 },
    })
    page.setDefaultTimeout(15000)
    const errors = []
    page.on('pageerror', (err) => errors.push(err.message))
    let downloads = 0
    page.on('request', (r) => {
      if (new URL(r.url()).pathname === path) downloads++
    })
    if (branch === 'retry') {
      await page.route('**/land.json', (route) => route.fulfill({ status: 503, body: 'unavailable' }), {
        times: 1,
      })
    } else if (branch === 'graphics') {
      await page.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          if (type === 'webgl2') return null
          return get.call(this, type, ...args)
        }
      })
    } else {
      await page.addInitScript(() => {
        window.Worker = undefined
      })
      if (branch === 'offline') await page.route('**/surface-*.bin', (r) => r.fulfill({ body: 'incomplete' }))
    }
    await page.goto(base)
    if (branch === 'graphics' || branch === 'retry') {
      await page.waitForSelector('#retry')
      assert.match(await page.innerText('#loading'), branch === 'graphics' ? /WebGL/ : /Wi-Fi/)
      if (branch === 'graphics') {
        await page.close()
        continue
      }
      await page.tap('#retry')
    }
    await page.waitForSelector('#cover', { state: 'hidden' })
    await page.waitForSelector('#online.connected', { state: 'attached' })
    await page.waitForSelector('#beam')
    if (branch !== 'retry') assert.equal(downloads, 1, branch)
    const measurements = await page.evaluate(async (points) => {
      const { island } = await import('/island.js')
      return points.map((p) => island.heightAt(p))
    }, midpoints)
    assert.equal(measurements.length, samples.length)
    for (const [i, y] of measurements.entries()) assert.ok(Math.abs(y - samples[i]) < 0.00001, 'Trail ' + i)
    assert.deepEqual(errors, [])
    await page.close()
  }
  console.log('Touch retry, missing WebGL, worker fallback and truncated surface recovery passed.')
} finally {
  await browser?.close()
  server.kill()
}
