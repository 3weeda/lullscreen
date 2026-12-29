import { drawing } from '../../shared/drawing'
import { night } from '../late-desk/sound'
import frame from './scene.json'

export const foggyPark = drawing({
  id: 'foggy-park',
  name: 'Foggy park',
  frame,
  ink: '#ffd99c',
  sound: { name: 'Crickets', build: night },
  parts: async () => (await import('./parts')).parts,
})
