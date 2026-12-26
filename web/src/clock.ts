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

const localHours = () =>
  new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12 ? 12 : 24

const KEY = 'cozy-hours'
let hours = Number(localStorage.getItem(KEY)) || localHours()

export const hourStyle = () => hours
export const switchHours = () => {
  hours = hours === 12 ? 24 : 12
  localStorage.setItem(KEY, String(hours))
}

/** The four figures on the clock; a space is a dark one. */
export const figures = (d: Date) => {
  const h = hours === 12 ? d.getHours() % 12 || 12 : d.getHours()
  return String(h).padStart(2, hours === 12 ? ' ' : '0') + String(d.getMinutes()).padStart(2, '0')
}

/** Which of the 28 segments these four figures light. */
export const litSegments = (four: string) =>
  [...four].flatMap((f) => (f === ' ' ? Array(7).fill(0) : [...FIGURES[Number(f)]].map(Number)))

// development: ?poster draws the picture that shows first, with every segment dark
export const POSTER = import.meta.env.DEV && new URLSearchParams(location.search).has('poster')

let shown = ''

/** Sets the segments; a change fades over about a third of a second. Returns true on a new time. */
export const tick = (d: Date, dt: number) => {
  const now = figures(d)
  const changed = now !== shown
  if (changed) want.set(POSTER ? new Float32Array(28) : litSegments(now))
  if (!shown) lit.set(want)
  shown = now
  const k = 1 - Math.exp(-dt / 0.12)
  for (let i = 0; i < 28; i++) lit[i] += (want[i] - lit[i]) * k
  return changed
}
