import type * as THREE from 'three'
import type { SoundKit } from './sound'

export type V = [number, number, number]

/** Where the pictures were taken from, and how much of the world they cover. */
export type Frame = {
  camera: { position: number[]; target: number[]; halfWidth: number; halfHeight: number }
  cover: { wide: number; tall: number }
  /** A flat drawing instead of a room, and from where to where it must stay in view on narrow screens. */
  keep?: number[]
}

/** One line of the time as it is drawn over the first picture. */
export type Stroke = { path: string; width: number; color: string; glow?: boolean }

/** Gives a point of the world its place in the first picture, and how far away it is. */
export type Project = (at: V) => [number, number, number]

/** What the stage lends to a scene while it is on. */
export type Kit = {
  renderer: THREE.WebGLRenderer
  /** Loads one of the scene's pictures, by its name in public/scenes/<id>. */
  picture: (name: string) => Promise<THREE.Texture>
  /** Seconds since the scene began. */
  time: THREE.IUniform<number>
  /** 0 with the clock there, 1 without it; what is between is a fade. */
  gone: THREE.IUniform<number>
  /** Whether everything should stand still, or move less. */
  still: boolean
  calm: () => boolean
  /** Plays the scene's short sound, if the viewer has sound on. */
  hit: () => void
}

export type Live = {
  meshes: THREE.Object3D[]
  /** Moves the scene on by dt seconds and shows this time. */
  update: (dt: number, now: Date) => void
  /** Fetches the pictures without the clock. Asked for only when someone takes the clock away. */
  bare: () => Promise<void>
  /** Lets go of what the stage cannot see. */
  dispose?: () => void
}

/**
 * One scene. This part is light and loads with the page; `build` brings the heavy part when the
 * scene is shown.
 */
export type Scene = {
  id: string
  name: string
  frame: Frame
  /** The time over the first picture. */
  first: (now: Date, project: Project) => Stroke[]
  sound: { name: string; build: (kit: SoundKit) => (() => void) | void }
  build: (kit: Kit) => Promise<Live>
}
