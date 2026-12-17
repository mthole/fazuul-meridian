// Distances in world metres. Render, prepare and retire on three different
// radii. A player turning around or straddling a cell keeps the same meshes.
export const portable = matchMedia('(pointer: coarse)').matches || innerWidth < 740
export const visibility = portable
  ? { mist: 0.0113, small: 71, canopy: 162, detail: 73, floor: 58, terrain: 214, landmark: 193 }
  : { mist: 0.0101, small: 85, canopy: 184, detail: 85, floor: 68, terrain: 240, landmark: 216 }
export function landscapeCache(root, make) {
  const tiles = new Map()
  let jobs = [],
    lastX = Infinity,
    lastZ = Infinity
  return (x, z, plan) => {
    const fresh = Math.hypot(x - lastX, z - lastZ) > 5.1
    if (fresh) {
      lastX = x
      lastZ = z
      const wants = new Set()
      jobs = []
      plan((key, dist, range, shade, inner, args) => {
        // 32m of lead time at running speed and a second ring on the way out.
        if (dist > range + 60) return
        wants.add(key)
        const node = tiles.get(key)
        if (node === undefined) {
          if (dist < range + 32 && dist >= inner - 32)
            jobs.push({
              key,
              dist,
              range,
              shade,
              inner,
              args,
              spare: Math.max(dist - range, inner ? inner - dist : -Infinity),
            })
        } else if (node) {
          node.visible = dist < range + 5 && dist >= inner
          if (shade) node.castShadow = dist < shade
        }
      })
      for (const [k, m] of tiles)
        if (!wants.has(k)) {
          if (m) {
            m.geometry.dispose()
            root.remove(m)
          }
          tiles.delete(k)
        }
      jobs.sort((a, b) => a.spare - b.spare)
    }
    const start = performance.now()
    while (jobs.length) {
      const { key, dist, range, shade, inner, args } = jobs.shift()
      const node = make(...args)
      if (node) {
        node.visible = dist < range + 5 && dist >= inner
        if (shade) node.castShadow = dist < shade
        root.add(node)
      }
      tiles.set(key, node)
      if (jobs.length && jobs[0].spare > 0 && performance.now() - start > 1.2) break
    }
    return tiles
  }
}
