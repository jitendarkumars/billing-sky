// A tandem flight: someone sits in front of you, with wishes of their own. Fly so that they enjoy it. No drawing here.
import { FIELD, LAUNCH, solemn, type Land, type Sight } from '../core/land.ts';
export type Wish = 'calm' | 'sight' | 'far' | 'climb' | 'swing' | 'soft';
export type GuestId = 'kamla' | 'kabir' | 'ananya' | 'farhan';
export const GUESTS: { id: GuestId; wants: Wish[]; coat: number; brave: number }[] = [{ id: 'kamla', wants: ['calm', 'sight', 'soft'], coat: 0xa8326a, brave: 0.38 }, { id: 'farhan', wants: ['calm', 'climb', 'soft'], coat: 0x2f7fc1, brave: 0.3 }, { id: 'ananya', wants: ['sight', 'climb', 'soft'], coat: 0xd98a1f, brave: 0.48 }, { id: 'kabir', wants: ['climb', 'swing', 'soft'], coat: 0x3b8f4c, brave: 0.7 }];
export const CALM = 15, CLIMB = 60, FAR = 1400, SWINGS = 4, NEAR = 420;
/** something worth seeing on the way down. Places of prayer and remembrance are not used for sightseeing at low height */
export function pickSight(L: Land): Sight | null {
  if (!L.site) return null; const y0 = L.height(LAUNCH.x, LAUNCH.z) + (LAUNCH.tow ? 430 : 0), way = (p: Sight) => Math.hypot(p.x - LAUNCH.x, p.z - LAUNCH.z) + Math.hypot(p.x - FIELD.x, p.z - FIELD.z);
  return L.site.places.filter(p => !solemn(p) && Math.hypot(p.x - LAUNCH.x, p.z - LAUNCH.z) > 500 && way(p) < Math.max(900, (y0 - Math.max(L.height(p.x, p.z), L.height(FIELD.x, FIELD.z)) - 60) * 6.5)).sort((a, b) => way(a) - way(b))[0] ?? null;
}
export type Me = { mode: string; x: number; y: number; z: number; vy: number; bank: number; agl: number; tow: boolean; /** height you pulled up for, which is not the air's gift */ helped?: number };
export class Tandem {
  readonly id: GuestId; readonly wants: Wish[]; readonly sight: Sight | null; at = 0; ease = 80; got = 0; private hold = 0; private low = 1e9; private from: [number, number] | null = null; private side = 0; swings = 0; private grump = 0; onWish: (w: Wish, i: number) => void = () => { }; onWorry: () => void = () => { };
  private brave: number;
  constructor(id: GuestId, sight: Sight | null) { const g = GUESTS.find(q => q.id === id)!; this.id = id; this.sight = sight; this.brave = g.brave; this.wants = g.wants.map(w => w === 'sight' && !sight ? 'far' : w); }
  get wish(): Wish { return this.wants[this.at]; }
  /** how much of the wish is done, 0 to 1 */
  part(p: Me): number { const c = (v: number) => Math.max(0, Math.min(1, v)); return this.wish === 'calm' ? c(this.hold / CALM) : this.wish === 'climb' ? c((p.y - (p.helped ?? 0) - this.low) / CLIMB) : this.wish === 'swing' ? this.swings / SWINGS : this.wish === 'far' ? c(this.from ? Math.hypot(p.x - this.from[0], p.z - this.from[1]) / FAR : 0) : 0; }
  private next() { const w = this.wish; this.got++; this.at++; this.hold = 0; this.low = 1e9; this.from = null; this.side = this.swings = 0; this.ease = Math.min(100, this.ease + 12); this.onWish(w, this.at); }
  tick(dt: number, p: Me) {
    if (p.mode !== 'fly') return; const b = Math.abs(p.bank), swing = this.wish === 'swing' ? 0.25 : 0, over = Math.max(0, b - this.brave - swing), drop = Math.max(0, -p.vy - 4.5); this.grump = Math.max(0, this.grump - dt);
    if (over || drop) { this.ease = Math.max(0, this.ease - dt * (over * 38 + drop * 4)); if (this.ease < 50 && !this.grump) { this.grump = 9; this.onWorry(); } } else this.ease = Math.min(100, this.ease + dt * 2.5);
    const w = this.wish; if (w === 'calm') { this.hold = b < 0.24 && drop === 0 ? this.hold + dt : Math.max(0, this.hold - dt); if (this.hold >= CALM) this.next(); }
    else if (w === 'climb') { const y = p.y - (p.helped ?? 0); this.low = Math.min(this.low, y); if (y - this.low >= CLIMB) this.next(); }
    else if (w === 'far') { this.from ??= [p.x, p.z]; if (Math.hypot(p.x - this.from[0], p.z - this.from[1]) >= FAR) this.next(); }
    else if (w === 'sight') { if (this.sight && Math.hypot(p.x - this.sight.x, p.z - this.sight.z) < NEAR) this.next(); }
    else if (w === 'swing' && b > 0.38 && p.agl > 60) { const s = Math.sign(p.bank); if (s !== this.side) { this.side = s; if (++this.swings >= SWINGS) this.next(); } }
  }
  /** the end: one star for bringing them down, one for their wishes, one for a soft landing and a happy guest */
  end(soft: boolean): { stars: number; wishes: number; of: number; soft: boolean; happy: boolean } { const of = this.wants.length, wishes = this.got + (soft ? 1 : 0), happy = this.ease >= 55; return { stars: 1 + (this.got >= of - 1 ? 1 : 0) + (soft && happy ? 1 : 0), wishes, of, soft, happy }; }
}
