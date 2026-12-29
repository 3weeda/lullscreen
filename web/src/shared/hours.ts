const localHours = () =>
  new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12 ? 12 : 24

const KEY = 'lull-hours'
let hours = Number(localStorage.getItem(KEY)) || localHours()

/** 12 or 24. */
export const hourStyle = () => hours
export const switchHours = () => {
  hours = hours === 12 ? 24 : 12
  localStorage.setItem(KEY, String(hours))
}

/** The four figures of the time; a space is an empty place. */
export const figures = (d: Date) => {
  const h = hours === 12 ? d.getHours() % 12 || 12 : d.getHours()
  return String(h).padStart(2, hours === 12 ? ' ' : '0') + String(d.getMinutes()).padStart(2, '0')
}

const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']
const MONTHS = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')

/** The date in short words, and AM or PM in the 12 hour style. */
export const words = (d: Date) => ({
  day: DAYS[d.getDay()],
  date: String(d.getDate()),
  month: MONTHS[d.getMonth()],
  half: hours === 12 ? (d.getHours() < 12 ? 'AM' : 'PM') : '',
})
