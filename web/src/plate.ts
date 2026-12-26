import * as THREE from 'three'
import { strokes, toPath, words } from './date'

/** Half the width and height of the clock's face that the date is drawn on, in metres. */
export const FACE_HALF = [0.107, 0.037] as const

const canvas = document.createElement('canvas')
const [W, H] = [(canvas.width = 2048), (canvas.height = 708)]
const ink = canvas.getContext('2d')!

/** The date, white on black, as the clock's shader reads it. */
export const plate = new THREE.CanvasTexture(canvas)
plate.colorSpace = THREE.NoColorSpace
plate.minFilter = THREE.LinearMipmapLinearFilter
plate.anisotropy = 4

let shown: string | undefined

/** Writes the date again if it has changed. Returns true when it has. */
export const writeDate = (d: Date) => {
  const now = words(d)
  const key = Object.values(now).join()
  if (key === shown) return false
  shown = key
  const [w, h] = FACE_HALF
  ink.fillStyle = '#000'
  ink.fillRect(0, 0, W, H)
  ink.strokeStyle = '#fff'
  ink.lineCap = ink.lineJoin = 'round'
  for (const { thick, lines } of strokes(now)) {
    ink.lineWidth = (thick / w / 2) * W
    for (const line of lines)
      ink.stroke(new Path2D(toPath(line, (x, z) => [((x / w + 1) / 2) * W, ((1 - z / h) / 2) * H])))
  }
  plate.needsUpdate = true
  return true
}
