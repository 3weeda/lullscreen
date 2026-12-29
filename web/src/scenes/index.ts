import type { Scene } from '../shared/scene'
import { rooftop } from './rooftop'
import { rainyStreet } from './rainy-street'
import { balcony } from './balcony'
import { lateCafe } from './late-cafe'
import { foggyPark } from './foggy-park'
import { techCorner } from './tech-corner'
import { breakfast } from './breakfast'
import { lateDesk } from './late-desk'
import { morningKitchen } from './morning-kitchen'
import { nightTrain } from './night-train'
import { nightShift } from './night-shift'
import { rainStudy } from './rain-study'
import { rainyNight } from './rainy-night'
import { records } from './records'
import { seaTerrace } from './sea-terrace'
import { snowCabin } from './snow-cabin'
import { countryTrain } from './country-train'
import { windowSeat } from './window-seat'

/** Every scene, in the order of the menu. A new one only needs its folder and a line here. */
export const SCENES: Scene[] = [
  rainStudy,
  rainyNight,
  nightTrain,
  nightShift,
  rooftop,
  rainyStreet,
  balcony,
  lateCafe,
  foggyPark,
  techCorner,
  windowSeat,
  snowCabin,
  seaTerrace,
  morningKitchen,
  lateDesk,
  records,
  countryTrain,
  breakfast,
]
