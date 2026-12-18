import { skyline } from './city.js'
import * as T from './three.js'
import {
  add,
  PI,
  tau,
  seeded,
  group,
  box,
  cyl,
  orb,
  gem,
  rod,
  ring,
  brass,
  bone,
  flame,
  ivory,
  ink,
  steel,
  mint,
  light,
  ion,
  batch,
} from './forms.js'

// Far field in camera space. Two light sources, a striped gas giant and
// partially occluded rings, all fixed to compass bearings as the viewer turns.
const skySource = `
varying vec3 viewDir;
uniform float dark;
uniform vec2 cloudDir;
uniform float gale;
uniform float time;
float hash(vec2 q){return fract(sin(dot(q,vec2(41.377,71.79)))*13547.5345);}
float noise(vec2 q){
 vec2 i=floor(q),t=fract(q);t=t*t*(3.-2.*t);
 return mix(mix(hash(i),hash(i+vec2(1,0)),t.x),mix(hash(i+vec2(0,1)),hash(i+1.),t.x),t.y);
}
void main(){
 vec3 v=normalize(viewDir);
 float h=clamp(v.y+.028,0.,1.);
 vec3 low=mix(vec3(1.,.802,.583),vec3(.39,.265,.45),dark);
 vec3 mid=mix(vec3(.365,.722,.794),vec3(.112,.144,.32),dark);
 vec3 high=mix(vec3(.09,.311,.547),vec3(.023,.041,.129),dark);
 vec3 color=mix(low,mid,smoothstep(-.04,.37,h));
 color=mix(color,high,smoothstep(.2,.77,h));
 vec3 sun=normalize(vec3(-1.,.31,.50));
 float s=distance(v,sun);
 color+=vec3(.58,.35,.112)*exp(-3.1*s)*(.95-dark*.42);
 color=mix(color,vec3(1.,.979,.81),1.-smoothstep(.077,.08,s));
 vec2 skyUV=v.xz/max(.042,v.y+.035);
 vec2 st=skyUV*74.;
 float stars=smoothstep(.994,1.,hash(floor(st)))*(1.-smoothstep(.0,.25,length(fract(st)-.5)));
 color+=vec3(stars*(.38+dark)*smoothstep(.16,.32,h));
 vec3 big=normalize(vec3(-1.,.341,-.349));
 vec3 right=normalize(cross(big,vec3(0,1,0))),up=normalize(cross(right,big));
 vec2 u=vec2(dot(v,right),dot(v,up))/.164;
 u=mat2(.948,-.318,.318,.948)*u;
 float r=length(u);
 float halo=pow(max(0.,1.-abs(r-1.)*.75),5.);
 float k=length(vec2(u.x,u.y*4.55));
 float bands=smoothstep(1.22,1.25,k)*(1.-smoothstep(1.98,2.,k))*(.63+.12*sin(k*99.))+
  .2*(1.-smoothstep(.0,.026,abs(k-2.085)));
 bands*=1.-.93*(1.-smoothstep(.0,.05,abs(k-1.695)));
 if(dot(v,big)>.70){
  color+=halo*vec3(.17,.10,.06);
  if(u.y>0.)color=mix(color,vec3(1.,.854,.655),bands);
  if(r<1.){
   vec3 n=vec3(u,sqrt(max(0.,1.-r*r)));
   float lightness=clamp(dot(n,vec3(-.91,.62,.24)),0.,1.);
   float lat=n.y+.044*n.z+.034*noise(n.xy*5.);
   float str=sin(lat*27.)*.45+.23*sin(lat*73.)+.1*sin(lat*144.);
   vec3 planet=mix(vec3(.254,.427,.586),vec3(.975,.717,.557),lightness);
   planet+=str*vec3(.097,.075,.056);
   planet+=pow(r,7.)*vec3(.35,.29,.23);
   color=mix(color,planet,(1.-smoothstep(.983,1.,r))*(.77+dark*.16));
  }
  if(u.y<=0.)color=mix(color,vec3(1.,.913,.773),bands);
 }
 float moon=distance(v,normalize(vec3(-1.,.34,-.764)));
 color=mix(color,vec3(1.,.912,.77),1.-smoothstep(.028,.03,moon));
 if(h>.07){
  vec2 q=skyUV*vec2(1.84,1.35)+vec2(time*.009,0.);
  float clouds=noise(q)*.62+noise(q*2.5)*.255+noise(q*5.8)*.125;
  color=mix(color,mix(vec3(1.,.931,.808),vec3(.54,.46,.69),dark),smoothstep(.59,.81,clouds)*.91*(1.-smoothstep(.23,.49,h))*smoothstep(.07,.13,h));
 }
 // The original room descriptions say which side of the sky turns dark.
 float squall=max(gale,smoothstep(.49,.93,dot(v.xz,cloudDir)));
 if(squall>.001){
   vec2 q=skyUV*vec2(1.47,1.13)+vec2(time*.07,time*.029);
   float scud=noise(q)*.54+noise(q*2.81)*.292+noise(q*4.5)*.166;
   vec3 storm=mix(vec3(.139,.179,.312),vec3(.529,.56,.674),scud);
   color=mix(color,storm,squall*smoothstep(.0,.131,h+scud*.057)*.975);
   color=mix(color,vec3(.384,.404,.514),gale*(1.-smoothstep(.05,.476,h+scud*.11)));
 }
 gl_FragColor=vec4(color,1.);
}
`
export function heavens(scene) {
  const target = new T.Vector2()
  const uniforms = {
    cloudDir: { value: new T.Vector2() },
    gale: { value: 0 },
    dark: { value: 0 },
    time: { value: 0 },
  }
  const sky = add(
    scene,
    new T.Mesh(
      new T.SphereGeometry(198, 32, 20),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms,
        vertexShader: `varying vec3 viewDir;
  void main(){viewDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: skySource,
      }),
    ),
  )
  sky.renderOrder = -100
  const rng = seeded(719)
  const world = group(scene)
  // Salt flats and a skyline of tapering towers, pipes and striated buttes.
  cyl(world, 0xc4835a, 0, -2.94, 0, 155, 1.7, 155, 64)
  for (let i = 0; i < 114; i++) {
    const t = (tau * (i + rng())) / 114,
      r = 82 + 41 * rng(),
      x = Math.sin(t) * r,
      z = Math.cos(t) * r
    const h = 4 + rng() ** 2 * 14,
      rad = 3 + rng() * 6
    const c = [0x9a6061, 0x995e49, 0x955858, 0xc07556][i % 4]
    cyl(world, c, x, h * 0.5 - 3, z, rad, h, rad * 0.6, 7)
    cyl(world, 0xd09365, x, h - 3, z, rad * 0.65, 0.58, rad * 0.6, 7)
    if (i % 3) continue
    const a = group(world, x, h - 3, z)
    cyl(a, 0x65797d, 0, 1.6, 0, 2.1, 4, 1.6, 8)
    cyl(a, bone, 0, 4, 0, 1.5, 2.66, 0.87, 8)
    orb(a, 0x37968e, 0, 5.1, 0, 0.95, 0.71, 0.95)
    cyl(a, brass, 0, 6, 0, 0.13, 3, 0.023)
  }
  for (let i = 0; i < 26; i++) {
    const x = -85 - rng() * 18,
      z = (rng() - 0.5) * 82
    const h = 4 + rng() ** 1.8 * 13
    const a = group(world, x, -1.3, z)
    box(a, i % 2 ? bone : steel, 0, h * 0.5, 0, 3, h, 3.3)
    for (let j = 0; j < 3; j++) box(a, ivory, 0, h - j * 1.16, 0, 3.34, 0.311, 3.8)
    cyl(a, 0x328d81, 0, h + 0.54, 0, 1.6, 1.38, 0.72, 8)
    cyl(a, brass, 0, h + 1.9, 0, 0.11, 3, 0.042)
  }
  batch(world, false)
  const boats = []
  for (let i = 0; i < 4; i++) {
    const b = group(scene)
    orb(b, ivory, 0, 0, 0, 2.46, 0.75, 0.85)
    ring(b, brass, 0, 0, 0, 0.797, 0.095).rotation.y = PI / 2
    box(b, ink, 0, -0.83, 0, 2.3, 0.575, 0.9)
    for (const x of [-0.49, 0, 0.49]) orb(b, light, x, -0.775, 0.46, 0.085)
    rod(b, flame, [-1.64, 0, 0], [-2.91, 0.84, 0], 0.345, 0.115)
    b.scale.setScalar(0.59 + i * 0.174)
    batch(b, false)
    boats.push(b)
  }
  const pts = []
  for (let j = 0; j < 210; j++) pts.push((rng() - 0.5) * 38, rng() * 12, (rng() - 0.5) * 38)
  const dust = new T.BufferGeometry()
  dust.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  const motes = add(
    scene,
    new T.Points(
      dust,
      new T.PointsMaterial({
        color: 0xfff2ad,
        size: 0.048,
        transparent: true,
        opacity: 0.77,
        depthWrite: false,
      }),
    ),
  )
  const city = skyline(scene)
  return (t, camera, night, level, room, ease, shower = 0, still = false) => {
    const cue = room.cue
    if (cue?.type === 'rain') {
      const a = (cue.heading * PI) / 4
      target.set(Math.sin(a), -Math.cos(a))
    } else target.set(0, 0)
    uniforms.cloudDir.value.lerp(target, ease)
    uniforms.gale.value +=
      ((room.zone === 'storm' ? 1 : room.id === 251 ? 0.83 : shower * 0.88) - uniforms.gale.value) * ease
    city(t, level, camera.position, room)
    uniforms.time.value = t
    uniforms.dark.value = night
    sky.position.copy(camera.position)
    const { x, z } = camera.position
    world.visible = !['surface', 'return', 'limbo'].includes(level)
    sky.visible = !['limbo', 'return'].includes(level)
    world.position.set(x * 0.948, 0, z * 0.948)
    motes.position.set(x, 0, z)
    boats.forEach((b, i) => {
      b.visible = level === 'surface'
      const a = t * 0.026 + i * 1.89 - PI * 0.54
      b.position.set(
        x * 0.88 + Math.sin(a) * 36,
        Math.max(0, camera.position.y - 3) + 15 + i * 1.75 + Math.sin(t * 0.52 + i) * 0.69,
        z * 0.88 + Math.cos(a) * 36,
      )
      b.rotation.y = a
    })
    motes.visible = !still && room.zone !== 'jungle' && room.zone !== 'storm'
    motes.rotation.y = t * 0.032
    motes.position.y = camera.position.y - 4 + Math.sin(t * 0.65) * 0.42
  }
}
