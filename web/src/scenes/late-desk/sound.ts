import type { SoundKit } from '../../shared/sound'

/** Crickets: short trills on one note each, with long pauses, some near and some far. */
const crickets = (out: Float32Array, rate: number) => {
  const n = out.length
  for (const { pitch, every, loud } of [
    { pitch: 4100, every: 2.6, loud: 0.5 },
    { pitch: 4650, every: 3.9, loud: 0.25 },
    { pitch: 3750, every: 5.3, loud: 0.16 },
  ])
    for (let t = Math.random() * every; t < n / rate; t += every * (0.7 + 0.6 * Math.random())) {
      const beats = 3 + Math.floor(Math.random() * 5)
      for (let b = 0; b < beats; b++) {
        const at = Math.floor((t + b * 0.062) * rate)
        const long = Math.floor(rate * 0.04)
        for (let i = 0; i < long; i++)
          out[(at + i) % n] +=
            Math.sin((2 * Math.PI * pitch * i) / rate) * Math.sin((Math.PI * i) / long) ** 2 * loud
      }
    }
  return out
}

/** A sleeping town through an open window: air, crickets, and far traffic. */
export const night = ({ ctx, out, loop, noise, chain, swell }: SoundKit) => {
  const air = new GainNode(ctx, { gain: 0.5 })
  chain(noise(13), new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 240 }), air, out)
  swell(air.gain, 0.12)
  const wind = new GainNode(ctx, { gain: 0.09 })
  chain(
    noise(11),
    new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 900, Q: 0.5 }),
    wind,
    out,
  )
  swell(wind.gain, 0.04)
  chain(
    loop(37, (x) => crickets(x, ctx.sampleRate)),
    new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 5200 }),
    new GainNode(ctx, { gain: 0.07 }),
    out,
  )
}
