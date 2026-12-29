import type { Frame } from './scene'
import { POSTER } from './time'

const SPARE = 0.97 // what the slow drift needs at the edges

/** Half the height of the view at distance 1, for a window of this shape. */
export const viewHeight = ({ camera, cover, keep }: Frame, aspect: number) => {
  const { halfWidth, halfHeight } = camera
  if (keep) {
    if (POSTER) return halfHeight
    // the drawing fills the screen, but for screens so narrow that its people or its clock would be cut
    const fill = Math.min(halfHeight, halfWidth / aspect) * SPARE
    return Math.max(fill, (keep[1] - keep[0]) / 2 / aspect)
  }
  if (POSTER) return halfHeight * 1.5 // all of the first picture, see docs/making.md
  // Keep the clock and the cup in view, and never look past the edge of the pictures.
  return Math.min(
    Math.max(halfHeight, (halfWidth * 0.78) / aspect),
    halfHeight * cover.tall * 0.985,
    (halfWidth * cover.wide * 0.97) / aspect,
  )
}

/** Where the middle of the view is on a drawing: as near to what must stay in view as its edges allow. */
export const viewMiddle = ({ camera, keep }: Frame, aspect: number, tall: number) => {
  if (!keep) return 0
  const room = Math.max(0, camera.halfWidth * ((1 + SPARE) / 2) - tall * aspect)
  return Math.max(-room, Math.min(room, (keep[0] + keep[1]) / 2))
}
