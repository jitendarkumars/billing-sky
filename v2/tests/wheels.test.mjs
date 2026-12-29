// The new rides: a skateboard that jumps and rolls downhill, quick changes, and a hoverbike over water.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { Land } from '../src/core/land.ts'; import { Roads } from '../src/core/roads.ts'; import { Blocks } from '../src/game/blocks.ts'; import { Waters } from '../src/game/water.ts'; import { hops, Ride, RIDES, WHEELS } from '../src/game/drive.ts'; import { asOld, DOING, rideOf } from '../src/game/friends.ts'; import { STARTS } from '../src/game/start.ts'; import { CHOICES } from '../src/game/comfort.ts';
const land = id => { const L = new Land(new Uint8Array(gunzipSync(readFileSync(new URL('../public/places/' + id + '.bin.gz', import.meta.url))))); const roads = new Roads(L); return { L, blocks: new Blocks(L), solids: [], roads, traffic: null, water: new Waters(L, roads) }; };
const flat = { L: { site: { places: [] }, height: () => 0, wet: () => false, mask: () => 0 }, blocks: null, solids: [], roads: { away: () => 0 }, traffic: null };
const hill = { ...flat, L: { ...flat.L, height: (x, z) => -z * 0.12 } }, D = 1 / 60, none = { steer: 0, go: 0, brake: 0 };
const run = (r, i, s) => { for (let t = 0; t < s; t += D) r.step(D, typeof i === 'function' ? i(t) : i); };
test('every ride has its numbers, gets going, and stops when told', () => {
  for (const k of WHEELS) { assert.ok(RIDES[k], k); const r = new Ride(flat, k, 0, 0, 0); run(r, { ...none, go: 1 }, 14); assert.ok(r.v > RIDES[k].top * 0.7, `${k} reaches ${r.v.toFixed(1)}`); assert.ok(r.v <= RIDES[k].top + 0.1); run(r, { ...none, brake: 1 }, 3.2); assert.ok(r.v < 1, k + ' stops'); }
  assert.ok(RIDES.car.top > RIDES.bike.top && RIDES.board.top < RIDES.auto.top); assert.deepEqual(CHOICES.start, [...STARTS]); for (const k of WHEELS) assert.ok(STARTS.includes(k));
});
test('a skateboard rolls away down a hill, and a jeep does not', () => { const a = new Ride(hill, 'board', 0, 0, 0), b = new Ride(hill, 'jeep', 0, 0, 0); a.v = b.v = 2; run(a, none, 6); run(b, none, 6); assert.ok(a.v > 5, 'board ' + a.v); assert.ok(b.v < 1, 'jeep ' + b.v); });
test('one press is one jump: it goes up, comes down, and a held key does not jump again', () => {
  const r = new Ride(flat, 'board', 0, 0, 0); let top = 0, n = 0; r.onHop = () => n++; run(r, () => { top = Math.max(top, r.y); return { ...none, go: 1, jump: true }; }, 3); assert.equal(n, 1); assert.ok(top > 0.9 && top < 2, 'height ' + top); assert.equal(r.y, 0); assert.equal(r.air, 0);
  const j = new Ride(flat, 'jeep', 0, 0, 0); run(j, { ...none, jump: true }, 1); assert.equal(j.y, 0); assert.ok(!hops('jeep') && hops('board'));
});
test('flips and spins count when you land them, and cost you speed when you do not', () => {
  const go = (flipAt, steer) => { const r = new Ride(flat, 'board', 0, 0, 0), got = []; r.onTrick = t => got.push(t); r.v = 10; let bump = 0; r.onBump = () => bump++; run(r, t => ({ steer: t < 0.86 ? steer : 0, go: 0, brake: 0, jump: t < 0.05 || flipAt && t > flipAt && t < flipAt + 0.05 }), 1.6); return { got, bump, v: r.v }; };
  assert.deepEqual(go(0.2, 0).got, [{ flips: 1, turn: 0 }]); const late = go(0.7, 0); assert.equal(late.got.length, 0); assert.ok(late.bump && late.v < 5); assert.ok(go(0, 1).got[0].turn >= 180); assert.equal(go(0, 0).got.length, 0);
});
test('nobody jumps beside a holy place', () => { const r = new Ride({ ...flat, L: { ...flat.L, site: { places: [{ x: 0, z: 60, holy: 1 }] } } }, 'board', 0, 0, 0); let n = 0; r.onHop = () => n++; run(r, { ...none, jump: true }, 0.5); assert.equal(n, 0); });
test('a hoverbike crosses a lake, but not a sacred one, and a bicycle crosses neither', () => {
  const shore = w => { for (let r = 200; r < 7000; r += 40) for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283, x = Math.sin(a) * r, z = Math.cos(a) * r; if (w.L.wet(x, z) || w.L.wet(x + 8, z)) continue; let all = true; for (let d = 40; d <= 200; d += 1) if (!w.L.wet(x + d, z) || w.roads.away(x + d, z) < 8 || Math.abs(w.L.height(x + d, z) - w.L.height(x, z)) > 5 || w.blocks.wall(x + d, z, w.L.height(x + d, z))) all = false; if (all && w.water.at(x + 100, z) !== 'bridge') return [x, z]; } };
  for (const [id, kind, over] of [['dal-lake', 'hover', true], ['dal-lake', 'cycle', false], ['mansarovar', 'hover', false]]) { const w = land(id), s = shore(w); assert.ok(s, id + ' has a shore'); const r = new Ride(w, kind, s[0], s[1], Math.PI / 2); run(r, { ...none, go: 1 }, 7); assert.equal(w.L.wet(r.x, r.z), over, `${kind} at ${id}: ${r.x - s[0]} m`); if (over) assert.ok(r.x - s[0] > 80); }
});
test('friends see the right ride, and the room server needs nothing new', () => { for (const k of WHEELS) { const [d, r] = asOld(k); assert.ok(DOING.includes(d)); assert.ok(Math.abs(r) <= 2); assert.equal(rideOf(d, r), k); } assert.equal(rideOf('walk', 0), null); assert.equal(rideOf('bike', 0), 'bike'); assert.equal(rideOf('fly', 0.1), null); });
