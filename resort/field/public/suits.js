import { makeGuest, destroy, ring, ion, light, PI } from './forms.js'
import { ease, envelope } from './acting.js'

// Keep a single animated skeleton. Replace it at the narrowest point of
// the column and keep this guest's world position and input throughout.
function replace(a) {
  const old = a.root,
    small = !!a.p.zleen
  const next = makeGuest(old.parent, a.color, small)
  next.root.position.copy(old.position)
  next.root.quaternion.copy(old.quaternion)
  next.root.visible = old.visible
  destroy(old)
  Object.assign(a, next, { zleen: small, veil: null })
  if (a.ghost) veil(a, 1)
}
export function changeSuit(a, room, small) {
  if (!a || room !== 336) return
  a.shift = { start: performance.now() / 1000, room, small }
}
export function costume(a, t, room, quiet) {
  const shift = a.shift
  if (!shift) return
  const f = (t - shift.start) / 1.46
  if (shift.room !== room || f >= 1) {
    a.shift = null
    a.root.scale.setScalar(1)
    if (!!a.p.zleen !== a.zleen) replace(a)
    return
  }
  if (f >= 0.473 && !!a.p.zleen !== a.zleen) replace(a)
  // No scale or translation accumulates between renders.
  const squish = envelope(f, 0.449, 0.501)
  const width = 1 - squish * (quiet ? 0.12 : 0.76)
  a.root.scale.set(width, 1 - 0.37 * squish, width)
}
export function liftSuit(a, t, quiet) {
  if (!a.shift) return
  const p = (t - a.shift.start) / 1.46,
    k = envelope(p, 0.448, 0.5)
  const y = (quiet ? 0.14 : 1.62) * k
  a.body.position.y += y
  if (a.zleen && !quiet) a.body.rotation.z += PI * 2 * ease(0.461, 0.936, p)
  for (const [i, leg] of a.legs.entries())
    leg.position.y += y + (!quiet && i ? 0.33 * Math.sin(Math.PI * ease(0.59, 0.922, p)) : 0)
}

// A local dither keeps the wearer legible without changing any shared suit
// material or giving the camera access to a hidden player's new position.
function veil(a, value = 0) {
  if (a.veil) return a.veil
  const materials = new Map(),
    old = []
  const limit = { value },
    floor = { value: 0 }
  const band = ring(a.root, ion, 0, 0.1, 0, 0.719, 0.017, true)
  const inner = ring(a.root, light, 0, 0.1, 0, 0.526, 0.013, true)
  a.root.traverse((o) => {
    if (o === band || o === inner || !o.isMesh) return
    const original = o.material
    old.push([o, original])
    if (!materials.has(original)) {
      const coat = original.clone()
      coat.onBeforeCompile = (shader, renderer) => {
        original.onBeforeCompile(shader, renderer)
        shader.uniforms.phaseLimit = limit
        shader.uniforms.baseHeight = floor
        shader.vertexShader =
          'varying float visorHeight;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            `#include <project_vertex>
          visorHeight=(modelMatrix*vec4(transformed,1.)).y;`,
          )
        shader.fragmentShader =
          'varying float visorHeight; uniform float phaseLimit,baseHeight;\n' +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
          float v=visorHeight-baseHeight;
          if(v<phaseLimit*2.65){
            float cell=mod(floor(gl_FragCoord.x*.5)+floor(gl_FragCoord.y*.5)*3.,5.);
            if(cell<3.)discard;
            outgoingLight=mix(outgoingLight,vec3(.13,.84,.79),.56);
          }
          #include <opaque_fragment>`,
          )
      }
      materials.set(original, coat)
    }
    o.material = materials.get(original)
  })
  const release = () => {
    for (const [o, mat] of old) o.material = mat
    for (const mat of materials.values()) mat.dispose()
  }
  a.root.userData.release = release
  a.veil = {
    amount: value,
    update(f, blend, t) {
      this.amount = f
      floor.value = a.root.position.y
      limit.value = f
      band.position.y = blend ? f * 2.46 : 1.08 + 0.19 * Math.sin(t * 2.86)
      inner.position.y = band.position.y + 0.128
      inner.visible = blend
    },
    clear() {
      release()
      inner.removeFromParent()
      band.removeFromParent()
      delete a.root.userData.release
      a.veil = null
    },
  }
  return a.veil
}
export function visibilityChange(a, ghost, now, initial = false) {
  a.ghost = ghost
  if (initial && !ghost) return
  const skin = veil(a, initial ? +ghost : ghost ? 0 : 1)
  skin.time = initial ? now - 1 : now
  skin.from = skin.amount
}
export function shimmer(a, time) {
  const skin = a.veil
  if (!skin) return
  if (skin.time === undefined) visibilityChange(a, !!a.ghost, time, true)
  const t = ease(0.02, 0.86, time - skin.time)
  if (!a.ghost && t >= 1) skin.clear()
  else skin.update(skin.from + (+a.ghost - skin.from) * t, t < 1, time)
}
export function wardrobe(players) {
  const fading = new Map()
  function depart(id, disconnected = false) {
    const a = players.get(id)
    if (!a || a.p?.afar) return
    a.vanishing = performance.now() / 1000
    a.disconnected = disconnected
  }
  function remove(a, key) {
    if (a.vanishing != null && performance.now() / 1000 - a.vanishing < 0.876) {
      if (a.disconnected) a.root.name = 'departing-suit'
      destroyFading(key)
      visibilityChange(a, true, a.vanishing)
      fading.set(key, a)
    } else destroy(a.root)
  }
  function destroyFading(k) {
    const old = fading.get(k)
    if (old) destroy(old.root)
    fading.delete(k)
  }
  function draw(t, room) {
    for (const [k, a] of fading) {
      // A fast reconnect gets a new socket id. Never show that guest twice.
      const back =
        a.disconnected &&
        [...players.values()].some((v) => !v.p.afar && v.p.name === a.p.name && v.color === a.color)
      if (t - a.vanishing > 0.876 || players.has(k) || back || room !== a.place) {
        destroyFading(k)
      } else {
        shimmer(a, t)
        a.root.scale.setScalar(1 - ease(0.56, 0.876, t - a.vanishing))
      }
    }
  }
  return { depart, remove, draw }
}
