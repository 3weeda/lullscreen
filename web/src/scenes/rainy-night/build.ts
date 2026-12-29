import type { Kit, Live } from '../../shared/scene'
import { buildSteam } from '../../shared/steam'
import { tick } from './clock'
import { buildLayers } from './layers'
import { writeDate } from './plate'
import { Rain } from './rain'
import { cup as CUP } from './scene.json'

export const build = async ({ renderer, picture, time, gone, still }: Kit): Promise<Live> => {
  const [room, roomLit, clock, clockLit, cup, city] = await Promise.all(
    ['room', 'room-lit', 'clock', 'clock-lit', 'cup', 'city'].map(picture),
  )
  const without = { room: { value: room }, cup: { value: cup } }
  const rain = new Rain(renderer, city, time)
  return {
    meshes: [
      ...rain.meshes,
      ...buildLayers({ room, roomLit, clock, clockLit, cup }, without, gone),
      buildSteam(time, CUP),
    ],
    update: (dt, now) => {
      tick(now, dt)
      writeDate(now)
      rain.update(still ? 0 : dt)
    },
    bare: async () => {
      const [r, c] = await Promise.all(['room-bare', 'cup-bare'].map(picture))
      without.room.value = r
      without.cup.value = c
    },
    dispose: () => rain.dispose(),
  }
}
