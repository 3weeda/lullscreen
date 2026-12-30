import { options } from '../app/options'
import { SCENES } from '../scenes'
import { showFirst } from '../shared/first'
import { Sound } from '../shared/sound'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

/** The scene for each part of the day: from this hour on. */
const DAY: [number, string][] = [
  [0, 'tech-corner'],
  [5, 'breakfast'],
  [9, 'morning-kitchen'],
  [12, 'country-train'],
  [17, 'sea-terrace'],
  [20, 'rooftop'],
]

/** The scene that suits the visitor's hour plays in the window at the top. */
const play = async () => {
  const id = DAY.filter(([from]) => new Date().getHours() >= from).at(-1)![1]
  const scene = SCENES.find((s) => s.id === id)!
  options.scene = scene
  options.clock = true
  $<HTMLAnchorElement>('open').href = `/${id}/`

  const first = await showFirst(scene)
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r)))
  try {
    const { setUpStage } = await import('../shared/stage')
    await setUpStage(new Sound(scene))(scene)
    document.body.classList.add('ready')
    setTimeout(first.drop, 1500)
  } catch (e) {
    console.error(e)
    first.keep()
  }
}

/** The download follows the chosen scene. Without the savers there is nothing to choose. */
const setUpSavers = () => {
  const saver = document.getElementById('saver') as HTMLSelectElement | null
  if (!saver) return
  const write = () => ($<HTMLAnchorElement>('get-saver').href = `/download/mac/${saver.value}.zip`)
  saver.onchange = write
  write()
}

// addresses from before each scene had its own page
const asked = new URLSearchParams(location.search)
const old = SCENES.find((s) => s.id === asked.get('scene'))
if (old) {
  asked.delete('scene')
  location.replace(`/${old.id}/${asked.size ? `?${asked}` : ''}`)
} else {
  setUpSavers()
  void play()
}
