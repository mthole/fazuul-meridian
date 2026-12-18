import { marker, port } from './mechanisms.js'
import * as T from './three.js'
import {
  add,
  group,
  mesh,
  cyl,
  rod,
  ring,
  box,
  orb,
  brass,
  ivory,
  ink,
  light,
  steel,
  tau,
  PI,
} from './forms.js'
import { stationFor } from './fixtures.js'

// Textures made for one exhibit are owned by the exhibit, including the
// canvases used as screens. The pooled glass, halo and stamp materials are
// immutable, so neither an inspect action nor a deck transition invalidates them.
export function painting(p, x, y, z, w, h, width, height, paint, alpha = false) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  paint(ctx, width, height)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  const material = new T.MeshBasicMaterial({ map: texture, transparent: alpha, depthWrite: !alpha })
  const o = mesh(p, new T.PlaneGeometry(w, h), material, x, y, z)
  o.userData.solo = true
  return o
}
export function lettering(
  p,
  word,
  x,
  y,
  z,
  width,
  ratio = 6,
  bg = '#183238',
  color = '#ffe0a2',
  frame = true,
) {
  return painting(p, x, y, z, width, width / ratio, 512, Math.ceil(512 / ratio), (a, w, h) => {
    a.fillStyle = bg
    a.fillRect(0, 0, w, h)
    if (frame) {
      a.lineWidth = 2
      a.strokeStyle = color
      a.strokeRect(6, 6, w - 12, h - 12)
    }
    a.fillStyle = color
    a.textBaseline = 'middle'
    a.textAlign = 'center'
    a.font = 'bold ' + Math.floor(h * 0.59) + 'px monospace'
    a.fillText(word.toUpperCase(), w / 2, h * 0.54, w - 32)
  })
}
const tinted = new Map()
export function glass(color, opacity = 0.24, shine = false) {
  const key = color + ' ' + opacity + ' ' + shine
  if (!tinted.has(key))
    tinted.set(
      key,
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: shine ? T.AdditiveBlending : T.NormalBlending,
      }),
    )
  return tinted.get(key)
}
let falloff
const stamps = new Map()
function bloom(color, opacity, flat = false, dark = false) {
  if (!falloff) {
    const c = document.createElement('canvas')
    c.width = c.height = 96
    const a = c.getContext('2d'),
      g = a.createRadialGradient(48, 48, 0, 48, 48, 48)
    for (const [n, x] of [
      [0, 1],
      [0.23, 0.66],
      [0.62, 0.15],
      [1, 0],
    ])
      g.addColorStop(n, 'rgba(255,255,255,' + x + ')')
    a.fillStyle = g
    a.fillRect(0, 0, 96, 96)
    falloff = new T.CanvasTexture(c)
  }
  const key = [color, opacity, flat, dark].join()
  if (!stamps.has(key)) {
    const cfg = {
      color,
      opacity,
      transparent: true,
      map: falloff,
      depthWrite: false,
      blending: dark ? T.NormalBlending : T.AdditiveBlending,
    }
    stamps.set(key, flat ? new T.MeshBasicMaterial(cfg) : new T.SpriteMaterial(cfg))
  }
  return stamps.get(key)
}
export function halo(p, x, y, z, c, w, h = w, a = 0.35, soft = false) {
  const o = add(p, new T.Sprite(bloom(c, a, false, soft)), x, y, z)
  o.scale.set(w, h, 1)
  return o
}
const plane = new T.PlaneGeometry(1, 1)
export function pool(p, x, y, z, c, w, h = w, a = 0.47, dark = false) {
  const o = mesh(p, plane, bloom(c, a, true, dark), x, y, z, w, h)
  o.rotation.x = -PI / 2
  return o
}
export function sensor(p, x, y, z, on, c = '#ffdb85', radius = 0.16) {
  const f = group(p, x, y, z)
  ring(f, brass, 0, 0, 0, radius * 1.25, 0.027)
  orb(f, on ? c : 0x203141, 0, 0, 0.006, radius, radius, radius * 0.75)
  if (on) halo(f, 0, 0, radius, c, radius * 5, radius * 5, 0.36)
  else orb(f, c, -radius * 0.3, radius * 0.45, radius * 0.54, radius * 0.2, radius * 0.09, radius * 0.12)
  return f
}
export function frame(p, r, dy = 0) {
  const s = stationFor(r)
  const q = group(p, s.x, dy, s.z)
  q.rotation.y = s.yaw
  return q
}
export function dock(g, r) {
  port(g, 0, 1.77, 0.323)
  const waiting = r.device.stage === 1
  const color = waiting ? '#83fbe8' : '#ffca77'
  for (const side of [-1, 1]) {
    const foot = group(g, side * 0.98, 0, -0.25)
    cyl(foot, ink, 0, 1.42, 0, 0.22, 2.85)
    cyl(foot, brass, 0, 2.61, 0, 0.29, 0.35)
    box(foot, color, 0, 1.37, 0.21, 0.065, 2.18, 0.061)
  }
  box(g, steel, 0, 1.46, -0.28, 2.04, 2.62, 0.45)
  box(g, ivory, 0, 1.62, 0, 1.74, 1.88, 0.17)
  for (let i = 0; i < 4; i++)
    cyl(
      g,
      [brass, steel, brass, ink][i],
      0,
      1.77,
      0.093 + i * 0.055,
      0.571 - i * 0.1,
      0.06,
      0.571 - i * 0.1,
      6,
    ).rotation.x = PI / 2
  for (let j = 0; j < 16; j++) {
    const a = (j * tau) / 16
    rod(
      g,
      j % 3 ? '#edd69a' : ink,
      [Math.sin(a) * 0.39, 1.77 + Math.cos(a) * 0.39, 0.236],
      [Math.sin(a - 0.13) * 0.48, 1.77 + Math.cos(a - 0.13) * 0.48, 0.246],
      0.009,
    )
  }
  lettering(g, waiting ? 'Board' : 'Call', 0, 0.54, 0.07, 1.38, 3.37, '#191d27', color)
  sensor(g, 0, 2.75, 0.035, true, color)
  pool(g, 0, 0.025, 0.42, color, 4, 2, 0.22)
}
export function lift(g, r) {
  const here = r.device.cab?.at === r.id
  const c = here ? '#ffb654' : '#6dfcf5'
  cyl(g, ink, 0, 0.09, 0, 1.83, 0.17, 1.76, 24)
  cyl(g, 0x5c8384, 0, 0.19, 0, 1.59, 0.08, 1.53, 24)
  ring(g, c, 0, 0.23, 0, 1.54, 0.054, true)
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.43,
      x = 1.52 * Math.sin(a),
      z = -1.52 * Math.cos(a)
    rod(g, i % 2 ? brass : steel, [x, 0.21, z], [x, 7.13, z], 0.072)
    if (i < 4)
      box(
        g,
        glass('#bfeaff', 0.15),
        1.51 * Math.sin(a + 0.215),
        1.92,
        -1.51 * Math.cos(a + 0.215),
        0.67,
        3.42,
        0.044,
      ).rotation.y = -a - 0.215
  }
  for (let i = 0; i < 3; i++) {
    const q = group(g, -1.47, 1 + i * 0.55, 0.98)
    q.rotation.y = 0.45
    box(q, ink, 0, 0, 0, 0.73, 0.52, 0.25)
    lettering(
      q,
      ['I', 'II', 'III'][i],
      0,
      0,
      0.135,
      0.599,
      1.6,
      '#152434',
      i === [340, 335, 293].indexOf(r.id) ? '#f6b275' : '#acfafa',
    )
    if ([340, 335, 293][i] === r.device.cab?.to) marker(q, 'switch', 'press', null, [0, 0, 0.149])
  }
  for (const y of [0.36, 3.52, 3.78, 4.69, 5.6, 6.51])
    ring(g, y === 3.52 ? c : brass, 0, y, 0, 1.58, 0.092, true)
  pool(g, 0, 0.239, 0, c, 3.34)
}
export function purpleDesk(p, x, z, office = false) {
  const c = 0x9969bd,
    t = 0xca8feb
  const g = group(p, x, 0, z)
  const w = office ? 2.63 : 6.18,
    d = office ? 1.26 : 1.63
  box(g, c, 0, 1.16, 0, w, 0.22, d)
  box(g, t, 0, 1.28, 0, w - 0.13, 0.038, d - 0.13)
  box(g, c, 0, 0.11, 0, w - 0.22, 0.19, d - 0.15)
  box(g, ink, 0, 0.024, 0, w - 0.03, 0.034, d - 0.06)
  if (office) box(g, 0x644b8e, 0, 0.65, 0, w - 0.3, 0.95, 0.22)
  else {
    for (let i = -4; i <= 4; i++) cyl(g, 0xe8c4f9, i * 0.62, 0.65, 0, 0.072, 1.06)
    for (const side of [-1, 1]) {
      const face = group(g)
      face.rotation.y = side > 0 ? 0 : PI
      box(face, ink, 0, 1.16, d / 2, 4.45, 0.58, 0.08)
      lettering(face, 'Live users have more fun!', 0, 1.16, d / 2 + 0.05, 4.33, 8.87, '#342047', '#ffecb3')
    }
  }
  return g
}

// A sky, canopy or ceiling, and the lit floor reflected about the view
// vector. A procedural environment keeps these mirrors cheap on mobile.
export function mirror(q, radius, h, inside, live) {
  const metal = new T.ShaderMaterial({
    fog: true,
    uniforms: T.UniformsUtils.merge([
      T.UniformsLib.fog,
      { indoors: { value: +inside }, sweep: { value: 0 } },
    ]),
    vertexShader: `
     #include <fog_pars_vertex>
     varying vec3 toEye,up;
     void main(){
       vec4 w=modelMatrix*vec4(position,1.);
       toEye=cameraPosition-w.xyz;
       up=mat3(modelMatrix)*normal;
       vec4 mvPosition=viewMatrix*w;
       gl_Position=projectionMatrix*mvPosition;
       #include <fog_vertex>
     }`,
    fragmentShader: `
     #include <fog_pars_fragment>
     varying vec3 toEye,up;
     uniform float indoors, sweep;
     void main(){
       vec3 n=normalize(up),v=normalize(toEye),d=reflect(-v,n);
       float a=atan(d.z,d.x);
       float b=cos(a*8.);
       vec3 bottom=mix(vec3(.09,.214,.139),vec3(.061,.149,.197),indoors);
       float canopy=indoors>.5?.14:.18+.069*sin(7.*a)+.05*sin(17.*a)+.06*cos(29.*a);
       vec3 sky=mix(vec3(.87,1.,.98),vec3(.19,.52,.767),max(d.y,0.));
       vec3 c=mix(bottom,sky,smoothstep(canopy-.029,canopy+.029,d.y));
       c+=vec3(.34,.21,.14)*smoothstep(.04,.26,-d.y);
       c+=vec3(.41,.568,.669)*smoothstep(.86,.99,b)*smoothstep(.21,.47,d.y);
       c+=.73*exp(-46.*abs(d.y+.02));
       c+=.197*pow(1.-abs(dot(n,v)),.47);
       c+=pow(max(0.,dot(d,normalize(vec3(.432,.654,.21)))),61.);
       if(indoors<.5) {
         float arc=sin(a-sweep*.42);
         float shade=exp(-122.*arc*arc-89.*pow(abs(d.y-.39),2.));
         c=mix(c,vec3(.046,.162,.203),shade*.7);
       }
       gl_FragColor=vec4(c,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
       #include <fog_fragment>
     }`,
  })
  const cap = mesh(q, new T.SphereGeometry(radius, 48, 20, 0, tau, 0, PI / 2), metal, 0, h, 0)
  cap.userData.solo = true
  cap.name = inside ? 'osmotic' : 'mirror'
  if (!inside)
    live.push((t) => {
      metal.uniforms.sweep.value = t
    })
  const lip = ring(q, inside ? '#93faff' : steel, 0, h, 0, radius, 0.026, true)
  if (inside)
    live.push((t) => {
      lip.position.y = cap.position.y = h + Math.cos(t * 1.42) * 0.048
      cap.scale.y = 1
    })
}
