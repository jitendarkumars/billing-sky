// The rules of the flight school: what each step asks for, how it is checked from the flight itself, and the stars. No
// drawing and no words here, so tests can fly every lesson. The order is the one real schools teach in.
import { FIELD, type Land } from '../core/land.ts';
import { BREEZE, type Air, type Thermal } from './air.ts';
import type { Input, Landing, Pilot, Why } from './flight.ts';
import { LESSONS, type LessonId } from './lessons.ts';
export type Fail = 'down' | 'crash' | 'low' | 'early' | 'outside' | 'pema' | 'sank' | 'back';
export type Mark = { ok: boolean; k: string; n: number };
export type End = { pass: boolean; stars: number; marks: Mark[]; why: Fail | null };
const turnOf = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), RAD = Math.PI / 180;
/** open air over the valley, well away from any lift */
export const ROOM = { x: -200, z: 2600 };
/** Bir's circuit: the breeze comes up the valley from the south, so the last leg faces south */
export const CIRCUIT = { x: FIELD.x + 330, from: FIELD.z + 260, base: FIELD.z - 420, high: 150 };
export const RIDGE = { west: -1700, east: -800, z: 190, wind: -6, lift: 1.7, pema: 12 };
export class Lesson {
  readonly id: LessonId; readonly i: number; step = 0; end: End | null = null; /** what the hint counts, and how far this step is, 0 to 1 */ value = 0; part = 0; /** a step can have a second half with its own hint */ half = false;
  pema: { x: number; y: number; z: number; h: number; past: boolean } | null = null; thermal: Thermal; onStep: (n: number) => void = () => { }; onWord: (k: string) => void = () => { }; onEnd: (e: End) => void = () => { };
  private L: Land; private air: Air; private t = 0; private on = 0; private turn = 0; private h = 0; private low = 1e9; private lost = 0; private said = new Set<string>(); private wind = { x: BREEZE.x, z: BREEZE.z }; private folded = false; private spun = 0;
  private f = { bank: 0, stops: 0, top: 0, y0: 0, spent: 0, roll: 0, badIn: false, badOut: false, ears: false, climb: 0, wrong: 0, wrongWay: false, lowTurn: false, fast: false, spiral: false, held: 0, stall: false, toward: false, near: 1e9, gave: false, lee: 0, back: false, beat: 1 };
  constructor(i: number, L: Land, air: Air) { this.i = i; this.id = LESSONS[i].id; this.L = L; this.air = air; this.thermal = air.thermals[1]; }
  /** puts the pilot where the lesson starts, in the air it needs */
  begin(p: Pilot) {
    p.real = true; const over = (x: number, z: number, y: number) => this.L.height(x, z) + y;
    if (this.id === 'launch') p.toLaunch(); else if (this.id === 'thermal') { const q = this.thermal; p.aloft(q.x, Math.max(q.base + 420, over(q.x, q.z - 520, 200)), q.z - 520, 0); } else if (this.id === 'circuit') p.aloft(CIRCUIT.x, over(FIELD.x, FIELD.z, CIRCUIT.high), CIRCUIT.from, Math.PI);
    else if (this.id === 'ridge') { BREEZE.x = 0; BREEZE.z = RIDGE.wind; this.air.ridge = RIDGE.lift; p.aloft(RIDGE.east - 60, over(RIDGE.east - 60, RIDGE.z, 150), RIDGE.z, -1.2); } else p.aloft(ROOM.x, over(ROOM.x, ROOM.z, this.id === 'turns' ? 800 : 1050), ROOM.z, 0);
    this.fresh(p); this.f.y0 = p.y; this.value = this.id === 'circuit' ? CIRCUIT.high : this.id === 'thermal' ? 520 : 0; this.onStep(0);
  }
  /** gives the usual breeze back */
  close() { BREEZE.x = this.wind.x; BREEZE.z = this.wind.z; this.air.ridge = 1; }
  private fresh(p: Pilot) { this.t = this.on = this.turn = this.lost = this.value = this.part = 0; this.half = this.folded = false; this.h = p.heading; this.low = p.y; this.f.beat = 1; }
  private word(k: string) { if (this.said.has(k)) return; this.said.add(k); this.onWord(k); }
  private count(v: number, of: number) { this.part = Math.max(0, Math.min(1, v / of)); return v >= of; }
  tick(dt: number, p: Pilot, i: Input) {
    if (this.end) return; if (p.mode !== 'fly' && !(p.mode === 'ready' && this.id === 'launch')) return;
    this.t += dt; const d = -turnOf(p.heading - this.h); this.turn += d; this.spun = d; this.h = p.heading; this.low = Math.min(this.low, p.y); this.lost += Math.max(0, -p.vy) * dt;
    this.watch(dt, p, i); if (this.end) return; if (!this.check(dt, p, i)) return; if (this.step + 1 < LESSONS[this.i].steps) { this.step++; this.fresh(p); this.onStep(this.step); } else this.finish(true, null);
  }
  private check(dt: number, p: Pilot, i: Input) { switch (this.id) { case 'launch': return this.launch(dt, p); case 'turns': return this.turns(dt, p); case 'speed': return this.speed(dt, p); case 'thermal': return this.climb(dt, p); case 'circuit': return this.circuit(dt, p); case 'folds': return this.folds(dt, p, i); case 'ridge': return this.ridge(dt, p); } }
  private launch(dt: number, p: Pilot): boolean {
    const f = this.f, flat = Math.abs(p.bank) < 0.17; if (this.step === 0) { if (p.mode === 'fly') return true; f.top = Math.max(f.top, p.speed); if (f.top > 3 && p.speed < 1) { f.top = 0; f.stops++; this.said.delete('stop'); this.word('stop'); } this.part = Math.min(1, p.speed / 6.1); return false; }
    if (this.step === 1) { if (this.t > 1.5) { f.bank = Math.max(f.bank, Math.abs(p.bank)); if (flat) this.on += dt; } this.value = Math.floor(this.on); return this.count(this.on, 8); }
    return this.quarter(p, this.step === 2 ? 1 : -1);
  }
  private quarter(p: Pilot, way: number) { const v = this.turn * way / RAD; this.value = Math.max(0, Math.min(90, Math.round(v))); this.half = v >= 80; this.part = Math.max(0, Math.min(1, v / 80)); return this.half && Math.abs(p.bank) < 0.17; }
  private turns(dt: number, p: Pilot): boolean {
    if (this.step < 2) { const v = this.turn * (this.step ? 1 : -1) / RAD; this.value = Math.max(0, Math.min(360, Math.round(v))); const ok = this.count(v, 360); if (ok && this.step) this.f.spent = this.f.y0 - p.y; return ok; }
    const e = turnOf(Math.atan2(FIELD.x - p.x, FIELD.z - p.z) - p.heading), good = Math.abs(e) < 12 * RAD; this.half = good; this.on = good && Math.abs(p.bank) < 0.2 ? this.on + dt : 0; this.value = good ? Math.floor(this.on) : Math.round(Math.abs(e) / RAD); if (!this.count(this.on, 4)) return false; this.f.roll = this.t - 4; return true;
  }
  private speed(dt: number, p: Pilot): boolean {
    if (this.step === 0) { if (p.bar > 0.75) this.on += dt; this.value = Math.floor(this.on); return this.count(this.on, 6); } if (this.step === 1) { if (p.ears > 0.75 && p.bar < 0.3) this.on += dt; this.value = Math.floor(this.on); return this.count(this.on, 6); }
    if (this.step === 2) { if (p.ears > 0.75 && p.bar > 0.75) this.on += Math.max(0, -p.vy) * dt; this.value = Math.round(this.on); return this.count(this.on, 80); } this.part = 1 - Math.max(p.bar, p.ears); return p.bar < 0.2 && p.ears < 0.2;
  }
  private climb(dt: number, p: Pilot): boolean {
    const q = this.thermal, d = Math.hypot(q.x - p.x, q.z - p.z); if (this.step === 0) { this.value = Math.round(d / 10) * 10; this.part = Math.max(0, Math.min(1, 1 - d / 520)); return p.lift > 1.2 && d < q.r; }
    const near = d < q.r * 1.4; this.f.wrong = near ? Math.max(0, this.f.wrong - this.spun) : 0; if (this.f.wrong > 7) { this.f.wrongWay = true; this.word('way'); } if (d > q.r * 1.5) this.word('lost'); else if (d < q.r * 0.7) this.said.delete('lost');
    const up = p.y - this.low; this.value = Math.round(up); if (!this.count(up, 120)) return false; this.f.climb = this.t; return true;
  }
  private circuit(dt: number, p: Pilot): boolean {
    const to = (h: number, w: number) => Math.abs(turnOf(p.heading - h)) < w; this.value = Math.max(0, Math.round(p.y - this.L.height(FIELD.x, FIELD.z)));
    if (this.step === 0) { if (to(Math.PI, 0.6) && p.x > FIELD.x + 110 && p.x < FIELD.x + 700) this.on += dt; this.half = p.z < CIRCUIT.base; this.part = Math.max(0, Math.min(1, (CIRCUIT.from - p.z) / (CIRCUIT.from - CIRCUIT.base))); if (p.z < FIELD.z - 1100) this.word('far'); return this.on > 5 && p.z < CIRCUIT.base + 60; }
    if (this.step === 1) { if (to(Math.PI * 1.5, 0.6)) this.on += dt; return this.count(this.on, 2.5); }
    if (this.step === 2) { if (to(0, 0.45) && Math.abs(p.x - FIELD.x) < 280) this.on += dt; return this.count(this.on, 2.5); }
    this.half = p.agl < 9; this.value = Math.max(0, Math.round(p.agl)); this.part = Math.max(0, 1 - p.agl / 100); return false;   // the ground ends this step
  }
  private folds(dt: number, p: Pilot, i: Input): boolean {
    const f = this.f; if (!this.folded) { if (this.t > 2.6 && Math.abs(p.bank) < 0.15) { this.folded = true; this.t = this.turn = 0; p.collapse(this.step === 0 ? -1 : this.step === 1 ? 0 : 1, this.step === 0 ? 0.62 : this.step === 1 ? 1 : 0.8); this.half = true; } return false; }
    const pull = Math.max(i.brake, i.down ?? 0) > 0.5; f.held = pull && p.fold > 0 ? f.held + dt : 0; if (f.held > 1.3) { f.stall = true; this.word(this.step === 1 ? 'hands' : 'pump'); } if (p.side && p.fold > 0 && Math.abs(this.turn) > 1.25 * Math.PI) { f.spiral = true; this.word('spin'); }
    this.part = 1 - Math.min(1, p.fold); if (p.fold > 0) { this.on = 0; return false; } this.half = false; this.on += dt; return this.on > 1.6;
  }
  private ridge(dt: number, p: Pilot): boolean {
    const f = this.f; if (this.step === 0) { const up = p.y - this.low; this.value = Math.round(up); return this.count(up, 40) || p.x < RIDGE.west + 250; }
    if (this.step === 2) return this.meet(dt, p); const west = this.step === 1, left = west ? p.x - RIDGE.west : RIDGE.east - p.x; this.value = Math.max(0, Math.round(left / 10) * 10); this.part = Math.max(0, Math.min(1, 1 - left / 700)); if (!this.half) { if (left > 40) return false; this.half = true; }
    // which way round: out over the valley is through south, toward the hill is through north
    f.beat = Math.min(f.beat, Math.cos(p.heading)); if (f.beat < -0.6 && !f.toward) { f.toward = true; this.word('hill'); } return west ? Math.sin(p.heading) > 0.6 : Math.sin(p.heading) < -0.6;
  }
  private meet(dt: number, p: Pilot) {
    const f = this.f, T = this.pema ??= { x: p.x + 620, y: p.y, z: p.z, h: -1.05, past: false }; T.x -= RIDGE.pema * dt; if (!T.past) T.y += Math.max(-1.5, Math.min(1.5, p.y - T.y)) * dt; const out = p.z - T.z, d = Math.hypot(T.x - p.x, T.y - p.y, out); f.near = Math.min(f.near, d); this.value = Math.round(Math.hypot(T.x - p.x, out) / 10) * 10; this.half = out > 35;
    this.part = Math.max(0, Math.min(1, out / 35)); if (d < 13) { this.finish(false, 'pema'); return false; } if (!T.past && T.x - p.x < 300 && out < 25) this.word('give'); if (!T.past && T.x < p.x) { T.past = true; f.gave = out > 25; } return T.past && T.x < p.x - 60 || this.t > 90;
  }
  private watch(dt: number, p: Pilot, _i: Input) {
    const f = this.f; if (this.pema && this.step !== 2) this.pema.x -= RIDGE.pema * dt;
    if (this.id === 'speed') { const e = p.ears > 0.5; if (this.step > 0 && e && !f.ears && p.bar > 0.75) { f.badIn = true; this.word('in'); } if (this.step > 1 && !e && f.ears && p.bar > 0.7) { f.badOut = true; this.word('out'); } f.ears = e; }
    if (this.id === 'circuit') { if (p.agl < 25 && Math.abs(p.bank) > 0.35) { f.lowTurn = true; this.word('level'); } if (p.agl < 35 && p.bar > 0.5) { f.fast = true; this.word('bar'); } }
    if ((this.id === 'folds' || this.id === 'speed' || this.id === 'turns') && p.agl < 180) this.finish(false, 'low');
    if (this.id === 'thermal' && p.agl < 90) this.finish(false, 'sank');
    if (this.id === 'ridge') { f.lee = p.lift < -0.4 ? f.lee + dt : 0; if (f.lee > 2) { f.back = true; this.word('back'); } if (p.agl < 45) this.word('close'); if (p.z < -480) this.finish(false, 'back'); else if (p.z > 1000 || p.y < 2050) this.finish(false, f.back ? 'back' : 'sank'); }
  }
  /** the ground: the end of the landing lesson, too soon for the others */
  landed(l: Landing) {
    if (this.end) return; if (this.id !== 'circuit') return this.finish(false, 'down'); if (this.step < 2) return this.finish(false, 'early'); if (!l.onField) return this.finish(false, 'outside', l.dist); this.touch = l; this.finish(true, null);
  }
  private touch: Landing | null = null;
  crashed(_w: Why) { this.finish(false, 'crash'); }
  private finish(pass: boolean, why: Fail | null, n = 0) {
    if (this.end) return; const f = this.f, m: Mark[] = [], add = (ok: boolean, k: string, v = 0) => { m.push({ ok, k: k + (ok ? '1' : '0'), n: Math.round(v) }); }; let stars = 1;
    if (pass) {
      if (this.id === 'launch') { add(!f.stops, 'run'); add(f.bank < 0.13, 'steady', f.bank / RAD); } else if (this.id === 'turns') { add(f.spent < 90, 'height', f.spent); add(f.roll < 14, 'aim', f.roll); } else if (this.id === 'speed') { add(!f.badIn, 'in'); add(!f.badOut, 'out'); }
      else if (this.id === 'thermal') { add(f.climb < 150, 'climb', f.climb); add(!f.wrongWay, 'way'); } else if (this.id === 'circuit') { const l = this.touch!; add(l.dist < 110, 'spot', l.dist); add(l.soft, 'soft'); } else if (this.id === 'folds') { add(!f.spiral, 'spin'); add(!f.stall, 'pump'); } else { add(!f.toward, 'away'); add(f.gave && f.near > 25, 'give', f.near); }
      stars = 1 + m.filter(q => q.ok).length; if (this.id === 'circuit' && (f.lowTurn || f.fast)) { add(false, f.lowTurn ? 'level' : 'bar'); stars = Math.max(1, stars - 1); } if (this.id === 'ridge' && f.back) { add(false, 'back'); stars = Math.max(1, stars - 1); }
    } else stars = 0;
    this.end = { pass, stars, marks: m, why }; this.value = Math.round(n); this.onEnd(this.end);
  }
  /** where to go now, for the marker on the screen */
  get target(): { x: number; y: number; z: number } | null {
    const at = (x: number, z: number, y: number) => ({ x, z, y: this.L.height(x, z) + y }), F = FIELD; if (this.end) return null;
    if (this.id === 'turns' && this.step === 2) return at(F.x, F.z, 12); if (this.id === 'thermal') { const q = this.thermal; return { x: q.x, z: q.z, y: q.base + 480 }; }
    if (this.id === 'circuit') return this.step === 0 ? at(CIRCUIT.x, CIRCUIT.base, 100) : this.step === 1 ? at(F.x, CIRCUIT.base - 60, 80) : at(F.x, F.z, 8);
    if (this.id === 'ridge') { if (this.step === 2 && this.pema && !this.pema.past) return { x: this.pema.x, y: this.pema.y + 9, z: this.pema.z }; return at(this.step < 2 ? RIDGE.west : RIDGE.east, RIDGE.z, 210); } return null;
  }
}
