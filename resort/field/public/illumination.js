import * as T from './three.js'
import { stationFor } from './fixtures.js'
import { altitude } from './island.js'

// Sky, bounce, key, edge and local spill from the nearest overhead fixture.
// Keep the shadow and light budgets fixed while crossing a threshold.
function stock(sky, bounce, key, edge, accent, fill, direct, back, watts) {
  const colors = [sky, bounce, key, edge, accent].map((hex) => new T.Color(hex))
  return { colors, fill, direct, back, watts }
}
const plaza = stock(0xfff6dc, 0xdcbc9d, 0xffebbe, 0x9feeff, 0xffd27a, 1.67, 2.37, 0.82, 0)
const shade = stock(0xd5fbff, 0xad9b88, 0xffedbf, 0x9ffff3, 0xffbc61, 1.55, 2.19, 0.9, 0)
const cloud = stock(0xbaccff, 0xb4b0c6, 0xc1d8fc, 0x8ce8ff, 0x98d9ff, 1.26, 0.66, 1.08, 0)
const gallery = stock(0xcfe4ff, 0xad3951, 0xffd994, 0xff879a, 0xffce7a, 0.84, 1.23, 0.86, 30)
const fair = stock(0xb398ff, 0x884480, 0xffda94, 0x66fbff, 0xff92a5, 0.94, 0.98, 1.02, 33)
const arc = stock(0x95caff, 0x494a96, 0xc4caff, 0x5adfff, 0xb6c2ff, 0.84, 0.62, 1.05, 36)
const brass = stock(0xffad72, 0x7b494c, 0xffc67a, 0x7ae7ff, 0xffb450, 0.91, 1.02, 0.95, 38)
const lab = stock(0x9be6de, 0x626f9d, 0xaed6ff, 0x76fff5, 0xffeda9, 0.81, 0.85, 0.93, 49)
const cinema = stock(0xeb9bcc, 0x644570, 0xffad82, 0xa591ff, 0xffbe61, 0.9, 0.85, 1.06, 42)
const conduit = stock(0x7c9adb, 0x3b485e, 0x80d2f9, 0x50fffa, 0xffb85c, 0.83, 0.59, 1.1, 42)
const cellar = stock(0x9c919e, 0x623f33, 0xffbc80, 0x87bbd3, 0xff902e, 0.84, 0.68, 0.71, 40)
const dark = stock(0x9ac3fa, 0xd2bcb2, 0xffefcc, 0xaeebff, 0xffffff, 0.347, 0.092, 0.685, 0)
const special = stock(0x9ac3fa, 0xd2bcb2, 0xffefcc, 0xaeebff, 0xffffff, 0.94, 0.49, 0.685, 0)
const silver = stock(0xbcc9f8, 0x7c7aba, 0xabe7ff, 0xd7fbff, 0x7eeaff, 1.06, 0.74, 1.04, 27)

function stockFor({ id, zone }, unlit) {
  if (unlit) return dark
  if ([301, 334, 350, 351, 352].includes(id)) return special
  if (id === 251 || zone === 'storm') return cloud
  if (id >= 4 && id <= 284) return shade
  if ([289, 292, 293, 299, 302, 303, 323, 329, 347].includes(id)) return fair
  if ([291, 297, 298, 307, 308, 314].includes(id)) return gallery
  if (id >= 310 && id <= 312) return arc
  if (id < 313) return plaza
  if ([313, 321, 324, 325, 344, 346, 348].includes(id)) return brass
  if ([315, 319, 322, 338, 349].includes(id)) return silver
  if (id <= 318 || id >= 341) return conduit
  if (id <= 328) return lab
  if (id <= 333) return cinema
  return cellar
}
export function lightRig(scene, ambient, sun, rim) {
  const lamp = new T.PointLight(0xffffff, 0, 10, 2)
  lamp.name = 'Practical light'
  scene.add(lamp)
  const target = new T.Vector3()
  const channels = [ambient.color, ambient.groundColor, sun.color, rim.color, lamp.color]
  const settings = [ambient, sun, rim, lamp]
  const gains = [0, 0, 0, 0]
  const keys = ['fill', 'direct', 'back', 'watts']
  let level
  const tone = new T.Color()
  return (room, unlit, air, ease) => {
    const style = stockFor(room, unlit)
    const step = unlit || level !== room.center.level ? 1 : ease
    level = room.center.level
    const rain = air.rain
    for (let i = 0; i < channels.length; i++) {
      tone.copy(style.colors[i]).lerp(cloud.colors[i], rain)
      channels[i].lerp(tone, step)
    }
    const s = room.site ? stationFor(room) : null
    const x = s ? s.x * 0.74 : 0,
      z = s ? s.z * 0.74 : -1
    target.set(
      room.center.x + x,
      altitude(room.center) + Math.max(3.87, Math.min(6.02, (s?.top || 2) + 1.46)),
      room.center.z + z,
    )
    // Never pan a hot lamp across the floor on a room change. New spill
    // comes up at the fixture after passing through the unlit doorway.
    if (lamp.position.distanceToSquared(target) > 18) {
      lamp.position.copy(target)
      gains[3] = 0
    }
    for (let i = 0; i < 4; i++) {
      const key = keys[i]
      const aim = T.MathUtils.lerp(style[key], cloud[key], rain)
      gains[i] += step * (aim - gains[i])
      settings[i].intensity = gains[i]
    }
  }
}
