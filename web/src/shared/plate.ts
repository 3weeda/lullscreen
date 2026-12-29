import * as THREE from 'three'
import { toPath } from './letters'
import { type Face, rowsAt, rowStrokes } from './words'

const WIDE = 1024
const FADE = 0.5 // seconds in which one minute turns into the next

/** The rows of the clock, white on black. */
export class Plate {
  readonly texture: THREE.CanvasTexture
  private ink: CanvasRenderingContext2D
  private from: string[] = []
  private to?: string[]
  private k = 1

  constructor(private clock: Face) {
    const canvas = document.createElement('canvas')
    canvas.width = WIDE
    canvas.height = Math.round((WIDE * clock.half[1]) / clock.half[0])
    this.ink = canvas.getContext('2d')!
    this.texture = new THREE.CanvasTexture(canvas)
    this.texture.colorSpace = THREE.NoColorSpace
    this.texture.minFilter = THREE.LinearMipmapLinearFilter
    this.texture.anisotropy = 4
  }

  update(now: Date, dt: number) {
    const text = rowsAt(now, this.clock)
    if (text.join() !== this.to?.join()) {
      this.from = this.to ?? text
      this.k = this.to ? 0 : 1
      this.to = text
    } else if (this.k === 1) return
    else this.k = Math.min(1, this.k + dt / FADE)
    const { ink } = this
    const { width, height } = ink.canvas
    ink.globalCompositeOperation = 'source-over'
    ink.globalAlpha = 1
    ink.fillStyle = '#000'
    ink.fillRect(0, 0, width, height)
    // what both share adds up to white all the way through
    ink.globalCompositeOperation = 'lighter'
    this.write(this.from, 1 - this.k)
    this.write(text, this.k)
    this.texture.needsUpdate = true
  }

  private write(text: string[], much: number) {
    if (!much) return
    const { ink } = this
    const { width, height } = ink.canvas
    const [w, h] = this.clock.half
    ink.globalAlpha = much
    ink.strokeStyle = '#fff'
    ink.lineCap = ink.lineJoin = 'round'
    for (const { thick, lines } of rowStrokes(this.clock, text)) {
      ink.lineWidth = (thick / w / 2) * width
      const path = lines.map((l) =>
        toPath(l, (x, z) => [((x / w + 1) / 2) * width, ((1 - z / h) / 2) * height]),
      )
      ink.stroke(new Path2D(path.join('')))
    }
  }
}
