import './style.css'
import { setUpControls, stayAwake } from './controls'
import { dropFirst, keepFirst, showFirst } from './first'
import { setUpOwn } from './own'
import { RainSound } from './sound'
import { sayTime } from './time'

const sound = new RainSound()
setUpControls(sound)
setUpOwn()
stayAwake()
sayTime()
if (import.meta.env.DEV) Object.assign(window, { __sound: sound })
// let the picture reach the screen before the heavy part begins
const painted = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r)))
showFirst()
  .then(painted)
  .then(() => import('./stage'))
  .then(({ start }) => start())
  .then(() => setTimeout(dropFirst, 1500))
  .catch((e) => {
    console.error(e)
    keepFirst()
    setInterval(sayTime, 1000)
  })
