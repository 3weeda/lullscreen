/** A window of the town that is lit for a while. */
float lit(vec2 p, vec2 middle, vec2 size, float k) {
  vec2 e = abs(p - middle) - size;
  float on = smoothstep(-.1, .1, sin(t * .05 * (1. + .3 * k) + k * 2.1));
  return on * (1. - smoothstep(-.6, .6, max(e.x, e.y)));
}
vec3 drawing(vec2 p) {
  vec3 a = at(soft, p).rgb;
  vec2 d = vec2(0., breath(5.4) * 1.7 * a.r * (1. - smoothstep(360., 520., p.y))) + nod(p, vec2(470., 310.), .5) * a.g;
  float green = spot(p, vec2(630., 378.), vec2(62., 50.)) * (1. - smoothstep(395., 432., p.y)) + spot(p, vec2(1240., 345.), vec2(56., 56.));
  d += leaves(p, .9) * min(green, 1.);
  vec2 q = p + d;
  vec3 c = mix(paint(q), part(q), at(more, q).r * blink(7.));
  vec2 h = writing(p, vec2(668., 566.), 8.);
  c = mix(c, part(h), at(cut, h).r);
  // the town goes to bed and wakes again, window by window
  float on = lit(p, vec2(779., 361.), vec2(6., 9.), 1.) + lit(p, vec2(808., 361.), vec2(5., 9.), 4.);
  c = mix(c, vec3(1., .80, .46), .62 * min(on, 1.));
  // stars, a thin cloud before the moon, smoke from a chimney
  float sky = step(772., p.x) * step(p.x, 1196.) * (1. - smoothstep(235., 265., p.y)) * smoothstep(-20., 0., p.y - 40. + (p.x - 772.) * .11);
  vec2 g = floor(p / 46.);
  vec2 s = p - (g + .2 + .6 * vec2(dice(g), dice(g + 4.))) * 46.;
  float dark = 1. - smoothstep(.45, .6, c.b);
  c += vec3(.85, .9, 1.) * sky * dark * step(.5, dice(g + 9.)) * (1. - smoothstep(.4, 1.5, length(s))) * (.45 + .45 * sin(t * (.8 + dice(g + 2.)) + dice(g) * 30.));
  float veil = smoothstep(.5, .95, cloud(vec2(p.x / 150. - t * .035, p.y / 34.)) * .65 + cloud(vec2(p.x / 60. - t * .05, p.y / 17. + 7.)) * .35) * glow(p, vec2(1030., 150.), vec2(260., 60.));
  c = mix(c, vec3(.42, .52, .74), .55 * veil * sky);
  c = mix(c, vec3(.62, .70, .86), .22 * steam(vec2(p.x - (268. - p.y) * .25, p.y), vec2(1117., 266.), vec2(40., 120.), 5.));
  c = mix(c, vec3(.93, .92, .90), .44 * steam(p, vec2(739., 452.), vec2(56., 170.), 1.));
  c *= 1. + .035 * drift(t * .9) * glow(p, vec2(700., 560.), vec2(260., 140.));
  return c;
}
