// What the viewer chose. The address can set it too, for a browser source in OBS:
// ?film hides every control, ?clock=off takes the clock away.

const KEY = 'cozy-clock'
const asked = new URLSearchParams(location.search)

export const options = {
  /** Filming: no controls, no pointer, and nothing follows the mouse. */
  film: asked.has('film'),
  /** Whether the clock stands on the desk. */
  clock: asked.has('clock') ? asked.get('clock') !== 'off' : localStorage.getItem(KEY) !== 'off',
}

export const flipClock = () => {
  options.clock = !options.clock
  localStorage.setItem(KEY, options.clock ? 'on' : 'off')
}
