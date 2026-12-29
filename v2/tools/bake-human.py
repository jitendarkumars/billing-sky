# The game's files from a character made by make-human.py: fewer triangles, one picture, and the pilot's eleven joints and two hands.
#   blender -b <man.blend> --python tools/bake-human.py -- <name> <out folder> [preview.png]
# Out: <name>.bin.gz (the same layout as hero.bin.gz, with more parts) and <name>.webp, whose alpha cuts out hair, brows and lashes.
import bpy, bmesh, sys, os, math, json, gzip, struct, time, numpy as np
T0 = time.time()
from mathutils import Vector
name, out, *rest = sys.argv[sys.argv.index('--') + 1:]; s = bpy.context.scene; J = {k: Vector(v) for k, v in s['joints'].items()}; man = s['who'] == 'man'; palms = s['palms']; mid = Vector(s['rim'][:3]); rad = Vector(s['rim'][3:]); up = Vector(s['up']); ankle = s['ankle']; hip = J['pelvis'].z; BIG = 2048; SMALL = 1024
get = lambda k: [o for o in bpy.data.objects if o.type == 'MESH' and o.name.split('.')[-1].startswith(k)][0]
O = {'head': get('head'), 'hands': get('hands'), 'suit': get('suit'), 'eyes': get('low-poly'), 'strap': get('strap'), 'shoe': get('shoes'), 'feet': get('feet'), 'cap': get('cap'), 'pack': get('pack'), 'veil': get('veil'), 'hair': get('short' if man else 'pony'), 'brow': get('eyebrow'), 'lash': get('eyelash')}
TRIS = {'head': 5200, 'hands': 2000, 'suit': 5600, 'shoe': 1000, 'feet': 700, 'hair': 2000 if man else 2600, 'lash': 260}; DENSE = {'head': 3.0, 'eyes': 4.5, 'hands': 1.5, 'suit': 1, 'shoe': 1.1, 'feet': .5, 'cap': 1.1, 'pack': .8, 'veil': .7, 'hair': 1.1, 'brow': 3, 'lash': 2.6, 'strap': 1}
def only(l):
    if bpy.context.mode != 'OBJECT': bpy.ops.object.mode_set(mode='OBJECT')
    for q in bpy.data.objects: q.select_set(q in l)
    bpy.context.view_layer.objects.active = l[0]
# ---- fewer triangles; the face keeps the most round the eyes, nose and mouth
eye = J['head'].copy(); eye.z = sum(v.co.z for v in O['eyes'].data.vertices) / len(O['eyes'].data.vertices)
for k, o in O.items():
    only([o]); t = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if k in TRIS and t > TRIS[k]:
        d = o.modifiers.new('d', 'DECIMATE'); d.ratio = TRIS[k] / t; d.use_symmetry = k in ('head', 'suit'); d.symmetry_axis = 'X'
        if k == 'head':
            g = o.vertex_groups.new(name='less')
            for v in o.data.vertices: g.add([v.index], .12 if v.co.y < mid.y - .03 and abs(v.co.z - eye.z + .03) < .08 else 1, 'REPLACE')
            d.vertex_group = 'less'; d.vertex_group_factor = 1
        bpy.ops.object.modifier_apply(modifier='d')
    q = bmesh.new(); q.from_mesh(o.data); bmesh.ops.triangulate(q, faces=q.faces); q.to_mesh(o.data); q.free(); l = o.data.uv_layers; n = l.new(name='atlas'); l.active = n; n.active_render = False; l['src'].active_render = True
    if k in ('suit', 'cap', 'strap', 'pack', 'veil'): only([o]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=.002); bpy.ops.object.mode_set(mode='OBJECT')
    else:
        for a, b in zip(n.data, l['src'].data): a.uv = b.uv
    # the same share of the picture for the same size on the body, times how closely it is looked at
    me = o.data; world = sum(p.area for p in me.polygons); u = np.empty(len(me.loops) * 2); n = me.uv_layers['atlas']; n.data.foreach_get('uv', u); u = u.reshape(-1, 3, 2); e, f = u[:, 1] - u[:, 0], u[:, 2] - u[:, 0]; flat = abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]).sum() / 2; u *= DENSE[k] * (world / flat) ** .5; n.data.foreach_set('uv', u.ravel())
only(list(O.values())); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin=.004, margin_method='FRACTION'); bpy.ops.object.mode_set(mode='OBJECT')
# ---- under the hair the skin is dark, so thin hair seen from far never looks bald
from mathutils.bvhtree import BVHTree
h = O['head']; q = bmesh.new(); q.from_mesh(O['hair'].data); tree = BVHTree.FromBMesh(q); q.free(); me = h.data; k = np.array([1. if (lambda t: t[0] is not None and t[3] < .03)(tree.ray_cast(v.co - v.normal * .004, v.normal)) else 0. for v in me.vertices]); E = np.array([e.vertices[:] for e in me.edges]); deg = np.bincount(E.ravel(), minlength=len(k))
for _ in range(2): k = np.minimum(k, (np.bincount(E[:, 0], k[E[:, 1]], len(k)) + np.bincount(E[:, 1], k[E[:, 0]], len(k))) / np.maximum(1, deg))
a = me.color_attributes.new('scalp', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.repeat(np.clip(k * 1.3 - .15, 0, 1), 4).astype(np.float32)); M = me.materials[0] = me.materials[0].copy(); N, K = M.node_tree.nodes, M.node_tree.links; d = [n for n in N if n.type == 'BSDF_DIFFUSE'][0]; was = d.inputs[0].links[0].from_socket; v = N.new('ShaderNodeVertexColor'); v.layer_name = 'scalp'; x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; K.new(v.outputs[0], x.inputs[0]); K.new(was, x.inputs[6]); x.inputs[7].default_value = (.012, .009, .007, 1); K.new(x.outputs[2], d.inputs[0])
# ---- painting
s.render.engine = 'CYCLES'; s.cycles.use_denoising = False; s.render.bake.margin = 10; s.render.bake.margin_type = 'EXTEND'
def bake(o, img, kind, samples, clear=False, margin=10, **k):
    M = o.data.materials[0]; n = M.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; M.node_tree.nodes.active = n; only([o]); o.data.uv_layers.active = o.data.uv_layers['atlas']; s.cycles.samples = samples; bpy.ops.object.bake(type=kind, use_clear=clear, margin=margin, **k); M.node_tree.nodes.remove(n)
def lamp(o, make):   # shows one plain value instead of the surface
    M = o.data.materials[0]; N, K = M.node_tree.nodes, M.node_tree.links; u = [n for n in N if n.type == 'OUTPUT_MATERIAL'][0]; was = u.inputs[0].links[0].from_socket; e = N.new('ShaderNodeEmission'); v = make(N)
    if isinstance(v, bpy.types.NodeSocket): K.new(v, e.inputs[0])
    else: e.inputs[0].default_value = v
    K.new(e.outputs[0], u.inputs[0]); return lambda: K.new(was, u.inputs[0])
lin = lambda h: tuple((lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)(((h >> k) & 255) / 255) for k in (16, 8, 0))
JACK, TROU, DARK, GOLD, SEAM, KNEE = (np.array(lin(h)) for h in ((0xc4492e, 0x3a4e5d, 0x26323b, 0xf0b23a, 0x86301f, 0x2d3c47) if man else (0x23858a, 0x414b5c, 0x2a303d, 0xf2a33a, 0x155a60, 0x323a49)))
def cloth(P):
    P = P.astype(np.float64); C = np.tile(TROU, (len(P), 1)); V = lambda k: np.array(J[k]); x, y, z = P.T; belt = hip + .075; chest = V('spine_03')[2] + .045; nk = V('neck_01')
    for k in 'lr': C[(abs(z - V('calf_' + k)[2]) < .085) & (y < V('calf_' + k)[1] - .012) & (x * (1 if k == 'l' else -1) > 0)] = KNEE; w = V('thigh_' + k); C[(abs(z - (w[2] - .16) - (abs(x) - .15) * .8) < .004) & (abs(x) > .11) & (y < w[1]) & (x * w[0] > 0)] = DARK
    C[z < ankle + .034] = DARK; top = z > belt + .012; C[top] = JACK; C[top & (abs(x) < .0062) & (y < nk[1])] = DARK; C[top & (z > chest) & (z < chest + .026)] = GOLD; C[top & (abs(z - chest - .030) < .0035)] = SEAM; C[top & (abs(z - belt - .075 + (abs(x) - .1) * .9) < .0035) & (abs(x) > .06) & (abs(x) < .12) & (y < nk[1] - .03)] = DARK; C[(z <= belt + .012) & (z > belt - .018)] = DARK
    C[((P - nk) @ np.array(up)) > .012] = DARK
    for k, g in (('l', 1), ('r', -1)):
        a, b, c = V('upperarm_' + k), V('lowerarm_' + k), V('hand_' + k); best = np.full(len(P), 9.)
        for u, w in ((a, b), (b, c)): d = w - u; t = np.clip((P - u) @ d / (d @ d), 0, 1.15); best = np.minimum(best, np.linalg.norm(P - u - t[:, None] * d, axis=1))
        d = (b - a) / np.linalg.norm(b - a); t = (P - a) @ d; arm = (best < .09) & (t > .045) & (x * g > abs(a[0]) - .02); C[arm] = JACK; C[arm & (abs(t - .049) < .004)] = SEAM; side = np.array((g, 0, 0)) - d * d[0] * g; side /= np.linalg.norm(side); off = P - a - t[:, None] * d; off /= np.maximum(1e-6, np.linalg.norm(off, axis=1))[:, None]; e = (c - b) / np.linalg.norm(c - b); low = (P - b) @ e; C[arm & (off @ side > .95) & (low < -.02) & (t > .07)] = GOLD; C[arm & (low > np.linalg.norm(c - b) - .032)] = DARK
    return C
WHITE, BAND = np.array(lin(0xf1ede4)), np.array(lin(0xc4492e if man else 0x23858a))
def shell(P):
    d = (P - np.array(mid)) / np.array(rad); n = d / np.linalg.norm(d, axis=1)[:, None]; C = np.tile(WHITE, (len(P), 1)); C[abs(n[:, 0]) < .17] = BAND; C[(abs(abs(n[:, 0]) - .205) < .014)] = np.array(lin(0xf0b23a)); a = np.arccos(np.clip(-n[:, 1] / np.maximum(1e-6, np.hypot(n[:, 0], n[:, 1])), -1, 1)); k = np.clip((a - .62) / .75, 0, 1); k = k * k * (3 - 2 * k); l = .22 - .80 * k + .10 * np.maximum(0, (a - 1.9) / 1.24); C[(d[:, 2] < l + .055) | (np.linalg.norm(d, axis=1) < .955)] = DARK
    C[(abs(abs(n[:, 0]) - .36) < .035) & (abs(n[:, 1]) < .62) & (n[:, 2] > .3) & (np.modf(n[:, 1] * 4 + 9)[0] < .6)] = np.array(lin(0x14181c)); return C
PK = np.array(s['pack']); PACK, LID = (np.array(lin(h)) for h in ((0x2f5566, 0x26414e) if man else (0x57406b, 0x433152)))
def bag(P):
    d = (P - PK[:3]) / PK[3:]; inside = (abs(d) < 1.04).all(1); C = np.tile(DARK * .8, (len(P), 1)); C[inside] = PACK; C[inside & (d[:, 2] > .52)] = LID; C[inside & (abs(d[:, 2] - .52) < .02)] = GOLD; pocket = inside & (d[:, 1] > .3) & (abs(d[:, 0]) < .66) & (d[:, 2] < .2) & (d[:, 2] > -.72); C[pocket] = LID; C[pocket & (abs(d[:, 2] - .08) < .016)] = DARK * .6; C[inside & (abs(abs(d[:, 0]) - .8) < .035) & (d[:, 1] > .2)] = DARK; C[inside & (d[:, 1] < -.93)] = DARK
    return C
for k, f in (('suit', cloth), ('cap', shell), ('pack', bag)):
    o = O[k]; im = bpy.data.images.new(k + 'pos', BIG, BIG, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; back = lamp(o, lambda N: N.new('ShaderNodeNewGeometry').outputs['Position']); bake(o, im, 'EMIT', 1, True); back(); a = np.empty(BIG * BIG * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(-1, 4); on = a[:, :3].any(1); a[on, :3] = f(a[on, :3]); a[:, 3] = 1; p = bpy.data.images.new(k + 'paint', BIG, BIG, float_buffer=True); p.colorspace_settings.name = 'Non-Color'; p.pixels.foreach_set(a.ravel()); p.update(); p.pack()
    M = o.data.materials[0]; N, K = M.node_tree.nodes, M.node_tree.links; t = N.new('ShaderNodeTexImage'); t.image = p; u = N.new('ShaderNodeUVMap'); u.uv_map = 'atlas'; K.new(u.outputs[0], t.inputs[0]); d = [n for n in N if n.type == 'BSDF_DIFFUSE'][0]; K.new(t.outputs[0], d.inputs[0])
    if k == 'suit':   # folds across the limbs and a fine weave, as light and shade
        g = N.new('ShaderNodeNewGeometry'); m = N.new('ShaderNodeMapping'); m.inputs['Scale'].default_value = (9, 9, 30); K.new(g.outputs['Position'], m.inputs[0]); n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 1; n1.inputs['Detail'].default_value = 3; n1.inputs['Distortion'].default_value = .7; K.new(m.outputs[0], n1.inputs[0]); b = N.new('ShaderNodeBump'); b.inputs['Distance'].default_value = .022; b.inputs['Strength'].default_value = .8; K.new(n1.outputs[0], b.inputs['Height']); K.new(b.outputs[0], d.inputs['Normal'])
w = s.world = bpy.data.worlds.new('sky'); w.use_nodes = True; N, K = w.node_tree.nodes, w.node_tree.links; g = N.new('ShaderNodeTexCoord'); x = N.new('ShaderNodeSeparateXYZ'); K.new(g.outputs['Generated'], x.inputs[0]); r = N.new('ShaderNodeMapRange'); K.new(x.outputs[2], r.inputs[0]); r.inputs[1].default_value = -1; r.inputs[2].default_value = 1; r.inputs[3].default_value = .9; r.inputs[4].default_value = 1.7; K.new(r.outputs[0], N['Background'].inputs[1]); N['Background'].inputs[0].default_value = (1, 1, 1, 1)
col = bpy.data.images.new('col', BIG, BIG, alpha=False, float_buffer=True); col.colorspace_settings.name = 'Non-Color'; cut = bpy.data.images.new('cut', BIG, BIG, alpha=False, float_buffer=True); cut.colorspace_settings.name = 'Non-Color'; cards = ('hair', 'brow', 'lash'); seen = []
for i, (k, o) in enumerate(O.items()):
    for n, q in O.items(): q.hide_render = n not in ({k, 'head', 'suit', 'hands', 'eyes'} | ({'shoe'} if k == 'suit' else set())) or (k == 'feet' and n == 'suit') or (n == 'eyes' and k == 'head') or (n in ('head', 'suit') and k in ('cap', 'strap', 'veil')) or (n == 'suit' and k == 'pack')
    if k in cards: bake(o, col, 'DIFFUSE', 1, i == 0, pass_filter={'COLOR'})
    else: bake(o, col, 'COMBINED', 12, i == 0)   # four dots become one, so this is 48 looks for each
    print('painted', k, round(time.time() - T0), 's', flush=True)
    if k in cards:   # red: how solid it is; green: this spot belongs to a card
        def see(N, M=o.data.materials[0]): c = N.new('ShaderNodeCombineColor'); M.node_tree.links.new([n for n in N if n.type == 'TEX_IMAGE'][0].outputs['Alpha'], c.inputs[0]); c.inputs[1].default_value = 1; return c.outputs[0]
        back = lamp(o, see); bake(o, cut, 'EMIT', 1, cut not in seen, 10); back(); seen.append(cut)
def small(im): a = np.empty(BIG * BIG * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(SMALL, BIG // SMALL, SMALL, BIG // SMALL, 4).mean((1, 3))
c = np.clip(small(col), 0, 1); m = small(cut); c[..., 3] = np.where(m[..., 1] > .01, np.maximum(m[..., 0] / np.maximum(m[..., 1], .01), .012), 1); used = float((c[..., :3].max(-1) > 0).mean()); c[..., :3] = np.where(c[..., :3] <= .0031308, c[..., :3] * 12.92, 1.055 * c[..., :3] ** (1 / 2.4) - .055)
im = bpy.data.images.new('out', SMALL, SMALL, alpha=True); im.alpha_mode = 'CHANNEL_PACKED'; im.pixels.foreach_set(c.astype(np.float32).ravel()); im.update(); im.filepath_raw = os.path.join(out, name + '.webp'); im.file_format = 'WEBP'; im.save(quality=86)
# ---- joints and weights, in the order the game knows them: hips, chest, head, right leg, left leg, right arm, left arm (thigh, shin; upper, lower), then the two hands
nk = Vector(s['neck']); top = max(v.co.z for v in O['head'].data.vertices); L = lambda k: J[k].copy(); H = Vector((0, L('thigh_l').y, L('thigh_l').z + .02)); CH = Vector((0, L('spine_02').y, L('spine_01').z * .5 + L('spine_02').z * .5)); JO = [H, CH, nk]; EN = [CH, nk, Vector((0, nk.y, top))]
for k in 'rl': JO += [L('thigh_' + k), L('calf_' + k)]; EN += [L('calf_' + k), L('foot_' + k)]
for k in 'rl': JO += [L('upperarm_' + k), L('lowerarm_' + k)]; EN += [L('lowerarm_' + k), L('hand_' + k)]
for k in 'rl': JO += [L('hand_' + k)]; EN += [L('middle_01_' + k)]
def parts(n, w):
    g = {'r': 0, 'l': 2}.get(n[-1], 0) if n[-2:] in ('_l', '_r') else 0
    if n == 'pelvis' or n == 'Root': return [(0, w)]
    if n == 'spine_01': return [(0, w * .5), (1, w * .5)]
    if n.startswith(('spine', 'clavicle')): return [(1, w)]
    if n == 'neck_01': return [(1, w * .5), (2, w * .5)]
    if n == 'head': return [(2, w)]
    if n.startswith('thigh'): return [(3 + g, w)]
    if n.startswith(('calf', 'foot', 'ball')): return [(4 + g, w)]
    if n.startswith('upperarm'): return [(7 + g, w)]
    if n.startswith(('hand', 'thumb', 'index', 'middle', 'ring', 'pinky')): return [(11 + g // 2, w)]
    return [(8 + g, w)] if n.startswith(('lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky')) else []
rim = mid.z - .02 if man else mid.z + .02; part = {'body': [], 'shoe': [], 'feet': [], 'cap': [], 'pack': [], 'veil': [], 'hair': [], 'brow': [], 'tail': []}; pts = []; off = Vector((0, H.y, 0)); game = lambda p: (p.x, p.z, -(p.y - off.y))
for k, o in O.items():
    me = o.data; uv = me.uv_layers['atlas'].data; vg = {g.index: g.name for g in o.vertex_groups}; W = []; seen = {}
    for v in me.vertices:
        w = [0.] * 13
        if k in ('cap', 'strap', 'hair', 'brow', 'lash', 'eyes', 'veil'): w[2] = 1
        elif k == 'pack': w[0 if abs(v.co.z - hip - .098) < .032 and v.co.y < PK[1] - PK[4] + .02 else 1] = 1
        else:
            for q in v.groups:
                for i, x in parts(vg[q.group], q.weight): w[i] += x
            if k in ('shoe', 'feet'): w = [0.] * 13; w[6 if v.co.x > 0 else 4] = 1
            if k == 'head': t = max(0, min(1, ((v.co - nk).dot(up) + .035) / .06)); t = t * t * (3 - 2 * t); w = [0.] * 13; w[2] = t; w[1] = 1 - t
            if sum(w) < 1e-4: w[1] = 1
        t = sorted(range(13), key=lambda i: -w[i])[:4]; a = sum(w[i] for i in t); z = [round(w[i] / a * 255) for i in t]; z[0] += 255 - sum(z); W.append((t, z))
    for p in me.polygons:
        c = []
        for l in p.loop_indices:
            i = me.loops[l].vertex_index; t = uv[l].uv; key = (i, round(t[0] * 65535), round(t[1] * 65535))
            if key not in seen: seen[key] = len(pts); pts.append((game(me.vertices[i].co), game(me.vertices[i].normal + off), key[1], key[2], W[i]))
            c.append(seen[key])
        # hair under the helmet goes when the helmet is on; what hangs below it stays
        kind = 'body' if k in ('head', 'hands', 'suit', 'eyes') else 'cap' if k in ('cap', 'strap') else 'brow' if k == 'lash' else 'tail' if k == 'hair' and max(me.vertices[i].co.z for i in p.vertices) < rim - .05 and p.center.y > mid.y + .02 else k; part[kind].extend(c)
assert len(pts) < 65536; P = [p[0] for p in pts]; lo = [min(p[k] for p in P) for k in range(3)]; hi = [max(p[k] for p in P) for k in range(3)]; order = ['body', 'shoe', 'feet', 'cap', 'pack', 'veil', 'hair', 'brow', 'tail']; tilak = min((v.co for v in O['head'].data.vertices if abs(v.co.x) < .012 and abs(v.co.z - eye.z - .034) < .012), key=lambda p: p.y)
r4 = lambda q: [round(x, 4) for x in game(q)]; head = json.dumps({'n': len(pts), 'body': len(part['body']), 'shoe': len(part['shoe']), 'more': [[k, len(part[k])] for k in order[2:]], 'lo': lo, 'hi': hi, 'joints': [r4(q) for q in JO], 'ends': [r4(q) for q in EN], 'skull': [*r4(mid), rad.x, rad.z, rad.y], 'tilak': r4(tilak), 'palms': [[round(p[0], 3), round(p[2], 3), round(-p[1], 3)] for p in (palms['r'], palms['l'])]}).encode(); head += b' ' * (-len(head) % 4); v = bytearray(); nr = bytearray(); tx = bytearray(); jo = bytearray(); we = bytearray(); cl = lambda x: max(0, min(65535, x))
for p, n, a, b, (t, z) in pts: v += struct.pack('<4H', *[round((p[k] - lo[k]) / (hi[k] - lo[k]) * 65535) for k in range(3)], 0); nr += struct.pack('<4b', *[max(-127, min(127, round(x * 127))) for x in n], 0); tx += struct.pack('<2H', cl(a), cl(65535 - b)); jo += bytes(t); we += bytes(z)
ix = [i for k in order for i in part[k]]; raw = struct.pack('<I', len(head)) + head + v + nr + tx + jo + we + struct.pack('<%dH' % len(ix), *ix); open(os.path.join(out, name + '.bin.gz'), 'wb').write(gzip.compress(raw, 9, mtime=0))
print('BAKED', name, len(pts), 'points', {k: len(x) // 3 for k, x in part.items()}, 'shown', sum(len(part[k]) for k in ('body', 'shoe', 'cap', 'pack', 'brow', 'tail')) // 3, 'picture used', round(used, 2), [os.path.getsize(os.path.join(out, name + e)) for e in ('.bin.gz', '.webp')])
