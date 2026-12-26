import { hourStyle, POSTER } from './clock'
import data from './letters.json'

// The date beside the time, and AM or PM under the two dots.

const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']
const MONTHS = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')

type Row = keyof typeof data.rows
type Letters = Record<string, { w: number; lines: number[][] }>
const letters: Letters = data.letters

export const words = (d: Date): Record<Row, string> =>
  POSTER
    ? { day: '', date: '', month: '', half: '' }
    : {
        day: DAYS[d.getDay()],
        date: String(d.getDate()),
        month: MONTHS[d.getMonth()],
        half: hourStyle() === 12 ? (d.getHours() < 12 ? 'AM' : 'PM') : '',
      }

/** The strokes of these words: how thick, and points on the clock's face in metres. */
export const strokes = (all: Record<Row, string>) =>
  (Object.keys(all) as Row[]).map((row) => {
    const [x, z, height] = data.rows[row]
    const thick = data.thick * height
    const size = height - thick // the points run through the middle of the strokes
    const wide = [...all[row]].reduce((s, c) => s + letters[c].w + data.gap, -data.gap)
    let left = x - (wide * size) / 2
    const lines: [number, number][][] = []
    for (const c of all[row]) {
      for (const line of letters[c].lines) {
        const points: [number, number][] = []
        for (let i = 0; i < line.length; i += 2)
          points.push([left + line[i] * size, z + (0.5 - line[i + 1]) * size])
        lines.push(points)
      }
      left += (letters[c].w + data.gap) * size
    }
    return { thick, lines }
  })

/** One stroke as an SVG path, after `to` has placed its points. */
export const toPath = (line: [number, number][], to: (x: number, z: number) => number[]) =>
  line
    .map(([x, z], i) => {
      const [a, b] = to(x, z)
      return `${i === 0 ? 'M' : i === 1 ? 'C' : ' '}${a.toFixed(2)} ${b.toFixed(2)}`
    })
    .join('')
