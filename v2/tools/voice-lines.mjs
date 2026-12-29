// Lists every line the narrator can say, by the game's own rules. Used by tools/record-voice.py and by the tests.
//   node tools/voice-lines.mjs > lines.json
import { readFileSync, readdirSync } from 'node:fs';
import * as T from '../src/game/telling.ts';
import { DEITY, END, OPEN, RIGHT, WRONG } from '../src/tales/narrate.ts';
const P = new URL('../public/', import.meta.url), json = f => JSON.parse(readFileSync(new URL(f, P), 'utf8'));
export function allLines() {
  const B = json('rites/index.json'), H = json('rites/hi.json'), out = new Map(), miss = new Set(), hi = t => { if (!H[t]) miss.add(t); return H[t] ?? t; }, add = l => { for (const q of l) { const k = T.key(q.t[0]), o = out.get(k); if (o && o.en !== q.t[0]) throw new Error('two lines share a name: ' + o.en + ' / ' + q.t[0]); if (!o) out.set(k, { k, en: q.t[0], hi: q.t[1] }); } };
  for (const t of B.temples) { add(T.templeOpens(t, hi)); t.steps.forEach((_, i) => add(T.templeStep(t, i, hi))); add(T.templeEnds(t)); }
  for (const f of B.fests) { add(T.festOpens(f, hi)); f.steps.forEach((_, i) => add(T.festStep(f, i, hi))); add(T.festEnds()); }
  for (const I of json('insides/index.json')) { const W = json(`insides/${I.id}.json`).words; add(T.hallOpens(I, W)); for (const s of W.see) add(T.hallSees(W, s.id)); add(T.hallAsks(W)); add(T.hallTells(W, true)); add(T.hallTells(W, false)); add(T.hallEnds(I.kind)); if (!OPEN[I.id]) miss.add('opening of ' + I.id); }
  add([RIGHT, WRONG, ...Object.values(END), ...DEITY.map(d => d[1])].map(t => ({ t }))); return { lines: [...out.values()], miss: [...miss] };
}
export const recorded = lang => { try { return new Set(readdirSync(new URL(`voice/${lang}/`, P)).filter(f => f.endsWith('.m4a')).map(f => f.slice(0, -4))); } catch { return new Set(); } };
if (process.argv[1]?.endsWith('voice-lines.mjs')) { const { lines, miss } = allLines(); if (miss.length) console.error('no Hindi:', miss); console.log(JSON.stringify(lines)); }
