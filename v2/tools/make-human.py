# A realistic main character, built from MPFB's (MakeHuman's) free CC0 body and assets.
#   blender -b --python tools/make-human.py -- <man|woman> <folder of CC0 assets> <out.blend> [preview.png]
# Needs Blender with the MPFB add-on, and these folders of "MakeHuman system assets" (CC0): skins, eyes/low-poly, eyebrows, eyelashes, hair, clothes/shoes02.
# Blender axes: x to the character's left, -y front, z up, in metres. tools/bake-human.py makes the game's files from the result.
import bpy, bmesh, sys, os, math, importlib
from mathutils import Vector, Matrix, noise
who, assets, out, *rest = sys.argv[sys.argv.index('--') + 1:]; man = who == 'man'
for n in ('bl_ext.blender_org.mpfb', 'bl_ext.user.mpfb'):
    try: bpy.ops.preferences.addon_enable(module=n); base = n; break
    except Exception: pass
S = lambda m, c: getattr(importlib.import_module(base + '.services.' + m), c)
HS, TS = S('humanservice', 'HumanService'), S('targetservice', 'TargetService')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

# ---- the body
m = TS.get_default_macro_info_dict(); m.update(gender=1.0 if man else 0.0, age=0.5, muscle=0.44 if man else 0.46, weight=0.45 if man else 0.42, height=0.5 if man else 0.55, proportions=0.8 if man else 0.88, cupsize=0.42, firmness=0.6); m['race'].update(asian=0.22, caucasian=0.58, african=0.2)
B = HS.create_human(mask_helpers=False, detailed_helpers=True, extra_vertex_groups=True, feet_on_ground=True, scale=0.1, macro_detail_dict=m)
T = os.path.join(os.path.dirname(importlib.import_module(base).__file__), 'data', 'targets')
U = 'expression/units/caucasian/'; smile = {U + 'mouth-corner-puller': .42, U + 'eyebrows-left-inner-up': .12, U + 'eyebrows-right-inner-up': .12, U + 'mouth-elevation': .1}
for f, w in ({'nose/nose-hump-incr': .22, 'chin/chin-width-incr': .2, 'eyes/l-eye-scale-incr': .22, 'eyes/r-eye-scale-incr': .22, 'nose/nose-point-width-incr': .12, 'torso/measure-shoulder-dist-decr': .8, **smile} if man else {'eyes/l-eye-scale-incr': .35, 'eyes/r-eye-scale-incr': .35, 'chin/chin-triangle': .2, 'nose/nose-hump-incr': .1, 'chin/chin-width-decr': .15, 'torso/measure-shoulder-dist-decr': .5, **smile}).items(): TS.load_target(B, os.path.join(T, f + '.target.gz'), weight=w)
TS.bake_targets(B); R = HS.add_builtin_rig(B, 'game_engine')
def asset(kind, name, sort):
    before = set(bpy.data.objects); HS.add_mhclo_asset(os.path.join(assets, kind, name, name + '.mhclo'), B, asset_type=sort, subdiv_levels=0, material_type='MAKESKIN'); o = [x for x in bpy.data.objects if x not in before and x.type == 'MESH'][0]
    for q in list(o.modifiers):
        if q.type != 'ARMATURE': o.modifiers.remove(q)
    return o
eyes = asset('eyes', 'low-poly', 'Eyes'); brow = asset('eyebrows', 'eyebrow001' if man else 'eyebrow010', 'Eyebrows'); lash = asset('eyelashes', 'eyelashes01', 'Eyelashes'); hair = asset('hair', 'short02' if man else 'ponytail01', 'Hair'); shoe = asset('clothes', 'shoes02', 'Clothes')
for q in list(B.modifiers):
    if q.type != 'ARMATURE': B.modifiers.remove(q)

# ---- fingers curl a little, as hands do at rest, and the arms come down
bpy.context.view_layer.objects.active = R; bpy.ops.object.mode_set(mode='POSE'); P = R.pose.bones
def turn(b, axis, deg): h = b.matrix.translation.copy(); b.matrix = Matrix.Translation(h) @ Matrix.Rotation(math.radians(deg), 4, axis) @ Matrix.Translation(-h) @ b.matrix; bpy.context.view_layer.update()
for s, q in (('l', 1), ('r', -1)):
    turn(P['upperarm_' + s], Vector((0, 1, 0)), q * 37)
    a, b, c = (P[n + '_01_' + s].matrix.translation.copy() for n in ('index', 'pinky', 'middle')); w = P['hand_' + s].matrix.translation.copy(); palm = (c - w).cross(b - a).normalized() * q; ax = (c - w).cross(palm).normalized()
    if (Matrix.Rotation(0.3, 3, ax) @ (c - w)).dot(palm) < 0: ax = -ax
    inward = 1 if (Vector((0, a.y, a.z)) - a).dot(palm) > 0 else -1   # the palm faces the thigh
    look = lambda f: (P[f + '_02_' + s].matrix.translation - P[f + '_01_' + s].matrix.translation).normalized(); m0 = look('middle')
    for f in ('index', 'ring', 'pinky'):   # fingers side by side, not spread
        v = look(f); v = (v - palm * v.dot(palm)).normalized(); u = (m0 - palm * m0.dot(palm)).normalized(); turn(P[f + '_01_' + s], palm, math.degrees(math.atan2(v.cross(u).dot(palm), v.dot(u))) * .9)
    for f in ('index', 'middle', 'ring', 'pinky'):
        for k, d in (('01', 5), ('02', 10), ('03', 7)): turn(P[f'{f}_{k}_{s}'], ax, inward * d)
bpy.ops.object.mode_set(mode='OBJECT')
palms = {}
for s, q in (('l', 1), ('r', -1)): a, b, c, w = (P[n].matrix.translation.copy() for n in ('index_01_' + s, 'pinky_01_' + s, 'middle_01_' + s, 'hand_' + s)); n = (c - w).cross(b - a).normalized(); palms[s] = [*(n if (P['middle_03_' + s].tail - c).dot(n) > 0 else -n)]   # the way the fingers curl is the way the palm looks
joints = {b.name: tuple(R.matrix_world @ b.matrix.translation) for b in P}; joints.update({b.name + '.end': tuple(R.matrix_world @ b.tail) for b in P})
for o in (B, eyes, brow, lash, hair, shoe):
    bpy.context.view_layer.objects.active = o
    for q in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=q.name)
    M = o.matrix_world.copy(); o.parent = None; o.data.transform(M); o.matrix_world = Matrix()
    if o.data.shape_keys: o.shape_key_clear()

# ---- which part of the body a point is, from its joints
bones = {b.name for b in P}; vg = {g.index: g.name for g in B.vertex_groups}
def share(v): return {vg[g.group]: g.weight for g in v.groups if vg.get(g.group) in bones and g.weight > 0}
W = [share(v) for v in B.data.vertices]; skin = B.vertex_groups['body'].index; real = [any(g.group == skin and g.weight > .5 for g in v.groups) for v in B.data.vertices]
J = {k: Vector(v) for k, v in joints.items()}; co = [v.co.copy() for v in B.data.vertices]
def along(p, a, b): d = b - a; return (p - a).dot(d) / d.length
def of(i, names): return sum(w for n, w in W[i].items() if any(n.startswith(k) for k in names))
FING = ('hand', 'thumb', 'index', 'middle', 'ring', 'pinky'); neck = J['neck_01']; head = J['head']; up = (head - neck).normalized()
def arm(i): s = 'l' if co[i].x > 0 else 'r'; return along(co[i], J['lowerarm_' + s], J['hand_' + s]) - (J['hand_' + s] - J['lowerarm_' + s]).length   # metres past the wrist
def limb(i): return of(i, ('upperarm', 'lowerarm') + FING) > .5
def rise(i): return (co[i] - neck).dot(up) - (head - neck).length * .42 + (co[i].y - neck.y) * .25   # above the collar
ankle = (J['foot_l'].z + J['foot_r'].z) / 2
def piece(name, keep):
    o = B.copy(); o.data = B.data.copy(); o.name = name; bpy.context.scene.collection.objects.link(o); q = bmesh.new(); q.from_mesh(o.data); q.verts.ensure_lookup_table(); bmesh.ops.delete(q, geom=[v for v in q.verts if not (real[v.index] and keep(v.index))], context='VERTS'); q.to_mesh(o.data); q.free(); o.data.materials.clear(); return o
above = lambda i: of(i, ('neck', 'head')) > .3 and not limb(i)
face = piece('head', lambda i: above(i) and rise(i) > -.075)
for v in face.data.vertices:   # the neck gets thinner where the collar covers it
    k = max(0, min(1, (.002 - ((v.co - neck).dot(up) - (head - neck).length * .42 + (v.co.y - neck.y) * .25)) / .02)); c = neck + up * (v.co - neck).dot(up); v.co += (c - v.co) * .13 * k
hands = piece('hands', lambda i: limb(i) and arm(i) > -.03); feet = piece('feet', lambda i: co[i].z < ankle + .05)
suit = piece('suit', lambda i: not (above(i) and rise(i) > .006) and not (limb(i) and arm(i) > .006) and co[i].z > ankle - .035)
bpy.data.objects.remove(B)

# ---- the flying suit: the body's own shape, let out, smoothed and folded
q = bmesh.new(); q.from_mesh(suit.data); bmesh.ops.subdivide_edges(q, edges=q.edges, cuts=1, use_grid_fill=True, smooth=.6); q.normal_update(); rim = {v for v in q.verts if v.is_boundary}; hip = J['pelvis'].z
for _ in range(14):
    n = {v: sum((x.other_vert(v).co for x in v.link_edges if x.is_boundary), Vector()) / 2 for v in rim if sum(x.is_boundary for x in v.link_edges) == 2}
    for v, p in n.items(): v.co = v.co.lerp(p, .5)
bmesh.ops.smooth_vert(q, verts=[v for v in q.verts if v not in rim and any(x.other_vert(v) in rim for x in v.link_edges)], factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
soft = lambda k: (lambda k: k * k * (3 - 2 * k))(max(0, min(1, k)))
wide = lambda p: .012 + .010 * soft((hip - .02 - p.z) / .3)
def sleeve(p):   # 0 on the body, 1 on the arm
    s = 'l' if p.x > 0 else 'r'; best = 9
    for a, b in (('upperarm_', 'lowerarm_'), ('lowerarm_', 'hand_')): u, w = J[a + s], J[b + s]; k = max(0, min(1.12, (p - u).dot(w - u) / (w - u).length_squared)); best = min(best, (p - u - (w - u) * k).length)
    t = along(p, J['upperarm_' + s], J['lowerarm_' + s]); k = max(0, min(1, (t - .02) / .09)); return k * k * (3 - 2 * k) if best < .095 and abs(p.x) > abs(J['upperarm_' + s].x) - .02 else 0
flat = [v for v in q.verts if v not in rim and sleeve(v.co) < .5]
for _ in range(26 if man else 70): bmesh.ops.smooth_vert(q, verts=flat, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
bmesh.ops.smooth_vert(q, verts=[v for v in q.verts if v not in rim], factor=.4, use_axis_x=True, use_axis_y=True, use_axis_z=True); q.normal_update()
snug = lambda p: 1 - .4 * soft(((p - neck).dot(up) + .03) / .035) if abs(p.x) < .1 else 1
for v in q.verts: v.co += v.normal * snug(v.co) * (wide(v.co) * (1 - .3 * sleeve(v.co)) + (.003 if man else .010) * (1 - sleeve(v.co)))
q.normal_update()
def folds(p):   # cloth gathers at elbows, knees, waist and hems
    k = 0
    for s in 'lr':
        for a, r in (('lowerarm_', .11), ('calf_', .15), ('foot_', .15), ('hand_', .1), ('upperarm_', .12), ('thigh_', .16)): k = max(k, 1 - (p - J[a + s]).length / r)
    k = max(k, .55 * (1 - abs(p.z - (hip + .10)) / .12)); k = max(0, k); u = noise.noise(Vector((p.x * 7, p.y * 7, p.z * 34)) + Vector((3, 1, 0))); return k * u * .0075 + noise.noise(p * 11) * .0022
ball = [v for v in q.verts if v not in rim and min((v.co - J['upperarm_' + s]).length for s in 'lr') < .135]
for _ in range(16): bmesh.ops.smooth_vert(q, verts=ball, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)   # round shoulders, no puffed sleeves
q.normal_update(); lift = {v: folds(v.co) for v in q.verts}
for v in q.verts: v.co += v.normal * lift[v]
e = [x for x in q.edges if x.is_boundary]; got = bmesh.ops.extrude_edge_only(q, edges=e)['geom']; edge = [v for v in got if isinstance(v, bmesh.types.BMVert)]; near = {}
for v in edge: v.co -= v.normal * .0 ; near[v] = sum(((w.co for x in v.link_edges for w in x.verts if w is not v)), Vector()) / max(1, len(v.link_edges))
loops = [];  todo = set(edge)
while todo:
    st = [todo.pop()]; lp = list(st)
    while st:
        v = st.pop()
        for x in v.link_edges:
            w = x.other_vert(v)
            if w in todo: todo.remove(w); st.append(w); lp.append(w)
    c = sum((v.co for v in lp), Vector()) / len(lp)
    for v in lp: v.co += (c - v.co).normalized() * .017   # hems turn inward
bmesh.ops.recalc_face_normals(q, faces=q.faces); q.to_mesh(suit.data); q.free()

# ---- the helmet: an open-face shell with a rim, vents and a chin strap
c = Vector(((max(v.co[0] for v in face.data.vertices) + min(v.co[0] for v in face.data.vertices)) / 2, 0, 0)); top = max(v.co.z for v in face.data.vertices); skull = [v.co for v in face.data.vertices if v.co.z > top - .15]; lo = [min(p[k] for p in skull) for k in range(3)]; hi = [max(p[k] for p in skull) for k in range(3)]
mid = Vector([(lo[k] + hi[k]) / 2 for k in range(3)]); mid.z = top - .098; rad = Vector(((hi[0] - lo[0]) / 2 + .021, (hi[1] - lo[1]) / 2 + .021, .098 + .022)); q = bmesh.new(); bmesh.ops.create_uvsphere(q, u_segments=36, v_segments=22, radius=1)
q.clear(); AZ, ROWS = 40, 11
def low(a): k = max(0, min(1, (a - .62) / .75)); k = k * k * (3 - 2 * k); return .22 - .80 * k + .10 * max(0, (a - 1.9) / 1.24)   # how low the rim comes: over the brow at the front, below the ears at the side
grid = []
for i in range(AZ):
    a = i / AZ * 2 * math.pi; f = min(a, 2 * math.pi - a); l = math.asin(low(f)); row = []
    for j in range(ROWS):
        e = l + (math.pi / 2 - l) * (j / ROWS) ** .9; d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))); ridge = .02 * max(0, 1 - abs(abs(d.x) - .42) / .13) * max(0, d.z) - .012 * max(0, 1 - (e - l) / .16); row.append(q.verts.new(mid + Vector((d.x * rad.x, d.y * rad.y, d.z * rad.z)) * (1 + ridge)))
    d = row[0].co - mid; row.insert(0, q.verts.new(mid + Vector((d.x * .985, d.y * .985, d.z)) - Vector((0, 0, .004)))); row.insert(0, q.verts.new(mid + Vector((d.x * .86, d.y * .87, d.z + .004)))); grid.append(row)
crown = q.verts.new(mid + Vector((0, 0, rad.z)))
lining = [[q.verts.new(mid + (grid[i][0].co - mid) * (1 - .015 * j) if j == 0 else mid + Vector((math.sin(i / AZ * 6.28319) * math.cos(e) * rad.x * .87, -math.cos(i / AZ * 6.28319) * math.cos(e) * rad.y * .88, math.sin(e) * rad.z * .9))) for j, e in ((j, (lambda l: l + (math.pi / 2 - l) * j / 5)(math.asin(low(min(i / AZ * 2 * math.pi, 2 * math.pi - i / AZ * 2 * math.pi))))) for j in range(5))] for i in range(AZ)]; inner = q.verts.new(mid + Vector((0, 0, rad.z * .9)))
for i in range(AZ):
    a, b = grid[i], grid[(i + 1) % AZ]
    for j in range(len(a) - 1): q.faces.new((a[j], b[j], b[j + 1], a[j + 1]))
    q.faces.new((a[-1], b[-1], crown)); a, b = lining[i], lining[(i + 1) % AZ]; q.faces.new((inner, b[-1], a[-1]))
    for j in range(4): q.faces.new((a[j + 1], b[j + 1], b[j], a[j]))
me = bpy.data.meshes.new('cap'); q.to_mesh(me); q.free(); cap = bpy.data.objects.new('cap', me); bpy.context.scene.collection.objects.link(cap)
from mathutils.bvhtree import BVHTree
dg = bpy.context.evaluated_depsgraph_get(); bvh = BVHTree.FromObject(face, dg); chin = min((v.co for v in face.data.vertices if v.co.y < mid.y - .04 and v.co.z > top - .27), key=lambda p: p.z + p.y * .4).copy(); q = bmesh.new(); ring = []
for k in range(25):
    a = math.pi * (k / 24); side = math.cos(a); z = mid.z - .045 - math.sin(a) ** .8 * (mid.z - .045 - chin.z + .004); y = mid.y + .012 + (chin.y - mid.y + .022) * math.sin(a) ** 1.2; far = Vector((side * .2, y, z - (.12 if abs(side) < .55 else 0))); tgt = Vector((0, y, z + .03)); hit = bvh.ray_cast(far, (tgt - far).normalized()); p = hit[0] if hit[0] else Vector((side * .06, y, z)); n = hit[1] if hit[0] else Vector((side, 0, -.3)).normalized(); p = p + n * .003; ring.append((q.verts.new(p + Vector((0, -.007, 0))), q.verts.new(p + Vector((0, .007, 0)))))
for a, b in zip(ring, ring[1:]): q.faces.new((a[0], a[1], b[1], b[0]))
bmesh.ops.recalc_face_normals(q, faces=q.faces); me = bpy.data.meshes.new('strap'); q.to_mesh(me); q.free(); strap = bpy.data.objects.new('strap', me); bpy.context.scene.collection.objects.link(strap)

# ---- the harness: a rounded pack, and straps laid on the suit by looking outward from inside the chest
suitree = BVHTree.FromObject(suit, dg); hx = .088 if man else .076; cz = J['upperarm_l'].z - .10; axis = J['spine_02'].y; ribs = []; Z = Vector((0, 0, 1))
def lay(o, d): h = suitree.ray_cast(o, d.normalized()); return h[0] if h[0] else o + d.normalized() * .12
def onto(p, lift): c, n, _, _ = suitree.find_nearest(p); n = n if n.dot(p - Vector((0, axis, p.z - .05))) > 0 else -n; return c + n * max(lift, (p - c).dot(n) if lift > 0 else lift)   # never under the cloth
def ribbon(pts, closed=False):   # pts: for each step the two edges, on the cloth
    q = bmesh.new(); rows = [[q.verts.new(p) for p in (a[0], a[1], b[1], b[0])] for a, b in pts]; n = len(rows)
    for i in range(n if closed else n - 1):
        a, b = rows[i], rows[(i + 1) % n]
        for j in range(3): q.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
    bmesh.ops.recalc_face_normals(q, faces=q.faces); ribs.append(q)
def even(l, closed=False):   # a strap is stiffer than the cloth under it
    for _ in range(5): l = [l[i] if not closed and i in (0, len(l) - 1) else l[i] * .5 + (l[i - 1] + l[(i + 1) % len(l)]) * .25 for i in range(len(l))]
    return l
def pair(f, n, closed=False, lift=.007): return list(zip(*[[onto(p, h) for p in even([lay(*f(i / (n if closed else n - 1), e)) for i in range(n)], closed)] for e, h in ((-1, -.004), (-1, lift), (1, lift), (1, -.004))]))
def strap_of(f, n, closed=False, lift=.007): ribbon([((a, b), (d, c)) for a, b, c, d in pair(f, n, closed, lift)], closed)
for g in (1, -1):
    def over(t, e, g=g): a = math.radians(-56 + 208 * t); return Vector((g * hx + e * .021, axis, cz)), Vector((g * .0, -math.cos(a), math.sin(a)))
    strap_of(over, 30, lift=.013)
strap_of(lambda t, e: (Vector(((t * 2 - 1) * (hx - .012), axis, cz + .012 + e * .011)), Vector((0, -1, 0))), 9, lift=.015)
strap_of(lambda t, e: (Vector((0, J['spine_01'].y, hip + .098 + e * .02)), Vector((math.sin(t * 6.28319), -math.cos(t * 6.28319), 0))), 40, True, .017)
q = bmesh.new(); bmesh.ops.create_cube(q, size=2); bmesh.ops.subdivide_edges(q, edges=q.edges, cuts=5, use_grid_fill=True); bulk = Vector((.158, .092, .235) if man else (.145, .086, .215)); back = max(lay(Vector((x, axis, cz - .06)), Vector((0, 1, 0))).y for x in (-.07, 0, .07)); at = Vector((0, back + bulk.y - .012, cz - .085))
for v in q.verts:
    p = v.co; k = (abs(p.x) ** 5 + abs(p.y) ** 5 + abs(p.z) ** 5) ** .2; p = p / k; full = 1 - .16 * max(0, p.z) ** 2 - .06 * max(0, -p.z) ** 2; v.co = at + Vector((p.x * bulk.x * full, p.y * bulk.y * (full if p.y > 0 else 1), p.z * bulk.z))
ribs.append(q); q = bmesh.new()
for r in ribs: m0 = bpy.data.meshes.new('t'); r.to_mesh(m0); r.free(); q.from_mesh(m0)
me = bpy.data.meshes.new('pack'); q.to_mesh(me); q.free(); pack = bpy.data.objects.new('pack', me); bpy.context.scene.collection.objects.link(pack)
# ---- a cloth for the head: over the hair, open at the face, resting on the collar
def joined(l):
    q = bmesh.new()
    for o in l: q.from_mesh(o.data)
    t = BVHTree.FromBMesh(q); q.free(); return t
solid = joined((face, hair)); under = joined((face, hair, suit)); COL, RO = 44, 20; back = J['neck_01'].y; foot = J['neck_01'].z - .012; far = []
def reach(tree, o, d, least): h = tree.ray_cast(o + d * .5, -d); return max(least, (h[0] - o).dot(d) if h[0] else 0)
for i in range(COL):
    a = i / COL * 2 * math.pi; f = min(a, 2 * math.pi - a); k = soft((f - .8) / .42); row = []; arc = 1.13 * (1 - k) + (math.pi / 2 + (mid.z - foot) / .1) * k
    for j in range(1, RO + 1):
        w = arc * j / RO; side = Vector((math.sin(a), -math.cos(a), 0)); e = math.pi / 2 - w; d = (side * math.cos(e) + Vector((0, 0, math.sin(e)))) if e > 0 else side; o = mid.copy(); o.z += 0 if e > 0 else e * .1; row.append((o, d, min(.2, reach(solid if e > -.35 else under, o, d, rad.x * .88 if e > -.6 else .075))))
    far.append(row)
R0 = [[p[2] for p in r] for r in far]
for _ in range(6): R0 = [[max(far[i][j][2] - .004, (R0[i][j] * 2 + R0[i - 1][j] + R0[(i + 1) % COL][j] + R0[i][max(0, j - 1)] + R0[i][min(RO - 1, j + 1)]) / 6) for j in range(RO)] for i in range(COL)]
q = bmesh.new(); grid = [[q.verts.new(o + d * (R0[i][j] + .010 + (0 if man else .012) * soft((j - 5) / 4) + .004 * math.sin(i / COL * 2 * math.pi * 9 + j * .3) * soft((j - 9) / 8))) for j, (o, d, _) in enumerate(far[i])] for i in range(COL)]; crown = q.verts.new(mid + Vector((0, 0, reach(solid, mid, Vector((0, 0, 1)), .1) + .009)))
for i in range(COL):
    a, b = grid[i], grid[(i + 1) % COL]; q.faces.new((crown, a[0], b[0]))
    for j in range(RO - 1): q.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
bmesh.ops.recalc_face_normals(q, faces=q.faces); hem = [v for v in bmesh.ops.extrude_edge_only(q, edges=[x for x in q.edges if x.is_boundary])['geom'] if isinstance(v, bmesh.types.BMVert)]
for v in hem: d = mid - v.co; d.z *= .2; v.co += d.normalized() * .014
bmesh.ops.recalc_face_normals(q, faces=q.faces); me = bpy.data.meshes.new('veil'); q.to_mesh(me); q.free(); veil = bpy.data.objects.new('veil', me); bpy.context.scene.collection.objects.link(veil)
# ---- colours
def mat(name, o, build, alpha=None):
    M = bpy.data.materials.new(name); M.use_nodes = True; N = M.node_tree.nodes; K = M.node_tree.links; N.clear(); d = N.new('ShaderNodeBsdfDiffuse'); u = N.new('ShaderNodeOutputMaterial'); K.new(d.outputs[0], u.inputs[0])
    def pic(path, cs='sRGB'): t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path, check_existing=True); t.image.colorspace_settings.name = cs; v = N.new('ShaderNodeUVMap'); v.uv_map = 'src'; K.new(v.outputs[0], t.inputs[0]); return t
    def mix(f, a, b, how='MIX'):
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = how; x.clamp_factor = True
        for s, v in ((x.inputs[0], f), (x.inputs[6], a), (x.inputs[7], b)):
            if isinstance(v, bpy.types.NodeSocket): K.new(v, s)
            else: s.default_value = v
        return x.outputs[2]
    r = build(N, K, pic, mix); c = r
    if isinstance(c, tuple): d.inputs[0].default_value = c
    else: K.new(c, d.inputs[0])
    o.data.materials.clear(); o.data.materials.append(M); return M
lin = lambda h: tuple((lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)(((h >> s) & 255) / 255) for s in (16, 8, 0))
for o in (face, hands, feet, suit, eyes, brow, lash, hair, shoe):
    l = o.data.uv_layers
    while len(l) > 1: l.remove(l[-1])
    l[0].name = 'src'
for o in (cap, strap, pack, veil): o.data.uv_layers.new(name='src')
sk = [('skins/young_african_male/young_darkskinned_male_diffuse.png', 'skins/young_caucasian_male2/young_lightskinned_male_diffuse2.png', 'skins/young_asian_male/young_lightskinned_male_diffuse3.png'), ('skins/young_african_female/young_darkskinned_female_diffuse.png', 'skins/young_caucasian_female2/young_lightskinned_female_diffuse2.png', 'skins/young_asian_female/young_lightskinned_female_diffuse3.png')][0 if man else 1]
def tone(N, K, pic, mix): a, b, c = (pic(os.path.join(assets, f)) for f in sk); return mix(.52 if man else .56, mix(.4, b.outputs[0], c.outputs[0]), a.outputs[0])
for o in (face, hands, feet): mat('skin', o, tone)
cen = [sum((v.co for v in eyes.data.vertices if (v.co.x > 0) == s), Vector()) / max(1, sum((v.co.x > 0) == s for v in eyes.data.vertices)) for s in (True, False)]; size = max((v.co - cen[0]).length for v in eyes.data.vertices if v.co.x > 0)
def iris(N, K, pic, mix):
    g = N.new('ShaderNodeNewGeometry'); x = N.new('ShaderNodeSeparateXYZ'); K.new(g.outputs['Position'], x.inputs[0]); a = N.new('ShaderNodeMath'); a.operation = 'ABSOLUTE'; K.new(x.outputs[0], a.inputs[0]); v = N.new('ShaderNodeCombineXYZ'); K.new(a.outputs[0], v.inputs[0]); K.new(x.outputs[2], v.inputs[2]); d = N.new('ShaderNodeVectorMath'); d.operation = 'DISTANCE'; K.new(v.outputs[0], d.inputs[0]); d.inputs[1].default_value = (abs(cen[0].x), 0, cen[0].z); r = N.new('ShaderNodeValToRGB'); n = N.new('ShaderNodeMath'); n.operation = 'DIVIDE'; K.new(d.outputs['Value'], n.inputs[0]); n.inputs[1].default_value = size; K.new(n.outputs[0], r.inputs[0]); e = r.color_ramp.elements; e[0].position = 0; e[0].color = (.004, .003, .003, 1); e[1].position = 1; e[1].color = (.62, .58, .54, 1)
    for p, c in ((.19, (.004, .003, .003, 1)), (.23, (.075, .028, .010, 1)), (.41, (.10, .040, .014, 1)), (.47, (.018, .008, .005, 1)), (.52, (.62, .58, .54, 1))): q = e.new(p); q.color = c
    return r.outputs[0]
mat('eye', eyes, iris)
cards = lambda f, dark: (lambda N, K, pic, mix: mix(dark, pic(f).outputs[0], (*lin(0x16100d), 1)))
hp = lambda kind, n, f: os.path.join(assets, kind, n, f)
hn = 'short02' if man else 'ponytail01'; bn = 'eyebrow001' if man else 'eyebrow010'
mat('hair', hair, cards(hp('hair', hn, hn + '_diffuse.png'), .72)); mat('brow', brow, cards(hp('eyebrows', bn, bn + '.png'), .6)); mat('lash', lash, cards(hp('eyelashes', 'eyelashes01', 'eyelashes01.png'), .5)); mat('shoe', shoe, lambda N, K, pic, mix: mix(.35, pic(hp('clothes', 'shoes02', 'shoes02_diffuse.png')).outputs[0], (*lin(0x3a2c22), 1)))
mat('suit', suit, lambda N, K, pic, mix: (*lin(0xc8472c if man else 0x1f7f86), 1)); mat('cap', cap, lambda N, K, pic, mix: (*lin(0xf3efe6), 1)); mat('veil', veil, lambda N, K, pic, mix: (*lin(0xe8842c), 1)); mat('pack', pack, lambda N, K, pic, mix: (*lin(0x2f4a5a), 1)); mat('strap', strap, lambda N, K, pic, mix: (*lin(0x1d2830), 1))
for o in bpy.data.objects:
    if o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
S0 = bpy.context.scene; S0['joints'] = {k: list(v) for k, v in joints.items()}; S0['rim'] = [*mid, *rad]; S0['palms'] = palms; S0['who'] = who; S0['neck'] = [*(neck.lerp(head, .55))]; S0['up'] = [*up]; S0['ankle'] = ankle; S0['pack'] = [*at, *bulk]
bpy.data.objects.remove(R); bpy.ops.wm.save_as_mainfile(filepath=out); print('MADE', who, {o.name: len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'}, 'tall', round(top, 3), 'hip', round(hip, 3))

if rest:   # a look at it
    for o in (hair, brow, lash):
        M = o.data.materials[0]; N = M.node_tree.nodes; K = M.node_tree.links; t = [n for n in N if n.type == 'TEX_IMAGE'][0]; d = [n for n in N if n.type == 'BSDF_DIFFUSE'][0]; x = N.new('ShaderNodeMixShader'); K.new(t.outputs['Alpha'], x.inputs[0]); K.new(N.new('ShaderNodeBsdfTransparent').outputs[0], x.inputs[1]); K.new(d.outputs[0], x.inputs[2]); K.new(x.outputs[0], [n for n in N if n.type == 'OUTPUT_MATERIAL'][0].inputs[0])
    feet.hide_render = veil.hide_render = True; s = S0; s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.cycles.use_denoising = False; s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[0].default_value = (.75, .82, .9, 1); s.world.node_tree.nodes['Background'].inputs[1].default_value = .7
    L = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); L.data.energy = 2.6; L.rotation_euler = (.8, .1, .6); s.collection.objects.link(L); s.view_settings.view_transform = 'Standard'; C = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(C); s.camera = C
    def shot(n, at, frm, w, h, lens=50): C.data.lens = lens; C.location = frm; C.rotation_euler = (Vector(at) - Vector(frm)).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x, s.render.resolution_y = w, h; s.render.filepath = rest[0].replace('.png', n + '.png'); bpy.ops.render.render(write_still=True)
    shot('1', (0, 0, .9), (1.5, -4.4, 1.2), 460, 800); shot('2', (0, 0, .9), (-1.6, 4.4, 1.5), 460, 800); shot('3', (0, 0, top - .13), (.35, -1.0, top - .08), 620, 800, 70); cap.hide_render = strap.hide_render = veil.hide_render = True; shot('4', (0, 0, top - .13), (-.45, -.95, top - .08), 620, 800, 70); veil.hide_render = False; pack.hide_render = True; shot('5', (0, 0, top - .16), (-.7, -1.2, top - .05), 620, 800, 60); shot('6', (0, 0, top - .16), (.9, 1.1, top - .05), 620, 800, 60)
