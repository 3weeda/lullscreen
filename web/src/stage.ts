import * as THREE from 'three'
import { tick } from './clock'
import { buildLayers, EYE, gone, TARGET } from './layers'
import { options } from './options'
import { writeDate } from './plate'
import { Rain } from './rain'
import { buildSteam } from './steam'
import { HOLD, readTime, sayTime } from './time'
import { viewHeight } from './view'

const MOST_PIXELS = 3840 * 2160
const NOWHERE = new THREE.Vector2()
const time = { value: 0 }

const textures = (renderer: THREE.WebGLRenderer) => {
  const loader = new THREE.TextureLoader().setPath(`${import.meta.env.BASE_URL}scene/`)
  return async (file: string) => {
    const t = await loader.loadAsync(`${file}.webp`)
    t.colorSpace = THREE.NoColorSpace
    t.premultiplyAlpha = true
    t.anisotropy = 4
    t.minFilter = THREE.LinearMipmapLinearFilter
    renderer.initTexture(t)
    return t
  }
}

export const start = async () => {
  const canvas = document.getElementById('scene') as HTMLCanvasElement
  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'low-power' })
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace // the pictures are final already
  renderer.setClearColor(0x0a0806)

  const load = textures(renderer)
  const all = (files: string[]) => Promise.all(files.map(load))
  const [room, roomLit, clock, clockLit, cup, city] = await all([
    'room',
    'room-lit',
    'clock',
    'clock-lit',
    'cup',
    'city',
  ])
  // the desk without the clock: only fetched when someone takes the clock away
  const bare = { room: { value: room }, cup: { value: cup } }
  let bareReady = false
  let asked: Promise<void> | undefined
  const fetchBare = () =>
    (asked ??= all(['room-bare', 'cup-bare']).then(([r, c]) => {
      bare.room.value = r
      bare.cup.value = c
      bareReady = true
    }))
  if (!options.clock) {
    await fetchBare()
    gone.value = 1
  }
  const scene = new THREE.Scene()
  const rain = new Rain(renderer, city, time)
  scene.add(
    ...rain.meshes,
    ...buildLayers({ room, roomLit, clock, clockLit, cup }, bare),
    buildSteam(time),
  )

  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 10)
  camera.up.set(0, 0, 1)

  const fit = () => {
    const [w, h] = [innerWidth, innerHeight]
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(MOST_PIXELS / (w * h))))
    renderer.setSize(w, h, false)
    const aspect = w / h
    camera.fov = THREE.MathUtils.radToDeg(Math.atan(viewHeight(aspect))) * 2
    camera.aspect = aspect
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', fit)
  fit()

  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const pointer = new THREE.Vector2()
  const lean = new THREE.Vector2()
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse')
      pointer.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)
  })
  document.documentElement.addEventListener('pointerleave', () => pointer.set(0, 0))

  const place = (dt: number) => {
    // tall screens have no room to spare at the sides
    const reach = camera.aspect < 1 ? 0.4 : 1
    camera.position.copy(EYE)
    if (!HOLD && !calm.matches) {
      // a slow drift also keeps any one pixel from burning in
      const t = time.value
      lean.lerp(options.film ? NOWHERE : pointer, 1 - Math.exp(-dt / 0.9))
      const ease = 1 - Math.exp(-t / 15) // it starts from the exact spot of the first picture
      camera.position.x += Math.sin(t * 0.071) * 0.013 * reach + lean.x * 0.006
      camera.position.z += Math.sin(t * 0.053 + 1) * 0.005 * ease + lean.y * 0.003
    }
    camera.lookAt(TARGET)
  }

  let last = performance.now()
  const frame = (at: number) => {
    requestAnimationFrame(frame)
    // 60 pictures a second are plenty, also on faster displays
    if (at - last < 1000 / 60 - 3) return
    const dt = Math.min((at - last) / 1000, 0.1)
    last = at
    time.value += dt
    const now = readTime()
    const [newTime, newDate] = [tick(now, dt), writeDate(now)]
    if (newTime || newDate) sayTime()
    const aim = options.clock ? 0 : 1
    if (gone.value !== aim) {
      if (bareReady) {
        const step = dt / (calm.matches ? 0.01 : 0.9)
        gone.value += Math.max(-step, Math.min(step, aim - gone.value))
      } else fetchBare().catch(() => setTimeout(() => (asked = undefined), 5000))
    }
    place(dt)
    rain.update(HOLD ? 0 : dt)
    renderer.render(scene, camera)
  }
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault())
  canvas.addEventListener('webglcontextrestored', () => location.reload())
  requestAnimationFrame(frame)
  document.body.classList.add('ready')
}
