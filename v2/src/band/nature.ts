// What you would hear where you stand: which birds, crickets, frogs, water and village sounds, from the place, the season,
// the weather and the hour. Rules only, no sound here, so tests can read them. The koel calls from about March to August.
import type { Climate, Hour, Kind, Season } from '../game/weather.ts';
export type Bird = 'cuckoo' | 'barbet' | 'copper' | 'thrush' | 'koel' | 'bulbul' | 'crow' | 'peacock' | 'chough' | 'owl';
export type Beast = 'dog' | 'cow' | 'goat' | 'rooster' | 'camel' | 'cycle';
export type Scene = { climate: Climate; season: Season; kind: Kind; hour: Hour; alt: number };
export type Water = { d: number; x: number; z: number; how: 'brook' | 'lake' | 'sea' } | null;
const WET: Kind[] = ['rain', 'storm', 'snow'];
export function birds(s: Scene): Bird[] {
  if (WET.includes(s.kind)) return []; const c = s.climate, loud = s.season === 'summer' || s.season === 'rains'; if (c === 'cold' || s.alt > 3300) return s.hour === 'night' ? [] : ['chough']; if (s.hour === 'night') return ['owl'];
  if (c === 'hills' || s.alt > 1300) return loud ? ['cuckoo', 'barbet', 'thrush', 'thrush', 'bulbul'] : ['thrush', 'bulbul', 'bulbul']; if (c === 'northeast') return loud ? ['cuckoo', 'barbet', 'bulbul', 'bulbul'] : ['bulbul', 'barbet'];
  if (c === 'desert') return loud ? ['peacock', 'peacock', 'bulbul', 'crow'] : ['bulbul', 'crow', 'peacock']; const l: Bird[] = loud ? ['koel', 'koel', 'bulbul', 'copper', 'crow'] : ['bulbul', 'bulbul', 'crow']; if (s.season === 'rains' && c !== 'southeast') l.push('peacock'); return l;
}
/** how loud the crickets and the frogs are, 0 to 1 */
export function choir(s: Scene, nearWater: boolean) {
  const cold = s.climate === 'cold' || s.alt > 2600 || s.kind === 'snow' || (s.season === 'winter' && (s.climate === 'hills' || s.alt > 1300)), late = s.hour === 'night' ? 1 : s.hour === 'evening' ? 0.5 : 0;
  return { cricket: cold || s.kind === 'storm' ? 0 : late * (s.kind === 'rain' ? 0.4 : 1), frog: cold || s.climate === 'desert' || s.season !== 'rains' ? 0 : (s.kind === 'rain' ? 0.8 : late * 0.8) * (nearWater ? 1 : 0.4) };
}
export function beasts(s: Scene): Beast[] {
  if (s.kind === 'storm') return []; if (s.hour === 'night') return ['dog']; const l: Beast[] = s.hour === 'morning' ? ['rooster', 'rooster', 'cow', 'dog'] : ['dog', 'cow', 'cycle']; if (s.climate === 'hills' || s.climate === 'cold' || s.climate === 'desert') l.push('goat'); if (s.climate === 'desert') l.push('camel'); return l;
}
type Ground = { wet(x: number, z: number): boolean; height(x: number, z: number): number };
/** the nearest water in earshot, and whether it is a stream, a still lake or the sea */
export function water(L: Ground, x: number, z: number): Water {
  for (const d of [0, 25, 60, 110, 180, 280, 420]) for (let i = 0; i < (d ? 16 : 1); i++) { const a = i / 16 * 6.2832, wx = x + Math.sin(a) * d, wz = z + Math.cos(a) * d; if (!L.wet(wx, wz)) continue;
    let n = 0; for (let k = 0; k < 8; k++) { const b = k / 8 * 6.2832; if (L.wet(wx + Math.sin(b) * 700, wz + Math.cos(b) * 700)) n++; } return { d, x: wx, z: wz, how: n >= 3 ? L.height(wx, wz) < 4 ? 'sea' : 'lake' : 'brook' }; }
  return null;
}
