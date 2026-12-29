import { drawing } from '../../shared/drawing'
import { train } from '../../shared/train'
import frame from './scene.json'

export const countryTrain = drawing({
  id: 'country-train',
  name: 'Country train',
  frame,
  ink: '#fff0cf',
  sound: { name: 'Train', build: train },
  parts: async () => (await import('./parts')).parts,
})
