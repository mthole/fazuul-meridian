import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rooms } from '../catalog.js'
import { forecast, shower, season } from '../public/climate.js'
import { waystones } from '../public/waybook.js'
import { habitat, hatch, fly } from '../public/creatures.js'

test('the front is continuous across the map and a full day in either direction', () => {
  for (let t = -season; t <= season; t += 0.35) {
    const n = shower(t, 50, -18)
    assert(n >= 0 && n <= 1)
    assert(Math.abs(n - shower(t + season, 50, -18)) < 1e-10)
    assert(Math.abs(n - shower(t + 0.45, 51, -18)) < 1e-10)
    assert(Math.abs(n - shower(t + 0.19, 50, -17)) < 1e-10)
    assert(Math.abs(n - shower(t + 0.1, 50, -18)) < 0.011)
  }
  const sky = (id, cue, zone = 'jungle') => forecast({ id, zone, cue }, 218, 0, 0)
  assert.equal(sky(108).rain, 1)
  for (const id of [1, 64, 137, 251, 284, 286, 322, 350, 351]) assert.equal(sky(id).rain, 0)
  for (const type of ['bells', 'rain', 'vista', 'glint']) assert.equal(sky(108, { type }).rain, 0)
  assert.equal(sky(137, null, 'storm').wet, 0)
  assert.equal(sky(284, null, 'storm').wet, 0)
  assert.equal(sky(130, null, 'storm').wet, 1)
})
const jungle = { id: 108, zone: 'jungle', center: { x: 0, z: 0, level: 'surface' } }
const flat = () => 0
const companion = (data = {}) => ({
  root: { position: { x: 0.25, y: 0, z: 1 }, rotation: { y: 0.34 } },
  p: { id: 'Mae' },
  run: 0,
  ...data,
})

test('lantern rays idle, approach once, startle and settle without moving a guest', () => {
  const guest = companion()
  const before = structuredClone(guest)
  const ray = hatch(jungle)
  let time = 0
  const calls = []
  const modes = new Set()
  const step = (rain = 0, still = false) => {
    const { x, y, z } = ray
    fly(ray, (time += 0.05), 0.05, [guest], rain, flat, still)
    if (ray.sound) calls.push(ray.sound)
    for (const k of ['x', 'y', 'z', 'yaw', 'bank', 'pitch', 'beat']) assert.ok(Number.isFinite(ray[k]))
    modes.add(ray.mode)
    if (y != null && !still) assert(Math.hypot(ray.x - x, ray.z - z) <= 0.424)
  }
  for (let i = 0; i < 220; i++) step()
  assert(modes.has('greet'))
  assert.deepEqual(calls, ['greet'])
  assert.deepEqual(guest, before)
  assert.equal(ray.mode, 'patrol')
  guest.root.position = { x: ray.x, y: 0, z: ray.z }
  guest.run = 0.77
  step()
  assert.equal(ray.mode, 'escape')
  for (let i = 0; i < 21; i++) step()
  assert(ray.y > 4)
  assert.deepEqual(calls, ['greet', 'flush'])
  for (let i = 0; i < 120; i++) step(1)
  assert.equal(ray.mode, 'shelter')
  step(0, true)
  const paused = { x: ray.x, y: ray.y, z: ray.z, beat: ray.beat }
  for (let i = 0; i < 54; i++) step(0, true)
  assert.equal(ray.mode, 'rest')
  for (const k in paused) assert.equal(ray[k], paused[k])
})

test('a hidden, cloaked or changing guest cannot attract or startle an animal', () => {
  const a = hatch(jungle),
    b = hatch(jungle)
  for (let k = 0; k < 136; k++) {
    const visitors = ['ghost', 'obscured', 'shift'].flatMap((key) =>
      [0, 1].map((run) => companion({ [key]: true, run })),
    )
    fly(a, 48 + k / 13, 0.0769, visitors, 0, flat)
    fly(b, 48 + k / 13, 0.0769, [], 0, flat)
    assert.deepEqual(a, b)
  }
  assert(habitat(jungle))
  for (const r of rooms)
    if (r.id < 4 || r.id > 284 || r.zone === 'storm' || r.id === 64)
      assert(!habitat({ id: r.id, center: { level: 'surface' }, zone: r.zone }))
})
test('a lantern ray stays clear of the copper plate on its rounds', () => {
  let seen = 0
  for (const id of waystones) {
    const room = { ...jungle, id }
    if (!habitat(room)) continue
    const ray = hatch(room)
    const post = ray.obstacles[0]
    for (let i = 0; i < 385; i++) {
      fly(ray, i * 0.069, 0.069, [], 0, flat)
      if (Math.hypot(ray.x - post.x, ray.z - post.z) < post.r + 0.63) {
        assert(ray.y > post.top + 0.183, 'plate in room ' + id)
        seen++
      }
    }
  }
  assert(seen > 0)
})
