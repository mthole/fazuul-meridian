import { session } from './encounters.js'
import assert from 'node:assert/strict'
await session(
  (game, add) => {
    game.world.floor[285] = [0, 1, 2, 3, 4, 0]
    return [add('Scout', 285, [25, 24, 33, 45, 11, 39], 0, 2), add('Echo', 285, [0, 1], -1, 5.1, 1)]
  },
  async ({ open, url }) => {
    const a = await open(0, 2016, 900),
      b = await open(1, 390, 844, true)
    for (const p of [a, b]) await p.wake()
    const near = async (id) => {
      const box = await a.locator('dialog').boundingBox()
      const center = 2016 * 0.5
      assert(Math.abs(box.x + box.width / 2 - center) < 240, id + ' out of reach')
      assert(box.x + box.width <= center + 410 && box.y + box.height <= 849, id)
    }
    const inspect = async (i) => {
      await a.act('#look')
      await a.act('[data-op=floor][data-arg="' + i + '"]')
      await a.waitForFunction((i) => stands()[i].show === false, i)
      assert.deepEqual(
        await a.evaluate(() =>
          stands()
            .filter((o) => o.k === 0 && o.show)
            .map((o) => o.index),
        ),
        [5 - i],
      )
    }
    await inspect(0)
    await a.waitForSelector('#viewer:not(.presenting)')
    assert(!(await a.evaluate(() => stands()[0].show)))
    await a.act('#close')
    await a.waitForFunction(() => stands().every((x) => x.show))
    await inspect(5)
    await a.act('#close')
    await a.waitForFunction(() => stands().every((x) => x.show))
    await a.act('#pack button:first-child')
    await near('item')
    await a.act('[data-op=combine]')
    await near('combine')
    await a.snap('Pairing')
    await a.act('#close')
    console.log('Ground copies, early close, desktop item and combine reach passed')
    const use = async (i, verb) => {
      await a.act('#pack button:nth-child(' + i + ')')
      await a.act('.primary-actions [data-arg="' + verb + '"]')
    }
    await use(1, 'kick')
    const joke = async (p) => {
      await p.waitForFunction(() => lines.some((l) => l.text.includes('will,')))
      assert(
        !(await p
          .locator('#transcript')
          .textContent()
          .then((s) => s.includes('inheritance'))),
      )
      await p.waitForFunction(() => lines.some((l) => l.text.includes('inheritance tax')))
      const { voices, parts } = await p.evaluate(() => ({ voices: takes, parts: lines }))
      assert.equal(voices.length, 1)
      assert.equal(voices[0].clip, 'ruckus')
      assert(voices[0].duration > 2.8 && voices[0].duration < 3.8)
      assert(voices[0].delay > 0.5)
      assert(parts[1].t - parts[0].t > 780)
      assert.equal(await p.locator('#tags .subtitle').count(), 1)
      assert(await p.locator('#tags .subtitle').isVisible())
      assert.equal(
        await p.evaluate(() => {
          const b = document.querySelector('#tags .subtitle').getBoundingClientRect()
          return b.top >= 0 && b.left >= 0 && b.right <= innerWidth
        }),
        true,
      )
    }
    await Promise.all([joke(a), joke(b)])
    await Promise.all([a.snap('Joke'), b.snap('Audience')])
    await a.waitForFunction(() => takes[0].ended)
    await a.waitForSelector('.subtitle', { state: 'detached' })
    await b.waitForSelector('.subtitle', { state: 'detached' })
    await use(2, 'press')
    await a.locator('.subtitle', { hasText: 'Help!' }).waitFor()
    assert(!(await b.locator('.subtitle').count()))
    assert.equal(await b.evaluate(() => takes.length), 1)
    assert.deepEqual(await a.evaluate(() => takes.map((t) => t.clip)), ['ruckus', 'rommus'])
    console.log('Two guests heard one Ruckus each, then only the wearer heard the Rommus')
    await a.act('#audio')
    await a.emulateMedia({ reducedMotion: 'reduce' })
    await a.act('#view')
    await use(1, 'kick')
    await a.locator('.subtitle', { hasText: 'inheritance tax' }).waitFor()
    assert.equal(await a.evaluate(() => takes.length), 2)
    assert.equal(await b.evaluate(() => takes.length), 2)
    await a.command('wave')
    for (const p of [a, b]) await p.waitForSelector('.subtitle', { state: 'detached' })
    await use(3, 'kick')
    await a.waitForSelector('#pack .has:nth-child(6)', { state: 'detached' })
    await a.waitForTimeout(1933)
    assert.equal(a.events.filter((m) => m.outcome?.name === 'cacapoo').length, 1)
    assert.equal(b.events.filter((m) => m.outcome?.name === 'cacapoo').length, 1)
    assert.equal(await a.locator('#pack button.has').count(), 5)
    await a.act('#audio')
    await use(5, 'press')
    await a.waitForFunction(() => takes.at(-1)?.clip === 'kwish')
    await a.locator('.subtitle').waitFor()
    const kwish = a.events.find((m) => m.outcome?.clip === 'kwish').outcome
    assert.equal(kwish.lines.length, 4)
    await a.waitForFunction((last) => lines.some((l) => l.text.includes(last)), kwish.lines.at(-1)[1], {
      timeout: 22500,
    })
    assert(!(await b.locator('.subtitle').count()))
    assert(!b.events.some((m) => m.outcome?.clip === 'kwish'))
    assert.deepEqual(await b.evaluate(() => takes.map((t) => t.clip)), ['ruckus', 'ruckus'])
    console.log('All four Kwish lines reached only their owner')
    assert((await fetch(url + '/voice/not-a-device.mp3')).status === 404)
    assert((await fetch(url + '/voices/ruckus.mp3')).status === 404)
    console.log('Muted captions, private voice, interruption, reduced motion and consumed shapes passed')
  },
)
