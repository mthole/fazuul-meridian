// Two real clients in one disposable clearing. Set only the weather phase
// and read rendered values. These probes never exist on the public server.
import { session } from './encounters.js'
import { combinations } from '../catalog.js'
import assert from 'node:assert/strict'

const parts = [...combinations.keys()]
  .find((k) => !k.split(',').includes('54'))
  .split(',')
  .map(Number)
async function probe(p) {
  const script = (name, edit) =>
    p.route('**/' + name + '.js', async (route) => {
      const response = await route.fetch()
      await route.fulfill({ response, body: edit(await response.text()) })
    })
  await script(
    'main',
    (s) =>
      s +
      `
    window.pilot=S
    window.dial=phase=>{
      const {x,z}=S.room.center
      S.sunrise=phase+.45*x+.19*z-performance.now()/1000
    }
  `,
  )
  await script('rays', (s) => s.replace('return near', 'window.flock=near;return near'))
  await script(
    'view',
    (s) =>
      s +
      `
    window.inspectSky=()=>{
      const own=players.get(window.pilot.id)
      const ray=flock?.find(a=>a.id===roomData.id)
      const seen=name=>!!world.getObjectByName(name)?.visible
      const beams=world.getObjectByName('Light through leaves')
      const rain=world.getObjectByName('Passing shower')
      const cast=Array.from(players.values()).filter(a=>!a.p.afar)
      return {
        time:window.pilot.sunrise+performance.now()/1000,
        yaw:window.pilot.yaw,heading:window.pilot.heading,
        beams:seen(beams.name),pollen:seen('Windborne pollen'),
        shower:rain.visible,wet:rain.material.uniforms.strength.value,
        ripple:seen('Rain on the path'),mode:ray?.mode,
        bird:seen('Lantern ray'),focus:own.gaze?.kind,
        neck:own.head.rotation.y,tilt:own.head.rotation.x,
        cast:cast.map(a=>({name:a.p.name,kind:a.gaze?.kind,reacting:a.signal.scale.x>.051})),
        lost:engine.getContext().isContextLost()
      }
    }
  `,
  )
  await script('foley', (s) =>
    s.replace(
      'const v = m.what',
      `if(m.what==='ray'||m.what==='rain')(window.fieldSounds??=[]).push(m.what);const v = m.what`,
    ),
  )
}
async function scene(page, fn) {
  try {
    await page.waitForFunction(fn, null, { timeout: 19500 })
  } catch (e) {
    console.log('Sky sample', await page.evaluate(() => window.inspectSky?.()))
    throw e
  }
}
await session(
  (g, add) => {
    g.world.floor[108] = []
    return [add('North', 108, parts, 0.05, 1.9, 2), add('South', 108, [], -1.97, -1.06, 3)]
  },
  async ({ open }) => {
    const a = await open(0, 1120, 740, false, probe)
    await a.wake()
    const b = await open(1, 390, 844, true, probe)
    await b.wake()
    await scene(a, () => inspectSky().cast.length === 2)
    const times = await Promise.all([a, b].map((p) => p.evaluate(() => inspectSky().time)))
    assert(Math.abs(times[0] - times[1]) < 2.4)
    await Promise.all([a, b].map((p) => p.evaluate(() => dial(63))))
    await scene(a, () => {
      const v = inspectSky()
      return v.beams && v.pollen && v.bird && !v.shower && !v.lost
    })
    await scene(b, () => inspectSky().beams && inspectSky().bird)
    const early = await a.evaluate(() => inspectSky())
    await scene(a, () => inspectSky().focus === 'pilot' && Math.abs(inspectSky().neck) > 0.16)
    await a.snap('-company')
    await a.command('combine 1 2')
    await Promise.all(
      [a, b].map(async (p) => {
        await scene(p, () => inspectSky().cast.some((a) => a.name === 'North' && a.reacting))
        assert(p.events.some((m) => m.t === 'fx' && m.what === 'combine' && m.out != null))
      }),
    )
    const last = await a.evaluate(() => inspectSky())
    assert.equal(last.heading, early.heading)
    assert.equal(last.yaw, early.yaw)
    await Promise.all([a, b].map((p) => p.evaluate(() => dial(210))))
    for (const p of [a, b]) {
      await scene(p, () => {
        const v = inspectSky()
        return v.shower && v.wet > 0.9 && v.ripple && v.mode === 'shelter'
      })
    }
    await a.snap('-shower')
    await b.snap('-phone-shower')
    await scene(a, () => window.fieldSounds?.includes('rain'))
    await b.emulateMedia({ reducedMotion: 'reduce' })
    await scene(b, () => {
      const v = inspectSky()
      return !v.shower && !v.ripple && v.mode === 'rest' && !v.focus
    })
    await b.close()
    await a.evaluate(() => dial(58))
    await scene(a, () => {
      const v = inspectSky()
      return v.cast.length === 1 && v.mode === 'greet' && v.focus === 'ray' && !v.shower
    })
    await scene(a, () => window.fieldSounds?.includes('ray'))
    await a.snap('-lantern')
    await a.keyboard.down('w')
    try {
      await scene(a, () => inspectSky().mode === 'escape')
    } finally {
      await a.keyboard.up('w')
    }
    await a.snap('-bank')
    assert(!(await a.evaluate(() => inspectSky().lost)))
    console.log(
      'Shared sky, rain, shelter, two-pilot gaze, public assembly reaction, wildlife and reduced motion passed.',
    )
  },
)
