// One-shot events describe effects of resolved game actions. They are never
// persisted, included in the neighborhood, or regenerated during resync.
export function moment(g, rooms, cue, data) {
  for (const room of Array.isArray(rooms) ? rooms : [rooms])
    for (const p of g.inRoom(room)) p.send({ t: 'moment', room, cue, ...data })
}
export function privateMoment(p, cue, data) {
  p.send({ t: 'moment', room: p.d.room, cue, local: true, ...data })
}

// The countdown lives in the simulation. Use discrete transitions so a refresh,
// an extra green thought, or a repeated press can't chime a channel twice.
export const sequence = ['blue', 'green', 'purple', 'red', 'yellow']
const lab = [320, 321, 322, 323]
const coils = [341, 342, 343, 345]
const chambers = [310, 311, 312]
export function circuits(w) {
  const { green, sparks, lab, coils, globes, hallLit, lock } = w
  return {
    green,
    sparks,
    lab,
    coils,
    globes,
    hallLit,
    sealed: !!lock,
    lights: [green > 1, sparks, lab, coils],
  }
}
export function changes(g, before) {
  const after = circuits(g.world)
  if (after.green !== before.green)
    moment(g, [302, 303], 'chorus', { count: after.green, rising: after.green > before.green })
  if (after.sealed !== before.sealed) moment(g, [305, 307, 308], 'seal', { on: after.sealed })
  if (after.sparks !== before.sparks) moment(g, chambers, 'link', { on: after.sparks })
  if (after.hallLit !== before.hallLit) moment(g, 336, 'flood', { on: after.hallLit })
  if (after.globes !== before.globes)
    for (const id of lab)
      moment(g, id, 'globes', {
        count: after.globes,
        previous: before.globes,
        ...(id === 323 && {
          colors: after.globes ? [sequence[after.globes - 1]] : sequence.slice(0, before.globes).reverse(),
        }),
      })
  if (after.lab !== before.lab) moment(g, lab, 'circuit', { on: after.lab })
  if (after.coils !== before.coils) moment(g, coils, 'resonate', { on: after.coils })
  const switched = after.lights.flatMap((v, i) => (v !== before.lights[i] ? [i] : []))
  if (switched.length) moment(g, 318, 'relay', { lights: after.lights, switched })
}
