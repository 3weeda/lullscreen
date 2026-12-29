vec3 drawing(vec2 p) {
  vec3 a = at(soft, p).rgb, b = at(more, p).rgb;
  vec2 d = vec2(0., breath(4.6) * 1.6 * a.r * (1. - smoothstep(300., 440., p.y))) + nod(p, vec2(420., 250.), .8) * a.g;
  d += leaves(p, 2.8) * b.b;
  d += leaves(p, 1.) * spot(p, vec2(840., 350.), vec2(44., 34.));
  vec2 q = p + d;
  vec3 c = mix(paint(q), part(q), at(more, q).r * blink(9.));
  c += vec3(1., .96, .80) * .05 * b.b * drift(t * .4);
  // the flame under the pan
  float fire = .5 + .5 * drift(t * 9. + floor(p.x / 9.) * 3.);
  c += vec3(.10, .30, .75) * .55 * fire * smoothstep(.02, .2, c.b - c.r) * spot(p, vec2(602., 562.), vec2(70., 14.));
  // steam from the pan and from the pot
  c = mix(c, vec3(1., .98, .95), .62 * steam(p, vec2(622., 505.), vec2(104., 270.), 2.));
  c = mix(c, vec3(1., .98, .95), .40 * steam(p, vec2(655., 508.), vec2(80., 220.), 6.));
  c = mix(c, vec3(1., .98, .96), .42 * steam(p, vec2(206., 424.), vec2(60., 130.), 8.));
  return c + vec3(1., .93, .75) * .18 * dust(p, vec2(790., 260.), vec2(140., 120.), 6.);
}
