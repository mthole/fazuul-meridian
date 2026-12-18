import { attention, beacon, delighted } from './attention.js'
import { infrastructure } from './infrastructure.js'
import { quarters } from './quarters.js'
import { daylight } from './shadows.js'
import { lightRig } from './illumination.js'
import { canopy } from './sunlight.js'
import { glider } from './glider.js'
import { terminal } from './dispatch.js'
import { holiday } from './holiday.js'
import { standsFor } from './waybook.js'
import { wardrobe, changeSuit, visibilityChange, costume, liftSuit, shimmer } from './suits.js'
import { study } from './tactile.js'
import { roomStage } from './moments.js'
import { passages } from './passage.js'
import { floors, liftButtons, inside, local, lookIn } from './lift.js'
import { respond } from './response.js'
import { score, environment, playCue } from './sound.js'
import { threshold } from './threshold.js'
import { performanceStage } from './performance.js'
import { anchor, placeLabels } from './labels.js'
import { wildlife } from './rays.js'
import { butterflies } from './fauna.js'
import { stationFor, obstructions, solidSite, passive, limits } from './fixtures.js'
import { visibility } from './stream.js'
import { wonders } from './wonders.js'
import { thicket } from './thicket.js'
import { footprints, stride } from './footing.js'
import { forest } from './flora.js'
import * as T from './three.js'
import { group, add, makeGuest, destroy } from './forms.js'
import { meridian } from './meridian.js'
import { relief } from './relief.js'
import { ground, altitude, island } from './island.js'
import { lead } from './paths.js'
import { ramp, regionAt, regions } from './terrain.js'
import { heavens } from './sky.js'
import { roomArt, looseArt } from './land.js'
import { artifact } from './relic.js'
import { cardinal, blockSide, offset, worldPoint, curvePosition, portalPlane, portalSide } from './layout.js'

const canvas = document.querySelector('#scene')
const engine = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
engine.shadowMap.enabled = true
engine.shadowMap.type = T.PCFShadowMap
const world = new T.Scene(),
  eye = new T.PerspectiveCamera(54, 1, 0.05, 650)
const sky = heavens(world)
const landscape = group(world)
const fly = glider(landscape)
let opening
const grove = thicket(engine, world, landscape, eye)
let crossing
const weather = canopy(landscape, eye)
const topography = relief(landscape)
const cityLife = meridian(landscape)
const tracks = footprints(world),
  trees = forest(landscape),
  flutter = butterflies(landscape)
const animals = wildlife(landscape)

const places = wonders(landscape)
const stormTint = new T.Color(0x626783),
  terrainTint = new T.Color(),
  paleMist = new T.Color(0xbde2f0)
landscape.fog = world.fog = new T.FogExp2(0xffdcad, 0.022)
const ambient = add(world, new T.HemisphereLight(0xfff6df, 0xd2bcb2, 1.91))
const { sun, follow: followSun } = daylight(world)
const rim = add(world, new T.DirectionalLight(0xaeebff, 0.685), -10, 7, -9)
let w,
  h,
  sceneArt,
  lightLevel = 0,
  roomId,
  sceneZone
const players = new Map()
const suits = wardrobe(players)
const v3 = new T.Vector3()
const dusk = new T.Color(0x957daa),
  dawn = new T.Color(0xffd8a6)
const light = lightRig(world, ambient, sun, rim)
const panel = document.querySelector('dialog')
const reduceMotion = matchMedia('(prefers-reduced-motion:reduce)')
export const ride = passages(engine, eye, players, reduceMotion)
const experiences = roomStage(world, engine, eye, reduceMotion)
const theater = performanceStage(world, players, eye, reduceMotion, (m, origin, target, listener, eye) => {
  respond(m, listener?.p.id)
  return score(m, origin, target, listener, eye)
})
let lastInset = -1,
  lastShift = -1,
  lastRise = 0,
  aimOffset = 0,
  framing = 0
// The inspection panel leaves the top of a phone or the left of a
// desktop available. Keep the point of interest inside that area.
function reframe(id) {
  const reading = panel?.open && panel.dataset.page === 'thought'
  const open = panel?.open && !reading
  const width = open ? panel.offsetWidth : 0
  const sheet = width >= w * 0.94
  const inset = sheet ? Math.max(0, Math.min(h - 100, panel.offsetHeight - 16)) : 0
  let shift = sheet || !open ? 0 : Math.min(width, w * 0.79) / 2
  let rise = 0
  if (reading) {
    const side = theater.thoughtSide(id) ?? 1
    const edge = side < 0 ? 'left' : 'right'
    if (panel.dataset.side !== edge) panel.dataset.side = edge
    const compact = h <= 540 && w >= h
    const tall = !compact && (w < 760 || h > w)
    shift =
      (compact ? w * 0.374 : tall ? w * (w / h < 0.65 ? 0.313 : 0.256) : Math.min(w * 0.141, 224)) * side
    if (tall) {
      const b = panel.querySelector('#thoughtOrb').getBoundingClientRect()
      rise = h * 0.5 - b.top - b.height * 0.5
    }
  }
  if (lastInset === inset && lastShift === shift && lastRise === rise) return
  lastRise = rise
  lastInset = inset
  lastShift = shift
  engine.setViewport(0, inset, w, h - inset)
  eye.setViewOffset(w, h - inset, shift, rise, w, h - inset)
}
function focusOffset(at, yaw, dt, state) {
  const focus = state.steering ? null : theater.focus(state.id)
  let target = focus?.point
  const subject = panel?.open && panel.dataset.subject
  if (subject === 'site' && roomData.site) {
    const s = stationFor(roomData)
    target = { x: roomData.center.x + s.x, z: roomData.center.z + s.z }
  } else if (subject === 'guest') target = players.get(panel.dataset.target)?.root.position
  else if (subject === 'floor') {
    const part = sceneArt.parts.floats.find((o) => o.i === +panel.dataset.target)
    if (part) target = { x: roomData.center.x + part.x, z: roomData.center.z + part.z }
  }
  let angle = 0,
    bias = 0
  if (target && Math.hypot(target.x - at.x, target.z - at.z) > 0.5) {
    const x = target.x - at.x,
      z = target.z - at.z
    angle = Math.atan2(x, -z) - yaw
    if (!state.first && (subject === 'guest' || subject === 'site' || (!subject && focus))) {
      // Looking straight through the backpack hides exchanges. Keep both
      // faces in the shot, even on a narrow phone.
      const length = Math.hypot(x, z)
      const turn = Math.atan2(Math.sin(angle), Math.cos(angle))
      const pair = subject === 'guest' || focus?.paired
      const aspect = (w - 2 * lastShift) / (h - lastInset)
      const span = Math.max(0.93, Math.min(pair ? 4.55 : 3.63, aspect * (armLength || state.zoom) * 0.65))
      const arc = Math.asin(Math.min(pair ? 0.94 : 0.61, span / length))
      const side = !pair || turn >= 0 ? 1 : -1
      angle = turn - side * arc
      bias = side * Math.sin(arc) * length * 0.48
    }
  }
  const gain = reduceMotion.matches ? 1 : 1 - Math.exp(-dt * 9)
  framing += (bias - framing) * gain
  aimOffset = moveAngle(aimOffset, angle, gain)
  return Math.atan2(Math.sin(aimOffset), Math.cos(aimOffset))
}
export function fit() {
  lastInset = -1
  w = innerWidth
  h = innerHeight
  engine.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, w < 800 ? 1.65 : 1.55, Math.sqrt(2540000 / (w * h))),
  )
  engine.setSize(w, h, false)
  eye.aspect = w / h
  eye.fov = w < h ? 68 : 58
  eye.updateProjectionMatrix()
}
fit()
window.addEventListener('resize', fit)
function tag(cls, text, f) {
  const b = document.createElement('button')
  b.textContent = text
  b.className = cls
  b.onclick = f
  b.hidden = true
  document.querySelector('#tags').append(b)
  return b
}
function project(el, x, y, z) {
  v3.set(x, y, z).project(eye)
  el.hidden = v3.z > 1 || v3.z < 0 || Math.abs(v3.x) > 0.941 || Math.abs(v3.y) > 0.845
  if (!el.hidden) {
    const sx = (v3.x * 0.5 + 0.5) * w,
      sy = (-v3.y * 0.5 + 0.5) * h
    anchor(el, sx, sy, v3.z)
  }
}
// A machine may be behind a player who has just walked in. Keep its
// existing target at the near edge instead of adding a second HUD control.
function projectSite(el, a, origin, guest, yaw) {
  const x = origin.x + a.x,
    z = origin.z + a.z
  project(el, x, altitude(origin, a.x, a.z) + Math.min(4.43, a.top + 0.32), z)
  if (!el.hidden) {
    if (el.dataset.edge) delete el.dataset.edge
    return
  }
  const dx = x - guest.x,
    dz = z - guest.z
  if (Math.hypot(dx, dz) > 21) return
  const right = dx * Math.cos(yaw) + dz * Math.sin(yaw) > 0
  el.hidden = false
  const side = right ? 'right' : 'left'
  if (el.dataset.edge !== side) el.dataset.edge = side
  anchor(el, right ? w - 12 : 12, h * 0.42, 1)
}
// The active room only determines which interactions apply. Geometry is
// keyed by fixed map coordinates and stays put when the guest crosses a seam.
const blocks = new Map()
let visible = new Set(),
  pending = [],
  roomData,
  localCatalog,
  onAction,
  lastLevel
let lighting = 0,
  mist = 0.023,
  armLength
function clearTags() {
  if (!sceneArt) return
  sceneArt.el?.remove()
  sceneArt.el = null
  for (const a of sceneArt.dispatch?.stands || []) {
    a.el?.remove()
    a.el = null
  }
  for (const o of sceneArt.parts.floats) {
    o.el?.remove()
    o.el = null
  }
}
function dropBlock(entry) {
  destroy(entry.root)
  blocks.delete(entry.room.id)
}
function makeBlock(room) {
  let entry = blocks.get(room.id)
  if (!entry) {
    const root = group(landscape, room.center.x, altitude(room.center), room.center.z)
    entry = { root, decor: quarters(root, room.id) }
    if (room.center.level !== 'surface') infrastructure(root, room.id)
    blocks.set(room.id, entry)
  }
  if ([290, 330, 346, 351, 293, 335, 340].includes(room.id)) {
    const bearing = room.id === 351 ? Object.keys(room.exits)[0] : null
    if (!entry.door || entry.bearing !== bearing) {
      if (entry.door) destroy(entry.door)
      entry.door = group(entry.root)
      entry.bearing = bearing
      entry.animateDoor = threshold(entry.door, room, reduceMotion)
    }
    if (
      entry === sceneArt &&
      [290, 330, 346].includes(room.id) &&
      entry.room &&
      entry.room.device.stage !== room.device.stage
    )
      playCue(room.device.stage ? 'dock' : 'undock')
  }
  if (!entry.dispatch && (standsFor(room.id).length || room.trace))
    entry.dispatch = terminal(entry.root, room)
  else entry.dispatch?.update(room)
  entry.room = room
  const key = [
    Object.entries(room.exits)
      .map(([d, a]) => d + a.id)
      .join(','),
    room.device.stage,
    room.device.active,
    room.device.slot,
    room.device.number,
    room.device.mask,
    room.device.frame,
    room.device.occupied?.join(),
    room.device.lights.join(),
    [290, 298, 330, 346].includes(room.id) ? room.device.detail : '',
  ].join('|')
  if (entry.structure !== key) {
    if (entry.structure !== undefined) destroy(entry.stone.root)
    entry.stone = roomArt(entry.root, room)
    entry.structure = key
  }
  const supply = room.items.join(',') + ':' + room.robot
  if (entry.supply !== supply) {
    if (entry.parts) destroy(entry.parts.root)
    entry.parts = looseArt(entry.root, room)
    entry.supply = supply
  }
  return entry
}
export function district(near) {
  if (!roomData) return
  visible = new Set([roomId, ...near.map((v) => v.id)])
  const direct = new Set(Object.values(roomData.roads || {}).map((st) => st.id))
  pending = []
  for (const r of near) {
    const b = blocks.get(r.id)
    if (b) {
      if (b.room !== r) makeBlock(r)
    } else pending.push(r)
  }
  pending.sort((a, b) => Number(direct.has(b.id)) - Number(direct.has(a.id)))
  for (const entry of blocks.values()) {
    if (visible.has(entry.room.id)) continue
    // Keep a previously seen near block at the edge of the camera frustum.
    // A sealed street or a different deck must disappear immediately.
    const range = Math.hypot(entry.room.center.x - roomData.center.x, entry.room.center.z - roomData.center.z)
    if (range < 27 || range > 149 || blocks.size > 74 || entry.room.center.level !== roomData.center.level)
      dropBlock(entry)
    else entry.root.visible = false
  }
}
function density() {
  if (roomData?.center.level === 'surface')
    return sceneZone === 'storm'
      ? 0.0716
      : roomId === 251
        ? 0.034
        : sceneZone === 'jungle' && !['vista', 'glint'].includes(roomData.cue?.type)
          ? 0.027
          : visibility.mist + lightLevel * 0.0035
  if (sceneZone === 'unlit') return 0.0863
  if (roomId === 350) return 0.092
  if (roomId === 352) return 0.006
  return 0.017 + lightLevel * 0.004
}
function surfaceY(x, z) {
  return roomData.center.level === 'surface' ? ground(x, z) : 0
}
export function rebuild(room, catalog, click) {
  const fresh = room.id !== roomId
  const changed =
    fresh ||
    !sceneArt ||
    room.site?.[0] !== roomData?.site?.[0] ||
    sceneArt.supply !== room.items.join(',') + ':' + room.robot
  if (changed) clearTags()
  if (fresh) {
    pending = []
    if (
      lastLevel !== room.center.level ||
      (roomData && !Object.values(roomData.roads || {}).some((s) => s.id === room.id))
    ) {
      for (const entry of blocks.values()) dropBlock(entry)
      armLength = undefined
    }
    visible = new Set([room.id])
  }
  experiences.enter(room)
  roomData = room
  roomId = room.id
  localCatalog = catalog
  onAction = click
  sceneZone = room.id === 336 && !room.device.stage ? 'unlit' : room.id === 301 ? 'void' : room.zone
  lightLevel = ['storm', 'lab', 'coils', 'void', 'spark', 'unlit'].includes(sceneZone)
    ? 1
    : sceneZone === 'spire' || room.id === 251
      ? 0.48
      : 0
  if (lastLevel !== room.center.level) {
    lighting = lightLevel
    mist = density()
  }
  lastLevel = room.center.level
  sceneArt = makeBlock(room)
  sceneArt.root.visible = true
  if (changed) {
    for (const o of sceneArt.parts.floats) {
      o.el = tag('', o.kind === 'robot' ? 'Gwirg' : localCatalog[o.k].name, () => onAction(o))
    }
    for (const a of sceneArt.dispatch?.stands || []) a.el = tag('register', a.label, () => onAction(a))
    if (room.site && !passive(room)) {
      sceneArt.el = tag('site', room.site[0], () => onAction({ kind: 'site' }))
      sceneArt.el.handoff = { kind: 'site' }
    }
  }
}
function streets(t, x, z, eyeX, eyeZ, lookX, lookZ, calls) {
  // Build the immediate approach before it can enter the view, then warm
  // the rest in small batches. A stationary player also finishes preloading.
  const started = performance.now()
  let work = 0
  while (pending.length) {
    let first = 0,
      best = Infinity
    for (let i = 0; i < pending.length; i++) {
      const u = pending[i].center
      const dx = u.x - x,
        dz = u.z - z
      const priority = Math.hypot(dx, dz) - 0.57 * (dx * lookX + dz * lookZ)
      if (priority < best) {
        best = priority
        first = i
      }
    }
    if (work > 0 && best > 29 && (work >= 5 || performance.now() - started > 1.8)) break
    makeBlock(pending.splice(first, 1)[0])
    work++
  }
  for (const entry of blocks.values()) {
    const r = entry.room,
      dx = r.center.x - eyeX,
      dz = r.center.z - eyeZ
    const depth = dx * lookX + dz * lookZ
    const range = Math.hypot(dx, dz)
    const extent =
      r.extent ??
      Math.max(17, ...Object.values(r.roads || {}).map((st) => (st.curve ? 17 : st.length / 2 + 3)))
    r.extent = extent
    // Keep nearby rooms when turning away. A roof behind the camera can
    // still shade the street ahead. Three culls the two views separately.
    const rendered =
      entry === sceneArt ||
      (visible.has(r.id) &&
        (range < (r.center.level === 'surface' ? visibility.small : 52) + extent || range < extent * 2) &&
        (depth > -extent - 3 || range < extent + 32))
    entry.root.visible = rendered && (entry === sceneArt || sceneZone !== 'storm' || range < 23)
    if (!entry.root.visible) continue
    if (entry.dispatch) for (const a of entry.dispatch.stands) a.tick(t, r, reduceMotion.matches, calls)
    entry.stone.update(t, x - r.center.x, z - r.center.z, entry === sceneArt)
    if (entry.animateDoor)
      entry.liftY = entry.animateDoor(t, r, { x: -dx, z: -dz }, { x: x - r.center.x, z: z - r.center.z })
    entry.parts.root.visible = entry === sceneArt || range < visibility.small
    if (entry.parts.root.visible) entry.parts.update(t)
  }
}
// Hold the camera inside the street instead of retracting at an imaginary
// box boundary. March a short boom back from the player to the first wall.
function treeLine(x, z, dist) {
  return (
    dist > 1 &&
    Math.min(island.sample(island.trail, x, z), island.sample(island.brush, x, z)) > 3.53 &&
    island.sample(island.nodes, x, z) > 7.36
  )
}
function trailBehind(p, curve, sn, cs, zoom) {
  // Tuck the camera into the bend gradually, without a jump at the
  // boundary. March the boom in physical coordinates, not save space.
  const depth = Math.min(curve.t, curve.road.length - curve.t) - lead
  const arm = zoom - Math.max(0, zoom - 5.7) * ramp(0, 5.9, depth)
  for (let d = 0.14; d < arm; d += 0.14)
    if (treeLine(p.x - sn * d, p.z + cs * d, d)) return Math.max(0, d - 0.21)
  return arm
}
function crossingBoom(frame, side, sn, cs, zoom) {
  const across = frame.c.z * sn + frame.c.x * cs
  const verge = (3.53 - side * Math.sign(across)) / Math.max(0.01, Math.abs(across))
  return Math.min(zoom, verge, zoom - Math.max(0, zoom - 5.7) * ramp(0, 5.9, frame.depth))
}
function roomBehind(p, sn, cs, zoom) {
  const { roads } = roomData,
    station = stationFor(roomData),
    solid = solidSite(roomData) && !floors.includes(roomData.id),
    furniture = obstructions(roomData)
  for (let dist = 0.14; dist <= zoom; dist += 0.14) {
    const x = p.x - sn * dist,
      z = p.z + cs * dist
    const side = blockSide(x, z),
      c = cardinal[side],
      lane = roads?.[side]
    const depth = c.x * x + c.z * z,
      width = Math.abs(c.x * z - c.z * x)
    // Keep the camera on the passenger side of the luminous iris.
    if (width < 2.11 && depth > portalPlane(roomData.id) - 0.59 && side === portalSide(roomData))
      return Math.max(0, dist - 0.21)
    const open = roomData.center.level === 'surface' && roomData.id !== 1
    if (open) {
      if ((roomData.id === 7 && z < -8.41) || (roomData.id === 24 && z > 8.88))
        return Math.max(0, dist - 0.21)
      if (
        ([289, 290, 292, 293, 299, 301, 302, 303].includes(roomData.id) || roomData.zone === 'spark') &&
        depth > 8.31 &&
        (!lane || width > 2.82)
      )
        return Math.max(0, dist - 0.23)
      const a = x + roomData.center.x,
        b = z + roomData.center.z
      if (
        roomData.id < 285
          ? treeLine(a, b, dist)
          : island.sample(island.trail, a, b) > 4.73 && island.sample(island.nodes, a, b) > 10.06 && dist > 1
      )
        return Math.max(0, dist - 0.21)
    }
    const [ex, ez] = limits(roomData.id)
    const edge = c.x !== 0 ? ex : ez
    // A short passage is wider on one axis. Test the near jamb even if
    // the far end of the boom lies nearer to another compass direction.
    if (
      !open &&
      roomData.id !== 1 &&
      ((Math.abs(x) > ex - 0.91 && (!roads?.[x > 0 ? 'E' : 'W'] || Math.abs(z) > 2.65)) ||
        (Math.abs(z) > ez - 0.91 && (!roads?.[z > 0 ? 'S' : 'N'] || Math.abs(x) > 2.65)))
    )
      return Math.max(0, dist - 0.21)
    if (
      !open &&
      depth > (roomData.id === 1 && !lane ? 11.08 : Math.min(9.96, edge - 0.88)) &&
      (!lane || width > lane.width + 0.31)
    )
      return Math.max(0, dist - 0.22)
    if (!open && depth < 10.2 && depth + width > 14.8) return Math.max(0, dist - 0.18)
    if (solid && Math.hypot(x - station.x, z - station.z) < station.r - 0.21) return Math.max(0, dist - 0.16)
    if (
      furniture?.some(
        (a) => a.h > 1.95 && Math.abs(a.x - x) < a.w / 2 + 0.1 && Math.abs(a.z - z) < a.d / 2 + 0.1,
      )
    )
      return Math.max(0, dist - 0.21)
    if (roomData.id === 1 && Math.hypot(x - 5.64, z - 8.4) < 3.3) return Math.max(0, dist - 0.16)
  }
  return zoom
}
export function sync(local, id, show, remote = []) {
  const list = [
    ...local.map((p) => ({ ...p, ...worldPoint(roomData, p) })),
    ...remote.map((p) => ({ ...p, afar: true })),
  ]
  for (const [k, v] of players) {
    const remote = list.find((u) => u.id === k)
    if (
      !remote ||
      v.color !== remote.color ||
      (v.zleen !== !!remote.zleen && v.shift?.small !== !!remote.zleen)
    ) {
      suits.remove(v, k)
      v.el?.remove()
      players.delete(k)
    }
  }
  for (const p of list) {
    if (!players.has(p.id)) {
      const a = makeGuest(world, p.color, !!p.zleen)
      a.color = p.color
      a.zleen = !!p.zleen
      a.ghost = !!p.ghost
      a.root.position.set(p.x, 0, p.z)
      a.root.rotation.y = -p.angle
      a.run = 0
      a.phase = 0
      if (p.id !== id)
        a.el = tag('tag', p.name, () => {
          if (!a.p?.afar) show(p.id)
        })
      if (a.el && !p.afar) a.el.handoff = { kind: 'guest', pid: p.id }
      visibilityChange(a, a.ghost, performance.now() / 1000, true)
      players.set(p.id, a)
    }
    const a = players.get(p.id)
    if (a.el && a.p?.name !== p.name) a.el.textContent = p.name
    a.p = p
    a.place = roomId
    if (a.ghost !== !!p.ghost) visibilityChange(a, !!p.ghost, performance.now() / 1000)
    if (a.el) a.el.handoff = p.afar ? null : { kind: 'guest', pid: p.id }
    a.el?.classList.toggle('afar', !!p.afar)
  }
}
export function bubble(from, text) {
  for (const a of players.values())
    if (
      a.el &&
      a.p.name === from &&
      !a.el.hidden &&
      a.el.style.visibility !== 'hidden' &&
      text.length <= 100
    ) {
      a.el.querySelector('b')?.remove()
      const b = document.createElement('b')
      b.textContent = text
      a.el.append(b)
      setTimeout(() => b.remove(), Math.max(4600, text.length * 80))
      return true
    }
}
// Use generous hit volumes for touch, independent of the visible name tags.
// Choose the nearest candidate so a gateway cannot steal an object tap.
const raycaster = new T.Raycaster(),
  sphere = new T.Sphere(),
  point = new T.Vector3()
export function pick(x, y, room, allowTravel = false) {
  if (!sceneArt || roomId !== room?.id) return
  // Until the next draw, the ray would still be for the welcome shot or
  // the shifted view beside a panel that was just dismissed.
  if (opening || (!panel?.open && (lastShift || lastRise || lastInset))) return
  raycaster.setFromCamera({ x: (2 * x) / w - 1, y: 1 - (2 * y) / h }, eye)
  const ray = raycaster.ray
  let best = Infinity,
    result
  function check(o) {
    const d = point.distanceTo(ray.origin)
    if (d < best) {
      best = d
      result = o
    }
  }
  function hit(o, x, y, z, r) {
    sphere.center.set(x, y, z)
    sphere.radius = r
    if (ray.intersectSphere(sphere, point)) check(o)
  }
  const { x: ox, z: oz } = room.center
  const base = sceneArt.root.position.y
  const enclosed = crossing?.enclosed
  if (!enclosed)
    for (const o of sceneArt.parts.floats) {
      if (!o.q.visible) continue
      const u = o.q.position
      hit(o, ox + u.x, base + u.y, oz + u.z, o.kind === 'robot' ? 0.862 : 0.758)
    }
  for (const [pid, p] of players)
    if (p.el && !p.p.afar && !p.obscured && (!enclosed || !p.el.hidden))
      hit({ kind: 'guest', pid }, p.root.position.x, p.root.position.y + 1.18, p.root.position.z, 0.81)
  if (enclosed) {
    if (result || !allowTravel) return result
    const { c, d } = crossing
    if (ray.direction.x * c.x + ray.direction.z * c.z > 0.31) return { kind: 'gate', d }
    return
  }
  for (const a of sceneArt.dispatch?.stands || []) {
    // The writing desk is hollow beneath the awning. Its frame, pages
    // and the opening in between form a single target, also on touch.
    const localRay = ray.clone().applyMatrix4(a.g.matrixWorld.clone().invert())
    const box = new T.Box3(new T.Vector3(-a.w / 2, 0, -a.d / 2), new T.Vector3(a.w / 2, a.top, a.d / 2))
    if (localRay.intersectBox(box, point)) {
      point.applyMatrix4(a.g.matrixWorld)
      check(a)
    }
  }
  if (room.id === 332 && ray.direction.z < -0.001) {
    const distance = (oz - 10.86 - ray.origin.z) / ray.direction.z
    if (distance > 0) {
      ray.at(distance, point)
      if (Math.abs(point.x - ox) < 7.07 && Math.abs(point.y - base - 5.533) < 3.98) check({ kind: 'site' })
    }
  }
  if (room.site) {
    const action = { kind: 'site' },
      s = stationFor(room)
    const y = altitude(room.center, s.x, s.z)
    const span = s.top - s.base
    const radius = Math.min(s.r, Math.max(0.64, span * 0.46))
    const n = Math.max(1, Math.ceil(span / (1.4 * radius)))
    for (let i = 0; i < n; i++) hit(action, ox + s.x, y + s.base + (span * (i + 0.5)) / n, oz + s.z, radius)
    for (const a of obstructions(room) ?? []) {
      const bounds = new T.Box3(
        new T.Vector3(ox + a.x - a.w / 2, base, oz + a.z - a.d / 2),
        new T.Vector3(ox + a.x + a.w / 2, base + a.h, oz + a.z + a.d / 2),
      )
      if (ray.intersectBox(bounds, point)) check(action)
    }
    if (room.id === 296) hit(action, ox, y + 12, oz, 7.61)
  }
  // The label may have moved above another player's head. Its leader
  // and a finger-sized area around the model still refer to this object.
  // Never reinterpret that tap as a walk toward a distant exit.
  if (!result) {
    let bestTouch = Infinity,
      nearest
    for (const o of sceneArt.parts.floats) {
      const el = o.el
      if (!el || el.hidden || el.style.visibility === 'hidden') continue
      const u = o.q.position
      v3.set(ox + u.x, base + u.y, oz + u.z).project(eye)
      if (v3.z < 0 || v3.z > 1) continue
      const sx = (v3.x * 0.5 + 0.5) * w,
        sy = (0.5 - v3.y * 0.5) * h
      const dx = Math.abs(x - sx),
        dy = Math.max(0, Math.min(el.labelBase, sy) - y, y - sy)
      const bias = Math.hypot(dx, dy)
      if (bias <= 26 && bias < bestTouch) {
        nearest = o
        bestTouch = bias
      }
    }
    if (nearest) return nearest
  }
  // Mouse clicks are for things and people. A path's broad touch hit
  // plane must never hide a real target or launch an accidental walk.
  if (result || !allowTravel) return result
  for (const d of Object.keys(room.exits)) {
    const u = cardinal[d]
    const dot = ray.direction.x * u.x + ray.direction.z * u.z
    if (dot <= 0) continue
    const isPortal = d === portalSide(room)
    const plane = isPortal ? portalPlane(room.id) - 0.18 : 10.46
    const depth = (plane - (ray.origin.x - ox) * u.x - (ray.origin.z - oz) * u.z) / dot
    if (depth <= 0 || depth > best) continue
    ray.at(depth, point)
    const height = point.y - surfaceY(point.x, point.z)
    const large = room.id === 1
    const lateral = (point.z - oz) * u.x - (point.x - ox) * u.z - offset(room.roads?.[d], plane)
    const w = room.roads?.[d]?.width || 2.19
    const sign = room.roads?.[d] && Math.abs(lateral - (w + 1.32)) < 2.63 && height > 1.52 && height < 3.76
    if (
      sign ||
      (height > -0.24 && height < (large ? 7.8 : 5.87) && Math.abs(lateral) < (large ? 4.02 : w + 1.04))
    )
      check({ kind: 'gate', d })
  }
  return result
}
export function discovery(id) {
  delighted(players.get(id), roomId, performance.now() / 1000)
}
export const lowerDevice = experiences.lowerDevice
export function flash(m) {
  if (m.t === 'moment') {
    if (m.cue === 'vanish' || m.cue === 'disconnect') {
      if (m.room === roomId) suits.depart(m.who, m.cue === 'disconnect')
      return
    }
    return experiences.queue(m)
  }
  if (m.voice && roomId === 303) experiences.listen()
  if (m.what === 'tumble' && m.room === roomId) changeSuit(players.get(m.id), roomId, m.small)
  if (m.trip === 'lift') {
    if (m.what === 'depart') sceneArt?.animateDoor?.depart?.(players.get(m.id))
    return
  }
  theater.queue(m, sceneArt)
}
function inSight(room, px, pz, x, z, other) {
  for (const [d, lane] of Object.entries(room.roads || {})) {
    if (lane.id !== other) continue
    const c = cardinal[d]
    const start = (x - room.center.x) * c.x + (z - room.center.z) * c.z
    const end = (px - room.center.x) * c.x + (pz - room.center.z) * c.z
    if (end <= start) return false
    for (const stop of [10.6, lane.length - 10.6]) {
      const f = Math.min(1, Math.max(0, (stop - start) / (end - start)))
      const across = (x - room.center.x + (px - x) * f) * c.z - (z - room.center.z + (pz - z) * f) * c.x
      if (Math.abs(across) > lane.width + 0.45) return false
    }
    return true
  }
  return false
}
function moveAngle(a, b, f) {
  return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * f
}
export function draw(t, dt, state) {
  const { pos, id, pitch, zoom, first } = state
  if (!pos || !sceneArt) return
  if (opening && eye.fov !== (w < h ? 68 : 58)) {
    eye.fov = w < h ? 68 : 58
    eye.updateProjectionMatrix()
  }
  const flat = Math.hypot
  const twist = curvePosition(roomData, pos)
  if (state.straight && roomData.center.level === 'surface') grove.prepare()
  const previous = crossing
  const physical = worldPoint(roomData, pos)
  crossing = grove.frame(
    roomData,
    state.straight && !ride.active ? twist : null,
    twist && blocks.get(twist.road.id)?.room,
  )
  const guestAt = { ...pos, ...(crossing?.guest ?? physical) }
  const localGround = crossing?.surface ?? surfaceY
  const sameStrip = crossing && previous?.road.arc === crossing.road.arc
  const enclosed = crossing?.enclosed
  theater.begin(t, state, roomData, sceneArt, panel?.open && active?.el.isConnected ? active : null)
  reframe(id)
  const baseYaw = state.yaw + (guestAt.turn || 0)
  const yaw = baseYaw + focusOffset(guestAt, baseYaw, dt, state)
  const live = !ride.active && !document.hidden
  suits.draw(t, roomId)
  const closeUp = state.welcome && ['desk', 'board', 'leaf'].includes(state.welcome.stage)
  for (const [pid, a] of players) {
    costume(a, t, roomId, reduceMotion.matches)
    const self = pid === id,
      p = self ? guestAt : crossing ? { ...a.p, ...crossing.project(a.p) } : a.p,
      r = a.root.position
    // The strip moves between survey origins under cover. Move the last
    // pose with it before measuring stride or interpolating a guest.
    if (sameStrip && a.strip === crossing.road.arc) {
      r.x += crossing.ox - previous.ox
      r.z += crossing.oz - previous.oz
    }
    a.strip = crossing?.road.arc
    a.obscured = !!p.hidden
    const len = flat(p.x - r.x, p.z - r.z)
    const f = self || len > 3.2 ? 1 : 1 - Math.exp(-dt * 16)
    const dx = (p.x - r.x) * f,
      dz = (p.z - r.z) * f
    r.x += dx
    r.z += dz
    const targetHeight = localGround(p.x, p.z)
    r.y += (targetHeight - r.y) * f
    // A visitor crossing the desk cannot obscure another reader's page.
    a.root.visible = !closeUp && (!self || !first || !!state.welcome) && !a.obscured
    stride(a, dx, dz, dt, live && !a.obscured)
    theater.perform(a, pid, p.angle + (p.turn || 0), self, dt, yaw)
    liftSuit(a, t, reduceMotion.matches)
    shimmer(a, t)
  }
  const sn = Math.sin(yaw),
    cs = Math.cos(yaw)
  const dolly =
    state.steering || (state.thought && w / h < 0.65)
      ? 0
      : Math.min(1.68, Math.max(0, zoom - 4.47)) * theater.emphasis
  const facingCar =
    floors.includes(roomId) &&
    roomData.device.cab?.at === roomId &&
    Math.cos(yaw - lookIn(roomId)) > 0.95 &&
    !panel?.open
  const nearCar = facingCar && (state.pack.guide === 'board' || state.pack.riding)
  const boom = nearCar && w < h ? Math.max(zoom, 8.25) : zoom
  const clear = first
    ? 0
    : crossing
      ? crossingBoom(crossing, twist.side, sn, cs, boom - dolly)
      : twist
        ? trailBehind(guestAt, twist, sn, cs, boom - dolly)
        : roomBehind(pos, sn, cs, boom - dolly)
  armLength =
    armLength == null || first || clear < armLength - 0.23
      ? clear
      : armLength + Math.max(-dt * 9, (clear - armLength) * (1 - Math.exp(-dt * (twist ? 5.2 : 9.5))))
  const arm = armLength
  const foot = localGround(guestAt.x, guestAt.z)
  const low = foot + (first ? 1.69 : 1.21),
    tilt = first ? pitch - 0.046 : pitch
  const { x, z } = guestAt
  const shoulder = first
    ? 0
    : nearCar
      ? -Math.max(-0.8, Math.min(0.8, local(roomId, pos).x))
      : (Math.abs(framing) > 0.03
          ? framing
          : Math.max(
              panel?.open && panel.dataset.page !== 'thought' ? 0.98 : 0,
              Math.min(1.55, Math.max(0, -tilt - 0.059) * 5.6),
            )) * Math.min(1, arm / 4)
  eye.position.set(
    x - sn * arm + cs * shoulder,
    low + (first ? 0 : 1.43 + arm * Math.sin(tilt)),
    z + cs * arm + sn * shoulder,
  )
  const incline = localGround(x + sn * 5, z - cs * 5) - foot
  eye.position.y = Math.max(eye.position.y, localGround(eye.position.x, eye.position.z) + 0.82)
  eye.lookAt(
    x + sn * 6 + shoulder * cs,
    low +
      Math.min(0.93, Math.max(-0.93, incline)) * 0.44 -
      (first ? 6 * Math.tan(tilt) : Math.tan(tilt) * 4.8),
    z - cs * 6 + shoulder * sn,
  )
  if (state.welcome && roomId === 1) {
    opening ??= holiday(landscape, sceneArt, eye)
    opening.frame(state.welcome, players.get(id)?.root, w, h)
  } else if (opening) {
    opening.close()
    opening = null
  }
  eye.updateMatrixWorld()
  if (!opening && arm < 1.58 && players.has(id)) players.get(id).root.visible = false
  const ease = 1 - Math.exp(-dt * 1.49)
  lighting += (lightLevel - lighting) * ease
  mist += (density() - mist) * ease
  const air = weather(
    roomData,
    t,
    t + (state.sunrise || 0),
    physical.x,
    physical.z,
    foot,
    ease,
    reduceMotion.matches,
    enclosed,
  )
  sky(
    t,
    eye,
    lighting + air.rain * 0.68,
    roomData.center.level,
    roomData,
    ease,
    air.rain,
    reduceMotion.matches,
  )
  followSun(x, foot, z)
  light(roomData, sceneZone === 'unlit', air, ease)
  if (roomData.center.level === 'surface') {
    if (roomId === 251) terrainTint.copy(stormTint).lerp(paleMist, 0.126)
    else if (sceneZone === 'storm') terrainTint.copy(stormTint)
    else terrainTint.set(regions[regionAt(physical.x, physical.z)].sky).lerp(dusk, lighting)
    world.fog.color.lerp(terrainTint.lerp(stormTint, air.rain * 0.72), ease)
  } else if (roomId === 350 || roomId === 334) world.fog.color.lerp(paleMist, ease)
  else if (sceneZone === 'unlit') world.fog.color.setHex(0x0b111c)
  else if (roomId === 352) world.fog.color.setHex(0x060f23)
  else world.fog.color.copy(dawn).lerp(dusk, lighting)
  world.fog.density = mist + air.rain * 0.016
  // Keep the island streamed at the true position, including the far
  // clearing. The straight strip alone uses unfolded coordinates.
  const { x: gx, z: gz } = physical
  topography(t, roomData.center.level, gx, gz, lighting)
  cityLife(t, roomData.center.level, gx, gz)
  places(roomData.center.level, gx, gz)
  tracks(t, roomData, players, blocks, guestAt, live, crossing)
  trees(
    t,
    roomData.center.level,
    gx,
    gz,
    live && !(crossing?.weight >= 0.5) ? players : null,
    reduceMotion.matches,
  )
  if (crossing) grove.brush(t, crossing, live ? players : null, reduceMotion.matches)
  flutter(t, roomData, gx, gz, players, air.rain)
  streets(t, gx, gz, eye.position.x + gx - x, eye.position.z + gz - z, sn, -cs, state.calls?.length)
  const flock = animals(
    dt,
    t + (state.sunrise || 0),
    roomData,
    gx,
    gz,
    blocks,
    players,
    air.rain,
    reduceMotion.matches,
    enclosed,
  )
  for (const a of players.values()) {
    beacon(a, t, state.calls, reduceMotion.matches)
    attention(
      a,
      t,
      dt,
      roomData,
      sceneArt,
      players,
      flock,
      a.performing || ride.active || enclosed,
      reduceMotion.matches,
    )
  }
  const origin = roomData.center
  fly(t, dt, state, roomData, sceneArt, localGround, reduceMotion.matches, eye, opening)
  if (floors.includes(roomId)) {
    for (const a of players.values()) {
      const x = a.root.position.x - origin.x,
        z = a.root.position.z - origin.z
      if (!inside(roomId, { x, z })) continue
      a.root.position.y = sceneArt.root.position.y + 0.107 + (sceneArt.liftY || 0)
      if (Math.abs(sceneArt.liftY) > 2.55) a.root.visible = false
    }
  }
  for (const o of sceneArt.parts.floats)
    if (enclosed || !o.q.visible) o.el.hidden = true
    else
      project(
        o.el,
        origin.x + o.q.position.x,
        sceneArt.root.position.y + o.q.position.y + 0.919,
        origin.z + o.q.position.z,
      )
  for (const a of sceneArt.dispatch?.stands || []) {
    const distance = Math.hypot(gx - origin.x - a.x, gz - origin.z - a.z)
    if (enclosed || distance > (roomId === 1 ? 8 : 7.5)) a.el.hidden = true
    else project(a.el, origin.x + a.x, sceneArt.root.position.y + a.h + a.top + 0.22, origin.z + a.z)
  }
  if (enclosed && sceneArt.el) sceneArt.el.hidden = true
  else if (sceneArt.el) {
    const a = stationFor(roomData)
    if (roomData.device.cab) {
      const action = liftButtons(roomId, roomData.device.cab, state.pack)
      if (action.command === 'lift join') {
        if (sceneArt.el.textContent !== action.text) sceneArt.el.textContent = action.text
        projectSite(sceneArt.el, a, origin, guestAt, yaw)
      } else sceneArt.el.hidden = true
    } else {
      if (sceneArt.el.textContent !== roomData.site[0]) sceneArt.el.textContent = roomData.site[0]
      projectSite(sceneArt.el, a, origin, guestAt, yaw)
    }
  }
  for (const a of players.values()) {
    if (!a.el) continue
    const px = a.root.position.x,
      pz = a.root.position.z
    const dist = Math.hypot(px - x, pz - z)
    if (
      !a.root.visible ||
      (enclosed && dist > 14) ||
      (!enclosed && a.p.afar && (dist > 26 || !inSight(roomData, px, pz, x, z, a.p.room)))
    )
      a.el.hidden = true
    else project(a.el, px, a.root.position.y + 2.622 + theater.lift(a.p.id), pz)
  }
  const reserved = theater.finish(id)
  const factor = experiences.play(t, roomData, sceneArt, players.get(id), localCatalog, live, players) ?? 1
  ambient.intensity *= factor
  sun.intensity *= factor
  if (document.body.classList.contains('vision') !== !!reserved)
    document.body.classList.toggle('vision', !!reserved)
  if (!ride.active) environment(roomData, players, id, eye, air.audio, flock)
  if (!panel?.open) placeLabels(w, h, reserved, theater.exclusions)
  if (crossing) grove.draw(t, crossing, reduceMotion.matches)
  else ride.draw(t, world)
  if (active) spinView(dt)
}
// One small second renderer for every inventory thumbnail and the active
// turntable. Only the selected object needs continuous updates.
const cabinet = new T.Scene(),
  camera = new T.PerspectiveCamera(39, 1, 0.05, 25)
camera.position.set(0.43, 0.81, 2.303)
camera.lookAt(0, 0, 0)
add(cabinet, new T.HemisphereLight(0xfffff6, 0xafbfe8, 2.17))
add(cabinet, new T.DirectionalLight(0xffefce, 1.94), 3, 4, 5)
add(cabinet, new T.DirectionalLight(0x8adffd, 2), -2, -0.5, -3)
const pics = new Map(),
  models = new Map()
let active,
  renderer,
  selected,
  drag,
  angle = 0,
  tilt = 0.074,
  touched = false
function show(k, turntable = false) {
  if (!renderer) {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
    renderer.setClearColor(0x000000, 0)
  }
  if (selected) selected.visible = false
  // Keep the static thumbnails free from the turntable's transient light and pose.
  const key = turntable ? 'display' + k : k
  if (!models.has(key)) {
    const part = artifact(cabinet, k)
    if (turntable) part.study = study(part, k)
    models.set(key, part)
  }
  selected = models.get(key)
  selected.visible = true
}
export function thumbnail(k) {
  if (!pics.has(k)) {
    show(k)
    renderer.setSize(144, 144, false)
    camera.aspect = 1
    camera.updateProjectionMatrix()
    selected.rotation.set(0.049, 0.701, -0.42)
    renderer.render(cabinet, camera)
    pics.set(k, renderer.domElement.toDataURL())
  }
  return pics.get(k)
}
export function inspect(k, el) {
  if (!el) {
    active = null
    drag = null
    return
  }
  show(k, true)
  active = {
    k,
    el,
    elapsed: 0,
    i: panel?.dataset.page === 'floor' ? Number(panel.dataset.target) : undefined,
  }
  if (!reduceMotion.matches && panel?.dataset.page !== 'robot') el.classList.add('presenting')
  angle = 0.58
  tilt = 0.041
  touched = false
  const c = renderer.domElement
  el.prepend(c)
  c.onpointerdown = (e) => {
    c.setPointerCapture(e.pointerId)
    touched = active.touched = true
    drag = { x: e.clientX, y: e.clientY }
  }
  c.onpointermove = (e) => {
    if (!drag) return
    angle += (e.clientX - drag.x) * 0.018
    tilt += (e.clientY - drag.y) * 0.018
    drag = { x: e.clientX, y: e.clientY }
  }
  c.onlostpointercapture = () => {
    drag = null
  }
  spinView(0)
}
function spinView(dt) {
  const { k, el } = active
  if (!el.isConnected || !el.clientHeight) {
    active = null
    return
  }
  show(k, true)
  const width = el.clientWidth,
    height = el.clientHeight
  if (renderer.domElement.width !== width * 2 || renderer.domElement.height !== height * 2) {
    renderer.setSize(width * 2, height * 2, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }
  if (!touched && !reduceMotion.matches) angle += dt * 0.516
  selected.rotation.set(tilt, angle, -0.139)
  selected.position.set(0, 0, 0)
  selected.scale.setScalar(1)
  if (!el.classList.contains('presenting')) active.elapsed += dt
  selected.study?.(
    reduceMotion.matches ? 0.59 : Math.min(1, 0.25 + active.elapsed / 2.21),
    reduceMotion.matches || touched,
  )
  renderer.render(cabinet, camera)
}
