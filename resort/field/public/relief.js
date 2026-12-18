import { softenSun } from './shadows.js'
import { lightField } from './sunlight.js'
import { visibility, landscapeCache } from './stream.js'
import * as T from './three.js'
import { add, seeded, group, tau } from './forms.js'
import { island } from './island.js'
import { width, minX, minZ, pitch, sea, clamp, noise, blend, ramp, regions } from './terrain.js'

function dust() {
  const paper = document.createElement('canvas')
  paper.width = paper.height = 512
  const g = paper.getContext('2d')
  const rand = seeded(551)
  g.fillStyle = '#bababa'
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 12600; i++) {
    const x = rand() * 512,
      z = rand() * 512,
      d = rand() ** 3 * 2.8 + 0.47
    g.fillStyle = rand() > 0.36 ? 'rgba(40,40,40,.23)' : 'rgba(255,255,255,.51)'
    g.beginPath()
    g.ellipse(x, z, d, d * 0.56, rand() * Math.PI, 0, tau)
    g.fill()
    if (i % 31 === 0) {
      g.fillStyle = '#fff8'
      g.fillRect(x - 1, z - 1, d + 2, d + 1)
      g.fillStyle = '#4446'
      g.fillRect(x - 1, z + d - 1, d + 2, 1.2)
    }
  }
  const tex = new T.CanvasTexture(paper)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  return tex
}
export function landMaterial() {
  const grain = dust()
  const m = new T.MeshLambertMaterial({ vertexColors: true })
  m.onBeforeCompile = (shader) => {
    softenSun(shader)
    Object.assign(shader.uniforms, lightField)
    shader.uniforms.sand = { value: grain }
    shader.vertexShader =
      'attribute vec3 street; varying vec3 vStreet; varying vec2 metre;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
  vStreet=street;
  metre=position.xz;`,
      )
    shader.fragmentShader =
      'uniform sampler2D sand,fronds; uniform float drift,canopy,damp; varying vec3 vStreet; varying vec2 metre;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
   float grain=texture2D(sand,metre/7.3).r;
   float fleck=texture2D(sand,metre/2.467).r;
   float paving=vStreet.x;
   float streaks=grain-.66;
   diffuseColor.rgb*=.99+streaks*.59+(fleck-.69)*.31;
   if(paving>.015){
    vec2 q=metre/1.625;
    vec2 seam=abs(fract(q)-.5);
    vec2 blur=max(fwidth(q),vec2(.0005));
    vec2 line=smoothstep(vec2(.489)-blur*.5,vec2(.489)+blur*.5,seam);
    float joint=max(line.x,line.y)*(1.-smoothstep(.055,.27,max(blur.x,blur.y)));
    float pock=fract(dot(floor(q),vec2(.4321,.6874)));
    float brass=1.-smoothstep(.025,.052+blur.y,abs(vStreet.y-2.44));
    float rim=(1.-smoothstep(.071,.13+blur.y,abs(vStreet.y-2.72)))*step(.51,fract((metre.x+metre.y)*.77));
    vec3 stone=diffuseColor.rgb*(.93+pock*.118-joint*.45);
    stone=mix(stone,vec3(.794,.431,.169),max(brass,rim)*.79*(1.-smoothstep(.04,.19,blur.y)));
    diffuseColor.rgb=mix(diffuseColor.rgb,stone,paving);
   }else{
    vec2 leaf=metre+sin(metre.yx*1.071+metre.xy*.79)*.56;
   float sun=texture2D(sand,leaf/43.).r+texture2D(sand,metre/19.).r;
   float brokenLight=.72+.34*smoothstep(1.18,1.42,sun);
   float tread=smoothstep(.14,.67,vStreet.z+.42*streaks);
   vec3 duff=mix(vec3(.82,.91,.92),vec3(1.13,1.043,.956),tread);
   diffuseColor.rgb*=duff*brokenLight*(.965+streaks*(.67+vStreet.z));
   vec2 flicker=.135*sin(drift*.53+metre.yx*.83)+.106*sin(metre*2.67+drift*.38);
   float windowLight=texture2D(fronds,(metre+flicker)/40.).r;
   vec3 pool=mix(vec3(.82,.891,.962),vec3(1.72,1.49,1.13),windowLight);
   diffuseColor.rgb*=mix(vec3(1.),pool,canopy);
   float wash=smoothstep(1.14,1.46,sun+grain*.08);
   float edgeGlint=pow(1.-clamp(dot(normalize(vViewPosition),normalize(vNormal)),0.,1.),2.);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.54,.68,.81),damp);
   diffuseColor.rgb+=damp*edgeGlint*vec3(.123,.207,.243)*wash;
   }`,
      )
  }
  return m
}
const rgb = Array.from({ length: 256 }, (_, i) => Math.pow((i / 255 + 0.055) / 1.055, 2.4))
const palettes = Object.values(regions).map((r) => [r.ground, r.track, r.leaf])
const component = (c, s) => (c >> s) & 255
export function terrainColor(k, x, z, out, atlas = false) {
  const zone = island.strata[k],
    [grass, sand, leaf] = palettes[zone],
    ht = island.heights[k]
  const lane = island.civic[k],
    dist = island.nodes[k],
    way = island.street[k],
    wet = island.verdure[k]
  const plaza = (1 - ramp(9, 11.4, dist)) * (1 - ramp(10.7, 13, lane))
  const paving = Math.max(plaza, 1 - ramp(5.49, 7.48, lane))
  const tide = 1 - ramp(sea + 0.27, sea + 2.52, ht)
  const desert = zone === 8 || zone === 9
  const stripe = 1 - ramp(2.34, 2.54, lane)
  const track = lane < 8 ? 0 : way
  const shade = 1.08 - wet * 0.31
  const pavingColor = z < -16 && x > -10 ? 0x536178 : 0xc79a6d
  for (let i = 0; i < 3; i++) {
    const shift = 16 - 8 * i
    let channel = blend(component(grass, shift), component(leaf, shift), wet * (desert ? 0.145 : 0.46))
    channel = blend(channel * shade, component(sand, shift), track * 0.98)
    channel = blend(channel, component(0xf5cf89, shift), tide * 0.89)
    const brick = blend(
      component(pavingColor, shift),
      component(z < -16 && x > -10 ? 0x333954 : 0x427274, shift),
      stripe,
    )
    channel = blend(channel, brick, paving)
    out[i] = atlas ? channel : rgb[clamp(Math.round(channel), 0, 255)]
  }
  return paving
}
const size = 40
function patch(ix, iz, material) {
  const count = (size + 1) ** 2
  const pos = new Float32Array(count * 3),
    tint = new Float32Array(count * 3),
    normal = new Float32Array(count * 3)
  const details = new Float32Array(count * 3)
  const index = new Uint16Array(size * size * 6)
  const { heights: alt, civic, street } = island
  let j = 0,
    b = 0,
    k = 0,
    highest = -100
  const tone = [0, 0, 0]
  for (let y = iz; y <= iz + size; y++)
    for (let x = ix; x <= ix + size; x++) {
      const n = y * width + x,
        h = alt[n],
        X = minX + x * pitch,
        Z = minZ + y * pitch
      if (h > highest) highest = h
      pos[j] = X
      pos[j + 1] = h
      pos[j + 2] = Z
      let u = alt[n - 1] - alt[n + 1],
        v = alt[n - width] - alt[n + width]
      if (!Number.isFinite(u + v)) u = v = 0
      const s = 1 / Math.sqrt(u * u + v * v + 4 * pitch * pitch)
      normal[j] = u * s
      normal[j + 1] = 2 * pitch * s
      normal[j + 2] = v * s
      details[j] = terrainColor(n, X, Z, tone)
      details[j + 1] = civic[n]
      details[j + 2] = street[n]
      tint.set(tone, j)
      if (x < ix + size && y < iz + size) {
        // The diagonal is the one used by island.sample.
        index[b++] = k
        index[b++] = k + size + 1
        index[b++] = k + 1
        index[b++] = k + 1
        index[b++] = k + size + 1
        index[b++] = k + size + 2
      }
      k++
      j += 3
    }
  if (highest < sea - 0.2) return
  const geo = new T.BufferGeometry()
  for (const [name, attribute] of [
    ['position', pos],
    ['color', tint],
    ['normal', normal],
    ['street', details],
  ])
    geo.setAttribute(name, new T.BufferAttribute(attribute, 3))
  geo.setIndex(new T.BufferAttribute(index, 1))
  geo.computeBoundingSphere()
  const m = new T.Mesh(geo, material)
  m.receiveShadow = true
  return m
}
// Depth tint and moving lace where the rendered tide meets solid land.
function tides(p) {
  const depth = new Uint8Array(width ** 2)
  for (let i = 0; i < depth.length; i++)
    depth[i] = clamp(Math.round((sea - island.heights[i] + 0.53) * 33.6), 0, 255)
  const map = new T.DataTexture(depth, width, width, T.RedFormat)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  const wave = {
    time: { value: 0 },
    night: { value: 0 },
    bathymetry: { value: map },
    extent: { value: new T.Vector3(minX - 0.5 * pitch, minZ - 0.5 * pitch, width * pitch) },
    haze: { value: new T.Color() },
  }
  const material = new T.ShaderMaterial({
    uniforms: wave,
    vertexShader: `varying vec3 pos;
    void main(){vec4 u=modelMatrix*vec4(position,1.);pos=u.xyz;gl_Position=projectionMatrix*viewMatrix*u;}`,
    fragmentShader: `uniform sampler2D bathymetry;
    uniform float time,night;
    uniform vec3 extent,haze;
    varying vec3 pos;
    float wave(vec2 p){
      return .53*sin(p.y+p.x*.24+time*1.13+.8*sin(p.x*.58+time*.7))
       +.33*sin(.61*p.x-1.8*p.y-time*1.32+.54*cos(p.y*1.2-p.x+time*.7))
       +.19*sin(.55*p.x+3.1*p.y-time*2.15);
    }
    void main(){
     vec3 look=normalize(cameraPosition-pos);
     vec2 q=pos.xz;
     float distanceToCamera=distance(cameraPosition,pos);
     float a=wave(q*1.52);
     float b=wave(q.yx*vec2(1.3,2.53)+a*.74);
     float d=texture2D(bathymetry,(q-extent.xy)/extent.z).r;
     float ripple=a+b*.46;
     float foam=d+.028*ripple+.012*sin(time*2.);
     vec3 water=mix(vec3(.13,.74,.66),vec3(.022,.262,.39),smoothstep(.055,.83,d+.065*a));
     water+=vec3(.032,.093,.123)*ripple*.64;
     float glint=smoothstep(.933,1.12,ripple+sin(q.y*21.+time*2.)*.072);
     float fres=pow(clamp(1.-look.y,0.,1.),4.);
     water=mix(water,haze*.84,.63*fres);
     water+=vec3(1.,.855,.53)*glint*(.28+fres*.57);
     float surf=(1.-smoothstep(.071,.107,foam))+.68*(1.-smoothstep(.0,.016,abs(foam-.152)))*smoothstep(-.5,.4,a);
     water=mix(water,vec3(.82,1.,.914),clamp(surf,0.,.94));
     water*=1.-night*.54;
     gl_FragColor=vec4(mix(water,haze,smoothstep(80.,229.,distanceToCamera)),1.);
     #include <colorspace_fragment>
    }`,
  })
  const sheet = add(p, new T.Mesh(new T.PlaneGeometry(1540, 1540), material), 0, sea, 0)
  sheet.rotation.x = -Math.PI / 2
  return (t, dark, fog) => {
    wave.time.value = t
    wave.night.value = dark
    wave.haze.value.copy(fog)
  }
}
export function relief(scene) {
  const outer = group(scene)
  const surface = landMaterial(),
    step = size * pitch
  const ocean = tides(outer),
    load = landscapeCache(outer, (i, j) => patch(i * size, j * size, surface))
  const reach = visibility.terrain,
    cells = Math.ceil((reach + 60) / step)
  return (t, level, x, z, dark) => {
    outer.visible = level === 'surface'
    if (!outer.visible) return
    ocean(t, dark, scene.fog.color)
    load(x, z, (request) => {
      const ix = (x - minX) / step,
        iz = (z - minZ) / step
      for (let j = Math.max(0, Math.floor(iz) - cells); j <= iz + cells && j * size < width - 1; j++)
        for (let i = Math.max(0, Math.floor(ix) - cells); i <= ix + cells && i * size < width - 1; i++) {
          request(i + j * width, Math.hypot(i + 0.5 - ix, j + 0.5 - iz) * step, reach, 0, [i, j])
        }
    })
  }
}
