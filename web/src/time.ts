import { hourStyle } from './clock'

// development: ?hold stands still at the time of the Blender render, to compare the two
export const HOLD = import.meta.env.DEV && /[?&](hold|poster)/.test(location.search)

export const readTime = () => (HOLD ? new Date(2026, 11, 26, 23, 47) : new Date())

const now = document.getElementById('now') as HTMLTimeElement
export const sayTime = () =>
  (now.textContent = readTime().toLocaleString([], {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
    hour12: hourStyle() === 12,
  }))
