// A journey from Bir to the southern tip of India: fly by day, sleep in a camp or a village, choose where to go next.
import type { Kind } from './weather.ts';
import type { Trip } from './more.ts';
/** open places from north to south, none of them a place of worship */
export const STOPS: Record<string, [number, number]> = {
  bir: [32.05, 76.72], manali: [32.2, 77.2], shimla: [31.1, 77.2], 'rock-garden': [30.8, 76.8], mussoorie: [30.5, 78.1], nainital: [29.4, 79.5], 'jim-corbett': [29.5, 78.9], 'red-fort': [28.7, 77.2], 'hawa-mahal': [26.9, 75.8], 'ranthambore-fort': [26.0, 76.5], kumbhalgarh: [25.1, 73.6], udaipur: [24.6, 73.7], chittorgarh: [24.9, 74.6], khajuraho: [24.9, 79.9], sanchi: [23.5, 77.7], pachmarhi: [22.5, 78.4], 'statue-of-unity': [21.8, 73.7], 'dumas-beach': [21.1, 72.7], 'ajanta-caves': [20.6, 75.7], 'gateway-of-india': [18.9, 72.8], kamshet: [18.8, 73.5], mahabaleshwar: [17.9, 73.7], charminar: [17.4, 78.5], 'gol-gumbaz': [16.8, 75.7], hampi: [15.3, 76.5], 'goa-beaches': [15.5, 73.8], 'jog-falls': [14.2, 74.8], lepakshi: [13.8, 77.6], coorg: [12.4, 75.7], 'mysuru-palace': [12.3, 76.7], 'marina-beach': [13.1, 80.3], puducherry: [11.9, 79.8], ooty: [11.4, 76.7], kodaikanal: [10.2, 77.5], munnar: [10.1, 77.1], 'kerala-backwaters': [9.5, 76.4], 'varkala-cliff': [8.7, 76.7], kanyakumari: [8.1, 77.5],
};
export const START = 'bir', END = 'kanyakumari';
export const away = (a: string, b: string) => { const [p, q] = [STOPS[a], STOPS[b]], r = Math.PI / 180, s = Math.sin((q[0] - p[0]) * r / 2) ** 2 + Math.cos(p[0] * r) * Math.cos(q[0] * r) * Math.sin((q[1] - p[1]) * r / 2) ** 2; return Math.round(12742 * Math.asin(Math.sqrt(s))); };
export type Day = { gain: number; time: number; flowers: number; soft: boolean; dist: number };
/** a good flight takes you farther tomorrow */
export const reach = (d: Day) => Math.round((160 + Math.min(100, Math.max(0, d.gain) * 0.25) + Math.min(90, d.time / 3) + Math.min(40, d.flowers * 3) + (d.soft ? 20 : 0) + (d.dist < 60 ? 40 : 0)) / 10) * 10;
export const CAMP = 60, FAIR: Record<Kind, number> = { clear: 1, cloudy: 1, mist: 0.85, rain: 0.7, snow: 0.7, storm: 0.55 };
/** where you could be tomorrow: always toward the south, and always at least one */
export function choices(at: string, range: number, been: string[] = []): { id: string; km: number; jeep: boolean }[] {
  const left = away(at, END), l = Object.keys(STOPS).filter(i => i !== at && !been.includes(i)).map(id => ({ id, km: away(at, id), on: left - away(id, END) })).filter(q => q.on > 25), ok = l.filter(q => q.km <= range).sort((a, b) => b.on - a.on); if (!ok.length) return l.sort((a, b) => a.km - b.km).slice(0, 1).map(q => ({ id: q.id, km: q.km, jeep: true }));
  const out = [ok[0]]; for (const q of ok.slice(1)) if (out.length < 3 && out.every(o => away(o.id, q.id) > 70)) out.push(q); return out.map(q => ({ id: q.id, km: q.km, jeep: false }));
}
export function begin(t: Trip) { t.on = true; t.at = START; t.day = 1; t.km = 0; t.range = 0; t.log = [START]; t.slept = ''; }
export function landed(t: Trip, d: Day): 'night' | 'end' { t.range = reach(d); t.slept = ''; if (t.at !== END) return 'night'; t.on = false; t.done++; if (!t.best || t.day < t.best) t.best = t.day; return 'end'; }
export function sleep(t: Trip, how: 'camp' | 'home') { if (t.slept) return; t.slept = how; if (how === 'camp') t.range += CAMP; }
export function onward(t: Trip, id: string, kind: Kind): number { const c = choices(t.at, t.range, t.log).find(q => q.id === id) ?? { km: away(t.at, id), jeep: true }, late = c.jeep || c.km > t.range * FAIR[kind]; t.day += late ? 2 : 1; t.km += c.km; t.at = id; t.log.push(id); t.range = 0; t.slept = ''; return c.km; }
/** does the weather there make tomorrow take two days? */
export const slow = (km: number, range: number, kind: Kind, jeep: boolean) => jeep || km > range * FAIR[kind];
