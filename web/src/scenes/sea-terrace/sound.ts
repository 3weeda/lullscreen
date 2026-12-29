import type { SoundKit } from '../../shared/sound'

/** Waves that come in, break and draw back: how loud the water is through the loop. */
const surf = (x: Float32Array, rate: number, every: number) => {
  const n = x.length
  const count = Math.max(1, Math.round(n / rate / every))
  const gain = new Float32Array(n).fill(0.1)
  for (let k = 0; k < count; k++) {
    const top = ((k + 0.5 + (Math.random() - 0.5) * 0.35) / count) * n
    const loud = 0.55 + 0.45 * Math.random()
    const [rise, fall] = [rate * (1.3 + Math.random()), rate * (2.2 + 1.4 * Math.random())]
    for (let i = -Math.floor(rise * 3); i < fall * 4; i++)
      gain[(Math.floor(top) + i + n) % n] += loud * Math.exp(-((i / (i < 0 ? rise : fall)) ** 2))
  }
  for (let i = 0; i < n; i++) x[i] *= gain[i]
  return x
}

export const waves = ({ ctx, out, loop, noise, chain, swell }: SoundKit) => {
  const rough = (x: Float32Array) => {
    let low = 0
    for (let i = 0; i < x.length; i++) x[i] = low = low * 0.86 + (Math.random() * 2 - 1) * 0.3
    return x
  }
  // two shores with their own rhythm, so that the pattern never comes back
  for (const [seconds, every, frequency, gain] of [
    [41, 8.2, 1100, 0.5],
    [53, 10.6, 520, 0.8],
  ])
    chain(
      loop(seconds, (x) => surf(rough(x), ctx.sampleRate, every)),
      new BiquadFilterNode(ctx, { type: 'highpass', frequency: 90 }),
      new BiquadFilterNode(ctx, { type: 'lowpass', frequency, Q: 0.2 }),
      new GainNode(ctx, { gain }),
      out,
    )
  // the open sea behind them
  const far = new GainNode(ctx, { gain: 0.45 })
  chain(noise(11), new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 260 }), far, out)
  swell(far.gain, 0.1)
}
