// Going inside forts, palaces, tombs, caves and more: every visit can be finished, in any order, in both languages, and pays once.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { DEEDS, HUSHED, IN_POINTS, Tour } from '../src/game/inside.ts'; import { fresh, Quest, readSave } from '../src/game/quest.ts'; import { say, setLang } from '../src/ui/text.ts';
const read = n => JSON.parse(fs.readFileSync(new URL('../public/insides/' + n + '.json', import.meta.url), 'utf8')), book = read('index'), rooms = new Map(book.map(r => [r.id, read(r.id)])), HINDI = /[\u0900-\u097f]/, places = JSON.parse(fs.readFileSync(new URL('../public/places/index.json', import.meta.url), 'utf8'));
globalThis.document ??= { documentElement: {} };
const flat = { height: () => 0 }, quest = () => new Quest(flat, { thermals: [] }, fresh(), { x: 0, z: 0 });
const NO_FIND = HUSHED;
/** the button only: press whenever it offers something, never touch the stick */
function lazy(T, wrong = false) { let t = 0; while (T.ph !== 'over' && t < 300) { t += 1 / 60; if (T.ph === 'ask' && T.answered === null) T.answer(T.order.findIndex(a => wrong ? a !== 0 : a === 0)); T.step(1 / 60, { x: 0, y: 0, yaw: 0, tap: T.ph === 'walk' ? T.can !== 'going' : T.t > 0.6 }); } return t; }

test('47 places can be entered, each at a real sight on its map, and none is a home ground', () => {
  assert.equal(book.length, 47); assert.equal(new Set(book.map(r => r.id)).size, 47); const ids = new Set(['bir', ...(places.sites ?? places).map(s => s.id)]);
  for (const r of book) { assert.ok(ids.has(r.p), r.id + ' is at an unknown place ' + r.p); assert.ok(r.i >= 0 && r.in && r.n); assert.ok(!/home ground/i.test(JSON.stringify([r, rooms.get(r.id)])), r.id); }
});
test('every visit can be finished with the button alone, right answer or wrong', () => {
  for (const r of book) for (const wrong of [false, true]) { const H = rooms.get(r.id), T = new Tour(H, {}, 2), see = []; let told = 0, right = null; T.onSee = s => see.push(s.id); T.onFind = () => told++; T.onAnswer = ok => { right = ok; }; const t = lazy(T, wrong);
    assert.equal(T.ph, 'over', r.id + ' never ends'); assert.ok(t < 120, r.id + ' takes ' + t); assert.deepEqual([...see].sort(), H.words.see.map(s => s.id).sort(), r.id); assert.equal(right, !wrong); }
});
test('you can walk to everything yourself, and never through a wall', () => {
  for (const r of book) { const T = new Tour(rooms.get(r.id), {}, 0); for (const s of T.hall.words.see) { const p = T.spot(s.id); assert.ok(T.nav.free(p[0], p[1]), r.id + ' ' + s.id); } let a = 1; const rnd = () => (a = a * 16807 % 2147483647) / 2147483647; let x = 0, y = 1;
    for (let i = 0; i < 3000; i++) { if (i % 40 === 0) { x = rnd() * 2 - 1; y = rnd() * 2 - 1; } T.step(1 / 60, { x, y, yaw: 0, tap: false }); assert.ok(Number.isFinite(T.me.x + T.me.y + T.me.z)); assert.ok(T.nav.free(T.me.x, T.me.z), r.id + ' left the floor at ' + [T.me.x, T.me.z]); } }
});
test('all words are there in English and Hindi, with four different answers', () => {
  const two = (t, w) => { assert.ok(Array.isArray(t) && t.length === 2 && t[0].length > 1 && t[1].length > 1, w); };
  for (const r of book) { const W = rooms.get(r.id).words; for (const [k, t] of [['enter', W.enter], ['q', W.q], ['why', W.why], ...W.see.flatMap(s => [[s.id, s.t], [s.id, s.x]])]) { two(t, r.id + ' ' + k); assert.ok(HINDI.test(t[1]) && !HINDI.test(t[0]), r.id + ' ' + k + ': ' + t[1]); assert.ok(!/[\u2014!]/.test(t.join('')), r.id + ' ' + k); }
    assert.equal(W.a.length, 4); W.a.forEach(a => two(a, r.id)); for (const l of [0, 1]) assert.equal(new Set(W.a.map(a => a[l])).size, 4, r.id + ' has two answers alike'); assert.ok(W.see.length >= 3 && W.see.length === r.sees); }
  for (const lang of ['en', 'hi']) { setLang(lang); for (const r of book) assert.ok(say('hk_' + r.kind), r.kind); for (const d of Object.keys(DEEDS)) { assert.ok(say('hd_' + d), d); assert.ok(say('hd2_' + d), d); } } setLang('en');
});
test('no hidden things at tombs, holy caves, churches, memorials and places of silence', () => { for (const r of book) if (NO_FIND.includes(r.kind) && r.id !== 'belum-caves') { const H = rooms.get(r.id); assert.ok(!H.words.find, r.id); assert.equal(new Tour(H, {}, 0).glint, null, r.id); } });
test('points are paid once, and the save keeps only what it should', () => {
  const Q = quest(), n = Q.save.points; assert.equal(Q.hall('red-fort', 'throne', IN_POINTS.see), IN_POINTS.see); assert.equal(Q.hall('red-fort', 'throne', IN_POINTS.see), 0); assert.equal(Q.hall('red-fort', '?', IN_POINTS.right), IN_POINTS.right); assert.equal(Q.hall('red-fort', '?', 30), 0); Q.hall('red-fort', '*', IN_POINTS.find); assert.equal(Q.save.points - n, IN_POINTS.see + IN_POINTS.right + IN_POINTS.find); assert.deepEqual(Q.halls('red-fort'), ['throne', '?', '*']); assert.deepEqual(Q.halls('red'), []);
  const back = readSave(JSON.stringify(Q.save)); assert.deepEqual(back.halls, Q.save.halls); const bad = readSave(JSON.stringify({ ...Q.save, halls: ['red-fort:throne', 'red-fort:throne', '<b>:x', 5, null, 'a:b:c'] })); assert.deepEqual(bad.halls, ['red-fort:throne']); const old = JSON.parse(JSON.stringify(Q.save)); delete old.halls; assert.deepEqual(readSave(JSON.stringify(old)).halls, []);
  for (const r of book) for (const s of rooms.get(r.id).words.see) { const q = quest(); q.hall(r.id, s.id, 1); assert.equal(readSave(JSON.stringify(q.save)).halls.length, 1, r.id + ':' + s.id); }
});
test('each picture looks from inside the room', () => { for (const r of book) { const H = rooms.get(r.id); for (const s of H.words.see) { const v = H.view[s.id]; assert.equal(v?.length, 6, r.id + ' ' + s.id); assert.ok(v.every(Number.isFinite)); assert.ok(Math.hypot(v[3] - v[0], v[4] - v[1], v[5] - v[2]) > 0.5, r.id + ' ' + s.id); } } });
test('at a shrine you cover your head and go barefoot, and nobody stands on a grave', () => { for (const r of book.filter(q => q.kind === 'dargah')) { const H = rooms.get(r.id); assert.equal(H.words.head, 1, r.id); assert.match(H.words.enter[0], /shoes/); assert.ok(!new Tour(H, {}, 0).nav.free(H.view.mazar[3], H.view.mazar[5]), r.id); } assert.match(rooms.get('jama-masjid-delhi').words.enter[0], /shoes/); });
test('you go round the stupa at Sanchi clockwise, keeping it on your right', () => { const T = new Tour(rooms.get('sanchi-stupa'), {}, 0), seen = []; let turned = 0, last = null; for (let k = 0; k < 60000 && seen.length < 4; k++) { if (T.ph === 'walk') { if (T.can !== 'going') T.press(); T.step(1 / 60, { x: 0, y: 0, yaw: 0, tap: false, run: false }); const a = Math.atan2(T.me.x, -(T.me.z - 17)); if (T.me.z > 4 || last !== null) { if (last !== null) turned += Math.atan2(Math.sin(a - last), Math.cos(a - last)); last = a; } if (T.ph !== 'walk') seen.push(T.seeing?.id ?? T.ph); } else { T.t = Math.max(T.t, 1); T.press(); T.step(1 / 60, { x: 0, y: 0, yaw: 0, tap: false, run: false }); } } assert.ok(turned > 3, 'turned ' + turned.toFixed(2) + ' ' + seen); });
