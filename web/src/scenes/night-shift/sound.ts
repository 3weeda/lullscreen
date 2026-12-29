import type { SoundKit } from '../../shared/sound'
import { rain } from '../rainy-night/sound'

/** Soft keys in short runs, with pauses to think. */
const typing = (out: Float32Array, rate: number) => {
  const n = out.length
  for (let t = 0.5; t < n / rate; t += 1.2 + 3.5 * Math.random())
    for (let k = 4 + Math.floor(Math.random() * 22); k > 0; k--, t += 0.09 + 0.14 * Math.random()) {
      const loud = 0.25 + 0.35 * Math.random()
      const deep = 190 + 130 * Math.random()
      // the key goes down with a soft knock, and comes up quieter
      for (const [late, much] of [
        [0, 1],
        [0.055, 0.35],
      ]) {
        const at = Math.floor((t + late) * rate)
        for (let i = 0; i < rate * 0.03; i++) {
          const s = i / rate
          out[(at + i) % n] +=
            loud *
            much *
            ((Math.random() * 2 - 1) * 0.5 * Math.exp(-s / 0.0022) +
              Math.sin(2 * Math.PI * deep * s) * Math.exp(-s / 0.008))
        }
      }
    }
  return out
}

/** Somebody who types nearby. */
export const typist = ({ ctx, out, loop, chain }: SoundKit, gain = 0.16) =>
  chain(
    loop(47, (x) => typing(x, ctx.sampleRate)),
    new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 2600 }),
    new GainNode(ctx, { gain }),
    out,
  )

/** Rain on the window and somebody who types. */
export const keys = (kit: SoundKit) => {
  const window = new GainNode(kit.ctx, { gain: 0.75 })
  window.connect(kit.out)
  rain({ ...kit, out: window })
  typist(kit)
}
