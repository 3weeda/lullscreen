import { drawing } from '../../shared/drawing'
import { record } from './sound'
import frame from './scene.json'

export const records = drawing({
  id: 'records',
  name: 'Records',
  frame,
  ink: '#ffdfae',
  sound: { name: 'Record', build: record },
  parts: async () => (await import('./parts')).parts,
})
