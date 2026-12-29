"""Shapes for quick drafts of new scenes. Units are metres.
Blender -b --factory-startup -P train_seats.py -- [variant 1-3] [out.png] [width] [samples]"""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from things import *
A_ = sys.argv[sys.argv.index('--') + 1:]
V, OUT = int(A_[0]), A_[1]
WIDTH, SPP = int(A_[2]) if len(A_) > 2 else 800, int(A_[3]) if len(A_) > 3 else 24
R = lambda *a: tuple(math.radians(x) for x in a)

# ---------- shot ----------
def shoot(at, aim, lens=35, focus=None, fstop=4, exposure=.5, painted=0, look='AgX - Medium High Contrast', view='AgX'):
    camera(at, aim, lens, focus or (Vector(aim) - Vector(at)).length, fstop); render_settings(SPP, 100)
    r = S.render; r.resolution_x, r.resolution_y = WIDTH, WIDTH * 9 // 16; r.image_settings.file_format, r.filepath = 'PNG', os.path.abspath(OUT)
    v = S.view_settings; v.view_transform = view; v.look = look; v.exposure = exposure
    if painted:
        T = S.node_tree; comp = T.nodes['Composite']; src = comp.inputs[0].links[0].from_socket
        k = T.nodes.new('CompositorNodeKuwahara'); k.variation, k.uniformity, k.sharpness, k.eccentricity = 'ANISOTROPIC', 4, .8, 1.; k.inputs['Size'].default_value = painted * WIDTH / 1600
        h = T.nodes.new('CompositorNodeHueSat'); h.inputs['Saturation'].default_value = 1.18
        T.links.new(src, k.inputs[0]); T.links.new(k.outputs[0], h.inputs['Image']); T.links.new(h.outputs[0], comp.inputs[0])
    bpy.ops.render.render(write_still=True); print('DONE', OUT)
