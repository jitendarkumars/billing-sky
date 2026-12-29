// The roads of the current place as lines you can measure along. No drawing, so tests can use it.
import type { Land } from './land.ts';
export type Pt = [number, number];
// Bir: the road down from the hill, the town street, on to the landing field and the colony
export const ROAD: Pt[] = [[-3300, 3830], [-2700, 3700], [-1500, 4030], [-1080, 4177], [-420, 4322], [40, 4395], [640, 4060], [1380, 4223], [2100, 5150]];
/** one smooth curve through points, a point every `step` metres or so */
export function curve(R: Pt[], step = 2): Pt[] {
  const out: Pt[] = [], c = (a: number, b: number, d: number, e: number, k: number) => 0.5 * (2 * b + (d - a) * k + (2 * a - 5 * b + 4 * d - e) * k * k + (3 * b - a - 3 * d + e) * k * k * k);
  for (let i = 0; i + 1 < R.length; i++) { const p = [R[Math.max(0, i - 1)], R[i], R[i + 1], R[Math.min(R.length - 1, i + 2)]], n = Math.ceil(Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]) / step); for (let q = 0; q < n; q++) out.push([c(p[0][0], p[1][0], p[2][0], p[3][0], q / n), c(p[0][1], p[1][1], p[2][1], p[3][1], q / n)]); }
  return out;
}
export type Line = { p: Pt[]; s: number[]; len: number };
const C = 64;
export class Roads {
  readonly lines: Line[] = []; private cells = new Map<number, [Pt, Pt][]>();
  constructor(L: Land) {
    for (const p of L.site ? L.site.roads : [curve(ROAD, 12)]) {
      if (p.length < 2) continue; const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); if (s[s.length - 1] < 5) continue; this.lines.push({ p, s, len: s[s.length - 1] });
      for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], n = Math.ceil((s[i] - s[i - 1]) / (C / 2)) || 1; let was = NaN; for (let k = 0; k <= n; k++) { const key = this.key(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); if (key === was) continue; was = key; let l = this.cells.get(key); if (!l) this.cells.set(key, l = []); l.push([a, b]); } }
    }
  }
  private key(x: number, z: number, i = 0, j = 0) { return (Math.floor(z / C) + j) * 4096 + Math.floor(x / C) + i; }
  /** metres to the middle of the nearest road; 99 when none is close */
  away(x: number, z: number) {
    let best = 99; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const [a, b] of this.cells.get(this.key(x, z, i, j)) ?? []) { const ux = b[0] - a[0], uz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1))), d = Math.hypot(x - a[0] - ux * t, z - a[1] - uz * t); if (d < best) best = d; } return best;
  }
  /** where you are s metres along a line, and which way it runs there */
  at(l: Line, s: number): [number, number, number, number] { let a = 0, b = l.s.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (l.s[m] <= s) a = m; else b = m; } const A = l.p[a], B = l.p[b], d = l.s[b] - l.s[a] || 1, t = (s - l.s[a]) / d; return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, (B[0] - A[0]) / d, (B[1] - A[1]) / d]; }
  /** the nearest point on any road */
  nearest(x: number, z: number) { let best: { l: Line; s: number; d: number } | null = null; for (const l of this.lines) for (let i = 0; i < l.p.length; i++) { const d = Math.hypot(l.p[i][0] - x, l.p[i][1] - z); if (!best || d < best.d) best = { l, s: l.s[i], d }; } return best; }
}
