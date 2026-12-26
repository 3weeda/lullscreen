"""Splits the rainy night still into layers for the website.
Blender -b --factory-startup -P plates.py -- [samples]
Writes web/public/scene/*.webp and web/src/scene.json. The scene itself lives in rainy_night.py."""
import json, os, sys
sys.argv = sys.argv[:sys.argv.index('--') + 1] + (sys.argv[sys.argv.index('--') + 1:] or ['128'])
ONLY = [a for a in ('city', 'bare', 'clock') if a in sys.argv]   # `-- 16 city`, `-- 128 bare` or `-- 128 clock` writes only that part
for a in ONLY: sys.argv.remove(a)
HERE = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(HERE, 'rainy_night.py')).read().split('S.render.filepath =')[0])
OUTDIR = os.path.join(HERE, '../web/public/scene'); os.makedirs(OUTDIR, exist_ok=True)

WIDE, TALL = 1.3, 2.6                       # how much more than the 16:9 frame the layers cover
S.use_nodes = False                         # the site draws the glow itself
S.render.film_transparent = True
cam.sensor_fit = 'HORIZONTAL'; cam.sensor_width = 36 * WIDE
S.render.image_settings.file_format, S.render.image_settings.color_mode, S.render.image_settings.quality = 'WEBP', 'RGBA', 92
bpy.context.view_layer.update()
CX = 18 / cam.lens                          # half width of the 16:9 frame at distance 1
CZ = CX * 9 / 16

clock_set = [o for o in parts if o.type == 'MESH']
cup_set = [bpy.data.objects[n] for n in ('cup', 'handle', 'tea', 'coaster')]
glass_set = [o for o in S.objects if o.name.split('.')[0] in ('drops', 'mist', 'pane', 'city')]
room_set = [bpy.data.objects[n] for n in ('desk', 'sill', 'rail', 'post', 'bead')]
segments = [o for o in parts if o.name.startswith('segment')]
was = [o.data.materials[0] for o in segments]
st.hide_render = True
for o in parts: o.hide_render = o.name.startswith('date')

def light_up(state):
    for o, m in zip(segments, was): o.data.materials[0] = {'on': LIT, 'off': OFF, 'time': m}[state]

def shoot(name, layer, box, width):
    """box: left, bottom, right, top in units of the 16:9 frame, whose own box is -1, -1, 1, 1."""
    for o in clock_set + cup_set + glass_set + room_set: o.visible_camera = o in layer
    S.render.resolution_percentage = 100
    S.render.resolution_x = round(width * 2 * WIDE / (box[2] - box[0]))
    S.render.resolution_y = round(S.render.resolution_x * 9 / 16 * TALL / WIDE)
    r = S.render; r.use_border = r.use_crop_to_border = True
    r.border_min_x, r.border_max_x = (box[0] / WIDE + 1) / 2, (box[2] / WIDE + 1) / 2
    r.border_min_y, r.border_max_y = (box[1] / TALL + 1) / 2, (box[3] / TALL + 1) / 2
    r.filepath = os.path.join(OUTDIR, name + '.webp'); bpy.ops.render.render(write_still=True); print('DONE', name)

def depth(layer, box, nx, ny):
    """Distance along the view axis on a grid; empty cells take the nearest known one."""
    for o in S.objects: o.hide_viewport = o.type != 'EMPTY' and o not in layer and o.type != 'CAMERA'
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); mw = co.matrix_world
    out = np.full((ny + 1, nx + 1), np.nan)
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y = box[0] + (box[2] - box[0]) * i / nx, box[1] + (box[3] - box[1]) * j / ny
            v = Vector((x * CX, y * CZ, -1)); d = (mw.to_3x3() @ v).normalized()
            hit, p, *_ = S.ray_cast(dg, mw.translation, d)
            if hit: out[j, i] = -(mw.inverted() @ p).z
    for o in S.objects: o.hide_viewport = False
    while np.isnan(out).any():
        pad = np.pad(out, 1, constant_values=np.nan)
        near = np.stack([pad[1:-1, :-2], pad[1:-1, 2:], pad[:-2, 1:-1], pad[2:, 1:-1]])
        n = (~np.isnan(near)).sum(0); fill = np.nansum(near, 0) / np.maximum(n, 1)
        out = np.where(np.isnan(out) & (n > 0), fill, out)
    return {'box': box, 'nx': nx, 'ny': ny, 'depth': [round(float(k), 4) for k in out.ravel()]}

ROOM, CLOCK, CUPBOX = (-WIDE, -TALL, WIDE, TALL), (-.72, -.62, .13, .09), (.18, -.72, .70, .02)
info = {
    'camera': {'position': list(co.location), 'target': list(aim), 'halfWidth': CX, 'halfHeight': CZ},
    'clock': {'position': list(clock.location), 'yaw': YAW, 'faceY': FY, 'midZ': CH / 2 + .002, 'digitX': DX, 'colon': COLON,
              'digitW': DW, 'digitH': DH, 'thick': T, 'gap': g},
    'cup': {'position': list(CUP), 'tea': CUP[2] + lv, 'radius': R - TH},
    'glass': {'y': WY, 'z': GZ}, 'city': {'y': 1.0, 'z': -.22, 'w': 2.6, 'h': 1.17},
    'cover': {'wide': WIDE, 'tall': TALL},
}
layers = {'room': depth(room_set, ROOM, 120, 160), 'clock': depth(clock_set, CLOCK, 80, 50), 'cup': depth(cup_set, CUPBOX, 80, 70)}
for name, data in (('scene', info), ('depth', layers)):
    with open(os.path.join(HERE, f'../web/src/{name}.json'), 'w') as f: json.dump(data, f, separators=(',', ':'))

if ONLY in ([], ['clock']):
    light_up('off'); shoot('room', room_set, ROOM, 3328); shoot('clock', clock_set, CLOCK, 1640)
    light_up('on'); shoot('room-lit', room_set, ROOM, 1040); shoot('clock-lit', clock_set, CLOCK, 1640)
    if ONLY: sys.exit()
    light_up('time'); shoot('cup', cup_set, CUPBOX, 1000)
if ONLY in ([], ['bare']):                  # the same desk and cup with no clock on it, and none of its light
    for o in parts: o.hide_render = True
    shoot('room-bare', room_set, ROOM, 3328); shoot('cup-bare', cup_set, CUPBOX, 1000)
if ONLY == ['bare']: sys.exit()
S.render.image_settings.color_mode = 'RGB'
sky = bpy.data.images['city']; sky.colorspace_settings.name = 'Linear Rec.709'   # else the view transform is skipped
sky.save_render(os.path.join(OUTDIR, 'city.webp'), scene=S)
print('DONE all')
