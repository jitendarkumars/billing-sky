// Draws birds: each kind has its own wings, neck, tail and colours, and one small shader flaps, banks and turns them all.
import * as THREE from 'three/webgpu';
import type { Bird, BirdId, Flock } from '../game/birds.ts';
import { look, Shape, t } from './look.ts';

type Plan = { c: [number, number, number, number]; chord: number; tip: number; sweep: number; tail: 'fan' | 'fork' | 'short'; neck: number; legs: number; head: number; up: number };   // colours: inner wing, wing tip, body, head
const PLAN: Record<BirdId, Plan> = {
  griffon: { c: [0xc9ad84, 0x3c3128, 0xd8c19a, 0xf1e6cf], chord: 0.42, tip: 0.26, sweep: 0.02, tail: 'fan', neck: 0.1, legs: 0, head: 0.075, up: 0.16 }, blackkite: { c: [0x6e513a, 0x33261c, 0x7a5a40, 0x8a6b4e], chord: 0.36, tip: 0.17, sweep: 0.1, tail: 'fork', neck: 0.1, legs: 0, head: 0.08, up: 0.05 },
  brahminy: { c: [0xb0562a, 0x2c1c16, 0xa44f28, 0xffffff], chord: 0.37, tip: 0.18, sweep: 0.05, tail: 'fan', neck: 0.12, legs: 0, head: 0.095, up: 0.08 }, seaeagle: { c: [0x7d868c, 0x2f3439, 0xffffff, 0xffffff], chord: 0.4, tip: 0.17, sweep: 0.04, tail: 'fan', neck: 0.16, legs: 0, head: 0.08, up: 0.24 },
  goose: { c: [0xb9bdbb, 0x4a4c4c, 0xcfd2ce, 0xffffff], chord: 0.27, tip: 0.09, sweep: 0.12, tail: 'short', neck: 0.42, legs: 0, head: 0.06, up: 0.05 }, crane: { c: [0xaab4bd, 0x3d444c, 0xb4bec6, 0x23272d], chord: 0.3, tip: 0.17, sweep: 0.02, tail: 'short', neck: 0.62, legs: 0.62, head: 0.05, up: 0.05 },
  falcon: { c: [0x59626e, 0x2f343c, 0x4c545f, 0x596470], chord: 0.32, tip: 0.07, sweep: 0.26, tail: 'fan', neck: 0.08, legs: 0, head: 0.1, up: 0.03 }, flamingo: { c: [0xf28b94, 0x1f1b1f, 0xffd9d6, 0xffe6e2], chord: 0.27, tip: 0.12, sweep: 0.04, tail: 'short', neck: 0.85, legs: 0.85, head: 0.055, up: 0.04 },
};
const tri = (s: Shape, p: number[], hex: number) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); s.add(g, hex); };
/** wings reach from -1 to 1, the beak points along +z */
export function birdShape(id: BirdId) {
  const q = PLAN[id], s = new Shape(), [inner, tip, body, head] = q.c, long = 0.2 + q.neck * 0.12;
  for (const m of [-1, 1]) {
    const f = [[0.03, 0, q.chord * 0.52], [0.52, q.up * 0.52, q.chord * 0.56 - q.sweep * 0.1], [0.8, q.up * 0.85, q.chord * 0.4 - q.sweep * 0.7], [1, q.up, q.chord * 0.18 - q.sweep * 1.25]], b = [[0.03, 0, -q.chord * 0.48], [0.52, q.up * 0.52, -q.chord * 0.42 - q.sweep * 0.2], [0.8, q.up * 0.85, q.chord * 0.4 - q.sweep * 0.7 - q.chord * 0.72], [1, q.up, q.chord * 0.18 - q.sweep * 1.25 - q.tip]];
    for (let i = 0; i < 3; i++) { const [a, c, d, e] = [f[i], f[i + 1], b[i], b[i + 1]].map(v => [v[0] * m, v[1], v[2]]); if (i === 0) { const h = (u: number[], v: number[]) => u.map((k, n) => k * 0.42 + v[n] * 0.58), u = h(a, d), v = h(c, e); tri(s, [...a, ...c, ...u, ...c, ...v, ...u], inner); tri(s, [...u, ...v, ...d, ...v, ...e, ...d], id === 'griffon' || id === 'flamingo' || id === 'seaeagle' ? tip : inner); } else tri(s, [...a, ...c, ...d, ...c, ...e, ...d], i === 2 || id === 'griffon' ? tip : inner); }
  }
  s.add(new THREE.IcosahedronGeometry(1, 1).scale(0.085, 0.075, long), body, new THREE.Matrix4().makeTranslation(0, -0.01, 0.02)); const nz = 0.02 + long * 0.8, hz = nz + q.neck;
  if (q.neck > 0.2) s.add(new THREE.CylinderGeometry(0.022, 0.032, q.neck, 5).rotateX(Math.PI / 2), id === 'crane' ? head : body, new THREE.Matrix4().makeTranslation(0, 0.01, nz + q.neck / 2)); s.ball(q.head, 0, 0.02, hz, head, 0.9); s.add(new THREE.ConeGeometry(q.head * 0.5, q.head * 1.7, 5).rotateX(Math.PI / 2 + 0.25), id === 'goose' ? 0xf0a02c : id === 'flamingo' ? 0x3a2a2c : id === 'falcon' ? 0xe8542f : 0x6c6455, new THREE.Matrix4().makeTranslation(0, 0.005, hz + q.head * 1.3));
  if (id === 'goose') for (const z of [0.0, -0.05]) s.box(0.1, 0.018, 0.02, 0, 0.055, hz + z, 0x1d1d1f); if (id === 'crane') s.box(0.03, 0.02, 0.12, 0, 0.03, hz - 0.08, 0xffffff);
  const z = -long * 0.75, T = q.tail === 'short' ? 0.13 : 0.34, tc = id === 'seaeagle' ? 0xf4f4f0 : id === 'brahminy' ? 0xc06a35 : id === 'griffon' ? 0x3c3128 : inner; if (q.tail === 'fork') { tri(s, [0, 0, z, -0.17, 0, z - T, 0, 0, z - T * 0.62], tc); tri(s, [0, 0, z, 0, 0, z - T * 0.62, 0.17, 0, z - T], tc); } else tri(s, [-0.04, 0, z, -0.15, 0, z - T, 0.15, 0, z - T, -0.04, 0, z, 0.15, 0, z - T, 0.04, 0, z], tc);
  if (q.legs) for (const x of [-0.025, 0.025]) s.box(0.018, 0.018, q.legs, x, -0.03, z - q.legs / 2, id === 'flamingo' ? 0xf28b94 : 0x2c2f33); if (id === 'falcon') s.ball(0.05, 0, -0.045, -0.12, 0xb4582c, 0.7); return s.build();
}
/** a little bigger than life, so you can tell them apart from beside them */
const BIG = (span: number) => span * 0.5 * (span > 2 ? 2 : span > 1.2 ? 2.7 : 3.6);
export class FlockView {
  readonly mesh: THREE.Mesh; readonly f: Flock; private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute; private geo: THREE.InstancedBufferGeometry; private flap: number[];
  constructor(f: Flock) {
    this.f = f; const n = f.birds.length, s = birdShape(f.s.id), g = this.geo = new THREE.InstancedBufferGeometry(); for (const k in s.attributes) g.setAttribute(k, s.attributes[k]); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); for (const q of [this.a, this.b]) q.setUsage(THREE.DynamicDrawUsage); g.setAttribute('ia', this.a); g.setAttribute('ib', this.b); g.instanceCount = n; this.flap = f.birds.map(() => 0);
    const m = new THREE.MeshLambertNodeMaterial(), ia = t.attribute('ia', 'vec4'), ib = t.attribute('ib', 'vec4'), p = t.positionGeometry, far = p.x.abs(), beat = t.sin(look.time.mul((f.s.beat || 1.7) * 6.283).add(ib.w).sub(far.mul(0.9))), y0 = p.y.add(far.mul(far.mul(0.35).add(0.65)).mul(beat).mul(ib.z)), cb = t.cos(ib.y), sb = t.sin(ib.y), ch = t.cos(ib.x), sh = t.sin(ib.x);
    const lean = (x: any, y: any, z: any) => { const X = x.mul(cb).add(y.mul(sb)), Y = y.mul(cb).sub(x.mul(sb)); return t.vec3(X.mul(ch).add(z.mul(sh)), Y, z.mul(ch).sub(X.mul(sh))); }; m.side = THREE.DoubleSide; m.positionNode = lean(p.x.mul(t.cos(beat.mul(ib.z).mul(0.6))), y0, p.z).mul(ia.w).add(ia.xyz); const N = t.normalGeometry; m.normalNode = t.transformNormalToView(lean(N.x, N.y, N.z)).normalize(); const c = t.attribute('color', 'vec3'); m.colorNode = c; m.emissiveNode = c.mul(0.16);
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false;
  }
  update(time: number, dt: number) {
    const a = this.a.array as Float32Array, b = this.b.array as Float32Array, f = this.f, size = BIG(f.s.span); f.birds.forEach((q: Bird, i) => { const o = i * 4, busy = f.shy > 0 ? 0.55 : f.s.beat ? f.phase === 'climb' && f.s.soar ? 0.05 : 0.4 : Math.max(0, Math.sin(time * 0.31 + i * 2.1) - 0.9) * 4; this.flap[i] += (busy - this.flap[i]) * Math.min(1, dt * 2.5); a[o] = q.x; a[o + 1] = q.y; a[o + 2] = q.z; a[o + 3] = size; b[o] = q.h; b[o + 1] = q.bank; b[o + 2] = this.flap[i]; b[o + 3] = q.a; }); this.a.needsUpdate = this.b.needsUpdate = true;
  }
  close() { this.mesh.removeFromParent(); this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
