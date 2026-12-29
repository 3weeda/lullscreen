"""Night train still: a small departure board, a glass of tea and a lamp by the window of a sleeping car.
Blender -b --factory-startup -P night_train.py -- [samples] [scale%] [HH:MM] [output.png]
Units are metres."""
import json, os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
SPP, SCALE, TIME, OUT = arguments('11:47')

MAHOGANY = wood('mahogany', (.035, .010, .005), (.105, .032, .014), (.19, .066, .030), (4, 24, 24), (.18, .30), .10)
PANEL = wood('panel', (.030, .010, .005), (.075, .024, .011), (.125, .044, .020), (3.2, 20, 20), (.26, .40), .10)
BRASS = plain('brass', (.62, .37, .13), .24, Metallic=1)
STEEL = plain('steel', (.55, .53, .50), .22, Metallic=1)
BLACK = plain('black metal', (.014, .013, .013), .42)
RUBBER = plain('rubber', (.008, .008, .008), .7)

# ---------- table and wall, with a round-cornered window ----------
box('table', (2.4, 1.2, .03), (0, -.355, -.015), MAHOGANY, .004)
WALL, GLASS = .248, .280                    # the front of the wall, and the pane
WX, WZ0, WZ1, WR = .345, .047, .475, .065    # the window: half width, bottom, top, corner

def outline(grow=0., n=14):
    """Points round the window, from the bottom right corner, against the clock."""
    x, z0, z1, r = WX + grow, WZ0 - grow, WZ1 + grow, WR + grow; p = []
    for cx, cz, a in ((x - r, z0 + r, -.5), (x - r, z1 - r, 0), (-x + r, z1 - r, .5), (-x + r, z0 + r, 1)):
        p += [(cx + r * math.cos((a + k / n / 2) * math.pi), cz + r * math.sin((a + k / n / 2) * math.pi)) for k in range(n + 1)]
    return p

hole = outline(); k = len(hole)
def far(x, z):
    """The point of a large frame in the same direction from the middle of the window."""
    cz = (WZ0 + WZ1) / 2; t = min(1.3 / max(abs(x), 1e-9), (.92 if z > cz else .32) / max(abs(z - cz), 1e-9)); return x * t, cz + (z - cz) * t
v = [(x, WALL, z) for x, z in hole] + [(fx, WALL, fz) for fx, fz in (far(*p) for p in hole)] + [(x, GLASS + .01, z) for x, z in hole]
f = [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)] + [(i, 2 * k + i, 2 * k + (i + 1) % k, (i + 1) % k) for i in range(k)]
corners = [(sx * 1.3, WALL + .002, z) for sx in (-1, 1) for z in (-.1, 1.2)]
add('wall', mesh('wall', v, f, False), mat=PANEL)
def tube(name, points, depth, mat, cyclic=True, loc=(0, 0, 0)):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions, c.bevel_depth, c.bevel_resolution = '3D', depth, 6
    s = c.splines.new('POLY'); s.points.add(len(points) - 1); s.use_cyclic_u = cyclic
    for p, q in zip(s.points, points): p.co = (*q, 1)
    return add(name, c, loc, mat=mat)
tube('trim', [(x, WALL - .001, z) for x, z in outline(.006)], .0065, BRASS)
tube('gasket', [(x, GLASS - .004, z) for x, z in outline(-.003)], .0055, RUBBER)
box('ledge', (2.4, .020, .012), (0, WALL - .010, .006), PANEL, .003)
box('bead', (2.4, .006, .003), (0, WALL - .019, .0135), BRASS, .001)

# ---------- curtains ----------
def curtain(name, x0, x1, phase):
    nx, nz = 260, 60; v = []
    for j in range(nz + 1):
        z = .058 + .60 * j / nz
        for i in range(nx + 1):
            u = i / nx; w = 1 - .10 * math.sin(math.pi * j / nz)
            v.append((x0 + (x1 - x0) * (.5 + (u - .5) * w), WALL - .022 - .011 * math.sin(u * 2 * math.pi * 5 + phase + .5 * math.sin(j / nz * 3)) - .003 * math.sin(u * 47 + phase), z))
    f = [(a, a + 1, a + nx + 2, a + nx + 1) for j in range(nz) for a in range(j * (nx + 1), j * (nx + 1) + nx)]
    m = Mat('velvet'); w = m.n('ShaderNodeTexNoise', {'Vector': m.n('ShaderNodeTexCoord').outputs['Object'], 'Scale': 900}).outputs['Fac']
    b = m.n('ShaderNodeBump', {'Height': w, 'Strength': .25, 'Distance': .0005}).outputs[0]
    return add(name, mesh(name, v, f), mat=m.surface(m.bsdf(Base_Color=(.075, .009, .012, 1), Roughness=.85, Sheen_Weight=.55, Sheen_Tint=(1, .42, .36, 1), Normal=b).outputs[0]))
curtain('curtain', .305, .455, .4)
curtain('curtain', -.455, -.325, 1.9)

# ---------- outside: hills under a moon, and lights far away; the site draws its own, moving ----------
def night():
    H, W = 900, 1800
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); v = y / H; u = x / W
    up = np.clip((v - .40) / .6, 0, 1)[..., None]
    sky = np.array([.026, .055, .085]) * (1 - up) + np.array([.005, .013, .034]) * up
    d = np.hypot(x - W * .655, y - H * .615)
    sky += (np.exp(-d / 110) * .10)[..., None] * np.array([.55, .75, 1]) + (np.clip((34 - d) / 7, 0, 1) * .75)[..., None] * np.array([1, .93, .78])
    for base, rough, size, tone in ((.50, .055, 210, (.013, .030, .048)), (.42, .045, 120, (.007, .017, .028)), (.30, .035, 46, (.003, .007, .012))):
        n = blur(np.repeat(rng.standard_normal((1, W)), 4, 0), size)[0]; n /= abs(n).max()
        k = np.clip(((base + rough * n)[None] * H - y) / (15 if size > 50 else 22) + .5, 0, 1)[..., None]
        sky = sky * (1 - k) + k * np.array(tone)
    warm = [(1, .42, .10), (1, .55, .20), (1, .33, .06), (.95, .80, .55)]
    for _ in range(90):
        near = rng.random() < .22
        cx, cy = W * (rng.uniform(0, 1) if near else np.clip(rng.choice([.16, .44, .80]) + rng.normal(0, .07), 0, 1)), H * (rng.uniform(.12, .33) if near else rng.uniform(.34, .47))
        r = rng.uniform(20, 30) if near else rng.uniform(9, 17); c = np.array(warm[rng.integers(4)] if rng.random() < .88 else (.25, .75, .65))
        x0, x1, y0, y1 = (int(max(0, q)) for q in (cx - r - 4, cx + r + 4, cy - r - 4, cy + r + 4))
        e = np.hypot(x[y0:y1, x0:x1] - cx, y[y0:y1, x0:x1] - cy); disc = np.clip((r - e) / 5, 0, 1) * (.72 + .28 * np.clip(e / r, 0, 1) ** 4)
        sky[y0:y1, x0:x1] += disc[..., None] * c * (.06 + .42 * rng.random() ** 2)
    return sky
card('night', 2.0, 1.0, (0, 1.0, -.29), emit_image('night', image('night', night()), 1.0))
m = Mat('pane'); fres = m.n('ShaderNodeFresnel', {'IOR': 1.5}).outputs[0]
card('pane', 2 * WX + .01, WZ1 - WZ0 + .01, (0, GLASS, WZ0 - .005), m.surface(m.n('ShaderNodeMixShader', {0: fres, 1: m.n('ShaderNodeBsdfTransparent').outputs[0], 2: m.n('ShaderNodeBsdfGlossy', {'Roughness': .015}).outputs[0]}).outputs[0])).visible_shadow = False

# ---------- the clock: a small departure board ----------
CW, CD, CH, YAW = .248, .056, .112, math.radians(5)
clock = bpy.data.objects.new('clock', None); COL.objects.link(clock)
clock.location, clock.rotation_euler = (-.028, .030, 0), (0, 0, YAW)
FY, MID = -CD / 2 - .0034, CH / 2 + .005     # the front of the cards, and the middle of the face
parts = [box('case', (CW, CD, CH), (0, 0, MID), BLACK, .007, seg=6),
         box('bezel', (CW - .012, .003, CH - .012), (0, -CD / 2 + .0002, MID), BRASS, .0014),
         box('face', (CW - .016, .003, CH - .016), (0, -CD / 2 - .0003, MID), plain('board', (.006, .006, .006), .6), .0012)]
for x in (-.095, .095):
    parts.append(lathe('foot', [(0, 0), (.008, 0), (.009, .001), (.009, .004), (.007, .006), (0, .006)], BRASS, (x, 0, 0), 48))
# every card: x and z of its middle, width, height. Four for the time, then day, date, month and half of the day
BIG, SMALL = (.0462, .0580), (.0178, .0224)
CARDS = [(x, .0150, *BIG) for x in (-.0790, -.0300, .0300, .0790)]
x = -.0995
for n in (3, 2, 3, 2):
    for _ in range(n): CARDS.append((x, -.0344, *SMALL)); x += SMALL[0] + .0012
    x += .0063
shift = -(CARDS[4][0] + CARDS[-1][0]) / 2
CARDS = CARDS[:4] + [(x + shift, *c) for x, *c in CARDS[4:]]
DARK, WHITE = plain('card', (.016, .016, .017), .46), plain('white card', (.88, .83, .72), .46)
cards = []
for x, z, w, h in CARDS:
    for s in (1, -1):
        cards.append(box('card', (w, .0014, h / 2 - .0005), (x, FY + .0007, MID + z + s * (h / 4 + .00025)), DARK, .0006, seg=2))
    for s in (1, -1): parts.append(box('pin', (.0016 if w > .03 else .0009, .0016, h * .10), (x + s * (w / 2 - .0002), FY + .0004, MID + z), RUBBER if w < .03 else STEEL, .0003, seg=2))
parts += cards
# the two dots between hours and minutes
for z in (.0095, -.0095): parts.append(lathe('dot', [(0, .0012), (.0020, .0012), (.0025, .0006), (.0025, 0)], BRASS, (0, FY + .0012, MID + .015 + z), 32)); parts[-1].rotation_euler = (math.radians(90), 0, 0)
# only for the still: the site and the screen saver write the cards themselves, from the same shapes
LETTERS = json.load(open(os.path.join(HERE, '../web/src/shared/letters.json')))
def write(text):
    for ch, (x, z, w, h) in zip(text, CARDS):
        if ch == ' ': continue
        l = LETTERS['letters'][ch]; tall = h * .70; thick = tall * .155; size = tall - thick
        squeeze = min(1, (w * .80 - thick) / max(l['w'] * size, 1e-9)); c = bpy.data.curves.new('glyph', 'CURVE'); c.dimensions, c.bevel_depth, c.bevel_resolution = '3D', thick / 2, 5
        for line in l['lines']:
            p = [((line[i] - l['w'] / 2) * size * squeeze, 0, (.5 - line[i + 1]) * size) for i in range(0, len(line), 2)]
            s = c.splines.new('BEZIER'); s.bezier_points.add((len(p) - 1) // 3)
            for i, b in enumerate(s.bezier_points):
                q = p[3 * i]; b.co, b.handle_left, b.handle_right = q, p[3 * i - 1] if i else q, p[3 * i + 1] if 3 * i + 1 < len(p) else q
        c.use_fill_caps = True; o = add('glyph', c, (x, FY - .0001, MID + z), mat=WHITE); o.scale = (1, .02, 1); parts.append(o)
write(TIME.replace(':', '') + 'SAT26DECPM')
for p in parts: p.parent = clock

# ---------- tea in a glass, in a silver holder ----------
CUP = (.188, -.035, .0)
GR, GH, GT, FLOOR = .0320, .098, .0016, .012; LV = .080   # the glass, its floor above the table, and the tea's surface
m = Mat('glass'); GLASSY = m.surface(m.n('ShaderNodeBsdfGlass', {'IOR': 1.45, 'Roughness': 0}).outputs[0])
lathe('glass', [(0, FLOOR), (GR - .002, FLOOR), (GR, FLOOR + .002), (GR, GH - .001), (GR - GT / 2, GH), (GR - GT, GH - .001), (GR - GT, FLOOR + .006), (GR - GT - .003, FLOOR + .004), (0, FLOOR + .004)], GLASSY, CUP)
m = Mat('tea'); g = m.n('ShaderNodeBsdfGlass', {'IOR': 1.33, 'Roughness': 0, 'Color': (1, .56, .20, 1)}).outputs[0]
TEA = m.surface(g); m.t.links.new(m.n('ShaderNodeVolumeAbsorption', {'Color': (1, .50, .10, 1), 'Density': 20}).outputs[0], m.out.inputs['Volume'])
ti = GR - GT - .0002
lathe('tea', [(0, FLOOR + .0045), (ti - .003, FLOOR + .0045), (ti, FLOOR + .0065), (ti, LV + .0010), (ti - .0010, LV + .0002), (ti - .003, LV), (0, LV)], TEA, CUP)
HR = GR + .0014                             # the holder
lathe('holder foot', [(0, .0), (.034, .0), (.0355, .0012), (.0355, .0030), (.031, .0050), (.030, .0075), (HR, .0105), (HR + .0010, .0125), (HR, .0145), (HR - .001, .0145), (HR - .001, .0115), (0, .0115)], STEEL, CUP)
for z, d in ((.0165, .0011), (.0550, .0013), (.0585, .0008)):
    tube('holder ring', [(HR * math.cos(t), HR * math.sin(t), z) for t in np.linspace(0, 2 * math.pi, 96, endpoint=False)], d, STEEL, loc=CUP)
for s in (1, -1):                           # two waves that cross make the open work between the rings
    for amp, d in ((1, .00085), (.45, .0006)):
        tube('holder lace', [(HR * math.cos(t), HR * math.sin(t), .0358 + s * amp * .0190 * math.sin(9 * t)) for t in np.linspace(0, 2 * math.pi, 540, endpoint=False)], d, STEEL, loc=CUP)
for i in range(18):
    t = (i + .5) * math.pi / 9; add('holder bead', lathe('b', [(.0022 * math.sin(q), -.0022 * math.cos(q)) for q in np.linspace(0, math.pi, 10)], STEEL, (0, 0, -9), 16).data, (CUP[0] + HR * math.cos(t), CUP[1] + HR * math.sin(t), .0358))
h = bpy.data.curves.new('holder handle', 'CURVE'); h.dimensions, h.bevel_depth, h.bevel_resolution, h.resolution_u = '3D', .0020, 8, 24
s = h.splines.new('BEZIER'); s.bezier_points.add(3)
for p, co_, a, b in zip(s.bezier_points, ((HR, 0, .0545), (HR + .024, 0, .047), (HR + .014, 0, .021), (HR, 0, .0165)),
                        ((HR - .008, 0, .054), (HR + .021, 0, .058), (HR + .021, 0, .029), (HR + .006, 0, .016)), ((HR + .010, 0, .0585), (HR + .026, 0, .038), (HR + .009, 0, .016), (HR - .004, 0, .017))):
    p.co, p.handle_left, p.handle_right = co_, a, b
add('holder handle', h, CUP, (0, 0, math.radians(-20)), STEEL).scale = (1, 1.7, 1)
cup_names = ('glass', 'tea', 'holder')
st = steam_card((CUP[0], CUP[1], LV - .002))

# ---------- the lamp ----------
LAMP = (-.252, .128, 0)
lathe('lamp base', [(0, 0), (.036, 0), (.0375, .0015), (.0375, .004), (.034, .0065), (.020, .0085), (.010, .013), (.0065, .020), (.0050, .030), (.0075, .036), (.0085, .040), (.0075, .044), (.0042, .050), (.0038, .108), (0, .108)], BRASS, LAMP)
m = Mat('shade'); wv = m.n('ShaderNodeTexNoise', {'Vector': m.n('ShaderNodeMapping', {'Vector': m.n('ShaderNodeTexCoord').outputs['Object'], 'Scale': (1, 1, 9)}).outputs[0], 'Scale': 160, 'Detail': 3}).outputs['Fac']
cloth = m.ramp(wv, [(.3, (.70, .46, .16)), (.7, (.82, .58, .24))])
SHADE = m.surface(m.n('ShaderNodeMixShader', {0: .62, 1: m.n('ShaderNodeBsdfDiffuse', {'Color': cloth}).outputs[0], 2: m.n('ShaderNodeBsdfTranslucent', {'Color': cloth}).outputs[0]}).outputs[0])
lathe('lamp shade', [(.0600, .098), (.0360, .172), (.0354, .172), (.0594, .098)], SHADE, LAMP)
for r, z in ((.0600, .098), (.0358, .172)): tube('lamp rim', [(r * math.cos(t), r * math.sin(t), z) for t in np.linspace(0, 2 * math.pi, 96, endpoint=False)], .0011, BRASS, loc=LAMP)
bulb = bpy.data.lights.new('bulb', 'POINT'); bulb.color, bulb.energy, bulb.shadow_soft_size = (1, .62, .28), .72, .016
add('lamp bulb', bulb, (LAMP[0], LAMP[1], .136))

# ---------- light ----------
area('board light', (.02, -.42, .30), (-.03, 0, .06), (.16, .05), .42, (1, .76, .50)).visible_glossy = False
area('night light', (.05, GLASS + .05, .36), (.02, -.3, 0), (.7, .35), .55, (.38, .60, 1)).visible_glossy = False
area('car light', (.55, -.80, .75), (.02, 0, .05), (.45, .45), 8.5, (1, .64, .38))
area('tea light', (CUP[0] + .03, CUP[1] + .16, .13), (CUP[0], CUP[1], .045), (.05, .05), .10, (1, .62, .30)).visible_glossy = False
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.010, .011, .014, 1)

# ---------- camera and render ----------
aim = Vector((.0, 0, .104))
cam, co = camera((.030, -.95, .178), aim, 52, .925, 6.3)
render_settings(SPP, SCALE)
S.cycles.max_bounces, S.cycles.transmission_bounces = 14, 12
S.render.filepath = os.path.abspath(OUT)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'night_train.blend'))
bpy.ops.render.render(write_still=True); print('DONE', S.render.filepath)
