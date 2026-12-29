// Everything you ride on the ground, from a skateboard to a hoverbike, and the traffic on the roads. No drawing, so tests can use it.
import { FOREST, makeRng, type Land } from '../core/land.ts';
import type { Line, Roads } from '../core/roads.ts';
import type { Blocks } from './blocks.ts';
import type { Input, Solid } from './flight.ts';
import type { Waters } from './water.ts';
export type RideId = 'bike' | 'auto' | 'jeep' | 'boat' | 'board' | 'cycle' | 'scoot' | 'car' | 'hover';
/** the order on the quick switcher. A boat comes last, and only near water */
export const WHEELS = ['board', 'cycle', 'scoot', 'bike', 'auto', 'jeep', 'car', 'hover'] as const;
/** how high a hop is (m/s up), and how much of a slope you feel: small wheels roll away downhill */
const HOP: Partial<Record<string, number>> = { board: 5.8, cycle: 4.4, scoot: 3.8, hover: 6.4 }, ROLL: Partial<Record<string, number>> = { board: 0.85, cycle: 0.72, scoot: 0.5 };
export const hops = (k: string) => k in HOP;
export type Trick = { flips: number; turn: number };
/** top: m/s on a road; rough: how much of that is left off the road; long, wide: half its size */
export const RIDES: Record<RideId, { top: number; push: number; turn: number; rough: number; long: number; wide: number; seat: number }> = {
  bike: { top: 56, push: 30, turn: 1.75, rough: 0.74, long: 1, wide: 0.4, seat: 0.0 }, auto: { top: 32, push: 16, turn: 1.7, rough: 0.7, long: 1.3, wide: 0.65, seat: 0 }, jeep: { top: 48, push: 22, turn: 1.4, rough: 0.88, long: 1.9, wide: 0.9, seat: 0 },
  board: { top: 19, push: 9, turn: 2.3, rough: 0.36, long: 0.42, wide: 0.2, seat: 0 }, cycle: { top: 21, push: 9, turn: 2.1, rough: 0.8, long: 0.85, wide: 0.3, seat: 0 }, scoot: { top: 25, push: 15, turn: 2.1, rough: 0.55, long: 0.6, wide: 0.25, seat: 0 },
  car: { top: 74, push: 42, turn: 1.5, rough: 0.45, long: 2.1, wide: 0.95, seat: 0 }, hover: { top: 46, push: 26, turn: 1.95, rough: 1, long: 1.15, wide: 0.45, seat: 0 },
  boat: { top: 15, push: 9, turn: 1.25, rough: 1, long: 2.2, wide: 0.8, seat: 0 },
};
/** animals carry you at their own pace, and keep to the same rules as the vehicles */
export type BeastId = 'camel' | 'yak';
const SPEC: Record<RideId | BeastId, (typeof RIDES)[RideId]> = { ...RIDES, camel: { top: 9, push: 3.2, turn: 0.95, rough: 1, long: 1.1, wide: 0.5, seat: 0 }, yak: { top: 6.5, push: 2.6, turn: 0.9, rough: 1, long: 1.1, wide: 0.5, seat: 0 } };
export const EDGE = 7700, HOLY = 90;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export type Ground = { L: Land; blocks: Blocks | null; solids: Solid[]; roads: Roads; traffic: Traffic | null; water?: Waters };

export class Ride<K extends RideId | BeastId = RideId> {
  x: number; y: number; z: number; h: number; v = 0; vy = 0; steer = 0; pitch = 0; roll = 0; air = 0; kind: K; roll2 = 0; private w: Ground; private hit = 0;
  onBump: (hard: number) => void = () => { }; onHoly: () => void = () => { };
  /** a skateboard in the air: how far round the flip is (0 none), and how far you have turned */
  flip = 0; flips = 0; spin = 0; onTrick: (t: Trick) => void = () => { }; onHop: () => void = () => { }; private tapped = false; pushing = false;
  /** is there room for it where it stands? */
  get fits() { return !this.bad(this.x, this.z); }
  constructor(w: Ground, kind: K, x: number, z: number, h: number) { this.w = w; this.kind = kind; this.x = x; this.z = z; this.h = h; this.y = w.L.height(x, z); this.lean(1); }
  /** water off the road, walls, houses, cliffs and the edge of the map all stop you */
  private bad(x: number, z: number, ends = true) {
    if (this.kind === 'boat') return this.dry(x, z, ends);
    const { L, blocks: B, roads, solids } = this.w, R = SPEC[this.kind], fx = Math.sin(this.h), fz = Math.cos(this.h), edge = L.site ? EDGE : 11000;
    for (const k of ends ? [-1, 0, 1] : [0]) { const a = x + fx * R.long * k, b = z + fz * R.long * k; if (Math.abs(a) > edge || Math.abs(b) > edge) return true; if (L.wet(a, b) && roads.away(a, b) > 5 && !((B?.floor(a, b, this.y) ?? -1e9) > L.height(a, b) + 0.05)) { if (this.kind !== 'hover') return true; if (this.w.water?.at(a, b) === 'sacred') { this.sacred = true; return true; } } if (B?.wall(a, b, this.y)) return true; for (const s of solids) if (this.y < s.top && Math.hypot(a - s.x, b - s.z) < s.r + 0.5) return true; }
    return false;
  }
  /** a boat needs open water under it, and keeps out of sacred lakes and waterfalls */
  private dry(x: number, z: number, ends: boolean) {
    const { L, blocks: B, water: W } = this.w, R = SPEC.boat, fx = Math.sin(this.h), fz = Math.cos(this.h), y = L.height(x, z);
    for (const k of ends ? [-1, 0, 1] : [0]) { const a = x + fx * R.long * k, b = z + fz * R.long * k; if (Math.abs(a) > EDGE || Math.abs(b) > EDGE || !L.wet(a, b) || Math.abs(L.height(a, b) - y) > R.long * 0.3 || B?.wall(a, b, y)) return true; if (!k && W?.at(a, b) === 'sacred') { this.sacred = true; return true; } } return false;
  }
  private sacred = false;
  private swing = 0; private freed = 0;
  private holy(x: number, z: number) { if (this.kind === 'boat') return false; const S = this.w.L.site; if (!S) return false; for (const p of S.places) if (p.holy && Math.hypot(p.x - x, p.z - z) < HOLY) return this.w.roads.away(x, z) > 6; return false; }
  /** on a bridge or a paved floor, above the ground */
  private get deck() { return this.kind !== 'boat' && this.air <= 0 && this.y > this.w.L.height(this.x, this.z) + 0.1 && (this.w.blocks?.floor(this.x, this.z, this.y) ?? -1e9) > this.y - 0.3; }
  private lean(k: number) { const { L } = this.w, R = SPEC[this.kind], fx = Math.sin(this.h), fz = Math.cos(this.h), deck = this.deck, B = this.w.blocks, a = deck ? Math.max(2, R.long) : R.long, b = Math.max(0.5, R.wide), H = (x: number, z: number) => { const g = L.height(x, z), f = deck ? B!.floor(x, z, this.y) : -1e9; return f > g ? f : deck ? this.y : g; }, up = (H(this.x + fx * a, this.z + fz * a) - H(this.x - fx * a, this.z - fz * a)) / (2 * a), side = (H(this.x - fz * b, this.z + fx * b) - H(this.x + fz * b, this.z - fx * b)) / (2 * b); this.pitch += (Math.atan(up) - this.pitch) * k; this.roll += (Math.atan(side) - this.roll) * k; }
  step(dt: number, i: Input) {
    const { L, roads } = this.w, R = SPEC[this.kind], ground = this.air <= 0, tap = !!i.jump && !this.tapped, roll = ROLL[this.kind], onRoad = roads.away(this.x, this.z) < 5 || this.deck, wood = !onRoad && R.seat > 0 && L.mask(FOREST, this.x, this.z) > 0.55, top = R.top * (onRoad ? 1 : wood ? 0.3 : R.rough);
    this.steer += (i.steer - this.steer) * (1 - Math.exp(-dt * 8)); this.hit = Math.max(0, this.hit - dt);
    this.tapped = !!i.jump; this.pushing = i.go > 0.05 && !i.brake; const up = HOP[this.kind]; if (tap && up) { if (ground) { if (!this.nearHoly()) { this.vy = up + Math.max(0, this.vy) * 0.5; this.air = 1e-6; this.onHop(); } } else if (this.kind === 'board' && !this.flip && this.air > 0.06) this.flip = 1e-6; }
    if (!ground && this.kind === 'board') { if (this.flip) { this.flip += dt / 0.42; if (this.flip >= 1) { this.flip = 0; this.flips++; } } if (Math.abs(i.steer) > 0.3) this.spin -= i.steer * 7.4 * dt; }
    if (ground) {
      if (i.brake > 0) this.v = this.v > 0.3 ? Math.max(0, this.v - 30 * i.brake * dt) : Math.max(-4.5, this.v - 5 * i.brake * dt);
      else if (i.go > 0) this.v += (this.v < 0 ? 14 : R.push * Math.max(0, 1 - this.v / top)) * i.go * dt;
      if (!(i.go > 0)) this.v -= clamp(this.v, -1, 1) * (roll ? 0.35 : 2.2) * dt; if (this.v > top) this.v += (top - this.v) * Math.min(1, dt * (roll && onRoad ? 0.35 : 1.6));
      if (this.kind === 'boat') this.v *= Math.exp(-dt * 0.25); else if (Math.abs(this.v) > 0.6 || i.go) this.v -= 9.8 * Math.sin(this.pitch) * (roll ?? 0.42) * dt; else if (!i.brake) this.v *= Math.exp(-dt * 6);
      this.h -= this.steer * R.turn * clamp(this.v / 6, -1, 1) * (1 - 0.5 * clamp(this.v / R.top, 0, 1)) * dt;
    }
    const fx = Math.sin(this.h), fz = Math.cos(this.h), d = this.v * dt, ok = (x: number, z: number) => !this.bad(x, z) && !(this.holy(x, z) && !this.holy(this.x, this.z)) && L.height(x, z) - L.height(this.x, this.z) < Math.max(0.02, Math.hypot(x - this.x, z - this.z)) * 1.1; let nx = this.x + fx * d, nz = this.z + fz * d;
    const stuck = this.bad(this.x, this.z), free = (x: number, z: number) => stuck ? !this.bad(x, z, false) : ok(x, z);   // a nose in a wall can still back out
    if (Math.abs(d) > 1e-7 && !free(nx, nz)) {
      if (this.sacred || this.holy(nx, nz) && !this.holy(this.x, this.z)) this.onHoly(); this.sacred = false; const fast = Math.abs(this.v);
      if (Math.abs(fx) > 0.4 && free(nx, this.z)) { nz = this.z; this.v *= Math.exp(-dt * 5); } else if (Math.abs(fz) > 0.4 && free(this.x, nz)) { nx = this.x; this.v *= Math.exp(-dt * 5); } else { nx = this.x; nz = this.z; this.v *= -0.22; }
      if (this.kind === 'boat') {   // the bow swings to the side with more open water, so pushing on never holds you at a jetty
        const room = (q: number) => { let d = 0; for (const o of [0.5, 1, 1.6]) for (let k = 3; k < 16 && !this.bad(this.x + Math.sin(this.h + o * q) * k, this.z + Math.cos(this.h + o * q) * k, false); k += 3) d++; return d; }, l = room(1), r = room(-1), side = l >= r ? 1 : -1; this.swing ||= side; this.h += this.swing * dt * 1.6; this.freed = 0;
      }
      if (this.kind === 'boat') for (const o of [3.14, 2.2, -2.2, 1.4, -1.4]) { const X = this.x + Math.sin(this.h + o) * 3, Z = this.z + Math.cos(this.h + o) * 3; if (!L.wet(X, Z) || this.bad(X, Z, false)) continue; nx = this.x + Math.sin(this.h + o) * dt * 2.5; nz = this.z + Math.cos(this.h + o) * dt * 2.5; if (this.bad(nx, nz, false)) { nx = this.x; nz = this.z; continue; } break; }   // it floats off the bank by itself
      if (!this.hit) { this.hit = 0.5; this.onBump(this.kind === 'boat' ? Math.min(2, fast) : fast); }
    }
    else if (this.swing && (this.freed += dt) > 1) this.swing = 0;
    this.x = nx; this.z = nz; const boat = this.kind === 'boat', g = Math.max(L.height(nx, nz), boat ? -1e9 : this.w.blocks?.floor(nx, nz, this.y) ?? -1e9), was = this.y;
    if (this.air > 0 || g < this.y - Math.max(0.12, Math.abs(d) * 0.9)) { this.air += dt; this.vy -= 13 * dt; this.y += this.vy * dt; if (this.y <= g) { if (this.vy < -7) this.onBump(-this.vy * 0.6); this.y = g; this.vy = 0; this.air = 0; this.touchdown(); } }   // off a crest, and down again
    else { this.y = g; this.vy = clamp((g - was) / dt, -12, 9); }
    this.lean(1 - Math.exp(-dt * (this.air > 0 ? 1 : 12))); this.roll2 += d;
    const px = this.x, pz = this.z; if (!boat && this.w.traffic?.push(this)) { if (this.bad(this.x, this.z) || this.holy(this.x, this.z)) { this.x = px; this.z = pz; } this.y = Math.max(L.height(this.x, this.z), this.y); if (!this.hit) { this.hit = 0.6; this.onBump(Math.abs(this.v) + 3); } this.v *= -0.25; }
  }
  private nearHoly() { return !!this.w.L.site?.places.some(p => p.holy && Math.hypot(p.x - this.x, p.z - this.z) < HOLY); }
  /** back on the wheels: a half-done flip or turn costs you speed, a clean one is a trick */
  private touchdown() {
    if (this.kind !== 'board') return; const n = Math.round(this.spin / Math.PI), bad = this.flip > 0 && this.flip < 0.82 || Math.abs(this.spin - n * Math.PI) > 1.05, flips = this.flips + (this.flip >= 0.82 ? 1 : 0), turn = Math.abs(n) * 180; this.flip = this.flips = this.spin = 0;
    if (bad) { this.v *= 0.35; this.onBump(3); } else if (flips || turn) this.onTrick({ flips, turn });
  }
}

export type Car = { kind: string; long: number; wide: number; tall: number; tint: number; way: 1 | -1; s: number; v: number; top: number; hold: number; on: boolean; x: number; y: number; z: number; h: number; pitch: number; size: number; line: Line; id: number; led?: true };
const CARS: [string, number, number, number, number, number][] = [['auto', 8, 1.35, 0.7, 1.8, 0xffffff], ['taxi', 12, 2.1, 0.85, 1.6, 0xf6b51e], ['bus', 11, 4.6, 1.25, 3, 0xd8372a], ['auto', 9, 1.35, 0.7, 1.8, 0xffffff], ['jeeptop', 12, 1.9, 0.9, 1.9, 0xefefe8], ['truck', 10, 3.6, 1.2, 3, 0xf39a26], ['taxi', 13, 2.1, 0.85, 1.6, 0xeceae2], ['bus', 10, 4.6, 1.25, 3, 0x2a6fae], ['taxi', 12, 2.1, 0.85, 1.6, 0x9c2430]];
/** autos, taxis, buses and lorries. They keep left, queue behind each other and stop for you */
export class Traffic {
  readonly cars: Car[] = []; private on = new Map<Line, { l: Car[]; x0: number; x1: number; z0: number; z1: number }>(); private L: Land; private roads: Roads; readonly show = 520; quiet: Line | null = null;   // a story's road: only its own car drives there
  constructor(L: Land, roads: Roads) {
    this.L = L; this.roads = roads; const side = new Set(L.site?.town ? L.site.roads.slice(L.site.town.streets) : []), R = makeRng(77);   // side streets are quieter
    let id = 0;
    for (const line of roads.lines) { if (line.len < 200) continue; const lane = side.has(line.p), n = Math.min(40, Math.floor(line.len / (lane ? 260 : 120))); for (let k = 0; k < n; k++) { const c = CARS[Math.floor(R() * CARS.length)], top = c[1] * 1.45 * (0.85 + R() * 0.3); this.cars.push({ kind: c[0], long: c[2], wide: c[3], tall: c[4], tint: c[5], way: k % 2 ? 1 : -1, s: (k + R() * 0.6) / n * line.len, v: top, top, hold: 0, on: false, x: 0, y: 0, z: 0, h: 0, pitch: 0, size: 1, line, id: id++ }); } }
    for (const c of this.cars) this.row(c.line).push(c);
  }
  private row(line: Line) { let w = this.on.get(line); if (!w) { const xs = line.p.map(p => p[0]), zs = line.p.map(p => p[1]); this.on.set(line, w = { l: [], x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }); } return w.l; }
  /** a story's own car comes and goes */
  join(c: Car) { this.cars.push(c); this.row(c.line).push(c); }
  leave(c: Car) { for (const l of [this.cars, this.row(c.line)]) { const i = l.indexOf(c); if (i >= 0) l.splice(i, 1); } }
  update(me: { x: number; y: number; z: number }, dt: number) {
    for (const [line, w] of this.on) { const far = Math.max(w.x0 - me.x, me.x - w.x1, w.z0 - me.z, me.z - w.z1) > this.show; for (const c of w.l) {   // a street far away waits until you come
      if (this.quiet === line && !c.led || far && !c.led) { c.on = false; continue; }
      const [rx, rz, dx, dz] = this.roads.at(c.line, c.s), ux = dx * c.way, uz = dz * c.way, x = rx + uz * 1.75, z = rz - ux * 1.75, gx = me.x - x, gz = me.z - z, along = gx * ux + gz * uz, off = Math.abs(gx * uz - gz * ux); c.on = false;   // left of the way it goes
      const near = gx * gx + gz * gz < this.show * this.show; let want = c.hold > 0 ? 0 : c.top; c.hold = Math.max(0, c.hold - dt);
      if (near) { if (along > 0 && along < 13 + c.long && off < c.wide + 1.7 && Math.abs(me.y - this.L.height(x, z)) < 4) want = 0; for (const o of w.l) if (o !== c && o.way === c.way) { const gap = (o.s - c.s) * c.way - o.long - c.long; if (gap > -2 && gap < 18) want = Math.min(want, gap < 5 ? 0 : o.v); } }
      if (!c.led) { c.v = Math.max(0, c.v + clamp(want - c.v, -24 * dt, 4.5 * dt)); c.s += c.v * c.way * dt; if (c.s > c.line.len) c.s -= c.line.len; else if (c.s < 0) c.s += c.line.len; }
      if (!near) continue; c.size = Math.min(1, Math.min(c.s, c.line.len - c.s) / 10); if (c.size < 0.05) continue;   // it grows out of the end of the road
      const q = c.long * 0.7, f = this.L.height(x + ux * q, z + uz * q), b = this.L.height(x - ux * q, z - uz * q); c.on = true; c.x = x; c.z = z; c.y = (f + b) / 2; c.h = Math.atan2(ux, uz); c.pitch = Math.atan2(f - b, 2 * q);
    } }
  }
  /** keeps you out of the cars. True when you ran into one */
  push(m: { x: number; y: number; z: number }, r = 0.5): boolean {
    let did = false; for (const c of this.cars) {
      if (!c.on || Math.abs(c.x - m.x) > 9 || Math.abs(c.z - m.z) > 9 || m.y > c.y + c.tall || m.y < c.y - 3) continue; const s = Math.sin(c.h), k = Math.cos(c.h), dx = m.x - c.x, dz = m.z - c.z, v = dx * s + dz * k, u = dx * k - dz * s, a = c.wide + r - Math.abs(u), b = c.long + r - Math.abs(v); if (a <= 0 || b <= 0) continue;
      const U = a < b ? Math.sign(u || 1) * (a + 0.02) : 0, V = a < b ? 0 : Math.sign(v || 1) * (b + 0.02); m.x += U * k + V * s; m.z += -U * s + V * k; c.v = 0; c.hold = 1.5; did = true;
    } return did;
  }
}
