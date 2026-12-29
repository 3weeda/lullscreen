/// What the shaders of all scenes share: the web's shared/layers.ts, face.ts, noise.ts and steam.ts in
/// Metal. Keep the numbers the same. Texture coordinates run upwards as on the web; `pick` turns
/// them over for Metal.
let sharedShaders = """
#include <metal_stdlib>
using namespace metal;

constexpr sampler smooth(filter::linear, mip_filter::linear, max_anisotropy(4), address::clamp_to_edge);


struct Scene {
  float4x4 view;
  float4 cam;      // and the time
  float4 eye;      // the camera of the pictures, and the depth of the clock's face
  float4 clock;    // where it stands, and the middle of the face
  float4 turn;     // cos and sin of its yaw, and half the height of the view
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
// `spot` is the place in the picture times its depth, and the depth: see the web's layers.ts
struct Point { packed_float3 at; packed_float3 spot; };
struct Flat { float4 clip [[position]]; float3 spot; float3 world; float2 at() const { return spot.xy / spot.z; } };

vertex Flat flatVertex(uint i [[vertex_id]], constant Point *p [[buffer(0)]], constant Scene &s [[buffer(1)]]) {
  Flat o; o.world = p[i].at; o.spot = p[i].spot; o.clip = s.view * float4(o.world, 1.); return o;
}

static float3 onFace(constant Scene &s, float3 from, float3 dir) {
  float3 p = from - s.clock.xyz; float2 c = s.turn.xy;
  p.xy = float2(p.x * c.x + p.y * c.y, p.y * c.x - p.x * c.y);
  dir.xy = float2(dir.x * c.x + dir.y * c.y, dir.y * c.x - dir.x * c.y);
  float k = (s.eye.w - p.y) / dir.y;
  p += dir * k;
  return float3(p.x, p.z - s.clock.w, k);
}

static float sheet(float time, float x, float y, float fine, float sharp, float seed) {
  return pow(max(1. - abs(noise(float2(x * fine + seed, y * 1.5 - time * .16 + seed))) * 1.75, 0.), sharp);
}
fragment float4 steamFragment(Flat p [[stage_in]], constant Scene &s [[buffer(1)]]) {
  float time = s.cam.w, v = p.at().y, up = time * .34;
  float grow = pow(min(v * 1.6, 1.), 1.2);
  float x = (p.at().x - .5) * 2.;
  x -= (.17 * sin(v * 6.4 - time * .42) + .06 * sin(time * .13)) * grow;
  x += (noise(float2(x * .9 + 3., v * 4.2 - up)) * .85 + noise(float2(x * 2.4 + 9., v * 8. - up * 2.1)) * .26) * grow;
  float k = x / (.20 + .24 * v);
  float d = sheet(time, k, v, 1.3, 4., 0.) + .4 * sheet(time, k, v, 2.6, 6., 17.) + .75 * sheet(time, k, v, .8, 2., 41.);
  d *= exp(-pow(abs(k) * 1.15, 4.));
  d *= .55 + .45 * smoothstep(-.5, .5, noise(float2(k * .8, v * 3. - up * .9) + 60.));
  d *= smoothstep(.028, .085, v) * pow(max(1. - v / .97, 0.), 1.25);
  d *= 1. - smoothstep(.8, 1., abs(p.at().x - .5) * 2.);
  float a = min(d * .26, .42);
  return float4(float3(.60, .64, .70) * a, a);
}
"""
