/// The shaders of web/src/layers.ts, rain.ts and steam.ts, in Metal. Keep the numbers the same.
/// Texture coordinates run upwards as on the web; `pick` turns them over for Metal.
let shaderSource = """
#include <metal_stdlib>
using namespace metal;

constant float W = 1.6, H = 0.72;             // the pane
constant float GLASS_Y = 0.235, GLASS_Z = 0.045;
constexpr sampler smooth(filter::linear, mip_filter::linear, max_anisotropy(4), address::clamp_to_edge);

struct Scene {
  float4x4 view;
  float4 cam;      // and the time
  float4 eye;      // the camera of the pictures, and the depth of the clock's face
  float4 clock;    // where it stands, and the middle of the face
  float4 turn;     // cos and sin of its yaw, the middle of the two dots and how far each is from it
  float4 segments[28];
  float4 lit[7];
};

static float4 pick(texture2d<float> t, float2 at) { return t.sample(smooth, float2(at.x, 1. - at.y)); }
static float4 pick(texture2d<float> t, float2 at, float lod) { return t.sample(smooth, float2(at.x, 1. - at.y), level(lod)); }

static float2 grad(float2 p) {
  uint2 q = uint2(int2(p)) * uint2(1597334673u, 3812015801u);
  uint h = (q.x ^ q.y) * 1597334673u;
  float a = float(h >> 8) * 6.2831853 / 16777216.;
  return float2(cos(a), sin(a));
}
static float noise(float2 p) {
  float2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(dot(grad(i), f), dot(grad(i + float2(1, 0)), f - float2(1, 0)), u.x),
             mix(dot(grad(i + float2(0, 1)), f - float2(0, 1)), dot(grad(i + float2(1, 1)), f - float2(1, 1)), u.x), u.y);
}

// ---------- pictures on their depth grids, the pane and the steam ----------
struct Point { packed_float3 at; packed_float2 uv; };
struct Flat { float4 clip [[position]]; float2 at; float3 world; };

vertex Flat flatVertex(uint i [[vertex_id]], constant Point *p [[buffer(0)]], constant Scene &s [[buffer(1)]]) {
  Flat o; o.world = p[i].at; o.at = p[i].uv; o.clip = s.view * float4(o.world, 1.); return o;
}

static float3 onFace(constant Scene &s, float3 from, float3 dir) {
  float3 p = from - s.clock.xyz; float2 c = s.turn.xy;
  p.xy = float2(p.x * c.x + p.y * c.y, p.y * c.x - p.x * c.y);
  dir.xy = float2(dir.x * c.x + dir.y * c.y, dir.y * c.x - dir.x * c.y);
  float k = (s.eye.w - p.y) / dir.y;
  p += dir * k;
  return float3(p.x, p.z - s.clock.w, k);
}
static float toSegment(float2 p, float4 s) {
  float2 a = p - s.xy, b = s.zw - s.xy;
  return length(a - b * clamp(dot(a, b) / dot(b, b), 0., 1.));
}
static float share(constant Scene &s, float2 p, float spread, float tall) {
  float on = 0., all = 0.;
  p.y *= tall;
  for (int i = 0; i < 28; i++) {
    float w = 1. / (1. + pow(toSegment(p, s.segments[i] * float4(1., tall, 1., tall)) / spread, 6.));
    on += w * s.lit[i / 4][i % 4];
    all += w;
  }
  float w = 1. / (1. + pow(length(float2(p.x - s.turn.z, abs(p.y) - s.turn.w * tall)) / spread, 6.));
  return (on + w) / (all + w);
}
static float2 onPlate(float2 p) { return p / float2(.107, .037) * .5 + .5; }
static float halo(constant Scene &s, float2 p, texture2d<float> plate) {
  float sum = exp(-length(float2(p.x - s.turn.z, abs(p.y) - s.turn.w)) / .0065) * .4;
  for (int i = 0; i < 28; i++) sum += exp(-toSegment(p, s.segments[i]) / .0065) * s.lit[i / 4][i % 4];
  float2 at = onPlate(p);
  sum += (pick(plate, at, 5.).r + pick(plate, at, 6.).r + pick(plate, at, 7.).r) * .8;
  return sum;
}

fragment float4 roomFragment(Flat v [[stage_in]], constant Scene &s [[buffer(1)]],
                             texture2d<float> map [[texture(0)]], texture2d<float> bright [[texture(1)]]) {
  float4 c = pick(map, v.at);
  float4 soft = pick(map, v.at, 1.7), lit = pick(bright, v.at);
  float3 dir = v.world - s.eye.xyz;
  if (v.world.z < .004) {
    float3 f = onFace(s, v.world, float3(dir.xy, -dir.z));
    float far = max(f.z, 0.) * length(dir);
    c.rgb += max(lit.rgb - soft.rgb, 0.) * share(s, f.xy, .005 + far * .05, .3);
  }
  return c;
}
fragment float4 clockFragment(Flat v [[stage_in]], constant Scene &s [[buffer(1)]], texture2d<float> map [[texture(0)]],
                              texture2d<float> bright [[texture(1)]], texture2d<float> plate [[texture(2)]]) {
  float4 c = pick(map, v.at);
  float3 f = onFace(s, s.eye.xyz, v.world - s.eye.xyz);
  c.rgb += max(pick(bright, v.at).rgb - c.rgb, 0.) * share(s, f.xy, .0029, 1.);
  c.rgb += (1. - c.rgb) * float3(.42, .19, .035) * min(halo(s, f.xy, plate), 1.4) * .30 * c.a;
  c.rgb = mix(c.rgb, float3(1., .80, .615) * c.a, pick(plate, onPlate(f.xy)).r);
  return c;
}
fragment float4 cupFragment(Flat v [[stage_in]], texture2d<float> map [[texture(0)]]) { return pick(map, v.at); }

// what lies behind a point of the glass
static float2 behind(constant Scene &s, float3 p) {
  float3 q = s.cam.xyz + (p - s.cam.xyz) * (1. - s.cam.y) / (p.y - s.cam.y);
  return float2(q.x / 2.6 + .5, (q.z + .22) / 1.17);
}

fragment float4 paneFragment(Flat v [[stage_in]], constant Scene &s [[buffer(1)]],
                             texture2d<float> city [[texture(0)]], texture2d<float> wiped [[texture(1)]]) {
  float low = clamp(1. - v.at.y * H / .6, 0., 1.);
  float mist = .30 + .26 * pow(low, 1.6) + .05 * noise(v.at * float2(9., 4.));
  mist *= 1. - .8 * pick(wiped, v.at, 0.).r;
  float2 uv = behind(s, v.world);
  float3 c = mix(city.sample(smooth, float2(uv.x, 1. - uv.y), bias(1.)).rgb, float3(.16, .285, .44), mist);
  c += (fract(sin(dot(v.clip.xy, float2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  return float4(c, 1.);
}

static float sheet(float time, float x, float y, float fine, float sharp, float seed) {
  return pow(max(1. - abs(noise(float2(x * fine + seed, y * 1.5 - time * .16 + seed))) * 1.75, 0.), sharp);
}
fragment float4 steamFragment(Flat p [[stage_in]], constant Scene &s [[buffer(1)]]) {
  float time = s.cam.w, v = p.at.y, up = time * .34;
  float grow = pow(min(v * 1.6, 1.), 1.2);
  float x = (p.at.x - .5) * 2.;
  x -= (.17 * sin(v * 6.4 - time * .42) + .06 * sin(time * .13)) * grow;
  x += (noise(float2(x * .9 + 3., v * 4.2 - up)) * .85 + noise(float2(x * 2.4 + 9., v * 8. - up * 2.1)) * .26) * grow;
  float k = x / (.20 + .24 * v);
  float d = sheet(time, k, v, 1.3, 4., 0.) + .4 * sheet(time, k, v, 2.6, 6., 17.) + .75 * sheet(time, k, v, .8, 2., 41.);
  d *= exp(-pow(abs(k) * 1.15, 4.));
  d *= .55 + .45 * smoothstep(-.5, .5, noise(float2(k * .8, v * 3. - up * .9) + 60.));
  d *= smoothstep(.028, .085, v) * pow(max(1. - v / .97, 0.), 1.25);
  d *= 1. - smoothstep(.8, 1., abs(p.at.x - .5) * 2.);
  float a = min(d * .26, .42);
  return float4(float3(.60, .64, .70) * a, a);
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
