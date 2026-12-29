import { drawing } from '../../shared/drawing'
import { fire } from './sound'
import frame from './scene.json'

export const snowCabin = drawing({
  id: 'snow-cabin',
  name: 'Snow cabin',
  frame,
  ink: '#ffe2ae',
  sound: { name: 'Fire', build: fire },
  parts: async () => (await import('./parts')).parts,
})
