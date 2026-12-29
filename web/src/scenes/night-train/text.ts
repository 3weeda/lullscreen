import { figures, words } from '../../shared/hours'
import { strokes } from '../../shared/letters'
import { POSTER } from '../../shared/time'
import { clock } from './scene.json'

// The cards of the departure board: four for the time, then day, date, month and half of the day.

/** The middle, width and height of each card on the clock's face, in metres. */
export const CARDS = clock.cards as [number, number, number, number][]

/** How much of a card's height and width a letter takes. */
export const [TALL, WIDE] = [0.7, 0.8]

/** What the cards say, one character each. */
export const board = (d: Date) => {
  const w = words(d)
  const text = figures(d) + w.day + w.date.padStart(2) + w.month + w.half.padEnd(2)
  return POSTER ? ' '.repeat(CARDS.length) : text
}

/** The strokes of the character on one card. */
export const cardStrokes = (i: number, c: string) => {
  const [x, z, w, h] = CARDS[i]
  return strokes(c.trim(), x, z, h * TALL, w * WIDE)
}
