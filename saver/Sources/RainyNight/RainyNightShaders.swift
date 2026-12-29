/// The shaders of web/src/scenes/rainy-night in Metal. Keep the numbers the same.
let rainyNightShaders = """
constant float W = 1.6, H = 0.72;             // the pane
constant float GLASS_Y = 0.235, GLASS_Z = 0.045;

struct Lights {
  float4 colon;    // the middle of the two dots and how far each is from it
  float4 segments[28];
  float4 lit[7];
};

static float toSegment(float2 p, float4 s) {
  float2 a = p - s.xy, b = s.zw - s.xy;
  return length(a - b * clamp(dot(a, b) / dot(b, b), 0., 1.));
}
static float share(constant Lights &l, float2 p, float spread, float tall) {
  float on = 0., all = 0.;
  p.y *= tall;
  for (int i = 0; i < 28; i++) {
    float w = 1. / (1. + pow(toSegment(p, l.segments[i] * float4(1., tall, 1., tall)) / spread, 6.));
    on += w * l.lit[i / 4][i % 4];
    all += w;
  }
  float w = 1. / (1. + pow(length(float2(p.x - l.colon.x, abs(p.y) - l.colon.y * tall)) / spread, 6.));
  return (on + w) / (all + w);
}
static float2 onPlate(float2 p) { return p / float2(.107, .037) * .5 + .5; }
static float halo(constant Lights &l, float2 p, texture2d<float> plate) {
  float sum = exp(-length(float2(p.x - l.colon.x, abs(p.y) - l.colon.y)) / .0065) * .4;
  for (int i = 0; i < 28; i++) sum += exp(-toSegment(p, l.segments[i]) / .0065) * l.lit[i / 4][i % 4];
  float2 at = onPlate(p);
  sum += (pick(plate, at, 5.).r + pick(plate, at, 6.).r + pick(plate, at, 7.).r) * .8;
  return sum;
}

fragment float4 roomFragment(Flat v [[stage_in]], constant Scene &s [[buffer(1)]], constant Lights &l [[buffer(2)]],
                             texture2d<float> map [[texture(0)]], texture2d<float> bright [[texture(1)]]) {
  float4 c = pick(map, v.at());
  float4 soft = pick(map, v.at(), 1.7), lit = pick(bright, v.at());
  float3 dir = v.world - s.eye.xyz;
  if (v.world.z < .004) {
    float3 f = onFace(s, v.world, float3(dir.xy, -dir.z));
    float far = max(f.z, 0.) * length(dir);
    c.rgb += max(lit.rgb - soft.rgb, 0.) * share(l, f.xy, .005 + far * .05, .3);
  }
  return c;
}
fragment float4 clockFragment(Flat v [[stage_in]], constant Scene &s [[buffer(1)]], constant Lights &l [[buffer(2)]], texture2d<float> map [[texture(0)]],
                              texture2d<float> bright [[texture(1)]], texture2d<float> plate [[texture(2)]]) {
  float4 c = pick(map, v.at());
  float3 f = onFace(s, s.eye.xyz, v.world - s.eye.xyz);
  c.rgb += max(pick(bright, v.at()).rgb - c.rgb, 0.) * share(l, f.xy, .0029, 1.);
  c.rgb += (1. - c.rgb) * float3(.42, .19, .035) * min(halo(l, f.xy, plate), 1.4) * .30 * c.a;
  c.rgb = mix(c.rgb, float3(1., .80, .615) * c.a, pick(plate, onPlate(f.xy)).r);
  return c;
}
fragment float4 cupFragment(Flat v [[stage_in]], texture2d<float> map [[texture(0)]]) { return pick(map, v.at()); }

// what lies behind a point of the glass
static float2 behind(constant Scene &s, float3 p) {
  float3 q = s.cam.xyz + (p - s.cam.xyz) * (1. - s.cam.y) / (p.y - s.cam.y);
  return float2(q.x / 2.6 + .5, (q.z + .22) / 1.17);
}

fragment float4 paneFragment(Flat v [[stage_in]], constant Scene &s [[buffer(1)]],
                             texture2d<float> city [[texture(0)]], texture2d<float> wiped [[texture(1)]]) {
  float low = clamp(1. - v.at().y * H / .6, 0., 1.);
  float mist = .30 + .26 * pow(low, 1.6) + .05 * noise(v.at() * float2(9., 4.));
  mist *= 1. - .8 * pick(wiped, v.at(), 0.).r;
  float2 uv = behind(s, v.world);
  float3 c = mix(city.sample(smooth, float2(uv.x, 1. - uv.y), bias(1.)).rgb, float3(.16, .285, .44), mist);
  c += (fract(sin(dot(v.clip.xy, float2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  return float4(c, 1.);
}

// ---------- drops ----------
struct Drop { float4 clip [[position]]; float2 at; float3 world; float seed; };
constant float2 corners[4] = { float2(-1, -1), float2(1, -1), float2(-1, 1), float2(1, 1) };

static Drop drop(constant Scene &s, float2 corner, float2 c, float2 size, float seed) {
  Drop o; o.at = corner; o.seed = seed;
  o.world = float3(c.x + corner.x * size.x, GLASS_Y - .001, GLASS_Z + c.y + corner.y * size.y);
  o.clip = s.view * float4(o.world, 1.); return o;
}
struct Rest { float4 born; float4 size; };
vertex Drop restingVertex(uint i [[vertex_id]], uint n [[instance_id]], constant Rest *rest [[buffer(0)]],
                          constant Scene &s [[buffer(1)]], texture2d<float> wiped [[texture(0)]]) {
  float4 born = rest[n].born;
  float turn = s.cam.w / born.w + born.z, age = fract(turn);
  float2 spot = fract(born.xy + floor(turn) * float2(.7548777, .5698403));
  float big = smoothstep(0., .05, age) * (1. - smoothstep(.9, 1., age));
  big *= 1. - smoothstep(.35, .7, pick(wiped, spot, 0.).r);
  return drop(s, corners[i], float2((spot.x - .5) * W, spot.y * H),
              rest[n].size.x * big * float2(1., 1.05 + .2 * born.x) * 1.17, born.y);
}
vertex Drop runningVertex(uint i [[vertex_id]], uint n [[instance_id]], constant float4 *d [[buffer(0)]],
                          constant Scene &s [[buffer(1)]]) {
  return drop(s, corners[i], d[n].xy, d[n].zw * 1.17, fract(float(n) * .618));
}
fragment float4 dropFragment(Drop v [[stage_in]], constant Scene &s [[buffer(1)]], texture2d<float> city [[texture(0)]]) {
  float a = atan2(v.at.y, v.at.x);
  float r = length(v.at) / (1. + .10 * sin(2. * a + v.seed * 40.) + .06 * sin(3. * a + v.seed * 90.)) * 1.17;
  float edge = max(fwidth(r) * 1.7, .16);
  float cover = 1. - smoothstep(1. - edge, 1., r);
  if (cover <= 0.) discard_fragment();
  float3 c = pick(city, behind(s, v.world) - v.at * float2(.10, .34), 4.).rgb;
  float rim = pow(min(r, 1.), 4.);
  c = c * (1. - .5 * rim) + float3(.035, .06, .09);
  float height = v.world.z - GLASS_Z;
  float sky = smoothstep(-.25, .75, -v.at.y * 1.1 + (height - .17) * 9.) * (1. - .45 * rim);
  c = mix(c, float3(.64, .76, .92), sky * smoothstep(-.03, .2, height) * .92);
  c += float3(.30, .20, .13) * (1. - smoothstep(0., .5, length(v.at - float2(-.1, -.5)))) * (1. - smoothstep(.0, .2, height));
  return float4(c, 1.) * cover;
}

// ---------- where drops have wiped the mist away ----------
struct Mark { float4 clip [[position]]; float2 at; float full; };
vertex Mark stampVertex(uint i [[vertex_id]], uint n [[instance_id]], constant float4 *m [[buffer(0)]]) {
  float2 c = m[n].xy + corners[i] * m[n].z;
  return { float4(c.x / (W / 2.), c.y / (H / 2.) - 1., 0., 1.), corners[i], m[n].w };
}
fragment float4 stampFragment(Mark v [[stage_in]]) { return float4(v.full * (1. - smoothstep(.45, 1., length(v.at)))); }
vertex Mark dimVertex(uint i [[vertex_id]]) { return { float4(corners[i], 0., 1.), corners[i], 0. }; }
fragment float4 dimFragment(Mark v [[stage_in]], constant float &by [[buffer(0)]]) { return float4(0., 0., 0., by); }
"""
