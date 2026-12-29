// Hike and fly in the world: flags up the hill, litter to pick up, breath to watch, and the flight down.
import * as THREE from 'three/webgpu';
import type { Landing } from '../game/flight.ts';
import { at, Hike, layTrail, type Trail } from '../game/hike.ts';
import { HIKE as W } from '../tales/outing.ts';
import { paint, Shape } from '../world/look.ts';
import { btn, clock, icon, metres, put, row, stars, tx, type D, type Hooks, type Part } from './part.ts';
const FLAGS = 40, COLORS = [0x2f7fc1, 0xf6f1e6, 0xd8335a, 0x3b8f4c, 0xf0b92f];
export class HikePart implements Part {
  readonly id = 'hike'; readonly icon = 'boot' as const; readonly name = W.name; readonly about = W.about; on = false; H: Hike | null = null; private d: D; private X: Hooks; private T: Trail | null | undefined; private g: THREE.Group | null = null; private flags!: THREE.InstancedMesh; private bits!: THREE.InstancedMesh; private o = new THREE.Object3D(); private end: { n: number; pts: number; time: number; rest: boolean; bag: boolean; k: number; m: number } | null = null; private puff = 0; private over = false; private up = false;
  constructor(d: D, X: Hooks) { this.d = d; this.X = X; }
  private get S() { return this.d.save.more.hike; }
  badge() { const n = Object.values(this.S).reduce((a, q) => a + q, 0); return n ? `${icon.star}${n}` : ''; }
  private get trail() { if (this.T === undefined) this.T = layTrail(this.d.L, (x, z) => this.d.G.free(x, z, 1)); return this.T; }
  private build(T: Trail) {
    if (!this.g) { const g = this.g = new THREE.Group(), pole = new Shape().cyl(0.035, 0.03, 1.7, 0, -0.1, 0, 0xffffff, 5).add(new THREE.ConeGeometry(0.2, 0.62, 3).rotateZ(-Math.PI / 2).scale(1, 1, 0.12), 0xffffff, new THREE.Matrix4().makeTranslation(0.33, 1.38, 0)), bit = new Shape().cyl(0.09, 0.09, 0.3, 0, 0.02, 0, 0x7fc4e8, 8).cyl(0.045, 0.045, 0.1, 0, 0.32, 0, 0xf4ecd8, 6).box(0.34, 0.05, 0.26, 0.24, 0.01, 0.1, 0xd2402f); this.flags = new THREE.InstancedMesh(pole.build(), paint(), FLAGS); this.bits = new THREE.InstancedMesh(bit.build(), paint(), 8); for (const q of [this.flags, this.bits]) { q.frustumCulled = false; g.add(q); } this.flags.castShadow = true; this.d.scene.add(g); }
    const n = Math.min(FLAGS, Math.floor(T.len / 16)), C = new THREE.Color(); for (let i = 0; i < n; i++) { const [x, z, dx, dz] = at(T, (i + 0.5) / n * T.len), s = i % 2 ? 1.7 : -1.7, X = x + dz * s, Z = z - dx * s; this.o.position.set(X, this.d.G.top(X, Z), Z); this.o.rotation.set(0, Math.atan2(dx, dz) + 1.2, 0); this.o.scale.setScalar(1); this.o.updateMatrix(); this.flags.setMatrixAt(i, this.o.matrix); this.flags.setColorAt(i, C.set(COLORS[i % 5])); } this.flags.count = n; this.flags.instanceMatrix.needsUpdate = true; if (this.flags.instanceColor) this.flags.instanceColor.needsUpdate = true; this.litter();
  }
  private litter() { const H = this.H; if (!H) return; H.T.litter.forEach(([x, z], i) => { this.o.position.set(x, this.d.G.top(x, z), z); this.o.rotation.set(0, i * 1.7, 0); this.o.scale.setScalar(H.got.has(i) ? 0.0001 : 1.35); this.o.updateMatrix(); this.bits.setMatrixAt(i, this.o.matrix); }); this.bits.count = H.T.litter.length; this.bits.instanceMatrix.needsUpdate = true; }
  act(v: string) { if (v === 'start') this.run('start'); else if (v === 'bir' && this.X.go('bir', 'hike start')) this.run('start'); }
  run(v: string) {
    const T = this.trail; if (v !== 'start' || !T) { this.X.page('hike'); return; } this.X.only(this); this.d.onFoot(); const H = this.H = new Hike(T), [x, z, dx, dz] = at(T, 0); this.d.put(x, z, Math.atan2(dx, dz)); this.build(T); this.on = true; this.over = false; this.end = null; this.X.lend({ kind: 'clear', hour: 'day' }); this.X.bare('hike', T.p.map(q => ({ x: q[0], z: q[1], r: 6.5 })));
    H.onRest = () => { this.d.sound.beep('bad'); this.d.ui.toast(tx(W.rest), icon.boot); }; H.onFound = n => { this.d.sound.beep('good', n % 5); this.litter(); this.d.ui.toast(put(W.got, { n, m: T.litter.length }), icon.leaf); }; H.onTop = () => queueMicrotask(() => { if (!this.on || this.H !== H) return; this.d.sound.bells(523, 659, 784); this.up = true; this.d.begin(); this.up = false; this.d.ui.toast(tx(W.top), icon.wing); });
    this.X.close(); this.X.snap();
  }
  get target() { const H = this.H, p = this.d.p; if (!this.on || !H || H.up || p.mode !== 'walk') return null; const [x, z] = H.target; return { x, y: this.d.L.height(x, z) + 1.8, z }; }
  update(_: number, dt: number) {
    const H = this.H, { p, ui } = this.d; if (this.g) this.g.visible = this.on; if (!this.on || !H || !this.d.live() || this.over) return;
    if (!H.up) { if (p.mode !== 'walk') { this.stop(); return; } H.tick(dt, p.x, p.y - p.up, p.z, Math.abs(p.speed)); if (H.spent) p.speed = Math.min(p.speed, 1.5); if (H.breath < 0.3 && (this.puff -= dt) < 0) { this.puff = 1.5; this.d.sound.beep('tap', 0); } if (!H.up) ui.drill({ t: tx(W.hud), s: H.spent ? tx(W.rest) : put(W.left, { d: metres(H.T.len - H.far), n: H.got.size, m: H.T.litter.length }), i: 'boot', n: 0, of: 1, part: H.breath }); }
    else if (p.mode === 'fly' || p.mode === 'ready') ui.drill({ t: tx(p.mode === 'fly' ? W.fly : W.top), s: put(W.got, { n: H.got.size, m: H.T.litter.length }), i: 'wing', n: 0, of: 1, part: 1 });
  }
  landed(_: Landing) {
    const H = this.H; if (!this.on || !H?.up || this.over) return false; this.over = true; const n = H.stars, id = this.d.here, was = this.S[id] ?? 0, pts = 30 + Math.max(0, n - was) * 30; if (n > was) this.S[id] = n; this.d.quest.earn(pts); this.d.keep(); this.end = { n, pts, time: H.time, rest: !H.tired, bag: H.got.size >= H.T.litter.length, k: H.got.size, m: H.T.litter.length };
    setTimeout(() => { if (!this.on || this.H !== H) return; this.stop(); this.d.sound.bells(523, 659, 784); this.X.page('hike:end'); }, 1200); return true;
  }
  crashed() { this.stop(); } left() { if (!this.up) this.stop(); }
  stop() { if (!this.on) return; this.on = false; this.H = null; if (this.g) this.g.visible = false; this.X.bare('hike', null); this.X.lend(null); this.d.ui.drill(null); this.X.stop(); }
  title(a: string) { return tx(a === 'end' ? W.done : W.name); }
  html(a: string): string {
    const rule = `<section><h3>${tx(W.rule)}</h3><p class="note">${tx(W.why)}</p></section>`, e = this.end, ck = (ok: boolean, t: string, s = '') => row({ cls: ok ? 'done' : '', ic: ok ? icon.check : icon.close, t, s });
    if (a === 'end' && e) return `<section class="won">${stars(e.n)}<ol>${ck(true, tx(W.s1), put(W.time, { t: clock(e.time) }))}${ck(e.rest, tx(W.s2))}${ck(e.bag, tx(W.s3), `${e.k}/${e.m}`)}</ol><p class="total">${icon.star}<b>+${e.pts}</b></p>${btn('hike start', tx(W.again), 'main', icon.boot)}</section>${rule}`;
    const T = this.trail, s = this.S[this.d.here]; return T ? `<section><p class="note">${tx(W.how)}</p>${btn('hike start', tx(W.start), 'main', icon.boot)}<p class="note">${put(W.len, { d: metres(T.len), u: Math.round(T.up) })}</p>${s ? `<p class="note">${tx(W.best)} ${stars(s)}</p>` : ''}</section>${rule}` : `<section><p class="lead">${tx(W.flat)}</p>${btn('hike bir', tx(W.bir), 'main', icon.boot)}</section>${rule}`;
  }
}
