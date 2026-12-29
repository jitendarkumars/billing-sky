// The people and things of a story: a few plain shapes that share one material, so they cost a phone almost nothing.
import * as THREE from 'three/webgpu';
import type { Land } from '../core/land.ts';
import type { Actor, Item, Story } from '../game/story.ts';
import type { Look } from '../tales/types.ts';
import { paint, Shape } from './look.ts';
import { PilotView, type Body } from './pilot.ts';

const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z), SKIN = 0xb77b56;
type Doll = { g: THREE.Group; legs: THREE.Mesh[]; arms: THREE.Mesh[]; four: boolean; bob: number };
export class Cast {
  readonly group = new THREE.Group(); private mat = paint(); private paper = paint(); private L: Land; private who: Record<string, Look>; private dolls = new Map<string, Doll>(); private things = new Map<string, THREE.InstancedMesh>(); private wing: PilotView | null = null; private body: Body = { x: 0, y: 0, z: 0, heading: 0, speed: 17, mode: 'fly', bank: 0, brake: 0, bar: 0, wing: 1, stride: 0 }; private ring: THREE.Mesh; private puffs: THREE.InstancedMesh; private waves: THREE.InstancedMesh; private mic: THREE.Mesh; private M = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private s = new THREE.Vector3(); private v = new THREE.Vector3();
  constructor(L: Land, who: Record<string, Look>) {
    this.L = L; this.who = who; this.paper.side = THREE.DoubleSide; const glow = new THREE.MeshBasicNodeMaterial({ color: 0xffb52e }); this.ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.08, 6, 36).rotateX(Math.PI / 2), glow); this.ring.visible = false;
    const cloud = new THREE.MeshLambertNodeMaterial({ color: 0xff7a1f, transparent: true, opacity: 0.55, depthWrite: false }); this.puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), cloud, 14); this.puffs.frustumCulled = false; this.puffs.visible = false; this.waves = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.03, 5, 40).rotateX(Math.PI / 2), glow, 3); this.waves.frustumCulled = false; this.waves.visible = false;
    this.mic = new THREE.Mesh(new Shape().box(0.42, 0.26, 0.24, 0, 0, 0, 0x8a4a2c).box(0.36, 0.16, 0.02, 0, 0.05, 0.12, 0xf0e2c0).cyl(0.06, 0.06, 0.03, -0.09, 0.27, 0, 0xd9a53a, 10).cyl(0.06, 0.06, 0.03, 0.09, 0.27, 0, 0xd9a53a, 10).cyl(0.015, 0.015, 0.8, 0.34, 0, 0, 0x2a2d35, 6).ball(0.07, 0.34, 0.86, 0, 0x4a4f5c).build(), this.mat); this.mic.castShadow = true; this.mic.visible = false; this.group.add(this.ring, this.puffs, this.waves, this.mic);
  }
  private doll(id: string): Doll {
    let d = this.dolls.get(id); if (d) return d; const w = this.who[id], g = new THREE.Group(), part = (s: Shape, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(s.build(), this.mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; }, legs: THREE.Mesh[] = [], arms: THREE.Mesh[] = [];
    if (w.head === 'goat' || w.head === 'monkey') {
      const goat = w.head === 'goat', c = w.coat, b = new Shape(); if (goat) { b.add(new THREE.CapsuleGeometry(0.2, 0.5, 3, 8).rotateX(Math.PI / 2), c, at(0, 0.62, 0)).add(new THREE.CapsuleGeometry(0.09, 0.2, 3, 6).rotateX(-0.5), c, at(0, 0.84, 0.4)).add(new THREE.CapsuleGeometry(0.09, 0.14, 3, 6).rotateX(1.2), c, at(0, 1, 0.55)); for (const x of [-0.06, 0.06]) b.add(new THREE.ConeGeometry(0.028, 0.2, 5).rotateX(-0.6), 0x5a4a3a, at(x, 1.15, 0.44)).box(0.12, 0.05, 0.03, x * 2, 0.98, 0.45, c); b.box(0.05, 0.12, 0.05, 0, 0.78, 0.62, 0xd8d0be).box(0.05, 0.14, 0.04, 0, 0.68, -0.48, c).box(0.24, 0.17, 0.01, 0.02, 0.86, 0.68, 0xfff6e0); }
      else { b.add(new THREE.CapsuleGeometry(0.15, 0.3, 3, 8).rotateX(1.1), c, at(0, 0.5, 0)).ball(0.13, 0, 0.78, 0.24, c).ball(0.09, 0, 0.76, 0.32, 0xd9a58a).box(0.05, 0.5, 0.05, 0, 0.55, -0.32, c).box(0.2, 0.14, 0.01, 0.02, 0.6, 0.42, 0xfff6e0); }
      part(b); const y = goat ? 0.5 : 0.38; for (const [x, z] of goat ? [[-0.11, 0.24], [0.11, 0.24], [-0.11, -0.26], [0.11, -0.26]] : [[-0.1, 0.2], [0.1, 0.2], [-0.1, -0.12], [0.1, -0.12]]) legs.push(part(new Shape().cyl(0.03, 0.045, y, 0, -y, 0, goat ? 0xb9ae98 : c, 6), x, y, z)); d = { g, legs, arms, four: true, bob: 0 };
    } else {
      const b = new Shape(), coat = w.coat, legC = w.legs ?? 0x3a3f4d, hair = w.hair ?? 0x241a16, top = w.top ?? coat;
      if (w.robe) b.cyl(0.29, 0.2, 0.82, 0, 0.12, 0, w.robe, 10); b.add(new THREE.CapsuleGeometry(0.21, 0.34, 3, 10), coat, at(0, 1.16, 0)); if (w.robe && w.head !== 'cap' && w.head !== 'turban') b.add(new THREE.TorusGeometry(0.24, 0.055, 5, 12, Math.PI).rotateZ(0.7), w.head === 'scarf' ? top : 0xf0c84a, at(0, 1.18, 0.02));
      b.cyl(0.07, 0.07, 0.12, 0, 1.44, 0, SKIN).ball(0.155, 0, 1.63, 0, SKIN, 1.12).ball(0.028, 0, 1.62, 0.155, 0xa56a48); for (const x of [-0.055, 0.055]) b.ball(0.02, x, 1.655, 0.142, 0x1b1512);
      if (w.glasses) for (const x of [-0.06, 0.06]) b.add(new THREE.TorusGeometry(0.043, 0.009, 4, 12), 0x2a2420, at(x, 1.655, 0.155));
      if (w.phones) { b.add(new THREE.TorusGeometry(0.185, 0.018, 5, 16, Math.PI), 0x2a2d35, at(0, 1.66, 0)); for (const x of [-0.175, 0.175]) b.ball(0.062, x, 1.64, 0, 0xff8a3c, 1.15); }
      if (w.beard) b.ball(0.12, 0, 1.54, 0.055, w.beard, 1.1);
      if (w.head === 'turban') b.ball(0.2, 0, 1.76, -0.02, top, 0.68).ball(0.1, 0, 1.8, 0.1, top, 0.8); else if (w.head === 'helmet') b.ball(0.2, 0, 1.68, -0.03, 0x1d2027, 1).box(0.22, 0.05, 0.05, 0, 1.68, 0.14, 0x7fd0e8);
      else { b.ball(0.168, 0, 1.68, -0.035, hair, 1.02); if (w.head === 'cap') { b.cyl(0.165, 0.15, 0.09, 0, 1.72, 0, top, 12); if (id === 'billu' || id === 'tikkit' || id === 'dorje' || id === 'raja' || id === 'tony') b.box(0.2, 0.025, 0.13, 0, 1.73, 0.17, top); } if (w.head === 'bun') b.ball(0.085, 0, 1.72, -0.2, hair); if (w.head === 'hair') b.ball(0.07, 0, 1.6, -0.18, hair, 2.2); if (w.head === 'scarf') b.ball(0.19, 0, 1.68, -0.045, top, 1.06).cyl(0.2, 0.15, 0.2, 0, 1.38, -0.05, top, 10); }
      if (id === 'kamala') b.box(0.34, 0.3, 0.12, -0.3, 0.78, 0.05, 0x8a5a2c).box(0.03, 0.6, 0.02, -0.14, 1.02, 0.2, 0x8a5a2c); part(b);
      for (const x of [-0.1, 0.1]) legs.push(part(new Shape().add(new THREE.CapsuleGeometry(0.08, 0.6, 3, 6), w.robe ?? legC, at(0, -0.38, 0)).box(0.12, 0.08, 0.26, 0, -0.82, 0.05, 0x3a2a20), x, 0.83, 0)); if (w.robe) for (const l of legs) l.scale.set(0.8, 1, 0.8);
      for (const x of [-0.27, 0.27]) arms.push(part(new Shape().add(new THREE.CapsuleGeometry(0.06, 0.42, 3, 6), coat, at(0, -0.22, 0)).ball(0.06, 0, -0.52, 0, SKIN), x, 1.37, 0)); d = { g, legs, arms, four: false, bob: Math.random() * 6 };
      if (w.size) g.scale.setScalar(w.size);
    }
    g.visible = false; this.group.add(g); this.dolls.set(id, d); return d;
  }
  /** one person standing somewhere, for the village friends; `talk` lifts a hand */
  stand(id: string, x: number, y: number, z: number, h: number, time: number, talk = 0) { this.group.visible = true; const d = this.doll(id); this.walkers({ id, x, y, z, h, v: 0, walked: 0 } as Actor, d, time, 0); if (d.arms[1]) d.arms[1].rotation.x -= talk * (2.3 + Math.sin(time * 7) * 0.2); }
  private thing(k: string): THREE.InstancedMesh {
    let m = this.things.get(k); if (m) return m; const s = new Shape(); if (k === 'key') s.add(new THREE.TorusGeometry(0.13, 0.035, 6, 14), 0xd9a53a, at(0, 0.18, 0)).box(0.05, 0.36, 0.05, 0, -0.32, 0, 0xd9a53a).box(0.13, 0.05, 0.05, 0.07, -0.3, 0, 0xd9a53a).box(0.1, 0.05, 0.05, 0.06, -0.2, 0, 0xd9a53a);
    else if (k === 'bottle') s.cyl(0.09, 0.09, 0.3, 0, -0.15, 0, 0x6fc3e0, 8).cyl(0.08, 0.035, 0.1, 0, 0.15, 0, 0x6fc3e0, 8).cyl(0.04, 0.04, 0.05, 0, 0.25, 0, 0xe8543f, 8); else if (k === 'basket') s.cyl(0.2, 0.3, 0.34, 0, -0.2, 0, 0xb07a3c, 10).ball(0.27, 0, 0.12, 0, 0x4f9a3c, 0.5); else if (k === 'gate') s.add(new THREE.TorusGeometry(20, 1.5, 8, 40), 0xffb52e); else { s.box(0.42, 0.52, 0.012, 0, -0.26, 0, 0xfff3d2); for (let i = 0; i < 4; i++) s.box(0.28, 0.025, 0.02, 0, 0.12 - i * 0.1, 0, 0x8a6a4a); }
    m = new THREE.InstancedMesh(s.build(), k === 'gate' || k === 'scrap' ? this.paper : this.mat, 8); m.frustumCulled = false; m.visible = false; this.group.add(m); this.things.set(k, m); return m;
  }
  /** the ones besides the main person: whoever you spoke to before */
  private walkers(a: Actor, d: Doll, time: number, dt: number) {
    d.g.visible = true; d.g.position.set(a.x, a.y + (a.v > 0.3 ? Math.abs(Math.sin(a.walked * 2.2)) * 0.04 : 0), a.z); d.g.rotation.y = a.h; const go = Math.min(1, a.v / 1.5), k = Math.sin(a.walked * (d.four ? 5 : 2.2)) * go * Math.min(0.85, 0.35 + a.v * 0.11); void dt;
    d.legs.forEach((l, i) => { l.rotation.x = (d.four ? i % 3 ? -1 : 1 : i ? -1 : 1) * k; }); d.arms.forEach((l, i) => { l.rotation.x = (i ? 1 : -1) * k * 0.9 + Math.sin(time * 1.7 + d.bob + i) * 0.04; l.rotation.z = (i ? 1 : -1) * 0.12; });
  }
  /** a hand up while they speak */
  speaking = ''; private speak = 0;
  /** draws what the story holds; null hides it all */
  update(S: Story | null, eye: THREE.Vector3, time: number, dt: number) {
    this.group.visible = !!S; if (!S) return; for (const d of this.dolls.values()) d.g.visible = false; for (const m of this.things.values()) m.visible = false; if (this.wing) this.wing.group.visible = false; const s = S.step;
    if (S.who && !S.who.fly && Math.hypot(S.who.x - eye.x, S.who.z - eye.z) < 1400) { const d = this.doll(S.who.id); this.walkers(S.who, d, time, dt); this.speak += ((this.speaking === S.who.id ? 1 : 0) - this.speak) * Math.min(1, dt * 6); if (d.arms[1] && this.speak > 0.02) { d.arms[1].rotation.x -= this.speak * (1.1 + Math.sin(time * 5) * 0.16); } }
    for (const q of S.old) if (q.id !== S.who?.id || S.who.fly) { const d = this.doll(q.id); this.walkers(q, d, time, dt); if (d.arms[1] && this.speaking === q.id) d.arms[1].rotation.x -= 1.1 + Math.sin(time * 5) * 0.16; }
    if (S.who?.fly) { const w = S.who; this.wing ??= (() => { const v = new PilotView([0x23262e, 0xc7315a, 0x23262e], 0x2b2f3a); this.group.add(v.group); return v; })(); const b = this.body; b.x = w.x; b.y = w.y; b.z = w.z; b.heading = w.h; b.bank = w.bank; this.wing.group.visible = true; this.wing.update(b, dt, time, 0); this.wing.group.rotation.set(0, w.h, 0); }
    if (S.items.length) { const m = this.thing(s.what!), sky = s.k === 'sky', gate = s.what === 'gate'; m.visible = true; m.count = S.items.length; S.items.forEach((i: Item, n) => this.item(m, i, n, sky, gate, time, S)); m.instanceMatrix.needsUpdate = true; }
    const spot = !S.done && (s.k === 'look' || s.k === 'drive' || s.k === 'hark' && s.snd === 'hush'); this.ring.visible = spot; if (spot) { const k = s.k === 'drive' ? 3.4 : 1; this.ring.position.set(S.spot[0], S.G.top(...S.spot) + 0.12 + Math.sin(time * 2.4) * 0.05, S.spot[1]); this.ring.scale.set(k, 1, k); }
    const heard = !S.done && s.k === 'hark' && S.loud > 0.93; this.mic.visible = heard; this.waves.visible = heard && s.snd !== 'hush'; if (heard) { const [x, z] = S.spot, y = S.G.top(x, z); this.mic.position.set(x, y + 0.02, z); if (s.snd !== 'hush') { for (let n = 0; n < 3; n++) { const k = (n / 3 + time * 0.38) % 1, r = 0.7 + k * 3.6; this.waves.setMatrixAt(n, this.M.makeScale(r, 1 - k * 0.7, r).setPosition(x, y + 0.25 + k * 0.25, z)); } this.waves.instanceMatrix.needsUpdate = true; } }
    this.puffs.visible = !!S.smoke; if (S.smoke) { const [x, z] = S.smoke, y = this.L.height(x, z), far = Math.hypot(x - eye.x, z - eye.z), big = 1 + Math.min(3.2, far / 700); for (let n = 0; n < 14; n++) { const k = (n / 14 + time * 0.045) % 1, r = (0.6 + k * 7) * big * Math.min(1, (1 - k) * 4); this.puffs.setMatrixAt(n, this.M.makeScale(r, r, r).setPosition(x + 4 + k * k * 26 * big + Math.sin(n * 2.4 + time * 0.3) * k * 3, y + 1 + k * 46 * big, z + 3 + Math.cos(n * 1.7) * k * 4)); } this.puffs.instanceMatrix.needsUpdate = true; }
  }
  private item(m: THREE.InstancedMesh, i: Item, n: number, sky: boolean, gate: boolean, time: number, S: Story) {
    const next = S.items.findIndex(q => !q.got), size = i.got ? 0 : gate ? (n === next ? 1 : 0.72) : sky ? 9 : 1.35; if (gate) { const p = S.items[n - 1], q = S.items[n + 1] ?? i, a = Math.atan2(q.x - (p ?? i).x, q.z - (p ?? i).z); this.e.set(0, a, 0); } else this.e.set(sky ? 0.5 + Math.sin(time * 1.3 + n) * 0.5 : 0, time * (sky ? 0.7 : 1.4) + n, sky ? Math.sin(time + n * 2) * 0.4 : 0);
    m.setMatrixAt(n, this.M.compose(this.v.set(i.x, i.y + (gate ? 0 : sky ? Math.sin(time * 0.9 + n) * 2 : 0.75 + Math.sin(time * 2 + n) * 0.08), i.z), this.q.setFromEuler(this.e), this.s.setScalar(size)));
  }
  /** shapes and shaders made ready before they are needed */
  async warm(S: Story, R: THREE.WebGPURenderer, cam: THREE.Camera, scene: THREE.Scene) { for (const s of S.tale.steps) { if (s.who) this.doll(s.who); if (s.what) this.thing(s.what); } const all = [...[...this.dolls.values()].map(d => d.g), ...this.things.values(), this.puffs, this.ring, this.waves, this.mic], was = all.map(o => o.visible); this.group.visible = true; for (const o of all) o.visible = true; try { await R.compileAsync(this.group, cam, scene); } catch (e) { console.info(e); } all.forEach((o, i) => { o.visible = was[i]; }); }
}
