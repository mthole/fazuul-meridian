import { port } from './mechanisms.js'
import { interior } from './halls.js'
import * as T from './three.js'
import {
  PI,
  tau,
  seeded,
  group,
  box,
  cyl,
  orb,
  gem,
  jewel,
  rod,
  ring,
  brass,
  bone,
  flame,
  ivory,
  ink,
  steel,
  light,
  ion,
  batch,
  mesh,
} from './forms.js'
import { directions, cardinal, rest, flight } from './layout.js'
import { artifact } from './relic.js'
import { altitude } from './island.js'
import { landmarks } from './landmarks.js'
const jade = 0x27877d,
  obsidian = 0x1d3740,
  rust = 0xb14c2e,
  sand = 0xe4b572
function tarmac(p) {
  const rand = seeded(5 * 2971)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ac7951'
  ctx.fillRect(0, 0, 1024, 1024)
  const n = 16,
    step = 1024 / n
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const v = rand() * 9
      ctx.fillStyle = 'hsl(34,46%,' + (63 + v) + '%)'
      ctx.fillRect(i * step + 1, j * step + 1, step - 2, step - 2)

      ctx.fillStyle = '#342f293c'
      ctx.fillRect(i * step + 5, j * step + 5, 2.4, 2.4)
      ctx.fillStyle = '#fff1bd70'
      ctx.fillRect(i * step + 1, j * step + 1, step - 2, 1.45)
    }
  ctx.translate(512, 512)

  ctx.save()
  ctx.rotate(cardinal.W.angle)
  ctx.fillStyle = '#ffeac596'
  ctx.fillRect(-64, -510, 128, 472)
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#a1502d'
    ctx.fillRect(s * 63 - 2, -490, 4, 485)
    for (let i = 1; i < 18; i++) {
      ctx.fillStyle = '#f9eed7'
      ctx.fillRect(s * 70 - 2, -i * 27, 4, 13)
    }
  }
  ctx.fillStyle = '#e97732'
  ctx.fillRect(-3, -425, 6, 373)
  for (const y of [190, 263, 336]) {
    ctx.beginPath()
    ctx.moveTo(-20, -y)
    ctx.lineTo(0, -y - 14)
    ctx.lineTo(20, -y)
    ctx.lineWidth = 7
    ctx.strokeStyle = '#aa5128'
    ctx.stroke()
  }
  ctx.restore()
  ctx.fillStyle = '#294e50'
  ctx.beginPath()
  ctx.arc(0, 0, 145, 0, tau)
  ctx.fill()
  for (const [radius, col, w] of [
    [148, '#fff1c5', 5],
    [134, '#d69348', 8],
    [112, '#f8d892', 2],
    [63, '#c8864d', 4],
    [53, '#ffe2a4', 2],
  ]) {
    ctx.strokeStyle = col
    ctx.lineWidth = w
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, tau)
    ctx.stroke()
  }
  for (let i = 0; i < 40; i++) {
    ctx.rotate(tau / 40)
    ctx.fillStyle = i % 5 ? '#edcd8d' : '#ffdabc'
    ctx.fillRect(-2, 116, 4, i % 5 ? 6 : 13)
  }
  ctx.fillStyle = '#ffe1aa'
  ctx.rotate(-PI / 2)
  ctx.fillRect(-41, -4, 82, 8)
  for (const j of [11, 23]) ctx.fillRect(-27, j, 54, 5)
  ctx.beginPath()
  ctx.arc(0, -10, 26, PI, tau)
  ctx.fill()
  for (let i = 0; i < 27000; i++) {
    ctx.fillStyle = i % 2 ? '#fffee54c' : '#24191a21'
    ctx.fillRect(rand() * 1024 - 512, rand() * 1024 - 512, 0.8 + rand() * 2, 0.8 + rand())
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  const g = mesh(
    p,
    new T.PlaneGeometry(26, 26),
    new T.MeshStandardMaterial({ map: tex, roughness: 0.84 }),
    0,
    0,
    0,
  )
  g.userData.solo = true
  g.rotation.x = -PI / 2
  g.castShadow = false
  box(p, obsidian, 0, -0.71, 0, 26, 1.38, 26)
}
export function textPlate(p, title, x, y, z, width, ratio = 6, background = '#153239', fg = '#ffdf96') {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 768 / ratio
  const a = c.getContext('2d')
  a.fillStyle = background
  a.fillRect(0, 0, c.width, c.height)
  a.strokeStyle = fg
  a.lineWidth = 3
  a.strokeRect(7, 7, c.width - 14, c.height - 14)
  a.font = 'bold ' + Math.floor(c.height * 0.57) + 'px monospace'
  a.textAlign = 'center'
  a.textBaseline = 'middle'
  a.fillStyle = fg
  a.fillText(title.toUpperCase(), 384, c.height * 0.54, 716)
  const texture = new T.CanvasTexture(c)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  const panel = mesh(
    p,
    new T.PlaneGeometry(width, width / ratio),
    new T.MeshBasicMaterial({ map: texture }),
    x,
    y,
    z,
  )
  panel.userData.solo = true
  return panel
}
function leafGeo() {
  const verts = [],
    faces = []
  for (let i = 0; i <= 10; i++) {
    const t = i / 10,
      w = Math.pow(Math.sin(PI * t), 0.68) * 0.168 * (i % 2 ? 0.88 : 1)
    for (const s of [-1, 0, 1])
      verts.push(s * w, 0.42 * Math.sin(t * 2.99) - 0.18 * t - Math.abs(s) * w * 0.45, t)
    if (i === 0) continue
    const k = i * 3
    for (let b = 0; b < 2; b++) {
      const j = k + b
      faces.push(j - 3, j, j - 2, j, j + 1, j - 2, j - 2, j, j - 3, j - 2, j + 1, j)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}
const frond = leafGeo()
export function plant(p, rand, x, z, h, palm = false) {
  const t = group(p, x, 0, z),
    leaves = [0x136865, 0x268178, 0x409a70, 0x92b55b, 0x739646]
  t.rotation.y = rand() * tau
  let start = [0, 0, 0]
  if (palm)
    for (let j = 1; j <= 10; j++) {
      const a = j / 10,
        end = [a * a * h * 0.171, h * a, 0]
      rod(t, j % 2 ? 0x754431 : 0x9a603b, start, end, h * 0.057 * (1 - 0.45 * a), h * 0.047 * (1 - 0.44 * a))
      start = end
    }
  const crown = group(t, ...start)
  const n = palm ? 13 : 9
  for (let i = 0; i < n; i++) {
    const s = group(crown)
    s.rotation.y = i * 2.4
    const len = h * (palm ? 0.5 : 0.95) * (0.76 + rand() * 0.44)
    mesh(s, frond, leaves[i % leaves.length], 0, 0, 0, len * (palm ? 0.85 : 1.25), len, len).rotation.x =
      -(i % 4) * 0.21 - (palm ? -0.17 : 0.38)
  }
  if (palm) for (let j = 0; j < 3; j++) gem(crown, 0xe59836, (j - 1) * 0.2, -0.2, 0.12, 0.157, 0.235, 0.143)
}
export function pennant(p, x, y, z, h, c = flame) {
  const a = group(p, x, y, z)
  box(a, brass, 0, 0, 0, 1.32, 0.079, 0.107)
  box(a, c, 0, -h / 2, 0, 1, h, 0.042)
  for (const s of [-1, 1]) box(a, brass, s * 0.46, -h / 2, 0.026, 0.028, h, 0.028)
  ring(a, light, 0, -h * 0.4, 0.04, 0.267, 0.025)
  jewel(a, light, 0, -h * 0.4, 0.043, 0.18, 0.18, 0.033)
  for (let i = 0; i < 3; i++) box(a, ivory, 0, -h + 0.17 + i * 0.092, 0.029, 0.58 - i * 0.12, 0.038, 0.02)
}
function beacon(p, x, z, h = 1.38) {
  cyl(p, ink, x, h * 0.5, z, 0.176, h, 0.116, 8)
  cyl(p, brass, x, 0.117, z, 0.24, 0.21, 0.206, 8)
  cyl(p, brass, x, h, z, 0.207, 0.128, 0.207, 8)
  cyl(p, light, x, h + 0.201, z, 0.142, 0.288, 0.145, 8)
  cyl(p, ink, x, h + 0.4, z, 0.202, 0.14, 0.151, 8)
}
function arch(p) {
  const a = group(p, 0, 0, -10.53)
  const radius = 4.03,
    y = radius * 0.77,
    color = ivory
  for (const s of [-1, 1]) {
    const X = s * (radius + 0.98)
    box(a, ink, X, y - 0.06, 0, 2.42, 2 * y, 2.73)
    box(a, color, X, y + 0.21, 0.34, 1.97, 2 * y + 1.54, 2.204)
    box(a, steel, X, y + 0.66, 1.49, 1.26, 2 * y + 0.58, 0.185)
    for (const i of [-1, 1]) box(a, brass, X + 0.69 * i, y + 0.66, 1.49, 0.132, 2 * y + 0.89, 0.304)
    box(a, ion, X, y + 0.25, 1.612, 0.071, y * 1.69, 0.038)
    box(a, brass, X, 0.48, 0.1, 2.36, 0.32, 3.273)
    box(a, obsidian, X, 0.23, 0.11, 2.48, 0.4, 3.44)
    cyl(a, brass, X, 2 * y + 1.15, 0.34, 1.32, 0.305, 1.09, 8)
    cyl(a, jade, X, 2 * y + 1.55, 0.34, 1.03, 0.568, 0.65, 8)
    orb(a, light, X, 2 * y + 1.92, 0.34, 0.266)
    cyl(a, brass, X, 2 * y + 2.4, 0.34, 0.084, 1.53, 0.013)
    pennant(a, X, 2 * y + 0.879, 1.702, 3.5, s < 0 ? flame : jade)
    for (let j = 0; j < 3; j++) box(a, brass, X, 0.95 + j * 0.21, 1.655, 1.17, 0.065, 0.066)
  }
  ring(a, obsidian, 0, y, 0, radius, 0.58)
  ring(a, brass, 0, y, 0.516, radius + 0.2, 0.166)
  ring(a, ivory, 0, y, 0.43, radius - 0.165, 0.181)
  ring(a, ion, 0, y, 0.49, radius - 0.376, 0.048)
  for (let j = 0; j <= 24; j++) {
    const pivot = group(a, 0, y, 0)
    pivot.rotation.z = (j / 24 - 0.5) * PI * 1.22
    box(
      pivot,
      j % 4 ? brass : light,
      0,
      radius + 0.27,
      0.69,
      j % 4 ? 0.07 : 0.192,
      j % 4 ? 0.21 : 0.44,
      0.071,
    )
  }
  const returnSide = group(a)
  returnSide.rotation.y = PI
  ring(returnSide, brass, 0, y, 0.517, radius + 0.2, 0.169)
  ring(returnSide, ivory, 0, y, 0.47, radius - 0.166, 0.196)
  ring(returnSide, ion, 0, y, 0.51, radius - 0.381, 0.049)
  box(returnSide, ink, 0, y + radius + 0.145, 0.72, 4.94, 0.88, 0.25)
  textPlate(returnSide, 'EAST  /  PORT', 0, y + radius + 0.145, 0.851, 4.72, 6.8)
  for (const s of [-1, 1]) {
    const x = s * (radius + 0.98)
    box(a, brass, s * 2.2, 0.024, -0.63, 0.065, 0.048, 3.43)
    box(returnSide, bone, x, y + 0.12, 1.421, 2.12, 2 * y + 0.821, 0.24)
    box(returnSide, steel, x, y + 0.66, 1.562, 1.26, 2 * y + 0.58, 0.185)
    for (const i of [-1, 1]) box(returnSide, brass, x + 0.69 * i, y + 0.66, 1.57, 0.132, 2 * y + 0.89, 0.304)
    box(returnSide, ion, x, y + 0.25, 1.68, 0.071, y * 1.69, 0.038)
    pennant(returnSide, x, 2 * y + 0.879, 1.734, 3.5, s < 0 ? jade : flame)
  }
  const width = 4.72,
    top = y + radius + 0.145
  box(a, ink, 0, top, 0.727, width + 0.22, 0.174 + width / 6.8, 0.25)
  textPlate(a, 'WEST  /  CITY', 0, top, 0.862, width, 6.8)
  for (const s of [-1, 1]) beacon(a, s * 3.47, 1.8, 0.57)
}
function wall(p, door, field) {
  if (!door) {
    for (let j = -4; j <= 4; j++) {
      // One-way arrivals can step straight through the energy screen.
      if (j === 0) continue
      const shift = Math.abs(j) === 1 ? Math.sign(j) * 0.59 : 0
      const x = j * 3.12 + shift
      box(p, bone, x, 0.26, -11.86, 2.912, 0.52, 0.95)
      box(p, steel, x, 0.625, -11.79, 3.04, 0.163, 0.55)
      if (j % 2 === 0) beacon(p, x, -11.81, 0.886)
    }
    const plane = mesh(p, new T.PlaneGeometry(23.57, 8.91), field, 0, 4.82, -11.84)
    plane.userData.release = () => plane.geometry.dispose()
    return
  }
  for (const side of [-1, 1]) {
    const w = 9.4,
      x = side * 8.74
    const h = 3.06,
      skirt = jade
    box(p, bone, x, h / 2, -12, w, h, 1.81)
    box(p, skirt, x, h - 0.4, -11.044, w, 0.52, 0.224)
    box(p, obsidian, x, 0.54, -11.062, w, 1.08, 0.652)
    box(p, brass, x, 1.135, -10.834, w, 0.105, 0.304)
    box(p, brass, x, h + 0.046, -11.819, w + 0.13, 0.24, 2.412)
    const count = 3
    for (let j = 0; j < count; j++) {
      const sx = x + ((j - (count - 1) * 0.5) * w) / count
      box(p, ivory, sx, h * 0.5, -10.86, 0.47, h + 0.57, 0.95)
      box(p, brass, sx, h - 0.31, -10.83, 0.57, 0.15, 1.13)
    }
  }
}
// The tarmac has one real exit. The other three edges are shimmering
// sheets of blue across which the forest remains visible.
function fence() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { clock: { value: 0 } },
    vertexShader: `
      varying vec2 at;
      void main(){
        at=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 at;
      uniform float clock;
      void main(){
        float x=at.x*27.+.07*sin(14.*at.y+.44*clock);
        float y=at.y*11.64+.11*sin(x*.94+clock*.33);
        float edge=pow(.5+.5*cos(6.28*y),16.);
        float v=pow(.5+.5*cos(6.28*(x+.5*y)),21.);
        float shimmer=.5+.5*sin(4.45*at.y-clock*1.14+sin(x*.394));
        float fade=1.-smoothstep(.08,1.,at.y);
        gl_FragColor=vec4(.207,.744,1.,(.136+.176*shimmer+(edge+v)*.155)*fade);
      }`,
  })
}
function crate(p, x, z, s) {
  const g = group(p, x, 0, z)
  g.scale.setScalar(s)
  box(g, rust, 0, 0.5, 0, 1.1, 1, 1.1)
  for (const y of [0.065, 0.916]) box(g, steel, 0, y, 0, 1.185, 0.147, 1.185)
  for (const x of [-0.353, 0.353]) box(g, sand, x, 0.49, 0, 0.095, 1.025, 1.152)
  box(g, ivory, 0, 0.559, 0.56, 0.36, 0.257, 0.03)
  for (let j = 0; j < 3; j++) box(g, ink, -0.1 + j * 0.1, 0.55, 0.58, 0.033, 0.19, 0.011)
}
function landing(p, rand) {
  // Port gantry, baggage racks, side gardens and a parked survey shuttle.
  for (const s of [-1, 1]) {
    const side = group(p, -6.04, 0, -s * 7.48)
    side.rotation.y = s > 0 ? 0 : PI
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 2.54
      cyl(side, steel, x, 0.44, -0.66, 1.38, 0.875, 1.228, 8)
      cyl(side, brass, x, 0.88, -0.66, 1.3, 0.16, 1.29, 8)
      plant(side, rand, x, -0.66, i === 1 ? 5.96 + rand() * 1.72 : 1.72, i === 1)
    }
    for (let j = 0; j < 4; j++) beacon(side, -4.4 + j * 2.93, 2.04, 0.666)
    const palm = group(p, -10.4, 0, s * 8.6)
    plant(palm, rand, 0, 0, 7.2, true)
    plant(palm, rand, 0.69, -0.91, 2.55)
    for (const x of [1.41, 2.64, 8.68]) crate(side, x, rand() + 0.497, rand() * 0.42 + 0.9)
  }
  const craft = group(p, 5.64, 0.02, 8.4)
  craft.rotation.y = 1.01
  orb(craft, ivory, 0, 1.78, 0, 1.51, 1.28, 3.58)
  orb(craft, 0x245267, 0, 2.347, 1.24, 1.289, 0.94, 1.816)
  orb(craft, 0x9ed7cd, -0.46, 2.984, 1.97, 0.375, 0.183, 0.49)
  for (const s of [-1, 1]) {
    box(craft, flame, s * 1.88, 1.352, -0.83, 3.03, 0.208, 2.284).rotation.y = -s * 0.34
    const motor = group(craft, s * 2.76, 1.4, -1.22)
    cyl(motor, ivory, 0, 0, 0, 0.453, 2.49, 0.538).rotation.x = PI / 2
    ring(motor, flame, 0, 0, 1.144, 0.507, 0.126)
    orb(motor, ink, 0, 0, 1.22, 0.499, 0.5, 0.18)
    orb(motor, ion, 0, 0, 1.34, 0.25, 0.25, 0.09)
    rod(craft, steel, [s * 0.815, 1.506, 0], [s * 1.4, 0.121, 0], 0.114)
    box(craft, ink, s * 1.4, 0.088, 0, 0.571, 0.164, 1.113)
    ring(craft, flame, 0, 1.785, s * 0.355, 1.374, 0.101)
  }
  box(craft, flame, 0, 2.54, -2.342, 0.163, 2.5, 1.251).rotation.x = -0.47
  for (let j = 0; j < 4; j++) box(craft, ink, 0, 1.361 + j * 0.133, 3.42, 0.912, 0.061, 0.102)
  // The white comms mast at the starboard edge of the tarmac.
  const post = group(p, 3.19, 0, -9.3)
  cyl(post, steel, 0, 3.742, 0, 0.264, 7.488, 0.159)
  for (const y of [1.26, 2.22, 6.428, 7.288]) cyl(post, brass, 0, y, 0, 0.294, 0.18)
  ring(post, ivory, 0, 8, 0, 1.1, 0.13).rotation.y = 1.394
  ring(post, brass, 0, 8, 0, 0.826, 0.08).rotation.y = 1.394
  orb(post, light, 0, 8, 0, 0.238)
}
function localHeight(r, x, z) {
  return altitude(r.center, x, z) - altitude(r.center)
}
export function roomArt(scene, r) {
  const p = group(scene),
    stone = group(p),
    rand = seeded(r.id * 1049 + 94)
  if (r.center.level !== 'surface') return interior(p, r, rand)
  if (r.id !== 1) {
    if (r.id === 304) port(stone, -8.34, 2.17, 0, 'aim')
    if ((r.id === 299 || r.id === 304) && !r.exits[r.id === 299 ? 'E' : 'W']) {
      const gate = group(stone, r.id === 299 ? 11 : -11, 0, 0)
      if (r.id === 304) gate.rotation.y = PI
      box(gate, ink, 0, 4, 0, 1.75, 8, 23.8)
      for (let n = -4; n <= 4; n++) {
        box(gate, steel, -0.91, 4, n * 2.54, 0.18, 7.7, 2.44)
        box(gate, brass, -1.12, 6.74, n * 2.54, 0.23, 0.18, 2.53)
        for (let j = 0; j < 3; j++)
          box(gate, n === 0 ? ion : brass, -1.12, 1.9 + j * 1.6, n * 2.54, 0.24, 0.062, 1.44)
      }
    }
    const motion = landmarks(stone, p, r, rand)
    batch(stone)
    return { root: p, update: motion }
  }
  const field = fence()
  p.userData.release = () => field.dispose()
  p.position.y = 0.038
  tarmac(stone)
  for (const d of directions) {
    const wing = group(stone)
    wing.rotation.y = -cardinal[d].angle
    wall(wing, d === 'W', field)
    if (d === 'W') arch(wing)
  }
  landing(stone, rand)
  batch(stone)
  return {
    root: p,
    update(t) {
      field.uniforms.clock.value = t
    },
  }
}
export function looseArt(scene, r) {
  const p = group(scene)
  const floats = []
  if (r.robot) {
    const q = artifact(p, 116)
    q.position.set(-0.65, 1.55, -2.63)
    q.scale.setScalar(1.41)
    floats.push({ q, y: 1.55, kind: 'robot', x: q.position.x, start: performance.now(), path: r.patrol })
  }
  r.items.forEach((k, i) => {
    const { x, z } = rest(r, i)
    const q = artifact(p, k)
    const y = localHeight(r, x, z)
    q.position.set(x, y + 0.935, z)
    q.scale.setScalar(1.2)
    floats.push({ q, y: y + 0.935, kind: 'take', k, i, x, z })
    cyl(p, ink, x, y - 0.18, z, 0.665, 0.53, 0.651, 20)
    ring(p, ion, x, y + 0.106, z, 0.583, 0.029, true)
    ring(p, brass, x, y + 0.073, z, 0.646, 0.018, true)
  })
  return {
    root: p,
    floats,
    update(t) {
      for (const o of floats) {
        if (o.kind === 'robot') {
          const route = o.path
            ? flight(o.path, performance.now() - o.start)
            : { x: o.x, z: -2.63, angle: 0.86, thrust: 0 }
          o.q.position.set(
            route.x,
            localHeight(r, route.x, route.z) + 1.5 + 0.14 * Math.cos(t * 2) + route.thrust * 0.41,
            route.z,
          )
          const turn = route.angle - o.q.rotation.y
          o.q.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.145
          o.q.rotation.x = route.thrust * 0.23
          o.q.rotation.z = 0.096 * Math.sin(t * 3.45)
        } else {
          o.q.position.y = o.y + 0.105 * Math.sin(t * 2 + o.i)
          o.q.rotation.set(0.14, t * 0.96 + o.i, 0.283)
        }
      }
    },
  }
}
