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
  const open = $<HTMLAnchorElement>('open')
  open.href = `/${id}/`
  open.textContent = `Open ${scene.name}`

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

/** Writes the address for a browser source, and copies it. */
const setUpStream = () => {
  const [which, clock, address] = [
    $<HTMLSelectElement>('which'),
    $<HTMLInputElement>('with-clock'),
    $<HTMLOutputElement>('address'),
  ]
  const write = () => {
    const how = clock.checked ? '?film&clock=on' : '?film&clock=off'
    address.value = `${location.origin}/${which.value}/${how}`
    $('copied').textContent = ''
  }
  which.onchange = clock.onchange = write
  write()
  $('stream').onsubmit = async (e) => {
    e.preventDefault()
    try {
      await navigator.clipboard.writeText(address.value)
      $('copied').textContent = 'Copied.'
    } catch {
      getSelection()?.selectAllChildren(address)
      $('copied').textContent =
        'The browser did not allow it. The address is selected: copy it with the keyboard.'
    }
  }
}

// addresses from before each scene had its own page
const asked = new URLSearchParams(location.search)
const old = SCENES.find((s) => s.id === asked.get('scene'))
if (old) {
  asked.delete('scene')
  location.replace(`/${old.id}/${asked.size ? `?${asked}` : ''}`)
} else {
  setUpStream()
  void play()
}
