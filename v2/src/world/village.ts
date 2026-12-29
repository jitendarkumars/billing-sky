// What people built: Bir's houses, the Tibetan colony and its monastery, the launch and the landing field.
import * as THREE from 'three/webgpu';
import { COLONY, FIELD, Land, makeRng, TOWN } from '../core/land.ts';
import type { Solid } from '../game/flight.ts';
import { look, Many, paint, Shape, t, roadAt } from './look.ts';

const WOOD = 0x6e4a30, SLATE = 0x5f6872, STONE = 0xb9ab95, GOLD = 0xe0a52c, MAROON = 0x8a2f2b, WHITE = 0xf3ece0, GLASS = 0x33424e;
const PAINT = [[1, 1, 1], [1, 0.86, 0.62], [0.72, 0.88, 0.95], [0.98, 0.78, 0.72], [0.78, 0.93, 0.78], [1, 0.94, 0.72]];   // whitewash and the bright paints of hill towns
export const FLAGS = [0x2f6fbf, 0xf5f0e4, 0xc8372f, 0x3b8f4c, 0xf0b92f];   // always in this order: sky, air, fire, water, earth
export const MONASTERY = { x: COLONY.x + 40, z: COLONY.z - 60 };

export function houses() {
  const win = (s: Shape, w: number, y: number, z: number, n: number, hex = GLASS) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w / n; s.box(1.15, 1.3, 0.1, x, y, z, 0xece3d2); s.box(0.9, 1.05, 0.14, x, y + 0.12, z, hex); } };
  const old = new Shape();   // a hill house: stone below, wooden balcony above, slate roof
  old.box(9, 2.7, 6, 0, -0.6, 0, STONE).box(9.2, 2.4, 6.2, 0, 2.1, 0, 0xe9d9b8).box(10, 0.18, 1.5, 0, 2.05, 3.8, WOOD).box(10, 0.1, 0.1, 0, 3, 4.5, WOOD).roof(11, 2.5, 9.4, 0, 4.45, 0.4, SLATE).box(1.1, 1.9, 0.12, -2.6, 0, 3.05, 0x3f6f8a);
  for (let i = 0; i < 6; i++) old.box(0.14, 2.4, 0.14, -4.9 + i * 1.96, 2.1, 4.5, WOOD); win(old, 8, 2.7, 3.12, 3); win(old, 5, 0.5, 3.02, 2); win(old, 8, 2.7, -3.12, 3);
  const inn = new Shape();   // a newer guesthouse: painted floors, a flat roof with water tanks and rods left for the next floor
  inn.box(11, 10.2, 8, 0, -0.6, 0, WHITE); for (let f = 0; f < 3; f++) { inn.box(12, 0.22, 10, 0, 2.6 + f * 3.1, 0.6, 0xd9cdb8); if (f) inn.box(11.6, 0.9, 0.1, 0, -0.3 + f * 3.1, 5.4, 0x9fb7bd); win(inn, 10, 0.8 + f * 3.1, 4.03, 4); win(inn, 10, 0.8 + f * 3.1, -4.03, 4); }
  inn.box(3, 1.8, 3, -3, 9.6, -1.6, 0xe3b98c).cyl(0.75, 0.75, 1.3, 3, 9.6, -2, 0x20262c, 10).cyl(0.75, 0.75, 1.3, 1.2, 9.6, -2, 0x20262c, 10);
  const shop = new Shape();  // a one-storey shop with a tin roof and an awning
  shop.box(8, 3.4, 5.4, 0, -0.6, 0, 0xf0d9a8).roof(9.2, 1.5, 7, 0, 2.8, 0, 0x3f7f73).box(7, 0.1, 1.7, 0, 2.2, 3.4, 0xd8572f).box(2.8, 1.6, 0.12, -1.6, 0.2, 2.72, 0x6b4a32).box(1.6, 1.2, 0.12, 2, 0.6, 2.72, GLASS); win(shop, 6, 0.7, -2.72, 2);
  return [old, inn, shop].map(s => s.build());
}
function monastery() {
  const s = new Shape(), tier = (w: number, d: number, h: number, y: number) => { s.box(w, h, d, 0, y, 0, WHITE); s.box(w + 0.3, 1.3, d + 0.3, 0, y + h - 1.4, 0, MAROON); s.box(w + 1.6, 0.35, d + 1.6, 0, y + h, 0, 0xc98a2b); const n = Math.round(w / 3.4); for (let i = 0; i < n; i++) for (const z of [1, -1]) { const x = (i - (n - 1) / 2) * 3.2; s.box(1.7, 2.2, 0.16, x, y + h * 0.28, z * d / 2, 0x3a2620); s.box(1.25, 1.7, 0.2, x, y + h * 0.28 + 0.2, z * (d / 2 + 0.03), 0xd6a548); } };
  s.box(40, 2.4, 34, 0, -1.4, 2, 0xcbbfa8); for (let i = 0; i < 4; i++) s.box(11, 0.26 * (4 - i), 0.7, 0, 0, 19.3 + i * 0.7, 0xb8ab95);
  tier(27, 21, 8, 1); tier(18, 14, 5.4, 9.3); tier(10, 8, 4, 15);
  for (let i = 0; i < 6; i++) { s.cyl(0.42, 0.36, 5.4, -7 + i * 2.8, 1, 13.2, 0xb53a2e, 8); s.box(1.5, 0.5, 1.2, -7 + i * 2.8, 6.2, 13.2, GOLD); } s.box(18, 1.1, 5.6, 0, 6.7, 12.4, 0x2f6f63); s.box(18.6, 0.4, 6.2, 0, 7.8, 12.4, GOLD); s.box(3.4, 4.2, 0.3, 0, 1, 10.7, 0x7a241e);
  const cap = new THREE.ConeGeometry(7.6, 3.2, 4, 3); { const p = cap.attributes.position; for (let i = 0; i < p.count; i++) { const k = (p.getY(i) + 1.6) / 3.2; const f = 1 + 0.16 * (1 - k) * (1 - k) - 0.18 * Math.sin(k * Math.PI); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } cap.rotateY(Math.PI / 4); cap.scale(1.1, 1, 0.92); cap.computeVertexNormals(); }
  s.add(cap, GOLD, new THREE.Matrix4().makeTranslation(0, 20.9, 0)); s.cyl(0.5, 0.28, 1.5, 0, 22.3, 0, GOLD, 8); s.ball(0.42, 0, 24.1, 0, GOLD, 1.5);
  // the stupa beside it: steps, dome, eyes-level block, thirteen rings, crown
  const X = 31; s.box(11, 1.4, 11, X, -0.8, 6, WHITE); for (let i = 0; i < 3; i++) s.box(9 - i * 1.7, 0.8, 9 - i * 1.7, X, 0.6 + i * 0.8, 6, WHITE); s.ball(3, X, 4.7, 6, WHITE, 0.95); s.box(1.9, 1.5, 1.9, X, 7.2, 6, GOLD); for (let i = 0; i < 9; i++) s.cyl(0.95 - i * 0.085, 0.9 - i * 0.085, 0.34, X, 8.7 + i * 0.36, 6, GOLD, 10); s.cyl(0.8, 0.5, 0.3, X, 12, 6, GOLD, 10); s.ball(0.32, X, 12.7, 6, GOLD, 1.4);
  return s.build();
}
/** lines of small flags: each flag knows its place on the string and flutters by itself */
export function flagLines(lines: [THREE.Vector3, THREE.Vector3][]) {
  const at: number[] = [], b: number[] = [], rope: number[] = [], c = new THREE.Color();
  for (const [p, q] of lines) { const len = p.distanceTo(q), n = Math.floor(len / 0.62), sag = len * 0.06, turn = Math.atan2(-(q.z - p.z), q.x - p.x), P = (k: number) => [p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k - sag * 4 * k * (1 - k), p.z + (q.z - p.z) * k];
    for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; at.push(...P(k), turn); c.set(FLAGS[i % 5]); b.push(c.r, c.g, c.b, i * 0.7 + len); } for (let i = 0; i < 12; i++) rope.push(...P(i / 12), ...P((i + 1) / 12)); }
  const g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(0.52, 0.6, 2, 3).translate(0, -0.3, 0); g.index = pl.index; g.setAttribute('position', pl.attributes.position); g.setAttribute('normal', pl.attributes.normal);
  g.setAttribute('ia', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('ib', new THREE.InstancedBufferAttribute(new Float32Array(b), 4)); g.instanceCount = at.length / 4;
  const m = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide }), ia = t.attribute('ia', 'vec4'), ib = t.attribute('ib', 'vec4'), pg = t.positionGeometry, k = pg.y.negate();
  const w = t.sin(look.time.mul(5).add(ib.w).add(k.mul(3))).mul(0.2).add(0.28).mul(k), cs = t.cos(ia.w), sn = t.sin(ia.w);
  m.positionNode = ia.xyz.add(t.vec3(pg.x.mul(cs).add(w.mul(sn)), pg.y.mul(0.94), w.mul(cs).sub(pg.x.mul(sn)))); m.normalNode = t.transformNormalToView(t.vec3(sn, 0.35, cs).normalize()); m.colorNode = ib.xyz;
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rope, 3));
  const G = new THREE.Group(); G.add(mesh, new THREE.LineSegments(rg, new THREE.LineBasicNodeMaterial({ color: 0x4d463c }))); return G;
}
export class Village {
  readonly group = new THREE.Group(); readonly solids: Solid[] = []; readonly socks: THREE.Object3D[] = [];
  constructor(L: Land) {
    const rnd = makeRng(1962), kinds = houses().map(g => { const m = new Many(g, 160, { tint: (c, b) => { let w: any = t.vec3(1, 1, 1); PAINT.forEach((q, i) => { w = t.select(b.z.greaterThan(i - 0.5), t.vec3(...q), w); }); return c.mul(t.mix(t.vec3(1, 1, 1), w, t.smoothstep(0.5, 0.72, c.x.min(c.z.mul(1.35))))).mul(b.y); } }); m.mesh.castShadow = m.mesh.receiveShadow = true; this.group.add(m.mesh); return m; }), put: [number, number][] = [];
    const place = (cx: number, cz: number, R: number, n: number, share: number[]) => { for (let i = 0, got = 0; i < 6000 && got < n; i++) {
      const u = (rnd() * 2 - 1) * R, row = Math.floor(Math.pow(rnd(), 1.5) * 5), v = (rnd() < 0.5 ? -1 : 1) * (13 + row * 19 + rnd() * 4) * (1 - 0.25 * Math.abs(u) / R), x = cx + u * 0.976 - v * 0.217, z = cz + u * 0.217 + v * 0.976; if (Math.hypot(x - MONASTERY.x - 8, z - MONASTERY.z) < 62 || Math.hypot(x - FIELD.x, z - FIELD.z) < 330 || roadAt(x, z) < 11.5) continue;   // a street is left open through the middle
      if (put.some(p => Math.hypot(p[0] - x, p[1] - z) < 14.2)) continue; const [sx, sz] = L.slope(x, z, 8); if (Math.hypot(sx, sz) > 0.3) continue;
      const q = rnd(), k = q < share[0] ? 0 : q < share[0] + share[1] ? 1 : 2, turn = -0.22 + (z > cz + (x - cx) * 0.22 ? Math.PI : 0) + (rnd() - 0.5) * 0.3; put.push([x, z]); got++;
      kinds[k].add(x, L.height(x, z), z, 0.95 + rnd() * 0.15, turn, 0.9 + rnd() * 0.16, Math.floor(rnd() * 6)); this.solids.push({ x, z, r: [5.6, 6.6, 4.8][k], top: L.height(x, z) + [7, 11, 4.4][k] }); } };
    place(TOWN.x, TOWN.z, 340, 118, [0.42, 0.33, 0.25]); place(COLONY.x + 90, COLONY.z + 85, 240, 52, [0.2, 0.5, 0.3]); place(-3100, 3900, 260, 14, [0.8, 0, 0.2]); place(2100, 5400, 300, 16, [0.7, 0.1, 0.2]); for (const k of kinds) k.done();
    const solid = (g: THREE.BufferGeometry, x: number, z: number, ry = 0, dy = 0) => { const m = new THREE.Mesh(g, paint()); m.position.set(x, L.height(x, z) + dy, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; this.group.add(m); return m; };
    solid(monastery(), MONASTERY.x, MONASTERY.z, 0, 0.6); const my = L.height(MONASTERY.x, MONASTERY.z); this.solids.push({ x: MONASTERY.x, z: MONASTERY.z, r: 20, top: my + 26, holy: true }, { x: MONASTERY.x + 31, z: MONASTERY.z + 6, r: 6, top: my + 14, holy: true });

    // the launch: a tea stall, a signboard, benches and flags between poles
    const stall = new Shape().box(5, 2.3, 3, 0, 0, 0, 0x8a5f3c).box(5.8, 0.14, 4.4, 0, 2.35, 0.5, 0x2f6fbf).box(4.6, 0.12, 0.8, 0, 1, 1.9, 0xc99b5f).box(0.12, 1, 0.12, -2.2, 0, 2.2, WOOD).box(0.12, 1, 0.12, 2.2, 0, 2.2, WOOD).cyl(0.2, 0.16, 0.34, -1.2, 1.12, 1.9, 0xb9bec4, 10).cyl(0.09, 0.1, 0.16, 0.3, 1.12, 1.9, 0xc8372f).cyl(0.09, 0.1, 0.16, 0.7, 1.12, 1.9, 0xc8372f).box(2.2, 0.1, 0.5, 0.4, 0.45, 4, WOOD).box(0.1, 0.45, 0.4, -0.5, 0, 4, WOOD).box(0.1, 0.45, 0.4, 1.3, 0, 4, WOOD);
    solid(stall.build(), -21, -13, 0.7); this.solids.push({ x: -21, z: -13, r: 3, top: 2403 });
    const poles: [number, number, number][] = [[-30, -20, 6], [-13, -24, 7], [8, -26, 7], [26, -20, 6], [36, -4, 5.5], [-36, -2, 5.5]], ps = new Shape(), P = poles.map(([x, z, h]) => { const y = L.height(x, z); ps.cyl(0.09, 0.06, h, x, y - 0.4, z, WOOD, 6); return new THREE.Vector3(x, y + h - 0.5, z); });
    const lines: [THREE.Vector3, THREE.Vector3][] = [[P[5], P[0]], [P[0], P[1]], [P[1], P[2]], [P[2], P[3]], [P[3], P[4]]];
    const M = (x: number, y: number, z: number) => new THREE.Vector3(MONASTERY.x + x, my + y, MONASTERY.z + z);
    for (const [x, z] of [[-24, 27], [0, 33], [24, 27], [44, 14]]) { ps.cyl(0.12, 0.08, 7, MONASTERY.x + x, L.height(MONASTERY.x + x, MONASTERY.z + z) - 0.5, MONASTERY.z + z, WOOD, 6); } lines.push([M(-13, 9.5, 10), M(-24, 5.8, 27)], [M(-24, 5.8, 27), M(0, 6, 33)], [M(0, 6, 33), M(24, 5.8, 27)], [M(24, 5.8, 27), M(44, 5.8, 14)], [M(31, 12.6, 6), M(13, 9.5, 10)], [M(31, 12.6, 6), M(44, 5.8, 14)]);
    const pm = new THREE.Mesh(ps.build(), paint()); pm.castShadow = true; this.group.add(pm, flagLines(lines));

    // the landing field: a white ring target, a tent, parked wings and a windsock at each end
    const target = new Shape(); for (const [r, w, hex] of [[1.2, 1.2, 0xd8452f], [6, 0.7, 0xffffff], [12, 0.7, 0xffffff], [20, 0.8, 0xf0b92f]] as const) target.add(new THREE.RingGeometry(r - w, r, 48).rotateX(-Math.PI / 2), hex);
    const tm = solid(target.build(), FIELD.x, FIELD.z, 0, 0.07); tm.castShadow = false;
    const tent = new Shape().roof(7, 1.8, 5, 0, 2.3, 0, 0xf4f0e6).box(7, 0.12, 5, 0, 2.2, 0, 0xd8572f); for (const x of [-3.3, 3.3]) for (const z of [-2.3, 2.3]) tent.box(0.1, 2.3, 0.1, x, 0, z, WOOD); tent.box(3, 0.7, 0.8, 0, 0, 0, 0x8a5f3c); solid(tent.build(), FIELD.x - 70, FIELD.z - 26, 0.4);
    const heap = new Many(new Shape().add(new THREE.SphereGeometry(1, 10, 5, 0, 6.3, 0, 1.57).scale(3.4, 0.5, 1.3), 0xffffff).build(), 8, { tint: (c, b) => c.mul(t.select(b.y.lessThan(0.5), t.vec3(0.8, 0.2, 0.1), t.select(b.y.lessThan(1.5), t.vec3(0.1, 0.35, 0.7), t.vec3(0.95, 0.6, 0.08)))) }); for (let i = 0; i < 7; i++) heap.add(FIELD.x - 95 + i * 9, L.height(FIELD.x, FIELD.z), FIELD.z - 52 - (i % 2) * 6, 1, 0.3 + rnd(), i % 3); heap.done(); this.group.add(heap.mesh);
    const sock = (x: number, z: number, h: number) => { const y = L.height(x, z), G = new THREE.Group(); G.position.set(x, y, z); const pole = new THREE.Mesh(new Shape().cyl(0.09, 0.06, h, 0, 0, 0, 0xe8e2d6, 6).build(), paint()); pole.castShadow = true; const s = new Shape(); for (let i = 0; i < 5; i++) s.add(new THREE.CylinderGeometry(0.44 - i * 0.06, 0.5 - i * 0.06, 0.62, 10, 1, true).rotateX(-Math.PI / 2), i % 2 ? 0xf6efe2 : 0xe2562c, new THREE.Matrix4().makeTranslation(0, 0, -0.35 - i * 0.6)); const mt = paint(); mt.side = THREE.DoubleSide; const c = new THREE.Mesh(s.build(), mt); c.position.y = h - 0.2; G.add(pole, c); this.socks.push(c); this.group.add(G); };
    sock(16, 6, 5); sock(FIELD.x + 60, FIELD.z - 40, 7); sock(FIELD.x - 40, FIELD.z + 80, 7);
  }
  update(time: number) { this.socks.forEach((s, i) => { s.rotation.y = -0.12 + Math.sin(time * 0.7 + i) * 0.2; s.rotation.x = -0.12 + Math.sin(time * 2.3 + i * 2) * 0.07; }); }
}
