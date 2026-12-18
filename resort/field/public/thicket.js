import * as T from './three.js'
import { group, seeded, tau } from './forms.js'
import { Stand, palette, sprig, verge, brushwood, tileKey, meters } from './flora.js'
import { island } from './island.js'
import { regions, regionAt, clamp, ramp, blend, noise } from './terrain.js'
import { landMaterial } from './relief.js'
import { crossingFrame } from './crossing.js'

// The same stand is planted on both sides of a reciprocal crossing.
// Geometry remains in trail coordinates. A unit along the strip is one
// metre of walking, including on a switchback and on a self-return.
const span = 16
function groundStrip(frame, first, material) {
  const positions = [],
    colors = [],
    street = [],
    faces = []
  const turf = new T.Color(),
    dirt = new T.Color(),
    color = new T.Color()
  const width = 28
  for (let j = 0; j <= span; j++) {
    const t = first + j
    const center = frame.survey(t)
    const zone = regions[regionAt(center.x, center.z)]
    turf.setHex(zone.ground).lerp(color.setHex(zone.leaf), 0.56)
    dirt.setHex(zone.track)
    for (let i = 0; i <= width; i++) {
      const x = (i - width / 2) * 0.78,
        edge = Math.abs(x)
      const fleck = noise(center.x * 0.24 + x, center.z * 0.2)
      const trail = 1 - ramp(0.62, 2.21, edge + 0.39 * fleck + 0.18 * Math.sin(t * 1.6 + x * 0.48))
      const h =
        frame.height(t) + ramp(1.96, 8.4, edge) * (0.62 + fleck * 0.56) + ramp(7.7, 10.9, edge) * (4 + fleck)
      positions.push(x, h, -t)
      color
        .copy(turf)
        .lerp(dirt, trail * 0.84)
        .multiplyScalar(0.77 + fleck * 0.12)
      colors.push(color.r, color.g, color.b)
      street.push(0, 99, trail)
      if (i < width && j < span) {
        const k = j * (width + 1) + i
        faces.push(k, k + 1, k + width + 1, k + 1, k + width + 2, k + width + 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('street', new T.Float32BufferAttribute(street, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  const mesh = new T.Mesh(g, material)
  mesh.receiveShadow = true
  return mesh
}

function bough(s, p, sign, t, y, rng) {
  const h = 9.8 + rng() * 6.2,
    size = 0.29 + rng() * 0.67
  const foot = [sign * (4.1 + 2.24 * rng()), y - 0.62, -t]
  const fork = [foot[0] - sign * rng() * 0.94, y + h * 0.51, -t + 0.84 - rng() * 1.68]
  const crook = [fork[0] * 0.68, y + h * 0.66, fork[2] + rng() - 0.5]
  const tip = [sign * (rng() * 4.1 - 1.15), y + h * 0.79, crook[2] + rng() * 3 - 1.5]
  s.stem(foot, fork, size * 1.28, size * 0.74, p[5], p[5], 7)
  s.stem(fork, crook, size * 0.76, size * 0.52, p[5], p[5], 6)
  s.stem(crook, tip, size * 0.54, 0.093, p[5], p[0], 5)
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4 + rng()
    s.stem(
      [foot[0], y + size * 1.43, foot[2]],
      [foot[0] + Math.sin(a) * 1.57, y - 0.68, foot[2] + Math.cos(a) * 2.17],
      size * 0.6,
      0.11,
      p[5],
      p[0],
    )
  }
  for (const node of [tip, crook]) {
    if (node === tip || rng() > 0.43)
      s.pod(...node, 1.6 + rng() * 1.83, 0.72 + rng() * 0.81, 1.67 + rng() * 1.6, p[0], p[2], 7, 0.12)
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4 + sign
      s.leaf(
        node[0],
        node[1] - 0.45,
        node[2],
        a,
        1.8 + rng() * 2.22,
        0.28 + rng() * 0.41,
        0.28 + rng() * 0.68,
        p[i % 2],
        p[2],
        0.19,
        rng() * 1.86,
      )
    }
  }
  // Loose hanging runners taper to luminous paired buds.
  for (let i = 0; i < 3; i++) {
    const start = [crook[0] + (rng() - 0.52) * sign, crook[1], crook[2] + 2 * rng() - 1]
    let from = start
    const length = Math.min(6.8, crook[1] - y - 3) * (0.38 + 0.62 * rng())
    for (let n = 1; n <= 4; n++) {
      const to = [start[0] + Math.sin(n * 1.16) * 0.17, start[1] - (length * n) / 4, start[2] + n * 0.056]
      s.stem(from, to, 0.043, 0.03, p[1], p[2], 4)
      s.leaf(...to, n * 2.41 + i, 0.28, 0.097, 0.12, p[1], p[3], 0.27, 0.18)
      from = to
    }
    if (rng() < 0.5) s.pod(...from, 0.085, 0.2, 0.085, p[4], 0xffedac, 5, 0.023)
  }
}

function plants(frame, index) {
  const s = new Stand(),
    low = new Stand()
  const key = Math.min(frame.road.arc, frame.reverse ?? Infinity)
  const rng = seeded(3981 + key * 11939 + index * 791173)
  const flip = key !== frame.road.arc
  const direction = flip ? -1 : 1
  const along = (u) => (flip ? frame.road.length - u : u)
  const first = span * index
  for (const bank of [-1, 1]) {
    const sign = bank * direction
    const number = 3 + Math.floor(rng() * 3)
    for (let i = 0; i < number; i++) {
      const t = along(first + (span * (i + 0.06 + 0.88 * rng())) / number)
      const q = frame.survey(t),
        p = palette[regionAt(q.x, q.z)],
        h = frame.height(t)
      bough(s, p, sign, t, h, rng)
      const x = sign * (6 + rng() * 1.63)
      s.stem([x, h - 0.6, -t], [x + 0.83 * sign, h + 11, -t + 0.64], 0.7, 0.41, p[5], p[0], 6)
      // Deeper silhouettes break up the gaps when looking sideways.
      s.cluster(x, h + 0.4, -t, 3.77 + rng(), p, rng() * tau, 13)
      const rear = sign * (8 + rng() * 1.82)
      s.stem([rear, h - 0.9, -t], [rear + sign * 1.6, h + 14, -t + 3 * rng()], 0.85, 0.29, p[5], p[0], 6)
      s.pod(rear, h + 3.67, -t, 2.5, 4.7, 3.65, p[0], p[1], 7)
    }
    for (let i = 0; i < 26; i++) {
      const t = along(first + span * rng()),
        h = frame.height(t)
      const q = frame.survey(t),
        p = palette[regionAt(q.x, q.z)]
      const x = sign * (2.63 + rng() * 2.53)
      s.cluster(x, h - 0.11, -t, Math.min(Math.abs(x) - 1.57, 1.2 + rng() * 2.44), p, rng() * tau, 9)
      if (rng() < 0.19) {
        const r = 0.33 + rng() * 0.59
        s.pod(x, h + 0.33, -t, r, r * 1.4, r * 0.76, p[1], p[2], 6)
        for (let k = 0; k < 4; k++)
          s.pod(
            x + sign * 0.13 * k,
            h + r * 1.56 + 0.13 * Math.sin(k),
            -t + k * 0.17,
            0.111,
            0.163,
            0.1,
            p[4],
            0xffec9c,
            5,
            0.019,
          )
      }
      if (i % 2 === 0) {
        const a = low.p.length
        const edge = sign * (rng() < 0.29 ? 0.83 + 0.54 * rng() : 1.77 + 0.72 * rng())
        verge(low, edge, h, -t, p, rng, Math.abs(edge) > 1.7)
        sprig(low, a, edge, h, -t)
      }
    }
  }
  const main = s.finish(),
    tufts = low.finish()
  main.castShadow = tufts.castShadow = true
  return { main, tufts }
}

// Banks of mist sit at different depths between the branches. They move
// gently across the trail, never with the camera. Depth testing keeps
// nearer silhouettes and the backs of both guests crisp.
function mistBanks(frame, first, material) {
  const positions = [],
    uv = [],
    faces = []
  for (let i = 0; i < 4; i++) {
    const t = first + 2 + 4 * i,
      h = frame.height(t)
    positions.push(-8, h - 1, -t, 8, h - 1, -t, 8, h + 8, -t, -8, h + 8, -t)
    uv.push(0, 0, 1, 0, 1, 1, 0, 1)
    const k = i * 4
    faces.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  return new T.Mesh(g, material)
}

function gauze(fog) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { air: { value: fog.color }, time: { value: 0 } },
    vertexShader: `varying vec3 bank;
      varying float depth;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        depth=-mv.z;
        bank=vec3(uv,position.z);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `varying vec3 bank;
      varying float depth;
      uniform vec3 air;
      uniform float time;
      void main(){
        float u=bank.x*7.+bank.z*2.-time*.24;
        float y=bank.y+.036*sin(u*2.+time*.23)+.027*sin(u*.62+bank.y*4.);
        float strand=.54+.22*sin(u*2.+y*5.)+.24*cos(2.6*u+time*.39-y*6.);
        float vapor=1.-smoothstep(.03,.24,abs(y-.25+.07*cos(u+y*7.)));
        float edge=1.-smoothstep(.24,.49,abs(bank.x-.5));
        float a=(.068+strand*.17)*vapor*edge*smoothstep(1.9,7.8,depth);
        gl_FragColor=vec4(air*1.17,a);
        #include <colorspace_fragment>
      }`,
  })
}

function profile(frame) {
  const low = -48,
    top = Math.ceil(frame.road.length) + 48
  const heights = []
  for (let k = low; k <= top; k++) {
    const p = frame.survey(k)
    heights.push(island.ground(p.x, p.z))
  }
  return (t) => {
    const s = clamp(t, low, top - 0.001) - low,
      i = Math.floor(s)
    return blend(heights[i], heights[i + 1], s - i)
  }
}

// A spray of nearby leaves gives the eye something to follow in the
// thickest mist, especially in first person. These fronds are fixed in
// space on both sides of the join and are tested against the actual depth.
function fronds() {
  const scene = new T.Scene(),
    s = new Stand(),
    rng = seeded(1846)
  const deep = 0x515d5a,
    jade = 0xabc4ac,
    lime = 0xf5f2cc
  for (const sign of [-1, 1])
    for (const side of [-1, 1]) {
      const x = sign * 1.72,
        z = side * (1.77 + rng() * 0.76)
      for (let i = 0; i < 9; i++) {
        const dir = -sign * (0.58 + i * 0.221)
        const size = 1.27 + 0.38 * rng(),
          rise = 0.58 + i * 0.153
        s.leaf(
          x,
          -0.24,
          z,
          dir,
          size,
          0.08 + rng() * 0.116,
          rise,
          deep,
          i % 3 ? jade : lime,
          0.35,
          0.26 * rng(),
        )
      }
      const top = [x, 3.7, z],
        tip = [sign * 0.19, 2.43 + rng() * 0.23, z + 0.3]
      s.stem(top, tip, 0.064, 0.022, deep, jade)
      for (let i = 0; i < 9; i++) {
        const f = (i + 0.5) / 9
        s.leaf(
          blend(x, tip[0], f),
          blend(top[1], tip[1], f),
          z + f * 0.3,
          i % 2 ? -0.51 * sign : 2.1 * sign,
          0.4 + rng() * 0.28,
          0.121,
          0.025,
          deep,
          jade,
          0.093,
          0.28 + rng() * 0.28,
        )
      }
    }
  const mesh = s.finish()
  mesh.material = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    transparent: true,
    depthWrite: false,
  })
  scene.add(mesh)
  return { scene, mesh }
}

// Reconstruct each visible surface in metres relative to the walker.
// The bank covers the distant scene first, keeping nearby shapes and the
// suit clear. Only one forest is rendered, even when stopped in the seam.
function thresholdMist(target) {
  return new T.ShaderMaterial({
    depthTest: true,
    depthWrite: true,
    depthFunc: T.AlwaysDepth,
    uniforms: {
      layer: { value: target.texture },
      distances: { value: target.depthTexture },
      fromClip: { value: new T.Matrix4() },
      focus: { value: new T.Vector3() },
      stepIn: { value: 0 },
      timer: { value: 0 },
      cloud: { value: new T.Color() },
    },
    vertexShader: `varying vec2 pane;
      void main(){pane=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 pane;
      uniform sampler2D layer,distances;
      uniform mat4 fromClip;
      uniform vec3 focus,cloud;
      uniform float stepIn,timer;
      void main(){
        vec4 pixel=texture2D(layer,pane);
        float z=texture2D(distances,pane).x;
        gl_FragDepth=z;
        vec4 at=fromClip*vec4(2.*vec3(pane,z)-1.,1.);
        vec3 delta=at.xyz/at.w-focus;
        float r=length(delta*vec3(1.,.5,1.));
        vec3 q=delta/max(1.,r*.11);
        float drift=.41*sin(q.y*3.7+q.x*.61+q.z*.85+timer*.45);
        float frost=.32*sin(q.x*2.06+q.y*2.32+q.z*1.07+drift*3.-timer*.41);
        float moving=drift+frost;
        float thick=stepIn*stepIn;
        float d=smoothstep(.78,1.72+(1.-thick)*14.,r+moving*.29);
        vec3 fog=cloud*(.77+moving*.084+pane.y*.23);
        gl_FragColor=vec4(mix(pixel.rgb,fog,d*stepIn),1.);
        #include <colorspace_fragment>
      }`,
  })
}

export function thicket(engine, world, landscape, eye) {
  let stage, active
  function create() {
    const root = group(world)
    root.visible = false
    const fog = new T.FogExp2(0x9bc0bc, 0.071)
    const horizon = new T.Mesh(
      new T.SphereGeometry(39, 16, 12),
      new T.MeshBasicMaterial({ side: T.BackSide, fog: false }),
    )
    root.add(horizon)
    const banks = gauze(fog)
    const target = new T.WebGLRenderTarget(1, 1, {
      depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    })
    const flat = new T.Scene(),
      screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
    screen.position.z = 1
    const fade = thresholdMist(target)
    flat.add(new T.Mesh(new T.PlaneGeometry(2, 2), fade))
    const near = fronds()
    return {
      root,
      fog,
      horizon,
      banks,
      target,
      flat,
      screen,
      fade,
      near,
      soil: landMaterial(),
      bend: brushwood(),
      tiles: new Map(),
      cells: new Map(),
      size: new T.Vector2(),
    }
  }
  // Request the additional framebuffer shaders before the first stride.
  // This also covers a saved guest loading in the middle of a crossing.
  function prepare() {
    if (stage) return
    stage = create()
    engine.compileAsync(stage.flat, stage.screen)
    engine.compileAsync(stage.near.scene, eye)
    try {
      engine.setRenderTarget(stage.target)
      engine.compileAsync(world, eye)
    } finally {
      engine.setRenderTarget(null)
    }
  }
  function disposeTile(index) {
    const nodes = stage.tiles.get(index)
    for (const node of nodes) {
      stage.root.remove(node)
      node.geometry.dispose()
    }
    stage.tiles.delete(index)
  }
  function strip(frame) {
    const { t, road, c, reverse, ox, oz } = frame
    const flipped = reverse != null && reverse < road.arc
    const cell = Math.floor((flipped ? road.length - t : t) / span)
    const { root, tiles, cells } = stage
    root.position.set(ox, 0, oz)
    root.rotation.y = -c.angle
    if (cell === stage.cell) return
    // Plant a section per frame on the approach while the original
    // clearing is still visible. A mid-trail resume fills all five now.
    let planted = false
    cells.clear()
    for (const k of tiles.keys()) if (Math.abs(k - cell) > 2) disposeTile(k)
    for (let k = cell - 2; k <= cell + 2; k++) {
      if (!tiles.has(k)) {
        if (planted && frame.weight < 0.5) return
        planted = true
        const first = flipped ? Math.ceil(road.length) - (k + 1) * span : k * span
        const { main, tufts } = plants(frame, k)
        const list = [
          groundStrip(frame, first, stage.soil),
          main,
          tufts,
          mistBanks(frame, first, stage.banks),
        ]
        root.add(...list)
        tiles.set(k, list)
      }
      const tufts = tiles.get(k)[2]
      for (const plant of tufts.sprigs) {
        const key = tileKey(Math.floor(plant.x / meters), Math.floor(plant.z / meters)) + 2
        if (!cells.has(key)) cells.set(key, { sprigs: [] })
        plant.position = tufts.geometry.attributes.position
        cells.get(key).sprigs.push(plant)
      }
    }
    stage.cell = cell
  }
  function clear() {
    if (!active) return
    for (const k of stage.tiles.keys()) disposeTile(k)
    stage.bend(0, null, null)
    stage.cells.clear()
    stage.cell = active = undefined
  }
  function frame(room, path, destination) {
    if (!path) {
      clear()
      return
    }
    prepare()
    if (active?.arc !== path.road.arc) {
      clear()
      active = { arc: path.road.arc }
    }
    const frame = crossingFrame(room, path, destination)
    frame.height = active.height ??= profile(frame)
    frame.surface = (x, z) => {
      const y = frame.height(frame.local(x, z).along)
      return frame.weight === 1 ? y : blend(island.ground(x, z), y, frame.weight)
    }
    strip(frame)
    return frame
  }
  function brush(t, frame, players, quiet) {
    stage.bend(
      t,
      stage.cells,
      frame.weight >= 0.5 ? players : null,
      frame.guest.x,
      frame.guest.z,
      quiet,
      frame,
    )
  }
  function draw(t, frame, quiet) {
    const { root, fog, horizon, banks, target, flat, screen, fade, size } = stage
    const regular = world.fog
    const partial = frame.weight < 1
    const density = 0.5 + 0.5 * Math.sin(frame.t * 0.17)
    fog.color.copy(regular.color).lerp(haze, 0.54)
    fog.density = 0.062 + density * 0.013
    horizon.material.color.copy(fog.color)
    horizon.position.set(0, frame.height(frame.t) + 2, -frame.t)
    banks.uniforms.time.value = quiet ? 0 : t
    try {
      if (partial) {
        engine.getDrawingBufferSize(size)
        const scale = Math.min(1, 1620 / Math.max(size.x, size.y))
        target.setSize(Math.floor(size.x * scale), Math.floor(size.y * scale))
        engine.setRenderTarget(target)
      }
      const within = frame.weight >= 0.5
      landscape.visible = !within
      root.visible = within
      if (within) world.fog = fog
      engine.render(world, eye)
    } finally {
      world.fog = regular
      landscape.visible = true
      root.visible = false
      if (partial) engine.setRenderTarget(null)
    }
    if (!partial) return
    const u = fade.uniforms
    u.stepIn.value = ramp(0, 0.47, Math.min(frame.weight, 1 - frame.weight))
    u.timer.value = quiet ? 0 : t
    u.cloud.value.copy(fog.color)
    u.fromClip.value.multiplyMatrices(eye.matrixWorld, eye.projectionMatrixInverse)
    u.focus.value.set(frame.guest.x, frame.surface(frame.guest.x, frame.guest.z) + 1.12, frame.guest.z)
    engine.render(flat, screen)
    const { near } = stage
    const at = frame.t < frame.road.length / 2 ? 10 : frame.road.length - 10
    const origin = frame.flat(at)
    near.mesh.position.set(origin.x, frame.height(at), origin.z)
    near.mesh.rotation.y = -frame.c.angle
    const bank = frame.survey(at)
    const colors = palette[regionAt(bank.x, bank.z)]
    near.mesh.material.color.setHex(colors[2]).lerp(fog.color, 0.16)
    near.mesh.material.opacity = u.stepIn.value * 0.86
    engine.autoClear = false
    try {
      engine.render(near.scene, eye)
    } finally {
      engine.autoClear = true
    }
  }
  const haze = new T.Color(0x92c5b9)
  return { prepare, frame, brush, draw }
}
