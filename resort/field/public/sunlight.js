import * as T from './three.js'
import { seeded, add } from './forms.js'
import { ground, island } from './island.js'
import { portable } from './stream.js'
import { regionAt, sea } from './terrain.js'
import { forecast } from './climate.js'

// A repeated tile of openings through the crown. The texture on the soil
// and the shafts above it use the very same light-space coordinates.
const span = 40
const openings = []
const seed = seeded(9437)
for (let i = 0; i < 4; i++)
  for (let j = 0; j < 4; j++) {
    const x = (i + 0.25 + 0.5 * seed()) * 10,
      z = (j + 0.25 + 0.5 * seed()) * 10
    const radius = 1.9 + seed() * 2.56
    openings.push([x, z, radius])
    if (seed() > 0.44) openings.push([x + radius * 0.84, z + radius * 0.57, radius * 0.332])
  }
function crownMap() {
  const paper = document.createElement('canvas')
  paper.width = paper.height = 512
  const a = paper.getContext('2d')
  a.fillStyle = '#000'
  a.fillRect(0, 0, 512, 512)
  a.scale(512 / span, 512 / span)
  const random = seeded(217)
  for (const [x, z, r] of openings) {
    for (let k = 0; k < 56; k++) {
      const angle = random() * Math.PI * 2,
        d = Math.sqrt(random()) * r
      const X = x + Math.sin(angle) * d,
        Z = z + Math.cos(angle) * d
      const size = 0.23 + random() * 0.58
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const px = X + i * span,
            pz = Z + j * span
          if (px < -5 || pz < -5 || px > span + 5 || pz > span + 5) continue
          const f = a.createRadialGradient(px, pz, 0, px, pz, size * 1.36)
          f.addColorStop(0, 'rgba(255,255,255,.88)')
          f.addColorStop(0.51, 'rgba(255,255,255,.64)')
          f.addColorStop(1, 'rgba(255,255,255,0)')
          a.fillStyle = f
          a.fillRect(px - 1.5, pz - 1.5, 3, 3)
        }
    }
  }
  const texture = new T.CanvasTexture(paper)
  texture.flipY = false
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.anisotropy = 2
  return texture
}
export const lightField = {
  fronds: { value: crownMap() },
  canopy: { value: 0 },
  damp: { value: 0 },
  drift: { value: 0 },
}

// Meshes are conservative bounds. Integrate along the viewing ray through
// a soft-edged, angled column. The beam fades at the base, at the canopy,
// and around the camera. All the columns share one draw call.
function sunbursts(scene) {
  const shader = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      power: { value: 0 },
      grain: lightField.fronds,
      drift: lightField.drift,
      hue: { value: new T.Color(0xffebaf) },
    },
    vertexShader: `
    varying vec3 entry,base;
    varying float radius;
    void main(){
      vec4 pos=instanceMatrix*vec4(position,1.);
      entry=pos.xyz; base=instanceMatrix[3].xyz; radius=instanceMatrix[0].x;
      gl_Position=projectionMatrix * modelViewMatrix * pos;
    }`,
    fragmentShader: `
    uniform float power,drift;
    uniform vec3 hue;
    uniform sampler2D grain;
    varying vec3 entry,base;
    varying float radius;
    void main(){
      vec3 d=normalize(entry-cameraPosition);
      vec2 lean=vec2(-.66,.49);
      vec2 v=d.xz-lean*d.y;
      vec3 off=entry-base;
      vec2 loc=off.xz-lean*off.y;
      float path=max(0.,-dot(loc,v)/max(.007,dot(v,v)));
      vec2 nearPoint=loc+v*path;
      float y=off.y+d.y*path;
      float k=max(0.,1.-dot(nearPoint,nearPoint)/(radius*radius));
      float mist=smoothstep(-.27,2.1,y)*(1.-smoothstep(8.,15.,y));
      float visibility=smoothstep(2.,5.,distance(cameraPosition,entry))
                    *(1.-smoothstep(17.,36.,length(cameraPosition.xz-base.xz)));
      vec2 uv=(base.xz+nearPoint+vec2(.16*sin(drift*.47+base.x),.096*cos(drift*.57+base.y)))/40.;
      float gap=texture2D(grain,uv).r;
      float body=k*k*mist*visibility*(.33+gap*.86);
      gl_FragColor=vec4(hue,power*body*min(1.6,.954/max(length(v),.1)));
      #include <colorspace_fragment>
    }`,
  })
  const geometry = new T.CylinderGeometry(1, 1, 1, 14, 1, false)
  geometry.translate(0, 0.5, 0)
  const cap = openings.length * 9
  const shafts = add(scene, new T.InstancedMesh(geometry, shader, cap))
  shafts.name = 'Light through leaves'
  shafts.frustumCulled = false
  const m = new T.Matrix4()
  const cool = new T.Color(0x95eeff)
  let lastX = Infinity,
    lastZ = Infinity
  return (x, z, k, high) => {
    const cx = Math.floor(x / span),
      cz = Math.floor(z / span)
    shafts.visible = k > 0.008
    if (!shafts.visible) return
    shader.uniforms.power.value = 0.172 * k
    shader.uniforms.hue.value.setHex(0xffe6a5).lerp(cool, high)
    // The shader reaches zero at 36 metres from the camera. Keep a
    // guard band, including the space behind a long chase camera, and
    // repack only after moving two metres. A pan needs no extra work.
    if ((x - lastX) ** 2 + (z - lastZ) ** 2 < 4) return
    lastX = x
    lastZ = z
    let count = 0
    for (let i = cx - 1; i <= cx + 1; i++)
      for (let j = cz - 1; j <= cz + 1; j++) {
        for (const [u, v, r] of openings) {
          const X = i * span + u,
            Z = j * span + v
          if ((X - x) ** 2 + (Z - z) ** 2 > 39 ** 2) continue
          const Y = ground(X, Z)
          if (Y < sea + 0.04 || island.sample(island.civic, X, Z) < 10) continue
          const h = 15.6,
            R = r * 0.915
          m.set(R, -0.66 * h, 0, X, 0, h, 0, Y - 0.4, 0, 0.49 * h, R, Z, 0, 0, 0, 1)
          shafts.setMatrixAt(count++, m)
        }
      }
    shafts.count = count
    shafts.instanceMatrix.needsUpdate = true
  }
}
// Windborne gold and pearl pollen and rain stay in surveyed space. A tile
// wraps only outside the visible radius. No CPU particle loop per frame.
function particles(scene, rain) {
  const count = rain ? (portable ? 572 : 1060) : portable ? 292 : 590
  const random = seeded(rain ? 719 : 320)
  const geo = new T.BufferGeometry()
  const data = [],
    edge = []
  for (let i = 0; i < count; i++) {
    const x = random(),
      y = random(),
      z = random()
    data.push(x, y, z)
    if (rain) {
      data.push(x, y, z)
      edge.push(0, 1)
    } else edge.push(0)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(data, 3))
  geo.setAttribute('end', new T.Float32BufferAttribute(edge, 1))
  const m = new T.ShaderMaterial({
    uniforms: { ticks: { value: 0 }, strength: { value: 0 }, low: { value: 0 }, pointSize: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: rain ? T.NormalBlending : T.AdditiveBlending,
    defines: rain ? { RAIN: 1 } : {},
    vertexShader: `
    uniform float ticks,low,strength,pointSize;
    attribute float end;
    varying float intensity;
    varying vec3 tone;
    void main(){
      float a=position.z*112.5;
      #ifdef RAIN
        vec2 size=vec2(30.);
        vec2 offset=position.xz*size-vec2(4.32,-.75)*ticks;
        float y=15.-mod(position.y*17.+ticks*15.5+a,17.);
        y+=.467*end;
        offset+=vec2(.13,-.022)*end;
      #else
        vec2 size=vec2(35.);
        vec2 offset=position.xz*size+vec2(.237*ticks+1.45*sin(ticks*.38+a),.82*cos(ticks*.41+a));
        float y=.12+position.y*position.y*9.8+.62*sin(ticks*.8+a);
      #endif
      vec2 delta=mod(offset-cameraPosition.xz+size*.5,size)-size*.5;
      vec3 pos=vec3(delta.x+cameraPosition.x,low+y,delta.y+cameraPosition.z);
      vec4 eye=modelViewMatrix*vec4(pos,1.);
      gl_Position=projectionMatrix*eye;
      float dist=length(eye.xyz);
      intensity=strength*(1.-smoothstep(9.,size.x*.48,length(delta)))*smoothstep(.85,2.61,dist);
      #ifdef RAIN
        intensity*=.548*(.4+.6*position.x)*(.29+.71*end)*smoothstep(-2.,0.,y);
        tone=vec3(.67,.864,.994);
      #else
        intensity*=.67+.33*sin(a+ticks*1.26);
        tone=mix(vec3(1.,.656,.201),vec3(1.,.954,.806),position.y);
        gl_PointSize=clamp(pointSize*(.65+.62*position.z)/(dist+.3),1.54,8.);
      #endif
    }`,
    fragmentShader: `
    varying float intensity;
    varying vec3 tone;
    void main(){
      float a=intensity;
      #ifndef RAIN
        float d=length(gl_PointCoord-.5);
        a*=1.-smoothstep(.057,.5,d);
      #endif
      gl_FragColor=vec4(tone,a);
    }`,
  })
  const mesh = add(scene, rain ? new T.LineSegments(geo, m) : new T.Points(geo, m))
  mesh.name = rain ? 'Passing shower' : 'Windborne pollen'
  mesh.frustumCulled = false
  return (t, y, level, still) => {
    mesh.visible = level > 0.009 && !(rain && still)
    if (!mesh.visible) return
    m.uniforms.ticks.value = still ? 12 : t
    m.uniforms.low.value = y
    m.uniforms.strength.value = level
    m.uniforms.pointSize.value = Math.min(57, Math.max(innerHeight, innerWidth) * 0.041)
  }
}

function impacts(scene) {
  const n = portable ? 38 : 84
  const geo = new T.RingGeometry(0.85, 1, 12)
  geo.rotateX(-Math.PI / 2)
  const mat = new T.MeshBasicMaterial({
    color: 0xb1efff,
    transparent: true,
    opacity: 0.31,
    depthWrite: false,
  })
  const ripples = add(scene, new T.InstancedMesh(geo, mat, n))
  ripples.frustumCulled = false
  ripples.name = 'Rain on the path'
  const random = seeded(9393),
    dummy = new T.Object3D()
  const positions = Array.from({ length: n }, () => ({ cycle: null, seed: random() }))
  return (t, x, z, weight) => {
    ripples.visible = weight > 0.036
    if (!ripples.visible) return
    mat.opacity = 0.37 * weight
    for (let i = 0; i < n; i++) {
      const p = positions[i],
        now = t * 2.71 + p.seed,
        cycle = Math.floor(now)
      if (cycle !== p.cycle || Math.abs(p.x - x) > 14 || Math.abs(p.z - z) > 14) {
        p.cycle = cycle
        p.x = x + (random() - 0.5) * 16
        p.z = z + (random() - 0.5) * 16
        p.y = ground(p.x, p.z)
        p.pitch = -Math.atan2(ground(p.x, p.z + 0.24) - p.y, 0.24)
        p.roll = Math.atan2(ground(p.x + 0.24, p.z) - p.y, 0.24)
      }
      const u = now - cycle
      const radius = 0.031 + 0.15 * u
      dummy.position.set(p.x, p.y + 0.028, p.z)
      dummy.rotation.set(p.pitch, 0, p.roll)
      dummy.scale.setScalar(radius)
      dummy.updateMatrix()
      ripples.setMatrixAt(i, dummy.matrix)
    }
    ripples.instanceMatrix.needsUpdate = true
  }
}
// Open ground has much less haze to catch the light. Dampen transitions
// between adjacent climates so a turn in a path never flips the sky.
const cover = {
  port: 0.31,
  wall: 0.46,
  coast: 0.28,
  glass: 0.87,
  crown: 0.94,
  high: 0.72,
  veil: 0.4,
  dawn: 0.68,
  rust: 0.82,
  salt: 0.52,
}
export function canopy(scene, camera) {
  const rays = sunbursts(scene),
    gold = particles(scene, false),
    rain = particles(scene, true),
    splashes = impacts(scene)
  const weather = { rain: 0, wet: 0, beams: 0, pollen: 0, cool: 0 }
  let level
  return (room, t, clock, x, z, y, ease, still, inside) => {
    const want = forecast(room, clock, x, z)
    const underground = room.center.level !== 'surface'
    const mix = level !== room.center.level || inside || underground ? 1 : ease
    level = room.center.level
    const region = regionAt(x, z)
    want.beams *= ['vista', 'glint'].includes(room.cue?.type) ? 0.22 : cover[region]
    want.cool = ['glass', 'high', 'crown'].includes(region) ? 1 : 0
    for (const k of ['rain', 'wet', 'beams', 'pollen', 'cool']) {
      weather[k] += ((inside || underground ? 0 : want[k]) - weather[k]) * mix
    }
    const strength = weather.beams * (1 - 0.97 * weather.rain)
    lightField.drift.value = still ? 0 : t
    lightField.damp.value = weather.wet
    lightField.canopy.value = strength
    rays(camera.position.x, camera.position.z, strength, weather.cool)
    gold(t, y, weather.pollen * (1 - weather.rain), still)
    rain(t, y, weather.rain, still)
    splashes(t, x, z, still ? 0 : weather.wet)
    // Silence any passing shower immediately if a directional clue takes over.
    weather.audio = want.rain > 0 ? weather.rain : 0
    return weather
  }
}
