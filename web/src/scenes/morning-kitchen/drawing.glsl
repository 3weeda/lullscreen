vec3 drawing(vec2 p) {
  vec3 a = at(soft, p).rgb, b = at(more, p).rgb;
  vec2 d = vec2(0., breath(4.8) * 1.6 * a.r * (1. - smoothstep(330., 480., p.y))) + nod(p, vec2(415., 250.), .8) * a.g;
  // the cat breathes, and an ear twitches
  d.y += a.b * breath(3.4) * 1.3;
  d.x += smoothstep(.98, 1., sin(t * .41 + 1.)) * sin(t * 28.) * 1.5 * spot(p, vec2(1113., 238.), vec2(14., 18.));
  d += leaves(p, 3.) * b.b * (1. - a.b);
  vec2 q = p + d;
  float cat = step(900., p.x);
  vec3 c = mix(paint(q), part(q), at(more, q).r * mix(blink(5.), blink(6.), cat));
  // the shade of the tree outside plays on the wall
  vec2 s = p + leaves(p, 9.);
  float shade = smoothstep(.45, .75, cloud(s / 34. + 3.) * .6 + cloud(s / 15. + 9.) * .4);
  c *= 1. - vec3(.10, .09, .05) * shade * b.g * smoothstep(.62, .9, c.r);
  c += vec3(1., .96, .82) * .05 * b.b * drift(t * .4);
  c = mix(c, vec3(1., .99, .97), .55 * steam(p, vec2(738., 452.), vec2(60., 170.), 3.));
  c += vec3(1., .93, .75) * .16 * dust(p, vec2(700., 300.), vec2(150., 130.), 3.);
  return c;
}
