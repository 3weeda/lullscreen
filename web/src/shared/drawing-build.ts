import * as THREE from 'three'
import type { DrawingInfo, DrawingParts } from './drawing'
import MOVES from './drawing.glsl?raw'
import { Plate } from './plate'
import type { Kit, Live } from './scene'
import { HELD } from './time'
import { viewHeight } from './view'

const PICTURES = ['base', 'parts', 'cut', 'soft', 'more']
const LONG = 21600 // seconds after which the slow movements begin again: they would lose precision
const SHORT = 600 // and the fast ones

export const buildDrawing = async (
  { picture, gone, still, calm }: Kit,
  frame: DrawingInfo,
  { look, strips = [] }: DrawingParts,
  ink: string,
): Promise<Live> => {
  const { camera, clock, face } = frame
  const names = [...PICTURES, ...strips]
  const pictures = await Promise.all(names.map(picture))
  const plate = new Plate(clock)
  const own = { t: { value: 0 }, w: { value: 0 }, shut: { value: 0 } }
  const upright = { value: 0 }
  let seconds = still ? HELD : 0
  const [wide, tall] = [camera.halfWidth, camera.halfHeight]
  // taller than the drawing, for screens held upright
  const sheet = new THREE.PlaneGeometry(wide * 2, tall * 12).rotateX(Math.PI / 2)
  const mesh = new THREE.Mesh(
    sheet,
    new THREE.ShaderMaterial({
      depthTest: false,
      uniforms: {
        ...own,
        gone,
        upright,
        ...Object.fromEntries(names.map((n, i) => [n, { value: pictures[i] }])),
        plate: { value: plate.texture },
        ink: { value: new THREE.Color().setStyle(ink, THREE.LinearSRGBColorSpace) },
        face: { value: new THREE.Matrix3().fromArray(face).transpose() },
      },
      vertexShader: /* glsl */ `
        varying vec2 px;
        void main() {
          px = vec2(position.x / ${wide.toFixed(5)} + 1., 1. - position.z / ${tall.toFixed(5)}) * vec2(640., 360.);
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
        }`,
      // the savers have the same in Sources/Drawing
      fragmentShader: /* glsl */ `
        uniform float t, w, shut, gone, upright;
        uniform sampler2D ${[...names, 'plate'].join(', ')};
        uniform mat3 face;
        uniform vec3 ink;
        varying vec2 px;
        float fine;
        vec4 pic(sampler2D s, vec2 at) { return texture2D(s, at); }
        // for pictures that come round, where the automatic size would jump at the seam
        vec4 wrapped(sampler2D s, vec2 at) { return textureLod(s, at, fine); }
        ${MOVES}
        ${look}
        void main() {
          fine = max(log2(dFdx(px.x) * 1.4), 0.);
          vec3 c = drawing(clamp(px, vec2(.5), vec2(1279.5, 719.5)));
          vec3 h = face * vec3(px, 1.);
          vec2 p = h.xy / h.z;
          float here = step(0., p.x) * step(p.x, 1.) * step(0., p.y) * step(p.y, 1.);
          float halo = textureLod(plate, p, 4.).r + textureLod(plate, p, 5.).r + textureLod(plate, p, 6.).r;
          c += (1. - c) * ink * vec3(.42, .22, .07) * min(halo, 1.4) * .42 * here * (1. - gone);
          c = mix(c, ink, texture2D(plate, p).r * here * (1. - gone));
          // above and below the drawing, on screens held upright: its own colours, dark and out of focus
          float past = smoothstep(0., 90., max(-px.y, px.y - 720.) + 45.);
          if (upright > .5 && past > 0.) {
            vec2 q = vec2(px.x / 1280., .5 - (px.y - 360.) / 5200.);
            c = mix(c, textureLod(base, q, 9.).rgb * .42, past);
          }
          gl_FragColor = vec4(c, 1.);
        }`,
    }),
  )
  mesh.frustumCulled = false
  if (import.meta.env.DEV)
    Object.assign(window, { __at: (s: number) => void (seconds = s), __own: own })
  return {
    meshes: [mesh],
    update: (dt, now) => {
      if (!still) seconds += calm() ? dt * 0.25 : dt
      own.t.value = seconds % LONG
      own.w.value = seconds % SHORT
      upright.value = Number(viewHeight(frame, innerWidth / innerHeight) > camera.halfHeight)
      plate.update(now, dt)
    },
    // a drawn clock stays where it is, with a dark face
    bare: async () => {},
    dispose: () => plate.texture.dispose(),
  }
}
