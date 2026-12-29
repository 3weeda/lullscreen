import type { SoundKit } from '../../shared/sound'
import { typist } from '../night-shift/sound'

/** A city at night from above: far traffic, a little wind, and somebody who types. */
export const night = (kit: SoundKit) => {
  const { ctx, out, noise, chain, swell } = kit
  const streets = new GainNode(ctx, { gain: 0.8 })
  chain(noise(13), new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 210 }), streets, out)
  swell(streets.gain, 0.2)
  const wind = new GainNode(ctx, { gain: 0.16 })
  chain(
    noise(11),
    new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 700, Q: 0.5 }),
    wind,
    out,
  )
  swell(wind.gain, 0.07)
  typist(kit, 0.13)
}
