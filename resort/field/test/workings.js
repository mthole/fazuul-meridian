// Drive real site controls on an isolated server. Two pilots can see and
// hear different parts of the same machine, even several rooms apart.
import { session } from './encounters.js'
import assert from 'node:assert/strict'
const see = (p, name) => p.waitForFunction((n) => onStage('moment-' + n), name)
const hear = (p, key) => p.waitForFunction((k) => takes.some((t) => t.clip === k), key)
const shot = async (p, name, delay = 400) => {
  await p.waitForTimeout(delay)
  await p.snap(name)
}
const acted = async (p, cmd, cue) => {
  const before = p.events.length
  await p.command(cmd)
  await see(p, cue)
  assert(
    p.events.slice(before).some((e) => e.cue === cue),
    'Missing ' + cue + ' after ' + cmd,
  )
}
const close = async (...pages) => Promise.all(pages.map((p) => p.close()))
await session(
  (g, add) => {
    const w = g.world
    // Enter a partially used lab. The first exchange retracts the lit globes.
    Object.assign(w, { ring: 129, globes: 2, sparks: true, stage: [3, 3, 3], orb: true })
    w.gwirg.at = null
    w.games.word = { answer: 'laxofikazu', open: Array(10).fill(false), end: g.now() + 600000 }
    const at = (name, r, bag, x, z, angle = 0) => {
      const key = add(name, r, bag, x, z)
      ;[...g.people.values()].at(-1).d.angle = angle
      return key
    }
    return [
      at('Speller', 291, [], 1, 1, -Math.PI / 2),
      at('Friend', 291, [], 2.42, 3),
      at('Seat', 320, [128], 2.86, 0.41),
      at('Viewer', 323, [], 0, 5.84),
      at('Keys', 322, [], 1.91, 3.8, Math.PI),
      at('Relay', 321, [], 3.91, -0.119),
      at('Console', 318, [], 1.69, -2, Math.PI / 2),
      at('Coil', 343, [0, 1, 10, 16, 40], 3.79, 0.19),
      at('Starter', 345, [], -0.77, -1.64, -1.26),
      at('Dome', 302, [], 1.82, 0.26),
      at('Hall', 303, [], 1, 2.3),
      at('Passenger', 319, [117], 1.99, 0.3),
      at('Screen', 331, [2], 2.29, 0.18),
      at('Box', 349, [], 2, -4.3),
      at('Orb', 193, [], 0, 2.5),
      at('Listener', 309, [], 0, 2.2),
    ]
  },
  async ({ open }) => {
    const pilot = async (i, mobile = false) => {
      const p = await open(i, mobile ? 390 : 1180, mobile ? 844 : 735, mobile)
      await p.wake()
      return p
    }
    {
      const a = await pilot(0),
        b = await pilot(1)
      await a.locator('#interact', { hasText: 'Yell a guess' }).waitFor()
      await a.act('#interact')
      const send = async (text) => {
        await a.fill('[data-form="guess"] input', text)
        await a.act('[data-form="guess"] button.primary')
      }
      await send('baxofikaza')
      await a.locator('#wordMask', { hasText: '_ a x o f i k a z _' }).waitFor()
      await see(b, 'letters')
      assert.deepEqual(b.events.find((m) => m.cue === 'letters').fresh, [1, 2, 3, 4, 5, 6, 7, 8])
      await send('lavekafiru')
      await a.locator('#wordMask', { hasText: 'l a x o f i k a z u' }).waitFor()
      assert.equal(await a.locator('#wordMask .new').count(), 2)
      assert.match(await a.textContent('#guessHint'), /All letters are lit/)
      assert(!a.events.some((m) => m.cue === 'wordwin'))
      await shot(a, 'Matched', 460)
      for (const s of ['la', 'xo', 'fi', 'ka', 'zu']) await a.act('[data-op=syllable][data-arg="' + s + '"]')
      assert.equal(await a.inputValue('[data-form="guess"] input'), 'laxofikazu')
      await a.act('[data-form="guess"] button.primary')
      await see(a, 'wordwin')
      await see(b, 'wordwin')
      await a.waitForSelector('dialog', { state: 'hidden' })
      await shot(a, 'Prize', 1110)
      await a.locator('#interact', { hasText: 'Inspect flungoon' }).waitFor()
      assert(
        !(await b
          .locator('#interact')
          .textContent()
          .then((text) => text.includes('Inspect flungoon'))),
      )
      await a.act('#interact')
      await a
        .locator('#panel')
        .getByText(/Trade them with nearby/)
        .waitFor()
      await a.act('[data-arg="crack #1"]')
      await see(a, 'payout')
      await a.locator('#interact', { hasText: 'About Umflungoo' }).waitFor()
      assert.equal(await a.textContent('#intro'), '')
      const n = a.events.find((m) => m.cue === 'payout').count
      assert([2, 5, 12].includes(n))
      assert(!b.events.some((m) => m.cue === 'payout'))
      await a.locator('#broadcast', { hasText: '+' + n + ' crackers' }).waitFor()
      await a.act('#look')
      await a.act('button[data-op=player]')
      await a.fill('[data-form=give] input', String(n))
      assert.equal(await a.locator('[data-form=give]').evaluate((f) => f.checkValidity()), false)
      await a.fill('[data-form=give] input', String(n - 1))
      await shot(a, 'Trade', 360)
      await a.act('[data-form=give] button')
      await b.locator('#transcript', { hasText: 'gave you ' + (n - 1) }).waitFor({ state: 'attached' })
      await b.waitForFunction(() => onStage('cracker'))
      await shot(b, 'HandOver', 614)
      await a.act('#online')
      await a.locator('#panel', { hasText: /1 cracker/ }).waitFor()
      await close(a, b)
      console.log('Shared word, full guess, private payout, reserve and transfer to a second pilot passed')
    }
    {
      const a = await pilot(2),
        view = await pilot(3)
      await acted(a, 'feed #1', 'clamp')
      await see(view, 'globes')
      await shot(a, 'Exchange', 752)
      assert.deepEqual(view.events.find((m) => m.cue === 'globes').colors, ['green', 'blue'])
      await a.close()
      const keys = await pilot(4)
      await keys.site()
      for (const [i, color] of ['blue', 'green', 'purple', 'red', 'yellow'].entries()) {
        await keys.act('[data-arg="press ' + color + '"]')
        await view.waitForFunction((n) => litGlobes() === n, i + 1)
        if (i === 1) await shot(view, 'Globes', 430)
        if (i === 2) await keys.snap('Colors')
      }
      assert.equal(view.events.filter((m) => m.cue === 'globes').length, 6)
      await keys.close()
      const consoleRoom = await pilot(5)
      await acted(consoleRoom, 'press button', 'circuit')
      await see(view, 'circuit')
      await shot(view, 'Five', 716)
      await close(consoleRoom, view)
      console.log('Exchange, retraction, all five colored keys, lens movement and circuit passed')
    }
    const panel = await pilot(6)
    await panel.site()
    await panel.act('[data-arg="press panel"]')
    await see(panel, 'refused')
    assert.equal(panel.events.find((m) => m.cue === 'refused').fault, 'channels')
    await shot(panel, 'NotReady', 543)
    {
      const feeder = await pilot(7),
        starter = await pilot(8)
      await acted(feeder, 'feed #1', 'contour')
      await shot(feeder, 'Rejected', 891)
      await starter.site()
      for (let i = 1; i < 5; i++) {
        await feeder.command('feed #2')
        await starter.waitForFunction(
          (count) => document.querySelectorAll('.sockets .filled').length === count,
          i,
        )
        if (i === 2) await starter.snap('Sockets')
      }
      await starter.act('[data-arg="press console"]')
      await see(feeder, 'resonate')
      await see(panel, 'relay')
      await shot(feeder, 'Resonance', 715)
      await close(starter, feeder)
      console.log('Private outline, remote copper sockets and real panel activation passed')
    }
    {
      const dome = await pilot(9),
        hall = await pilot(10)
      await acted(dome, 'think violet', 'leaves')
      assert(!hall.events.some((m) => m.cue === 'leaves'))
      await shot(dome, 'Leaves', 587)
      await dome.command('think green')
      await hear(hall, 'count1')
      await shot(hall, 'One', 728)
      await dome.command('think green')
      await hear(hall, 'count2')
      await see(panel, 'relay')
      await dome.command('think green')
      await hear(hall, 'count3')
      await panel.locator('#panel .dot.lit').nth(3).waitFor()
      await shot(panel, 'AllFour', 448)
      await panel.evaluate(() => refreshRoom())
      await panel.act('[data-arg="press panel"]')
      await see(panel, 'refused')
      assert.equal(panel.events.filter((m) => m.cue === 'refused').at(-1).fault, 'load')
      assert.deepEqual(
        panel.events.filter((m) => m.cue === 'relay').map((m) => m.switched),
        [[3], [0]],
      )
      await close(hall, dome)
    }
    {
      const scale = await pilot(11, true)
      await panel.act('[data-arg="press panel"]')
      await see(panel, 'transfer')
      await scale.at(352)
      await hear(scale, 'horizon')
      await shot(scale, 'Horizon', 622)
      await scale.command('0000 000 0000')
      await see(scale, 'scatter')
      assert(!panel.events.find((m) => m.cue === 'scatter' || m.cue === 'horizon'))
      await shot(scale, 'ScatterSignal', 667)
      await close(panel, scale)
      console.log('Private leaves, counts, no resync chime, load failure and transfer to a phone passed')
    }
    {
      const p = await pilot(12)
      await see(p, 'idle')
      await acted(p, 'feed #1', 'granfalloon')
      await shot(p, 'Granfalloon', 621)
      await p.close()
      const box = await pilot(13),
        orb = await pilot(14)
      await acted(box, 'open box', 'lid')
      await see(orb, 'lid')
      await box.waitForTimeout(788)
      await Promise.all([box.snap('Open'), orb.snap('Reply')])
      await close(box, orb)
      const hall = await pilot(15)
      await see(hall, 'tapping')
      await hall.close()
      console.log('Idle pitch, charged lid, distant answer and hall tapping passed')
    }
  },
)
