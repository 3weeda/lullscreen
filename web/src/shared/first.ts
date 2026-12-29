import { options } from '../app/options'
import type { Scene, V } from './scene'
import { readTime } from './time'
import { viewHeight, viewMiddle } from './view'

// What shows at once, before any 3D: a picture of the scene with the real time drawn over it.

const TALL = 1.5 // the picture's height, in heights of the 16:9 frame
const box = document.getElementById('first') as HTMLDivElement
const svg = box.querySelector('svg')!
const canvas = document.getElementById('scene')!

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

/** Shows the scene's first picture. `drop` takes it away, `keep` leaves it there to keep time. */
export const showFirst = async (scene: Scene) => {
  const { camera, cover, keep } = scene.frame
  const [W, H] = [camera.halfWidth * cover.wide, camera.halfHeight * (keep ? 1 : TALL)]
  const eye = camera.position as V
  const ahead = unit(minus(camera.target as V, eye))
  const right = unit(cross(ahead, [0, 0, 1]))
  const up = cross(right, ahead)

  const project = (at: V): V => {
    const d = minus(at, eye)
    const far = dot(d, ahead)
    return [(dot(d, right) / far) * 1000, (-dot(d, up) / far) * 1000, far]
  }
  const draw = () =>
    svg.replaceChildren(
      ...scene.first(readTime(), project).map(({ path, width, color, glow }) => {
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path')
        p.setAttribute('d', path)
        p.setAttribute('stroke-width', String(width))
        p.setAttribute('stroke', color)
        p.classList.toggle('glow', !!glow)
        return p
      }),
    )
  const fit = () => {
    const { clientWidth, clientHeight } = canvas
    const aspect = clientWidth / clientHeight
    const tall = viewHeight(scene.frame, aspect)
    // a phone held upright sees more than the picture shows, so it waits for the scene instead
    box.hidden = tall > H
    const height = (H / tall) * clientHeight
    box.style.height = `${height}px`
    box.style.width = `${(height * W) / H}px`
    const aside = (viewMiddle(scene.frame, aspect, tall) / tall) * (clientHeight / 2)
    box.style.marginLeft = `${-aside}px`
  }

  const picture = box.querySelector('img')!
  picture.src = `${import.meta.env.BASE_URL}scenes/${scene.id}/${options.clock || keep ? 'first' : 'first-bare'}.webp`
  svg.setAttribute('viewBox', [-W, -H, 2 * W, 2 * H].map((n) => n * 1000).join(' '))
  svg.toggleAttribute('hidden', !options.clock)
  draw()
  fit()
  addEventListener('resize', fit)
  await picture.decode().catch(() => {})
  return {
    drop: () => {
      removeEventListener('resize', fit)
      box.remove()
    },
    /** Without WebGL the picture stays and keeps time. */
    keep: () => {
      if (box.hidden) document.body.classList.add('plain')
      setInterval(draw, 1000)
    },
  }
}
