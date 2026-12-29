import { drawing } from '../../shared/drawing'
import { keys } from './sound'
import frame from './scene.json'

export const nightShift = drawing({
  id: 'night-shift',
  name: 'Night shift',
  frame,
  ink: '#f4c98c',
  sound: { name: 'Rain and keys', build: keys },
  parts: async () => (await import('./parts')).parts,
})
