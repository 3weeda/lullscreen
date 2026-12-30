import { hourStyle, switchHours } from '../shared/hours'
import { flipClock, options } from './options'
import { isTyping } from './own'
import type { Sound } from '../shared/sound'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const KEY = 'lull-volume'

export const setUpControls = (sound: Sound) => {
  const speaker = $<HTMLButtonElement>('sound')
  const volume = $<HTMLInputElement>('volume')
  const hours = $<HTMLButtonElement>('hours')
  const full = $<HTMLButtonElement>('full')

  const showHours = () => (hours.querySelector('.state')!.textContent = String(hourStyle()))
  const flipHours = () => {
    switchHours()
    showHours()
  }
  showHours()
  hours.onclick = flipHours

  volume.value = localStorage.getItem(KEY) ?? '55'
  sound.volume = Number(volume.value) / 100
  volume.oninput = () => {
    sound.volume = Number(volume.value) / 100
    localStorage.setItem(KEY, volume.value)
    if (!sound.on) flipSound()
  }
  const flipSound = () => {
    sound.toggle()
    speaker.setAttribute('aria-pressed', String(sound.on))
  }
  speaker.onclick = flipSound

  const clock = $<HTMLButtonElement>('clock')
  const showClock = () => clock.setAttribute('aria-pressed', String(options.clock))
  const toggleClock = () => {
    flipClock()
    showClock()
  }
  showClock()
  clock.onclick = toggleClock

  // iPhones have no full screen for pages
  full.hidden = !document.fullscreenEnabled
  const flipFull = () =>
    void (
      document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
    ).catch(() => {})
  full.onclick = flipFull
  addEventListener('dblclick', (e) => {
    if (
      !options.film &&
      !(e.target as Element).closest('.bar, .more, .own, .scenes') &&
      document.fullscreenEnabled
    )
      flipFull()
  })

  // every setting is in one menu behind the three dots
  const more = $<HTMLButtonElement>('more')
  const menu = $('bar')
  const setMenu = (open: boolean) => {
    menu.hidden = !open
    more.setAttribute('aria-expanded', String(open))
  }
  more.onclick = () => setMenu(!!menu.hidden)
  addEventListener('pointerdown', (e) => {
    if (!(e.target as Element).closest('#bar, #more')) setMenu(false)
  })
  // what these open or start takes the place of the menu
  for (const id of ['scenes-button', 'film', 'full', 'name-button', 'notes-button'])
    $(id).addEventListener('click', () => setMenu(false))

  // Filming: everything but the scene goes away. Esc, V or a double tap brings it back.
  const film = $<HTMLButtonElement>('film')
  const hint = $('hint')
  let ownFull = false // whether filming itself went to full screen
  let hintTimer = 0
  const showFilm = () => document.body.classList.toggle('film', options.film)
  const startFilm = () => {
    options.film = true
    showFilm()
    film.blur()
    hint.textContent = matchMedia('(hover: none)').matches
      ? 'Filming. Double tap to leave.'
      : 'Filming. Press Esc to leave.'
    hintTimer = window.setTimeout(() => (hint.textContent = ''), 2500)
    if (document.fullscreenEnabled && !document.fullscreenElement) {
      ownFull = true
      document.documentElement.requestFullscreen().catch(() => (ownFull = false))
    }
  }
  const stopFilm = () => {
    if (!options.film) return
    options.film = false
    clearTimeout(hintTimer)
    hint.textContent = ''
    showFilm()
    wake()
    if (ownFull && document.fullscreenElement) document.exitFullscreen().catch(() => {})
    ownFull = false
  }
  showFilm()
  film.onclick = startFilm
  // in full screen the browser keeps Esc to itself and only reports that it left
  addEventListener('fullscreenchange', () => !document.fullscreenElement && stopFilm())
  let lastTap = 0
  addEventListener('pointerup', (e) => {
    if (!options.film) return
    if (e.timeStamp - lastTap < 350) stopFilm()
    lastTap = e.timeStamp
  })

  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || isTyping(e)) return
    const key = e.key.toLowerCase()
    if (key === 's' || key === 'm') flipSound()
    else if (key === 'f' && document.fullscreenEnabled) flipFull()
    else if (key === 'h') flipHours()
    else if (key === 'c') toggleClock()
    else if (key === 'v') options.film ? stopFilm() : startFilm()
    else if (key === 'escape') {
      if (!menu.hidden) {
        setMenu(false)
        more.focus()
      }
      stopFilm()
    }
  })

  // the dots and the pointer leave when nobody moves, and later so does an open menu
  let timer = 0
  const wake = () => {
    document.body.classList.remove('idle')
    clearTimeout(timer)
    const reading = !menu.hidden || !$('scenes').hidden
    timer = window.setTimeout(
      () => {
        setMenu(false)
        // a click leaves focus on the button, which would keep the bar on screen
        if (!document.activeElement?.matches(':focus-visible'))
          (document.activeElement as HTMLElement | null)?.blur()
        document.body.classList.add('idle')
      },
      reading ? 15000 : 2500,
    )
  }
  for (const e of ['pointermove', 'pointerdown', 'click', 'keydown']) addEventListener(e, wake)
  wake()
}

/**
 * Keeps the display from going to sleep while the page is on screen.
 * In a new tab that would be a surprise, so there it only happens in full screen.
 */
export const stayAwake = () => {
  let lock: WakeLockSentinel | undefined
  const ask = () => {
    const wanted = import.meta.env.MODE !== 'extension' || document.fullscreenElement
    if (wanted && document.visibilityState === 'visible') {
      navigator.wakeLock
        ?.request('screen')
        .then((l) => {
          void lock?.release()
          lock = l
        })
        .catch(() => {})
    } else {
      void lock?.release()
      lock = undefined
    }
  }
  document.addEventListener('visibilitychange', ask)
  document.addEventListener('fullscreenchange', ask)
  ask()
}
