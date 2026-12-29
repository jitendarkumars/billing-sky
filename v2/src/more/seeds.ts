// Sowing from the air, and the trees that come of it.
import * as THREE from 'three/webgpu';
import { makeRng } from '../core/land.ts';
import type { Landing } from '../game/flight.ts';
import { BALLS, HILLS, patches, sow, Sowing, stage, type Patch } from '../game/seeds.ts';
import { india } from '../game/weather.ts';
import { TREE, W } from '../tales/seeds.ts';
import { paint, Shape } from '../world/look.ts';
import { btn, esc, icon, put, row, town, tx, type D, type Hooks, type Part } from './part.ts';
const PEGS = 26, SIZES: ((s: Shape) => Shape)[] = [s => s.ball(0.16, 0, 0.05, 0, 0x7a5232, 0.8), s => s.cyl(0.03, 0.02, 0.35, 0, 0, 0, 0x6fae45, 4).box(0.3, 0.03, 0.12, 0, 0.34, 0, 0x7cc24f).box(0.12, 0.03, 0.3, 0, 0.38, 0, 0x7cc24f), s => s.cyl(0.05, 0.03, 1, 0, 0, 0, 0x7a5a3a, 5).ball(0.42, 0, 1.15, 0, 0x5f9f45, 1.2), s => s.cyl(0.12, 0.07, 2, 0, 0, 0, 0x6b4a2c, 5).ball(1.05, 0, 2.7, 0, 0x4f8f3e, 1.1).ball(0.7, 0.6, 2.2, 0.2, 0x5a9b45), s => s.cyl(0.24, 0.14, 3.4, 0, 0, 0, 0x5f4128, 6).ball(2, 0, 4.9, 0, 0x3f7f36, 0.95).ball(1.4, 1.3, 4, 0.4, 0x4b8d3e).ball(1.3, -1.2, 4.2, -0.5, 0x467f38)];
type Vec = { set(x: number, y: number, z: number): unknown };
export class SeedsPart implements Part {
  readonly id = 'seeds'; readonly icon = 'leaf' as const; readonly name = W.name; readonly about = W.about; on = false; R: Sowing | null = null; private d: D; private X: Hooks; private g: THREE.Group | null = null; private pegs!: THREE.InstancedMesh; private balls!: THREE.InstancedMesh; private mark!: THREE.Mesh; private o = new THREE.Object3D(); private C = new THREE.Color(); private key = ''; private aimT = 0; private grown: THREE.InstancedMesh[] = []; private mid: { x: number; z: number } | null = null; private made = ''; private end: { good: number; n: number } | null = null; private bare = false; private low = false;
  constructor(d: D, X: Hooks) { this.d = d; this.X = X; }
  private get day() { return india(new Date()).day; }
  private get S() { return this.d.save.more.seeds; }
  private get list() { return this.S[this.d.here] ?? []; }
  badge() { const n = Object.values(this.S).flat().filter(s => stage(s, this.day) > 0).length; return n ? `${icon.leaf}${n}` : ''; }
  private free = (x: number, z: number) => this.d.G.free(x, z, 3) && this.d.G.roads.away(x, z) > 9;
  private build() {
    if (this.g) return; const g = this.g = new THREE.Group(), m = (color: number) => new THREE.MeshBasicNodeMaterial({ color, side: THREE.DoubleSide }); this.pegs = new THREE.InstancedMesh(new THREE.ConeGeometry(2.6, 8, 5), m(0xffffff), PEGS * 3); for (let i = 0; i < PEGS * 3; i++) this.pegs.setColorAt(i, this.C.set(0x6fe08a)); this.balls = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.8, 1), m(0x8a5a34), BALLS); this.mark = new THREE.Mesh(new THREE.RingGeometry(9, 13, 32).rotateX(-Math.PI / 2), m(0xffb52e)); (this.mark.material as THREE.Material).depthTest = false; this.mark.renderOrder = 5; for (const q of [this.pegs, this.balls, this.mark]) { q.frustumCulled = false; g.add(q); } g.visible = false; this.d.scene.add(g);
  }
  /** what grows here now: one drawing for each size of plant */
  private grow() {
    const l = this.list, key = l.length + ':' + this.day + ':' + (l.at(-1)?.x ?? 0); if (key === this.made) return; this.made = key; for (const m of this.grown) { m.removeFromParent(); m.dispose(); m.geometry.dispose(); } this.grown = []; this.mid = null; if (!l.length) return;
    SIZES.forEach((f, k) => { const q = l.filter(s => stage(s, this.day) === k); if (!q.length) return; const m = new THREE.InstancedMesh(f(new Shape()).build(), paint(), q.length); m.castShadow = k > 2; q.forEach((s, i) => { this.o.position.set(s.x, this.d.L.height(s.x, s.z) - 0.05, s.z); this.o.rotation.set(0, (s.x * 7 + s.z) % 6.28, 0); this.o.scale.setScalar(0.85 + Math.abs(s.x * 13 + s.z * 7) % 30 / 100); this.o.updateMatrix(); m.setMatrixAt(i, this.o.matrix); }); m.computeBoundingSphere(); m.visible = false; this.grown.push(m); this.d.scene.add(m); });
    const best = l.filter(s => stage(s, this.day) >= 0).sort((a, b) => stage(b, this.day) - stage(a, this.day))[0]; this.mid = best ? { x: best.x, z: best.z } : null;
  }
  act(v: string) { const [k, a] = v.split(' '); if (k === 'start') this.run('start'); else if (k === 'see') this.see(); else if (k === 'go' && Object.hasOwn(HILLS, a) && this.X.go(a, 'seeds start')) this.run('start'); }
  run(v: string) {
    if (v !== 'start' || !HILLS[this.d.here]) { this.X.page('seeds'); return; } const l = patches(this.d.L, makeRng(this.day % 9973 + 3), this.free); if (!l.length) { this.bare = true; this.X.page('seeds'); return; } this.build(); this.X.only(this); this.d.begin(); this.on = true; document.body.classList.add('sowing'); this.X.lend({ season: 'rains', kind: 'clear', hour: 'day' }); this.make(l); this.X.snap();
  }
  private make(l: Patch[]) { const R = this.R = new Sowing(this.d.L, l, this.day, this.free); this.key = ''; R.onDown = ok => { this.d.sound.beep(ok ? 'good' : 'bad', R.good.length % 5); this.d.ui.toast(tx(ok ? W.soil : W.miss), icon.leaf); }; l.forEach((q, n) => { for (let i = 0; i < PEGS; i++) { const a = i / PEGS * 6.283, x = q.x + Math.sin(a) * q.r, z = q.z + Math.cos(a) * q.r; this.o.position.set(x, this.d.L.height(x, z) + 4, z); this.o.rotation.set(0, 0, 0); this.o.scale.setScalar(1); this.o.updateMatrix(); this.pegs.setMatrixAt(n * PEGS + i, this.o.matrix); } }); this.pegs.count = l.length * PEGS; this.pegs.instanceMatrix.needsUpdate = true; }
  fresh() { this.grow(); if (this.on && this.R) { this.bank(); this.make(this.R.list); } }
  get tool() { const p = this.d.p; return this.on && this.R?.left && p.mode === 'fly' ? { t: tx(W.drop), i: 'leaf' as const } : null; }
  press() { const p = this.d.p; if (!this.tool || !this.R) return false; if (this.R.drop(p.x, p.y, p.z, p.vx, p.vz)) this.d.sound.beep('tap'); return true; }
  /** near a ring you look down, so the landing mark is easy to see */
  shot(eye: Vec, aim: Vec) {
    const p = this.d.p, q = this.on && this.R?.left && p.mode === 'fly' ? this.target : null, far = q ? Math.hypot(q.x - p.x, q.z - p.z) : 9e9; this.low = far < (this.low ? 520 : 380) && p.agl > 45; if (!this.low) return false;
    const s = Math.sin(p.heading), c = Math.cos(p.heading); eye.set(p.x - s * 26, p.y + 22, p.z - c * 26); aim.set(p.x - s * 4, p.y - 11, p.z - c * 4); return true;
  }
  get target() { const R = this.R, p = this.d.p; if (!this.on || !R?.left) return null; const q = R.list.filter(q => !R.full(q)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; return q ? { x: q.x, y: this.d.L.height(q.x, q.z) + 10, z: q.z } : null; }
  update(_: number, dt: number) {
    const { p, ui, cam } = this.d, R = this.R; if (this.g) this.g.visible = this.on; const near = !!this.mid && Math.hypot(cam.position.x - this.mid.x, cam.position.z - this.mid.z) < 2600 && !this.d.busy(); for (const m of this.grown) m.visible = near; if (!this.on || !R) return; const live = this.d.live(); if (live) R.tick(dt);
    const key = R.list.map(q => +R.full(q)).join(); if (key !== this.key) { const old = this.key; this.key = key; R.list.forEach((q, n) => { for (let i = 0; i < PEGS; i++) this.pegs.setColorAt(n * PEGS + i, this.C.set(R.full(q) ? 0xffffff : 0x6fe08a)); }); if (this.pegs.instanceColor) this.pegs.instanceColor.needsUpdate = true; if (old && R.left) ui.toast(tx(W.rest), icon.check); }
    R.balls.forEach((b, i) => { this.o.position.set(b.x, b.y, b.z); this.o.rotation.set(0, 0, 0); this.o.scale.setScalar(1); this.o.updateMatrix(); this.balls.setMatrixAt(i, this.o.matrix); }); this.balls.count = R.balls.length; this.balls.visible = !!R.balls.length; this.balls.instanceMatrix.needsUpdate = true;
    this.mark.visible = !!this.tool; if (this.mark.visible && (this.aimT -= dt) < 0) { this.aimT = 0.08; const [x, z] = R.aim(p.x, p.y - 1.2, p.z, p.vx, p.vz); this.mark.position.set(x, this.d.L.height(x, z) + 1.5, z); }
    if (live && p.mode !== 'walk' && p.mode !== 'crash') ui.drill({ t: tx(W.name), s: R.left ? put(W.hud, { n: R.left, g: R.good.length }) : tx(W.land), i: 'leaf', n: 0, of: 1, part: (BALLS - R.left) / BALLS });
  }
  /** what lies in good soil is kept, however the flight ends */
  private bank() { const R = this.R; if (!R) return 0; for (let i = 0; i < 1800 && R.balls.length; i++) { R.onDown = () => { }; R.tick(1 / 30); } const n = R.good.length; if (n) { this.S[this.d.here] = sow(this.list, R.good, this.day); R.good = []; this.d.quest.earn(n * 8); this.d.keep(); this.grow(); } return n; }
  landed(_: Landing) { const R = this.R; if (!this.on || !R) return false; const n = BALLS - R.left, good = this.bank(); if (!n) { this.stop(); return false; } this.end = { good, n }; setTimeout(() => { if (!this.on || this.R !== R) return; this.stop(); this.d.sound.bells(523, 659, 784); this.X.page('seeds:done'); }, 1100); return true; }
  crashed() { this.stop(); }
  private see() { const c = this.mid; if (!c) return; this.d.onFoot(); const q = this.d.G.open(c.x, c.z, 9, 90, 5, 6) ?? [c.x + 8, c.z + 8]; this.d.put(q[0], q[1], Math.atan2(c.x - q[0], c.z - q[1])); this.X.close(); this.X.snap(); }
  stop() { if (!this.on) return; this.bank(); this.on = false; document.body.classList.remove('sowing'); this.R = null; if (this.g) this.g.visible = false; this.X.lend(null); this.d.ui.drill(null); this.X.stop(); }
  title(a: string) { return tx(a === 'done' ? W.done : W.name); }
  html(a: string): string {
    const here = HILLS[this.d.here], l = this.list, n = [0, 1, 2, 3, 4].map(k => l.filter(s => stage(s, this.day) === k).length), trees = `<section><h3>${put(W.here, { p: esc(town(this.d, this.d.here)) })}</h3>${n.some(Boolean) ? `<ol>${[W.wait, W.s1, W.s2, W.s3, W.s4].map((t, k) => n[k] ? row({ cls: k ? 'done' : '', ic: icon[k ? 'leaf' : 'time'], t: put(t, { n: n[k] }), s: tx(TREE[here ?? 'oak']) }) : '').join('')}</ol>${btn('seeds see', tx(W.see), '', icon.leaf)}` : `<p class="note">${tx(W.none)}</p>`}</section>`, why = `<section><h3>${tx(W.real)}</h3><p class="note">${tx(W.why)}</p><p class="note">${tx(W.not)}</p></section>`;
    if (a === 'done' && this.end) return `<section class="won"><p class="lead">${put(W.res, { g: this.end.good, n: this.end.n })}</p>${this.end.good ? `<p class="total">${icon.star}<b>+${this.end.good * 8}</b></p><p class="note">${tx(W.come)}</p>` : ''}${btn('seeds start', tx(W.again), 'main', icon.leaf)}</section>${trees}${why}`;
    const rest = Object.keys(HILLS).filter(i => i !== this.d.here); return `${here ? `<section><p class="note">${this.bare ? tx(W.bare) : put(W.how, { t: tx(TREE[here]) })}</p>${this.bare ? '' : btn('seeds start', tx(W.start), 'main', icon.leaf)}</section>${trees}` : ''}<section><h3>${tx(W.all)}</h3><ol>${rest.map(i => { const k = (this.S[i] ?? []).filter(s => stage(s, this.day) > 0).length; return row({ cls: k ? 'done' : '', ic: icon.leaf, t: esc(town(this.d, i)), s: tx(TREE[HILLS[i]]) + (k ? `, ${k}` : ''), end: `<button class="btn go" data-do="more" data-v="seeds go ${i}">${tx(W.go)}</button>` }); }).join('')}</ol></section>${why}`;
  }
}
