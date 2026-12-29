import { onFace } from '../../shared/face'
import { figures } from '../../shared/hours'
import { toPath } from '../../shared/letters'
import type { Scene } from '../../shared/scene'
import { litSegments, SEGMENTS } from './clock'
import { dateStrokes, dateText } from './date'
import frame from './scene.json'
import { rain } from './sound'

const { clock } = frame

export const rainyNight: Scene = {
  id: 'rainy-night',
  name: 'Rainy night',
  frame,
  first: (now, project) => {
    const face = onFace(clock)
    const to = (x: number, z: number) => project(face(x, z))
    const size = 1000 / to(0, 0)[2]
    const on = litSegments(figures(now))
    const time = SEGMENTS.filter((_, i) => on[i]).map(([x0, z0, x1, z1]) => {
      const [a, b] = [to(x0, z0), to(x1, z1)]
      return `M${a[0].toFixed(2)} ${a[1].toFixed(2)}L${b[0].toFixed(2)} ${b[1].toFixed(2)}`
    })
    return [
      { path: time.join(''), width: clock.thick * size },
      ...dateStrokes(dateText(now)).map(({ thick, lines }) => ({
        path: lines.map((l) => toPath(l, to)).join(''),
        width: thick * size,
      })),
    ].map((s) => ({ ...s, color: '#ffcda0', glow: true }))
  },
  sound: { name: 'Rain', build: rain },
  build: async (kit) => (await import('./build')).build(kit),
}
