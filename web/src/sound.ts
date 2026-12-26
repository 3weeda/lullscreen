// Rain made on the spot from noise, so there is no recording to download or to hear repeat.

const pink = (out: Float32Array) => {
  let [a, b, c] = [0, 0, 0]
  for (let i = 0; i < out.length; i++) {
    const w = Math.random() * 2 - 1
    a = 0.99765 * a + w * 0.099046
    b = 0.963 * b + w * 0.2965164
    c = 0.57 * c + w * 1.0526913
    out[i] = (a + b + c + w * 0.1848) * 0.11
  }
}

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
}

/** Joins the end of a loop to its start. */
const seamless = (x: Float32Array, over: number) => {
  const n = x.length - over
  for (let i = 0; i < over; i++) {
    const k = i / over
    x[i] = x[i] * Math.sqrt(k) + x[n + i] * Math.sqrt(1 - k)
  }
  return x.slice(0, n)
}

export class RainSound {
  private ctx?: AudioContext
  private out?: GainNode
  private level = 0.5
  on = false

  private build() {
    const ctx = new AudioContext()
    const rate = ctx.sampleRate
    this.out = new GainNode(ctx, { gain: 0 })
    this.out.connect(ctx.destination)

    const loop = (seconds: number, fill: (x: Float32Array) => Float32Array) => {
      const sides = [0, 1].map(() => fill(new Float32Array(Math.floor(seconds * rate))))
      const buffer = ctx.createBuffer(2, sides[0].length, rate)
      sides.forEach((s, i) => buffer.getChannelData(i).set(s))
      const src = new AudioBufferSourceNode(ctx, { buffer, loop: true })
      src.start()
      return src
    }
    const chain = (...nodes: AudioNode[]) => nodes.reduce((a, b) => (a.connect(b), b))
    const noise = (seconds: number) =>
      loop(seconds, (x) => {
        pink(x)
        return seamless(x, rate)
      })

    // the shower over the city, heard through the glass
    const bed = new GainNode(ctx, { gain: 0.85 })
    chain(
      noise(11),
      new BiquadFilterNode(ctx, { type: 'highpass', frequency: 130 }),
      new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 1500, Q: 0.3 }),
      bed,
      this.out,
    )
    // the finer hiss on the pane
    chain(
      noise(7),
      new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 4200, Q: 0.45 }),
      new GainNode(ctx, { gain: 0.34 }),
      this.out,
    )
    // taps on the glass and on the sill outside
    const taps = (seconds: number, perSecond: number, lo: number, hi: number, gain: number) =>
      chain(
        loop(seconds, (x) => {
          drops(x, rate, perSecond, lo, hi)
          return x
        }),
        new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 4800 }),
        new GainNode(ctx, { gain }),
        this.out!,
      )
    taps(13, 46, 1300, 5200, 0.17)
    taps(17, 7, 380, 1100, 0.2)
    // slow swells, so that it never sounds like a machine
    for (const f of [0.037, 0.083]) {
      const lfo = new OscillatorNode(ctx, { frequency: f })
      chain(lfo, new GainNode(ctx, { gain: 0.1 })).connect(bed.gain)
      lfo.start()
    }
    this.ctx = ctx
  }

  private glide(seconds: number) {
    if (!this.ctx || !this.out) return
    const { gain } = this.out
    const now = this.ctx.currentTime
    gain.cancelScheduledValues(now)
    // the ear hears loudness roughly by the square
    gain.setTargetAtTime(this.on ? this.level ** 2 * 1.6 : 0, now, seconds / 3)
  }

  /** Browsers only allow this from a click or a key. */
  toggle() {
    this.on = !this.on
    if (this.on && !this.ctx) this.build()
    if (this.on) void this.ctx?.resume()
    this.glide(this.on ? 2 : 0.8)
    if (!this.on) setTimeout(() => !this.on && void this.ctx?.suspend(), 1500)
  }

  set volume(v: number) {
    this.level = v
    this.glide(0.15)
  }

  /** For checking the sound without ears: how loud it is now, 0 to 1. */
  async measure() {
    if (!this.ctx || !this.out) return 0
    const a = new AnalyserNode(this.ctx, { fftSize: 32768 })
    this.out.connect(a)
    await new Promise((r) => setTimeout(r, 900))
    const x = new Float32Array(a.fftSize)
    a.getFloatTimeDomainData(x)
    this.out.disconnect(a)
    return {
      rms: Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length),
      peak: x.reduce((s, v) => Math.max(s, Math.abs(v)), 0),
    }
  }
}
