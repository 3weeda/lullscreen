import type { SoundKit } from '../../shared/sound'

/** Single drops: a very short ring each, most faint, a few close. They wrap round the end. */
const drops = (out: Float32Array, rate: number, perSecond: number, lo: number, hi: number) => {
  const n = out.length
  for (let k = 0; k < (n / rate) * perSecond; k++) {
    const at = Math.floor(Math.random() * n)
    const f = (lo * (hi / lo) ** Math.random() * 2 * Math.PI) / rate
    const loud = 0.04 + 0.5 * Math.random() ** 7
    const fall = rate * (0.0015 + 0.006 * Math.random())
    const long = Math.floor(fall * 6)
    for (let i = 0; i < long; i++)
      out[(at + i) % n] +=
        Math.sin(f * i * (1 + (i / long) * 0.25)) * Math.exp(-i / fall) * Math.min(1, i / 12) * loud
  }
  return out
}

export const rain = ({ ctx, out, loop, noise, chain, swell }: SoundKit) => {
  // the shower over the city, heard through the glass
  const bed = new GainNode(ctx, { gain: 0.85 })
  chain(
    noise(11),
    new BiquadFilterNode(ctx, { type: 'highpass', frequency: 130 }),
    new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 1500, Q: 0.3 }),
    bed,
    out,
  )
  // the finer hiss on the pane
  chain(
    noise(7),
    new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 4200, Q: 0.45 }),
    new GainNode(ctx, { gain: 0.34 }),
    out,
  )
  // taps on the glass and on the sill outside
  const taps = (seconds: number, perSecond: number, lo: number, hi: number, gain: number) =>
    chain(
      loop(seconds, (x) => drops(x, ctx.sampleRate, perSecond, lo, hi)),
      new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 4800 }),
      new GainNode(ctx, { gain }),
      out,
    )
  taps(13, 46, 1300, 5200, 0.17)
  taps(17, 7, 380, 1100, 0.2)
  swell(bed.gain, 0.1)
}
