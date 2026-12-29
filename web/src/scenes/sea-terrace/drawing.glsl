/** A bulb of the string: how far it swings at this point. */
float bulb(vec2 p, vec2 top, float k) {
  vec2 r = (p - top - vec2(0., 34.)) / vec2(27., 46.);
  return (1. - smoothstep(.55, 1., length(r))) * smoothstep(0., 60., p.y - top.y) * (2.6 * sin(t * 1.25 + k * 1.9) + 1.4 * drift(t * .6 + k));
}
vec3 drawing(vec2 p) {
  vec3 a = at(soft, p).rgb, b = at(more, p).rgb;
  vec2 d = vec2(0., breath(4.9) * 1.5 * a.r * (1. - smoothstep(380., 500., p.y))) + nod(p, vec2(455., 300.), .55) * a.g;
  // her hair in the wind: a wave that runs from the head to the ends
  vec2 r = p - vec2(388., 215.);
  float far = clamp(length(r) / 92., 0., 1.);
  d += a.b * far * far * (.7 + .3 * drift(t * .4)) * vec2(1.6 * sin(t * 2.1 - far * 3.4 + 1.), 5.2 * sin(t * 2.1 - far * 4.2));
  d.x += bulb(p, vec2(192., -14.), 0.) + bulb(p, vec2(311., 22.), 1.) + bulb(p, vec2(440., 46.), 2.) + bulb(p, vec2(567., 62.), 3.);
  d.x += bulb(p, vec2(650., 54.), 4.) + bulb(p, vec2(765., 42.), 5.) + bulb(p, vec2(883., 12.), 6.) + bulb(p, vec2(994., -20.), 7.);
  // the plants, more at their tips
  float green = at(cut, p).r;
  d += leaves(p, 2.2) * green * (1. - smoothstep(390., 456., p.y));
  vec2 q = p + d;
  vec3 c = mix(paint(q), part(q), at(more, q).r * blink(4.));
  // clouds
  c = mix(c, flow(p, vec2(1.1, 0.), 16.), b.g * (1. - min(green + a.b, 1.)));
  // the sea: longer and faster waves the nearer they are
  if (b.b > .01) {
    float n = clamp((p.y - 300.) / 210., 0., 1.), wide = mix(26., 90., n);
    vec2 s = vec2(sin(t * .9 + p.y * mix(.55, .11, n)) * mix(1.5, 5., n) + 2. * drift(t * .3), sin(t * 1.15 + p.x * 6.28 / wide + p.y * .07) * mix(.7, 3.2, n) + sin(t * .7 - p.x * 4. / wide) * mix(.3, 1.6, n));
    vec3 sea = mix(flow(p + s * b.b, vec2(-3., 1.) * (.4 + n) * b.b, 5.), paint(p + s * b.b), .35);
    // the sun glitters on it
    vec2 g = vec2(floor(p.x / mix(7., 15., n)), floor(p.y / mix(3., 6., n)));
    float path = glow(p, vec2(629., 400.), vec2(mix(34., 80., n), 130.));
    float light = smoothstep(.72, 1., sin(t * (1.1 + 1.6 * dice(g)) + dice(g + 7.) * 6.28)) * step(.45, dice(g + 3.));
    vec2 e = vec2(fract(p.x / mix(7., 15., n)) - .5, fract(p.y / mix(3., 6., n)) - .5);
    sea += vec3(1., .86, .58) * .75 * light * path * (1. - smoothstep(.15, .5, length(e)));
    c = mix(c, sea, b.b);
  }
  // the sun and the bulbs breathe a little
  c += vec3(1., .80, .45) * .035 * (1. + sin(t * .5)) * glow(p, vec2(629., 270.), vec2(150., 110.));
  return c;
}
