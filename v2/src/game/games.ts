// Four games on open ground near the landing field: gully cricket, kabaddi, sky steps and a chai stall.
// The rules are those of the first game. No drawing and no page here, so test players can play them.
// On a ground, d runs forward from its near edge, q to the right of that, and u up.
import { FIELD, FOREST, LAUNCH, makeRng, type Land } from '../core/land.ts';
import type { Roads } from '../core/roads.ts';
import type { Words } from '../ui/text.ts';
import type { Blocks } from './blocks.ts';
import type { Solid } from './flight.ts';
export type GameId = 'cricket' | 'kabaddi' | 'sky' | 'chai';
export const GAMES: GameId[] = ['cricket', 'kabaddi', 'sky', 'chai'];
/** x, y: -1..1, right and forward. tap: the action key went down this frame. put: a thing chosen at the stall */
export type Pad = { x: number; y: number; tap: boolean; put?: string };
export type Pitch = { id: GameId; x: number; z: number; h: number; y: number; r: number };
export type Done = { stars: number; won: boolean; line: [Words, number, number]; best: number };
export type Beep = 'hit' | 'good' | 'great' | 'bad' | 'tap' | 'bell';
const TAU = Math.PI * 2, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** how far each game reaches along and to each side, and how much its ground may rise and fall */
const SIZE: Record<GameId, { len: number; half: number; tilt: number }> = { cricket: { len: 58, half: 15, tilt: 3.2 }, kabaddi: { len: 21, half: 7, tilt: 1.3 }, sky: { len: 26, half: 13, tilt: 3.5 }, chai: { len: 13, half: 5, tilt: 0.7 } };
/** a point of a ground, in the world */
export const spot = (g: { x: number; z: number; h: number }, d: number, q: number): [number, number] => { const s = Math.sin(g.h), c = Math.cos(g.h); return [g.x + s * d - c * q, g.z + c * d + s * q]; };

/** open, level, dry ground for each game, round the landing field. Never within 220 m of a holy place, and never on a road */
export function layPitches(L: Land, B: Blocks | null, solids: Solid[], roads: Roads): Pitch[] {
  const out: Pitch[] = [], holy = L.site?.places.filter(p => p.holy) ?? [], base = Math.atan2(LAUNCH.x - FIELD.x, LAUNCH.z - FIELD.z), y0 = L.height(FIELD.x, FIELD.z);
  for (const id of GAMES) {
    const S = SIZE[id]; let best: Pitch | null = null, score = 1e9;
    for (let R = Math.min(95, FIELD.r * 0.6); R <= 460; R += 20) { if (best && R * 0.012 > score) break; for (let j = 0; j < 24; j++) for (let k = 0; k < 4; k++) {
      const a = base + j * TAU / 24, h = a + k * Math.PI / 2, cx = FIELD.x + Math.sin(a) * R, cz = FIELD.z + Math.cos(a) * R, g = { x: cx - Math.sin(h) * S.len / 2, z: cz - Math.cos(h) * S.len / 2, h }, r = Math.hypot(S.len / 2, S.half);
      if (LAUNCH.tow && Math.abs((cx - LAUNCH.x) * Math.cos(LAUNCH.a) - (cz - LAUNCH.z) * Math.sin(LAUNCH.a)) < r + 12 && (cx - LAUNCH.x) * Math.sin(LAUNCH.a) + (cz - LAUNCH.z) * Math.cos(LAUNCH.a) > -40) continue;   // clear of the winch
      if (Math.hypot(cx - LAUNCH.x, cz - LAUNCH.z) < r + 25 || holy.some(p => Math.hypot(p.x - cx, p.z - cz) < 220) || out.some(p => { const [x, z] = spot(p, SIZE[p.id].len / 2, 0); return Math.hypot(x - cx, z - cz) < p.r + r + 8; })) continue;
      let lo = 1e9, hi = -1e9, ok = Math.abs(L.height(cx, cz) - y0) < 30; for (let d = -2; ok && d <= S.len + 2; d += 4) for (let q = -S.half; q <= S.half; q += S.half / 2) { const [x, z] = spot(g, d, q), y = L.height(x, z); lo = Math.min(lo, y); hi = Math.max(hi, y); if (hi - lo > S.tilt * 1.8 || L.wet(x, z) || L.mask(FOREST, x, z) > 0.45 || B?.wall(x, z, y) || solids.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 2) || roads.away(x, z) < 6) { ok = false; break; } }
      if (!ok) continue; if (!L.site && Math.hypot(cx - FIELD.x + 68, cz - FIELD.z + 48) < r + 38) continue;   // the parked wings and the tent
      const v = (hi - lo) / S.tilt * 2 + R * 0.012; if (v < score) { score = v; best = { id, ...g, y: hi, r }; }
    } }
    if (best) out.push(best);
  }
  return out;
}

export abstract class Game {
  readonly g: Pitch; readonly lvl: number; protected L: Land; protected rnd: () => number; t = 0; n = 0; done: Done | null = null; tip: Words = 'gt_cricket';
  /** the player: where, which way, how fast, and arms (0 down to 1 straight up) */
  me = { x: 0, y: 0, z: 0, h: 0, v: 0, arms: -1 }; eye: [number, number, number] = [0, 0, 0]; aim: [number, number, number] = [0, 0, 0];
  say: (k: Words, n?: number) => void = () => { }; beep: (b: Beep, n?: number) => void = () => { };
  constructor(L: Land, g: Pitch, lvl: number, seed: number) { this.L = L; this.g = g; this.lvl = lvl; this.rnd = makeRng(seed); }
  ground(d: number, q: number) { const [x, z] = spot(this.g, d, q); return this.L.height(x, z); }
  protected put(d: number, q: number, y: number, h: number, v: number) { const [x, z] = spot(this.g, d, q); Object.assign(this.me, { x, z, y, h: this.g.h - h, v }); }
  protected cam(d: number, q: number, u: number, d2: number, q2: number, u2: number, base: number) { const [x, z] = spot(this.g, d, q), [a, b] = spot(this.g, d2, q2); this.eye = [x, Math.max(base + u, this.L.height(x, z) + 1), z]; this.aim = [a, base + u2, b]; }
  protected end(stars: number, won: boolean, line: [Words, number, number], best = this.n) { this.done = { stars, won, line, best }; this.beep(won ? 'bell' : 'bad'); }
  abstract step(dt: number, i: Pad, tall: boolean): void;
}

// ===== gully cricket: chase their score in 12 balls with 3 wickets in hand =====
export const CRK = { bat: 11, bowl: 28, balls: 12, outs: 3, win: 0.24 };   // win: seconds either side of the ball that a swing still counts
const BALLS: [Words, number, number][] = [['b_straight', 1.15, 0], ['b_slow', 1.5, 0], ['b_leg', 1.35, 0.55], ['b_off', 1.35, -0.55], ['b_quick', 0.95, 0]];
export type Fielder = { a: number; d: number }; export type Shot = { a: number; runs: number; miss?: boolean; out?: 'caught' | 'bowled'; far: number; up: number; m?: Fielder; through?: boolean };
/** what a swing does. e: seconds late (+) or early (-); off: metres between bat and ball; lift: over the top; aim: -1..1 */
export function shoot(e: number, off: number, lift: boolean, aim: number, men: Fielder[]): Shot {
  const good = (1 - Math.abs(e) / CRK.win) * (1 - 0.5 * Math.min(1, Math.abs(off) / 0.8)); if (Math.abs(e) >= CRK.win || Math.abs(off) > 0.8) return { a: 0, runs: 0, miss: true, far: 0, up: 0 };
  const a = clamp(e / CRK.win * 0.75 + aim * 0.55, -1.35, 1.35); let m = men[0], gap = 9; for (const f of men) { const v = Math.abs(f.a - a); if (v < gap) { gap = v; m = f; } }
  if (lift) { if (good > 0.66) return { a, runs: 6, far: 48, up: 13 }; if (gap < 0.2) return { a: m.a, runs: 0, out: 'caught', far: m.d, up: 7, m }; return good > 0.42 ? { a, runs: 4, far: 40, up: 6 } : { a, runs: 1, far: 15, up: 4 }; }
  if (gap < 0.15) return { a: m.a, runs: good > 0.45 ? 1 : 0, far: m.d, up: 0, m }; return good > 0.6 ? { a, runs: 4, far: 40, up: 0 } : good > 0.35 ? { a, runs: 2, far: 27, up: 0 } : { a, runs: 1, far: 15, up: 0 };
}
export class Cricket extends Game {
  of: number; outs = 0; ball = 0; bq = 0; sw = 9; swung = false; ph: 'run' | 'ball' | 'hit' = 'run'; pt = 0; b = { kind: 'b_straight' as Words, T: 1.15, q0: 0, q1: 0 }; men: Fielder[] = []; s: Shot = { a: 0, runs: 0, far: 0, up: 0 }; over: string[] = []; base: number;
  constructor(L: Land, g: Pitch, lvl: number, seed: number) { super(L, g, lvl, seed); this.of = 18 + 3 * Math.min(lvl, 8); this.base = -1e9; for (let d = 8; d <= 30; d += 2) for (const q of [-1.6, 0, 1.6]) this.base = Math.max(this.base, this.ground(d, q)); this.base += 0.06; this.next(); }
  private next() {
    const R = this.rnd, B = BALLS[this.lvl < 1 && this.ball < 3 ? this.ball % 2 : Math.floor(R() * 5)], q = (R() - 0.5) * 1.9; this.ph = 'run'; this.pt = 0; this.b = { kind: B[0], T: B[1] * (1.12 - Math.min(0.2, this.lvl * 0.025)), q0: q - B[2], q1: q }; this.swung = false;
    this.men = [-1.0, -0.36, 0.3, 0.92].map(a => ({ a: a + (R() - 0.5) * 0.3, d: 20 + R() * 9 }));
  }
  /** the ball t seconds after it left the hand: along, across, up */
  at(t: number): [number, number, number] { const b = this.b, u = t / b.T, k = 0.62, v = (u - k) / (1 - k); return [CRK.bowl - 1 - (CRK.bowl - 1 - CRK.bat) * u, u < k ? b.q0 : b.q0 + (b.q1 - b.q0) * Math.min(1.25, v), u < k ? 2 * (1 - (u / k) * (u / k)) + 0.06 : 0.06 + 1.1 * Math.sin(Math.min(1, v * 0.42) * Math.PI * 0.95)]; }
  /** where the ball is now, in the same three measures; null while the bowler still holds it */
  get pos(): [number, number, number] | null {
    if (this.ph === 'run') return null; if (this.ph === 'ball') return this.at(this.pt); const s = this.s; if (s.through) return this.at(this.b.T * 1.1 + this.pt); const T = s.far / 27, u = Math.min(1, this.pt / Math.max(0.35, T)), k = s.up ? u : 1 - (1 - u) * (1 - u);
    return [CRK.bat + Math.cos(s.a) * s.far * k, this.b.q1 * (1 - k) + Math.sin(s.a) * s.far * k, s.up ? 0.8 * (1 - u) + 4 * s.up * u * (1 - u) + (s.out ? 1.2 * u : 0.1 * u) : 0.12 + 0.6 * (1 - u) * Math.abs(Math.cos(u * 9))];
  }
  private count(v: number | 'W') { this.ball++; if (v === 'W') this.outs++; else this.n += v; this.over.push(v === 'W' ? 'W' : v ? String(v) : '·'); }
  step(dt: number, i: Pad, tall: boolean) {
    if (this.done) return; const b = this.b; this.t += dt; this.pt += dt; this.sw += dt; const live = this.ph !== 'hit'; if (live) this.bq = clamp(this.bq + i.x * 2.9 * dt, -1.5, 1.5);
    const y = Math.max(this.base, this.ground(CRK.bat, this.bq)); this.put(CRK.bat, this.bq - 0.5, y, 0.25, live ? Math.abs(i.x) * 1.2 : 0); this.cam(CRK.bat - (tall ? 7.4 : 6.2), 0.9, 3.0, CRK.bat + 12, 0, 0.8, this.base);
    if (this.ph === 'run' && this.pt > 1.7) { this.ph = 'ball'; this.pt = 0; }
    else if (this.ph === 'ball') {
      if (i.tap && !this.swung && this.pt > b.T * 0.35) {
        this.swung = true; this.sw = 0; const e = this.pt - b.T, s = shoot(e, this.bq - b.q1, i.y > 0.5, i.x, this.men);
        if (s.miss) this.say(Math.abs(e) < CRK.win ? 'g_line' : e < 0 ? 'g_early' : 'g_late');
        else { this.s = s; this.ph = 'hit'; this.pt = 0; this.beep(s.runs >= 4 ? 'great' : 'hit'); if (s.out) this.say('g_caught'); else if (s.runs === 6) this.say('g_six'); else if (s.runs === 4) this.say('g_four'); else if (s.runs) this.say('g_runs', s.runs); else this.say('g_fielder'); this.count(s.out ? 'W' : s.runs); }
      }
      if (this.ph === 'ball' && this.pt > b.T * 1.1 + (this.swung ? 0 : 0.1)) { this.ph = 'hit'; this.pt = 0; const out = Math.abs(b.q1) < 0.3; this.s = { a: 0, runs: 0, far: 0, up: 0, through: true, out: out ? 'bowled' : undefined }; if (out) { this.say('g_bowled'); this.beep('bad'); } else if (!this.swung) this.say('g_norun'); this.count(out ? 'W' : 0); }
    } else if (this.ph === 'hit' && this.pt > (this.s.runs >= 4 ? 2.3 : 1.7)) {
      if (this.n >= this.of) return this.end(this.outs < 2 ? 3 : 2, true, ['r_cricketWon', this.n, CRK.balls - this.ball]);
      if (this.outs >= CRK.outs || this.ball >= CRK.balls) return this.end(this.n * 2 >= this.of ? 1 : 0, false, ['r_cricketLost', this.n, this.of - this.n]); this.next();
    }
  }
}

// ===== kabaddi: five raids, each in one breath =====
export const KB = { mid: 8, baulk: 11.75, end: 18.5, side: 5.2, raids: 5, breath: 24, men: 7 };
export type Defender = { u: number; d: number; q: number; tag: boolean; dart: number; h: number; v: number };
export class Kabaddi extends Game {
  them = 0; raid = 0; men = KB.men; ph: 'raid' | 'res' | 'them' = 'raid'; pt = 0; d = 0; q = 0; h = 0; br = KB.breath; grip = 0; tags = 0; lu = 0; private scored = false; private cool = 0; private dartT = 2.6; down = false; def: Defender[] = [];
  constructor(L: Land, g: Pitch, lvl: number, seed: number) { super(L, g, Math.min(6, lvl), seed); this.tip = 'gt_kabaddi'; this.start(); }
  private start() { Object.assign(this, { ph: 'raid', pt: 0, d: KB.mid - 3, q: 0, h: 0, br: KB.breath, grip: 0, tags: 0, lu: 0, cool: 0, dartT: 2.6, down: false, scored: false }); this.def = []; for (let i = 0; i < this.men; i++) { const u = this.men > 1 ? i / (this.men - 1) * 2 - 1 : 0; this.def.push({ u, d: 14.6 + (1 - u * u) * 1.8, q: u * 4.3, tag: false, dart: 0, h: Math.PI, v: 0 }); } }
  private over(k: Words, them: number, good: boolean, n?: number) { this.ph = 'res'; this.pt = 0; this.say(k, n); this.them += them; this.beep(good ? 'great' : 'bad'); }
  step(dt: number, i: Pad, tall: boolean) {
    if (this.done) return; this.t += dt; this.pt += dt; const n = Math.max(1, Math.hypot(i.x, i.y)), f = i.y / n, s = i.x / n, go = Math.hypot(f, s), lvl = this.lvl, in0 = this.d > KB.mid; let v = 0;
    if (this.ph === 'raid') {
      this.lu = Math.max(0, this.lu - dt); this.cool = Math.max(0, this.cool - dt); if (i.tap && this.cool <= 0) { this.lu = 0.28; this.cool = 0.6; this.grip = Math.max(0, this.grip - 0.14); this.beep('tap'); }
      v = 4.5 * (1 - 0.55 * this.grip) * (this.lu > 0 ? 1.45 : 1); this.d = clamp(this.d + f * v * dt, 1, KB.end); this.q = clamp(this.q + s * v * dt, -KB.side, KB.side); if (go > 0.15) this.h += turn(Math.atan2(s, f) - this.h) * Math.min(1, dt * 12); v *= go;
      const deep = this.d > KB.mid, reach = this.lu > 0 ? 1.55 : 0.85, far = (o: Defender) => Math.hypot(o.d - this.d, o.q - this.q); if (deep) this.br -= dt; let hold = 0;
      const live = this.def.filter(o => !o.tag), near = live.slice().sort((a, b) => far(a) - far(b)); this.dartT -= dt;
      if (deep && this.dartT <= 0) { const o = near.find(k => k.dart <= 0); if (o && far(o) < 5.5) o.dart = 1.05; this.dartT = 2.6 - lvl * 0.18 + this.rnd() * 1.2; }
      for (const o of this.def) {
        o.h = Math.atan2(this.q - o.q, this.d - o.d); let td, tq, sp; const rank = near.indexOf(o);
        if (o.tag) { td = KB.end + 1.6; tq = o.q; sp = 2; }   // out: off at the back
        else if (o.dart > 0) { o.dart -= dt; td = o.d; tq = o.q; sp = 0; if (o.dart < 0.6 && deep) { td = this.d; tq = this.q; sp = 4.6 + lvl * 0.12; } }   // first arms up, then in they come
        else if (this.tags && deep && rank < 3) { td = this.d - 0.3; tq = this.q; sp = 3.1 + lvl * 0.12; }   // between you and home
        else { td = clamp(Math.max(this.d + 2.6, 14.6 + (1 - o.u * o.u) * 1.6), KB.mid + 2.6, KB.end - 0.4); tq = o.u * 4.3 + (deep ? this.q * 0.35 * (1 - Math.abs(o.u)) : 0); sp = 2.7; }
        const e = Math.hypot(td - o.d, tq - o.q), m = Math.min(e, sp * dt); o.v = e > 0.05 ? sp : 0; if (m > 0) { o.d += (td - o.d) / e * m; o.q += (tq - o.q) / e * m; } if (o.tag) continue;
        o.d = Math.max(KB.mid + 0.35, o.d); for (const p of live) if (p !== o && !p.tag) { const x = o.d - p.d, z = o.q - p.q, w = Math.hypot(x, z) || 0.01; if (w < 0.75) { o.d += x / w * (0.75 - w) * 0.3; o.q += z / w * (0.75 - w) * 0.3; } }
        if (!deep) continue; const D = far(o);
        if (D < reach) { o.tag = true; this.tags++; if (D < 0.95) this.grip = Math.min(0.95, this.grip + 0.26); this.beep('good', this.tags); this.say('g_touch', this.tags); } else if (D < 1.15) hold++;   // close up, the one you touch grabs at you
      }
      this.grip = clamp(this.grip + (hold ? hold * 1.1 : -0.75) * dt, 0, 1);
      if (in0 && this.d <= KB.mid && this.tags) { const k = this.tags; this.scored = true; this.n += k; this.men -= k; if (this.men <= 0) { this.n += 2; this.men = KB.men; this.over('g_allout', 0, true, k + 2); } else this.over('g_home', 0, true, k); }
      else if (this.grip >= 1) { this.over('g_held', 1, false); this.down = true; } else if (this.pt > 30 && !this.tags) this.over('g_thirty', 0, false); else if (this.br <= 0) { this.over('g_breath', 1, false); this.down = true; }
    } else if (this.pt > 2) {   // their raid, told in a line, and then yours again
      if (this.ph === 'res') { const k = this.rnd(), t = this.scored && k < 0.5 - lvl * 0.04 ? 0 : k < 0.85 - lvl * 0.03 ? 1 : 2; this.them += t; this.men = Math.min(KB.men, this.men + t); this.ph = 'them'; this.pt = 0; this.down = false; if (!t) this.n++; if (t) this.say('g_theirs', t); else this.say('g_caughtThem'); }
      else { if (++this.raid >= KB.raids) { const w = this.n - this.them; return this.end(w >= 3 ? 3 : w > 0 ? 2 : w === 0 ? 1 : 0, w > 0, ['r_kabaddi', this.n, this.them], Math.max(0, w)); } this.start(); this.say('g_raid', this.raid + 1); }
    }
    if (this.ph === 'them') { this.d += (KB.mid - 3 - this.d) * Math.min(1, dt * 3); this.q *= 1 - Math.min(1, dt * 3); this.h = 0; }
    const y = this.g.y + 0.26; this.put(this.d, this.q, y, this.h, v); this.cam(this.d * 0.45 - (tall ? 5.6 : 3.4), this.q * 0.3, tall ? 7.4 : 6, 11 + (this.d - KB.mid) * 0.25, this.q * 0.45, 0.4, y);
    this.tip = this.ph !== 'raid' ? 'gt_wait' : this.grip > 0.25 ? 'gt_free' : this.tags ? 'gt_home' : this.d <= KB.mid ? 'gt_cross' : 'gt_lunge';
  }
}

// ===== sky steps: jump up a spiral of courtyard things to the bell =====
export const SK = { n: 26, R: 8.6, g: 19, jump: 8.1, v: 5.6, bounce: 12.6 };
export type StepKind = 'cot' | 'thali' | 'crate' | 'dhol' | 'flag' | 'top';
export type Plate = { i: number; k: StepKind; r: number; a: number; x0: number; z0: number; y: number; x: number; z: number; t: number; off: number; ph: number; mv: number; coin: boolean };
export class Sky extends Game {
  pl: Plate[] = []; cp = 0; falls = 0; hi = 0; private buf = 9; got = 0; px = 0; py = 0; pz = 0; vx = 0; vy = 0; vz = 0; on: Plate | null = null; private up = 0; yaw = 0; readonly of = SK.n - 1;
  constructor(L: Land, g: Pitch, lvl: number, seed: number) {
    super(L, g, lvl, seed); this.tip = 'gt_sky'; const R = makeRng(Math.floor(Math.abs(g.x * 3 + g.z)) + 11), c = spot(g, 13, 0); let a = -Math.PI / 2, h = 0, last: StepKind = 'flag';   // each place has its own course, the same every time
    for (let i = 0; i < SK.n; i++) {
      const flag = i % 6 === 0, top = i === SK.n - 1, k: StepKind = top ? 'top' : flag ? 'flag' : last === 'dhol' ? 'cot' : (['cot', 'thali', 'crate', 'dhol', 'cot', 'thali', 'crate'] as const)[Math.floor(R() * 7)], r = top ? 2.4 : flag ? 1.7 : k === 'crate' ? 1.15 : 1.3;
      if (i) { const p = this.pl[i - 1], up = last === 'dhol' ? 2.6 + R() * 0.5 : 0.45 + R() * 0.5, gap = last === 'dhol' ? 1.5 : 1.2 + R() * 0.5 + Math.min(i, 18) * 0.025; a += (p.r + r + gap) / SK.R; h += up; }
      const w = SK.R + (R() - 0.5) * 1.0, x = c[0] + Math.sin(a) * w, z = c[1] + Math.cos(a) * w; this.pl.push({ i, k, r, a, x0: x, z0: z, y: g.y + 2.2 + h, x, z, t: 0, off: 0, ph: R() * 6, mv: k === 'thali' ? 0.75 : 0, coin: !flag && !top && i % 2 === 1 }); last = k;
    }
    this.back();
  }
  private back() { for (const q of this.pl) { q.t = 0; q.off = 0; } const p = this.pl[this.cp]; this.px = p.x; this.pz = p.z; this.py = p.y; this.vx = this.vz = this.vy = 0; this.on = p; this.up = 0; this.yaw = p.a + Math.PI / 2; }
  step(dt: number, i: Pad, tall: boolean) {
    if (this.done) return; this.t += dt;
    for (const p of this.pl) {   // plates slide to and fro; a crate drops away a second after you land on it, and comes back
      if (p.mv) { const s = Math.sin(this.t * 1.1 + p.ph) * p.mv, nx = p.x0 + Math.sin(p.a) * s, nz = p.z0 + Math.cos(p.a) * s; if (this.on === p) { this.px += nx - p.x; this.pz += nz - p.z; } p.x = nx; p.z = nz; }
      if (p.k === 'crate') { if (p.off > 0) { p.off -= dt; if (p.off <= 0) p.t = 0; } else if (p.t > 0) { p.t += dt; if (p.t > 1.25) { p.off = 2.2; if (this.on === p) { this.on = null; this.up = 0; this.vy = 0; } } } }
    }
    const nx = this.pl[Math.min(SK.n - 1, (this.on ? this.on.i : this.hi) + 1)], dy = turn(Math.atan2(nx.x - this.px, nx.z - this.pz) - this.yaw); if (this.on && this.on.i < SK.n - 1) this.yaw += dy * Math.min(1, dt * 3.2);   // the view turns to the next step, and holds still in the air
    const n = Math.max(1, Math.hypot(i.x, i.y)), f = i.y / n, s = i.x / n, si = Math.sin(this.yaw), co = Math.cos(this.yaw), tx = (si * f - co * s) * SK.v, tz = (co * f + si * s) * SK.v, k = Math.min(1, dt * (this.on ? 14 : 5));
    this.vx += (tx - this.vx) * k; this.vz += (tz - this.vz) * k; this.buf = i.tap ? 0 : this.buf + dt; this.up = this.on ? 0 : this.up + dt;
    if (this.buf < 0.14 && (this.on || this.up < 0.12 && this.vy <= 0)) { this.vy = SK.jump; this.on = null; this.up = 1; this.buf = 9; this.beep('tap'); }
    const y0 = this.py; this.px += this.vx * dt; this.pz += this.vz * dt; if (this.on) { const p = this.on; if (Math.hypot(this.px - p.x, this.pz - p.z) > p.r + 0.15) { this.on = null; this.up = 0; this.vy = 0; } else this.py = p.y; }
    if (!this.on) {
      this.vy -= SK.g * dt; this.py += this.vy * dt;
      if (this.vy <= 0) for (const p of this.pl) if (p.off <= 0 && y0 >= p.y - 0.06 && this.py <= p.y && Math.hypot(this.px - p.x, this.pz - p.z) < p.r + 0.2) {
        this.py = p.y; if (p.k === 'dhol') { this.vy = SK.bounce; this.up = 1; this.beep('hit'); this.say('g_boing'); } else { this.vy = 0; this.on = p; if (p.k === 'crate' && !p.t) p.t = 0.01; }
        if (p.i > this.hi) { this.hi = p.i; this.n = p.i; } if (p.k === 'flag' && p.i > this.cp) { this.cp = p.i; this.say('g_saved'); this.beep('good', 2); } if (p.coin) { p.coin = false; this.got++; this.beep('good'); } break;
      }
    }
    if (this.py < this.pl[this.cp].y - 7) { this.falls++; this.beep('bad'); this.back(); this.hi = this.cp; this.say('g_fell'); }
    const v = Math.hypot(this.vx, this.vz); Object.assign(this.me, { x: this.px, y: this.py, z: this.pz, v: this.on ? v : 0, arms: this.on ? -1 : 0.75 }); if (v > 0.6) this.me.h = Math.atan2(this.vx, this.vz); else if (this.t < 0.1) this.me.h = this.yaw;
    const D = tall ? 8.4 : 6.4; this.eye = [this.px - si * D, this.py + 3.9, this.pz - co * D]; this.aim = [this.px + si * 2.4, this.py + 1, this.pz + co * 2.4]; this.tip = this.on?.k === 'crate' ? 'gt_drop' : 'gt_sky';
    if (this.on === this.pl[SK.n - 1]) { const T = Math.round(this.t); this.end(this.falls <= 2 && T <= 110 ? 3 : this.falls <= 8 ? 2 : 1, true, ['r_sky', T, this.falls], T); }
  }
}

// ===== the chai stall: make each glass as it was ordered =====
export const CH = { shift: 85, max: 3, wait: 27, d: 3.6 };
export const ADD = ['g', 'e', 's', 'b'] as const; export type Add = typeof ADD[number]; export type Order = Partial<Record<Add, boolean>>;   // ginger, cardamom (elaichi), sugar, biscuit
export type Guest = { i: number; s: number; o: Order; W: number; wait: number; d: number; bye: number; ok: boolean; cross: boolean };
export class Chai extends Game {
  cup: Order = {}; who: Guest[] = []; private next = 0.4; lost = 0; coins = 0; private id = 0; arm = 9;
  constructor(L: Land, g: Pitch, lvl: number, seed: number) { super(L, g, lvl, seed); this.tip = 'gt_chai'; }
  private order(): Order { const R = this.rnd, o: Order = {}, hard = this.n < 2 ? 0.3 : 0.55; for (const k of ['g', 'e', 's'] as const) o[k] = R() < hard; o.b = R() < (this.n >= 3 ? 0.35 : 0); if (!o.g && !o.e && !o.s && !o.b) o[this.id % 2 ? 'g' : 's'] = true; return o; }
  static same(a: Order, b: Order) { return ADD.every(k => !!a[k] === !!b[k]); }
  /** waiting at the counter, nearest slot first */
  get row() { return this.who.filter(c => !c.ok && !c.cross).sort((a, b) => a.s - b.s); }
  get left() { return Math.max(0, CH.shift - this.t); }
  private serve() {
    const c = this.row.filter(w => w.d < 0.05 && Chai.same(w.o, this.cup)).sort((a, b) => a.wait - b.wait)[0]; if (!c) { this.say('g_nobody'); this.beep('bad'); return; }
    const pay = 1 + (c.o.b ? 1 : 0) + (c.wait > c.W * 0.45 ? 1 : 0); c.ok = true; c.bye = 0; this.n++; this.cup = {}; this.coins += pay; this.arm = 0; this.beep('great'); this.say(c.wait > c.W * 0.45 ? 'g_perfect' : 'g_thanks');
  }
  step(dt: number, i: Pad, tall: boolean) {
    if (this.done) return; this.t += dt; this.arm += dt; const open = this.t < CH.shift;
    if (i.put === 'serve' || i.tap) this.serve(); else if (i.put && ADD.includes(i.put as Add)) { const k = i.put as Add; this.cup[k] = !this.cup[k]; this.arm = 0; this.beep('tap', ADD.indexOf(k)); }
    this.next -= dt; const row = this.row;
    if (open && this.next <= 0 && row.length < CH.max) { const W = CH.wait - Math.min(7, this.n * 0.5) - Math.min(5, this.lvl), s = [0, 1, 2].find(k => !row.some(c => c.s === k))!; this.who.push({ i: this.id++, s, o: this.order(), W, wait: W, d: 1, bye: 0, ok: false, cross: false }); this.next = Math.max(3.4, 7.6 - this.n * 0.25); }
    for (const c of this.who) { if (c.ok || c.cross) c.bye += dt; else if (c.d > 0) c.d = Math.max(0, c.d - dt * 0.9); else if ((c.wait -= dt) <= 0) { c.cross = true; this.lost++; this.say('g_left'); this.beep('bad'); } } this.who = this.who.filter(c => c.bye < 2.2);
    const y = this.g.y; this.put(CH.d, 0, y, 0, 0); this.me.arms = this.arm < 0.35 ? 0.42 : -1; this.cam(tall ? -1.6 : 1.7, 0, tall ? 3.5 : 2.35, 6, 0, tall ? 1.3 : 0.95, y);
    if (!open && !this.row.length) this.end(this.n >= 8 && !this.lost ? 3 : this.n >= 5 ? 2 : this.n >= 2 ? 1 : 0, this.n >= 5, ['r_chai', this.n, this.coins]);
  }
}
export const newGame = (id: GameId, L: Land, g: Pitch, lvl: number, seed: number): Game => new ({ cricket: Cricket, kabaddi: Kabaddi, sky: Sky, chai: Chai }[id])(L, g, lvl, seed);
/** points for a result: the stars, and a little more for a first win at a higher level */
export const prize = (d: Done, lvl: number) => d.stars * 50 + (d.won ? 20 + 5 * Math.min(lvl, 8) : 0);
