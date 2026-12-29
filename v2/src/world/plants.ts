// Forest, grass and tea. Trees are worked out tile by tile as you travel; grass and tea bushes live entirely on the graphics card.
import * as THREE from 'three/webgpu';
import { FIELD, FOREST, Land, LAUNCH, makeRng, PEOPLE } from '../core/land.ts';
import { heightNode, landUv, look, Many, Shape, t, type LandTex, roadAt, roadNode, weathered } from './look.ts';

const TILE = 256;
const bend = (g: THREE.BufferGeometry, k: number, rnd: () => number) => { const p = g.attributes.position; const seen = new Map<string, number[]>(); for (let i = 0; i < p.count; i++) { const key = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); let d = seen.get(key); if (!d) seen.set(key, d = [rnd(), rnd(), rnd()].map(v => 1 + (v - 0.5) * k)); p.setXYZ(i, p.getX(i) * d[0], p.getY(i) * d[1], p.getZ(i) * d[2]); } g.computeVertexNormals(); return g; };
function deodar(detail: boolean) {   // the Himalayan cedar: level, drooping tiers
  const s = new Shape(), rnd = makeRng(3), tiers = detail ? 4 : 2; if (detail) s.cyl(0.34, 0.12, 5, 0, 0, 0, 0x5b4433, 5);
  for (let i = 0; i < tiers; i++) { const k = i / tiers, r = (detail ? 3.5 : 3.2) * (1 - k * 0.82), h = detail ? 4.4 : 8.6, y = 2 + k * 12.4; const g = new THREE.ConeGeometry(r, h, detail ? 7 : 5, 1, true).rotateY(i * 1.3); if (detail) bend(g, 0.24, rnd); s.add(g, i % 2 ? 0x35683c : 0x2c5a37, new THREE.Matrix4().makeTranslation(0, y + h / 2 - 0.6, 0), (_x, py) => 0.62 + 0.62 * Math.min(1, Math.max(0, (py - y) / h)) + k * 0.12); }
  return s.build();
}
function leafy(detail: boolean) {
  const s = new Shape(), rnd = makeRng(8); if (detail) s.cyl(0.4, 0.22, 3.4, 0, 0, 0, 0x6b5340, 5);
  for (const [x, y, z, r] of detail ? [[0, 5.4, 0, 2.9], [1.7, 4.4, 0.7, 2], [-1.5, 4.7, -0.9, 2.1], [0.2, 7.1, -0.4, 1.8]] : [[0, 4.8, 0, 3.4]]) s.add(bend(new THREE.IcosahedronGeometry(r, detail ? 1 : 0), 0.22, rnd), 0x5f8c3a, new THREE.Matrix4().makeTranslation(x, y, z), (_a, py) => 0.6 + 0.09 * py);
  return s.build();
}
function palm(detail: boolean) {
  const s = new Shape(); s.cyl(0.26, 0.16, 8.2, 0, 0, 0, 0x8a7560, detail ? 6 : 3); const n = detail ? 9 : 5;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283, g = new THREE.BufferGeometry(), v: number[] = [], P = (r: number, y: number, w: number) => [Math.cos(a) * r - Math.sin(a) * w, y, Math.sin(a) * r + Math.cos(a) * w], A = [P(0, 8.2, 0.12), P(0, 8.2, -0.12)], B = [P(1.9, 9 + (i % 3) * 0.25, 0.6), P(1.9, 9 + (i % 3) * 0.25, -0.6)], D = P(4, 7.1 + (i % 3) * 0.4, 0); v.push(...A[0], ...A[1], ...B[0], ...A[1], ...B[1], ...B[0], ...B[0], ...B[1], ...D); g.setAttribute('position', new THREE.Float32BufferAttribute([...v, ...[0, 6, 3, 15, 12, 9, 24, 21, 18].flatMap(k => v.slice(k, k + 3))], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(18).fill([0, 1, 0]).flat(), 3)); s.add(g, i % 2 ? 0x5f8f3a : 0x6f9c40); }
  if (detail) s.ball(0.42, 0.2, 8, 0.2, 0x7a5a2c).ball(0.36, -0.25, 7.95, 0, 0x6c8a34); return s.build();
}
const L_bloom = (L: Land) => L.site?.bloom ?? 0;
export type PlantLevel = { near: number; far: number; share: number; grass: number };

export class Plants {
  readonly group = new THREE.Group(); private L: Land; private o: PlantLevel; private tiles = new Map<string, Float32Array>(); private own = new Map<string, number[]>(); private kinds: { near: Many; far: Many }[]; private key = ''; private queue: [number, number][] = [];
  readonly grass: THREE.Mesh; readonly tea: THREE.Mesh;
  constructor(L: Land, tex: LandTex, o: PlantLevel) {
    this.L = L; this.o = o; const tint = (c: any, b: any) => c.mul(t.mix(t.vec3(0.8, 0.95, 0.9), t.vec3(1.12, 1.03, 0.78), b.y));
    const own = new Map<string, number[]>(); this.own = own; const S = L.site; if (S) for (let i = 0; i < S.trees; i++) { const x = S.tree.x[i] / 100, z = S.tree.z[i] / 100, key = Math.floor(x / TILE) + ',' + Math.floor(z / TILE), h = Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1; let l = own.get(key); if (!l) own.set(key, l = []); l.push(x, L.height(x, z) - 0.3, z, S.tree.size[i] / 60, S.tree.kind[i], h, h * 6.28, h * 0.9); }
    this.kinds = (S ? [deodar, leafy, palm] : [deodar, leafy]).map((f, i) => {
      const near = new Many(f(true), i && !L.site ? 900 : 3000, { fade: o.near, sway: 0.006, tint }), far = new Many(f(false), i && !L.site ? 6000 : i > 1 ? 4000 : 30000, { fade: o.far, from: o.near * 0.9, tint });
      near.mesh.castShadow = near.mesh.receiveShadow = true; this.group.add(near.mesh, far.mesh); return { near, far };
    });
    this.grass = this.tufts(tex, o.grass, 46, false); this.tea = this.tufts(tex, Math.round(o.grass * 0.7), 74, true); this.group.add(this.grass, this.tea);
  }
  /** a fixed carpet of plants that wraps round you as you move: each one finds its own ground in the shader */
  private tufts(tex: LandTex, n: number, reach: number, tea: boolean) {
    const s = new Shape(), rnd = makeRng(5);
    if (tea) s.add(bend(new THREE.IcosahedronGeometry(1, 1).scale(1.05, 0.62, 0.8), 0.2, rnd), 0x5f9a35, new THREE.Matrix4().makeTranslation(0, 0.4, 0), (_x, y) => 0.55 + 0.62 * y);
    else for (let i = 0; i < 5; i++) { const a = rnd() * 6.28, h = 0.2 + rnd() * 0.27, x = Math.cos(a) * 0.17, z = Math.sin(a) * 0.17, g = new THREE.BufferGeometry(), w = 0.035; g.setAttribute('position', new THREE.Float32BufferAttribute([x - Math.sin(a) * w, 0, z + Math.cos(a) * w, x + Math.sin(a) * w, 0, z - Math.cos(a) * w, x * 2.2, h, z * 2.2], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); s.add(g, 0x86a040, undefined, (_x, y) => 0.78 + y * 0.9); if (L_bloom(this.L) && i < 3) s.add(new THREE.CircleGeometry(0.062, 5).rotateX(-Math.PI / 2 + (i - 1) * 0.5), 0xffffff, new THREE.Matrix4().makeTranslation(x * 2.2, h, z * 2.2)); }
    const shape = s.build(), g = new THREE.InstancedBufferGeometry(); for (const k in shape.attributes) g.setAttribute(k, shape.attributes[k]);
    const side = Math.ceil(Math.sqrt(n)), at = new Float32Array(side * side * 4), w = reach * 2, stepX = tea ? 1.7 : w / side, stepZ = tea ? 2.4166 : w / side;
    for (let j = 0, q = 0; j < side; j++) for (let i = 0; i < side; i++) { at[q++] = tea ? i * stepX + rnd() * 0.25 : (i + rnd()) * stepX; at[q++] = tea ? j * stepZ : (j + rnd()) * stepZ; at[q++] = rnd(); at[q++] = rnd(); }
    g.setAttribute('ia', new THREE.InstancedBufferAttribute(at, 4)); g.instanceCount = side * side;
    const m = new THREE.MeshLambertNodeMaterial({ side: tea ? THREE.FrontSide : THREE.DoubleSide }), ia = t.attribute('ia', 'vec4'), span = t.vec2(stepX * side, stepZ * side), half = span.mul(0.5);
    const c = look.me.xz, p = t.fract(ia.xy.sub(c).add(half).div(span)).mul(span).sub(half).add(c).toVar(), y = heightNode(tex, p), d = p.sub(c).length(), uv = landUv(p), G = t.texture(tex.ground, uv, 0), U = t.texture(tex.use, uv, 0), r = Math.min(stepX, stepZ) * side / 2;
    const grow = tea ? t.smoothstep(0.45, 0.75, U.x) : t.float(1).sub(U.x).mul(t.float(1).sub(G.w.mul(0.75))).mul(t.float(1).sub(U.y.mul(1.1))).mul(t.float(1).sub(t.smoothstep(this.L.site?.bloom ? 4100 : 3100, this.L.site?.bloom ? 4300 : 3500, y))).mul(t.float(1).sub(t.smoothstep(0.1, 0.35, U.w))).mul(tex.tint && this.L.site?.bloom !== 1 ? t.smoothstep(-0.01, 0.05, t.texture(tex.tint, uv, 0).y.sub(t.texture(tex.tint, uv, 0).x)).mul(0.75).add(0.25) : 1).clamp(0, 1);
    const size = grow.mul(t.smoothstep(5, 7.5, roadNode(p, 0))).mul(t.float(1).sub(t.smoothstep(r * 0.7, r * 0.97, d))).mul(ia.z.mul(0.55).add(0.75)).mul(t.float(1).sub(t.smoothstep(tea ? 90 : 45, tea ? 150 : 75, look.me.y.sub(y))));
    const a = ia.w.mul(tea ? 0.5 : 6.283), pg = t.positionGeometry, rot = t.vec3(pg.x.mul(t.cos(a)).add(pg.z.mul(t.sin(a))), pg.y, pg.z.mul(t.cos(a)).sub(pg.x.mul(t.sin(a))));
    let bare: any = t.float(1); if (!tea) for (const f of look.floors) { const v = p.sub(t.vec2((f.at as any).x, (f.at as any).y)), s = (f.way as any).x, c2 = (f.way as any).y, al = v.x.mul(s).add(v.y.mul(c2)).abs(), ac = v.x.mul(c2).sub(v.y.mul(s)).abs(); bare = bare.mul(t.max(t.step((f.at as any).z, al), t.step((f.at as any).w, ac))); }
    const blow = t.sin(look.time.mul(2.1).add(p.x.mul(0.35)).add(p.y.mul(0.2))).mul(tea ? 0 : 0.16).mul(pg.y);
    m.positionNode = rot.mul(size.mul(bare).mul(look.white.mul(tea ? 0 : -0.72).add(1))).add(t.vec3(p.x.add(blow), y, p.y)); m.normalNode = t.transformNormalToView(tea ? t.normalGeometry : t.vec3(G.x.mul(2).sub(1), 1, G.y.mul(2).sub(1)).normalize());
    let col: any = t.attribute('color', 'vec3'); if (tex.tint && !tea) col = t.mix(col, t.varying(t.texture(tex.tint, uv, 0).xyz.pow(2.2)).mul(1.5), 0.6); const bloom = L_bloom(this.L);
    // wild flowers: some tufts carry a coloured head, in patches
    if (bloom && !tea) { const kind = t.fract(ia.w.mul(17.3)), patch = t.texture(tex.grain, p.div(61), 0).x, hue = t.mix(t.mix(t.vec3(0.95, 0.3, 0.58), t.vec3(0.98, 0.72, 0.08), t.step(0.36, kind)), t.mix(t.vec3(0.42, 0.28, 0.88), t.vec3(0.97, 0.96, 0.93), t.step(0.82, kind)), t.step(0.6, kind)); const head = t.step(0.7, t.attribute('color', 'vec3').z); col = t.mix(col, t.vec3(0.3, 0.42, 0.08), head); col = t.mix(col, hue, t.varying(t.step(1 - bloom * 0.95, t.fract(ia.z.mul(31.7).add(patch.mul(0.4))))).mul(head)); }
    const season = t.mix(t.vec3(1.16, 1, 0.76), t.vec3(0.74, 1, 0.66), look.green.mul(0.5).add(0.5)), tuft = col.mul(t.mix(t.vec3(0.8, 0.98, 0.7), t.vec3(1.25, 1.1, 0.8), ia.w)).mul(t.mix(t.vec3(1), season, look.green.abs())); m.colorNode = tea ? weathered(col.mul(ia.z.mul(0.3).add(0.85)), t.normalGeometry.y) : t.mix(tuft, t.vec3(0.86, 0.9, 0.96), t.smoothstep(0.1, 0.7, t.positionGeometry.y).mul(look.white).mul(0.75));
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; return mesh;
  }
  /** the game grounds, kept free of trees */
  clear: { x: number; z: number; r: number }[] = [];
  private grounds: { x: number; z: number; r: number }[] | null = null;
  /** keeps more ground free of trees for a while; null puts the trees back */
  keep(l: { x: number; z: number; r: number }[] | null) { this.grounds ??= this.clear; this.clear = l ? this.grounds.concat(l) : this.grounds; this.tiles.clear(); this.key = ''; }
  private tile(i: number, j: number) {
    const key = i + ',' + j; let T = this.tiles.get(key); if (T) return T;
    const rnd = makeRng(Math.imul(i, 7349) ^ Math.imul(j, 91193)), out: number[] = [], S = 11.6, n = Math.floor(TILE / S), L = this.L;
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
      const x = i * TILE + (a + rnd()) * S, z = j * TILE + (b + rnd()) * S, r0 = rnd(), r1 = rnd(), r2 = rnd(), y = L.height(x, z), f = L.mask(FOREST, x, z), house = L.mask(PEOPLE, x, z); if (this.clear.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 4)) continue;
      if (L.site) {
        const S = L.site, away = Math.hypot(x - FIELD.x, z - FIELD.z) > FIELD.r + 14 && Math.hypot(x - LAUNCH.x, z - LAUNCH.z) > (LAUNCH.tow ? 60 : 78), lone = S.dry || house > 0.02 || L.mask(2, x, z) > 0.1 ? 0 : 0.012; if (!away || r0 > Math.max(f * 0.9, lone) || L.wet(x, z) || roadAt(x, z) < 9 || S.town?.gone(x, z)) continue;
        const kind = S.lat > 26 && y > 1500 ? (r1 < (y < 1900 ? 0.35 : 0.06) ? 1 : 0) : S.low < 40 && S.lat < 24 && y < 90 && r1 < (S.palms ?? 0.35) ? 2 : 1; out.push(x, y - 0.3, z, (0.68 + r2 * 0.7) * (y > 2900 ? 0.72 : 1), kind, r2, rnd() * 6.28, rnd()); continue;
      }
      const lone = z > 3000 && house < 0.12 ? 0.018 : house > 0.1 && house < 0.46 && Math.hypot(x - LAUNCH.x, z - LAUNCH.z) > 900 ? 0.05 : 0;
      if (r0 > Math.max(f * 0.93, lone) || Math.hypot(x - 200, z - 4700) < 300 || Math.hypot(x, z) < 95 || (z > 3400 && roadAt(x, z) < 9)) continue;
      const broad = r1 < (y < 1650 ? 0.75 : y < 2200 ? 0.25 : 0.03) ? 1 : 0, size = (0.72 + r2 * 0.75) * (y > 2900 ? 0.72 : 1);
      out.push(x, y - 0.3, z, size, broad, r2, rnd() * 6.28, rnd());
    }
    const mine = this.own.get(key); if (mine) for (let k = 0; k < mine.length; k += 8) if (!this.clear.some(c => Math.hypot(c.x - mine[k], c.z - mine[k + 2]) < c.r)) for (let q = 0; q < 8; q++) out.push(mine[k + q]);
    if (this.tiles.size > 1600) this.tiles.clear(); this.tiles.set(key, T = new Float32Array(out)); return T;
  }
  update(x: number, z: number, all = false) {
    const i0 = Math.floor(x / TILE), j0 = Math.floor(z / TILE), fx = Math.floor(x / 64), fz = Math.floor(z / 64), key = fx + ',' + fz, R = Math.ceil(this.o.far / TILE);
    // get the tiles ahead ready a few at a time, so no single frame pays for a whole new row of forest
    if (key !== this.key || !this.queue.length) { this.queue.length = 0; for (let b = -R - 1; b <= R + 1; b++) for (let a = -R - 1; a <= R + 1; a++) if (!this.tiles.has((i0 + a) + ',' + (j0 + b))) this.queue.push([i0 + a, j0 + b]); }
    for (let n = all ? 1e9 : 5; n > 0 && this.queue.length; n--) { const q = this.queue.pop()!; this.tile(q[0], q[1]); }
    if (key === this.key) return; this.key = key; for (const k of this.kinds) { k.near.clear(); k.far.clear(); }
    const nr = this.o.near + 60, fr = this.o.far + 60;
    for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) {
      const T = this.tiles.get((i0 + a) + ',' + (j0 + b)); if (!T) { this.key = ''; continue; }
      const cx = (i0 + a + 0.5) * TILE - x, cz = (j0 + b + 0.5) * TILE - z, d = Math.hypot(cx, cz); if (d > fr + 182) continue; const close = d < nr + 182;
      for (let q = 0; q < T.length; q += 8) {
        const e = Math.hypot(T[q] - x, T[q + 2] - z), k = this.kinds[T[q + 4]]; if (e > fr) continue;
        if (close && e < nr) k.near.add(T[q], T[q + 1], T[q + 2], T[q + 3], T[q + 6], T[q + 5], 0, T[q + 6]);
        if (e > this.o.near * 0.85 - 60 && T[q + 7] < this.o.share) k.far.add(T[q], T[q + 1], T[q + 2], T[q + 3] * 1.36, T[q + 6], T[q + 5]);
      }
    }
    for (const k of this.kinds) { k.near.done(); k.far.done(); }
  }
}
