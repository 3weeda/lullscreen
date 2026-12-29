"""A quiet corner of a space station."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
SHELL = plain('shell', (.52, .53, .54), .5); PAD = cloth('pad', (.46, .45, .42), .2, 400, .4); DARK = plain('dark', (.055, .060, .070), .45); ORANGE = cloth('orange', (.55, .17, .035), .3, 300); STRIP = glow('strip', 5, (1, .72, .44)); CYAN = glow('cyan', 3, (.30, .80, 1)); INK = glow('ink', 5, (1, .62, .28)); GREY = plain('grey', (.24, .26, .29), .5)
def only(light, *objs):
    c = bpy.data.collections.new('only'); [c.objects.link(o) for o in objs]; light.light_linking.receiver_collection = c
def planet(loc, r, sun_from, kind='earth'):
    m = Mat('planet'); g = m.n('ShaderNodeTexCoord').outputs['Object']; k = 1 / r
    p = m.n('ShaderNodeMapping', {'Vector': g, 'Scale': (k, k, k), 'Location': (.3, .1, .6), 'Rotation': (.5, .3, 1.1)}).outputs[0]
    if kind == 'earth':
        land = m.n('ShaderNodeTexNoise', {'Vector': p, 'Scale': 2.6, 'Detail': 14, 'Roughness': .58}).outputs['Fac']; c = m.ramp(land, [(.0, (.006, .030, .095)), (.50, (.012, .060, .15)), (.525, (.10, .13, .055)), (.60, (.20, .15, .075)), (.75, (.30, .26, .18))])
        warp = m.n('ShaderNodeTexNoise', {'Vector': p, 'Scale': 3.2, 'Detail': 4}).outputs['Color']; q = m.n('ShaderNodeMixRGB', {'Fac': .55, 'Color1': p, 'Color2': warp}, blend_type='ADD').outputs[0]
        cl = m.n('ShaderNodeTexNoise', {'Vector': q, 'Scale': 6.5, 'Detail': 15, 'Roughness': .64}).outputs['Fac']; a = m.n('ShaderNodeMapRange', {'Value': cl, 'From Min': .50, 'From Max': .70}).outputs[0]
        c = m.n('ShaderNodeMixRGB', {'Fac': a, 'Color1': c, 'Color2': (.86, .89, .92, 1)}).outputs[0]
    else:
        z = m.n('ShaderNodeMapping', {'Vector': p, 'Scale': (.35, .35, 5.2)}).outputs[0]; b = m.n('ShaderNodeTexNoise', {'Vector': z, 'Scale': 1.7, 'Detail': 8, 'Roughness': .55, 'Distortion': .35}).outputs['Fac']; c = m.ramp(b, [(.25, (.30, .13, .07)), (.42, (.62, .36, .19)), (.55, (.80, .60, .38)), (.72, (.50, .24, .13))])
    d = m.n('ShaderNodeBsdfDiffuse', {'Color': c}).outputs[0]; f = m.n('ShaderNodeLayerWeight', {'Blend': .22}).outputs['Facing']; hz = m.n('ShaderNodeMath', {0: f, 1: 3.}, operation='POWER').outputs[0]
    lit = m.n('ShaderNodeBsdfDiffuse', {'Color': (.25, .55, 1, 1) if kind == 'earth' else (1, .70, .45, 1)}).outputs[0]; o = lathe('planet', [(r * cos(a), r * sin(a)) for a in np.linspace(-pi / 2, pi / 2, 200)], m.surface(m.n('ShaderNodeMixShader', {0: hz, 1: d, 2: lit}).outputs[0]), loc, 300)
    if kind == 'earth':                                       # the thin blue air at the edge
        a = Mat('air'); t = a.n('ShaderNodeLayerWeight', {'Blend': .5}).outputs['Facing']; e = a.ramp(t, [(.0, (0, 0, 0)), (.80, (.00, .00, .00)), (.90, (.10, .30, .75)), (.955, (.03, .10, .30)), (1, (0, 0, 0))])
        s = lathe('air', [(r * 1.018 * cos(q), r * 1.018 * sin(q)) for q in np.linspace(-pi / 2, pi / 2, 200)], a.surface(a.n('ShaderNodeAddShader', {0: a.n('ShaderNodeEmission', {'Color': e, 'Strength': 2.2}).outputs[0], 1: a.n('ShaderNodeBsdfTransparent').outputs[0]}).outputs[0]), loc, 300); s.visible_shadow = s.visible_diffuse = False
    return o
def stars(w, h, loc, nebula=0):
    W, H = 2400, 1350; im = np.zeros((H, W, 3), np.float32) + np.array([.0015, .002, .004]); x, y = field(W, H)
    if nebula:
        n1, n2, n3 = cloud(W, H, 130, 110), cloud(W, H, 45, 40), cloud(W, H, 16, 14); band = np.exp(-((y - .55 - .25 * (x - .5) + .05 * n1) / .20) ** 2)
        im += (band * np.clip(n1 * .35 + n2 * .35 + n3 * .25 + .30, 0, 2))[..., None] * np.array([.07, .025, .10]) + (band * np.clip(n2 * .4 + n3 * .3 - n1 * .2 + .2, 0, 2))[..., None] * np.array([.02, .07, .14]) + (np.exp(-((y - .55 - .25 * (x - .5)) / .07) ** 2) * np.clip(.5 + n2 * .4, 0, 1.4))[..., None] * np.array([.12, .055, .055])
    discs(im, 1500, (0, 1), (0, 1), (.7, 1.5), [(1, 1, 1), (1, .85, .7), (.7, .85, 1)], (.15, 1.3), 1.2); discs(im, 50, (0, 1), (0, 1), (1.8, 2.6), [(1, 1, 1), (.75, .88, 1)], (1, 3), 2); return backdrop(im, w, h, loc, 1.)
def ring(r, y, z, mat, t=.03, x=0, n=96): return tube([(x + r * cos(a), y, z + r * sin(a)) for a in np.linspace(0, 2 * pi, n, endpoint=False)], t, mat, True)
def round_wall(x0, x1, z0, z1, y, cx, cz, r, mat, deep=.16):
    n = 96; a = np.linspace(0, 2 * pi, n, endpoint=False); v = [(cx + r * cos(t), y, cz + r * sin(t)) for t in a]
    for t in a: k = min((x1 - cx if cos(t) > 0 else cx - x0) / max(abs(cos(t)), 1e-6), (z1 - cz if sin(t) > 0 else cz - z0) / max(abs(sin(t)), 1e-6)); v.append((cx + k * cos(t), y, cz + k * sin(t)))
    v += [(cx + r * cos(t), y + deep, cz + r * sin(t)) for t in a]; add('rw', mesh('rw', v, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [(i, 2 * n + i, 2 * n + (i + 1) % n, (i + 1) % n) for i in range(n)], False), mat=mat)
def panel(x, z, w, h, y, mat=SHELL): puff((w - .012, .05, h - .012), (x, y, z), mat, e=.12, n=24)
def screen(loc, w, h, yaw=0, tilt=0):
    o = [box('scr', (w, .02, h), (0, 0, 0), DARK, .006), box('sf', (w - .02, .004, h - .02), (0, -.010, 0), glow('scrg', .10, (.10, .32, .42)), .001)]; pts = [(-w * .4 + w * .8 * t, -.014, h * .12 * sin(t * 13) * (1 - .5 * t) + h * .08) for t in np.linspace(0, 1, 60)]; o.append(tube(pts, .0018, CYAN)); o += [box('bar', (w * .05, .002, h * k), (-w * .36 + i * w * .085, -.0135, -h * .40 + h * k / 2), CYAN if i % 4 else INK, .0003, seg=1) for i, k in enumerate((.12, .2, .16, .28, .22, .1, .18, .25, .14))]; return group(o, loc, (tilt, 0, yaw))
if V == 1:                                                    # a round window over the earth
    cz = .56; round_wall(-3, 3, -.6, 3, .30, 0, cz, .60, SHELL, .22); ring(.62, .29, cz, DARK, .035); ring(.665, .285, cz, STEEL, .008); [cyl(.010, .012, (.665 * cos(a), .29, cz + .665 * sin(a)), STEEL, (pi / 2, 0, 0), 16) for a in np.linspace(0, 2 * pi, 24, endpoint=False)]; card('pane', 1.24, 1.24, (0, .50, cz - .62), PANE).visible_shadow = False
    stars(26, 14.6, (0, 13, -6.6)); pl = planet((-1.2, 11.5, -7.2), 7.6, None); [panel(sx * (1.02 + .62 * i), .15 + .5 * j, .60, .48, .27, SHELL if (i + j) % 3 else GREY) for sx in (-1, 1) for i in range(3) for j in range(4)]
    box('desk', (4, .95, .06), (0, -.20, -.03), plain('desk', (.34, .35, .37), .35), .015); box('edge', (4, .012, .012), (0, -.68, -.02), STRIP, .003)
    clock('22:07', 'SAT 26 DEC', (-.12, -.03, 0), .10, .31, SHELL, INK, DARK); mug((.20, -.14, 0), plain('mug', (.55, .17, .04), .35), .042, .088, yaw=-.4); steam_card((.20, -.11, .07)); screen((-.62, .02, .17), .40, .26, .45, -.12); plant((.62, .02, 0), .055, 20, .24, (.08, .24, .09), droop=.8, wide=.04, potmat=SHELL); notebook = book((.20, .14, .022), (.50, -.26, 0), (.09, .13, .20), .3)
    puff((.24, .24, .24), (-1.02, -.18, .13), plain('helmet', (.72, .72, .70), .3), e=1); o = puff((.19, .12, .15), (-.99, -.265, .14), plain('visor', (.35, .16, .04), .05, Metallic=1), (0, 0, .15), e=.9)
    only(sun((.45, .8, -.45), 5, (1, .96, .90), .5), pl); world((.10, .14, .22), .22); area('blue', (0, .7, .4), (0, -1, 0), (1, .8), 20, (.38, .62, 1)); area('warm', (-1.2, -1.6, 1.7), (0, 0, .2), (1, .6), 13, (1, .62, .34)); shoot((.02, -1.78, .52), (0, .05, .40), 32, 1.72, 5, .45, look='AgX - Punchy')
if V == 2:                                                    # a sleeping corner beside a row of windows
    H_ = [(-1.72 + i * .98, -.92 + i * .98, .92, 1.86) for i in range(4)]; wall(-3, 3.4, 0, 2.5, .15, H_, SHELL, .2)
    for h in H_: frame(h, .17, DARK, .07, .08, 1, 1); [cyl(.009, .01, (x, .125, z), STEEL, (pi / 2, 0, 0), 12) for x in np.linspace(h[0], h[1], 5) for z in (h[2], h[3])]
    stars(40, 22.5, (-6, 17, -9)); pl = planet((-7.5, 15.5, -7.8), 9.4, None); box('floor', (8, 6, .04), (0, -2, -.02), DARK, .001); box('ceil', (8, 6, .04), (0, -2, 2.46), SHELL, .001); box('end', (.1, 6, 2.6), (-2.35, -2, 1.25), SHELL, .001); [panel(0, 0, 1, 1, 0) for _ in ()]
    box('strip', (6, .03, .03), (0, .10, 2.36), STRIP, .008); box('strip2', (6, .02, .02), (0, .12, .06), STRIP, .006); [puff((.045, .92, .72), (-2.28, -.55 - .95 * i, .42 + .75 * j), PAD, e=.16, n=24) for i in range(3) for j in range(3)]
    box('bunk', (2.2, .92, .34), (-1.05, -.36, .17), SHELL, .06, seg=8); puff((2.12, .88, .17), (-1.05, -.36, .42), PAD, e=.2); puff((1.25, .94, .13), (-.66, -.37, .50), ORANGE, e=.26); puff((.36, .62, .17), (-1.82, -.33, .57), PAD, (0, -.25, 0), e=.5); cat((-.60, -.42, .555), .45, 1.0, (.045, .043, .05), (.02, .02, .024), (.75, .73, .70), painted=False)
    box('unit', (.62, .52, .62), (.58, -.16, .31), SHELL, .05, seg=8); box('line', (.50, .01, .012), (.58, -.425, .42), DARK, .002); clock('22:07', 'SAT 26 DEC', (.50, -.12, .62), .30, .32, SHELL, INK, DARK); mug((.76, -.24, .62), plain('mug', (.55, .17, .04), .35), yaw=.5); plant((1.55, -.10, 0), .15, 22, .85, (.07, .22, .08), droop=.7, wide=.13, potmat=SHELL)
    only(sun((.55, .8, -.35), 5, (1, .96, .90), .5), pl); world((.10, .14, .22), .25); area('blue', (-.2, .5, 1.5), (-.5, -1.5, .4), (3, .8), 45, (.45, .68, 1)); area('warm', (1.4, -2.6, 2.2), (-.3, -.3, .6), (1.4, .8), 26, (1, .62, .34)); shoot((1.75, -2.55, 1.42), (-.52, .0, .98), 26, 2.6, 6, .45, look='AgX - Punchy')
if V == 3:                                                    # a wide window on a ringed planet
    WIN = (-1.45, 1.45, .10, 1.36); wall(-3.4, 3.4, -.6, 2.6, .36, [WIN], SHELL, .3); 
    for x in (-1.45, -.52, .52, 1.45): box('rib', (.075, .16, 1.40), (x, .42, .73), DARK, .015)
    for z in (.08, 1.38): box('rib', (3.0, .16, .075), (0, .42, z), DARK, .015)
    stars(34, 19, (0, 16, -8.4), 1); pl = planet((1.25, 14, 1.35), 2.25, None, 'gas'); m = Mat('rings'); g = m.n('ShaderNodeTexCoord').outputs['Object']; l = m.n('ShaderNodeVectorMath', {0: g}, operation='LENGTH').outputs['Value']
    n_ = m.n('ShaderNodeTexNoise', {'W': l, 'Scale': 7, 'Detail': 8, 'Roughness': .7}, noise_dimensions='1D').outputs['Fac']; k = m.n('ShaderNodeMapRange', {'Value': n_, 'From Min': .36, 'From Max': .66}).outputs[0]; rg = lathe('rings', [(2.85, 0), (4.9, 0)], m.surface(m.n('ShaderNodeMixShader', {0: k, 1: m.n('ShaderNodeBsdfTransparent').outputs[0], 2: m.n('ShaderNodeEmission', {'Color': (.86, .62, .42, 1), 'Strength': .55}).outputs[0]}).outputs[0]), (1.25, 14, 1.35), 256); rg.rotation_euler = (.30, -.32, 0)
    box('desk', (4.4, .95, .06), (0, -.20, -.03), DARK, .015); box('edge', (4.4, .012, .012), (0, -.68, -.02), glow('strip3', 4, (.55, .45, 1)), .003); box('strip', (3, .02, .02), (0, .34, 1.52), glow('strip4', 4, (.55, .45, 1)), .005)
    clock('22:07', 'SAT 26 DEC', (-.22, -.04, 0), .10, .33, GREY, INK, DARK); mug((.13, -.16, 0), plain('mug', (.62, .60, .56), .35), yaw=-.4); steam_card((.13, -.13, .07)); screen((-.80, .06, .16), .36, .24, .42, -.12); screen((.82, .06, .16), .36, .24, -.42, -.12); lathe('globe', [(.07 * cos(a), .07 * sin(a)) for a in np.linspace(-pi / 2, pi / 2, 40)], PANE, (.46, -.05, .085)); cyl(.05, .016, (.46, -.05, 0), WALNUT((9, 20, 20))); plant((.46, -.05, -.030), .022, 14, .075, (.10, .30, .10), droop=1, wide=.018, potmat=GREY)
    only(sun((.75, .45, -.30), 4.5, (1, .92, .82), .5), pl); world((.12, .12, .24), .25); area('violet', (0, .7, 1.2), (0, -1, 0), (2.4, .8), 22, (.62, .55, 1)); area('warm', (-1.0, -1.7, 1.6), (0, 0, .2), (1, .6), 16, (1, .70, .46)); shoot((.02, -1.85, .60), (0, .05, .52), 30, 1.8, 5, .45, look='AgX - Punchy')
