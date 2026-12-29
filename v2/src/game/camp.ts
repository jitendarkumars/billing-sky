// Your own flying camp at Bir: points buy things for it, and pilots who stay leave points, once a day.
import type { More } from './more.ts';
type Own = More['camp'];
export const ITEMS = [{ id: 'fire', cost: 80 }, { id: 'tea', cost: 150 }, { id: 'sock', cost: 100 }, { id: 'garden', cost: 120 }, { id: 'tent2', cost: 200 }, { id: 'lamps', cost: 160 }, { id: 'work', cost: 300 }, { id: 'board', cost: 120 }, { id: 'solar', cost: 350 }, { id: 'dog', cost: 180 }] as const;
export type Item = typeof ITEMS[number]['id'];
/** points are never taken away, so wings stay yours; the camp only remembers what it has used */
export const purse = (points: number, c: Own) => Math.max(0, points - c.spent);
export function buy(points: number, c: Own, id: string): boolean { const q = ITEMS.find(i => i.id === id); if (!q || c.built.includes(id) || purse(points, c) < q.cost) return false; c.built.push(id); c.spent += q.cost; return true; }
export const beds = (c: Own) => 1 + Math.floor(c.built.length / 2) + (c.built.includes('tent2') ? 1 : 0);
/** who came since yesterday: nothing on a day already counted, and no more for days away */
export function morning(c: Own, day: number): { n: number; pts: number } | null { if (!c.built.length || day <= c.day) return null; c.day = day; const n = beds(c); c.guests += n; return { n, pts: n * 10 + (c.built.includes('tea') ? 10 : 0) }; }
