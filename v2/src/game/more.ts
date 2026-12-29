// What the adventures remember. Small, checked when read, and part of the one saved game.
import { readSeeds, type Seed } from './seeds.ts';
import { readStamps, type Stamp } from './passport.ts';
export type Trip = { on: boolean; at: string; day: number; km: number; range: number; log: string[]; best: number; done: number; slept: 'camp' | 'home' | '' };
export type More = {
  birds: { seen: string[]; friends: string[] }; today: { day: number; stars: number; value: number; streak: number; total: number; last: number };
  art: { on: boolean; style: string; tone: number }; courses: { code: string; name: string; best: number }[]; trip: Trip; rescue: Record<string, number>;
  folk: Record<string, { n: number; day: number }>; favour: { who: string; n: number } | null; food: Record<string, number>; kite: { best: number; stars: number; plays: number }; camp: { spent: number; built: string[]; day: number; guests: number };
  race: Record<string, { stars: number; time: number }>; sky: string[]; seeds: Record<string, Seed[]>;
  pass: Record<string, Stamp>; wild: string[]; tandem: Record<string, number>; hike: Record<string, number>;
};
export const freshTrip = (): Trip => ({ on: false, at: '', day: 0, km: 0, range: 0, log: [], best: 0, done: 0, slept: '' });
export const freshMore = (): More => ({ birds: { seen: [], friends: [] }, today: { day: 0, stars: 0, value: 0, streak: 0, total: 0, last: 0 }, art: { on: false, style: 'madhubani', tone: 0 }, courses: [], trip: freshTrip(), rescue: {}, folk: {}, favour: null, food: {}, kite: { best: 0, stars: 0, plays: 0 }, camp: { spent: 0, built: [], day: 0, guests: 0 }, race: {}, sky: [], seeds: {}, pass: {}, wild: [], tandem: {}, hike: {} });
const ID = /^[a-z0-9-]{2,40}$/, int = (v: unknown, hi = 1e9) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= hi ? Math.floor(v) : 0, ids = (v: unknown, max = 200): string[] => Array.isArray(v) ? [...new Set(v.filter((q): q is string => typeof q === 'string' && ID.test(q)))].slice(0, max) : [], obj = (v: unknown): Record<string, any> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, any> : {};
const stars = (v: unknown) => { const o: Record<string, number> = {}; for (const [k, n] of Object.entries(obj(v)).slice(0, 200)) if (ID.test(k) && (n === 1 || n === 2 || n === 3)) o[k] = n; return o; };
export const cleanName = (v: unknown) => (typeof v === 'string' ? v : '').replace(/[^\p{L}\p{M}\p{N} .,'!?-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24);
export function readMore(v: unknown): More {
  const s = freshMore(), q = obj(v), b = obj(q.birds), t = obj(q.today), a = obj(q.art), r = obj(q.trip), k = obj(q.kite), c = obj(q.camp), f = obj(q.favour);
  s.birds = { seen: ids(b.seen), friends: ids(b.friends) }; s.today = { day: int(t.day), stars: int(t.stars, 3), value: int(t.value), streak: int(t.streak, 1e5), total: int(t.total, 1e5), last: int(t.last) };
  s.art = { on: a.on === true, style: typeof a.style === 'string' && ID.test(a.style) ? a.style : 'madhubani', tone: int(a.tone, 9) };
  if (Array.isArray(q.courses)) s.courses = q.courses.map(obj).filter(x => typeof x.code === 'string' && /^[A-Za-z0-9_-]{8,900}$/.test(x.code)).slice(0, 20).map(x => ({ code: x.code, name: cleanName(x.name), best: int(x.best, 1e7) }));
  s.trip = { on: r.on === true && typeof r.at === 'string' && ID.test(r.at), at: typeof r.at === 'string' && ID.test(r.at) ? r.at : '', day: int(r.day, 1e4), km: int(r.km, 1e6), range: int(r.range, 2000), log: Array.isArray(r.log) ? r.log.filter((x: unknown): x is string => typeof x === 'string' && ID.test(x)).slice(0, 120) : [], best: int(r.best, 1e4), done: int(r.done, 1e5), slept: r.slept === 'camp' || r.slept === 'home' ? r.slept : '' };
  s.rescue = stars(q.rescue); s.food = stars(q.food); for (const [i, x] of Object.entries(obj(q.folk)).slice(0, 60)) if (ID.test(i)) s.folk[i] = { n: int(obj(x).n, 9), day: int(obj(x).day) };
  if (typeof f.who === 'string' && ID.test(f.who)) s.favour = { who: f.who, n: int(f.n, 1e4) };
  s.kite = { best: int(k.best), stars: int(k.stars, 3), plays: int(k.plays, 1e6) }; s.camp = { spent: int(c.spent), built: ids(c.built, 40), day: int(c.day), guests: int(c.guests, 1e6) };
  s.sky = ids(q.sky, 40); s.seeds = readSeeds(q.seeds); s.pass = readStamps(q.pass); s.wild = ids(q.wild, 40); s.tandem = stars(q.tandem); s.hike = stars(q.hike); for (const [i, x] of Object.entries(obj(q.race)).slice(0, 200)) { const o = obj(x), n = int(o.stars, 3); if (ID.test(i) && n && typeof o.time === 'number' && o.time > 0 && o.time < 1e5) s.race[i] = { stars: n, time: o.time }; } return s;
}
