import data from './letters.json'

// Letters and figures as single strokes with round ends: letters.mjs draws them.

type Letter = { w: number; lines: number[][] }
type Point = [number, number]
const letters: Record<string, Letter> = data.letters
const dot = (z: number) => [0.1, z, 0.1, z, 0.1, z + 0.02, 0.1, z + 0.02]
/** What only whole lines of words need. */
const others: Record<string, Letter> = {
  ' ': { w: 0.5, lines: [] },
  ':': { w: 0.2, lines: [dot(0.27), dot(0.71)] },
}
const letter = (c: string) => letters[c] ?? others[c]

/** Every character there is. */
export const ALL = Object.keys(letters).join('')

/**
 * The strokes of a word with its middle at x, z: how thick, and points in the same measure as
 * height. A word wider than `most` is squeezed until it fits.
 */
export const strokes = (word: string, x: number, z: number, height: number, most = Infinity) => {
  const thick = data.thick * height
  const size = height - thick // the points run through the middle of the strokes
  const wide = [...word].reduce((s, c) => s + letter(c).w + data.gap, -data.gap) * size
  const across = size * Math.min(1, (most - thick) / Math.max(wide, 1e-9))
  let left = x - (wide / size / 2) * across
  const lines: Point[][] = []
  for (const c of word) {
    for (const line of letter(c).lines) {
      const points: Point[] = []
      for (let i = 0; i < line.length; i += 2)
        points.push([left + line[i] * across, z + (0.5 - line[i + 1]) * size])
      lines.push(points)
    }
    left += (letter(c).w + data.gap) * across
  }
  return { thick, lines }
}

/** One stroke as an SVG path, after `to` has placed its points. */
export const toPath = (line: Point[], to: (x: number, z: number) => number[]) =>
  line
    .map(([x, z], i) => {
      const [a, b] = to(x, z)
      return `${i === 0 ? 'M' : i === 1 ? 'C' : ' '}${a.toFixed(2)} ${b.toFixed(2)}`
    })
    .join('')
