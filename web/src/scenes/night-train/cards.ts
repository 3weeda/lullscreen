import * as THREE from 'three'
import { ALL, strokes, toPath } from '../../shared/letters'
import { board, CARDS, TALL, WIDE } from './text'

const N = CARDS.length

// ---------- the letters as a picture for the shader ----------
const CHARS = ` ${ALL}`
const [ACROSS, DOWN] = [8, Math.ceil(CHARS.length / 8)]
const [W, H] = [256, 320]

const drawLetters = () => {
  const canvas = document.createElement('canvas')
  canvas.width = W * ACROSS
  canvas.height = H * DOWN
  const ink = canvas.getContext('2d')!
  ink.fillStyle = '#000'
  ink.fillRect(0, 0, canvas.width, canvas.height)
  ink.strokeStyle = '#fff'
  ink.lineCap = ink.lineJoin = 'round'
  const [, , w, h] = CARDS[0]
  ;[...CHARS].forEach((c, i) => {
    const [x, y] = [((i % ACROSS) + 0.5) * W, (Math.floor(i / ACROSS) + 0.5) * H]
    const { thick, lines } = strokes(c.trim(), 0, 0, TALL, (w / h) * WIDE)
    ink.lineWidth = thick * H
    for (const line of lines)
      ink.stroke(new Path2D(toPath(line, (u, v) => [x + (u * W * h) / w, y - v * H])))
  })
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.NoColorSpace
  t.flipY = false
  t.minFilter = THREE.LinearMipmapLinearFilter
  return t
}

const FLIP = 0.46 // seconds that a card takes to fall

/** The cards that hang there now, and those that are falling. */
export class Board {
  readonly letters = drawLetters()
  /** For each card: the old character, the new one, and how far it has fallen, 0 to 1. */
  readonly state = Array.from({ length: N }, () => new THREE.Vector3(0, 0, 1))
  private shown = ''

  /** Moves the falling cards on. Calls `hit` for each one that lands. */
  update(dt: number, now: Date, hit: () => void) {
    const text = board(now)
    if (text !== this.shown) {
      const first = !this.shown
      this.state.forEach((s, i) => {
        const to = CHARS.indexOf(text[i])
        if (to === s.y) return
        // the cards do not all let go at the same moment
        s.set(s.y, to, first ? 1 : -Math.random() * 0.5)
      })
      this.shown = text
    }
    for (const s of this.state) {
      if (s.z >= 1) continue
      s.z = Math.min(1, s.z + dt / FLIP)
      if (s.z === 1) hit()
    }
  }
}

/** In a shader: what the cards show at a point of the clock's face. */
export const BOARD = /* glsl */ `
uniform sampler2D letters;
uniform vec4 cards[${N}];
uniform vec3 state[${N}];

float letter(float c, vec2 q, float soft) {
  if (abs(q.x) > .5 || abs(q.y) > .5) return 0.;
  vec2 cell = vec2(mod(c, ${ACROSS}.), floor(c / ${ACROSS}.));
  return textureLod(letters, (cell + vec2(q.x, -q.y) + .5) / vec2(${ACROSS}., ${DOWN}.), soft).r;
}

// how much ink is at p, how light the card is there, and whether there is a card at all
vec3 board(vec2 p, float soft) {
  for (int i = 0; i < ${N}; i++) {
    vec2 q = (p - cards[i].xy) / cards[i].zw;
    if (abs(q.x) > .5 || abs(q.y) > .5) continue;
    float was = state[i].x, next = state[i].y, k = clamp(state[i].z, 0., 1.);
    if (k == 0. || k == 1.) return vec3(letter(k == 0. ? was : next, q, soft), 1., 1.);
    // the upper half of the old card falls forward and shows the new one's lower half on its back
    k *= k * (2. - k);
    float fall = cos(k * 3.14159265), y = q.y * 2.;
    if (y > 0.) {
      if (y < fall) return vec3(letter(was, vec2(q.x, q.y / fall), soft), mix(.45, 1., fall), 1.);
      return vec3(letter(next, q, soft), mix(.35, 1., smoothstep(0., .6, k)), 1.);
    }
    if (-y < -fall) return vec3(letter(next, vec2(q.x, q.y / -fall), soft), mix(1.5, 1., -fall), 1.);
    return vec3(letter(was, q, soft), mix(1., .45, smoothstep(.3, 1., k)), 1.);
  }
  return vec3(0., 1., 0.);
}`
