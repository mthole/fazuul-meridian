import assert from 'node:assert/strict'
import { session } from './encounters.js'

// A real cabin trip with both a keyboard rider and a phone waiting at a
// different dock. Use player controls only after the initial placement.
await session(
  (_, add) => [add('Pilot', 346, [9, 29, 6, 4], 2.42, -9.62), add('Guest', 290, [4], 0, 1, 2)],
  async ({ open }) => {
    const a = await open(0, 1060, 702),
      b = await open(1, 390, 844, true)
    const ride = async (p, name) => p.waitForSelector('#passage[data-trip=' + name + ']:visible')
    const landing = async (p, title) => {
      await p.at(351)
      const panel = p.locator('#boarding.docked')
      await panel.waitFor()
      assert.equal(await panel.locator('b').innerText(), title)
      assert.equal(await panel.locator('button').innerText(), 'Step out')
    }
    await b.site()
    await b.act('[data-arg=":feed"]')
    await b.waitForSelector('dialog[data-page=feed]')
    await a.keyboard.down('a')
    try {
      await ride(a, 'board')
    } finally {
      await a.keyboard.up('a')
    }
    await landing(a, 'Docking Hallway')
    await a.act('#tags .site')
    await a.act('[data-arg=":feed"]')
    await a.act('[data-op=insert][data-arg="3"]')
    await a.locator('#transcript', { hasText: /egg-shaped/ }).waitFor()
    assert.equal(await a.locator('#pack .has').count(), 4)
    await a.command('feed frakkle')
    await a.locator('#transcript', { hasText: /already docked/i }).waitFor()
    assert.equal(await a.locator('#pack .has').count(), 4)
    await a.command('feed rukkle')
    await ride(a, 'sail')
    // The passenger called the egg here while the other player was still
    // choosing what to feed the empty call station.
    await b.waitForSelector('dialog[data-page=site] [data-arg=board]')
    await landing(a, 'Hexagonal Slot Corridor')
    assert.equal(await a.locator('#pack .has').count(), 3)
    console.log('Strafed through the portal, recovered two rejected items and refreshed an open call slot')
    await b.act('[data-arg=board]')
    await ride(b, 'board')
    await landing(b, 'Hexagonal Slot Corridor')
    // With no camera input, forward should now walk to the correct door.
    await a.keyboard.down('w')
    try {
      await ride(a, 'exit')
    } finally {
      await a.keyboard.up('w')
    }
    await a.at(290)
    await a.act('#rose button.W')
    await ride(a, 'board')
    await landing(a, 'Hexagonal Slot Corridor')
    await a.command('feed snarp')
    await Promise.all([a, b].map((p) => ride(p, 'sail')))
    await Promise.all([a, b].map((p) => landing(p, 'Transporter Lobby')))
    await b.reload()
    await b.waitForSelector('#cover', { state: 'hidden' })
    await landing(b, 'Transporter Lobby')
    for (const [width, height] of [
      [320, 568],
      [667, 375],
      [390, 844],
    ]) {
      await b.setViewportSize({ width, height })
      const reachable = await b.evaluate(() => {
        const target = document.querySelector('#boarding button')
        const r = target.getBoundingClientRect()
        return (
          r.left >= 0 &&
          r.right <= innerWidth &&
          r.top >= 0 &&
          r.bottom <= innerHeight &&
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === target
        )
      })
      assert(reachable, 'Cannot step out on ' + width + 'x' + height)
    }
    await b.waitForSelector('#rose button.W')
    await b.waitForSelector('#pack .has')
    await b.waitForTimeout(350)
    await b.snap('TransporterMobile')
    await b.act('#boarding button')
    await ride(b, 'exit')
    await b.at(330)
    assert.equal(await b.locator('#pack .has').count(), 1)
    console.log(
      'Walked straight off after turning docks. The phone rejoined at the right stop and stepped out',
    )
    await a.command('feed frakkle')
    await ride(a, 'sail')
    await landing(a, 'Docking Hallway')
    await a.snap('TransporterHome')
    await a.act('#boarding button')
    await a.at(346)
    assert.equal(await a.locator('#pack .has').count(), 1)
    assert.equal(a.events.filter((m) => m.t === 'voyage').length, 3)
    console.log('All three navigation tokens reached their original docks')

    // Slow only the client render frames. A 780 ms reduced-motion ride
    // used to take nine full frames even when each cost 300 ms.
    await a.emulateMedia({ reducedMotion: 'reduce' })
    await a.evaluate(() => {
      const original = window.requestAnimationFrame.bind(window)
      let frames = 0
      const panel = document.getElementById('passage')
      window.sampledRide = []
      new MutationObserver(() => {
        window.sampledRide.push({ frames, ms: performance.now() })
      }).observe(panel, { attributes: true, attributeFilter: ['hidden'] })
      window.requestAnimationFrame = (fn) =>
        fn.name === 'frame'
          ? setTimeout(
              () =>
                original((t) => {
                  frames++
                  fn(t)
                }),
              290,
            )
          : original(fn)
    })
    await a.waitForTimeout(440)
    await a.command('board')
    await landing(a, 'Docking Hallway')
    const [start, end] = await a.evaluate(() => window.sampledRide)
    assert(
      end.frames - start.frames >= 2 && end.frames - start.frames <= 5,
      'Travel stalled on a slow device',
    )
    console.log(
      'Reduced-motion boarding on a slow display: ' +
        (end.frames - start.frames) +
        ' frames, ' +
        Math.round(end.ms - start.ms) +
        ' ms',
    )
  },
)
