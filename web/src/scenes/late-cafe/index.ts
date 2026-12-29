import { drawing } from '../../shared/drawing'
import { cafe } from './sound'
import frame from './scene.json'

export const lateCafe = drawing({
  id: 'late-cafe',
  name: 'Late café',
  frame,
  ink: '#ffc685',
  sound: { name: 'Rainy café', build: cafe },
  parts: async () => (await import('./parts')).parts,
})
