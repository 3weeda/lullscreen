vec3 drawing(vec2 p) {
  vec3 a = at(soft, p).rgb;
  vec2 d = vec2(0., breath(5.) * 1.7 * a.r * (1. - smoothstep(370., 520., p.y))) + nod(p, vec2(350., 300.), .6) * a.g;
  // the cat breathes
  d.y += a.b * breath(3.8) * 2.4 * (1. - smoothstep(500., 556., p.y));
  vec2 q = p + d;
  vec3 c = paint(q);
  // two screens: what is typed now, and a longer file that moves on now and then
  vec2 s = inside(p, vec2(727., 227.), vec2(942., 216.), vec2(934., 439.), vec2(721., 412.));
  float row = typed(0.) * 4.;
  c += code(s, 19., 44., row, 1.) * .62;
  s = inside(p, vec2(512., 234.), vec2(708., 228.), vec2(704., 411.), vec2(508., 395.));
  c += code(s, 24., 46., floor(row / 8.) * 8. + 400., 2.) * .42;
  // the light of the screens on him and on the desk
  float light = .5 + .5 * drift(t * .6);
  c += vec3(.05, .09, .17) * (.55 + .2 * light) * (glow(p, vec2(455., 250.), vec2(60., 110.)) * a.g + glow(p, vec2(690., 500.), vec2(170., 46.)));
  vec2 h = typing(p, vec2(520., 512.), 0.);
  c = mix(c, part(h), at(cut, h).r);
  h = typing(p, vec2(650., 545.), 2.);
  c = mix(c, part(h), at(cut, h).g);
  float glass = at(more, q).b;
  if (glass > .01) {
    // the lights of the city shimmer in the rain
    float warm = smoothstep(.12, .4, max(c.r, c.g)) * smoothstep(250., 280., q.y);
    c *= 1. + warm * .22 * drift(t * 1.1 + floor(q.x / 30.) * 7. + floor(q.y / 30.) * 3.);
    float r = rain(q, 17., 620., 34., 1.) * .12 + rain(q, 31., 900., 70., 2.) * .20 + rain(q, 67., 1250., 120., 3.) * .30;
    c = mix(c, vec3(.55, .68, .88), r * glass);
  }
  c *= 1. + .05 * drift(t * 1.2) * glow(p, vec2(230., 300.), vec2(150., 130.)) * (1. - glass);
  c = mix(c, vec3(.72, .74, .80), .34 * steam(p, vec2(826., 494.), vec2(46., 130.), 3.));
  return c;
}
