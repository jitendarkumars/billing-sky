// Hike and fly: a path up to the launch, breath to look after, and litter to carry down. No drawing here.
import { LAUNCH, solemn, type Land } from '../core/land.ts';
export type Pt = [number, number];
export type Trail = { p: Pt[]; s: number[]; len: number; up: number; litter: Pt[] };
const C = 16;
/** the easiest way up to the launch, found from the top down, 380 to 720 m long */
export function layTrail(L: Land, free: (x: number, z: number) => boolean): Trail | null {
  if (LAUNCH.tow) return null; const R = 46, W = R * 2 + 1, n = W * W, cost = new Float32Array(n).fill(1e9), len = new Float32Array(n), from = new Int32Array(n).fill(-1), done = new Uint8Array(n), h = new Float32Array(n), bad = new Uint8Array(n), quiet = (L.site?.places ?? []).filter(solemn);
  const X = (i: number) => LAUNCH.x + (i % W - R) * C, Z = (i: number) => LAUNCH.z + (Math.floor(i / W) - R) * C; for (let i = 0; i < n; i++) { const x = X(i), z = Z(i); h[i] = L.height(x, z); const d = Math.hypot(x - LAUNCH.x, z - LAUNCH.z); if (d > 30 && (L.wet(x, z) || !free(x, z) || quiet.some(q => Math.hypot(q.x - x, q.z - z) < 90))) bad[i] = 1; }
  const heap: [number, number][] = [], push = (c: number, i: number) => { heap.push([c, i]); let k = heap.length - 1; while (k) { const q = (k - 1) >> 1; if (heap[q][0] <= heap[k][0]) break; [heap[q], heap[k]] = [heap[k], heap[q]]; k = q; } }, pop = () => { const t = heap[0], e = heap.pop()!; if (heap.length) { heap[0] = e; let k = 0; for (; ;) { const l = k * 2 + 1; if (l >= heap.length) break; const m = l + 1 < heap.length && heap[l + 1][0] < heap[l][0] ? l + 1 : l; if (heap[k][0] <= heap[m][0]) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return t; };
  const s = R * W + R; cost[s] = 0; push(0, s); let best = -1, score = -1e9;
  while (heap.length) {
    const [c, i] = pop(); if (done[i]) continue; done[i] = 1; const up = h[s] - h[i]; if (len[i] >= 380 && len[i] <= 720 && up > 25) { const g = up / len[i], v = Math.min(up, 190) - Math.abs(len[i] - 560) * 0.2 - Math.max(0, g - 0.36) * 700 - (c - len[i]) * 0.05; if (v > score) { score = v; best = i; } } if (len[i] > 720) continue;
    const x = i % W, z = Math.floor(i / W); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b || x + a < 0 || x + a >= W || z + b < 0 || z + b >= W) continue; const j = i + b * W + a; if (done[j] || bad[j]) continue; const d = Math.hypot(a, b) * C, g = Math.abs(h[j] - h[i]) / d; if (g > 0.85) continue; const q = c + d * (1 + g * g * 9); if (q < cost[j]) { cost[j] = q; len[j] = len[i] + d; from[j] = i; push(q, j); } }
  }
  if (best < 0) return null; let p: Pt[] = []; for (let i = best; i >= 0; i = from[i]) p.push([X(i), Z(i)]); for (let k = 0; k < 2; k++) p = p.map((q, i) => i && i < p.length - 1 ? [(p[i - 1][0] + q[0] * 2 + p[i + 1][0]) / 4, (p[i - 1][1] + q[1] * 2 + p[i + 1][1]) / 4] : q);
  const S = [0]; for (let i = 1; i < p.length; i++) S.push(S[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const T: Trail = { p, s: S, len: S[S.length - 1], up: h[s] - h[best], litter: [] };
  for (let k = 0; k < 6; k++) for (const o of k % 2 ? [3.4, -3.4, 2, 0] : [-3.4, 3.4, -2, 0]) { const [x, z, dx, dz] = at(T, T.len * (0.12 + k * 0.14)), q: Pt = [x + dz * o, z - dx * o]; if (!o || free(q[0], q[1]) && !L.wet(q[0], q[1])) { T.litter.push(q); break; } } return T;
}
/** a point along the path, and the way it goes there */
export function at(T: Trail, s: number): [number, number, number, number] { s = Math.max(0, Math.min(T.len, s)); let i = 1; while (i < T.s.length - 1 && T.s[i] < s) i++; const a = T.p[i - 1], b = T.p[i], l = T.s[i] - T.s[i - 1] || 1, k = (s - T.s[i - 1]) / l; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
export class Hike {
  readonly T: Trail; breath = 1; spent = false; tired = 0; far = 0; time = 0; got = new Set<number>(); up = false; onRest: () => void = () => { }; onFound: (n: number) => void = () => { }; onTop: () => void = () => { }; private y = NaN; private g = 0;
  constructor(T: Trail) { this.T = T; }
  /** v: how fast you walk; the ground's rise is felt from your own height */
  tick(dt: number, x: number, y: number, z: number, v: number) {
    if (this.up) return; this.time += dt; if (Number.isNaN(this.y)) this.y = y; const rise = v > 0.5 ? (y - this.y) / (v * dt) : 0; this.y = y; this.g += (Math.max(-1, Math.min(1, rise)) - this.g) * Math.min(1, dt * 2); const e = (v / 5.2) ** 2;
    this.breath = Math.max(0, Math.min(1, this.breath + dt * (v < 0.6 ? 0.16 : 0.03 - e * (0.02 + 0.085 * Math.max(0, this.g))))); if (!this.spent && this.breath <= 0) { this.spent = true; this.tired++; this.onRest(); } else if (this.spent && this.breath > 0.45) this.spent = false;
    let d = 1e9; for (let s = Math.max(0, this.far - 60); s <= Math.min(this.T.len, this.far + 60); s += 4) { const q = at(this.T, s), e2 = Math.hypot(q[0] - x, q[1] - z); if (e2 < d && e2 < 30) { d = e2; this.near = s; } } this.far = Math.max(this.far, d < 30 ? this.near : 0);
    this.T.litter.forEach((q, i) => { if (!this.got.has(i) && Math.hypot(q[0] - x, q[1] - z) < 2.6) { this.got.add(i); this.onFound(this.got.size); } }); const e3 = this.T.p[this.T.p.length - 1]; if (Math.hypot(e3[0] - x, e3[1] - z) < 9) { this.up = true; this.onTop(); }
  }
  private near = 0;
  get target(): Pt { const q = at(this.T, this.far + 38); return [q[0], q[1]]; }
  /** one star for walking up and flying down, one for never losing your breath, one for carrying the litter down */
  get stars() { return 1 + (this.tired ? 0 : 1) + (this.got.size >= this.T.litter.length ? 1 : 0); }
}
