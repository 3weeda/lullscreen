vec3 drawing(vec2 p) {
  // the car sways: whoever sits in it sees the land outside go up and down
  vec2 sway = vec2(.7 * sin(t * 1.6) + .5 * drift(t * .8), .6 * drift(t * 2.7 + 5.));
  vec3 a = at(soft, p).rgb;
  vec2 d = vec2(0., breath(5.) * 1.6 * a.r * (1. - smoothstep(330., 440., p.y))) + nod(p, vec2(445., 300.), .7) * a.g;
  vec2 q = p + d;
  vec3 c = mix(paint(q), part(q), at(more, q).r * blink(8.));
  float glass = at(more, p).b;
  if (glass > .003) {
    // the clouds stay, the hills go slowly and the fields fast
    vec3 sky = paint(vec2(p.x, min(p.y, 430.)));
    vec4 far = passing(hills, p + sway * .5, vec2(1500., 555.), -18., 6.);
    sky = mix(sky, mix(far.rgb, vec3(.80, .90, .95), .16), far.a);
    vec4 near = passing(fields, p + sway * 1.6, vec2(1500., 535.), 22., 34.);
    sky = mix(sky, near.rgb, near.a);
    c = mix(c, sky, glass);
  }
  // sun and shade of what the train passes
  float light = drift(t * .7) * .6 + drift(t * 1.9 + 7.) * .4;
  c *= 1. + vec3(.055, .05, .035) * light * (1. - glass) * smoothstep(120., 700., p.x);
  return c + vec3(1., .95, .78) * .16 * dust(p, vec2(650., 330.), vec2(90., 170.), 5.) * (1. - glass);
}
