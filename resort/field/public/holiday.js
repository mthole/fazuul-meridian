import * as T from './three.js'
import { group, destroy } from './forms.js'
import { flyleaf } from './waybook.js'

const pi = Math.PI,
  V = (...params) => new T.Vector3(...params),
  Q = () => new T.Quaternion()
const sat = (t) => Math.max(0, Math.min(1, t)),
  lin = (a, b, t) => a + (b - a) * t,
  unit = (t, a, b) => sat((t - a) / (b - a)),
  smooth = (t) => t * t * (3 - 2 * t),
  ease = (t, a, b) => smooth(unit(t, a, b))
const canvas = (w, h) => {
  const v = document.createElement('canvas')
  v.width = w
  v.height = h
  return v
}
const tex = (c) => {
  let map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
function panel(p, w, h, map, x, y, z) {
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide, toneMapped: false, fog: false }),
  )
  p.add(m)
  m.position.set(x, y, z)
  m.userData.solo = true
  return m
}

// The old writing and temporary transit display are local props. Keep the
// real schedule ticking underneath so it is current on the first free frame.
export function holiday(landscape, art, eye) {
  const stage = group(landscape),
    root = group(stage)
  root.position.copy(art.root.position)
  const { dispatch } = art
  const desk = dispatch.stands.find((v) => v.page === 'book').g
  const board = dispatch.stands.find((v) => v.page === 'departures').g
  const anchor = (parent) => {
    const a = group(root)
    a.position.copy(parent.position)
    a.rotation.copy(parent.rotation)
    return a
  }
  const book = group(anchor(desk), -0.15, 1.667, 0.136)
  book.rotation.x = -0.439

  let seed = 662017
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const line = (c, x, y, x2, y2, th, col) => {
    c.strokeStyle = col
    c.lineWidth = th
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x2, y2)
    c.stroke()
  }
  function print(c, text, x, y, f, color, align = 'center', max = 1e4, space = 0) {
    c.save()
    c.font = f
    c.fillStyle = color
    c.textAlign = align
    c.textBaseline = 'middle'
    c.letterSpacing = space + 'px'
    c.fillText(text, x, y, max)
    c.restore()
  }
  function star(c, x, y, r, color) {
    c.save()
    c.translate(x, y)
    c.fillStyle = color
    c.beginPath()
    c.moveTo(0, -r)
    for (let j = 0; j < 4; j++) {
      c.quadraticCurveTo(0.14 * r, -0.14 * r, r, 0)
      c.rotate(pi / 2)
    }
    c.fill()
    c.restore()
  }
  function paper(c, w, h, left) {
    const gradient = c.createLinearGradient(0, 0, w, h)
    gradient.addColorStop(0, left ? '#f9ecc8' : '#f9e6b5')
    gradient.addColorStop(0.49, left ? '#ffefc2' : '#ffefc7')
    gradient.addColorStop(1, left ? '#f5d89e' : '#f5d99e')
    c.fillStyle = gradient
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 27000; i++) {
      c.fillStyle = rand() < 0.5 ? 'rgba(137,82,28,0.072)' : 'rgba(255,255,240,0.17)'
      c.fillRect(rand() * w, rand() * h, 1 + rand() * 3, rand() * 3.1)
    }
    for (let i = 0; i < 11; i++) {
      c.fillStyle = 'rgba(150,85,34,0.036)'
      c.beginPath()
      c.arc(rand() * w, rand() * h, rand() * 17, 0, 2 * pi)
      c.fill()
    }
  }
  function guestPage(s) {
    const left = s < 0,
      w = 884,
      h = 996,
      page = canvas(w, h),
      c = page.getContext('2d')
    paper(c, w, h, left)
    const col = '#9c4e28',
      pen = '#173c42'
    line(c, 62, 82, 196, 82, 3, '#b4763c')
    line(c, w - 196, 82, w - 62, 82, 3, '#b4763c')
    for (let x of [212, w - 212]) star(c, x, 82, 12, '#b85e29')
    print(c, left ? 'FAZUUL' : 'GUESTBOOK', w / 2, 85, 'bold 45px Term', col, 'center', 410, 9)
    for (let y = 245; y <= 935; y += 112) line(c, 55, y, 829, y, 2, '#8b765155')
    const notes = flyleaf[left ? 0 : 1]
    c.save()
    c.translate(left ? 86 : 75, 201)
    c.rotate(left ? -0.021 : 0.011)
    const hand = '"Bradley Hand", "Marker Felt", "Segoe Print", "Comic Sans MS", Field, sans-serif'
    for (let [i, t] of notes.entries()) {
      c.save()
      c.translate(8 * rand(), 112 * i + rand() * 8)
      c.rotate((rand() - 0.5) * 0.021)
      print(c, t, 0, 0, (left && i < 2 ? '100px ' : '89px ') + hand, pen, 'left', 717)
      c.restore()
    }
    c.strokeStyle = '#be5428'
    c.lineCap = 'round'
    c.lineWidth = 6
    c.beginPath()
    if (left) {
      c.moveTo(190, 48)
      c.quadraticCurveTo(238, 38, 309, 43)
      c.moveTo(185, 56)
      c.quadraticCurveTo(235, 48, 280, 49)
    } else {
      c.moveTo(509, 504)
      c.quadraticCurveTo(597, 492, 706, 491)
    }
    c.stroke()
    c.restore()
    if (left) {
      c.save()
      c.translate(302, 824)
      c.rotate(0.04)
      for (let group = 0; group < 5; group++)
        for (let n = 0; n < (group === 4 ? 3 : 5); n++) {
          let x = group * 125 + n * 20
          if (n < 4) line(c, x, rand() * 9, x - 5 + rand() * 11, 55 + rand() * 19, 5, '#365355')
          else line(c, x - 92, 57, x - 3, 10, 5, '#ad5035')
        }
      c.restore()
    } else {
      c.save()
      c.translate(622, 851)
      c.rotate(-0.3)
      // In the margin, the same paper plane as on the boarding pass.
      c.strokeStyle = '#22535e'
      c.lineJoin = 'round'
      c.lineWidth = 5
      c.beginPath()
      c.moveTo(-82, -64)
      c.lineTo(101, -17)
      c.lineTo(-80, 65)
      c.lineTo(-47, 0)
      c.closePath()
      c.moveTo(-47, 0)
      c.lineTo(101, -17)
      c.stroke()
      c.setLineDash([14, 14])
      c.beginPath()
      c.moveTo(-94, 2)
      c.bezierCurveTo(-227, 58, -230, -118, -308, -74)
      c.bezierCurveTo(-442, 8, -146, 42, -259, -16)
      c.bezierCurveTo(-328, -52, -377, 3, -446, -110)
      c.stroke()
      c.restore()
    }
    const shadow = c.createLinearGradient(left ? w : 0, 0, left ? 0 : w, 0)
    shadow.addColorStop(0, '#81512488')
    shadow.addColorStop(0.022, '#88572943')
    shadow.addColorStop(0.116, '#96592e08')
    shadow.addColorStop(0.58, '#ffffff00')
    shadow.addColorStop(0.96, '#ffffff07')
    shadow.addColorStop(1, '#8f542a2d')
    c.fillStyle = shadow
    c.fillRect(0, 0, w, h)
    const leaf = group(book, 0.39 * s, 0.054, 0)
    leaf.rotation.z = s * 0.14
    panel(leaf, 0.741, 0.831, tex(page), 0, 0.078, 0).rotation.x = -pi / 2
  }

  const liveRoll = board.getObjectByName('Departure roll')
  const back = canvas(1044, 720),
    pen = back.getContext('2d')
  const roll = panel(anchor(board), 3.13, 2.16, tex(back), 0, 2.44, 0.236)
  pen.scale(0.72, 0.72)

  const flipTimes = [0, 0.033, 0.1, 0.066, 0.166, 0.134, 0.2]
  let lastPhase = ''
  function flap(t) {
    let phase = flipTimes.map((n) => unit(t, 8.6 + n, 9.26 + n)),
      key = phase.join('.')
    if (lastPhase === key) return
    lastPhase = key
    const w = 1450,
      h = 1000,
      c = pen
    c.fillStyle = '#0a2531'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ffc470'
    c.fillRect(0, 0, w, 211)
    print(c, 'RESORT TRANSIT', w / 2, 111, 'bold 139px Term', '#132834', 'center', 1235, 2)
    for (let row = 0; row < 2; row++) {
      let y = 365 + row * 252
      print(c, row ? 'BEAM OUT' : 'BEAM IN', 82, y + 3, 'bold 98px Term', '#fef0c9', 'left', 492)
      for (let i = 0; i < 7; i++) {
        let x = 666 + 105 * i,
          p = row ? phase[i] : 0
        let q = p * 6,
          k = Math.floor(q),
          a = q - k,
          final = p >= 1
        let letters = [' ONLINE', 'VRUDWQH', 'IKKQNDQ', 'QSCZBRT', 'CAIDUQL', 'BJGXPKT', 'OFFLINE']
        c.fillStyle = '#061b25'
        c.fillRect(x - 49, y - 94, 99, 192)
        for (let side = 0; side < 2; side++) {
          let letter = letters[k][i]
          c.save()
          c.translate(x, y)
          c.beginPath()
          c.rect(-49, side ? 3 : -91, 98, 88)
          c.clip()
          c.fillStyle = side ? '#193642' : '#254453'
          c.fillRect(-49, -93, 98, 186)
          if (!final && a > 0) {
            if (!side) letter = letters[k + 1][i]
            if (side && a > 0.5) letter = letters[k + 1][i]
            if (side && a > 0.5) c.scale(1, Math.max(0.03, -Math.cos(a * pi)))
          }
          print(
            c,
            letter,
            0,
            4,
            'bold 142px Term',
            final ? '#ffb55b' : p > 0 ? '#bed4c9' : '#87f4dc',
            'center',
            95,
          )
          c.restore()
        }
      }
    }
    line(c, 80, 780, 1371, 780, 4, '#34505a')
    if (phase.every((p) => p === 1)) {
      print(c, 'PLEASE STAND BY', w / 2, 883, 'bold 87px Term', '#ffcb80', 'center', 1140, 14)
    } else {
      for (let i = -7; i <= 7; i++) {
        c.fillStyle = Math.abs(i) === (phase[0] > 0 ? 3 : 0) ? '#ffb466' : '#3c5963'
        c.fillRect(703 + 85 * i, 873, 45, 14)
      }
    }
    roll.material.map.needsUpdate = true
  }

  const column = group(stage)
  function radiate(geometry, color, op) {
    const m = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
      }),
    )
    m.userData = { solo: true, op }
    column.add(m)
    return m
  }
  const bands = Array.from({ length: 4 }, (_, i) => {
    const m = radiate(new T.TorusGeometry(0.84, 0.021, 6, 60), i === 2 ? 0xffd681 : 0x83fff6, 1)
    m.rotation.x = -pi / 2
    return m
  })
  const beam = radiate(new T.CylinderGeometry(1.14, 0.935, 19, 32, 1, true), 0x8cfff7, 0.36)
  beam.position.y = 9.54
  const aura = radiate(new T.CylinderGeometry(0.65, 0.715, 19, 32, 1, true), 0xcefffa, 0.28)
  aura.position.y = 9.54
  const ground = radiate(new T.CircleGeometry(1.32, 60), 0x95fff9, 0.41)
  ground.rotation.x = -pi / 2
  ground.position.y = 0.068
  // One draw for the sparks even on phones.
  const points = Array.from({ length: 94 }, () => [
    rand() * 2 * pi,
    0.51 + rand() * 0.89,
    rand(),
    rand() * 2.11,
  ])
  const spark = new T.InstancedMesh(
    new T.OctahedronGeometry(0.033),
    new T.MeshBasicMaterial({ color: 0xaffff9 }),
    points.length,
  )
  spark.userData.solo = true
  spark.frustumCulled = false
  column.add(spark)
  const dot = new T.Object3D()
  function arrival(t, hero, quiet) {
    column.visible = !quiet && t > 3.63 && t < 5.07
    if (!hero) return
    if (t < (quiet ? 3.63 : 4.096)) hero.visible = false
    if (!column.visible) return
    column.position.copy(hero.position)
    const phase = ease(t, 3.63, 4.09) * (1 - ease(t, 4.18, 4.64)),
      u = unit(t, 3.68, 4.6)
    for (const a of [aura, beam, ground]) a.material.opacity = a.userData.op * phase
    for (let i = 0; i < bands.length; i++) {
      let v = unit(t, 3.67 + i * 0.096, 4.23 + i * 0.111)
      bands[i].scale.setScalar(0.75 + 0.61 * v)
      bands[i].position.y = 0.09 + 5 * (1 - v) ** 3
      bands[i].material.opacity = Math.sin(v * pi)
    }
    for (let [i, [angle, r, d, l]] of points.entries()) {
      const b = angle + u * 0.43,
        v = unit(t, 3.79 + d * 0.31, 4.57 + d * 0.49),
        rad = r * (0.6 + v)
      dot.position.set(Math.sin(b) * rad, 0.13 + (1 - d) * 2.44 + v * l, Math.cos(b) * rad)
      dot.scale.set(0.61, 1 + l * 2, 0.57).multiplyScalar(Math.sin(v * pi))
      dot.updateMatrix()
      spark.setMatrixAt(i, dot.matrix)
    }
    spark.instanceMatrix.needsUpdate = true
  }

  const pass = canvas(1650, 708),
    a = pass.getContext('2d')
  const cream = '#ffedbc',
    deep = '#10576a',
    orange = '#e35d2d',
    mint = '#94e6cf'
  paper(a, 1650, 708, true)
  a.fillStyle = deep
  a.fillRect(0, 0, 1650, 52)
  a.fillRect(0, 75, 1650, 130)
  a.fillStyle = mint
  a.fillRect(0, 52, 1650, 23)
  a.fillStyle = orange
  a.fillRect(0, 595, 1650, 78)
  a.fillStyle = '#ffb848'
  a.fillRect(0, 673, 1650, 22)
  a.fillStyle = deep
  a.fillRect(0, 695, 1650, 13)
  print(a, 'FAZUUL', 301, 144, 'bold italic 102px Field', cream, 'center', 436, 5)
  print(a, 'RESORT TRANSIT', 825, 141, 'bold 49px Term', cream, 'center', 409, 4)
  print(a, 'GUEST   /   DAY ONE', 92, 284, 'bold 53px Term', deep, 'left', 906, 6)
  print(a, 'Seven-day holiday', 84, 398, 'bold 118px Field', '#143849', 'left', 936, -3)
  line(a, 91, 493, 1008, 493, 4, '#9e8668')
  for (let v = 0; v < 9; v++) star(a, 135 + v * 103, 541, 20, v === 4 ? orange : deep)
  print(a, 'RETURN', 1383, 144, 'bold 72px Term', cream, 'center', 449, 12)
  print(a, 'HOME', 1383, 310, 'bold 142px Term', '#163e49', 'center', 429, 8)
  a.save()
  a.translate(1374, 471)
  a.rotate(-0.112)
  a.strokeStyle = '#c14a23'
  a.lineWidth = 11
  a.beginPath()
  a.roundRect(-219, -63, 438, 125, 12)
  a.stroke()
  print(a, 'STANDBY', 0, 6, 'bold 82px Term', '#b94421', 'center', 400, 5)
  a.restore()
  a.save()
  a.setLineDash([20, 14])
  line(a, 1110, 0, 1110, 708, 8, '#6b583c99')
  a.restore()
  a.fillStyle = '#7c542615'
  a.fillRect(0, 354, 1650, 354)
  line(a, 0, 354, 1650, 354, 2, '#ae723863')
  line(a, 0, 350, 1650, 350, 3, '#fff9dd6e')
  const passmap = tex(pass),
    ticket = group(stage)
  const halves = [-1, 1].map((s) => {
    let h = group(ticket)
    const m = panel(h, 0.316, 1.47, passmap, s * 0.158, 0, 0)
    m.rotation.x = -pi / 2
    const uv = m.geometry.attributes.uv
    for (let j = 0; j < 4; j++) {
      let x = uv.getX(j),
        y = uv.getY(j)
      uv.setXY(j, y, (1 - x) * 0.5 + (s < 0 ? 0.5 : 0))
    }
    m.material.fog = false
    return h
  })
  const position = V(),
    orientation = Q()
  // Fold along the actual tear strip. Swap meshes once, at the edge-on
  // crease, and fly the existing glider into its normal westward route.
  ticket.visible = false
  function launch({ t, quiet }, plane, shade) {
    let u = ease(t, 0, 0.54),
      f = ease(t, 1.65, 2.03),
      s = ease(t, 2.03, 2.5),
      v = ease(t, 2.03, 3.86),
      w = ease(t, 2.65, 3.86)
    const depth = Math.max(
      1.13,
      0.735 / Math.tan((eye.fov * pi) / 360) / eye.aspect / (eye.aspect < 1 ? 0.84 : 0.71),
    )
    const px = quiet ? 0 : -0.016 + 0.023 * Math.sin(t * 4),
      py = quiet ? 0.14 : 0.14 - 1.2 * (1 - u) + 0.026 * Math.sin(t * 5) + 0.05 * f
    position
      .set(px, py, -depth + (quiet ? 0 : -0.1 * f + 0.034 * Math.cos(t * 3.04)))
      .applyQuaternion(eye.quaternion)
      .add(eye.position)
    if (quiet) {
      s = v = w = 1
      f = 0
    }
    orientation
      .copy(eye.quaternion)
      .multiply(
        Q().setFromEuler(
          new T.Euler(
            pi / 2 - (quiet ? 0 : 0.07) * (1 - f),
            0,
            -pi / 2 + (quiet ? 0 : 0.058) * Math.sin(2 * t) * (1 - f),
            'ZXY',
          ),
        ),
      )
    ticket.visible = t < 2.035
    if (ticket.visible) {
      ticket.position.copy(position)
      ticket.quaternion.copy(orientation)
      for (let j = 0; j < 2; j++) halves[j].rotation.z = (2 * j - 1) * (0.089 + 1.459 * f)
      shade.visible = plane.visible = false
      return
    }
    position.lerp(plane.position, v)
    position.y += 0.58 * Math.sin(v * pi)
    let side = 0.79 * Math.min(1, eye.aspect) * Math.sin(v * 2 * pi)
    position.addScaledVector(V(1, 0, 0).applyQuaternion(eye.quaternion), side)
    plane.visible = shade.visible = true
    plane.position.copy(position)
    plane.quaternion
      .copy(orientation.slerp(plane.quaternion, Math.max(v, ease(t, 2.07, 3.23))))
      .multiply(Q().setFromEuler(new T.Euler(0.15 * Math.sin(v * 2 * pi), 0, -0.22 * side)))
    plane.children[0].rotation.z = -(plane.children[1].rotation.z = lin(
      1.55,
      plane.children[1].rotation.z,
      s,
    ))
    for (const wing of plane.children) wing.scale.y = 0.02 + 0.98 * s
    const size = plane.scale.x
    plane.scale.set(0.46 + 0.47 * s, 0.95, 0.926).lerp(V(size, size, size), v)
    shade.scale.multiplyScalar(w)
    shade.visible = w > 0
  }

  // Frame the real desk, roll and book. Never move a guest or rewrite
  // their yaw. In portrait, each leaf gets the full width of the screen.
  function aim(space, a, b, f, up = [0, 1, 0]) {
    eye.up.set(...up).applyQuaternion(space.getWorldQuaternion(Q()))
    eye.position.copy(space.localToWorld(V(...a)))
    eye.lookAt(space.localToWorld(V(...b)))
    eye.up.set(0, 1, 0)
    eye.fov = f
    eye.updateProjectionMatrix()
  }
  function frame(w, me, width, height) {
    const { t, stage: shot, quiet } = w
    const aspect = width / height
    const tall = aspect < 1
    const fit = (f, aspectMin) =>
      (Math.atan(Math.tan((f * pi) / 360) * Math.max(1, aspectMin / aspect)) * 360) / pi
    const move = (from, to) => (quiet ? 0.5 : unit(t, from, to))
    if (shot === 'fold') {
      // A replay might start with the saved view facing away from the gate.
      // Show the westward flight without changing the guest's heading.
      if (w.replay) {
        const { x, z } = V()
          .copy(me?.position || root.position)
          .sub(root.position)
        aim(root, [x + 5.6, 2.71, z], [x - 6, 1.34, z], tall ? 68 : 58)
      }
      return
    }
    arrival(t, me, quiet)
    flap(quiet ? (t < 8.9 ? 0 : 10) : t)
    if (shot === 'sky' || shot === 'postcard') {
      const u = move(0, 3.63)
      if (tall) aim(root, [17 - 3 * u, 14 - 1.2 * u, 9], [-67, 12, -11], 65)
      else aim(root, [18 - 5 * u, 14.6 - 2 * u, 10 + 1.9 * u], [-67, 25.82 - 2.34 * u, -1.5], 46 - 2 * u)
    } else if (shot === 'beam') {
      const u = move(3.63, 5.63)
      const { x, z } = V()
        .copy(me?.position || root.position)
        .sub(root.position)
      const distance = tall ? 5.51 : 6.68
      aim(
        root,
        [x + distance + 0.32 * u, 1.88 + 0.26 * u, z - (tall ? 1.19 : 2.54) + 0.47 * u],
        [x - 5, 2, z + 1.4],
        tall ? 62 : 48,
      )
    } else if (shot === 'desk') {
      const u = move(5.63, 7.97)
      aim(
        desk,
        [-1.53 + 0.64 * u, 2.39 + 0.07 * u, 5.55 - 0.75 * u],
        [0.08, 1.79 + 0.14 * u, 0],
        fit(39.5, 1.1),
      )
    } else if (shot === 'board') {
      const u = move(7.97, 10.97)
      aim(board, [-1.15 + 0.46 * u, 1.92 + 0.3 * u, 4.66 - 0.29 * u], [0, 2.41, 0], fit(38, 1.27))
    } else if (shot === 'leaf') {
      // Follow the open spread across its spine on phones. A rotation
      // can reveal both pages and still remember where the reader was.
      const across = w.page === 2 ? (quiet ? 1 : ease(performance.now() - w.turnedAt, 0, 375)) : 0
      const x = w.page ? lin(-0.39, 0.39, across) : 0
      const margin = Math.min(0.29, Math.max(0.131, (height <= 540 ? 67 : 85) / height))
      const span = Math.max((w.page ? 0.874 : 1.747) / aspect, 0.973 / (1 - margin * 2))
      aim(book, [x, 1.27, 0.114], [x, 0.134, 0], (Math.atan(span / 2.29) * 360) / pi, [0, 0, -1])
    }
  }
  guestPage(-1)
  guestPage(1)
  liveRoll.visible = false
  return {
    frame,
    launch,
    close() {
      liveRoll.visible = true
      destroy(stage)
    },
  }
}
