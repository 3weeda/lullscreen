import * as THREE from 'three'
import { options } from '../app/options'
import type { Live, Scene } from './scene'
import type { Sound } from './sound'
import { HOLD, readTime, sayTime } from './time'
import { viewHeight, viewMiddle } from './view'

const MOST_PIXELS = 3840 * 2160
const NOWHERE = new THREE.Vector2()

type Shown = { scene: Scene; live: Live; world: THREE.Scene; textures: THREE.Texture[] }

/** Sets up the stage. The function it returns puts a scene on it, and takes the old one off. */
export const setUpStage = (sound: Sound) => {
  const canvas = document.getElementById('scene') as HTMLCanvasElement
  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'low-power' })
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace // the pictures are final already
  renderer.setClearColor(0x0a0806)
  const loader = new THREE.TextureLoader()
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const time = { value: 0 }
  const gone = { value: 0 }
  let shown: Shown | undefined
  let bareReady = false
  let asked: Promise<void> | undefined

  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100)
  camera.up.set(0, 0, 1)
  const target = new THREE.Vector3()

  const fit = () => {
    if (!shown) return
    const [w, h] = [canvas.clientWidth, canvas.clientHeight]
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(MOST_PIXELS / (w * h))))
    renderer.setSize(w, h, false)
    const aspect = w / h
    camera.fov = THREE.MathUtils.radToDeg(Math.atan(viewHeight(shown.scene.frame, aspect))) * 2
    camera.aspect = aspect
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', fit)
  // on the home page the scene can be scrolled away, and then it rests
  let seen = true
  new IntersectionObserver((all) => (seen = all.at(-1)!.isIntersecting)).observe(canvas)

  const pointer = new THREE.Vector2()
  const lean = new THREE.Vector2()
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse')
      pointer.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)
  })
  document.documentElement.addEventListener('pointerleave', () => pointer.set(0, 0))

  const place = ({ frame }: Scene, dt: number) => {
    // tall screens have no room to spare at the sides
    const reach = camera.aspect < 1 ? 0.4 : 1
    camera.position.fromArray(frame.camera.position)
    if (!HOLD && !calm.matches) {
      // a slow drift also keeps any one pixel from burning in
      const t = time.value
      lean.lerp(options.film ? NOWHERE : pointer, 1 - Math.exp(-dt / 0.9))
      const ease = 1 - Math.exp(-t / 15) // it starts from the exact spot of the first picture
      camera.position.x += Math.sin(t * 0.071) * 0.013 * reach + lean.x * 0.006
      camera.position.z += Math.sin(t * 0.053 + 1) * 0.005 * ease + lean.y * 0.003
    }
    target.fromArray(frame.camera.target)
    if (frame.keep) {
      // over a drawing the camera slides, as turning would show that it is flat
      const tall = viewHeight(frame, camera.aspect)
      camera.position.x += viewMiddle(frame, camera.aspect, tall)
      target.x += camera.position.x
      target.z += camera.position.z
    }
    camera.lookAt(target)
  }

  const fetchBare = (live: Live) => (asked ??= live.bare().then(() => void (bareReady = true)))

  let last = performance.now()
  const frame = (at: number) => {
    requestAnimationFrame(frame)
    // 60 pictures a second are plenty, also on faster displays
    if (!shown || !seen || at - last < 1000 / 60 - 3) return
    const dt = Math.min((at - last) / 1000, 0.1)
    last = at
    time.value += dt
    const aim = options.clock ? 0 : 1
    if (gone.value !== aim) {
      if (bareReady) {
        const step = dt / (calm.matches ? 0.01 : 0.9)
        gone.value += Math.max(-step, Math.min(step, aim - gone.value))
      } else fetchBare(shown.live).catch(() => setTimeout(() => (asked = undefined), 5000))
    }
    place(shown.scene, dt)
    camera.updateMatrixWorld()
    sayTime()
    shown.live.update(dt, readTime())
    renderer.render(shown.world, camera)
  }
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault())
  canvas.addEventListener('webglcontextrestored', () => location.reload())
  requestAnimationFrame(frame)

  const clear = () => {
    if (!shown) return
    const { live, world, textures } = shown
    shown = undefined
    live.dispose?.()
    world.traverse((o) => {
      const m = o as THREE.Mesh<THREE.BufferGeometry, THREE.Material>
      m.geometry?.dispose()
      m.material?.dispose()
    })
    for (const t of textures) t.dispose()
  }

  return async (scene: Scene) => {
    const textures: THREE.Texture[] = []
    const picture = async (name: string) => {
      const t = await loader.loadAsync(`${import.meta.env.BASE_URL}scenes/${scene.id}/${name}.webp`)
      t.colorSpace = THREE.NoColorSpace
      t.premultiplyAlpha = true
      t.anisotropy = 4
      t.minFilter = THREE.LinearMipmapLinearFilter
      textures.push(t)
      renderer.initTexture(t)
      return t
    }
    clear()
    time.value = 0
    asked = undefined
    bareReady = false
    gone.value = options.clock ? 0 : 1
    const kit = { renderer, picture, time, gone, still: HOLD, calm: () => calm.matches }
    const live = await scene.build({ ...kit, hit: () => sound.hit() })
    if (!options.clock) await fetchBare(live)
    const world = new THREE.Scene()
    world.add(...live.meshes)
    shown = { scene, live, world, textures }
    fit()
  }
}
