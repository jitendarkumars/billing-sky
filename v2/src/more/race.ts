// The sky race in the world: tall gates, four other gliders, and who is where.
import * as THREE from 'three/webgpu';
import type { Landing } from '../game/flight.ts';
import { lay, place, Racer, Rival, RIVALS, starsFor, type Track } from '../game/race.ts';
import { PEOPLE, W } from '../tales/race.ts';
import { WORSHIP } from '../tales/towns.ts';
import { paint, Shape } from '../world/look.ts';
import { lineShape, wingShape } from '../world/pilot.ts';
import { btn, clock, esc, icon, metres, put, row, stars, tx, type D, type Hooks, type Part } from './part.ts';
const POSTS = 18, TINT: [number, number, number][] = [[0xd8335a, 0xffd45a, 0x2a2f55], [0x7a3fa0, 0xffb0c8, 0xf4ecd8], [0x18a0a8, 0xfff2d0, 0xe2562c], [0x3b8f4c, 0xe8f0d0, 0xf0b92f]];
export class RacePart implements Part {
  readonly id = 'race'; readonly icon = 'fast' as const; readonly name = W.name; readonly about = W.about; on = false; T: Track | null | undefined; me: Racer | null = null; rivals: Rival[] = []; t = 0; private d: D; private X: Hooks; private g: THREE.Group | null = null; private planes: THREE.Group[] = []; private posts!: THREE.InstancedMesh; private ring!: THREE.Mesh; private ring2!: THREE.Mesh; private o = new THREE.Object3D(); private seen = -1; private acc = 0; private told = new Set<string>(); private hint = false; private end: { pos: number; time: number; best: boolean; pts: number; short: boolean; l: [string, string][] } | null = null; private over = false;
  constructor(d: D, X: Hooks) { this.d = d; this.X = X; }
  private get S() { return this.d.save.more.race; }
  badge() { const l = Object.values(this.S); return l.length ? `${icon.star}${l.reduce((a, q) => a + q.stars, 0)}` : ''; }
  private track() { if (this.T === undefined) this.T = WORSHIP.has(this.d.here) ? null : lay(this.d.L, this.d.air); return this.T; }
  private build() {
    if (this.g) return; const g = this.g = new THREE.Group(), m = paint(); m.side = THREE.DoubleSide; const lm = new THREE.LineBasicNodeMaterial({ color: 0x3a3f46, transparent: true, opacity: 0.45 }), ls = lineShape(false), man = new Shape().add(new THREE.CapsuleGeometry(0.3, 1, 4, 8).rotateX(1.35), 0x222c3a, new THREE.Matrix4().makeTranslation(0, 0.8, 0.3)).ball(0.2, 0, 1.55, 0, 0xf6f1e6).ball(0.27, 0, 1.1, 0, 0x2f6fbf, 1.3).build();
    for (const c of TINT) { const q = new THREE.Group(); q.rotation.order = 'YXZ'; q.add(new THREE.Mesh(wingShape(c, false), m), new THREE.LineSegments(ls, lm), new THREE.Mesh(man, m)); q.scale.setScalar(1.25); this.planes.push(q); g.add(q); }
    this.posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.5, 1.5, 1, 5), new THREE.MeshBasicNodeMaterial({ color: 0xffb52e, transparent: true, opacity: 0.75 }), POSTS); this.posts.frustumCulled = false; const tor = new THREE.TorusGeometry(1, 0.012, 5, 60).rotateX(Math.PI / 2); this.ring = new THREE.Mesh(tor, new THREE.MeshBasicNodeMaterial({ color: 0xffb52e })); this.ring2 = new THREE.Mesh(tor, new THREE.MeshBasicNodeMaterial({ color: 0xffffff })); g.add(this.posts, this.ring, this.ring2); g.visible = false; this.d.scene.add(g);
  }
  act(v: string) { if (v === 'start') this.run(); else if (v === 'bir' && this.X.go('bir', 'race start')) this.run(); }
  run() { if (!this.track()) { this.X.page('race'); return; } this.X.only(this); this.d.begin(); this.on = true; this.go(); }
  private go() {
    const T = this.T; if (!T) return; this.build(); const p = this.d.p; p.aloft(T.x, T.y, T.z, T.h); this.d.ui.mode('fly'); this.X.record(); this.me = new Racer(T); this.rivals = RIVALS.map((s, i) => new Rival(s, T, this.d.L, this.d.air, i)); this.t = this.acc = 0; this.seen = -1; this.told.clear(); this.hint = this.over = false; this.X.snap(); this.d.ui.toast(tx(W.go), icon.fast); this.d.sound.bells(523, 784);
  }
  /** back to the start while racing means a new race */
  fresh() { if (this.on) queueMicrotask(() => { if (this.on) this.go(); }); }
  get target() { const g = this.me && this.T?.gates[this.me.at], p = this.d.p; return g && this.on ? { x: g.x, y: Math.max(p.y, this.d.L.height(g.x, g.z) + 30), z: g.z } : null; }
  private get others() { return this.rivals.map(q => ({ r: q.r, x: q.p.x, z: q.p.z })); }
  update(time: number, dt: number) {
    const { p, ui, L } = this.d, M = this.me, T = this.T; if (this.g) this.g.visible = this.on; if (!this.on || !M || !T) return; const live = this.d.live();
    if (live) { this.t += dt; this.acc = Math.min(0.2, this.acc + dt); while (this.acc >= 1 / 60) { this.acc -= 1 / 60; for (const q of this.rivals) q.step(1 / 60, this.t); } }
    this.rivals.forEach((q, i) => { const g = this.planes[i], a = q.p; g.position.set(a.x, a.y, a.z); g.rotation.set(0, a.heading, a.bank); g.visible = a.mode === 'fly'; if (live && q.r.done && !this.told.has(q.s.id)) { this.told.add(q.s.id); ui.toast(put(W.home, { n: tx(PEOPLE[q.s.id].n) }), icon.fast); } });
    if (live && p.mode === 'fly' && !this.over) { if (M.tick(this.t, p.x, p.z)) { if (M.done) this.finish(false); else { this.d.sound.beep('great', M.at % 5); ui.toast(put(W.got, { n: M.at }), icon.check); } } else if (!this.hint && this.t > 8 && this.d.air.near(p.x, p.z).d < 190 && Math.abs(p.bank) > 0.3) { this.hint = true; ui.toast(tx(W.turn), icon.thermal); } }
    if (this.seen !== M.at) { this.seen = M.at; const g = T.gates[Math.min(M.at, 3)]; for (let i = 0; i < POSTS; i++) { const a = i / POSTS * 6.283, x = g.x + Math.sin(a) * g.r, z = g.z + Math.cos(a) * g.r, y = L.height(x, z); this.o.position.set(x, y + 380, z); this.o.scale.set(1, 800, 1); this.o.updateMatrix(); this.posts.setMatrixAt(i, this.o.matrix); } this.posts.instanceMatrix.needsUpdate = true; }
    const g = T.gates[M.at], n = T.gates[M.at + 1], at = (m: THREE.Mesh, q: typeof g | undefined) => { m.visible = !!q; if (q) { m.position.set(q.x, Math.max(p.y + 2, L.height(q.x, q.z) + 60), q.z); m.scale.set(q.r, q.r * (1 + Math.sin(time * 4) * 0.15), q.r); } }; at(this.ring, g); at(this.ring2, n); this.posts.visible = !!g;
    if (live && g && p.mode === 'fly') ui.drill({ t: M.at < 3 ? put(W.gate, { n: M.at + 1 }) : tx(W.goal), s: put(W.hud, { p: place({ r: M, x: p.x, z: p.z }, this.others), d: metres(M.left(p.x, p.z)) }), i: 'fast', n: M.at, of: 4, part: 0 });
  }
  private finish(short: boolean) {
    this.over = true; const M = this.me!, p = this.d.p, me = { r: M, x: p.x, z: p.z }, all = this.others, pos = short ? 5 : place(me, all), old = this.S[this.d.here], n = short ? 0 : starsFor(pos), T = M.done ? M.time : 0, best = !short && (!old || T < old.time), pts = short ? 0 : 20 + Math.max(0, n - (old?.stars ?? 0)) * 40;
    const word = (q: Rival) => q.r.done ? clock(q.r.time) : tx(q.r.out ? W.land : W.fly), l: { n: string; s: string; v: number }[] = this.rivals.map(q => ({ n: tx(PEOPLE[q.s.id].n), s: word(q), v: q.r.done ? q.r.time - 1e6 : q.r.left(q.p.x, q.p.z) })); l.push({ n: tx(W.you), s: short ? tx(W.land) : clock(T), v: short ? 1e9 : T - 1e6 }); l.sort((a, b) => a.v - b.v);
    this.end = { pos, time: T, best, pts, short, l: l.map(q => [q.n, q.s]) }; if (!short) { this.S[this.d.here] = { stars: Math.max(n, old?.stars ?? 0), time: Math.round(Math.min(T, old?.time ?? 1e9) * 10) / 10 }; this.d.quest.earn(pts); this.d.keep(); this.d.sound.bells(523, 659, 784, 1047); }
    setTimeout(() => { if (!this.on || !this.over) return; this.stop(); this.X.page('race:end'); }, short ? 1100 : 1400);
  }
  landed(_: Landing) { if (!this.on) return false; if (!this.over) this.finish(true); return true; }
  crashed() { this.stop(); }
  stop() { if (!this.on) return; this.on = false; this.me = null; this.rivals = []; if (this.g) this.g.visible = false; this.d.ui.drill(null); this.X.stop(); }
  title(a: string) { const e = this.end; return tx(a === 'end' && e ? e.short ? W.short : e.pos === 1 ? W.first : e.pos <= 3 ? W.pod : W.done : W.name); }
  html(a: string): string {
    const rule = `<section><h3>${tx(W.rule)}</h3><p class="note">${tx(W.why)}</p></section>`, T = this.track(), e = this.end;
    if (a === 'end' && e) return `<section class="won">${e.short ? `<p class="lead">${tx(W.tip)}</p>` : stars(starsFor(e.pos))}<ol>${e.l.map(([n, s], i) => row({ cls: n === tx(W.you) ? 'done' : '', ic: `<b>${i + 1}</b>`, t: esc(n), s: esc(s) })).join('')}</ol>${e.pts ? `<p class="total">${icon.star}<b>+${e.pts}</b></p>` : ''}${btn('race start', tx(W.again), 'main', icon.fast)}</section>${rule}`;
    if (!T) return `<section><p class="lead">${tx(WORSHIP.has(this.d.here) ? W.holy : W.none)}</p>${btn('race bir', tx(W.bir), 'main', icon.fast)}</section>`; const s = this.S[this.d.here];
    return `<section><p class="note">${tx(W.how)}</p>${btn('race start', tx(W.start), 'main', icon.fast)}<p class="note">${put(W.len, { d: metres(T.far) })}${s ? `. ${put(W.best, { t: clock(s.time) })}` : ''}</p></section><section><h3>${tx(W.who)}</h3><ol>${RIVALS.map(q => row({ ic: icon.wing, t: tx(PEOPLE[q.id].n), s: tx(PEOPLE[q.id].s) })).join('')}</ol></section>${rule}`;
  }
}
