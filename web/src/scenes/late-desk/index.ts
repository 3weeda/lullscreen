import { drawing } from '../../shared/drawing'
import { night } from './sound'
import frame from './scene.json'

export const lateDesk = drawing({
  id: 'late-desk',
  name: 'Late desk',
  frame,
  ink: '#ffe2ae',
  sound: { name: 'Night', build: night },
  parts: async () => (await import('./parts')).parts,
})
