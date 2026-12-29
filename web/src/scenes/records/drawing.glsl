vec3 drawing(vec2 p) {
  vec3 a = at(soft, p).rgb;
  float up = breath(5.2) * 1.6;
  // she moves with the music, which nobody else hears
  float beat = .011 * sin(t * 2.2) * (.55 + .45 * drift(t * .17));
  vec2 r = p - vec2(462., 312.), head = vec2(-r.y, r.x) * beat;
  vec2 d = vec2(0., up * a.r * (1. - smoothstep(390., 500., p.y))) + head * a.g;
  // curtains and plants in the air of the evening
  d.x += a.b * smoothstep(-40., 150., p.y) * (1. - smoothstep(150., 235., p.y)) * (3.2 * sin(t * .55 + p.x * .02) + 1.8 * drift(t * .35 + p.x * .01));
  float green = spot(p, vec2(70., 230.), vec2(130., 130.)) + spot(p, vec2(130., 430.), vec2(70., 70.)) + spot(p, vec2(622., 210.), vec2(100., 110.)) * step(552., p.x) + spot(p, vec2(752., 330.), vec2(76., 80.)) + spot(p, vec2(1216., 210.), vec2(64., 140.)) + spot(p, vec2(1212., 440.), vec2(60., 70.));
  d += leaves(p, 1.5) * min(green, 1.);
  vec2 q = p + d;
  vec3 c = paint(q);
  vec2 hang = p + head + vec2(0., up);
  float end = smoothstep(275., 348., p.y);
  vec2 h = hang + vec2(end * end * (2.4 * sin(t * 2.2 - .7) * (.55 + .45 * drift(t * .17)) + 1.1 * drift(t * .5 + 4.)), 0.);
  c = mix(c, part(h), at(cut, h).r);
  h = hang + vec2(end * end * (2. * sin(t * 2.2 - 1.) * (.55 + .45 * drift(t * .17)) + drift(t * .5 + 14.)), 0.);
  c = mix(c, part(h), at(cut, h).g);
  // the record turns: a mark on its label, and the light that slides over its grooves
  float turn = t * 3.49;
  vec2 e = (p - vec2(599., 508.)) / vec2(15.5, 5.2);
  vec2 m = e - .62 * vec2(cos(turn), sin(turn));
  c = mix(c, vec3(.45, .20, .16), .85 * (1. - smoothstep(.12, .30, length(m * vec2(1., .7)))) * step(588., p.x));
  e = (p - vec2(606., 510.)) / vec2(43., 16.);
  float ring = length(e), disc = smoothstep(.40, .46, ring) * (1. - smoothstep(.86, .96, ring)) * step(596., p.x);
  c *= 1. + disc * .5 * (sin(2. * turn + 24. * ring) * .25 + .3 * drift(t * 2.));
  // the last sun moves on the wall and in the air
  c *= 1. + vec3(.05, .035, .01) * sin(t * .24) * glow(p, vec2(560., 200.), vec2(620., 300.));
  return c + vec3(1., .80, .50) * .20 * dust(p, vec2(760., 330.), vec2(230., 190.), 4.);
}
