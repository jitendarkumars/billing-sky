// A traveller's passport: one stamp for every place, coloured in as you do more there. No drawing here.
import { climate, type Climate, type Spot } from './weather.ts';
export const LANDED = 1, SOFT = 2, FIELD_HIT = 4, ALL = 8;
export type Stamp = { m: number; day: number };
export type Region = 'high' | 'plains' | 'desert' | 'middle' | 'coast' | 'east';
export const REGIONS: Region[] = ['high', 'plains', 'desert', 'middle', 'coast', 'east'];
export const regionOf = (s: Spot): Region => { const c: Climate = climate(s); if (c !== 'cold' && c !== 'hills' && c !== 'west' && s.lat > 21.5 && s.lon < (s.lat > 24 ? s.lat < 28.2 ? 77 : 0 : 74.5)) return 'desert'; return c === 'cold' || c === 'hills' ? 'high' : c === 'plains' ? 'plains' : c === 'northeast' ? 'east' : c === 'west' || c === 'southeast' ? 'coast' : 'middle'; };
export const parts = (m: number) => [LANDED, SOFT, FIELD_HIT, ALL].filter(b => m & b).length;
/** adds what this landing earned. New places give most */
export function mark(book: Record<string, Stamp>, id: string, day: number, l: { soft: boolean; onField: boolean }, sights: boolean): { fresh: boolean; full: boolean; points: number } {
  const was = book[id]?.m ?? 0, m = was | LANDED | (l.soft ? SOFT : 0) | (l.onField ? FIELD_HIT : 0) | (sights ? ALL : 0); book[id] = { m, day: book[id]?.day ?? day }; const full = m === 15 && was !== 15; return { fresh: !was, full, points: (was ? 0 : 30) + (full ? 50 : 0) };
}
export const RANKS = [1, 5, 15, 30, 60, 100];
export const rank = (n: number) => RANKS.filter(r => n >= r).length;
const rad = Math.PI / 180;
export const km = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => { const s = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2; return Math.round(12742 * Math.asin(Math.sqrt(Math.min(1, s)))); };
/** the nearest places without a stamp */
export const nextPlaces = <T extends { id: string; lat: number; lon: number }>(l: T[], here: string, book: Record<string, Stamp>, n = 3): (T & { km: number })[] => { const h = l.find(q => q.id === here) ?? l[0]; return l.filter(q => q.id !== here && !book[q.id]).map(q => ({ ...q, km: km(h, q) })).sort((a, b) => a.km - b.km).slice(0, n); };
export const readStamps = (v: unknown): Record<string, Stamp> => { const o: Record<string, Stamp> = {}; if (v && typeof v === 'object' && !Array.isArray(v)) for (const [k, q] of Object.entries(v).slice(0, 300)) { const m = (q as Stamp | null)?.m, d = (q as Stamp | null)?.day; if (/^[a-z0-9-]{2,40}$/.test(k) && Number.isInteger(m) && m! > 0 && m! < 16 && m! & 1) o[k] = { m: m!, day: Number.isInteger(d) && d! > 0 && d! < 1e6 ? d! : 0 }; } return o; };
