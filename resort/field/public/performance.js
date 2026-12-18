import { instrument } from './mechanisms.js'
import { recital } from './speech.js'
import * as T from './three.js'
import { group, destroy, pose } from './forms.js'
import { delighted } from './attention.js'
import { animate, duration, envelope, handwork } from './acting.js'
import { stageProps } from './props.js'
import { stationFor } from './fixtures.js'
import { rest } from './layout.js'
import { altitude } from './island.js'

const vec = (x, y, z) => new T.Vector3(x, y, z)
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
const paired = new Set(['give', 'throw', 'whisper'])
const noGloves = new Set(['answer', 'depart', 'arrive', 'launch', 'tumble', 'travel'])
const objectSpot = (r, a, y) => vec(r.center.x + a.x, altitude(r.center, a.x, a.z) + y, r.center.z + a.z)
function destination(r) {
  const a = stationFor(r)
  return objectSpot(r, a, Math.min(3.81, Math.max(0.65, (a.top + a.base) / 2)))
}
function handAt(point, root) {
  return Math.atan2(point.x - root.position.x, root.position.z - point.z)
}
// Short-lived animation state lives outside the map cache. The game has
// already resolved each action. Network input never drives joint angles.
export function performanceStage(world, players, eye, motion, score) {
  const pending = [],
    tracks = new Map(),
    receivers = new Map()
  // A model can be in transit, in the inspection window or on its stand.
  // Reconcile all three before rendering, even on a multiplayer refresh.
  const concealed = new Set()
  function conceal(o) {
    o.q.visible = false
    concealed.add(o)
  }
  let time = 0,
    emphasis = 0
  function queue(message, art) {
    if (document.hidden && !message.vision) return
    if (message.what === 'take' && message.bot && art?.parts.floats) {
      const robot = art.parts.floats.find((o) => o.kind === 'robot')
      if (robot) message.from = robot.q.getWorldPosition(vec())
    }
    if (message.what === 'depart') {
      const a = players.get(message.id)
      if (a) {
        message.from = a.root.position.clone()
        if (message.trip && a.el)
          message.departing = { color: a.color, zleen: a.zleen, angle: a.root.rotation.y }
      }
    }
    // A room can keep speaking while a guest picks something up. Giving
    // the recording its own track also keeps it independent of a hum pose.
    if (message.what === 'loss' && message.cause === 'beam') message.site = true
    if (message.voice) {
      const vocal = recital(message.voice)
      if (vocal) queue({ room: message.room, what: 'recital', site: true, vocal })
    }
    if (pending.length >= 24) pending.shift()
    pending.push(message)
  }
  function clear(key) {
    const task = tracks.get(key)
    if (!task) return
    task.sound?.stop?.()
    task.control?.reset()
    destroy(task.root)
    tracks.delete(key)
  }
  function begin(t, state, room, art, viewer) {
    time = t
    for (const o of concealed) o.q.visible = true
    concealed.clear()
    const showing = (m) =>
      viewer && viewer.k === m.k && viewer.i === m.i && !viewer.touched && !motion.matches
    const sourceFor = (m) => art.parts.floats.find((o) => o.kind === 'take' && o.i === m.i && o.k === m.k)
    if (viewer?.i != null) {
      const source = sourceFor(viewer)
      if (source) conceal(source)
    }
    receivers.clear()
    for (const [key, task] of tracks) {
      const m = task.m
      if (
        (m.viewer && !showing(m)) ||
        (task.source && task.source !== sourceFor(m)) ||
        (room.id !== m.room && !(m.what === 'loss' && m.id === state.id)) ||
        (task.reading ? state.thought !== m : t >= task.until) ||
        (m.id && !players.has(m.id) && m.what !== 'depart')
      )
        clear(key)
    }
    let waiting = 0
    for (const m of pending) {
      const loss = m.what === 'loss'
      if (m.room !== room.id && !(loss && m.id === state.id)) continue
      if (m.viewer && !showing(m)) continue
      const source = m.what === 'inspect' && m.i != null ? sourceFor(m) : null
      if (m.what === 'inspect' && m.i != null && !source) continue
      if (m.vision && m.id !== state.id) delete m.vision
      if (m.id === state.id && state.thought && m !== state.thought && !loss && !m.trigger) continue
      if (m.vision && m.what !== 'think' && m !== state.thought) continue
      const player = players.get(m.id)
      // Entry detectors can fire before the next visitor list, especially
      // when a cloak expires on that step. Wait for this pilot in this room.
      // Never put their effect on the observer or a distant passerby.
      if (loss && m.id !== state.id) {
        if (m.waitUntil != null && t >= m.waitUntil) continue
        if (!player || player.p?.afar) {
          m.waitUntil ??= t + 1.5
          pending[waiting++] = m
          continue
        }
      }
      if (!player && m.id && m.what !== 'depart') continue
      const key = loss
        ? Symbol('loss')
        : m.vocal
          ? 'recital'
          : m.what === 'depart'
            ? 'out' + m.id
            : m.what === 'drop' && (m.room === 307 || m.trigger)
              ? 'drop' + m.id
              : m.id || 'site'
      if (tracks.has(key)) clear(key)
      if (tracks.size >= 20) clear([...tracks.keys()].find((id) => id !== state.id))
      const root = group(world)
      const site = m.site ? destination(room) : null
      const floor = m.from ?? (m.i != null ? objectSpot(room, rest(room, m.i), 0.93) : null)
      const landings = m.scatter?.slice(1).map((_, i) => objectSpot(room, rest(room, m.i + 1 + i), 0.935))
      const length = duration(m.what, m)
      const origin = m.from && m.what === 'depart' ? m.from : (player?.root.position ?? site ?? room.center)
      const spot = vec(origin.x, origin.y ?? 0, origin.z)
      if (player || m.what === 'depart') spot.y += 1.22
      const task = {
        root,
        source,
        m,
        site,
        floor,
        landings,
        origin: spot,
        newSound: !m.resumed,
        reading: m === state.thought && !!m.vision,
        side: m.vision || m.outcome ? clearSide(m.id) : undefined,
        start: m.resumed ? t - (m.what === 'think' ? 0.58 * length : 18) : t,
        until: t + (m.outcome?.end ?? length),
        length,
        p: 0,
        update: stageProps(root, m, motion.matches),
      }
      if (m.what === 'combine' && m.out != null && !m.bad) delighted(player, room.id, t)
      tracks.set(key, task)
    }
    pending.length = waiting
    for (const task of tracks.values()) {
      const { m } = task
      const phase = Math.max(0, (t - task.start) / task.length)
      // Let the pose settle into a slow idle while the thinker is reading.
      // Keep the original task alive so the cue and entrance play only once.
      task.p =
        task.reading && m.what === 'think' && phase > 0.58
          ? 0.58 + (motion.matches ? 0 : 0.041 * Math.sin((phase - 0.58) * 3.1))
          : Math.min(1, phase)
      if (m.site) {
        if (task.mount !== art.stone.root) {
          task.mount = art.stone.root
          task.control = instrument(task.mount, m)
        }
        if (task.control) task.site = task.control.sample(task.p, motion.matches)
      }
      if (m.target && paired.has(m.what)) receivers.set(m.target, task)
      if (task.source) conceal(task.source)
      else if (m.i != null && m.what !== 'take' && task.p < (m.what === 'drop' ? 0.79 : 0.916)) {
        const parts = art.parts.floats.filter(
          (o) =>
            o.kind === 'take' &&
            o.i >= m.i &&
            o.i < m.i + (m.n || 1) &&
            (o.i > m.i || m.veiled || o.k === (m.out ?? m.k)),
        )
        for (const o of parts) conceal(o)
      }
    }
    const hero = tracks.get(state.id)
    if (viewer) {
      const waiting = !!hero?.m.viewer && hero.p < 0.56
      if (viewer.el.classList.contains('presenting') !== waiting)
        viewer.el.classList.toggle('presenting', waiting)
    }
    if (hero?.m.vision && state.steering) hero.dismissed = true
    emphasis =
      hero && handwork(hero.m.what) && !motion.matches && hero.m.what !== 'take' && hero.m.what !== 'drop'
        ? envelope(hero.p, 0.31, 0.76)
        : 0
  }
  function perform(a, id, heading, self, dt, yaw) {
    // Infer the step from the same world-space stride for both pilots.
    // Keep its direction through the brief easing at the end of a walk.
    if (Math.hypot(a.dx, a.dz) > 0.0001) a.stepAngle = Math.atan2(a.dx, -a.dz) - heading
    pose(a, time, a.run, a.phase, a.stepAngle)
    const main = tracks.get(id),
      other = receivers.get(id)
    const task = main ?? other
    a.performing = !!task && task.p < 1
    let desired = heading
    if (task && task.m.what !== 'recall' && task.p < 1) {
      const { m, p, site, floor } = task
      const v = main ? m.what : m.what === 'whisper' ? 'listen' : 'receive'
      const target =
        players.get(main ? m.target : m.id)?.root.position ?? site ?? (m.what === 'inspect' ? null : floor)
      const alpha = envelope(p, 0.23, 0.77) * (motion.matches ? 0 : 1) * Math.max(0, 1 - a.run * 1.62)
      if (target && Math.hypot(target.x - a.root.position.x, target.z - a.root.position.z) > 0.41) {
        desired = turn(heading, handAt(target, a.root), alpha)
      } else if (
        handwork(v) ||
        ['clap', 'wave', 'salute', 'laugh', 'whistle', 'applaud', 'bow', 'cheer', 'wink', 'nod'].includes(v)
      ) {
        // Turn into three-quarter profile so the prop clears the backpack.
        desired = turn(
          heading,
          (self ? yaw : heading) +
            (v === 'combine' || v === 'split' || v === 'shuffle' || v === 'wave'
              ? 2.51
              : task.reading && task.side < 0
                ? -2.13
                : 2.13),
          alpha,
        )
      }
      animate(a, main ? m : { what: v }, p, motion.matches)
    }
    a.root.rotation.y = turn(a.root.rotation.y, -desired, 1 - Math.exp(-dt * 18))
  }
  // Pick a side once, so a walking companion cannot make the image jump.
  function clearSide(self) {
    let occupants = 0
    const sample = vec()
    for (const [id, a] of players) {
      if (id === self) continue
      sample.copy(a.root.position)
      sample.y += 1.75
      sample.project(eye)
      if (sample.z < 0 || sample.z > 1 || Math.abs(sample.x) > 1 || Math.abs(sample.y) > 0.87) continue
      occupants += Math.sign(sample.x) * Math.max(0, 1 - Math.abs(sample.y - 0.25))
    }
    return occupants > 0 ? -1 : 1
  }
  const exclusions = []
  function finish(self) {
    exclusions.length = 0
    let reserved
    for (const task of tracks.values()) {
      const { m, update, p, origin, site, floor, landings } = task
      const actor = players.get(m.id) ?? players.get(self)
      if (!actor) continue
      if (task.newSound) {
        task.newSound = false
        task.sound = score?.(
          m,
          origin,
          players.get(m.target)?.root.position ?? site ?? floor,
          players.get(self),
          eye,
        )
      }
      if (m.trip && m.what !== 'depart') {
        origin.copy(actor.root.position)
        origin.y += 1.22
      }
      const first = !actor.root.visible && m.id === self && !noGloves.has(m.what)
      const rect = update({
        time,
        p,
        elapsed: Math.max(0, time - task.start),
        beat: task.sound?.beat?.(),
        dismissed: task.dismissed,
        side: task.side,
        actor,
        other: players.get(m.target),
        receiving: m.target === self && !players.get(self)?.root.visible,
        first,
        eye,
        origin,
        site,
        anchor: task.control?.part,
        floor,
        source: task.source?.q,
        landings,
      })
      if (m.vision && m.id === self) reserved = rect
      if (m.outcome && rect) exclusions.push(rect)
    }
    return reserved
  }
  return {
    queue,
    begin,
    perform,
    finish,
    exclusions,
    lift(id) {
      const t = tracks.get(id)
      return t && ['jump', 'think', 'hum', 'whistle', 'dance', 'cheer'].includes(t.m.what)
        ? envelope(t.p) * 0.89
        : 0
    },
    focus(id) {
      const main = tracks.get(id),
        task = main ?? receivers.get(id)
      if (!task || task.p > 0.94 || motion.matches) return null
      const target = players.get(main ? task.m.target : task.m.id)
      if (target) return { point: target.root.position, paired: true }
      if (task.site) return { point: task.site }
      return null
    },
    thoughtSide(id) {
      return tracks.get(id)?.side
    },
    get emphasis() {
      return emphasis
    },
  }
}
