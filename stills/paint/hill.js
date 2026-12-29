import * as p from './paint.js'
const { poly, blob, oval, hand, paint, ink, fill, shade, light, glow, mix, ramp, inside, R, css, leaves, cloud, grass } = p
export default () => {
  const c = p.c, line = '#3b3226', all = poly([[0, 0], [1600, 0], [1600, 900], [0, 900]])
  paint(all, (x, y) => ramp([[0, '#2f7fc8'], [.35, '#5aa7dd'], [.62, '#a5d6ea'], [.75, '#dcf0ea']], y / 780), { long: 170, wide: 40, vary: 4, turn: .1, alpha: .35 })
  const K = ['#ffffff', '#cfe2f0', '#7fa6cc']
  cloud(1240, 566, 860, 400, K); cloud(1010, 572, 560, 240, K); cloud(250, 566, 560, 200, K); cloud(590, 568, 420, 100, K); cloud(1500, 572, 420, 200, K)
  for (const [x, y, w] of [[420, 110, 330], [690, 74, 200], [180, 206, 180]]) for (let i = 0; i < 26; i++) p.stroke(x + R(-w / 2, w / 2), y + R(-10, 10), R(-.12, .02), R(50, 120), R(4, 13), '#ffffff', .25, 5)
  // the sea, far islands and the town by the bay
  const sea = poly([[0, 548], [1600, 548], [1600, 660], [0, 660]]); paint(sea, (x, y) => ramp([[0, '#8cc8dc'], [.4, '#4d9fc4'], [1, '#3787b0']], (y - 548) / 110), { long: 120, wide: 5, vary: 9, turn: .02 }); for (let i = 0; i < 90; i++) p.stroke(R(0, 1600), R(556, 640), 0, R(10, 50), 3, '#e9fbff', .35)
  for (const [x, w, h, k] of [[180, 330, 34, '#7fb0c4'], [420, 220, 22, '#93bfce'], [1330, 420, 46, '#74a8bd']]) { const s = blob([[x - w / 2, 550, 1], [x - w * .2, 550 - h * .7], [x, 550 - h], [x + w * .25, 550 - h * .6], [x + w / 2, 550, 1]]); paint(s, k, { long: 40, wide: 9, vary: 5 }) }
  const hill = (pts, a, b, n = 1) => { const s = blob([...pts, [1700, 1000, 1], [-100, 1000, 1]]), top = Math.min(...pts.map((q) => q[1])); paint(s, (x, y) => mix(a, b, (y - top) / 190 + Math.sin(x / 90 + y / 40) * .12), { long: 60, wide: 13, vary: 11, turn: .5, angle: -.15 }); return s }
  hill([[-100, 610, 1], [120, 596], [380, 616], [620, 650], [860, 640], [1100, 600], [1380, 578], [1700, 590, 1]], '#a9cf72', '#5f9a55')
  // red roofs among the trees
  for (const [x, y, k] of [[250, 606, 1], [312, 618, .9], [196, 620, .85], [372, 630, 1], [1180, 598, 1], [1246, 592, .85], [1120, 616, .9], [1310, 594, .8]]) { const w = 34 * k; const wall = poly([[x - w / 2, y], [x + w / 2, y], [x + w / 2, y - w * .5], [x - w / 2, y - w * .5]]); fill(wall, '#fbf0d8'); fill(poly([[x, y], [x + w / 2, y], [x + w / 2, y - w * .5], [x, y - w * .5]]), '#cdbdb0'); fill(poly([[x - w * .62, y - w * .46], [x - w * .1, y - w * .92], [x + w * .5, y - w * .92], [x + w * .62, y - w * .46]]), '#cf5f42'); fill(poly([[x + w * .02, y - w * .46], [x + w * .2, y - w * .92], [x + w * .5, y - w * .92], [x + w * .62, y - w * .46]]), '#a5463a'); fill(poly([[x - w * .3, y - w * .32], [x - w * .14, y - w * .32], [x - w * .14, y - w * .12], [x - w * .3, y - w * .12]]), '#55707c') }
  for (let i = 0; i < 46; i++) { const x = R() < .5 ? R(60, 470) : R(1040, 1480); leaves(x, (x < 700 ? 618 : 604) + R(-4, 16), R(12, 24), R(10, 18), ['#2c5b40', '#417a45', '#6ba04f', '#a0c662'], 26, 5) }
  hill([[-100, 672, 1], [150, 650], [420, 684], [700, 706], [980, 684], [1260, 640], [1700, 622, 1]], '#bfdc74', '#5a994c')
  // a path that climbs, and a washing line in the wind
  const path = blob([[560, 900, 1], [640, 820], [820, 762], [960, 724], [1050, 688], [1120, 664], [1146, 662], [1090, 694], [1010, 734], [900, 780], [790, 836], [760, 900, 1]]); paint(path, (x, y) => mix('#f0dfae', '#c9a878', (y - 660) / 240), { long: 40, wide: 8, angle: -.5, vary: 10 })
  // the big tree
  const trunk = blob([[1316, 720], [1346, 610], [1338, 480], [1300, 380], [1330, 370], [1368, 440], [1420, 350], [1448, 364], [1398, 480], [1404, 610], [1452, 722]]); paint(trunk, (x) => mix('#a07850', '#4e3a35', (x - 1320) / 110), { long: 60, wide: 8, angle: 1.5, vary: 12 })
  const green = ['#1f4a3a', '#2f6640', '#4b8a45', '#7db04e', '#b9d766']
  for (const [x, y, a, b] of [[1370, 300, 190, 120], [1240, 360, 120, 78], [1500, 350, 140, 90], [1300, 210, 140, 90], [1450, 200, 150, 95], [1380, 130, 120, 66], [1200, 290, 80, 50], [1580, 270, 90, 70]]) leaves(x, y, a, b, green, a * b / 34, 11)
  shade(all, blob([[1130, 742], [1300, 706], [1600, 716], [1640, 790], [1360, 800], [1180, 776]]), '#3f6d5c', .62, 10)
  const cur = (x) => 520 + Math.sin((x - 160) / 520 * Math.PI) * 26
  for (const x of [150, 690]) { const s = poly([[x - 5, 500], [x + 5, 500], [x + 6, 712], [x - 6, 712]]); paint(s, (q) => mix('#b48a5c', '#5d4638', (q - x + 5) / 11), { long: 40, wide: 4, angle: 1.57 }) }
  ink(blob([[150, 512], [420, 540], [690, 512]], true), '#6b5a4c', 1.8, .9)
  for (const [x, w, h, k, b] of [[214, 92, 112, '#fffaf0', 26], [330, 66, 84, '#e98b6c', 20], [420, 104, 122, '#fdf6e6', 34], [548, 74, 92, '#8fc0d8', 24]]) { const y = 512 + 26 * Math.sin((x + w / 2 - 150) / 540 * Math.PI); const s = blob([[x, y, 1], [x + w / 2, y + 3], [x + w, y, 1], [x + w + b * .6, y + h * .5], [x + w + b, y + h - 10, 1], [x + w * .6 + b, y + h + 7], [x + b * .9, y + h, 1], [x + b * .7, y + h * .5]]); paint(s, (px, py) => mix(k, '#7d92b8', Math.max(0, Math.sin((px - x - (py - y) * .25) / 13)) * .34), { long: 40, wide: 7, angle: 1.35, vary: 4, turn: .08 }); ink(s, line, 1.6, .5) }
  // the near slope with its grass and flowers
  hill([[-100, 780, 1], [180, 742], [460, 772], [640, 828], [820, 850], [1040, 806], [1330, 764], [1700, 752, 1]], '#a8d05e', '#3f8145')
  const slope = (x) => 800 + Math.sin(x / 250) * 26; grass(-20, 1620, (x) => slope(x) + R(-20, 100), 46, ['#6fae48', '#95c653', '#4f8f45', '#c6e07a'], 2300, .35)
  // a cloth, a basket, the clock and the mug, in the shade of nothing but a cloud
  const cloth = blob([[330, 836, 1], [600, 800], [980, 794, 1], [1130, 868], [1180, 930, 1], [250, 930, 1]]); shade(all, blob([[310, 850], [980, 800], [1200, 900], [1200, 930], [230, 930]]), '#2f5a48', .5, 10); paint(cloth, (x, y) => { const u = Math.floor((x - (y - 790) * -.55 * ((x - 700) / 400)) / 46), v = Math.floor((y - 790) / 24 * (1 + (y - 790) / 400)); return (u % 2 ? .5 : 0) + (v % 2 ? .5 : 0) ? ((u % 2) && (v % 2) ? '#d95a4a' : '#f2a797') : '#fff6e4' }, { long: 26, wide: 7, vary: 5, turn: .2, n: 1500, alpha: .35 }); ink(cloth, line, 2, .5)
  p.soft(.8); shade(cloth, oval(700, 868, 200, 20), '#6a5a80', .55, 7); p.clock(672, 868, 270, '4:20', 'FRI 12 JUN PM', { wood: '#b97f4e', top: '#e8b47a', face: '#fbf3dc', text: '#4a3a34', shine: 0, line })
  shade(cloth, oval(905, 868, 60, 11), '#6a5a80', .5, 5); p.mug(890, 868, 62, '#7fb7c9', '#3f6b8c', line); p.steam(886, 796, 110, '#ffffff', .75)
  const bas = blob([[410, 778, 1], [540, 778, 1], [528, 850], [510, 858], [440, 858], [422, 850]]); shade(cloth, oval(480, 860, 90, 14), '#6a5a80', .5, 6); ink(blob([[424, 780], [436, 716], [476, 700], [516, 716], [528, 780]], true), '#8a5c34', 8, 1); paint(bas, (x, y) => mix((Math.floor(x / 13) + Math.floor(y / 11)) % 2 ? '#d9a35c' : '#b07a40', '#5d3f34', (x - 410) / 230), { long: 14, wide: 6, vary: 10, n: 700 }); ink(bas, line, 2); for (const [x, y, r, k] of [[446, 768, 20, '#e2573f'], [486, 764, 22, '#ef8a3e'], [520, 772, 15, '#e2573f']]) { fill(oval(x, y, r), k); fill(oval(x - r * .35, y - r * .35, r * .3), '#ffe6c0', .7); ink(oval(x, y, r), line, 1.8) } const rim = hand(404, 774, 142, 15, 6, 1); paint(rim, '#c98f4d', { long: 20, wide: 5 }); ink(rim, line, 2)
  grass(-20, 1620, (x) => (x > 260 && x < 1170 ? 930 : 912) + R(0, 14), 92, ['#3f8145', '#5a9c47', '#86bb50', '#2f6b42'], 900, .4)
  for (let i = 0; i < 120; i++) { const x = R() < .35 ? R(0, 300) : R(1130, 1600), y = R(782, 890), k = ['#ffffff', '#ffd95c', '#f28a9c', '#ffffff'][(R() * 4) | 0], s = R(3, 6.5); for (let a = 0; a < 5; a++) fill(oval(x + Math.cos(a * 1.26) * s, y + Math.sin(a * 1.26) * s * .8, s * .62, s * .5), k, .95); fill(oval(x, y, s * .45), '#f0a830') }
  // sun on the hill, seeds in the wind
  for (let i = 0; i < 26; i++) { const x = R(300, 1600), y = R(360, 800); fill(oval(x, y, R(1.5, 3)), '#ffffff', .9) }
  glow(300, -60, 1100, '#fff3c0', .34); p.finish('#3a5a80', .22)
}
