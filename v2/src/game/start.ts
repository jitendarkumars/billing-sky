// Where a game that begins on the ground sets you down: open ground a short way from the nearest sight, facing it.
import { FIELD, type Land } from '../core/land.ts'; import type { Ground } from './story.ts';
export const STARTS = ['wing', 'foot', 'board', 'cycle', 'scoot', 'bike', 'auto', 'jeep', 'car', 'hover'] as const; export type StartAs = (typeof STARTS)[number];
export type Spot = { x: number; z: number; h: number; to: string };
/** sights nobody walks to: far too high, or out on the water */
const FAR = /^(peak|pass|sea|water|lake|island|lakepalace|falls)$/, CLEAR = 150, LEVEL = 70;
/** dry ground without cliffs all the way, up to the last stretch in front of the sight */
function way(L: Land, x: number, z: number, X: number, Z: number) { const d = Math.hypot(X - x, Z - z), n = Math.ceil(d / 10); let was = L.height(x, z); for (let i = 1; i <= n && d * (1 - i / n) > 90; i++) { const a = x + (X - x) * i / n, b = z + (Z - z) * i / n, y = L.height(a, b); if (L.wet(a, b) || Math.abs(y - was) > 7) return false; was = y; } return true; }
export function groundStart(G: Ground, seen: readonly number[], driving: boolean): Spot {
  const L = G.L, S = L.site, H = L.height(FIELD.x, FIELD.z), holy = S?.places.filter(p => p.holy) ?? [], [from, to] = driving ? [240, 520] : [165, 420];
  if (S) {
    const list = S.places.map((p, i) => ({ p, d: Math.hypot(p.x - FIELD.x, p.z - FIELD.z) + (seen.includes(i) ? 1e5 : 0) })).filter(q => !FAR.test(q.p.kind) && Math.abs(L.height(q.p.x, q.p.z) - H) < LEVEL && q.d % 1e5 < 4000).sort((a, b) => a.d - b.d).slice(0, 4);
    for (const { p } of list) { const a0 = Math.atan2(FIELD.x - p.x, FIELD.z - p.z);
      for (let r = from; r < to; r += 15) for (let k = 0; k < 24; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) / 24 * 6.283, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
        if (!G.free(x, z, 3) || G.steep(x, z) > 1.2 || G.roads.away(x, z) < 8 || holy.some(q => Math.hypot(q.x - x, q.z - z) < CLEAR) || !way(L, x, z, p.x, p.z) || !roomy(G, x, z) || !G.out(x, z)) continue;
        return { x, z, h: Math.atan2(p.x - x, p.z - z), to: p.name }; } }
  }
  const [x, z] = G.room(FIELD.x, FIELD.z, 30, 400); return { x, z, h: Math.atan2(FIELD.x - x, FIELD.z - z), to: '' };
}
function roomy(G: Ground, x: number, z: number) { for (let j = 0; j < 8; j++) { const b = j / 8 * 6.283; if (!G.free(x + Math.sin(b) * 5, z + Math.cos(b) * 5)) return false; } return true; }
