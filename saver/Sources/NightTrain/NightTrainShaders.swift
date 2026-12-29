/// The shaders of web/src/scenes/night-train in Metal. Keep the numbers the same.
let nightTrainShaders = """
struct Train {
  float4 light;      // of the passing lamps from the left, the middle and the right; where one stands
  float4 window;     // its depth, half its width, and its lower and upper edge
  float4 layers[7];  // whole cells passed and the rest: far hills, hills, village, houses, fields, road, trees
  float4 cards[14];
  float4 state[14];
};
constant float3 LAMP = float3(1., .76, .46);

// ---------- the country outside ----------
static float hash(int n, int seed) {
  uint h = as_type<uint>(n) * 1597334673u ^ as_type<uint>(seed) * 3812015801u;
  h = (h ^ (h >> 15)) * 2246822519u;
  h = (h ^ (h >> 13)) * 3266489917u;
  return float((h ^ (h >> 16)) >> 8) / 16777216.;
}
// a line that wanders between 0 and 1
static float line(float u, int n, int seed) {
  float i = floor(u), f = u - i;
  return mix(hash(int(i) + n, seed), hash(int(i) + n + 1, seed), f * f * (3. - 2. * f));
}
static float ridge(float x, float cell, int n, float r, int seed) {
  float u = x / cell + r;
  return line(u, n, seed) * .72 + line(u * 2., n * 2, seed + 1) * .28;
}
// lights out of focus: discs of one size, a little brighter at the rim
static float3 lights(float2 v, float cell, int n, float r, float low, float high, float size, float often, int seed) {
  float u = v.x / cell + r, at = floor(u);
  float3 sum = float3(0.);
  for (int o = -2; o <= 2; o++) {
    int id = int(at) + o + n;
    // they come in groups, as houses do
    float group = line(float(id & 15) / 16., id >> 4, seed + 7);
    if (hash(id, seed) > often * smoothstep(.3, .62, group)) continue;
    float s = size * (.72 + .5 * hash(id, seed + 1));
    float2 c = float2((at + float(o) + .5 + (hash(id, seed + 2) - .5) * .9 - r) * cell, mix(low, high, hash(id, seed + 3)));
    float d = length(v - c) / s;
    if (d > 1.) continue;
    float kind = hash(id, seed + 4), power = .30 + .62 * pow(hash(id, seed + 5), 2.);
    float3 tone = kind < .62 ? float3(1., .60, .27) : kind < .88 ? float3(1., .82, .56) : float3(.42, .86, .80);
    sum += tone * power * (1. - smoothstep(.86, 1., d)) * (.74 + .26 * d * d * d * d);
  }
  return sum;
}

fragment float4 outsideFragment(Flat v_ [[stage_in]], constant Scene &s [[buffer(1)]], constant Train &t [[buffer(2)]]) {
  float3 dir = v_.world - s.cam.xyz;
  float2 v = dir.xz / dir.y;
  float up = clamp((v.y + .005) / .13, 0., 1.);
  float3 c = mix(float3(.150, .290, .395), float3(.075, .165, .250), pow(up, .8));
  // thin high cloud, lit by the moon
  float cloud = noise(float2(v.x * 5. + s.cam.w * .004, v.y * 26.)) + .5 * noise(float2(v.x * 13. + s.cam.w * .009, v.y * 60.) + 40.);
  float2 toMoon = v - float2(.172, .080);
  float moon = length(toMoon);
  c += float3(.16, .20, .22) * exp(-moon / .045);
  c += float3(.05, .06, .065) * smoothstep(-.1, .7, cloud) * (.4 + exp(-moon / .08));
  c = mix(c, float3(.93, .92, .87), (1. - smoothstep(.0175, .0205, moon)));

  float top = -.002 + .026 * ridge(v.x, .3, int(t.layers[0].x), t.layers[0].y, 11);
  c = mix(c, float3(.080, .190, .265), (1. - smoothstep(-.004, .004, v.y - top)));
  top = -.022 + .030 * ridge(v.x, .14, int(t.layers[1].x), t.layers[1].y, 23);
  float3 slope = mix(float3(.040, .115, .165), float3(.058, .145, .200), smoothstep(-.06, .0, v.y));
  c = mix(c, slope, (1. - smoothstep(-.005, .005, v.y - top)));
  c += (1. - c) * lights(v, .012, int(t.layers[2].x), t.layers[2].y, -.030, -.004, .0068, .62, 31);
  c += (1. - c) * lights(v, .022, int(t.layers[3].x), t.layers[3].y, -.050, -.022, .0098, .5, 47);
  top = -.066 + .024 * ridge(v.x, .06, int(t.layers[4].x), t.layers[4].y, 59);
  c = mix(c, float3(.022, .072, .106), (1. - smoothstep(-.008, .008, v.y - top)) * .93);
  c += (1. - c) * lights(v, .075, int(t.layers[5].x), t.layers[5].y, -.078, -.040, .0150, .34, 67);
  top = -.112 + .060 * pow(ridge(v.x, .05, int(t.layers[6].x), t.layers[6].y, 83), 1.6);
  c = mix(c, float3(.010, .034, .052), (1. - smoothstep(-.012, .012, v.y - top)) * .92);

  // a lamp by the track, on its post
  float2 to = v - float2(t.light.w, .034);
  c = mix(c, float3(.012, .030, .044), (1. - smoothstep(.003, .010, abs(to.x))) * (1. - smoothstep(-.02, .0, to.y)) * .62);
  float d = length(to);
  c += (1. - c) * LAMP * exp(-d / .060) * .46;
  c = mix(c, float3(1., .74, .40), (1. - smoothstep(.0178, .0205, d)) * (.90 + .10 * pow(d / .0205, 4.)));
  // half a step of noise keeps the dark sky free of bands
  c += (fract(sin(dot(v_.clip.xy, float2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  return float4(c, 1.);
}

// ---------- the cards ----------
static float letter(texture2d<float> letters, float c, float2 q, float soft) {
  if (abs(q.x) > .5 || abs(q.y) > .5) return 0.;
  float2 cell = float2(fmod(c, 8.), floor(c / 8.));
  return letters.sample(smooth, (cell + float2(q.x, -q.y) + .5) / float2(8., 5.), level(soft)).r;
}

// how much ink is at p, how light the card is there, and whether there is a card at all
static float3 board(constant Train &t, texture2d<float> letters, float2 p, float soft) {
  for (int i = 0; i < 14; i++) {
    float2 q = (p - t.cards[i].xy) / t.cards[i].zw;
    if (abs(q.x) > .5 || abs(q.y) > .5) continue;
    float was = t.state[i].x, next = t.state[i].y, k = clamp(t.state[i].z, 0., 1.);
    if (k == 0. || k == 1.) return float3(letter(letters, k == 0. ? was : next, q, soft), 1., 1.);
    // the upper half of the old card falls forward and shows the new one's lower half on its back
    k *= k * (2. - k);
    float fall = cos(k * 3.14159265), y = q.y * 2.;
    if (y > 0.) {
      if (y < fall) return float3(letter(letters, was, float2(q.x, q.y / fall), soft), mix(.45, 1., fall), 1.);
      return float3(letter(letters, next, q, soft), mix(.35, 1., smoothstep(0., .6, k)), 1.);
    }
    if (-y < -fall) return float3(letter(letters, next, float2(q.x, q.y / -fall), soft), mix(1.5, 1., -fall), 1.);
    return float3(letter(letters, was, q, soft), mix(1., .45, smoothstep(.3, 1., k)), 1.);
  }
  return float3(0., 1., 0.);
}

// ---------- the car ----------
static float3 passed(constant Train &t, texture2d<float> passing, float2 at, float4 c, float much) {
  return c.rgb + (c.a - c.rgb) * LAMP * min(dot(pick(passing, at).rgb, t.light.xyz) * much, .9);
}
fragment float4 thingFragment(Flat v [[stage_in]], constant Train &t [[buffer(2)]],
                              texture2d<float> map [[texture(0)]], texture2d<float> passing [[texture(1)]]) {
  float4 c = pick(map, v.at());
  return float4(passed(t, passing, v.at(), c, 1.), c.a);
}
fragment float4 roomFragment(Flat v [[stage_in]], constant Scene &s [[buffer(1)]], constant Train &t [[buffer(2)]],
                             texture2d<float> map [[texture(0)]], texture2d<float> passing [[texture(1)]],
                             texture2d<float> bright [[texture(2)]], texture2d<float> letters [[texture(3)]]) {
  float4 c = pick(map, v.at());
  float4 soft = pick(map, v.at(), 1.7), lit = pick(bright, v.at());
  float3 bounce = v.world - s.eye.xyz;
  bounce.z = -bounce.z;
  bool table = v.world.z < .003 && v.world.y < t.window.x - .04;
  float3 f = float3(9.);
  if (table) {
    // the table mirrors the letters: follow the bounce up to the cards
    f = onFace(s, v.world, bounce);
    float far = max(f.z, 0.) * length(bounce);
    c.rgb += max(lit.rgb - soft.rgb, 0.) * board(t, letters, f.xy, 3. + min(far * 14., 2.5)).x * 1.5;
  }
  c.rgb = passed(t, passing, v.at(), c, 1.);
  if (table) {
    // and the lamp outside, where the clock does not stand in the way
    float3 q = v.world + bounce * (t.window.x - v.world.y) / bounce.y;
    float open = (1. - smoothstep(t.window.y - .05, t.window.y + .03, abs(q.x))) * smoothstep(t.window.z - .02, t.window.z + .06, q.z);
    float hidden = (1. - smoothstep(.116, .132, abs(f.x))) * (1. - smoothstep(.046, .066, f.y)) * step(0., f.z);
    float side = (bounce.x / bounce.y - t.light.w) / .042;
    float glow = exp(-side * side) * open * (1. - hidden) * smoothstep(-.30, .10, bounce.z / bounce.y - .02);
    c.rgb += (1. - c.rgb) * LAMP * glow * (.20 + c.rgb * 1.6);
  }
  return c;
}
fragment float4 clockFragment(Flat v [[stage_in]], constant Scene &s [[buffer(1)]], constant Train &t [[buffer(2)]],
                              texture2d<float> map [[texture(0)]], texture2d<float> passing [[texture(1)]],
                              texture2d<float> bright [[texture(2)]], texture2d<float> letters [[texture(3)]]) {
  float4 c = pick(map, v.at()), white = pick(bright, v.at());
  float2 p = onFace(s, s.eye.xyz, v.world - s.eye.xyz).xy;
  // the letters' picture has 320 dots for the height of a card, and there are two rows
  float dots = max(length(dfdx(p)), length(dfdy(p))) * 320. / (p.y > -.0185 ? t.cards[0].w : t.cards[4].w);
  float3 b = board(t, letters, p, max(log2(dots), 0.));
  c.rgb = mix(c.rgb, white.rgb, b.x);
  c.rgb *= b.y;
  c.rgb = passed(t, passing, v.at(), c, mix(1., .12 + .88 * b.x, b.z) * 1.6);
  return c;
}
"""
