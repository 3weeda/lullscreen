"""Splits the rainy night into layers for the site and the screen saver.
Blender -b --factory-startup -P rainy_night_layers.py -- [samples] [city|bare|clock]
Writes web/public/scenes/rainy-night and the two json files in web/src/scenes/rainy-night."""
import os, sys
sys.argv = sys.argv[:sys.argv.index('--') + 1] + (sys.argv[sys.argv.index('--') + 1:] or ['128'])
ONLY = [a for a in ('city', 'bare', 'clock') if a in sys.argv]   # `-- 16 city`, `-- 128 bare` or `-- 128 clock` writes only that part
for a in ONLY: sys.argv.remove(a)
HERE = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(HERE, 'rainy_night.py')).read().split('S.render.filepath =')[0])
from layers import *
split = Splitter('rainy-night', cam, co)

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

def shoot(name, layer, box, width): split.shoot(name, layer, box, width, clock_set + cup_set + glass_set + room_set)

ROOM, CLOCK, CUPBOX = WHOLE, (-.72, -.62, .13, .09), (.18, -.72, .70, .02)
info = {
    **split.camera(aim),
    'clock': {'position': list(clock.location), 'yaw': YAW, 'faceY': FY, 'midZ': CH / 2 + .002, 'digitX': DX, 'colon': COLON,
              'digitW': DW, 'digitH': DH, 'thick': T, 'gap': g,
              # x, z and height of each word beside the time
              'rows': {'day': [.083, .0165, .0078], 'date': [.083, -.0003, .0142], 'month': [.083, -.0172, .0078], 'half': [-.0195, -.019, .0062]}},
    'cup': {'position': list(CUP), 'tea': CUP[2] + lv, 'radius': R - TH},
    'glass': {'y': WY, 'z': GZ}, 'city': {'y': 1.0, 'z': -.22, 'w': 2.6, 'h': 1.17},
}
layers = {'room': split.depth(room_set, ROOM, 120, 160), 'clock': split.depth(clock_set, CLOCK, 80, 50), 'cup': split.depth(cup_set, CUPBOX, 80, 70)}
split.write(scene=info, depth=layers)

if ONLY in ([], ['clock']):
    light_up('off'); shoot('room', room_set, ROOM, 3328); shoot('clock', clock_set, CLOCK, 1640)
    light_up('on'); shoot('room-lit', room_set, ROOM, 1040); shoot('clock-lit', clock_set, CLOCK, 1640)
    if ONLY: sys.exit()
    light_up('time'); shoot('cup', cup_set, CUPBOX, 1000)
if ONLY in ([], ['bare']):                  # the same desk and cup with no clock on it, and none of its light
    for o in parts: o.hide_render = True
    shoot('room-bare', room_set, ROOM, 3328); shoot('cup-bare', cup_set, CUPBOX, 1000)
if ONLY == ['bare']: sys.exit()
split.format('RGB')
sky = bpy.data.images['city']; sky.colorspace_settings.name = 'Linear Rec.709'   # else the view transform is skipped
sky.save_render(os.path.join(split.pictures, 'city.webp'), scene=S)
print('DONE all')
