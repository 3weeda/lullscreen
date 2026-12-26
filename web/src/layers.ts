import * as THREE from 'three'
import { lit, SEGMENTS } from './clock'
import { FACE_HALF, plate } from './plate'
import depths from './depth.json'
import info from './scene.json'

// The room, the clock and the cup are pictures from Blender, each laid over a grid with the
// real depth of what it shows. From the camera's own spot they match the render exactly, and a
// small move of the camera shifts near things against far ones as it should.

export const { camera: CAMERA, clock: CLOCK, cup: CUP, glass: GLASS, city: CITY } = info

export const EYE = new THREE.Vector3().fromArray(CAMERA.position)
export const TARGET = new THREE.Vector3().fromArray(CAMERA.target)

type Layer = { box: number[]; nx: number; ny: number; depth: number[] }

const base = new THREE.PerspectiveCamera()
base.up.set(0, 0, 1)
base.position.copy(EYE)
base.lookAt(TARGET)
base.updateMatrixWorld()

const grid = ({ box, nx, ny, depth }: Layer) => {
  const position: number[] = []
  const uv: number[] = []
  const index: number[] = []
  const v = new THREE.Vector3()
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const d = depth[j * (nx + 1) + i]
      const x = box[0] + ((box[2] - box[0]) * i) / nx
      const y = box[1] + ((box[3] - box[1]) * j) / ny
      v.set(x * CAMERA.halfWidth * d, y * CAMERA.halfHeight * d, -d).applyMatrix4(base.matrixWorld)
      position.push(v.x, v.y, v.z)
      uv.push(i / nx, j / ny)
      if (i < nx && j < ny) {
        const a = j * (nx + 1) + i
        const b = a + nx + 1
        index.push(a, a + 1, b + 1, a, b + 1, b)
      }
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  return g
}

const FACE = /* glsl */ `
uniform vec4 segments[28];
uniform float lit[28];
uniform vec3 clockAt;
uniform vec2 clockTurn; // cos and sin of its yaw
uniform float faceY, midZ;
uniform vec2 colon; // the middle of the two dots, and how far each is from it
uniform sampler2D plate; // the date, white on black

// where a ray meets the clock's face, in the face's own x and z
vec3 onFace(vec3 from, vec3 dir) {
  vec3 p = from - clockAt;
  p.xy = vec2(p.x * clockTurn.x + p.y * clockTurn.y, p.y * clockTurn.x - p.x * clockTurn.y);
  dir.xy = vec2(dir.x * clockTurn.x + dir.y * clockTurn.y, dir.y * clockTurn.x - dir.x * clockTurn.y);
  float k = (faceY - p.y) / dir.y;
  p += dir * k;
  return vec3(p.x, p.z - midZ, k);
}

float toSegment(vec2 p, vec4 s) {
  vec2 a = p - s.xy, b = s.zw - s.xy;
  return length(a - b * clamp(dot(a, b) / dot(b, b), 0., 1.));
}

// the share of the light at p that comes from segments which are on now;
// tall below 1 smears it up and down, as wood grain does to a reflection
float share(vec2 p, float spread, float tall) {
  float on = 0., all = 0.;
  p.y *= tall;
  for (int i = 0; i < 28; i++) {
    float d = toSegment(p, segments[i] * vec4(1., tall, 1., tall)) / spread;
    float w = 1. / (1. + pow(d, 6.));
    on += w * lit[i];
    all += w;
  }
  vec2 q = vec2(p.x - colon.x, abs(p.y) - colon.y * tall); // the two dots are always on
  float d = length(q) / spread;
  float w = 1. / (1. + pow(d, 6.));
  return (on + w) / (all + w);
}

vec2 onPlate(vec2 p) { return p / vec2(${FACE_HALF.join(', ')}) * .5 + .5; }

float halo(vec2 p) {
  float sum = exp(-length(vec2(p.x - colon.x, abs(p.y) - colon.y)) / .0065) * .4;
  for (int i = 0; i < 28; i++) sum += exp(-toSegment(p, segments[i]) / .0065) * lit[i];
  vec2 at = onPlate(p);
  sum += (textureLod(plate, at, 5.).r + textureLod(plate, at, 6.).r + textureLod(plate, at, 7.).r) * .8;
  return sum;
}`

/** 0 with the clock on the desk, 1 without it; what is between is a fade. */
export const gone = { value: 0 }

const faceUniforms = {
  gone,
  segments: { value: SEGMENTS.map((s) => new THREE.Vector4(...s)) },
  lit: { value: lit },
  clockAt: { value: new THREE.Vector3().fromArray(CLOCK.position) },
  clockTurn: { value: new THREE.Vector2(Math.cos(CLOCK.yaw), Math.sin(CLOCK.yaw)) },
  faceY: { value: CLOCK.faceY },
  midZ: { value: CLOCK.midZ },
  colon: { value: new THREE.Vector2().fromArray(CLOCK.colon) },
  plate: { value: plate },
}

/** All pictures already have their final colours, so shaders write them out untouched. */
export const PREMULTIPLIED = {
  transparent: true,
  depthTest: false,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
} as const

const layer = (
  name: 'room' | 'clock' | 'cup',
  order: number,
  body: string,
  uniforms: Record<string, THREE.IUniform>,
) => {
  const m = new THREE.Mesh(
    grid(depths[name]),
    new THREE.ShaderMaterial({
      ...PREMULTIPLIED,
      uniforms: { eye: { value: EYE }, ...faceUniforms, ...uniforms },
      vertexShader: /* glsl */ `
        varying vec2 at; varying vec3 world;
        void main() { at = uv; world = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D map, bright, bare; uniform float gone; uniform vec3 eye;
        varying vec2 at; varying vec3 world;
        ${FACE}
        ${body}`,
    }),
  )
  m.renderOrder = order
  m.frustumCulled = false
  return m
}

type Maps = Record<'room' | 'roomLit' | 'clock' | 'clockLit' | 'cup', THREE.Texture>
type Bare = Record<'room' | 'cup', THREE.IUniform<THREE.Texture>>

export const buildLayers = (maps: Maps, bare: Bare) => [
  layer(
    'room',
    2,
    /* glsl */ `
    void main() {
      vec4 c = texture2D(map, at);
      vec3 dir = world - eye;
      // the desk mirrors the digits: follow the bounce up to the face
      if (world.z < .004) {
        vec3 f = onFace(world, vec3(dir.xy, -dir.z));
        float far = max(f.z, 0.) * length(dir);
        // the lit picture is smaller: compare it with an equally soft copy
        vec3 add = max(texture2D(bright, at).rgb - textureLod(map, at, 1.7).rgb, 0.);
        c.rgb += add * share(f.xy, .005 + far * .05, .3);
      }
      gl_FragColor = mix(c, texture2D(bare, at), gone);
    }`,
    { map: { value: maps.room }, bright: { value: maps.roomLit }, bare: bare.room },
  ),
  layer(
    'clock',
    3,
    /* glsl */ `
    void main() {
      vec4 c = texture2D(map, at);
      vec3 f = onFace(eye, world - eye);
      vec3 add = max(texture2D(bright, at).rgb - c.rgb, 0.);
      c.rgb += add * share(f.xy, .0029, 1.);
      c.rgb += (1. - c.rgb) * vec3(.42, .19, .035) * min(halo(f.xy), 1.4) * .30 * c.a;
      c.rgb = mix(c.rgb, vec3(1., .80, .615) * c.a, texture2D(plate, onPlate(f.xy)).r);
      gl_FragColor = c * (1. - gone);
    }`,
    { map: { value: maps.clock }, bright: { value: maps.clockLit } },
  ),
  layer(
    'cup',
    4,
    `void main() { gl_FragColor = mix(texture2D(map, at), texture2D(bare, at), gone); }`,
    {
      map: { value: maps.cup },
      bare: bare.cup,
    },
  ),
]
