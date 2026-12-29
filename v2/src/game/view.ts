// Can this be seen from there? Hills and buildings in between hide it. No drawing here, so tests can use it.
import { LAUNCH, type Land } from '../core/land.ts';
import type { Blocks } from './blocks.ts';
import type { Ground } from './story.ts';
/** a few sights stand some way from their point on the map: where the thing to look at really is */
const REAL: Record<string, [number, number]> = { 'howrah-bridge:0': [-920, 15], 'living-root-bridges:0': [328, 129], 'dudhsagar-falls:0': [-527, 42], 'bogibeel-bridge:0': [-367, -1494] };
/** the side worth looking at, where it is not the one facing the launch */
const FACE: Record<string, number> = { 'hawa-mahal:0': -1.57 };
/** what a camera should look for at a sight: its middle, and how tall it is */
export function mark(L: Land, blocks: Blocks | null, i: number): { x: number; z: number; tall: number; front: number } { const S = L.site!, s = S.places[i], [x, z] = REAL[S.id + ':' + i] ?? [s.x, s.z]; return { x, z, tall: Math.max(14, (blocks?.peak(x, z, 40) ?? 0) - L.height(x, z)), front: FACE[S.id + ':' + i] ?? Math.atan2(LAUNCH.x - x, LAUNCH.z - z) }; }
/** looks at the foot, the middle and the top of a sight `tall` metres high. The last part of the way is the sight itself, so walls there do not hide it */
export function sees(L: Land, blocks: Blocks | null, ex: number, ey: number, ez: number, x: number, z: number, tall: number, part = 0.6): boolean {
  const g = L.height(x, z), d = Math.hypot(x - ex, z - ez); next: for (const h of tall > 24 ? [14, tall * 0.55, tall * 0.92] : [Math.max(6, Math.min(14, tall * 0.9))]) {
    const y = g + h; for (let k = 0.04; k < 0.93; k += 0.04) if (L.height(ex + (x - ex) * k, ez + (z - ez) * k) > ey + (y - ey) * k) continue next;
    if (blocks) for (let s = 1.5; s < d * part; s += 1.3) { const k = s / d; if (blocks.hit(ex + (x - ex) * k, ey + (y - ey) * k, ez + (z - ez) * k)) continue next; } return true;
  } return false;
}
/** open ground with a clear view of a sight, far enough back to fit it in */
export function stand(G: Ground, { x, z, tall, front }: ReturnType<typeof mark>, from: number, to: number): [number, number] | null {
  for (const part of [0.8, 0.6]) for (const turn of [5, 24]) for (let r = Math.max(from, Math.min(tall * 1.9, to * 0.7)); r <= to; r += 13) for (let k = 0; k < turn; k++) { const a = front + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.2618, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (!G.free(X, Z, 1.2) || G.steep(X, Z) > 3) continue; const bx = X + Math.sin(a) * 6, bz = Z + Math.cos(a) * 6, y = G.L.height(X, Z) + 2.6; if (!G.blocks?.hit(bx, y, bz) && sees(G.L, G.blocks, X, y, Z, x, z, tall, part)) return [X, Z]; } return null;
}
