import { figures, litSegments, SEGMENTS } from './clock'
import { strokes, toPath, words } from './date'
import { options } from './options'
import { camera, clock, cover } from './scene.json'
import { readTime } from './time'
import { viewHeight } from './view'

// What shows at once, before any 3D: a picture of the scene with the real time drawn over it.

const TALL = 1.5 // the picture's height, in heights of the 16:9 frame
const box = document.getElementById('first') as HTMLDivElement
const [W, H] = [camera.halfWidth * cover.wide, camera.halfHeight * TALL]

type V = [number, number, number]
const minus = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const unit = (a: V): V => {
  const l = Math.sqrt(dot(a, a))
  return [a[0] / l, a[1] / l, a[2] / l]
}

const eye = camera.position as V
const ahead = unit(minus(camera.target as V, eye))
const right = unit(cross(ahead, [0, 0, 1]))
const up = cross(right, ahead)

/** Where a point of the clock's face lands in the picture, and how far away it is. */
const project = (x: number, z: number) => {
  const [c, s] = [Math.cos(clock.yaw), Math.sin(clock.yaw)]
  const d = minus(
    [
      clock.position[0] + x * c - clock.faceY * s,
      clock.position[1] + x * s + clock.faceY * c,
      clock.position[2] + clock.midZ + z,
    ],
    eye,
  )
  const far = dot(d, ahead)
  return [(dot(d, right) / far) * 1000, (-dot(d, up) / far) * 1000, far]
}

const draw = () => {
  const on = litSegments(figures(readTime()))
  const path = SEGMENTS.filter((_, i) => on[i])
    .map(([x0, z0, x1, z1]) => {
      const [a, b] = [project(x0, z0), project(x1, z1)]
      return `M${a[0].toFixed(2)} ${a[1].toFixed(2)}L${b[0].toFixed(2)} ${b[1].toFixed(2)}`
    })
    .join('')
  const size = 1000 / project(0, 0)[2]
  const date = strokes(words(readTime())).map(({ thick, lines }) => [
    lines.map((l) => toPath(l, project)).join(''),
    thick * size,
  ])
  box.querySelector('svg')!.replaceChildren(
    ...[[path, clock.thick * size], ...date].map(([d, width]) => {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      p.setAttribute('d', String(d))
      p.setAttribute('stroke-width', String(width))
      return p
    }),
  )
}

const fit = () => {
  const tall = viewHeight(innerWidth / innerHeight)
  // a phone held upright sees more than the picture shows, so it waits for the scene instead
  box.hidden = tall > H
  const height = (H / tall) * innerHeight
  box.style.height = `${height}px`
  box.style.width = `${(height * W) / H}px`
}

export const showFirst = async () => {
  const picture = box.querySelector('img')!
  picture.src = `${import.meta.env.BASE_URL}scene/${options.clock ? 'first' : 'first-bare'}.webp`
  const svg = box.querySelector('svg')!
  svg.setAttribute('viewBox', [-W, -H, 2 * W, 2 * H].map((n) => n * 1000).join(' '))
  svg.toggleAttribute('hidden', !options.clock)
  draw()
  fit()
  addEventListener('resize', fit)
  await picture.decode().catch(() => {})
}

/** The scene has faded in over the picture. */
export const dropFirst = () => {
  removeEventListener('resize', fit)
  box.remove()
}

/** Without WebGL the picture stays and keeps time. */
export const keepFirst = () => {
  if (box.hidden) document.body.classList.add('plain')
  setInterval(draw, 1000)
}
