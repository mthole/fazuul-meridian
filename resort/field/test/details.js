import { session } from './encounters.js'
import assert from 'node:assert/strict'

const items = [2, 8, 11, 12, 13, 15, 18, 19, 21, 23, 32, 35, 38, 49, 52, 58, 60, 61, 63, 64, 68, 6, 9, 29]
const wait = (p, name) => p.waitForFunction((n) => onStage('moment-' + n), name)
const run = async (p, cmd, name) => {
  await p.command(cmd)
  await wait(p, name)
}
await session(
  (g, add) => {
    const keys = []
    for (let start = 0; start < items.length; start += 6)
      keys.push(add('Touch' + start, 285, items.slice(start, start + 6), 0, 2))
    keys.push(
      add('Focus', 285, [28, 11, 39, 44, 19, 116], 0.91, 2),
      add('Watch', 285, [], -1.52, -1.81),
      add('Spinner', 306, [], 1, 2.3),
      add('Paying', 298, [0], 0, 2.1),
      add('Loading', 343, [1, 10, 16, 40], 0, 2.3),
      add('Coils', 342, [], 0, 1),
      add('Box', 349, [25], 1.1, 3.9),
      add('Spring', 108, [], 0, 1.1),
      add('Booth', 333, [18, 0], 0.73, 1.54),
      ...[
        [137, 130],
        [251, 38],
        [284, 129],
        [331, 23],
        [320, 3],
      ].map(([r, k]) => add('Insert' + r, r, [k], 0, 1.4)),
    )
    ;[...g.people.values()].find((p) => p.d.name === 'Watch').d.angle = 2.56
    g.world.floor[285] = []
    return keys
  },
  async ({ open }) => {
    const desk = async (i, mobile = false) => {
      const p = await open(i, mobile ? 390 : 1120, mobile ? 844 : 710, mobile)
      await p.wake()
      return p
    }
    for (let i = 0; i < 4; i++) {
      const p = await desk(i, i === 1)
      if (i === 3) await p.emulateMedia({ reducedMotion: 'reduce' })
      for (let j = 0; j < 6; j++) {
        const k = items[i * 6 + j]
        await p.act('[data-item="' + k + '"]')
        await p.waitForSelector('#viewer:not(.presenting) canvas')
        await p.waitForFunction((k) => window.glassOK(k), k)
        await p.waitForTimeout(196)
        assert(await p.evaluate((k) => glassOK(k), k), 'Non-finite model ' + k)
        if ([11, 12, 15, 21, 32, 35, 52, 58, 60, 61, 63, 64, 68, 6].includes(k))
          await p
            .locator('#viewer')
            .screenshot({ path: process.env.TMPDIR + '/resort-fieldStudy' + k + '.jpg' })
        await p.act('#close')
      }
      assert(!p.events.some((e) => e.t === 'fx' && e.k != null), 'A private inspection used the server')
      await p.close()
    }
    console.log(
      'All 21 physical descriptions and the three ticket inscriptions render on the selected object.',
    )
    {
      const a = await desk(4),
        b = await desk(5)
      for (const [cmd, kind] of [
        ['aim #1 at #3', 'blur'],
        ['aim #1 at #2', 'copy'],
        ['aim #1 at #2', 'warm'],
        ['kick #4', 'hinge'],
        ['aim #5 at wall', 'fan'],
        ['aim #6 up', 'antenna'],
      ]) {
        const first = b.events.length
        await a.command(cmd)
        await b.waitForTimeout(kind === 'warm' ? 286 : 560)
        const e = b.events.slice(first).find((m) => m.t === 'fx')
        if (kind === 'copy') assert.equal(e?.out, 11)
        else if (kind === 'hinge') assert(Number.isInteger(e?.out))
        else assert.equal(e?.response, kind, cmd)
        if (kind === 'warm') assert.match(await a.getAttribute('[data-item="28"]', 'title'), /Ready in/)
        await a.snap(kind)
        if (kind === 'copy' || kind === 'hinge') await b.snap(kind + 'Peer')
        await b.evaluate(() => finiteModels())
      }
      await a.close()
      await b.close()
      console.log('Lens, warm feedback, hinge, cool beam and antenna reached a real second browser.')
    }
    {
      const p = await desk(6)
      await run(p, 'spin', 'roulette')
      await p.waitForTimeout(730)
      await p.snap('Wheel')
      await p.waitForFunction(() => !onStage('moment-roulette'))
      const m = p.events.find((m) => m.cue === 'roulette')
      const end = await p.evaluate(() => wheelStop())
      assert(end.visible && Math.abs(end.angle - (Math.PI * (m.number - 1)) / 18) < 0.000001)
      await p.site()
      const spin = p.locator('button.wheel')
      for (const reduce of [false, true]) {
        if (reduce) await p.emulateMedia({ reducedMotion: 'reduce' })
        await spin.click()
        await wait(p, 'roulette')
        await p.waitForTimeout(421)
        await p.evaluate(() => refreshRoom())
        await p.waitForFunction(() => !onStage('moment-roulette'))
        const stop = p.events.findLast((m) => m.cue === 'roulette').number
        const dial = await p.evaluate(() => wheelStop())
        assert(dial.visible && Math.abs(dial.angle - ((stop - 1) * Math.PI) / 18) < 1e-6)
        assert.equal(await spin.locator('b').innerText(), String(stop))
        assert(await spin.locator('b').isVisible())
        const expected = Math.cos((-Math.PI * (stop - 1)) / 18)
        const x = await spin.locator('span').evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a)
        assert(Math.abs(expected - x) < 1e-5)
      }
      await p.close()
      const a = await desk(7)
      await run(a, 'ball', 'serve')
      await run(a, 'slap ball', 'glance')
      await a.close()
      console.log('The pointer stopped on the authoritative sector. A miss preserved the court.')
    }
    {
      const a = await desk(8),
        b = await desk(9)
      for (let i = 0; i < 4; i++) {
        await a.command('feed #1')
        await wait(b, 'winding')
        await b.waitForTimeout(838)
        assert.equal(b.events.filter((e) => e.cue === 'winding').length, i + 1)
        await b.evaluate(() => finiteModels())
        if (i === 1) await b.snap('Windings')
      }
      await a.close()
      await b.close()
    }
    {
      const box = await desk(10)
      await run(box, 'feed #1', 'converter')
      await run(box, 'open box', 'lid')
      await box.site()
      await box.waitForSelector('#recharge')
      const time = await box.textContent('#recharge')
      await box.waitForTimeout(1130)
      assert.notEqual(await box.textContent('#recharge'), time)
      await box.snap('Cool')
      await box.close()
      const spring = await desk(11)
      await run(spring, 'drink', 'flow')
      await spring.waitForSelector('dialog[open][data-page=thought]')
      await spring.act('#thoughtDone')
      await spring.site()
      await spring.waitForSelector('#recharge')
      await spring.close()
      const booth = await desk(12)
      await run(booth, 'feed #1', 'projector')
      await run(booth, 'feed #1', 'refund')
      await wait(booth, 'reel')
      assert(!booth.events.some((m) => m.cue === 'movie'))
      await booth.close()
      console.log('The recharge indicators count down. A bad ticket leaves the running reel alone.')
    }
    for (const [i, room] of [137, 251, 284, 331, 320].entries()) {
      const p = await desk(13 + i)
      if (room < 300) {
        await p.waitForFunction(() => onStage('corona'))
        await p.snap('Field' + room)
      }
      await run(p, 'feed #1', room === 331 ? 'granfalloon' : room === 320 ? 'misfit' : 'converter')
      await p.waitForTimeout(635)
      await p.evaluate(() => finiteModels())
      await p.snap('Slot' + room)
      await p.close()
    }
    console.log('The three fields, Granfalloon and seated-ring refusal reached the renderer.')
  },
)
