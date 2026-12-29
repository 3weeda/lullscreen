import * as THREE from 'three'
import type { Kit, Live } from '../../shared/scene'
import { buildSteam } from '../../shared/steam'
import { HELD } from '../../shared/time'
import { Board } from './cards'
import { buildLayers } from './layers'
import { buildOutside } from './outside'
import { lampAt, lightFrom, wayAt } from '../../shared/ride'
import { cup as CUP } from './scene.json'

export const build = async ({ picture, time, gone, still, calm, hit }: Kit): Promise<Live> => {
  const all = (names: string[]) => Promise.all(names.map(picture))
  const [room, lamp, clock, cup, roomLit, clockLit, pRoom, pLamp, pClock, pCup] = await all([
    ...['room', 'lamp', 'clock', 'cup', 'room-lit', 'clock-lit'],
    ...['room-passing', 'lamp-passing', 'clock-passing', 'cup-passing'],
  ])
  const passing = { room: pRoom, lamp: pLamp, clock: pClock, cup: pCup }
  const without = { room: { value: room }, lamp: { value: lamp }, cup: { value: cup } }
  const board = new Board()
  const outside = buildOutside(time)
  const light = { value: new THREE.Vector3() }
  const maps = { room, lamp, clock, cup, roomLit, clockLit, passing }
  let ridden = still ? HELD : 0
  return {
    meshes: [
      outside.mesh,
      ...buildLayers(maps, without, board, gone, outside.lamp, light),
      buildSteam(time, CUP),
    ],
    update: (dt, now) => {
      // a slow train for those who asked their device for less motion, and no light that sweeps
      const less = calm()
      if (!still) ridden += less ? dt * 0.25 : dt
      const way = wayAt(ridden)
      outside.move(way, less ? 9 : lampAt(way))
      light.value.set(...lightFrom(way)).multiplyScalar(less ? 0 : 0.85)
      board.update(less ? 1 : dt, now, hit)
    },
    bare: async () => {
      const [r, l, c] = await all(['room-bare', 'lamp-bare', 'cup-bare'])
      without.room.value = r
      without.lamp.value = l
      without.cup.value = c
    },
    dispose: () => board.letters.dispose(),
  }
}
