import { words } from '../../shared/hours'
import { strokes } from '../../shared/letters'
import { POSTER } from '../../shared/time'
import { clock } from './scene.json'

// The date beside the time, and AM or PM under the two dots.

type Row = keyof typeof clock.rows
const ROWS = Object.keys(clock.rows) as Row[]

/** What stands there now; it only changes with the date, the half of the day or the hour style. */
export const dateText = (d: Date) => {
  const w = words(d)
  return ROWS.map((row) => (POSTER ? '' : w[row]))
}

/** The strokes of these words, on the clock's face in metres from its middle. */
export const dateStrokes = (text: string[]) =>
  ROWS.map((row, i) => {
    const [x, z, height] = clock.rows[row]
    return strokes(text[i], x, z, height)
  })
