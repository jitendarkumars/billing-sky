// Seeds from the sky: balls of clay and seed dropped on bare hillsides. Some take root, and the trees grow over real days.
import { FIELD, FOREST, LAUNCH, type Land } from '../core/land.ts';
export type Tree = 'oak' | 'neem' | 'khejri' | 'jamun';
/** hill places with bare slopes that were wooded or could be; natural grassland, sand, snow and high cold desert are left as they are */
export const HILLS: Record<string, Tree> = { bir: 'oak', manali: 'oak', shimla: 'oak', mussoorie: 'oak', nainital: 'oak', 'mount-abu': 'neem', udaipur: 'neem', kumbhalgarh: 'neem', chittorgarh: 'neem', 'bhangarh-fort': 'khejri', lonavala: 'jamun', kamshet: 'jamun', pachmarhi: 'jamun' };
export type Seed = { x: number; z: number; day: number };
export type Patch = { x: number; z: number; r: number };
export const BALLS = 12, PATCH = 95, TAKES = 40, KEEP = 60;
/** bare, dry, gentle ground on the way down to the landing field, clear of worship, houses and roads (`free` knows those) */
export function patches(L: Land, rnd: () => number, free: (x: number, z: number) => boolean): Patch[] {
  const out: Patch[] = [], holy = L.site?.places.filter(p => p.holy) ?? [], dx = FIELD.x - LAUNCH.x, dz = FIELD.z - LAUNCH.z, far = Math.hypot(dx, dz), a0 = far > 900 ? Math.atan2(dx, dz) : LAUNCH.a, run = Math.max(1800, Math.min(4200, far));
  for (let n = 0; n < 3; n++) { let b: Patch | null = null, m = -1e9; for (let i = 0; i < 260; i++) { const a = a0 + (rnd() - 0.5) * 1.5, d = run * (0.22 + n * 0.25 + rnd() * 0.16), x = LAUNCH.x + Math.sin(a) * d, z = LAUNCH.z + Math.cos(a) * d; if (Math.max(Math.abs(x), Math.abs(z)) > 6000 || holy.some(h => Math.hypot(h.x - x, h.z - z) < 350) || Math.hypot(x - FIELD.x, z - FIELD.z) < FIELD.r + PATCH + 60 || out.some(q => Math.hypot(q.x - x, q.z - z) < 420)) continue;
      let ok = 0, wood = 0; for (let k = 0; k < 13; k++) { const r = k ? PATCH * (k % 2 ? 0.5 : 0.95) : 0, X = x + Math.sin(k * 0.524) * r, Z = z + Math.cos(k * 0.524) * r; if (!L.wet(X, Z) && free(X, Z)) ok++; wood += L.mask(FOREST, X, Z); } const [sx, sz] = L.slope(x, z, 30), s = Math.hypot(sx, sz), v = ok * 2 - wood * 1.6 + Math.min(s, 0.35) * 14 - Math.max(0, s - 0.6) * 30; if (ok >= 11 && wood < 5 && v > m) { m = v; b = { x: Math.round(x), z: Math.round(z), r: PATCH }; } } if (b) out.push(b); }
  return out;
}
type Ball = { x: number; y: number; z: number; vx: number; vy: number; vz: number };
export class Sowing {
  readonly list: Patch[]; balls: Ball[] = []; left = BALLS; good: Seed[] = []; lost = 0; private L: Land; private day: number; private wait = 0; private free: (x: number, z: number) => boolean; onDown: (ok: boolean) => void = () => { };
  constructor(L: Land, list: Patch[], day: number, free: (x: number, z: number) => boolean) { this.L = L; this.list = list; this.day = day; this.free = free; }
  get done() { return !this.left && !this.balls.length; }
  /** a patch has what it needs once four balls lie in it */
  full(q: Patch) { return this.good.filter(s => Math.hypot(s.x - q.x, s.z - q.z) <= q.r).length >= 4; }
  drop(x: number, y: number, z: number, vx: number, vz: number) { if (!this.left || this.wait > 0) return false; this.left--; this.wait = 0.45; this.balls.push({ x, y: y - 1.2, z, vx, vy: 0, vz }); return true; }
  tick(dt: number) {
    this.wait -= dt; for (const b of this.balls) { const k = Math.exp(-dt * 0.12); b.vx *= k; b.vz *= k; b.vy = Math.max(-38, b.vy - 9.8 * dt); b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; }
    this.balls = this.balls.filter(b => { if (b.y > this.L.height(b.x, b.z)) return true; const ok = !this.L.wet(b.x, b.z) && this.free(b.x, b.z) && this.list.some(q => Math.hypot(q.x - b.x, q.z - b.z) <= q.r); if (ok) this.good.push({ x: Math.round(b.x), z: Math.round(b.z), day: this.day }); else this.lost++; this.onDown(ok); return false; });
  }
  /** where a ball let go now would land */
  aim(x: number, y: number, z: number, vx: number, vz: number): [number, number] { let vy = 0; for (let t = 0; t < 60; t += 0.1) { const k = Math.exp(-0.012); vx *= k; vz *= k; vy = Math.max(-38, vy - 0.98); x += vx * 0.1; z += vz * 0.1; y += vy * 0.1; if (y <= this.L.height(x, z)) break; } return [x, z]; }
}
/** does this one take root? Always the same answer for the same seed; about four in ten do */
export const alive = (s: Seed) => { let h = Math.imul(s.x | 0, 374761393) ^ Math.imul(s.z | 0, 668265263) ^ Math.imul(s.day | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) % 100 < TAKES; };
/** 0 a seed ball, 1 a sprout, 2 a sapling, 3 a young tree, 4 a tree. Seeds that did not take are gone after two days */
export function stage(s: Seed, today: number): 0 | 1 | 2 | 3 | 4 | -1 { const d = today - s.day; if (d < 2) return 0; if (!alive(s)) return -1; return d < 5 ? 1 : d < 10 ? 2 : d < 21 ? 3 : 4; }
export const readSeeds = (v: unknown): Record<string, Seed[]> => { const o: Record<string, Seed[]> = {}; if (v && typeof v === 'object') for (const [k, l] of Object.entries(v as object)) if (Object.hasOwn(HILLS, k) && Array.isArray(l)) o[k] = l.filter(s => s && [s.x, s.z, s.day].every(n => Number.isInteger(n) && Math.abs(n) < 1e6)).slice(-KEEP).map(s => ({ x: s.x, z: s.z, day: s.day })); return o; };
/** new seeds in; when a place is full, those that did not take make room first, then the oldest */
export function sow(l: Seed[], add: Seed[], today: number): Seed[] { const all = l.concat(add); while (all.length > KEEP) { const i = all.findIndex(s => stage(s, today) < 0); all.splice(i < 0 ? 0 : i, 1); } return all; }
