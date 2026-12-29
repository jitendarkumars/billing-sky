// "What is this?": binoculars for anywhere, on foot or in the air, that name the landmark in the middle.
import { FIELD, LAUNCH, TEA } from '../core/land.ts';
import { LENSES, Scope, seen, type Vec3 } from '../game/scope.ts';
import { LOOK as W } from '../tales/outing.ts';
import { say } from '../ui/text.ts';
import { Frame } from './scope.ts';
import { btn, esc, icon, metres, put, row, tx, type D, type Hooks, type Part } from './part.ts';
type Vec = { set(x: number, y: number, z: number): unknown };
type Mark = { n: string; s: string; x: number; y: number; z: number };
export class LookPart implements Part {
  readonly id = 'look'; readonly icon = 'glass' as const; readonly name = W.name; readonly about = W.about; on = false; S = new Scope(); at: Mark | null = null; private d: D; private X: Hooks; private F = new Frame(); private marks: Mark[] | null = null; private wait = 0;
  constructor(d: D, X: Hooks) { this.d = d; this.X = X; }
  get still() { return this.on; } get eyes() { return this.on; } get lens() { return this.S.lens; }
  private get list(): Mark[] { const L = this.d.L, y = (x: number, z: number, up: number) => L.height(x, z) + up; return this.marks ??= L.site ? L.site.places.map(p => ({ n: p.name, s: p.note, x: p.x, y: y(p.x, p.z, 12), z: p.z })) : [{ n: say('p_billing'), s: say('b_billing'), x: LAUNCH.x, y: y(LAUNCH.x, LAUNCH.z, 3), z: LAUNCH.z }, { n: say('p_gompa'), s: say('b_gompa'), x: this.d.gompa.x, y: y(this.d.gompa.x, this.d.gompa.z, 9), z: this.d.gompa.z }, { n: say('p_tea'), s: say('b_tea'), x: TEA.x, y: y(TEA.x, TEA.z, 2), z: TEA.z }, { n: say('p_field'), s: say('b_field'), x: FIELD.x, y: y(FIELD.x, FIELD.z, 2), z: FIELD.z }]; }
  private get eye(): Vec3 { const p = this.d.p, f = p.mode === 'fly' ? 0.9 : 0; return [p.x + Math.sin(p.heading) * f, p.y + 1.65, p.z + Math.cos(p.heading) * f]; }
  private get can() { const { p } = this.d; return !this.d.busy() && !this.d.ride() && p.mode !== 'crash' && !(p.mode === 'fly' && (p.agl < 70 || p.tow)); }
  act(v: string) { if (v === 'start') this.run(); }
  run() { if (!this.can) { if (this.d.p.mode === 'fly') this.d.ui.toast(tx(W.low), icon.glass); else { this.d.onFoot(); if (this.can) this.start(); } return; } this.start(); }
  private start() { this.marks = null; this.X.only(this); this.S = new Scope(this.d.p.heading, this.d.p.mode === 'fly' ? -0.2 : 0); this.on = true; this.wait = 0; this.F.show(true); this.X.close(); this.X.snap(); }
  /** the Q key: out, or away */
  toggle() { if (this.on) this.stop(); else if (this.can) this.start(); else if (this.d.p.mode === 'fly') this.d.ui.toast(tx(W.low), icon.glass); }
  get tool() { return this.on ? { t: tx(this.S.step < LENSES.length - 1 ? W.closer : W.away), i: 'glass' as const } : null; }
  press() { if (!this.on) return false; if (this.S.step < LENSES.length - 1) this.S.step++; else this.stop(); this.d.sound.beep('tap'); return true; }
  pad(dt: number, i: { steer: number; go: number; brake: number }) { this.S.move(dt, i, !!this.at); if (this.d.p.mode === 'crash' || this.d.p.mode === 'fly' && this.d.p.agl < 60) { this.stop(); this.d.ui.toast(tx(W.low), icon.wing); } }
  drag(x: number, y: number) { this.S.drag(x, y); }
  shot(eye: Vec, aim: Vec) { if (!this.on) return false; const e = this.eye, d = this.S.dir; eye.set(...e); aim.set(e[0] + d[0] * 50, e[1] + d[1] * 50, e[2] + d[2] * 50); return true; }
  update(_: number, dt: number) {
    if (!this.on || (this.wait -= dt) > 0) return; this.wait = 0.1; const e = this.eye, S = this.S, h = (x: number, z: number) => this.d.L.height(x, z), far = (m: Mark) => Math.hypot(m.x - e[0], m.z - e[2]), l = this.list.map(m => ({ m, d: far(m), o: S.off(e, [m.x, m.y, m.z]) })).filter(q => q.d > 25), v = l.filter(q => q.o < Math.max(1.6, S.lens * 0.12)).sort((a, b) => a.o - b.o || a.d - b.d);
    const best = v.find(q => seen(h, e, [q.m.x, q.m.y + 6, q.m.z])) ?? v[0]; this.at = best?.m ?? null; if (best) { const clear = seen(h, e, [best.m.x, best.m.y + 6, best.m.z]); this.F.say(best.m.n, metres(best.d) + (clear ? '' : ' · ' + tx(W.hill)), clear ? best.m.s : ''); return; }
    const n = l.sort((a, b) => a.o - b.o)[0]; if (!n) return this.F.say(tx(W.none), '', ''); const s = S.side(e, [n.m.x, n.m.y, n.m.z]), a = Math.abs(s); this.F.say(tx(W.none), put(W.turn, { s: n.m.n + ', ' + tx(a > 125 ? W.back : a < 14 ? S.alt - Math.atan2(n.m.y - e[1], n.d) > 0.12 ? W.down : W.ahead : s > 0 ? W.right : W.left) }), '');
  }
  left() { this.stop(); } fresh() { this.stop(); } crashed() { this.stop(); }
  stop() { if (!this.on) return; this.on = false; this.at = null; this.F.show(false); this.X.snap(); this.X.stop(); }
  html() { const p = this.d.p; this.marks = null; return `<section><p class="note">${tx(W.how)}</p>${btn('look start', tx(W.start), 'main', icon.glass)}${this.X.touch ? '' : `<p class="note">${tx(W.key)}</p>`}</section><section><h3>${tx(W.list)}</h3><ol>${this.list.map(m => ({ m, d: Math.hypot(m.x - p.x, m.z - p.z) })).sort((a, b) => a.d - b.d).map(q => row({ ic: icon.pin, t: esc(q.m.n), s: metres(q.d) })).join('')}</ol></section>`; }
}
