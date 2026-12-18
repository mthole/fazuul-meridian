// Exercise the real scene, suits, camera, GPU allocations and equipment.
// The test controls animation time. All hooks are local to Playwright.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { DatabaseSync } from 'node:sqlite'
import assert from 'node:assert/strict'
import { Game } from '../engine.js'
import { outcome } from '../outcomes.js'
import { items } from '../catalog.js'
const game = new Game(new DatabaseSync(':memory:'), () => 12000)
game.join(() => {})
const verbs = Object.entries(items).flatMap(([k, o]) => o?.verbs?.map((what) => ({ k: +k, what })) ?? [])
const devices = verbs
  .filter((o) => outcome(o.k))
  .map((m) => ({ ...m, outcome: outcome(m.k), consumed: m.k === 33 }))
const equipment = [
  [137, 'feed'],
  [251, 'feed'],
  [284, 'feed'],
  [193, 'touch'],
  [290, 'feed'],
  [291, 'feed'],
  [298, 'feed'],
  [298, 'slap'],
  [299, 'feed'],
  [299, 'aim'],
  [302, 'think'],
  [304, 'aim'],
  [306, 'wheel'],
  [307, 'switch'],
  [318, 'switch'],
  [320, 'feed'],
  [321, 'switch'],
  [322, 'switch', 'blue'],
  [322, 'switch', 'green'],
  [322, 'switch', 'red'],
  [322, 'switch', 'yellow'],
  [322, 'switch', 'purple'],
  [330, 'feed'],
  [331, 'feed'],
  [333, 'feed'],
  [336, 'switch'],
  [343, 'feed'],
  [345, 'switch'],
  [346, 'feed'],
  [349, 'feed'],
  [349, 'touch'],
  [351, 'feed'],
]
const rooms = Object.fromEntries(
  [...new Set([1, 344, ...equipment.map(([id]) => id)])].map((k) => [k, game.description(k)]),
)
rooms[344].items = [0, 1, 2, 3, 4, 5]
const proc = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, DB: ':memory:', PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
try {
  const [out] = await once(proc.stdout, 'data')
  const url = out.toString().match(/http:\/\/[^\s]*/)[0]
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  const p = await browser.newPage({ viewport: { width: 624, height: 386 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error' || /NaN|WebGL: INVALID|WebGL context lost/.test(e.text()))
      errors.push(e.text().slice(0, 145))
  })
  await p.route('**/main.js', (r) => r.fulfill({ body: '', contentType: 'text/javascript' }))
  await p.route('**/view.js', async (r) => {
    const response = await r.fetch()
    await r.fulfill({
      response,
      body: (await response.text()) + '\nexport {world,eye,players,engine,sceneArt}',
    })
  })
  await p.goto(url)
  const report = await p.evaluate(
    async ({ rooms, verbs, equipment, devices }) => {
      const v = await import('/view.js')
      const { duration } = await import('/acting.js')
      const { instrument } = await import('/mechanisms.js')
      const catalog = await fetch('/items.json').then((r) => r.json())
      let now = 8,
        state,
        id,
        baseline,
        seen = 0
      const me = { id: 'me', x: 0, z: 1.5, angle: 0, name: 'Alf', color: 1 }
      const you = { ...me, x: 2, z: -0.28, id: 'you', name: 'Pip', color: 2 }
      const noop = () => {}
      const frame = (dt = 0.1) => v.draw((now += dt), dt, state)
      function check(value, m) {
        if (!value) throw Error(id + ' · ' + m)
      }
      // A room sound or shimmer can start while the hand moves, including
      // with audio muted. Allow exactly its own room's cue, at most once.
      // Any other extra root still fails the one-gesture check below.
      const ambient = { 137: 'undertow', 284: 'sheltered', 299: 'ozone', 331: 'idle', 351: 'shell' }
      function foreground() {
        let found = false
        return v.world.children.filter((root) => {
          if (!ambient[id] || root.name !== 'moment-' + ambient[id]) return true
          check(!found, 'duplicate ' + root.name)
          root.traverseVisible((o) =>
            check(o.matrixWorld.elements.every(Number.isFinite), 'invalid ' + root.name),
          )
          found = true
          return false
        })
      }
      function enter(room, first = false, zleen = false) {
        id = room
        v.rebuild(rooms[id], catalog, noop)
        v.sync([{ ...me, zleen }, you], 'me', noop)
        v.district([])
        state = { pos: me, id: 'me', yaw: 0, pitch: 0.037, zoom: 6.7, first }
        frame(4.5)
        baseline = foreground().length
      }
      function act(m, age = 0.459) {
        const event = { t: 'fx', room: id, id: 'me', ...m }
        v.flash(event)
        frame(0.021)
        const len = m.outcome?.end ?? duration(m.what, m)
        frame(age * len)
        const effects = foreground().slice(baseline)
        check(effects.length === 1, 'missing or duplicate effect ' + m.what)
        const body = v.players.get('me')
        if (body.hands.length) check(body.hands.length === 2, 'lost glove')
        let n = 0
        for (const root of [body.root, ...effects]) {
          root.traverseVisible((o) => {
            if (!o.isMesh && !o.isSprite) return
            const a = o.matrixWorld.elements
            if (!a.every(Number.isFinite)) throw Error('Invalid transform ' + JSON.stringify(m))
            if (o.isInstancedMesh && !o.instanceMatrix.array.every(Number.isFinite))
              throw Error('Invalid instances ' + m.what)
            n++
          })
        }
        check(n > 0, 'empty ' + JSON.stringify(m))
        if (m.vision) {
          const aperture = effects[0].getObjectByName('Vision')
          check(
            aperture?.visible && document.body.classList.contains('vision'),
            'missing thought ' + m.vision,
          )
          const center = aperture.position.clone().project(v.eye)
          check(
            Math.abs(center.x) < 0.82 && Math.abs(center.y) < 0.79 && center.z < 1,
            'vision outside frame',
          )
        }
        if (m.what === 'inspect' && m.i != null) {
          const stands = v.sceneArt.parts.floats.filter((o) => o.k === m.k)
          check(
            stands.length === 2 &&
              stands.filter((o) => o.q.visible).length === 1 &&
              stands.find((o) => o.i === m.i).q.visible === false,
            'inspect masked the wrong copy',
          )
        }
        if (m.what === 'drop')
          check(
            v.sceneArt.parts.floats.every((o) => !o.q.visible),
            'simultaneous floor copies',
          )
        frame((1 - age) * len + 0.012)
        check(foreground().length === baseline, 'uncleared ' + m.what)
        check(!document.body.classList.contains('vision'), 'thought covered the next clue')
        check(!document.querySelector('.subtitle'), 'orphaned caption')
        check(
          v.sceneArt.parts.floats.every((o) => o.q.visible),
          'a floor model stayed hidden',
        )
        seen++
      }
      const original = rooms[344].items
      rooms[344].items = [0, 1, 2, 3, 4, 0]
      enter(344)
      for (const i of [0, 5])
        for (const phase of [0.14, 0.56, 0.958]) act({ what: 'inspect', i, k: 0 }, phase)
      rooms[344].items = original
      enter(344)
      const props = [
        ...devices,
        ...verbs.filter((e) => e.what !== 'teleport'),
        ...[
          [8, 'coils'],
          [11, 'tower'],
          [49, 'probe'],
          [50, 'particles'],
          [50, 'galaxies'],
          [50, 'dancers'],
          [50, 'stars'],
          [56, 'hunter'],
          [58, 'contact'],
          [58, 'haze'],
          [64, 'statues'],
        ].map(([k, vision]) => ({ what: 'think', k, vision })),
        { what: 'drop', i: 0, k: 0, n: 6, scatter: [0, 1, 2, 3, 4, 5] },
        { what: 'take', i: 1, k: 1 },
        { what: 'give', k: 0, target: 'you' },
        { what: 'throw', k: 2, target: 'me', id: 'you' },
        { what: 'give', id: 'you', target: 'me', veiled: true },
        { what: 'give', target: 'you' },
        { what: 'whisper', target: 'you' },
        { what: 'press', i: 0, out: 0, k: 27 },
        { what: 'kick', k: 65, out: 3 },
        { what: 'aim', k: 28, pair: [28, 1], out: 1, i: 1 },
        { what: 'aim', target: 'you', k: 67, out: 9 },
        { what: 'combine', pair: [0, 1], out: 14 },
        { what: 'combine', bad: true, pair: [0, 0] },
        { what: 'combine', veiled: true },
        { what: 'split', k: 14, pair: [0, 1] },
        { what: 'shuffle', pair: [1, 0] },
        { what: 'inspect', k: 16 },
        ...'cheer dance bow laugh salute spin wave shrug nod jump clap applaud hush hum yell say whistle stand listen study arrive depart launch'
          .split(' ')
          .map((what) => ({ what })),
      ]
      for (const m of props) act(m)
      const old = { ...v.engine.info.memory }
      enter(344, true)
      for (const m of props) act(m, 0.575)
      const memory = { ...v.engine.info.memory }
      check(
        memory.geometries <= old.geometries + 3 && memory.textures <= old.textures + 1,
        'increasing GPU resources ' + JSON.stringify({ old, memory }),
      )
      enter(344, false, true)
      for (const m of [{ what: 'think', k: 8 }, { what: 'dance' }, { what: 'give', target: 'you', k: 0 }])
        act(m)
      for (const [room, what, tone] of equipment) {
        enter(room)
        const m = { what, tone, site: true, k: what === 'feed' ? 1 : undefined }
        const contact = instrument(v.sceneArt.stone.root, m)
        check(contact, 'unbound ' + what + ' ' + tone)
        const at = contact.sample(0.42, false)
        check(at.toArray().every(Number.isFinite), 'invalid contact')
        check(
          Math.abs(at.x - rooms[room].center.x) < 14 && Math.abs(at.z - rooms[room].center.z) < 14,
          'wrong room position',
        )
        contact.reset()
        act(m, 0.414)
      }
      enter(344)
      v.flash({ room: id, what: 'drop', i: 0, n: 6, k: 0, scatter: [0, 1, 2, 3, 4, 5], id: 'me' })
      frame()
      check(
        v.sceneArt.parts.floats.every((o) => !o.q.visible),
        'no pickup protection',
      )
      for (let i = 0; i < 42; i++) v.flash({ room: id, id: 'me', what: 'wave' })
      frame()
      check(v.world.children.length === baseline + 1, 'event burst')
      check(
        v.sceneArt.parts.floats.every((o) => o.q.visible),
        'interruption hid inventory',
      )
      v.flash({ room: id, id: 'you', what: 'give', target: 'me', k: 0 })
      frame()
      check(v.world.children.length === baseline + 2, 'two actors failed')
      enter(322)
      const root = v.sceneArt.stone.root
      v.flash({ room: 322, id: 'me', what: 'switch', tone: 'purple', site: true })
      frame()
      v.rebuild({ ...rooms[322], device: { ...rooms[322].device, stage: 3 } }, catalog, noop)
      frame(0.48)
      check(root !== v.sceneArt.stone.root, 'state did not replace machine')
      frame(2)
      check(!v.engine.getContext().isContextLost(), 'context lost')
      window.checkQuiet = () => {
        enter(344)
        const initial = v.eye.position.clone()
        act({ what: 'think', k: 8, vision: 'coils' })
        return initial.distanceTo(v.eye.position)
      }
      return { seen, equipment: equipment.length, old, memory }
    },
    { rooms, verbs, equipment, devices },
  )
  console.log(report)
  await p.emulateMedia({ reducedMotion: 'reduce' })
  assert((await p.evaluate(() => window.checkQuiet())) < 0.001)
  assert.deepEqual(errors, [])
  console.log(
    'Motion and controls passed, including interrupted, hidden, reduced motion, changing rooms and two simultaneous actors.',
  )
} finally {
  await browser?.close()
  proc.kill()
}
