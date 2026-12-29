import * as THREE from 'three'
import { FACE, faceUniforms } from '../../shared/face'
import { layer } from '../../shared/layers'
import type { Kit } from '../../shared/scene'
import { BOARD, type Board } from './cards'
import depths from './depth.json'
import { LAMP } from './outside'
import info from './scene.json'
import { CARDS } from './text'

// The car, the lamp, the clock and the tea, with the light of the lamps that pass outside.

const SHARED = /* glsl */ `
uniform sampler2D map, bright, bare, passing;
uniform float gone, lamp;
uniform vec3 light; // of the passing lamps: from the left, the middle and the right
${FACE}
${BOARD}

vec3 passed(vec4 c, float much) {
  return c.rgb + (c.a - c.rgb) * ${LAMP} * min(dot(texture2D(passing, at).rgb, light) * much, .9);
}`

type Name = 'room' | 'lamp' | 'cup'
export type Maps = Record<Name | 'clock' | 'roomLit' | 'clockLit', THREE.Texture> & {
  passing: Record<Name | 'clock', THREE.Texture>
}
export type Bare = Record<Name, THREE.IUniform<THREE.Texture>>

export const buildLayers = (
  maps: Maps,
  bare: Bare,
  board: Board,
  gone: Kit['gone'],
  lamp: THREE.IUniform<number>,
  light: THREE.IUniform<THREE.Vector3>,
) => {
  const shared = {
    gone,
    lamp,
    light,
    ...faceUniforms(info.clock),
    letters: { value: board.letters },
    cards: { value: CARDS.map((c) => new THREE.Vector4(...c)) },
    state: { value: board.state },
  }
  const make = (
    name: Name | 'clock',
    order: number,
    body: string,
    more: Record<string, THREE.IUniform> = {},
  ) =>
    layer(info, depths[name], order, SHARED + body, {
      ...shared,
      map: { value: maps[name] },
      passing: { value: maps.passing[name] },
      ...more,
    })
  const plain = /* glsl */ `
    void main() {
      vec4 c = mix(texture2D(map, at), texture2D(bare, at), gone);
      gl_FragColor = vec4(passed(c, 1.), c.a);
    }`
  return [
    make(
      'room',
      1,
      /* glsl */ `
      void main() {
        vec4 c = texture2D(map, at);
        vec3 bounce = world - eye;
        bounce.z = -bounce.z;
        bool table = world.z < .003 && world.y < ${(info.window.y - 0.04).toFixed(3)};
        vec3 f = vec3(9.);
        if (table) {
          // the table mirrors the letters: follow the bounce up to the cards
          f = onFace(world, bounce);
          float far = max(f.z, 0.) * length(bounce);
          vec3 add = max(texture2D(bright, at).rgb - textureLod(map, at, 1.7).rgb, 0.);
          c.rgb += add * board(f.xy, 3. + min(far * 14., 2.5)).x * 1.5;
        }
        c = mix(c, texture2D(bare, at), gone);
        c.rgb = passed(c, 1.);
        if (table) {
          // and the lamp outside, where the clock does not stand in the way
          vec3 q = world + bounce * (${info.window.y} - world.y) / bounce.y;
          float open = (1. - smoothstep(${info.window.x - 0.05}, ${info.window.x + 0.03}, abs(q.x))) * smoothstep(${info.window.z0 - 0.02}, ${info.window.z0 + 0.06}, q.z);
          float hidden = (1. - smoothstep(.116, .132, abs(f.x))) * (1. - smoothstep(.046, .066, f.y)) * step(0., f.z) * (1. - gone);
          float side = (bounce.x / bounce.y - lamp) / .042;
          float glow = exp(-side * side) * open * (1. - hidden) * smoothstep(-.30, .10, bounce.z / bounce.y - .02);
          c.rgb += (1. - c.rgb) * ${LAMP} * glow * (.20 + c.rgb * 1.6);
        }
        gl_FragColor = c;
      }`,
      { bright: { value: maps.roomLit }, bare: bare.room },
    ),
    make('lamp', 2, plain, { bare: bare.lamp }),
    make(
      'clock',
      3,
      /* glsl */ `
      void main() {
        vec4 c = texture2D(map, at);
        vec2 p = onFace(eye, world - eye).xy;
        // the letters' picture has 320 dots for the height of a card, and there are two rows
        float dots = max(length(dFdx(p)), length(dFdy(p))) * 320. / (p.y > -.0185 ? ${CARDS[0][3]} : ${CARDS[4][3]});
        vec3 b = board(p, max(log2(dots), 0.));
        c.rgb = mix(c.rgb, texture2D(bright, at).rgb, b.x);
        c.rgb *= b.y;
        c.rgb = passed(c, mix(1., .12 + .88 * b.x, b.z) * 1.6);
        gl_FragColor = c * (1. - gone);
      }`,
      { bright: { value: maps.clockLit } },
    ),
    make('cup', 4, plain, { bare: bare.cup }),
  ]
}
