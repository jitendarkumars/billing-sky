// The pilot, the wing, other pilots, marigolds and the warm dust that shows rising air.
import * as THREE from 'three/webgpu';
import { makeRng } from '../core/land.ts';
import type { Air, Thermal } from '../game/air.ts';
import type { Pilot } from '../game/flight.ts';
import type { Flower } from '../game/quest.ts';
import type { Pose, Rite } from '../game/rites.ts';
import { dressHero, type Dressed, type Hero, type Who } from './hero.ts';
import { look, Many, paint, Shape, t } from './look.ts';

const CELLS = 34, R = 5.7;
function wingPoint(u: number, v: number, top: boolean, out: THREE.Vector3) {   // u: tip to tip, -1..1; v: front to back, 0..1
  const a = u * 1.04, chord = 2.75 * Math.sqrt(Math.max(0.06, 1 - 0.9 * u * u)), puff = Math.abs(Math.sin((u * 0.5 + 0.5) * CELLS * Math.PI));
  const thick = chord * (top ? 0.62 * Math.sqrt(v) * (1 - v) * (1.2 - 0.4 * v) + 0.02 : -0.13 * Math.sqrt(v) * (1 - v)) * (0.86 + 0.14 * puff), r = R + thick;
  return out.set(Math.sin(a) * r, Math.cos(a) * r - R + 7.1, (0.36 - v) * chord - Math.pow(Math.abs(u), 2.4) * 0.55);
}
export function wingShape(colors: readonly [number, number, number], fine = true) {
  const nu = fine ? CELLS * 2 : 18, nv = fine ? 9 : 4, C = colors.map(c => new THREE.Color(c)), pos: number[] = [], col: number[] = [], uv: number[] = [], ix: number[] = [], p = new THREE.Vector3();
  for (const top of [true, false]) { const base = pos.length / 3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu * 2 - 1, v = Math.pow(j / nv, 1.5); wingPoint(u, v, top, p); pos.push(p.x, p.y, p.z); uv.push(i / nu, 1 - v);
      const w = Math.abs(u), edge = v < 0.09, chev = w * 1.15 + v * 0.45, k = edge ? 2 : chev > 1.12 ? 2 : chev > 0.92 ? 1 : chev > 0.42 && chev < 0.55 ? 1 : 0, c = C[k], s = top ? 1 : 0.72; col.push(c.r * s, c.g * s, c.b * s); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = base + i * (nv + 1) + j, b = a + nv + 1; if (top) ix.push(a, a + 1, b, b, a + 1, b + 1); else ix.push(a, b, a + 1, b, b + 1, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); if (fine) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export function lineShape(fine = true) {
  const v: number[] = [], p = new THREE.Vector3(); for (const s of [-1, 1]) for (let i = 0; i < (fine ? 6 : 3); i++) for (const row of fine ? [0.08, 0.36, 0.68, 0.98] : [0.1, 0.8]) { wingPoint(s * (0.1 + i * (fine ? 0.17 : 0.38)), row, false, p); v.push(p.x, p.y, p.z, s * 0.26, 1.35, 0.05 - row * 0.12); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g;
}
const JACKET = 0xd9482b, TROUSER = 0x27364d, SKIN = 0xb77b56, BOOT = 0x2b2522, POD = 0x222c3a;

// Poses for visits: hips up, hips tilt, back, head, thigh, shin, knees apart, then right hand x y z (from the chest) and left hand x y z
const both = (x: number, y: number, z: number) => [x, y, z, -x, y, z];
const POSES: Record<Pose, (k?: number, time?: number) => number[]> = {
  stand: () => [0.92, 0, 0, 0, 0, 0, 0, ...both(0.3, -0.05, 0.06)], namaste: () => [0.92, 0, 0.06, 0.16, 0, 0, 0, ...both(0.045, 0.4, 0.25)], bow: k => [0.92, 0, k! > 0.12 && k! < 0.8 ? 0.62 : 0.08, 0.25, 0, 0, 0, ...both(0.045, 0.42, 0.25)],
  matha: k => k! < 0.16 || k! > 0.9 ? POSES.namaste() : k! < 0.34 || k! > 0.76 ? [0.3, 0, 0.12, 0.2, -1.2, 2.55, 0.1, ...both(0.045, 0.4, 0.25)] : [0.3, 0, 1.62, 0.12, -1.2, 2.55, 0.1, ...both(0.2, 0.74, 0.27)],
  sit: () => [0.17, 0, 0.03, 0.12, -1.42, 2.25, 0.72, ...both(0.2, 0.04, 0.36)], shoes: (k, time) => [0.62, 0, 0.75, 0.2, -1.0, 1.7, 0.1, ...both(0.13, 0.12 + Math.sin(time! * 7) * 0.03, 0.46)],
  offer: k => { const r = Math.sin(Math.min(1, k! * 1.15) * Math.PI); return [0.92, 0, 0.1 + r * 0.28, 0.2, 0, 0, 0, ...both(0.08, 0.3 + r * 0.04, 0.3 + r * 0.2)]; }, cup: () => [0.92, 0, 0.12, 0.3, 0, 0, 0, ...both(0.05, 0.3, 0.32)],
  bell: (k, time) => [0.92, 0, -0.04, -0.35, 0, 0, 0, 0.1, 1.02 + (k! > 0.3 && k! < 0.75 ? Math.sin(time! * 13) * 0.04 : 0), 0.24, -0.28, -0.04, 0.06], brow: (_k, time) => [0.92, 0, 0, 0.05, 0, 0, 0, ...both(0.12, 0.84 + Math.sin(time! * 6) * 0.03, 0.12)],
  clap: () => [0.92, 0, 0.03, 0.02, 0, 0, 0, ...both(0.05, 0.38, 0.32)], dua: () => [0.92, 0, 0.08, 0.28, 0, 0, 0, ...both(0.1, 0.4, 0.28)], haul: () => [0.86, 0, -0.16, 0, 0.12, 0.2, 0.06, 0.06, 0.24, 0.42, -0.06, 0.2, 0.5], carry: () => [0.92, 0, 0, 0, 0, 0, 0, ...both(0.12, 0.98, 0.05)], quiet: () => [0.92, 0, 0.05, 0.24, 0, 0, 0, ...both(0.05, 0.02, 0.22)],
};
const Dn = new THREE.Vector3(0, -1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v4 = new THREE.Vector3(), v5 = new THREE.Vector3(), v6 = new THREE.Vector3(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
/** fingers, then palm; x is outward */
const PALMS: Record<string, number[]> = { namaste: [0.05, 1, 0.22, -1, 0, 0], clap: [-0.1, 0.55, 0.85, -1, 0, 0], dua: [-0.2, 0.7, 0.6, -0.1, 0.55, -0.8], offer: [-0.35, 0.1, 1, 0, 1, -0.1], cup: [-0.5, 0.15, 0.85, 0, 1, 0] };
export type Body = Pick<Pilot, 'x' | 'y' | 'z' | 'heading' | 'speed' | 'mode' | 'bank' | 'brake' | 'bar' | 'wing' | 'stride'> & { up?: number; swim?: number; ears?: number; pull?: number; real?: boolean; fold?: number; side?: number };
export class PilotView {
  hands = -1; sit = 0; low = false; stand = 0; crouch = 0; kick = 0; pedal = -1; private stood = false; private beat = 0;   // low: a boat's seat, legs stretched out in front; hands: arms held out for a bat or handlebars, 0 down to 1 straight up, -1 as usual; sit: 1 in a seat
  readonly group = new THREE.Group(); private body = new THREE.Group(); private wing = new THREE.Group(); private cloth: THREE.Mesh; private lines: THREE.LineSegments; private pod: THREE.Mesh;
  private hips = new THREE.Group(); private chest = new THREE.Group(); private legs: { a: THREE.Group; b: THREE.Group }[] = []; private arms: { a: THREE.Group; b: THREE.Group }[] = []; private pose = 0; private pitch = 0; private open = 0;
  private head = new THREE.Group(); private helmet: THREE.Mesh; private hair: THREE.Mesh; private veil: THREE.Mesh; private pack: THREE.Mesh; private belt: THREE.Mesh; private tilak: THREE.Mesh; private ash: THREE.Mesh; private shoes: THREE.Object3D[] = []; private feet: THREE.Object3D[] = []; private now = POSES.stand().slice(); private hero: Dressed | null = null;
  private fit = { hip: 0.92, x: 0.25, y: 0.5, a: 0.28, b: 0.29, k: 1 };   // how high the hips stand, where the shoulders are, the two parts of the arm, and its length against the plain pilot's
  constructor(colors: readonly [number, number, number], jacket = JACKET) {
    const mat = paint(), cap = (r: number, l: number, hex: number, y = 0) => new Shape().add(new THREE.CapsuleGeometry(r, l, 4, 10), hex, new THREE.Matrix4().makeTranslation(0, y, 0)), mesh = (s: Shape) => { const m = new THREE.Mesh(s.build(), mat); m.castShadow = true; return m; }, foot = (hex: number, r: number) => mesh(new Shape().add(new THREE.CapsuleGeometry(r, 0.15, 4, 8).rotateX(1.57), hex, new THREE.Matrix4().makeTranslation(0, r - 0.488, 0.06))); mat.emissiveNode = t.attribute('color', 'vec3').mul(look.lamp);
    this.belt = mesh(new Shape().box(0.4, 0.09, 0.3, 0, 0.06, 0, POD)); this.group.rotation.order = 'YXZ'; this.hips.position.y = 0.92; this.chest.position.y = 0.08; this.body.add(this.hips); this.hips.add(this.chest);
    this.hips.add(mesh(cap(0.17, 0.08, TROUSER)), this.belt);
    this.chest.add(mesh(new Shape().add(new THREE.CapsuleGeometry(0.2, 0.3, 4, 12).scale(1.08, 1, 0.78), jacket, new THREE.Matrix4().makeTranslation(0, 0.3, 0)).cyl(0.07, 0.07, 0.12, 0, 0.56, 0, SKIN)));
    this.pack = mesh(new Shape().box(0.07, 0.56, 0.34, -0.13, 0.06, 0, POD).box(0.07, 0.56, 0.34, 0.13, 0.06, 0, POD).box(0.33, 0.06, 0.35, 0, 0.27, 0, POD).add(new THREE.BoxGeometry(0.36, 0.5, 0.2), 0x2f6f63, new THREE.Matrix4().makeTranslation(0, 0.32, -0.24))); this.chest.add(this.pack, this.head);
    // the head turns by itself; a helmet for flying, hair and a cloth for visits
    const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z); this.head.position.y = 0.62;
    this.head.add(mesh(new Shape().ball(0.145, 0, 0.16, 0.02, SKIN, 1.12)));
    this.helmet = mesh(new Shape().add(new THREE.SphereGeometry(0.19, 18, 10, 0, 6.3, 0, 1.75), 0xf6f1e6, at(0, 0.18, -0.01)).add(new THREE.TorusGeometry(0.186, 0.02, 6, 20).rotateX(1.57), jacket, at(0, 0.17, -0.01)).box(0.24, 0.075, 0.06, 0, 0.13, 0.14, 0x20262c));
    this.hair = mesh(new Shape().add(new THREE.SphereGeometry(0.163, 16, 9, 0, 6.3, 0, 1.6), 0x1d1512, new THREE.Matrix4().makeRotationX(-0.42).setPosition(0, 0.185, 0)).ball(0.017, -0.052, 0.175, 0.152, 0x15100e).ball(0.017, 0.052, 0.175, 0.152, 0x15100e).box(0.05, 0.01, 0.012, -0.052, 0.208, 0.152, 0x1d1512).box(0.05, 0.01, 0.012, 0.052, 0.208, 0.152, 0x1d1512).box(0.032, 0.04, 0.045, 0, 0.12, 0.15, SKIN));
    this.veil = mesh(new Shape().add(new THREE.SphereGeometry(0.178, 16, 9, 0, 6.3, 0, 1.55), 0xf0882a, new THREE.Matrix4().makeRotationX(-0.34).setPosition(0, 0.18, 0)).add(new THREE.CylinderGeometry(0.1, 0.13, 0.16, 10).scale(1, 1, 0.45), 0xf0882a, at(0, 0.04, -0.14)));
    this.tilak = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.03, 3, 8), new THREE.MeshLambertNodeMaterial()); this.tilak.position.set(0, 0.232, 0.15); this.ash = mesh(new Shape().box(0.09, 0.009, 0.012, 0, 0.215, 0.148, 0xece6da).box(0.09, 0.009, 0.012, 0, 0.232, 0.146, 0xece6da).box(0.09, 0.009, 0.012, 0, 0.249, 0.141, 0xece6da)); this.head.add(this.helmet, this.hair, this.veil, this.tilak, this.ash); this.dress(null);
    for (const s of [-1, 1]) {
      const a = new THREE.Group(), b = new THREE.Group(); a.position.set(s * 0.1, -0.02, 0); b.position.y = -0.42; a.add(mesh(cap(0.088, 0.3, TROUSER, -0.2)), b); b.add(mesh(cap(0.07, 0.3, TROUSER, -0.18)), foot(BOOT, 0.068), foot(SKIN, 0.052)); this.shoes.push(b.children[1]); this.feet.push(b.children[2]); this.hips.add(a); this.legs.push({ a, b });
      const c = new THREE.Group(), d = new THREE.Group(); c.position.set(s * 0.25, 0.5, 0); d.position.y = -0.28; c.add(mesh(cap(0.066, 0.2, jacket, -0.13)), d); d.add(mesh(cap(0.055, 0.2, jacket, -0.12).ball(0.056, 0, -0.29, 0, SKIN))); this.chest.add(c); this.arms.push({ a: c, b: d });
    }
    this.pod = mesh(new Shape().add(new THREE.CapsuleGeometry(0.27, 0.85, 6, 14).scale(1, 1, 0.92).rotateX(1.42), POD, new THREE.Matrix4().makeTranslation(0, 0.86, 0.36)).add(new THREE.CapsuleGeometry(0.275, 0.2, 6, 14).scale(1, 1, 0.92).rotateX(1.42), jacket, new THREE.Matrix4().makeTranslation(0, 0.84, 0.44))); this.body.add(this.pod);
    const wm = paint(); wm.side = THREE.DoubleSide; this.cloth = new THREE.Mesh(wingShape(colors), wm); this.cloth.castShadow = true; this.lines = new THREE.LineSegments(lineShape(), new THREE.LineBasicNodeMaterial({ color: 0x3a3f46, transparent: true, opacity: 0.55 }));
    this.wing.add(this.cloth, this.lines); this.group.add(this.body, this.wing); this.jacket = jacket;
  }
  /** the main character in place of the plain pilot: the same joints, moved to where this body has them */
  wear(h: Hero) {
    const J = h.joints, E = h.ends, len = (i: number) => Math.hypot(...J[i].map((q, k) => q - E[i][k]));
    if (this.hero) this.hero.drop(); else { const keep = new Set<THREE.Object3D>([this.pack, this.belt, this.veil, this.tilak, this.ash, ...this.feet, this.pod, this.cloth]), plain: THREE.Object3D[] = []; this.body.traverse(o => { if ((o as THREE.Mesh).isMesh && !keep.has(o)) plain.push(o); }); for (const o of plain) o.removeFromParent(); }
    this.fit = { hip: J[0][1], x: Math.abs(J[7][0]), y: J[7][1] - J[1][1], a: len(7), b: len(8), k: (len(7) + len(8)) / 0.57 }; this.chest.position.y = J[1][1] - J[0][1]; this.head.position.y = J[2][1] - J[1][1];
    this.legs.forEach((l, i) => { const s = i ? 1 : -1, a = 3 + i * 2; l.a.position.set(s * Math.abs(J[a][0]), J[a][1] - J[0][1], 0); l.b.position.set(0, -len(a), 0); }); this.arms.forEach((l, i) => { l.a.position.set((i ? 1 : -1) * this.fit.x, this.fit.y, J[7][2] - J[1][2]); l.b.position.y = -this.fit.a; });
    this.who = h.who; this.real = !!h.skull;
    if (h.skull && h.tilak) {   // a grown-up brings an own harness; the veil and marks are placed from this body's own measures
      const H = J[2], T = h.tilak; this.tilak.scale.set(0.5, 0.62, 0.3); this.tilak.rotation.x = -0.2; this.tilak.position.set(0, T[1] - H[1], T[2] - H[2] + 0.0005); this.ash.scale.set(0.62, 0.62, 0.62); this.ash.position.set(0, T[1] - H[1] - 0.144, T[2] - H[2] - 0.088);
      this.wrists.forEach((w, i) => { w.position.y = -this.fit.b; w.quaternion.identity(); this.arms[i].b.add(w); });
    } else { this.pack.scale.set(0.78, 0.58, 0.78); this.pack.position.set(0, 0.015, 0.0); this.belt.scale.set(0.8, 0.6, 0.86); this.belt.position.set(0, 0, 0); this.tilak.scale.set(1, 1, 1); this.tilak.rotation.x = 0; this.veil.scale.set(1.42, 1.36, 1.4); this.veil.position.set(0, 0.09, 0); this.tilak.position.set(0, 0.272, 0.2); this.ash.scale.setScalar(1.1); this.ash.position.set(0, 0.03, 0.045); }
    for (const f of this.feet) { const m = (f as THREE.Mesh).geometry.attributes.color, c = new THREE.Color(0xa4643a); for (let i = 0; i < m.count; i++) m.setXYZ(i, c.r, c.g, c.b); f.scale.set(1.1, 1, 1.05); f.position.y = 0.488 - (this.fit.hip + this.legs[0].a.position.y - len(3)); }
    this.hero = dressHero(h, [this.hips, this.chest, this.head, this.legs[0].a, this.legs[0].b, this.legs[1].a, this.legs[1].b, this.arms[0].a, this.arms[0].b, this.arms[1].a, this.arms[1].b, ...this.real ? this.wrists : []]); this.group.add(...this.hero.all); this.dress(null);
  }
  who: Who | null = null; private real = false; private small = false; private seen = false; private wrists = [new THREE.Group(), new THREE.Group()];
  /** how tall the character is on the screen, in dots: a lighter shape will do when small */
  far(dots: number) { const s = dots < (this.small ? 150 : 125); if (s !== this.small) { this.small = s; if (!this.seen) this.hero?.wear(false, false, false, s); } }
  paintWing(colors: readonly [number, number, number], art: THREE.Texture | null = null) { this.cloth.geometry.dispose(); this.cloth.geometry = wingShape(art ? [0xffffff, 0xffffff, 0xffffff] : colors); const m = this.cloth.material as THREE.MeshLambertNodeMaterial; if (m.map !== art) { const was = m.map; m.map = art; m.needsUpdate = true; was?.dispose(); } }
  private jacket = 0;
  /** another jacket: the points that had the old colour get the new one */
  tint(hex: number) { if (hex === this.jacket) return; const a = new THREE.Color(this.jacket), b = new THREE.Color(hex), same = (p: number, q: number) => Math.abs(p - q) < 0.002; this.jacket = hex; this.group.traverse(o => { const c = o === this.cloth ? null : (o as THREE.Mesh).geometry?.attributes.color; if (!c) return; for (let i = 0; i < c.count; i++) if (same(c.getX(i), a.r) && same(c.getY(i), a.g) && same(c.getZ(i), a.b)) c.setXYZ(i, b.r, b.g, b.b); c.needsUpdate = true; }); }
  /** clothes for a visit: helmet and pack off, shoes off when the place asks for it, the head covered where it is the custom */
  dress(r: { bare: boolean; veiled: boolean; mark: string } | null) {
    const v = !!r; this.helmet.visible = !v; this.pack.visible = this.belt.visible = !v && !this.real; this.hair.visible = v; this.veil.visible = !!r?.veiled; for (const m of this.shoes) m.visible = !r?.bare; for (const m of this.feet) m.visible = !!r?.bare && !this.real; this.veil.visible &&= !this.real; this.seen = !!r; this.hero?.wear(!!r, !!r?.bare, !!r?.veiled, this.small); this.ash.visible = r?.mark === 'ash'; const c = r ? { sandal: 0xe3b04a, red: 0xc4161c, orange: 0xf0641e }[r.mark] : 0; this.tilak.visible = !!c; if (c) (this.tilak.material as any).color.set(c);
    if (!v) for (const w of this.wrists) w.quaternion.identity(); if (!v) for (const l of this.arms) { l.a.rotation.set(0, 0, 0); l.b.rotation.set(0, 0, 0); this.head.rotation.x = 0; }
  }
  /** on a visit the pose is set by what you are doing there */
  place(x: number, y: number, z: number, h: number, speed: number, walked: number, r: Rite, dt: number, time: number) {
    const g = this.group, k = r.act.secs ? Math.min(1, r.t / r.act.secs) : 0, one = (r.act.times ?? 1) > 1 ? k * r.act.times! % 1 : k, w = POSES[r.pose](one, time), e = 1 - Math.exp(-dt * (r.pose === 'matha' || r.pose === 'sit' ? 5 : 8)); this.dress(r); g.position.set(x, y, z); g.rotation.set(0, h, 0); this.hips.position.z = 0; this.body.rotation.set(0, 0, 0); this.wing.visible = this.pod.visible = false; this.open = this.pose = 0;
    if (r.pose === 'clap') { const c = Math.max(0, 1 - (r.time - r.beatAt) * 5), open = r.act.id === 'aarti' ? 0 : 0.1 * (1 - c); w[7] += open; w[10] -= open; } const go = Math.min(1, speed / 1.4), sw = Math.sin(walked * 2.3) * 0.5 * go; for (let i = 0; i < 13; i++) this.now[i] += (w[i] - this.now[i]) * e; const n = this.now, breathe = Math.sin(time * 1.6) * 0.008;
    const F = this.fit, kneel = this.real && r.pose === 'matha' ? Math.max(0, Math.min(1, (0.92 - n[0]) / 0.62)) : 0; this.hips.position.y = (n[0] - 0.06 * kneel) * F.hip / 0.92 + breathe + Math.abs(Math.cos(walked * 2.3)) * 0.035 * go; this.hips.rotation.x = n[1]; this.chest.rotation.x = n[2] + go * 0.05; this.head.rotation.x = n[3];
    this.legs.forEach((l, i) => { const s = i ? 1 : -1; l.a.rotation.order = 'YXZ'; l.a.rotation.set(n[4] - s * sw, s * n[6], 0); l.b.rotation.set(n[5] + 0.3 * kneel + Math.max(0, s * sw) * 1.4, 0, 0); });
    this.arms.forEach((l, i) => { const s = i ? 1 : -1, o = i ? 7 : 10, free = r.pose === 'stand' ? s * sw * 0.35 : 0; v1.set(n[o] * (this.real && r.pose === 'namaste' ? 0.8 : 1) - s * F.x, (n[o + 1] - 0.5) * F.k, n[o + 2] * F.k + free + (this.hero && n[o + 1] > 0.6 ? this.real ? 0.03 : 0.1 : 0)); const A = F.a, B = F.b, d = Math.min(A + B - 0.005, Math.max(0.12, v1.length())); v1.normalize(); const c = Math.max(-1, Math.min(1, (A * A + d * d - B * B) / (2 * A * d))), a = Math.acos(c);
      v2.set(s * 0.55, -1, -0.25).addScaledVector(v1, -v2.dot(v1)).normalize(); v3.copy(v1).multiplyScalar(Math.cos(a) * A).addScaledVector(v2, Math.sin(a) * A); v2.copy(v1).multiplyScalar(d).sub(v3).normalize(); v3.normalize(); l.a.quaternion.setFromUnitVectors(Dn, v3); q1.copy(l.a.quaternion).invert(); l.b.quaternion.setFromUnitVectors(Dn, v2.applyQuaternion(q1)); if (this.real) this.turnHand(i, r.pose === 'matha' ? k < 0.16 || k > 0.9 ? 'namaste' : '' : r.pose, e); });
  }
  /** where the fingers point and the palm looks, seen from the chest; other poses leave the hand in line with the arm */
  private turnHand(i: number, pose: string, e: number) {
    const s = i ? 1 : -1, w = PALMS[pose], l = this.arms[i], pal = this.hero!.palm[i]; if (!w || !pal) { this.wrists[i].quaternion.slerp(q2.identity(), e); return; }
    const f = v1.set(w[0] * s, w[1], w[2]).normalize(), n = v2.set(w[3] * s, w[4], w[5]).addScaledVector(f, -v2.dot(f)).normalize(); m1.makeBasis(v3.crossVectors(f, n), f, n); const a = v4.set(0, -1, 0), b = v5.copy(pal).addScaledVector(a, -pal.dot(a)).normalize(); m2.makeBasis(v6.crossVectors(a, b), a, b).transpose();
    q2.setFromRotationMatrix(m1.multiply(m2)); q1.copy(l.a.quaternion).multiply(l.b.quaternion).invert(); this.wrists[i].quaternion.slerp(q2.premultiply(q1), e);
  }
  /** the wing is packed away at once, for a ride */
  fold() { this.open = 0; this.pose = 0; }
  update(p: Body, dt: number, time: number, steer: number) {
    const fly = p.mode === 'fly', ease = (k: number) => 1 - Math.exp(-dt * k); this.pose += ((fly ? 1 : 0) - this.pose) * ease(4); const k = this.pose, g = this.group;
    g.position.set(p.x, p.y, p.z); g.rotation.y = p.heading; this.pitch += ((fly ? p.brake * -0.16 + p.bar * 0.13 - (p.pull ?? 0) * 0.3 + (p.real ? 0 : p.ears ?? 0) * 0.34 : 0) - this.pitch) * ease(3);
    this.body.rotation.set(-this.pitch * 0.6, 0, p.bank * 0.82); this.wing.rotation.set(this.pitch, 0, p.bank * 1.0 + (fly ? Math.sin(time * 1.7) * 0.012 : 0));
    // the wing fills and rises from behind on the run, and folds away once you have landed
    this.open += ((p.mode === 'walk' ? 0 : 1) - this.open) * ease(p.mode === 'walk' ? 2.2 : 9); const w = p.mode === 'ready' ? p.wing : 1, lay = p.mode === 'ready' ? (1 - w) * (1 - w) : p.mode === 'crash' ? 0.75 * (1 - p.wing) : 0;
    this.wing.rotation.x -= lay * 1.5; this.wing.position.y = lay * 0.5; this.cloth.scale.set(this.open * (0.8 + 0.2 * w) * (1 - 0.3 * (p.ears ?? 0)), 1, 1); this.lines.scale.x = 1 - 0.3 * (p.ears ?? 0); const F = p.fold ?? 0, sd = p.side ?? 0; if (F) { if (sd) { this.cloth.scale.x *= 1 - 0.62 * F; this.lines.scale.x *= 1 - 0.62 * F; this.wing.rotation.z += sd * F * 0.2 + Math.sin(time * 23) * 0.03 * F; } else { this.cloth.scale.z = 1 - 0.55 * F; this.wing.rotation.x -= 0.5 * F; } } else this.cloth.scale.z = 1; this.cloth.position.x = this.lines.position.x = sd * F * 3;   // the open side stays where it is
    this.wing.visible = this.open > 0.03; this.lines.visible = this.open > 0.5; this.pod.visible = k > 0.5; this.pod.scale.setScalar(Math.max(0.01, (k - 0.5) * 2));
    const sp = Math.abs(p.speed), run = Math.min(1, sp / 6) * (1 - k), sw = Math.sin(p.stride) * (0.35 + run * 0.6) * Math.min(1, sp) * (1 - k), idle = Math.sin(time * 1.6) * 0.012;
    this.hips.position.y = this.fit.hip + (0.92 - this.fit.hip) * k + Math.abs(Math.cos(p.stride)) * 0.05 * run + idle; this.hips.rotation.x = k * -0.5; this.chest.rotation.x = run * 0.22 - k * 0.12;
    this.legs.forEach((l, i) => { const s = i ? 1 : -1; l.a.rotation.x = -s * sw - k * 0.95; l.b.rotation.x = Math.max(0, s * sw) * 1.5 + run * 0.25 + k * 0.15; });
    const hop = Math.min(1, (p.up ?? 0) / 0.45) * (1 - k); if (hop) this.legs.forEach((l, i) => { l.a.rotation.x = l.a.rotation.x * (1 - hop) - hop * (i ? 0.95 : 0.35); l.b.rotation.x = l.b.rotation.x * (1 - hop) + hop * (i ? 1.25 : 0.8); });   // knees up in a jump
    this.arms.forEach((l, i) => { const s = i ? 1 : -1, up = Math.max(hop * 0.3, k, p.mode === 'ready' ? p.wing : 0), pull = p.brake * 0.9 + Math.max(0, -s * steer) * 0.7; l.a.rotation.x = s * sw * 0.9 * (1 - up) - up * (2.75 - pull * 0.9); l.a.rotation.z = s * (0.1 + up * 0.12); l.b.rotation.x = -0.35 - up * (0.3 + pull * 0.7); if (this.hands >= 0) { l.a.rotation.x = -this.hands * Math.PI; l.a.rotation.z = -s * 0.12; l.b.rotation.x = -0.2; } });
    this.hips.position.z = this.sit && this.hero ? 0.12 : 0;
    if (this.sit) { const q = this.sit; this.hips.position.y = 0.92; this.hips.rotation.x = 0; this.chest.rotation.x = 0.16 + (1 - q) * 0.55 + (this.hero ? 0.12 : 0); this.legs.forEach((l, i) => { l.a.rotation.x = -(this.real && q > 0.8 ? this.low ? 1.5 : 1.45 : 1.2) * q; l.a.rotation.z = (i ? 1 : -1) * 0.16; l.b.rotation.x = (this.real && q > 0.8 ? this.low ? 0.4 : 0.95 : 1.25) * q; }); } else this.legs.forEach(l => { l.a.rotation.z = 0; });
    if (this.sit && this.pedal >= 0) this.legs.forEach((l, i) => { const a = this.pedal + i * Math.PI; l.a.rotation.x = -1.02 - Math.sin(a) * 0.36; l.b.rotation.x = 1.08 + Math.cos(a) * 0.34 + Math.sin(a) * 0.2; l.a.rotation.z = (i ? 1 : -1) * 0.05; });   // feet go round on the pedals
    if (this.stand) this.onBoard(dt, time, steer); else if (this.stood) { this.stood = false; this.hips.rotation.y = this.head.rotation.y = this.chest.rotation.z = 0; }
    const S = this.sit ? 0 : p.swim ?? 0; if (S > 0.01) {   // in the water: upright when still, flat with long arm strokes when moving
      const q = Math.min(1, sp / 2.2), ph = this.stroke += dt * (1.6 + sp * 0.75), H = this.fit.hip / 0.92; this.body.rotation.x += S * q * 1.36; g.position.y -= S * (1.22 * H * (1 - q) + 0.1 * q); g.position.x -= Math.sin(p.heading) * 0.8 * H * q * S; g.position.z -= Math.cos(p.heading) * 0.8 * H * q * S; this.head.rotation.x = -0.75 * q * S; this.hips.position.y = this.fit.hip + Math.sin(ph * 2) * 0.03; this.chest.rotation.x *= 1 - S; this.chest.rotation.y = Math.sin(ph) * 0.3 * q * S;
      this.legs.forEach((l, i) => { l.a.rotation.x = Math.sin(ph * 2.6 + i * Math.PI) * 0.28; l.b.rotation.x = 0.25; });
      this.arms.forEach((l, i) => { const s = i ? 1 : -1; l.a.rotation.x = q > 0.5 ? (ph + i * Math.PI) % (Math.PI * 2) : -1.1; l.a.rotation.z = s * (q > 0.5 ? 0.12 : 0.55 + Math.sin(ph * 1.6) * 0.35); l.b.rotation.x = q > 0.5 ? -0.25 : -0.5; }); this.wet = true;
    } else if (this.wet) { this.wet = false; this.head.rotation.x = this.chest.rotation.y = 0; }
  }
  /** standing on a skateboard, side on with bent knees, or on a scooter, facing forward with hands on the bar */
  private onBoard(dt: number, time: number, steer: number) {
    this.stood = true; const side = this.stand === 1, bend = side ? 0.42 + this.crouch * 0.6 : 0.16 + this.crouch * 0.3, foot = 0.07, leg = this.fit.hip - foot, ease = Math.sin(time * 1.9) * 0.01; this.beat += dt * 6.4; const k = this.kick ? 1 : 0, sw = Math.sin(this.beat);
    this.hips.position.y = foot + leg * Math.cos(bend) * (side ? 0.97 : 1) + ease; this.hips.rotation.x = 0; this.hips.rotation.y = side ? 1.2 * (1 - k * 0.55) : 0; this.chest.rotation.x = side ? 0.2 + this.crouch * 0.3 : 0.1; this.chest.rotation.z = -steer * (side ? 0.12 : 0.05); this.head.rotation.y = side ? -1.02 * (1 - k * 0.55) : 0;
    this.legs.forEach((l, i) => { const s = i ? 1 : -1; l.a.rotation.x = -bend + (side ? 0 : s * 0.16); l.b.rotation.x = bend * 2; l.a.rotation.z = side ? s * 0.26 : s * 0.02; if (k && i === 0) { l.a.rotation.x = -bend * 0.5 + sw * 0.55; l.b.rotation.x = bend * 0.6 + Math.max(0, -Math.cos(this.beat)) * 0.8; l.a.rotation.z = -0.12; } });   // one foot pushes off the ground
    if (side) this.arms.forEach((l, i) => { const s = i ? 1 : -1; l.a.rotation.x = -0.75 - s * 0.35 - this.crouch * 0.5 + (k ? s * sw * 0.4 : 0); l.a.rotation.z = s * 0.24 + steer * 0.1; l.b.rotation.x = -0.6; });
  }
  private stroke = 0; private wet = false;
}

/** life in the air: other pilots and vultures circling in the lift, so you can see where it is */
export class Company {
  readonly group = new THREE.Group(); private gliders: { g: THREE.Group; q: Thermal; a: number; r: number; y: number; w: number }[] = [];
  constructor(air: Air, n: number) {
    const m = paint(); m.side = THREE.DoubleSide; const lm = new THREE.LineBasicNodeMaterial({ color: 0x3a3f46, transparent: true, opacity: 0.45 }), ls = lineShape(false), rnd = makeRng(12);
    const man = new Shape().add(new THREE.CapsuleGeometry(0.3, 1, 4, 8).rotateX(1.35), POD, new THREE.Matrix4().makeTranslation(0, 0.8, 0.3)).ball(0.2, 0, 1.55, 0, 0xf6f1e6).ball(0.27, 0, 1.1, 0, 0x2f6fbf, 1.3).build(), sets: [number, number, number][] = [[0x2f6fbf, 0xffffff, 0xc8372f], [0xd8335a, 0xffd45a, 0x2a2f55], [0x3b8f4c, 0xe8f0d0, 0xf0b92f], [0x7a3fa0, 0xffb0c8, 0xf4ecd8], [0x18a0a8, 0xfff2d0, 0xe2562c]];
    for (let i = 0; i < n; i++) { const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.add(new THREE.Mesh(wingShape(sets[i % 5], false), m), new THREE.LineSegments(ls, lm), new THREE.Mesh(man, m)); this.group.add(g); const q = air.thermals[i % Math.min(5, air.thermals.length)]; this.gliders.push({ g, q, a: rnd() * 6.28, r: 0.4 + rnd() * 0.25, y: rnd(), w: 0.2 + rnd() * 0.05 }); }
  }
  update(time: number) {
    for (const s of this.gliders) { const a = s.a + time * s.w, r = s.q.r * s.r, h = (s.y + time * 0.0035) % 1, H = s.q.base + 230 + (s.q.top - s.q.base - 330) * (h < 0.8 ? h / 0.8 : (1 - h) / 0.2); s.g.position.set(s.q.x + Math.cos(a) * r, H, s.q.z + Math.sin(a) * r); s.g.rotation.set(0, -a, -0.42); }
  }
}
export class Garlands {
  readonly many: Many; private far: Many; private spark: { x: number; y: number; z: number; k: number }[] = [];
  constructor(max = 160) {
    const make = (petal: (r: number) => THREE.BufferGeometry) => { const s = new Shape(); s.ball(0.3, 0, 0, 0, 0xc4540c); for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 9; i++) { const a = (i + ring * 0.5) / 9 * 6.283, r = 0.62 - ring * 0.17; s.add(petal(0.21 - ring * 0.02).scale(1, 1, 0.62), ring % 2 ? 0xffc22e : 0xff8f12, new THREE.Matrix4().makeTranslation(Math.cos(a) * r, Math.sin(a) * r, 0.05 + ring * 0.09)); s.add(petal(0.21 - ring * 0.02).scale(1, 1, 0.62), ring % 2 ? 0xffc22e : 0xff8f12, new THREE.Matrix4().makeTranslation(Math.cos(a) * r, Math.sin(a) * r, -0.05 - ring * 0.09)); } return s.build(); };
    const m = new THREE.MeshLambertNodeMaterial(); m.emissiveNode = t.attribute('color', 'vec3').mul(0.42); this.many = new Many(make(r => new THREE.SphereGeometry(r, 6, 4)), max, { material: m }); this.far = new Many(make(r => new THREE.OctahedronGeometry(r * 1.12)), max, { material: m }); this.many.mesh.add(this.far.mesh);   // the round petals are only worth their price close by
  }
  pop(f: Flower) { for (let i = 0; i < 1; i++) this.spark.push({ x: f.x, y: f.y, z: f.z, k: 0 }); }
  update(list: Flower[], p: Pilot, time: number, dt: number, k = 1) {
    this.many.clear(); this.far.clear(); for (const f of list) { if (f.got) continue; const d = Math.hypot(f.x - p.x, f.z - p.z); if (d < 2600) (d < 130 ? this.many : this.far).add(f.x, f.y + Math.sin(time * 1.5 + f.x) * 0.6 * k, f.z, 2.4 * k + Math.min(4, d / 260) * (k < 1 ? 0.8 : 1), time * 1.1 + f.z, 1); }
    for (const s of this.spark) { s.k += dt * 2.2; const e = Math.min(1, s.k); this.many.add(s.x + (p.x - s.x) * e, s.y + (p.y + 2 - s.y) * e, s.z + (p.z - s.z) * e, 2.4 * (1 - e) + 0.05, time * 12, 1); } this.spark = this.spark.filter(s => s.k < 1); this.many.done(); this.far.done(); this.many.mesh.visible = true;
  }
}
/** gold dust climbing in the nearest thermal: you see the lift before you feel it */
export class WarmAir {
  readonly mesh: THREE.Mesh; private c = t.uniform(new THREE.Vector4()); private k = t.uniform(0);
  constructor(n: number) {
    const rnd = makeRng(9), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = rnd(); const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('ia', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false } as any), ia = t.attribute('ia', 'vec4'), c = this.c, up = t.fract(ia.x.add(look.time.mul(0.012))), y = c.y.add(up.sub(0.5).mul(340)), an = ia.y.mul(6.283).add(look.time.mul(ia.z.mul(0.12).add(0.1))), r = t.sqrt(ia.w).mul(c.w).mul(0.85);
    const at = t.vec3(c.x.add(t.cos(an).mul(r)), y, c.z.add(t.sin(an).mul(r))), q = t.positionGeometry.xy, d = at.sub(t.cameraPosition).length(), s = d.mul(0.0019).add(0.12).min(1.5);
    m.positionNode = at.add(look.right.mul(q.x.mul(s))).add(look.up.mul(q.y.mul(s).mul(1.9))); const v = t.varying(q), fade = t.varying(t.sin(up.mul(3.1416)).mul(t.smoothstep(4, 30, d))); m.colorNode = t.vec3(1, 0.74, 0.32); m.opacityNode = t.smoothstep(1, 0.1, v.length()).mul(fade).mul(this.k).mul(0.6);
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  update(air: Air, p: Pilot, dt: number) { const { q, d } = air.near(p.x, p.z), on = p.mode !== 'walk' && d < 1500 && p.y < q.top; (this.k as any).value += ((on ? 1 : 0) - (this.k as any).value) * Math.min(1, dt * 2); if (on) (this.c as any).value.set(q.x, Math.min(q.top - 100, Math.max(q.base + 150, p.y + 40)), q.z, q.r); this.mesh.visible = (this.k as any).value > 0.02; }
}
