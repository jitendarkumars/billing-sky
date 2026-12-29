// The rides that belong to a place: skis, skates, a raft, a helicopter, camels, boats, a hill train, a cable car, a balloon,
// a safari and a roller coaster. No drawing here, so tests can ride every one of them at every place that offers it.
import { FIELD, FOREST, makeRng, N, X0, Z0, CELL, type Land } from '../core/land.ts';
import { curve, type Pt } from '../core/roads.ts';
import { Ride, type Ground as World } from './drive.ts';
import type { Input } from './flight.ts';
import type { Flower } from './quest.ts';
import type { Ground } from './story.ts';
import type { TourId } from './offers.ts';

export type P3 = [number, number, number];
/** things a ride says as you go; the words are in tales/rides.ts */
export type Cue = 'rapid' | 'rock' | 'station' | 'middle' | 'snap' | 'ran' | 'drop' | 'high' | 'noland' | 'holy' | 'climb' | 'landed' | 'home' | 'edge';
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (dt: number, k: number) => 1 - Math.exp(-dt * k);
const SAFE = 150, LIMIT = 7000;

/** a line in the air or on the ground that you can measure along */
export class Rail {
  readonly p: P3[]; readonly s: number[] = [0]; readonly len: number;
  constructor(p: P3[]) { this.p = p; for (let i = 1; i < p.length; i++) this.s.push(this.s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2])); this.len = this.s[p.length - 1]; }
  at(s: number): P3 { s = clamp(s, 0, this.len); let a = 0, b = this.s.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (this.s[m] <= s) a = m; else b = m; } const A = this.p[a], B = this.p[b], k = (s - this.s[a]) / (this.s[b] - this.s[a] || 1); return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k]; }
  /** the way it runs there, as one unit step */
  way(s: number, d = 3): P3 { const a = this.at(s - d), b = this.at(s + d), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; }
  /** how sharply it bends there, right is negative like the heading */
  bend(s: number, d = 8) { const a = this.way(s - d), b = this.way(s + d); return turn(Math.atan2(b[0], b[2]) - Math.atan2(a[0], a[2])) / (2 * d); }
}
const lay = (L: Land, pts: Pt[], up = 0): P3[] => pts.map(([x, z]) => [x, L.height(x, z) + up, z]);

/** how far every wet square is from the shore, and ways across the water */
export class Water {
  readonly d: Float32Array; private W: World;
  constructor(W: World) {
    this.W = W; const w = W.L.site!.water, n = N, d = this.d = new Float32Array(n * n); for (let k = 0; k < n * n; k++) { const i = k % n, j = (k / n) | 0; d[k] = w[k] > 127 && i && j && i < n - 1 && j < n - 1 ? 1e6 : 0; }
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; d[k] = Math.min(d[k], d[k - 1] + CELL, d[k - n] + CELL, d[k - n - 1] + CELL * 1.414, d[k - n + 1] + CELL * 1.414); }
    for (let j = n - 2; j > 0; j--) for (let i = n - 2; i > 0; i--) { const k = j * n + i; d[k] = Math.min(d[k], d[k + 1] + CELL, d[k + n] + CELL, d[k + n + 1] + CELL * 1.414, d[k + n - 1] + CELL * 1.414); }
  }
  private xz(k: number): Pt { return [X0 + (k % N) * CELL, Z0 + ((k / N) | 0) * CELL]; }
  shore(x: number, z: number) { const i = Math.round((x - X0) / CELL), j = Math.round((z - Z0) / CELL); return i < 0 || j < 0 || i >= N || j >= N ? 0 : this.d[j * N + i]; }
  private ok(k: number, need: number) { if (this.d[k] < need) return false; const [x, z] = this.xz(k); if (Math.abs(x) > LIMIT || Math.abs(z) > LIMIT) return false; for (const p of this.W.L.site!.places) if (p.holy && Math.hypot(p.x - x, p.z - z) < SAFE) return false; const B = this.W.blocks; if (B) { const y = this.W.L.height(x, z); if (B.crowd(x, z, y, 22)) return false; } return this.W.roads.away(x, z) > 14; }
  near(x: number, z: number, need: number) { let best = -1, e = 1e9; for (let k = 0; k < this.d.length; k++) if (this.d[k] >= need) { const [a, b] = this.xz(k), q = Math.hypot(a - x, b - z); if (q < e && this.ok(k, need)) { e = q; best = k; } } return best; }
  /** a pleasant way over the water from one square: to `goal`, or as far along the shore as `len` allows */
  route(from: number, need: number, len: number, goal: ((x: number, z: number) => number) | null = null): Pt[] | null {
    if (from < 0) return null; const cost = new Map<number, number>([[from, 0]]), far = new Map<number, number>([[from, 0]]), prev = new Map<number, number>(), heap: [number, number][] = [[0, from]], shut = new Set<number>(), good = new Map<number, boolean>();
    const push = (e: [number, number]) => { let i = heap.push(e) - 1; while (i) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } }, pop = () => { const top = heap[0], e = heap.pop()!; if (heap.length) { heap[0] = e; let i = 0; for (; ;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break;[heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    let end = from, best = -1e9;
    while (heap.length && shut.size < 30000) {
      const [, k] = pop(); if (shut.has(k)) continue; shut.add(k); const [x, z] = this.xz(k), f = far.get(k)!, score = goal ? -goal(x, z) : f - Math.min(900, this.d[k]) * 1.3; if (score > best) { best = score; end = k; }
      for (const [o, l] of [[1, 1], [-1, 1], [N, 1], [-N, 1], [N + 1, 1.414], [N - 1, 1.414], [1 - N, 1.414], [-N - 1, 1.414]]) { const q = k + o; if (q < 0 || q >= this.d.length || shut.has(q)) continue; let g = good.get(q); if (g === undefined) good.set(q, g = this.ok(q, need)); if (!g) continue; const F = f + l * CELL; if (F > len) continue; const c = cost.get(k)! + l * (1 + 60 / (this.d[q] - need + 30)); if (c < (cost.get(q) ?? 1e9)) { cost.set(q, c); far.set(q, F); prev.set(q, k); push([c, q]); } }
    }
    const l: Pt[] = []; for (let k: number | undefined = end; k !== undefined; k = prev.get(k)) l.push(this.xz(k)); l.reverse(); if (l.length < 6) return null; const step = 4, a = l.filter((_, i) => i % step === 0 || i === l.length - 1); return curve(a, 6);
  }
}

/** is anything built within `r` metres? */
const crowd = (W: World, x: number, z: number, r: number) => !!W.blocks?.crowd(x, z, W.L.height(x, z), r);
/** a gentle way over the land, `len` metres long: a beam of best tries that bend, keep the grade and never cross themselves */
export function trail(W: World, G: Ground, cx: number, cz: number, o: { len: number; from?: number; to?: number; grade: number; hard: number; bend: number; gap?: number; step?: number; wild?: number }): Pt[] | null {
  type S = { x: number; z: number; h: number; c: number; p: S | null }; const { L } = W, st = o.step ?? 12, gap = o.gap ?? 9, holy = L.site?.places.filter(p => p.holy) ?? [], edge = L.site ? LIMIT : 10000;
  const bad = (x: number, z: number) => Math.abs(x) > edge || Math.abs(z) > (L.site ? edge : 9600) || L.wet(x, z) || W.roads.away(x, z) < gap || holy.some(p => Math.hypot(p.x - x, p.z - z) < SAFE) || !!W.blocks?.wall(x, z, L.height(x, z)) || W.solids.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 6) || !!W.blocks && crowd(W, x, z, 5), known = new Map<number, boolean>(), no = (x: number, z: number) => { const k = Math.round(x / 3) * 100003 + Math.round(z / 3); let v = known.get(k); if (v === undefined) known.set(k, v = bad(x, z)); return v; };
  let beam: S[] = []; const a0 = o.from ?? 20, a1 = o.to ?? 700; for (let r = a0; r <= a1; r += Math.max(40, (a1 - a0) / 8)) for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (!no(x, z)) for (let q = 0; q < 8; q++) beam.push({ x, z, h: q / 8 * 6.283, c: r * 0.0012, p: null }); }
  const n = Math.ceil(o.len / st); let last = beam;
  for (let i = 0; i < n && beam.length; i++) {
    last = beam; const next: S[] = [], want = Math.sin(i * st / 95) * o.bend * 0.5; for (const s of beam) for (const t of [-1, -0.5, 0, 0.5, 1]) {
      const h = s.h + t * o.bend, x = s.x + Math.sin(h) * st, z = s.z + Math.cos(h) * st; if (no(x, z) || no((x + s.x) / 2, (z + s.z) / 2)) continue; const g = Math.abs(L.height(x, z) - L.height(s.x, s.z)) / st; if (g > o.hard) continue; let q: S | null = s, k = 0, cross = false; while (q) { if (k++ > 4 && Math.abs(q.x - x) < 26 && Math.abs(q.z - z) < 26) { cross = true; break; } q = q.p; } if (cross) continue;
      const side = Math.abs(L.height(x + Math.cos(h) * 5, z - Math.sin(h) * 5) - L.height(x - Math.cos(h) * 5, z + Math.sin(h) * 5)) / 10; next.push({ x, z, h, p: s, c: s.c + Math.max(0, g - o.grade) ** 2 * 60 + g * 0.12 + side * 0.1 + ((t * o.bend - want) / o.bend) ** 2 * 0.02 + L.mask(FOREST, x, z) * (o.wild ? 0.02 : 0.06) });
    }
    next.sort((a, b) => a.c - b.c); beam = []; const seen = new Map<number, number>(); for (const s of next) { const k = (Math.round(s.x / 14) * 100003 + Math.round(s.z / 14)) * 8 + Math.round(((s.h % 6.283) + 6.283) % 6.283 / 0.8), m = seen.get(k) ?? 0; if (m) continue; seen.set(k, 1); beam.push(s); if (beam.length >= 170) break; }
  }
  const s = (beam.length ? beam : last)[0]; if (!s) return null; const l: Pt[] = []; for (let q: S | null = s; q; q = q.p) l.push([q.x, q.z]); if (l.length * st < o.len * 0.45) return null; return l.reverse();
}

export abstract class Tour {
  readonly kind: TourId; x = 0; y = 0; z = 0; h = 0; v = 0; pitch = 0; roll = 0; steer = 0; gone = 0; time = 0; done = false; aloft = false; stars = 0; grab = 2.8; flowers: Flower[] = []; line: Rail | null = null; hands = false; busy = 0; protected W: World; protected G: Ground;
  onBump: (hard: number) => void = () => { }; onCue: (c: Cue, n?: number) => void = () => { };
  constructor(kind: TourId, W: World, G: Ground) { this.kind = kind; this.W = W; this.G = G; }
  abstract move(dt: number, i: Input): void;
  step(dt: number, i: Input) { this.time += dt; this.steer += (i.steer - this.steer) * ease(dt, 7); this.busy = i.go; const x = this.x, z = this.z; this.move(dt, i); this.gone += Math.hypot(this.x - x, this.z - z); }
  get got() { let n = 0; for (const f of this.flowers) if (f.got) n++; return n; }
  /** what to head for, for the marker on screen */
  goal(): { x: number; y: number; z: number } | null { return null; }
  /** where you stand when you get off; null when you cannot get off here */
  exit(): Pt | null { return this.G.open(this.x, this.z, 2.4, 60, 2.4, 4) ?? this.G.open(this.x, this.z, 60, 3000, 24, 6); }
  /** trees to keep off the way */
  clear(r = 15): { x: number; z: number; r: number }[] { const l: { x: number; z: number; r: number }[] = []; if (this.line) for (let s = 0; s < this.line.len; s += Math.min(26, r * 1.3)) { const [x, , z] = this.line.at(s); l.push({ x, z, r }); } return l; }
  protected finish(stars: number) { if (this.done) return; this.done = true; this.stars = clamp(stars, 1, 3); }
  protected holy(x: number, z: number, r: number) { for (const p of this.W.L.site?.places ?? []) if (p.holy && Math.hypot(p.x - x, p.z - z) < r) return true; return false; }
  protected string(gap: number, up: number, off: number, from = 30) { const R = this.line!; let k = 0; for (let s = from; s < R.len - 8; s += gap, k++) { const p = R.at(s), w = R.way(s), q = Math.sin(k * 0.9) * off; const x = p[0] - w[2] * q, z = p[2] + w[0] * q; this.flowers.push({ x, y: this.W.L.height(x, z) + up, z, got: false }); } }
}

/** you steer it yourself, and a line of marigolds shows a good way to go */
abstract class Free extends Tour {
  protected mark = 0;
  /** how far along the line you have come; the end of it, or all the flowers, finishes the ride */
  protected follow() { const R = this.line; if (!R) return; for (let k = this.mark; k < Math.min(R.p.length, this.mark + 40); k++) if (Math.hypot(R.p[k][0] - this.x, R.p[k][2] - this.z) < 34) this.mark = k; if (!this.done && this.flowers.length && (this.mark >= R.p.length - 4 || this.got === this.flowers.length)) { const k = this.got / this.flowers.length; this.finish(k >= 0.8 ? 3 : k >= 0.5 ? 2 : 1); } }
  goal() { if (this.done) return null; const R = this.line; if (!R) return null; let best = null as Flower | null, d = 1e9; for (const f of this.flowers) if (!f.got) { const e = Math.hypot(f.x - this.x, f.z - this.z), ahead = (f.x - this.x) * Math.sin(this.h) + (f.z - this.z) * Math.cos(this.h) > -4 ? 0 : 120; if (e + ahead < d) { d = e + ahead; best = f; } } return best; }
}

/** down a mountain: the slope does the work */
export class Ski extends Free {
  private vy = 0; private hit = 0;
  constructor(W: World, G: Ground, run: Pt[]) { super('ski', W, G); this.line = new Rail(lay(W.L, curve(run, 6))); const a = this.line.at(2), w = this.line.way(8); [this.x, this.y, this.z] = a; this.h = Math.atan2(w[0], w[2]); this.grab = 3.6; this.string(34, 1.3, 7); }
  static find(W: World, G: Ground, near: string[]): Pt[] | null {
    const { L } = W, S = L.site!, holy = S.places.filter(p => p.holy); let best: Pt[] | null = null, top = -1e9;
    for (const c of S.places.filter(p => near.includes(p.name))) for (let r = 0; r <= 1600; r += 130) for (let k = 0, m = r ? 10 + Math.round(r / 160) : 1; k < m; k++) {
      let x = c.x + Math.sin(k / m * 6.283) * r, z = c.z + Math.cos(k / m * 6.283) * r; if (Math.abs(x) > 6400 || Math.abs(z) > 6400) continue; const l: Pt[] = [[x, z]], y0 = L.height(x, z); let hx = 0, hz = 0, wood = 0, rough = 0;
      for (let i = 0; i < 64; i++) { const [a, b] = L.slope(x, z, 34), g = Math.hypot(a, b); if (g < 0.075 || g > 0.72) break; const k1 = i ? 0.72 : 0; hx = hx * k1 - a / g * (1 - k1); hz = hz * k1 - b / g * (1 - k1); const u = Math.hypot(hx, hz); hx /= u; hz /= u; x += hx * 24; z += hz * 24; if (Math.abs(x) > 6600 || Math.abs(z) > 6600 || L.wet(x, z) || W.roads.away(x, z) < 12 || [0, 0.35, 0.7].some(k => crowd(W, x - hx * 24 * k, z - hz * 24 * k, 10)) || holy.some(p => Math.hypot(p.x - x, p.z - z) < SAFE)) break; if (L.height(x, z) > L.height(...l[l.length - 1]) - 0.5) break; wood += L.mask(FOREST, x, z); rough += Math.abs(g - 0.3); l.push([x, z]); }
      const n = l.length; if (n < 24) continue; const drop = y0 - L.height(x, z), score = n * 24 + drop * 0.8 - wood / n * 900 - rough / n * 2400 - r * 0.15; if (score > top) { top = score; best = l; }
    } return best;
  }
  move(dt: number, i: Input) {
    const { L } = this.W, fx = Math.sin(this.h), fz = Math.cos(this.h), up = (L.height(this.x + fx * 1.6, this.z + fz * 1.6) - L.height(this.x - fx * 1.6, this.z - fz * 1.6)) / 3.2; this.hit = Math.max(0, this.hit - dt);
    if (i.jump && !this.aloft) { this.aloft = true; this.vy = Math.max(0, this.vy) + 4.6; }
    if (!this.aloft) {
      const s = -Math.sin(Math.atan(up)); this.v += (9.8 * s - 0.42 * Math.sign(this.v || 1) * Math.min(1, Math.abs(this.v) * 4) - 0.0135 * this.v * Math.abs(this.v)) * dt; if (i.go && this.v < 5.5) this.v += 3.4 * dt; if (i.brake) this.v = Math.max(0, this.v - 8.5 * dt); this.v -= Math.abs(this.steer) * this.v * 0.16 * dt; this.v = clamp(this.v, 0, 27);
      this.h -= this.steer * (1.55 - 0.03 * this.v) * clamp(0.35 + this.v / 5, 0, 1) * dt; if (this.v < 1.2 && !i.go && !i.brake) { const [a, b] = L.slope(this.x, this.z), g = Math.hypot(a, b); if (g > 0.05) this.h += turn(Math.atan2(-a, -b) - this.h) * Math.min(1, dt * 0.9); }
    } else this.h -= this.steer * 0.7 * dt;
    const nx = this.x + Math.sin(this.h) * this.v * dt, nz = this.z + Math.cos(this.h) * this.v * dt; if (this.holy(nx, nz, 90) || Math.abs(nx) > LIMIT || Math.abs(nz) > LIMIT || L.wet(nx, nz) || this.W.blocks?.wall(nx, nz, this.y)) { if (!this.hit) { this.hit = 0.8; this.onBump(this.v); } this.v = 0; if (this.stuck()) { this.x = nx; this.z = nz; } } else { this.x = nx; this.z = nz; }
    const g = L.height(this.x, this.z), was = this.y; if (this.aloft || g < this.y - Math.max(0.06, this.v * dt * 0.75)) { this.aloft = true; this.vy -= 9.8 * dt; this.y += this.vy * dt; if (this.y <= g) { this.y = g; if (this.vy < -7) this.onBump(-this.vy * 0.7); this.aloft = false; this.vy = 0; } } else { this.y = g; this.vy = clamp((g - was) / dt, -14, 7); }
    this.pitch += ((this.aloft ? 0 : Math.atan(up)) - this.pitch) * ease(dt, this.aloft ? 1.5 : 10); this.roll += (this.steer * clamp(this.v / 14, 0, 1) * 0.42 - this.roll) * ease(dt, 7); this.follow(); if (!this.done && this.line && this.mark > this.line.p.length * 0.82 && this.v < 0.4) { const k = this.got / this.flowers.length; this.finish(k >= 0.8 ? 3 : k >= 0.5 ? 2 : 1); }
  }
  private stuck() { const { L } = this.W; return L.wet(this.x, this.z) || !!this.W.blocks?.wall(this.x, this.z, this.y); }
}

/** on the water or on the ice: skates, a speedboat, a shikara, a houseboat */
const CRAFT = { skate: { top: 17, push: 6, turn: 2.1, drag: 0.16, need: 32, len: 1000, gap: 40, off: 8, up: 1.1, grab: 2.6, long: 0.6 }, speed: { top: 38, push: 13, turn: 1.15, drag: 0.42, need: 96, len: 2600, gap: 85, off: 16, up: 1.4, grab: 5, long: 3 }, shikara: { top: 8.5, push: 3, turn: 0.8, drag: 0.4, need: 60, len: 760, gap: 38, off: 7, up: 0.9, grab: 3.6, long: 4 }, house: { top: 8.5, push: 1.6, turn: 0.34, drag: 0.22, need: 96, len: 1200, gap: 70, off: 8, up: 1.6, grab: 6.5, long: 12 } } as const;
export class Craft extends Free {
  private o: (typeof CRAFT)[keyof typeof CRAFT]; private A: Water; private hit = 0; private up = 0; private hopV = 0;
  constructor(kind: keyof typeof CRAFT, W: World, G: Ground, A: Water, way: Pt[]) { super(kind, W, G); this.o = CRAFT[kind]; this.A = A; this.line = new Rail(lay(W.L, way)); [this.x, this.y, this.z] = this.line.at(4); const w = this.line.way(14); this.h = Math.atan2(w[0], w[2]); this.grab = this.o.grab; this.string(this.o.gap, this.o.up, this.o.off, this.o.gap); }
  static find(kind: keyof typeof CRAFT, A: Water, x: number, z: number) { const o = CRAFT[kind]; let best: Pt[] | null = null, k = -1; for (const need of [o.need, o.need * 0.7, 32]) for (let q = 0; q < 17; q++) { const d = q ? q > 8 ? 1100 : 500 : 0, a = q / 8 * 6.283, from = A.near(x + Math.sin(a) * d, z + Math.cos(a) * d, need); if (from < 0 || from === k) continue; k = from; const l = A.route(from, need, o.len); if (l && l.length * 6 > o.len * 0.7) return l; if (l && l.length > 30 && l.length > (best?.length ?? 0)) best = l; } return best; }
  private open(x: number, z: number) { const { L, blocks: B } = this.W, o = this.o, fx = Math.sin(this.h), fz = Math.cos(this.h); if (Math.abs(x) > LIMIT || Math.abs(z) > LIMIT || this.holy(x, z, 90)) return false; for (const k of [-1, 0, 1]) { const a = x + fx * o.long * k, b = z + fz * o.long * k, y = L.height(a, b); if (!L.wet(a, b) || B?.wall(a, b, y)) return false; } return true; }
  move(dt: number, i: Input) {
    const o = this.o, { L } = this.W; this.hit = Math.max(0, this.hit - dt); if (i.go) this.v += o.push * Math.max(0, 1 - this.v / o.top) * dt; else this.v *= Math.exp(-dt * o.drag); if (i.brake) this.v = this.v > 0.3 ? Math.max(0, this.v - o.push * 1.5 * dt) : Math.max(-o.top * 0.2, this.v - o.push * 0.5 * dt);
    const h0 = this.h; this.h -= this.steer * o.turn * clamp(this.v / (o.top * 0.3), -1, 1) * dt; const nx = this.x + Math.sin(this.h) * this.v * dt, nz = this.z + Math.cos(this.h) * this.v * dt;
    if (this.open(nx, nz) || this.A.shore(nx, nz) > this.A.shore(this.x, this.z) + 0.01 || !this.open(this.x, this.z) && L.wet(nx, nz)) { this.x = nx; this.z = nz; } else { if (!this.open(this.x, this.z)) this.h = h0; if (!this.hit) { this.hit = 0.7; this.onBump(Math.abs(this.v) * 0.6); } this.v *= -0.3; }
    const f = (a: number, b: number) => L.height(this.x + Math.sin(this.h) * a - Math.cos(this.h) * b, this.z + Math.cos(this.h) * a + Math.sin(this.h) * b), l = Math.max(2, o.long), bob = this.kind === 'skate' ? 0 : Math.sin(this.time * 1.5) * 0.05, a = f(l, 0), b = f(-l, 0); if (this.kind === 'skate' && i.jump && !this.up) this.hopV = 4.2; if (this.hopV || this.up) { this.up += this.hopV * dt; this.hopV -= 12 * dt; if (this.up <= 0) this.up = this.hopV = 0; } this.y = (a + b + f(0, 0)) / 3 + bob + this.up;
    const rise = this.kind === 'speed' ? clamp(this.v / o.top, 0, 1) * 0.09 : 0; this.pitch += (Math.atan((a - b) / (2 * l)) + rise + bob * 0.25 - this.pitch) * ease(dt, 4); this.roll += (this.steer * clamp(this.v / o.top, 0, 1) * (this.kind === 'skate' ? 0.34 : this.kind === 'speed' ? 0.26 : 0.04) + Math.sin(this.time * 1.1) * (this.kind === 'skate' ? 0 : 0.012) - this.roll) * ease(dt, 5); this.follow();
  }
}

/** a camel or a yak: the vehicle's rules, at an animal's pace */
export class Animal extends Free {
  private r: Ride<'camel' | 'yak'>;
  constructor(kind: 'camel' | 'yak', W: World, G: Ground, x: number, z: number, h: number, way: Pt[] | null) {
    super(kind, W, G); if (way) { this.line = new Rail(lay(W.L, curve(way, 6))); const w = this.line.way(6); [x, , z] = this.line.at(3); h = Math.atan2(w[0], w[2]); this.grab = 3.4; this.string(36, 1.9, 4); } const r = this.r = new Ride<'camel' | 'yak'>(W, kind, x, z, h); r.onBump = k => this.onBump(k); r.onHoly = () => this.onCue('holy'); this.copy();
  }
  private copy() { const r = this.r; this.x = r.x; this.y = r.y; this.z = r.z; this.h = r.h; this.v = r.v; this.pitch = r.pitch; this.roll = r.roll * 0.5; }
  move(dt: number, i: Input) { this.r.step(dt, i); this.copy(); this.follow(); }
  clear() { return super.clear(6); }
}

/** down the Ganga: the river carries you, you keep off the rocks */
export class Raft extends Tour {
  s = 14; side = 0; hits = 0; readonly half: number[] = []; readonly rocks: { s: number; l: number; r: number; x: number; y: number; z: number }[] = []; readonly rapids: [number, number][] = []; private slow = 0; private slip = 0; private inR = -1; private level = 0;
  constructor(W: World, G: Ground, A: Water, way: Pt[]) {
    super('raft', W, G); const p = lay(W.L, way); let y = p.map(q => q[1]); for (let k = 0; k < 6; k++) y = y.map((v, i) => (y[Math.max(0, i - 1)] + v + y[Math.min(y.length - 1, i + 1)]) / 3); p.forEach((q, i) => { q[1] = y[i]; }); this.line = new Rail(p); const R = this.line, rnd = makeRng(41); this.grab = 2.7;
    for (let s = 0; s <= R.len; s += 10) { const q = R.at(s); this.half.push(clamp(A.shore(q[0], q[2]) - 14, 8, 20)); } for (let k = 1; k <= 4; k++) { const a = R.len * (k - 0.35) / 4.4; this.rapids.push([a, a + 105]); }
    let was = 0; for (let s = 90; s < R.len - 60; s += 27) { const w = this.wide(s), rough = this.rapid(s) >= 0; let l = (rnd() * 2 - 1) * (w - 2); if (Math.abs(l - was) < 3) l = -l; was = l; const r = 1 + rnd() * (rough ? 0.9 : 0.6), [x, , z] = this.point(s, l), y = W.L.height(x, z); this.rocks.push({ s, l, r, x, y, z }); const f = l > 0 ? l - r - 4 - rnd() * 2 : l + r + 4 + rnd() * 2, q = this.point(s + 13, clamp(f, -w + 1, w - 1)); if (this.rocks.length % 2) this.flowers.push({ x: q[0], y: W.L.height(q[0], q[2]) + 1.2, z: q[2], got: false }); }
    this.move(1e-4, { steer: 0, go: 0, brake: 0 });
  }
  wide(s: number) { const k = clamp(s / 10, 0, this.half.length - 1.001), i = k | 0; return this.half[i] + (this.half[i + 1] - this.half[i]) * (k - i); }
  rapid(s: number) { return this.rapids.findIndex(([a, b]) => s > a && s < b); }
  private point(s: number, l: number): P3 { const p = this.line!.at(s), w = this.line!.way(s, 9); return [p[0] - w[2] * l, p[1], p[2] + w[0] * l]; }
  move(dt: number, i: Input) {
    const R = this.line!, k = this.rapid(this.s), wild = k >= 0 ? 1 : 0, w = this.wide(this.s); if (k !== this.inR) { this.inR = k; if (k >= 0) this.onCue('rapid', k); } this.slow = Math.max(0, this.slow - dt); const end = R.len - 16;
    const want = this.s > end - 30 ? Math.max(0, (end - this.s) * 0.16) : (5.2 + wild * 3.2 + (i.go ? 2 : 0) - (i.brake ? 2.6 : 0)) * (this.slow > 0 ? 0.3 : 1); this.v += (want - this.v) * ease(dt, 1.6); this.s = Math.min(end, this.s + this.v * dt);
    this.slip += (this.steer * 4.4 + Math.sin(this.time * 0.9) * wild * 1.5 - this.slip) * ease(dt, 2.4); this.side = clamp(this.side + this.slip * dt, -w, w); for (let q = 0; q < 40; q++) { const [a, , b] = this.point(this.s, this.side); if (this.W.L.wet(a, b)) break; this.side *= 0.9; }
    for (const q of this.rocks) if (Math.abs(q.s - this.s) < q.r + 1.9 && Math.abs(q.l - this.side) < q.r + 1.25 && this.slow <= 0) { this.slow = 1.1; this.hits++; this.slip = Math.sign(this.side - q.l || 1) * 6; this.onBump(6); this.onCue('rock', this.hits); }
    const [x, y, z] = this.point(this.s, this.side), way = R.way(this.s, 9), wave = wild ? 0.42 : 0.07; this.x = x; this.z = z; const L = this.W.L, gx = Math.sin(this.h) * 1.9, gz = Math.cos(this.h) * 1.9, lift = Math.max(y, L.height(x, z), L.height(x + gx, z + gz) - 0.15, L.height(x - gx, z - gz) - 0.15); this.level += (lift - this.level) * (this.time < 0.01 ? 1 : ease(dt, 6)); this.y = Math.max(this.level, L.height(x, z)) + 0.05 + Math.sin(this.s * 0.42 + this.time * 1.4) * wave; this.h += turn(Math.atan2(way[0], way[2]) - this.slip * 0.07 - this.h) * ease(dt, 4); if (this.time < 0.01) this.h = Math.atan2(way[0], way[2]);
    this.pitch += (Math.cos(this.s * 0.42 + this.time * 1.4) * wave * 0.6 - this.pitch) * ease(dt, 5); this.roll += (Math.sin(this.time * 2.1) * wave * 0.35 + this.slip * 0.02 - this.roll) * ease(dt, 4); if (this.s >= end - 1.5) this.finish(this.hits === 0 ? 3 : this.hits < 4 ? 2 : 1);
  }
  clear() { return []; }
}

/** a hill train on its narrow rails: you hold the throttle and the brake, and stop it at the platform */
export class Train extends Tour {
  s = 44; readonly stop: number; readonly first = 34; private told = false; static readonly CARS = [0, 6.7, 13.4, 20.1];
  constructor(W: World, G: Ground, way: Pt[]) {
    super('train', W, G); const pts = curve(way, 5), L = W.L, n = pts.length, raw = pts.map(([x, z], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[1] - a[1]) / l * 1.7, uz = (a[0] - b[0]) / l * 1.7; return Math.max(L.height(x, z), L.height(x + ux, z + uz), L.height(x - ux, z - uz)) + 0.3; });
    let y = raw.slice(); for (let k = 0; k < 60; k++) y = y.map((v, i) => Math.max(raw[i], (y[Math.max(0, i - 2)] + y[Math.max(0, i - 1)] + v + y[Math.min(n - 1, i + 1)] + y[Math.min(n - 1, i + 2)]) / 5)); this.line = new Rail(pts.map(([x, z], i) => [x, y[i], z])); this.stop = this.line.len - 40; this.move(1e-4, { steer: 0, go: 0, brake: 0 });
  }
  /** a part of the train, `back` metres behind the front */
  part(back: number) { const R = this.line!, [x, y, z] = R.at(this.s - back), w = R.way(this.s - back, 2.4); return { x, y, z, h: Math.atan2(w[0], w[2]), pitch: Math.asin(clamp(w[1], -1, 1)) }; }
  move(dt: number, i: Input) {
    const R = this.line!; if (!this.done) this.v += (i.brake ? -2.1 : i.go ? 1 * Math.max(0, 1 - this.v / 9.5) + 0.05 : -0.1) * dt; this.v = clamp(this.v, 0, 8.4); if (this.done) this.v = 0; this.s += this.v * dt; if (this.s > R.len - 13) { this.s = R.len - 13; if (this.v > 0.6) this.onBump(this.v); this.v = 0; }
    if (!this.told && this.s > this.stop - 190) { this.told = true; this.onCue('station'); } const p = this.part(0); this.x = p.x; this.y = p.y; this.z = p.z; this.h = p.h; this.pitch = p.pitch; this.roll = 0; if (this.v < 0.05 && this.s > this.stop - 26) { const e = Math.abs(this.s - this.stop); this.finish(e < 4 ? 3 : e < 12 ? 2 : 1); }
  }
  goal() { if (this.done) return null; const [x, y, z] = this.line!.at(this.stop); return { x, y: y + 5, z }; }
  clear() { return super.clear(7); }
}

/** a cable car: towers, a rope between them, and the hills below */
export class Cable extends Tour {
  s = 0; readonly towers: P3[] = []; readonly mids: number[] = []; private passed = 0; readonly drop = 4.3;
  constructor(W: World, G: Ground, nodes: Pt[]) {
    super('cable', W, G); const L = W.L, pts: { x: number; z: number; y: number; g: number; end: boolean; node: boolean }[] = []; nodes.forEach(([x, z], i) => { const g = Math.max(L.height(x, z), L.height(x + 5, z), L.height(x - 5, z), L.height(x, z + 5), L.height(x, z - 5)); if (i) { const [a, b] = nodes[i - 1], d = Math.hypot(x - a, z - b), n = Math.max(1, Math.round(d / 210)); for (let k = 1; k < n; k++) { const X = a + (x - a) * k / n, Z = b + (z - b) * k / n, h = L.height(X, Z); pts.push({ x: X, z: Z, y: h + 17, g: h, end: false, node: false }); } } pts.push({ x, z, y: g + 0.7 + this.drop, g, end: i === 0 || i === nodes.length - 1, node: true }); });
    const rope = (a: typeof pts[0], b: typeof pts[0], k: number) => a.y + (b.y - a.y) * k - 4 * k * (1 - k) * Math.hypot(b.x - a.x, b.z - a.z) * 0.012;
    for (let pass = 0; pass < 40; pass++) for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; for (let k = 0.08; k < 0.95; k += 0.06) { const X = a.x + (b.x - a.x) * k, Z = a.z + (b.z - a.z) * k, near = Math.min(a.node ? k : 1, b.node ? 1 - k : 1), low = L.height(X, Z) + (near < 0.2 ? 5.6 : 9.5) - rope(a, b, k); if (low > 0) { if (!a.node) a.y += low * 0.6; if (!b.node) b.y += low * 0.6; if (a.node && b.node) { b.y += low; } } } }
    const p: P3[] = []; pts.forEach((b, i) => { if (!i) { p.push([b.x, b.y, b.z]); return; } const a = pts[i - 1], n = Math.max(4, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 12)); for (let k = 1; k <= n; k++) p.push([a.x + (b.x - a.x) * k / n, rope(a, b, k / n), a.z + (b.z - a.z) * k / n]); }); this.line = new Rail(p); for (const q of pts) if (!q.node) this.towers.push([q.x, q.y, q.z]);
    let i = 0; pts.forEach((q, k) => { if (q.node && !q.end) { while (Math.hypot(p[i][0] - q.x, p[i][2] - q.z) > 0.5) i++; this.mids.push(this.line!.s[i]); } void k; }); this.grab = 9; for (let s = 90; s < this.line.len - 60; s += 95) { const [x, y, z] = this.line.at(s); this.flowers.push({ x, y: y - this.drop + 0.4, z, got: false }); } this.move(1e-4, { steer: 0, go: 0, brake: 0 });
  }
  move(dt: number, i: Input) {
    const R = this.line!, stops = [0, ...this.mids, R.len], near = Math.min(...stops.map(q => Math.abs(q - this.s))), want = Math.min(i.go ? 26 : i.brake ? 5 : 15, 1.4 + near * 0.16); this.v += (want - this.v) * ease(dt, 1.1); this.s = Math.min(R.len, this.s + this.v * dt); if (this.mids[this.passed] < this.s) { this.passed++; this.onCue('middle'); }
    const p = R.at(this.s), w = R.way(this.s, 6); this.x = p[0]; this.z = p[2]; this.y = p[1] - this.drop; this.h = Math.atan2(w[0], w[2]); this.aloft = this.s < R.len - 0.2; this.roll = Math.sin(this.time * 0.9) * 0.014; this.pitch = Math.sin(this.time * 0.7) * 0.012; if (this.s >= R.len - 0.05) { this.v = 0; this.aloft = false; this.finish(3); }
  }
  exit() { const [x, , z] = this.line!.at(this.s > this.line!.len / 2 ? this.line!.len : 0); return this.G.open(x, z, 7, 90, 3, 5) ?? this.G.open(x, z, 7, 900, 12, 8); }
}

export type Wild = { k: string; x: number; y: number; z: number; h: number; st: 'graze' | 'seen' | 'gone'; look: number; run: number };
/** a safari: slow down and be quiet, and the animals stay */
export class Safari extends Tour {
  s = 6; readonly wild: Wild[] = []; seen = 0; static readonly KINDS: Record<string, string[]> = { kaziranga: ['rhino', 'eleph', 'chital'], 'ranthambore-fort': ['chital', 'tiger', 'leo'], 'jim-corbett': ['chital', 'eleph', 'tiger'] };
  constructor(W: World, G: Ground, way: Pt[], place: string) {
    super('safari', W, G); this.line = new Rail(lay(W.L, curve(way, 5))); const R = this.line, K = Safari.KINDS[place] ?? ['chital'], n = 8, rnd = makeRng(9); for (let i = 0; i < n; i++) { const s = 90 + (R.len - 150) * i / n; for (let t = 0; t < 24; t++) { const q = R.at(s + t * 4), w = R.way(s + t * 4), side = (t + i) % 2 ? 1 : -1, d = 13 + (t % 5) * 2.5, x = q[0] - w[2] * side * d, z = q[2] + w[0] * side * d; if (!G.free(x, z, 3) || G.steep(x, z) > 2 || this.holy(x, z, 90)) continue; let e = 1e9; for (let u = -40; u <= 40; u += 5) { const c = R.at(s + t * 4 + u); e = Math.min(e, Math.hypot(c[0] - x, c[2] - z)); } if (e < 10) continue; this.wild.push({ k: K[i % K.length], x, y: G.top(x, z), z, h: rnd() * 6.28, st: 'graze', look: 0, run: 0 }); break; } } this.move(1e-4, { steer: 0, go: 0, brake: 0 });
  }
  move(dt: number, i: Input) {
    const R = this.line!; this.v += (i.brake ? -7 : i.go ? 2.6 * Math.max(0, 1 - this.v / 9) : -0.9) * dt; this.v = clamp(this.v, 0, 9); const end = R.len - 6; if (this.s > end - 14) this.v = Math.min(this.v, Math.max(0, (end - this.s) * 0.6)); this.s = Math.min(end, this.s + this.v * dt);
    const p = R.at(this.s), w = R.way(this.s, 2.6), L = this.W.L; this.x = p[0]; this.z = p[2]; this.y = Math.max(L.height(p[0], p[2]), p[1]) + 0.02; this.h += turn(Math.atan2(w[0], w[2]) - this.h) * (this.time < 0.01 ? 1 : ease(dt, 6)); this.pitch += (Math.asin(clamp(w[1], -1, 1)) - this.pitch) * ease(dt, 6); const c = Math.cos(this.h), q = Math.sin(this.h); this.roll = Math.atan((L.height(this.x - c, this.z + q) - L.height(this.x + c, this.z - q)) / 2);
    for (const a of this.wild) { const d = Math.hypot(a.x - this.x, a.z - this.z); if (a.st === 'graze' && d < 30) { if (this.v > 6.4) { a.st = 'gone'; a.h = Math.atan2(a.x - this.x, a.z - this.z); this.onCue('ran'); } else if (this.v < 2.4 && (a.look += dt) > 1.1) { a.st = 'seen'; this.seen++; this.onCue('snap', this.wild.indexOf(a)); } } else if (a.st === 'gone' && a.run < 60) { const m = Math.min(11, 3 + a.run) * dt, X = a.x + Math.sin(a.h) * m, Z = a.z + Math.cos(a.h) * m; a.run += m; if (this.G.free(X, Z)) { a.x = X; a.z = Z; a.y = L.height(X, Z); } } }
    if (this.s >= end - 0.6) { this.v = 0; const k = this.seen / Math.max(1, this.wild.length); this.finish(k > 0.8 ? 3 : k >= 0.5 ? 2 : 1); }
  }
  goal() { if (this.done) return null; let b: Wild | null = null, e = 1e9; for (const a of this.wild) { const d = Math.hypot(a.x - this.x, a.z - this.z); if (a.st === 'graze' && d < e && (a.x - this.x) * Math.sin(this.h) + (a.z - this.z) * Math.cos(this.h) > -12) { e = d; b = a; } } return b && { x: b.x, y: b.y + 3.4, z: b.z }; }
}

/** a roller coaster: up on the chain, and round twice on what height gives you */
export class Coaster extends Tour {
  s = 0; lap = 0; private up = 0; private falls = 0; private top: number; readonly base: number; static readonly PLAN: P3[] = [[-24, 0, -36], [2, 0.2, -36], [28, 9, -36], [52, 24, -36], [66, 30, -32], [76, 27, -20], [79, 13, -4], [70, 4, 10], [46, 5, 17], [20, 19, 18], [-6, 8, 18], [-30, 3, 19], [-54, 13, 14], [-71, 17, 0], [-74, 9, -18], [-62, 2.4, -31], [-46, 0.2, -36]];
  constructor(W: World, G: Ground, cx: number, cz: number, a: number) {
    super('coaster', W, G); const c = Math.cos(a), s = Math.sin(a), P = Coaster.PLAN, at = (p: P3): P3 => [cx + p[0] * c + p[2] * s, p[1], cz - p[0] * s + p[2] * c]; let g = -1e9; for (const p of P) { const q = at(p); g = Math.max(g, W.L.height(q[0], q[2]) - p[1] * 0.8); } this.base = g + 1.6;
    const l: P3[] = [], n = P.length; for (let i = 0; i < n; i++) { const p = [P[(i + n - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]], m = Math.ceil(Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1], p[2][2] - p[1][2]) / 1.6); for (let k = 0; k < m; k++) { const t = k / m, f = (j: 0 | 1 | 2) => 0.5 * (2 * p[1][j] + (p[2][j] - p[0][j]) * t + (2 * p[0][j] - 5 * p[1][j] + 4 * p[2][j] - p[3][j]) * t * t + (3 * p[1][j] - p[0][j] - 3 * p[2][j] + p[3][j]) * t * t * t), q = at([f(0), Math.max(0, f(1)), f(2)]); l.push([q[0], q[1] + this.base, q[2]]); } } l.push([...l[0]]); this.line = new Rail(l); let hi = 0; l.forEach((q, i) => { if (q[1] > l[hi][1]) hi = i; }); this.top = this.line.s[hi]; this.move(1e-4, { steer: 0, go: 0, brake: 0 });
  }
  static find(W: World, G: Ground, x: number, z: number): [number, number, number] | null { const holy = W.L.site!.places.filter(p => p.holy); let best: [number, number, number] | null = null, e = 1e9; for (let r = 0; r < 1500; r += 50) for (let k = 0; k < (r ? 14 : 1); k++) { const X = x + Math.sin(k / 14 * 6.283) * r, Z = z + Math.cos(k / 14 * 6.283) * r; if (holy.some(p => Math.hypot(p.x - X, p.z - Z) < 320)) continue; for (let q = 0; q < 4; q++) { const a = q * 0.785, c = Math.cos(a), s = Math.sin(a); let bad = 0, lo = 1e9, hi = -1e9; for (let u = -80; u <= 80; u += 20) for (let v = -40; v <= 24; v += 16) { const A = X + u * c + v * s, B = Z - u * s + v * c, y = W.L.height(A, B); if (!G.free(A, B, 3) || W.blocks?.wall(A, B, y - 2)) bad++; if (W.roads.away(A, B) < 8) bad++; lo = Math.min(lo, y); hi = Math.max(hi, y); } const w = bad * 30 + (hi - lo) * 4 + r * 0.1; if (w < e) { e = w; best = [X, Z, a]; } } } return best; }
  /** a car, `back` metres behind the first */
  part(back: number) { const R = this.line!, s = (this.s - back + R.len) % R.len, w = R.way(clamp(s, 1.2, R.len - 1.2), 1.2), [x, y, z] = R.at(s); return { x, y, z, h: Math.atan2(w[0], w[2]), pitch: Math.asin(clamp(w[1], -1, 1)), roll: this.lean(s) }; }
  private lean(s: number) { const R = this.line!, b = R.bend(clamp(s, 9, R.len - 9)); return clamp(-b * this.v * this.v / 9.8, -0.95, 0.95); }
  move(dt: number, i: Input) {
    const R = this.line!, w = R.way(clamp(this.s, 1.2, R.len - 1.2), 1.2), chain = this.s < this.top + 2, last = this.lap >= 1 && this.s > R.len - 60; if (this.done) { this.v = 0; return; } if (chain) this.v += (5 - this.v) * ease(dt, 1.6); else { this.v = Math.sqrt(Math.max(9, this.v * this.v - 2 * 9.8 * w[1] * this.v * dt)); this.v -= this.v * this.v * 0.0011 * dt * 4; } if (last) this.v += (clamp((R.len - this.s) * 0.45, 0.6, 14) - this.v) * ease(dt, 4);
    this.hands = i.go > 0; if (w[1] < -0.28 && !chain) { this.falls += dt; if (this.hands) this.up += dt; } const was = this.s; this.s += this.v * dt; if (was < this.top - 9 && this.s >= this.top - 9) this.onCue('drop'); if (this.s >= R.len) { this.s -= R.len; if (++this.lap >= 2) { this.s = 0; this.v = 0; const k = this.up / Math.max(0.1, this.falls); this.finish(k > 0.7 ? 3 : k > 0.3 ? 2 : 1); } }
    const p = this.part(0); this.x = p.x; this.y = p.y; this.z = p.z; this.h = p.h; this.pitch = p.pitch; this.roll += (p.roll - this.roll) * ease(dt, 8); this.aloft = !this.done && (this.lap > 0 || this.s > 6);
  }
  clear() { return super.clear(12); }
}

/** a helicopter that is easy to fly: it holds its height by itself, climbs on Up and settles on Down */
export class Heli extends Tour {
  private vy = 0; private hit = 0; private i = 0; readonly stops: P3[] = []; readonly pad: P3; private high: number;
  constructor(W: World, G: Ground) {
    super('heli', W, G); const L = W.L, S = L.site!, a = G.open(FIELD.x, FIELD.z, 0, 400, 14, 1.2) ?? [FIELD.x, FIELD.z]; this.x = a[0]; this.z = a[1]; this.y = L.height(this.x, this.z); this.pad = [this.x, this.y, this.z]; this.high = Math.max(S.high, this.y) + 280; this.grab = 60;
    let x = this.x, z = this.z; const left = S.places.filter(p => !p.holy && Math.hypot(p.x - x, p.z - z) > 500 && Math.hypot(p.x, p.z) < 8800 && Math.abs(p.x) < LIMIT && Math.abs(p.z) < LIMIT && !this.holy(p.x, p.z, 420)); for (let k = 0; k < 4 && left.length; k++) { left.sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z)); const p = left.shift()!; this.stops.push([p.x, L.height(p.x, p.z) + 120, p.z]); x = p.x; z = p.z; } const g = this.goal()!; this.h = Math.atan2(g.x - this.x, g.z - this.z);
  }
  goal() { if (this.done) return null; const p = this.stops[this.i] ?? this.pad; return { x: p[0], y: p[1] + (this.i < this.stops.length ? 0 : 6), z: p[2] }; }
  get next() { return this.i; }
  move(dt: number, i: Input) {
    const L = this.W.L, g = L.height(this.x, this.z), agl = this.y - g; this.hit = Math.max(0, this.hit - dt); if (!this.aloft) { this.v = 0; this.vy = 0; if (i.go) { this.aloft = true; this.vy = 1; } else { this.y = g; return; } }
    const fx = Math.sin(this.h), fz = Math.cos(this.h), cue = (c: Cue) => { if (!this.hit) { this.hit = 5; this.onCue(c); } }; let up = i.go ? 7 : i.brake ? -5 : 0, go = i.brake ? agl < 30 ? 0 : 12 : agl < 8 ? 4 : i.go ? 40 : 32;
    const pad = Math.hypot(this.pad[0] - this.x, this.pad[2] - this.z), back = this.i >= this.stops.length && pad < 420; if (back) { go = pad < 9 ? 0 : Math.min(go, 2 + pad * 0.09); if (!i.steer && pad > 6) this.h += turn(Math.atan2(this.pad[0] - this.x, this.pad[2] - this.z) - this.h) * ease(dt, 1.4); } let need = -1e9; for (const d of [20, 60, 120, 190]) need = Math.max(need, L.height(this.x + fx * d, this.z + fz * d) + (i.brake && d > 60 ? 8 : 22) - d * 0.06); if (need > this.y && go > 4) { up = Math.max(up, 9); go = Math.min(go, Math.max(3, 34 - (need - this.y) * 1.1)); }
    const over = this.holy(this.x + fx * 60, this.z + fz * 60, 300) || this.holy(this.x, this.z, 280); if (over && agl < 210) { up = 10; go = Math.min(go, agl < 170 ? 0 : 10); cue('holy'); } if (this.y > this.high) { up = Math.min(up, -1.5); cue('high'); }
    this.vy += (up - this.vy) * ease(dt, 1.7); this.v += (go - this.v) * ease(dt, 0.9); this.h -= this.steer * (0.75 - this.v * 0.006) * dt; let nx = this.x + Math.sin(this.h) * this.v * dt, nz = this.z + Math.cos(this.h) * this.v * dt; if (Math.abs(nx) > LIMIT || Math.abs(nz) > LIMIT) { const h = Math.atan2(-this.x, -this.z); this.h += turn(h - this.h) * ease(dt, 1.6); nx = clamp(nx, -LIMIT, LIMIT); nz = clamp(nz, -LIMIT, LIMIT); cue('edge'); }
    if (this.W.blocks?.hit(nx, this.y - 1, nz) || this.W.blocks?.hit(nx, this.y + 2, nz)) { nx = this.x; nz = this.z; this.v = 0; this.vy = Math.max(this.vy, 6); } this.x = nx; this.z = nz; const f = L.height(nx, nz), flat = this.G.free(nx, nz, 3) && this.G.steep(nx, nz) < 1.9 && !this.holy(nx, nz, 280), low = flat ? f : f + 6; this.y += this.vy * dt;
    if (this.y < low) { this.y = Math.max(low, f); if (flat && i.brake && this.v < 3) { const hard = -this.vy; this.y = f; this.aloft = false; this.v = this.vy = 0; if (hard > 3) this.onBump(hard); this.onCue('landed'); if (this.i >= this.stops.length) this.finish(Math.hypot(this.x - this.pad[0], this.z - this.pad[2]) < 26 ? 3 : 2); } else { this.vy = Math.max(0, this.vy); if (i.brake && !flat) cue('noland'); } }
    const q = this.stops[this.i]; if (q && Math.hypot(q[0] - this.x, q[2] - this.z) < 190) { this.i++; this.flowers.push({ x: this.x, y: this.y, z: this.z, got: false }); if (this.i === this.stops.length) this.onCue('home'); }
    this.pitch += (-this.v * 0.006 + (go < this.v ? 0.06 : 0) - this.pitch) * ease(dt, 2); this.roll += (this.steer * clamp(this.v / 25, 0, 1) * 0.42 - this.roll) * ease(dt, 3);
  }
  exit() { return this.aloft ? null : super.exit(); }
  clear() { return [{ x: this.pad[0], z: this.pad[2], r: 24 }]; }
}

/** a hot air balloon. Nobody can steer one: you go up or down to a wind that blows the way you want */
export class Balloon extends Tour {
  private vy = 0; private hit = 0; private base: number; private was = false; near: number;
  constructor(W: World, G: Ground) {
    super('balloon', W, G); const L = W.L; let a: Pt = [FIELD.x, FIELD.z]; for (let k = 0; k < 40; k++) { const q = G.open(FIELD.x + Math.sin(k * 2.4) * k * 32, FIELD.z + Math.cos(k * 2.4) * k * 32, 0, 160, 14, 1.4); if (q && !this.holy(q[0], q[1], 330)) { a = q; break; } } [this.x, this.z] = a; this.y = L.height(a[0], a[1]); this.base = Math.atan2(-a[0] + 1, -a[1]); this.near = this.y; this.grab = 32; const rnd = makeRng(23);
    let best: Flower[] = [], top = -1; for (let t = 0; t < 14; t++) { const l: Flower[] = [], b = this.base + (t - 7) * 0.45; let x = a[0], z = a[1], y = this.y, vy = 0, ok = 0, hit = 0; for (let k = 0; k < 10; k++) { const want = L.height(x, z) + 80 + ((k * 0.37 + rnd() * 0.3) % 1) * 230; for (let s = 0; s < (k ? 230 : 420); s++) { const up = y < want - 6 ? 4.6 : y > want + 14 ? -4.2 : -0.35; vy += (up - vy) * ease(0.1, 0.85); y += vy * 0.1; const g = y - L.height(x, z), w = this.wind(b, g), m = Math.min(1, k ? 1 : g / 6); x += w[0] * m * 0.1; z += w[1] * m * 0.1; if (s % 5 === 0 && this.W.blocks?.hit(x + w[0], y - 2, z + w[1])) hit = 1; } if (!hit && Math.abs(x) < 5200 && Math.abs(z) < 5200 && !this.holy(x, z, 260)) ok++; l.push({ x, y, z, got: false }); } if (ok > top) { top = ok; best = l; this.pick = b; } } this.base = this.pick; this.flowers = best;
  }
  private pick = 0;
  /** the wind turns to the right and grows as you climb, as it does north of the equator */
  wind(b: number, agl: number): Pt { const k = clamp(agl / 420, 0, 1), h = b - k * 1.5, v = 2.2 + k * 9; return [Math.sin(h) * v, Math.cos(h) * v]; }
  goal() { if (this.done) return null; for (const f of this.flowers) if (!f.got && (f as any).past !== true) return f; return null; }
  move(dt: number, i: Input) {
    const L = this.W.L, g = L.height(this.x, this.z), agl = this.y - g; this.hit = Math.max(0, this.hit - dt); if (!this.aloft) { this.v = this.vy = 0; if (i.go && !this.done) { this.aloft = true; } else { this.y = g; return; } } const cue = (c: Cue) => { if (!this.hit) { this.hit = 6; this.onCue(c); } };
    let up = i.go ? 4.6 : i.brake ? -4.2 : -0.35; if (agl > 520) up = Math.min(up, 0); const block = this.holy(this.x, this.z, 220) && agl < 170; if (block) { up = 4.6; cue('holy'); } const w = this.wind(this.base, agl); if (this.W.blocks?.hit(this.x + w[0], this.y - 2, this.z + w[1])) up = 6;
    this.vy += (up - this.vy) * ease(dt, 0.85); const k = this.was || agl > 6 ? 1 : agl / 6; this.was ||= agl > 25; if (Math.hypot(this.x, this.z) > 5600) { const h = Math.atan2(-this.x, -this.z); this.base += turn(h - this.base) * ease(dt, 0.12); } let nx = this.x + w[0] * k * dt, nz = this.z + w[1] * k * dt; if (Math.abs(nx) > LIMIT || Math.abs(nz) > LIMIT) { nx = this.x; nz = this.z; } this.x = nx; this.z = nz; this.v = Math.hypot(w[0], w[1]) * k; this.h += turn(Math.atan2(w[0], w[1]) - this.h) * ease(dt, 0.5); this.y += this.vy * dt;
    const f = L.height(nx, nz), flat = this.G.free(nx, nz, 3) && !this.holy(nx, nz, 220); if (this.y < f + (flat || !this.was ? 0 : 7)) { this.y = f + (flat || !this.was ? 0 : 7); if (flat && this.was) { this.aloft = false; if (this.vy < -3) this.onBump(-this.vy); this.vy = this.v = 0; const q = this.got / this.flowers.length; this.finish(q >= 0.7 ? 3 : q >= 0.3 ? 2 : 1); this.onCue('landed'); } else { this.vy = Math.max(0, this.vy); if (this.was) cue('noland'); } }
    for (const q of this.flowers) if (!q.got && (q.x - this.x) * Math.sin(this.h) + (q.z - this.z) * Math.cos(this.h) < -60 && Math.hypot(q.x - this.x, q.z - this.z) < 700) (q as any).past = true; this.pitch = Math.sin(this.time * 0.6) * 0.02; this.roll = Math.sin(this.time * 0.5) * 0.02;
  }
  exit() { return this.aloft ? null : super.exit(); }
  clear() { return [{ x: this.x, z: this.z, r: 26 }]; }
}

/** where on the map each ride begins */
const AT: Partial<Record<string, string>> = { 'train:darjeeling-hills': 'Batasia Loop', 'house:kerala-backwaters': 'Kumarakom', 'camel:jaisalmer-fort': 'Khuri Dunes', 'camel:nubra-valley': 'Hunder', 'yak:gangtok': 'Tsomgo Lake', 'yak:manali': 'Solang Valley', 'yak:pangong-tso': 'Spangmik Camp' };
/** gets a ride ready at this place, or null if the land has no room for it */
export function makeTour(kind: TourId, W: World, G: Ground, place: string, me: { x: number; z: number; h: number }): Tour | null {
  const S = W.L.site, named = AT[kind + ':' + place], p = S?.places.find(q => q.name === named) ?? S?.places[0] ?? { x: 100, z: 5600 }, by = (n: string) => S!.places.find(q => q.name === n)!, spot = (n: string): Pt => { const q = by(n); return G.open(q.x, q.z, 8, 500, 10, 3) ?? [q.x, q.z]; };
  if (kind === 'ski') { const l = Ski.find(W, G, place === 'gulmarg' ? ['Apharwat Peak', 'Kongdoori'] : place === 'auli' ? ['Gorson Bugyal', 'Auli'] : ['Solang Valley', 'Rohtang La']); return l && new Ski(W, G, l); }
  if (kind === 'heli') return new Heli(W, G); if (kind === 'balloon') return new Balloon(W, G); if (kind === 'coaster') { const c = Coaster.find(W, G, p.x, p.z); return c && new Coaster(W, G, ...c); }
  if (kind === 'cable') { let n: Pt[]; if (place === 'gulmarg') n = [spot('Gulmarg'), spot('Kongdoori'), spot('Apharwat Peak')]; else if (place === 'mussoorie') n = [spot('Mussoorie'), spot('Gun Hill')]; else { const a = by('Gangtok'), b = by('Do Drul Chorten'), q = 0.68; n = [G.open(a.x + (b.x - a.x) * q, a.z + (b.z - a.z) * q, 0, 400, 12, 5) ?? [a.x, a.z], spot('Gangtok')]; } return new Cable(W, G, n); }
  if (kind === 'camel' || kind === 'yak') { const w = trail(W, G, p.x, p.z, { len: 560, from: 30, to: 900, grade: 0.12, hard: 0.42, bend: 0.3, gap: 12 }); return w && new Animal(kind, W, G, me.x, me.z, me.h, w); }
  if (kind === 'train') { const w = trail(W, G, p.x, p.z, { len: 1500, from: 60, to: S ? 1500 : 900, grade: 0.03, hard: 0.3, bend: 0.17, gap: 13 }); return w && new Train(W, G, w); }
  if (kind === 'safari') { const w = trail(W, G, p.x, p.z, { len: 760, from: 40, to: 900, grade: 0.06, hard: 0.34, bend: 0.24, gap: 14, wild: 1 }); return w && new Safari(W, G, w, place); }
  const A = new Water(W); if (kind === 'raft') { const lj = by('Laxman Jhula'), l = A.route(A.near(1400, -1700, 32), 32, 9000, (x, z) => Math.hypot(x - lj.x, z - lj.z) < 430 ? 1e6 : Math.hypot(x - lj.x, z - lj.z)); return l && new Raft(W, G, A, l.slice(-Math.min(l.length, 300))); }
  const l = Craft.find(kind, A, p.x, p.z); return l && new Craft(kind, W, G, A, l);
}
