// Things drawn into a picture by hand: each gives back a function that draws on its canvas, for the repair 'draw'.
const between = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
const far = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
/** Four corners, from the top left and with the clock, moved in by so many points. */
export const within = ([a, b, c, d], m) => {
  const u = m / far(a, b), v = m / far(a, d)
  const at = (x, y) => between(between(a, b, x), between(d, c, x), y)
  return [at(u, v), at(1 - u, v), at(1 - u, 1 - v), at(u, 1 - v)]
}
const shape = (c, p, r = 0) => {
  c.beginPath()
  if (!r) p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q)))
  else p.forEach((q, i) => { const a = p.at(i - 1), b = p[(i + 1) % p.length], s = between(q, a, r / far(q, a)), e = between(q, b, r / far(q, b)); i ? c.lineTo(...s) : c.moveTo(...s); c.quadraticCurveTo(...q, ...e) })
  c.closePath()
}
/** Where a corner's far neighbour is: `back` is a step [x, y], or a vanishing point and how far towards it [x, y, k]. */
const behind = ([x, y, k]) => (p) => (k ? between(p, [x, y], k) : [p[0] + x, p[1] + y])
const INK = '#0b0a0f'
const FRAME = 9

/** The clock's face inside a box. */
export const faceOf = (front) => within(front, FRAME + 3)
/** A small table clock like an old radio: its front, how far its back is, and its colours in this light. */
export const clockBox = ({ front, back, body, light, dark, shade = 'rgba(8,6,16,.42)', aerial = true, keep }) => (c) => {
  const [a, b, e, d] = front, off = behind(back), side = back[0] > 0 ? [b, off(b), off(e), e] : [off(a), a, d, off(d)]
  c.save()
  if (keep) { c.beginPath(); c.rect(0, 0, 1280, 720); keep.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.clip('evenodd') }
  // what it throws on the table
  c.filter = 'blur(5px)'; c.fillStyle = shade; shape(c, [[d[0] - 6, d[1] - 4], [e[0] + 2, e[1] + 9], [off(e)[0] + 12, off(e)[1] + 8], [off(e)[0], off(e)[1] - 8]]); c.fill(); c.filter = 'none'
  c.lineJoin = 'round'; c.strokeStyle = INK
  if (aerial) { const f = between(off(a), off(b), .82); c.lineWidth = 3.4; c.beginPath(); c.moveTo(...f); c.lineTo(f[0] + 26, f[1] - 44); c.stroke(); c.strokeStyle = light; c.lineWidth = 1.1; c.stroke(); c.strokeStyle = INK; c.fillStyle = light; c.lineWidth = 1.6; c.beginPath(); c.arc(f[0] + 26, f[1] - 44, 2.6, 0, 7); c.fill(); c.stroke() }
  for (const x of [.12, .88]) { const f = between(d, e, x); c.fillStyle = INK; c.beginPath(); c.ellipse(f[0], f[1] + 3, 8, 4, 0, 0, 7); c.fill() }
  c.lineWidth = 2.8
  c.fillStyle = light; shape(c, [a, off(a), off(b), b], 3); c.fill(); c.stroke()
  c.fillStyle = dark; shape(c, side, 4); c.fill(); c.stroke()
  const g = c.createLinearGradient(...a, ...d); g.addColorStop(0, body); g.addColorStop(1, dark)
  c.fillStyle = g; shape(c, front, 9); c.fill(); c.stroke()
  // a lit edge
  c.strokeStyle = light; c.lineWidth = 1.5; c.beginPath(); const p = within(front, 3.4); c.moveTo(...between(p[0], p[3], .85)); c.lineTo(...between(p[0], p[3], .1)); c.quadraticCurveTo(...p[0], ...between(p[0], p[1], .06)); c.lineTo(...between(p[0], p[1], .94)); c.stroke()
  // the dark glass
  const glass = within(front, FRAME); c.strokeStyle = INK; c.lineWidth = 2.6; c.fillStyle = '#0c0d13'; shape(c, glass, 6); c.fill(); c.stroke()
  const s = c.createLinearGradient(...glass[0], ...glass[2]); s.addColorStop(0, 'rgba(150,165,205,.13)'); s.addColorStop(.45, 'rgba(150,165,205,.02)'); s.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = s; shape(c, within(front, FRAME + 1.5), 5); c.fill()
  c.restore()
}
/** Everything a clock covers, for the masks. */
export const hull = ({ front: [a, b, c, d], back }) => {
  const off = behind(back)
  return back[0] > 0 ? [a, off(a), off(b), off(c), c, d] : [a, off(a), off(b), b, c, d, off(d)]
}
/** The front paw of the cat on the sill, folded under its chin. */
export const foldedPaw = (c) => {
  c.lineCap = c.lineJoin = 'round'
  const arm = () => { c.beginPath(); c.moveTo(188, 603); c.bezierCurveTo(196, 604, 206, 606, 216, 607.5); c.bezierCurveTo(224, 606.5, 231, 606, 233, 610); c.bezierCurveTo(235, 615, 229, 618.5, 221, 619); c.bezierCurveTo(209, 621, 197, 623, 190, 620.5); c.bezierCurveTo(185, 617, 185, 609, 188, 603) }
  // in the colours of its own coat: the shoulder, and the pale foot behind
  const coat = (x, y) => { const d = c.getImageData(x - 2, y - 2, 5, 5).data, m = [0, 1, 2].map((k) => { let v = 0; for (let n = k; n < 100; n += 4) v += d[n] / 25; return Math.round(v) }); return `rgb(${m})` }
  const g = c.createLinearGradient(190, 604, 231, 614), fur = coat(196, 598); g.addColorStop(0, fur); g.addColorStop(.6, fur); g.addColorStop(.88, coat(170, 622)); g.addColorStop(1, coat(170, 622))
  c.fillStyle = g; arm(); c.fill()
  c.strokeStyle = INK; c.lineWidth = 1.7; c.beginPath(); c.moveTo(216, 607.5); c.bezierCurveTo(224, 606.5, 231, 606, 233, 610); c.bezierCurveTo(235, 615, 229, 618.5, 221, 619); c.bezierCurveTo(209, 621, 197, 623, 190, 620.5); c.stroke()
  c.lineWidth = 1; for (const [x, y] of [[227, 613], [223, 614]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 1.6, y + 1.6, x + 1.2, y + 4); c.stroke() }
}
/** A cup of neon on two poles. */
export const cupSign = (c) => {
  // the sky goes on where another sign was
  const img = c.getImageData(0, 0, 1280, 720), d = img.data, sky = (y, k) => { const v = []; for (let x = 1066; x < 1090; x++) v.push(d[(y * 1280 + x) * 4 + k]); return v.sort((a, b) => a - b)[8] }
  for (let y = 0; y < 208; y++) for (let k = 0; k < 3; k++) { let far = 0; for (let o = -4; o <= 4; o++) far += sky(Math.max(0, y + o), k) / 9
    for (let x = 1086; x < 1280; x++) { const i = (y * 1280 + x) * 4 + k, low = d[(209 * 1280 + Math.min(x, 1196)) * 4 + k], side = Math.min(1, (x - 1086) / 26), down = Math.max(0, (y - 150) / 58) ** 1.6; d[i] = d[i] * (1 - side) + side * (far * (1 - down) + low * down) } }
  c.putImageData(img, 0, 0)
  for (let i = 0; i < 26; i++) { const x = 1112 + (i * 73.7) % 166, y = 6 + (i * 41.3) % 150; c.fillStyle = `rgba(215,225,250,${.25 + (i * .37) % .6})`; c.beginPath(); c.arc(x, y, .5 + (i * .29) % .6, 0, 7); c.fill() }
  c.strokeStyle = INK; c.lineCap = c.lineJoin = 'round'
  for (const [x, y, u, v] of [[1196, 132, 1196, 275], [1236, 132, 1236, 216], [1196, 170, 1236, 170], [1196, 170, 1236, 215], [1236, 170, 1196, 215]]) { c.lineWidth = 3.6; c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke() }
  const cup = () => { c.beginPath(); c.moveTo(1166, 72); c.lineTo(1238, 72); c.bezierCurveTo(1238, 106, 1226, 122, 1202, 122); c.bezierCurveTo(1178, 122, 1166, 106, 1166, 72); c.closePath(); c.moveTo(1236, 80); c.bezierCurveTo(1262, 76, 1262, 104, 1229, 104); c.moveTo(1160, 131); c.lineTo(1244, 131) }
  const steam = () => { c.beginPath(); for (const x of [1186, 1202, 1218]) { c.moveTo(x, 60); c.bezierCurveTo(x - 9, 50, x + 9, 42, x, 30) } }
  for (const [blur, width, color] of [[26, 26, 'rgba(255,30,90,.55)'], [9, 13, 'rgba(255,40,95,.8)'], [0, 7, '#ff3a68'], [0, 3, '#ffe3e2']]) { c.filter = blur ? `blur(${blur}px)` : 'none'; c.lineWidth = width; c.strokeStyle = color; cup(); c.stroke(); steam(); c.stroke() }
  c.filter = 'none'
}
