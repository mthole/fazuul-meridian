import assert from 'node:assert/strict'
import { session } from './encounters.js'
import { rooms } from '../catalog.js'
import { wilderness } from '../public/layout.js'

const stops = rooms.filter((r) => !wilderness(r.id))
assert.equal(new Set(stops.map((r) => r.title)).size, stops.length)
await session(
  (game, add) => {
    const keys = [add('River', 335, [61, 63], 0, 0), add('Moss', 296, [], 0, 0)]
    for (const p of game.people.values()) {
      p.d.seen = rooms.map((r) => r.id)
      p.d.notes = [{ room: 335, title: 'Lift', text: 'The wall to the west is blank.' }]
    }
    return keys
  },
  async ({ open }) => {
    const pilot = await open(0, 1230, 780)
    const phone = await open(1, 390, 844, true)
    for (const [p, id] of [
      [pilot, 335],
      [phone, 296],
    ]) {
      await p.at(id)
      assert.equal(await p.textContent('#district'), rooms[id].region)
      assert.equal(await p.textContent('#title'), rooms[id].title)
      assert.doesNotMatch(await p.textContent('#place'), /\d/)
      await p.act('#look')
      assert.doesNotMatch(await p.textContent('#panel'), /Station \d+|\b335\b|\b296\b/)
      if (id === 335) {
        await p.act('[data-op=site]')
        const lift = p.locator('#panel .lift')
        assert.doesNotMatch(await lift.innerText(), /\d/)
        assert.deepEqual(await lift.locator('b').allTextContents(), ['City deck', 'Lower deck', 'Coil deck'])
        assert.deepEqual(await lift.locator('em').allTextContents(), ['↑ Up', 'Here', '↓ Down'])
        for (const at of [293, 335, 340]) assert.ok((await lift.innerText()).includes(rooms[at].title))
      }
      await p.act('#close')
      await p.act('#map')
      await p.waitForSelector('#visited')
      const list = await p.locator('#visited button').allTextContents()
      assert.deepEqual(list.sort(), stops.map((r) => r.title).sort())
      const labels = await p
        .locator('.survey g[data-op=route]')
        .evaluateAll((nodes) =>
          nodes.map((n) => [n.getAttribute('aria-label'), n.querySelector('text')?.textContent]),
        )
      assert.ok(labels.length > 1)
      for (const [name, sign] of labels) {
        assert.ok(stops.some((r) => r.title === name))
        assert.doesNotMatch(sign || '', /\d/)
      }
      const stop = p
        .locator('.survey g[data-op=route]')
        .filter({ has: p.locator('rect') })
        .first()
      const destination = await stop.getAttribute('aria-label')
      if (p === phone) await stop.tap()
      else await stop.click()
      assert.equal(await p.innerText('#panel h2'), destination)
      await p.act('#close')
      await p.act('#map')
      await p.act('[data-op=scale]')
      const filter = p.locator('[data-form=filter] input')
      await filter.fill('coil works')
      assert.equal(
        await p.locator('#visited button:visible').count(),
        stops.filter((r) => r.region === 'Coil works').length,
      )
      for (const query of ['low slung', '335']) {
        await filter.fill(query)
        assert.deepEqual(await p.locator('#visited button:visible').allTextContents(), [rooms[335].title])
      }
      await p.act('#visited button:visible')
      assert.equal(await p.innerText('#panel h2'), rooms[335].title)
      assert.doesNotMatch(await p.textContent('#panel'), /\b335\b/)
      await p.act('#close')
      await p.act('#journal')
      assert.match(await p.textContent('#notes'), /Lift · Low Slung Passageway/)
      await p.act('#close')
    }
    console.log('Desktop and phone show named places, charts, searchable districts, routes and notebook.')
    await pilot.command('read #2')
    await pilot
      .locator('#transcript', { hasText: 'local station number, 335' })
      .waitFor({ state: 'attached' })
    await pilot.act('#journal')
    await pilot.locator('#notes', { hasText: 'local station number, 335' }).waitFor()
    await pilot.act('#close')
    await pilot.act('#pack button:first-child')
    await pilot.act('[data-arg=teleport]')
    await pilot.locator('[data-form=teleport]').waitFor()
    for (const digit of '001') await pilot.act('[data-op=digit][data-arg="' + digit + '"]')
    await pilot.act('[data-form=teleport] .primary')
    await pilot.at(1)
    console.log('The Ceeveese still reads station codes and the Rebozo still accepts them.')
  },
)
