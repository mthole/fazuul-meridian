import { session } from './encounters.js'
import assert from 'node:assert/strict'
import { rooms, inscription } from '../catalog.js'
import { recorded } from '../descriptions.js'
import { exhibits } from '../public/fixtures.js'

const stones = rooms.filter((r) => r.stone !== undefined).map((r) => r.id)
const targets = [7, 24, 86, 152, 172, 202, 262, 294, 319, ...stones, ...exhibits]
assert.equal(new Set(targets).size, 26)
await session(
  (g, add) => {
    const watch = add('Other', 214, [], 2.6, 2.04)
    const keys = targets.map((id) => {
      const key = add('Observer' + id, id, [], 0, 2.4)
      const p = [...g.people.values()].at(-1)
      if (id === 24) p.d.angle = Math.PI
      if (id === 202) p.d.angle = -0.51
      return key
    })
    return [watch, ...keys]
  },
  async ({ open }) => {
    for (const [i, id] of targets.entries()) {
      const mobile = [24, 202, 294, 315, 337, 48].includes(id)
      const b = id === 214 && (await open(0, 900, 672))
      const p = await open(i + 1, mobile ? 390 : 1160, mobile ? 844 : 720, mobile)
      if (id === 48 || id === 329) await p.emulateMedia({ reducedMotion: 'reduce' })
      await p.wake()
      assert(!p.events.find((m) => m.cue === 'reading'))
      await p.site()
      await p.waitForFunction(() => onStage('moment-reading'))
      if (!exhibits.includes(id)) {
        const r = rooms[id]
        const text = r.stone !== undefined ? inscription(r) : recorded[id][1]
        await p.waitForFunction(
          (s) => document.querySelector('#panel .inscription')?.textContent.includes(s),
          text,
        )
      }
      await p.waitForTimeout(751)
      if (b) {
        assert(!b.events.some((e) => e.cue === 'reading' || e.text === inscription(rooms[214])))
        assert(b.events.some((e) => e.what === 'study'))
        await b.close()
      }
      await p.evaluate(() => finiteModels())
      if (!stones.includes(id) || [214, 48].includes(id)) await p.snap('Read' + id)
      await p.evaluate(() => refreshRoom())
      await p.waitForTimeout(196)
      assert.equal(
        p.events.filter((e) => e.cue === 'reading').length,
        exhibits.includes(id) ? 0 : 1,
        'Repeat on refresh ' + id,
      )
      await p.close()
      console.log(id, rooms[id].site[0])
    }
    console.log('All 26 surfaces respond on deliberate inspection. The witness receives no inscription.')
  },
)
