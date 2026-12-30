import { SCENES } from '../scenes'
import { keepScene, options } from './options'
import { isTyping } from './own'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

/** The menu of scenes. `show` is called with each choice that is not on screen already. */
export const setUpPicker = (show: () => void) => {
  const button = $<HTMLButtonElement>('scenes-button')
  const menu = $('scenes')

  const mark = () => {
    for (const b of menu.querySelectorAll('button'))
      b.setAttribute('aria-pressed', String(b.dataset.id === options.scene.id))
  }
  const setOpen = (open: boolean) => {
    menu.hidden = !open
    button.setAttribute('aria-expanded', String(open))
  }
  const pick = (id: string) => {
    if (id === options.scene.id) return
    keepScene(id)
    // each scene has its own address on the site, to share or to save
    if (import.meta.env.MODE !== 'extension') history.replaceState(null, '', `/${id}/`)
    mark()
    show()
  }
  menu.replaceChildren(
    ...SCENES.map(({ id, name }) => {
      const b = document.createElement('button')
      const picture = document.createElement('img')
      b.type = 'button'
      b.dataset.id = id
      picture.src = `${import.meta.env.BASE_URL}scenes/${id}/small.webp`
      picture.alt = ''
      picture.loading = 'lazy'
      b.append(picture, name)
      b.onclick = () => pick(id)
      return b
    }),
  )
  mark()
  // the home page links to all of them
  if (location.hash === '#scenes') setOpen(true)
  button.onclick = () => setOpen(!!menu.hidden)
  addEventListener('pointerdown', (e) => {
    if (!(e.target as Element).closest('#scenes, #scenes-button')) setOpen(false)
  })
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || isTyping(e)) return
    if (e.key === 'Escape') setOpen(false)
    if (e.code === 'KeyP') setOpen(!!menu.hidden)
    // 1 to 9 go straight to a scene
    const scene = /^[1-9]$/.test(e.key) && SCENES[Number(e.key) - 1]
    if (scene) pick(scene.id)
  })
}
