// Two independent sessions on a disposable island. Only the server can
// grant a clue. Replay must never result in a second server operation.
import assert from 'node:assert/strict'
import { session } from './encounters.js'
import { scenes } from '../catalog.js'

async function checkLabels(page) {
  const collisions = await page.evaluate(() => {
    const labels = [...document.querySelectorAll('.slot-loss')]
    if (!labels.length) return true
    const controls = [...document.querySelectorAll('#interact, #stick, #rose, #radio, #pack')]
    return labels.some((el, i) => {
      if (el.querySelector('b').textContent !== el.dataset.slot) return true
      const r = el.getBoundingClientRect()
      return (
        r.left < 0 ||
        r.right > innerWidth ||
        r.top < 0 ||
        r.bottom > innerHeight ||
        [...labels.slice(i + 1), ...controls].some((other) => {
          const b = other.getBoundingClientRect()
          return (
            b.width > 0 &&
            b.height > 0 &&
            b.right > r.left &&
            b.bottom > r.top &&
            b.left < r.right &&
            b.top < r.bottom
          )
        })
      )
    })
  })
  assert(!collisions, 'A loss label covered another label or a game control')
}

await session(
  (game, add) => {
    const keys = [
      add('Fern', 108, [], 0, 4.5),
      add('Birch', 108, [], -2, 4.5),
      add('Pine', 77, [], 0, 4.5),
      add('Spruce', 336, [0, 2, 1, 3], 0, 4.5),
      add('Mist', 337, [3, 49, 62, 4, 5, 0], 0, 4.5),
      add('Rain', 338, [], -2, 4.5),
      ...[193, 303, 104].flatMap((room, i) => [
        add('Lyric ' + i, room, [], 0, 4.5),
        add('Listener ' + i, room, [], -2, 4.5),
      ]),
    ]
    game.named('Mist').d.timers = { 49: 1, 62: 1 }
    return keys
  },
  async ({ open }) => {
    const a = await open(0, 390, 844, true)
    const b = await open(1, 1120, 760)
    await a.wake()
    await b.wake()
    await a.site()
    await a.act('[data-arg="drink"]')
    await a.waitForFunction(() => onStage('Vision'))
    const sip = a.events.find((m) => m.what === 'drink')
    const key = 1351 + ['particles', 'galaxies', 'dancers', 'stars'].indexOf(sip.vision)
    assert(key >= 1351)
    const passage = await a.textContent('#thoughtText')
    assert(passage.includes(scenes[460]) && passage.includes(scenes[key]))
    assert(!b.events.some((m) => m.vision || m.text === scenes[key]))
    assert.equal(b.events.filter((m) => m.what === 'drink').length, 1)
    await a.waitForTimeout(2140)
    await a.snap('Freenish')
    await a.setViewportSize({ width: 320, height: 568 })
    await a.waitForSelector('#thoughtCard.more-text')
    await a.locator('#thoughtText').evaluate((el) => {
      el.scrollTop = el.scrollHeight
    })
    await a.waitForSelector('#thoughtCard:not(.more-text)')
    await a.snap('FreenishSmall')
    await a.setViewportSize({ width: 390, height: 844 })
    await a.act('#thoughtDone')
    await a.act('#journal')
    await a.act('#notes [data-op=replay]')
    await a.waitForFunction(() => onStage('Vision'))
    assert.equal(a.events.filter((m) => m.what === 'drink').length, 1)
    await a.keyboard.press('Escape')
    await a.command('drink')
    await a.waitForSelector('#transcript')
    await a
      .locator('#transcript')
      .getByText(/last bubbles/)
      .waitFor()
    assert.equal(await a.locator('dialog[open]').count(), 0)
    await a.close()
    await b.close()

    const port = await open(2, 1280, 800)
    await port.wake()
    await port.site()
    await port.waitForFunction(() => onStage('Five arms'))
    assert.equal(await port.textContent('#thoughtText'), scenes[465])
    await port.waitForTimeout(990)
    await port.snap('Landing')
    await port.waitForFunction(() => onStage('Inscribed wall'))
    await port.waitForTimeout(2110)
    await port.snap('Port')
    await port.act('#thoughtReplay')
    await port.waitForFunction(() => !onStage('Inscribed wall'))
    await port.emulateMedia({ reducedMotion: 'reduce' })
    await port.act('#thoughtReplay')
    await port.waitForFunction(() => onStage('Five arms') && onStage('Inscribed wall'))
    await port.snap('Still')
    await port.setViewportSize({ width: 390, height: 844 })
    await port.waitForTimeout(320)
    await port.snap('StillMobile')
    await port.keyboard.press('Escape')
    await port.waitForFunction(() => !onStage('Vision'))
    assert.equal(port.events.filter((m) => m.what === 'stand').length, 1)
    await port.close()

    const pack = await open(3, 1120, 760)
    await pack.wake()
    for (const [dir, effect, slot] of [
      ['east', 'steam', 2],
      ['north', 'beam', 3],
    ]) {
      await pack.command(dir)
      await pack.waitForSelector('.slot-loss[data-slot="' + slot + '"]')
      await pack.waitForFunction((e) => onStage('Loss · ' + e), effect)
      await pack.waitForTimeout(778)
      await pack.snap(effect)
      await checkLabels(pack)
      await pack.waitForSelector('.slot-loss', { state: 'detached' })
    }
    assert.equal(await pack.locator('#pack .has').count(), 2)
    await pack.close()
    console.log('Private drink, local replay, dry retry, port and detector losses passed')

    const mist = await open(4, 390, 844, true),
      rain = await open(5, 1120, 760)
    await mist.wake()
    await rain.wake()
    await mist.act('#view')
    await rain.evaluate(() => delayArrival(338, 'Mist'))
    await mist.command('north')
    await Promise.all([
      mist.waitForFunction(() => ['cloak', 'wongum', 'beam'].every((c) => onStage('Loss · ' + c))),
      rain.waitForFunction(() => window.heldRoster > 0 && onStage('Loss · beam')),
    ])
    assert.deepEqual(
      await mist
        .locator('.slot-loss')
        .evaluateAll((els) => els.map((e) => [e.dataset.effect, e.dataset.slot])),
      [
        ['wongum', '1'],
        ['cloak', '3'],
        ['beam', '5'],
      ],
    )
    assert.equal(await rain.locator('.slot-loss').count(), 0)
    const witness = rain.events.filter((m) => m.what === 'loss')
    assert.deepEqual(
      witness.map((m) => m.cause),
      ['beam'],
    )
    assert(!('k' in witness[0] || 'slot' in witness[0]))
    await mist.waitForTimeout(525)
    await mist.snap('Collision')
    await checkLabels(mist)
    await mist.setViewportSize({ width: 320, height: 568 })
    await mist.waitForTimeout(120)
    await mist.snap('Narrow')
    await checkLabels(mist)
    await mist.close()
    await rain.close()
    console.log('Concurrent pack losses keep three original slots, private from witnesses')

    for (const [index, place, clip] of [
      [6, 'Orb', 'oracle'],
      [8, 'Hall', 'echo'],
      [10, 'Stone', 'stone1'],
    ]) {
      const owner = await open(index, 390, 844, true)
      const viewer = await open(index + 1, 1120, 760)
      await owner.wake()
      await viewer.wake()
      await owner.site()
      if (place === 'Stone') await owner.act('[data-arg=hum]')
      await owner.waitForFunction((prefix) => takes.some((t) => t.clip.startsWith(prefix)), clip, {
        timeout: 24000,
      })
      await owner.waitForSelector(place === 'Hall' ? '.verse' : '.verse em.sounding')
      const recording = await owner.getAttribute('.verse', 'data-verse')
      assert(recording.startsWith(clip))
      assert.deepEqual(await owner.evaluate(() => takes.map((t) => t.clip)), [recording])
      if (place === 'Stone') {
        await viewer.waitForFunction(() => onStage('Stone voice') && takes.length === 1)
        assert.deepEqual(await viewer.evaluate(() => takes.map((t) => t.clip)), [recording])
        assert.equal(await viewer.locator('#transcript .recited').count(), 1)
      } else {
        assert.equal(await viewer.evaluate(() => takes.length), 0)
        assert(!viewer.events.some((e) => e.voice))
        if (place === 'Orb') {
          await owner.waitForFunction(() => onStage('Orb flames'))
          assert(!(await viewer.evaluate(() => onStage('Orb flames'))))
        }
      }
      await owner.waitForTimeout(930)
      await owner.snap(place)
      if (place !== 'Hall') await viewer.snap(place + 'Witness')
      if (place === 'Hall') {
        await owner.act('[data-arg=listen]')
        await owner.waitForFunction(() => takes.length === 2 && takes[0].ended)
        assert.notEqual(await owner.getAttribute('.verse', 'data-verse'), recording)
      } else {
        await owner.act('[data-op=replay]')
        await owner.waitForFunction(() => takes.length === 2 && takes[0].ended)
        await owner.waitForSelector('.verse em.sounding')
        await owner.evaluate(() => {
          window.oldHeading = document.querySelector('#panelTitle')
          refreshRoom()
        })
        await owner.waitForFunction(() => !oldHeading.isConnected)
        assert.equal(await owner.locator('.verse em.sounding').count(), 1)
        await owner.act('[data-playing=true]')
        await owner.waitForFunction(() => takes[1].ended)
      }
      assert.equal(owner.events.filter((e) => e.t === 'fx' && e.voice).length, place === 'Hall' ? 2 : 1)
      await owner.act('#close')
      await owner.act('#audio')
      await owner.act('#journal')
      await owner.act('#notes [data-op=replay][data-arg="' + recording + '"]')
      await owner.locator('#notes button', { hasText: 'Sound off' }).waitFor()
      assert.equal(await owner.evaluate(() => takes.length), 2)
      assert.equal(await viewer.evaluate(() => takes.length), place === 'Stone' ? 1 : 0)
      await owner.close()
      await viewer.close()
      console.log(place + ' delivered its recorded clue to the intended listeners. Replay and mute passed.')
    }
  },
)
