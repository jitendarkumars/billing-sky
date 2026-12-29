// Getting across water: where you may swim, where only a boat goes, and the sacred lakes nobody enters. No drawing, so tests can use it.
import { isHoly, QUIET, type Land, type Sight } from '../core/land.ts';
import type { Roads } from '../core/roads.ts';
import type { Blocks } from './blocks.ts';

/** open: swim or row; bridge: a road crosses here, so you walk; croc: a boat only; sacred: neither */
export type Water = 'open' | 'bridge' | 'croc' | 'sacred';
/** how far such a sight speaks for the water round it, and how high a ledge you can climb from the water */
const ROUND = 900, LEDGE = 3.4, EDGE = 7600;
/** lakes and tanks people hold sacred. Boats and bathers are part of the Sangam itself, so it is not one of them */
export const sacredLake = (p: Sight) => /golden temple|hemkund|mansarovar|rakshas/i.test(p.name) || p.kind === 'lake' && (isHoly(p) || QUIET.test(p.name)) && !/sangam/i.test(p.name);
const crocs = (p: Sight) => /crocod/i.test(p.note) && p.kind !== 'safari', WILD = ['sundarbans', 'jim-corbett', 'ranthambore-fort'];

export class Waters {
  private L: Land; private roads: Roads; private holy: Sight[]; private croc: Sight[]; private all: '' | 'croc' | 'sacred' = '';
  constructor(L: Land, roads: Roads) { const S = L.site, P = S?.places ?? []; this.L = L; this.roads = roads; this.holy = P.filter(sacredLake); this.croc = P.filter(crocs); if (S) this.all = S.id === 'mansarovar' ? 'sacred' : WILD.includes(S.id) ? 'croc' : ''; }
  /** what the water at a wet spot allows */
  at(x: number, z: number): Water {
    if (this.roads.away(x, z) < 5) return 'bridge'; if (this.all === 'sacred' || this.holy.some(p => Math.hypot(p.x - x, p.z - z) < ROUND)) return 'sacred';
    return this.all === 'croc' || this.croc.some(p => Math.hypot(p.x - x, p.z - z) < ROUND) ? 'croc' : 'open';
  }
  /** room for a boat: open water all round, not a waterfall, not sacred */
  floats(x: number, z: number, B: Blocks | null, r = 4) {
    const { L } = this, y = L.height(x, z); if (!L.wet(x, z) || Math.max(Math.abs(x), Math.abs(z)) > EDGE) return false;
    for (let k = 0; k < 8; k++) { const a = k * 0.785, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (!L.wet(X, Z) || Math.abs(L.height(X, Z) - y) > r * 0.25 || B?.wall(X, Z, y)) return false; }
    return !B?.wall(x, z, y) && this.at(x, z) !== 'sacred';
  }
  /** the nearest place to step into a boat, pointing out over the water */
  mooring(x: number, z: number, B: Blocks | null, reach = 45): { x: number; z: number; h: number } | null {
    for (let r = 0; r <= reach; r += Math.max(4, r * 0.05)) { const n = r ? Math.max(16, Math.min(72, Math.round(r / 3))) : 1; for (let k = 0; k < n; k++) { const a = k / n * 6.2832, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (!this.floats(X, Z, B)) continue; let h = a, far = -1; for (let j = 0; j < 16; j++) { const b = j / 16 * 6.2832; let d = 0; while (d < 240 && this.L.wet(X + Math.sin(b) * (d + 8), Z + Math.cos(b) * (d + 8)) && !B?.wall(X + Math.sin(b) * (d + 8), Z + Math.cos(b) * (d + 8), this.L.height(X, Z))) d += 8; const v = d + Math.cos(b - a) * 30; if (v > far) { far = v; h = b; } } return { x: X, z: Z, h }; } }
    return null;
  }
  /** where someone in a boat at x z can step out: dry ground, or a low ledge of a building that is not holy */
  ashore(x: number, z: number, h: number, B: Blocks | null, free: (x: number, z: number) => boolean, reach = 14): { x: number; z: number; y: number } | null {
    const { L } = this, y = L.height(x, z); for (let r = 1.5; r <= reach; r += 1) for (let k = 0; k < 24; k++) { const a = h + (k % 2 ? 1 : -1) * Math.ceil(k / 2) / 24 * 6.2832, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, g = L.height(X, Z), up = B?.ledge(X, Z, y, LEDGE) ?? null; if (up !== null) return { x: X, z: Z, y: up }; if (!L.wet(X, Z) && free(X, Z) && Math.abs(g - y) < LEDGE) return { x: X, z: Z, y: g }; }
    return null;
  }
}
