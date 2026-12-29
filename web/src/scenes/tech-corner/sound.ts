import type { SoundKit } from '../../shared/sound'
import { typist } from '../night-shift/sound'

/** The fans of a small rack of servers, and somebody who types. */
export const machines = (kit: SoundKit) => {
  const { ctx, out, noise, chain, swell } = kit
  const fans = new GainNode(ctx, { gain: 0.62 })
  chain(noise(13), new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 320 }), fans, out)
  swell(fans.gain, 0.05)
  const air = new GainNode(ctx, { gain: 0.15 })
  chain(
    noise(11),
    new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 1100, Q: 0.6 }),
    air,
    out,
  )
  swell(air.gain, 0.03)
  typist(kit, 0.17)
}
