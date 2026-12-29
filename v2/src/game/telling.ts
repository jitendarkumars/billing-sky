// What the narrator says, and when: arriving, each thing you do and why, what you see inside a palace, the guide's question and
// a closing line. No sound here, so tests and the tool that records the voice use the same rules as the game.
import { DEITY, END, OPEN, RIGHT, WRONG } from '../tales/narrate.ts';
import { HUSHED, type Hall, type Inside, type Two } from './inside.ts';
import type { Fest, Temple } from './rites.ts';

/** story: not on the screen, so it is shown as a caption, and kept for later if you move on; once: a reason you need hear only once a day out */
export type Line = { t: Two; story?: 1; once?: 1 };
export type InHindi = (t: string) => string;
/** the name of a line's recording, from its English words */
export function key(t: string) { let a = 0x811c9dc5, b = 0x1b873593; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 15; } return (a >>> 0).toString(36).padStart(7, '0') + (b >>> 0).toString(36).padStart(7, '0'); }

const still = (kind: string) => HUSHED.includes(kind);
const two = (t: string, hi: InHindi): Two => [t, hi(t)], story = (t: Two): Line => ({ t, story: 1 });

export function templeOpens(T: Temple, hi: InHindi): Line[] {
  const more = T.t.length ? [two(T.t[0], hi)] : DEITY.filter(([k]) => k.test(T.who)).slice(0, 1).map(q => q[1]); return [...(T.who.startsWith(T.n) ? [T.who] : [T.n, T.who]).map(t => two(t, hi)), ...more].map(story);
}
/** what to do and why; the rest of the temple's story comes when you stand before the deity */
export function templeStep(T: Temple, i: number, hi: InHindi): Line[] {
  const [id, t, w] = T.steps[i]; return [{ t: two(t, hi) }, ...(w ? [{ t: two(w, hi), once: 1 as const }] : []), ...(id === 'darshan' ? T.t.slice(1).map(q => story(two(q, hi))) : [])];
}
/** while you listen to kirtan, or sit in silence, nobody talks */
export const templeHush = (T: Temple, i: number) => { const id = T.steps[i][0]; return id === 'kirtan' || id === 'aarti' || id === 'darshan' && (T.g === 'buddhist' || T.g === 'dhyana' || T.g === 'sikh') || id === 'bless' && T.g === 'sikh'; };
export const templeEnds = (T: Temple): Line[] => [story(END[T.g === 'sikh' ? 'sikh' : T.g === 'jain' ? 'jain' : T.g === 'hindu' ? 'hindu' : 'still'])];

export const festOpens = (F: Fest, hi: InHindi): Line[] => [F.n, F.why].map(t => story(two(t, hi)));
export function festStep(F: Fest, i: number, hi: InHindi): Line[] { const s = F.steps[i]; return [{ t: two(s.t, hi) }, ...(s.w ? [{ t: two(s.w, hi), once: 1 as const }] : []), ...(i === Math.min(1, F.steps.length - 1) ? [story(two(F.fact, hi))] : [])]; }
export const festHush = (F: Fest, i: number) => ['sit', 'quiet', 'dua'].includes(F.steps[i].pose ?? '');
export const festEnds = (): Line[] => [story(END.fest)];

export const hallOpens = (I: Pick<Inside, 'id'>, W: Hall['words']): Line[] => [...(OPEN[I.id] ? [story(OPEN[I.id])] : []), { t: W.enter }];
export const hallSees = (W: Hall['words'], id: string): Line[] => { const s = W.see.find(q => q.id === id)!; return [{ t: s.t }, { t: s.x }]; };
export const hallAsks = (W: Hall['words']): Line[] => [{ t: W.q }];
export const hallTells = (W: Hall['words'], right: boolean): Line[] => right ? [{ t: RIGHT }, { t: W.why }] : [{ t: WRONG }, { t: W.a[0] }, { t: W.why }];
/** things you listen to, or sit still for */
export const hallHush = (act?: string) => ['echo', 'chime', 'notes', 'quiet', 'wind', 'water', 'qawwali'].includes(act ?? '');
export const hallEnds = (kind: string): Line[] => [story(END[still(kind) ? 'hush' : 'hall'])];
