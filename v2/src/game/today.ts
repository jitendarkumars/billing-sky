// One small challenge a day, the same for everyone in India's date. No drawing and no internet here, so tests can use it.
import { india, type Kind } from './weather.ts';
export type Aim = 'flowers' | 'gain' | 'time' | 'near' | 'sights' | 'far';
/** marks for one, two and three stars; for `near` fewer metres are better */
export const AIMS: Record<Aim, [number, number, number]> = { flowers: [8, 16, 26], gain: [80, 200, 380], time: [150, 270, 420], near: [150, 80, 35], sights: [1, 2, 3], far: [2000, 4000, 6500] };
/** open country and cities with room to fly; no temple, tomb or memorial gives its name to a day */
export const DAYS = ['bir', 'manali', 'kamshet', 'jaisalmer-fort', 'goa-beaches', 'munnar', 'leh', 'udaipur', 'kaziranga', 'auli', 'hampi', 'marina-beach', 'gulmarg', 'rann-of-kutch', 'ooty', 'ziro', 'red-fort', 'pangong-tso', 'mahabaleshwar', 'chilika', 'spiti-valley', 'kodaikanal', 'jim-corbett', 'mussoorie', 'andaman-islands', 'hawa-mahal', 'shimla', 'loktak-lake', 'coorg', 'nubra-valley', 'howrah-bridge', 'kumbhalgarh', 'dal-lake', 'jog-falls', 'nainital', 'pachmarhi', 'kerala-backwaters', 'tso-moriri', 'charminar', 'darjeeling-hills', 'lonavala'] as const;
const WAYS: Aim[] = ['flowers', 'gain', 'near', 'sights', 'time', 'far'], mod = (a: number, n: number) => ((a % n) + n) % n;
export type Day = { day: number; place: string; aim: Aim };
/** 17 and 41 share no factor, so every place comes once in 41 days */
export function dayOf(day: number): Day { return { day, place: DAYS[mod(day * 17, DAYS.length)], aim: WAYS[mod(day + Math.floor(day / 6), WAYS.length)] }; }
export const todays = (now: Date) => dayOf(india(now).day);
/** weak air is no day for climbing: then the landing counts */
export const fairAim = (a: Aim, k: Kind): Aim => a !== 'near' && (k === 'rain' || k === 'snow' || k === 'storm' || k === 'mist') && a !== 'flowers' && a !== 'sights' ? 'near' : a;
/** what `value` is worth; a landing that is not safe is worth nothing */
export function starsFor(a: Aim, value: number): number { const m = AIMS[a]; return a === 'near' ? value < 0 ? 0 : value <= m[2] ? 3 : value <= m[1] ? 2 : value <= m[0] ? 1 : 0 : value >= m[2] ? 3 : value >= m[1] ? 2 : value >= m[0] ? 1 : 0; }
export type Kept = { day: number; stars: number; value: number; streak: number; total: number; last: number };
/** keeps the best of the day and the days in a row; returns the points earned now */
export function keepDay(t: Kept, d: Day, a: Aim, value: number): { points: number; stars: number; better: boolean } {
  const s = starsFor(a, value); if (t.day !== d.day) { t.day = d.day; t.stars = 0; t.value = 0; } const more = Math.max(0, s - t.stars), better = s > 0 && (s > t.stars || s === t.stars && (a === 'near' ? value < t.value : value > t.value)); let points = more * 40;
  if (s && t.last !== d.day) { t.streak = t.last === d.day - 1 ? t.streak + 1 : 1; t.last = d.day; t.total++; points += Math.min(7, t.streak) * 10; } if (better) { t.stars = s; t.value = Math.round(value); } return { points, stars: s, better };
}
/** a run of days is over once a whole day was missed */
export const streakNow = (t: Kept, day: number) => t.last >= day - 1 ? t.streak : 0;
/** the noon sky of one Indian day at a place, so that everyone gets the same */
export const noonUrl = (lat: number, lon: number, day: number) => { const d = new Date(day * 864e5).toISOString().slice(0, 10); return `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&hourly=weather_code,cloud_cover,precipitation,temperature_2m,wind_speed_10m&timezone=Asia%2FKolkata&start_date=${d}&end_date=${d}`; };
/** hour 12 of the reply, shaped like the reply for the weather now */
export function noonOf(j: any): any { const h = j?.hourly, at = (k: string) => Array.isArray(h?.[k]) ? h[k][12] : undefined; return { current: { weather_code: at('weather_code'), cloud_cover: at('cloud_cover'), precipitation: at('precipitation'), temperature_2m: at('temperature_2m'), wind_speed_10m: at('wind_speed_10m') } }; }
