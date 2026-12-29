// What the drawn scenes move with. The screen savers read this file too, as Metal, so it keeps to what both
// languages know: no arrays, no inout, no globals. Every place is in points of the drawing, 1280 by 720, from
// its top left. A scene's own drawing.glsl holds `vec3 drawing(vec2 p)`.
//
// The pictures: base (what is behind the cut parts), parts (what is cut out, and the closed eyes)
// The masks:    cut (three parts that move as whole pieces), soft (r the breath, g the head, b the scene's own)
//               more (r the closed eyes, g the scene's own, b the window glass)
// The times:    t in seconds, w the same but back at 0 every 600 s, for what runs fast and would lose precision

vec4 at(sampler2D s, vec2 p) { return pic(s, vec2(p.x / 1280., 1. - p.y / 720.)); }
vec3 paint(vec2 p) { return at(base, p).rgb; }
vec3 part(vec2 p) { return at(parts, p).rgb; }

float dice(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
/** Wanders between -1 and 1. */
float drift(float x) {
  float i = floor(x), f = fract(x);
  return mix(dice(vec2(i, 3.)), dice(vec2(i + 1., 3.)), f * f * (3. - 2. * f)) * 2. - 1.;
}
/** Soft spots between 0 and 1. */
float cloud(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(dice(i), dice(i + vec2(1., 0.)), f.x), mix(dice(i + vec2(0., 1.)), dice(i + vec2(1., 1.)), f.x), f.y);
}
/** 1 inside the ellipse, 0 outside its soft rim. */
float spot(vec2 p, vec2 middle, vec2 size) { return smoothstep(1., .4, length((p - middle) / size)); }
/** A glow round a point. */
float glow(vec2 p, vec2 middle, vec2 size) { vec2 e = (p - middle) / size; return exp(-dot(e, e)); }

// ---------- people ----------
/** In and out once each `every` seconds, with a rest at both ends. */
float breath(float every) {
  float k = .5 - .5 * cos(6.2832 * t / every);
  return k * k * (3. - 2. * k);
}
float lid(float x) { return x < 0. || x > .24 ? 0. : x < .06 ? x / .06 : x < .14 ? 1. : (.24 - x) / .10; }
/** Eyes close for a moment every few seconds, now and then twice. */
float blink(float seed) {
  if (shut > .5) return 1.;
  float n = floor(t / 4.3), k = dice(vec2(n, seed)), s = t - n * 4.3 - .6 - k * 3.;
  return max(lid(s), k > .72 ? lid(s - .36) : 0.);
}
/** How far a head has turned round its neck, and the way that takes a point near it. */
vec2 nod(vec2 p, vec2 neck, float much) {
  float a = much * (.009 * sin(t * 1.1) * (.6 + .4 * drift(t * .13)) + .010 * drift(t * .21 + 9.));
  vec2 r = p - neck;
  return vec2(-r.y, r.x) * a;
}
/** Where a hand that writes was before it turned in its wrist: small strokes along a line, a rest, and back. */
vec2 writing(vec2 p, vec2 wrist, float seed) {
  float turn = (t + seed) - 12. * floor((t + seed) / 12.), busy = smoothstep(.3, 1.2, turn) * (1. - smoothstep(7.6, 8.6, turn));
  float along = smoothstep(.3, 8.4, turn) - smoothstep(9., 11.4, turn);
  float lift = smoothstep(8.8, 9.6, turn) * (1. - smoothstep(10.8, 11.6, turn));
  float a = (along - .5) * .030 + busy * (.0065 * sin(t * 9.2) + .0045 * sin(t * 14.3 + 1.)) - .012 * lift;
  vec2 r = p - wrist;
  return p + vec2(-r.y, r.x) * a;
}

// ---------- air ----------
/** Steam in two ribbons, as a brush would draw it. `foot` is where it starts, `size` how wide and tall it gets. */
float steam(vec2 p, vec2 foot, vec2 size, float seed) {
  float v = (foot.y - p.y) / size.y, sum = 0.;
  if (v < 0. || v > 1.) return 0.;
  for (int i = 0; i < 2; i++) {
    float k = float(i), s = seed + k * 5.3, grow = .25 + .75 * v;
    float x = (p.x - foot.x) / size.x - (k - .5) * .34;
    x -= grow * (.30 * sin(v * 6.5 - t * .85 + s) + .16 * sin(v * 11. - t * 1.25 + s * 2.) + .10 * drift(t * .3 + s)) * smoothstep(0., .3, v);
    float wide = (.055 + .13 * v) * (.65 + .6 * cloud(vec2(v * 5. - t * .45, s)));
    float edge = 1. - smoothstep(wide * .55, wide, abs(x));
    sum += edge * (.35 + .65 * cloud(vec2(v * 3.2 - t * .5 + s, x * 2. + s))) * (.75 - .25 * k);
  }
  return min(sum, 1.) * smoothstep(0., .10, v) * (1. - smoothstep(.45, 1., v));
}
/** Specks that float in warm light, inside an ellipse. */
float dust(vec2 p, vec2 middle, vec2 size, float seed) {
  float sum = 0.;
  for (int i = 0; i < 10; i++) {
    float k = float(i) + seed * 17.;
    vec2 s = vec2(dice(vec2(k, 1.)) + .06 * sin(t * .21 + k * 2.), fract(dice(vec2(k, 2.)) - w * .005 * (1. + floor(2. * dice(vec2(k, 3.)))))) * 2. - 1.;
    sum += (1. - smoothstep(.4, 1.7, length(p - middle - s * size))) * (.5 + .5 * sin(t * .7 + k)) * (1. - smoothstep(.6, 1., abs(s.y)));
  }
  return sum;
}
/** Rain in one depth. */
float rain(vec2 p, float wide, float fast, float tall, float id) {
  p.x += p.y * .035;
  float n = floor(p.x / wide), k = dice(vec2(n, id)), way = p.y - w * fast * (.85 + .3 * k) + k * 3000.;
  float gap = tall * (3.5 + 4. * k), m = floor(way / gap), z = dice(vec2(n + 7. * id, m));
  float x = (fract(p.x / wide) - .15 - .7 * z) * wide, y = fract(way / gap) * gap / (tall * (.5 + z));
  return (1. - smoothstep(.3, 1.1, abs(x))) * smoothstep(0., .5, y) * (1. - smoothstep(.92, 1., y)) * step(.25, z);
}
/** Snow in one depth: cells of `cell` points, one flake in most of them. */
float snow(vec2 p, float cell, float fast, float size, float id) {
  p.x += 9. * sin(p.y * .012 + t * .35 + id) + t * 3. * id - floor(t * 3. * id / 6400.) * 6400.;
  float n = floor(p.x / cell), k = dice(vec2(n, id + 20.));
  float y = p.y - w * fast * (.8 + .4 * k) + k * 900., m = floor(y / cell), z = dice(vec2(n + 13. * id, m));
  vec2 s = vec2(fract(p.x / cell), fract(y / cell)) - .5;
  s -= (vec2(z, dice(vec2(m, n + id))) - .5) * .7;
  s.x += .08 * sin(t * 1.3 + z * 40.);
  float r = size * (.55 + .7 * z) / cell;
  return (1. - smoothstep(r * .45, r, length(s))) * step(.3, z);
}

// ---------- the drawing's own paint, moved ----------
/** Paint that keeps flowing `way` points a second: two copies half a turn apart that fade into each other. */
vec3 flow(vec2 p, vec2 way, float every) {
  float a = fract(t / every), b = fract(a + .5), k = abs(a * 2. - 1.);
  return mix(paint(p - way * (a - .5) * every), paint(p - way * (b - .5) * every), k);
}
/** How leaves move in a light wind, in points. */
vec2 leaves(vec2 p, float much) {
  float gust = .55 + .45 * drift(t * .23 + p.x * .002);
  return much * gust * vec2(sin(t * 1.05 + p.x * .021 + p.y * .013) + .45 * sin(t * 2.3 + p.x * .06 - p.y * .04), .5 * sin(t * 1.3 + p.x * .034));
}
/** A long picture that passes by: `size` its width and height on the drawing, `top` where it begins, `turns` how
    often it comes round in 600 s. */
vec4 passing(sampler2D s, vec2 p, vec2 size, float top, float turns) {
  float y = (p.y - top) / size.y;
  if (y < 0. || y > .995) return vec4(0.);
  return wrapped(s, vec2(fract(p.x / size.x + fract(w * turns / 600.)), 1. - y));
}

/** How lamps and lit windows far away shimmer: more or less than 1, for paint `c` that is bright and warm. */
float lights(vec3 c, vec2 p, float much) {
  float lit = smoothstep(.42, .68, max(c.r, c.g)) * step(c.b, c.r + .08);
  return 1. + lit * much * (cloud(p * .045 + vec2(t * .16, t * .05)) * 2. - 1.);
}
/** Stars that twinkle: more or less than 1, for the light dots in dark paint. */
float stars(vec3 c, vec2 p) {
  return 1. + smoothstep(.30, .5, c.r) * smoothstep(-.02, .03, c.b - c.r) * .75 * (cloud(p * .11 + vec2(t * .55, 0.)) * 2. - 1.);
}
/** How bright a flame is, round 1. */
float flame(float seed) { return 1. + .10 * drift(t * 3.1 + seed * 9.) + .05 * drift(t * 7.3 + seed * 5.); }
/** Rain that a wind drives, in three depths. */
float shower(vec2 p) {
  vec2 q = vec2(p.x + p.y * .19, p.y);
  return rain(q, 17., 620., 34., 1.) * .14 + rain(q, 31., 900., 70., 2.) * .22 + rain(q, 67., 1250., 120., 3.) * .32;
}

// ---------- people who program ----------
/** How far a round of typing is: 9 seconds of keys and 3 of thought, in rounds. */
float typed(float seed) {
  float r = t / 12. + seed, n = floor(r);
  return n + min((r - n) / .75, 1.);
}
/** Where a hand on the keys was before it moved: it taps, and wanders a little over the keys. */
vec2 typing(vec2 p, vec2 wrist, float seed) {
  float r = fract(t / 12.), busy = smoothstep(0., .03, r) * (1. - smoothstep(.72, .76, r));
  float tap = sin(t * 15. + seed) * sin(t * 6.3 + seed * 2.), a = busy * (.014 * tap + .010 * drift(t * 1.7 + seed));
  vec2 d = p - wrist;
  return p + vec2(-d.y, d.x) * a + vec2(busy * 1.1 * drift(t * 1.1 + seed * 3.), 0.) * smoothstep(8., 40., length(d));
}
float crossed(vec2 a, vec2 b) { return a.x * b.y - a.y * b.x; }
/** Where a point is inside four corners, from the top left and with the clock: 0 to 1 to the right and down. */
vec2 inside(vec2 p, vec2 a, vec2 b, vec2 c, vec2 d) {
  vec2 e = b - a, f = d - a, g = a - b + c - d, h = p - a;
  float k2 = crossed(g, f), k1 = crossed(e, f) + crossed(h, g), k0 = crossed(h, e);
  float q = -.5 * (k1 + sign(k1) * sqrt(max(k1 * k1 - 4. * k0 * k2, 0.))), v = k0 / q;
  return vec2((h.x - f.x * v) / (e.x + g.x * v), v);
}
/** Code on a screen, too small to read: `q` from inside(), so many `rows`, and `done` rows typed so far. */
vec3 code(vec2 q, float rows, float wide, float done, float seed) {
  vec2 m = (q - vec2(.05, .04)) / vec2(.92, .92);
  if (m.x < 0. || m.x > 1. || m.y < 0. || m.y > 1.) return vec3(0.);
  float now = floor(done), up = now - rows + 2. + smoothstep(0., .12, done - now);
  float y = m.y * rows + up, n = floor(y), x = m.x * wide, k = dice(vec2(n, seed));
  float line = smoothstep(.16, .30, y - n) * (1. - smoothstep(.62, .76, y - n));
  // the number of the row
  vec3 c = vec3(.30, .36, .50) * .5 * line * step(.4, x) * step(x, 1.4 + step(.5, k)) * step(n, now);
  float indent = 4. + 2. * floor(dice(vec2(floor(n / 3.), seed + 1.)) * 3.) + 2. * step(.6, k), at = indent;
  float end = n < now ? 999. : indent + (done - now) * 26.;
  if (n > now || (k < .13 && n < now)) return c;
  for (int i = 0; i < 5; i++) {
    float j = dice(vec2(n * 7. + float(i), seed + 2.)), size = 2. + floor(j * 7.);
    if (i > 1 && dice(vec2(n, float(i) + seed)) < .32) break;
    float ink = smoothstep(at, at + .3, x) * (1. - smoothstep(at + size - .3, at + size, x)) * step(x, end) * step(x, wide);
    vec3 hue = j < .3 ? vec3(.42, .62, .86) : j < .55 ? vec3(.70, .74, .84) : j < .72 ? vec3(.40, .72, .66) : j < .88 ? vec3(.86, .66, .42) : vec3(.68, .52, .80);
    c += hue * ink * line * (.62 + .38 * dice(vec2(floor(x), n)));
    at += size + 1.;
  }
  // the cursor
  if (n == now) c += vec3(.9, .85, .75) * smoothstep(end, end + .2, x) * (1. - smoothstep(end + .8, end + 1., x)) * step(.1, y - n) * step(y - n, .85) * step(-.2, sin(t * 5.));
  return c;
}
