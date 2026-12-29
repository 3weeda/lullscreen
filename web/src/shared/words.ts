import { figures, words } from './hours'
import { strokes } from './letters'
import { POSTER } from './time'

// The rows on the clock of a drawing: the time, and the date below it. A narrow face has the
// day in a row of its own between them.

type Row = 'time' | 'day' | 'date'
export type Face = {
  /** Half the width and height of the face, in metres. */
  half: number[]
  /** The middle of each row on the face, and the height of its letters. */
  rows: Partial<Record<Row, number[]>>
}

const ROWS: Row[] = ['time', 'day', 'date']

/** What the rows say now. */
export const rowsAt = (d: Date, face: Face) => {
  const three = !!face.rows.day
  if (POSTER) return three ? ['', '', ''] : ['', '']
  const f = figures(d)
  const w = words(d)
  const line = (...all: string[]) => all.filter(Boolean).join(' ')
  const time = `${f.slice(0, 2).trim()}:${f.slice(2)}`
  return three
    ? [time, line(w.day, w.half), line(w.date, w.month)]
    : [time, line(w.day, w.date, w.month, w.half)]
}

/** The strokes of these rows, on the clock's face in metres from its middle. */
export const rowStrokes = ({ rows, half }: Face, text: string[]) =>
  ROWS.flatMap((row) => (rows[row] ? [rows[row]] : [])).map(([x, z, height], i) =>
    strokes(text[i], x, z, height, half[0] * 1.8),
  )
