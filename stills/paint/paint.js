// A small painter on a canvas: flat shapes filled with many brush strokes, soft shade and thin coloured lines.
export const W = 1600, H = 900
export let c
let seed = 1
export const R = (a = 1, b) => { seed = (seed * 1664525 + 1013904223) >>> 0; const k = seed / 4294967296; return b === undefined ? k * a : a + (b - a) * k }
export const begin = (canvas, s) => { seed = s; c = canvas.getContext('2d'); const k = canvas.width / W; c.setTransform(k, 0, 0, k, 0, 0); c.lineCap = c.lineJoin = 'round' }
export const rgb = (h) => (typeof h === 'string' ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) : h)
export const css = (h, a = 1) => { const [r, g, b] = rgb(h); return `rgba(${r | 0},${g | 0},${b | 0},${a})` }
export const mix = (a, b, t) => { a = rgb(a); b = rgb(b); t = Math.max(0, Math.min(1, t)); return a.map((v, i) => v + (b[i] - v) * t) }
export const ramp = (stops, t) => { for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return rgb(stops.at(-1)[1]) }
export const near = (h, d) => { const k = R(-d, d); return rgb(h).map((v) => Math.max(0, Math.min(255, v + k + R(-d, d) * .3))) }
// ---------- shapes ----------
let lines = 1
/** How strong lines are: weak in the background, full on what matters. */
export const soft = (k) => (lines = k)
const bounds = (p) => { const x = p.map((q) => q[0]), y = p.map((q) => q[1]); return [Math.min(...x) - 14, Math.min(...y) - 14, Math.max(...x) + 14, Math.max(...y) + 14] }
export const poly = (p) => { const s = new Path2D(); p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); s.box = bounds(p); return s }
/** A smooth shape through these points; a point with a third value is a corner. */
export const blob = (p, open) => {
  const s = new Path2D(), n = p.length, at = (i) => (open ? p[Math.max(0, Math.min(n - 1, i))] : p[(i + n) % n]); s.moveTo(p[0][0], p[0][1])
  for (let i = 0; i < (open ? n - 1 : n); i++) { const [a, b, d, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; const t = 1 / 6
    const k1 = b[2] ? [0, 0] : [(d[0] - a[0]) * t, (d[1] - a[1]) * t], k2 = d[2] ? [0, 0] : [(e[0] - b[0]) * t, (e[1] - b[1]) * t]
    s.bezierCurveTo(b[0] + k1[0], b[1] + k1[1], d[0] - k2[0], d[1] - k2[1], d[0], d[1]) }
  if (!open) s.closePath(); s.box = bounds(p); return s }
export const oval = (x, y, rx, ry = rx, a = 0) => { const s = new Path2D(); s.ellipse(x, y, rx, ry, a, 0, 7); const r = Math.max(rx, ry); s.box = [x - (a ? r : rx), y - (a ? r : ry), x + (a ? r : rx), y + (a ? r : ry)]; return s }
/** A box whose sides are not quite straight, as when drawn by hand. */
export const hand = (x, y, w, h, r = 6, d = 1.5) => { const j = () => R(-d, d); return blob([[x + r, y + j()], [x + w / 2, y + j()], [x + w - r, y + j()], [x + w + j(), y + r], [x + w + j(), y + h / 2], [x + w + j(), y + h - r], [x + w - r, y + h + j()], [x + w / 2, y + h + j()], [x + r, y + h + j()], [x + j(), y + h - r], [x + j(), y + h / 2], [x + j(), y + r]]) }
export const inside = (s, f) => { c.save(); c.clip(s); f(); c.restore() }
export const fill = (s, h, a = 1, mode = 'source-over') => { c.save(); c.globalCompositeOperation = mode; c.fillStyle = css(h, a); c.fill(s); c.restore() }
export const ink = (s, h, w = 2, a = .85) => { c.strokeStyle = css(h, a * lines); c.lineWidth = w * (.5 + .5 * lines); c.stroke(s) }
// ---------- the brush ----------
export const stroke = (x, y, a, long, wide, h, alpha = .5, bend = 0) => {
  const n = Math.max(3, Math.round(wide / 1.7)), [dx, dy] = [Math.cos(a), Math.sin(a)], dry = R(.4, 1)
  for (let i = 0; i < n; i++) { const o = (i / (n - 1) - .5) * wide, t = long * (.75 + R(.25)) * Math.sqrt(1 - (o / wide * 1.7) ** 2 * .8), s = R(-.12, .12) * long
    const [px, py] = [x - dy * o + dx * s, y + dx * o + dy * s]; c.strokeStyle = css(near(h, 5), alpha * R(dry * .5, 1)); c.lineWidth = R(1.2, 2.8)
    c.beginPath(); c.moveTo(px - dx * t / 2, py - dy * t / 2); c.quadraticCurveTo(px - dy * bend, py + dx * bend, px + dx * t / 2, py + dy * t / 2); c.stroke() } }
/** Fills a shape with strokes; `color(x, y)` says which colour a place has. */
export const paint = (s, color, { n, long = 60, wide = 16, angle = 0, alpha = .55, vary = 9, turn = .25, bend = 4, base = true } = {}) => inside(s, () => {
  const [x0, y0, x1, y1] = s.box, f = typeof color === 'function' ? color : () => color, area = (x1 - x0) * (y1 - y0)
  if (base) { const k = 14; for (let y = y0; y < y1; y += k) for (let x = x0; x < x1; x += k) { c.fillStyle = css(f(x + k / 2, y + k / 2)); c.fillRect(x - .5, y - .5, k + 1.5, k + 1.5) } }
  for (let i = n ?? area / (long * wide) * 3.2; i > 0; i--) { const x = R(x0, x1), y = R(y0, y1); stroke(x, y, (typeof angle === 'function' ? angle(x, y) : angle) + R(-turn, turn), long * R(.6, 1.2), wide * R(.6, 1.2), near(f(x, y), vary), alpha, R(-bend, bend)) } })
export const shade = (s, part, h, a = .5, soft = 0) => inside(s, () => { if (soft) c.filter = `blur(${soft}px)`; fill(part, h, a, 'multiply') ; c.filter = 'none' })
export const light = (s, part, h, a = .5, soft = 0, mode = 'screen') => inside(s, () => { if (soft) c.filter = `blur(${soft}px)`; fill(part, h, a, mode); c.filter = 'none' })
export const glow = (x, y, r, h, a = .5, mode = 'screen', sy = 1) => { c.save(); c.globalCompositeOperation = mode; c.translate(x, y); c.scale(1, sy); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, css(h, a * (1 - i / 8) ** 2)); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore() }
// ---------- things ----------
export const leaves = (x, y, rx, ry, colors, n, size = 9, from = [-.5, -1]) => { // a bunch of leaves, dark below and light where the light falls
  const all = []; for (let i = 0; i < n; i++) { const a = R(6.28), r = Math.sqrt(R()); all.push([Math.cos(a) * r, Math.sin(a) * r]) }
  const lit = ([u, v]) => u * from[0] + v * from[1]
  colors.forEach((h, k) => { const t = k / colors.length * 1.7 - .95; for (const p of all) { if (lit(p) + R(-.3, .3) < t && k) continue; const [px, py] = [x + p[0] * rx + R(-size, size), y + p[1] * ry + R(-size, size)]; c.fillStyle = css(near(h, 8), .9); c.beginPath(); c.ellipse(px, py, size * R(.6, 1.25), size * R(.3, .6), R(-.9, .9), 0, 7); c.fill() } }) }
/** A heap of cloud: billows from the back to the front, each lit on the side of the sun and lost in shade on the other. */
export const cloud = (x, y, w, h, [white, mid, dark], sun = [-.5, -.8]) => {
  const puffs = [], n = Math.round(w / 5), top = (u) => (1 - Math.abs(u) ** 2.2) * (.62 + .26 * Math.sin(u * 4.3 + x) + .16 * Math.sin(u * 9 + y))
  for (let i = 0; i < n; i++) { const u = R(-1, 1), v = Math.sqrt(R()), t = top(u); puffs.push([x + u * w / 2, y - v * t * h, h * (.07 + .13 * R()) * (.45 + .75 * (1 - Math.abs(u))), v]) }
  puffs.sort((a, b) => a[1] - b[1] + (a[2] - b[2]) * .4); const l = Math.hypot(...sun), [sx, sy] = [sun[0] / l, sun[1] / l]
  c.save(); const k = new Path2D(); k.rect(0, -200, W, y + 200); c.clip(k)
  for (const [px, py, r, v] of puffs) { const pts = [], m = 9, o = R(6); for (let i = 0; i < m; i++) { const a = i / m * 6.283, q = r * (1 + .10 * Math.sin(a * 3 + o) + R(-.05, .05)); pts.push([px + Math.cos(a) * q * 1.12, py + Math.sin(a) * q]) }
    const low = (y - py) / h, g = c.createLinearGradient(px + sx * r, py + sy * r, px - sx * r, py - sy * r), body = mix(dark, mid, .25 + low * .9), lit = mix(mid, white, .35 + low * 1.0)
    g.addColorStop(0, css(lit)); g.addColorStop(.30, css(mix(lit, body, .25))); g.addColorStop(.62, css(body, .92)); g.addColorStop(1, css(body, 0)); c.fillStyle = g; c.filter = `blur(${Math.max(.6, r * .035)}px)`; c.fill(blob(pts))
    c.filter = 'none'; if (R() < .5) stroke(px + sx * r * .55, py + sy * r * .55, Math.atan2(sy, sx) + 1.57, r * .9, r * .22, lit, .22, r * .14) }
  const g = c.createLinearGradient(0, y - h * .28, 0, y); g.addColorStop(0, css(mid, 0)); g.addColorStop(1, css(mid, .75)); c.globalCompositeOperation = 'source-atop'; c.restore() }
export const grass = (x0, x1, y, tall, colors, n, lean = .2) => { for (let i = 0; i < n; i++) { const x = R(x0, x1), h = tall * R(.4, 1.1), b = (R(-.5, .5) + lean) * h, yy = typeof y === 'function' ? y(x) : y, w = Math.max(.8, h * .045); c.fillStyle = css(near(colors[(R() * colors.length) | 0], 9), .92); c.beginPath(); c.moveTo(x - w, yy); c.quadraticCurveTo(x + b * .2, yy - h * .6, x + b, yy - h); c.quadraticCurveTo(x + b * .3 + w, yy - h * .5, x + w, yy); c.fill() } }
let L
export const letters = (j) => (L = j)
export const word = (t, x, y, h, color, light = 0, thick = 1) => { const th = L.thick * h * thick, size = h - L.thick * h, get = (k) => (k === ' ' ? { w: .5, lines: [] } : k === ':' ? { w: .2, lines: [.27, .71].map((z) => [.1, z, .1, z, .1, z + .02, .1, z + .02]) } : L.letters[k]), ls = [...t].map(get)
  let left = x - ls.reduce((s, l) => s + l.w + L.gap, -L.gap) * size / 2; c.save(); if (light) { c.shadowColor = css(color, light); c.shadowBlur = h * .5 } c.strokeStyle = css(color); c.lineWidth = th
  for (const l of ls) { for (const q of l.lines) { c.beginPath(); c.moveTo(left + q[0] * size, y + (q[1] - .5) * size); for (let i = 2; i < q.length; i += 6) c.bezierCurveTo(...[0, 2, 4].flatMap((k) => [left + q[i + k] * size, y + (q[i + k + 1] - .5) * size])); c.stroke() } left += (l.w + L.gap) * size } c.restore() }
/** The clock: a wooden box with the time and the date. x, y is the middle of its foot. */
export const clock = (x, y, w, time, date, { wood = '#8a5530', top = '#b87a48', line = '#3b2117', face = '#2a1d1b', text = '#ffdf9e', shine = .9, tilt = 0 } = {}) => {
  const h = w * .47, d = w * .07; c.save(); c.translate(x, y); c.rotate(tilt)
  const side = poly([[-w / 2, -h], [-w / 2 + d, -h - d * .8], [w / 2 + d, -h - d * .8], [w / 2 + d, -d * .7], [w / 2, 0], [-w / 2, 0]]); paint(side, (px, py) => (py < -h ? top : mix(wood, '#2a1510', .35)), { long: 40, wide: 6 })
  const front = hand(-w / 2, -h, w, h, 5, .8); paint(front, wood, { long: 50, wide: 6, vary: 11 }); ink(side, line, 2); ink(front, line, 2)
  const f = hand(-w / 2 + w * .05, -h + w * .045, w * .9, h - w * .09, 5, .6); paint(f, face, { long: 40, wide: 14, vary: 4 }); ink(f, line, 1.6)
  word(time, 0, -h * .60, h * .42, text, shine); word(date, 0, -h * .225, h * .135, text, shine * .7); c.restore() }
export const mug = (x, y, w, color, dark, line, drink = '#4a2a1a') => { const h = w * 1.02
  const ear = blob([[x + w * .46, y - h * .82], [x + w * .82, y - h * .76], [x + w * .80, y - h * .30], [x + w * .44, y - h * .22]], true); c.strokeStyle = css(line); c.lineWidth = w * .17; c.stroke(ear); c.strokeStyle = css(color); c.lineWidth = w * .115; c.stroke(ear)
  const b = blob([[x - w / 2, y - h, 1], [x - w * .49, y - h * .3], [x - w * .40, y - h * .04], [x, y + h * .02], [x + w * .40, y - h * .04], [x + w * .49, y - h * .3], [x + w / 2, y - h, 1]]); paint(b, (px) => mix(color, dark, (px - x) / w + .15), { long: 30, wide: 7, angle: 1.57, vary: 4 }); ink(b, line, 2)
  const o = oval(x, y - h, w / 2, w * .13); fill(o, mix(color, '#ffffff', .3)); ink(o, line, 1.8); const t = oval(x, y - h + w * .025, w * .43, w * .09); fill(t, drink); ink(t, line, 1) }
export const steam = (x, y, h, color = '#ffffff', a = .5) => { c.save(); c.filter = 'blur(1.6px)'; for (const [o, k, f] of [[-6, 1, 0], [5, .74, .9]]) { const at = (t) => [x + o + Math.sin(t * 5.2 + f) * h * .09 * (.35 + t), y - t * h * k]
  for (let i = 0; i < 48; i++) { const t = i / 48; c.lineCap = 'butt'; c.strokeStyle = css(color, a * Math.sin(Math.min(1, t * 1.02) * Math.PI) ** .9); c.lineWidth = h * (.02 + .055 * Math.sin(t * Math.PI)); c.beginPath(); c.moveTo(...at(t)); c.lineTo(...at(t + .024)); c.stroke() } } c.restore() }
/** Paper: the pigment settles in its grain, and the corners are a little darker. */
export const finish = (corner = '#201428', much = .35) => { const g = document.createElement('canvas'); g.width = g.height = 300; const x = g.getContext('2d'), d = x.createImageData(300, 300); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (Math.random() - .5) * 46; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255 } x.putImageData(d, 0, 0)
  c.save(); c.globalCompositeOperation = 'soft-light'; c.globalAlpha = .55; c.fillStyle = c.createPattern(g, 'repeat'); c.fillRect(0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'multiply'; const q = c.createRadialGradient(W / 2, H / 2, 450, W / 2, H / 2, 1050); q.addColorStop(0, css(corner, 0)); q.addColorStop(1, css(corner, much)); c.fillStyle = q; c.fillRect(0, 0, W, H); c.restore() }
