import { camera, cover } from './scene.json'

/** Half the height of the view at distance 1, for a window of this shape. */
export const viewHeight = (aspect: number) => {
  const { halfWidth, halfHeight } = camera
  // development: ?poster shows all of the first picture, see README
  if (import.meta.env.DEV && location.search.includes('poster')) return halfHeight * 1.5
  // Keep the clock and the cup in view, and never look past the edge of the pictures.
  return Math.min(
    Math.max(halfHeight, (halfWidth * 0.78) / aspect),
    halfHeight * cover.tall * 0.985,
    (halfWidth * cover.wide * 0.97) / aspect,
  )
}
