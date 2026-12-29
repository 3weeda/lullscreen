import * as THREE from 'three'
import { PREMULTIPLIED } from '../../shared/layers'
import { NOISE } from '../../shared/noise'
import { city as CITY, glass as GLASS } from './scene.json'

// The pane, in metres: x runs from the middle, z up from the bottom rail.
const [W, H] = [1.6, 0.72]
const FADE = 26 // seconds until a wiped trail has misted over again
const [RUNNERS, BEADS, STAMPS] = [22, 700, 1024]

const rand = (a: number, b: number) => a + (b - a) * Math.random()

const CITY_AT = /* glsl */ `
uniform sampler2D city;
// what lies behind a point of the glass
vec2 behind(vec3 p) {
  vec3 q = cameraPosition + (p - cameraPosition) * (${CITY.y.toFixed(3)} - cameraPosition.y) / (p.y - cameraPosition.y);
  return vec2(q.x / ${CITY.w.toFixed(3)} + .5, (q.z - ${CITY.z.toFixed(3)}) / ${CITY.h.toFixed(3)});
}`

const DROP = /* glsl */ `
varying vec2 at; varying vec3 world; varying float seed;
${CITY_AT}
void main() {
  float a = atan(at.y, at.x);
  float r = length(at) / (1. + .10 * sin(2. * a + seed * 40.) + .06 * sin(3. * a + seed * 90.)) * 1.17;
  float edge = max(fwidth(r) * 1.7, .16);
  float cover = 1. - smoothstep(1. - edge, 1., r);
  if (cover <= 0.) discard;
  // a drop is a small lens: it shows the street upside down
  vec2 uv = behind(world) - at * vec2(.10, .34);
  vec3 c = textureLod(city, uv, 4.).rgb;
  float rim = pow(min(r, 1.), 4.);
  c = c * (1. - .5 * rim) + vec3(.035, .06, .09);
  float height = world.z - ${GLASS.z.toFixed(3)};
  float sky = smoothstep(-.25, .75, -at.y * 1.1 + (height - .17) * 9.) * (1. - .45 * rim);
  c = mix(c, vec3(.64, .76, .92), sky * smoothstep(-.03, .2, height) * .92);
  c += vec3(.30, .20, .13) * smoothstep(.5, 0., length(at - vec2(-.1, -.5))) * (1. - smoothstep(.0, .2, height));
  gl_FragColor = vec4(c, 1.) * cover;
}`

const quads = (count: number) => {
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
  )
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.instanceCount = count
  return g
}

export class Rain {
  readonly meshes: THREE.Mesh[]
  private wiped = new THREE.WebGLRenderTarget(1024, 460, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    depthBuffer: false,
  })
  private camera = new THREE.Camera()
  private fade = new THREE.Scene()
  private stampScene = new THREE.Scene()
  private fadeBy = { value: 0 }
  private stamps = new THREE.InstancedBufferAttribute(new Float32Array(STAMPS * 4), 4)
  private stampMesh: THREE.Mesh<THREE.InstancedBufferGeometry>
  private stampCount = 0
  private moving = new THREE.InstancedBufferAttribute(new Float32Array((RUNNERS + BEADS) * 4), 4)
  private runners = Array.from({ length: RUNNERS }, () => this.spawn(true))
  private beads = Array.from({ length: BEADS }, () => ({
    x: 0,
    z: -1,
    r: 0,
    tall: 1,
    age: 1e9,
    life: 1,
  }))
  private nextBead = 0
  private sinceFade = 0

  constructor(
    private renderer: THREE.WebGLRenderer,
    city: THREE.Texture,
    time: THREE.IUniform<number>,
  ) {
    const wiped = { value: this.wiped.texture }
    const shared = { city: { value: city }, wiped, time }

    // the pane: the street through a little mist
    const pane = new THREE.PlaneGeometry(W, H).rotateX(Math.PI / 2)
    pane.translate(0, GLASS.y, GLASS.z + H / 2)
    const glass = new THREE.Mesh(
      pane,
      new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: shared,
        vertexShader: /* glsl */ `
          varying vec2 at; varying vec3 world;
          void main() { at = uv; world = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D wiped;
          varying vec2 at; varying vec3 world;
          ${CITY_AT}
          ${NOISE}
          void main() {
            float low = clamp(1. - at.y * ${H} / .6, 0., 1.);
            float mist = .30 + .26 * pow(low, 1.6) + .05 * noise(at * vec2(9., 4.));
            mist *= 1. - .8 * texture2D(wiped, at).r;
            vec3 c = mix(texture2D(city, behind(world), 1.).rgb, vec3(.16, .285, .44), mist);
            // half a step of noise keeps the dark sky free of bands
            c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
            gl_FragColor = vec4(c, 1.);
          }`,
      }),
    )
    glass.renderOrder = 0

    // resting drops: each lives a minute or more, then forms again elsewhere
    const kinds = [
      [1000, 0.0015, 0.0033],
      [6500, 0.0008, 0.0016],
      [13000, 0.0004, 0.0008],
    ]
    const n = kinds.reduce((s, k) => s + k[0], 0)
    const born = new Float32Array(n * 4)
    const size = new Float32Array(n)
    let i = 0
    for (const [count, lo, hi] of kinds)
      for (let k = 0; k < count; k++, i++) {
        born.set([Math.random(), Math.random(), Math.random(), rand(70, 220)], i * 4)
        size[i] = lo + (hi - lo) * Math.random() ** 2
      }
    const still = quads(n)
    still.setAttribute('born', new THREE.InstancedBufferAttribute(born, 4))
    still.setAttribute('size', new THREE.InstancedBufferAttribute(size, 1))
    const place = `world = vec3(c.x + position.x * s.x, ${(GLASS.y - 0.001).toFixed(4)}, ${GLASS.z.toFixed(3)} + c.y + position.y * s.y);
      gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);`
    const resting = new THREE.Mesh(
      still,
      new THREE.ShaderMaterial({
        ...PREMULTIPLIED,
        uniforms: shared,
        vertexShader: /* glsl */ `
          attribute vec4 born; attribute float size;
          uniform float time; uniform sampler2D wiped;
          varying vec2 at; varying vec3 world; varying float seed;
          void main() {
            float turn = time / born.w + born.z, age = fract(turn);
            vec2 spot = fract(born.xy + floor(turn) * vec2(.7548777, .5698403));
            vec2 c = vec2((spot.x - .5) * ${W}, spot.y * ${H});
            float big = smoothstep(0., .05, age) * (1. - smoothstep(.9, 1., age));
            big *= 1. - smoothstep(.35, .7, textureLod(wiped, spot, 0.).r);
            vec2 s = size * big * vec2(1., 1.05 + .2 * born.x) * 1.17;
            at = position.xy; seed = born.y;
            ${place}
          }`,
        fragmentShader: DROP,
      }),
    )
    resting.renderOrder = 1

    const run = quads(RUNNERS + BEADS)
    this.moving.setUsage(THREE.DynamicDrawUsage)
    run.setAttribute('drop', this.moving)
    const running = new THREE.Mesh(
      run,
      new THREE.ShaderMaterial({
        ...PREMULTIPLIED,
        uniforms: shared,
        vertexShader: /* glsl */ `
          attribute vec4 drop;
          varying vec2 at; varying vec3 world; varying float seed;
          void main() {
            vec2 c = drop.xy, s = drop.zw * 1.17;
            at = position.xy; seed = fract(float(gl_InstanceID) * .618);
            ${place}
          }`,
        fragmentShader: DROP,
      }),
    )
    running.renderOrder = 1.5
    this.meshes = [glass, resting, running]
    for (const m of this.meshes) m.frustumCulled = false

    // where drops have wiped the mist away
    const full = `varying vec2 at; void main() { at = position.xy; gl_Position = vec4(position.xy, 0., 1.); }`
    const off = { depthTest: false, depthWrite: false, transparent: true }
    const dim = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        ...off,
        uniforms: { by: this.fadeBy },
        vertexShader: full,
        fragmentShader: `uniform float by; void main() { gl_FragColor = vec4(0., 0., 0., by); }`,
      }),
    )
    const stamp = quads(0)
    this.stamps.setUsage(THREE.DynamicDrawUsage)
    stamp.setAttribute('mark', this.stamps)
    this.stampMesh = new THREE.Mesh(
      stamp,
      new THREE.ShaderMaterial({
        ...off,
        blending: THREE.CustomBlending,
        blendEquation: THREE.MaxEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
        vertexShader: /* glsl */ `
          attribute vec4 mark; varying vec2 at; varying float full;
          void main() {
            at = position.xy; full = mark.w;
            vec2 c = mark.xy + position.xy * mark.z;
            gl_Position = vec4(c.x / ${W / 2}, c.y / ${H / 2} - 1., 0., 1.);
          }`,
        fragmentShader: /* glsl */ `
          varying vec2 at; varying float full;
          void main() { gl_FragColor = vec4(full * smoothstep(1., .45, length(at))); }`,
      }),
    )
    for (const m of [dim, this.stampMesh]) m.frustumCulled = false
    this.fade.add(dim)
    this.stampScene.add(this.stampMesh)

    // start in the middle of the shower, with trails already on the glass
    const old = renderer.getRenderTarget()
    renderer.setRenderTarget(this.wiped)
    renderer.clear()
    renderer.setRenderTarget(old)
    const past = 60
    for (let s = 0; s < past * 20; s++) this.move(1 / 20, Math.exp(-(past - s / 20) / FADE))
    this.flush()
  }

  private spawn(first = false) {
    return {
      x: rand(-W / 2, W / 2),
      z: rand(H * 0.3, H),
      r: 0,
      full: rand(0.0021, 0.0034),
      wait: first ? rand(0, 40) : rand(4, 45),
      speed: 0,
      aim: 0,
      turn: 0,
      since: 0,
      gap: 0,
    }
  }

  private mark(x: number, z: number, r: number, strength: number) {
    if (this.stampCount === STAMPS) this.flush()
    this.stamps.setXYZW(this.stampCount++, x, z, r, strength)
  }

  private flush() {
    if (!this.stampCount) return
    this.stampMesh.geometry.instanceCount = this.stampCount
    this.stamps.needsUpdate = true
    this.draw(this.stampScene)
    this.stampCount = 0
  }

  private draw(scene: THREE.Scene) {
    const { renderer } = this
    const auto = renderer.autoClear
    renderer.autoClear = false
    renderer.setRenderTarget(this.wiped)
    renderer.render(scene, this.camera)
    renderer.setRenderTarget(null)
    renderer.autoClear = auto
  }

  /** Runs every drop on by dt; strength is how fresh the trail should look. */
  private move(dt: number, strength = 1) {
    for (const [i, d] of this.runners.entries()) {
      if (d.wait > 0) {
        // it gathers water until it is too heavy to hold
        d.wait -= dt
        d.r = d.full * Math.min(1, Math.max(0, 1 - d.wait / 12)) ** 0.5
        continue
      }
      d.since -= dt
      if (d.since < 0) {
        d.since = rand(0.25, 1.4)
        d.aim = Math.random() < 0.22 ? 0.004 : rand(0.02, 0.095)
      }
      d.speed += (d.aim - d.speed) * Math.min(1, dt * 5)
      const step = d.speed * dt
      d.turn = d.turn * Math.exp(-step * 38) + rand(-1, 1) * Math.sqrt(step) * 1.5
      const parts = Math.max(1, Math.ceil(step / 0.0012))
      for (let k = 0; k < parts; k++) {
        d.x += (step / parts) * d.turn
        d.z -= step / parts
        this.mark(d.x, d.z, d.r * 1.25, strength)
      }
      d.r -= step * 0.0021
      d.gap -= step
      if (d.gap < 0) {
        d.gap = rand(0.004, 0.022)
        const b = this.beads[this.nextBead++ % BEADS]
        b.x = d.x + rand(-0.3, 0.3) * d.r
        b.z = d.z + d.r * 1.6
        b.r = d.r * rand(0.18, 0.5)
        b.tall = rand(1, 1.6)
        b.age = 0
        b.life = rand(18, 45)
      }
      if (d.z < -0.01 || d.r < 0.0011) this.runners[i] = this.spawn()
    }
    for (const b of this.beads) b.age += dt
  }

  dispose() {
    this.wiped.dispose()
    for (const s of [this.fade, this.stampScene])
      for (const m of s.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) {
        m.geometry.dispose()
        m.material.dispose()
      }
  }

  update(dt: number) {
    this.sinceFade += dt
    if (this.sinceFade > 0.25) {
      this.fadeBy.value = 1 - Math.exp(-this.sinceFade / FADE)
      this.sinceFade = 0
      this.draw(this.fade)
    }
    this.move(dt)
    this.flush()
    let i = 0
    for (const b of this.beads) {
      const r = b.r * Math.max(0, 1 - (b.age / b.life) ** 2)
      this.moving.setXYZW(i++, b.x, b.z, r, r * b.tall)
    }
    for (const d of this.runners)
      this.moving.setXYZW(i++, d.x, d.z, d.r, d.r * (1.15 + Math.min(0.6, d.speed * 7)))
    this.moving.needsUpdate = true
  }
}
