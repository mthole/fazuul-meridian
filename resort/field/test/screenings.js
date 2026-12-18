// Pair the projectionist and an audience member in a real timed show.
// Then scrub a local copy of all twelve shots for visual regression captures.
import assert from 'node:assert/strict'
import { session } from './encounters.js'
import { film } from '../descriptions.js'
const frames = [835, 836, 837, 838, 840, 841, 842, 843, 845, 846, 847, 848]
const seconds = [5.8, 11.68, 13.93, 13.11, 3.02, 7.61, 8.98, 12.21, 9.38, 2.84, 1.01, 8.37]
await session(
  (game, add) => [add('Audience', 332, [], 0, 4.27), add('Booth', 333, [18], 0, 3.61)],
  async ({ open }) => {
    const hall = await open(0, 1280, 800)
    const booth = await open(1, 920, 680)
    await hall.wake()
    await booth.wake()
    await booth.command('feed #1')
    await hall.waitForFunction(() => onStage('movie-iris'))
    await booth.waitForFunction(() => onStage('moment-projector'))
    await hall.waitForFunction(
      () => takes.some((t) => t.clip === 'reel835') && !document.querySelector('#broadcast').hidden,
    )
    await hall.snap('Factory')
    await hall.evaluate(() => refreshRoom())
    await hall.waitForTimeout(570)
    assert.equal(await hall.evaluate(() => takes.filter((t) => t.clip === 'reel835').length), 1)
    assert(!(await booth.evaluate(() => takes.some((t) => t.clip.startsWith('reel')))))
    assert(!booth.events.some((m) => m.text?.includes('GREEB')))
    await hall.act('#audio')
    assert.equal(await hall.getAttribute('#audio', 'aria-pressed'), 'false')
    await hall.waitForTimeout(680)
    await hall.act('#audio')
    await hall.waitForFunction(() => takes.some((t) => t.clip === 'reel835' && t.offset > 1))
    // Web Audio may defer ended events while the context is suspended.
    await hall.waitForFunction(() => takes.some((t) => t.clip === 'reel835' && t.ended))
    await booth.close()
    const position = await hall.evaluate(() => takes.filter((t) => t.clip === 'reel835').at(-1).offset)
    console.log('Projection booth, iris, voice, subtitle, no resync replay, unmute at', position.toFixed(2))
    await hall.act('#audio')
    const memory = await hall.evaluate(() => resources())
    for (const [i, frame] of frames.entries()) {
      const elapsed = seconds[i] * 1000
      const take = film({ show: { i: Math.floor(i / 4), step: 1 + (i % 4) } })
      assert.equal(take.frame, frame)
      await hall.evaluate((t) => window.sampleShot(t), { ...take, elapsed })
      await hall.waitForFunction((n) => onStage('movie-' + n), frame)
      await hall.waitForTimeout(141)
      await hall.snap('Shot' + frame)
      if (i === 0 || frame === 842 || frame === 848) {
        await hall.setViewportSize({ width: 390, height: 844 })
        await hall.waitForTimeout(134)
        await hall.snap('Portrait' + frame)
        const rect = await hall.locator('#broadcast').boundingBox()
        assert(!rect || (rect.x >= 0 && rect.x + rect.width <= 391 && rect.y + rect.height < 710))
        await hall.setViewportSize({ width: 1280, height: 800 })
      }
    }
    await hall.evaluate(() => sampleShot(null))
    await hall.waitForFunction(() => !onStage('moment-movie'))
    const end = await hall.evaluate(() => resources())
    assert(end.textures <= memory.textures + 3, JSON.stringify({ memory, end }))
    console.log('All 12 shots, desktop and portrait framings, released movie resources', memory, end)
  },
)
