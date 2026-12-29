import { drawing } from '../../shared/drawing'
import { kitchen } from './sound'
import frame from './scene.json'

export const breakfast = drawing({
  id: 'breakfast',
  name: 'Breakfast',
  frame,
  ink: '#fff0cf',
  sound: { name: 'Kitchen', build: kitchen },
  parts: async () => (await import('./parts')).parts,
})
