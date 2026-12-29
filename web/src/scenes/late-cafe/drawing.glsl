vec3 drawing(vec2 p) {
  vec3 a = at(soft, p).rgb;
  vec2 d = vec2(0., breath(5.4) * 1.6 * a.r * (1. - smoothstep(390., 480., p.y))) + nod(p, vec2(455., 335.), .65) * a.g;
  // the cat sleeps, and its tail hangs down
  d.y += a.b * breath(4.4) * 2.2 * (1. - smoothstep(545., 580., p.y)) * (1. - smoothstep(355., 380., p.x) * .7);
  d.x += glow(p, vec2(409., 632.), vec2(22., 30.)) * smoothstep(596., 645., p.y) * 4. * sin(t * .8) * smoothstep(-.2, .6, drift(t * .15 + 4.));
  // the flames
  d.x += glow(p, vec2(784., 398.), vec2(5., 11.)) * 1.3 * drift(t * 2.3) + glow(p, vec2(1176., 447.), vec2(7., 15.)) * 1.8 * drift(t * 2.1 + 5.);
  vec2 q = p + d;
  vec3 c = paint(q);
  c += vec3(.02, .035, .06) * (1. + .6 * drift(t * .7)) * glow(p, vec2(480., 300.), vec2(45., 45.)) * a.g;
  vec2 h = typing(p, vec2(484., 495.), 0.);
  c = mix(c, part(h), at(cut, h).r);
  float glass = at(more, q).b;
  if (glass > .01) {
    c *= 1. + (lights(c, p, .30) - 1.) * glass;
    c = mix(c, vec3(.55, .68, .88), shower(q) * glass * smoothstep(-.02, .06, c.b - c.r));
  }
  // candles and lamps
  c *= 1. + (flame(1.) - 1.) * 1.3 * glow(p, vec2(784., 415.), vec2(80., 60.));
  c *= 1. + (flame(2.) - 1.) * 1.4 * glow(p, vec2(1176., 475.), vec2(130., 90.));
  c *= 1. + .05 * drift(t * .5) * glow(p, vec2(752., 188.), vec2(110., 90.));
  c *= 1. + .035 * drift(t * .4 + 8.) * glow(p, vec2(1060., 100.), vec2(200., 80.));
  c = mix(c, vec3(.80, .76, .74), .30 * steam(p, vec2(1010., 228.), vec2(46., 105.), 3.));
  return c;
}
