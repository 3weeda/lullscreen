import { drawing } from '../../shared/drawing'
import { night } from '../rooftop/sound'
import frame from './scene.json'

export const balcony = drawing({
  id: 'balcony',
  name: 'Balcony',
  frame,
  ink: '#ffc9a2',
  sound: { name: 'Night city and keys', build: night },
  parts: async () => (await import('./parts')).parts,
})
