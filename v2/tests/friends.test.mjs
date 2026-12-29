// Friends: several players talk to the real room server's rules (server/core.js), with a clock the test turns by hand.
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import fs from 'node:fs';
import { DOING, Friends, Mate, marks, newCode, placeNo, SIGNS, someName, tidy, tidyName } from '../src/game/friends.ts'; import { GAMES } from '../src/game/games.ts';
const { handle, memoryStore } = createRequire(import.meta.url)('../../server/core.js'), wait = () => new Promise(r => setImmediate(r));
const pose = (o = {}) => ({ place: 'bir', x: 0, y: 1500, z: 0, h: 0, r: 0, doing: 'walk', wing: 0, ...o });
function world() {
  const W = { t: 1.8e12, store: memoryStore({ players: {}, weeks: {} }), socks: new Set(), all: [], sent: 0, up: true };
  const server = async (S, m) => { const o = await handle(W.store, S.ctx, m, W.t); if (o.reply) S.down(o.reply); for (const p of o.push) for (const q of W.socks) if (q.ctx.id === p.to) q.down(p.msg); };
  W.open = () => { if (!W.up) throw new Error('no network'); const S = { readyState: 0, ctx: { id: null }, down(m) { if (S.readyState === 1) S.onmessage?.({ data: JSON.stringify(m) }); }, send(s) { W.sent++; void server(S, JSON.parse(s)); }, close() { if (S.readyState === 3) return; S.readyState = 3; W.socks.delete(S); if (S.ctx.id) void W.store.dropLive(S.ctx.id); S.onclose?.(); } }; W.socks.add(S); setImmediate(() => { S.readyState = 1; S.onopen?.(); }); return S; };
  W.player = (name, o = {}) => { const disk = o.disk ?? {}, P = { disk, name, pose: pose(o), hidden: false, log: [], f: new Friends({ get: k => disk[k] ?? null, set: (k, v) => { disk[k] = JSON.stringify(v); } }, W.open, () => W.t) }; for (const k of ['onJoin', 'onLeft', 'onSign', 'onDare', 'onNoName']) P.f[k] = (...a) => P.log.push([k, ...a]); W.all.push(P); return P; };
  W.run = async (s, each) => { for (let i = 0; i < s * 10; i++) { W.t += 100; each?.(i / 10); for (const P of W.all) P.f.tick(() => P.pose, P.hidden); for (let k = 0; k < 4; k++) await wait(); } };
  return W;
}
const mate = (P, name) => P.f.list.find(m => m.name === name);

test('codes, names and places are tidy', () => {
  for (let i = 0; i < 300; i++) { const c = newCode(); assert.equal(tidy(c), c); assert.equal(tidy(' ' + c.toLowerCase().slice(0, 2) + '-' + c.slice(2)), c); const n = someName(); assert.equal(tidyName(n), n); }
  for (const b of ['', 'ABC', 'ABCDE', 'AB0D', 'AB1D', 'ABOD', 'ABID', null, {}, '<b>']) assert.equal(tidy(b), ''); assert.equal(tidyName('  <b>Asha"\n  Rao</b> '), 'bAsha Rao/b');
  const ids = ['bir', ...JSON.parse(fs.readFileSync(new URL('../public/places/index.json', import.meta.url), 'utf8')).map(p => p.id)]; assert.equal(new Set(ids.map(placeNo)).size, ids.length, 'every place has its own number'); for (const i of ids) assert.ok(('v2:' + i).length <= 40 && placeNo(i) <= 99999);
});
test('two friends meet, see each other move, signal and part; strangers and version 1 stay out', async () => {
  const W = world(), A = W.player('Asha'), B = W.player('Ravi', { x: 30, wing: 7, doing: 'fly' }), C = W.player('Stranger'), old = { id: null }; assert.ok(!A.f.join('AB1D', 'Asha')); assert.ok(!A.f.join('ABCD', 'x')); assert.ok(A.f.join('abcd', 'Asha')); B.f.join('ABCD', 'Ravi'); C.f.join('WXYZ', 'Stranger');
  await handle(W.store, old, { t: 'hello', id: 'version-one-1', token: 'x'.repeat(20), name: 'Old' }, W.t); await W.run(4, () => void handle(W.store, old, { t: 'pos', w: 'Bir Billing', x: 5, y: 1, z: 1, h: 0, r: 0, m: 1, room: 'ABCD' }, W.t));
  assert.equal(A.f.state, 'on'); assert.deepEqual(A.f.list.map(m => m.name), ['Ravi']); assert.deepEqual(B.f.list.map(m => m.name), ['Asha']); assert.equal(C.f.list.length, 0); const m = mate(A, 'Ravi'); assert.equal(m.doing, 'fly'); assert.equal(m.wing, 7); assert.equal(m.place, 'bir');
  assert.ok(B.log.concat(A.log).some(l => l[0] === 'onJoin')); assert.ok(A.f.signal(1)); assert.ok(!A.f.signal(2), 'one at a time'); await W.run(1); const s = B.log.find(l => l[0] === 'onSign'); assert.equal(SIGNS[s[2]], 'lift'); assert.equal(s[1].name, 'Asha');
  B.f.leave(); await W.run(4); assert.equal(A.f.list.length, 0); assert.ok(A.log.some(l => l[0] === 'onLeft')); assert.equal(B.f.state, 'off'); const n = W.sent; A.f.leave(); C.f.leave(); await W.run(20); assert.ok(W.sent - n < 4, 'nothing is sent outside a room');
});
test('a friend is drawn smoothly: no jumps, never far behind', async () => {
  const W = world(), A = W.player('Asha'), B = W.player('Ravi', { doing: 'fly' }); A.f.join('ABCD', 'Asha'); await W.run(1.3); B.f.join('ABCD', 'Ravi'); let far = 0, jump = 0, px = null;
  await W.run(40, s => { const a = s * 0.12; B.pose.x = Math.sin(a) * 90; B.pose.z = Math.cos(a) * 90; B.pose.h = a + Math.PI / 2; B.pose.y = 1500 + s; const m = mate(A, 'Ravi'); if (!m || s < 8) return; const n = m.at(A.f.shown, 0.1); if (px) jump = Math.max(jump, Math.hypot(n.x - px[0], n.z - px[1])); px = [n.x, n.z]; far = Math.max(far, Math.hypot(n.x - B.pose.x, n.z - B.pose.z)); assert.ok(Math.abs(Math.hypot(n.x, n.z) - 90) < 3, 'on the circle'); });
  assert.ok(jump < 2.2, 'step ' + jump); assert.ok(far < 32, 'behind ' + far);   // 10.8 m a second: 1.1 m each step
});
test('a jump to another spot or another place is not slid across, and lost news stops', () => {
  const m = new Mate('a'), k = (t, x) => ({ t, x, y: 0, z: 0, h: 0, r: 0, n: 0 }); m.add(k(1000, 0), 'bir'); m.add(k(2000, 10), 'bir'); assert.ok(!m.add(k(2000, 11), 'bir')); assert.ok(!m.add(k(1500, 5), 'bir')); assert.equal(m.at(1500, 0).x, 5); m.add(k(3000, 900), 'bir'); assert.equal(m.at(2500, 0).x, 900); m.add(k(4000, 905), 'bir'); const a = m.at(4900, 0).x, b = m.at(9000, 0); assert.ok(a > 905 && b.x < 912 && b.v === 0); m.add(k(5000, 3), 'agra'); assert.equal(m.at(4000, 0).x, 3);
});
test('the line drops: it comes back by itself, in the same room; a sleeping page lets go', async () => {
  const W = world(), A = W.player('Asha'), B = W.player('Ravi'); A.f.join('ABCD', 'Asha'); B.f.join('ABCD', 'Ravi'); await W.run(4); W.up = false; for (const S of [...W.socks]) S.close(); await W.run(8); assert.equal(A.f.state, 'lost'); W.up = true; await W.run(35); assert.equal(A.f.state, 'on'); assert.equal(A.f.list.length, 1);
  const A2 = W.player('Asha', { disk: A.disk }); W.all.splice(W.all.indexOf(A), 1); A.f.bye(); await W.run(5); assert.equal(A2.f.room, 'ABCD'); assert.equal(A2.f.me.id, A.f.me.id); assert.equal(A2.f.list.length, 1, 'after a reload');
  A2.hidden = true; await W.run(30); assert.equal(mate(B, 'Asha').doing, 'away'); const n = W.sent; await W.run(170); const m = W.sent; await W.run(60); assert.equal(B.f.list.length, 0); assert.ok(m > n); assert.equal(A2.f.state, 'lost'); A2.hidden = false; await W.run(4); assert.equal(A2.f.state, 'on');
  W.all = [B]; A2.f.bye(); W.t += 7 * 3600e3; const A3 = W.player('Asha', { disk: A2.disk }); assert.equal(A3.f.room, '', 'an old room is forgotten');
});
test('a taken id gets a new one; a bad name is refused; damaged saves start fresh', async () => {
  const W = world(), A = W.player('Asha'); A.f.join('ABCD', 'Asha'); await W.run(2); const id = A.f.me.id, disk = { 'billing-sky.v2.me': JSON.stringify({ ...A.f.me, token: 'f'.repeat(48) }) }, B = W.player('Copy', { disk }); await W.run(6); assert.notEqual(B.f.me.id, id); assert.equal(B.f.state, 'on'); assert.equal(B.f.list.length, 1);
  const C = W.player('x'); C.f.join('ABCD', 'Admin'); await W.run(3); assert.ok(C.log.some(l => l[0] === 'onNoName')); assert.equal(C.f.me.name, 'Pilot'); for (const v of ['{', 'null', '[]', '{"id":5}', '{"id":"v2-x","token":"","room":"ABCD"}']) assert.equal(W.player('d', { disk: { 'billing-sky.v2.me': v } }).f.room, '');
});
test('the same game for a room: an offer, live scores, and who did best', async () => {
  const W = world(), A = W.player('Asha'), B = W.player('Ravi'), C = W.player('Meera', { place: 'agra' }); for (const [P, n] of [[A, 'Asha'], [B, 'Ravi'], [C, 'Meera']]) P.f.join('ABCD', n); await W.run(6);
  for (const g of GAMES) { const d = A.f.challenge(g, 'bir', 12); assert.ok(d.s <= 999999 && d.s % 10 === 9); await W.run(1); assert.equal(B.f.offer.g, g); assert.equal(B.f.offer.s, d.s); assert.equal(B.f.offer.name, 'Asha'); assert.equal(C.f.offer.place, 'bir', 'also from another place'); await W.run(1); }
  B.f.play(B.f.offer); for (let i = 1; i <= 9; i++) { A.f.score(i, i, false); B.f.score(i * 2, 3, false); await W.run(0.4); } A.f.score(20, 9, true); B.f.score(20, 7, true); await W.run(5); const T = A.f.table('You'); assert.deepEqual(T.map(r => [r.name, r.a, r.b, r.d, r.me]), [['Ravi', 20, 7, true, false], ['You', 20, 9, true, true]]); assert.equal(B.f.table('You')[0].me, true); assert.equal(C.f.offer.rows.size, 2);
  A.f.end(); assert.equal(A.f.table('You').length, 0); assert.deepEqual(marks({ g: { id: 'sky' }, hi: 5, t: 9 }), [5, 9]);
});
test('many friends in one room, and nonsense from the server does no harm', async () => {
  const W = world(), l = Array.from({ length: 12 }, (_, i) => W.player('P' + (10 + i), { x: i * 5 })); l.forEach((P, i) => P.f.join('ABCD', 'P' + (10 + i))); await W.run(6); for (const P of l) assert.equal(P.f.list.length, 11);
  const S = [...W.socks][0]; for (const m of [null, 5, {}, { t: 'snap' }, { t: 'snap', pilots: [null, {}, { mate: 1, id: 'q', world: 'v2:bir', x: 'a' }, { mate: 1, id: 'q', world: '../x', x: 1, y: 1, z: 1, h: 0, r: 0, m: 0, t: 1 }] }, { t: 'sig', id: 'nobody', k: 1 }, { t: 'khel', op: 'start', g: 9 }]) S.down(m); await W.run(3); assert.equal(l[0].f.list.length, 11); assert.equal(DOING.length, 10);
});
