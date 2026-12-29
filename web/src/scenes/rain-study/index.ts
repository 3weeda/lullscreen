import { drawing } from '../../shared/drawing'
import { rain } from '../rainy-night/sound'
import frame from './scene.json'

export const rainStudy = drawing({
  id: 'rain-study',
  name: 'Rain study',
  frame,
  ink: '#ffe2ae',
  sound: { name: 'Rain', build: rain },
  parts: async () => (await import('./parts')).parts,
})
