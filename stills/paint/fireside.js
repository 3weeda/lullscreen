import * as p from './paint.js'
const { poly, blob, oval, hand, paint, ink, fill, shade, light, glow, mix, ramp, inside, R, css, stroke } = p
export default () => {
  const c = p.c, line = '#3a1d18'
  p.soft(.38)
  // the wall, warm near the fire
  const wall = poly([[0, 0], [1600, 0], [1600, 700], [0, 700]])
  paint(wall, (x, y) => ramp([[0, '#d98a4a'], [.35, '#b8683c'], [.7, '#84493a'], [1, '#54323a']], Math.hypot(x - 420, (y - 560) * 1.1) / 1250), { long: 110, wide: 34, angle: 1.4, turn: .9, vary: 6, alpha: .35 })
  // planks of the floor
  const floor = poly([[0, 690], [1600, 690], [1600, 900], [0, 900]])
  paint(floor, (x, y) => ramp([[0, '#d07c3c'], [.4, '#9a5230'], [1, '#4d2a2a']], Math.hypot(x - 420, y - 700) / 1100), { long: 150, wide: 12, vary: 10, turn: .04 })
  for (const y of [722, 762, 816, 882]) ink(blob([[0, y], [500, y + R(-2, 2)], [1100, y + R(-2, 2)], [1600, y]], true), line, 1.8, .5)
  const skirt = poly([[640, 654], [1600, 654], [1600, 696], [640, 696]]); paint(skirt, (x) => mix('#a55f3a', '#5c3332', (x - 640) / 900), { long: 120, wide: 10, turn: .03 }); ink(poly([[640, 654], [1600, 654], [1600, 696], [640, 696]]), line, 2, .7)

  // the window, with a blue night and snow
  const win = hand(800, 90, 300, 330, 8, 1); paint(hand(782, 72, 336, 366, 8, 1), '#8a4f2f', { long: 60, wide: 8, vary: 9 }); ink(hand(782, 72, 336, 366, 8, 1), line, 2.4)
  paint(win, (x, y) => ramp([[0, '#152a56'], [.6, '#2c5688'], [1, '#5f8fb4']], (y - 90) / 330), { long: 70, wide: 22, vary: 5 })
  inside(win, () => { glow(1010, 160, 130, '#cfe6ff', .5); fill(oval(1010, 160, 25), '#fdf6dc')
    fill(blob([[780, 372], [860, 340], [960, 356], [1050, 330], [1120, 350], [1120, 440, 1], [780, 440, 1]]), '#8fb2cf'); for (const [x, h] of [[830, 120], [872, 90], [1066, 130], [1030, 80]]) for (let k = 0; k < 6; k++) { const y = 372 - h + k * h / 6, w = 8 + k * h * .055; const t = blob([[x, y - h * .16, 1], [x + w, y + h * .1, 1], [x, y + h * .06], [x - w, y + h * .1, 1]]); fill(t, k % 2 ? '#1f4866' : '#25526f'); c.strokeStyle = css('#cfe2ee', .7); c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - h * .15); c.lineTo(x - w * .85, y + h * .08); c.stroke() }
    fill(blob([[780, 400], [900, 380], [1010, 392], [1120, 376], [1120, 440, 1], [780, 440, 1]]), '#c3d8e6'); for (let i = 0; i < 70; i++) fill(oval(R(800, 1100), R(90, 420), R(1, 3.4)), '#ffffff', R(.5, .95)) })
  for (const r of [[942, 88, 15, 334], [798, 244, 304, 14]]) { const b = hand(...r, 3, .8); paint(b, '#9a5b36', { long: 40, wide: 6 }); ink(b, line, 1.8) }
  const sill = hand(764, 426, 374, 24, 6, 1); paint(sill, '#b4713f', { long: 70, wide: 7 }); ink(sill, line, 2.2)
  // curtains
  for (const s of [1, -1]) { const X = (x) => 950 + s * (x - 950), cur = blob([[X(748), 46, 1], [X(846), 46, 1], [X(838), 190], [X(800), 300], [X(790), 330], [X(812), 420], [X(822), 500], [X(752), 506], [X(746), 330]]); paint(cur, (x) => mix('#b0432f', '#6d2430', s > 0 ? .25 : .55 + (x - 1050) / 500), { long: 90, wide: 12, angle: 1.55, vary: 10, turn: .06 }); for (const k of [768, 788, 812]) ink(blob([[X(k), 50], [X(k + 6), 190], [X(772 + (k - 768) * .5), 320], [X(k + 2), 500]], true), '#4d1a26', 3, .45); ink(cur, line, 2.2); const tie = hand(Math.min(X(744), X(796)), 314, 52, 16, 6, 1); fill(tie, '#e0a04c'); ink(tie, line, 1.8) }
  const rod = hand(722, 34, 456, 12, 5, .5); fill(rod, '#c98b45'); ink(rod, line, 2); for (const x of [722, 1178]) { fill(oval(x, 40, 11), '#e0a552'); ink(oval(x, 40, 11), line, 2) }

  // the hearth: stones with soft corners
  const breast = poly([[-10, -10], [628, -10], [640, 690], [-10, 690]]); paint(breast, '#4a2a26', { long: 60, wide: 16 })
  const mouth = blob([[112, 640, 1], [112, 330], [150, 262], [300, 226], [450, 262], [488, 330], [488, 640, 1]])
  let y = 78, row = 0; while (y < 690) { let x = row % 2 ? -50 : -8; const h = 54 + R(-5, 8); while (x < 632) { const w = R(74, 128), x1 = Math.min(x + w, 630 + R(0, 10)); if (x1 - x > 22) { const d = Math.hypot(x + w / 2 - 300, y + h / 2 - 520), tone = ramp([[0, '#f6b268'], [.35, '#d18e5c'], [.7, '#9c6c56'], [1, '#6d4e50']], d / 640); const s = hand(x + 3, y + 3, x1 - x - 6, h - 6, 13, 3); const k = R(-14, 14); paint(s, (px, py) => mix(tone.map((v) => v + k), '#4b2b30', (py - y) / h * .35), { long: 34, wide: 12, vary: 9, turn: .8 }); light(s, blob([[x + 8, y + 6], [x1 - 14, y + 5], [x1 - 22, y + 14], [x + 14, y + 16]]), '#ffd9a0', .28, 2); ink(s, line, 2) } x = x1 } y += h; row++ }
  // the arch, its dark inside and the glow
  for (let i = 0; i < 11; i++) { const a = Math.PI * (1.03 + .94 * i / 10), b = Math.PI * (1.03 + .94 * (i + .93) / 10); if (i === 10) break; const q = (r, t) => [300 + Math.cos(t) * r * 1.0, 420 + Math.sin(t) * r * .98]; const s = blob([q(196, a), q(196, (a + b) / 2), q(196, b), q(254, b), q(258, (a + b) / 2), q(254, a)].map((v) => v)); const k = R(-12, 12); paint(s, rgbk('#e09a5e', k), { long: 30, wide: 11, vary: 9, turn: 1 }); ink(s, line, 2.4) }
  function rgbk(h, k) { return p.rgb(h).map((v) => v + k) }
  paint(mouth, (x, yy) => ramp([[0, '#ffb14a'], [.35, '#d9632a'], [.7, '#7c2a20'], [1, '#30131a']], Math.hypot((x - 300) * 1.1, yy - 590) / 400), { long: 50, wide: 18, angle: 1.5, vary: 6 }); ink(mouth, line, 3)
  const shelf = poly([[-20, 30], [668, 30], [672, 78], [-20, 80]]); paint(shelf, (x, yy) => mix('#a9653a', '#6a3a2a', (yy - 30) / 50), { long: 130, wide: 9, vary: 13, turn: .04 }); ink(shelf, line, 2.6); shade(poly([[0, 80], [632, 80], [632, 112], [0, 112]]), poly([[0, 80], [632, 80], [632, 104], [0, 104]]), '#5a3038', .55, 6)
  // on the shelf: jars and a small plant cut by the edge of the picture
  for (const [x, w, h, k] of [[90, 58, 60, '#5f8a86'], [168, 44, 44, '#d9a35a'], [470, 52, 52, '#c05a3c']]) { const s = blob([[x, 34, 1], [x - 2, 34 - h * .5], [x + w * .2, 34 - h], [x + w * .8, 34 - h], [x + w + 2, 34 - h * .5], [x + w, 34, 1]]); paint(s, (px) => mix(k, '#3a2230', (px - x) / w * .5), { long: 26, wide: 8, angle: 1.5 }); ink(s, line, 2) }

  // logs, then flames as flat tongues, each inside the last
  const log = (x, yy, l, a, r) => { c.save(); c.translate(x, yy); c.rotate(a); const s = hand(-l / 2, -r, l, r * 2, 10, 2); paint(s, (px, py) => mix('#a2502c', '#3d1a1c', (py + r) / r / 2), { long: 40, wide: 6, vary: 14 }); ink(s, line, 2.4); const e = oval(l / 2 - 3, 0, r * .55, r); fill(e, '#e8a05c'); ink(e, line, 2); ink(oval(l / 2 - 3, 0, r * .25, r * .5), '#9a5230', 1.6); c.restore() }
  // one flame: broad at its foot, with a tip that bends; a layer is a few of them side by side
  const flame = (x, w, h, lean) => { const y = 632; return blob([[x - w * .30, y], [x - w * .52, y - h * .20], [x - w * .34 + lean * .1, y - h * .48], [x - w * .06 + lean * .45, y - h * .76], [x + lean, y - h, 1], [x + w * .22 + lean * .5, y - h * .66], [x + w * .46 + lean * .1, y - h * .36], [x + w * .50, y - h * .14], [x + w * .28, y]]) }
  const FLAMES = [[205, 92, 176, -16], [392, 96, 190, 20], [250, 120, 262, 14], [350, 116, 236, -20], [300, 140, 330, 10]]
  const layer = (k, h, up) => { for (const [x, w, t, l] of FLAMES) fill(flame(300 + (x - 300) * (.55 + .45 * k), w * k, t * up, l * k), h) }
  log(300, 622, 270, -.03, 20)
  inside(mouth, () => { glow(300, 540, 330, '#ff9a3c', .8); layer(1.12, '#c93a20', 1); layer(.94, '#f0702a', .86); layer(.74, '#ffa636', .68); layer(.52, '#ffd873', .48); layer(.30, '#fffadc', .28)
    for (const [x, yy, r] of [[214, 300, 4], [372, 326, 5], [330, 268, 3.4], [258, 344, 3], [404, 392, 3.6], [190, 410, 3]]) { fill(blob([[x, yy - r * 2.2, 1], [x + r, yy], [x, yy + r], [x - r, yy]]), '#ffd070') } })
  log(236, 640, 210, .10, 17); log(372, 642, 200, -.12, 17)
  const slab = poly([[-10, 662], [660, 662], [720, 716], [-10, 716]]); paint(slab, (x) => mix('#ffc47c', '#a5684e', Math.abs(x - 300) / 420), { long: 80, wide: 10, vary: 8, turn: .05 }); ink(slab, line, 2.4); const lip = poly([[-10, 716], [720, 716], [720, 742], [-10, 742]]); paint(lip, (x) => mix('#b06a48', '#5c3536', Math.abs(x - 300) / 420), { long: 60, wide: 8 }); ink(lip, line, 2.4)

  // the round rug
  const rug = oval(830, 846, 640, 118), round = { long: 46, wide: 6, vary: 13, alpha: .6, angle: (x, yy) => Math.atan2((yy - 846) * 29, (x - 830)) + 1.57, turn: .1 }
  for (const [k, h] of [[1, '#d98f4a'], [.87, '#5b8a68'], [.62, '#e6b465'], [.50, '#3d6d5e']]) paint(oval(830, 846, 640 * k, 118 * k), (x) => mix(h, '#3a2434', Math.max(0, (x - 560) / 1500)), { ...round, angle: 0, turn: .12 }); ink(rug, line, 2.4)

  // the stool with the clock and the mug, and the plant behind
  const leaf = (x, yy, a, l, w, k) => { const e = [x + Math.cos(a) * l, yy + Math.sin(a) * l + l * .12], n = [-Math.sin(a) * w, Math.cos(a) * w], m = [x + Math.cos(a) * l * .5, yy + Math.sin(a) * l * .55 - l * .04]; const s = blob([[x, yy, 1], [m[0] + n[0], m[1] + n[1]], [e[0], e[1], 1], [m[0] - n[0], m[1] - n[1]]]); paint(s, k, { long: 40, wide: 8, angle: a, vary: 10 }); light(s, blob([[x, yy, 1], [m[0], m[1]], [e[0], e[1], 1], [m[0] - Math.abs(n[0]), m[1] - Math.abs(n[1])]]), '#e8c860', .22); ink(s, '#1c2f28', 2); ink(blob([[x, yy], m, e], true), '#1c2f28', 1.3, .5) }
  for (const [a, l, k] of [[-2.7, 170, '#3f6d42'], [-.45, 170, '#2f5a42'], [-2.25, 220, '#4d7f45'], [-.95, 220, '#35633f'], [-1.9, 250, '#5d8f49'], [-1.3, 255, '#4a7d45'], [-1.6, 235, '#6b9a4e']]) leaf(1478, 520, a, l, 24, k)
  const pot = blob([[1410, 520, 1], [1546, 520, 1], [1528, 690], [1432, 690]]); paint(pot, (x) => mix('#c4623c', '#6a3030', (x - 1410) / 150), { long: 40, wide: 10 }); ink(pot, line, 2.4)
  for (const [x0, x1] of [[1150, 1122], [1396, 1424], [1262, 1258]]) { const l = poly([[x0 - 11, 560], [x0 + 13, 560], [x1 + 9, 778], [x1 - 7, 778]]); paint(l, '#8d5130', { long: 50, wide: 6, angle: 1.5 }); ink(l, line, 2.2) }
  const seat = blob([[1104, 548], [1270, 536], [1444, 548], [1440, 574], [1270, 584], [1108, 574]]); paint(seat, (x, yy) => (yy < 556 ? '#d08c50' : '#8f5232'), { long: 90, wide: 6, vary: 9, turn: .04 }); ink(seat, line, 2.4)
  p.soft(.8); p.clock(1240, 556, 214, '9:41', 'SAT 26 DEC PM'); p.mug(1396, 562, 44, '#f1e2c4', '#a88a86', line); p.steam(1392, 508, 100, '#ffe9cc', .5)

  // the cushion and the cat
  p.soft(.9)
  const cush = blob([[452, 812], [520, 758], [760, 742], [1010, 756], [1076, 806], [1060, 866], [940, 894], [600, 896], [470, 868]]); shade(rug, oval(780, 884, 370, 36), '#3a2434', .7, 12); paint(cush, (x, yy) => mix('#d4683a', '#7a2c34', (yy - 742) / 150 + (x - 620) / 1500), { long: 60, wide: 14, vary: 9 }); light(cush, blob([[460, 800], [540, 758], [700, 750], [560, 800], [480, 850]]), '#ffc070', .5, 8); ink(cush, line, 2.6); ink(blob([[462, 834], [620, 858], [900, 860], [1070, 832]], true), line, 1.8, .5)
  const [fur, dusk] = ['#fbead0', '#b98f86'], stripe = '#dd8d45'
  const body = blob([[560, 742], [574, 668], [650, 604], [770, 576], [890, 598], [972, 668], [990, 748], [940, 794], [760, 806], [610, 800]])
  paint(body, (x, yy) => mix(fur, dusk, Math.max(0, (x - 700) / 420 + (yy - 690) / 260)), { long: 30, wide: 9, vary: 6, angle: (x, yy) => Math.atan2(yy - 760, x - 770) + 1.57 + .2, turn: .3 })
  inside(body, () => { for (const [x, w, b] of [[668, 24, -10], [728, 28, 0], [792, 28, 8], [856, 26, 18], [914, 24, 30]]) { const s = blob([[x - w / 2, 560, 1], [x + w / 2, 560, 1], [x + w / 2 + b * .7, 640], [x + b, 716, 1], [x - w / 2 + b * .7, 640]]); paint(s, (px, yy) => mix(stripe, '#8e4f43', (px - 650) / 420), { long: 22, wide: 6, angle: 1.4, vary: 10 }) } })
  light(body, blob([[552, 760], [566, 664], [650, 598], [760, 572], [690, 626], [620, 690]]), '#ffd08a', .5, 9); ink(body, line, 2.8)
  const haunch = blob([[846, 792], [838, 730], [882, 690], [944, 700], [980, 750], [962, 796]], true); ink(haunch, line, 2.2, .7)
  const tail = blob([[984, 736], [1022, 768], [1006, 812], [930, 836], [790, 838], [690, 826], [662, 806], [690, 790], [790, 800], [900, 798], [950, 782]]); paint(tail, (x) => mix(fur, dusk, (x - 660) / 400), { long: 30, wide: 8, vary: 6 }); inside(tail, () => { for (const x of [752, 822, 892, 960]) paint(blob([[x, 780, 1], [x + 26, 780, 1], [x + 18, 850, 1], [x - 6, 850, 1]]), mix(stripe, '#8e4f43', (x - 700) / 400), { long: 20, wide: 6, angle: 1.5 }) }); ink(tail, line, 2.6)
  const ear = (x, yy, a, k) => { c.save(); c.translate(x, yy); c.rotate(a); const s = blob([[-34, 22], [-20, -22], [2, -52, 1], [24, -18], [32, 24]]); paint(s, k, { long: 20, wide: 7, angle: 1.4 }); ink(s, line, 2.6); const n = blob([[-17, 14], [-8, -14], [2, -32, 1], [14, -10], [18, 14]]); fill(n, '#eda08c'); c.restore() }
  ear(520, 672, -.30, stripe); ear(626, 670, .30, '#c97c42')
  const head = blob([[478, 740], [484, 692], [526, 660], [574, 654], [622, 662], [662, 696], [668, 742], [640, 780], [574, 794], [506, 780]]); paint(head, (x, yy) => mix(fur, dusk, (x - 580) / 260 + (yy - 720) / 260), { long: 24, wide: 8, vary: 5, turn: 1 })
  inside(head, () => { fill(blob([[470, 720], [480, 660], [540, 640], [556, 690], [520, 716]]), stripe, .95); fill(blob([[676, 720], [672, 656], [606, 640], [592, 690], [628, 716]]), '#cf8246', .95); for (const x of [558, 574, 590]) fill(blob([[x - 5, 650, 1], [x + 5, 650, 1], [x + (574 - x) * -.1, 684, 1]]), '#c0713a') }); light(head, blob([[474, 750], [480, 690], [524, 656], [574, 650], [516, 700]]), '#ffd08a', .45, 7); ink(head, line, 2.8)
  for (const s of [-1, 1]) { ink(blob([[574 + s * 58, 728], [574 + s * 42, 738], [574 + s * 26, 730]], true), line, 4, 1); for (const k of [0, 1]) ink(blob([[574 + s * 48, 756 + k * 8], [574 + s * 82, 752 + k * 13], [574 + s * 112, 756 + k * 18]], true), '#fff3dc', 1.6, .8) ; fill(oval(574 + s * 50, 754, 15, 8), '#f29a7c', .4) }
  fill(blob([[565, 744], [574, 742], [583, 744], [574, 754]]), '#d9705e'); ink(blob([[560, 762], [567, 766], [574, 757], [581, 766], [588, 762]], true), line, 2.2)
  const paw = blob([[600, 792], [640, 776], [704, 782], [712, 802], [660, 812], [608, 812]]); paint(paw, fur, { long: 20, wide: 7 }); ink(paw, line, 2.4); for (const x of [676, 690]) ink(blob([[x, 798], [x + 3, 806]], true), line, 1.8)
  // a ball of wool
  shade(rug, oval(330, 872, 80, 14), '#3a2434', .6, 6); const ball = oval(320, 832, 52); paint(ball, (x, yy) => mix('#6fa0a0', '#2f4a5c', (x + yy - 1120) / 110), { long: 40, wide: 6, turn: 2 }); for (let i = 0; i < 9; i++) inside(ball, () => ink(blob([[262, 812 + i * 9], [320, 790 + i * 12], [380, 822 + i * 7]], true), '#c2e0d6', 1.8, .45)); ink(ball, line, 2.4); ink(blob([[364, 860], [430, 884], [500, 878], [540, 898]], true), '#6fa0a0', 4, 1)

  glow(300, 520, 900, '#ff9440', .42); glow(300, 560, 420, '#ffc060', .30); glow(1240, 500, 190, '#ffc470', .22)
  c.save(); c.globalCompositeOperation = 'multiply'; const g = c.createLinearGradient(700, 0, 1600, 0); g.addColorStop(0, css('#40305c', 0)); g.addColorStop(1, css('#40305c', .32)); c.fillStyle = g; c.fillRect(0, 0, 1600, 900); c.restore(); p.finish()
}
