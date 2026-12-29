import type { Scene } from './scene'

// Every sound is made on the spot from noise, so there is no recording to download or to hear
// repeat. A scene builds its own sound out of these parts.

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

/** Joins the end of a loop to its start. */
const seamless = (x: Float32Array, over: number) => {
  const n = x.length - over
  for (let i = 0; i < over; i++) {
    const k = i / over
    x[i] = x[i] * Math.sqrt(k) + x[n + i] * Math.sqrt(1 - k)
  }
  return x.slice(0, n)
}

const makeKit = (ctx: AudioContext, out: AudioNode) => {
  const running: AudioScheduledSourceNode[] = []
  const chain = (...nodes: AudioNode[]) => nodes.reduce((a, b) => (a.connect(b), b))
  /** Two sides of so many seconds, filled apart, that go round and round. */
  const loop = (seconds: number, fill: (x: Float32Array) => Float32Array) => {
    const rate = ctx.sampleRate
    const sides = [0, 1].map(() => fill(new Float32Array(Math.floor(seconds * rate))))
    const buffer = ctx.createBuffer(2, sides[0].length, rate)
    sides.forEach((s, i) => buffer.getChannelData(i).set(s))
    const src = new AudioBufferSourceNode(ctx, { buffer, loop: true })
    src.start()
    running.push(src)
    return src
  }
  const noise = (seconds: number) =>
    loop(seconds, (x) => {
      pink(x)
      return seamless(x, ctx.sampleRate)
    })
  /** Slow swells, so that it never sounds like a machine. */
  const swell = (param: AudioParam, by: number) => {
    for (const frequency of [0.037, 0.083]) {
      const lfo = new OscillatorNode(ctx, { frequency })
      chain(lfo, new GainNode(ctx, { gain: by })).connect(param)
      lfo.start()
      running.push(lfo)
    }
  }
  return { ctx, out, chain, loop, noise, swell, running }
}

export type SoundKit = Omit<ReturnType<typeof makeKit>, 'running'>

export class Sound {
  private ctx?: AudioContext
  private out?: GainNode
  private level = 0.5
  private playing?: { id: string; bus: GainNode; stop: () => void; hit?: () => void }
  on = false

  constructor(private scene: Scene) {}

  /** Lets the old scene's sound go and brings in this one's, if sound is on. */
  use(scene: Scene) {
    this.scene = scene
    if (this.on) this.build()
  }

  private build() {
    if (this.playing?.id === this.scene.id) return
    this.ctx ??= new AudioContext()
    const { ctx } = this
    if (!this.out) {
      this.out = new GainNode(ctx, { gain: 0 })
      this.out.connect(ctx.destination)
    }
    this.playing?.stop()
    const bus = new GainNode(ctx, { gain: 0 })
    bus.connect(this.out)
    bus.gain.setTargetAtTime(1, ctx.currentTime, 0.6)
    const { running, ...kit } = makeKit(ctx, bus)
    const hit = this.scene.sound.build(kit) ?? undefined
    const stop = () => {
      bus.gain.cancelScheduledValues(ctx.currentTime)
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.3)
      for (const s of running) s.stop(ctx.currentTime + 2)
      setTimeout(() => bus.disconnect(), 2500)
    }
    this.playing = { id: this.scene.id, bus, stop, hit }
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
    if (this.on) {
      this.build()
      void this.ctx?.resume()
    }
    this.glide(this.on ? 2 : 0.8)
    if (!this.on) setTimeout(() => !this.on && void this.ctx?.suspend(), 1500)
  }

  /** The scene's short sound, such as a card that falls. */
  hit() {
    if (this.on) this.playing?.hit?.()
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
