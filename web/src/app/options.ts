import { SCENES } from '../scenes'

// What the viewer chose. The address can set it too, for a browser source in OBS:
// /night-train/ or ?scene=night-train picks the scene, ?film hides every control, ?clock=off takes the clock away.

const [CLOCK, SCENE] = ['lull-clock', 'lull-scene']
const asked = new URLSearchParams(location.search)
const find = (id: string | null) => SCENES.find((s) => s.id === id)

export const options = {
  scene:
    find(asked.get('scene')) ??
    find(location.pathname.split('/').filter(Boolean).pop() ?? null) ??
    find(localStorage.getItem(SCENE)) ??
    SCENES[0],
  /** Filming: no controls, no pointer, and nothing follows the mouse. */
  film: asked.has('film'),
  /** Whether the clock is there. */
  clock: asked.has('clock') ? asked.get('clock') !== 'off' : localStorage.getItem(CLOCK) !== 'off',
}

export const flipClock = () => {
  options.clock = !options.clock
  localStorage.setItem(CLOCK, options.clock ? 'on' : 'off')
}

export const keepScene = (id: string) => {
  options.scene = find(id) ?? options.scene
  localStorage.setItem(SCENE, options.scene.id)
}
