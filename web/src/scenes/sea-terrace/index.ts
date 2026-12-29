import { drawing } from '../../shared/drawing'
import { waves } from './sound'
import frame from './scene.json'

export const seaTerrace = drawing({
  id: 'sea-terrace',
  name: 'Sea terrace',
  frame,
  ink: '#ffe6b8',
  sound: { name: 'Waves', build: waves },
  parts: async () => (await import('./parts')).parts,
})
