// What you see of the ground games and the vehicles: pitches, players, the stall, bikes, autos, jeeps and traffic.
// People are one shape drawn in one call; their arms and legs swing in the shader.
import * as THREE from 'three/webgpu';
import type { Land } from '../core/land.ts';
import { type Ride, type RideId, type Traffic } from '../game/drive.ts';
import { CH, Chai, CRK, Cricket, Kabaddi, KB, Sky, spot, type Game, type Pitch, type StepKind } from '../game/games.ts';
import { look, paint, Shape, t } from './look.ts';
import { Copies, form } from './town.ts';
import { boardShape, carShape, cycleShape, hoverShape, scootShape } from './wheels.ts';

const TAU = Math.PI * 2, CLOTH = 0xffffff, SHIRTS = [0xe4572e, 0x2f7fc1, 0xf2b134, 0x3f9b5f, 0xb5457f, 0xf4ecd8, 0x5b4db0, 0x2aa39a].map(c => new THREE.Color(c)), RED = new THREE.Color(0xd2402f), BLUE = new THREE.Color(0x2b62b8);
/** adds the fourth colour number that Copies wants: how far a copy's own colour tints it */
const tint = (g: THREE.BufferGeometry, k = 0) => { const c = g.attributes.color, q = new Float32Array(c.count * 4).fill(k); for (let i = 0; i < c.count; i++) for (let a = 0; a < 3; a++) q[i * 4 + a] = (c.array as Float32Array)[i * 3 + a]; g.setAttribute('color', new THREE.BufferAttribute(q, 4)); return g; };

/** the first game's vehicles face -z; turn them round to face +z like everything here */
const about = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => { const q = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { q[i * 3] = -a.getX(i); q[i * 3 + 1] = a.getY(i); q[i * 3 + 2] = -a.getZ(i); } return new THREE.BufferAttribute(q, 3); };
function personShape() {
  const cap = (r: number, l: number, x: number, y: number, c: number, z = 0) => new Shape().add(new THREE.CapsuleGeometry(r, l, 3, 7), c, new THREE.Matrix4().makeTranslation(x, y, z));
  const parts: [Shape, number, number][] = [
    [new Shape().add(new THREE.CapsuleGeometry(0.17, 0.32, 3, 9).scale(1.12, 1, 0.75), CLOTH, new THREE.Matrix4().makeTranslation(0, 1.2, 0)), 0, 1],
    [cap(0.16, 0.06, 0, 0.93, 0x3b3f52).cyl(0.06, 0.06, 0.12, 0, 1.44, 0, 0x9a6442).ball(0.135, 0, 1.63, 0.01, 0x9a6442, 1.12).add(new THREE.SphereGeometry(0.15, 10, 6, 0, TAU, 0, 1.5), 0x1d1614, new THREE.Matrix4().makeRotationX(-0.35).setPosition(0, 1.65, -0.015)), 0, 0],
    ...[-1, 1].flatMap((s, i) => [[cap(0.08, 0.62, s * 0.09, 0.5, 0x3b3f52).add(new THREE.CapsuleGeometry(0.06, 0.12, 3, 6).rotateX(1.57), 0x5a3a28, new THREE.Matrix4().makeTranslation(s * 0.09, 0.07, 0.05)), 1 + i, 0], [cap(0.06, 0.2, s * 0.24, 1.29, CLOTH), 3 + i, 1], [cap(0.047, 0.24, s * 0.25, 1.0, 0x9a6442), 3 + i, 0]] as [Shape, number, number][]),
  ];
  const all: Record<string, number[]> = { position: [], normal: [], color: [], limb: [] }; for (const [s, limb, cloth] of parts) { const g = s.build(); for (const k of ['position', 'normal', 'color']) all[k].push(...g.attributes[k].array); for (let i = 0; i < g.attributes.position.count; i++) all.limb.push(limb, cloth); }
  const g = new THREE.BufferGeometry(); for (const k in all) g.setAttribute(k, new THREE.Float32BufferAttribute(all[k], k === 'limb' ? 2 : 3)); return g;
}
/** people: where, which way, stride, how far the legs swing, arms (0 down, 0.5 forward, 1 up), lean, shirt, size */
export class Folk {
  readonly mesh: THREE.Mesh; n = 0; private at: THREE.InstancedBufferAttribute[]; private geo = new THREE.InstancedBufferGeometry(); readonly max: number;
  constructor(max: number) {
    this.max = max; const s = personShape(), g = this.geo; for (const k in s.attributes) g.setAttribute(k, s.attributes[k]); this.at = ['fa', 'fb', 'fc'].map(n => { const q = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, q); return q; }); g.instanceCount = 0;
    const a = t.attribute('fa', 'vec4'), b = t.attribute('fb', 'vec4'), c = t.attribute('fc', 'vec4'), limb = t.attribute('limb', 'vec2'), P = t.positionGeometry, N = t.normalGeometry, is = (k: number) => t.step(k - 0.5, limb.x).mul(t.step(limb.x, k + 0.5)), sw = t.sin(b.x).mul(b.y), arm = is(3).add(is(4)), leg = is(1).add(is(2));
    const ang = sw.mul(is(1).sub(is(2))).add(sw.mul(0.8).mul(is(4).sub(is(3)))).sub(arm.mul(b.z).mul(Math.PI)), py = leg.mul(0.88).add(arm.mul(1.4)), co = t.cos(ang), si = t.sin(ang), y = P.y.sub(py), lc = t.cos(b.w), ls = t.sin(b.w), tc = t.cos(a.w), ts = t.sin(a.w);
    const whole = (x: any, y2: any, z: any) => { const v = y2.mul(lc).sub(z.mul(ls)), w = y2.mul(ls).add(z.mul(lc)); return t.vec3(x.mul(tc).add(w.mul(ts)), v, w.mul(tc).sub(x.mul(ts))); };
    const m = new THREE.MeshLambertNodeMaterial(); m.positionNode = whole(P.x, y.mul(co).sub(P.z.mul(si)).add(py), y.mul(si).add(P.z.mul(co))).mul(c.w).add(a.xyz); m.normalNode = t.transformNormalToView(whole(N.x, N.y.mul(co).sub(N.z.mul(si)), N.y.mul(si).add(N.z.mul(co)))).normalize();
    const base = t.attribute('color', 'vec3'); m.colorNode = t.mix(base, base.mul(c.xyz), limb.y); this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.visible = false;
  }
  clear() { this.n = 0; }
  add(x: number, y: number, z: number, h: number, phase: number, swing: number, arms: number, lean: number, shirt: THREE.Color, size = 1) { if (this.n >= this.max) return; const o = this.n++ * 4, [A, B, C] = this.at.map(q => q.array as Float32Array); A.set([x, y, z, h], o); B.set([phase, swing, arms, lean], o); C.set([shirt.r, shirt.g, shirt.b, size], o); }
  done() { for (const q of this.at) { q.clearUpdateRanges(); q.addUpdateRange(0, this.n * 4); q.needsUpdate = true; } this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; }
}

// On a ground's own model, +z runs forward (d) and +x is to the left (-q); y is the ground's level.
const flag = (s: Shape, x: number, z: number, hex: number, tall = 5.4) => s.cyl(0.05, 0.04, tall, x, -1, z, 0xe9dfc8).add(new THREE.ConeGeometry(0.42, 1.3, 3).rotateZ(-Math.PI / 2).scale(1, 1, 0.12), hex, new THREE.Matrix4().makeTranslation(x + 0.66, tall - 1.5, z));
function pitchShape(g: Pitch, L: Land): Shape {
  const s = new Shape(), lvl = (d: number, q: number) => { const [x, z] = spot(g, d, q); return L.height(x, z) - g.y; }; flag(s, g.id === 'chai' ? 4.2 : g.id === 'kabaddi' ? 7.4 : 3.6, g.id === 'cricket' ? 7 : 1, { cricket: 0xffb52e, kabaddi: 0xe4572e, sky: 0x2f7fc1, chai: 0x3f9b5f }[g.id]);
  if (g.id === 'cricket') {
    let y = -1e9; for (let d = 8; d <= 30; d += 2) for (const q of [-1.6, 0, 1.6]) y = Math.max(y, lvl(d, q)); y += 0.06; s.box(3.4, 3, 23, 0, y - 3, 19, 0xc79f68).box(2.6, 0.012, 0.09, 0, y, CRK.bat + 1, 0xfff8ea).box(2.6, 0.012, 0.09, 0, y, CRK.bowl - 1, 0xfff8ea);
    for (const z of [CRK.bat - 0.4, CRK.bowl + 0.4]) for (const k of [-1, 0, 1]) s.cyl(0.028, 0.028, 0.74, k * 0.12, y, z, 0xf2d9a2, 6);
    for (let i = -5; i <= 5; i++) { const a = i * 0.27, d = CRK.bat + Math.cos(a) * 42, q = Math.sin(a) * 42, h = lvl(d, q); s.cyl(0.04, 0.04, 1.3, -q, h - 0.3, d, 0xf4ecd8, 5).box(0.5, 0.3, 0.03, -q + 0.27, h + 0.68, d, [0x2f6fbf, 0xfbf5e8, 0xd2402f, 0x3b8f4c, 0xf0b92f][(i + 5) % 5]); }
  } else if (g.id === 'kabaddi') {
    const y = 0.26, w = KB.side + 0.35, line = (z: number, k = 0.07) => s.box(w * 2 - 0.5, 0.012, k * 2, 0, y, z, 0xfff8ea); s.box(w * 2 + 1.6, 4, 21, 0, y - 4.02, 9, 0x7a4a34).box(w * 2, 3.96, KB.mid + 0.5, 0, y - 3.95, KB.mid / 2 - 0.25, 0xe0803a).box(w * 2, 3.96, KB.end - KB.mid, 0, y - 3.95, (KB.end + KB.mid) / 2, 0x2f8f86);
    line(KB.mid, 0.1); line(KB.baulk); line(KB.end); line(-0.3); for (const q of [-1, 1]) s.box(0.12, 0.012, KB.end + 0.3, q * KB.side, y, KB.end / 2 - 0.15, 0xfff8ea);
  } else if (g.id === 'chai') {
    s.box(9, 3, 11, 0, -2.95, 5.4, 0xb98d5e); s.box(3.6, 0.95, 0.8, 0, 0.05, 4.7, 0x2f6b72).box(3.9, 0.09, 1, 0, 1, 4.7, 0xe9b663).box(3.6, 0.3, 0.05, 0, 0.45, 5.11, 0xf0b92f);
    for (const x of [-1.9, 1.9]) for (const z of [2.5, 5.2]) s.cyl(0.06, 0.06, 2.75, x, 0, z, 0x7a4a2c); for (let i = 0; i < 8; i++) s.add(new THREE.BoxGeometry(0.56, 0.05, 3.7).rotateX(0.13), i % 2 ? 0xfff3dc : 0xd2402f, new THREE.Matrix4().makeTranslation(-1.96 + i * 0.56, 2.78, 3.9));
    s.cyl(0.24, 0.2, 0.18, 1.35, 1.09, 4.65, 0x3a3a3c).cyl(0.2, 0.15, 0.28, 1.35, 1.27, 4.65, 0xc9ced2, 12).ball(0.05, 1.35, 1.6, 4.65, 0x2b2522).add(new THREE.CylinderGeometry(0.025, 0.04, 0.26, 6).rotateX(0.9), 0xc9ced2, new THREE.Matrix4().makeTranslation(1.35, 1.46, 4.88));
    [0xc98a3c, 0x7fae5c, 0xfaf4ea, 0xb5723d].forEach((c, i) => s.cyl(0.1, 0.1, 0.22, 0.75 - i * 0.3, 1.09, 4.42, c, 10).cyl(0.105, 0.105, 0.04, 0.75 - i * 0.3, 1.31, 4.42, 0xd2402f, 10));
    for (const x of [-2.9, 2.9]) s.box(0.45, 0.08, 1.9, x, 0.5, 7.2, 0x9a6238).box(0.08, 0.5, 0.4, x, 0, 6.5, 0x7a4a2c).box(0.08, 0.5, 0.4, x, 0, 7.9, 0x7a4a2c);
  }
  return s;
}
const plates: Record<StepKind, () => Shape> = {
  cot: () => { const s = new Shape().box(2.1, 0.12, 2.1, 0, -0.14, 0, 0xf0dcb0); for (const x of [-1, 1]) { s.box(0.16, 0.2, 2.3, x * 1.08, -0.2, 0, 0x8d4f2a).box(2.3, 0.2, 0.16, 0, -0.2, x * 1.08, 0x8d4f2a); for (const z of [-1, 1]) s.cyl(0.09, 0.07, 0.7, x * 1.06, -0.78, z * 1.06, 0xc4562f); } for (let i = -3; i <= 3; i++) s.box(2, 0.02, 0.07, 0, -0.02, i * 0.28, 0xc4562f); return s; },
  thali: () => new Shape().cyl(1.18, 1.3, 0.14, 0, -0.14, 0, 0xc6ced4, 28).cyl(1.12, 1.12, 0.02, 0, -0.012, 0, 0xeef2f4, 28).cyl(0.3, 0.3, 0.02, 0, 0.0, 0, 0xffb52e, 16),
  crate: () => { const s = new Shape().box(1.8, 0.5, 1.8, 0, -0.52, 0, 0xc98f4e); for (const k of [-1, 0, 1]) s.box(1.86, 0.03, 0.5, 0, -0.03, k * 0.62, 0xe0a963); for (const x of [-1, 1]) for (const z of [-1, 1]) s.box(0.16, 0.56, 0.16, x * 0.86, -0.55, z * 0.86, 0xd2402f); return s; },
  dhol: () => { const s = new Shape().cyl(1.0, 1.2, 0.5, 0, -1.1, 0, 0xb5321e, 20).cyl(1.2, 1.24, 0.55, 0, -0.6, 0, 0xd8472f, 20).cyl(1.26, 1.26, 0.06, 0, -0.06, 0, 0xfff3dc, 24).cyl(0.45, 0.45, 0.02, 0, 0.0, 0, 0x2b2522, 16); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; s.box(0.07, 1, 0.07, Math.cos(a) * 1.22, -1.05, Math.sin(a) * 1.22, 0xf0b92f, -a); } return s; },
  flag: () => new Shape().cyl(1.5, 1.7, 0.3, 0, -0.3, 0, 0x3b8f4c, 24).cyl(1.45, 1.45, 0.02, 0, 0, 0, 0xf4ecd8, 24).cyl(0.05, 0.04, 2.6, 1.3, 0, 0, 0xf4ecd8).box(0.03, 0.6, 1, 1.3, 1.9, 0.5, 0xffb52e),
  top: () => { const s = new Shape().cyl(1.8, 2.4, 0.4, 0, -0.4, 0, 0xffb52e, 28).cyl(2.1, 2.1, 0.02, 0, 0, 0, 0xfff3dc, 28); for (const x of [-1.5, 1.5]) s.cyl(0.09, 0.08, 3.1, x, 0, 0, 0xd2402f); return s.box(3.3, 0.16, 0.2, 0, 3.05, 0, 0xd2402f).cyl(0.42, 0.18, 0.62, 0, 2.2, 0, 0xe0a52e, 16).ball(0.1, 0, 2.18, 0, 0x7a4a1c); },
};
/** the motorbike, drawn for this game: an old roadster shape, facing +z */
function bikeShape() {
  const s = new Shape(), at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z), rod = (r: number, l: number, a: number, x: number, y: number, z: number, c: number) => s.add(new THREE.CylinderGeometry(r, r, l, 8).rotateX(a), c, at(x, y, z));
  for (const z of [-0.68, 0.72]) s.add(new THREE.TorusGeometry(0.29, 0.065, 7, 20).rotateY(Math.PI / 2), 0x1f1f22, at(0, 0.355, z)).add(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 10).rotateZ(1.57), 0xb9bec2, at(0, 0.355, z));
  s.add(new THREE.CapsuleGeometry(0.15, 0.32, 4, 10).rotateX(1.5).scale(0.95, 1, 1), 0xb5321e, at(0, 0.88, 0.16)).add(new THREE.CapsuleGeometry(0.12, 0.46, 4, 10).rotateX(1.57).scale(1.1, 0.6, 1), 0x2b2522, at(0, 0.84, -0.42)).box(0.24, 0.3, 0.34, 0, 0.4, 0.02, 0x8a9096).cyl(0.11, 0.1, 0.24, 0, 0.62, 0.08, 0x6b7177, 10);
  for (const x of [-0.09, 0.09]) { rod(0.026, 0.72, -0.42, x, 0.64, 0.6, 0xc9ced2); rod(0.022, 0.5, 0.75, x * 1.2, 0.55, -0.5, 0x3a3a3c); } rod(0.045, 0.8, 1.5, -0.17, 0.36, -0.45, 0xd5dadd); s.add(new THREE.CylinderGeometry(0.02, 0.02, 0.66, 6).rotateZ(1.57), 0x2b2522, at(0, 1.03, 0.4)).ball(0.12, 0, 0.92, 0.56, 0xc9ced2).ball(0.09, 0, 0.92, 0.62, 0xfff3c0).box(0.18, 0.05, 0.42, 0, 0.67, -0.72, 0xb5321e).box(0.18, 0.05, 0.4, 0, 0.68, 0.72, 0xb5321e).ball(0.05, 0, 0.74, -0.95, 0xd2402f);
  return s.build();
}
/** floors laid over the grass: from, to, half width */
const FLOOR: Partial<Record<Pitch['id'], [number, number, number]>> = { cricket: [7.3, 30.7, 1.9], kabaddi: [-1.8, 19.8, KB.side + 1.4], chai: [-0.4, 11.2, 4.8] };
/** seats: where the driver's hips are, and how far forward the hands reach */
export const SEAT: Record<RideId, [number, number, number, number]> = { bike: [0, 0.98, -0.3, 0.36], auto: [0, 0.82, 0.1, 0.34], jeep: [0.38, 0.98, -0.05, 0.36], boat: [0, 0.62, -1.05, 0.24], board: [0, 0.13, 0, -1], cycle: [0, 0.96, -0.27, 0.32], scoot: [0, 0.18, -0.1, 0.36], car: [0.4, 0.56, -0.2, 0.36], hover: [0, 0.98, -0.28, 0.36] };
/** rides you stand on: 1 sideways, 2 facing forward */
export const STAND: Partial<Record<RideId, number>> = { board: 1, scoot: 2 };
const MADE: Partial<Record<RideId, () => THREE.BufferGeometry>> = { board: boardShape, cycle: cycleShape, scoot: scootShape, car: carShape, hover: hoverShape };
export type Rider = { group: THREE.Group; hands: number; sit: number; low: boolean; stand: number; crouch: number; kick: number; pedal: number };

export class PlayView {
  readonly group = new THREE.Group(); folk = new Folk(44); private L: Land; private pitches: Pitch[]; private stands: Sky | null = null; private step = {} as Record<StepKind, Copies>; private meshes: THREE.Mesh[] = []; private ball: THREE.Mesh; private spotM: THREE.Mesh; private ring: THREE.Mesh; private bat: THREE.Mesh; private cups: Copies; private coin: Copies;
  private rides = {} as Partial<Record<RideId, THREE.Mesh>>; private shapes = new Map<string, THREE.BufferGeometry>(); private cars: THREE.Mesh[] = []; private base: string; private near: number; private mat = paint(); private lean = 0; private bob = 0; private turned = 0; ready = false;
  constructor(L: Land, pitches: Pitch[], base: string, cars: number) {
    this.L = L; this.pitches = pitches; this.base = base; this.near = 420; const add = (g: THREE.BufferGeometry, m: THREE.Material = this.mat) => { const q = new THREE.Mesh(g, m); q.castShadow = true; q.receiveShadow = true; this.group.add(q); return q; };
    for (const g of pitches) { const m = add(pitchShape(g, L).build()); m.position.set(g.x, g.y, g.z); m.rotation.y = g.h; this.meshes.push(m); if (g.id === 'sky') this.stands = new Sky(L, g, 0, 1); }
    const copies = (s: Shape, n: number) => { const c = new Copies(tint(s.build()), n, false); c.mesh.castShadow = true; c.mesh.visible = false; this.group.add(c.mesh); return c; }; for (const k in plates) this.step[k as StepKind] = copies(plates[k as StepKind](), 26);
    this.cups = copies(new Shape().cyl(0.045, 0.065, 0.13, 0, 0, 0, 0xb5623a, 10).cyl(0.056, 0.056, 0.01, 0, 0.115, 0, 0xd9a060, 10), 8); this.coin = copies(new Shape().add(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 18).rotateX(1.57), 0xffc22e), 16);
    const glow = (c: number, o: number) => new THREE.MeshBasicNodeMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }); this.ball = add(new Shape().ball(0.13, 0, 0, 0, 0xc4201a).build()); this.spotM = add(new THREE.CircleGeometry(0.2, 18).rotateX(-1.57), glow(0x10202a, 0.45)); this.ring = add(new THREE.TorusGeometry(0.42, 0.028, 6, 36), glow(0xffffff, 0.95)); for (const m of [this.spotM, this.ring]) m.castShadow = m.receiveShadow = false;
    this.bat = add(new Shape().box(0.12, 0.62, 0.05, 0, -0.86, 0, 0xe9c88c).cyl(0.02, 0.02, 0.3, 0, -0.26, 0, 0xb5321e).build()); this.group.add(this.folk.mesh); this.rides.bike = add(bikeShape()); for (let i = 0; i < cars; i++) { const m = add(bikeShape()); m.receiveShadow = false; this.cars.push(m); }
    pitches.filter(g => FLOOR[g.id]).slice(0, 4).forEach((g, i) => { const [a, b, w] = FLOOR[g.id]!, [x, z] = spot(g, (a + b) / 2, 0), f = look.floors[i]; (f.at as any).value.set(x, z, (b - a) / 2, w); (f.way as any).value.set(Math.sin(g.h), Math.cos(g.h)); });
    this.idle(); this.hideCars();
  }
  private idle() { for (const m of [this.ball, this.spotM, this.ring, this.bat, this.rides.bike!]) m.visible = false; }
  private hideCars() { for (const m of this.cars) m.visible = false; }
  /** the vehicles' shapes come after the game has started, so they never hold it up */
  async load(kinds: string[], water = false) {
    for (const k of new Set(['auto', 'jeep', 'taxi', ...(water ? ['boat'] : []), ...kinds])) { const f = await form(new URL('./models/' + k + '.bin.gz', this.base).href), g = f.near, c = g.attributes.color, plain = new Float32Array(c.count * 4); plain.set(c.array as Float32Array); g.setAttribute('color', new THREE.BufferAttribute(plain, 4)); this.shapes.set(k, g); }
    const own = (k: string, hex: number) => { const m = new THREE.Mesh(this.dyed(k, hex), this.mat); m.castShadow = m.receiveShadow = true; m.visible = false; this.group.add(m); return m; }; this.rides.auto = own('auto', 0xffffff); this.rides.jeep = own('jeep', 0x4f7f4a); if (water) this.rides.boat = own('boat', 0xd9a24a); this.ready = true;
  }
  private dyes = new Map<string, THREE.BufferGeometry>();
  /** one of the first game's vehicle shapes in one colour */
  private dyed(k: string, hex: number) { const id = k + hex; let g = this.dyes.get(id); if (g) return g; const s = this.shapes.get(k)!, c = s.attributes.color, q = new Float32Array(c.count * 3), T = new THREE.Color(hex), a = [T.r, T.g, T.b]; for (let i = 0; i < c.count; i++) { const w = c.getW(i); for (let j = 0; j < 3; j++) { const v = c.getComponent(i, j); q[i * 3 + j] = v * (1 - w) + v * a[j] * w; } } g = new THREE.BufferGeometry(); g.setAttribute('position', about(s.attributes.position)); g.setAttribute('normal', about(s.attributes.normal)); g.setAttribute('color', new THREE.BufferAttribute(q, 3)); g.setIndex(s.index); this.dyes.set(id, g); return g; }
  /** a vehicle's shape in one colour, or null while it is still on its way */
  shape(k: RideId, hex: number) { return MADE[k] ? this.made(k).geometry : k === 'bike' ? this.rides.bike!.geometry : this.shapes.has(k) ? this.dyed(k, hex) : null; }
  /** the new rides are made the first time someone takes one */
  private made(k: RideId) { let m = this.rides[k]; if (!m) { m = this.rides[k] = new THREE.Mesh(MADE[k]!(), this.mat); m.castShadow = m.receiveShadow = true; m.visible = false; this.group.add(m); } return m; }
  /** the rings that spread from a boat or a swimmer */
  ripple(on: boolean, x: number, y: number, z: number, h: number, v: number, big: boolean, time: number) {
    this.rings ??= [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.955, 1, 36).rotateX(-1.5708), new THREE.MeshBasicNodeMaterial({ color: 0xffffff, transparent: true, depthWrite: false })); m.visible = false; m.renderOrder = 2; this.group.add(m); return m; });
    this.rings.forEach((m, i) => { m.visible = on; if (!on) return; const k = (time * 0.55 + i / 3) % 1, s = (big ? 1.4 : 0.5) + k * (big ? 2.8 : 1.5), back = k * Math.min(5, v * 1.2); m.position.set(x - Math.sin(h) * back, y + 0.07, z - Math.cos(h) * back); m.scale.set(s, 1, s * (big ? 1.5 : 1)); m.rotation.y = h; (m.material as THREE.MeshBasicNodeMaterial).opacity = (1 - k) * Math.min(1, k * 5) * 0.34; });
  }
  private rings: THREE.Mesh[] | null = null;
  /** the vehicle you drive, and where that puts the driver */
  ride(r: Ride | null, who: Rider, dt: number) {
    for (const k in this.rides) this.rides[k as RideId]!.visible = r?.kind === k; who.stand = 0; who.pedal = -1; if (!r) { who.sit = 0; return; } const K = r.kind, m = MADE[K] ? this.made(K) : this.rides[K], two = K !== 'auto' && K !== 'jeep' && K !== 'car' && K !== 'boat'; if (m) m.visible = true; this.lean += ((two ? -r.steer * Math.min(1, Math.abs(r.v) / 12) * 0.5 : r.steer * Math.min(1, Math.abs(r.v) / 12) * 0.06) - this.lean) * (1 - Math.exp(-dt * 7));
    const s = SEAT[K], float = K === 'hover' ? 0.06 + Math.sin(r.roll2 * 0.13 + (this.bob += dt * 2.1)) * 0.035 : 0, shake = float + Math.sin(r.roll2 * 5) * Math.min(0.012, Math.abs(r.v) * 0.001) * (K === 'hover' ? 0 : 1), M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-r.pitch, r.h + r.spin, -r.roll - this.lean, 'YXZ')).setPosition(r.x, r.y + shake, r.z); if (m) { m.rotation.order = 'YXZ'; m.rotation.set(-r.pitch, r.h + r.spin, -r.roll - this.lean + r.flip * Math.PI * 2); m.position.set(r.x, r.y + shake, r.z); }
    const p = new THREE.Vector3(s[0], s[1] - (STAND[K] ? 0 : 0.92), s[2]).applyMatrix4(M); who.group.position.copy(p); who.group.rotation.set(-r.pitch, r.h + r.spin, -r.roll - this.lean); if (r.flip) who.group.position.y += Math.sin(r.flip * Math.PI) * 0.24; who.stand = STAND[K] ?? 0; who.sit = who.stand ? 0 : 1; const v = Math.abs(r.v); who.crouch += ((r.air > 0 ? r.flip ? 0.95 : 0.55 : Math.min(0.5, v / 45)) - who.crouch) * (1 - Math.exp(-dt * 9)); who.kick = K === 'board' && r.pushing && r.air <= 0 && v < 13 ? 1 : 0; if (K === 'cycle') who.pedal = r.pushing ? r.roll2 * 0.85 : this.turned; if (K === 'cycle') this.turned = who.pedal; who.low = r.kind === 'boat'; who.hands = s[3];
  }
  traffic(T: Traffic, x: number, z: number) {
    if (!this.ready) return; const near = T.cars.filter(c => c.on).map(c => [Math.hypot(c.x - x, c.z - z), c] as const).sort((a, b) => a[0] - b[0]);
    this.cars.forEach((m, i) => { const c = near[i]?.[1]; m.visible = !!c && this.shapes.has(c.kind); if (!m.visible) return; m.geometry = this.dyed(c!.kind, c!.tint); m.rotation.order = 'YXZ'; m.rotation.set(-c!.pitch, c!.h, 0); m.position.set(c!.x, c!.y + 0.02, c!.z); m.scale.setScalar(c!.size); });
  }
  update(game: Game | null, x: number, z: number, time: number, dt: number) {
    const F = this.folk; F.clear(); for (const m of [this.ball, this.spotM, this.ring, this.bat]) m.visible = false; this.cups.n = this.coin.n = 0; for (const k in this.step) this.step[k as StepKind].n = 0;
    this.pitches.forEach((g, i) => { const d = Math.hypot(g.x - x, g.z - z), on = game?.g === g; this.meshes[i].visible = d < 1500; if (d > this.near && !on) return; if (g.id === 'cricket') this.cricket(g, on ? game as Cricket : null, time); else if (g.id === 'kabaddi') this.kabaddi(g, on ? game as Kabaddi : null, time); else if (g.id === 'sky') this.sky(on ? game as Sky : this.stands!, time); else this.chai(g, on ? game as Chai : null, time, dt); });
    F.done(); this.cups.done(); this.coin.done(); for (const k in this.step) this.step[k as StepKind].done();
  }
  /** someone on a ground; face: the way they look, 0 along d */
  private one(g: Pitch, d: number, q: number, y: number | null, face: number, phase: number, swing: number, arms: number, lean: number, c: number | THREE.Color, size = 1) { const [x, z] = spot(g, d, q); this.folk.add(x, y ?? this.L.height(x, z), z, g.h - face, phase, swing, arms, lean, typeof c === 'number' ? SHIRTS[c % SHIRTS.length] : c, size); }
  private cricket(g: Pitch, G: Cricket | null, time: number) {
    const y = G?.base ?? null, bob = (k: number) => Math.sin(time * 2 + k) * 0.06, men = G?.men ?? [-1, -0.36, 0.3, 0.92].map((a, i) => ({ a, d: 22 + i * 2 })), P = G?.pos ?? null, hit = G?.ph === 'hit' && !G.s.through;
    men.forEach((f, i) => { let d = CRK.bat + Math.cos(f.a) * f.d, q = Math.sin(f.a) * f.d, sw = 0, arms = 0.16 + bob(i), face = Math.PI + Math.atan2(q, d - CRK.bat); if (hit && P) { const mine = G!.s.m === f, dd = P[0] - d, dq = P[1] - q, e = Math.hypot(dd, dq) || 1, go = Math.min(mine ? e : e * 0.4, (mine ? 5 : 3.2) * G!.pt); face = Math.atan2(dq, dd); d += dd / e * go; q += dq / e * go; sw = go > 0.3 && e - go > 0.4 ? 0.75 : 0; if (mine && G!.s.out) arms = 0.8; } this.one(g, d, q, null, face, time * 10 + i, sw, arms, 0.12, i, 0.88 + i * 0.05); });
    const run = G?.ph === 'run' ? Math.max(0, 1 - G.pt / 1.7) : 0, arm = !G ? 0.1 : G.ph === 'run' ? (G.pt > 1.2 ? (G.pt - 1.2) * 2 : 0.1) : Math.max(0.15, 1 - G.pt * 3); this.one(g, CRK.bowl + run * 7, -0.55, G && run < 0.45 ? y : null, Math.PI, time * 12, run > 0.02 && G ? 0.8 : 0, arm, 0.1, 6); this.one(g, CRK.bat - 3.2, 1.5, null, 0, 0, 0, 0.22, 0.25, 5, 0.9);
    if (!G) return; const [bx, bz] = spot(g, CRK.bat + 0.28, G.bq - 0.12), sw = G.sw, a = sw < 0.13 ? 1.25 - sw / 0.13 * 3 : sw < 0.7 ? -1.75 + (sw - 0.13) / 0.57 * 2.0 : G.ph === 'ball' ? 0.75 : 0.25; this.bat.visible = true; this.bat.position.set(bx, y! + 1.02, bz); this.bat.rotation.order = 'YXZ'; this.bat.rotation.set(a, g.h, 0); G.me.arms = sw < 0.5 ? 0.42 : 0.24;
    if (P) { const [x, z] = spot(g, P[0], P[1]), low = P[0] < 31 && Math.abs(P[1]) < 1.7 ? y! : this.L.height(x, z); this.ball.visible = this.spotM.visible = true; this.ball.position.set(x, low + P[2] + 0.06, z); this.spotM.position.set(x, low + 0.03, z); }
    if (G.ph === 'ball' && !G.swung) { const left = G.b.T - G.pt, at = G.at(G.b.T), [x, z] = spot(g, CRK.bat, at[1]), k = Math.max(0.55, 0.62 + Math.max(0, left) * 2.6), now = Math.abs(left) < CRK.win * 0.6; this.ring.visible = left > -CRK.win; this.ring.position.set(x, y! + at[2] + 0.05, z); this.ring.rotation.y = g.h; this.ring.scale.setScalar(k); ((this.ring.material as any).color as THREE.Color).set(now ? 0x8fe07a : 0xffffff); }
  }
  private kabaddi(g: Pitch, G: Kabaddi | null, time: number) {
    const y = g.y + 0.26; if (G) { for (const o of G.def) this.one(g, o.d, o.q, o.d > KB.end + 0.9 ? null : y, o.h, time * 11 + o.u * 3, o.v > 0.1 ? 0.7 : 0, o.tag ? 0 : o.dart > 0.6 ? 0.85 : 0.4, G.down && Math.hypot(o.d - G.d, o.q - G.q) < 1.5 ? 0.7 : 0.18, o.tag ? new THREE.Color(0x8b9296) : BLUE); for (let i = 0; i < 3; i++) this.one(g, 1.2, -2.6 + i * 2.6, y, 0, 0, 0, 0.1 + Math.abs(Math.sin(time * 4 + i)) * (G.tags ? 0.7 : 0.1), 0, RED); }
    else for (let i = 0; i < 5; i++) this.one(g, 13 + (i % 2) * 1.2, -4 + i * 2, y, Math.PI + Math.sin(time * 0.4 + i) * 0.4, 0, 0, 0.08 + Math.sin(time + i) * 0.03, 0, BLUE);
    for (let i = 0; i < 6; i++) this.one(g, 3 + i * 2.7, i % 2 ? 7.1 : -7.1, null, i % 2 ? -Math.PI / 2 : Math.PI / 2, 0, 0, G?.tags ? 0.6 + Math.sin(time * 9 + i) * 0.3 : 0.1, 0, i + 1, 0.8 + (i % 3) * 0.1);
  }
  private sky(G: Sky, time: number) { for (const p of G.pl) { if (p.off > 0) continue; const c = this.step[p.k], drop = p.k === 'crate' && p.t > 0.3 ? Math.sin(time * 60) * 0.03 : 0; c.add(p.x + drop, p.y, p.z, p.a, 1, 1, 1, 0, 1, 1, 1, 0); if (p.coin) this.coin.add(p.x, p.y + 1 + Math.sin(time * 2 + p.i) * 0.08, p.z, time * 2 + p.i, 1, 1, 1, 0, 1, 1, 1, 0); } }
  private chai(g: Pitch, G: Chai | null, time: number, _dt: number) {
    const y = g.y + 0.05; if (!G) { this.one(g, CH.d, 0.2, y, 0, 0, 0, 0.3 + Math.sin(time * 2) * 0.05, 0, 3); this.one(g, 6.2, -0.8, y, Math.PI, 0, 0, 0.4, 0, 1); this.one(g, 6.3, 0.9, y, Math.PI, 0, 0, 0.12, 0, 4); return; }
    const put = (d: number, q: number) => { const [x, z] = spot(g, d, q); this.cups.add(x, y + 1.05, z, 0, 1.5, 1.5, 1.5, 0, 1, 1, 1, 0); }; put(4.5, 0.62);
    for (const c of G.who) { const away = c.ok || c.cross ? c.bye : 0, q = (c.s - 1) * 1.45, d = 5.75 + c.d * 5 + away * 2.4, happy = c.ok && c.bye < 0.7; this.one(g, d, q + away * (c.s - 1) * 0.6, y, happy || !away ? Math.PI : 0, time * 9 + c.i, away > 0.3 || c.d > 0 ? 0.55 : 0, c.ok ? 0.45 : c.wait < 8 ? 0.3 + Math.sin(time * 8) * 0.12 : 0.05, 0, c.i + 1); }
  }
  /** make everything visible for a moment, so it is ready to draw before you need it */
  warm(on: boolean) { if (on) { for (const m of [this.ball, this.spotM, this.ring, this.bat, this.rides.bike!]) m.visible = true; this.folk.add(0, -900, 0, 0, 0, 0, 0, 0, RED); this.folk.done(); this.cups.add(0, -900, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0); this.cups.done(); } else this.idle(); }
}

