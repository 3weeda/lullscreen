import * as THREE from 'three'
import type { Kit } from '../../shared/scene'
import LOOK from '../../shared/look.glsl?raw'
import { NOISE } from '../../shared/noise'
import { LAYERS, passed } from '../../shared/ride'
import { window as WINDOW } from './scene.json'

// The country at night, far out of focus. Everything is placed by its direction: metres to the
// side, and up, for each metre ahead. What is near passes fast and what is far passes slowly.

/** The colour of a lamp by the track, outside and on what it lights in the car. */
export const LAMP = 'vec3(1., .76, .46)'

export const buildOutside = (time: Kit['time']) => {
  // the whole cells passed so far and the rest, kept apart so that hours of travel stay exact
  const whole = Object.fromEntries(LAYERS.map((l) => [`${l.name}N`, { value: 0 }]))
  const rest = Object.fromEntries(LAYERS.map((l) => [`${l.name}R`, { value: 0 }]))
  const lamp = { value: 9 }
  const [w, h] = [2 * WINDOW.x + 0.05, WINDOW.z1 - WINDOW.z0 + 0.05]
  const g = new THREE.PlaneGeometry(w, h).rotateX(Math.PI / 2)
  g.translate(0, WINDOW.y, (WINDOW.z0 + WINDOW.z1) / 2)
  const uniform = (l: (typeof LAYERS)[number]) =>
    `uniform int ${l.name}N; uniform float ${l.name}R;`
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { time, lamp, ...whole, ...rest },
      vertexShader: /* glsl */ `
        varying vec3 world;
        void main() { world = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `
        uniform float time, lamp;
        ${LAYERS.map(uniform).join('\n')}
        varying vec3 world;
        ${NOISE}
        ${LOOK}

        void main() {
          vec3 dir = world - cameraPosition;
          vec2 v = dir.xz / dir.y;
          float up = clamp((v.y + .005) / .13, 0., 1.);
          vec3 c = mix(vec3(.150, .290, .395), vec3(.075, .165, .250), pow(up, .8));
          // thin high cloud, lit by the moon
          float cloud = noise(vec2(v.x * 5. + time * .004, v.y * 26.)) + .5 * noise(vec2(v.x * 13. + time * .009, v.y * 60.) + 40.);
          vec2 toMoon = v - vec2(.172, .080);
          float moon = length(toMoon);
          c += vec3(.16, .20, .22) * exp(-moon / .045);
          c += vec3(.05, .06, .065) * smoothstep(-.1, .7, cloud) * (.4 + exp(-moon / .08));
          c = mix(c, vec3(.93, .92, .87), (1. - smoothstep(.0175, .0205, moon)));

          float top = -.002 + .026 * ridge(v.x, .3, farHillsN, farHillsR, 11);
          c = mix(c, vec3(.080, .190, .265), (1. - smoothstep(-.004, .004, v.y - top)));
          top = -.022 + .030 * ridge(v.x, .14, hillsN, hillsR, 23);
          vec3 slope = mix(vec3(.040, .115, .165), vec3(.058, .145, .200), smoothstep(-.06, .0, v.y));
          c = mix(c, slope, (1. - smoothstep(-.005, .005, v.y - top)));
          c += (1. - c) * lights(v, .012, villageN, villageR, -.030, -.004, .0068, .62, 31, 1.);
          c += (1. - c) * lights(v, .022, housesN, housesR, -.050, -.022, .0098, .5, 47, 1.);
          top = -.066 + .024 * ridge(v.x, .06, fieldsN, fieldsR, 59);
          c = mix(c, vec3(.022, .072, .106), (1. - smoothstep(-.008, .008, v.y - top)) * .93);
          c += (1. - c) * lights(v, .075, roadN, roadR, -.078, -.040, .0150, .34, 67, 1.);
          top = -.112 + .060 * pow(ridge(v.x, .05, treesN, treesR, 83), 1.6);
          c = mix(c, vec3(.010, .034, .052), (1. - smoothstep(-.012, .012, v.y - top)) * .92);

          // a lamp by the track, on its post
          vec2 to = v - vec2(lamp, .034);
          c = mix(c, vec3(.012, .030, .044), (1. - smoothstep(.003, .010, abs(to.x))) * (1. - smoothstep(-.02, .0, to.y)) * .62);
          float d = length(to);
          c += (1. - c) * ${LAMP} * exp(-d / .060) * .46;
          c = mix(c, vec3(1., .74, .40), (1. - smoothstep(.0178, .0205, d)) * (.90 + .10 * pow(d / .0205, 4.)));
          // half a step of noise keeps the dark sky free of bands
          c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
          gl_FragColor = vec4(c, 1.);
        }`,
    }),
  )
  mesh.renderOrder = 0
  mesh.frustumCulled = false
  const move = (way: number, lampX: number) => {
    passed(way).forEach(([n, r], i) => {
      whole[`${LAYERS[i].name}N`].value = n
      rest[`${LAYERS[i].name}R`].value = r
    })
    lamp.value = lampX
  }
  return { mesh, move, lamp }
}
