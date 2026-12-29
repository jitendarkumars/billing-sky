// Can someone standing here walk away? Used so that nobody is ever set down inside a yard with walls all round.
import type { Land } from '../core/land.ts'; import type { Blocks } from './blocks.ts'; import type { Waters } from './water.ts';
export type Field = { L: Land; blocks: Blocks | null; water?: Waters | null; solids?: { x: number; z: number; r: number; top: number }[] };
const C = 2, W = 2048;
/** the nearest open ground round a sight from which you can really walk (or, when `dry`, drive) away: never inside a walled yard */
export function outdoors(F: Field, G: { free(x: number, z: number, gap?: number): boolean; steep(x: number, z: number): number; top(x: number, z: number): number }, cx: number, cz: number, from: number, to = 900, dry = false): [number, number] | null {
  const yards = new Set<string>(), key = (x: number, z: number) => Math.round(x / 4) + ',' + Math.round(z / 4);
  for (const steep of [1.6, 4]) for (let r = from; r < to; r += 12) for (let k = 0; k < 18; k++) { const a = (k % 2 ? 1 : -1) * Math.ceil(k / 2) / 18 * 6.283, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (!G.free(x, z, dry ? 2 : 0.6) || G.steep(x, z) > steep || yards.has(key(x, z))) continue; const w = wander(F, x, z, G.top(x, z), 500, 60000, dry); if (w.out) return [x, z]; for (const s of w.seen.keys()) yards.add(key(...w.at(s))); }
  return null;
}
/** walks outwards from a point the way a player does (steps up, never through walls); `out` when it gets `far` metres away. `seen` holds every spot reached */
export function wander(F: Field, x: number, z: number, y: number, far = 500, most = 60000, dry = false): { out: boolean; seen: Map<number, number>; at: (k: number) => [number, number] } {
  const { L, blocks: B, water } = F, seen = new Map<number, number>(), at = (k: number): [number, number] => [x + ((k / W | 0) - W / 2) * C, z + (k % W - W / 2) * C], rings: number[][] = [], start = W / 2 * W + W / 2; seen.set(start, y); rings[0] = [start]; let low = 0;
  const near = (F.solids ?? []).filter(s => Math.hypot(s.x - x, s.z - z) < far + 20), shut = (X: number, Z: number, h: number) => { if (Math.abs(X) > 7600 || Math.abs(Z) > 7600 || B?.wall(X, Z, h)) return true; if (L.wet(X, Z)) { const w = water?.at(X, Z); if (w !== 'bridge' && (dry || w !== 'open')) return true; } return near.some(s => h < s.top && Math.hypot(s.x - X, s.z - Z) < s.r + 0.45); };
  // the farthest spot reached so far goes first, so open ground is recognised at once
  for (let n = 0; n < most;) {
    while (rings.length && !rings[rings.length - 1]?.length) rings.pop(); if (!rings.length) return { out: false, seen, at }; low = rings.length - 1; const k = rings[low].pop()!, h = seen.get(k)!, [X, Z] = at(k); n++;
    if (Math.hypot(X - x, Z - z) >= far) return { out: true, seen, at };
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = k + a * W + b; if (seen.has(j)) continue; let hy = h, ok = true; for (const f of [0.25, 0.5, 0.75, 1]) { const px = X + a * C * f, pz = Z + b * C * f; if (shut(px, pz, hy)) { ok = false; break; } hy = Math.max(L.height(px, pz), B?.floor(px, pz, hy) ?? -1e9); } if (!ok) continue; seen.set(j, hy); const [p, q] = at(j), r = Math.hypot(p - x, q - z) / 8 | 0; (rings[r] ??= []).push(j); }
  }
  return { out: false, seen, at };
}
/** knows whether you are shut in where you stand. It looks round once for each yard and again only after you have moved on, so it costs next to nothing */
export class Yard {
  private F: () => Field; private yard: { seen: Map<number, number>; x: number; z: number; y: number } | null = null; private free: [number, number] | null = null; looks = 0;
  constructor(F: () => Field) { this.F = F; }
  private inside(x: number, z: number) { const q = this.yard; if (!q) return false; const i = Math.round((x - q.x) / C) + W / 2, j = Math.round((z - q.z) / C) + W / 2; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (q.seen.has((i + a) * W + j + b)) return true; return false; }
  shut(x: number, z: number, y: number, pushing = false): boolean {
    if (this.free && Math.hypot(x - this.free[0], z - this.free[1]) < (pushing ? 3 : 25)) return false; if (this.inside(x, z)) return true;
    this.looks++; const w = wander(this.F(), x, z, y, 500, 24000); this.yard = w.out || w.seen.size >= 24000 ? null : { seen: w.seen, x, z, y }; this.free = this.yard ? null : [x, z]; return !!this.yard;
  }
}
