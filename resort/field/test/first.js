// Walk a clean island with the same controls available to a new guest.
// The other browser loads a pre-pass save. Neither knows a room command.
import assert from 'node:assert/strict'
import { session } from './encounters.js'
import { asides } from '../public/speech.js'
import { concourse } from '../standby.js'

await session(
  (game, add) => {
    const key = add('Archivist', 285, [], 3.2, 1)
    const guest = [...game.people.values()].find((p) => p.key === key)
    delete guest.d.ticket
    return [key]
  },
  async ({ open }) => {
    const touch = process.env.WEBKIT === '1'
    let socket
    const p = await open(1, touch ? 390 : 1320, touch ? 844 : 812, touch, (page) => {
      page.on('websocket', (ws) => {
        socket = ws
      })
    })
    const take = async (k) => {
      await p.waitForSelector('#aside')
      assert.equal(await p.textContent('#aside'), asides[k])
      await p.waitForFunction((clip) => takes.some((t) => t.clip === clip), 'guest0' + k)
      await p.waitForTimeout(265)
      await clear()
      await p.snap('-' + k)
    }
    async function clear() {
      const overlaps = await p.evaluate(() => {
        const names = [
          '#pass',
          '#notice',
          '#transcript span:last-child',
          '#aside',
          '#context',
          '#pack',
          '#rose',
          '#stick',
          '#look',
          'nav',
        ]
        const blocks = names
          .map((n) => [n, document.querySelector(n)])
          .filter(([, x]) => x && x.offsetWidth && getComputedStyle(x).visibility !== 'hidden')
        const errors = []
        for (const [a, x] of blocks) {
          const u = x.getBoundingClientRect()
          if (a === '#pass' && (u.left < 0 || u.right > innerWidth)) errors.push('clipped')
          for (const [b, y] of blocks)
            if (a !== b && (a === '#pass' || a === '#aside')) {
              const v = y.getBoundingClientRect()
              if (
                Math.min(u.right, v.right) - Math.max(u.left, v.left) > 1 &&
                Math.min(u.bottom, v.bottom) - Math.max(u.top, v.top) > 1
              )
                errors.push(a + ' vs ' + b)
            }
        }
        return errors
      })
      assert.deepEqual(overlaps, [])
    }
    const pass = async (goal) => {
      await p.waitForSelector('#pass[data-goal="' + goal + '"]')
      await clear()
    }
    const walk = async (id, refresh = false) => {
      if (refresh) {
        // A passive room refresh in the middle of a press must leave
        // the same button in place and honour the release exactly once.
        const west = p.locator('#rose button.W.paperway')
        const b = await west.boundingBox()
        await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
        await p.mouse.down()
        const el = await west.elementHandle()
        const reply = socket.waitForEvent('framereceived', {
          predicate: ({ payload }) => JSON.parse(payload).t === 'room',
          timeout: 4000,
        })
        await p.evaluate(() => {
          refreshRoom()
        })
        await reply
        await p.evaluate(
          () =>
            new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(finiteModels())))),
        )
        assert(await el.evaluate((e) => e.isConnected))
        await p.mouse.up()
      } else await p.act('#rose button.paperway')
      await p.at(id)
      await p.locator('#interact', { hasText: 'Stop walking' }).waitFor({ state: 'hidden' })
      await p.waitForTimeout(210)
      await clear()
    }
    // The resort has to greet a visitor exactly once and then make
    // way for the existing private thoughts and optional pass.
    await p.waitForSelector('#beam')
    assert.equal(await p.evaluate(() => takes.length), 0)
    assert.equal(await p.isVisible('#pass'), false)
    await p.snap('-holiday')
    await p.act('#beam')
    await p.waitForSelector('#arrivalWords:has-text("resort planet")')
    await p.waitForSelector('#welcome[data-stage=desk]')
    await p.waitForSelector('#welcome[data-stage=board]')
    await p.waitForSelector('#welcome[data-stage=leaf]')
    await p.snap('-leaf')
    assert.match(await p.textContent('#arrivalWords'), /Day 23 of a seven-day holiday/)
    if (touch) {
      const left = await p.evaluate(() => displayAt('book').x)
      await p.act('#turnPage')
      // The caption changes immediately. Check that the 3D camera
      // actually crossed the spine before inspecting the other page.
      await p.waitForFunction((x) => displayAt('book').x < x - innerWidth * 0.56, left)
      await p.waitForTimeout(240)
      await p.snap('-second')
    }
    assert.match(await p.textContent('#arrivalWords'), /alien machines still work/)
    await p.act('#turnPage')
    await p.waitForSelector('#arrivalWords:has-text("my ticket can fly")')
    assert.equal(await p.textContent('#arrivalWords'), asides.wing)
    await p.snap('-wing')
    await pass('gate')
    await p.waitForFunction(() => onStage('Standby'))
    assert.deepEqual(await p.evaluate(() => takes.map((t) => t.clip)), ['welcome', 'guest0wing'])
    assert.equal(await p.isVisible('#welcome'), false)
    console.log('Private resort welcome, guestbook and return ticket passed')
    await walk(286, true)
    await pass('seek')
    await walk(291)
    await walk(290)
    await pass('take')
    await p.waitForSelector('#tags .paperway')
    await p.snap('-corridor')
    await p.act('#tags .paperway')
    await p.act('[data-op=cmd][data-arg^=take]')
    await pass('button')
    await take('button')
    await p.act('#stub')
    await p.act('[data-arg=press]')
    await pass('match')
    await walk(289)
    await walk(285)
    await pass('take')
    const witness = await open(0, 390, 844, true)
    assert.equal(await witness.isVisible('#pass'), false)
    await p.act('#stub')
    await p.act('[data-op=cmd][data-arg^=take]')
    await pass('fit')
    await take('fit')
    assert.equal(await p.locator('#pack button.paperway').count(), 2)
    await p.act('#stub')
    await p.act('[data-op=combine]')
    await p.act('[data-op=join][data-arg="1"]')
    await pass('think')
    assert(!(await p.locator('#aside:visible', { hasText: asides.fit }).count()))
    await take('think')
    await p.act('#stub')
    await p.act('[data-arg=think]')
    await p.waitForSelector('#thoughtDone')
    const line = await p.textContent('#thoughtText')
    assert.match(line, /jet-black tower/)
    await p.waitForTimeout(1230)
    assert.equal(await p.isVisible('#aside'), false)
    await p.act('#thoughtDone')
    await pass('file')
    await take('memory')
    await p.act('#stub')
    await p.waitForSelector('.postmark')
    await p.waitForTimeout(375)
    await p.snap('-journal')
    const n = p.events.length
    await p.act('[data-op=replay][data-arg=tower]')
    await p.waitForSelector('body.vision #thoughtText')
    await p.waitForTimeout(1750)
    await p.snap('-review')
    assert.equal(await p.textContent('#thoughtText'), line)
    assert(!p.events.slice(n).some((m) => m.what === 'think'))
    await p.act('#thoughtDone')
    await p.waitForSelector('#pass', { state: 'hidden' })
    assert(!witness.events.some((r) => r.text === line))
    assert.equal(await witness.isVisible('#pass'), false)
    assert.equal(await witness.evaluate(() => takes.some((t) => t.clip.startsWith('guest'))), false)
    await p.act('#journal')
    await p.act('.postmark')
    await p.waitForTimeout(375)
    await p.snap('-counter')
    await p.act('[data-op=guide][data-arg=chart]')
    await pass('chart')
    await walk(292)
    await walk(294)
    await p.act('#stub')
    await p.waitForSelector('.inscription')
    await p.act('#close')
    await pass('file')
    await take('here')
    assert.deepEqual(
      await p.evaluate(() => takes.map((t) => t.clip).filter((c) => c.startsWith('guest'))),
      ['wing', 'button', 'fit', 'think', 'memory', 'here'].map((k) => 'guest0' + k),
    )
    await p.act('#stub')
    await p.act('.postmark')
    assert.equal(await p.locator('.paper .seal').count(), 2)
    await p.close()
    console.log('Six private thoughts, real assembly, replay, city survey and stamps passed')
    await witness.act('#help')
    await witness.waitForSelector('[data-op=guide][data-arg=parts]')
    await witness.selectOption('#guestVoice', '1')
    await witness.act('#guestSample')
    await witness.waitForFunction(() => takes.some((t) => t.clip === 'guest1wing'))
    await witness.selectOption('#guestVoice', 'quiet')
    await witness.act('[data-op=guide][data-arg=parts]')
    await witness.waitForSelector('#pass')
    await witness.waitForFunction(() => onStage('Standby'))
    await witness.act('#fold')
    await witness.waitForSelector('#pass', { state: 'hidden' })
    await witness.waitForFunction(() => !onStage('Standby'))
    await witness.reload()
    await witness.waitForSelector('#cover', { state: 'hidden' })
    await witness.act('#help')
    assert.equal(await witness.inputValue('#guestVoice'), 'quiet')
    assert(await witness.isDisabled('#guestSample'))
    await witness.act('#close')
    assert.equal(await witness.isVisible('#pass'), false)
    console.log('Returning guest, deep voice, opt-in, stow and remembered captions passed')
  },
)

// A late arrival gets a real spoken clue even when every city part is
// in someone else's pack. The next search ends at the jungle edge.
await session(
  (game) => {
    for (const key of Object.keys(game.world.floor)) if (concourse(+key)) game.world.floor[key] = []
    return []
  },
  async ({ open }) => {
    const p = await open(0, 390, 844, true)
    const follow = async (goal, route) => {
      for (const id of route) {
        await p.waitForSelector('#pass[data-goal="' + goal + '"]')
        await p.act('#rose .paperway')
        await p.at(id)
        await p.locator('#interact', { hasText: 'Stop walking' }).waitFor({ state: 'hidden' })
      }
    }
    await p.act('#skipWelcome')
    await p.waitForSelector('#pass')
    assert.deepEqual(await p.evaluate(() => takes.map((t) => t.clip)), [])
    await follow('voices', [286, 296, 297, 298, 300, 301, 303])
    await p.act('#stub')
    await p.waitForSelector('.verse')
    await p.waitForFunction(() => takes.some((t) => t.clip.startsWith('echo')))
    await p.act('#close')
    await p.waitForSelector('#pass[data-goal=file]')
    await p.act('#stub')
    await p.act('.postmark')
    await p.act('[data-op=guide][data-arg=parts]')
    await p.waitForSelector('#pass[data-goal=edge]')
    await follow('edge', [302, 300, 287])
    await p.waitForSelector('#pass[data-goal=scout]')
    await p.act('#stub')
    await p.waitForSelector('#panel:has-text("waits at the gate")')
    await p.waitForTimeout(375)
    assert(await p.locator('#panel').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
    await p.snap('-scout')
    await p.act('[data-op=cmd][data-arg=N]')
    await p.at(2)
    await p.waitForSelector('#pass', { state: 'hidden' })
    assert.equal(await p.evaluate(() => onStage('Standby')), false)
    console.log('Late arrival, private chorus, depleted city and jungle boundary passed')
  },
)
