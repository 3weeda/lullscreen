vec3 drawing(vec2 p) {
  vec3 a = at(soft, p).rgb;
  vec2 d = vec2(0., breath(5.2) * 1.5 * a.r * (1. - smoothstep(420., 490., p.y))) + nod(p, vec2(835., 392.), .7) * a.g;
  d.y += a.b * breath(3.9) * 1.8 * (1. - smoothstep(655., 690., p.y));
  // the hanging leaves
  d += leaves(p, 2.2) * at(more, p).g * smoothstep(95., 260., p.y + 60. * step(p.x, 560.));
  float far = at(more, p).b;
  // the pond
  float pond = far * smoothstep(478., 510., p.y + (p.x - 400.) * .03);
  float wave = pond * (1. - smoothstep(528., 552., p.y)) * (1.9 * sin(p.y * .38 + t * 1.3) + 1.2 * sin(p.y * .17 - t * .8));
  d.x += wave * at(more, p + vec2(wave * 1.6, 0.)).b;
  vec2 q = p + d;
  vec3 c = paint(q);
  c = mix(c, part(q), at(more, q).r * blink(7.));
  c *= 1. + (lights(c, p, .22) - 1.) * far;
  if (p.y < 300. && p.x > 385. && far + a.g < .02) c *= 1. + (stars(c, p) - 1.) * smoothstep(0., .1, c.b - c.r);
  // the fog goes by, low over the grass and the water
  float low = smoothstep(300., 440., p.y) * (1. - smoothstep(520., 575., p.y));
  float fog = cloud(vec2(p.x * .006 - t * .055, p.y * .016)) * .6 + cloud(vec2(p.x * .014 - t * .09, p.y * .034 + 5.)) * .4;
  c = mix(c, vec3(.42, .60, .74), far * low * smoothstep(.34, .85, fog) * .42);
  // the lamp
  float lamp = 1. + .05 * drift(t * .9) + .03 * drift(t * 3.7);
  c *= 1. + (lamp - 1.) * 1.6 * glow(p, vec2(275., 165.), vec2(130., 130.));
  // fireflies over the grass and the pond: each wanders slowly, lights up and fades
  for (int i = 0; i < 16; i++) {
    float k = float(i), z = dice(vec2(k, 11.)), near = step(9.5, k);
    vec2 home = vec2(mix(320., 700., dice(vec2(k, 12.))), mix(395., 545., z));
    // the near ones are larger, and keep to the open grass
    if (near > .5) home = vec2(mix(315., 620., dice(vec2(k, 13.))), mix(500., 665., z));
    home += vec2(38. * sin(t * (.11 + .06 * z) + k * 2.4) + 13. * sin(t * .37 + k * 5.), 20. * sin(t * (.15 + .05 * z) + k * 1.7) + 7. * sin(t * .49 + k * 3.));
    float turn = fract(t / (5.5 + 4. * z) + k * .37), shine = smoothstep(0., .10, turn) * (1. - smoothstep(.14, .52, turn));
    float r = length(p - home), size = mix(.75, 1.25, near) * (.8 + .4 * z);
    if (r < 40.) {
      float seen = mix(far, 1., near) * shine;
      c += vec3(.62, .58, .16) * seen * exp(-r * r / (110. * size * size)) * .55;
      c = mix(c, vec3(1., .96, .62), seen * (1. - smoothstep(.7 * size, 2.1 * size, r)));
    }
  }
  // the light of what he reads
  c += vec3(.05, .08, .13) * (1. + .5 * drift(t * .5)) * (glow(p, vec2(800., 375.), vec2(24., 30.)) * a.g + .6 * glow(p, vec2(745., 470.), vec2(28., 22.)));
  return c;
}
