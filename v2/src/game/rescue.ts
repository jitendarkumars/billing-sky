// Mountain rescue from the air: find people, drop medicine, guide the helicopter. Nobody dies here; a team on foot always follows.
import { FIELD, LAUNCH, type Land } from '../core/land.ts';
export type Act = 'find' | 'drop' | 'guide'; export type Job = { id: string; place: string; acts: Act[]; time: number };
export const JOBS: Job[] = [{ id: 'trekkers', place: 'bir', acts: ['find'], time: 360 }, { id: 'medicine', place: 'manali', acts: ['drop'], time: 300 }, { id: 'snowed-in', place: 'kaza', acts: ['drop', 'drop'], time: 420 }, { id: 'helicopter', place: 'auli', acts: ['find', 'guide'], time: 480 }, { id: 'long-night', place: 'gulmarg', acts: ['drop', 'find', 'guide'], time: 600 }];
export type Spot = { x: number; y: number; z: number; act: Act; cx: number; cz: number };
export const SEE = 150, LOOK = 380, HOVER = 170, HOLD = 14, GOOD = 90;
/** open ground a glider can reach from the launch, one after the other down the valley, clear of places of worship */
export function lay(L: Land, acts: Act[], rnd: () => number): Spot[] {
  const top = L.height(LAUNCH.x, LAUNCH.z), out: Spot[] = [], holy = L.site?.places.filter(p => p.holy) ?? [], tilt = (x: number, z: number) => Math.hypot(L.height(x + 8, z) - L.height(x - 8, z), L.height(x, z + 8) - L.height(x, z - 8)) / 16; let x0 = LAUNCH.x, z0 = LAUNCH.z, y0 = top;
  for (const act of acts) {
    let best: Spot | null = null, mark = -1e9; for (let i = 0; i < 900; i++) { const a = Math.atan2(FIELD.x - x0, FIELD.z - z0) + (rnd() - 0.5) * 2.4, d = 650 + rnd() * 900, x = x0 + Math.sin(a) * d, z = z0 + Math.cos(a) * d, y = L.height(x, z); if (Math.abs(x) > 6500 || Math.abs(z) > 6500 || L.wet(x, z) || tilt(x, z) > 0.5 || holy.some(h => Math.hypot(h.x - x, h.z - z) < 400)) continue; const spare = y0 - d / 6.5 - y; let clear = 1e9; for (let k = 1; k < 8; k++) clear = Math.min(clear, y0 - d * k / 8 / 6.5 - L.height(x0 + (x - x0) * k / 8, z0 + (z - z0) * k / 8)); const s = Math.min(spare, 160) + Math.min(clear, 40) * 3 - tilt(x, z) * 150; if (s > mark) { mark = s; best = { x, y, z, act, cx: x, cz: z }; } }
    if (!best) throw new Error('no open ground for a rescue'); if (act === 'find') { const a = rnd() * 6.283, r = 120 + rnd() * 160; best.cx += Math.sin(a) * r; best.cz += Math.cos(a) * r; } if (act === 'guide' && out.length) { const q = out.at(-1)!; best = { ...q, act, cx: q.x, cz: q.z }; } out.push(best); y0 = Math.max(best.y + 60, y0 - Math.hypot(best.x - x0, best.z - z0) / 6.5); x0 = best.x; z0 = best.z;
  } return out;
}
export type Parcel = { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; down: boolean };
export class Rescue {
  readonly job: Job; readonly spots: Spot[]; i = 0; t = 0; parcels: Parcel[] = []; hold = 0; miss: number[] = []; late = false; heli = 0; private L: { height(x: number, z: number): number }; private wait = 0;
  onStep: (a: Act) => void = () => { }; onDrop: (d: number, ok: boolean) => void = () => { };
  constructor(job: Job, spots: Spot[], L: { height(x: number, z: number): number }) { this.job = job; this.spots = spots; this.L = L; }
  get spot(): Spot | null { return this.spots[this.i] ?? null; }
  get done() { return this.i >= this.spots.length; }
  get left() { return Math.max(0, this.job.time - this.t); }
  /** lets a parcel go; only one is in the air at a time */
  drop(x: number, y: number, z: number, vx: number, vz: number) { if (this.spot?.act !== 'drop' || this.wait > 0 || this.parcels.some(p => !p.down)) return false; this.parcels.push({ x, y: y - 1.5, z, vx, vy: 0, vz, t: 0, down: false }); return true; }
  private next(a: Act) { this.i++; this.hold = 0; this.onStep(a); }
  tick(dt: number, x: number, y: number, z: number) {
    if (!this.done) { this.t += dt; if (this.t > this.job.time) this.late = true; } this.wait -= dt; for (const p of this.parcels) if (!p.down) { p.t += dt; const chute = p.t > 0.8; p.vy = chute ? p.vy + (-7 - p.vy) * Math.min(1, dt * 3) : p.vy - 9.8 * dt; const k = Math.exp(-dt * (chute ? 1.1 : 0.1)); p.vx *= k; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const g = this.L.height(p.x, p.z); if (p.y <= g) { p.y = g; p.down = true; const s = this.spot; if (s?.act === 'drop') { const d = Math.hypot(p.x - s.x, p.z - s.z), ok = d <= GOOD; this.onDrop(d, ok); if (ok) { this.miss.push(d); this.next('drop'); } else this.wait = 0.5; } } }
    const s = this.spot; if (!s) { this.heli = Math.min(1, this.heli + dt / 14); return; } const d = Math.hypot(s.x - x, s.z - z), up = y - s.y; if (s.act === 'find' && d < SEE && up < 270) this.next('find'); else if (s.act === 'guide') { if (d < HOVER && up > 25) this.hold = Math.min(HOLD, this.hold + dt); else this.hold = Math.max(0, this.hold - dt * 0.3); this.heli = Math.max(this.heli, this.hold / HOLD * 0.55); if (this.hold >= HOLD) this.next('guide'); }
  }
  /** one star for the job, one for being quick, one for a close drop or a landing on the field */
  stars(near: number) { if (!this.done || this.late) return this.done ? 1 : 0; return 1 + (this.t < this.job.time * 0.6 ? 1 : 0) + (this.miss.length ? Math.max(...this.miss) < 45 ? 1 : 0 : near < 120 ? 1 : 0); }
}
