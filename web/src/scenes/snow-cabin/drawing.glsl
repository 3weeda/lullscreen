vec3 drawing(vec2 p) {
  vec3 a = at(soft, p).rgb;
  vec2 d = vec2(0., breath(5.3) * 1.6 * a.r * (1. - smoothstep(380., 500., p.y))) + nod(p, vec2(455., 310.), .7) * a.g;
  vec2 q = p + d;
  vec3 c = mix(paint(q), part(q), at(more, q).r * blink(3.));
  vec2 h = writing(p, vec2(430., 566.), 5.);
  c = mix(c, part(h), at(cut, h).r);
  float glass = at(more, q).b;
  if (glass > .01) {
    // smoke from the chimney of the other cabin
    vec2 s = vec2(p.x + (165. - p.y) * .22, p.y);
    c = mix(c, vec3(.80, .85, .94), .34 * steam(s, vec2(1075., 163.), vec2(58., 150.), 4.) * glass);
    // somebody walks by behind its window
    c *= 1. - .10 * glow(p, vec2(1012., 273.), vec2(26., 20.)) * (.5 + .5 * drift(t * .5));
    float f = snow(p, 26., 26., 2.1, 1.) * .62 + snow(p, 44., 40., 3.4, 2.) * .8 + snow(p, 86., 62., 5.6, 3.) * .92;
    c = mix(c, vec3(.95, .97, 1.), min(f, 1.) * glass);
  }
  // the lantern
  float fire = .6 * drift(t * 3.1) + .4 * drift(t * 7.7 + 3.);
  c *= 1. + (.10 * fire) * glow(p, vec2(748., 505.), vec2(300., 190.)) * (1. - glass);
  c += vec3(1., .70, .30) * (.05 + .05 * fire) * glow(p, vec2(748., 505.), vec2(60., 60.));
  c = mix(c, vec3(.97, .90, .80), .46 * steam(p, vec2(751., 428.), vec2(52., 130.), 2.) * (1. - glass * .4));
  c = mix(c, vec3(.97, .92, .86), .30 * steam(p, vec2(774., 620.), vec2(46., 96.), 7.));
  return c + vec3(1., .80, .50) * .16 * dust(p, vec2(690., 420.), vec2(110., 80.), 2.) * (1. - glass);
}
