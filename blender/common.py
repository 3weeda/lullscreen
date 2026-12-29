"""What every scene shares: shapes, materials, steam, camera and render settings. Units are metres."""
import bpy, math, os, sys
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
COL = S.collection

def arguments(time):
    """[samples] [scale%] [HH:MM] [output.png] after the --"""
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    return (int(a[0]) if a else 64, int(a[1]) if len(a) > 1 else 50, a[2] if len(a) > 2 else time,
            a[3] if len(a) > 3 else os.path.join(HERE, '../stills/preview.png'))

# ---------- helpers ----------
def add(name, data, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    o = bpy.data.objects.new(name, data)
    o.location, o.rotation_euler = loc, rot
    COL.objects.link(o)
    if mat: data.materials.append(mat)
    return o

def mesh(name, verts, faces, smooth=True):
    m = bpy.data.meshes.new(name)
    m.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    m.update()
    if smooth: m.shade_smooth()
    return m

def box(name, size, loc, mat, bevel=.002, rot=(0, 0, 0), seg=5):
    x, y, z = (s / 2 for s in size)
    v = [(a, b, c) for a in (-x, x) for b in (-y, y) for c in (-z, z)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = add(name, mesh(name, v, f), loc, rot, mat)
    b = o.modifiers.new('b', 'BEVEL'); b.width, b.segments = bevel, seg
    o.modifiers.new('n', 'WEIGHTED_NORMAL')
    return o

def lathe(name, profile, mat, loc, n=128):
    p = np.array(profile); k = len(p)
    a = np.linspace(0, 2 * math.pi, n, endpoint=False)
    v = [(r * math.cos(t), r * math.sin(t), z) for t in a for r, z in p]
    f = [(i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + j + 1, i * k + j + 1)
         for i in range(n) for j in range(k - 1)]
    return add(name, mesh(name, v, f), loc, (0, 0, 0), mat)

def blur(a, s):
    """Gaussian blur of a 2D array, wrapping at the edges."""
    fy = np.fft.fftfreq(a.shape[0])[:, None]; fx = np.fft.rfftfreq(a.shape[1])[None]
    return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (math.pi * s) ** 2 * (fx ** 2 + fy ** 2)), a.shape)

def image(name, rgb, alpha=None, data=False):
    h, w = rgb.shape[:2]
    px = np.ones((h, w, 4), np.float32); px[..., :3] = rgb
    if alpha is not None: px[..., 3] = alpha
    im = bpy.data.images.new(name, w, h, alpha=alpha is not None, float_buffer=True, is_data=True)
    im.pixels.foreach_set(px.ravel()); im.pack()
    return im

class Mat:
    def __init__(self, name):
        self.m = bpy.data.materials.new(name); self.m.use_nodes = True
        self.t = self.m.node_tree; self.t.nodes.clear()
        self.out = self.n('ShaderNodeOutputMaterial')
    def n(self, kind, inputs=None, **props):
        x = self.t.nodes.new(kind)
        for k, v in props.items(): setattr(x, k, v)
        for k, v in (inputs or {}).items():
            if isinstance(v, bpy.types.NodeSocket): self.t.links.new(v, x.inputs[k])
            else: x.inputs[k].default_value = v
        return x
    def surface(self, s): self.t.links.new(s, self.out.inputs['Surface']); return self.m
    def bsdf(self, **kw):
        return self.n('ShaderNodeBsdfPrincipled', {k.replace('_', ' '): v for k, v in kw.items()})
    def ramp(self, fac, stops):
        r = self.n('ShaderNodeValToRGB', {'Fac': fac}); e = r.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for el, (p, c) in zip(e, stops): el.position, el.color = p, (*c, 1)
        return r.outputs['Color']

def plain(name, color, rough=.5, **kw):
    m = Mat(name); return m.surface(m.bsdf(Base_Color=(*color, 1), Roughness=rough, **kw).outputs[0])

def wood(name, dark, mid, light, stretch, rough=(.32, .5), bump=.12):
    m = Mat(name); g = m.n('ShaderNodeTexCoord').outputs['Object']
    p = m.n('ShaderNodeMapping', {'Vector': g, 'Scale': stretch}).outputs[0]
    warp = m.n('ShaderNodeTexNoise', {'Vector': p, 'Scale': 1.3, 'Detail': 3}).outputs['Color']
    q = m.n('ShaderNodeMixRGB', {'Fac': .22, 'Color1': p, 'Color2': warp}, blend_type='ADD').outputs[0]
    rings = m.n('ShaderNodeTexNoise', {'Vector': q, 'Scale': 3, 'Detail': 9, 'Roughness': .62, 'Distortion': .5}).outputs['Fac']
    fine = m.n('ShaderNodeMapping', {'Vector': p, 'Scale': (2.5, 5, 5)}).outputs[0]
    pores = m.n('ShaderNodeTexNoise', {'Vector': fine, 'Scale': 7, 'Detail': 4, 'Roughness': .7}).outputs['Fac']
    c = m.ramp(rings, [(.3, dark), (.5, mid), (.72, light)])
    pc = m.ramp(pores, [(.36, (.45, .4, .36)), (.5, (1, 1, 1))])
    c = m.n('ShaderNodeMixRGB', {'Fac': .75, 'Color1': c, 'Color2': pc}, blend_type='MULTIPLY').outputs[0]
    r = m.n('ShaderNodeMapRange', {'Value': rings, 'To Min': rough[1], 'To Max': rough[0]}).outputs[0]
    b = m.n('ShaderNodeBump', {'Height': pores, 'Strength': bump, 'Distance': .0004}).outputs[0]
    return m.surface(m.bsdf(Base_Color=c, Roughness=r, Normal=b).outputs[0])

def emit_image(name, im, strength, alpha=False):
    m = Mat(name); t = m.n('ShaderNodeTexImage', image=im)
    e = m.n('ShaderNodeEmission', {'Color': t.outputs[0], 'Strength': strength}).outputs[0]
    return m.surface(e)

def card(name, w, h, loc, mat):
    m = mesh(name, [(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h)], [(0, 1, 2, 3)], False)
    uv = m.uv_layers.new(); uv.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1])
    return add(name, m, loc, (0, 0, 0), mat)

def glow(name, strength, color=(1, .36, .075)):
    m = Mat(name); return m.surface(m.n('ShaderNodeEmission', {'Color': (*color, 1), 'Strength': strength}).outputs[0])

# ---------- steam: thin ribbons carried by a slow swirl ----------
def steam():
    H, W = 1200, 620
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); v = yy / H
    def field(sx, sy):
        """Smooth noise, sx by sy pixels per feature."""
        f = np.fft.rfft2(rng.standard_normal((H, W)))
        fy, fx = np.fft.fftfreq(H)[:, None], np.fft.rfftfreq(W)[None]
        f = np.fft.irfft2(f * np.exp(-2 * math.pi ** 2 * ((fx * sx) ** 2 + (fy * sy) ** 2)), (H, W)); return f / f.std()
    def at(f, x, y): return f[np.clip(y, 0, H - 1).astype(int), np.clip(x, 0, W - 1).astype(int)]
    grow = np.clip(v * 1.6, 0, 1) ** 1.2
    bend = W / 2 + 34 * np.sin(v * 5.2 + .6) * grow + 16 * v * W / 100
    x = xx - bend + (46 * field(70, 120) + 17 * field(26, 44)) * grow
    half = 82 + 62 * v                                  # the plume widens as it rises
    s_ = x / half
    u = W / 2 + s_ * 150
    total = np.zeros((H, W))
    for sx, power, w in ((26, 5, 1.), (15, 7, .7), (48, 2.5, .8)):
        total += w * np.clip(1 - np.abs(at(field(sx, 330), u, yy)) * 1.15, 0, 1) ** power
    total = total * np.exp(-(s_ * 1.25) ** 4) * (.55 + .45 * np.clip(field(90, 110) * .6 + .5, 0, 1))
    total = blur(total, 2.6) * .55 + blur(total, 13) * .7
    total *= np.clip(v / .05, 0, 1) * np.clip(1 - v / .97, 0, 1) ** 1.25 * np.clip(np.minimum(xx, W - 1 - xx) / 50, 0, 1)
    return np.clip(total / np.percentile(total, 99.7), 0, 1)
def steam_card(loc):
    """The steam as a picture, for the still only: the site and the savers draw it live."""
    m = Mat('steam'); t = m.n('ShaderNodeTexImage', image=image('steam', np.repeat(steam()[..., None], 3, -1)))
    k = m.n('ShaderNodeMath', {0: t.outputs[0], 1: .27}, operation='MULTIPLY').outputs[0]
    e = m.n('ShaderNodeEmission', {'Color': (.62, .66, .74, 1), 'Strength': .5}).outputs[0]
    st = card('steam', .135, .26, loc, m.surface(m.n('ShaderNodeMixShader', {0: k, 1: m.n('ShaderNodeBsdfTransparent').outputs[0], 2: e}).outputs[0]))
    st.visible_shadow = st.visible_glossy = st.visible_diffuse = False
    return st

# ---------- light, camera and render ----------
def area(name, loc, to, size, energy, color):
    l = bpy.data.lights.new(name, 'AREA'); l.shape, l.size, l.size_y, l.energy, l.color = 'RECTANGLE', *size, energy, color
    o = add(name, l, loc); o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; return o

def camera(at, aim, lens, focus, fstop):
    cam = bpy.data.cameras.new('cam'); co = add('cam', cam, at); S.camera = co; cam.lens, cam.clip_start = lens, .01
    co.rotation_euler = (Vector(aim) - co.location).to_track_quat('-Z', 'Y').to_euler()
    cam.dof.use_dof, cam.dof.focus_distance, cam.dof.aperture_fstop = True, focus, fstop
    return cam, co

def render_settings(spp, scale):
    S.render.engine = 'CYCLES'; cy = S.cycles
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices()
    for d in pr.devices: d.use = d.type == 'METAL'
    cy.device, cy.samples, cy.use_denoising, cy.denoiser = 'GPU', spp, True, 'OPENIMAGEDENOISE'
    cy.max_bounces, cy.transmission_bounces, cy.transparent_max_bounces, cy.sample_clamp_indirect = 10, 8, 16, 4
    cy.caustics_refractive = cy.caustics_reflective = False
    S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = 3840, 2160, scale
    S.view_settings.view_transform, S.view_settings.look, S.view_settings.exposure = 'AgX', 'AgX - Medium High Contrast', .75
    S.use_nodes = True; T_ = S.node_tree; rl = T_.nodes['Render Layers']; comp = T_.nodes['Composite']
    gl = T_.nodes.new('CompositorNodeGlare'); gl.glare_type, gl.quality, gl.threshold, gl.size, gl.mix = 'FOG_GLOW', 'HIGH', 1.0, 8, -.72
    T_.links.new(rl.outputs[0], gl.inputs[0]); T_.links.new(gl.outputs[0], comp.inputs[0])
