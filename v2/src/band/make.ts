// Works the instruments out away from the game, so the picture never stops for them.
import { SYN, SYN2 } from './synth.ts';
export const ALL = ['pink', 'hall', 'tanpura', 'santoor', 'sitar1', 'sitar2', 'na', 'tin', 'te', 'ge', 'ke', 'cricket', 'cowbell', 'dhol', 'tilli'];
export const make = (n: string) => SYN2[n]?.() ?? [SYN[n]()];
if (typeof document === 'undefined' && typeof self !== 'undefined' && 'postMessage' in self) for (const n of ALL) { const ch = make(n); (self as any).postMessage({ n, ch }, ch.map(c => c.buffer)); }
