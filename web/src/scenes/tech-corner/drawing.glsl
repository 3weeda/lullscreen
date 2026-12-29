vec3 drawing(vec2 p) {
  vec3 a = at(soft, p).rgb;
  vec2 d = vec2(0., breath(5.) * 1.6 * a.r * (1. - smoothstep(380., 470., p.y))) + nod(p, vec2(505., 335.), .6) * a.g;
  // the cat dozes
  d.y += a.b * breath(4.) * 2. * (1. - smoothstep(590., 650., p.y));
  d += a.b * nod(p, vec2(1150., 585.), 1.3) * (1. - smoothstep(560., 595., p.y));
  d += leaves(p, .8) * spot(p, vec2(1150., 185.), vec2(95., 75.));
  vec2 q = p + d;
  vec3 c = paint(q);
  float own = at(more, p).g;
  if (own > .01) {
    float row = typed(0.) * 4.;
    vec3 s = code(inside(p, vec2(608., 253.), vec2(781., 253.), vec2(776., 377.), vec2(606., 355.)), 19., 46., row, 8.) * .85;
    // the other one shows what the machines say
    s += code(inside(p, vec2(794., 255.), vec2(947., 256.), vec2(939., 401.), vec2(788., 372.)), 20., 42., t * .8 + 60., 9.) * vec3(.45, .85, .60);
    c += s * own;
  }
  c += vec3(.03, .06, .10) * (1. + .5 * drift(t * .6)) * (glow(p, vec2(560., 280.), vec2(26., 60.)) * a.g + glow(p, vec2(740., 440.), vec2(120., 30.)));
  vec2 h = typing(p, vec2(603., 440.), 2.);
  c = mix(c, part(h), at(cut, h).g);
  h = typing(p, vec2(709., 487.), 0.);
  c = mix(c, part(h), at(cut, h).r);
  // the lights of the servers
  if (p.x > 20. && p.x < 212. && p.y > 205. && p.y < 645.) {
    float lit = smoothstep(.14, .3, max(c.r, c.g) - c.b) * smoothstep(.38, .55, max(c.r, c.g));
    vec2 n = floor(p / vec2(9., 11.));
    float k = dice(n), on = step(.38, dice(vec2(k * 91., floor(t * (1.2 + 3. * k) + k * 9.))));
    c *= 1. + lit * (on * 1.1 - .65);
  }
  // the old screen hums
  float tube = step(304., p.x) * step(p.x, 368.) * step(266., p.y) * step(p.y, 320.);
  c *= 1. + tube * (.07 * drift(t * 2.6) + .05 * sin(p.y * 1.3 - t * 5.));
  // the moon, a cloud before it, and the stars
  vec2 m = (p - vec2(938., 172.)) / vec2(112., 126.);
  float sky = (1. - smoothstep(.93, 1., length(m))) * (1. - own) * step(p.y, 252.);
  if (sky > 0.) {
    float moon = 1. - smoothstep(34., 40., length(p - vec2(946., 118.)));
    c *= 1. + (stars(c, p) - 1.) * sky * (1. - moon);
    float veil = smoothstep(.5, .85, cloud(vec2(p.x * .012 - t * .05, p.y * .03)) * .7 + cloud(vec2(p.x * .03 - t * .08, p.y * .07)) * .3);
    c = mix(c, vec3(.16, .30, .36), veil * sky * .55);
  }
  c *= 1. + .03 * drift(t * .7) * glow(p, vec2(330., 220.), vec2(180., 90.));
  return c;
}
