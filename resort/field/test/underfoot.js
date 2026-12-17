// Inspect real geometry and the audio mix in two browsers. All probes live
// in Playwright's intercepted responses, never in the production game.
import assert from 'node:assert/strict'
import { session } from './encounters.js'

async function observe(p) {
  const probes = {
    footing: ['world.add(mesh)', 'window.impressions={marks,mesh,island}'],
    flora: ['const moving = new Set()', 'window.leaves=moving'],
    foley: ['const v = m.what', "if(v==='rustle'||v==='walk') (window.heard??=[]).push({v,pan,gain})"],
  }
  for (const [file, [tag, after]] of Object.entries(probes)) {
    await p.route('**/' + file + '.js', async (route) => {
      const response = await route.fetch()
      const code = await response.text()
      assert(code.includes(tag))
      await route.fulfill({ response, body: code.replace(tag, tag + ';' + after) })
    })
  }
  await p.reload()
  await p.waitForSelector('#cover', { state: 'hidden' })
  await p.waitForFunction(() => window.impressions && window.leaves && window.inspectLift?.().room)
  await p.wake()
  await p.evaluate(() => {
    window.heard = []
    window.touched = new Set()
    window.bend = 0
    window.imprints = []
    function watch() {
      for (const pulse of leaves) {
        const { plant, position, rest } = pulse
        touched.add(pulse)
        for (let i = 0; i < rest.length; i++)
          bend = Math.max(bend, Math.abs(rest[i] - position.array[plant.first + i]))
      }
      if (impressions.marks.length > imprints.length)
        window.imprints = impressions.marks.map(({ x, z, foot }) => [x, z, foot])
      requestAnimationFrame(watch)
    }
    watch()
  })
}

async function traces(p) {
  return p.evaluate(() => {
    const { mesh, marks, island } = impressions,
      g = mesh.geometry
    const v = g.attributes.position
    let error = 0
    for (let i = 0; i < marks.length * 9; i++)
      error = Math.max(error, Math.abs(island.ground(v.getX(i), v.getZ(i)) - v.getY(i)))
    return {
      count: marks.length,
      faces: g.drawRange.count,
      visible: mesh.visible,
      error,
      bend,
      frames: imprints,
      rustles: heard.filter((s) => s.v === 'rustle'),
      steps: heard.filter((s) => s.v === 'walk').length,
      restored: [...touched].every(({ plant, position, rest }) =>
        rest.every((v, i) => v === position.array[plant.first + i]),
      ),
    }
  })
}

await session(
  (g, add) => [add('Trek', 129, [], 0, 3), add('Sage', 129, [], -3, -5, 1)],
  async ({ open }) => {
    const p = await open(0, 390, 844, true)
    await observe(p)
    const q = await open(1, 1040, 670)
    await observe(q)
    await p.tap('#audio')
    assert.equal(await p.getAttribute('#audio', 'aria-pressed'), 'false')
    await p.tap('#view')
    await p.keyboard.down('w')
    await p.waitForFunction(() => inspectLift().z < -10)
    await p.keyboard.up('w')
    await q.waitForFunction(() => heard.some((s) => s.v === 'rustle') && impressions.marks.length >= 5)
    await q.snap('Witness')
    await q.waitForTimeout(480)
    const a = await traces(p),
      b = await traces(q)
    for (const report of [a, b]) {
      assert(report.visible && report.count >= 4)
      assert.equal(report.faces, report.count * 24)
      assert(report.error < 0.0001, 'footprint left the terrain')
      assert(report.bend > 0.1, 'no leaves parted')
    }
    assert.equal(a.rustles.length + a.steps, 0, 'mute leaked footsteps')
    assert(
      b.rustles.some((s) => s.pan > 0.23 && s.gain > 0.12),
      'missing sound on the right',
    )
    assert(b.steps >= 5 && b.steps <= 9)
    for (let i = 0; i < 5; i++) {
      const [x, z, foot] = a.frames[i],
        other = b.frames[i]
      assert.equal(foot, i % 2)
      assert.equal(foot, other[2])
      assert(Math.hypot(x - other[0], z - other[1]) < 0.001, 'observers disagree about the stride')
    }
    await Promise.all(
      [p, q].map((page) => page.waitForFunction(() => !impressions.mesh.visible && leaves.size === 0)),
    )
    for (const page of [p, q]) {
      const report = await traces(page)
      assert(report.restored, 'leaf did not return to rest')
      assert.equal(report.faces, 0)
    }
    assert.equal((await traces(q)).rustles.length, b.rustles.length, 'standing still kept shaking leaves')
    await q.mouse.move(85, 400)
    await q.mouse.down({ button: 'right' })
    await q.mouse.move(870, 400, { steps: 8 })
    await q.mouse.up({ button: 'right' })
    await q.emulateMedia({ reducedMotion: 'reduce' })
    await q.evaluate(() => {
      window.heard = []
      window.bend = 0
    })
    await p.keyboard.down('s')
    await p.waitForFunction(() => inspectLift().z > 0)
    await p.keyboard.up('s')
    await q.waitForFunction(() => heard.some((s) => s.v === 'rustle' && s.pan < -0.23))
    const turned = await traces(q)
    assert.equal(turned.bend, 0, 'leaf movement with reduced motion')
    assert(turned.visible, 'reduced motion hid prints')

    // Exercise the same renderer under a crowd without creating accounts.
    const limits = await q.evaluate(async () => {
      const { footprints, stride } = await import('/footing.js')
      const world = { add() {} }
      const show = footprints(world)
      const { mesh, marks } = window.impressions
      const listener = { x: -416, z: 234 }
      const weather = { id: 129, zone: 'storm', center: { level: 'surface' } }
      const local = { p: {}, phase: 2.99, run: 1, root: { rotation: { y: 0 }, position: listener } }
      const crowd = new Map(
        Array.from({ length: 60 }, (_, i) => [
          i,
          { ...local, contact: { ...listener, heading: i, foot: i % 2 } },
        ]),
      )
      const update = (time, room = weather, active = true) =>
        show(time, room, crowd, new Map(), listener, active)
      update(0)
      const max = marks.length
      update(0.1, weather, false)
      const cleared = !mesh.visible
      update(0.2, { ...weather, zone: 'city' })
      const pavement = marks.length
      update(0.3, { ...weather, center: { level: 'lab' } })
      const indoor = marks.length
      for (const a of crowd.values()) {
        a.ghost = true
        stride(a, 0, -0.47, 0.06, true)
      }
      update(0.4)
      const invisible = marks.length
      for (const a of crowd.values()) {
        a.ghost = false
        stride(a, 0, 44, 0.06, true)
      }
      update(0.5)
      const teleported = marks.length
      return { max, cleared, pavement, indoor, invisible, teleported }
    })
    assert.deepEqual(limits, { max: 36, cleared: true, pavement: 0, indoor: 0, invisible: 0, teleported: 0 })
    console.log(
      'Two pilots agree on tread and foliage. Stereo reversal, mute, reduced motion, ground contact, idle and fade passed.',
    )
  },
)
