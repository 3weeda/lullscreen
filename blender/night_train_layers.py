"""Splits the night train into layers for the site and the screen saver.
Blender -b --factory-startup -P night_train_layers.py -- [samples] [passing]
Writes web/public/scenes/night-train and the two json files in web/src/scenes/night-train."""
import os, sys
sys.argv = sys.argv[:sys.argv.index('--') + 1] + (sys.argv[sys.argv.index('--') + 1:] or ['128'])
ONLY = 'passing' in sys.argv                 # `-- 64 passing` writes only the light of the passing lamps
if ONLY: sys.argv.remove('passing')
HERE = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(HERE, 'night_train.py')).read().split('S.render.filepath =')[0])
from layers import *
split = Splitter('night-train', cam, co)
S.cycles.film_transparent_glass, S.cycles.film_transparent_roughness = True, .1   # the night shows through the glass

def named(*starts): return [o for o in S.objects if o.type in ('MESH', 'CURVE') and o.name.startswith(starts)]
lamp_set, cup_set = named('lamp'), named(*cup_names)
clock_set = [o for o in parts if not o.name.startswith('glyph')]
room_set = named('table', 'wall', 'trim', 'gasket', 'ledge', 'bead', 'curtain', 'pane')
everything = lamp_set + cup_set + clock_set + room_set
for o in named('glyph', 'night'): o.hide_render = True
st.hide_render = True

def cards_are(m):
    for o in cards: o.data.materials[0] = m
def shoot(name, layer, box, width): split.shoot(name, layer, box, width, everything)

CLOCK, CUPBOX, LAMPBOX = (-.62, -.60, .34, .12), (.40, -.70, .84, .06), (-.90, -.52, -.42, .46)
solid = [o for o in room_set if not o.name.startswith('pane')]
split.write(
    scene={**split.camera(aim),
           'clock': {'position': list(clock.location), 'yaw': YAW, 'faceY': FY, 'midZ': MID, 'cards': [[round(k, 5) for k in c] for c in CARDS]},
           'cup': {'position': list(CUP), 'tea': LV, 'radius': ti},
           'window': {'y': GLASS, 'x': WX, 'z0': WZ0, 'z1': WZ1}},
    depth={'room': split.depth(solid, WHOLE, 120, 160), 'lamp': split.depth(lamp_set, LAMPBOX, 60, 70),
           'clock': split.depth(clock_set, CLOCK, 80, 50), 'cup': split.depth(cup_set, CUPBOX, 60, 60)})

if not ONLY:
    cards_are(DARK)
    split.quality = 80; split.format('RGBA')     # the grain of the wood makes large files
    shoot('room', room_set, WHOLE, 3328); split.quality = 92; split.format('RGBA'); shoot('clock', clock_set, CLOCK, 1840)
    shoot('cup', cup_set, CUPBOX, 960); shoot('lamp', lamp_set, LAMPBOX, 960)
    cards_are(WHITE)
    shoot('room-lit', room_set, WHOLE, 1040); shoot('clock-lit', clock_set, CLOCK, 1840)
    cards_are(DARK)
    for o in parts: o.hide_render = True    # the same table with no clock on it
    split.quality = 80; split.format('RGBA'); shoot('room-bare', room_set, WHOLE, 3328); split.quality = 92; split.format('RGBA')
    shoot('cup-bare', cup_set, CUPBOX, 960); shoot('lamp-bare', lamp_set, LAMPBOX, 960)
    for o in clock_set: o.hide_render = False

# A lamp by the track lights the car from three places: left, middle and right, kept in red, green
# and blue. The site slides from one to the next. The cards are white here, for the letters.
for o in S.objects:
    if o.type == 'LIGHT': o.hide_render = True
w.node_tree.nodes['Background'].inputs[1].default_value = 0
cards_are(WHITE)
passing = area('passing', (0, 0, 0), (0, 0, 0), (.10, .16), 34, (1, 1, 1)); passing.visible_glossy = False   # its mirror image on the table is drawn live
got = {}
for x in (-.62, 0, .62):
    passing.location = (x, GLASS + .62, .56)
    passing.rotation_euler = (Vector((0, -.05, .02)) - passing.location).to_track_quat('-Z', 'Y').to_euler()
    for name, layer, box, width in (('room', room_set, WHOLE, 1040), ('clock', clock_set, CLOCK, 700), ('cup', cup_set, CUPBOX, 480), ('lamp', lamp_set, LAMPBOX, 480)):
        shoot('passing', layer, box, width)
        im = bpy.data.images.load(S.render.filepath); im.alpha_mode = 'CHANNEL_PACKED'
        px = np.empty(len(im.pixels), np.float32); im.pixels.foreach_get(px); px = px.reshape(im.size[1], im.size[0], 4)
        got.setdefault(name, []).append(px[..., :3].mean(-1)); bpy.data.images.remove(im)
os.remove(S.render.filepath)
S.render.image_settings.color_mode = 'RGB'
for name, three in got.items():
    rgb = np.stack(three, -1); h_, w_ = rgb.shape[:2]
    im = bpy.data.images.new(name, w_, h_, alpha=False); px = np.ones((h_, w_, 4), np.float32); px[..., :3] = rgb
    im.pixels.foreach_set(px.ravel()); im.filepath_raw = os.path.join(split.pictures, name + '-passing.webp'); im.file_format = 'WEBP'; im.save(quality=90)
print('DONE all')
