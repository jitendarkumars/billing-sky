// The flight diary: every flight's path, kept small on the player's own device, and played back smoothly.
export type Kept = { place: string; day: number; time: number; gain: number; far: number; high: number; gap: number; star: boolean; p: number[] };   // p: x, y, z in metres, one point every `gap` seconds
export const MOST = 12, STARRED = 6, POINTS = 420, LEAST = 20;
export class Recorder {
  p: number[] = []; gap = 1; t = 0; private due = 0; private x0 = 0; private z0 = 0; private low = 1e9; gain = 0; far = 0; high = -1e9;
  tick(dt: number, x: number, y: number, z: number) {
    if (!this.p.length) { this.x0 = x; this.z0 = z; } else this.t += dt; this.low = Math.min(this.low, y); this.high = Math.max(this.high, y); this.gain = Math.max(this.gain, y - this.low); this.far = Math.max(this.far, Math.hypot(x - this.x0, z - this.z0));
    if (this.t < this.due) return; this.p.push(Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(z * 10) / 10); this.due += this.gap;
    if (this.p.length / 3 > POINTS) { const o: number[] = []; for (let i = 0; i < this.p.length; i += 6) o.push(this.p[i], this.p[i + 1], this.p[i + 2]); this.p = o; this.gap *= 2; this.due = (o.length / 3) * this.gap; }   // a long flight keeps every second point
  }
  end(place: string, day: number): Kept | null { return this.t < LEAST || this.p.length < 12 ? null : { place, day, time: Math.round(this.t), gain: Math.round(this.gain), far: Math.round(this.far), high: Math.round(this.high), gap: this.gap, star: false, p: this.p }; }
}
export type At = { x: number; y: number; z: number; vx: number; vy: number; vz: number; heading: number; bank: number };
/** where the glider was at a moment: a smooth curve through the points, and the lean that such a turn needs */
export function along(f: Pick<Kept, 'p' | 'gap'>, t: number): At {
  const n = f.p.length / 3, g = f.gap, u = Math.max(0, Math.min(n - 1.0001, t / g)), i = Math.floor(u), k = u - i, P = (j: number, a: number) => f.p[Math.max(0, Math.min(n - 1, j)) * 3 + a], r = [0, 0, 0], v = [0, 0, 0], w = [0, 0, 0];
  for (let a = 0; a < 3; a++) { const p0 = P(i - 1, a), p1 = P(i, a), p2 = P(i + 1, a), p3 = P(i + 2, a), A = -p0 + 3 * p1 - 3 * p2 + p3, B = 2 * p0 - 5 * p1 + 4 * p2 - p3, C = p2 - p0; r[a] = 0.5 * (2 * p1 + C * k + B * k * k + A * k * k * k); v[a] = 0.5 * (C + 2 * B * k + 3 * A * k * k) / g; w[a] = 0.5 * (2 * B + 6 * A * k) / g / g; }
  const s = Math.max(4, Math.hypot(v[0], v[2])), turn = (w[0] * v[2] - w[2] * v[0]) / (s * s); return { x: r[0], y: r[1], z: r[2], vx: v[0], vy: v[1], vz: v[2], heading: Math.atan2(v[0], v[2]), bank: Math.max(-0.9, Math.min(0.9, -Math.atan(turn * s / 9.81))) };
}
/** newest first. Starred flights stay; the oldest plain one makes room */
export function add(l: Kept[], f: Kept) { l.unshift(f); while (l.length > MOST) { let i = l.length - 1; while (i > 0 && l[i].star) i--; l.splice(i, 1); } }
export function star(l: Kept[], i: number): boolean { const f = l[i]; if (!f || !f.star && l.filter(q => q.star).length >= STARRED) return false; f.star = !f.star; return true; }
/** flying beside an old flight: a star each for staying up longer, climbing more and going farther */
export const beats = (now: Pick<Kept, 'time' | 'gain' | 'far'>, old: Pick<Kept, 'time' | 'gain' | 'far'>) => [now.time > old.time, now.gain > old.gain, now.far > old.far];
const num = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
/** reads what was saved, and drops anything damaged */
export function readFlights(s: string | null): Kept[] {
  let j: unknown; try { j = JSON.parse(s ?? '[]'); } catch { return []; } if (!Array.isArray(j)) return [];
  return j.filter((f): f is Kept => !!f && typeof f === 'object' && typeof f.place === 'string' && /^[a-z0-9-]{2,40}$/.test(f.place) && num(f.day, 0, 1e6) && num(f.time, 1, 1e5) && num(f.gain, 0, 2e4) && num(f.far, 0, 1e5) && num(f.high, -500, 2e4) && num(f.gap, 1, 512) && Array.isArray(f.p) && f.p.length >= 12 && f.p.length % 3 === 0 && f.p.length <= POINTS * 3 + 9 && f.p.every((q: unknown) => num(q, -5e4, 5e4))).slice(0, MOST).map(f => ({ place: f.place, day: f.day, time: f.time, gain: f.gain, far: f.far, high: f.high, gap: f.gap, star: f.star === true, p: f.p }));
}
