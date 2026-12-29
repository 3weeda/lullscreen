vec3 drawing(vec2 p) {
  vec3 a = at(soft, p).rgb;
  vec2 d = vec2(0., breath(5.2) * 1.6 * a.r * (1. - smoothstep(430., 540., p.y))) + nod(p, vec2(560., 400.), .6) * a.g;
  // the cat on the wall
  d += a.b * (vec2(0., breath(3.6) * 1.5 * (1. - smoothstep(360., 390., p.y))) + nod(p, vec2(1160., 372.), 1.5) * (1. - smoothstep(1150., 1185., p.x)));
  // the notes on the string swing
  float note = at(more, p).r * smoothstep(243., 300., p.y);
  d.x += note * 3. * sin(t * 1.15 + p.x * .035) * (.6 + .4 * drift(t * .3));
  vec2 q = p + d;
  vec3 c = paint(q);
  // the fan: its wings behind the wires, too fast to see one by one
  vec2 f = p - vec2(371., 407.);
  float r = length(f), ring = smoothstep(13.5, 17., r) * (1. - smoothstep(41., 45., r));
  if (ring > 0.) {
    vec3 sum = vec3(0.);
    for (int i = 0; i < 6; i++) {
      float k = w * 9. + float(i) * .22;
      sum += paint(vec2(371., 407.) + vec2(f.x * cos(k) - f.y * sin(k), f.x * sin(k) + f.y * cos(k)));
    }
    c = mix(c, sum / 6., ring * .72);
  }
  // his screens
  float own = at(more, q).g;
  if (own > .01) {
    float row = typed(0.) * 4.;
    vec3 s = code(inside(p, vec2(609., 354.), vec2(702., 352.), vec2(700., 440.), vec2(607., 437.)), 15., 30., row, 1.) * .8;
    s += code(inside(p, vec2(417., 354.), vec2(531., 357.), vec2(531., 440.), vec2(421., 442.)), 15., 34., floor(row / 8.) * 8. + 300., 2.) * .55;
    s += code(inside(p, vec2(715., 361.), vec2(814., 356.), vec2(811., 449.), vec2(711., 441.)), 16., 32., floor(row / 6.) * 6. + 100., 3.) * .55;
    s += code(inside(p, vec2(830., 360.), vec2(930., 362.), vec2(924., 460.), vec2(823., 446.)), 14., 30., t * .35 + 40., 4.) * .5;
    c += s * own;
  }
  c += vec3(.03, .06, .11) * (1. + .5 * drift(t * .6)) * (glow(p, vec2(560., 400.), vec2(80., 60.)) * a.g + glow(p, vec2(700., 505.), vec2(90., 26.)));
  vec2 h = typing(p, vec2(700., 508.), 0.);
  c = mix(c, part(h), at(cut, h).r);
  // the city, the stars and the lamps
  float city = at(more, p).b;
  c *= mix(1., lights(c, p, .45), city);
  if (p.y < 300. && p.x > 445. && p.x < 1085. && city < .1) c *= stars(c, p);
  for (int i = 0; i < 5; i++) {
    float k = float(i);
    vec2 o = k < .5 ? vec2(176., 208.) : k < 1.5 ? vec2(237., 199.) : k < 2.5 ? vec2(299., 225.) : k < 3.5 ? vec2(361., 245.) : vec2(423., 260.);
    c *= 1. + .16 * drift(t * .8 + k * 7.) * glow(p, o, vec2(26.));
  }
  // the neon hums, and once in a while it stutters
  float hum = .5 + .5 * drift(t * .5), n = floor(t / 13.), late = t - n * 13. - 4. - 6. * dice(vec2(n, 5.));
  float out1 = late > 0. && late < .5 ? .55 * step(.5, fract(late * 7.)) : 0.;
  float red = glow(p, vec2(1210., 82.), vec2(90., 85.));
  c *= 1. + red * (.10 * hum - out1 * .6) * smoothstep(.1, .3, c.r);
  c += vec3(.10, .015, .04) * (hum - out1) * (glow(p, vec2(1210., 90.), vec2(170., 130.)) + .6 * glow(p, vec2(1170., 385.), vec2(230., 60.)));
  c = mix(c, vec3(.66, .70, .80), .30 * steam(p, vec2(411., 452.), vec2(30., 95.), 3.));
  return c;
}
