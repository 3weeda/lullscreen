"""A fire, a sleeping cat and a quiet room, painted by hand."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
P = {1: dict(wall=(.30, .36, .27), trim=(.62, .53, .38), rug=(.50, .16, .10), chair=(.16, .30, .30)),
     2: dict(wall=(.16, .24, .36), trim=(.50, .40, .28), rug=(.42, .20, .11), chair=(.55, .26, .10)),
     3: dict(wall=(.58, .42, .32), trim=(.70, .60, .44), rug=(.26, .36, .28), chair=(.50, .20, .16))}[V]
WALLP, TRIM, RUG, CHAIR = paint('wallp', P['wall'], .10, 1.6), paint('trim', P['trim'], .14, 5), paint('rug', P['rug'], .2, 12), paint('chair', P['chair'], .16, 6)
PLANK = wood('plank', (.17, .075, .032), (.27, .125, .055), (.36, .18, .085), (.8, 5, 5), (.6, .8), .03); STONE = [paint(f's{i}', c, .16, 7) for i, c in enumerate([(.40, .33, .27), (.33, .28, .25), (.46, .38, .30), (.36, .33, .31), (.42, .31, .24)])]
SOOT = paint('soot', (.045, .032, .028), .3, 6); LOG = paint('log', (.20, .095, .045), .4, 14); CREAMP = paint('cream', (.78, .68, .50), .08, 6); LEAF = paint('leafp', (.13, .27, .10), .3, 9); TERRA = paint('terra', (.55, .24, .13), .15, 9)

def flames(w, h, loc, seed=3):
    W, H = 520, 620; r = np.random.default_rng(seed); y, x = np.mgrid[0:H, 0:W].astype(np.float32); u = (x / W - .5) * 2; t = y / H
    def noise(sx, sy):
        f = np.fft.rfft2(r.standard_normal((H, W))); fy, fx = np.fft.fftfreq(H)[:, None], np.fft.rfftfreq(W)[None]; f = np.fft.irfft2(f * np.exp(-2 * pi ** 2 * ((fx * sx) ** 2 + (fy * sy) ** 2)), (H, W)); return f / f.std()
    u = u + .10 * noise(30, 60) * t ** .7 + .05 * noise(12, 26) * t; f = np.full((H, W), -1.)
    for c, tall, wide in ((0, .92, .34), (-.36, .66, .25), (.38, .72, .26), (-.66, .38, .20), (.68, .42, .20), (.17, .80, .20), (-.18, .78, .18)):
        k = np.clip(t / tall, 0, 1.4); shape = np.sin(pi * np.clip(k * .62 + .36, 0, 1)) ** 1.1 * (1 - k); f = np.maximum(f, np.where(k < 1, 1 - abs(u - c) / (wide * np.maximum(shape, .001) * 1.7 + .001), -1) * (.55 + .45 * (1 - k)))
    rgb = np.zeros((H, W, 3)); a = np.zeros((H, W))
    for lo, col in ((.0, (1.0, .15, .02)), (.20, (1.6, .42, .05)), (.42, (2.4, 1.0, .16)), (.64, (3.2, 2.2, .85))):
        m = np.clip((f - lo) * 26, 0, 1); rgb = rgb * (1 - m[..., None]) + m[..., None] * np.array(col); a = np.maximum(a, m)
    m = Mat('fire'); tx = m.n('ShaderNodeTexImage', image=image('fire', rgb, a)); e = m.n('ShaderNodeEmission', {'Color': tx.outputs[0], 'Strength': .75}).outputs[0]
    o = card('fire', w, h, loc, m.surface(m.n('ShaderNodeMixShader', {0: tx.outputs[1], 1: m.n('ShaderNodeBsdfTransparent').outputs[0], 2: e}).outputs[0])); o.visible_shadow = o.visible_diffuse = False; return o

def fireplace(x=0, wide=1.7, power=95):
    """The hearth, its front at y = -.35, against the wall at y = 0."""
    ow, oh = .46, .74; W = wide / 2; y = -.17
    z = .06; row = 0
    while z < 1.22:
        h = .13 + .035 * rng.random(); a = -W - (.10 if row % 2 else 0)
        while a < W:
            w = .22 + .16 * rng.random(); l, r = max(a, -W), min(a + w, W); a += w
            arch = lambda q: abs(q) < ow and z < oh - .10 * (q / ow) ** 2
            if arch((l + r) / 2): continue
            if l < -ow < r and z < oh: r = -ow
            if l < ow < r and z < oh: l = ow
            if r - l > .03: puff((r - l - .010, .36 + .03 * rng.random(), h - .010), (x + (l + r) / 2, y, z + h / 2), STONE[rng.integers(5)], e=.13, n=20)
        z += h; row += 1
    box('fill', (wide - .06, .20, 1.16), (x, -.08, .62), SOOT, .001); box('inside', (.94, .02, .80), (x, -.19, .42), SOOT, .001)
    puff((ow * 2 + .30, .40, .15), (x, y - .01, oh + .06), STONE[2], e=.14)
    box('mantel', (wide + .24, .46, .075), (x, -.22, 1.285), PLANK, .012); box('hearth', (wide + .30, .80, .06), (x, -.42, .03), STONE[3], .015)
    for i, (dx, dy, dz, r, yaw) in enumerate(((-.02, -.24, .13, .055, .10), (.03, -.33, .125, .050, -.12), (0, -.285, .215, .050, .28))): o = cyl(r, .60, (x - .30 + dx, dy, dz), LOG, (0, pi / 2, yaw), 20, .006)
    for s in (-1, 1): tube([(x + s * .27, -.42, .20), (x + s * .27, -.40, .10), (x + s * .27, -.18, .10)], .012, SOOT)
    flames(.70, .60, (x, -.30, .15)); flames(.50, .42, (x + .04, -.37, .13), 8)
    bulb((x, -.44, .36), power, (1, .42, .12), .14); return 1.3225

def armchair(loc, yaw, mat, scale=1.):
    o = [puff((.74, .72, .30), (0, 0, .27), mat, e=.22), puff((.60, .62, .20), (0, -.05, .47), mat, e=.30), puff((.76, .24, .80), (0, .33, .68), mat, (-.16, 0, 0), e=.34)]
    for s in (-1, 1): o.append(puff((.20, .74, .40), (s * .40, -.02, .46), mat, e=.32))
    for a in (-.3, .3):
        for b in (-.28, .28): o.append(cyl(.025, .13, (a, b, 0), PLANK))
    return group(o, loc, (0, 0, yaw), scale)
def picture(x, z, w, h, col, y=-.02):
    box('pf', (w, .03, h), (x, y, z), PLANK, .006); im = np.zeros((90, 120, 3)); yy, xx = np.mgrid[0:90, 0:120] / 90.; im[:] = (.62, .68, .60)
    im = over(im, ((.45 + .08 * np.sin(xx * 5)) - yy) * 40, col); im = over(im, ((.25 + .06 * np.sin(xx * 7 + 2)) - yy) * 40, tuple(c * .6 for c in col)); card('pic', w - .06, h - .06, (x, y - .017, z - h / 2 + .03), emit_image('pic', image('pic', im), .22))
def rug(loc, a, b, mat):
    for k, m in ((1, mat), (.86, CREAMP), (.80, mat), (.45, CREAMP), (.40, mat)): o = cyl(a * k, .012 + (1 - k) * .006, loc, m, n=96, bevel=.004); o.scale = (1, b / a, 1)
def night(W=900, H=900):
    x, y = field(W, H); im = grad(y, [(0, (.10, .18, .34)), (.5, (.09, .17, .36)), (1, (.025, .06, .19))]); im = firs(im, .18, 16, .34, (.035, .075, .15), 2, (.24, .33, .50)); im = over(im, (((.22 + .03 * ridge(W, 90))[None] - y) * H) / 3, (.30, .40, .58))
    im = over(im, (34 - np.hypot((x - .68) * W, (y - .80) * H)) / 3, (1.1, 1.0, .72)); return discs(im, 170, (0, 1), (0, 1), (1.5, 5), [(.8, .88, 1)], (.4, .9), 2)
def fairy(points, n):
    for i in range(n):
        t = i / (n - 1) * (len(points) - 1); k = min(int(t), len(points) - 2); a, b = Vector(points[k]), Vector(points[k + 1]); p = a.lerp(b, t - k); p.z -= .07 * sin(pi * (t - k)); puff((.022,) * 3, p, FAIRY, e=1, n=8)
FAIRY = glow('fairy', 7, (1, .66, .28))
def rows(x0, x1, y0, y1):
    n = round((y1 - y0) / .16)
    for i in range(n): box('plank', (x1 - x0, .156, .03), ((x0 + x1) / 2, y0 + (i + .5) * (y1 - y0) / n, -.015), PLANK, .003, seg=2)
CLOCKB = paint('clockbody', (.50, .22, .10), .2, 14); INK = glow('ink', 3.2, (1, .62, .24)); FACE = paint('face', (.06, .04, .035), .1)

rows(-3, 3, -4, .0); world((.30, .38, .55), .22)
if V == 1:                                                    # from the front: the fire in the middle, all of the room around it
    box('w', (6, .1, 3), (0, .05, 1.5), WALLP, .001); box('sk', (6, .03, .14), (0, -.01, .07), TRIM, .005); top = fireplace(0)
    clock('9:41', 'SAT 26 DEC PM', (0, -.24, top), 0, .46, CLOCKB, INK, FACE); plant((-.66, -.20, top), .055, 14, .26, mat=LEAF, potmat=TERRA); books((.52, -.20, top), [P['chair'], P['rug'], (.6, .45, .2)], .1); mug((.80, -.24, top), CREAMP)
    picture(0, 1.95, .80, .52, (.22, .38, .26)); picture(-1.45, 1.75, .40, .50, (.55, .33, .16)); rug((.05, -1.32, 0), 1.25, .68, RUG)
    cat((.40, -1.02, .020), .22, 1.35); armchair((-1.42, -.98, 0), .85, CHAIR); puff((.42, .16, .36), (-1.36, -.92, .74), CREAMP, (-.2, .1, .9), e=.5)
    plant((1.42, -.45, 0), .14, 20, .85, mat=LEAF, potmat=TERRA, wide=.13, droop=.6); lamp((-1.95, -.30, .62), .62, .20, TRIM, power=14, strength=2.2); cyl(.26, .04, (-1.95, -.30, .58), PLANK); cyl(.03, .58, (-1.95, -.30, 0), PLANK)
    for i in range(3): cyl(.055, .42, (1.05 + .115 * (i % 2), -.62 + .02, .12 + .1 * (i // 2)), LOG, (pi / 2, 0, 0), 20)
    area('fill', (0, -3.4, 2.4), (0, 0, .8), (3, 2), 85, (1, .80, .62)); shoot((.0, -3.75, 1.22), (0, 0, .87), 26, 3, 16, .3, painted=7, look='AgX - Punchy')
if V == 2:                                                    # from the corner: the window with snow on one side, the fire on the other
    WIN = (-2.10, -1.02, .95, 2.10); wall(-3, 3, 0, 3, 0, [WIN], WALLP, .2); frame(WIN, .06, TRIM, .07, .10, 2, 2, .035); box('sill', (1.28, .26, .05), (-1.56, -.06, .92), TRIM, .01); backdrop(night(), 4, 4, (-1.9, 1.6, -.3), .9)
    box('w2', (.1, 6, 3), (1.62, -2, 1.5), WALLP, .001); box('w3', (.1, 6, 3), (-2.75, -2, 1.5), WALLP, .001); top = fireplace(.42, 1.6)
    clock('9:41', 'SAT 26 DEC PM', (.40, -.24, top), -.25, .42, CLOCKB, INK, FACE); books((.92, -.22, top), [P['chair'], (.62, .55, .30)], .1); plant((-.18, -.22, top), .05, 12, .22, mat=LEAF, potmat=TERRA); fairy([(-.45, -.45, 1.31), (.0, -.46, 1.27), (.42, -.46, 1.27), (.86, -.46, 1.27), (1.3, -.45, 1.31)], 26)
    col = paint('drape', (.55, .22, .13), .2, 8); curtain(-2.34, -2.02, .75, 2.32, -.10, col, 4, .035); curtain(-1.12, -.84, .75, 2.32, -.10, col, 4, .035, 1); rod((-2.45, -.10, 2.33), (-.75, -.10, 2.33), .014, PLANK)
    plant((-1.88, -.06, .945), .06, 14, .28, mat=LEAF, potmat=TERRA); mug((-1.42, -.10, .945), CREAMP); picture(.42, 1.95, .60, .48, (.55, .30, .16)); rug((-.10, -1.40, 0), 1.15, .75, RUG)
    armchair((-1.42, -1.02, 0), .72, CHAIR); cat((-1.36, -1.10, .565), .72, 1.18, (.33, .30, .29), (.14, .13, .14)); puff((.50, .50, .16), (-.15, -1.45, .09), CREAMP, e=.45); books((-.12, -1.42, .165), [(.20, .32, .34), (.6, .24, .14)], .4)
    area('fill', (.2, -3.4, 2.4), (-.3, 0, .8), (3, 2), 62, (1, .78, .62)); area('moon', (-1.56, .5, 1.9), (-1.3, -1.4, .3), (1, 1), 26, (.45, .62, 1)); shoot((1.05, -3.05, 1.38), (-.52, -.25, .98), 25, 2.8, 16, .35, painted=7, look='AgX - Punchy')
if V == 3:                                                    # low and near: the cat takes the front, the fire glows behind it
    box('w', (6, .1, 3), (0, .05, 1.5), WALLP, .001); top = fireplace(-.62, 1.5, 70); rug((.15, -1.32, 0), 1.35, .70, RUG)
    puff((.92, .66, .15), (.30, -1.22, .10), CHAIR, e=.5); cat((.28, -1.24, .150), -.12, 1.42, (.80, .68, .50), (.62, .42, .24), (.90, .84, .74))
    o = cyl(.24, .035, (1.16, -.86, .40), PLANK); [rod((1.16 + .16 * cos(a), -.86 + .16 * sin(a), 0), (1.16 + .10 * cos(a), -.86 + .10 * sin(a), .40), .016, PLANK) for a in (0, 2.1, 4.2)]
    clock('9:41', 'SAT 26 DEC PM', (1.10, -.86, .435), -.22, .36, CLOCKB, INK, FACE); mug((1.34, -.98, .435), CREAMP, yaw=.4); plant((1.72, -.30, 0), .13, 18, .75, mat=LEAF, potmat=TERRA, wide=.12, droop=.6)
    puff((.17, .17, .16), (-.42, -1.42, .09), paint('yarn', (.75, .36, .30), .3, 30), e=1); tube([(-.42 + .1 * t + .05 * sin(t * 5), -1.48 - .03 * cos(t * 4), .008) for t in np.linspace(0, 4.4, 40)], .006, paint('yarn2', (.75, .36, .30), .2, 30))
    lamp((1.95, -.20, .72), .55, .19, TRIM, power=12, strength=2.2); cyl(.22, .04, (1.95, -.20, .68), PLANK); cyl(.03, .68, (1.95, -.20, 0), PLANK)
    area('fill', (.8, -3.2, 2.2), (.2, -.5, .3), (2.5, 1.5), 60, (1, .78, .60)); shoot((.30, -2.62, .56), (.30, -.4, .44), 27, 1.5, 9, .3, painted=7, look='AgX - Punchy')
