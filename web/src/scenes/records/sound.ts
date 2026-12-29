import type { SoundKit } from '../../shared/sound'

const TURN = 1.8 // seconds in which a record goes round once

/** The needle in the last groove: dust that ticks at random, and a scratch that comes back each turn. */
const needle = (out: Float32Array, rate: number) => {
  const n = out.length
  const tick = (at: number, loud: number) => {
    const fall = rate * (0.0004 + 0.0012 * Math.random())
    for (let i = 0; i < fall * 6; i++)
      out[(at + i) % n] += (Math.random() * 2 - 1) * Math.exp(-i / fall) * loud
  }
  for (let k = 0; k < (n / rate) * 14; k++)
    tick(Math.floor(Math.random() * n), 0.04 + 0.5 * Math.random() ** 6)
  for (let t = 0.4; t < n / rate; t += TURN) {
    tick(Math.floor(t * rate), 0.2 + 0.1 * Math.random())
    tick(Math.floor((t + 0.07) * rate), 0.12)
  }
  return out
}

/** A record that plays its own silence: warm hiss, soft ticks, and the hum of the motor. */
export const record = ({ ctx, out, loop, noise, chain, swell }: SoundKit) => {
  const hiss = new GainNode(ctx, { gain: 0.2 })
  chain(
    noise(11),
    new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 2600, Q: 0.3 }),
    hiss,
    out,
  )
  swell(hiss.gain, 0.03)
  const room = new GainNode(ctx, { gain: 0.55 })
  chain(noise(13), new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 170 }), room, out)
  swell(room.gain, 0.1)
  chain(
    loop(TURN * 16, (x) => needle(x, ctx.sampleRate)),
    new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 4200 }),
    new GainNode(ctx, { gain: 0.34 }),
    out,
  )
}
