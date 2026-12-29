import type { SoundKit } from '../../shared/sound'

/** Wood that snaps: short bursts, many faint and few loud, often several in a row. */
const crackle = (out: Float32Array, rate: number) => {
  const n = out.length
  const snap = (at: number, loud: number) => {
    const fall = rate * (0.0006 + 0.004 * Math.random() ** 2)
    const ring = (2 * Math.PI * (900 + 3200 * Math.random())) / rate
    for (let i = 0; i < fall * 7; i++)
      out[(at + i) % n] +=
        ((Math.random() * 2 - 1) * 0.7 + 0.5 * Math.sin(ring * i)) *
        Math.exp(-i / fall) *
        Math.min(1, i / 6) *
        loud
  }
  for (let k = 0; k < (n / rate) * 5; k++) {
    const at = Math.floor(Math.random() * n)
    const loud = 0.05 + 0.75 * Math.random() ** 6
    const more = Math.random() < 0.25 ? 2 + Math.floor(Math.random() * 6) : 1
    for (let j = 0; j < more; j++)
      snap(
        at + Math.floor(j * rate * 0.03 * (0.4 + Math.random())),
        loud * (0.4 + 0.6 * Math.random()),
      )
  }
  return out
}

/** A fire in the room, and a little wind round the house. */
export const fire = ({ ctx, out, loop, noise, chain, swell }: SoundKit) => {
  const body = new GainNode(ctx, { gain: 0.95 })
  chain(
    noise(9),
    new BiquadFilterNode(ctx, { type: 'highpass', frequency: 60 }),
    new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 420, Q: 0.3 }),
    body,
    out,
  )
  swell(body.gain, 0.16)
  chain(
    noise(7),
    new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 1900, Q: 0.4 }),
    new GainNode(ctx, { gain: 0.1 }),
    out,
  )
  for (const seconds of [19, 23])
    chain(
      loop(seconds, (x) => crackle(x, ctx.sampleRate)),
      new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 5200 }),
      new GainNode(ctx, { gain: 0.3 }),
      out,
    )
  const wind = new GainNode(ctx, { gain: 0.1 })
  chain(
    noise(13),
    new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 330, Q: 1.6 }),
    wind,
    out,
  )
  swell(wind.gain, 0.05)
}
