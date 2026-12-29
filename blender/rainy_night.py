"""Rainy night still: a warm digital clock and a hot cup in front of a wet window.
Blender -b --factory-startup -P rainy_night.py -- [samples] [scale%] [HH:MM] [output.png]
Units are metres."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
SPP, SCALE, TIME, OUT = arguments('11:47')

# ---------- desk and window frame ----------
WALNUT = wood('walnut', (.03, .012, .005), (.115, .05, .022), (.25, .12, .056), (4, 26, 26), (.30, .46), .3)
OAK = wood('oak', (.23, .115, .05), (.40, .225, .105), (.55, .34, .175), (5, 60, 60), (.42, .58), .08)
FRAME = wood('frame', (.012, .010, .010), (.022, .018, .017), (.038, .030, .027), (14, 14, 1.5), (.4, .55), .1)
box('desk', (2.4, 1.1, .04), (0, -.33, -.02), WALNUT, .004)
WY = .235                                   # the glass
box('sill', (2.4, .07, .022), (0, WY - .012, .011), FRAME, .004)
box('rail', (2.4, .04, .03), (0, WY, .036), FRAME, .004)
box('post', (.034, .042, 1.4), (-.265, WY, .7), FRAME, .005)
box('bead', (.012, .052, 1.4), (-.265, WY - .004, .7), FRAME, .003)

# ---------- the city, out of focus ----------
def city():
    H, W = 900, 2000
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); v = y / H
    sky = np.stack([.007 + .030 * (1 - v) ** 2, .016 + .036 * (1 - v) ** 2, .042 + .050 * (1 - v)], -1)
    cloud = blur(rng.standard_normal((H, W)), 90); cloud /= cloud.std()
    sky *= (1 + .22 * cloud)[..., None]
    for depth, (top, tone) in enumerate([(.62, .72), (.50, .5), (.36, .30)]):
        sil = np.zeros((H, W), np.float32); i = 0
        while i < W:
            w = int(rng.integers(50, 190)); h = int(H * top * rng.uniform(.45, 1)); sil[:h, i:i + w] = 1; i += w
        sil = np.clip(blur(sil, 13 - 3 * depth), 0, 1)[..., None]
        sky = sky * (1 - sil) + sil * np.array([.008, .017, .036]) * tone * 1.2
    warm = [(1, .36, .07), (1, .48, .14), (1, .27, .04), (1, .60, .26)]
    cool = [(.16, .45, 1), (.10, .62, .62), (1, .13, .02)]
    for _ in range(210):
        cx, cy = rng.uniform(0, W), H * np.clip(rng.gamma(2.2, .13), .03, .74)
        r = rng.uniform(8, 25) * (1.25 - cy / H * .6)
        c = np.array(warm[rng.integers(4)] if rng.random() < .74 else cool[rng.integers(3)])
        x0, x1, y0, y1 = (int(max(0, k)) for k in (cx - r - 4, cx + r + 4, cy - r - 4, cy + r + 4))
        d = np.hypot(x[y0:y1, x0:x1] - cx, y[y0:y1, x0:x1] - cy)
        disc = np.clip((r - d) / 5, 0, 1) * (.72 + .28 * np.clip(d / r, 0, 1) ** 4)
        sky[y0:y1, x0:x1] += disc[..., None] * c * (.025 + .32 * rng.random() ** 2)
    return np.clip(sky, 0, None)

card('city', 2.6, 1.17, (0, 1.0, -.22), emit_image('city', image('city', city()), 1.0))

# ---------- rain on the glass ----------
GW, GH, GZ = 1.3, .60, .045                 # the part of the pane the camera can see
runs, drops = [], []                        # drops: x, z, half width, half height, depth
for _ in range(46):
    x, z = rng.uniform(-GW / 2, GW / 2), GH + .02; end = rng.uniform(.0, GH * .85); r = rng.uniform(.0017, .0031)
    path, drift = [], 0.
    while z > end:
        path.append((x, z)); z -= .002; drift = drift * .93 + rng.normal(0, .00013); x += drift
    runs.append((path, r))
    drops.append((x, z, r, r * 1.45, r * .75))
    for px, pz in path[::3]:
        if rng.random() < .30:
            q = rng.uniform(.18, .52) * r; drops.append((px + rng.normal(0, r * .25), pz, q, q * rng.uniform(1, 1.7), q * .6))
big = np.array(drops)
for r0, r1, n in ((.0016, .0034, 620), (.0007, .0016, 3600), (.00025, .0007, 11000)):
    x, z = rng.uniform(-GW / 2, GW / 2, n), rng.uniform(0, GH, n); r = r0 + (r1 - r0) * rng.random(n) ** 2
    if n < 5000:                            # keep larger drops from overlapping
        keep = []
        for i in range(n):
            if np.all(np.hypot(big[:, 0] - x[i], big[:, 1] - z[i]) > big[:, 3] + r[i] * 1.1):
                keep.append(i); big = np.vstack([big, (x[i], z[i], r[i], r[i] * rng.uniform(1, 1.25), r[i] * .6)])
    else: big = np.vstack([big, np.stack([x, z, r, r * 1.05, r * .55], 1)])
drops = big

def drop_mesh(items, seg, ring):
    a = np.linspace(0, 2 * math.pi, seg, endpoint=False); b = np.linspace(0, math.pi, ring + 1)[1:-1]
    unit = np.array([(0, 0, 1)] + [(math.sin(t) * math.cos(u), math.sin(t) * math.sin(u), math.cos(t)) for t in b for u in a] + [(0, 0, -1)])
    f = [(0, 1 + i, 1 + (i + 1) % seg) for i in range(seg)]
    for k in range(ring - 2):
        for i in range(seg):
            p, q = 1 + k * seg + i, 1 + k * seg + (i + 1) % seg; f += [(p, p + seg, q + seg), (p, q + seg, q)]
    last = len(unit) - 1; o = 1 + (ring - 2) * seg
    f += [(last, o + (i + 1) % seg, o + i) for i in range(seg)]
    f = np.array(f); n = len(items); k = len(unit)
    ang = np.arctan2(unit[:, 1], unit[:, 0]); V = np.empty((n, k, 3))
    ph = rng.uniform(0, 6.28, (n, 3)); wob = 1 + .10 * np.sin(2 * ang + ph[:, :1]) + .06 * np.sin(3 * ang + ph[:, 1:2])
    V[..., 0] = items[:, 0:1] + unit[:, 0] * items[:, 2:3] * wob
    V[..., 2] = items[:, 1:2] + unit[:, 1] * items[:, 3:4] * wob - .22 * items[:, 3:4] * (unit[:, 2] ** 2 - .5)
    V[..., 1] = -unit[:, 2] * items[:, 4:5]
    F = (f[None] + np.arange(n)[:, None, None] * k).reshape(-1, 3)
    m = bpy.data.meshes.new('drops'); m.vertices.add(n * k); m.vertices.foreach_set('co', V.ravel())
    m.loops.add(F.size); m.loops.foreach_set('vertex_index', F.ravel().astype(np.int32))
    m.polygons.add(len(F)); m.polygons.foreach_set('loop_start', np.arange(0, F.size, 3, dtype=np.int32))
    m.update(calc_edges=True); m.validate(); m.shade_smooth(); return m

W = Mat('water'); WATER = W.surface(W.n('ShaderNodeBsdfGlass', {'IOR': 1.33, 'Roughness': 0, 'Color': (1, 1, 1, 1)}).outputs[0])
large = drops[:, 2] > .0011
for part, seg, ring in ((drops[large], 24, 14), (drops[~large], 10, 6)):
    o = add('drops', drop_mesh(part, seg, ring), (0, WY - .001, GZ), (0, 0, 0), WATER); o.visible_shadow = False

# mist on the pane, wiped where drops ran
MH, MW = 720, 1560
clear = np.zeros((MH, MW), np.float32)
for path, r in runs:
    for x, z in path:
        cx, cy, k = (x / GW + .5) * MW, z / GH * MH, r / GW * MW * .95
        a, b, c, d = max(0, int(cx - k)), min(MW, int(cx + k) + 1), max(0, int(cy - 3)), min(MH, int(cy + 3))
        if a < b and c < d: clear[c:d, a:b] = 1
clear = np.clip(blur(clear, 1.1), 0, 1)
patch = blur(rng.standard_normal((MH, MW)), 60); patch /= patch.std()
low = 1 - np.mgrid[0:MH, 0:MW][0] / MH
mist = np.clip(.07 + .20 * low ** 1.6 + .03 * patch, .03, .4) * (1 - .6 * clear)
m = Mat('mist'); t = m.n('ShaderNodeTexImage', image=image('mist', np.repeat(mist[..., None], 3, -1)))
veil = m.n('ShaderNodeEmission', {'Color': (.055, .12, .24, 1), 'Strength': .8}).outputs[0]
card('mist', GW, GH, (0, WY + .003, GZ), m.surface(m.n('ShaderNodeMixShader', {0: t.outputs[0], 1: m.n('ShaderNodeBsdfTransparent').outputs[0], 2: veil}).outputs[0]))
# a clean sheet that only adds reflections of the room
m = Mat('pane'); fres = m.n('ShaderNodeFresnel', {'IOR': 1.45}).outputs[0]
card('pane', 2.4, 1.3, (0, WY - .006, .04), m.surface(m.n('ShaderNodeMixShader', {0: fres, 1: m.n('ShaderNodeBsdfTransparent').outputs[0], 2: m.n('ShaderNodeBsdfGlossy', {'Roughness': .02}).outputs[0]}).outputs[0])).visible_shadow = False

# ---------- clock ----------
AMBER = (1, .36, .075)
CW, CD, CH, YAW = .232, .062, .092, math.radians(7)
clock = bpy.data.objects.new('clock', None); COL.objects.link(clock)
clock.location, clock.rotation_euler = (-.075, .015, 0), (0, 0, YAW)
parts = [box('case', (CW, CD, CH), (0, 0, CH / 2 + .002), OAK, .010, seg=8),
         box('face', (CW - .018, .004, CH - .018), (0, -CD / 2 - .0002, CH / 2 + .002), plain('smoked', (.006, .005, .005), .16, IOR=1.45), .0019)]
for x in (-.085, .085): parts.append(box('foot', (.022, .04, .004), (x, 0, .002), plain('rubber', (.01, .01, .01), .8), .001))

LIT, OFF = glow('lit', 1.7, (1, .335, .006)), plain('unlit', (.007, .0055, .005), .5)
SEG = {'0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg'}
DW, DH, T, FY = .0248, .0432, .00496, -CD / 2 - .0026
DX, COLON = (-.0819, -.0483, .0093, .0429), (-.0195, .0084)   # the date stands to the right of the figures
def bar(x0, z0, x1, z1, mat):
    """One rounded segment lying on the face."""
    r = T / 2; a = math.atan2(z1 - z0, x1 - x0); v = []
    for cx, cz, s in ((x1, z1, a - math.pi / 2), (x0, z0, a + math.pi / 2)):
        v += [(cx + r * math.cos(s + k * math.pi / 14), 0, cz + r * math.sin(s + k * math.pi / 14)) for k in range(15)]
    parts.append(add('segment', mesh('segment', v, [range(len(v))], False), (0, FY, CH / 2 + .002), (0, 0, 0), mat))
g = .0041                                   # keeps the rounded ends from touching
for ch, cx in zip(TIME.replace(':', ''), DX):
    l, r, t, b = cx - DW / 2 + T / 2, cx + DW / 2 - T / 2, DH / 2 - T / 2, -DH / 2 + T / 2
    ends = {'a': (l + g, t, r - g, t), 'g': (l + g, 0, r - g, 0), 'd': (l + g, b, r - g, b), 'f': (l, t - g, l, g),
            'e': (l, -g, l, b + g), 'b': (r, t - g, r, g), 'c': (r, -g, r, b + g)}
    for k, e in ends.items(): bar(*e, LIT if k in SEG[ch] else OFF)
for z in (COLON[1], -COLON[1]): bar(COLON[0] - .0002, z, COLON[0] + .0002, z, LIT)
# only for the still: the site and the screen saver draw these themselves, from web/src/shared/letters.json
for s, size, x, z in (('SAT', .0125, .083, .0165), ('26', .0245, .083, -.0003), ('DEC', .0125, .083, -.0172), ('PM', .010, COLON[0], -.019)):
    c = bpy.data.curves.new('date', 'FONT'); c.body, c.size, c.align_x, c.align_y = s, size, 'CENTER', 'CENTER'
    c.font = bpy.data.fonts.load('/System/Library/Fonts/Supplemental/DIN Alternate Bold.ttf')
    parts.append(add('date', c, (x, FY - .0002, CH / 2 + .002 + z), (math.radians(90), 0, 0), LIT))
light = bpy.data.lights.new('clock glow', 'AREA'); light.shape, light.size, light.size_y = 'RECTANGLE', .19, .05
light.color, light.energy = (1, .40, .11), .36
parts.append(add('clock glow', light, (0, FY - .016, CH / 2 + .004), (math.radians(90), 0, 0))); parts[-1].visible_camera = parts[-1].visible_glossy = False
for p in parts: p.parent = clock

# ---------- cup ----------
CUP = (.148, -.045, .006)
c = Mat('glaze'); pos = c.n('ShaderNodeTexCoord').outputs['Object']
sp = c.n('ShaderNodeTexNoise', {'Vector': pos, 'Scale': 520, 'Detail': 2}).outputs['Fac']
tone = c.n('ShaderNodeTexNoise', {'Vector': pos, 'Scale': 26, 'Detail': 3}).outputs['Fac']
base = c.ramp(tone, [(.3, (.50, .43, .34)), (.7, (.66, .59, .48))])
speck = c.ramp(sp, [(.27, (.20, .12, .07)), (.33, (1, 1, 1))])
cc = c.n('ShaderNodeMixRGB', {'Fac': 1, 'Color1': base, 'Color2': speck}, blend_type='MULTIPLY').outputs[0]
throw = c.n('ShaderNodeTexWave', {'Vector': pos, 'Scale': 70, 'Distortion': 1.5}, bands_direction='Z').outputs['Fac']
nb = c.n('ShaderNodeBump', {'Height': throw, 'Strength': .10, 'Distance': .0006}).outputs[0]
GLAZE = c.surface(c.bsdf(Base_Color=cc, Roughness=.27, Normal=nb, Coat_Weight=.35, Coat_Roughness=.08, Subsurface_Weight=.06, Subsurface_Scale=.004).outputs[0])
R, HT, TH = .041, .083, .0036
prof = [(0, .003), (.024, .003), (.0255, 0), (.029, 0), (.0305, .0025)]
prof += [(.0305 + (R - .0305) * math.sin(t * math.pi / 2) ** .8, .0025 + .026 * (1 - math.cos(t * math.pi / 2))) for t in np.linspace(.08, 1, 14)]
prof += [(R, z) for z in np.linspace(.034, HT - .003, 8)]
prof += [(R - TH / 2 + TH / 2 * math.cos(t), HT - .003 + TH / 2 * math.sin(t)) for t in np.linspace(.15, math.pi - .15, 10)]
prof += [(R - TH, z) for z in np.linspace(HT - .004, .032, 8)] + [(.028, .010), (0, .008)]
lathe('cup', prof, GLAZE, CUP)
h = bpy.data.curves.new('handle', 'CURVE'); h.dimensions, h.bevel_depth, h.bevel_resolution, h.resolution_u = '3D', .0048, 8, 24
s = h.splines.new('BEZIER'); s.bezier_points.add(2)
for p, co, a, b in zip(s.bezier_points, ((R - .002, 0, .066), (R + .026, 0, .045), (R - .003, 0, .022)),
                       ((R - .012, 0, .064), (R + .027, 0, .060), (R + .013, 0, .021)), ((R + .013, 0, .069), (R + .025, 0, .030), (R - .013, 0, .023))):
    p.co, p.handle_left, p.handle_right = co, a, b
add('handle', h, CUP, (0, 0, math.radians(-24)), GLAZE).scale = (1, 1.25, 1)
tea = Mat('tea'); TEA = tea.surface(tea.bsdf(Base_Color=(.30, .125, .045, 1), Roughness=.07, IOR=1.33, Subsurface_Weight=.2, Subsurface_Scale=.003).outputs[0])
lv = HT - .011
lathe('tea', [(0, lv), (R - TH - .003, lv), (R - TH - .0008, lv + .0003), (R - TH + .0004, lv + .0012)], TEA, CUP)
lathe('coaster', [(0, .0), (.050, .0), (.0515, .0012), (.0515, .0046), (.050, .0058), (0, .0058)], wood('coaster', (.10, .045, .02), (.17, .085, .04), (.25, .13, .065), (14, 90, 90)), (CUP[0], CUP[1], .0001))

st = steam_card((CUP[0], CUP[1], CUP[2] + lv - .002))

# ---------- light ----------
area('night', (.15, WY - .02, .42), (.05, -.2, 0), (1.2, .45), 1.5, (.30, .52, 1)).visible_glossy = False
area('lamp', (-.75, -.75, .62), (.05, 0, .04), (.30, .30), 3.0, (1, .52, .23))
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.010, .016, .032, 1)

# ---------- camera and render ----------
aim = Vector((.022, 0, .097))
cam, co = camera((.035, -.93, .205), aim, 52, .915, 6.3)
render_settings(SPP, SCALE)
S.render.filepath = os.path.abspath(OUT)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'rainy_night.blend'))
bpy.ops.render.render(write_still=True); print('DONE', S.render.filepath)
