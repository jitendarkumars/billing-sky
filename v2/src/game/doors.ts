// What you can go into or join where you stand: temples, forts and festivals. Nothing here draws.
import { isHoly, type Sight } from '../core/land.ts';
type Spot = { id: string; n: string; p: string; i: number; also?: [string, number][] }; type Book = { temples: (Spot & { g: string })[]; fests: Spot[]; halls: Spot[] };
/** whether this room is entered from a sight on the map of that area */
export const isIn = (I: { p: string; also?: [string, number][] }, area: string) => I.p === area || !!I.also?.some(a => a[0] === area);
export type Door = { id: string; n: string; i: number; d: number; kind: 'temple' | 'guru' | 'hall' | 'fest' };
export const NEAR = 170; const LOOK = 110, GRAND = /fort|palace|haveli|tomb|caves/;
/** everything that can be entered or joined in this area, nearest first */
export function doorsOf(place: string, places: Sight[], B: Book, x: number, z: number): Door[] {
  const of = (l: Spot[], pre: string, kind: (q: any) => Door['kind']) => l.flatMap((q): Door[] => { const i = q.p === place ? q.i : q.also?.find(a => a[0] === place)?.[1] ?? -1, s = places[i]; return s ? [{ id: pre + q.id, n: q.n, i, d: Math.hypot(s.x - x, s.z - z), kind: kind(q) }] : []; });
  return [...of(B.temples, 't:', q => q.g === 'sikh' || q.g === 'buddhist' || q.g === 'dhyana' ? 'guru' : 'temple'), ...of(B.halls, 'i:', () => 'hall'), ...of(B.fests, 'f:', () => 'fest')].sort((a, b) => a.d - b.d);
}
/** what to offer here: a door to go in, a festival to join (or a second door at the same spot, as at Ellora), or a building that is only seen from outside, with the nearest door from it */
export function here(places: Sight[], all: Door[], x: number, z: number): { door: Door | null; also: Door | null; bare: number; next: Door | null } {
  let door = all.find(q => q.kind !== 'fest' && q.d < NEAR) ?? null, fest = all.find(q => q.kind === 'fest' && q.d < NEAR) ?? null; const best = Math.min(door?.d ?? 1e9, fest?.d ?? 1e9);
  // of two neighbours the one you are at counts; both show only when they share the spot
  if (door && fest && Math.abs(door.d - fest.d) > 60) { if (door.d < fest.d) fest = null; else door = null; }
  let bare = -1, d = Math.min(LOOK, best); places.forEach((s, i) => { const e = Math.hypot(s.x - x, s.z - z); if (e < d && (isHoly(s) || GRAND.test(s.kind))) { d = e; bare = i; } });
  return bare >= 0 ? { door: null, also: null, bare, next: all[0] ?? null } : { door, also: fest ?? all.find(q => door && q !== door && q.i === door.i) ?? null, bare, next: null };
}
