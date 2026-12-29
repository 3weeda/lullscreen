import * as THREE from 'three'
import { PREMULTIPLIED } from './layers'
import { NOISE } from './noise'

const [WIDTH, HEIGHT] = [0.17, 0.26]

/** Thin sheets of steam that rise from the tea, curl, and thin out. */
export const buildSteam = (
  time: THREE.IUniform<number>,
  cup: { position: number[]; tea: number },
) => {
  const g = new THREE.PlaneGeometry(WIDTH, HEIGHT)
  g.rotateX(Math.PI / 2)
  g.translate(cup.position[0], cup.position[1], cup.tea - 0.002 + HEIGHT / 2)
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      ...PREMULTIPLIED,
      side: THREE.DoubleSide,
      uniforms: { time },
      vertexShader: /* glsl */ `
        varying vec2 at;
        void main() { at = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `
        uniform float time; varying vec2 at;
        ${NOISE}
        float sheet(float x, float y, float fine, float sharp, float seed) {
          return pow(max(1. - abs(noise(vec2(x * fine + seed, y * 1.5 - time * .16 + seed))) * 1.75, 0.), sharp);
        }
        void main() {
          float v = at.y, up = time * .34;
          float grow = pow(min(v * 1.6, 1.), 1.2);
          float x = (at.x - .5) * 2.;
          x -= (.17 * sin(v * 6.4 - time * .42) + .06 * sin(time * .13)) * grow;
          x += (noise(vec2(x * .9 + 3., v * 4.2 - up)) * .85 + noise(vec2(x * 2.4 + 9., v * 8. - up * 2.1)) * .26) * grow;
          float s = x / (.20 + .24 * v);
          float d = sheet(s, v, 1.3, 4., 0.) + .4 * sheet(s, v, 2.6, 6., 17.) + .75 * sheet(s, v, .8, 2., 41.);
          d *= exp(-pow(abs(s) * 1.15, 4.));
          d *= .55 + .45 * smoothstep(-.5, .5, noise(vec2(s * .8, v * 3. - up * .9) + 60.));
          // it starts behind the near rim of the cup
          d *= smoothstep(.028, .085, v) * pow(max(1. - v / .97, 0.), 1.25);
          d *= smoothstep(1., .8, abs(at.x - .5) * 2.);
          float a = min(d * .26, .42);
          gl_FragColor = vec4(vec3(.60, .64, .70) * a, a);
        }`,
    }),
  )
  m.renderOrder = 5
  return m
}
