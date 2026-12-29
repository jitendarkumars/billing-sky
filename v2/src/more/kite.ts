// The kite in the world: you stand on open ground and look up along the string.
import * as THREE from 'three/webgpu';
import { FIELD } from '../core/land.ts';
import { KiteRun } from '../game/kite.ts';
import { W } from '../tales/kite.ts';
import { WORSHIP } from '../tales/towns.ts';
import { btn, clock, icon, put, stars, tx, type D, type Hooks, type Part } from './part.ts';
const FAR = 90, PALS = 4, SEG = 10, TINT = [0xff5a3c, 0x3fa7e0, 0xffc02e, 0x7ac74f, 0xd95fb0];
export class KitePart implements Part {
  readonly id = 'kite'; readonly icon = 'kite' as const; readonly name = W.name; readonly about = W.about; on = false; K: KiteRun | null = null; private d: D; private X: Hooks; private g: THREE.Group | null = null; private kites!: THREE.InstancedMesh; private flock!: THREE.InstancedMesh; private ring!: THREE.Mesh; private line!: THREE.LineSegments; private at = { x: 0, y: 0, z: 0, h: 0 }; private got: { n: number; stars: number; shy: number; pts: number } | null = null; private o = new THREE.Object3D(); private v = new THREE.Vector3(); private e = new THREE.Vector3();
  constructor(d: D, X: Hooks) { this.d = d; this.X = X; }
  private get S() { return this.d.save.more.kite; }
  badge() { const s = this.S; return s.plays ? `${icon.star}${s.stars}/3` : ''; }
  private get open() { return this.X.open && !WORSHIP.has(this.d.here); }
  get still() { return this.on; }
  private build() {
    if (this.g) return; const g = this.g = new THREE.Group(), pos: number[] = [], col: number[] = [], tri = (p: number[], c: number) => { pos.push(...p); for (let i = 0; i < 3; i++) col.push(c, c, c); };
    // an Indian patang: a square on its corner with a small fin below, bamboo bow and spine
    tri([0, 1, 0, -1, 0.1, 0, 0, 0.1, 0], 1); tri([0, 1, 0, 0, 0.1, 0, 1, 0.1, 0], 0.72); tri([0, -0.9, 0, 0, 0.1, 0, -1, 0.1, 0], 0.72); tri([0, -0.9, 0, 1, 0.1, 0, 0, 0.1, 0], 1); tri([0, -0.8, 0.01, -0.3, -1.25, 0.01, 0.3, -1.25, 0.01], 0.5); for (const z of [-0.03, 0.03]) { tri([-0.025, 1, z, 0.025, 1, z, 0, -0.9, z], 0.12); tri([-1, 0.1, z, 0, 0.27, z, 0, 0.21, z], 0.12); tri([1, 0.1, z, 0, 0.21, z, 0, 0.27, z], 0.12); }
    const k = new THREE.BufferGeometry(); k.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); k.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); m.vertexColors = true; this.kites = new THREE.InstancedMesh(k, m, PALS + 1); TINT.forEach((c, i) => this.kites.setColorAt(i, new THREE.Color(c)));
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.5, -0.4, 0.1, 0, 0.4, 0.1, 0, 0, 0, -0.7, 0.4, 0.1, 0, -0.4, 0.1, 0, -0.3, 0.1, 0.25, -0.3, 0.1, -0.2, -2, 1, -0.3, 0.3, 0.1, 0.25, 2, 1, -0.3, 0.3, 0.1, -0.2], 3)); this.flock = new THREE.InstancedMesh(b, new THREE.MeshBasicNodeMaterial({ color: 0x3a3f4a, side: THREE.DoubleSide }), 6);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(7, 0.8, 6, 32), new THREE.MeshBasicNodeMaterial({ color: 0xffb52e })); const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((PALS + 1) * SEG * 6), 3)); this.line = new THREE.LineSegments(l, new THREE.LineBasicNodeMaterial({ color: 0xffffff }));
    for (const q of [this.kites, this.flock, this.ring, this.line]) { q.frustumCulled = false; g.add(q); } g.visible = false; this.d.scene.add(g);
  }
  act(v: string) { if (v === 'start') this.run(); else if (v === 'bir') { if (this.X.go('bir', 'kite start')) this.run(); } }
  run() {
    if (!this.open) { this.X.page('kite:holy'); return; } const q = this.d.G.open(FIELD.x, FIELD.z, 12, 260, 14, 2); if (!q) { this.X.page('kite:flat'); return; } this.build(); this.X.only(this); this.X.lend({ season: 'winter', kind: 'clear', hour: 'day' });
    let h = 0, low = 1e9; const y = this.d.L.height(q[0], q[1]); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; let top = 0; for (let r = 30; r <= 300; r += 30) top = Math.max(top, (this.d.L.height(q[0] + Math.sin(a) * r, q[1] + Math.cos(a) * r) - y) / r); if (top < low) { low = top; h = a; } }
    this.d.onFoot(); this.d.put(q[0], q[1], h); this.at = { x: q[0], y: this.d.p.y, z: q[1], h }; const c = this.d.cam; this.K = new KiteRun(FAR * Math.tan(c.fov * Math.PI / 360) * c.aspect * 0.76); this.got = null; this.on = true; document.body.classList.add('kiting'); const { ui, sound } = this.d; this.K.onRing = n => sound.beep('good', n % 5); this.K.onBirds = k => { ui.toast(tx(k === 'soon' ? W.soon : W.close), icon.bird); sound.beep(k === 'soon' ? 'bell' : 'bad'); }; ui.toast(tx(W.keys), icon.kite); this.X.snap();
  }
  pad(dt: number, i: { steer: number; go: number; brake: number }) { const K = this.K; if (!K || K.done) return; K.tick(dt, i.steer, i.go - i.brake); if (K.done) this.finish(); }
  private finish() { const K = this.K!, S = this.S, n = K.stars, pts = Math.max(0, n - S.stars) * 50 + K.got; S.stars = Math.max(S.stars, n); S.best = Math.max(S.best, K.got); S.plays++; this.d.quest.earn(pts); this.d.keep(); this.got = { n: K.got, stars: n, shy: K.shy, pts }; this.d.sound.bells(523, 659, 784, 1047); setTimeout(() => { if (!this.on) return; this.stop(); this.X.page('kite:done'); }, 700); }
  private place(x: number, y: number, r = FAR) { const s = Math.sin(this.at.h), c = Math.cos(this.at.h); return this.v.set(this.at.x + s * r - c * x, this.at.y + y, this.at.z + c * r + s * x); }
  shot(eye: { set(x: number, y: number, z: number): unknown }, aim: { set(x: number, y: number, z: number): unknown }) { if (!this.on) return false; const s = Math.sin(this.at.h), c = Math.cos(this.at.h); eye.set(this.at.x + s * 2, this.at.y + 2.1, this.at.z + c * 2); aim.set(this.at.x + s * FAR, this.at.y + 43, this.at.z + c * FAR); return true; }
  update(time: number) {
    if (this.g) this.g.visible = this.on; const K = this.K; if (!this.on || !K) return; const o = this.o, pos = this.line.geometry.attributes.position as THREE.BufferAttribute, s = Math.sin(this.at.h), c = Math.cos(this.at.h); this.e.set(this.at.x + s * 2, this.at.y + 2.1, this.at.z + c * 2); let n = 0;
    for (let i = 0; i <= PALS; i++) {
      const me = i === 0, side = (i % 2 ? -1 : 1) * (0.35 + 0.17 * i), x = me ? K.x : K.wide * side + Math.sin(time * (0.5 + i * 0.07) + i * 2) * 7, y = me ? K.y : 40 + i * 9 + Math.sin(time * 0.7 + i) * 6, r = me ? FAR : 118 + i * 10; o.position.copy(this.place(x, y, r)); o.lookAt(this.e); o.rotateZ(me ? -K.vx * 0.022 : Math.sin(time * 0.9 + i) * 0.25); o.scale.setScalar(me ? 5.4 : 4.6); o.updateMatrix(); this.kites.setMatrixAt(i, o.matrix); const kx = o.position.x, ky = o.position.y, kz = o.position.z;
      const h = this.place(me ? 0.5 : side * 60, me ? 1.1 : 0, me ? 3.2 : 40), hx = h.x, hy = me ? h.y : this.d.L.height(h.x, h.z) + 1.4, hz = h.z; for (let k = 0; k < SEG; k++) for (const u of [k / SEG, (k + 1) / SEG]) { const sag = Math.sin(u * Math.PI) * -5; pos.setXYZ(n++, hx + (kx - hx) * u, hy + (ky - hy) * u + sag * u, hz + (kz - hz) * u); }
    } pos.needsUpdate = true; this.kites.instanceMatrix.needsUpdate = true;
    this.ring.visible = !K.done; this.ring.position.copy(this.place(K.ring.x, K.ring.y)); this.ring.lookAt(this.e); this.ring.scale.setScalar(Math.min(1, K.ring.t * 4 + 0.1) * (1 + Math.sin(time * 5) * 0.03)); const b = K.birds; this.flock.visible = !!b; if (b) { for (let i = 0; i < 6; i++) { const row = Math.ceil(i / 2), sd = i % 2 ? 1 : -1; o.position.copy(this.place(b.x - b.dir * row * 4.5, b.y + b.up + sd * row * 2.6, FAR + row)); o.rotation.set(0, this.at.h - b.dir * Math.PI / 2, 0); o.scale.set(1.8, 1.8 * Math.sin(time * 9 + i), 1.8); o.updateMatrix(); this.flock.setMatrixAt(i, o.matrix); } this.flock.instanceMatrix.needsUpdate = true; }
    if (this.d.live() && !K.done) this.d.ui.drill({ t: tx(W.name), s: put(W.hud, { n: K.got, t: clock(Math.ceil(K.left)) }), i: 'kite', n: 0, of: 1, part: Math.round((1 - K.left / 75) * 40) / 40 });
  }
  left() { this.stop(); }
  stop() { if (!this.on) return; this.on = false; this.K = null; if (this.g) this.g.visible = false; document.body.classList.remove('kiting'); this.X.lend(null); this.d.ui.drill(null); this.X.snap(); this.X.stop(); }
  title(a: string) { return tx(a === 'done' ? W.done : W.name); }
  html(a: string): string {
    const why = `<section><h3>${tx(W.cotton)}</h3><p class="note">${tx(W.why)}</p></section>`; if (a === 'done' && this.got) { const g = this.got; return `<section class="won">${stars(g.stars)}<p class="lead">${put(W.res, { n: g.n })}</p><p class="note">${g.shy ? put(W.shy, { n: g.shy }) : tx(W.kind)}</p>${g.pts ? `<p class="total">${icon.star}<b>+${g.pts}</b></p>` : ''}${btn('kite start', tx(W.again), 'main', icon.kite)}<p class="note">${tx(W.pick)}</p></section>${why}`; }
    if (a === 'holy' || a === 'flat' || !this.open) return `<section><p class="lead">${tx(a === 'flat' ? W.flat : W.holy)}</p>${btn('kite bir', tx(W.bir), 'main', icon.kite)}</section>${why}`;
    return `<section><p class="note">${tx(W.day)}</p>${btn('kite start', tx(W.start), 'main', icon.kite)}<p class="note">${tx(W.keys)}${this.S.best ? ' ' + put(W.best, { n: this.S.best }) : ''}</p></section>${why}`;
  }
}
