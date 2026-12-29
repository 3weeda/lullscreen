// How the train moves, in metres, and the lamps by the track that it passes.

/** What lies along the way, in layers of cells: how wide one is as a direction, and how far away. */
export const LAYERS = [
  { name: 'farHills', cell: 0.3, far: 2600 },
  { name: 'hills', cell: 0.14, far: 850 },
  { name: 'village', cell: 0.012, far: 900 },
  { name: 'houses', cell: 0.022, far: 330 },
  { name: 'fields', cell: 0.06, far: 190 },
  { name: 'road', cell: 0.075, far: 130 },
  { name: 'trees', cell: 0.05, far: 85 },
] as const

const SPEED = 10 // metres a second
export const LAMP_FAR = 40 // from the train
const [GAP, GROUP, EVERY] = [56, 5, 20] // between two lamps; a stop has 5 of each 20 places

/** The way until this moment. It starts a little before the first stop. */
export const wayAt = (seconds: number) => seconds * SPEED + 950

const isLamp = (k: number) => ((k % EVERY) + EVERY) % EVERY < GROUP

/** Where the lamp in view stands, as metres to the side for each metre ahead; 9 when none is. `next` asks for its neighbours. */
export const lampAt = (way: number, next = 0) => {
  const k = Math.round(way / GAP) + next
  return isLamp(k) ? (k * GAP - way) / LAMP_FAR : 9
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** How much light the lamps throw into the car from the left, the middle and the right. */
export const lightFrom = (way: number): [number, number, number] => {
  const sum: [number, number, number] = [0, 0, 0]
  const near = Math.round(way / GAP)
  for (let k = near - 1; k <= near + 1; k++) {
    if (!isLamp(k)) continue
    const x = (k * GAP - way) / LAMP_FAR
    const [s, on] = [Math.min(1, Math.max(-1, x / 0.6)), 1 - smooth(0.45, 1.05, Math.abs(x))]
    sum[0] += Math.max(0, -s) * on
    sum[1] += (1 - Math.abs(s)) * on
    sum[2] += Math.max(0, s) * on
  }
  return sum
}

/** The cells passed in each layer: whole ones and the rest, so that hours of travel stay exact. */
export const passed = (way: number) =>
  LAYERS.map(({ cell, far }): [number, number] => {
    const at = way / (cell * far)
    return [Math.floor(at), at - Math.floor(at)]
  })
