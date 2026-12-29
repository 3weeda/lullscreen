import { drawing } from '../../shared/drawing'
import { birds } from './sound'
import frame from './scene.json'

export const morningKitchen = drawing({
  id: 'morning-kitchen',
  name: 'Morning kitchen',
  frame,
  ink: '#fff0cf',
  sound: { name: 'Birds', build: birds },
  parts: async () => (await import('./parts')).parts,
})
