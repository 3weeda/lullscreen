import { onFace } from '../../shared/face'
import { toPath } from '../../shared/letters'
import type { Scene } from '../../shared/scene'
import { board, CARDS, cardStrokes } from './text'
import frame from './scene.json'
import { train } from '../../shared/train'

const { clock } = frame

export const nightTrain: Scene = {
  id: 'night-train',
  name: 'Night train',
  frame,
  first: (now, project) => {
    const face = onFace(clock)
    const to = (x: number, z: number) => project(face(x, z))
    const size = 1000 / to(0, 0)[2]
    const time = [...board(now)].map((c, i) => {
      const { thick, lines } = cardStrokes(i, c)
      return {
        path: lines.map((l) => toPath(l, to)).join(''),
        width: thick * size,
        color: '#d3bda6',
      }
    })
    // the gap between the two halves of each card runs over the letters
    const gaps = CARDS.map(([x, z, w]) => {
      const [a, b] = [to(x - w / 2, z), to(x + w / 2, z)]
      return `M${a[0].toFixed(2)} ${a[1].toFixed(2)}L${b[0].toFixed(2)} ${b[1].toFixed(2)}`
    })
    return [...time, { path: gaps.join(''), width: 0.0008 * size, color: '#14100d' }]
  },
  sound: { name: 'Train', build: train },
  build: async (kit) => (await import('./build')).build(kit),
}
