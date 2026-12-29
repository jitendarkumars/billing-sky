// Temple visits and festivals: every one can be finished, in the right order, with a reason for each act, in both languages.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Land } from '../src/core/land.ts'; import { Roads } from '../src/core/roads.ts'; import { Blocks } from '../src/game/blocks.ts';
import { festActs, festWhen, findLane, Nav, onLane, riteId, Rite, templeActs } from '../src/game/rites.ts'; import { fresh, readSave } from '../src/game/quest.ts';
const read = n => JSON.parse(fs.readFileSync(new URL('../public/rites/' + n + '.json', import.meta.url), 'utf8')), book = read('index'), hi = read('hi');
const { readFileSync } = fs, land = id => { const raw = readFileSync(new URL('../public/places/' + id + '.bin.gz', import.meta.url)); return raw; };
import { gunzipSync } from 'node:zlib'; const open = id => new Land(new Uint8Array(gunzipSync(land(id))));
/** plays a visit with one thumb: press the button whenever it asks */
function play(R, max = 240) { const log = []; let t = 0, hold = 0; const each = R.onStep; R.onStep = () => { log.push(R.i); each(); }; while (R.ph !== 'over' && t < max) { t += 1 / 60; hold++; const beat = R.ph === 'beat' && Math.abs(((R.t - 1.6) / 1.15) % 1) < 0.02; R.step(1 / 60, { tap: R.ph === 'ask' ? R.t > 0.3 : beat, hold: R.ph === 'hold' }); if (R.nav && R.ph === 'go') assert.ok(R.nav.free(R.me.x, R.me.z) || R.nav.free(...R.nav.near(R.me.x, R.me.z)) && Math.hypot(R.nav.near(R.me.x, R.me.z)[0] - R.me.x, R.nav.near(R.me.x, R.me.z)[1] - R.me.z) < 0.45, 'walks through a wall in act ' + R.act.id); } return t; }

test('every temple visit can be finished without walking through anything', () => {
  let longest = 0; for (const T of book.temples) { const room = read('t-' + T.id), nav = new Nav(room.walk, room.block, room.fl), acts = templeActs(T, room, nav), R = new Rite(acts, nav, nav.near(room.spot.door[0], room.spot.door[1] - 0.4)); for (const A of acts) { assert.ok(nav.free(...A.at), T.id + ' ' + A.id + ' stands in a wall'); assert.ok(nav.path(R.acts[0].at, A.at).length, T.id + ' ' + A.id + ' cannot be reached'); }
    let rang = 0; R.onSound = k => { if (k === 'bell') rang++; }; const t = play(R); assert.equal(R.ph, 'over', T.id + ' stuck at ' + R.act.id); assert.ok(R.bare, T.id + ': shoes stayed on'); if (T.steps.some(s => s[0] === 'offer')) assert.ok(R.given); if (T.steps.some(s => s[0] === 'diya')) assert.ok(R.lit); if (T.steps.some(s => s[0] === 'bell')) assert.ok(rang >= 1); longest = Math.max(longest, t); } console.log('longest visit', longest.toFixed(0), 's');
});
test('the round goes clockwise, with the shrine on the right', () => {
  for (const T of book.temples) { if (!T.steps.some(s => s[0] === 'round')) continue; const room = read('t-' + T.id), nav = new Nav(room.walk, room.block, room.fl), A = templeActs(T, room, nav).find(a => a.id === 'round'), way = nav.round(A.face[0], A.face[1], A.at); if (!way.length) { assert.fail(T.id + ' has no way round'); }
    let sum = 0, at = A.at; for (const p of way) { const a = Math.atan2(at[0] - A.face[0], at[1] - A.face[1]), b = Math.atan2(p[0] - A.face[0], p[1] - A.face[1]); sum += Math.atan2(Math.sin(b - a), Math.cos(b - a)); at = p; } assert.ok(Math.abs(sum + 2 * Math.PI) < 0.4, T.id + ' turned ' + sum.toFixed(2)); }
});
test('shoes come off first, and each faith keeps its own customs', () => {
  for (const T of book.temples) { const k = T.steps.map(s => s[0]); assert.equal(k[0], 'shoes', T.id); assert.ok(k.includes('darshan')); if (T.g === 'sikh') { assert.ok(k.includes('head') && k.includes('langar')); assert.ok(!k.includes('bell') && !k.includes('aarti'), T.id); } }
  const F = Object.fromEntries(book.fests.map(f => [f.id, f])); assert.ok(F.idfitr.quiet && F.easter.quiet && F.natal.quiet); assert.ok(F.gurpurab.scarf && F.urs.scarf && F.vaisakhi.scarf);
});
test('every festival can be finished, and missing every beat never stops it', () => {
  for (const F of book.fests) { const S = read('f-' + F.id), acts = festActs(F, S); for (const lazy of [false, true]) { const R = new Rite(acts, null, [0, 1], { bare: !F.shod, veiled: !!F.scarf, quiet: !!F.quiet }); if (lazy) { let t = 0; while (R.ph !== 'over' && t < 240) { t += 1 / 60; R.step(1 / 60, { tap: R.ph === 'ask', hold: R.ph === 'hold' }); } } else play(R); assert.equal(R.ph, 'over', F.id + ' stuck at ' + R.act.id); }
    for (const A of acts) for (const p of A.spots ?? [A.at]) assert.ok(Math.abs(p[0]) <= S.half + 0.01 && p[1] > -6 && p[1] < S.len + 8, F.id + ' ' + A.id + ' is off the street ' + p); }
});
test('every festival has level, dry, open ground at its own place', () => {
  const L0 = {}; for (const F of book.fests) { const S = read('f-' + F.id), L = L0[F.p] ??= open(F.p); if (F.p === 'bir') continue; const s = L.site.places[F.i]; assert.equal(s.name, F.at); const B = new Blocks(L), roads = new Roads(L), l = findLane(L, B, roads, s, S.len, S.half, !!F.river); assert.ok(l, F.id + ': no ground'); const [x, z] = onLane(l, 0, S.len / 2); console.log(F.id.padEnd(13), 'away', Math.hypot(x - s.x, z - s.z).toFixed(0).padStart(4), 'm, slope', (l.y - l.low).toFixed(1)); assert.ok(l.y - l.low < 7, F.id + ' is too steep'); assert.ok(!L.wet(x, z)); }
});
test('nothing that belongs to the onlookers goes off with a procession', () => {
  for (const F of book.fests) { const S = read('f-' + F.id); for (const st of S.steps) for (const q of st.move?.s ?? []) assert.ok(!(Math.abs(q[0]) > S.half - 1 && q[1] > 1.5 && q[1] < 1.8 && (q[6] === 0.125 && q[7] === 0.125 || q[6] === 0.115 && q[7] === 0.15)), F.id + ': a scarf walks away'); }
});
test('dates: today, the next one, or only the usual season', () => {
  const at = s => new Date(s + 'T12:00:00'), F = Object.fromEntries(book.fests.map(f => [f.id, f])); assert.equal(festWhen(F.natal, at('2026-12-24')).state, 'now'); assert.equal(festWhen(F.natal, at('2026-12-23')).days, 1); assert.equal(festWhen(F.natal, at('2026-12-26')).days, 363); assert.equal(festWhen(F.kisama, at('2026-12-05')).state, 'now'); assert.equal(festWhen(F.rathyatra, at('2027-07-04')).days, 1); assert.equal(festWhen(F.brahmotsavam, at('2026-12-23')).state, 'usual'); assert.equal(festWhen(F.rathyatra, at('2031-01-01')).state, 'usual');
});
test('every line is there in Hindi', () => {
  const need = new Set(); for (const T of book.temples) for (const s of T.steps) for (const w of [s[1], s[2], s[3]]) if (w) need.add(w); for (const F of book.fests) { for (const w of [F.n, F.when, F.why, F.fact]) need.add(w); for (const s of F.steps) for (const w of [s.t, s.w, s.do, s.say]) if (w) need.add(w); } for (const w of need) assert.match(hi[w] ?? '', /[\u0900-\u097f]/, w); for (const T of book.temples) for (const s of T.steps) assert.ok(s[1] && (s[2] || s[0] === 'darshan'), T.id + ' ' + s[0] + ' has no reason');
});
test('visits are kept in the save, and damage is dropped', () => {
  const s = fresh(); s.rites = [riteId(book.temples[0], false), riteId(book.fests[0], true)]; assert.deepEqual(readSave(JSON.stringify(s)).rites, s.rites); assert.deepEqual(readSave('{"rites":["t:a b",5,"x:puri","t:puri","t:puri"]}').rites, ['t:puri']); assert.deepEqual(readSave('{}').rites, []);
});
