// Watch one patch of pavement as a pilot walks past. Moving the camera
// with the pilot would mix changes in the shadows with parallax.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { launchBrowser } from './browser-engine.js'

const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, DB: ':memory:', PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
const errors = []
try {
  const [stdout] = await once(server.stdout, 'data')
  const url = stdout.toString().match(/http:\/\/[^\s]+/)[0]
  browser = await launchBrowser()
  for (const width of [1080, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 720 }, hasTouch: width < 500 })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 256))
    })
    await page.route('**/main.js', (r) => r.fulfill({ body: '', contentType: 'text/javascript' }))
    await page.goto(url)
    const { shades, drift, roof } = await page.evaluate(async () => {
      const T = await import('/three.js')
      const { box } = await import('/forms.js')
      const { daylight } = await import('/shadows.js')
      const renderer = new T.WebGLRenderer()
      renderer.setSize(16, 16)
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = T.PCFShadowMap
      const scene = new T.Scene()
      const { sun, follow } = daylight(scene)
      const eye = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 40)
      eye.position.set(0, 8, 0)
      eye.up.set(0, 0, -1)
      eye.lookAt(0, 0, 0)
      scene.add(new T.AmbientLight(0xffffff, 0.32))
      box(scene, 0xffffff, 0, -0.1, 0, 6, 0.2, 6).castShadow = false
      const awning = box(scene, 0x885522, 0, 0, 0, 2, 0.2, 2)
      const light = sun.position.clone().divideScalar(sun.position.y)
      const across = new T.Vector3().crossVectors(scene.up, light).normalize()
      const gl = renderer.getContext()
      const pixel = new Uint8Array(4)
      const sample = (x, y, z) => {
        follow(x, y, z)
        renderer.render(scene, eye)
        gl.readPixels(8, 8, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
        return pixel[1]
      }
      awning.position.copy(light).multiplyScalar(4)
      const shades = Array.from({ length: 37 }, (_, i) => sample(i * across.x, 0, i * across.z))
      // A high roof must cast the same shadow even if the building is far
      // away. The old near plane sliced through tall buildings and trees.
      awning.position.copy(light).multiplyScalar(32)
      const roof = sample(0, 0, 0)
      let drift = 0
      for (let i = 1; i <= 12; i++) {
        sample(0.171 * i, 0.037 * i, -0.253 * i)
        const uv = new T.Vector3().applyMatrix4(sun.shadow.matrix)
        for (const axis of ['x', 'y']) {
          const texel = uv[axis] * sun.shadow.mapSize[axis]
          drift = Math.max(drift, Math.abs(texel - Math.round(texel)))
        }
      }
      renderer.dispose()
      return { shades, drift, roof }
    })
    const span = shades.at(-1) - shades[0]
    const rise = shades.slice(1).map((v, i) => v - shades[i])
    assert.deepEqual(errors, [])
    assert.ok(span > 50, 'a real shadow must fade to full sunlight')
    assert.ok(Math.abs(roof - shades[0]) <= 1, 'tall caster clipped')
    assert.ok(shades[12] <= shades[0] + 1, 'close shade washed out')
    assert.ok(shades.at(-1) - shades[33] <= 1, 'shade extends beyond map')
    assert.ok(Math.min(...rise) >= -1 && Math.max(...rise) <= span * 0.18, 'abrupt shadow edge: ' + shades)
    assert.ok(drift < 0.0001, 'shadow crawled by ' + drift + ' texels')
    console.log(
      width + 'px',
      new Set(shades).size + ' light levels',
      'largest step',
      Math.max(...rise),
      'of',
      span,
    )
    await page.close()
  }
} finally {
  await browser?.close()
  server.kill()
}
