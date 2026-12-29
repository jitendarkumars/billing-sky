// A photo as a recipe: where the camera stood, where it looked, and the light. A friend's game draws the view again from
// these numbers, so no picture and nothing about the person who took it is ever in the link. No drawing here.
import { HOURS, SEASONS, type Hour, type Season } from './weather.ts';
/** the sky a link can carry. A thunderstorm moves, so its photos travel as rain */
export const SKIES = ['clear', 'cloudy', 'mist', 'rain', 'snow'] as const, TINTS = ['plain', 'warm', 'vivid', 'soft', 'old', 'mono'] as const, CUTS = ['full', 'square', 'card'] as const;
export type Shot = { place: string; x: number; y: number; z: number; yaw: number; pitch: number; fov: number; wide: number; look: typeof TINTS[number]; frame: typeof CUTS[number]; season: Season; kind: typeof SKIES[number]; hour: Hour; /** where the pilot stood, or flew */ mx: number; my: number; mz: number; air: boolean };
/** what is in the picture just taken, or in the view right now */
export type Facts = Omit<Shot, 'kind'> & { kind: typeof SKIES[number] | 'storm'; seen: { id: string; d: number }[]; pilot: boolean; /** camera height over the ground */ up: number };

const LISTS = [TINTS, CUTS, SEASONS, SKIES, HOURS] as const;
// each number: how finely it is kept, and the smallest and largest it can honestly be
const NUMS: [keyof Shot, number, number, number][] = [['x', 10, -20000, 20000], ['y', 10, -600, 12000], ['z', 10, -20000, 20000], ['yaw', 1000, -3.142, 3.142], ['pitch', 1000, -1.571, 1.571], ['fov', 1, 12, 80], ['wide', 100, 0.35, 3], ['mx', 1, -20000, 20000], ['my', 1, -600, 12000], ['mz', 1, -20000, 20000]];
const sum = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
/** a short name for a link, to remember which ones were tried */
export const tagOf = (code: string) => sum(code).toString(36);

export function pack(s: Shot): string {
  const n = NUMS.map(([k, m, lo, hi]) => Math.round(Math.max(lo, Math.min(hi, s[k] as number)) * m).toString(36)), l = [s.look, s.frame, s.season, s.kind, s.hour].map((v, i) => Math.max(0, (LISTS[i] as readonly string[]).indexOf(v))).join('');
  const t = ['1', s.place, ...n, l + (s.air ? 1 : 0)].join('_'); return t + '_' + (sum(t) % 46656).toString(36);
}
/** reads a link. Anything out of place, and there is no photo: a link is written by a stranger */
export function unpack(code: string | null): Shot | null {
  if (!code || code.length > 160) return null; const p = code.split('_'); if (p.length !== 14 || p[0] !== '1' || !/^[a-z0-9-]{2,40}$/.test(p[1]) || !/^[0-9]{6}$/.test(p[12])) return null;
  if ((sum(p.slice(0, 13).join('_')) % 46656).toString(36) !== p[13]) return null; const o: Record<string, unknown> = { place: p[1] };
  for (let i = 0; i < NUMS.length; i++) { const [k, m, lo, hi] = NUMS[i], q = p[i + 2]; if (!/^-?[0-9a-z]{1,6}$/.test(q)) return null; const v = parseInt(q, 36) / m; if (!Number.isFinite(v) || v < lo - 0.001 || v > hi + 0.001) return null; o[k] = v; }
  const w = LISTS.map((l, i) => (l as readonly string[])[+p[12][i]]); if (w.some(v => v === undefined) || +p[12][5] > 1) return null; [o.look, o.frame, o.season, o.kind, o.hour] = w; o.air = p[12][5] === '1';
  const s = o as Shot; return Math.hypot(s.x - s.mx, s.y - s.my, s.z - s.mz) > 320 ? null : s;   // the camera never goes far from the pilot
}
