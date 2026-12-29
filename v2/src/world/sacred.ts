// Temple rooms and festival streets: solids, murtis, flowers, flames, and the people who are there. Loaded one at a time,
// drawn in a handful of calls, and thrown away when you leave.
import * as THREE from 'three/webgpu';
import { BEAT, onLane, type Fest, type Lane, type Pile, type Rite, type RiteBook, type Room, type Street, type Temple } from '../game/rites.ts';
import { look, Many, Shape, t } from './look.ts';
import type { PilotView } from './pilot.ts';
import { form } from './town.ts';

const TAU = Math.PI * 2, forms = new Map<string, Promise<THREE.BufferGeometry>>(), V = THREE.Vector3, col = new THREE.Color();
const shape = (base: string, n: string) => { let f = forms.get(n); if (!f) { forms.set(n, f = form(new URL('./models/' + n + '.bin.gz', base).href).then(q => q.near)); f.catch(() => forms.delete(n)); } return f; };
/** everything still in one mesh: position, normal, colour, and how much each part shines and glows */
class Heap {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private g: number[] = []; private i: number[] = [];
  private put(x: number, y: number, z: number, a: number, b: number, c: number, r: number, g: number, bl: number, shine: number, glow: number) { this.p.push(x, y, z); this.n.push(a, b, c); this.c.push(r, g, bl); this.g.push(shine, glow); return this.p.length / 3 - 1; }
  /** a round bar with flat ends; the two ends may differ, down to a point */
  private rod(e: number[]) {
    const [ax, ay, az, bx, by, bz, r0, r1, , , , hex, gloss, em] = e, f = new V(bx - ax, by - ay, bz - az).normalize(), side = new V().crossVectors(Math.abs(f.y) > 0.95 ? new V(1, 0, 0) : new V(0, 1, 0), f).normalize(), top = new V().crossVectors(f, side), R = Math.max(r0, r1), n = R < 0.035 ? 5 : R < 0.12 ? 8 : R < 0.6 ? 14 : 28, N = new V(), L = Math.hypot(bx - ax, by - ay, bz - az), lean = (r0 - r1) / Math.max(L, 0.001); col.set(hex);
    const ring = (x: number, y: number, z: number, r: number, cap: number) => { let first = 0; for (let j = 0; j < n; j++) { const a = j / n * TAU, c = Math.cos(a), s = Math.sin(a), ox = side.x * c + top.x * s, oy = side.y * c + top.y * s, oz = side.z * c + top.z * s; if (cap) N.copy(f).multiplyScalar(cap); else N.set(ox + f.x * lean, oy + f.y * lean, oz + f.z * lean).normalize(); const i = this.put(x + ox * r, y + oy * r, z + oz * r, N.x, N.y, N.z, col.r, col.g, col.b, gloss, em); if (!j) first = i; } return first; };
    const a = ring(ax, ay, az, r0, 0), b = ring(bx, by, bz, r1, 0); for (let j = 0; j < n; j++) { const k = (j + 1) % n; this.i.push(a + j, a + k, b + j, a + k, b + k, b + j); } const c = ring(ax, ay, az, r0, -1), d = ring(bx, by, bz, r1, 1); for (let j = 1; j < n - 1; j++) this.i.push(c, c + j + 1, c + j, d, d + j, d + j + 1);
  }
  solid(e: number[]) {
    if (e[8] === 99) return this.rod(e); const cut = e[14] ?? 0;   // cut: only the far part, as a dome without its lower half
    const [ax, ay, az, bx, by, bz, r0, r1, pe, fl, roll, hex, gloss, em] = e, d = new V(bx - ax, by - ay, bz - az), L = Math.max(0.001, d.length()), f = d.divideScalar(L), side = new V().crossVectors(Math.abs(f.y) > 0.95 ? new V(1, 0, 0) : new V(0, 1, 0), f).normalize(), top = new V().crossVectors(f, side), R = Math.max(r0, r1);
    const cr = Math.cos(roll), sr = Math.sin(roll), S = side.clone().multiplyScalar(cr).addScaledVector(top, sr), T = top.clone().multiplyScalar(cr).addScaledVector(side, -sr), nr = R < 0.035 ? 5 : R < 0.12 ? 8 : R < 0.6 ? 14 : 22, nl = R < 0.035 ? 4 : R < 0.12 ? 6 : 10, base = this.p.length / 3; col.set(hex);
    const P: THREE.Vector3[] = []; for (let i = 0; i <= nl; i++) { const u = cut + (1 - cut) * (0.5 - 0.5 * Math.cos(Math.PI * i / nl)), r = (r0 + (r1 - r0) * u) * Math.pow(Math.max(1 - Math.pow(Math.max(Math.abs(2 * u - 1), 1e-5), pe), 0), 1 / pe); for (let j = 0; j < nr; j++) { const a = j / nr * TAU; P.push(new V(ax, ay, az).addScaledVector(f, u * L).addScaledVector(S, Math.cos(a) * r).addScaledVector(T, Math.sin(a) * r * fl)); } }
    const at = (i: number, j: number) => P[i * nr + (j + nr) % nr], A = new V(), B = new V(), N = new V(), O = new V();
    for (let i = 0; i <= nl; i++) for (let j = 0; j < nr; j++) { A.subVectors(at(i, j + 1), at(i, j - 1)); B.subVectors(at(Math.min(nl, i + 1), j), at(Math.max(0, i - 1), j)); N.crossVectors(A, B); const u = cut + (1 - cut) * (0.5 - 0.5 * Math.cos(Math.PI * i / nl)); if (i === 0 && !cut) N.copy(f).negate(); else if (i === nl) N.copy(f); else { N.normalize(); O.subVectors(at(i, j), O.set(ax, ay, az).addScaledVector(f, u * L)); if (N.dot(O) < 0) N.negate(); } const q = at(i, j); this.put(q.x, q.y, q.z, N.x, N.y, N.z, col.r, col.g, col.b, gloss, em); }
    for (let i = 0; i < nl; i++) for (let j = 0; j < nr; j++) { const a = base + i * nr + j, b = base + i * nr + (j + 1) % nr; this.i.push(a, b, a + nr, b, b + nr, a + nr); }
  }
  box(e: number[]) {
    const [x, y, z, sx, sy, sz, turn, hex] = e, c = Math.cos(turn), s = Math.sin(turn); col.set(hex);
    for (const [ax, sg] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const n = [0, 0, 0]; n[ax] = sg; const u = (ax + 1) % 3, v = (ax + 2) % 3, q: number[] = []; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[ax] = sg; p[u] = a; p[v] = b; const lx = p[0] * sx / 2, lz = p[2] * sz / 2; q.push(this.put(x + lx * c + lz * s, y + (p[1] * 0.5 + 0.5) * sy, z + lz * c - lx * s, n[0] * c + n[2] * s, n[1], n[2] * c - n[0] * s, col.r, col.g, col.b, 0.05, 0)); } if (sg > 0) this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); else this.i.push(q[0], q[2], q[1], q[0], q[3], q[2]); }
  }
  model(g: THREE.BufferGeometry, M: THREE.Matrix4, hex: number, shine = 0.35, stone = 0) {
    const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, base = this.p.length / 3, a = new V(), b = new V(), nm = new THREE.Matrix3().getNormalMatrix(M), T = new THREE.Color(hex);
    for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i).applyMatrix4(M); b.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); const k = C.itemSize > 3 ? C.getW(i) : 1; if (stone) { const q = 0.72 + 0.28 * Math.min(1, C.getX(i) + C.getY(i) + C.getZ(i)); this.put(a.x, a.y, a.z, b.x, b.y, b.z, T.r * q, T.g * q, T.b * q, 0.1, 0); } else this.put(a.x, a.y, a.z, b.x, b.y, b.z, C.getX(i) * (1 - k + k * T.r), C.getY(i) * (1 - k + k * T.g), C.getZ(i) * (1 - k + k * T.b), shine, 0); }
    const flip = M.determinant() < 0; const I = g.index!; for (let i = 0; i < I.count; i += 3) this.i.push(base + I.getX(i), base + I.getX(i + (flip ? 2 : 1)), base + I.getX(i + (flip ? 1 : 2)));
  }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('glow', new THREE.Float32BufferAttribute(this.g, 2)); g.setIndex(this.i); return g; }
  get empty() { return !this.i.length; }
}
export const polish = () => { const m = new THREE.MeshPhongNodeMaterial({ side: THREE.DoubleSide }), c = t.attribute('color', 'vec3'), g = t.attribute('glow', 'vec2'); m.colorNode = c; m.shininessNode = t.float(42); (m as any).specularNode = c.mul(0.75).add(0.12).mul(g.x); m.emissiveNode = c.mul(g.y.add(look.lamp)); return m; };

// ---- people: one shape with every kind of dress in it; each person shows only their own ----
const SKIN = 0xa9714b, WHITE = 0xffffff;
function crowdShape() {
  // limb: 0 body, 1 2 legs, 3 4 arms; dye: 0 none, 1 top, 2 low, 3 cap, 4 shawl; when: 0 always, 1 trousers, 2 skirt, 3 bare head, 4 cap, 5 long hair, 6 turban, 7 shawl
  // small round parts get few triangles: a street can hold a hundred people
  const at = (x: number, y: number, z = 0) => new THREE.Matrix4().makeTranslation(x, y, z), cap = (r: number, l: number, x: number, y: number, hex: number, z = 0) => new Shape().add(new THREE.CapsuleGeometry(r, l, 3, 8), hex, at(x, y, z)), hair = (s: Shape) => s.add(new THREE.SphereGeometry(0.15, 10, 6, 0, TAU, 0, 1.55), 0x1b1412, new THREE.Matrix4().makeRotationX(-0.35).setPosition(0, 1.65, -0.015));
  const parts: [Shape, number, number, number][] = [
    [new Shape().add(new THREE.CapsuleGeometry(0.17, 0.32, 3, 10).scale(1.12, 1, 0.75), WHITE, at(0, 1.2)).add(new THREE.CylinderGeometry(0.17, 0.23, 0.3, 10).scale(1.05, 1, 0.8), WHITE, at(0, 0.9)), 0, 1, 0],
    [new Shape().cyl(0.06, 0.06, 0.12, 0, 1.44, 0, SKIN).add(new THREE.SphereGeometry(0.135, 10, 7).scale(1, 1.12, 1), SKIN, at(0, 1.63, 0.01)).box(0.03, 0.035, 0.04, 0, 1.6, 0.135, SKIN).add(new THREE.SphereGeometry(0.017, 6, 4), 0x15100e, at(-0.05, 1.655, 0.125)).add(new THREE.SphereGeometry(0.017, 6, 4), 0x15100e, at(0.05, 1.655, 0.125)), 0, 0, 0],
    [new Shape().add(new THREE.CylinderGeometry(0.17, 0.27, 0.86, 12), WHITE, at(0, 0.5)).add(new THREE.SphereGeometry(0.07, 7, 5).scale(1, 0.6, 1), SKIN, at(-0.09, 0.05, 0.1)).add(new THREE.SphereGeometry(0.07, 7, 5).scale(1, 0.6, 1), SKIN, at(0.09, 0.05, 0.1)), 0, 2, 2],
    [hair(new Shape()), 0, 0, 3], [hair(new Shape()).add(new THREE.CylinderGeometry(0.135, 0.15, 0.1, 12), WHITE, at(0, 1.765, -0.01)), 0, 3, 4],
    [hair(new Shape()).add(new THREE.SphereGeometry(0.075, 7, 5), 0x1b1412, at(0, 1.6, -0.17)).add(new THREE.CapsuleGeometry(0.04, 0.26, 3, 6), 0x1b1412, at(0, 1.4, -0.175)), 0, 0, 5],
    [new Shape().add(new THREE.SphereGeometry(0.175, 12, 7, 0, TAU, 0, 1.75).scale(1, 0.98, 1.05), WHITE, at(0, 1.69, -0.02)).add(new THREE.TorusGeometry(0.135, 0.045, 5, 14).rotateX(1.35), WHITE, at(0, 1.72, 0)).add(new THREE.SphereGeometry(0.09, 8, 6).scale(1.15, 1.2, 0.8), 0x2a2220, at(0, 1.55, 0.075)), 0, 3, 6],
    [new Shape().add(new THREE.TorusGeometry(0.19, 0.05, 6, 16).scale(1.15, 1, 1.6).rotateX(1.57), WHITE, at(0, 1.4)).add(new THREE.BoxGeometry(0.12, 0.6, 0.05), WHITE, at(0.13, 1.1, 0.14)), 0, 4, 7],
    ...[-1, 1].flatMap((s, i) => [[cap(0.085, 0.62, s * 0.09, 0.5, WHITE), 1 + i, 2, 1], [new Shape().add(new THREE.CapsuleGeometry(0.055, 0.12, 3, 6).rotateX(1.57), SKIN, at(s * 0.09, 0.07, 0.05)), 1 + i, 0, 1], [cap(0.062, 0.2, s * 0.24, 1.29, WHITE), 3 + i, 1, 0], [cap(0.046, 0.24, s * 0.25, 1.0, SKIN).add(new THREE.SphereGeometry(0.052, 7, 5), SKIN, at(s * 0.25, 0.83, 0)), 3 + i, 0, 0]] as [Shape, number, number, number][]),
  ];
  const all: Record<string, number[]> = { position: [], normal: [], color: [], part: [] }; for (const [s, limb, dye, when] of parts) { const g = s.build(), C = g.attributes.color; for (const k of ['position', 'normal', 'color']) all[k].push(...g.attributes[k].array); for (let i = 0; i < g.attributes.position.count; i++) all.part.push(limb, C.getX(i) > 0.95 && C.getZ(i) > 0.95 ? dye : 0, when); }
  const g = new THREE.BufferGeometry(); for (const k in all) g.setAttribute(k, new THREE.Float32BufferAttribute(all[k], 3)); return g;
}
let body: THREE.BufferGeometry | null = null;
export class Crowd {
  readonly mesh: THREE.Mesh; readonly beat = t.uniform(0); readonly far = t.uniform(0); readonly go = t.uniform(0);
  constructor(list: number[][]) {
    const S = 20, n = list.length, a = new Float32Array(Math.max(1, n) * S); list.forEach((p, i) => { const [x, y, z, h, kind, al, ar, gait, size, top, low, cap, shawl] = p, two = p.length > 13 ? p.slice(13) : [x, y, z, h, al, ar]; let dh = two[3] - h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); a.set([x, y, z, h, two[0], two[1], two[2], h + dh, al, ar, two[4], two[5], i * 2.399 % TAU, gait, size, kind, top, low, cap, shawl], i * S); });
    const g = new THREE.InstancedBufferGeometry(); body ??= crowdShape(); for (const k in body.attributes) g.setAttribute(k, body.attributes[k]); const buf = new THREE.InstancedInterleavedBuffer(a, S); ['fa', 'fb', 'fc', 'fd', 'fe'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); g.instanceCount = n;
    const A = t.attribute('fa', 'vec4'), B = t.attribute('fb', 'vec4'), C = t.attribute('fc', 'vec4'), D = t.attribute('fd', 'vec4'), E = t.attribute('fe', 'vec4'), part = t.attribute('part', 'vec3'), P = t.positionGeometry, N = t.normalGeometry, k = this.beat, is = (v: any, q: number) => t.step(q - 0.5, v).mul(t.step(v, q + 0.5));
    const kind = D.w, shawl = t.step(15.5, kind), rest = kind.sub(shawl.mul(16)), skirt = t.step(7.5, rest), head = rest.sub(skirt.mul(8)), w = part.z;
    const show = is(w, 0).add(is(w, 1).mul(t.float(1).sub(skirt))).add(is(w, 2).mul(skirt)).add(is(w, 3).mul(is(head, 0).add(is(head, 4)))).add(is(w, 4).mul(is(head, 1))).add(is(w, 5).mul(is(head, 2))).add(is(w, 6).mul(is(head, 3))).add(is(w, 7).mul(shawl));
    const at = t.mix(A, B, k), arms = t.mix(C.xy, C.zw, k), l = part.x, leg = is(l, 1).add(is(l, 2)), arm = is(l, 3).add(is(l, 4)), sw = t.sin(D.x.add(this.far.mul(2.2))).mul(D.y).mul(this.go), one = t.mix(arms.x, arms.y, is(l, 4)), swing = sw.mul(is(l, 4).sub(is(l, 3))), breathe = t.sin(look.time.mul(1.5).add(D.x)).mul(0.03);
    const ang = sw.mul(is(l, 1).sub(is(l, 2))).add(arm.mul(t.mix(t.max(one, 0).negate().sub(breathe), swing, t.step(one, -0.5)))), py = leg.mul(0.88).add(arm.mul(1.4)), co = t.cos(ang), si = t.sin(ang), y = P.y.sub(py), close = arm.mul(t.smoothstep(0.25, 1.1, one)).mul(t.smoothstep(3, 1.9, one)), tc = t.cos(at.w), ts = t.sin(at.w), bob = t.abs(t.cos(D.x.add(this.far.mul(2.2)))).mul(D.y).mul(this.go).mul(0.1);
    // raised arms come together in front, so hands meet
    const x = P.x.sub(P.x.sign().mul(close).mul(y.negate().max(0)).mul(0.3)), px = x, pyy = y.mul(co).sub(P.z.mul(si)).add(py).add(bob), pz = y.mul(si).add(P.z.mul(co)), turn = (a1: any, b1: any, c1: any) => t.vec3(a1.mul(tc).add(c1.mul(ts)), b1, c1.mul(tc).sub(a1.mul(ts)));
    const m = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide }); m.positionNode = turn(px, pyy, pz).mul(D.z).mul(show).add(at.xyz); m.normalNode = t.transformNormalToView(turn(N.x, N.y.mul(co).sub(N.z.mul(si)), N.y.mul(si).add(N.z.mul(co)))).normalize();
    const rgb = (h: any) => t.vec3(t.floor(h.div(65536)), t.floor(t.mod(h, 65536).div(256)), t.mod(h, 256)).div(255).pow(2.2), dye = rgb(is(part.y, 1).mul(E.x).add(is(part.y, 2).mul(E.y)).add(is(part.y, 3).mul(E.z)).add(is(part.y, 4).mul(E.w))), base = t.attribute('color', 'vec3'), tone = t.mix(t.float(0.72), t.float(1.3), t.fract(D.x.mul(3.7)));
    const c = t.varying(t.mix(t.mix(base, base.mul(tone), t.step(0.2, base.x)), dye, t.step(0.5, part.y))); m.colorNode = c; m.emissiveNode = c.mul(look.lamp); this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.visible = n > 0;
  }
}
/** flames: a bright heart in a soft glow, never quite still */
function flames(list: number[][]) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('ia', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f => f.slice(0, 4))), 4)); g.instanceCount = list.length;
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide } as any), ia = t.attribute('ia', 'vec4'), q = t.positionGeometry.xy, r = ia.w.mul(5), wob = t.sin(look.time.mul(9).add(ia.x.mul(31)).add(ia.z.mul(17))).mul(0.08).add(1);
  m.positionNode = ia.xyz.add(look.right.mul(q.x.mul(r))).add(look.up.mul(q.y.mul(r).mul(wob))); const v = t.varying(q), d = v.length(), heart = t.smoothstep(0.24, 0.05, t.vec2(v.x.mul(1.6), v.y.sub(0.05)).length()); m.colorNode = t.mix(t.vec3(1, 0.5, 0.14), t.vec3(1.6, 1.35, 0.8), heart); m.opacityNode = t.smoothstep(1, 0, d).pow(2.2).mul(0.42).add(heart).min(1).mul(wob); const s = new THREE.Mesh(g, m); s.frustumCulled = false; s.renderOrder = 6; return s;
}

/** one layer of a scene */
export class Layer {
  readonly group = new THREE.Group(); crowd: Crowd | null = null; private eleph: { g: THREE.Group; legs: THREE.Object3D[] }[] = [];
  static async make(base: string, P: Pile, mat: THREE.Material, book: RiteBook) {
    const L = new Layer(), H = new Heap(), names = [...new Set((P.m ?? []).map(m => m[0] as string))], got = new Map(await Promise.all(names.map(async n => [n, await shape(base, n)] as const))), M = new THREE.Matrix4();
    for (const e of P.s ?? []) H.solid(e); for (const e of P.b ?? []) H.box(e); for (const e of P.m ?? []) { const [n, x, y, z, a, b, c, d, f, g, h, i, j, hex, stone] = e; M.set(a, d, h, x, b, f, i, y, c, g, j, z, 0, 0, 0, 1); H.model(got.get(n)!, M, hex, 0.35, stone); }
    for (const [x, y, z, r, hex, todo] of P.o ?? []) H.solid([x, y - r, z, x, y + r, z, r, r, 2, 1, 0, hex, 0.1, todo ? 0.7 : 0.05]);
    if (!H.empty) { const m = new THREE.Mesh(H.build(), mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; L.group.add(m); }
    if (P.f?.length) L.group.add(flames(P.f)); if (P.p?.length) { L.crowd = new Crowd(P.p); L.group.add(L.crowd.mesh); }
    if (P.e?.length) { const [bo, he, leg, ear] = await Promise.all(['eleph', 'elephh', 'bigleg', 'ear'].map(n => shape(base, n))), E = book.eleph; void ear;
      for (const [x, y, z, h, s, hex] of P.e) { const g = new THREE.Group(), part = (q: THREE.BufferGeometry, m = new THREE.Matrix4()) => { const k = new Heap(); k.model(q, m, hex, 0.05); const o = new THREE.Mesh(k.build(), mat); o.castShadow = o.receiveShadow = true; g.add(o); return o; }, legs: THREE.Object3D[] = []; part(bo); part(he).position.set(0, E.neck[0], E.neck[1]);
        for (let l = 0; l < 4; l++) { const q = E.legs[l < 2 ? 0 : 1], o = part(leg, new THREE.Matrix4().makeScale(E.fat, q[1] / E.foot, E.fat)); o.position.set(q[0] * (l % 2 ? 1 : -1), q[1], q[2]); legs.push(o); } g.position.set(x, y, z); g.rotation.y = h; g.scale.setScalar(s); L.group.add(g); L.eleph.push({ g, legs }); } }
    return L;
  }
  update(beat: number, d: number, go: number) { if (this.crowd) { (this.crowd.beat as any).value = beat; (this.crowd.far as any).value = d; (this.crowd.go as any).value = go; } for (const e of this.eleph) e.legs.forEach((l, i) => { l.rotation.x = Math.sin(d * 1.25 + [0, Math.PI, Math.PI, 0][i]) * 0.28 * go; }); }
  drop() { this.group.removeFromParent(); this.group.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry !== body) m.geometry.dispose(); }); }
}

export class Sacred {
  readonly eye: [number, number, number] = [0, 2, -4]; readonly aim: [number, number, number] = [0, 1.2, 4]; room: THREE.Scene | null = null; street: THREE.Group | null = null; private base: string; private mat = polish(); private layers = new Map<string, Layer>(); private R: Room | null = null; private S: Street | null = null; private lane: Lane | null = null; private book!: RiteBook; private petals: Many; private fall: { x: number; y: number; z: number; vx: number; vz: number; vy: number; s: number; c: number }[] = []; private lampLight: THREE.PointLight | null = null; private beat = 0; private quiet = false; yaw = 0; tilt = 0; near = 0.08; quick = false; private trail: [number, number][] = [];
  constructor(base: string) { this.base = base; this.petals = new Many(new THREE.CircleGeometry(1, 5).rotateX(-1.2).setAttribute('color', new THREE.Float32BufferAttribute(Array(18).fill(1), 3)), 260, { material: new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide }), tint: (_c, b) => t.mix(t.vec3(1, 0.42, 0.04), t.vec3(0.86, 0.09, 0.2), b.z) }); }
  private async read<T>(id: string): Promise<T> { const r = await fetch(new URL('./rites/' + id + '.json', this.base).href); if (!r.ok) throw new Error('This visit did not load (' + r.status + ')'); return r.json() as Promise<T>; }
  async index(): Promise<{ book: RiteBook; hi: Record<string, string> }> { const [book, hi] = await Promise.all([this.read<RiteBook>('index'), this.read<Record<string, string>>('hi')]); this.book = book; return { book, hi }; }
  private async layer(key: string, P: Pile | undefined, to: THREE.Object3D) { if (!P) return; const l = await Layer.make(this.base, P, this.mat, this.book); this.layers.set(key, l); to.add(l.group); }
  async openRoom(T: Temple): Promise<Room> {
    this.close(); const R = this.R = await this.read<Room>('t-' + T.id), s = this.room = new THREE.Scene(), D = R.spot.deity, wall = new THREE.Color(R.wall); s.background = wall.clone().multiplyScalar(0.16);
    s.add(new THREE.HemisphereLight(0xfff0d8, 0x7a5a3a, 1.15)); const day = new THREE.DirectionalLight(0xffe9c8, 1.7); day.position.set(3.5, R.H + 7, -7); day.target.position.set(0, 0, 7); s.add(day, day.target); const L = this.lampLight = new THREE.PointLight(0xffb56a, 16, 13, 1.7); L.position.set(D[0] * 0.5, D[1] + 2.3, Math.max(D[2] - 2.6, 1)); s.add(L);
    await Promise.all([this.layer('base', R, s), this.layer('given', R.given, s), this.layer('lit', R.lit, s)]); s.add(this.petals.mesh); return R;
  }
  async openStreet(F: Fest): Promise<Street> { this.close(); this.quiet = !!F.quiet; const S = this.S = await this.read<Street>('f-' + F.id); for (const l of [F.quiet ? S.base : null, ...S.steps.flatMap((q, i) => F.quiet || ['quiet', 'dua', 'sit', 'pranam'].includes(F.steps[i].pose ?? '') ? [q.still, q.move] : [])]) for (const p of l?.p ?? []) for (const k of [5, 6, 17, 18]) if (p[k] > 1.8) p[k] = 0;   // nobody waves where people pray
    const g = this.street = new THREE.Group(); await Promise.all([this.layer('base', S.base, g), ...S.steps.flatMap((q, i) => [this.layer(i + 'still', q.still, g), this.layer(i + 'move', q.move, g), ...q.spots.flatMap((p, j) => [this.layer(i + 'pre' + j, p.pre, g), this.layer(i + 'post' + j, p.post, g)])])]); g.add(this.petals.mesh); return S; }
  /** lays the street on the ground of the place */
  settle(l: Lane, dust: number) { const S = this.S!, g = this.street!; this.lane = l; const deep = l.y - l.low + 2.5, w = S.half * 2 + 2.4, H = new Heap(); H.box([0, -deep, S.len / 2, w, deep, S.len + 9, 0, dust]); for (const s of [-1, 1]) H.box([s * (w / 2 - 0.12), -0.02, S.len / 2, 0.24, 0.12, S.len + 9, 0, 0xe9dcc0]); const m = new THREE.Mesh(H.build(), this.mat); m.receiveShadow = true; g.add(m); g.position.set(l.x, l.y, l.z); g.rotation.y = l.h; }
  close() { for (const l of this.layers.values()) l.drop(); this.layers.clear(); this.petals.mesh.removeFromParent(); this.street?.children.forEach(c => (c as THREE.Mesh).geometry?.dispose()); this.street?.removeFromParent(); this.street = null; this.room = null; this.R = null; this.S = null; this.lane = null; this.fall = []; this.yaw = this.tilt = 0; this.lampLight = null; this.quiet = false; }
  /** a handful of petals, thrown up */
  throwPetals(x: number, y: number, z: number, n = 26) { for (let i = 0; i < n && this.fall.length < 250; i++) { const a = Math.random() * TAU, v = 0.4 + Math.random() * 1.6; this.fall.push({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 2.4 + Math.random() * 2, s: 0.035 + Math.random() * 0.03, c: Math.random() }); } }
  private when(k: string, on: boolean) { const l = this.layers.get(k); if (l) l.group.visible = on; }
  update(r: Rite, view: PilotView, time: number, dt: number, tall: boolean) {
    const m = r.me, A = r.act; let want = 0; if (r.ph === 'beat') want = 0.5 - 0.5 * Math.cos((r.t - 1.6) / BEAT * Math.PI); else if (!this.quiet) want = 0.5 - 0.5 * Math.cos(time / BEAT * Math.PI); this.beat += (want - this.beat) * Math.min(1, dt * 12);
    const night = (look.dusk as any).value as number, flick = 1 + Math.sin(time * 11) * 0.04 + Math.sin(time * 7.3) * 0.04; const lamp = (look.lamp as any).value as THREE.Vector3; if (this.S) lamp.set(1, 0.68, 0.38).multiplyScalar(night * 0.6 * flick); else lamp.set(0, 0, 0);
    if (this.R) { this.when('given', r.given); this.when('lit', r.lit); if (this.lampLight) this.lampLight.intensity = (r.lit ? 26 : 16) * flick; }
    else if (this.S) this.S.steps.forEach((s, i) => { const on = i === Math.min(r.i, r.acts.length - 1); this.when(i + 'still', on); this.when(i + 'move', on); const mv = this.layers.get(i + 'move'); if (mv && on) mv.group.position.z = r.ph === 'hold' || r.i === i && r.ph !== 'over' ? r.ph === 'hold' ? r.d : A.from ?? 0 : A.to ?? 0; s.spots.forEach((_, j) => { const now = r.i > i || r.i === i && (r.n > j || r.n === j && r.ph === 'do' && r.t > 0.8); this.when(i + 'pre' + j, r.i >= i && !now || r.i < i && j < 0); this.when(i + 'post' + j, now && r.i <= i + 1); }); });
    for (const [k, l] of this.layers) l.update(this.beat, r.d, k.endsWith('move') ? Math.min(1, r.vd) : 0);
    this.petals.clear(); for (const p of this.fall) { p.vy = Math.max(-0.9, p.vy - 6 * dt); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - dt * 0.8; p.vz *= 1 - dt * 0.8; this.petals.add(p.x, Math.max(p.y, 0.02), p.z, p.s, p.x * 9 + time * (p.y > 0.03 ? 4 : 0), 1, p.c, 0); } this.fall = this.fall.filter(p => p.y > -4); this.petals.done();
    // where you stand, in the room or on the map
    const L = this.lane, [x, z] = L ? onLane(L, m.x, m.z) : [m.x, m.z], y = m.y + (L?.y ?? 0), h = m.h + (L?.h ?? 0); view.place(x, y, z, h, m.v, m.walked, r, dt, time); this.camera(r, tall);
  }
  private camera(r: Rite, tall: boolean) {
    const m = r.me, A = r.act, D = this.R?.spot.deity, set = (a: [number, number, number], x: number, y: number, z: number) => { a[0] = x; a[1] = y; a[2] = z; }; let ex: number, ey: number, ez: number, ax: number, ay: number, az: number;
    if (this.R && D) {
      const at = (r.ph === 'do' || r.ph === 'ask') && !!A.look && r.ph === 'do';
      this.near = 0.08; if (at) { const [d, h, l] = this.R.cam, near = d * (tall ? 1.25 : 1); this.near = Math.max(0.08, near - 3.6);   // the garland over the door must not hide the deity
        ex = D[0] + Math.sin(this.yaw * 0.4) * near; ez = D[2] - near; ey = D[1] + h; ax = D[0]; ay = D[1] + l; az = D[2]; }
      else if (A.id === 'shoes' || A.id === 'feet' || A.id === 'head') { ex = m.x + 1.3 + this.yaw; ey = m.y + 1.6; ez = m.z + (tall ? 3.9 : 3.3); ax = m.x; ay = m.y + 0.85; az = m.z; }
      else { const low = r.pose === 'matha' || r.pose === 'sit', a = Math.atan2(D[0] - m.x, D[2] - m.z) * 0.6 + (low ? 0.75 : 0.32) + this.yaw, d = (tall ? 3.9 : 3.3) + (low ? 0.2 : 0); ex = m.x - Math.sin(a) * d; ez = m.z - Math.cos(a) * d; ey = m.y + (low ? 1.7 : 2.05) + this.tilt * 1.6; ax = m.x + (D[0] - m.x) * 0.3; ay = m.y + (low ? 0.75 : 1.15); az = m.z + (low ? 0.6 : 1.7); if (r.ph === 'go' && A.kind === 'round') { const w = m.h + 0.5 + this.yaw; ex = m.x - Math.sin(w) * 2.6; ez = m.z - Math.cos(w) * 2.6; ax = m.x + Math.sin(m.h) * 0.8; az = m.z + Math.cos(m.h) * 0.8; } }
      const T = this.R.spot.thresh; if (r.ph !== 'go' && T && m.z > T[1] - 3.2 && Math.hypot(m.x - T[0], m.z - T[1]) < 3.4 && !at) { const low = r.pose === 'matha' || r.pose === 'sit', side = (low ? 0.75 : 0.62) * (m.x > T[0] + 0.25 ? -1 : 1); ex = T[0] + side + Math.sin(this.yaw) * -2.4; ez = m.z - (low ? 3.4 : 3) * Math.cos(this.yaw * 0.6); ey = m.y + (low ? 1.95 : 2.1) + this.tilt * 1.4; ax = D[0] * 0.6 + m.x * 0.4; ay = m.y * 0.5 + D[1] * 0.5 + (low ? 0.65 : 0.95); az = D[2]; }
      // stay inside the walls, and in front of any pillar
      const W = this.R.walk.length ? this.R.walk : [[-4.5, -4.5, 4.5, 14]], inn = (x: number, z: number) => W.some(w => x > w[0] - 0.15 && x < w[2] + 0.15 && z > w[1] - 0.1 && z < w[3] + 0.4) && !this.R!.block.some(b => !b[4] && x > b[0] - 0.12 && x < b[2] + 0.12 && z > b[1] - 0.12 && z < b[3] + 0.12); let k = 1; this.quick = r.ph === 'go' && A.kind === 'round'; if (this.quick) {
        // the walk round goes along narrow passages: look from where you were a moment ago, as far back as the corner allows
        const T = this.trail, l = T[T.length - 1]; if (!l || Math.hypot(l[0] - m.x, l[1] - m.z) > 0.12) T.push([m.x, m.z]); if (T.length > 40) T.shift(); let far = 0, q: [number, number] = [m.x - Math.sin(m.h) * 0.9, m.z - Math.cos(m.h) * 0.9];
        for (let i = T.length - 1, px = m.x, pz = m.z; i >= 0; i--) { far += Math.hypot(T[i][0] - px, T[i][1] - pz); [px, pz] = T[i]; if (far > 2.7) break; let clear = true; for (let e = 0.1; e <= 1 && clear; e += 0.15) clear = inn(m.x + (px - m.x) * e, m.z + (pz - m.z) * e); if (!clear) break; if (far > 0.9) q = [px, pz]; }
        ex = q[0]; ez = q[1]; ey = m.y + 2; ax = m.x + Math.sin(m.h + this.yaw) * 0.9; ay = m.y + 1.25; az = m.z + Math.cos(m.h + this.yaw) * 0.9;
      } else if (this.trail.length) this.trail.length = 0;
      if (!at && !this.quick) { for (k = 0.12; k < 1; k += 0.04) if (!inn(m.x + (ex - m.x) * (k + 0.04), m.z + (ez - m.z) * (k + 0.04))) break; k = Math.max(0.3, Math.min(1, k)); ey += (1 - k) * 0.5; } ex = m.x + (ex - m.x) * (at ? 1 : k); ez = m.z + (ez - m.z) * (at ? 1 : k); ey = Math.min(ey, this.R.H - 0.35 + Math.min(0, m.y));
      set(this.eye, ex, ey, ez); set(this.aim, ax, ay, az); return;
    }
    const L = this.lane; if (!L || !this.S) return; const f = A.face ?? A.at, low = r.pose === 'matha' || r.pose === 'sit';
    if (A.kind === 'hold') { const pull = A.id === 'pull', big = !!this.S.steps[r.i]?.move?.e?.length, a = (pull ? Math.PI : big ? Math.PI - 0.1 : 0) + (m.x > 0 ? 1 : -1) * (pull ? -0.42 : big ? 0.55 : 0.5) + this.yaw, d = pull || big ? 9 : tall ? 8.5 : 7.5; ex = m.x - Math.sin(a) * d; ez = m.z - Math.cos(a) * d; ey = 3.1 + this.tilt * 3; ax = m.x * 0.4; ay = pull ? 2.4 : big ? 2.6 : 1.7; az = m.z + (pull ? -7 : big ? -2.5 : 2.5); }
    else { const s = A.spots?.[r.n], T = s ?? f, a = (r.ph === 'ask' || r.ph === 'do' || r.ph === 'beat' ? Math.atan2(T[0] - m.x, T[1] - m.z) : m.h) + (s ? 0.75 * Math.sign(s[0] || 1) : low ? 0.7 : 0.36) + this.yaw, d = s ? (tall ? 5.6 : 4.8) : low ? 5 : tall ? 7.2 : 6; ex = m.x - Math.sin(a) * d; ez = m.z - Math.cos(a) * d; ey = (s ? 2.2 : 2.7) + this.tilt * 3; ax = m.x + (T[0] - m.x) * 0.45; ay = s ? 1.1 : 1.6; az = m.z + (T[1] - m.z) * 0.45; }
    const [x, z] = onLane(L, ex, ez), [u, v] = onLane(L, ax, az); set(this.eye, x, L.y + Math.max(0.6, ey), z); set(this.aim, u, L.y + ay, v);
  }
}
