import './app/renamed'
import './style.css'
import { setUpControls, stayAwake } from './app/controls'
import { options } from './app/options'
import { setUpOwn } from './app/own'
import { setUpPicker } from './app/picker'
import { showFirst } from './shared/first'
import { Sound } from './shared/sound'
import { sayTime } from './shared/time'

const sound = new Sound(options.scene)
const body = document.body

/** Everything outside the picture that depends on the scene. */
const name = () => {
  const { scene } = options
  if (import.meta.env.MODE !== 'extension') document.title = `${scene.name} | Lullscreen`
  document.querySelector('#sound span')!.textContent = scene.sound.name
  document.getElementById('sound')!.ariaLabel = `${scene.sound.name} sound`
  document.getElementById('volume')!.ariaLabel = `${scene.sound.name} volume`
}

let show: ((scene: typeof options.scene) => Promise<void>) | undefined
let working: Promise<unknown> = Promise.resolve()
/** Fades the old scene out and the chosen one in. Choices made meanwhile wait, and the last wins. */
const change = () => {
  name()
  sound.use(options.scene)
  working = working.then(swap)
}
const swap = async () => {
  const { scene } = options
  if (!show || body.dataset.scene === scene.id) return
  body.classList.remove('ready')
  await new Promise((r) => setTimeout(r, 700))
  delete body.dataset.scene
  try {
    await show(scene)
    body.dataset.scene = scene.id
    body.classList.add('ready')
  } catch (e) {
    console.error(e)
    setTimeout(change, 5000) // the network may be back by then
  }
}

name()
setUpControls(sound)
setUpOwn()
setUpPicker(change)
stayAwake()
sayTime()
if (import.meta.env.DEV) Object.assign(window, { __sound: sound })

const start = async () => {
  const { scene } = options
  const first = await showFirst(scene)
  // let the picture reach the screen before the heavy part begins
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r)))
  try {
    const { setUpStage } = await import('./shared/stage')
    show = setUpStage(sound)
    await show(scene)
    body.dataset.scene = scene.id
    body.classList.add('ready')
    setTimeout(first.drop, 1500)
  } catch (e) {
    console.error(e)
    first.keep()
    show = async () => location.reload()
    setInterval(sayTime, 1000)
  }
}
working = start()
