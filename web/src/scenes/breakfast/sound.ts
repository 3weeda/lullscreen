import type { SoundKit } from '../../shared/sound'
import { birds } from '../morning-kitchen/sound'

/** Small bubbles of fat that burst in the pan. */
const spits = (out: Float32Array, rate: number) => {
  const n = out.length
  for (let k = 0; k < (n / rate) * 60; k++) {
    const at = Math.floor(Math.random() * n)
    const fall = rate * (0.0005 + 0.002 * Math.random() ** 2)
    const loud = 0.03 + 0.4 * Math.random() ** 6
    for (let i = 0; i < fall * 6; i++)
      out[(at + i) % n] += (Math.random() * 2 - 1) * Math.exp(-i / fall) * loud
  }
  return out
}

/** Something fries gently in a pan, with the garden behind it. */
export const kitchen = (kit: SoundKit) => {
  const { ctx, out, loop, noise, chain, swell } = kit
  const pan = new GainNode(ctx, { gain: 0.3 })
  chain(
    noise(9),
    new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 4600, Q: 0.35 }),
    pan,
    out,
  )
  swell(pan.gain, 0.1)
  chain(
    loop(19, (x) => spits(x, ctx.sampleRate)),
    new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 3200, Q: 0.4 }),
    new GainNode(ctx, { gain: 0.65 }),
    out,
  )
  const garden = new GainNode(ctx, { gain: 0.8 })
  garden.connect(out)
  birds({ ...kit, out: garden })
}
