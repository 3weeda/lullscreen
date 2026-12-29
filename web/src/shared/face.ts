import type { V } from './scene'

type Clock = { position: number[]; yaw: number; faceY: number; midZ: number }

/** Where a point of a clock's face, in the face's own x and z, is in the world. */
export const onFace = ({ position, yaw, faceY, midZ }: Clock) => {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)]
  return (x: number, z: number): V => [
    position[0] + x * c - faceY * s,
    position[1] + x * s + faceY * c,
    position[2] + midZ + z,
  ]
}

/** The other way round, in a shader: where a ray meets the face, and after how many lengths. */
export const FACE = /* glsl */ `
uniform vec3 clockAt;
uniform vec2 clockTurn; // cos and sin of its yaw
uniform vec2 clockFace; // how far the face stands from the clock's middle, and its middle's height
vec3 onFace(vec3 from, vec3 dir) {
  vec3 p = from - clockAt;
  p.xy = vec2(p.x * clockTurn.x + p.y * clockTurn.y, p.y * clockTurn.x - p.x * clockTurn.y);
  dir.xy = vec2(dir.x * clockTurn.x + dir.y * clockTurn.y, dir.y * clockTurn.x - dir.x * clockTurn.y);
  float k = (clockFace.x - p.y) / dir.y;
  p += dir * k;
  return vec3(p.x, p.z - clockFace.y, k);
}`

export const faceUniforms = ({ position, yaw, faceY, midZ }: Clock) => ({
  clockAt: { value: position },
  clockTurn: { value: [Math.cos(yaw), Math.sin(yaw)] },
  clockFace: { value: [faceY, midZ] },
})
