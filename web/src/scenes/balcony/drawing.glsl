vec3 drawing(vec2 p) {
  vec3 a = at(soft, p).rgb;
  vec2 d = vec2(0., breath(5.2) * 1.6 * a.r * (1. - smoothstep(400., 500., p.y))) + nod(p, vec2(870., 360.), .6) * a.g;
  // two cats
  d.y += a.b * breath(3.7) * 1.3 * (p.x < 600. ? 1. - smoothstep(330., 368., p.y) : 1. - smoothstep(450., 490., p.y));
  d += a.b * (p.x < 600. ? nod(p, vec2(538., 325.), 1.5) * (1. - smoothstep(318., 335., p.y)) : nod(p, vec2(740., 462.), 1.4) * (1. - smoothstep(452., 470., p.y)));
  // the hammock and the leaves in a light wind
  float wind = at(more, p).b;
  if (p.x > 700. && (p.x < 1112. || p.y < 385.)) d.y += wind * smoothstep(1160., 1040., p.x) * 1.6 * sin(t * .7) * (1. - a.r);
  else d += leaves(p, 1.2) * wind * (p.x < 700. ? smoothstep(20., 170., p.x) : smoothstep(520., 420., p.y));
  vec2 q = p + d;
  vec3 c = paint(q);
  vec2 o = p + d;
  c = mix(c, part(o), at(more, o).r * blink(3.));
  vec2 h = typing(p, vec2(768., 502.), 2.);
  c = mix(c, part(h), at(cut, h).g);
  h = typing(p, vec2(813., 518.), 0.);
  c = mix(c, part(h), at(cut, h).r);
  // the city out of focus, and the stars
  float city = at(more, p).g;
  c *= 1. + city * (1. - a.b) * smoothstep(.36, .62, max(c.r, c.g)) * .34 * (cloud(p * .055 + vec2(t * .22, t * .07)) * 2. - 1.);
  if (p.y < 270. && p.x > 300. && p.x < 840. && a.g < .02) c *= stars(c, p);
  // the paper lanterns breathe, each on its own
  for (int i = 0; i < 5; i++) {
    float k = float(i);
    vec2 m = k < .5 ? vec2(62., 100.) : k < 1.5 ? vec2(155., 62.) : k < 2.5 ? vec2(279., 110.) : k < 3.5 ? vec2(968., 112.) : vec2(1065., 135.);
    c *= 1. + .09 * drift(t * .55 + k * 11.) * glow(p, m, vec2(75.));
  }
  // candles
  for (int i = 0; i < 4; i++) {
    float k = float(i);
    vec2 m = k < .5 ? vec2(265., 612.) : k < 1.5 ? vec2(1054., 662.) : k < 2.5 ? vec2(1106., 562.) : vec2(1180., 322.);
    c *= 1. + (flame(k) - 1.) * 1.6 * glow(p, m, vec2(70., 60.));
  }
  c += vec3(.02, .03, .06) * (1. + .5 * drift(t * .7)) * glow(p, vec2(780., 480.), vec2(70., 60.));
  return c;
}
