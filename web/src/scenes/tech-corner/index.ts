import { drawing } from '../../shared/drawing'
import { machines } from './sound'
import frame from './scene.json'

export const techCorner = drawing({
  id: 'tech-corner',
  name: 'Tech corner',
  frame,
  ink: '#ffcf96',
  sound: { name: 'Machines and keys', build: machines },
  parts: async () => (await import('./parts')).parts,
})
