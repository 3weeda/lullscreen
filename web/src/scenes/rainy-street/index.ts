import { drawing } from '../../shared/drawing'
import { keys } from '../night-shift/sound'
import frame from './scene.json'

export const rainyStreet = drawing({
  id: 'rainy-street',
  name: 'Rainy street',
  frame,
  ink: '#ffcf94',
  sound: { name: 'Rain and keys', build: keys },
  parts: async () => (await import('./parts')).parts,
})
