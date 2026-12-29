// The flight diary on screen: a film of an old flight, or the old flight beside you as a pale glider.
import type { Landing } from '../game/flight.ts';
import { add, along, beats, Recorder, readFlights, star, type Kept } from '../game/diary.ts';
import { india } from '../game/weather.ts';
import { W } from '../tales/diary.ts';
import { PilotView, type Body } from '../world/pilot.ts';
import { btn, clock, dot, esc, icon, metres, put, row, town, tx, type D, type Hooks, type Part } from './part.ts';
const KEY = 'billing-sky.v2.flights', idOf = (f: Kept) => [f.day, f.time, f.far, f.gain, f.high].join('-');
type Vec = { set(x: number, y: number, z: number): unknown };
export class Diary implements Part {
  readonly id = 'diary'; readonly icon = 'book' as const; readonly name = W.name; readonly about = W.about; private d: D; private X: Hooks; list: Kept[]; private rec: Recorder | null = null; film: Kept | null = null; ghost: Kept | null = null; t = 0; private cam = 0; private spot: [number, number, number] | null = null; private pale: PilotView | null = null; private body: Body = { x: 0, y: 0, z: 0, heading: 0, speed: 12, mode: 'fly', bank: 0, brake: 0, bar: 0, wing: 1, stride: 0 }; private res: { now: Kept; old: Kept } | null = null; private off = false; private many = false;
  constructor(d: D, X: Hooks) { this.d = d; this.X = X; let s: string | null = null; try { s = localStorage.getItem(KEY); } catch { /* private window: this visit's flights only */ } this.list = readFlights(s); }
  get on() { return !!(this.film || this.ghost); }
  badge() { return this.list.length ? `${icon.wing}${this.list.length}` : ''; }
  private save() { try { localStorage.setItem(KEY, JSON.stringify(this.list)); return true; } catch { return false; } }
  /** ends the recording; short hops are not kept */
  private close(): Kept | null { const f = this.rec?.end(this.d.here, india(new Date()).day) ?? null; this.rec = null; if (!f) return null; add(this.list, f); if (!this.save()) { this.list.splice(this.list.indexOf(f), 1); if (!this.save()) console.info('diary full'); this.d.ui.toast(tx(W.full), icon.book); } return f; }
  launched() { if (this.film) return; this.rec = new Recorder(); if (this.ghost) this.t = 0; }
  left() { this.close(); } fresh() { this.rec = null; this.t = 0; }
  crashed() { this.close(); if (this.ghost) this.stop(); }
  landed(_: Landing) {
    const f = this.close(), g = this.ghost; if (!g) return false; if (!f) { this.stop(); return false; }
    this.res = { now: f, old: g }; const n = beats(f, g).filter(Boolean).length; this.d.quest.earn(n * 20); this.d.keep(); setTimeout(() => { if (this.ghost !== g || this.d.p.mode !== 'walk') return; this.stop(); this.d.sound.bells(523, 659, 784); this.X.page('diary:res'); }, 1100); return true;
  }
  act(v: string) { const [k, id] = v.split(' '), i = this.list.findIndex(f => idOf(f) === id); this.many = false; if (k === 'watch' || k === 'beside') this.run(v); else if (k === 'star') { if (!star(this.list, i)) this.many = true; this.save(); this.X.page('diary'); } }
  run(v: string) {
    const [k, id] = v.split(' '), f = this.list.find(q => idOf(q) === id); if (!f) { this.X.page('diary'); return; } if (!this.X.go(f.place, `diary ${k} ${id}`)) return; this.X.only(this); this.d.begin(); this.t = 0;
    if (k === 'beside') { this.ghost = f; this.view(); this.d.ui.toast(tx(W.go), icon.wing); } else { this.film = f; this.cam = 1; this.spot = null; this.d.ui.mode('fly'); document.body.classList.add('kiting', 'filming'); this.pose(); this.X.snap(); this.d.ui.toast(tx(W.film), icon.play); }
  }
  private view() { if (this.pale) return; this.pale = new PilotView([0xe9f2f7, 0xb9d3e2, 0xffffff], 0xb9d3e2); this.pale.group.visible = false; this.d.scene.add(this.pale.group); }
  /** a film: the game stands still and the glider is moved along the old path */
  get still() { return !!this.film; } get drives() { return !!this.film; }
  private pose() { const f = this.film!, a = along(f, this.t), p = this.d.p; p.mode = 'fly'; p.tow = false; p.x = a.x; p.y = Math.max(a.y, this.d.L.height(a.x, a.z)); p.z = a.z; p.vx = a.vx; p.vy = a.vy; p.vz = a.vz; p.heading = a.heading; p.bank = a.bank; p.speed = Math.hypot(a.vx, a.vz); p.wing = 1; p.brake = p.bar = p.ears = 0; p.time = 20 + this.t; }
  pad(dt: number, i: { steer: number; go: number; brake: number }) { const f = this.film; if (!f) return; this.t = Math.max(0, this.t + dt * (i.go > 0.3 ? 4 : i.brake > 0.3 ? -3 : 1)); if (this.t < f.time) { this.pose(); return; } this.stop(); this.d.begin(); this.X.page('diary:end:' + idOf(f)); }
  get tool() { return this.film ? { t: tx(W.view), i: 'camera' as const } : null; }
  press() { if (!this.film) return false; this.cam = (this.cam + 1) % 3; this.spot = null; this.X.snap(); return true; }
  shot(eye: Vec, aim: Vec) {
    const f = this.film; if (!f || !this.cam) return false; const p = this.d.p, L = this.d.L;
    if (this.cam === 2) { const a = this.t * 0.16; eye.set(p.x + Math.sin(a) * 24, p.y + 9, p.z + Math.cos(a) * 24); }
    else { const s = this.spot; if (!s || Math.hypot(s[0] - p.x, s[2] - p.z) > 105) { const q = along(f, this.t + 3.5), h = q.heading + Math.PI / 2, k = Math.floor(this.t / 5) % 2 ? 26 : -26, x = q.x + Math.sin(h) * k, z = q.z + Math.cos(h) * k; this.spot = [x, Math.max(q.y - 5, L.height(x, z) + 3), z]; this.X.snap(); } eye.set(...this.spot!); }
    aim.set(p.x, p.y + 3.4, p.z); return true;
  }
  get target() { const b = this.body; return this.ghost && this.pale?.group.visible && Math.hypot(b.x - this.d.p.x, b.z - this.d.p.z) > 90 ? { x: b.x, y: b.y + 4, z: b.z } : null; }
  update(time: number, dt: number) {
    const { p, ui } = this.d, live = this.d.live(); if (this.rec && live && p.mode === 'fly' && !this.film) this.rec.tick(dt, p.x, p.y, p.z);
    if (this.film) { if (live) ui.drill({ t: town(this.d, this.film.place), s: `${clock(this.t)} / ${clock(this.film.time)}`, i: 'play', n: 0, of: 1, part: Math.round(this.t / this.film.time * 50) / 50 }); return; }
    const g = this.ghost, v = this.pale; if (!v) return; const fly = !!g && p.mode === 'fly'; if (fly && live) this.t += dt; this.off = !!g && this.t >= g.time; v.group.visible = !!g && !this.off; if (!g) return;
    const a = along(g, this.t), b = this.body; b.x = a.x; b.y = a.y; b.z = a.z; b.heading = a.heading; b.bank = a.bank; b.speed = Math.hypot(a.vx, a.vz); v.update(b, live ? dt : 0, time, 0); if (Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z) < 9) v.group.visible = false;   // too close to see past
    if (live && fly) { const h = Math.round((p.y - a.y) / 5) * 5; ui.drill({ t: tx(W.ghost), s: this.off ? tx(W.alone) : !h ? tx(W.level) : put(h > 0 ? W.up : W.down, { n: Math.abs(h) }), i: 'wing', n: 0, of: 1, part: Math.min(1, Math.round(this.t / g.time * 40) / 40) }); }
  }
  stop() { if (!this.on) return; const film = this.film; this.film = this.ghost = null; if (this.pale) this.pale.group.visible = false; document.body.classList.remove('kiting', 'filming'); this.d.ui.drill(null); if (film) { this.d.p.toLaunch(); this.d.ui.mode('ready'); } this.X.snap(); this.X.stop(); }
  title(a: string) { return tx(a === 'res' ? W.res : a.startsWith('end') ? W.end : W.name); }
  private line(f: Kept) { return put(W.line, { t: clock(f.time), g: f.gain, f: metres(f.far) }); }
  html(a: string): string {
    if (a === 'res' && this.res) { const { now, old } = this.res, w = beats(now, old), n = w.filter(Boolean).length, r = (i: number, t: string, o: string, v: string) => row({ cls: w[i] ? 'done' : '', ic: w[i] ? icon.check : icon.wing, t, s: `${o} → ${v}` }); return `<section class="won"><p class="lead">${tx(n === 3 ? W.won : n ? W.some : W.zero)}</p><ol>${r(0, tx(W.time), clock(old.time), clock(now.time))}${r(1, tx(W.gain), metres(old.gain), metres(now.gain))}${r(2, tx(W.far), metres(old.far), metres(now.far))}</ol>${n ? `<p class="total">${icon.star}<b>+${n * 20}</b></p>` : ''}${btn('diary beside ' + idOf(old), tx(W.beside), 'main', icon.wing)}</section>`; }
    if (a.startsWith('end:')) { const f = this.list.find(q => idOf(q) === a.slice(4)); if (f) return `<section class="won"><p class="lead"><b>${esc(town(this.d, f.place))}</b><br>${this.line(f)}</p>${btn('diary watch ' + idOf(f), tx(W.again), 'main', icon.play)}${btn('diary beside ' + idOf(f), tx(W.beside), '', icon.wing)}</section>`; }
    const day = india(new Date()).day, when = (n: number) => n <= 0 ? tx(W.today) : n === 1 ? tx(W.yest) : put(W.ago, { n });
    return `<section><p class="note">${tx(this.many ? W.many : this.list.length ? W.how : W.none)}</p>${this.list.length ? `<ol>${this.list.map(f => row({ cls: f.star ? 'done' : '', ic: icon.wing, t: `${esc(town(this.d, f.place))}, ${when(day - f.day)}`, s: this.line(f) + dot(), end: `<button class="btn go" data-do="more" data-v="diary watch ${idOf(f)}">${tx(W.watch)}</button><button class="btn" data-do="more" data-v="diary beside ${idOf(f)}">${tx(W.beside)}</button><button class="btn" data-do="more" data-v="diary star ${idOf(f)}" aria-pressed="${f.star}">${tx(f.star ? W.kept : W.keep)}</button>` })).join('')}</ol>` : ''}</section>`;
  }
}
