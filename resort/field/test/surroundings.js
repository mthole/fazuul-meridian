import { session } from './encounters.js'
import assert from 'node:assert/strict'

// Observe the actual Web Audio calls. Only this throwaway browser sees
// these hooks. Raw WebSocket packets are separately recorded in session.
async function listen(page) {
  await page.route('**/foley.js', async (route) => {
    const response = await route.fetch()
    const text = await response.text()
    const probe = `
      window.scores??=[]
      window.scores.push({cue:m.cue||v,pan,end,pans:m.pans,cutoff,gain,carpet:m.carpet})
    `
    const hook = 'const v = m.what'
    assert(text.includes(hook))
    await route.fulfill({ response, body: text.replace(hook, hook + '\n' + probe) })
  })
  await page.route('**/sound.js', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body: (await response.text()) + '\nwindow.pipesLive=()=>!!chamber?.active;window.volumeTest=tune\n',
    })
  })
}
const cases = [
  [1, 'arrivalStatic', 294],
  [6, 'pollen'],
  [19, 'pollen'],
  [12, 'canopy'],
  [25, 'canopy'],
  [64, 'chill', 781],
  [137, 'undertow'],
  [284, 'sheltered'],
  [289, 'lagoon', 1493],
  [293, 'rumble'],
  [299, 'ozone'],
  [305, 'solvent', 1673],
  [310, 'singe', 135],
  [311, 'singe', 164],
  [312, 'singe', 183],
  [313, 'golden', 1021],
  [314, 'choral', 745],
  [315, 'starcall', 869],
  [317, 'channels'],
  [325, 'glimmer', 1101],
  [328, 'refraction', 2017],
  [329, 'spectrum', 1137],
  [332, 'incense', 2138],
  [347, 'ceiling', 2074],
  [350, null],
  [351, 'shell', 1155],
]
await session(
  (g, add) => {
    const other = add('Witness', 350, [], -6.34, -2.74, 4)
    const keys = cases.map(([id]) => {
      if (id === 1) return null
      const key = add('Guest' + id, id, [], 0, id === 332 ? 5.73 : 2.34)
      const p = [...g.people.values()].at(-1)
      if ([19, 25, 325].includes(id)) p.d.angle = Math.PI
      return key
    })
    return [other, ...keys]
  },
  async ({ open }) => {
    for (const [i, [id, cue, wait = 498]] of cases.entries()) {
      const mobile = [19, 25, 289, 305, 311, 328, 347].includes(id)
      const p = await open(i + 1, mobile ? 390 : 1160, mobile ? 844 : 720, mobile, listen)
      await p.wake()
      if (id === 311 || id === 19) await p.emulateMedia({ reducedMotion: 'reduce' })
      if (id === 312 || id === 289) await p.act('#view')
      if (id === 311) await p.evaluate(() => volumeTest(0, 'effects'))
      if (id === 314) await p.evaluate(() => volumeTest(0, 'effects'))
      if (cue) await p.waitForFunction((name) => onStage('moment-' + name), cue)
      await p.waitForTimeout(wait)
      assert(await p.evaluate(() => finiteModels()))
      await p.snap('Air' + id)
      if (id === 1) {
        assert.equal(p.events.filter((m) => m.cue === cue).length, 1)
        await p.evaluate(() => refreshRoom())
        await p.waitForTimeout(218)
        assert.equal(p.events.filter((m) => m.cue === cue).length, 1)
      }
      if ([137, 284].includes(id))
        assert(!(await p.evaluate(() => window.scores?.some((m) => m.cue === 'rain'))))
      if (id === 12 || id === 25) {
        await p.waitForFunction(() => window.scores?.some((m) => m.cue === 'canopy'), null, {
          timeout: 15400,
        })
        const s = await p.evaluate(() => scores.find((m) => m.cue === 'canopy'))
        assert(s.pans[0] > 0.61 && Math.abs(s.pans[1]) < 0.21, JSON.stringify(s))
      }
      if (id === 314) {
        await p.waitForFunction(() => pipesLive())
        await p.evaluate(() => volumeTest(0))
        assert(!(await p.evaluate(() => pipesLive())))
        await p.evaluate(() => volumeTest(0.7, 'effects'))
        await p.keyboard.down('w')
        await p.waitForFunction(() => onStage('moment-tufts'))
        await p.keyboard.up('w')
        await p.snap('Tufts')
        assert(await p.evaluate(() => scores.some((m) => m.cue === 'walk' && m.carpet)))
        await p.waitForFunction(() => !onStage('moment-tufts'))
        await p.waitForFunction(() => onStage('moment-choral'))
        assert(!(await p.evaluate(() => pipesLive())))
      }
      if (id === 350) {
        const b = await open(0, 780, 560)
        await p.waitForFunction(() => cast().length === 2)
        await b.keyboard.down('w')
        await p.waitForFunction(() => window.scores?.some((m) => m.cue === 'walk' && m.cutoff < 5400))
        await b.keyboard.up('w')
        await b.close()
        await p.waitForFunction(() => cast().length === 1 && onStage('departing-suit'))
        await p.snap('Dissolve')
        await p.waitForFunction(() => !onStage('departing-suit'))
        assert.equal(p.events.filter((m) => m.cue === 'disconnect').length, 1)
      }
      assert(await p.evaluate(() => finiteModels()))
      await p.close()
      console.log(id, cue || 'mist')
    }
    console.log(
      'All 26 atmospheric settings, music and effects, footsteps, white mist and visible departures passed.',
    )
  },
)
