import * as THREE from 'three'
import type { Frame } from './scene'

// Pictures from Blender, each laid over a grid with the real depth of what it shows. From the
// camera's own spot they match the render exactly, and a small move of the camera shifts near
// things against far ones as it should.

type Depth = { box: number[]; nx: number; ny: number; depth: number[] }

/** All pictures already have their final colours, so shaders write them out untouched. */
export const PREMULTIPLIED = {
  transparent: true,
  depthTest: false,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
} as const

const grid = ({ camera }: Frame, { box, nx, ny, depth }: Depth) => {
  const base = new THREE.PerspectiveCamera()
  base.up.set(0, 0, 1)
  base.position.fromArray(camera.position)
  base.lookAt(new THREE.Vector3().fromArray(camera.target))
  base.updateMatrixWorld()
  const position: number[] = []
  const place: number[] = []
  const index: number[] = []
  const v = new THREE.Vector3()
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const d = depth[j * (nx + 1) + i]
      const x = box[0] + ((box[2] - box[0]) * i) / nx
      const y = box[1] + ((box[3] - box[1]) * j) / ny
      v.set(x * camera.halfWidth * d, y * camera.halfHeight * d, -d).applyMatrix4(base.matrixWorld)
      position.push(v.x, v.y, v.z)
      place.push((i / nx) * d, (j / ny) * d, d)
      if (i < nx && j < ny) {
        const a = j * (nx + 1) + i
        const b = a + nx + 1
        index.push(a, a + 1, b + 1, a, b + 1, b)
      }
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('place', new THREE.Float32BufferAttribute(place, 3))
  g.setIndex(index)
  return g
}

/**
 * Makes one layer. Places in the picture go through the shader times their depth and are divided
 * again for each pixel: otherwise edges between near and far would bend, even from the camera's spot.
 * The shader's body has: at, the place in the pictures; world, the point it
 * shows; eye, where the pictures were taken from.
 */
export const layer = (
  frame: Frame,
  depth: Depth,
  order: number,
  body: string,
  uniforms: Record<string, THREE.IUniform>,
) => {
  const m = new THREE.Mesh(
    grid(frame, depth),
    new THREE.ShaderMaterial({
      ...PREMULTIPLIED,
      uniforms: { eye: { value: frame.camera.position }, ...uniforms },
      vertexShader: /* glsl */ `
        attribute vec3 place; varying vec3 spot; varying vec3 world;
        void main() { spot = place; world = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `
        uniform vec3 eye;
        varying vec3 spot; varying vec3 world;
        vec2 at;
        ${body.replace('void main() {', 'void main() { at = spot.xy / spot.z;')}`,
    }),
  )
  m.renderOrder = order
  m.frustumCulled = false
  return m
}
