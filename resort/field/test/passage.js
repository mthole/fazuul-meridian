import { session } from './encounters.js'
import assert from 'node:assert/strict'
await session(
  (game, add) => {
    return [
      add('Guest', 346, [9, 61, 116], 0, 2),
      add('Friend', 346, [61, 64], -2, 4, 2),
      add('Signal', 330, [4], 0, 4, 1),
    ]
  },
  async ({ open }) => {
    const a = await open(0, 1160, 755),
      b = await open(1, 390, 844, true),
      c = await open(2, 750, 520)
    for (const p of [a, b, c]) await p.wake()
    const checkDock = async (p, name, direction) => {
      await p.waitForSelector('#boarding.docked button')
      assert.equal(await p.innerText('#boarding b'), name)
      assert((await p.innerText('#boarding small')).toLowerCase().includes(direction + ' exit'))
      assert.equal(await p.innerText('#boarding button'), 'Step out')
    }
    const trip = async (p, what) =>
      p.waitForSelector('#passage[data-trip=' + what + ']:not([hidden])', { timeout: 30000 })
    const crew = [a, b]
    await a.snap('Dock')
    await a.evaluate(() => window.delayArrival())
    await a.keyboard.down('w')
    await trip(a, 'board')
    await a.keyboard.up('w')
    assert.equal(await a.locator('#title').textContent(), 'Docking Hallway')
    await a.waitForTimeout(2480)
    assert(await a.isVisible('#passage'))
    assert.equal(await a.locator('#title').textContent(), 'Docking Hallway')
    assert((await a.evaluate(() => window.deliverArrival())) > 1)
    await a.at(351)
    assert(b.events.some((m) => m.trip === 'board' && m.what === 'depart'))
    assert(!b.events.some((m) => m.trip === 'board' && m.destination))
    await b.site()
    await b.act('[data-arg=board]')
    await trip(b, 'board')
    await b.act('#passage button')
    await b.at(351)
    for (const p of crew) await checkDock(p, 'Docking Hallway', 'south')
    assert(!(await b.evaluate(() => document.body.classList.contains('inTransit'))))
    console.log('Walk aboard, witness, tap aboard and skip passed')
    await a.act('#pack button:first-child')
    await a.act('[data-arg="feed #1"]')
    await Promise.all(crew.map((p) => trip(p, 'sail')))
    await a.waitForTimeout(1475)
    await Promise.all([a.snap('Sailing'), b.snap('Riding')])
    for (const p of crew) {
      await p.at(351)
      await p.waitForSelector('#rose button.E')
      await checkDock(p, 'Hexagonal Slot Corridor', 'east')
      assert.equal(p.events.filter((m) => m.t === 'voyage').length, 1)
    }
    assert(!(await c.isVisible('#passage')))
    await b.command('think #2')
    await b.waitForSelector('#thoughtText')
    const bookmark = await b.evaluate(() => {
      const node = document.querySelector('#thoughtText')
      node.scrollTop = 98
      return [node.textContent, node.scrollTop]
    })
    await c.command('feed #1')
    await Promise.all(crew.map((p) => trip(p, 'sail')))
    for (const p of crew) {
      await p.at(351)
      await p.waitForSelector('#rose button.W', { state: 'attached' })
      assert.equal(p.events.filter((m) => m.t === 'voyage').length, 2)
    }
    await b.waitForSelector('#thoughtText')
    assert.deepEqual(
      await b.evaluate(() => [
        document.querySelector('#thoughtText').textContent,
        document.querySelector('#thoughtText').scrollTop,
      ]),
      bookmark,
    )
    await b.act('#thoughtDone')
    assert(!(await c.isVisible('#passage')))
    console.log('All passengers stayed together through a token and an external recall')
    for (const p of crew) await checkDock(p, 'Transporter Lobby', 'west')
    await Promise.all([a.act('#rose button.W'), b.act('#boarding button')])
    await Promise.all(crew.map((p) => trip(p, 'exit')))
    await Promise.all(crew.map((p) => p.at(330)))
    for (const p of crew) assert(!(await p.isVisible('#boarding')))
    await c.close()
    for (const p of crew) await p.command('teleport 293')
    await Promise.all(crew.map((p) => p.at(293)))
    await a.site()
    await a.act('[data-arg="lift lower"]')
    await b.waitForSelector('#liftAction')
    assert.match(await a.innerText('#boarding b'), /arriving/)
    assert.equal((await a.evaluate(() => inspectLift())).riding, false)
    await b.act('#boarding button')
    await a.locator('#boarding small', { hasText: '2 aboard' }).waitFor()
    await b.act('#boarding button')
    await a.locator('#boarding small', { hasText: '1 aboard' }).waitFor()
    await b.locator('#liftAction', { hasText: 'Walk in' }).waitFor()
    await b.act('#boarding button')
    await a.locator('#boarding small', { hasText: '2 aboard' }).waitFor()
    const status = () =>
      a.evaluate(() => parseInt(document.querySelector('#boarding b').textContent.split('·')[1]))
    const initial = await status()
    await b.snap('Countdown')
    await a.waitForTimeout(2360)
    assert(initial > (await status()))
    await a.act('#liftGo')
    await a.waitForSelector('#boarding[data-phase=closing]')
    await Promise.all(crew.map((p) => trip(p, 'lift')))
    await a.waitForTimeout(1030)
    await Promise.all([a.snap('Carriage'), b.snap('Cabin')])
    const percent = await b.evaluate(() => document.querySelector('#passage progress').value)
    assert(percent > 0 && percent < 100)
    await b.act('#passage button')
    assert(await b.isHidden('#passage'))
    for (const p of crew) {
      await p.at(335)
      const departures = p.events.filter((m) => m.what === 'depart' && m.trip === 'lift' && m.destination)
      assert.equal(departures.length, 1)
      assert.equal(departures[0].crew.length, 1)
      await p.waitForSelector('#boarding', { state: 'hidden' })
      assert(!/leaves|arrives/.test(await p.locator('#transcript').textContent()))
    }
    await b.snap('Landing')
    console.log('Shared lift, countdown, step out, rejoin and both riders at the lower deck passed')
    await a.act('#view')
    await a.command('teleport 301')
    await a.at(301)
    await a.command('aim #2 up')
    await trip(a, 'shaft')
    await a.waitForTimeout(1090)
    await a.snap('ShaftRide')
    await a.at(316)
    await a.emulateMedia({ reducedMotion: 'reduce' })
    await a.command('down')
    await trip(a, 'shaft')
    const now = Date.now()
    await a.at(301)
    assert(Date.now() - now < 2550)
    await a.emulateMedia({ reducedMotion: 'no-preference' })
    await a.command('return to port')
    await trip(a, 'beacon')
    await a.keyboard.press('Escape')
    await a.at(1)
    await a.reload()
    await a.at(1)
    await a.waitForSelector('#cover', { state: 'hidden' })
    console.log('First person, shaft lift both ways, reduced motion, Escape and reconnect passed')
  },
)
