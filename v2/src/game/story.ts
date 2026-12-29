// Plays a story: who stands where, what the current step asks for, and when it is done. No drawing and no page, so tests can play every mission.
import { FIELD, LAUNCH, makeRng, TEA, type Land } from '../core/land.ts';
import type { Line as Road, Roads } from '../core/roads.ts';
import type { Blocks } from './blocks.ts';
import type { Landing, Solid } from './flight.ts';
import type { RideId } from './drive.ts';
import type { Step, Tale } from '../tales/types.ts';

export type Actor = { id: string; x: number; y: number; z: number; h: number; v: number; walked: number; tired: number; fly: boolean; bank: number };
export type Item = { x: number; y: number; z: number; got: boolean };
export type Tailed = { kind: string; line: Road; s: number; way: 1 | -1; x: number; z: number; go: boolean; end: number };
/** what the player is doing right now, as far as a story cares */
export type Me = { x: number; y: number; z: number; mode: 'ready' | 'fly' | 'walk' | 'crash'; agl: number; speed: number; ride: RideId | null; tow: boolean; view: number; helped?: number };
export type Fail = 'seen' | 'lost' | 'late' | 'beaten' | 'wide';
export type Act = 'talk' | 'look' | 'shot' | 'play' | null;
/** after this many seconds of searching the marker helps */
const LOST = 75;
export const HILL = { x: -3120, z: 3560 };
export const TALK = 4.6, CATCH = 1.75, NEAR = 9, HEAR = 260, TAIL = { near: 9, far: 130, start: 48, len: 520 };
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** where people can stand and walk */
export class Ground {
  readonly L: Land; readonly blocks: Blocks | null; readonly solids: Solid[]; readonly roads: Roads;
  constructor(L: Land, blocks: Blocks | null, solids: Solid[], roads: Roads) { this.L = L; this.blocks = blocks; this.solids = solids; this.roads = roads; }
  free(x: number, z: number, gap = 0.6) { const { L } = this, y = L.height(x, z); return Math.abs(x) < 7600 && Math.abs(z) < 7600 && !L.wet(x, z) && !this.blocks?.wall(x, z, y) && !this.solids.some(q => Math.hypot(q.x - x, q.z - z) < q.r + gap) && (this.blocks?.floor(x, z, y + 4) ?? -1e9) <= y + 0.6; }
  /** how high the ground is to stand on, with paving and low steps */
  top(x: number, z: number) { const y = this.L.height(x, z), f = this.blocks?.floor(x, z, y + 4) ?? -1e9; return f > y && f <= y + 0.61 ? f : y; }
  steep(x: number, z: number) { const y = this.L.height(x, z); return Math.abs(this.L.height(x + 2, z) - y) + Math.abs(this.L.height(x, z + 2) - y); }
  /** the nearest open, dry, fairly level ground round a point: never in a wall, never on a roof */
  open(cx: number, cz: number, from: number, to: number, step: number, steep = 1.6, a0 = 0, off = 0): [number, number] | null { for (let r = from; r < to; r += step) for (let k = 0; k < 18; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) / 18 * 6.283, X = cx + Math.sin(a) * r, Z = cz + Math.cos(a) * r; if (!this.free(X, Z) || this.steep(X, Z) > steep || off && this.roads.away(X, Z) < off) continue; return [X, Z]; } return null; }
  /** is this open ground, and not a yard with walls all round? Someone has to be able to walk out of it */
  out(x: number, z: number) { const C = 2.5, seen = new Set<number>(), q: [number, number][] = [[0, 0]]; seen.add(0); for (let n = 0; n < q.length && n < 5000; n++) { const [i, j] = q[n]; if (Math.hypot(i, j) * C > 95) return true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + a + 200) * 400 + j + b + 200; if (seen.has(k)) continue; seen.add(k); const X = x + (i + a) * C, Z = z + (j + b) * C; if (this.free(X, Z) && this.free(X - a * C / 2, Z - b * C / 2)) q.push([i + a, j + b]); } } return false; }
  /** a spot with room around it, where a person can wait and be walked up to */
  room(cx: number, cz: number, from: number, to: number, a0 = 0): [number, number] {
    for (const [steep, need, off] of [[1.4, 11, 7], [2.4, 9, 5], [4, 6, 0]]) for (let r = from; r < to; r += 7) for (let k = 0; k < 18; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) / 18 * 6.283, X = cx + Math.sin(a) * r, Z = cz + Math.cos(a) * r; if (!this.free(X, Z) || this.steep(X, Z) > steep || off && this.roads.away(X, Z) < off) continue; let n = 0; for (let j = 0; j < 12; j++) { const b = j / 12 * 6.283; if (this.free(X + Math.sin(b) * 7, Z + Math.cos(b) * 7) && this.free(X + Math.sin(b) * 3.5, Z + Math.cos(b) * 3.5)) n++; } if (n >= need && this.out(X, Z)) return [X, Z]; }
    return this.open(cx, cz, from, to * 2, 9, 5) ?? [cx, cz];
  }
}

export class Story {
  readonly tale: Tale; i: number; readonly G: Ground; private gompa: { x: number; z: number }; private R: () => number;
  who: Actor | null = null; old: Actor[] = []; private me: [number, number] | null = null; items: Item[] = []; car: Tailed | null = null; spot: [number, number] = [0, 0]; smoke: [number, number] | null = null; act: Act = null; done = false; time = 0; left = -1; total = 0; count = 0; tip = ''; said = -1; /** how loud the hidden sound is (0 to 1), how far to the right (-1 to 1), and how far ahead (-1 to 1) */ loud = 0; side = 0; ahead = 1;
  private base = NaN; private near = 0; private far = 0; private think = 0; private dir = 0; private home: [number, number] = [0, 0]; private walkT = 0; from: [number, number] | null = null; private wrong = new Set<number>(); private lost = false;
  onDone: (s: Step, i: number) => void = () => { }; onFail: (w: Fail, n: number) => void = () => { }; onItem: (i: Item, n: number, of: number) => void = () => { }; onTalk: (k: number) => void = () => { }; onEnd: () => void = () => { };
  constructor(tale: Tale, i: number, G: Ground, gompa: { x: number; z: number }) { this.tale = tale; this.G = G; this.gompa = gompa; this.i = clamp(Math.floor(i) || 0, 0, tale.steps.length - 1); this.R = makeRng(tale.id.length * 131 + tale.id.charCodeAt(0) * 17 + tale.id.charCodeAt(1)); this.set(); }
  get step(): Step { return this.tale.steps[this.i]; }
  /** the middle of a named spot */
  static at(L: Land, at: string | undefined, gompa: { x: number; z: number }): [number, number] | null {
    if (at === 'launch') return [LAUNCH.x, LAUNCH.z]; if (at === 'field' || !at) return [FIELD.x, FIELD.z]; if (!L.site) return at === 'tea' ? [TEA.x, TEA.z] : at === 'gompa' ? [gompa.x, gompa.z] : at === 'trek' ? [HILL.x, HILL.z] : null; const s = L.site.places.find(p => p.name === at); return s ? [s.x, s.z] : null;
  }
  /** steps that begin with a flight */
  get airy() { const k = this.step.k; return k === 'air' || k === 'sky' || k === 'dist' || k === 'gain' || k === 'land' || !!this.step.rival; }
  private place(at: string | undefined) { return Story.at(this.G.L, at, this.gompa) ?? [FIELD.x, FIELD.z] as [number, number]; }
  /** where people wait near a spot: off to the side at the launch, just off the ring at the field, outside the walls at a sight */
  private stand(at: string | undefined): [number, number] {
    const [x, z] = this.place(at), G = this.G; if (at === 'launch') { const c = Math.cos(LAUNCH.a), s = Math.sin(LAUNCH.a); for (const [q, f] of [[5.5, 7], [-5.5, 7], [7, 2], [-7, 2], [9, 10]]) { const X = x + c * q + s * f, Z = z - s * q + c * f; if (G.free(X, Z)) return [X, Z]; } return G.room(x, z, 6, 60); }
    if (at === 'field') return G.room(x, z, Math.min(26, FIELD.r * 0.3), 160); if (at === 'trek') return G.room(x, z, 0, 260); if (at === 'gompa' || at === 'tea') return G.room(x, z, 30, 260);
    const holy = G.L.site?.places.find(p => p.name === at)?.holy; return G.room(x, z, holy ? 62 : 30, 420, Math.atan2(FIELD.x - x, FIELD.z - z));
  }
  private actor(id: string, x: number, z: number): Actor { return { id, x, z, y: this.G.top(x, z), h: 0, v: 0, walked: 0, tired: 0, fly: false, bank: 0 }; }
  /** begins the current step, or begins it again after a miss */
  set() {
    const s = this.step, { roads } = this.G, was = this.who; this.done = false; this.act = null; this.items = []; this.car = null; this.time = 0; this.left = -1; this.total = 0; this.count = 0; this.base = NaN; this.near = this.far = this.think = this.walkT = 0; this.said = -1; this.tip = ''; this.wrong.clear(); this.smoke = null; this.from = null; this.loud = this.side = 0; this.ahead = 1;
    const mid = this.place(s.at), st = ['ask', 'choice', 'tune', 'game', 'dist', 'gain'].includes(s.k) ? this.spot : s.k === 'hark' ? this.source(s.at, s.snd!) : s.k === 'rite' || s.k === 'air' || s.k === 'land' ? mid : this.stand(s.at); this.spot = st; if (s.smoke) this.smoke = this.stand(s.at); if (s.smoke && s.k === 'air') this.spot = this.smoke!;
    // the same person stays where they stood
    const id = s.who ?? s.rival, same = was && was.id === id && !was.fly && Math.hypot(was.x - st[0], was.z - st[1]) < 160; this.who = id && s.k !== 'ask' && s.k !== 'choice' && s.k !== 'tune' ? same ? was : this.actor(id, ...(s.rival ? this.stand('launch') : st)) : (s.k === 'ask' || s.k === 'choice' || s.k === 'tune') ? was : null; if (this.who) { this.who.v = 0; this.who.tired = 0; }
    // nobody appears on top of the player, and someone who runs away gets a head start
    const far = s.k === 'chase' ? 24 : 4.5; if (this.who && this.me && !s.rival && (!same || s.k === 'chase') && Math.hypot(this.who.x - this.me[0], this.who.z - this.me[1]) < (s.k === 'chase' ? 16 : 4)) { const a0 = Math.atan2(this.who.x - this.me[0], this.who.z - this.me[1]); let q: [number, number] | null = null; for (let r = far; r > 3 && !q; r -= 3) for (let k = 0; k < 18 && !q; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) / 18 * 6.283, x = this.me[0] + Math.sin(a) * r, z = this.me[1] + Math.cos(a) * r; if (this.G.free(x, z) && this.G.steep(x, z) < 3 && this.walk(this.me, [x, z])) q = [x, z]; } const [x, z] = q ?? this.G.room(this.me[0], this.me[1], far, far + 70, a0); Object.assign(this.who, this.actor(this.who.id, x, z)); }
    // whoever you spoke to last stays about
    if (was && !was.fly && was !== this.who) { was.v = 0; this.old.unshift(was); } this.old = this.old.filter((q, k) => q.id !== id && k < 3); if (this.who && !s.rival) { this.spot = [this.who.x, this.who.z]; } this.home = [...this.spot];
    if (s.k === 'find') { const n = s.n!, a0 = this.R() * 6.283, got: Item[] = []; for (let k = 0; k < n; k++) { const a = a0 + k / n * 6.283; let q: [number, number] | null = null; for (let t = 0; t < 40 && !q; t++) { const r = 9 + ((k * 7 + t * 5) % 30), b = a + (t % 7 - 3) * 0.16, x = st[0] + Math.sin(b) * r, z = st[1] + Math.cos(b) * r; if (this.G.free(x, z) && this.G.steep(x, z) < 3 && this.walk(st, [x, z]) && !got.some(g => Math.hypot(g.x - x, g.z - z) < 5)) q = [x, z]; } q ??= this.G.open(st[0], st[1], 3 + k * 2, 60, 2, 5, a) ?? st; got.push({ x: q[0], z: q[1], y: this.G.top(...q), got: false }); } this.items = got; }
    if (s.k === 'sky') this.items = this.trail(s.n!, s.what === 'gate');
    if (s.k === 'tail') { let best: { l: Road; s: number; way: 1 | -1; q: number } | null = null; for (const l of roads.lines) for (let k = 0; k < l.p.length; k++) { const d = Math.hypot(l.p[k][0] - mid[0], l.p[k][1] - mid[1]), up = l.len - l.s[k], way = up >= l.s[k] ? 1 : -1, room = Math.max(up, l.s[k]), q = d + Math.max(0, TAIL.len + 20 - room) * 4; if (!best || q < best.q) best = { l, s: l.s[k], way, q }; } if (best) { const room = best.way > 0 ? best.l.len - best.s : best.s; this.car = { kind: s.id ?? 'auto', line: best.l, s: best.s, way: best.way, x: 0, z: 0, go: false, end: best.s + best.way * Math.min(TAIL.len, room - 12) }; this.total = Math.abs(this.car.end - best.s); this.drive(0); this.spot = [this.car.x, this.car.z]; } }
  }
  /** where a hidden sound comes from: open ground near the sight, by the water if it is a sound of water */
  private source(at: string | undefined, snd: string): [number, number] {
    const [x, z] = this.place(at), { G } = this, a0 = this.R() * 6.283; if (snd === 'hush') return this.stand(at); const m = this.me, far = (o: [number, number]) => !m || Math.hypot(o[0] - m[0], o[1] - m[1]) > 110;   // never right beside you, or there is nothing to look for
    if (snd === 'bell' || snd === 'horn' || snd === 'fall') { const from = snd === 'fall' ? 30 : 70; let o = G.room(x, z, from, 420, a0); for (let k = 1; k < 9 && !(far(o) && Math.hypot(o[0] - x, o[1] - z) < 320); k++) o = G.room(x, z, from + (k % 3) * 30, 420, a0 + k * 1.4); return o; }
    for (let r = 0; r < 300; r += 6) for (let k = 0; k < 24; k++) { const X = x + Math.sin(a0 + k * 0.2618) * r, Z = z + Math.cos(a0 + k * 0.2618) * r; if (!G.L.wet(X, Z)) continue; const o = G.open(X, Z, 3, 70, 3, 3); if (o && far(o) && G.out(...o) && Math.hypot(o[0] - x, o[1] - z) < 320) return o; }
    return G.room(x, z, 30, 420, a0);
  }
  /** can someone walk straight from a to b? */
  private walk(a: [number, number], b: [number, number]) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.2); for (let i = 1; i < n; i++) if (!this.G.free(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, 0.5)) return false; return true; }
  /** pages or rings on a gentle glide from the launch, always clear of the ground */
  private trail(n: number, gate: boolean): Item[] {
    const { L } = this.G, sn = Math.sin(LAUNCH.a), cs = Math.cos(LAUNCH.a), y0 = L.height(LAUNCH.x, LAUNCH.z), out: Item[] = [], dx = FIELD.x - LAUNCH.x, dz = FIELD.z - LAUNCH.z, D = Math.hypot(dx, dz);
    for (let k = 0; k < n; k++) { let x, z, y; if (gate) { const d = 420 + k * 560, w = Math.sin(k * 1.9) * 130; x = LAUNCH.x + dx / D * d + dz / D * w; z = LAUNCH.z + dz / D * d - dx / D * w; y = y0 + 4 - d / 8.5; } else { const d = LAUNCH.tow ? 800 + k * 210 : 260 + k * 190, w = Math.sin(k * 1.7) * 46; x = LAUNCH.x + sn * d + cs * w; z = LAUNCH.z + cs * d - sn * w; y = LAUNCH.tow ? y0 + 412 - (k + 1) * 17 : y0 + 8 - d / 12; } out.push({ x, z, y: Math.max(y, L.height(x, z) + 45), got: false }); }
    return out;
  }
  private drive(dt: number) { const c = this.car!; if (c.go) c.s += c.way * dt * 8.6; const [x, z, dx, dz] = this.G.roads.at(c.line, c.s); c.x = x + dz * c.way * 1.75; c.z = z - dx * c.way * 1.75; }
  /** a person on their feet: heads for `want`, round walls and water, and never strays far from home */
  private stride(w: Actor, want: number, top: number, leash: number, dt: number) {
    if ((this.think -= dt) <= 0) { this.think = 0.28; let best = -1e9, dir = w.h; for (let k = 0; k < 20; k++) { const a = k / 20 * 6.283, s = Math.sin(a), c = Math.cos(a); let q = Math.cos(a - want) + Math.cos(a - w.h) * 0.55; for (const d of [1.2, 2.8, 5, 8]) if (!this.G.free(w.x + s * d, w.z + c * d) || this.G.steep(w.x + s * d, w.z + c * d) > 4) { q -= d < 2 ? 9 : d < 4 ? 4 : 1.2; break; } const h = Math.hypot(w.x + s * 6 - this.home[0], w.z + c * 6 - this.home[1]); if (h > leash) q -= (h - leash) * 0.35; if (q > best) { best = q; dir = a; } } this.dir = dir; }
    w.h += clamp(turn(this.dir - w.h), -7 * dt, 7 * dt); w.v += (top - w.v) * Math.min(1, dt * 6); const nx = w.x + Math.sin(w.h) * w.v * dt, nz = w.z + Math.cos(w.h) * w.v * dt; if (this.G.free(nx, nz)) { w.x = nx; w.z = nz; w.walked += w.v * dt; } else { w.v *= 0.5; this.think = 0; } w.y = this.G.top(w.x, w.z);
  }
  /** the step is done; what happens next is up to the player's screen */
  private win() { if (this.done) return; this.done = true; this.act = null; if (this.who) this.who.v = 0; this.onDone(this.step, this.i); }
  private miss(w: Fail, n = 0) { this.onFail(w, n); }
  next() { if (!this.done) return; if (this.i + 1 >= this.tale.steps.length) { this.onEnd(); return; } this.i++; this.set(); }
  /** the big button */
  press() { const s = this.step, a = this.act; if (!a || this.done) return; if (a === 'talk' && s.k === 'lead') { this.act = null; this.walkT = 0.001; return; } if (a !== 'play') this.win(); }
  answer(n: number): boolean { const s = this.step; if (s.k === 'tune') { this.win(); return true; } if (s.k === 'ask') { if (n === 0) { this.win(); return true; } this.wrong.add(n); return false; } if (s.k === 'choice') { this.win(); return true; } return false; }
  /** answers in an order that changes from question to question; [index, already tried] */
  get answers(): [number, boolean][] { const n = this.step.a?.length ?? 0, r = this.step.k === 'ask' ? (this.i + this.tale.id.length) % n : 0; return Array.from({ length: n }, (_, i) => (i + r) % n).map(i => [i, this.wrong.has(i)]); }
  /** things that happen outside: a visit finished, a game played, a landing, a crash, back at the launch */
  tell(e: 'rite' | 'game', id: string) { if (!this.done && this.step.k === e && this.step.id === id) this.win(); }
  landed(l: Landing) { const s = this.step; if (this.done) return; if (s.k === 'land') { const d = Math.hypot(this.spot[0] - FIELD.x, this.spot[1] - FIELD.z) < 1 ? l.dist : 1e9; if (d <= s.r!) this.win(); else this.miss('wide', Math.round(d)); } else if (s.rival) this.set(); }
  relaunch() { this.lost = false; const k = this.step.k; if (!this.done && (this.step.rival || k === 'gain')) this.set(); }
  /** who is there to be looked at while they speak; someone who only called on the radio walks up when you are on foot */
  speaker(id: string, foot: boolean): Actor | null {
    const m = this.me, near = (q: Actor | null | undefined) => q && !q.fly && m && Math.hypot(q.x - m[0], q.z - m[1]) < 26 ? q : null; const have = near(this.who?.id === id ? this.who : this.old.find(q => q.id === id)); if (have || !foot || !m || this.who?.id === id) return have; const [x, z] = this.G.room(m[0], m[1], 4, 26); if (Math.hypot(x - m[0], z - m[1]) > 26) return null; const a = this.actor(id, x, z); a.h = Math.atan2(m[0] - x, m[1] - z); this.old = [a, ...this.old.filter(q => q.id !== id)].slice(0, 3); return a;
  }
  /** the first person's mark on screen */
  get target(): { x: number; y: number; z: number } | null {
    const s = this.step, { L } = this.G; if (this.done || ['ask', 'choice', 'tune', 'game', 'dist', 'gain'].includes(s.k)) return null; if (s.k === 'hark' && s.snd !== 'hush' && this.time < LOST) { if (this.loud > 0) return null; const [x, z] = this.place(s.at); return { x, z, y: L.height(x, z) + 12 }; } if (this.items.length) { const q = this.hint ?? this.items.find(i => !i.got); return q ? { x: q.x, y: q.y + (s.k === 'find' ? 1.4 : 0), z: q.z } : null; } if (this.car) return { x: this.car.x, y: L.height(this.car.x, this.car.z) + 3, z: this.car.z }; if (this.who && !this.who.fly) return { x: this.who.x, y: this.who.y + 2.3, z: this.who.z };
    const [x, z] = this.spot; return { x, z, y: L.height(x, z) + (s.k === 'air' || s.rival ? 60 : s.k === 'look' || s.k === 'drive' || s.k === 'hark' ? 1.5 : 12) };
  }
  private hint: Item | null = null;
  update(m: Me, dt: number) {
    if (this.done) return; this.me = [m.x, m.z]; if (this.old.length) { this.old = this.old.filter(q => Math.hypot(q.x - m.x, q.z - m.z) < 240); for (const q of this.old) if (Math.hypot(q.x - m.x, q.z - m.z) < 30) q.h += clamp(turn(Math.atan2(m.x - q.x, m.z - q.z) - q.h), -2 * dt, 2 * dt); }
    const s = this.step, w = this.who, [x, z] = this.spot, d = Math.hypot(m.x - x, m.z - z), foot = m.mode === 'walk' && !m.ride, { L } = this.G; this.time += dt; this.act = null; this.tip = '';
    if (w && !w.fly && s.k !== 'chase' && !(s.k === 'lead' && this.walkT)) { const e = Math.hypot(m.x - w.x, m.z - w.z); if (e < 60) w.h += clamp(turn(Math.atan2(m.x - w.x, m.z - w.z) - w.h), -3 * dt, 3 * dt); }
    if (s.k === 'meet') { const e = Math.hypot(m.x - w!.x, m.z - w!.z); if (foot && e < TALK || s.at === 'launch' && m.mode === 'ready' && m.speed < 1) this.act = 'talk'; else if (m.ride && e < 25) this.tip = 'getOut'; }
    else if (s.k === 'look') { if (foot && d < 5) this.act = 'look'; else if (m.ride && d < 25) this.tip = 'getOut'; }
    else if (s.k === 'hark') {
      const a = Math.atan2(x - m.x, z - m.z) - m.view; this.loud = clamp(1 - d / HEAR, 0, 1); this.side = d < 3 ? 0 : -Math.sin(a); this.ahead = Math.cos(a); if (this.loud <= 0) this.time = 0;   // the search clock starts once you can hear it
      if (d < 7 && foot && m.speed < 0.6) { this.count += dt; this.tip = 'rec'; if (this.count >= s.n!) this.win(); } else { this.count = Math.max(0, this.count - dt * 1.5); if (d < 7) this.tip = foot ? 'still' : m.ride ? 'getOut' : ''; }
    }
    else if (s.k === 'game') this.act = foot ? 'play' : null;
    else if (s.k === 'drive') { if (m.ride && d < 40) this.win(); else if (!m.ride) this.tip = 'takeRide'; }
    else if (s.k === 'dist' || s.k === 'gain') { if (m.mode !== 'fly') { this.base = NaN; } else if (s.k === 'dist') { this.count = Math.min(s.n!, this.count + m.speed * dt); if (this.count >= s.n!) this.win(); } else { const y = m.y - (m.helped ?? 0); this.base = Number.isNaN(this.base) ? y : Math.min(this.base, y); this.count = Math.max(this.count, y - this.base); if (this.count >= s.n!) this.win(); } if (m.mode !== 'fly') this.tip = 'toLaunch'; }
    else if (s.k === 'air') { if (m.mode !== 'fly') this.tip = 'toLaunch'; else if (d < (s.r ?? 300)) { if (m.agl >= (s.h ?? 0)) this.win(); else this.tip = 'higher'; } }
    else if (s.k === 'land') { if (m.mode !== 'fly') this.tip = 'toLaunch'; }
    else if (s.k === 'sky' || s.k === 'find') {
      const r = s.k === 'find' ? m.ride ? 2.6 : 1.7 : s.what === 'gate' ? 34 : 27; let best = 1e9; this.hint = null; let n = 0; for (const q of this.items) { if (q.got) { n++; continue; } const e = Math.hypot(q.x - m.x, q.z - m.z), v = Math.abs(q.y - m.y); if (e < r && v < (s.k === 'find' ? 3 : r) && (s.k === 'find' ? m.mode === 'walk' : m.mode === 'fly')) { q.got = true; n++; this.onItem(q, n, this.items.length); continue; } if (e < best) { best = e; this.hint = q; } if (s.what === 'gate') break; }
      if (s.k === 'sky' && s.what !== 'gate') this.hint = this.items.find(q => !q.got) ?? null; this.count = n; if (n >= this.items.length) this.win(); else if (s.k === 'sky' && m.mode !== 'fly') this.tip = 'toLaunch';
    } else if (s.k === 'chase') {
      const a = w!, e = Math.hypot(m.x - a.x, m.z - a.z); const out = a.tired > 55; if (foot && e < (out ? 3.2 : CATCH)) return this.win(); const run = !out && foot && (e < 22 || a.tired > 0 && e < 40); if (run) a.tired += dt; if (m.ride && e < 30) this.tip = 'getOut';
      const zig = Math.sin(this.time * 1.1) * 0.9; if (run) this.stride(a, Math.atan2(a.x - m.x, a.z - m.z) + zig, Math.max(3.1, 4.85 - a.tired * 0.03), 62, dt); else a.v *= Math.exp(-dt * 5); this.spot = [a.x, a.z];
    } else if (s.k === 'lead') {
      const a = w!, e = Math.hypot(m.x - a.x, m.z - a.z); if (!this.walkT) { if (foot && e < TALK) this.act = 'talk'; else if (m.ride && e < 25) this.tip = 'getOut'; return; } const with_ = foot && e < NEAR; if (with_) { this.walkT += dt; const each = 7.5, k = Math.floor(this.walkT / each); if (k >= s.talk!.length) return this.win(); if (k !== this.said) { this.said = k; this.onTalk(k); } this.stride(a, a.h + Math.sin(this.time * 0.4) * 0.5, 1.45, 34, dt); } else { a.v *= Math.exp(-dt * 6); this.tip = 'keepUp'; } this.spot = [a.x, a.z];
    } else if (s.k === 'shot') {
      const [tx, tz] = this.place(s.id ?? s.at), e = Math.hypot(tx - m.x, tz - m.z), ok = m.mode !== 'ready' && (s.id ? d < 170 : e > 25 && e < 420); if (ok) { if (Math.abs(turn(Math.atan2(tx - m.x, tz - m.z) - m.view)) < 0.45) this.act = 'shot'; else this.tip = 'faceIt'; }
    } else if (s.k === 'tail') {
      const c = this.car; if (!c) return this.win(); const e = Math.hypot(m.x - c.x, m.z - c.z), up = m.agl; if (!c.go) { if (e < TAIL.start && (m.ride || m.mode === 'fly')) c.go = true; else { if (!m.ride && m.mode !== 'fly') this.tip = 'takeRide'; return; } }
      this.drive(dt); this.count = Math.max(0, this.total - (c.end - c.s) * c.way); if ((c.end - c.s) * c.way <= 0) return this.win(); if (this.time > 0) { this.near = e < TAIL.near && up < 20 && c.go ? this.near + dt : Math.max(0, this.near - dt * 2); this.far = e > TAIL.far ? this.far + dt : 0; this.tip = this.near > 0.4 ? 'tooClose' : e > TAIL.far * 0.75 ? 'tooFar' : ''; if (this.near > 3) { this.miss('seen'); this.set(); } else if (this.far > 7) { this.miss('lost'); this.set(); } }
    } else if (s.k === 'race') {
      if (s.rival) { const a = w!, [gx, gz] = this.place(s.at); if (m.mode !== 'fly' || this.lost) { this.tip = 'toLaunch'; return; } if (!a.fly) { a.fly = true; a.x = LAUNCH.x + 45; a.z = LAUNCH.z + 40; a.y = L.height(LAUNCH.x, LAUNCH.z) + 6; this.time = 0; } const g = Math.hypot(gx - a.x, gz - a.z), v = 40; a.h += clamp(turn(Math.atan2(gx - a.x, gz - a.z) + Math.sin(this.time * 0.17) * 0.3 - a.h), -0.5 * dt, 0.5 * dt); a.bank = Math.sin(this.time * 0.17) * 0.12; a.x += Math.sin(a.h) * v * dt; a.z += Math.cos(a.h) * v * dt; const end = L.height(gx, gz) + 190; a.y = Math.max(a.y + (end - a.y) * dt * v / Math.max(200, g), L.height(a.x, a.z) + 45); this.count = Math.round(g - Math.hypot(gx - m.x, gz - m.z)); if (Math.hypot(gx - m.x, gz - m.z) < s.r!) return this.win(); if (g < s.r! * 0.8) { this.miss('beaten'); this.set(); this.lost = true; } return; }
      if (this.left < 0) { this.from = [m.x, m.z]; this.left = this.total = Math.max(55, Math.round(d / 8.5 + 40)); } this.left -= dt; if (d < (m.mode === 'fly' ? 220 : m.ride ? 45 : 22)) return this.win(); if (this.left <= 0) { const f = this.from; this.miss('late'); this.set(); this.from = f; this.left = -1; }
    }
  }
}
