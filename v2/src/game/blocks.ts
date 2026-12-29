// Walls, roofs and steps of a place: what you bump into, and what you can walk up. No drawing, so tests can use it.
import type { Land } from '../core/land.ts';
export type Block = { x: number; y: number; z: number; top: number; a: number; b: number; c: number; s: number; holy: boolean };
const C = 48;
export class Blocks {
  private cells = new Map<number, Block[]>(); count = 0;
  constructor(L: Land) {
    const S = L.site!, B = S.box, holy = S.places.filter(p => p.holy);
    for (let i = 0; i < S.boxes; i++) {
      const kind = B.kind[i] / 20; if (kind > 2.5) continue;   // cloth does not stop anyone
      const x = B.x[i] / 100, y = B.y[i] / 100, z = B.z[i] / 100, a = B.sx[i] / 100, b = B.sz[i] / 100, h = B.sy[i] / 50, g = L.height(x, z); if (y + h < g + 0.12 || Math.max(a, b) > 400) continue;
      const t = B.turn[i] / 65535 * 2 * Math.PI, q: Block = { x, y, z, top: y + h * (kind > 1.5 ? 0.6 : kind > 0.5 ? 0.7 : 1), a, b, c: Math.cos(t), s: Math.sin(t), holy: holy.some(p => Math.hypot(p.x - x, p.z - z) < 190) };
      this.count++; const rx = Math.abs(a * q.c) + Math.abs(b * q.s) + 1.5, rz = Math.abs(a * q.s) + Math.abs(b * q.c) + 1.5;
      for (let j = Math.floor((z - rz) / C); j <= Math.floor((z + rz) / C); j++) for (let k = Math.floor((x - rx) / C); k <= Math.floor((x + rx) / C); k++) { const key = j * 4096 + k; let l = this.cells.get(key); if (!l) this.cells.set(key, l = []); l.push(q); }
    }
  }
  private at(x: number, z: number) { return this.cells.get(Math.floor(z / C) * 4096 + Math.floor(x / C)); }
  private over(q: Block, x: number, z: number, r: number) { const dx = x - q.x, dz = z - q.z; return Math.abs(dx * q.c - dz * q.s) < q.a + r && Math.abs(dx * q.s + dz * q.c) < q.b + r; }
  /** what a flying pilot has struck, if anything. Paths, kerbs and low walls are let through */
  hit(x: number, y: number, z: number): Block | null { for (const q of this.at(x, z) ?? []) if (y < q.top - 1.3 && y + 1.6 > q.y && this.over(q, x, z, 0.8)) return q; return null; }
  /** does a wall stop someone walking here? Nobody climbs on a holy building */
  /** is anything standing within `r` metres? */
  crowd(x: number, z: number, y: number, r: number) { for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) for (let k = Math.floor((x - r) / C); k <= Math.floor((x + r) / C); k++) for (const q of this.cells.get(j * 4096 + k) ?? []) if (q.top > y + 0.3 && q.y < y + 3 && this.over(q, x, z, r)) return true; return false; }
  wall(x: number, z: number, y: number) { for (const q of this.at(x, z) ?? []) if (q.top > y + (q.holy ? 0.3 : 0.65) && q.y < y + 1.6 && this.over(q, x, z, 0.35)) return true; return false; }
  /** the highest point of what stands within `r` metres */
  peak(x: number, z: number, r: number) { let t = -1e9; for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) for (let k = Math.floor((x - r) / C); k <= Math.floor((x + r) / C); k++) for (const q of this.cells.get(j * 4096 + k) ?? []) if (q.top > t && this.over(q, x, z, r)) t = q.top; return t; }
  /** is there a roof or an upper floor above, or close by? */
  roof(x: number, z: number, y: number, r: number) { for (const q of this.at(x, z) ?? []) if (q.y > y + 1.5 && this.over(q, x, z, r)) return true; return false; }
  /** a low ledge to climb out of the water onto, or null. Never a holy building */
  ledge(x: number, z: number, y: number, up: number): number | null { let t = -1e9; for (const q of this.at(x, z) ?? []) if (q.top > y + 0.3 && this.over(q, x, z, 0.1)) { if (q.holy) return null; if (q.y < y + 1.6 && q.top > t) t = q.top; } return t > y && t <= y + up && !this.wall(x, z, t) ? t : null; }
  /** the highest step under your feet */
  floor(x: number, z: number, y: number) { let f = -1e9; for (const q of this.at(x, z) ?? []) if (q.top <= y + 0.66 && q.top > f && this.over(q, x, z, 0.1)) f = q.top; return f; }
}
