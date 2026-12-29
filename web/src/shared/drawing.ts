import type { Frame, Scene } from './scene'
import { toPath } from './letters'
import { type Face, rowsAt, rowStrokes } from './words'

/** What bake.mjs writes about a drawing. */
export type DrawingInfo = Required<Frame> & {
  clock: Face
  /** From the points of the drawing to the clock's face, 0 to 1 upwards, and from there back: 3 by 3, row by row. */
  face: number[]
  place: number[]
}

/** The heavy part of a drawing, which loads when it is shown. */
export type DrawingParts = {
  /** How it moves: `vec3 drawing(vec2 p)` in GLSL, see shared/drawing.glsl. */
  look: string
  /** Long pictures that pass by outside. */
  strips?: string[]
}

type Drawing = Pick<Scene, 'id' | 'name' | 'sound'> & {
  frame: DrawingInfo
  /** The colour of the words on the clock. */
  ink: string
  parts: () => Promise<DrawingParts>
}

const [WIDE, TALL] = [1280, 720]

/** A scene that is one drawing in which things move: stills/anime makes its pictures. */
export const drawing = ({ ink, parts, ...drawing }: Drawing): Scene => {
  const { frame } = drawing
  const { clock, place, camera } = frame
  return {
    ...drawing,
    first: (now, project) => {
      const to = (x: number, z: number) => {
        const [u, v] = [(x / clock.half[0] + 1) / 2, (z / clock.half[1] + 1) / 2]
        const [a, b, c] = [0, 3, 6].map((i) => place[i] * u + place[i + 1] * v + place[i + 2])
        return project([
          ((2 * a) / c / WIDE - 1) * camera.halfWidth,
          0,
          (1 - (2 * b) / c / TALL) * camera.halfHeight,
        ])
      }
      const [low, high] = [to(0, -clock.half[1]), to(0, clock.half[1])]
      const size = Math.hypot(high[0] - low[0], high[1] - low[1]) / 2 / clock.half[1]
      return rowStrokes(clock, rowsAt(now, clock)).map(({ thick, lines }) => ({
        path: lines.map((l) => toPath(l, to)).join(''),
        width: thick * size,
        color: ink,
        glow: true,
      }))
    },
    build: async (kit) => {
      const [{ buildDrawing }, p] = await Promise.all([import('./drawing-build'), parts()])
      return buildDrawing(kit, frame, p, ink)
    },
  }
}
