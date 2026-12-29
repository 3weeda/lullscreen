import * as THREE from 'three'
import { FACE, faceUniforms } from '../../shared/face'
import { layer } from '../../shared/layers'
import type { Kit } from '../../shared/scene'
import { lit, SEGMENTS } from './clock'
import depths from './depth.json'
import { FACE_HALF, plate } from './plate'
import info from './scene.json'

// The room, the clock and the cup, with the light of the segments that are on now.

const LIGHT = /* glsl */ `
uniform sampler2D map, bright, bare; uniform float gone;
uniform vec4 segments[28];
uniform float lit[28];
uniform vec2 colon; // the middle of the two dots, and how far each is from it
uniform sampler2D plate; // the date, white on black
${FACE}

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

type Maps = Record<'room' | 'roomLit' | 'clock' | 'clockLit' | 'cup', THREE.Texture>
type Bare = Record<'room' | 'cup', THREE.IUniform<THREE.Texture>>

export const buildLayers = (maps: Maps, bare: Bare, gone: Kit['gone']) => {
  const shared = {
    gone,
    ...faceUniforms(info.clock),
    segments: { value: SEGMENTS.map((s) => new THREE.Vector4(...s)) },
    lit: { value: lit },
    colon: { value: info.clock.colon },
    plate: { value: plate },
  }
  const make = (
    name: keyof typeof depths,
    order: number,
    body: string,
    uniforms: Record<string, THREE.IUniform>,
  ) => layer(info, depths[name], order, LIGHT + body, { ...shared, ...uniforms })
  return [
    make(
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
    make(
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
    make(
      'cup',
      4,
      `void main() { gl_FragColor = mix(texture2D(map, at), texture2D(bare, at), gone); }`,
      {
        map: { value: maps.cup },
        bare: bare.cup,
      },
    ),
  ]
}
