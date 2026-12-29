import type { SoundKit } from '../../shared/sound'

/** A few birds, each with its own short song that it varies and leaves long pauses between. */
const songs = (out: Float32Array, rate: number) => {
  const n = out.length
  const birds = [
    { base: 3100, notes: 4, long: 0.09, gap: 0.05, bend: 1.35, loud: 0.5, often: 7 },
    { base: 4300, notes: 7, long: 0.045, gap: 0.035, bend: 0.8, loud: 0.3, often: 9 },
    { base: 2300, notes: 2, long: 0.17, gap: 0.09, bend: 0.84, loud: 0.42, often: 12 },
  ]
  for (const b of birds)
    for (let t = Math.random() * b.often; t < n / rate; t += b.often * (0.5 + Math.random())) {
      const far = 0.35 + 0.65 * Math.random()
      const notes = Math.max(1, b.notes + Math.floor(Math.random() * 3) - 1)
      let at = Math.floor(t * rate)
      for (let k = 0; k < notes; k++) {
        const f = b.base * (0.92 + 0.16 * Math.random()) * (k % 2 ? 1.12 : 1)
        const long = Math.floor(b.long * (0.8 + 0.5 * Math.random()) * rate)
        let phase = 0
        for (let i = 0; i < long; i++) {
          const u = i / long
          phase +=
            (2 * Math.PI * f * b.bend ** (u - 0.5) * (1 + 0.012 * Math.sin(i * 0.004))) / rate
          out[(at + i) % n] +=
            (Math.sin(phase) + 0.12 * Math.sin(2 * phase)) *
            Math.sin(Math.PI * u) ** 1.5 *
            b.loud *
            far
        }
        at += long + Math.floor(b.gap * (0.7 + 0.6 * Math.random()) * rate)
      }
    }
  return out
}

/** A garden heard through an open window: birds, and wind in the leaves. */
export const birds = ({ ctx, out, loop, noise, chain, swell }: SoundKit) => {
  const leaves = new GainNode(ctx, { gain: 0.34 })
  chain(
    noise(11),
    new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 2400, Q: 0.3 }),
    leaves,
    out,
  )
  swell(leaves.gain, 0.12)
  chain(
    noise(13),
    new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 300 }),
    new GainNode(ctx, { gain: 0.4 }),
    out,
  )
  const near = new GainNode(ctx, { gain: 0.13 })
  const song = loop(47, (x) => songs(x, ctx.sampleRate))
  chain(song, new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 6500 }), near, out)
  // the same song comes back from the houses, late and dull
  chain(
    song,
    new DelayNode(ctx, { delayTime: 0.17, maxDelayTime: 0.5 }),
    new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 2600 }),
    new GainNode(ctx, { gain: 0.045 }),
    out,
  )
}
