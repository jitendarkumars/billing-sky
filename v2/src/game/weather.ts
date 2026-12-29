// The sky over each place: the season India really has on that date there, a day's weather that is the same for every
// player, and the light. No drawing here, so tests can use it. Dates follow the India Meteorological Department's normal
// monsoon dates; the south-east coast has its rain from October to December, and Ladakh and Spiti stay dry.
export const SEASONS = ['winter', 'summer', 'rains', 'autumn'] as const, KINDS = ['clear', 'cloudy', 'mist', 'rain', 'snow', 'storm'] as const, HOURS = ['morning', 'day', 'evening', 'night'] as const;
export type Season = typeof SEASONS[number]; export type Kind = typeof KINDS[number]; export type Hour = typeof HOURS[number];
export type Choice = { season: Season | 'auto'; kind: Kind | 'auto'; hour: Hour | 'auto' };
export type Climate = 'cold' | 'hills' | 'plains' | 'desert' | 'west' | 'inland' | 'southeast' | 'northeast';
export type Now = { season: Season; kind: Kind; hour: Hour; lift: number };
export type Spot = { id: string; lat: number; lon: number; high: number; dry?: boolean };
export const BIR: Spot = { id: 'bir', lat: 32.04, lon: 76.72, high: 4500 }, AUTO: Choice = { season: 'auto', kind: 'auto', hour: 'auto' };

export function climate(s: Spot): Climate {
  if (s.dry && s.high > 4000) return 'cold'; // behind the high Himalaya, out of the monsoon's reach
  if (s.lat > 26.8 && s.high > 2200) return 'hills';
  if (s.lon > 89) return s.lat < 15 ? 'west' : 'northeast';                             // the Andamans get the same June monsoon as Kerala
  if (s.lat > 26 && s.lon < 73) return 'desert'; if (s.lat > 22.5 && s.lon < 71) return 'desert';
  if (s.lat > 24.5) return s.lon < 74.8 && s.lat < 28 ? 'inland' : 'plains';
  if (s.lat < 13.95 && s.lon > 77.45 && !(s.lat > 12 && s.lon < 78.5)) return s.lat < 9 && s.lon < 77.5 ? 'west' : 'southeast';
  if (s.lon < 74.3 || (s.lat < 16 && s.lon < 77.3)) return 'west';
  return 'inland';
}
/** the usual first and last day of the rains, as month * 100 + day */
export const RAINS: Record<Climate, [number, number] | null> = { cold: null, hills: [624, 925], plains: [627, 925], desert: [705, 917], west: [605, 1010], inland: [612, 1005], southeast: [1018, 1231], northeast: [605, 1012] };
/** the date in India, whatever the clock where you play says */
export function india(now: Date) { const d = new Date(now.getTime() + 5.5 * 3600e3); return { md: (d.getUTCMonth() + 1) * 100 + d.getUTCDate(), day: Math.floor(d.getTime() / 864e5), hour: d.getUTCHours() + d.getUTCMinutes() / 60 }; }
export function seasonOf(c: Climate, md: number): Season {
  const r = RAINS[c]; if (r && md >= r[0] && md <= r[1]) return 'rains'; if (c === 'cold') return md >= 1101 || md <= 331 ? 'winter' : md >= 916 ? 'autumn' : 'summer';
  if (md >= 1201 || md < 301) return 'winter'; return r && md > r[1] ? 'autumn' : 'summer';
}
// out of ten days: clear, cloudy, mist, rain, snow, storm. Thunderstorms come before the monsoon (the nor'westers of the
// east and north-east, the mango showers of the south) and on some days within it
const DAYS: Record<Climate, Record<Season, number[]>> = {
  cold: { winter: [6, 2, 0, 0, 2, 0], summer: [8, 2, 0, 0, 0, 0], rains: [8, 2, 0, 0, 0, 0], autumn: [9, 1, 0, 0, 0, 0] },
  hills: { winter: [6, 2, 0, 0, 2, 0], summer: [6, 2, 0, 1, 0, 1], rains: [2, 3, 1, 3, 0, 1], autumn: [8, 1, 1, 0, 0, 0] },
  plains: { winter: [5, 1, 4, 0, 0, 0], summer: [8, 1, 0, 0, 0, 1], rains: [3, 4, 0, 2, 0, 1], autumn: [8, 1, 1, 0, 0, 0] },
  desert: { winter: [9, 1, 0, 0, 0, 0], summer: [10, 0, 0, 0, 0, 0], rains: [6, 2, 0, 1, 0, 1], autumn: [10, 0, 0, 0, 0, 0] },
  west: { winter: [9, 1, 0, 0, 0, 0], summer: [7, 2, 0, 0, 0, 1], rains: [1, 3, 1, 5, 0, 0], autumn: [7, 2, 0, 1, 0, 0] },
  inland: { winter: [8, 1, 1, 0, 0, 0], summer: [8, 1, 0, 0, 0, 1], rains: [3, 3, 0, 3, 0, 1], autumn: [8, 2, 0, 0, 0, 0] },
  southeast: { winter: [8, 2, 0, 0, 0, 0], summer: [8, 1, 0, 0, 0, 1], rains: [2, 4, 0, 3, 0, 1], autumn: [8, 2, 0, 0, 0, 0] },
  northeast: { winter: [6, 2, 2, 0, 0, 0], summer: [4, 2, 0, 2, 0, 2], rains: [1, 3, 1, 4, 0, 1], autumn: [7, 2, 1, 0, 0, 0] },
};
/** snow falls only in the high north, and rain and storms not in the cold desert */
export const canFall = (s: Spot, k: Kind) => { const c = climate(s); return k === 'snow' ? c === 'cold' || c === 'hills' : k === 'rain' || k === 'storm' ? c !== 'cold' : true; };
const hash = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
/** how strongly the ground warms the air: the sun drives it, so cloud, mist, rain and dark all take it away */
export const LIFT: { kind: Record<Kind, number>; hour: Record<Hour, number>; season: Record<Season, number> } = { kind: { clear: 1, cloudy: 0.65, mist: 0.4, rain: 0.15, snow: 0.2, storm: 0.95 }, hour: { morning: 0.65, day: 1, evening: 0.7, night: 0.1 }, season: { winter: 0.85, summer: 1.15, rains: 0.9, autumn: 1 } };

/** the sky now. `real` is live weather, used where you have not chosen yourself. `fair` is asked for by first flights, stories and festivals: a clear sky and light to see by */
export function skyNow(s: Spot, o: Choice, now: Date, fair = false, real: Kind | null = null): Now {
  const c = climate(s), t = india(now), season = o.season !== 'auto' ? o.season : s.id === 'valley-of-flowers' ? 'autumn' : seasonOf(c, t.md);   // that park is shut under snow from November to May, so you visit while the flowers are out
  let kind: Kind = 'clear', hour: Hour = 'day';
  if (!fair) {
    if (o.kind !== 'auto' && canFall(s, o.kind)) kind = o.kind;
    else if (o.kind === 'auto' && real) kind = real;
    else if (o.kind === 'auto') { const w = DAYS[c][season]; let n = hash(s.id + ':' + t.day) * 10; for (let i = 0; i < 6; i++) if ((n -= w[i]) < 0) { kind = KINDS[i]; break; } if (!canFall(s, kind)) kind = 'cloudy'; }
    // by itself the light follows India's clock, and after dark it stays evening, so there is always light to fly by
    hour = o.hour !== 'auto' ? o.hour : t.hour >= 5 && t.hour < 9 ? 'morning' : t.hour >= 9 && t.hour < 16 ? 'day' : 'evening';
    if (kind === 'storm' && !real && o.kind === 'auto' && hour === 'morning') kind = 'cloudy';   // the day's heat builds storms, so most come after noon
  }
  return { season, kind, hour, lift: fair ? 1 : LIFT.kind[kind] * LIFT.hour[hour] * LIFT.season[season] };
}
export const liftWord = (k: number) => k > 0.8 ? 'liftGood' : k > 0.45 ? 'liftSome' : k > 0.2 ? 'liftWeak' : 'liftNone';
