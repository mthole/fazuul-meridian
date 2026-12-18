import * as T from './three.js'
import {
  group,
  add,
  box,
  ring,
  cyl,
  orb,
  rod,
  batch,
  seeded,
  destroy,
  makeGuest,
  pose,
  brass,
  ink,
  steel,
  ivory,
  tau,
  PI,
} from './forms.js'
import { pool, halo, glass, lettering } from './atelier.js'
import { ease, duration } from './acting.js'
import { artifact } from './relic.js'
import { playCue, announce } from './sound.js'
import { cardinal, portalSide } from './layout.js'

import { floorName as deck, cycle, opened, transit, liftButtons } from './lift.js'
const metal = 0x274653
const gold = '#ffca78'
const ice = '#80fff3'

// A physical carriage with a cut-away back, so the camera and the traveler
// can stay together. The guide rails remain fixed as the landings pass by.
function carriage(scene, data) {
  const dark = data.trip === 'shaft',
    up = data.up,
    dir = up ? -1 : 1
  const lit = dark ? '#f4a379' : ice
  const base = group(scene),
    shaft = group(scene)
  const walls = group(base),
    cage = group(base)
  for (const [r, h, y, c] of [
    [3.17, 0.36, -0.29, metal],
    [3.09, 0.13, -0.08, brass],
    [2.98, 0.052, -0.031, steel],
  ])
    cyl(cage, c, 0, y, 0, r, h, r, 48)
  for (let j = 1; j < 8; j++)
    ring(cage, j === 6 ? lit : j % 2 ? metal : brass, 0, 0, 0, j * 0.398, j === 6 ? 0.027 : 0.013, true)
  for (let i = -6; i <= 6; i++) {
    const a = (i * PI) / 12,
      pillar = group(cage)
    pillar.rotation.y = a
    box(pillar, brass, 0, 0, -1.96, 0.018, 0.009, 2.07)
    if (i % 2 === 0) {
      cyl(pillar, metal, 0, 2.64, -2.87, 0.101, 5.38)
      box(pillar, lit, 0, 2.44, -2.766, 0.036, 4.22, 0.042)
      for (const y of [0.19, 1.03, 4.57]) cyl(pillar, brass, 0, y, -2.87, 0.151, 0.16)
      if (i < 6) {
        const sheet = group(cage)
        sheet.rotation.y = a + PI / 12
        box(sheet, glass('#8dfaf6', 0.078), 0, 2.33, -2.82, 1.45, 4.62, 0.024)
        for (const y of [0.14, 1.04, 4.52])
          box(sheet, y === 1.04 ? brass : metal, 0, y, -2.79, 1.53, 0.093, 0.091)
      }
    }
  }
  for (const y of [4.64, 4.86]) ring(cage, y === 4.64 ? lit : brass, 0, y, 0, 2.862, 0.068, true)
  for (let i = -7; i <= 7; i++) {
    const unit = group(walls)
    unit.rotation.y = i * 0.255
    box(unit, dark ? 0x0e1320 : i % 2 ? 0x163648 : 0x214253, 0, 0, -6.78, 1.91, 110, 0.51)
    box(unit, steel, -0.73, 0, -6.31, 0.177, 110, 0.26)
    if (i % 3 !== 0) box(unit, i % 2 ? gold : lit, -0.73, 0, -6.16, 0.031, 108, 0.04)
    for (let j = -8; j <= 8; j++) {
      const y = 2.1 + j * 4.4
      box(unit, metal, 0, y, -5.94, 1.57, 0.51, 0.48)
      box(unit, j % 2 ? gold : lit, 0, y - 0.051, -5.661, 1.28, 0.055, 0.045)
      if (Math.abs(i) <= 3) {
        box(unit, j % 2 ? 0x864a28 : 0x297f83, 0, y - 0.66, -6.09, 1.68, 0.58, 0.46)
        for (const s of [-1, 0, 1])
          box(unit, j % 2 ? gold : lit, s * 0.367, y - 0.64, -5.819, 0.098, 0.45, 0.036).rotation.z = -0.41
      }
      if (i % 2 === 0) {
        box(unit, ink, 0, y + 1.76, -6.23, 1.02, 2.11, 0.42)
        box(unit, i % 4 ? brass : steel, 0, y + 1.76, -5.98, 0.763, 1.68, 0.184)
      }
    }
  }
  walls.removeFromParent()
  shaft.add(walls)
  // Cast pools of colored light through the glass as the cab passes a floor.
  const lamps = []
  for (const s of [-1, 1]) {
    const column = group(base, s * 1.746, 0, -2.133)
    box(column, ink, 0, 2.49, 0, 0.38, 5.21, 0.288)
    for (let j = 0; j < 7; j++) {
      const q = group(column, 0, 1.32 + j * 0.343, 0.156)
      for (const v of [-1, 1]) box(q, lit, v * 0.076, 0, 0, 0.198, 0.057, 0.044).rotation.z = dir * v * 0.65
      lamps.push([q, j])
    }
    halo(base, s * 1.665, 3.07, -1.91, lit, 2.3, 3.8, 0.19)
    for (let i = -6; i <= 6; i++)
      halo(shaft, s * 2.78, 2.49 + i * 5.1, -3.79, i % 2 === 0 ? lit : gold, 5, 2, 0.45)
  }
  const sign = group(base, 0, 3.49, -2.78)
  box(sign, ink, 0, 0, 0, 2.55, 0.814, 0.263)
  lettering(sign, up ? '▲  UP' : '▼  DOWN', 0, 0, 0.149, 2.31, 3.45, '#0b1b27', lit)
  pool(base, 0, 0.026, 0, lit, 7, 6, 0.37)
  batch(cage, false)
  batch(walls, false)
  return (u, motion) => {
    shaft.position.y = dir * (ease(0.11, 0.9, u) - 0.5) * (motion ? 34 : 0)
    for (const [q, j] of lamps) q.visible = !motion || (j * dir + 14 + Math.floor(u * 24)) % 7 < 4
    const v = Math.sin(PI * u)
    base.position.y = motion ? Math.sin(4 * PI * u) * v * 0.042 : 0
  }
}

const inks = {
  board: ['#f89dfc', '#84faff', 0x542869],
  exit: ['#c99eff', '#fff3ba', 0x542869],
  sail: ['#fe9ff0', '#a39aff', 0x361549],
  jump: ['#9dffdc', '#fadd91', 0x154955],
  cross: ['#77e8ff', '#ffe5a4', 0x242753],
  flight: ['#ffc08a', '#e6fcff', 0x295372],
  beacon: ['#ffc76c', '#94fff4', 0x135364],
}
// The launch passes the striped, ringed world seen from the jungle.
// Latitude, diffuse lighting and the atmospheric edge stay on a 3D sphere.
function departure(scene) {
  const system = group(scene, -2, 2.08, -18)
  system.rotation.z = 0.279
  const material = new T.ShaderMaterial({
    vertexShader: `
      varying vec3 point;
      varying vec3 n;
      void main(){
        point=position;
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 point;
      varying vec3 n;
      void main(){
        vec3 p=normalize(point), N=normalize(n);
        float lat=p.y+.009*sin(13.*p.x+5.*p.z)+.004*sin(p.x*26.-p.z*13.8);
        float band=.5+.32*sin(lat*23.)+.11*sin(lat*112.)+.07*sin(lat*163.);
        vec3 ice=mix(vec3(.10,.19,.35),vec3(.49,.68,.79),band);
        float sunset=smoothstep(.39,.62,sin(lat*9.3+.6)*.4+.47+.18*band);
        vec3 rock=mix(ice,mix(vec3(.59,.31,.21),vec3(.95,.704,.45),band),sunset);
        float day=dot(N,normalize(vec3(.8,.65,-.1)));
        float horizon=pow(1.-abs(N.z),3.);
        vec3 color=rock*(.095+1.27*smoothstep(-.19,.64,day));
        color+=vec3(.19,.43,.69)*horizon+vec3(.64,.24,.078)*pow(max(day,0.),4.);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  })
  const planet = add(system, new T.Mesh(new T.SphereGeometry(4.87, 64, 40), material))
  planet.userData.solo = true
  const bands = group(system)
  bands.rotation.x = 1.302
  for (const [r, w, c] of [
    [6.1, 0.064, steel],
    [6.61, 0.316, 0xb0a69c],
    [7.05, 0.088, ivory],
    [7.26, 0.045, brass],
    [7.58, 0.182, 0xfed59f],
    [8.23, 0.063, 0x6cb5c9],
    [8.56, 0.031, ivory],
  ])
    ring(bands, c, 0, 0, 0, r, w)
  halo(system, 4.03, 2.88, -0.63, '#ffe7bc', 12, 12, 0.65)
  halo(system, 4.01, 2.88, 0, '#ffe8b6', 4, 4, 0.93)
  orb(system, '#fff6c9', 4.09, 2.81, 0, 0.38)
  const shuttle = group(scene)
  const hull = group(shuttle)
  orb(hull, ivory, 0, 0, 0, 0.71, 0.36, 1.41)
  orb(hull, ink, 0, 0.216, -0.441, 0.46, 0.316, 0.66)
  box(hull, '#93fff4', 0, 0.36, -0.19, 0.81, 0.061, 0.073)
  for (const s of [-1, 1]) {
    const wing = group(hull, s * 0.78, 0, 0.31)
    wing.rotation.y = -s * 0.38
    box(wing, brass, 0, 0, 0, 1.77, 0.156, 0.69)
    box(wing, 0x9e4938, s * 0.66, 0.18, 0, 0.107, 0.5, 0.68).rotation.z = -s * 0.5
    const motor = group(hull, s * 0.459, -0.063, 0.843)
    for (const [z, r, c] of [
      [0, 0.279, steel],
      [0.39, 0.228, ink],
      [0.51, 0.139, '#ffceb3'],
      [0.55, 0.091, '#fffcec'],
    ])
      cyl(motor, c, 0, 0, z, r, 0.173).rotation.x = PI / 2
    halo(motor, 0, 0, 0.65, '#fe9877', 2.57, 2.57, 0.92)
    orb(motor, glass('#ffc291', 0.68, true), 0, 0, 1.07, 0.098, 0.099, 0.61)
  }
  batch(hull, false)
  return (t) => {
    planet.rotation.y = t * 0.41
    system.position.x = -1.58 + t * 1.28
    shuttle.position.set(1.78 - 2.06 * t, 1.98 + 3.96 * t, -2.9 - 12.76 * t)
    shuttle.rotation.set(0.22, 0.26, -0.34 + t * 0.6)
    shuttle.scale.setScalar(0.83 - 0.24 * t)
    system.position.y = 3.02 - t * 1.83
  }
}

function transferCargo(scene, trip, first) {
  const platform = group(scene)
  const small = artifact(platform, trip === 'cross' ? 117 : 61)
  const lit = trip === 'cross' ? '#cfffa6' : '#79fff5'
  const rings = [0, 1, 2].map((i) =>
    ring(platform, glass(lit, 0.73, true), 0, 0.25 * (i - 1), 0, 0.54, 0.014, true),
  )
  halo(platform, 0, 0, -0.21, lit, 2.24, 2.24, 0.51)
  return (t) => {
    platform.position.set(
      first ? 0.22 : 1.13,
      first ? 1.736 : 1.95 + 0.14 * Math.sin(t * tau),
      first ? -1.795 : -0.641,
    )
    small.rotation.y = t * tau * 0.72
    small.rotation.z = 0.116 * Math.sin(t * tau)
    platform.scale.setScalar((first ? 0.54 : 0.94) * ease(0.023, 0.226, t) * (1 - ease(0.676, 0.992, t)))
    for (const [i, q] of rings.entries()) q.rotation.x = PI / 2 + 0.31 * Math.sin(i + tau * t)
  }
}

// White docking rim, pulsing violet egg, then the view through its oculus.
// The far stars drift much less than the ribs passing close to the port.
function conduit(scene, data, first) {
  const { trip } = data
  const launch = trip === 'flight'
  const choreography = launch
    ? departure(scene)
    : ['jump', 'cross'].includes(trip)
      ? transferCargo(scene, trip, first)
      : null
  const [c, d, paint] = inks[trip] || inks.jump
  const cabin = ['board', 'exit', 'sail'].includes(trip)
  const ringway = trip === 'board' || trip === 'exit'
  const back = group(scene),
    deck = group(scene),
    drum = group(scene, 0, 1.73, -2.05)
  const rand = seeded(646)
  const radius = 3.54
  const bulb = group(deck)
  for (let i = 0; i < 32; i++) {
    const s = group(bulb, 0, 1.73, -2.41)
    s.rotation.z = (i * tau) / 32
    const thickness = i % 4 === 0 ? 0.39 : 0.18
    if (cabin) {
      box(s, ringway ? ivory : paint, 0, 4.82, -0.49, 1.381, 3.68, 1.04)
      box(s, i % 4 === 0 ? brass : metal, 0, 5.46, 0.091, thickness, 4.97, 0.19)
      box(s, i % 4 === 0 ? c : d, 0, 4.61, 0.21, 0.037, 3.06, 0.063)
      orb(s, metal, 0, 3.271, 0.25, 0.113)
      orb(s, i % 2 ? c : d, 0, 3.271, 0.328, 0.064)
    }
    if (i % 4 === 0)
      halo(
        deck,
        Math.sin((tau * i) / 32) * 3.05,
        1.73 + Math.cos((tau * i) / 32) * 3.05,
        -1.79,
        c,
        3.27,
        3.27,
        0.34,
      )
  }
  for (let i = 0; i < 5; i++)
    ring(
      bulb,
      [c, metal, brass, d, paint][i],
      0,
      1.73,
      -2.09 - i * 0.08,
      2.89 + i * 0.071,
      [0.03, 0.086, 0.09, 0.017, 0.126][i],
    )
  const floor = group(deck)
  cyl(floor, paint, 0, -0.188, 0, 3.61, 0.36, 3.61, 48)
  for (let j = 1; j < 7; j++)
    ring(floor, j === 5 ? c : j === 6 ? brass : metal, 0, 0.002, 0, j * 0.555, 0.021, true)
  pool(deck, 0, 0.021, 0, c, 7, 5, 0.413)
  for (let j = -2; j <= 2; j++) {
    const s = group(deck, j * 1.72, 0, -1.96 + Math.abs(j) * 0.21)
    if (cabin && Math.abs(j) > 0) {
      box(s, paint, 0, 0.31, 0, 1.94, 0.68, 0.455)
      box(s, c, 0, 0.59, 0.232, 1.13, 0.053, 0.026)
    }
  }
  for (let i = 0; i < 56; i++) {
    const q = group(drum)
    q.rotation.z = (i * tau) / 56
    box(q, i % 7 ? d : c, 0, radius - 0.46, 0.15, i % 7 ? 0.036 : 0.09, i % 7 ? 0.133 : 0.31, 0.12)
  }
  const core = group(back, 0, 1.73, -62)
  for (let i = 0; i < 7; i++) {
    const x = rand() * 43 - 21,
      y = rand() * 31 - 15
    halo(core, x, y, -rand() * 8, i % 2 ? d : c, 33 + rand() * 39, 12 + rand() * 21, 0.148)
  }
  for (let i = 0; i < 741; i++) {
    const a = rand() * tau,
      r = Math.pow(rand(), 0.68) * 65,
      z = rand() * 23
    const size = 0.018 + rand() * 0.105
    box(core, i % 4 ? '#fffbe7' : i % 3 ? c : d, Math.cos(a) * r, Math.sin(a) * r, -z, size, size, 0.04)
  }
  const flow = group(scene, 0, 1.73)
  for (let i = 0; i < (launch ? 21 : 285); i++) {
    const a = rand() * tau,
      r = 1.5 + rand() * 7.9
    box(
      flow,
      i % 7 ? (i % 3 ? c : d) : '#fffbe6',
      Math.sin(a) * r,
      Math.cos(a) * r,
      -5 - rand() * 83,
      0.011 + rand() * 0.014,
      0.017,
      rand() * 3 + 0.35,
    )
  }
  const ribs = []
  for (let i = 0; i < (launch ? 0 : 13); i++) {
    const q = group(scene, 0, 1.73, 0),
      size = 3.24 + rand() * 0.6
    ring(q, i % 3 ? paint : metal, 0, 0, 0, size, 0.23)
    ring(q, i % 2 ? c : d, 0, 0, 0.116, size - 0.179, 0.035)
    for (let n = 0; n < 12; n++) {
      const g = group(q)
      g.rotation.z = (n * tau) / 12
      box(g, n % 3 ? d : c, 0, size - 0.04, 0.229, 0.33, 0.13, 0.087)
      if (n % 3 === 0) box(g, paint, 0, size + 0.49, 0, 0.56, 0.96, 0.24)
    }
    batch(q, false)
    ribs.push(q)
  }
  batch(bulb, false)
  batch(floor, false)
  batch(core, false)
  batch(flow, false)
  batch(drum, false)
  return (u, motion) => {
    const t = motion ? ease(0, 1, u) : 0.41
    choreography?.(t)
    const progress = trip === 'exit' ? 1 - t : t
    for (let j = 0; j < ribs.length; j++) {
      const q = ribs[j]
      q.position.z = -3.67 - ((j * 4.97 + 64.61 * (1 - progress)) % 64.61)
      q.rotation.z = (j + progress * 13) * 0.117
    }
    drum.rotation.z = t * 1.34
    flow.position.z = t * 44
    flow.rotation.z = t * 0.29
    core.rotation.z = -t * 0.13
    back.position.x = (t - 0.5) * 3.8
  }
}

// Keep rendering both ends live. The scene changes underneath the vehicle
// only while it completely fills the frame. No snapshot or black loading card.
export function passages(engine, eye, players, reduced) {
  let active
  let tag, meter, percent, waiting
  function progress(u, stalled) {
    const value = Math.floor(u * 100)
    if (meter.value !== value || !percent.textContent) {
      meter.value = value
      percent.textContent = value + '%'
    }
    if (waiting.hidden === stalled) waiting.hidden = !stalled
  }
  function start(m, id, room, first) {
    tag = document.getElementById('passage')
    meter = tag.querySelector('progress')
    percent = tag.querySelector('.tripMeter span')
    waiting = tag.querySelector('.tripWait')
    const lift = m.trip === 'lift' || m.trip === 'shaft'
    const moving = m.trip === 'sail'
    const sound = lift ? 'ride' : moving ? 'sail' : m.trip === 'flight' ? 'departure' : 'portal'
    const quiet = reduced.matches
    const scene = new T.Scene()
    scene.background = new T.Color(lift ? 0x0b1c2a : 0x0f0b27)
    add(scene, new T.HemisphereLight(0xfff6ea, 0x91aff7, 1.81))
    add(scene, new T.DirectionalLight(0xffd493, 2.15), 5, 7, 2)
    add(scene, new T.DirectionalLight(lift ? 0x81fbff : 0xf595ff, 2.84), -4, 2, -6)
    const update = lift ? carriage(scene, m) : conduit(scene, m, first)
    const actors = new T.Scene()
    for (const node of scene.children) if (node.isLight) actors.add(node.clone())
    const party = m.crew || (moving ? [...players.keys()] : [])
    const guests = []
    for (const key of [id, ...party.filter((k) => k !== id).slice(0, 8)]) {
      const a = players.get(key)
      if (!a || a.p.afar) continue
      const visitor = makeGuest(actors, a.color, a.zleen)
      visitor.key = key
      if (a.ghost) ring(visitor.root, '#76ffed', 0, 1.368, 0, 0.67, 0.014, true)
      const j = guests.length
      if (j) {
        const relative = a.root.position
          .clone()
          .sub(players.get(id).root.position)
          .applyQuaternion(eye.quaternion.clone().invert())
        const side = lift && party.length === 1 && relative.x < 0 ? -1 : 1
        const angle = side * (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 0.644
        visitor.root.position.set(Math.sin(angle) * 1.95, 0, -Math.cos(angle) * 1.77)
        visitor.root.rotation.y = angle * 0.3
        pool(scene, visitor.root.position.x, 0.038, visitor.root.position.z, '#060818', 1.8, 1.2, 0.7, true)
      } else visitor.root.visible = !first
      visitor.seat = visitor.root.position.clone()
      visitor.facing = visitor.root.rotation.y
      guests.push(visitor)
    }
    pool(scene, 0, 0.04, 0, '#060818', 2.23, 1.56, 0.94, true)
    const mount = new T.PerspectiveCamera(eye.fov, eye.aspect, 0.045, 145)
    const target = new T.WebGLRenderTarget(1, 1, { depthBuffer: true })
    const plane = new T.PlaneGeometry(2, 2)
    const cover = new T.MeshBasicMaterial({
      map: target.texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
    const flat = new T.Scene(),
      screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
    screen.position.z = 1
    flat.add(new T.Mesh(plane, cover))
    const elapsed = moving && !quiet ? -0.51 : 0
    active = {
      scene,
      actors,
      mount,
      update,
      guests,
      id,
      target,
      flat,
      screen,
      cover,
      plane,
      first,
      elapsed,
      sound,
      announcement:
        m.trip === 'lift'
          ? deckVoice[m.to]
          : { sail: 'transport', flight: 'cleared', beacon: 'beacon' }[m.trip],
      lift,
      up: m.up,
      quiet,
      total: quiet ? 0.78 : duration(sound),
      u: 0,
      started: false,
    }
    progress(0, false)
    tag.dataset.trip = m.trip
    tag.querySelector('small').textContent = lift
      ? m.up
        ? '▲  Ascending'
        : '▼  Descending'
      : {
          board: 'Boarding',
          exit: 'Disembarking',
          sail: 'Transporter',
          flight: 'Departure confirmed',
          cross: 'Metastatic transfer',
          jump: 'Rebozo',
          beacon: 'Emergency beacon',
        }[m.trip]
    tag.querySelector('b').textContent = m.destination
    tag.hidden = false
    document.body.classList.add('inTransit')
  }
  function close() {
    if (!active) return
    const { scene, actors, plane, cover, target, u, stop } = active
    // Release the controls before disposing GPU or audio resources. A
    // suspended audio context must never trap a traveler behind Skip.
    active = null
    tag.hidden = true
    document.body.classList.remove('inTransit')
    try {
      if (u < 1) stop?.()
    } finally {
      destroy(actors)
      destroy(scene)
      plane.dispose()
      cover.dispose()
      target.dispose()
    }
  }
  function advance(dt, ready) {
    const a = active
    if (!a) return 0
    a.elapsed += dt
    if (!ready) a.elapsed = Math.min(a.elapsed, a.total * 0.49)
    else if (!a.covered && a.elapsed >= a.total * 0.435) {
      // Even if a long frame straddles the whole changeover, show one
      // fully covered frame with the destination and passengers in place.
      a.elapsed = Math.min(a.elapsed, a.total * 0.55)
      a.covered = true
    }
    if (a.elapsed >= 0 && !a.started) {
      a.started = true
      const stopCue = playCue({ what: a.sound, up: a.up, quiet: a.quiet })
      const stopVoice = a.quiet ? null : announce(a.announcement, a.lift ? 0.83 : 0.29)
      a.stop = () => {
        stopCue?.()
        stopVoice?.()
      }
    }
    a.u = Math.min(1, Math.max(0, a.elapsed / a.total))
    progress(a.u, !ready && a.u >= 0.48)
    return a.u
  }
  function draw(t, world) {
    if (!active || !active.started) return engine.render(world, eye)
    const { mount, first, id, u, quiet, guests, update, target, cover, scene, actors, flat, screen } = active
    const weight = ease(0.015, 0.338, u) * (1 - ease(0.66, 0.995, u))
    if (weight < 0.001) return engine.render(world, eye)
    // Draw every passenger once, on top of both moving environments.
    // A crossfade of two complete scenes would double-expose the helmets.
    // Warm the destination's GPU resources once while the passenger is
    // still fully inside the vehicle, before opening the view onto the deck.
    if (weight < 1 || (!active.prepared && u > 0.536)) {
      if (u > 0.536) active.prepared = true
      const hidden = []
      for (const guest of guests) {
        const o = players.get(guest.key)?.root
        if (o?.visible) {
          o.visible = false
          hidden.push(o)
        }
      }
      try {
        engine.render(world, eye)
      } finally {
        for (const o of hidden) o.visible = true
      }
    }
    const a = players.get(id),
      self = guests[0]
    const drift = quiet ? 0 : Math.sin(u * PI)
    const pos = mount.position
    // In portrait first person the center post used to fill the entire
    // ride. Look through a window between the posts as the bands pass.
    const windowSeat = first && active.lift
    const home = new T.Vector3(
      first ? (windowSeat ? 0.52 : 0) : drift * 0.52,
      first ? 1.7 : 2.56 - drift * 0.26,
      first ? (windowSeat ? 1.21 : 0) : 6.36 - drift * 0.85,
    )
    mount.aspect = eye.aspect
    mount.updateProjectionMatrix()
    pos.copy(home)
    if (windowSeat) mount.lookAt(0.94, 1.986, -2.62)
    else mount.lookAt(0, first ? 1.62 : 1.49, -1.44)
    if (a && self) {
      // At the two joins, match the size and silhouette in the live view.
      const ahead = eye.getWorldDirection(new T.Vector3())
      const yaw = Math.atan2(ahead.x, -ahead.z)
      const axis = new T.Vector3(0, 1, 0)
      const pull = eye.position.clone().sub(a.root.position).applyAxisAngle(axis, yaw)
      const align = 1 - ease(0.02, 0.29, Math.min(u, 1 - u))
      pos.lerp(pull, align)
      mount.quaternion.slerp(new T.Quaternion().setFromAxisAngle(axis, yaw).multiply(eye.quaternion), align)
      for (const guest of guests) {
        const actor = players.get(guest.key)
        if (!actor) continue
        const relative = actor.root.rotation.y + yaw - guest.facing
        guest.root.rotation.y = guest.facing + Math.atan2(Math.sin(relative), Math.cos(relative)) * align
        const offset = actor.root.position.clone().sub(a.root.position).applyAxisAngle(axis, yaw)
        guest.root.position.copy(guest.seat).lerp(offset, align)
      }
      self.root.visible = !first && (a.root.visible || align < 0.25)
    }
    for (const [i, p] of guests.entries()) {
      pose(p, t + i)
      if (!quiet) {
        p.head.rotation.y += Math.sin(u * PI * 2 + 0.62 * i) * 0.33 * drift
        p.arms[0].rotation.x -= 0.36 * drift
        p.elbows[0].rotation.x += 0.71 * drift
        p.body.rotation.x = Math.sin(u * PI * 2) * drift * 0.06
      }
    }
    update(u, !quiet)
    const size = engine.getDrawingBufferSize(new T.Vector2())
    const scale = Math.min(1, 1850 / Math.max(size.x, size.y))
    target.setSize(Math.floor(size.x * scale), Math.floor(size.y * scale))
    try {
      engine.setRenderTarget(target)
      engine.render(scene, mount)
      engine.setRenderTarget(null)
      cover.opacity = weight
      engine.autoClear = false
      engine.render(flat, screen)
      engine.clearDepth()
      engine.render(actors, mount)
    } finally {
      engine.autoClear = true
      engine.setRenderTarget(null)
    }
  }
  return {
    start,
    advance,
    draw,
    close,
    get active() {
      return !!active
    },
  }
}

const go = document.getElementById('liftGo')
export function boarding(room, pack) {
  const panel = document.getElementById('boarding')
  const cab = room?.device.cab
  // The cabin keeps its room number. Show the real landing even after the
  // arrival message has faded, including on reconnect and external calls.
  const exit = room?.id === 351 && portalSide(room)
  panel.classList.toggle('docked', !!exit)
  const button = document.getElementById('liftAction')
  button.hidden = false
  const { text, command, go: early } = liftButtons(room?.id, cab, pack)
  if (early) {
    if (!go.isConnected) panel.append(go)
    go.hidden = false
  } else go.remove()
  panel.dataset.phase = cab?.phase || ''
  if (exit) {
    panel.querySelector('b').textContent = room.exits[exit].title
    panel.querySelector('small').textContent = 'Docked · ' + cardinal[exit].label + ' exit'
    panel.querySelector('button').textContent = 'Step out'
    panel.hidden = false
    return
  }
  panel.hidden = !cab
  if (!cab) return
  const here = cab.at === room.id
  const dest = deck[cab.to]
  const action = pack?.guide
  const count = cab.count + ' aboard'
  let headline = deck[cab.at] + ' → ' + dest
  let caption = 'In use · ' + cab.seconds + 's'
  let progress = cab.left / cycle
  const arrow = cab.to < cab.at ? '▲ ' : '▼ '
  if (cab.phase === 'moving') {
    headline = arrow + dest + ' · ' + cab.next + 's'
    caption = cab.to === room.id ? 'Arriving here' : count + ' · In transit'
    progress = cab.elapsed / transit
  } else if (cab.phase === 'landed') {
    headline = dest
    caption = cab.to === room.id ? 'Doors open · Arrived' : 'Letting riders off'
    progress = 1
  } else if (here) {
    if (cab.phase === 'calling' || cab.phase === 'opening') {
      headline = cab.phase === 'calling' ? 'Lift arriving · ' + cab.next + 's' : 'Doors opening'
      caption = dest + ' · ' + (action === 'board' ? 'Auto-boarding' : 'Meet the lift')
      progress = cab.elapsed / opened
    } else if (cab.phase === 'closing') {
      headline = 'Doors closing'
      caption = arrow + dest + ' · ' + count
    } else {
      headline = arrow + dest + ' · ' + cab.next + 's'
      caption =
        action === 'leave'
          ? 'Stepping out'
          : action === 'board' && !pack.riding
            ? 'Walking in'
            : (cab.next <= 3 ? 'Last call' : 'Doors open') + ' · ' + count
      progress = cab.left / (cycle - opened)
    }
  } else if (cab.to === room.id) caption = 'Leaves ' + deck[cab.at] + ' in ' + cab.seconds + 's'
  panel.querySelector('b').textContent = headline
  panel.querySelector('small').textContent = caption
  button.hidden = !command
  if (command) {
    button.textContent = text
    button.dataset.command = command
  }
  panel.style.setProperty('--remaining', 100 * Math.min(1, progress) + '%')
}

// Only the landing the listener occupies is audible. Pack refreshes, the
// cached street around the corner and incoming player frames stay silent.
const deckVoice = { 293: 'citydeck', 335: 'lowerdeck', 340: 'coildeck' }
let stopMotor, stopVoice
export function landingSound(room, previous, riding) {
  const c = room.device.cab,
    old = previous?.device.cab
  if (!c || room.id !== previous?.id || c.phase !== old?.phase) {
    stopMotor?.()
    if (!c || room.id !== previous?.id) stopVoice?.()
    stopMotor = null
  }
  if (!c || document.hidden || riding || room.id !== previous?.id) return
  if (c.at === room.id) {
    if (c.phase !== old?.phase) {
      if (c.phase === 'calling') stopMotor = playCue('liftCall')
      if (c.phase === 'opening') {
        playCue('liftOpen')
        stopVoice = announce('arriving')
      }
      if (c.phase === 'closing') {
        playCue('liftShut')
        stopVoice = announce('closing')
      }
      if (c.phase === 'moving') stopMotor = playCue('liftAway')
    }
    if (c.phase === 'boarding') {
      if (c.count > old?.count) playCue('liftStep')
      if (c.next <= 3 && c.next !== old?.next) playCue('liftWarn')
    }
  } else if (c.to === room.id && c.phase !== old?.phase) {
    if (c.phase === 'moving') stopMotor = playCue('liftAway')
    if (c.phase === 'landed') {
      playCue('liftOpen')
      stopVoice = announce(deckVoice[room.id])
    }
  }
}
