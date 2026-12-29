// What the scenes draw with, on top of noise.ts. The screen savers read this file too, as Metal, so it
// keeps to what both languages know: no arrays, no inout, and no names of only one of them.

float hash(int n, int seed) {
  uint h = uint(n) * 1597334673u ^ uint(seed) * 3812015801u;
  h = (h ^ (h >> 15)) * 2246822519u;
  h = (h ^ (h >> 13)) * 3266489917u;
  return float((h ^ (h >> 16)) >> 8) / 16777216.;
}
// a line that wanders between 0 and 1
float line(float u, int n, int seed) {
  float i = floor(u), f = u - i;
  return mix(hash(int(i) + n, seed), hash(int(i) + n + 1, seed), f * f * (3. - 2. * f));
}
float ridge(float x, float cell, int n, float r, int seed) {
  float u = x / cell + r;
  return line(u, n, seed) * .72 + line(u * 2., n * 2, seed + 1) * .28;
}
// lights out of focus: discs of one size, a little brighter at the rim
// `wide` stretches the discs, for a view that is seen aslant and so squeezed
vec3 lights(vec2 v, float cell, int n, float r, float low, float high, float size, float often, int seed, float wide) {
  float u = v.x / cell + r, at = floor(u);
  vec3 sum = vec3(0.);
  for (int o = -2; o <= 2; o++) {
    int id = int(at) + o + n;
    // they come in groups, as houses do
    float group = line(float(id & 15) / 16., id >> 4, seed + 7);
    if (hash(id, seed) > often * smoothstep(.3, .62, group)) continue;
    float s = size * (.72 + .5 * hash(id, seed + 1));
    vec2 c = vec2((at + float(o) + .5 + (hash(id, seed + 2) - .5) * .9 - r) * cell, mix(low, high, hash(id, seed + 3)));
    float d = length((v - c) / vec2(wide, 1.)) / s;
    if (d > 1.) continue;
    float kind = hash(id, seed + 4), power = .30 + .62 * pow(hash(id, seed + 5), 2.);
    vec3 tone = kind < .62 ? vec3(1., .60, .27) : kind < .88 ? vec3(1., .82, .56) : vec3(.42, .86, .80);
    sum += tone * power * (1. - smoothstep(.86, 1., d)) * (.74 + .26 * d * d * d * d);
  }
  return sum;
}
