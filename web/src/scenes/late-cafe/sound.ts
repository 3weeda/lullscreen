import type { SoundKit } from '../../shared/sound'
import { rain } from '../rainy-night/sound'

/** A cup that meets its saucer now and then. */
const cups = (out: Float32Array, rate: number) => {
  const n = out.length
  for (let t = 3; t < n / rate - 2; t += 6 + 11 * Math.random()) {
    const pitch = 1700 + 900 * Math.random()
    const loud = 0.12 + 0.25 * Math.random()
    for (const [high, much] of [
      [1, 1],
      [2.32, 0.4],
      [4.1, 0.15],
    ])
      for (let i = 0; i < rate * 0.4; i++)
        out[Math.floor(t * rate) + i] +=
          Math.sin((2 * Math.PI * pitch * high * i) / rate) *
          Math.exp((-i / rate) * 14 * high) *
          Math.min(1, i / 20) *
          much *
          loud
  }
  return out
}

/** A café that is nearly empty: rain outside, a warm room, a cup now and then. */
export const cafe = (kit: SoundKit) => {
  const { ctx, out, loop, noise, chain, swell } = kit
  const window = new GainNode(ctx, { gain: 0.55 })
  window.connect(out)
  rain({ ...kit, out: window })
  const room = new GainNode(ctx, { gain: 0.5 })
  chain(noise(13), new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 190 }), room, out)
  swell(room.gain, 0.1)
  chain(
    loop(53, (x) => cups(x, ctx.sampleRate)),
    new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 4200 }),
    new GainNode(ctx, { gain: 0.09 }),
    out,
  )
}
