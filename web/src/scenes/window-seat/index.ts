import { drawing } from '../../shared/drawing'
import { train } from '../../shared/train'
import frame from './scene.json'

export const windowSeat = drawing({
  id: 'window-seat',
  name: 'Window seat',
  frame,
  ink: '#ffdca4',
  sound: { name: 'Train', build: train },
  parts: async () => (await import('./parts')).parts,
})
