// The sky race: three gates and a goal. The four other pilots fly the same wing through the same air as the player.
import { FIELD, type Land } from '../core/land.ts';
import type { Air, Thermal } from './air.ts';
import { Pilot, type Input } from './flight.ts';
export type Gate = { x: number; z: number; r: number };
export type Track = { x: number; y: number; z: number; h: number; gates: Gate[]; far: number };
export const WIDE = 170, GOAL = 260, GATES = 3, LIMIT = 900;
const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
/** gates near rising air, away from places of worship, ending over the landing field; null when the land has no fair course */
export function lay(L: Land, air: Air): Track | null {
  const holy = L.site?.places.filter(p => p.holy) ?? [], clear = (x: number, z: number) => Math.max(Math.abs(x), Math.abs(z)) < 5600 && !holy.some(h => Math.hypot(h.x - x, h.z - z) < 700), T = air.thermals.filter(q => clear(q.x, q.z)); if (!clear(FIELD.x, FIELD.z)) return null;
  const high = (x0: number, z0: number, x1: number, z1: number) => { let m = -1e9; for (let i = 0; i <= 16; i++) m = Math.max(m, L.height(x0 + (x1 - x0) * i / 16, z0 + (z1 - z0) * i / 16)); return m; };
  let best: Track | null = null, mark = 1e9; const off = 260;
  for (const s of T) for (const a of T) if (a !== s) for (const b of T) if (b !== s && b !== a) {
    // each gate stands a little past the warm air, so climbing is a choice and not an accident
    const side = (q: Thermal, p: { x: number; z: number }): Gate => { const d = Math.max(1, Math.hypot(q.x - p.x, q.z - p.z)); return { x: q.x + (q.x - p.x) / d * off, z: q.z + (q.z - p.z) / d * off, r: WIDE }; }, g1 = side(a, s), g2 = side(b, a), dx = FIELD.x - b.x, dz = FIELD.z - b.z, g3 = { x: b.x + dx * 0.5, z: b.z + dz * 0.5, r: WIDE }, l = [s, g1, g2, g3, { ...FIELD, r: GOAL }], legs = l.slice(1).map((g, i) => Math.hypot(g.x - l[i].x, g.z - l[i].z)), far = legs.reduce((p, c) => p + c, 0);
    if (legs.some(d => d < 600 || d > 2600) || far < 4200 || far > 6800 || !clear(g1.x, g1.z) || !clear(g2.x, g2.z) || !clear(g3.x, g3.z)) continue; const m = Math.abs(far - 5200) + Math.max(0, high(s.x, s.z, g1.x, g1.z) - L.height(s.x, s.z) - 200) * 9 + Math.max(0, high(g1.x, g1.z, g2.x, g2.z) - Math.min(a.top, b.top) + 500) * 9; if (m >= mark) continue;
    mark = m; let y = L.height(s.x, s.z) + 520; for (let r = 0; r <= 300; r += 100) for (let k = 0; k < 8; k++) y = Math.max(y, L.height(s.x + Math.sin(k * 0.785) * r, s.z + Math.cos(k * 0.785) * r) + 220); y = Math.min(y, s.top - 120); best = { x: s.x, y, z: s.z, h: Math.atan2(g1.x - s.x, g1.z - s.z), gates: [g1, g2, g3, { x: FIELD.x, z: FIELD.z, r: GOAL }], far };
  } return best && mark < 9000 ? best : null;
}
/** how someone is doing: the next gate, and how far it is still to go through all the rest */
export class Racer {
  at = 0; time = 0; out = false; readonly T: Track; constructor(T: Track) { this.T = T; }
  get done() { return this.at >= this.T.gates.length; }
  tick(t: number, x: number, z: number): boolean { const g = this.T.gates[this.at]; if (!g || Math.hypot(g.x - x, g.z - z) > g.r) return false; this.at++; if (this.done) this.time = t; return true; }
  left(x: number, z: number) { let d = 0, px = x, pz = z; for (let i = this.at; i < this.T.gates.length; i++) { const g = this.T.gates[i]; d += Math.max(0, Math.hypot(g.x - px, g.z - pz) - g.r); px = g.x; pz = g.z; } return d; }
}
export type Style = { id: string; bar: number; low: number; fill: number; wide: number };   // bar: how hard they push; low: when they stop to climb; fill: how high they climb; wide: how big they circle
export const RIVALS: Style[] = [{ id: 'arjun', bar: 1, low: 150, fill: 190, wide: 78 }, { id: 'zoya', bar: 0.75, low: 210, fill: 300, wide: 88 }, { id: 'tenzin', bar: 0.5, low: 270, fill: 380, wide: 98 }, { id: 'meera', bar: 0.25, low: 330, fill: 460, wide: 110 }];
export class Rival {
  readonly p: Pilot; readonly r: Racer; readonly s: Style; climb: Thermal | null = null; private L: Land; private air: Air; private think = 0; private goal = 0;
  constructor(s: Style, T: Track, L: Land, air: Air, i: number) { this.s = s; this.L = L; this.air = air; this.r = new Racer(T); this.p = new Pilot(L, air); this.p.easy = true; const a = T.h + Math.PI / 2, k = (i < 2 ? i - 2 : i - 1) * 32; this.p.aloft(T.x + Math.sin(a) * k, T.y + (i % 2) * 14, T.z + Math.cos(a) * k, T.h); }
  /** height to spare on the way there, looking at the hills in between */
  private spare(x: number, z: number) { const p = this.p, d = Math.hypot(x - p.x, z - p.z); let m = 1e9; for (let k = 1; k <= 8; k++) m = Math.min(m, p.y - d * k / 8 / 8.5 - this.L.height(p.x + (x - p.x) * k / 8, p.z + (z - p.z) * k / 8)); return m; }
  step(dt: number, t: number) {
    const p = this.p, r = this.r; if (p.mode !== 'fly') { if (!r.done) r.out = true; return; } if (r.tick(t, p.x, p.z)) this.climb = null;
    if ((this.think -= dt) < 0) { this.think = 0.5; const g = r.T.gates[r.at]; if (this.climb) { if (p.y > this.goal || p.y > this.climb.top - 130 || g && this.spare(g.x, g.z) > this.s.fill) this.climb = null; } else if (g && (p.agl < this.s.low || this.spare(g.x, g.z) < 60)) { let b: Thermal | null = null, m = 1e9; for (const q of this.air.thermals) { if (q.top - 200 < p.y || this.spare(q.x, q.z) < 25) continue; const d = Math.hypot(q.x - p.x, q.z - p.z) + 0.6 * Math.hypot(q.x - g.x, q.z - g.z); if (d < m) { m = d; b = q; } } if (b) { this.climb = b; this.goal = Math.max(p.y + 120, this.L.height(p.x, p.z) + this.s.low + this.s.fill * 1.6); } } }
    const q = this.climb, g = r.T.gates[Math.min(r.at, r.T.gates.length - 1)]; let want: number, go = 0;
    if (q) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz); want = d > this.s.wide * 2.2 ? a + Math.PI : a + Math.PI / 2 + Math.max(-0.9, Math.min(0.9, (d - this.s.wide) / 50)); }   // everyone circles the same way
    else { want = Math.atan2(g.x - p.x, g.z - p.z); go = r.done ? 0 : p.agl > 120 && this.spare(g.x, g.z) > 90 ? this.s.bar : 0; if (r.done) want = p.heading + 0.4; }
    const i: Input = { steer: Math.max(-1, Math.min(1, -turn(p.heading, want) * 1.7)), go, brake: 0 }; p.step(dt, i);
  }
}
/** 1 is first. Those who are home count by time, the rest by how far they still have to go */
export function place(me: { r: Racer; x: number; z: number }, all: { r: Racer; x: number; z: number }[]): number { const v = (q: typeof me) => q.r.done ? q.r.time - 1e6 : q.r.left(q.x, q.z), m = v(me); return 1 + all.filter(q => v(q) < m).length; }
export const starsFor = (pos: number) => pos === 1 ? 3 : pos <= 3 ? 2 : 1;
