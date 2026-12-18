// Real multiplayer commands on a disposable island. The assertions check the
// final scene graph and the decoded sound buffers in addition to socket data.
import assert from 'node:assert/strict'
import { session } from './encounters.js'
import { rooms } from '../catalog.js'
import { wins } from '../public/arcade.js'
const visible = (p, name) => p.waitForFunction((n) => onStage(n), name)
const missing = (p, name) => p.waitForFunction((n) => !onStage(n), name)
const acted = async (p, command, name, delay = 0, snap) => {
  await p.command(command)
  await visible(p, name)
  if (delay) await p.waitForTimeout(delay)
  if (snap) await p.snap(snap)
}
const listen = (p, cue) => p.waitForFunction((prefix) => takes.some((v) => v.clip.startsWith(prefix)), cue)
const check = (p, fn) => p.evaluate(fn)
await session(
  (g, add) => {
    const w = g.world
    w.floor[277] = [0, 6, 6, 1, 32, 116]
    w.floor[238] = []
    w.floor[307] = []
    w.floor[285] = [3, 3, 4, 2, 0]
    const keys = [
      add('Reader', 277, [63, 47, 62, 30], 0, 2.2),
      add('Scout', 277, [42], -2, 0, 1),
      add('Pilot', 336, [], 0, 2),
      add('Guest', 336, [], 1, 4, 2),
      add('Guide', 238, [32], 1.51, 1.24),
      add('Witness', 238, [], 2.2, 2, 3),
      add('Giver', 285, [60, 67], -1, 2.2),
      add('Target', 285, [21, 7, 54], 1, -1.52, 2),
      add('Valve', 299, [19, 20, 0, 2], 1.5, 0.67),
      add('Neighbor', 287, [], 0, 3.12, 2),
      add('Gate', 307, [1, 2, 3], 0, 2.11),
      add('West', 305, [], 3, 0),
      add('Word', 291, [59, 2, 63], 0, 2.26),
      add('Ball', 298, [0], 0, 3.44),
    ]
    for (const p of g.people.values()) p.d.consent = true
    return keys
  },
  async ({ open }) => {
    const desk = async (i) => {
      const p = await open(i, 1190, 740)
      await p.wake()
      return p
    }
    {
      const a = await open(0, 390, 844, true),
        b = await desk(1)
      await a.wake()
      await acted(a, 'read #1', 'moment-silhouettes', 1620, 'Bearing')
      assert(!(await check(b, () => onStage('moment-silhouettes'))))
      await acted(a, 'aim #2 at Scout', 'moment-pulse', 680, 'Pulse')
      await missing(a, 'moment-silhouettes')
      assert(!b.events.some((e) => e.cue === 'pulse' || e.cue === 'silhouettes'))
      await acted(a, 'press #4', 'moment-pinpricks', 350, 'Floor')
      await missing(a, 'moment-pulse')
      await visible(b, 'moment-pinpricks')
      assert.deepEqual(await check(b, () => stands().map((o) => o.k)), [0, 1, 116])
      await acted(a, 'press #3', 'moment-cloak', 440, 'Cloak')
      await b.waitForFunction(() => cast().some((r) => r.ghost))
      assert(b.events.some((m) => m.cue === 'detector'))
      await a.command('press #3')
      await b.waitForFunction(() => cast().every((r) => !r.ghost))
      await a.close()
      await b.close()
      console.log('Private device readouts, duplicate floor collapse and detector passed')
    }
    {
      const a = await desk(2),
        b = await desk(3)
      const original = await a.evaluate(() => inspectLift())
      await acted(a, 'chute', 'chute', 363, 'Chute')
      await visible(b, 'chute')
      for (const page of [a, b]) {
        await page.waitForFunction(() => cast().filter((r) => r.zleen).length === 1)
        assert.equal((await check(page, () => cast())).length, 2)
      }
      await missing(a, 'chute')
      await a.snap('Zleen')
      await acted(a, 'chute', 'chute', 711, 'Restore')
      await b.waitForFunction(() => cast().every((r) => !r.zleen))
      await missing(a, 'chute')
      const now = await a.evaluate(() => inspectLift())
      assert.deepEqual([now.x, now.z], [original.x, original.z])
      await a.close()
      await b.close()
      console.log('Single changing avatar and fixed position seen by two pilots')
    }
    {
      const a = await desk(4),
        b = await desk(5)
      await visible(b, 'captive')
      await acted(a, 'aim #1', 'moment-uncoil', 663, 'Unbind')
      await visible(b, 'moment-uncoil')
      for (const page of [a, b]) {
        assert(!(await check(page, () => onStage('captive'))))
        assert.equal(await check(page, () => stands().filter((o) => o.k === 117 && o.show).length), 1)
      }
      await missing(a, 'moment-uncoil')
      await a.snap('Freed')
      await a.close()
      await b.close()
      console.log('Release has a single green passenger during the handoff')
    }
    {
      const a = await desk(6),
        b = await desk(7)
      await a.command('aim #1 at Target')
      await b.waitForFunction(() => stands().some((o) => o.k === 21 && !o.show))
      await a.waitForTimeout(621)
      await a.snap('Scatter')
      await b.waitForFunction(() => stands().filter((o) => o.show).length === 6)
      await acted(a, 'aim #2 at Target', 'babbalisk', 557, 'Grab')
      assert(b.events.some((e) => e.response === 'grab' && e.out === 7))
      await a.close()
      await b.close()
      console.log('Beam scatter and a single tool retrieval passed')
    }
    {
      const a = await desk(8),
        b = await desk(9)
      await acted(a, 'osmotic', 'moment-hunger', 773, 'Hungry')
      for (const p of [a, b]) await listen(p, 'hunger')
      assert.equal(await check(a, () => takes[0].clip), await check(b, () => takes[0].clip))
      assert.equal(await b.locator('#broadcast').isVisible(), false)
      const want = a.events.find((e) => e.cue === 'hunger').want
      await acted(a, want === 0 ? 'feed #4' : 'feed #3', 'moment-groan', 620, 'Groan')
      await acted(a, 'aim #1 at wall', 'moment-seam', 563, 'Seam')
      await missing(a, 'moment-seam')
      await a.command('e')
      await a.at(304)
      await acted(a, 'aim #2 at wall', 'moment-seam', 823, 'Stitch')
      assert(!b.events.some((e) => e.cue === 'seam'))
      await a.close()
      await b.close()
      console.log('One request through the wall, local rejection and both sides of the new passage')
    }
    {
      const a = await desk(10),
        b = await desk(11)
      await acted(a, 'press button', 'moment-seal', 411, 'Lock')
      await visible(b, 'moment-seal')
      await a.locator('#sealTimer').waitFor()
      assert(await b.locator('#sealTimer').isHidden())
      await acted(a, 'press button', 'moment-discharge', 476, 'Discharge')
      await a.waitForFunction(() => stands().length === 3 && stands().every((o) => o.show))
      await a.command('press button')
      await a.locator('#sealTimer').waitFor({ state: 'hidden' })
      await a.close()
      await b.close()
      console.log('Both sides seal, only the enclosed pilot sees a timer, actual drops land')
    }
    {
      const a = await desk(12)
      await acted(a, 'read #3', 'moment-station', 827, 'Station')
      await acted(a, 'crack #1', 'moment-payout', 744, 'Payout')
      await acted(a, 'word', 'moment-wordcall', 530, 'Word')
      await listen(a, 'wordcall')
      await a.close()
      const b = await desk(13)
      await acted(b, 'ball', 'moment-serve', 863, 'Court')
      await visible(b, 'moment-hop')
      await b.snap('Trail')
      await b.close()
      console.log('Payout, spoken word invitation and first two lamps passed')
    }
  },
)

// The custodian actually visits, takes a specific sixth item and leaves a
// single body to catch. Rehearse sounds with both listeners in earshot.
await session(
  (g, add) => {
    const w = g.world
    w.floor[296] = [9, 6, 2, 3, 7, 1]
    w.gwirg.next = g.now() + 9800
    w.games.osmo = { want: 6, end: g.now() + 240000, next: g.now() + 180000 }
    w.games.ball = { history: wins[2], count: 3, next: g.now() + 240000 }
    const breeze = rooms.find((r) => /^FAZ11[2-9]$/.test(r.message)).id
    return [
      add('Empty', 296, [], 2.11, 2.9),
      add('Catch', 296, [68], -2.31, 2.3),
      add('Caller', 301, [116], 3.31, 0),
      add('Above', 316, [], 0, -1),
      add('Bloom', 299, [6], 2.81, 0.4),
      add('Noise', breeze, [32], 0, 2.7),
      add('Winner', 298, [], 0, 4.3),
      add('Reflection', 68, [], 0, 2.61),
      add('Sipper', 108, [], 0, 2.51),
      add('Spring', 108, [], 1.28, 1.89),
    ]
  },
  async ({ open }) => {
    const desk = async (i) => {
      const p = await open(i, 1100, 740)
      await p.wake()
      return p
    }
    {
      const a = await desk(0),
        b = await desk(1)
      await b.command('aim #1')
      await visible(a, 'moment-motor')
      await visible(b, 'moment-vacuum')
      await a.waitForFunction(() => stands().filter((o) => o.k != null).length === 5)
      assert.equal(a.events.find((e) => e.cue === 'vacuum').scrap, 1)
      await b.waitForTimeout(1525)
      await b.snap('Vacuum')
      await acted(a, 'take gwirg', 'moment-dodge', 403, 'Dodge')
      await b.command('take gwirg')
      await b.waitForFunction(() => stands().every((o) => o.k != null))
      await b.waitForTimeout(269)
      await b.snap('Catch')
      await missing(a, 'moment-motor')
      assert(b.events.some((m) => m.what === 'take' && m.bot && !m.bad))
      await a.close()
      await b.close()
      console.log('Rotor, suction, loose scrap, dodge and catch passed')
    }
    {
      const a = await desk(2),
        b = await desk(3)
      await a.command('aim gwirg up')
      await visible(b, 'moment-shaft')
      await b.waitForTimeout(633)
      await b.snap('Shaft')
      await a.at(316)
      await a.close()
      await b.close()
      const c = await desk(4)
      await acted(c, 'feed #1', 'moment-hatch', 951, 'Hatch')
      assert(c.events.some((e) => e.what === 'feed' && e.out === 57))
      await c.close()
    }
    {
      const a = await desk(5)
      await listen(a, 'lost')
      await a.waitForTimeout(790)
      await a.snap('Wind')
      await acted(a, 'aim #1', 'moment-tremor', 645, 'Tremor')
      await a.evaluate(() => refreshRoom())
      assert.equal(await check(a, () => takes.filter((t) => t.clip === 'lost').length), 1)
      await a.close()
      const b = await desk(6)
      await acted(b, 'slap ball', 'moment-victory', 891, 'Victory')
      assert.deepEqual(b.events.find((e) => e.cue === 'victory').trail, wins[2])
      await b.close()
      const c = await desk(7)
      await c.site()
      await visible(c, 'moment-mirror')
      await c.snap('Reflection')
      await c.close()
      const d = await desk(8),
        e = await desk(9)
      await d.command('drink')
      await visible(e, 'moment-flow')
      await e.waitForTimeout(826)
      await e.snap('Spring')
      assert(!e.events.some((m) => m.vision))
      await d.close()
      await e.close()
      console.log('Shaft, hatching, voices on the wind, tremor, winning trail, mirror and spring passed')
    }
  },
)
