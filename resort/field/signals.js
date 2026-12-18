// Public gestures are separate from command text, inventory deltas and
// discovery lines. Only the server names an action or chooses its models.
const tint = ['red', 'purple', 'green', 'yellow', 'blue']
export function signal(g, actor, what, props = {}) {
  const room = actor.d.room,
    peer = props.target && g.people.get(props.target)
  const hold = actor.d.bag.includes(54) || props.k === 54 || props.pair?.includes(54)
  for (const to of g.inRoom(room)) {
    if ((props.local || props.crew?.includes(to)) && to !== actor) continue
    if (what === 'whisper' && to !== actor && to !== peer) continue
    if (!g.visible(to, actor)) continue
    // Owners see losses with the next pack, after any simultaneous move.
    if (what === 'loss' && to === actor) continue
    const event = { t: 'fx', room, id: actor.id, what }
    if (peer && peer.d.room === room && g.visible(to, peer)) event.target = peer.id
    if (props.trip) {
      event.trip = props.trip
      if (props.up != null) event.up = props.up
      if (to === actor && what === 'depart') {
        event.destination = props.destination
        event.to = props.to
        if (props.crew)
          event.crew = props.crew
            .filter((other) => other !== actor && g.visible(actor, other))
            .map((other) => other.id)
      }
    }
    if (props.site) event.site = true
    if (what === 'loss') event.cause = props.cause
    if (props.voice && to === actor) event.voice = props.voice
    if (props.vision && to === actor) event.vision = props.vision
    if (props.bad && (room !== 302 || to === actor)) event.bad = true
    if (tint.includes(props.tone) && (room !== 302 || to === actor)) event.tone = props.tone
    if (props.i != null) event.i = props.i
    if (what === 'drop' && props.n > 1) {
      event.n = props.n
      event.scatter = g.world.floor[room].slice(props.i, props.i + props.n)
    }
    if (props.bot) event.bot = true
    if (what === 'tumble' && room === 336) event.small = !!actor.d.zleen
    if (what === 'drop' && props.trigger) event.trigger = props.trigger
    const handed = (what === 'give' || what === 'throw') && to === peer
    if (to === actor || handed || !hold || ['take', 'drop'].includes(what)) {
      if (props.outcome) {
        if (to === actor || props.publicEffect) event.outcome = props.outcome
        // The wobble, wire, dark side of a readout or expanding blue shell
        // can be seen across the room. Never send private recordings or text.
        else if ([0, 24, 39, 41].includes(props.k)) event.outcome = { end: props.outcome.end }
      }
      if (
        props.response &&
        (event.target || ['snap', 'warm', 'fan', 'blur', 'antenna'].includes(props.response))
      )
        event.response = props.response
      if (props.consumed) event.consumed = true
      if (Number.isInteger(props.k)) event.k = props.k
      if (Number.isInteger(props.out) && (!props.privateOut || to === actor || to === peer))
        event.out = props.out
      if (props.pair) event.pair = props.pair
    } else if (props.k != null || props.pair || props.out != null) event.veiled = true
    to.send(event)
  }
  if (what === 'whisper' && peer && (peer.d.room !== room || !g.visible(peer, actor)))
    peer.send({ t: 'fx', room: peer.d.room, id: peer.id, what: 'listen' })
}
const actions = {
  look: 'study',
  read: 'study',
  board: 'travel',
  lift: 'switch',
  stand: 'stand',
  drink: 'drink',
  touch: 'touch',
  guess: 'yell',
  slap: 'slap',
  osmotic: 'touch',
  green: 'think',
  think: 'think',
  hear: 'listen',
  listen: 'listen',
  press: 'switch',
  light: 'switch',
  spin: 'wheel',
  open: 'touch',
  box: 'touch',
  chute: 'tumble',
  dropin: 'tumble',
  enter: 'tumble',
  panel: 'switch',
  submit: 'switch',
  up: 'travel',
  down: 'travel',
  let: 'say',
}
export function station(g, p, verb, arg, operate) {
  const { room: id, bag } = p.d
  const offering =
    verb === 'feed' ||
    (id === 291 && ['play', 'word', 'open'].includes(verb)) ||
    (id === 298 && ['play', 'ball'].includes(verb))
  const i = verb === 'feed' ? g.slot(bag, arg.split(' ')[0]) : offering ? bag.indexOf(id === 291 ? 2 : 0) : -1
  const k = bag[i],
    before = bag.slice(),
    w = g.world,
    previousFloor = w.floor[id].length
  const wasReady = id === 108 ? g.now() >= (w.springAt || 0) : id === 321 ? w.globes === 5 : null
  const transferring = id === 318 ? g.inRoom(319)[0] : null
  const result = operate(g, p, verb, arg)
  if (result === false || p.d.room !== id) return result
  if (offering) {
    // Replacing the seated ring with an identical one still moves both rings
    // and resets the globes, even if the inventory ends in the same order.
    const changed = bag.join() !== before.join() || (id === 320 && k != null && k === w.ring)
    const out =
      changed && bag.length === before.length ? (id === 320 || id === 299 ? bag.at(-1) : bag[i]) : undefined
    g.fx(p, 'feed', { site: true, k, out, bad: !changed })
  } else if (verb === 'hum' || verb === 'statue') g.fx(p, p.song ? 'hum' : 'hush', { site: true })
  else if (verb === 'lift' && ['cancel', 'leave', 'join'].includes(arg)) return result
  else if (Object.hasOwn(actions, verb)) {
    const color = arg.replace(/ button$/, '')
    const tone = (id === 322 || id === 302) && tint.includes(color) ? color : undefined
    const onFloor = w.floor[id].length > previousFloor
    const prize = [291, 298, 349].includes(id)
    const out = prize
      ? onFloor
        ? w.floor[id].at(-1)
        : bag.length > before.length
          ? bag.at(-1)
          : undefined
      : undefined
    const bad =
      (id === 322 && verb === 'press' && w.globes === 0) ||
      (id === 302 && color !== 'green') ||
      (id === 352 && verb === 'submit') ||
      (id === 321 && verb === 'press' && !wasReady) ||
      (id === 345 && verb === 'press' && !w.coils) ||
      (id === 108 && verb === 'drink' && !wasReady) ||
      (id === 301 && verb === 'up') ||
      verb === 'board' ||
      (id === 349 && (verb === 'open' || verb === 'box') && out === undefined) ||
      (id === 318 && (verb === 'panel' || verb === 'press') && transferring?.d.room !== 352)
    g.fx(p, actions[verb], {
      // The departure switch is inside the cage, already in reach.
      site: !(verb === 'lift' && arg === 'go'),
      tone,
      voice: result?.voice,
      vision: result?.vision,
      bad,
      out,
      i: prize && onFloor ? previousFloor : undefined,
      local: verb === 'submit',
    })
  }
  return result
}
