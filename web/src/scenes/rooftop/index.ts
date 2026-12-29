import { drawing } from '../../shared/drawing'
import { night } from './sound'
import frame from './scene.json'

export const rooftop = drawing({
  id: 'rooftop',
  name: 'Rooftop',
  frame,
  ink: '#ffc9b8',
  sound: { name: 'Night city and keys', build: night },
  parts: async () => (await import('./parts')).parts,
})
