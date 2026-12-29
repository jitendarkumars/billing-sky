// The hide in the world: animals grazing at their real distance, and the journal they are written in.
import * as THREE from 'three/webgpu';
import { IDS, layWatch, PARKS, Watch, WILD, type Group, type WildId } from '../game/wild.ts';
import { india } from '../game/weather.ts';
import { BEASTS, LOOK, WILD_W as W } from '../tales/outing.ts';
import { paint } from '../world/look.ts';
import { Stock } from '../world/tours.ts';
import { Frame } from './scope.ts';
import { btn, esc, icon, put, row, town, tx, type D, type Hooks, type Part } from './part.ts';
type Vec = { set(x: number, y: number, z: number): unknown };
/** tall trees between the hide and the animals would hide them, so the view is kept open */
const lane = (e: readonly number[], g: Group) => { const l = Math.hypot(g.x - e[0], g.z - e[2]), n = Math.ceil(l / 11), w = 6 + g.l.length * 0.7; return Array.from({ length: n }, (_, i) => { const k = (i + 0.5) / n; return { x: e[0] + (g.x - e[0]) * k, z: e[2] + (g.z - e[2]) * k, r: w }; }); };
const DOWN: Record<WildId, number> = { chital: 0.5, tiger: 0.12, eleph: 0.1, rhino: 0.4, swamp: 0.5, khur: 0.75, kiang: 0.75, bharal: 0.6, snow: 0.12 };
export class WildPart implements Part {
  readonly id = 'wild'; readonly icon = 'paw' as const; readonly name = W.name; readonly about = W.about; on = false; R: Watch | null = null; private d: D; private X: Hooks; private F = new Frame(); private stock: Stock | null = null; private g: THREE.Group | null = null; private mesh: { m: THREE.Mesh; g: Group; i: number; k: WildId }[] = []; private mat = paint(); private wait = 0; private idle = 0; private told = false; private none = false; private going = false; private end: { l: WildId[]; pts: number } | null = null; private pts = 0; private round = 0;
  constructor(d: D, X: Hooks) { this.d = d; this.X = X; }
  private get J() { return this.d.save.more.wild; }
  badge() { return `${icon.paw}${this.J.filter(q => IDS.includes(q as WildId)).length}/${IDS.length}`; }
  get still() { return this.on; } get eyes() { return this.on; } get lens() { return this.R?.S.lens ?? 0; }
  act(v: string) { const [k, a] = v.split(' '); if (k === 'start') this.run('start'); else if (k === 'go' && Object.hasOwn(PARKS, a) && this.X.go(a, 'wild start')) this.run('start'); }
  run(v: string) { if (v !== 'start' || !PARKS[this.d.here]) { this.X.page('wild'); return; } void this.begin(); }
  private async begin() {
    if (this.going) return; const ids = PARKS[this.d.here], w = layWatch(this.d.L, ids, (x, z) => this.d.G.free(x, z, 3) && this.d.G.roads.away(x, z) > 14, india(new Date()).day * 7 + this.round++); if (!w) { this.none = true; this.X.page('wild'); return; }
    this.going = true; try { this.stock ??= new Stock(document.baseURI); await this.stock.beasts(ids); } catch (e) { console.info('the animals did not load', e); this.d.ui.toast(tx(W.none), icon.paw); return; } finally { this.going = false; }
    this.stop(); this.X.only(this); this.d.onFoot(); const R = this.R = new Watch(w); R.onSeen = g => this.found(g); this.d.put(w.eye[0], w.eye[2], R.S.az); this.X.lend({ kind: 'clear', hour: 'morning' }); this.X.bare('wild', [{ x: w.eye[0], z: w.eye[2], r: 16 }, ...w.groups.flatMap(g => [{ x: g.x, z: g.z, r: 10 + g.l.length * 2 * WILD[g.id].tall ** 0.5 }, ...lane(w.eye, g)])]);
    if (!this.g) this.d.scene.add(this.g = new THREE.Group()); for (const g of w.groups) g.l.forEach((b, i) => { const m = new THREE.Mesh(this.stock!.pose(g.id, 0, 0, i % 3 === 0 ? 0 : DOWN[g.id]), this.mat); m.position.set(b.x, b.y, b.z); m.rotation.y = b.h; m.castShadow = true; this.mesh.push({ m, g, i, k: g.id }); this.g!.add(m); });
    this.on = true; this.idle = this.pts = 0; this.told = false; this.end = null; this.F.show(true); this.X.close(); this.X.snap();
  }
  private found(g: Group) { const n = this.J.includes(g.id); if (!n) this.J.push(g.id); const p = n ? 10 : 50; this.pts += p; this.d.quest.earn(p); this.d.keep(); this.idle = 0; this.told = false; this.d.sound.bells(659, 880); this.d.ui.toast(put(W.got, { n: tx(BEASTS[g.id].n) }), icon.paw); const R = this.R!; if (!R.done) { R.S.step = 0; return; } setTimeout(() => { if (!this.on || this.R !== R) return; this.end = { l: R.groups.map(q => q.id), pts: this.pts }; this.stop(); this.X.page('wild:done'); }, 2200); }
  get tool() { const R = this.R; return this.on && R ? { t: tx(R.S.step < 2 ? W.closer : W.wide), i: 'glass' as const } : null; }
  press() { const R = this.R; if (!this.on || !R) return false; R.S.step = (R.S.step + 1) % 3; this.d.sound.beep('tap'); return true; }
  pad(dt: number, i: { steer: number; go: number; brake: number }) { this.R?.tick(dt, i); this.idle += dt; }
  drag(x: number, y: number) { this.R?.S.drag(x, y); }
  shot(eye: Vec, aim: Vec) { const R = this.R; if (!this.on || !R) return false; const e = R.eye, d = R.S.dir; eye.set(...e); aim.set(e[0] + d[0] * 50, e[1] + d[1] * 50, e[2] + d[2] * 50); return true; }
  update(time: number, dt: number) {
    const R = this.R; if (!this.on || !R) return; const S = this.stock!;
    // now and then one lifts its head, or takes a few steps and comes back
    this.mesh.forEach((q, n) => { const b = q.g.l[q.i], c = (time * 0.11 + n * 0.37) % 1, up = c < 0.35, go = c > 0.72, k = go ? Math.sin((c - 0.72) / 0.28 * Math.PI) : 0, turn = go && c > 0.86; q.m.geometry = go ? S.pose(q.k, Math.floor(time * 5 + n) % 6, 0.26) : S.pose(q.k, 0, 0, up ? 0 : DOWN[q.k]); const s = k * 1.6 * WILD[q.k].tall, x = b.x + Math.sin(b.h) * s, z = b.z + Math.cos(b.h) * s; q.m.position.set(x, this.d.L.height(x, z), z); const h = b.h + (turn ? Math.PI : 0); q.m.rotation.y += Math.atan2(Math.sin(h - q.m.rotation.y), Math.cos(h - q.m.rotation.y)) * Math.min(1, dt * 4); });
    if (this.d.live()) this.d.ui.drill({ t: tx(W.name), s: put(W.count, { n: R.groups.length - R.left.length, m: R.groups.length }), i: 'paw', n: 0, of: 1, part: (R.groups.length - R.left.length) / R.groups.length }); if ((this.wait -= dt) > 0) return; this.wait = 0.1; const a = R.aim, c = R.clue;
    if (a) { const b = BEASTS[a.id], big = R.big(a); this.F.say(big ? tx(b.n) : '?', tx(big ? W.hold : W.near), '', R.held / 2.2); return; } if (!c || !this.d.live()) { this.F.say('', '', ''); return; }
    const cat = R.next!.id === 'tiger' && this.d.here !== 'kaziranga', side = tx(LOOK[c.side]); this.F.say(cat ? put(W.call, { s: side }) : put(W.listen, { s: side }), '', ''); if (cat && !this.told && this.idle > 1) { this.told = true; this.d.sound.beep('tap', 4); setTimeout(() => this.on && this.d.sound.beep('tap', 4), 260); }
  }
  left() { this.stop(); } fresh() { this.stop(); }
  stop() { if (!this.on) return; this.on = false; this.R = null; for (const q of this.mesh) q.m.removeFromParent(); this.mesh = []; this.F.show(false); this.X.bare('wild', null); this.X.lend(null); this.d.ui.drill(null); this.X.snap(); this.X.stop(); }
  title(a: string) { return tx(a === 'done' ? W.done : W.name); }
  private entry(k: WildId) { const got = this.J.includes(k), b = BEASTS[k]; return row({ cls: got ? 'done' : '', ic: got ? icon.check : icon.paw, t: tx(b.n), s: got ? tx(b.f) : tx(W.not) }); }
  html(a: string): string {
    const rule = `<section><h3>${tx(W.rule)}</h3><p class="note">${tx(W.why)}</p></section>`, here = PARKS[this.d.here], e = this.end; if (a === 'done' && e) return `<section class="won"><ol>${e.l.map(k => this.entry(k)).join('')}</ol><p class="total">${icon.star}<b>+${e.pts}</b></p>${btn('wild start', tx(W.again), 'main', icon.glass)}</section>${rule}`;
    return `<section><p class="note">${tx(this.none && here ? W.none : W.how)}</p>${here && !this.none ? btn('wild start', tx(W.start), 'main', icon.glass) : ''}</section><section><h3>${tx(W.parks)}</h3><ol>${Object.keys(PARKS).filter(i => i !== this.d.here).map(i => row({ cls: PARKS[i].every(k => this.J.includes(k)) ? 'done' : '', ic: icon.pin, t: esc(town(this.d, i)), s: PARKS[i].map(k => tx(BEASTS[k].n).split(',')[0]).join(', '), end: `<button class="btn go" data-do="more" data-v="wild go ${i}">${tx(W.go)}</button>` })).join('')}</ol></section><section><h3>${tx(W.book)}</h3><ol>${IDS.map(k => this.entry(k)).join('')}</ol></section>${rule}`;
  }
}
