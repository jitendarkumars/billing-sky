// What there is to do: a guided first flight, six places to find, marigolds on the wind, points, and wings to earn.
import { FIELD, Land, LAUNCH, TEA, type Sight } from '../core/land.ts';
import { reached } from './guide.ts'; import { sacredLake } from './water.ts';
import type { Air } from './air.ts';
import type { Landing, Pilot } from './flight.ts';
import { GAMES, prize, type Done, type GameId } from './games.ts';
import { RITE_POINTS } from './rites.ts';
import { LESSONS } from './lessons.ts';
import { freshMore, readMore, type More } from './more.ts';
import type { Roads } from '../core/roads.ts';

export type PlaceId = 'billing' | 'thermal' | 'tea' | 'gompa' | 'snow' | 'field';
export const PLACES: PlaceId[] = ['billing', 'thermal', 'tea', 'gompa', 'snow', 'field'];
export type StepId = 'run' | 'turn' | 'climb' | 'gompa' | 'land';
export const STEPS: StepId[] = ['run', 'turn', 'climb', 'gompa', 'land'];
export type Wing = { id: string; cost: number; colors: [number, number, number] };
export const WINGS: Wing[] = [
  { id: 'marigold', cost: 0, colors: [0xf08a1c, 0xffd45a, 0xb8321f] }, { id: 'deodar', cost: 400, colors: [0x1f6b52, 0xf4ecd8, 0x9ccf5a] },
  { id: 'kangra', cost: 900, colors: [0xc7315a, 0xffc9b8, 0x3a2c6e] }, { id: 'monal', cost: 1600, colors: [0x1c5fa8, 0x23b3a1, 0xe2762b] },
  { id: 'thar', cost: 3500, colors: [0xd9a441, 0xa63d2f, 0xfff0cf] }, { id: 'nilgiri', cost: 7000, colors: [0x5a4fb0, 0xb9c4ff, 0x2f7f5f] },
  { id: 'konkan', cost: 14000, colors: [0x12858c, 0xffe9b0, 0xf2694b] }, { id: 'tricolour', cost: 28000, colors: [0xff9933, 0xffffff, 0x138808] },
];
export type Save = { more: More; points: number; found: PlaceId[]; guided: boolean; wing: string; flights: number; bestGain: number; bestTime: number; seen: Record<string, number[]>; games: Partial<Record<GameId, Score>>; rites: string[]; halls: string[]; shots: string[]; rides: Record<string, number>; story: { at: string; step: number; done: string[] }; hunt: { at: string; step: number; hint: boolean; bag: number; day: number; paid: string[]; done: string[]; chests: number }; school: Record<string, number>; pics: { /** the last week whose theme was done */ week: number; weeks: number; done: string[]; /** links made here, which earn nothing here */ mine: string[]; paid: Record<string, number> } };
export type Score = { plays: number; wins: number; stars: number; best: number };
/** the reward for finding everything at one place */
export const STAMP = 300;
export const fresh = (): Save => ({ more: freshMore(), points: 0, found: [], guided: false, wing: 'marigold', flights: 0, bestGain: 0, bestTime: 0, seen: {}, games: {}, rites: [], halls: [], shots: [], rides: {}, story: { at: '', step: 0, done: [] }, hunt: { at: '', step: 0, hint: false, bag: 0, day: 0, paid: [], done: [], chests: 0 }, school: {}, pics: { week: 0, weeks: 0, done: [], mine: [], paid: {} } });
export function readSave(text: string | null): Save {
  const s = fresh(); try { const v = JSON.parse(text ?? ''); for (const k of ['points', 'flights', 'bestGain', 'bestTime'] as const) if (Number.isFinite(v[k]) && v[k] >= 0) s[k] = v[k];
    s.more = readMore(v.more); if (Array.isArray(v.found)) s.found = PLACES.filter(p => v.found.includes(p)); s.guided = v.guided === true; if (Array.isArray(v.rites)) s.rites = ([...new Set(v.rites.filter((r: any) => typeof r === 'string' && /^[tf]:[a-z0-9-]{2,60}$/.test(r)))] as string[]).slice(0, 400); if (Array.isArray(v.halls)) s.halls = ([...new Set(v.halls.filter((r: any) => typeof r === 'string' && /^[a-z0-9-]{2,60}:([a-z]{2,10}|[?*])$/.test(r)))] as string[]).slice(0, 2000); if (Array.isArray(v.shots)) s.shots = ([...new Set(v.shots.filter((r: any) => typeof r === 'string' && /^[a-z0-9-]{2,40}:[a-z0-9]{1,8}$/.test(r)))] as string[]).slice(0, 2000); const P = v.pics; if (P && typeof P === 'object') { const N = (n: any) => Number.isInteger(n) && n >= 0 && n < 1e6 ? n : 0, T = (l: any, m: number) => Array.isArray(l) ? ([...new Set(l.filter((t: any) => typeof t === 'string' && /^[a-z0-9]{1,8}$/.test(t)))] as string[]).slice(-m) : []; s.pics = { week: N(P.week), weeks: N(P.weeks), done: T(P.done, 60), mine: T(P.mine, 60), paid: {} }; if (P.paid && typeof P.paid === 'object') for (const [k, n] of Object.entries(P.paid).slice(-300)) if (/^[a-z0-9]{1,8}$/.test(k) && [1, 2, 3].includes(n as number)) s.pics.paid[k] = n as number; } if (v.rides && typeof v.rides === 'object' && !Array.isArray(v.rides)) for (const [k, n] of Object.entries(v.rides).slice(0, 400)) if (/^[a-z0-9-]{2,40}:[a-z]{3,10}$/.test(k) && Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 3) s.rides[k] = n as number; if (v.seen && typeof v.seen === 'object' && !Array.isArray(v.seen)) for (const [k, l] of Object.entries(v.seen)) if (/^[a-z0-9-]{2,40}$/.test(k) && Array.isArray(l)) { const ok = [...new Set(l.filter((n: any) => Number.isInteger(n) && n >= 0 && n < 64))] as number[]; if (ok.length) s.seen[k] = ok; } if (v.games && typeof v.games === 'object') for (const g of GAMES) { const q = v.games[g], ok = (n: any, hi: number) => Number.isFinite(n) && n >= -1 && n <= hi; if (q && ok(q.plays, 1e6) && ok(q.wins, 1e6) && ok(q.stars, 3) && ok(q.best, 1e5)) s.games[g] = { plays: q.plays, wins: q.wins, stars: q.stars, best: q.best }; } if (v.school && typeof v.school === 'object') for (const l of LESSONS) { const n = v.school[l.id]; if (n === 1 || n === 2 || n === 3) s.school[l.id] = n; } const t = v.story, name = (q: any) => typeof q === 'string' && /^[a-z]{2,20}$/.test(q); if (t && typeof t === 'object') { if (name(t.at) && Number.isInteger(t.step) && t.step >= 0 && t.step < 40) { s.story.at = t.at; s.story.step = t.step; } if (Array.isArray(t.done)) s.story.done = ([...new Set(t.done.filter(name))] as string[]).slice(0, 200); } const u = v.hunt, whole = (q: any, hi: number) => Number.isInteger(q) && q >= 0 && q <= hi; if (u && typeof u === 'object') { const g = s.hunt, ids = (q: any, re: RegExp) => Array.isArray(q) ? ([...new Set(q.filter((r: any) => typeof r === 'string' && re.test(r)))] as string[]).slice(0, 200) : []; g.done = ids(u.done, /^[a-z]{2,20}$/); g.paid = ids(u.paid, /^[a-z0-9-]{2,40}$/); if (whole(u.chests, 1e6)) g.chests = u.chests; if (whole(u.day, 1e6)) g.day = u.day; if (typeof u.at === 'string' && /^([a-z]{2,20}|@[a-z0-9-]{2,40})$/.test(u.at) && whole(u.step, 9)) { g.at = u.at; g.step = u.step; g.hint = u.hint === true; if (whole(u.bag, 400)) g.bag = u.bag; } } const w = WINGS.find(q => q.id === v.wing); if (w && w.cost <= s.points) s.wing = w.id; } catch { /* a first visit, or a damaged save: start fresh */ } return s;
}
export type Flower = { x: number; y: number; z: number; got: boolean };
export type Result = { landing: Landing; time: number; gain: number; path: number; flowers: number; touch: number; climb: number; total: number };

/** marigolds for any place: off the launch, round the lift, in toward each sight, and down to the field */
function siteFlowers(L: Land, air: Air): Flower[] {
  const out: Flower[] = [], sn = Math.sin(LAUNCH.a), cs = Math.cos(LAUNCH.a), y0 = L.height(LAUNCH.x, LAUNCH.z), put = (x: number, y: number, z: number, clear = 34) => out.push({ x, y: Math.max(y, L.height(x, z) + clear), z, got: false });
  for (let i = 0; i < 8; i++) { const d = LAUNCH.tow ? 640 + i * 60 : 130 + i * 58; put(LAUNCH.x + sn * d, LAUNCH.tow ? y0 + 425 - i * 4 : y0 + 2 - i * 3, LAUNCH.z + cs * d, 26); }
  air.thermals.slice(0, 3).forEach(q => { const h = LAUNCH.tow ? q.base + 330 : Math.max(q.base + 220, y0 - 120); for (let i = 0; i < 12; i++) { const a = 2.6 + i * 0.62; put(q.x + Math.cos(a) * q.r * 0.4, h + i * 15, q.z + Math.sin(a) * q.r * 0.4); } });
  for (const s of L.site!.places.slice(0, 14)) { const a = Math.atan2(FIELD.x - s.x, FIELD.z - s.z) + 0.5, g = L.height(s.x, s.z); for (let i = 0; i < 6; i++) put(s.x + Math.sin(a) * (170 + i * 62), g + 95 + i * 9, s.z + Math.cos(a) * (170 + i * 62), 60); }
  for (let i = 0; i < 6; i++) { const d = 620 - i * 90; put(FIELD.x - sn * d, L.height(FIELD.x, FIELD.z) + 14 + d * 0.11, FIELD.z - cs * d, 12); }
  return out;
}
export function layFlowers(L: Land, air: Air): Flower[] {
  if (L.site) return siteFlowers(L, air);
  const out: Flower[] = [], put = (x: number, y: number, z: number, clear = 26) => out.push({ x, y: Math.max(y, L.height(x, z) + clear), z, got: false });
  for (let i = 0; i < 8; i++) put(-4 * i * i, 2402 - i, 130 + i * 58);                                                    // straight off the launch, bending to the first warm air
  air.thermals.slice(0, 3).forEach((q, n) => { for (let i = 0; i < 14; i++) { const a = 2.6 + i * 0.62; put(q.x + Math.cos(a) * q.r * 0.4, (n ? q.base + 260 : 2398) + i * 15, q.z + Math.sin(a) * q.r * 0.4); } });   // round and up in the lift
  for (let i = 0; i < 15; i++) if (i % 5 < 3) { const k = i / 15; put(-330 + 1290 * k, 2425 - 500 * k, 1080 + 2600 * k); }    // three at a time down the long glide to the monastery
  for (let i = 0; i < 9; i++) put(-500 - i * 150, L.height(-500 - i * 150, 330) + 60, 330 + Math.sin(i) * 40);              // along the ridge
  for (let i = 0; i < 9; i++) put(TEA.x - 480 + i * 120, 1470 + 14 * Math.sin(i * 0.8), TEA.z + 60 * Math.sin(i * 0.6));        // low over the tea
  for (let i = 0; i < 7; i++) put(FIELD.x, 1489 - i * 9.5, FIELD.z - 700 + i * 86, 12);                                     // down the final glide, facing the wind
  return out;
}

export class Quest {
  save: Save; step = 0; flown = 0; flowers: Flower[]; private L: Land; private left = 0; private right = 0; private flightFlowers = 0;
  onStep: (s: StepId | null) => void = () => { }; onPlace: (p: PlaceId, points: number) => void = () => { }; onFlower: (n: number, f: Flower) => void = () => { }; onPoints: () => void = () => { }; onSight: (s: Sight, points: number, left: number) => void = () => { }; onAim: (s: Sight | null) => void = () => { }; aim: Sight | null = null;
  gompa: { x: number; z: number };
  constructor(L: Land, air: Air, save: Save, gompa: { x: number; z: number }) { this.L = L; this.save = save; this.flowers = layFlowers(L, air); this.gompa = gompa; if (save.guided || L.site) this.step = STEPS.length; }
  get seen(): number[] { const id = this.L.site!.id; return this.save.seen[id] ?? []; }
  private see(i: number) { const S = this.L.site!, l = this.seen; if (l.includes(i)) return; (this.save.seen[S.id] ??= l).push(i); const left = S.places.length - l.length; this.points(100 + (left ? 0 : STAMP)); this.onSight(S.places[i], 100, left); this.aim = null; }
  /** the nearest sight not yet found; it changes its mind only for one that is clearly nearer */
  private choose(p: Pilot) { if (this.wish) { if (this.aim !== this.wish || !this.told) { this.aim = this.wish; this.told = true; this.onAim(this.aim); } return; } const S = this.L.site!, l = this.seen; let best: Sight | null = null, d = 1e9; S.places.forEach((s, i) => { if (l.includes(i)) return; const e = Math.hypot(s.x - p.x, s.z - p.z); if (e < d) { d = e; best = s; } }); const b = best as Sight | null; if (this.aim && b && b !== this.aim && d > Math.hypot(this.aim.x - p.x, this.aim.z - p.z) * 0.55) return; if (b !== this.aim || !b) { const was = this.aim; this.aim = b; if (was !== b || !this.told) { this.told = true; this.onAim(b); } } }
  private told = false;
  /** a place chosen on the map; it comes before the nearest sight until you get there */
  wish: Sight | null = null; onArrive: (s: Sight, old: boolean) => void = () => { };
  guide(s: Sight | null) { this.wish = s; this.aim = null; this.told = false; }
  /** how near you have to stand. Nobody enters a sacred lake, so its bank is near enough */
  private shore(s: Sight) { return this.L.site && sacredLake(s) && this.L.wet(s.x, s.z) ? 270 : 130; }
  private arrive(p: Pilot) { const s = this.wish; if (!s || p.mode !== 'fly' && p.mode !== 'walk' || !reached(Math.hypot(s.x - p.x, s.z - p.z) * (p.mode === 'fly' ? 1 : 130 / this.shore(s)), p.mode === 'fly', p.agl)) return; const i = this.L.site ? this.L.site.places.findIndex(q => q.name === s.name) : -1; this.guide(null); this.onArrive(s, i < 0 || this.seen.includes(i)); }
  /** say again what to look for */
  recall() { this.told = false; if (this.L.site) { this.aim = null; } }
  get now(): StepId | null { return STEPS[this.step] ?? null; }
  private next(s: StepId) { if (this.now !== s) return; this.step++; if (!this.now) { this.save.guided = true; } this.onStep(this.now); }
  private points(n: number) { this.save.points += n; this.onPoints(); }
  find(p: PlaceId) { if (this.save.found.includes(p)) return; this.save.found.push(p); this.points(100); this.onPlace(p, 100); }
  /** a lesson passed: 50 for every new star, and once more for finishing the school */
  lesson(id: string, stars: number): { points: number; done: boolean } { const S = this.save.school, was = S[id] ?? 0, before = Object.keys(S).length; S[id] = Math.max(was, stars); const done = !was && before + 1 === LESSONS.length, n = Math.max(0, stars - was) * 50 + (done ? STAMP : 0); if (n) this.points(n); return { points: n, done }; }
  /** after a lesson you may fly on: the first flight's guide goes on from the air */
  flyOn() { this.flightFlowers = 0; this.left = this.right = 0; for (const f of this.flowers) f.got = false; this.aim = null; this.told = false; if (!this.L.site && !this.save.guided) this.step = 1; }
  newFlight() { this.flightFlowers = 0; this.left = this.right = 0; for (const f of this.flowers) f.got = false; if (this.L.site) { this.aim = null; this.told = false; return; } if (!this.save.guided) { this.step = 0; } this.onStep(this.now); }
  launched() { this.save.flights++; if (this.L.site) return; this.next('run'); this.find('billing'); }
  private flowersNear(p: Pilot) { for (const f of this.flowers) if (!f.got && Math.abs(f.y - p.y - 2) < 22 && Math.hypot(f.x - p.x, f.z - p.z) < 22) { f.got = true; this.flightFlowers++; this.points(10); this.onFlower(this.flightFlowers, f); } }
  update(p: Pilot, steer: number, dt: number) {
    this.arrive(p);
    if (this.L.site) { if (p.mode !== 'fly' && p.mode !== 'walk') { this.choose(p); return; } this.L.site.places.forEach((s, i) => { const d = Math.hypot(s.x - p.x, s.z - p.z); if (p.mode === 'walk' ? d < this.shore(s) : s.kind === 'peak' ? d < 4200 : s.kind === 'pass' ? d < 1000 : d < 400 && p.agl < 380) this.see(i); }); this.choose(p); if (p.mode === 'fly') this.flowersNear(p); return; }
    if (p.mode === 'walk' && Math.hypot(p.x - this.gompa.x, p.z - this.gompa.z) < 90) this.find('gompa');
    if (p.mode !== 'fly') return;
    if (steer < -0.4) this.left += dt; if (steer > 0.4) this.right += dt;
    if (this.now === 'turn' && this.left > 0.8 && this.right > 0.8) this.next('turn');
    if (p.gain > 80 && p.lift > 0.5) this.next('climb'); if (p.gain > 150 && p.lift > 1) this.find('thermal');
    if (this.now === 'climb' && p.y < 1950) this.next('climb');   // too low to reach the warm air now: go on to the valley
    if (Math.hypot(p.x - TEA.x, p.z - TEA.z) < 620 && p.agl < 420) this.find('tea');
    if (Math.hypot(p.x - this.gompa.x, p.z - this.gompa.z) < 420 && p.agl < 520) { this.find('gompa'); this.next('gompa'); }
    if (p.y > 2950) this.find('snow');
    this.flowersNear(p);
  }
  landed(p: Pilot, l: Landing): Result {
    const touch = (l.soft ? 60 : 20) + (l.onField ? 40 + Math.round(Math.max(0, 1 - l.dist / FIELD.r) * 100) : 0), climb = Math.round(p.gain / 10); this.points(touch + climb);
    this.save.bestGain = Math.max(this.save.bestGain, Math.round(p.gain)); this.save.bestTime = Math.max(this.save.bestTime, Math.round(p.time)); if (l.onField && !this.L.site) { this.find('field'); this.next('land'); }
    return { landing: l, time: p.time, gain: p.gain, path: p.path, flowers: this.flightFlowers, touch, climb, total: touch + climb + this.flightFlowers * 10 };
  }
  /** a clean trick on the skateboard */
  trick(n: number) { this.points(Math.min(40, Math.round(n))); }
  /** a ground game is over: keep the best and give the points */
  played(id: GameId, d: Done): { points: number; record: boolean } {
    const s: Score = this.save.games[id] ?? { plays: 0, wins: 0, stars: 0, best: -1 }, pts = prize(d, s.wins), low = id === 'sky', record = d.won && (s.best < 0 || (low ? d.best < s.best : d.best > s.best)); this.save.games[id] = { plays: s.plays + 1, wins: s.wins + (d.won ? 1 : 0), stars: Math.max(s.stars, d.stars), best: record ? d.best : s.best };
    if (pts) this.points(pts); return { points: pts, record };
  }
  /** a marigold picked on a ride */
  pick() { this.points(10); }
  /** down before the gusts of a storm arrived */
  early() { this.points(40); return 40; }
  /** a ride finished: 50 for every new star, and 10 for a ride you have done as well before */
  ride(id: string, stars: number): { points: number; record: boolean } { const was = this.save.rides[id] ?? 0, more = stars > was, n = more ? (stars - was) * 50 : 10; if (more) this.save.rides[id] = stars; this.points(n); return { points: n, record: more && was > 0 }; }
  /** a temple visited or a festival joined; points the first time only */
  rite(id: string): number { if (this.save.rites.includes(id)) return 0; this.save.rites.push(id); const n = RITE_POINTS[id[0] as 't' | 'f']; this.points(n); return n; }
  /** what you have done inside one place: the names of its sights, * for the lost thing, ? for the question */
  halls(id: string): string[] { return this.save.halls.filter(h => h.startsWith(id + ':')).map(h => h.slice(id.length + 1)); }
  /** something seen, found or answered inside; points the first time only */
  hall(id: string, k: string, n: number): number { const h = id + ':' + k; if (this.save.halls.includes(h)) return 0; this.save.halls.push(h); this.points(n); return n; }
  /** a chapter finished; points the first time only */
  /** a sight in a photo counts once; returns the ones that are new */
  photo(ids: string[]): string[] { const l = ids.filter(i => !this.save.shots.includes(i)); this.save.shots.push(...l); if (l.length) this.points(l.length * 20); return l; }
  /** points from an adventure, which keeps its own list of what was paid */
  earn(n: number) { if (n > 0) this.points(Math.round(n)); }
  /** a photo challenge met */
  pictured(n: number): number { this.points(n); return n; }
  /** a chest at the end of a hunt; n is 0 when it was opened before */
  hunt(id: string, n: number) { const h = this.save.hunt, l = id[0] === '@' ? h.paid : h.done, k = id.replace('@', ''); h.at = ''; h.step = h.bag = 0; h.hint = false; if (!l.includes(k)) { l.push(k); h.chests++; } if (n) this.points(n); }
  tale(id: string, n: number): number { const d = this.save.story.done; this.save.story.at = ''; this.save.story.step = 0; if (d.includes(id)) return 0; d.push(id); this.points(n); return n; }
  road: Flower[] = [];
  /** marigolds along the nearest road, in the lane you should keep to */
  layRoad(R: Roads, x: number, z: number) {
    if (this.road.some(f => !f.got && Math.hypot(f.x - x, f.z - z) < 600)) return; this.road = []; const q = R.nearest(x, z); if (!q || q.d > 1500) return;
    for (const way of [1, -1]) for (let i = 1; i <= 13; i++) { const s = q.s + way * i * 48; if (s < 8 || s > q.l.len - 8) break; const [a, b, dx, dz] = R.at(q.l, s), side = i % 6 === 5 ? -1.6 : 1.6, fx = a + dz * way * side, fz = b - dx * way * side; this.road.push({ x: fx, y: this.L.height(fx, fz) + 1.5, z: fz, got: false }); }
  }
  /** picks up what you drive through */
  drive(x: number, y: number, z: number) { for (const f of this.road) if (!f.got && Math.hypot(f.x - x, f.z - z) < 2.6 && Math.abs(f.y - y) < 5) { f.got = true; this.flightFlowers++; this.points(10); this.onFlower(this.flightFlowers, f); } }
  /** where the current step is, for the marker on screen */
  target(air: Air): { x: number; y: number; z: number } | null {
    if (this.wish) return { x: this.wish.x, y: this.L.height(this.wish.x, this.wish.z) + 40, z: this.wish.z };
    if (this.L.site) { const s = this.aim ?? { x: FIELD.x, z: FIELD.z }; return { x: s.x, y: this.L.height(s.x, s.z) + (this.aim ? 40 : 6), z: s.z }; }
    const s = this.now; if (s === 'climb') { const q = air.thermals[0]; return { x: q.x, y: q.base + 420, z: q.z }; } if (s === 'gompa') return { ...this.gompa, y: this.L.height(this.gompa.x, this.gompa.z) + 40 };
    if (s === 'land' || s === null) return { x: FIELD.x, y: 1412, z: FIELD.z }; return null;
  }
}
