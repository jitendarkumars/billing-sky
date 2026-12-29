// The narrator: every visit is told from start to end in both languages, and every line has its recording.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, statSync } from 'node:fs';
import * as T from '../src/game/telling.ts'; import { OPEN } from '../src/tales/narrate.ts'; import { allLines, recorded } from '../tools/voice-lines.mjs'; import { Narrator } from '../src/narrator.ts';
const P = new URL('../public/', import.meta.url), J = f => JSON.parse(readFileSync(new URL(f, P), 'utf8')), B = J('rites/index.json'), H = J('rites/hi.json'), hi = t => H[t] ?? t, halls = J('insides/index.json'), { lines, miss } = allLines();
test('every line is written in English and Hindi', () => {
  assert.deepEqual(miss, []); for (const l of lines) { assert.ok(l.en.length > 1 && l.hi.length > 1, l.en); if (l.hi !== 'Palace of Winds') assert.match(l.hi, /[\u0900-\u097f]/, l.en); assert.doesNotMatch(l.en, /[\u0900-\u097f]/); assert.ok(l.en.length < 420, l.en); }
});
test('every line has its own small recording in both languages, and none is left over', () => {
  let total = 0; for (const lang of ['en', 'hi']) { const have = recorded(lang); assert.deepEqual(lines.filter(l => !have.has(l.k)).map(l => l.en), [], lang); assert.equal(have.size, lines.length, lang);
    for (const l of lines) { const b = readFileSync(new URL(`voice/${lang}/${l.k}.m4a`, P)); assert.equal(b.toString('latin1', 4, 8), 'ftyp'); total += b.length; assert.ok(b.length > 2500 && b.length < 140000, `${lang} ${l.k} ${b.length}`); } }
  assert.ok(total < 45e6, 'all voices: ' + total);
});
test('a visit opens with the place, tells the whole story, and is silent for prayer', () => {
  for (const t of B.temples) { const said = [...T.templeOpens(t, hi), ...t.steps.flatMap((_, i) => T.templeStep(t, i, hi)), ...T.templeEnds(t)].map(l => l.t[0]); for (const s of [t.who, ...t.t, ...t.steps.map(q => q[1])]) assert.ok(said.includes(s), t.id + ': ' + s); assert.ok(T.templeOpens(t, hi).length > 1, t.id); }
  for (const f of B.fests) { const said = [...T.festOpens(f, hi), ...f.steps.flatMap((_, i) => T.festStep(f, i, hi))].map(l => l.t[0]); for (const s of [f.n, f.why, f.fact]) assert.ok(said.includes(s), f.id); }
  for (const I of halls) assert.ok(OPEN[I.id], I.id); const g = B.temples.find(t => t.n === 'Golden Temple'), d = B.temples.find(t => t.g === 'dhyana'); assert.ok(T.templeHush(g, g.steps.findIndex(s => s[0] === 'kirtan'))); assert.ok(T.templeHush(d, 1)); assert.ok(!T.templeHush(g, 0));
});
// a stand-in for the browser's sound, where time passes only when told to
function stage(files = true) {
  let now = 0; const live = []; globalThis.document = { hidden: false }; globalThis.addEventListener = () => { }; globalThis.window = { speechSynthesis: null };
  globalThis.fetch = async () => ({ ok: files, headers: { get: () => 'audio/mp4' }, arrayBuffer: async () => new ArrayBuffer(8) });
  const param = { value: 1, setTargetAtTime() { } }, c = { get currentTime() { return now; }, decodeAudioData: async () => ({ duration: 3 }), createGain: () => ({ gain: param, connect: o => o }), createBufferSource: () => { const s = { buffer: null, onended: null, connect: o => o, start(_, from) { s.end = now + 3 - from; live.push(s); }, stop() { live.splice(live.indexOf(s), 1); } }; return s; } };
  const pass = async s => { for (let t = 0; t < s; t += 0.1) { now += 0.1; for (const q of [...live]) if (now >= q.end) { live.splice(live.indexOf(q), 1); q.onended?.(); } await new Promise(r => setTimeout(r, 12)); } };
  const shown = [], o = { desk: () => ({ c, out: {} }), base: 'http://x/', lang: () => 0, on: () => o.yes, yes: true, show: t => shown.push(t) }; const N = new Narrator(o); N.rest = 0.012; return { N, o, live, pass, shown };
}
const L = (s, x = {}) => ({ t: [s, s], ...x });
test('lines follow one another, one voice at a time; a story cut short is told later; a reason is given once', async () => {
  const { N, live, pass, shown } = stage(); N.tell([L('name', { story: 1 }), L('tale', { story: 1 }), L('shoes'), L('why', { once: 1 })], { fresh: true }); await pass(4.5); assert.deepEqual(N.said.map(s => s[0]), ['name', 'tale']); assert.ok(shown.includes('name')); assert.equal(live.length, 1);
  N.hush(); await pass(1); assert.equal(live.length, 0); N.tell([L('bell'), L('why', { once: 1 })], { stories: true }); await pass(14); assert.deepEqual(N.said.map(s => s[0]), ['name', 'tale', 'bell', 'why', 'tale']);
  N.tell([L('bow'), L('why', { once: 1 })]); await pass(5); assert.equal(N.said.at(-1)[0], 'bow'); assert.equal(N.state.now, null);
});
test('a pause holds the voice and it goes on from there; turning it off or leaving stops it', async () => {
  const { N, o, live, pass } = stage(); N.tell([L('a'), L('b')], { fresh: true }); await pass(1.5); N.hold(true); assert.equal(live.length, 0); await pass(2); assert.equal(N.said.length, 1); N.hold(false); assert.equal(live.length, 1); await pass(2.6); assert.deepEqual(N.said.map(s => s[0]), ['a', 'b']);
  o.yes = false; N.hold(false); assert.equal(live.length, 0); N.tell([L('c')]); await pass(1); assert.equal(N.said.length, 2); o.yes = true; N.tell([L('d'), L('e')]); await pass(1); N.leave(); await pass(4); assert.equal(live.length, 0); assert.equal(N.said.at(-1)[0], 'd');
});
test('with no recording and no voice on the device, the words are still shown and the visit goes on', async () => {
  const { N, pass, shown } = stage(false); N.tell([L('Somnath', { story: 1 }), L('shoes'), L('why')], { fresh: true }); await pass(20); assert.deepEqual(N.said.map(s => s[1]), ['none', 'none', 'none']); assert.ok(shown.includes('Somnath'));
});
