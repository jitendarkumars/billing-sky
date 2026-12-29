// What stands at a place outside Bir: every wall, roof, dome and spire, drawn in a few calls. Things too small to see
// from where you are drop out, and shapes far away use a light copy.
import * as THREE from 'three/webgpu';
import { FIELD, Land, LAUNCH, type Site } from '../core/land.ts';
import { layRoads, look, paint, Shape, t, weathered } from './look.ts';
import { houses } from './village.ts';

export { layRoads };
const lin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const FRONT = [5, 2, 3, 4];   // what core/city.ts calls plain, flats, glass and shops
const shared = new Map<string, THREE.MeshLambertNodeMaterial>();   // one paint for all walls, one for shapes, one for houses
/** The street fronts of core/city.ts, painted by the wall itself so a whole city costs no more than plain boxes: flats with balconies (2),
 *  glass (3), shops with signs below homes (4) and simple windows (5). Floors are counted down from the roof, so a sloping street never cuts one */
function fronts(code: any, wall: any, p: any, sz: any, nn: any, sd: any, along: any, wide: any, side: any, d: any) {
  const is = (n: number) => t.step(code.sub(n).abs(), 0.4), flats = is(2), glass = is(3), shops = is(4), on = t.step(1.5, code), hash = (v: any) => t.fract(t.sin(t.dot(v, t.vec2(12.9898, 78.233)).add(sd.mul(37.7))).mul(43758.5453));
  const down = sz.y.sub(p.y).sub(0.5), rise = down.div(3.2), fl = t.floor(rise), ey = t.fract(rise).oneMinus(), cols = t.floor(wide.div(t.mix(t.float(3), t.float(1.7), glass))).max(1), u = along.div(wide).add(0.5).mul(cols), ex = t.fract(u), room = t.vec2(t.floor(u), fl), r = hash(room), r2 = hash(room.add(7.3)), street = t.step(t.floor(sz.y.sub(1.25).div(3.2)).max(1).sub(1.5), fl).mul(shops);
  const crisp = t.smoothstep(900, 330, d), band = t.smoothstep(0, 0.04, down), slot = (v: any, a: number, b: number) => t.step(a, v).mul(t.step(v, b)), wideOk = t.step(3.2, wide), C = (hex: number) => { const c = new THREE.Color(hex); return t.vec3(c.r, c.g, c.b); };
  const dark = t.mix(t.vec3(0.045, 0.06, 0.075), t.vec3(0.16, 0.2, 0.22), r2.mul(0.7)), grime = t.smoothstep(0, 3, p.y).mul(0.16).add(0.84).mul(t.smoothstep(0.1, 1.6, down).mul(0.1).add(0.9)), base = wall.mul(grime);
  const pane = slot(ex, 0.27, 0.73).mul(slot(ey, 0.3, 0.78)), sill = slot(ex, 0.22, 0.78).mul(slot(ey, 0.23, 0.3)), bay = t.step(0.5, hash(t.vec2(room.x, 3.1))).mul(flats);
  const porch = slot(ex, 0.06, 0.94).mul(slot(ey, 0.1, 0.86)), rail = slot(ex, 0.03, 0.97).mul(slot(ey, 0.1, 0.4)), cloth = t.mix(wall.mul(1.12), t.mix(C(0x8fb0c4), C(0xd9a07a), r2), t.step(0.72, r));
  let c: any = t.mix(base, dark, pane.mul(crisp)); c = t.mix(c, wall.mul(1.15).min(1), sill.mul(crisp).mul(0.7)); c = t.mix(c, t.mix(t.mix(base, dark.mul(0.9), porch), cloth, rail), bay.mul(crisp)); c = t.mix(c, wall.mul(0.62), t.step(0.955, ey).mul(flats).mul(crisp).mul(0.6));
  // far off the windows are smaller than a dot: one even shade stands for them
  c = t.mix(c, base.mul(0.82), crisp.oneMinus().mul(band));
  const sky = t.mix(C(0x5b87a3), C(0xc4dce6), t.fract(sd.mul(3.1)).mul(0.25).add(p.y.div(sz.y.max(1)).mul(0.6))), pan = sky.mul(wall.mul(0.9).add(0.35)).mul(r.mul(0.28).add(0.76)); c = t.mix(c, t.mix(t.mix(pan, C(0xdfe5e6), t.max(t.step(ex, 0.07), t.step(ey, 0.16)).mul(0.75)), pan.mul(1.04), crisp.oneMinus()), glass);
  // the street floor: a painted sign, and under it an open shop full of things or a shutter that is down
  const tone = t.mix(t.mix(C(0xc8392b), C(0x1f6fa8), t.step(0.3, r)), t.mix(C(0xe8a92a), C(0x2f8a57), t.step(0.78, r)), t.step(0.55, r)), sign = slot(ex, 0.03, 0.97).mul(slot(ey, 0.72, 0.95)), script = sign.mul(slot(ey, 0.79, 0.88)).mul(slot(ex, 0.16, 0.84)).mul(t.step(0.35, t.fract(ex.mul(9.7).add(r2.mul(5))))), open = slot(ex, 0.08, 0.92).mul(slot(ey, 0, 0.7)), shut = t.step(0.76, r2), goods = t.mix(t.vec3(0.07, 0.055, 0.045), t.mix(C(0xc98a3a), C(0x7a9a5a), hash(t.floor(t.vec2(ex.mul(7), ey.mul(9))).add(room))), slot(ey, 0.04, 0.42).mul(0.75)), slats = C(0x8d9aa0).mul(t.step(0.5, t.fract(ey.mul(16))).mul(0.14).add(0.86));
  const shop = t.mix(t.mix(t.mix(base, t.mix(goods, slats, shut), open), tone, sign), C(0xf6f0dc), script); c = t.mix(c, t.mix(t.mix(base, tone, 0.3).mul(0.7), shop, crisp), street);
  c = t.mix(wall, c, side.mul(wideOk).mul(band)); const edge = t.min(sz.x.mul(0.5).sub(p.x.abs()), sz.z.mul(0.5).sub(p.z.abs())), top = t.smoothstep(0.5, 0.8, nn.y); c = t.mix(c, t.mix(wall.mul(1.02), t.mix(wall, C(0x9a958a), 0.7).mul(hash(t.floor(p.xz.div(3.7))).mul(0.12).add(0.82)), t.step(0.45, edge)), top);
  const lit = t.step(0.56, r2), lamps = t.mix(t.vec3(1, 0.66, 0.3), t.vec3(0.8, 0.88, 1), t.step(0.8, r)), some = t.mix(t.float(0.13), t.max(pane.mul(bay.oneMinus()), porch.mul(rail.oneMinus()).mul(bay)).mul(lit), crisp); let l: any = lamps.mul(some).mul(0.95);
  l = t.mix(l, lamps.mul(t.mix(t.float(0.2), lit.mul(t.step(0.07, ex)).mul(t.step(0.16, ey)).mul(0.55), crisp)), glass); l = t.mix(l, t.mix(t.vec3(1, 0.78, 0.46).mul(0.5), t.vec3(1, 0.8, 0.5).mul(open.mul(shut.oneMinus()).mul(0.7)).add(tone.mul(sign).mul(0.55)), crisp), street);
  return { on, color: c, light: l.mul(side).mul(wideOk).mul(band) };
}
/** copies of one shape, each with its own size on three sides, turn and colour */
export class Copies {
  readonly mesh: THREE.Mesh; n = 0; private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute; private c: THREE.InstancedBufferAttribute; private geo = new THREE.InstancedBufferGeometry(); readonly max: number;
  constructor(shape: THREE.BufferGeometry, max: number, walls: boolean, soft = false) {
    this.max = max; const g = this.geo; g.index = shape.index; for (const k in shape.attributes) g.setAttribute(k, shape.attributes[k]);
    const at = (n: string) => { const q = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, q); return q; }; this.a = at('ia'); this.b = at('ib'); this.c = at('ic'); g.instanceCount = 0;
    const kind = walls ? 'wall' : soft ? 'soft' : 'form'; let m = shared.get(kind)!; if (!m) { shared.set(kind, m = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide })); const ia = t.attribute('ia', 'vec4'), ib = t.attribute('ib', 'vec4'), ic = t.attribute('ic', 'vec4'), c = t.cos(ia.w), s = t.sin(ia.w), turn = (p: any) => t.vec3(p.x.mul(c).add(p.z.mul(s)), p.y, p.z.mul(c).sub(p.x.mul(s)));
    const big = t.positionGeometry.mul(ib.xyz), n = t.normalGeometry.div(ib.xyz).normalize(); m.positionNode = turn(big).add(ia.xyz); m.normalNode = t.transformNormalToView(turn(n)).normalize();
    if (walls) {   // stone courses, a darker foot, and windows on tall walls
      const p = t.varying(big), nn = t.varying(n), sz = t.varying(ib.xyz), sd = t.varying(ib.w), side = t.float(1).sub(t.smoothstep(0.3, 0.6, nn.y.abs())), along = t.select(nn.x.abs().greaterThan(0.7), p.z, p.x), wide = t.select(nn.x.abs().greaterThan(0.7), sz.z, sz.x), d = t.positionWorld.sub(t.cameraPosition).length();
      const cols = t.floor(wide.div(3.1)).max(1), rows = t.floor(sz.y.div(3.3)).max(1), e = t.vec2(t.fract(along.div(wide).add(0.5).mul(cols)), t.fract(p.y.div(sz.y).mul(rows))), tall = t.step(4.5, sz.y).mul(t.step(5, wide)).mul(t.step(2.5, sz.x.min(sz.z))).mul(t.step(0.5, t.varying(ic.w))), hole = t.smoothstep(0.2, 0.24, e.x.sub(0.5).abs()).oneMinus().mul(t.smoothstep(0.27, 0.31, e.y.sub(0.52).abs()).oneMinus());
      const foot = t.smoothstep(0, 2.5, p.y).mul(0.2).add(0.8), course = t.step(0.93, t.fract(p.y.mul(1.6).add(sd))).mul(t.exp(d.mul(-0.02))).mul(0.12).oneMinus(); const pane = hole.mul(tall).mul(side).mul(0.82).mul(t.smoothstep(2200, 500, d)); const olden = t.mix(weathered(t.varying(ic.xyz).mul(t.mix(t.float(1), foot.mul(course), side)), nn.y), t.vec3(0.05, 0.065, 0.08), pane), F = fronts(t.varying(ic.w), t.varying(ic.xyz), p, sz, nn, sd, along, wide, side, d); m.colorNode = t.mix(olden, weathered(F.color, nn.y), F.on);
      const room = t.floor(t.vec2(along.div(wide).add(0.5).mul(cols), p.y.div(sz.y).mul(rows))), home = t.step(0.5, t.fract(t.sin(t.dot(room, t.vec2(12.9898, 78.233)).add(sd.mul(3.7))).mul(43758.5453))); m.emissiveNode = t.mix(t.vec3(1, 0.66, 0.3).mul(pane).mul(home).mul(look.dusk).mul(0.95), F.light.mul(look.dusk), F.on);   // some windows are lit after dark
    } else { const base = t.attribute('color', 'vec4'); m.colorNode = weathered(soft ? t.mix(base.xyz, base.xyz.mul(t.min(ic.xyz.mul(1.35), 1.1)), t.smoothstep(0.45, 0.7, base.x.min(base.y))) : t.mix(base.xyz, base.xyz.mul(ic.xyz), base.w), turn(n).y); } }
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true;
  }
  add(x: number, y: number, z: number, turn: number, sx: number, sy: number, sz: number, seed: number, r: number, g: number, b: number, k: number) {
    if (this.n >= this.max) return; const o = this.n++ * 4, A = this.a.array as Float32Array, B = this.b.array as Float32Array, D = this.c.array as Float32Array; A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = turn; B[o] = sx; B[o + 1] = sy; B[o + 2] = sz; B[o + 3] = seed; D[o] = r; D[o + 1] = g; D[o + 2] = b; D[o + 3] = k;
  }
  done() { for (const q of [this.a, this.b, this.c]) { q.clearUpdateRanges(); q.addUpdateRange(0, this.n * 4); q.needsUpdate = true; } this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; }
}
const box = () => { const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0); g.deleteAttribute('uv'); return g; };
const gable = () => new Shape().roof(1, 1, 1, 0, 0, 0, 0xffffff).build();
const spire = () => { const v = [[-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 0, -0.5], [-0.5, 0, -0.5]], g = new THREE.BufferGeometry(), p: number[] = []; for (let i = 0; i < 4; i++) p.push(...v[i], ...v[(i + 1) % 4], 0, 1, 0); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
/** the rowing boat came without a floor, so the lake showed through it: this lays the planks */
function decked(g: THREE.BufferGeometry) {
  const P = g.attributes.position, half = [[-3.4, 0.22], [-2.4, 0.72], [-1, 0.9], [1, 0.9], [2.4, 0.72], [3.4, 0.22]], n = P.count, m = half.length * 2, ix = [...(g.index?.array ?? Array.from({ length: n }, (_, i) => i))];
  const more = (k: string, one: (z: number, x: number, i: number) => number[]) => { const A = g.attributes[k], w = A.itemSize, o = new Float32Array((n + m) * w); for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) o[i * w + j] = A.getComponent(i, j); half.forEach(([z, x], i) => { o.set(one(z, -x, i), (n + i * 2) * w); o.set(one(z, x, i), (n + i * 2 + 1) * w); }); g.setAttribute(k, new THREE.BufferAttribute(o, w)); };
  more('position', (z, x) => [x, 0.2, z]); more('normal', () => [0, 1, 0]); more('color', (_z, _x, i) => i % 2 ? [0.2, 0.1, 0.045, 0] : [0.25, 0.13, 0.06, 0]);
  for (let i = 0; i < half.length - 1; i++) { const a = n + i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } g.setIndex(ix);
}
export type Form = { near: THREE.BufferGeometry; far: THREE.BufferGeometry | null };
export async function form(url: string): Promise<Form> {
  const res = await fetch(url); if (!res.ok) throw new Error('A shape did not load (' + res.status + ')'); let raw = new Uint8Array(await res.arrayBuffer());
  if (raw[0] === 0x1f && raw[1] === 0x8b) raw = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const v = new DataView(raw.buffer); let at = 0; const read = () => {
    const n = v.getUint32(at, true), m = v.getUint32(at + 4, true); at += 8; const g = new THREE.BufferGeometry(), pos = new Float32Array(raw.buffer, at, n * 3); at += n * 12; const nor = new Int8Array(raw.buffer, at, n * 4); at += n * 4; const src = raw.subarray(at, at + n * 4), col = new Float32Array(n * 4); at += n * 4; const ix = new Uint32Array(raw.buffer, at, m); at += m * 4;
    for (let i = 0; i < n * 4; i++) col[i] = (i & 3) === 3 ? src[i] / 255 : lin(src[i]); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const nf = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) nf[i * 3 + a] = nor[i * 4 + a] / 127; g.setAttribute('normal', new THREE.BufferAttribute(nf, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g;
  };
  const near = read(); if (url.includes('/boat.')) decked(near); return { near, far: at < raw.length ? read() : null };
}
export type TownLevel = { near: number; reach: number; far: number };   // near: metres to which things have full detail; reach: how many times its own size away a thing is still drawn; far: the same for plain walls and roofs, which cost little

export class Town {
  readonly group = new THREE.Group(); private S: Site; private o: TownLevel; private walls: [Copies, Copies][]; private forms: ([Copies, Copies] | null)[] = []; private socks: THREE.Object3D[] = []; private mx = 1e9; private mz = 1e9; private my = 1e9; private size: Float32Array; private blocks: { x: number; z: number; big: number; l: number[] }[];
  static async load(L: Land, base: string, o: TownLevel) { const forms = await Promise.all(L.site!.names.map(n => /^house\d$/.test(n) ? null : form(new URL('./models/' + n + '.bin.gz', base).href))); return new Town(L, forms, o); }
  constructor(L: Land, forms: (Form | null)[], o: TownLevel) {
    const S = this.S = L.site!; this.o = o; const count = [0, 0, 0]; for (let i = 0; i < S.boxes; i++) if (S.box.use[i] !== 1) count[this.sort(i)]++;
    this.walls = [box(), gable(), spire()].map((g, i) => this.pair(g, g, count[i] + 1, i === 0, 1)) as [Copies, Copies][];
    const each = S.names.map(() => 0); for (let i = 0; i < S.models; i++) each[S.model.name[i]]++; let H: THREE.BufferGeometry[] | null = null;
    this.forms = S.names.map((n, i) => { if (/^house\d$/.test(n)) { H ??= houses().map(g => this.unit(g)); const g = H[+n[5]]; return this.pair(g, g, each[i] + 1, false, 0, true); } const f = forms[i]!; return this.pair(f.near, f.far ?? f.near, each[i] + 1, false, 0); });
    this.size = new Float32Array(S.models); for (let i = 0; i < S.models; i++) { const n = S.names[S.model.name[i]], f = forms[S.model.name[i]], k = [S.model.sx[i], S.model.sy[i], S.model.sz[i]].map(v => v / 1000); if (/^house\d$/.test(n)) this.size[i] = Math.max(...k) / 2; else { f!.near.computeBoundingBox(); const b = f!.near.boundingBox!; this.size[i] = Math.max(Math.max(b.max.x, -b.min.x) * k[0], b.max.y * k[1] * 0.7, Math.max(b.max.z, -b.min.z) * k[2]); } }
    // boxes by 256 m squares, so a far part of a city is passed over in one step
    const squares = new Map<string, { x: number; z: number; big: number; l: number[] }>(); for (let i = 0; i < S.boxes; i++) { if (S.box.use[i] === 1) continue; const i0 = Math.floor(S.box.x[i] / 25600), j0 = Math.floor(S.box.z[i] / 25600), k = i0 + ',' + j0; let q = squares.get(k); if (!q) squares.set(k, q = { x: i0 * 256 + 128, z: j0 * 256 + 128, big: 0, l: [] }); q.l.push(i); q.big = Math.max(q.big, S.box.sx[i] / 100, S.box.sy[i] / 100, S.box.sz[i] / 100); } this.blocks = [...squares.values()];
    this.field(L);
  }
  private unit(g: THREE.BufferGeometry) { g.computeBoundingBox(); const b = g.boundingBox!, s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()); g.translate(-c.x, 0, -c.z).scale(1 / s.x, 1 / b.max.y, 1 / s.z); const col = g.attributes.color, q = new Float32Array(col.count * 4).fill(1); for (let i = 0; i < col.count; i++) for (let a = 0; a < 3; a++) q[i * 4 + a] = (col.array as Float32Array)[i * 3 + a]; g.setAttribute('color', new THREE.BufferAttribute(q, 4)); return g; }
  private pair(near: THREE.BufferGeometry, far: THREE.BufferGeometry, max: number, walls: boolean, _k: number, soft = false): [Copies, Copies] {
    const wall = walls || !near.attributes.color || (near.attributes.color as THREE.BufferAttribute).itemSize === 3, a = new Copies(near, max, wall, soft), b = new Copies(far, max, wall, soft); a.mesh.castShadow = true; this.group.add(a.mesh, b.mesh); return [a, b];
  }
  private sort(i: number) { const k = this.S.box.kind[i] / 20; return k > 0.5 && k < 1.5 ? 1 : k > 1.5 && k < 2.5 ? 2 : 0; }
  /** shows every shape once, empty, so its shader is ready before you fly */
  warm() { for (const p of [...this.walls, ...this.forms]) if (p) p[0].mesh.visible = p[1].mesh.visible = true; this.mx = 1e9; }
  /** picks what is worth drawing from here; only when you have moved a little */
  update(x: number, y: number, z: number, time: number) {
    this.socks.forEach((s, i) => { s.rotation.y = LAUNCH.a + Math.PI + Math.sin(time * 0.7 + i) * 0.2; }); if (Math.hypot(x - this.mx, z - this.mz, y - this.my) < 22) return; this.mx = x; this.mz = z; this.my = y;
    const S = this.S, B = S.box, M = S.model, { near, reach, far } = this.o, turn = Math.PI * 2 / 65535, made = S.town?.from ?? 1e9; for (const p of [...this.walls, ...this.forms]) if (p) p[0].n = p[1].n = 0;
    for (const q of this.blocks) { if (Math.hypot(Math.max(0, Math.abs(q.x - x) - 128), Math.max(0, Math.abs(q.z - z) - 128)) > q.big * far + 50) continue; for (const i of q.l) {
      const use = B.use[i]; const px = B.x[i] / 100, pz = B.z[i] / 100, py = B.y[i] / 100, d = Math.hypot(px - x, pz - z, py - y), sx = B.sx[i] / 50, sy = B.sy[i] / 50, sz = B.sz[i] / 50; if (d > Math.max(sx, sy, sz) * 0.5 * far + 50 || (use === 2 && d < near)) continue;
      const k = B.kind[i] / 20; this.walls[this.sort(i)][d - Math.max(sx, sz) * 0.5 < 95 ? 0 : 1].add(px, py, pz, B.turn[i] * turn, sx, sy, sz, i * 0.37 % 1, lin(B.r[i]), lin(B.g[i]), lin(B.b[i]), i >= made ? k < 0.18 ? FRONT[Math.round(k * 20)] : 0 : k < 0.1 && i % 10 > 2 && sy > 0.32 * Math.max(sx, sz) ? 1 : 0);
    } }
    for (let i = 0; i < S.models; i++) {
      const n = M.name[i], p = this.forms[n]!, px = M.x[i] / 100, pz = M.z[i] / 100, py = M.y[i] / 100, d = Math.hypot(px - x, pz - z, py - y), r = this.size[i], house = /^house\d$/.test(S.names[n]); if (d > r * reach + 50 || (house && d >= near)) continue;
      p[d < (house ? 95 : Math.max(45, Math.min(900, r * near / 7))) ? 0 : 1].add(px, py, pz, M.turn[i] * turn, M.sx[i] / 1000, M.sy[i] / 1000, M.sz[i] / 1000, 0, lin(M.r[i]), lin(M.g[i]), lin(M.b[i]), 1);
    }
    for (const p of [...this.walls, ...this.forms]) if (p) { p[0].done(); p[1].done(); }
  }
  private field(L: Land) {
    const put = (s: Shape, x: number, z: number, ry = 0, dy = 0, cast = true) => { const m = new THREE.Mesh(s.build(), paint()); m.position.set(x, L.height(x, z) + dy, z); m.rotation.y = ry; m.castShadow = cast; m.receiveShadow = true; this.group.add(m); return m; };
    const ring = new Shape(); for (const [r, w, hex] of [[1.2, 1.2, 0xd8452f], [6, 0.7, 0xffffff], [12, 0.7, 0xffffff], [20, 0.8, 0xf0b92f]] as const) ring.add(new THREE.RingGeometry(r - w, r, 40, 3).rotateX(-Math.PI / 2), hex);
    const g = ring.build(), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, L.height(FIELD.x + p.getX(i), FIELD.z + p.getZ(i)) - L.height(FIELD.x, FIELD.z) + 0.12); const m = new THREE.Mesh(g, paint()); m.position.set(FIELD.x, L.height(FIELD.x, FIELD.z), FIELD.z); m.receiveShadow = true; this.group.add(m);
    const sn = Math.sin(LAUNCH.a), cs = Math.cos(LAUNCH.a), at = (f: number, s: number): [number, number] => [FIELD.x + sn * f + cs * s, FIELD.z + cs * f - sn * s], tent = new Shape().roof(7, 1.8, 5, 0, 2.3, 0, 0xf4f0e6).box(7, 0.12, 5, 0, 2.2, 0, 0xd8572f).box(3, 0.7, 0.8, 0, 0, 0, 0x8a5f3c); for (const x of [-3.3, 3.3]) for (const z of [-2.3, 2.3]) tent.box(0.1, 2.3, 0.1, x, 0, z, 0x6e4a30); put(tent, ...at(-10, FIELD.r * 0.6), LAUNCH.a + 0.4);
    const sock = (x: number, z: number, h: number) => { put(new Shape().cyl(0.09, 0.06, h, 0, 0, 0, 0xe8e2d6, 6), x, z); const s = new Shape(); for (let i = 0; i < 5; i++) s.add(new THREE.CylinderGeometry(0.44 - i * 0.06, 0.5 - i * 0.06, 0.62, 10, 1, true).rotateX(-Math.PI / 2), i % 2 ? 0xffffff : 0xe2562c, new THREE.Matrix4().makeTranslation(0, 0, 0.4 + i * 0.6)); const o = new THREE.Mesh(s.build(), (() => { const q = paint(); q.side = THREE.DoubleSide; return q; })()); o.position.set(x, L.height(x, z) + h - 0.3, z); this.group.add(o); this.socks.push(o); };
    sock(...at(30, 46), 7); if (!LAUNCH.tow) { sock(LAUNCH.x + cs * 15, LAUNCH.z - sn * 15, 5); } else { const w = new Shape().box(2.6, 1.1, 1.6, 0, 0.5, 0, 0xe0a52c).cyl(0.7, 0.7, 1.1, 0, 0.8, 1.1, 0x54606a, 12).box(0.4, 0.8, 0.4, -1, 0, -0.6, 0x222222).box(0.4, 0.8, 0.4, 1, 0, -0.6, 0x222222); put(w, ...at(FIELD.r * 0.9, 12), LAUNCH.a); }
  }
}
