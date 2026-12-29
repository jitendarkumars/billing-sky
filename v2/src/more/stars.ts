// Lying on the grass under the real sky: look at the next star, and the picture draws itself.
import * as THREE from 'three/webgpu';
import { FIELD } from '../core/land.ts';
import { bestMonth, evening, FIGURES, isUp, Joiner, ray, STARS, stand, starTime, type Figure } from '../game/stars.ts';
import type { Season } from '../game/weather.ts';
import { FIG, MONTHS, W } from '../tales/stars.ts';
import { WORSHIP } from '../tales/towns.ts';
import { btn, esc, icon, put, row, town, tx, type D, type Hooks, type Part } from './part.ts';
const FAR = 7000, HOT: Record<string, number> = { antares: 0xff9a6a, aldebaran: 0xffb27a, betelgeuse: 0xffa878, arcturus: 0xffc890, rigel: 0xc4d8ff, spica: 0xc4d8ff, sirius: 0xdfeaff, vega: 0xd8e6ff }, IDS = Object.keys(STARS), LINES = 24, SEASON: Season[] = ['winter', 'winter', 'summer', 'summer', 'summer', 'summer', 'rains', 'rains', 'rains', 'autumn', 'autumn', 'winter'];
type Vec = { set(x: number, y: number, z: number): unknown };
export class StarsPart implements Part {
  readonly id = 'stars'; readonly icon = 'night' as const; readonly name = W.name; readonly about = W.about; on = false; J: Joiner | null = null; az = 0; alt = 40; lens = 60; private d: D; private X: Hooks; private f: Figure | null = null; private lst = 0; private at = { x: 0, y: 0, z: 0 }; private va = 0; private vb = 0; private g: THREE.Group | null = null; private dots!: THREE.InstancedMesh; private lines!: THREE.InstancedMesh; private ring!: THREE.Mesh; private eye!: THREE.Mesh; private o = new THREE.Object3D(); private e = new THREE.Vector3(); private done = false; private mid: [number, number] = [0, 0];
  constructor(d: D, X: Hooks) { this.d = d; this.X = X; }
  private get S() { return this.d.save.more.sky; }
  badge() { return `${icon.star}${this.S.length}/${FIGURES.length}`; }
  private get open() { return this.X.open && !WORSHIP.has(this.d.here); }
  get still() { return this.on; } get eyes() { return this.on; }
  private month(f: Figure) { const { lat, lon } = this.X.spot, now = new Date(Date.now() + 5.5 * 36e5), t = evening(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()); return isUp(f, lat, starTime(t, lon)) ? { t, tonight: true, m: now.getUTCMonth() } : (m => m < 0 ? null : { t: evening(now.getUTCFullYear(), m), tonight: false, m })(bestMonth(f, lat, lon, now.getUTCFullYear())); }
  private build() {
    if (this.g) return; const g = this.g = new THREE.Group(), mat = (color: number) => { const m = new THREE.MeshBasicNodeMaterial({ color, side: THREE.DoubleSide, depthWrite: false }); m.fog = false; return m; };
    this.dots = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14), mat(0xffffff), IDS.length); IDS.forEach((k, i) => this.dots.setColorAt(i, new THREE.Color(HOT[k] ?? 0xf4f6ff))); this.lines = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat(0xffc85a), LINES); this.ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40), mat(0xffb52e)); this.eye = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 32), mat(0xffffff));
    for (const q of [this.dots, this.lines, this.ring, this.eye]) { q.frustumCulled = false; g.add(q); } g.visible = false; this.d.scene.add(g);
  }
  act(v: string) { if (v.startsWith('look ')) this.run(v.slice(5)); else if (v === 'leh' && this.X.go('leh', 'stars')) this.X.page('stars'); }
  run(id: string) {
    const f = FIGURES.find(q => q.id === id); if (!f) { this.X.page('stars'); return; } if (!this.open) { this.X.page('stars:holy'); return; } const w = this.month(f), q = this.d.G.open(FIELD.x, FIELD.z, 12, 260, 14, 2); if (!w || !q) { this.X.page(w ? 'stars:flat' : 'stars'); return; }
    this.build(); this.X.only(this); this.X.lend({ season: SEASON[w.m], kind: 'clear', hour: 'night' }); this.d.onFoot(); this.d.put(q[0], q[1], 0); this.at = { x: q[0], y: this.d.p.y + 0.9, z: q[1] }; const { lat, lon } = this.X.spot; this.lst = starTime(w.t, lon); this.f = f; this.J = new Joiner(f, lat, this.lst); this.done = false; this.J.onStar = n => this.d.sound.beep('good', n % 5);
    const D = this.J.dirs, c = D.reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], [0, 0, 0]), l = Math.hypot(...(c as [number, number, number])), size = Math.max(...D.map(b => Math.acos(Math.min(1, (b[0] * c[0] + b[1] * c[1] + b[2] * c[2]) / l)))) * 114.6, asp = Math.max(0.4, this.d.cam.aspect), wide = 2 * Math.atan(Math.tan(size * 1.25 / 114.6) / asp) * 57.3; this.alt = Math.asin(c[1] / l) * 57.3; this.az = Math.atan2(c[0], -c[2]) * 57.3; this.va = this.vb = 0; this.lens = Math.max(16, Math.min(78, Math.max(size * 1.7, wide))); this.mid = [this.az, this.alt];
    this.J.near = Math.max(0.5, Math.min(2.6, this.lens * 0.045)); this.on = true; document.body.classList.add('kiting', 'starry'); this.stars(); this.X.snap(); this.d.ui.toast(tx(W.keys), icon.night);
  }
  private put(o: THREE.Object3D, d: readonly number[], r = FAR) { return o.position.set(this.at.x + d[0] * r, this.at.y + d[1] * r, this.at.z + d[2] * r); }
  private stars() { const { lat } = this.X.spot, k = this.lens / 60; this.e.set(this.at.x, this.at.y, this.at.z); IDS.forEach((id, i) => { const s = STARS[id], q = stand(s, lat, this.lst), z = q.alt > 2 ? FAR * (0.0021 + 0.00062 * Math.max(0, 4 - s.m)) * Math.sqrt(k) : 0.001; this.put(this.o, ray(q.alt, q.az)); this.o.lookAt(this.e); this.o.scale.setScalar(z); this.o.updateMatrix(); this.dots.setMatrixAt(i, this.o.matrix); }); this.dots.instanceMatrix.needsUpdate = true; }
  pad(dt: number, i: { steer: number; go: number; brake: number }) {
    const J = this.J; if (!J) return; if (this.done) { const e = 1 - Math.exp(-dt * 2.5); this.az += ((this.mid[0] - this.az + 540) % 360 - 180) * e; this.alt += (this.mid[1] - this.alt) * e; return; } const near = J.off(this.dir) < J.near * 2.2 ? 0.45 : 1, sp = this.lens * 0.75 * near, k = 1 - Math.exp(-dt * 9), flat = Math.max(0.3, Math.cos(this.alt / 57.3)); this.va += (i.steer * sp / flat - this.va) * k; this.vb += ((i.go - i.brake) * sp - this.vb) * k; this.az += this.va * dt; this.alt = Math.max(4, Math.min(82, this.alt + this.vb * dt)); J.tick(dt, this.dir); if (J.done) this.finish();
  }
  private get dir() { return ray(this.alt, this.az); }
  private finish() { this.done = true; const f = this.f!; if (!this.S.includes(f.id)) { this.S.push(f.id); this.d.quest.earn(60); this.d.keep(); } this.d.sound.bells(523, 659, 784, 1047); setTimeout(() => { if (!this.on || this.f !== f || !this.done) return; this.stop(); this.X.page('stars:done:' + f.id); }, 2600); }
  drag(x: number, y: number) { if (this.done) return; this.az += x * this.lens * 1.6; this.alt -= y * this.lens * 1.6; }
  shot(eye: Vec, aim: Vec) { if (!this.on) return false; const d = this.dir, a = this.at; eye.set(a.x, a.y, a.z); aim.set(a.x + d[0] * 50, a.y + d[1] * 50, a.z + d[2] * 50); return true; }
  update(time: number) {
    if (this.g) this.g.visible = this.on; const J = this.J, f = this.f; if (!this.on || !J || !f) return; const o = this.o, k = this.lens / 60; this.e.set(this.at.x, this.at.y, this.at.z); const lat = this.X.spot.lat, D = (id: string) => { const q = stand(STARS[id], lat, this.lst); return ray(q.alt, q.az); }; const l: [string, string][] = f.join.slice(1, J.i).map((b, i) => [f.join[i], b]); if (J.done) l.push(...f.also ?? []);
    l.slice(0, LINES).forEach(([a, b], i) => { const p = D(a), q = D(b), m = [0, 1, 2].map(n => (p[n] + q[n]) / 2), v = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), len = v.length() * FAR, z = new THREE.Vector3(-m[0], -m[1], -m[2]).normalize(), y = v.normalize(), x = new THREE.Vector3().crossVectors(y, z).normalize(); o.matrix.makeBasis(x.multiplyScalar(FAR * 0.0022 * k), y.multiplyScalar(len * 0.93), z).setPosition(this.at.x + m[0] * FAR, this.at.y + m[1] * FAR, this.at.z + m[2] * FAR); this.lines.setMatrixAt(i, o.matrix); }); this.lines.count = Math.min(LINES, l.length); this.lines.visible = !!l.length; this.lines.instanceMatrix.needsUpdate = true;
    this.ring.visible = !J.done; if (!J.done) { this.put(this.ring, J.dirs[J.i], FAR * 0.98); this.ring.lookAt(this.e); this.ring.scale.setScalar(FAR * k * (0.026 + Math.sin(time * 5) * 0.003 - 0.012 * Math.min(1, J.rest / 0.45))); } this.eye.visible = !J.done; this.put(this.eye, this.dir, FAR * 0.95); this.eye.lookAt(this.e); this.eye.scale.setScalar(FAR * k * 0.011);
    if (this.d.live()) this.d.ui.drill({ t: tx(FIG[f.id].n), s: J.done ? tx(W.done) : put(W.hud, { n: J.i + 1, m: J.dirs.length }), i: 'night', n: 0, of: 1, part: J.i / J.dirs.length });
  }
  left() { this.stop(); }
  stop() { if (!this.on) return; this.on = false; this.J = null; if (this.g) this.g.visible = false; document.body.classList.remove('kiting', 'starry'); this.X.lend(null); this.d.ui.drill(null); this.X.snap(); this.X.stop(); }
  title(a: string) { return a.startsWith('done:') && FIG[a.slice(5)] ? tx(FIG[a.slice(5)].n) : tx(W.name); }
  html(a: string): string {
    const why = `<section><h3>${tx(W.dark)}</h3><p class="note">${tx(W.why)}</p></section>`, F = FIG[a.slice(5)]; if (a.startsWith('done:') && F) return `<section class="won"><p class="lead"><b>${tx(F.s)}</b></p><p class="note">${tx(F.f)}</p>${btn('open', tx(W.more), 'main', icon.night).replace('data-v="open"', 'data-v="open stars"')}</section>${why}`;
    if (a === 'holy' || a === 'flat' || !this.open) return `<section><p class="lead">${tx(a === 'flat' ? W.flat : W.holy)}</p>${btn('stars leh', tx(W.leh), 'main', icon.night)}</section>${why}`;
    const l = FIGURES.map(f => ({ f, w: this.month(f) })), li = (q: typeof l[number]) => { const t = FIG[q.f.id], got = this.S.includes(q.f.id); return row({ cls: got ? 'done' : '', ic: got ? icon.check : icon.star, t: tx(t.n), s: tx(t.s) + (q.w ? q.w.tonight ? '' : ', ' + put(W.best, { m: tx(MONTHS[q.w.m]) }) : ', ' + tx(W.never)), end: q.w ? `<button class="btn go" data-do="more" data-v="stars look ${q.f.id}">${tx(W.look)}</button>` : '' }); }, now = l.filter(q => q.w?.tonight), rest = l.filter(q => !q.w?.tonight);
    return `<section><p class="note">${put(W.how, { p: esc(town(this.d, this.d.here)) })}</p>${now.length ? `<h3>${tx(W.now)}</h3><ol>${now.map(li).join('')}</ol>` : ''}</section>${rest.length ? `<section><h3>${tx(W.other)}</h3><ol>${rest.map(li).join('')}</ol></section>` : ''}${why}`;
  }
}
