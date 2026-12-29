// Visits to temples, and joining a festival. You are led through what people really do there, one act at a time, with the
// reason for each. Nothing here can be lost or failed. No drawing, so tests can use it.
import type { Land, Sight } from '../core/land.ts';
import type { Roads } from '../core/roads.ts';
import type { Blocks } from './blocks.ts';

export type Faith = 'hindu' | 'dhyana' | 'buddhist' | 'sikh' | 'jain';
export type Temple = { id: string; n: string; p: string; i: number; in: string; g: Faith; who: string; t: string[]; src: string; steps: [string, string, string, string?, string?][] };
export type FestStep = { k: 'walk' | 'pull' | 'beat' | 'give' | 'bow'; t: string; w: string; n?: number; say?: string; pose?: string; secs?: number; do?: string; petals?: 1; rock?: 1; night?: 1; bare?: 1; item?: string; gap: number };
export type Fest = { id: string; n: string; at: string; p: string; i: number; in: string; faith?: string; tribe?: string; when: string; day?: Record<string, [string, string]>; every?: [string, string]; moon?: 1; why: string; fact: string; hour: number; quiet?: 1; scarf?: 1; shod?: 1; river?: 1; mv: 0 | 1; steps: FestStep[] };
export type RiteBook = { temples: Temple[]; fests: Fest[]; eleph: { legs: number[][]; neck: number[]; fat: number; foot: number } };
/** what a tool wrote down of a room or a street: solids, boxes, shapes, people, flowers, flames, elephants */
export type Pile = Partial<Record<'s' | 'b' | 'm' | 'p' | 'o' | 'f' | 'e', any[][]>>;
export type Room = Pile & { given: Pile; lit: Pile; walk: number[][]; block: number[][]; H: number; fl: number[] | null; cam: [number, number, number]; spot: Record<string, number[]>; wall: number };
export type Street = { len: number; half: number; mv: 0 | 1; base: Pile; steps: { still: Pile; move?: Pile; from?: number; to?: number; spots: { at: [number, number]; pre: Pile; post: Pile }[] }[] };

export type Pose = 'stand' | 'namaste' | 'bow' | 'matha' | 'sit' | 'shoes' | 'offer' | 'cup' | 'bell' | 'brow' | 'clap' | 'dua' | 'haul' | 'carry' | 'quiet';
export type Act = {
  kind: 'do' | 'round' | 'beat' | 'hold'; id: string; t: string; w: string; what?: string; btn: string; pose: Pose; secs: number;
  at: [number, number]; face?: [number, number]; n: number; look?: 1; times?: number; spots?: [number, number][]; from?: number; to?: number; night?: 1; mark?: string;
};
export type Key = 'rt_do' | 'rt_shoes' | 'rt_bell' | 'rt_offer' | 'rt_light' | 'rt_bow' | 'rt_see' | 'rt_take' | 'rt_sit' | 'rt_round' | 'rt_aarti' | 'rt_beat' | 'rt_walk' | 'rt_pull' | 'rt_give' | 'rt_stand' | 'rt_wash' | 'rt_head' | 'rt_eat' | 'rt_listen';

const BTN: Record<string, [Key, Pose, number]> = {
  shoes: ['rt_shoes', 'shoes', 2.2], head: ['rt_head', 'brow', 2], feet: ['rt_wash', 'shoes', 2.4], bell: ['rt_bell', 'bell', 2.2], offer: ['rt_offer', 'offer', 2.6], diya: ['rt_light', 'offer', 2.6], bow: ['rt_bow', 'matha', 3.8], darshan: ['rt_see', 'namaste', 5.5],
  bless: ['rt_take', 'namaste', 3.6], prasad: ['rt_take', 'cup', 3], langar: ['rt_eat', 'sit', 5.5], kirtan: ['rt_listen', 'sit', 6.5], round: ['rt_round', 'stand', 0], aarti: ['rt_aarti', 'clap', 0],
};
export const BEAT = 1.15;

/** where you can walk in a room, on a fine grid */
export class Nav {
  readonly C = 0.25; readonly W: number; readonly N: number; private x0: number; private z0: number; private ok: Uint8Array; private fl: number[] | null;
  constructor(walk: number[][], block: number[][], fl: number[] | null = null, r = 0.3) {
    const w = walk.length ? walk : [[-1.3, -2.4, 1.3, 5.2]]; this.fl = fl; this.x0 = Math.min(...w.map(q => q[0])); this.z0 = Math.min(...w.map(q => q[1])); const x1 = Math.max(...w.map(q => q[2])), z1 = Math.max(...w.map(q => q[3]));
    this.W = Math.ceil((x1 - this.x0) / this.C); this.N = Math.ceil((z1 - this.z0) / this.C); this.ok = new Uint8Array(this.W * this.N);
    const inn = (x: number, z: number) => w.some(q => x > q[0] && x < q[2] && z > q[1] && z < q[3]);
    for (let j = 0; j < this.N; j++) for (let i = 0; i < this.W; i++) { const [x, z] = this.mid(i, j); this.ok[j * this.W + i] = +([[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => inn(x + a, z + b)) && !block.some(k => x > k[0] - r && x < k[2] + r && z > k[1] - r && z < k[3] + r)); }
  }
  private mid(i: number, j: number): [number, number] { return [this.x0 + (i + 0.5) * this.C, this.z0 + (j + 0.5) * this.C]; }
  free(x: number, z: number) { const i = Math.floor((x - this.x0) / this.C), j = Math.floor((z - this.z0) / this.C); return i >= 0 && j >= 0 && i < this.W && j < this.N && !!this.ok[j * this.W + i]; }
  floor(z: number) { const f = this.fl; if (!f) return 0; const k = Math.max(0, Math.min(f.length - 1.001, (z + 3) * 2)), i = Math.floor(k); return f[i] + (f[i + 1] - f[i]) * (k - i); }
  /** the nearest free spot */
  near(x: number, z: number, only?: Uint8Array): [number, number] { const ok = only ?? this.ok; let best: [number, number] = [x, z], d = 1e9; for (let j = 0; j < this.N; j++) for (let i = 0; i < this.W; i++) if (ok[j * this.W + i]) { const p = this.mid(i, j), e = Math.hypot(p[0] - x, p[1] - z); if (e < d) { d = e; best = p; } } return best; }
  /** every spot that can be walked to from here */
  from(p: [number, number]) { const { W, N, ok } = this, seen = new Uint8Array(W * N), s = Math.floor((p[1] - this.z0) / this.C) * W + Math.floor((p[0] - this.x0) / this.C), list = [s]; seen[s] = 1; for (const c of list) { const i = c % W; for (const [e, on] of [[c - 1, i > 0], [c + 1, i < W - 1], [c - W, c >= W], [c + W, c < W * (N - 1)]] as [number, boolean][]) if (on && ok[e] && !seen[e]) { seen[e] = 1; list.push(e); } } return seen; }
  private clear(a: [number, number], b: [number, number]) { const n = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.12)); for (let k = 0; k <= n; k++) if (!this.free(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)) return false; return true; }
  /** the way from a to b round the pillars; empty when there is none */
  path(a: [number, number], b: [number, number]): [number, number][] {
    a = this.free(...a) ? a : this.near(...a); b = this.free(...b) ? b : this.near(...b); if (this.clear(a, b)) return [b]; const { W, N, C, ok } = this, id = (p: [number, number]) => Math.floor((p[1] - this.z0) / C) * W + Math.floor((p[0] - this.x0) / C), S = id(a), E = id(b), cost = new Float32Array(W * N).fill(1e9), from = new Int32Array(W * N).fill(-1), open: number[][] = [[]]; cost[S] = 0; open[0].push(S);
    for (let k = 0; k < open.length; k++) for (const c of open[k] ?? []) { if (Math.round(cost[c] * 2) < k || c === E) continue; const i = c % W, j = c / W | 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const x = i + p, z = j + q, e = z * W + x; if ((!p && !q) || x < 0 || z < 0 || x >= W || z >= N || !ok[e] || (p && q && (!ok[j * W + x] || !ok[z * W + i]))) continue; const g = cost[c] + (p && q ? 1.5 : 1); if (g < cost[e]) { cost[e] = g; from[e] = c; (open[Math.round(g * 2)] ??= []).push(e); } } }
    if (from[E] < 0) return []; const back: [number, number][] = [b]; for (let c = from[E]; c >= 0 && c !== S; c = from[c]) back.push(this.mid(c % W, c / W | 0)); back.push(a); back.reverse();
    const out: [number, number][] = []; let i = 0; while (i < back.length - 1) { let j = back.length - 1; while (j > i + 1 && !this.clear(back[i], back[j])) j--; out.push(back[j]); i = j; } return out;
  }
  /** once round the middle, clockwise as seen from above, so that it stays on your right */
  round(cx: number, cz: number, from: [number, number]): [number, number][] {
    const a0 = Math.atan2(from[0] - cx, from[1] - cz), out: [number, number][] = []; let at = from; for (let k = 1; k <= 12; k++) { const a = a0 - k / 12 * 2 * Math.PI; let hit: [number, number] | null = null; for (let r = 1.2; r < 12 && !hit; r += 0.2) { const x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (this.free(x, z) && this.free(x + Math.sin(a) * 0.35, z + Math.cos(a) * 0.35)) hit = [x, z]; } if (k === 12) hit = from; if (!hit) continue; const p = this.path(at, hit); if (!p.length) return []; out.push(...p); at = hit; } return out;
  }
}

export function templeActs(T: Temple, R: Room, nav: Nav): Act[] {
  const S = R.spot, D = S.deity, deity: [number, number] = [D[0], D[2]], th = nav.near(S.thresh[0], S.thresh[1]), front = (d: number) => nav.near(th[0], th[1] - d), side = S.priest && S.priest[0] > 0 ? 1 : -1, blessAt = nav.near(th[0] + side * 0.7, th[1]), sit = T.g === 'dhyana' || T.g === 'buddhist';
  return T.steps.map(([id, t, w, what, mark]) => {
    let [btn, pose, secs] = BTN[id], at = th, face: [number, number] | undefined = deity, look: 1 | undefined, times = 1, n = 1;
    if (id === 'shoes' || id === 'head') { at = nav.near(S.door[0], S.door[1]); } else if (id === 'feet') at = nav.near(S.feet[0], S.feet[1]); else if (id === 'bell') at = nav.near(S.bell[0], S.bell[1]); else if (id === 'diya' && S.lamp) { at = nav.near(S.lamp[0], S.lamp[1]); if (S.lit) face = [S.lit[0], S.lit[2]]; }
    else if (id === 'bow') { at = front(0.9); if (T.g === 'buddhist') { times = 3; secs = 7.5; } } else if (id === 'darshan') { if (T.g === 'sikh') { btn = 'rt_bow'; pose = 'matha'; secs = 4.2; at = front(0.9); } else if (sit) { btn = 'rt_sit'; pose = 'sit'; secs = 8; at = S.sit ? nav.near(S.sit[0], S.sit[1]) : front(0.6); } else look = 1; }
    else if (id === 'bless') { at = blessAt; if (T.g === 'sikh') btn = 'rt_listen'; } else if (id === 'prasad' && S.prasad || id === 'langar' && S.langar) { const q = S[id]; at = nav.near(q[0] * 0.72, q[1]); face = [q[0], q[1]]; } else if (id === 'kirtan') { at = front(2.2); } else if (id === 'round') { const c = S.ring; return { kind: 'round', id, t, w, btn, pose, secs, at: front(1.1), face: [c[0], c[1]], n: 1 }; } else if (id === 'aarti') { at = front(0.7); return { kind: 'beat', id, t, w, btn, pose, secs, at, face, n: 8 }; }
    return { kind: 'do', id, t, w, what, mark, btn, pose, secs, at, face, look, times, n };
  });
}
/** a clear place to walk beside what is carried: not inside the bearers, not outside the street */
export function beside(S: Street, i: number): [number, number] {
  const m = S.steps[i].move ?? {}, all = [...(m.p ?? []).map(p => [p[0], p[2], 0.45]), ...(m.b ?? []).map(b => [b[0], b[2], Math.max(b[3], b[5]) / 2]), ...(m.s ?? []).filter(s => Math.min(s[1], s[4]) < 1.7).map(s => [(s[0] + s[3]) / 2, (s[2] + s[5]) / 2, 0.3]), ...(m.m ?? []).map(q => [q[1], q[3], 1]), ...(m.e ?? []).map(q => [q[0], q[2], 2.2])];
  let best: [number, number] = [S.half - 0.8, 0], b = -1e9; for (let x = -S.half + 0.7; x <= S.half - 0.7; x += 0.3) for (let z = -3; z <= 5; z += 0.5) { const near = Math.min(4, ...all.map(q => Math.hypot(q[0] - x, q[1] - z) - q[2])), s = Math.min(1.1, near) * 4 - Math.abs(z - 1) * 0.25 - Math.abs(x) * 0.12; if (s > b) { b = s; best = [x, z]; } } return best;
}
const POSES: Record<string, Pose> = { join: 'namaste', hands: 'namaste', pushp: 'offer', sit: 'sit', quiet: 'quiet', dua: 'dua', pranam: 'matha' };
export function festActs(F: Fest, S: Street): Act[] {
  return F.steps.map((q, i) => {
    const st = S.steps[i], base = { id: q.k, t: q.t, w: q.w, n: q.n ?? 1, secs: 0, night: q.night };
    if (q.k === 'walk' || q.k === 'pull') { const b: [number, number] = q.k === 'pull' ? [-1.26, 23] : beside(S, i); return { ...base, kind: 'hold', btn: q.k === 'pull' ? 'rt_pull' : 'rt_walk', pose: q.k === 'pull' ? 'haul' : F.id === 'thaipusam' ? 'carry' : 'stand', at: [b[0], b[1] + (st.from ?? 0)], from: st.from ?? 0, to: st.to ?? S.len, n: 1 }; }
    if (q.k === 'give') return { ...base, kind: 'do', btn: q.do ?? 'rt_give', pose: q.item === 'greet' || q.item === 'meet' || q.item === 'haat' ? 'namaste' : 'offer', secs: 1.5, at: [st.spots[0].at[0] * 0.55, st.spots[0].at[1]], spots: st.spots.map(s => s.at) };
    let d = S.len - 2; if (S.mv) { d = 0; for (const e of S.steps.slice(0, i)) if (e.to !== undefined) d = e.to; } const at: [number, number] = [0, S.mv ? d + q.gap : d - q.gap], face: [number, number] = [0, d];
    if (q.k === 'beat') return { ...base, kind: 'beat', btn: q.say ?? 'rt_beat', pose: 'clap', at, face, n: q.n ?? 8 };
    return { ...base, kind: 'do', btn: q.do ?? 'rt_bow', pose: POSES[q.pose ?? ''] ?? 'bow', secs: (q.secs ?? 4) + 0.6, at, face, n: 1 };
  });
}

export type RitePad = { tap: boolean; hold: boolean };
export class Rite {
  readonly acts: Act[]; readonly nav: Nav | null; i = 0; n = 0; ph: 'ask' | 'go' | 'do' | 'beat' | 'hold' | 'over' = 'ask'; t = 0; d = 0; vd = 0; hits = 0; phase = 0; pose: Pose = 'stand'; bare = false; veiled = false; given = false; lit = false; mark = ''; rang = -9; time = 0; beatAt = -9; night = 0;
  me: { x: number; z: number; y: number; h: number; v: number; walked: number }; private way: [number, number][] = []; private fast = 2; private push = 0; private soft = 0; private last = -1;
  onStep: () => void = () => { }; onSound: (k: 'bell' | 'soft' | 'drum' | 'good' | 'end') => void = () => { }; onOver: () => void = () => { }; readonly quiet: boolean;
  constructor(acts: Act[], nav: Nav | null, at: [number, number], o: { bare?: boolean; veiled?: boolean; quiet?: boolean } = {}) { this.acts = acts; this.nav = nav; this.me = { x: at[0], z: at[1], y: nav?.floor(at[1]) ?? 0, h: 0, v: 0, walked: 0 }; this.bare = !!o.bare; this.veiled = !!o.veiled; this.quiet = !!o.quiet; }
  get act() { return this.acts[Math.min(this.i, this.acts.length - 1)]; }
  /** how much of the whole is behind you, 0 to 1 */
  get done() { return this.ph === 'over' ? 1 : this.i / this.acts.length; }
  private goTo(p: [number, number]) { this.way = this.nav ? this.nav.path([this.me.x, this.me.z], p) : [p]; this.walkOff(); }
  private walkOff() { let l = 0, x = this.me.x, z = this.me.z; for (const q of this.way) { l += Math.hypot(q[0] - x, q[1] - z); x = q[0]; z = q[1]; } this.fast = Math.max(1.5, Math.min(4.2, l / 3.4)); this.ph = 'go'; this.t = 0; }
  private target(): [number, number] { const A = this.act; if (!A.spots) return A.at; const s = A.spots[this.n]; return [s[0] - Math.sign(s[0]) * 1.05, s[1]]; }
  private begin() {
    const A = this.act; this.t = 0; this.last = -1; if (A.kind === 'beat') { this.ph = 'beat'; this.hits = 0; this.pose = A.pose; } else if (A.kind === 'hold') { this.ph = 'hold'; this.d = A.from!; this.pose = A.pose; } else if (A.kind === 'round') this.next(); else { this.ph = 'do'; this.pose = A.pose; if (A.id === 'bell') { /* it rings when the hand reaches it */ } else if (!this.quiet && (A.look || A.id === 'bow')) this.onSound('soft'); }
  }
  private next() {
    const A = this.act; this.pose = 'stand'; this.push = 0; if (A.id === 'offer') this.given = true; if (A.id === 'diya') this.lit = true; if (A.mark) this.mark = A.mark; if (A.night) this.night = 1; if (A.spots && ++this.n < A.spots.length) { this.onSound('good'); this.ph = 'ask'; this.t = 0; this.onStep(); return; }
    this.n = 0; this.i++; this.t = 0; if (this.i >= this.acts.length) { this.ph = 'over'; this.onSound('end'); this.onOver(); return; } this.ph = 'ask'; this.onSound('good'); this.onStep();
  }
  private turn(h: number, dt: number) { const a = Math.atan2(Math.sin(h - this.me.h), Math.cos(h - this.me.h)); this.me.h += a * Math.min(1, dt * 7); }
  private face(dt: number) { const A = this.act, s = A.spots?.[this.n], f = s ?? A.face; if (f) this.turn(Math.atan2(f[0] - this.me.x, f[1] - this.me.z), dt); else this.turn(0, dt); }
  step(dt: number, pad: RitePad) {
    const m = this.me, A = this.act; this.time += dt; this.t += dt; this.vd = 0; m.v = 0;
    if (this.ph === 'ask') { this.face(dt); if (pad.tap) { this.goTo(this.target()); } }
    else if (this.ph === 'go') {
      const q = this.way[0]; if (!q) { if (A.kind === 'round' && !this.n) { this.n = 1; this.way = this.nav!.round(A.face![0], A.face![1], [m.x, m.z]); if (this.way.length) { this.walkOff(); this.fast = 2.6; return; } } this.face(dt); if (this.t > 0.25) this.begin(); return; }
      const dx = q[0] - m.x, dz = q[1] - m.z, l = Math.hypot(dx, dz), s = this.fast * dt; this.turn(Math.atan2(dx, dz), dt * 1.6); m.v = this.fast; if (l <= s) { m.x = q[0]; m.z = q[1]; this.way.shift(); this.t = 0; } else { m.x += dx / l * s; m.z += dz / l * s; } m.walked += s;
    } else if (this.ph === 'do') {
      this.face(dt); if (A.id === 'bell' && this.last < 0 && this.t > 0.7) { this.last = 0; this.rang = this.time; this.onSound('bell'); } if (A.id === 'shoes' && this.t > A.secs * 0.6) this.bare = true; if (A.id === 'head' && this.t > A.secs * 0.55) this.veiled = true; if (A.id === 'offer' && this.t > A.secs * 0.6) this.given = true; if (A.id === 'diya' && this.t > A.secs * 0.6) this.lit = true;
      if (A.id === 'bless' && this.t > A.secs * 0.6 && A.mark) this.mark = A.mark; if ((A.times ?? 1) > 1) this.pose = (this.t / A.secs * A.times!) % 1 < 0.62 ? A.pose : 'namaste'; if (this.t > A.secs) this.next();
    } else if (this.ph === 'beat') {   // the ring closes on every beat. Join in when you like; the music goes on either way
      this.face(dt); const t = this.t - 1.6, k = Math.round(t / BEAT); this.phase = t < -BEAT ? 0 : ((t / BEAT) % 1 + 1) % 1; if (pad.tap && k >= 0 && k < A.n && k !== this.last && Math.abs(t - k * BEAT) < 0.36) { this.last = k; this.hits++; this.beatAt = this.time; this.onSound('good'); } else if (pad.tap) this.beatAt = this.time;
      const was = Math.floor((t - dt) / BEAT), now = Math.floor(t / BEAT); if (now !== was && now >= 0 && now < A.n) { if (A.id === 'aarti') { this.rang = this.time; this.onSound('bell'); } else this.onSound(this.quiet ? 'soft' : 'drum'); } if (t > (A.n - 0.4) * BEAT) this.next();
    } else if (this.ph === 'hold') {
      if (pad.hold || pad.tap) this.push = Math.max(this.push, pad.tap ? 0.9 : 0.15); this.push -= dt; this.soft += ((this.push > 0 ? 1 : 0) - this.soft) * Math.min(1, dt * 3); this.vd = (A.id === 'pull' ? 1.7 : 2.1) * this.soft; if (this.vd < 0.02) this.vd = 0; this.d = Math.min(A.to!, this.d + this.vd * dt); m.z = A.at[1] - A.from! + this.d; m.x = A.at[0]; m.v = this.vd; m.walked += this.vd * dt; this.turn(0, dt);
      if (this.vd > 0.2 && !this.quiet && Math.floor(this.time / 0.84) !== Math.floor((this.time - dt) / 0.84)) this.onSound('drum'); if (this.d >= A.to! - 0.01) this.next();
    }
    if (this.nav) m.y = this.nav.floor(m.z);
  }
}

// ---- festivals outside: a level street close to the sight ----
export type Lane = { x: number; z: number; h: number; y: number; low: number };
/** the best level, dry and open strip near a sight, looking towards it when it can */
export function findLane(L: Land, B: Blocks | null, roads: Roads, s: Sight, len: number, half: number, river = false): Lane | null {
  let best: Lane | null = null, b = 1e9; const ends = 3;
  for (let r = 50; r <= 620; r += 22) { if (b < r * 0.12) break; for (let k = 0; k < 20; k++) for (let w = 0; w < 8; w++) {
    const a = k / 20 * 6.2832 + r, mx = s.x + Math.sin(a) * r, mz = s.z + Math.cos(a) * r, h = Math.atan2(s.x - mx, s.z - mz) + w * Math.PI / 4, sn = Math.sin(h), cs = Math.cos(h), x = mx - sn * len / 2, z = mz - cs * len / 2, off = Math.abs(Math.atan2(Math.sin(h - Math.atan2(s.x - mx, s.z - mz)), Math.cos(h - Math.atan2(s.x - mx, s.z - mz))));
    let lo = 1e9, hi = -1e9, bad = false, wet = false; for (let d = -ends - 6; d <= len + ends + 4 && !bad; d += 4) for (let q = -half - 2.5; q <= half + 2.5; q += (half + 2.5) / 2) { const X = x + sn * d - cs * q, Z = z + cs * d + sn * q, y = L.height(X, Z); if (y < lo) lo = y; if (y > hi) hi = y; if (hi - lo > 9 || L.wet(X, Z) || B?.wall(X, Z, y) || B?.roof(X, Z, y, 5) || (B?.floor(X, Z, y + 3) ?? -1e9) > y + 0.5) { bad = true; break; } }
    if (bad) continue; if (river) for (let e = 6; e <= 60 && !wet; e += 9) for (const q of [-1, 1]) if (L.wet(x + sn * len / 2 - cs * q * (half + e), z + cs * len / 2 + sn * q * (half + e))) wet = true;
    const score = r * 0.12 + (hi - lo) * 9 + off * 7 + (river && !wet ? 60 : 0) + ([0.2, 0.5, 0.8].some(q => roads.away(x + sn * len * q, z + cs * len * q) < half + 3) ? 25 : 0); if (score < b) { b = score; best = { x, z, h, y: hi + 0.12, low: lo }; }
  } } return best;
}
/** from a place in the street to the map, and back again */
export const onLane = (l: { x: number; z: number; h: number }, x: number, z: number): [number, number] => { const s = Math.sin(l.h), c = Math.cos(l.h); return [l.x + c * x + s * z, l.z - s * x + c * z]; };

// ---- the calendar ----
export type When = { state: 'now' | 'soon' | 'usual'; days: number; from?: Date; to?: Date };
const DAY = 864e5, noon = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
export function festWhen(F: Pick<Fest, 'day' | 'every'>, now: Date): When {
  const t = noon(now); let best: When = { state: 'usual', days: 1e6 }; for (const y of [now.getFullYear(), now.getFullYear() + 1]) { const q = F.every ?? F.day?.[y]; if (!q) continue; const [a, b] = q.map(s => { const [m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }); if (noon(b) < t) continue; const days = Math.max(0, Math.round((noon(a) - t) / DAY)); if (days < best.days) best = { state: days ? 'soon' : 'now', days, from: a, to: b }; } return best;
}
/** what has been done, kept in the save: t: and f: and the name */
export const riteId = (T: { id: string; steps: unknown }, fest: boolean) => (fest ? 'f:' : 't:') + T.id;
export const RITE_POINTS = { t: 80, f: 150 } as const;
