// The stories: every step has words in both languages, real places and people, and nothing loud at a holy place.
import test from 'node:test'; import assert from 'node:assert/strict'; import { gunzipSync } from 'node:zlib'; import { readFileSync } from 'node:fs';
import { BOOKS, TALES, WHO } from '../src/tales/index.ts';
const places = id => { const b = gunzipSync(readFileSync(new URL('../public/places/' + id + '.bin.gz', import.meta.url))); return JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0))).places; }, rites = JSON.parse(readFileSync(new URL('../public/rites/index.json', import.meta.url))).temples;
const SPOTS = ['launch', 'field', 'tea', 'gompa', 'trek'], two = (t, n) => { assert.ok(t?.length === 2 && t[0] && /[\u0900-\u097f]/.test(t[1]), n + ': both languages'); assert.ok(!/[\u0900-\u097f]/.test(t[0]), n); assert.ok(!/[—]/.test(t.join()), n + ': dash'); };
test('ids are different and every book has chapters in one run', () => { assert.equal(new Set(TALES.map(t => t.id)).size, TALES.length); assert.deepEqual(BOOKS.map((b, i) => TALES.filter(t => t.book === i).length), [8, 6, 6, 6]); for (const b of BOOKS) { two(b.t, b.id); two(b.about, b.id); two(b.end, b.id); } for (const w in WHO) two(WHO[w].name, w); });
for (const t of TALES) test('story ' + t.id, () => {
  const S = t.place === 'bir' ? [] : places(t.place); for (const k of ['where', 'title', 'about']) two(t[k], t.id); two(t.page.t, t.id); two(t.page.x, t.id); assert.ok(t.points > 0);
  assert.equal(t.steps[0].k, 'meet');
  t.steps.forEach((s, i) => {
    const n = t.id + ' ' + i; two(s.goal, n); assert.ok(s.goal[0].length < 62, n + ' goal too long'); const at = S.find(p => p.name === s.at);
    if (!['ask', 'choice', 'tune', 'gain', 'dist', 'game'].includes(s.k)) assert.ok(at || s.at === 'field' || s.at === 'launch' || t.place === 'bir' && SPOTS.includes(s.at), n + ' unknown spot ' + s.at);
    if (['chase', 'tail'].includes(s.k) && at) assert.ok(!at.holy && !['gompa', 'stupa', 'ghat'].includes(at.kind), n + ' chase at a holy place');
    for (const l of [...s.say ?? [], ...s.talk ?? [], ...(s.then ?? []).flat()]) { assert.ok(WHO[l[0]], n + ' who is ' + l[0]); two([l[1], l[2]], n); assert.ok(l[1].length < 150, n + ' long line'); }
    if (['meet', 'chase', 'lead', 'ask', 'choice'].includes(s.k)) assert.ok(WHO[s.who], n); if (s.k === 'find' || s.k === 'sky') assert.ok(s.n >= 3 && s.what, n); if (s.k === 'lead') assert.equal(s.talk.length, 3, n);
    if (s.k === 'ask') { two(s.q, n); two(s.why, n); assert.equal(s.a.length, 3); s.a.forEach(a => two(a, n)); } if (s.k === 'choice') { two(s.q, n); assert.equal(s.a.length, 2); assert.equal(s.then.length, 2); }
    if (s.k === 'hark') assert.ok(s.snd && s.n >= 4 && s.n <= 9, n); if (s.k === 'tune') { two(s.q, n); assert.equal(s.a.length, 4); assert.equal(s.deg.length, 4); s.a.forEach(a => two(a, n)); assert.ok(s.notes.length >= 3 && s.notes.every(r => r.length >= 2 && r.length <= 6 && r.every(k => k >= 0 && k < 4)), n); assert.ok(WHO[s.who], n); }
    if (s.k === 'rite') { const r = rites.find(q => q.id === s.id); assert.ok(r && r.p === t.place, n + ' rite'); assert.ok(at.holy, n); } if (s.k === 'shot' && s.id) assert.ok(S.some(p => p.name === s.id), n);
  });
});
test('story progress is saved, damaged progress is not trusted, and points come once', async () => {
  const { fresh, Quest, readSave } = await import('../src/game/quest.ts'), s = { ...fresh(), story: { at: 'agra', step: 3, done: ['first', 'lift'] } };
  assert.deepEqual(readSave(JSON.stringify(s)).story, s.story);
  for (const bad of [null, 7, [], { at: 5, step: 2 }, { at: 'agra', step: -1 }, { at: 'agra', step: 1.5 }, { at: '<b>', step: 0 }, { done: 'first' }, { done: [1, null, '../x'] }]) assert.deepEqual(readSave(JSON.stringify({ ...fresh(), story: bad })).story, { at: '', step: 0, done: [] });
  const old = { ...fresh(), points: 50 }; delete old.story; assert.equal(readSave(JSON.stringify(old)).points, 50); assert.deepEqual(readSave(JSON.stringify(old)).story.done, []);
  const q = Object.create(Quest.prototype); q.save = fresh(); q.points = n => { q.save.points += n; }; assert.equal(q.tale('first', 100), 100); assert.equal(q.tale('first', 100), 0); assert.equal(q.save.points, 100); assert.deepEqual(q.save.story.done, ['first']);
});
