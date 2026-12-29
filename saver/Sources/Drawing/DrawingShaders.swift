/// The shader of web/src/shared/drawing-build.ts in Metal. Keep the numbers the same. The website's
/// drawing.glsl goes inside a struct, where its globals are members and its functions are methods.
let drawingShaders = """
struct Drawn {
  float4 times;    // seconds, seconds in these ten minutes, and half the width and height of the drawing
  float4 ink;
  float4 face[3];  // from points of the drawing to the clock's face
};
struct Look {
  typedef float2 vec2; typedef float3 vec3; typedef float4 vec4; typedef texture2d<float> sampler2D;
  float t, w, shut, fine;
  sampler2D base, parts, cut, soft, more, hills, fields;
  float4 pic(sampler2D s, float2 at) { return pick(s, at); }
  float4 wrapped(sampler2D s, float2 at) { return pick(s, at, fine); }

  @LOOK@
};

fragment float4 drawingFragment(
  Flat v [[stage_in]], constant Scene &s [[buffer(1)]], constant Drawn &d [[buffer(2)]],
  texture2d<float> base [[texture(0)]], texture2d<float> parts [[texture(1)]], texture2d<float> cut [[texture(2)]],
  texture2d<float> soft [[texture(3)]], texture2d<float> more [[texture(4)]], texture2d<float> hills [[texture(5)]],
  texture2d<float> fields [[texture(6)]], texture2d<float> plate [[texture(7)]]) {
  float2 px = float2(v.world.x / d.times.z + 1., 1. - v.world.z / d.times.w) * float2(640., 360.);
  float fine = max(log2(dfdx(px.x) * 1.4), 0.);
  Look look{d.times.x, d.times.y, 0., fine, base, parts, cut, soft, more, hills, fields};
  float3 c = look.drawing(clamp(px, float2(.5), float2(1279.5, 719.5)));
  float3 ink = d.ink.rgb, h = float3(dot(d.face[0].xyz, float3(px, 1.)), dot(d.face[1].xyz, float3(px, 1.)), dot(d.face[2].xyz, float3(px, 1.)));
  float2 p = h.xy / h.z;
  float here = step(0., p.x) * step(p.x, 1.) * step(0., p.y) * step(p.y, 1.);
  float halo = pick(plate, p, 4.).r + pick(plate, p, 5.).r + pick(plate, p, 6.).r;
  c += (1. - c) * ink * float3(.42, .22, .07) * min(halo, 1.4) * .42 * here;
  c = mix(c, ink, pick(plate, p).r * here);
  float past = smoothstep(0., 90., max(-px.y, px.y - 720.) + 45.);
  if (s.turn.z > d.times.w && past > 0.) {
    float2 q = float2(px.x / 1280., .5 - (px.y - 360.) / 5200.);
    c = mix(c, pick(base, q, 9.).rgb * .42, past);
  }
  return float4(c, 1.);
}
"""
