"""Splits a scene into the pictures that the site and the screen savers lay over each other.
A scene's own *_layers.py runs the scene first, then calls these."""
import json
from common import *

WIDE, TALL = 1.3, 2.6                       # how much more than the 16:9 frame the layers cover
WHOLE = (-WIDE, -TALL, WIDE, TALL)

class Splitter:
    def __init__(self, name, cam, co):
        self.cam, self.co = cam, co
        out = os.environ.get('OUT')         # to try things out without touching the real pictures
        self.pictures = out or os.path.join(HERE, '../web/public/scenes', name)
        self.numbers = out or os.path.join(HERE, '../web/src/scenes', name)
        for d in (self.pictures, self.numbers): os.makedirs(d, exist_ok=True)
        S.use_nodes = False                 # the site draws the glow itself
        S.render.film_transparent = True
        cam.sensor_fit = 'HORIZONTAL'; cam.sensor_width = 36 * WIDE
        self.format('RGBA')
        bpy.context.view_layer.update()
        self.cx = 18 / cam.lens             # half width of the 16:9 frame at distance 1
        self.cz = self.cx * 9 / 16
        self.known = {}

    quality = 92

    def format(self, mode):
        i = S.render.image_settings; i.file_format, i.color_mode, i.quality = 'WEBP', mode, self.quality

    def camera(self, aim):
        return {'camera': {'position': list(self.co.location), 'target': list(aim), 'halfWidth': self.cx, 'halfHeight': self.cz},
                'cover': {'wide': WIDE, 'tall': TALL}}

    def write(self, **files):
        for name, data in files.items():
            with open(os.path.join(self.numbers, name + '.json'), 'w') as f: json.dump(data, f, separators=(',', ':'))

    def shoot(self, name, layer, box, width, everything):
        """box: left, bottom, right, top in units of the 16:9 frame, whose own box is -1, -1, 1, 1."""
        for o in everything: o.visible_camera = o in layer
        r = S.render; r.resolution_percentage = 100
        r.resolution_x = round(width * 2 * WIDE / (box[2] - box[0]))
        r.resolution_y = round(r.resolution_x * 9 / 16 * TALL / WIDE)
        r.use_border = r.use_crop_to_border = True
        r.border_min_x, r.border_max_x = (box[0] / WIDE + 1) / 2, (box[2] / WIDE + 1) / 2
        r.border_min_y, r.border_max_y = (box[1] / TALL + 1) / 2, (box[3] / TALL + 1) / 2
        r.filepath = os.path.join(self.pictures, name + '.webp'); bpy.ops.render.render(write_still=True); print('DONE', name, flush=True)

    def depth(self, layer, box, nx, ny):
        """Distance along the view axis on a grid; empty cells take the nearest known one."""
        for o in S.objects: o.hide_viewport = o.type != 'EMPTY' and o not in layer and o.type != 'CAMERA'
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); mw = self.co.matrix_world
        out = np.full((ny + 1, nx + 1), np.nan)
        for j in range(ny + 1):
            for i in range(nx + 1):
                x, y = box[0] + (box[2] - box[0]) * i / nx, box[1] + (box[3] - box[1]) * j / ny
                v = Vector((x * self.cx, y * self.cz, -1)); d = (mw.to_3x3() @ v).normalized()
                hit, p, *_ = S.ray_cast(dg, mw.translation, d)
                if hit: out[j, i] = -(mw.inverted() @ p).z
        for o in S.objects: o.hide_viewport = False
        while np.isnan(out).any():
            pad = np.pad(out, 1, constant_values=np.nan)
            near = np.stack([pad[1:-1, :-2], pad[1:-1, 2:], pad[:-2, 1:-1], pad[2:, 1:-1]])
            n = (~np.isnan(near)).sum(0); fill = np.nansum(near, 0) / np.maximum(n, 1)
            out = np.where(np.isnan(out) & (n > 0), fill, out)
        return {'box': box, 'nx': nx, 'ny': ny, 'depth': [round(float(k), 4) for k in out.ravel()]}
