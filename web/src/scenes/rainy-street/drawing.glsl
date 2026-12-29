vec3 drawing(vec2 p) {
  vec3 a = at(soft, p).rgb;
  vec2 d = vec2(0., breath(5.) * 1.6 * a.r * (1. - smoothstep(400., 490., p.y))) + nod(p, vec2(645., 390.), .6) * a.g;
  // the cat sleeps, and the end of its tail does not
  d.y += a.b * breath(4.2) * 2.2 * (1. - smoothstep(585., 625., p.y));
  float tail = glow(p, vec2(161., 672.), vec2(22., 34.)) * smoothstep(632., 690., p.y);
  d.x += tail * 5. * sin(t * .9) * smoothstep(-.2, .6, drift(t * .17));
  vec2 q = p + d;
  float glass = at(more, q).b;
  // the wet street
  float wet = glass * smoothstep(482., 505., p.y + (p.x - 311.) * .16 - 10.);
  float wave = wet * (1.7 * sin(p.y * .42 + t * 2.1) + 1.1 * sin(p.y * .19 - t * 1.3));
  q.x += wave * smoothstep(.8, 1., at(more, q + vec2(wave * 1.6, 0.)).b);
  vec3 c = paint(q);
  float own = at(more, p).g;
  if (own > .01) {
    float row = typed(0.) * 4.;
    vec3 s = code(inside(p, vec2(776., 345.), vec2(931., 350.), vec2(923., 453.), vec2(770., 441.)), 17., 42., row, 5.) * .85;
    s += code(inside(p, vec2(946., 351.), vec2(1106., 359.), vec2(1100., 475.), vec2(941., 456.)), 19., 44., floor(row / 8.) * 8. + 200., 6.) * .6;
    c += s * own;
  }
  c += vec3(.03, .06, .11) * (1. + .5 * drift(t * .6)) * (glow(p, vec2(700., 330.), vec2(26., 70.)) * a.g + glow(p, vec2(850., 500.), vec2(120., 30.)));
  vec2 h = typing(p, vec2(752., 512.), 2.);
  c = mix(c, part(h), at(cut, h).g * .999);
  h = typing(p, vec2(850., 545.), 0.);
  c = mix(c, part(h), at(cut, h).r);
  if (glass > .01) {
    c *= 1. + (lights(c, p, .30) - 1.) * glass;
    // the lamp over the shop
    c *= 1. + glass * .10 * drift(t * 1.4) * glow(p, vec2(118., 440.), vec2(60., 50.));
    c = mix(c, vec3(.55, .68, .88), shower(p) * glass);
  }
  // the lights on the string
  float bulb = smoothstep(.62, .85, c.r) * smoothstep(.16, .30, c.r - c.b) * smoothstep(190., 200., p.y) * (1. - smoothstep(262., 275., p.y)) * smoothstep(705., 720., p.x);
  c *= 1. + bulb * .22 * (cloud(vec2(p.x * .03, t * .5)) * 2. - 1.);
  c *= 1. + .035 * drift(t * .9) * glow(p, vec2(1160., 420.), vec2(150., 130.));
  return c;
}
