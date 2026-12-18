import {
  PI,
  box,
  orb,
  cyl,
  ring,
  gem,
  jewel,
  rod,
  group,
  polar,
  ink,
  ivory,
  bone,
  brass,
  flame,
  steel,
  light,
  ion,
  mint,
} from './forms.js'
const silver = 0xa8b8be,
  glass = 0x7fe8ec,
  blue = 0x248be6,
  red = 0xee3731,
  berry = 0xa16edd,
  gold = 0xffc449
// The same stamped octagon appears in a payout and in a hand-to-hand
// payment. A single chip represents the trade without advertising its size.
export function cracker(parent) {
  const q = group(parent)
  q.name = 'cracker'
  const die = group(q)
  die.rotation.x = PI / 2
  cyl(die, brass, 0, 0, 0, 0.382, 0.102, 0.382, 8)
  for (const s of [-1, 1]) {
    cyl(die, light, 0, s * 0.064, 0, 0.274, 0.032, 0.274, 8)
    for (let i = -1; i <= 1; i++) orb(die, ink, 0.123 * i, s * 0.085, 0, 0.036)
  }
  return q
}
export function artifact(p, id) {
  const k = { 36: 28, 46: 28, 38: 32, 43: 30, 44: 34, 65: 34, 51: 48, 54: 48 }[id] ?? id
  const q = group(p)
  function button(x, y, z, c = red, size = 0.084, direction = 0) {
    const collar = group(q, x, y, z)
    collar.rotation.x = direction
    for (const [off, r, t] of [
      [0, 1.4, ink],
      [0.045, 1.12, brass],
      [0.08, 1, c],
    ]) {
      const cap = cyl(collar, t, 0, off, 0, size * r, 0.065)
      if (off === 0.08) {
        cap.userData.travel = cap.position.y
        q.cap = cap
      }
    }
  }
  const tube = (c = steel) => {
    cyl(q, c, 0, 0, 0, 0.138, 1.23, 0.138, 10)
    for (const y of [-0.51, 0.51]) cyl(q, brass, 0, y, 0, 0.15, 0.055)
  }
  const frame = (c, sx = 0.87, sy = 0.58, sz = 0.53) => {
    box(q, c, 0, 0, 0, sx, sy, sz)
    box(q, ink, 0, 0.06, sz * 0.5, sx * 0.73, 0.198, 0.04)
    box(q, ion, 0, 0.06, sz * 0.5 + 0.03, sx * 0.42, 0.05, 0.03)
  }
  const lens = (c = ion) => {
    orb(q, c, 0, 0, 0, 0.23)
    for (let i = 0; i < 3; i++)
      ring(q, i === 0 ? brass : c, 0, 0, 0, 0.41, 0.033).rotation.set((i * PI) / 3, i * 0.63, i * 0.2)
  }
  switch (k) {
    case 0:
      orb(q, silver, 0, 0, 0, 0.434)
      button(0, 0.422, 0, blue, 0.102)
      ring(q, steel, 0, 0, 0, 0.43, 0.014, true)
      for (let i = 0; i < 24; i++) {
        const a = i * 2.4,
          y = i / 28 - 0.41,
          r = Math.sqrt(0.43 * 0.43 - y * y)
        orb(q, steel, r * Math.sin(a), y, r * Math.cos(a), 0.019)
      }
      break
    case 1:
    case 10:
      box(q, k === 1 ? glass : 0xa1dfc9, 0, 0, 0, 0.33, 1.13, 0.29)
      box(q, light, -0.105, 0, 0.15, 0.021, 1.12, 0.01)
      for (const y of [-0.49, 0.49]) box(q, k === 1 ? blue : mint, 0, y, 0, 0.34, 0.035, 0.304)
      break
    case 2:
      tube(steel)
      cyl(q, ion, 0, 0, 0, 0.142, 0.058)
      break
    case 3:
      box(q, red, 0, 0, 0, 0.714, 0.714, 0.714)
      for (const x of [-0.15, 0.15])
        for (const y of [-0.15, 0.15]) {
          cyl(q, ink, x, y, 0.363, 0.094, 0.026).rotation.x = PI / 2
          cyl(q, brass, x, y, 0.379, 0.04, 0.017).rotation.x = PI / 2
        }
      button(0, 0.36, 0, ivory)
      break
    case 4:
    case 59: {
      const coin = group(q)
      coin.rotation.x = PI / 2
      const n = k === 4 ? 6 : 32
      cyl(coin, brass, 0, 0, 0, 0.54, 0.15, 0.54, n)
      for (const s of [-1, 1]) {
        cyl(coin, gold, 0, s * 0.082, 0, 0.46, 0.035, 0.46, n)
        ring(coin, ink, 0, s * 0.102, 0, 0.27, 0.023, true)
        cyl(coin, ink, 0, s * 0.105, 0, 0.142, 0.035, 0.142, n)
        polar(coin, 6, (t) => orb(t, light, 0, s * 0.103, 0.35, 0.028))
      }
      break
    }
    case 5:
      orb(q, 0x45b6ac, 0, 0.18, 0, 0.38, 0.41, 0.073)
      box(q, brass, 0, -0.349, 0, 0.155, 0.506, 0.144)
      button(0, -0.181, 0.086, ivory, 0.074, PI / 2)
      break
    case 6:
    case 9:
    case 29:
      orb(
        q,
        k === 6 ? bone : k === 9 ? blue : silver,
        0,
        0,
        0,
        k === 6 ? 0.39 : k === 9 ? 0.46 : 0.551,
        k === 6 ? 0.363 : k === 9 ? 0.298 : 0.211,
        0.27,
      )
      ring(q, light, 0, 0, 0.243, 0.14, 0.019).scale.y *= 1.24
      break
    case 7:
    case 24:
    case 26:
      frame(k === 7 ? 0x4fbc72 : k === 24 ? ink : silver)
      button(0.159, 0.286, 0, k === 24 ? flame : ivory)
      if (k === 7) {
        for (const s of [-1, 1]) {
          cyl(q, ink, 0.193 * s, -0.132, 0.275, 0.083, 0.037).rotation.x = PI / 2
          ring(q, brass, 0.193 * s, -0.132, 0.303, 0.059, 0.014)
        }
        box(q, brass, 0, -0.187, 0.281, 0.335, 0.018, 0.021)
      }
      if (k === 26) ring(q, steel, -0.38, -0.29, 0, 0.24, 0.022)
      break
    case 8:
    case 11:
    case 32:
    case 50:
    case 64:
      orb(q, { 8: 0x8460bb, 11: flame, 32: 0x1c2232, 50: gold, 64: 0xedbc73 }[k], 0, 0, 0, 0.47)
      if (k === 32) ring(q, 0x393448, 0, 0.01, 0, 0.474, 0.019, true)
      if (k === 64) polar(q, 16, (s) => gem(s, bone, 0, 0, 0.43, 0.08, 0.145, 0.082))
      break
    case 12:
      for (const s of [-1, 1])
        box(q, s === 1 ? glass : steel, 0, 0, 0, 0.18, 1.11, 0.17).rotation.z = s * 0.72
      break
    case 13:
    case 23:
      orb(q, k === 13 ? gold : 0x9e5744, 0, 0, 0, 0.38, 0.54, 0.39)
      ring(q, brass, 0, 0, 0, 0.381, 0.018, true)
      if (k === 13) {
        for (let j = -2; j <= 2; j++) ring(q, '#ffe779', 0, j * 0.086, 0, 0.394 - j * j * 0.004, 0.007, true)
      }
      break
    case 25: {
      // A scuffed, hand-stitched football with a brass loudspeaker let into
      // the leather. The little strip under its grille follows the voice.
      orb(q, 0x768351, 0, 0, 0, 0.392, 0.565, 0.393)
      for (const s of [-1, 1]) {
        ring(q, 0x6b4526, 0, s * 0.069, 0, 0.393, 0.023, true)
        for (let i = 0; i < 4; i++)
          box(q, bone, (i - 1.5) * 0.046, s * 0.33, 0.311, 0.024, 0.101, 0.019).rotation.x = -s * 0.56
        for (let j = 0; j < 2; j++)
          orb(
            q,
            0xb3a576,
            s * 0.211,
            s * (0.241 + j * 0.061),
            0.25 - j * 0.026,
            0.046,
            0.011,
            0.017,
          ).rotation.z = 0.35
      }
      polar(q, 16, (n) => box(n, brass, 0, 0, 0.399, 0.056, 0.024, 0.016))
      const mouth = group(q, 0, 0, 0.365)
      q.speaker = mouth
      cyl(mouth, ink, 0, 0, 0, 0.218, 0.081, 0.218, 24).rotation.x = PI / 2
      ring(mouth, brass, 0, 0, 0.046, 0.195, 0.025)
      for (let i = -2; i <= 2; i++)
        box(mouth, 0xc79152, 0, 0.026 + i * 0.048, 0.055, 0.29 - 0.023 * i * i, 0.02, 0.012)
      q.level = []
      for (let i = -2; i <= 2; i++) q.level.push(orb(mouth, light, i * 0.04, -0.114, 0.06, 0.014))
      break
    }
    case 14:
      ring(q, 0x5ab5ae, 0, 0, 0, 0.374, 0.125)
      button(0, -0.253, 0, red, 0.095)
      break
    case 15:
      orb(q, silver, 0, 0, 0, 0.413)
      polar(q, 14, (s) => jewel(s, brass, 0, 0, 0.406, 0.096, 0.1, 0.126))
      break
    case 16:
    case 47:
      polar(q, k === 16 ? 14 : 3, (s, i) =>
        cyl(s, i % 2 ? glass : ion, 0, 0, 0.182, 0.033, 0.98 + 0.12 * Math.cos(i)),
      )
      for (const y of [-0.29, 0.29]) cyl(q, k === 16 ? brass : red, 0, y, 0, 0.25, 0.064)
      if (k === 47) box(q, red, 0, 0, 0, 0.46, 0.76, 0.046)
      break
    case 17:
    case 60:
    case 68:
      tube(k === 17 ? 0x91562d : k === 60 ? ink : silver)
      if (k === 17) {
        cyl(q, brass, 0, 0.43, 0, 0.144, 0.346, 0.32)
        button(0, -0.643, 0, red, 0.084, PI)
      } else if (k === 60) {
        // A short black tube, with the return side of the indicator rail
        // left dark. The antenna and the grip distinguish the two ends.
        box(q, steel, 0, 0, 0.118, 0.118, 0.916, 0.047)
        box(q, ink, 0, 0, 0.152, 0.084, 0.894, 0.042)
        rod(q, steel, [0, -0.378, 0.041], [0, -0.538, -0.399], 0.084, 0.11)
        ring(q, brass, 0, -0.318, -0.158, 0.079, 0.023).rotation.y = PI / 2
        rod(q, brass, [0, 0.58, 0], [0, 0.798, 0], 0.021, 0.016)
        orb(q, red, 0, 0.797, 0, 0.038)
        for (let j = -3; j <= 3; j++) orb(q, 0x9a2d2c, 0, j * 0.125, 0.175, 0.035, 0.027, 0.022)
      } else box(q, 0x9ce570, 0, 0.237, 0, 0.46, 0.37, 0.37)
      if (k === 68) {
        q.jaws = [-1, 1].map((s) => {
          const jaw = group(q, s * 0.14, 0.39, 0)
          rod(jaw, brass, [0, 0, 0], [s * 0.118, 0.27, 0], 0.08, 0.052)
          rod(jaw, ivory, [s * 0.118, 0.27, 0], [s * 0.024, 0.349, 0], 0.06, 0.016)
          return jaw
        })
      }
      break
    case 18:
    case 53:
      for (const s of [-1, 1])
        for (const t of k === 18 ? [0] : [-1, 1])
          box(q, k === 18 ? glass : silver, s * 0.263, t * 0.253, 0, 0.313, k === 18 ? 0.75 : 0.31, 0.3)
      box(q, brass, 0, 0, 0, 0.52, 0.11, 0.14)
      if (k === 53) button(0, -0.319, 0, red, 0.084, PI)
      break
    case 19:
    case 28:
      cyl(q, k === 19 ? steel : glass, 0, 0, 0, 0.3, 0.9, k === 19 ? 0.03 : 0.248)
      for (const x of [-0.324, 0.324]) ring(q, brass, x, -0.15, 0, 0.169, 0.039)
      if (k === 28) {
        q.focus = group(q, 0, 0.413, 0)
        orb(q.focus, ion, 0, 0, 0, 0.218)
        ring(q.focus, ink, 0, 0, 0, 0.254, 0.053, true)
      }
      break
    case 20:
    case 33:
    case 42:
      ring(q, k === 20 ? blue : 0x50ca74, 0, 0, 0, 0.365, 0.107).scale.z *= 0.59
      jewel(q, ivory, 0.37, 0.2, 0, 0.088, 0.19, 0.09)
      break
    case 21:
    case 34:
      q.spokes = []
      polar(q, 5, (s) => {
        const pivot = group(s, 0, 0, 0.113)
        q.spokes.push(pivot)
        const leg = group(pivot, 0, 0, -0.113)
        cyl(leg, k === 21 ? 0xafdfae : steel, 0, 0, 0.327, 0.1, 0.67)
        orb(leg, ion, 0, 0.32, 0.327, 0.097)
      })
      orb(q, glass, 0, 0, 0, 0.268)
      break
    case 22:
      polar(q, 12, (s) => (ring(s, blue, 0, 0, 0.378, 0.104, 0.03).rotation.x = PI / 2))
      button(0, 0.4, 0, blue, 0.061)
      break
    case 27:
    case 52:
      for (let i = 0; i < 32; i++) {
        const pos = (j) => [0.329 * Math.sin(j * 0.71), -0.5 + j * 0.031, 0.329 * Math.cos(j * 0.71)]
        rod(q, k === 27 ? brass : silver, pos(i), pos(i + 1), 0.048)
      }
      if (k === 27) button(0, 0.51, 0)
      else orb(q, light, 0, 0, 0, 0.214)
      break
    case 30:
      box(q, blue, 0, -0.14, 0, 0.58, 0.445, 0.58)
      orb(q, ivory, 0, 0.098, 0, 0.38, 0.35, 0.38)
      button(0, -0.124, 0.294, red, 0.084, PI / 2)
      break
    case 31:
    case 61:
      cyl(q, silver, 0, 0, 0, 0.552, 0.14, 0.324, 24)
      orb(q, k === 61 ? 0x99a7e9 : glass, 0, 0, 0, 0.28, 0.25, 0.28)
      ring(q, ion, 0, -0.058, 0, 0.54, 0.02, true)
      break
    case 35:
    case 37:
    case 49:
    case 58:
      lens({ 35: berry, 37: silver, 49: 0x9ced7c, 58: glass }[k])
      if (k === 35 || k === 58)
        polar(q, 9, (s) => orb(s, k === 35 ? berry : glass, 0, 0, 0.309, 0.142, 0.24, 0.15))
      break
    case 39:
    case 62:
      polar(q, 3, (s) => orb(s, k === 39 ? mint : steel, 0, 0, 0.29, 0.16, 0.14, 0.29))
      button(0, 0.078, 0, gold)
      break
    case 40:
      orb(q, 0x87ea3c, 0, 0, 0, 0.295)
      for (let i = 0; i < 3; i++)
        for (let a of [-0.346, 0.346])
          for (let b of [-0.346, 0.346]) {
            const t = [0, a, b],
              v = [0.71, 0.038, 0.038]
            for (let j = 0; j < i; j++) {
              t.push(t.shift())
              v.push(v.shift())
            }
            box(q, glass, ...t, ...v)
          }
      break
    case 41:
      cyl(q, red, 0, 0, 0, 0.405, 0.551)
      button(0, 0.29, 0, red, 0.192)
      break
    case 45:
      ring(q, blue, 0, 0.075, 0, 0.314, 0.089)
      q.wire = ring(q, brass, 0.169, -0.15, 0.04, 0.304, 0.021)
      q.wire.rotation.y = 0.69
      break
    case 48:
      lens('#b5a3ff')
      break
    case 55:
      gem(q, silver, 0, 0, 0, 0.48)
      break
    case 56:
      lens()
      polar(q, 4, (t) => jewel(t, brass, 0, 0, 0.41, 0.14, 0.21, 0.14))
      break
    case 57:
      orb(q, 0xd58349, 0, 0, 0, 0.414)
      for (const s of [-1, 1]) {
        orb(q, ink, s * 0.14, 0.1, 0.374, 0.06)
        for (const j of [-0.1, 0, 0.1])
          rod(q, ivory, [s * 0.12, 0, 0.38], [s * 0.53, j - 0.055, 0.435], 0.012)
      }
      break
    case 63:
      frame(ink)
      for (const x of [-0.25, 0, 0.25]) orb(q, light, x, 0.346, 0, 0.11)
      break
    case 66:
      for (let i = 0; i < 6; i++) cyl(q, i % 2 ? steel : silver, 0, i * 0.143 - 0.39, 0, 0.342, 0.056)
      button(0, 0.389, 0.146, flame)
      break
    case 67:
      orb(q, red, 0, 0, 0, 0.37)
      polar(q, 6, (s) => rod(s, brass, [0, 0, 0.27], [0, 0, 0.605], 0.099, 0.001))
      break
    case 116:
      orb(q, bone, 0, 0, 0, 0.46)
      ring(q, brass, 0, 0, 0, 0.459, 0.051, true)
      orb(q, ink, 0, 0, 0.316, 0.387, 0.238, 0.215)
      orb(q, ion, 0, 0, 0.527, 0.083)
      for (const s of [-1, 1]) orb(q, flame, 0.451 * s, 0, 0, 0.09, 0.178, 0.158)
      q.antenna = group(q, 0, 0.34, 0)
      rod(q.antenna, ink, [0, 0, 0], [0.167, 0.386, 0], 0.024)
      q.lamp = orb(q.antenna, light, 0.167, 0.386, 0, 0.062)
      q.jaws = [-1, 1].map((s) => {
        const jaw = group(q, 0, -0.22, 0.305)
        box(jaw, brass, s * 0.082, 0, 0, 0.154, 0.069, 0.072)
        return jaw
      })
      break
    case 117: {
      // The captive, loose passenger, carried passenger and thumbnail all
      // use this same small creature. The eyes close during release.
      orb(q, 0x81ae42, 0, -0.063, 0, 0.414, 0.387, 0.422)
      for (let i = 0; i < 6; i++) {
        const x = Math.sin(i * 2.4) * 0.278,
          z = Math.cos(i * 2.4) * 0.276
        rod(q, 0x739d37, [0, -0.06, 0], [x, 0.241, z], 0.057, 0.037)
        gem(q, i % 2 ? 0x84b64d : 0x519338, x, 0.27, z, 0.173, 0.202, 0.194)
      }
      const eyes = (q.eyes = group(q))
      for (const s of [-1, 1]) {
        orb(eyes, ivory, s * 0.139, 0, 0.38, 0.084, 0.089, 0.063)
        orb(eyes, ink, s * 0.133, 0, 0.436, 0.043, 0.071, 0.036)
        orb(eyes, light, s * 0.133 + 0.014, 0.026, 0.468, 0.012)
      }
      eyes.position.y = 0.058
      break
    }
    case 128:
    case 129:
    case 130:
      ring(q, [blue, red, berry][k - 128], 0, 0, 0, 0.392, 0.091)
      break
    default:
      jewel(q, mint, 0, 0, 0, 0.375, 0.572, 0.375)
  }
  return q
}
