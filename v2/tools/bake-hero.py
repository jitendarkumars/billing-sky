# The main character, from a big one-piece model to a small jointed one the game can move.
#   Blender -b --factory-startup --python tools/bake-hero.py -- <model.glb> <Color picture> <out folder> [thinned.blend]
# Out: hero.bin.gz (points, joints and triangles) and hero.webp. Blender axes: x front, y to the character's left in the game's +x, z up.
import bpy, sys, os, gzip, json, struct, math
from mathutils import Vector
glb, color, out, thin = (sys.argv[sys.argv.index('--') + 1:] + [''])[:4]; TRIS = 14000; UP = 0.4905; MID = 0.045; SIZE = 1.65
if thin: bpy.ops.wm.open_mainfile(filepath=thin)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=glb)
o = [x for x in bpy.data.objects if x.type == 'MESH'][0]; bpy.context.view_layer.objects.active = o
for q in bpy.data.objects: q.select_set(q == o)
o.parent = None; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
if not thin:
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-6); bpy.ops.object.mode_set(mode='OBJECT')
g = o.vertex_groups.new(name='less')
for v in o.data.vertices: g.add([v.index], 0.35 if 0.16 < v.co.z < 0.33 and v.co.x > 0.02 else 1, 'REPLACE')   # the face keeps more
d = o.modifiers.new('d', 'DECIMATE'); d.ratio = TRIS / len(o.data.polygons); d.vertex_group = 'less'; d.vertex_group_factor = 1; bpy.ops.object.modifier_apply(modifier='d'); o.vertex_groups.clear()
for p in o.data.polygons: p.use_smooth = True
# joints, in the order the game knows them: hips, chest, head, then the right leg (thigh, shin), left leg, right arm (upper, lower), left arm
J = {'hips': (-.045, 0, -.13), 'chest': (-.045, 0, -.09), 'head': (-.045, 0, .165)}; END = {'hips': (-.045, 0, -.09), 'chest': (-.045, 0, .165), 'head': (-.045, 0, .47)}
for n, s in (('R', -1), ('L', 1)):
    J['tha' + n] = (-.045, s * .055, -.15); J['shi' + n] = END['tha' + n] = (-.06, s * .078, -.31); END['shi' + n] = (-.05, s * .09, -.47)
    J['upp' + n] = (-.055, s * .108, .12); J['low' + n] = END['upp' + n] = (-.07, s * .146, 0); END['low' + n] = (-.025, s * .155, -.17)
ORDER = ['hips', 'chest', 'head', 'thaR', 'shiR', 'thaL', 'shiL', 'uppR', 'lowR', 'uppL', 'lowL']
a = bpy.data.armatures.new('a'); A = bpy.data.objects.new('a', a); bpy.context.scene.collection.objects.link(A); bpy.context.view_layer.objects.active = A; bpy.ops.object.mode_set(mode='EDIT')
for n in ORDER: b = a.edit_bones.new(n); b.head = J[n]; b.tail = END[n]
bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(True); A.select_set(True); bpy.context.view_layer.objects.active = A; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
name = {q.index: ORDER.index(q.name) for q in o.vertex_groups}; clamp = lambda x: max(0, min(1, x)); lost = 0; W = []
for v in o.data.vertices:
    w = [0.0] * 11
    for q in v.groups: w[name[q.group]] += q.weight
    y, z = v.co.y, v.co.z
    if sum(w) < .05:   # the heat did not reach it: the nearest joint takes it
        lost += 1; w = [0.0] * 11; w[min(range(11), key=lambda i: (lambda A, B, P: (P - (A + (B - A) * clamp((P - A).dot(B - A) / (B - A).length_squared))).length)(Vector(J[ORDER[i]]), Vector(END[ORDER[i]]), v.co))] = 1
    # the head turns as one piece, above the neck; the hair at the back hangs lower than the chin
    up = clamp((z - (.165 if v.co.x > -.1 else .14)) / .025); arm = sum(w[7:]);
    if z > .14 and abs(y) < .3 and up > 0: w = [k * (1 - up) for k in w]; w[2] += up
    elif z < .14: w[1] += w[2]; w[2] = 0
    if y > .02: w[5] += w[3]; w[6] += w[4]; w[9] += w[7]; w[10] += w[8]; w[3] = w[4] = w[7] = w[8] = 0
    elif y < -.02: w[3] += w[5]; w[4] += w[6]; w[7] += w[9]; w[8] += w[10]; w[5] = w[6] = w[9] = w[10] = 0
    if z < -.39: w = [0.0] * 11; w[6 if y > 0 else 4] = 1
    top = sorted(range(11), key=lambda i: -w[i])[:4]; t = sum(w[i] for i in top); W.append([(i, w[i] / t) for i in top])
me = o.data; uv = me.uv_layers.active.data; pts = []; seen = {}; body = []; shoe = []
for p in me.polygons:
    assert len(p.vertices) == 3; low = all(me.vertices[i].co.z < -.395 for i in p.vertices); c = []
    for l in p.loop_indices:
        i = me.loops[l].vertex_index; q = uv[l].uv; k = (i, round(q[0] * 65535), round(q[1] * 65535)); n = seen.get(k)
        if n is None: n = seen[k] = len(pts); pts.append(k)
        c.append(n)
    (shoe if low else body).extend(c)
P = [((me.vertices[i].co.y) * SIZE, (me.vertices[i].co.z + UP) * SIZE, (me.vertices[i].co.x + MID) * SIZE) for i, _, _ in pts]; lo = [min(p[k] for p in P) for k in range(3)]; hi = [max(p[k] for p in P) for k in range(3)]
game = lambda q: [round(q[1] * SIZE, 4), round((q[2] + UP) * SIZE, 4), round((q[0] + MID) * SIZE, 4)]
head = json.dumps({'n': len(pts), 'body': len(body), 'shoe': len(shoe), 'lo': lo, 'hi': hi, 'joints': [game(J[n]) for n in ORDER], 'ends': [game(END[n]) for n in ORDER]}).encode(); head += b' ' * (-len(head) % 4)
v = bytearray(); nr = bytearray(); tx = bytearray(); jo = bytearray(); we = bytearray()
for (i, a1, b1), p in zip(pts, P):
    v += struct.pack('<4H', *[round((p[k] - lo[k]) / (hi[k] - lo[k]) * 65535) for k in range(3)], 0); n = me.vertices[i].normal; nr += struct.pack('<4b', round(n.y * 127), round(n.z * 127), round(n.x * 127), 0); tx += struct.pack('<2H', max(0, min(65535, a1)), max(0, min(65535, 65535 - b1)))
    q = [round(x * 255) for _, x in W[i]]; q[0] += 255 - sum(q); jo += bytes(k for k, _ in W[i]); we += bytes(q)
raw = struct.pack('<I', len(head)) + head + v + nr + tx + jo + we + struct.pack('<%dH' % len(body + shoe), *(body + shoe)); open(os.path.join(out, 'hero.bin.gz'), 'wb').write(gzip.compress(raw, 9, mtime=0))
im = bpy.data.images.load(color); im.scale(1024, 1024); s = bpy.context.scene; s.render.image_settings.file_format = 'WEBP'; s.render.image_settings.quality = 84; s.render.image_settings.color_mode = 'RGB'; s.view_settings.view_transform = 'Standard'; im.save_render(os.path.join(out, 'hero.webp'), scene=s)
print('HERO', len(pts), 'points', (len(body) + len(shoe)) // 3, 'triangles', lost, 'lost', lo, hi)
