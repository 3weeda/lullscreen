import { figures } from '../../shared/hours'
import { POSTER } from '../../shared/time'
import { clock } from './scene.json'

const { digitW: W, digitH: H, thick: T, gap: G } = clock
const [r, t] = [W / 2 - T / 2, H / 2 - T / 2]
// in the order a b c d e f g
const SHAPE = [
  [-r + G, t, r - G, t],
  [r, t - G, r, G],
  [r, -G, r, -t + G],
  [-r + G, -t, r - G, -t],
  [-r, -G, -r, -t + G],
  [-r, t - G, -r, G],
  [-r + G, 0, r - G, 0],
]

/** Both ends of each of the 28 segments on the clock's face, in metres from its middle. */
export const SEGMENTS = clock.digitX.flatMap((x) =>
  SHAPE.map((s): [number, number, number, number] => [s[0] + x, s[1], s[2] + x, s[3]]),
)

/** How bright each segment is, 0 to 1. */
export const lit = new Float32Array(28)

// segments a to g of each figure
const FIGURES = [
  '1111110',
  '0110000',
  '1101101',
  '1111001',
  '0110011',
  '1011011',
  '1011111',
  '1110000',
  '1111111',
  '1111011',
]

const want = new Float32Array(28)

/** Which of the 28 segments these four figures light. */
export const litSegments = (four: string) =>
  [...four].flatMap((f) => (f === ' ' ? Array(7).fill(0) : [...FIGURES[Number(f)]].map(Number)))

let shown = ''

/** Sets the segments; a change fades over about a third of a second. */
export const tick = (d: Date, dt: number) => {
  const now = figures(d)
  if (now !== shown) want.set(POSTER ? new Float32Array(28) : litSegments(now))
  if (!shown) lit.set(want)
  shown = now
  const k = 1 - Math.exp(-dt / 0.12)
  for (let i = 0; i < 28; i++) lit[i] += (want[i] - lit[i]) * k
}
