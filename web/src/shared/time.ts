import { hourStyle } from './hours'

const dev = (word: RegExp) => import.meta.env.DEV && word.test(location.search)

/** Development: ?poster draws the picture that shows first, without the time. */
export const POSTER = dev(/[?&]poster/)
/**
 * Development: ?hold stands still at the time of the Blender render, to compare the two.
 * ?hold=20 stands still as it is 20 seconds in.
 */
export const HOLD = POSTER || dev(/[?&]hold/)
export const HELD = Number(new URLSearchParams(location.search).get('hold')) || 0

export const readTime = () => (HOLD ? new Date(2026, 11, 26, 23, 47) : new Date())

const now = document.getElementById('now') as HTMLTimeElement
let said = ''
/** Keeps the time for screen readers, which cannot see the clock in the scene. */
export const sayTime = () => {
  const text = readTime().toLocaleString([], {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
    hour12: hourStyle() === 12,
  })
  if (text !== said) now.textContent = said = text
}
