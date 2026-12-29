// Birds you can fly with. They do what real soaring birds do: circle up in rising air, then glide to the next patch of it.
// Stay beside them quietly and they come to trust you; chase or crowd them and they leave. No drawing here, so tests can use it.
import { LAUNCH, makeRng, type Land } from '../core/land.ts';
import type { Air, Thermal } from './air.ts';
import { climate, type Climate, type Kind, type Season, type Spot } from './weather.ts';

export type BirdId = 'griffon' | 'blackkite' | 'brahminy' | 'seaeagle' | 'goose' | 'crane' | 'falcon' | 'flamingo';
/** n: how many; vee: they glide in a V; span: metres from tip to tip; beat: wing beats a second; soar: they use rising air */
export type Species = { id: BirdId; n: number; vee: boolean; span: number; beat: number; soar: boolean; best: string; when: Season[]; at: (s: Spot, c: Climate) => boolean };
const COAST = ['goa-beaches', 'gokarna', 'varkala-cliff', 'kanyakumari', 'marina-beach', 'mahabalipuram', 'puducherry', 'rameshwaram', 'kerala-backwaters', 'puri', 'konark-sun-temple', 'gateway-of-india', 'dumas-beach', 'chilika', 'somnath', 'nageshwar', 'thumba', 'sriharikota', 'kulasekarapattinam', 'esselworld', 'atal-setu'], ISLES = ['andaman-islands', 'sundarbans'], SALT = ['rann-of-kutch', 'dholavira-citadel', 'chilika'];
const ALL: Season[] = ['winter', 'summer', 'rains', 'autumn'], resident = (s: Spot, c: Climate): BirdId => ISLES.includes(s.id) ? 'seaeagle' : COAST.includes(s.id) ? 'brahminy' : c === 'hills' || c === 'cold' ? 'griffon' : 'blackkite';
const is = (id: BirdId) => (s: Spot, c: Climate) => resident(s, c) === id;
export const BIRDS: Species[] = [
  { id: 'griffon', n: 7, vee: false, span: 2.9, beat: 0, soar: true, best: 'bir', when: ALL, at: is('griffon') },
  { id: 'blackkite', n: 9, vee: false, span: 1.6, beat: 0, soar: true, best: 'red-fort', when: ALL, at: is('blackkite') },
  { id: 'brahminy', n: 5, vee: false, span: 1.4, beat: 0, soar: true, best: 'goa-beaches', when: ALL, at: is('brahminy') },
  { id: 'seaeagle', n: 3, vee: false, span: 2.1, beat: 0, soar: true, best: 'andaman-islands', when: ALL, at: is('seaeagle') },
  { id: 'crane', n: 17, vee: true, span: 1.7, beat: 0.9, soar: true, best: 'jaisalmer-fort', when: ['autumn', 'winter'], at: (_, c) => c === 'desert' },
  { id: 'goose', n: 15, vee: true, span: 1.6, beat: 2.6, soar: false, best: 'bir', when: ['winter'], at: (s, c) => s.id === 'bir' || s.id === 'chilika' || s.id === 'kaziranga' || c === 'plains' },
  { id: 'falcon', n: 26, vee: false, span: 0.75, beat: 2.2, soar: true, best: 'loktak-lake', when: ['autumn'], at: (_, c) => c === 'northeast' },
  { id: 'flamingo', n: 16, vee: true, span: 1.6, beat: 2.4, soar: false, best: 'rann-of-kutch', when: ['winter', 'autumn'], at: s => SALT.includes(s.id) },
];
/** the birds in the air here today. In rain, snow, a storm or the dark they rest */
export function birdsNow(s: Spot, season: Season, kind: Kind = 'clear', hour = 'day'): Species[] { if (kind === 'rain' || kind === 'snow' || kind === 'storm' || hour === 'night') return []; const c = climate(s); return BIRDS.filter(b => b.when.includes(season) && b.at(s, c)); }

/** metres: closer than CLOSE scares them, and between CLOSE and FAR they get used to you */
export const CLOSE = 9, NEAR = 18, FAR = 85, SEEN = 260, TRUST = 16;
export type Me = { x: number; y: number; z: number; vx: number; vy: number; vz: number; heading: number };
export type Bird = { x: number; y: number; z: number; h: number; vx: number; vy: number; vz: number; bank: number; a: number; r: number; up: number };
export type Feel = 'far' | 'come' | 'good' | 'circle' | 'close' | 'friend';
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class Flock {
  readonly s: Species; birds: Bird[] = []; x = 0; y = 0; z = 0; h = 0; v = 12; phase: 'climb' | 'glide' = 'climb'; trust = 0; shy = 0; near = 1e9; feel: Feel = 'far'; q: Thermal; private L: Land; private air: Air; private been: Thermal[] = []; private t = 0; private low = 0;
  onTrust: () => void = () => { }; onScare: () => void = () => { };
  constructor(s: Species, L: Land, air: Air) {
    this.s = s; this.L = L; this.air = air; this.q = air.thermals[0]; const rnd = makeRng(31 + s.n * 7 + s.id.length); for (let i = 0; i < s.n; i++) this.birds.push({ x: 0, y: 0, z: 0, h: 0, vx: 0, vy: 0, vz: 0, bank: 0, a: rnd() * 6.283, r: 0.26 + rnd() * 0.26, up: (rnd() - 0.5) * 55 }); this.place();
  }
  /** back to where a new flight meets them: soaring birds in the first lift, travellers passing just off the launch */
  place() {
    const g = this.L.height(LAUNCH.x, LAUNCH.z) + (LAUNCH.tow ? 400 : 0), q = this.air.thermals[0]; this.been = [q]; this.q = q; this.trust = this.shy = this.t = this.low = 0; this.near = 1e9; this.feel = 'far';
    if (this.s.vee) { const d = LAUNCH.tow ? 900 : 420; this.phase = 'glide'; this.x = LAUNCH.x + Math.sin(LAUNCH.a) * d; this.z = LAUNCH.z + Math.cos(LAUNCH.a) * d; this.y = Math.max(g + 5, this.L.height(this.x, this.z) + 120); this.h = Math.atan2(q.x - this.x, q.z - this.z); }
    else { this.phase = 'climb'; this.x = q.x; this.z = q.z; this.y = clamp(g + 40, q.base + 220, q.top - 260); this.h = 0; }
    this.birds.forEach((b, i) => { const [x, y, z] = this.slot(b, i); b.x = x; b.y = y; b.z = z; b.h = this.h; b.vx = b.vy = b.vz = 0; });
  }
  /** where bird i wants to be */
  private slot(b: Bird, i: number): [number, number, number] {
    if (this.phase === 'climb' && this.s.soar) { const r = this.q.r * b.r, a = b.a + this.t * 10.5 / r; return [this.x + Math.cos(a) * r, this.y + b.up, this.z + Math.sin(a) * r]; }
    const k = Math.ceil(i / 2), side = i % 2 ? 1 : -1, w = this.s.span, back = this.s.vee ? k * w * 1.5 : (b.r - 0.26) * 190, out = this.s.vee ? side * k * w * 1.35 : Math.cos(b.a) * 34, up = this.s.vee ? Math.sin(this.t * 0.6 + i) * 0.5 : b.up * 0.3, s = Math.sin(this.h), c = Math.cos(this.h);
    return [this.x - s * back - c * out, this.y + up, this.z - c * back + s * out];
  }
  private next(): Thermal { let best = this.q, d = 1e9; for (const q of this.air.thermals) { if (this.been.includes(q)) continue; const e = Math.hypot(q.x - this.x, q.z - this.z); if (e < d) { d = e; best = q; } } if (best === this.q) { this.been = [this.q]; return this.air.thermals.find(q => q !== this.q) ?? this.q; } this.been.push(best); if (this.been.length > 6) this.been.shift(); return best; }
  /** me is null while you are not flying */
  tick(dt: number, me: Me | null) {
    this.t += dt; const { L, s } = this; let best = 1e9; if (me) for (const b of this.birds) best = Math.min(best, Math.hypot(b.x - me.x, b.y - me.y - 3, b.z - me.z)); this.near = best; const by = !!me && best < 170 && !this.shy, floor = L.height(this.x, this.z) + 95; let ox = this.x, oz = this.z;
    if (this.phase === 'climb') {
      const w = this.air.lift(this.q.x, this.y, this.q.z) - 1, up = by ? clamp((me!.y - this.y) * 0.4, -1, Math.max(0.6, w)) : clamp(w, 0, 2.6) * 0.6; this.y += up * dt; this.x += (this.q.x - this.x) * Math.min(1, dt); this.z += (this.q.z - this.z) * Math.min(1, dt); this.low = w < 0.4 ? this.low + dt : 0;
      if (this.y > this.q.top - 170 || this.low > 8 || !s.soar) { this.phase = 'glide'; this.low = 0; this.q = this.next(); this.h = Math.atan2(this.q.x - this.x, this.q.z - this.z); }
    } else {
      const to = Math.atan2(this.q.x - this.x, this.q.z - this.z), d = Math.hypot(this.q.x - this.x, this.q.z - this.z); this.h += clamp(wrap(to - this.h), -0.3 * dt, 0.3 * dt);
      const mine = me ? Math.hypot(me.vx, me.vz) : 12, along = me ? (me.x - this.x) * Math.sin(this.h) + (me.z - this.z) * Math.cos(this.h) : 0, want = this.shy ? 44 : by ? clamp(mine + along * 0.05, 8, 40) : me && best < 900 && along < 0 ? 9.5 : 12.5; this.v += (want - this.v) * Math.min(1, dt * 0.8);
      this.x += Math.sin(this.h) * this.v * dt; this.z += Math.cos(this.h) * this.v * dt; const sink = by ? clamp((me!.y + 1 - this.y) * 0.35, -2.4, 1.6) : s.soar ? -0.8 : clamp((L.height(this.x, this.z) + 330 - this.y) * 0.05, -0.8, 1.2); this.y += sink * dt;
      if (d < this.q.r * 0.45) { if (s.soar && this.air.k > 0.3 && this.y < this.q.top - 260) { this.phase = 'climb'; this.low = 0; } else this.q = this.next(); }
    }
    if (this.y < floor) this.y += Math.min(floor - this.y, 6 * dt); const fx = (this.x - ox) / Math.max(dt, 1e-4), fz = (this.z - oz) / Math.max(dt, 1e-4);
    this.birds.forEach((b, i) => {
      let [x, y, z] = this.slot(b, i), vx = fx, vz = fz, rate = 1.1; if (i === 0 && me && this.trust >= 1 && !this.shy) { const c = Math.cos(me.heading), q = Math.sin(me.heading); x = me.x + c * 11 + q * 5; y = me.y + 2; z = me.z - q * 11 + c * 5; vx = me.vx; vz = me.vz; rate = 2.4; }
      if (me && !(i === 0 && this.trust >= 1)) { const dx = b.x - me.x, dy = b.y - me.y - 3, dz = b.z - me.z, d = Math.hypot(dx, dy, dz) || 1, push = this.shy ? clamp((90 - d) / 90, 0, 1) * 45 : clamp((NEAR - d) / NEAR, 0, 1) * 5; x += dx / d * push; y += Math.abs(dy) / d * push * 0.5; z += dz / d * push; }
      const cap = this.shy ? 46 : i === 0 && this.trust >= 1 ? 90 : 42, wx = vx + (x - b.x) * rate, wz = vz + (z - b.z) * rate, m = Math.hypot(wx, wz), f = m > cap ? cap / m : 1, e = Math.min(1, dt * 2.2); b.vx += (wx * f - b.vx) * e; b.vz += (wz * f - b.vz) * e; b.vy += (clamp((y - b.y) * 0.9, -5, 4) - b.vy) * e; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const g = L.height(b.x, b.z) + 12; if (b.y < g) b.y = g;
      const turn = Math.hypot(b.vx, b.vz) > 1 ? wrap(Math.atan2(b.vx, b.vz) - b.h) : 0, dh = clamp(turn, -1.6 * dt, 1.6 * dt); b.h += dh; b.bank += (clamp(dh / Math.max(dt, 1e-4) * 0.9, -0.7, 0.7) - b.bank) * Math.min(1, dt * 3);
    });
    this.shy = Math.max(0, this.shy - dt); if (!me) { this.feel = 'far'; return; } const was = this.trust;
    if (this.shy) this.feel = 'close'; else if (this.trust >= 1) this.feel = best < 400 ? 'friend' : 'far';
    else if (best < CLOSE) { this.trust = Math.max(0, this.trust - 0.35); this.shy = 6; this.feel = 'close'; this.onScare(); }
    else if (best < FAR) { this.trust = Math.min(1, this.trust + dt / TRUST); this.feel = this.phase === 'climb' && s.soar ? 'circle' : 'good'; }
    else { this.trust = Math.max(0, this.trust - dt / 60); this.feel = best < SEEN ? 'come' : 'far'; }
    if (was < 1 && this.trust >= 1) this.onTrust();
  }
}
