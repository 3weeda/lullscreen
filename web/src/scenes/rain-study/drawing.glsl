vec3 drawing(vec2 p) {
  vec3 a = at(soft, p).rgb;
  float up = breath(4.7) * 1.7;
  vec2 head = nod(p, vec2(480., 345.), 1.);
  vec2 d = vec2(0., up * a.r * (1. - smoothstep(412., 548., p.y))) + head * a.g;
  // the cat breathes, and an ear twitches now and then
  d.y += a.b * breath(3.6) * 2.8 * (1. - smoothstep(590., 668., p.y));
  d.x += smoothstep(.985, 1., sin(t * .37)) * sin(t * 30.) * 1.6 * (1. - smoothstep(4., 20., length(p - vec2(436., 598.))));
  vec2 q = p + d;
  vec3 c = mix(paint(q), part(q), at(more, q).r * blink(1.));
  // the hair hangs from the head and swings a little at its ends
  vec2 hang = p + head + vec2(0., up);
  float end = smoothstep(265., 392., p.y);
  vec2 h = hang + vec2(end * end * (2.6 * sin(t * .9) + 1.3 * drift(t * .5 + 4.)), 0.);
  c = mix(c, part(h), at(cut, h).r);
  h = hang + vec2(smoothstep(312., 402., p.y) * (2.2 * sin(t * .9 - .5) + 1.2 * drift(t * .5 + 14.)), 0.);
  c = mix(c, part(h), at(cut, h).g);
  h = writing(p, vec2(496., 588.), 0.);
  c = mix(c, part(h), at(cut, h).b);
  float glass = at(more, q).b;
  if (glass > .01) {
    // the lights of the town flicker behind the rain
    float warm = smoothstep(.02, .3, c.r - c.b + .1) * smoothstep(330., 350., q.y);
    c *= 1. + warm * .16 * drift(t * 1.3 + floor(q.x / 46.) * 7.);
    float r = rain(q, 17., 620., 34., 1.) * .16 + rain(q, 31., 900., 70., 2.) * .26 + rain(q, 67., 1250., 120., 3.) * .40;
    c = mix(c, vec3(.80, .88, .97), r * glass);
    // drops that burst on the sill
    vec2 g = floor(q / 7.);
    float beat = floor(w * 7. + dice(g) * 9.);
    if (dice(g + beat) > .955) {
      vec2 s = fract(q / 7.) - .5 + .5 * (vec2(dice(g + beat + 3.), dice(g - beat + 5.)) - .5);
      c = mix(c, vec3(.86, .92, 1.), .6 * glass * (1. - smoothstep(.08, .20, length(s))) * smoothstep(405., 440., q.y));
    }
  }
  float lamp = exp(-length((q - vec2(250., 290.)) / vec2(250., 230.)) * 1.6);
  c *= 1. + lamp * .06 * drift(t * 1.1);
  c += vec3(1., .85, .55) * .20 * dust(q, vec2(260., 380.), vec2(120., 90.), 1.) * (1. - glass);
  return c + vec3(1., .6, .25) * .07 * glow(p, vec2(996., 662.), vec2(110., 34.)) * step(640., p.y);
}
