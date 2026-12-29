// Treasure hunts, the rules only: where a box may hide, which way a clue points, how warm you are. No drawing, so tests can use it.
import { isHoly, LAUNCH, makeRng, type Site, QUIET } from '../core/land.ts';
import type { Clue, Hunt } from '../tales/hunts.ts';
import type { Ground } from './story.ts';

/** kinds of sight a compass clue may lead to. Temples, tombs, shrines, prisons and holy bathing steps are not here on purpose */
export const LOOKS = ['lake', 'garden', 'market', 'station', 'palace', 'lighthouse', 'beach', 'bay', 'fort', 'flatfort', 'shorefort', 'gatefort', 'falls', 'tea', 'dam', 'wetland', 'safari', 'dunes', 'pass', 'village', 'harbour', 'haveli', 'observatory', 'stadium', 'lakepalace', 'stepwell', 'filmcity', 'geysers', 'camp', 'seabridge', 'highbridge', 'towers'] as const;
/** places of grief, of prayer or held sacred that share an ordinary kind */
export const fit = (p: { name: string; kind: string; note: string; holy?: 1 }) => !isHoly(p) && (LOOKS as readonly string[]).includes(p.kind) && !QUIET.test(p.name) && !/war memorial|cemetery|shrine|sacred|holy|pilgrim|temple|sufi|martyr/i.test(p.note);
export const REACH = 130, TAKE = 2.4, HOLY = 190;
export type Goal = { x: number; z: number; name: string; box: [number, number]; clue: Clue | null; dir: number; d: number; kind: string; /** the sight is out on the water, and the box on land beside it */ shore: boolean };
const seedOf = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
/** the day in India, as one number */
export const today = (now: Date) => Math.floor((now.getTime() + 19800000) / 86400000);
/** the place everyone hunts at today */
export const placeOf = (day: number, ids: string[]) => ids[seedOf('hunt' + day) % ids.length];
/** eight winds: 0 north, 2 east. The map's north is -z */
export const wind = (dx: number, dz: number) => (Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) + 8) % 8;
/** a spot on open ground near a sight, away from every holy place; null if there is none */
export function hide(G: Ground, S: Site, x: number, z: number, seed: number): [number, number] | null {
  const R = makeRng(seed), a0 = R() * 6.283, ok = (q: [number, number]) => Math.hypot(q[0] - x, q[1] - z) < REACH - 8 && !S.places.some(p => isHoly(p) && Math.hypot(p.x - q[0], p.z - q[1]) < HOLY);
  for (const [need, steep] of [[true, 1.6], [true, 3], [false, 4]] as const) for (let k = 0; k < 60; k++) { const r = 24 + R() * 92, a = a0 + k * 2.4, q: [number, number] = [x + Math.sin(a) * r, z + Math.cos(a) * r]; if (!ok(q) || !G.free(q[0], q[1], 1.2) || G.L.mask(2, q[0], q[1]) > 0.3 /* never lost in the tea bushes */ || G.steep(q[0], q[1]) > steep || G.roads.away(q[0], q[1]) < 6 || need && !G.out(q[0], q[1])) continue; return q; }
  return null;
}
/** where to look: the sight itself, or for a lake or marsh, the nearest shore with room for a box */
export function near(G: Ground, S: Site, x: number, z: number, seed: number): { x: number; z: number; box: [number, number] } | null {
  let box = hide(G, S, x, z, seed); if (box) return { x, z, box };
  for (let r = 60; r <= 1500; r += 60) { const n = Math.max(8, Math.round(r / 30)); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (seed % 7), X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (Math.max(Math.abs(X), Math.abs(Z)) > 3900 && Math.max(Math.abs(x), Math.abs(z)) < 3900 || !G.free(X, Z, 1.2) || G.steep(X, Z) > 3) continue; box = hide(G, S, X, Z, seed); if (box) return { x: X, z: Z, box }; } }
  return null;
}
const afloat = (G: Ground, p: { x: number; z: number }) => G.L.wet(p.x, p.z);
/** the sights a place can hide boxes at */
export const spots = (S: Site) => S.places.map((p, i) => ({ p, i })).filter(({ p }) => fit(p) && Math.hypot(p.x - LAUNCH.x, p.z - LAUNCH.z) > 260 && Math.max(Math.abs(p.x), Math.abs(p.z)) < 3800);
/** today's compass hunt here: up to three sights, each a fair way from the last, the same for every player */
export function compass(G: Ground, S: Site, day: number): Goal[] {
  const R = makeRng(seedOf(S.id + day)), l = spots(S), out: Goal[] = []; let x = LAUNCH.x, z = LAUNCH.z;
  while (l.length && out.length < 3) { const by = l.map(q => ({ q, d: Math.hypot(q.p.x - x, q.p.z - z) })).sort((a, b) => a.d - b.d), c = by[Math.floor(R() * Math.min(3, by.length))]; l.splice(l.indexOf(c.q), 1); if (c.d < 220) continue; const p = c.q.p, n = near(G, S, p.x, p.z, seedOf(S.id + p.name + day)); if (!n) continue; out.push({ ...n, name: p.name, clue: null, dir: wind(n.x - x, n.z - z), d: Math.hypot(n.x - x, n.z - z), kind: p.kind, shore: afloat(G, p) }); x = n.x; z = n.z; }
  return out;
}
/** a riddle hunt's goals */
export function riddles(G: Ground, S: Site, h: Hunt): Goal[] {
  let x = LAUNCH.x, z = LAUNCH.z; return h.clues.map(c => { const p = S.places.find(q => q.name === c.at); if (!p) throw new Error('no ' + c.at); const n = near(G, S, p.x, p.z, seedOf(h.id + c.at)); if (!n) throw new Error('nowhere to hide at ' + c.at); const g = { ...n, name: p.name, clue: c, dir: wind(n.x - x, n.z - z), d: Math.hypot(n.x - x, n.z - z), kind: p.kind, shore: afloat(G, p) }; x = n.x; z = n.z; return g; });
}
/** 0 cold to 4 burning. Far off it measures to the sight, and once you are there, to the box */
export const warmth = (d: number, near: boolean) => near ? d < 8 ? 4 : d < 22 ? 3 : d < 50 ? 2 : 1 : d < 330 ? 3 : d < 800 ? 2 : d < 1600 ? 1 : 0;
export const PAY = { find: 40, hint: 20, chest: 160, cfind: 20, chint: 10, cchest: 60, star: 100 };
export type Me = { x: number; z: number; y: number; walk: boolean };
export class Trail {
  readonly id: string; readonly goals: Goal[]; i: number; hinted: boolean; there = false; heat = 0; private G: Ground;
  onThere: () => void = () => { }; onFind: (g: Goal, i: number, last: boolean) => void = () => { };
  constructor(id: string, goals: Goal[], i: number, hinted: boolean, G: Ground) { this.id = id; this.goals = goals; this.i = Math.max(0, Math.min(goals.length - 1, i)); this.hinted = hinted; this.G = G; }
  get goal(): Goal { return this.goals[this.i]; }
  get last() { return this.i === this.goals.length - 1; }
  get y() { return this.G.top(...this.goal.box); }
  get done() { return this.i >= this.goals.length; }
  update(m: Me) {
    if (this.done) return; const g = this.goal, d = Math.hypot(g.x - m.x, g.z - m.z), b = Math.hypot(g.box[0] - m.x, g.box[1] - m.z);
    if (!this.there && d < REACH) { this.there = true; this.onThere(); } else if (this.there && d > REACH * 2) this.there = false;
    this.heat = warmth(this.there ? b : d, this.there); if (m.walk && b < TAKE && Math.abs(m.y - this.y) < 2.5) { const i = this.i, last = this.last; this.i++; this.there = false; this.onFind(g, i, last); this.hinted = false; }
  }
}
