vec3 drawing(vec2 p) {
  // the car sways: whoever sits in it sees the land outside go up and down
  vec2 sway = vec2(.7 * sin(t * 1.7) + .5 * drift(t * .8), .6 * drift(t * 2.6 + 5.));
  vec3 a = at(soft, p).rgb;
  vec2 d = vec2(0., breath(5.1) * 1.6 * a.r * (1. - smoothstep(400., 560., p.y))) + nod(p, vec2(470., 330.), .55) * a.g;
  vec2 q = p + d;
  vec3 c = mix(paint(q), part(q), at(more, q).r * blink(2.));
  float glass = at(more, p).b;
  if (glass > .003) {
    // the sky stays, the far hills go slowly and the near fields fast
    vec3 sky = paint(vec2(p.x, min(p.y, 456.)));
    sky = mix(sky, flow(p, vec2(1.6, 0.), 14.), smoothstep(1., 1.4, length((p - vec2(1063., 102.)) / 84.)) * smoothstep(770., 800., p.x) * smoothstep(40., 60., p.y) * (1. - smoothstep(175., 205., p.y)) * (1. - smoothstep(1150., 1176., p.x)));
    vec4 far = passing(hills, p + sway * .5, vec2(1560., 577.), -64., 5.);
    sky = mix(sky, far.rgb, far.a);
    vec4 near = passing(fields, p + sway * 1.6, vec2(1720., 634.), 22., 27.);
    // the moon lies on the fields
    near.rgb += vec3(.16, .20, .30) * near.a * glow(p, vec2(1063., 330.), vec2(150., 46.));
    sky = mix(sky, near.rgb, near.a);
    // the lamp in the pane
    sky += vec3(1., .72, .36) * .10 * glow(p, vec2(790., 215.), vec2(46., 60.));
    c = mix(c, sky, glass);
  }
  // now and then a light outside passes over the p
  float pass = fract(w / 24.) * 24. - 9.;
  c += vec3(1., .86, .62) * .10 * glow(p, vec2(1500. - pass * 620., 330.), vec2(120., 420.)) * (1. - glass) * step(0., pass);
  c *= 1. + .05 * drift(t * 1.4) * glow(p, vec2(648., 250.), vec2(230., 230.));
  c = mix(c, vec3(.96, .93, .88), .42 * steam(p, vec2(790., 528.), vec2(44., 120.), 1.));
  return c;
}
