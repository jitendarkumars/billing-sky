// Watching wild animals from a raised hide. You never walk up to them: you listen, look through binoculars, hold still, and write them down.
import { FIELD, makeRng, PEOPLE, solemn, type Land } from '../core/land.ts';
import { Scope, seen, type Vec3 } from './scope.ts';
export type WildId = 'chital' | 'tiger' | 'eleph' | 'rhino' | 'swamp' | 'khur' | 'kiang' | 'bharal' | 'snow';
/** n: how many together; tall: metres to the middle of the body; far: how far from the hide they keep */
export const WILD: Record<WildId, { n: number; tall: number; far: [number, number] }> = { chital: { n: 4, tall: 0.8, far: [60, 130] }, tiger: { n: 1, tall: 0.7, far: [80, 150] }, eleph: { n: 3, tall: 1.7, far: [110, 210] }, rhino: { n: 2, tall: 1.1, far: [90, 180] }, swamp: { n: 4, tall: 1, far: [70, 150] }, khur: { n: 4, tall: 0.95, far: [90, 200] }, kiang: { n: 4, tall: 1.05, far: [90, 200] }, bharal: { n: 5, tall: 0.65, far: [70, 150] }, snow: { n: 1, tall: 0.6, far: [90, 170] } };
export const IDS = Object.keys(WILD) as WildId[];
/** only where each really lives */
export const PARKS: Record<string, WildId[]> = { 'jim-corbett': ['chital', 'eleph', 'tiger'], 'ranthambore-fort': ['chital', 'tiger'], sundarbans: ['chital', 'tiger'], kaziranga: ['swamp', 'eleph', 'rhino'], 'rann-of-kutch': ['khur'], 'tso-moriri': ['kiang'], 'pangong-tso': ['kiang'], 'spiti-valley': ['bharal', 'snow'], kaza: ['bharal', 'snow'] };
export const EYE = 6.5, HOLD = 2.2;
export type Beast = { x: number; y: number; z: number; h: number; walk: number };
export type Group = { id: WildId; x: number; y: number; z: number; l: Beast[]; done: boolean };
type Free = (x: number, z: number) => boolean;
/** a hide with a clear view of open ground, away from houses and places of worship */
export function layWatch(L: Land, ids: WildId[], free: Free, seed: number): { eye: Vec3; groups: Group[] } | null {
  const rnd = makeRng(seed), quiet = (L.site?.places ?? []).filter(solemn), far = (x: number, z: number, d: number) => quiet.every(q => Math.hypot(q.x - x, q.z - z) > d), hgt = (x: number, z: number) => L.height(x, z);
  const ok = (x: number, z: number) => free(x, z) && !L.wet(x, z) && L.mask(PEOPLE, x, z) < 0.35 && Math.hypot(...L.slope(x, z, 6)) < 0.55;
  for (let t = 0; t < 420; t++) {
    const a0 = rnd() * 6.283, r0 = FIELD.r + 60 + rnd() * (500 + t * 6), x = FIELD.x + Math.sin(a0) * r0, z = FIELD.z + Math.cos(a0) * r0; if (Math.max(Math.abs(x), Math.abs(z)) > 6000 || !ok(x, z) || !far(x, z, 320)) continue;
    const eye: Vec3 = [x, hgt(x, z) + EYE, z], groups: Group[] = [], from = rnd() * 6.283;
    for (let i = 0; i < ids.length; i++) {
      const W = WILD[ids[i]]; let g: Group | null = null; for (let k = 0; k < 40 && !g; k++) {
        const a = from + (i + 0.2 + rnd() * 0.6) * 6.283 / Math.max(3, ids.length), r = W.far[0] + rnd() * (W.far[1] - W.far[0]), cx = x + Math.sin(a) * r, cz = z + Math.cos(a) * r, l: Beast[] = []; if (!far(cx, cz, 220)) continue;
        for (let q = 0; q < 24 && l.length < W.n; q++) { const s = l.length ? 3 + W.tall * 2.2 : 0, b = rnd() * 6.283, X = cx + Math.sin(b) * s * (1 + l.length * 0.45), Z = cz + Math.cos(b) * s * (1 + l.length * 0.45), Y = hgt(X, Z); if (!ok(X, Z) || l.some(o => Math.hypot(o.x - X, o.z - Z) < 1.8 + W.tall * 1.7) || !seen(hgt, eye, [X, Y + W.tall, Z], 0.25)) continue; l.push({ x: X, y: Y, z: Z, h: a + (rnd() < 0.5 ? 1 : -1) * (1.1 + rnd() * 0.8), walk: 0 }); }
        if (l.length === W.n) g = { id: ids[i], x: l.reduce((s, q) => s + q.x, 0) / l.length, y: l.reduce((s, q) => s + q.y, 0) / l.length + W.tall, z: l.reduce((s, q) => s + q.z, 0) / l.length, l, done: false };
      } if (!g) break; groups.push(g);
    } if (groups.length === ids.length) return { eye, groups };
  } return null;
}
export type Clue = { side: 'left' | 'right' | 'back' | 'ahead'; deg: number };
export class Watch {
  readonly eye: Vec3; readonly groups: Group[]; readonly S: Scope; held = 0; time = 0; quiet = 0; aim: Group | null = null; onSeen: (g: Group) => void = () => { };
  constructor(w: { eye: Vec3; groups: Group[] }) { this.eye = w.eye; this.groups = w.groups; const g = w.groups[0]; this.S = new Scope(Math.atan2(g.x - w.eye[0], g.z - w.eye[2]) + 1.5, -0.05); }
  get left() { return this.groups.filter(g => !g.done); }
  get done() { return !this.left.length; }
  /** the nearest animal of a group to the middle of the view, in degrees */
  off(g: Group) { const t = WILD[g.id].tall; return Math.min(...g.l.map(b => this.S.off(this.eye, [b.x, b.y + t, b.z]))); }
  get next(): Group | null { return this.left.sort((a, b) => Math.abs(this.S.side(this.eye, [a.x, a.y, a.z])) - Math.abs(this.S.side(this.eye, [b.x, b.y, b.z])))[0] ?? null; }
  get clue(): Clue | null { const g = this.next; if (!g) return null; const d = this.S.side(this.eye, [g.x, g.y, g.z]), m = Math.abs(d); return { side: m < this.S.lens * 0.5 ? 'ahead' : m > 125 ? 'back' : d > 0 ? 'right' : 'left', deg: m }; }
  /** close enough to tell what it is: the animal must fill a fair part of the view */
  big(g: Group) { return WILD[g.id].tall * 2 / Math.hypot(g.x - this.eye[0], g.z - this.eye[2]) * 57.3 / this.S.lens > 0.045; }
  tick(dt: number, i: { steer: number; go: number; brake: number }) {
    this.time += dt; const near = this.left.map(g => ({ g, d: this.off(g) })).sort((a, b) => a.d - b.d)[0], on = near && near.d < this.S.lens * 0.13 ? near.g : null; this.S.move(dt, i, !!near && near.d < this.S.lens * 0.3); if (on !== this.aim) { this.aim = on; this.held = 0; }
    if (on && this.big(on)) { this.held += dt; if (this.held >= HOLD) { on.done = true; this.aim = null; this.held = 0; this.quiet = 0; this.onSeen(on); } } else this.held = Math.max(0, this.held - dt * 2);
  }
}
