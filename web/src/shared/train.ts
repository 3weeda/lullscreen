import type { SoundKit } from './sound'

const JOINT = 2.5 // seconds from one rail joint to the next

/** The wheels over the rail joints: two pairs a joint, never twice the same. */
const wheels = (out: Float32Array, rate: number) => {
  const joints = Math.round(out.length / rate / JOINT)
  for (let j = 0; j < joints; j++)
    for (const [when, loud] of [
      [0.1, 0.8],
      [0.31, 1],
      [1.22, 0.5],
      [1.43, 0.62],
    ]) {
      const at = Math.floor((j * JOINT + when + (Math.random() - 0.5) * 0.012) * rate)
      const much = loud * (0.8 + 0.4 * Math.random())
      const low = (2 * Math.PI * (72 + 14 * Math.random())) / rate
      let dull = 0
      for (let i = 0; i < rate * 0.22 && at + i < out.length; i++) {
        const t = i / rate
        dull += (Math.random() * 2 - 1 - dull) * 0.12
        const knock = Math.sin(low * i) * Math.exp(-t / 0.045) + dull * 1.3 * Math.exp(-t / 0.02)
        out[at + i] += knock * Math.min(1, i / 40) * much
      }
    }
  return out
}

export const train = ({ ctx, out, loop, noise, chain, swell }: SoundKit) => {
  // the car rolling, felt more than heard
  const roll = new GainNode(ctx, { gain: 1.5 })
  chain(
    noise(11),
    new BiquadFilterNode(ctx, { type: 'highpass', frequency: 42 }),
    new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 210, Q: 0.4 }),
    roll,
    out,
  )
  swell(roll.gain, 0.2)
  // the wind along the windows
  const wind = new GainNode(ctx, { gain: 0.26 })
  chain(
    noise(13),
    new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 620, Q: 0.4 }),
    wind,
    out,
  )
  swell(wind.gain, 0.06)
  chain(
    loop(JOINT * 9, (x) => wheels(x, ctx.sampleRate)),
    new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 900 }),
    new GainNode(ctx, { gain: 0.3 }),
    out,
  )

  // a card that lands: a dry tick
  const tick = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.05), ctx.sampleRate)
  const x = tick.getChannelData(0)
  for (let i = 0; i < x.length; i++) {
    const t = i / ctx.sampleRate
    x[i] =
      (Math.random() * 2 - 1) * Math.exp(-t / 0.004) +
      0.5 * Math.sin(2 * Math.PI * 940 * t) * Math.exp(-t / 0.007)
  }
  return () => {
    const s = new AudioBufferSourceNode(ctx, {
      buffer: tick,
      playbackRate: 0.9 + 0.2 * Math.random(),
    })
    chain(
      s,
      new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 2300, Q: 0.6 }),
      new GainNode(ctx, { gain: 0.3 }),
      out,
    )
    s.start()
  }
}
