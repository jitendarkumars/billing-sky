// The rides of each place: someone who tries finishes them, someone who does nothing is safe, and none goes near holy ground.
import test from 'node:test'; import assert from 'node:assert/strict'; import { gunzipSync } from 'node:zlib'; import { readFileSync } from 'node:fs';
import { Land } from '../src/core/land.ts'; import { Roads } from '../src/core/roads.ts'; import { Blocks } from '../src/game/blocks.ts'; import { Ground } from '../src/game/story.ts';
import { makeTour } from '../src/game/rides.ts'; import { OFFER, TOURS, offers } from '../src/game/offers.ts';
const dir = new URL('../public/places/', import.meta.url), dt = 1 / 60, open = id => new Land(gunzipSync(readFileSync(new URL(id + '.bin.gz', dir)))), turn = a => Math.atan2(Math.sin(a), Math.cos(a)), WET = ['raft', 'speed', 'shikara', 'house', 'skate'], only = process.env.RIDE;
const world = id => { const L = open(id), B = L.site ? new Blocks(L) : null, R = new Roads(L); return [{ L, blocks: B, solids: [], roads: R, traffic: null }, new Ground(L, B, [], R)]; };
const to = (r, g) => { const e = turn(Math.atan2(g.x - r.x, g.z - r.z) - r.h); return { e, steer: Math.max(-1, Math.min(1, -e * 2.4)), d: Math.hypot(g.x - r.x, g.z - r.z) }; };
/** someone who tries: each ride asks for something else */
function good(r) {
  const g = r.goal(), i = { steer: 0, go: 0, brake: 0 };
  if (r.kind === 'raft') { const next = r.rocks.find(q => q.s > r.s - 1 && q.s < r.s + 26); if (next && Math.abs(next.l - r.side) < next.r + 2.4) { const w = r.wide(r.s), left = next.l - next.r - 2.6 > -w; i.steer = (r.side >= next.l || !left) && next.l + next.r + 2.6 < w ? 1 : -1; } return i; }
  if (r.kind === 'train') { const left = r.stop - r.s; i.go = left > r.v * r.v / 4 + 6 ? 1 : 0; i.brake = left < r.v * r.v / 4 + 0.3 ? 1 : 0; return i; }
  if (r.kind === 'safari') { const a = r.wild.find(w => w.st === 'graze' && Math.hypot(w.x - r.x, w.z - r.z) < 34); if (a && Math.hypot(a.x - r.x, a.z - r.z) < 28) i.brake = r.v > 1.6 ? 1 : 0; else i.go = r.v < (a ? 2.2 : 5.6) ? 1 : 0; return i; }
  if (r.kind === 'coaster') { i.go = 1; return i; } if (r.kind === 'cable') { i.go = 1; return i; }
  if (r.kind === 'balloon') { if (!g) { i.brake = 1; return i; } i.go = g.y > r.y + 6 ? 1 : 0; i.brake = g.y < r.y - 14 ? 1 : 0; return i; }
  if (r.kind === 'heli') { if (!g) return i; const q = to(r, g); i.steer = q.steer; const home = r.next >= r.stops.length; if (home && q.d < 400) { i.steer = 0; i.brake = q.d < 14 || r.y - r.pad[1] > 60 ? 1 : 0; } else i.go = g.y > r.y || !r.aloft ? 1 : 0; return i; }
  if (!g) return i; const q = to(r, g); i.steer = q.steer; i.go = Math.abs(q.e) < 1.2 ? 1 : r.v < 2 ? 1 : 0; if (r.kind === 'ski') { i.go = r.v < 4 ? 1 : 0; i.brake = Math.abs(q.e) > 0.5 && r.v > 9 || r.v > 17 ? 1 : 0; } if (r.kind === 'speed') { i.go = Math.abs(q.e) < 0.6 || r.v < 7 ? 1 : 0; } return i;
}
function check(r, W, id, was) {
  const { L } = W, n = id + ' ' + r.kind; assert.ok(Number.isFinite(r.x + r.y + r.z + r.h + r.v + r.pitch + r.roll), n); assert.ok(Math.abs(r.x) < 11000 && Math.abs(r.z) < 11000, n + ' off the map'); assert.ok(r.y > L.height(r.x, r.z) - 1.4, n + ' under the ground ' + (r.y - L.height(r.x, r.z)).toFixed(1)); assert.ok(Math.hypot(r.x - was[0], r.z - was[2]) < 1.2 && Math.abs(r.y - was[1]) < 1.3, n + ' jumped');
  if (WET.includes(r.kind)) assert.ok(L.wet(r.x, r.z), n + ' left the water'); else if (!['heli', 'balloon', 'cable', 'train', 'coaster'].includes(r.kind)) assert.ok(!L.wet(r.x, r.z), n + ' in the water');
  for (const p of L.site?.places ?? []) if (p.holy) { const d = Math.hypot(p.x - r.x, p.z - r.z); assert.ok(d > 89 || r.y - L.height(r.x, r.z) > 120, n + ' at ' + p.name); }
}
// first, because Bir has to be the first map loaded
test('stars are kept, points grow only with better rides, and a damaged save is safe', async () => {
  const { fresh, Quest, readSave } = await import('../src/game/quest.ts'), { Air } = await import('../src/game/air.ts'), [W] = world('bir'), s = fresh(), q = new Quest(W.L, new Air(W.L), s, { x: 0, z: 0 });
  assert.deepEqual(q.ride('bir:train', 2), { points: 100, record: false }); assert.deepEqual(q.ride('bir:train', 1), { points: 10, record: false }); assert.deepEqual(q.ride('bir:train', 3), { points: 50, record: true }); assert.equal(s.rides['bir:train'], 3); q.pick(); assert.equal(s.points, 170);
  assert.deepEqual(readSave(JSON.stringify(s)).rides, { 'bir:train': 3 }); assert.deepEqual(readSave(JSON.stringify({ rides: { 'bir:train': 9, '<b>:x': 2, 'goa:speed': 2, 'a': 1, 'bir:ski': 'x' } })).rides, { 'goa:speed': 2 }); assert.deepEqual(readSave('{"rides":[1,2]}').rides, {}); assert.deepEqual(readSave('{"points":5}').rides, {});
});
for (const id of ['bir', ...new Set(Object.values(OFFER).flat().filter(p => p !== 'bir'))]) if (!only || offers(id).some(k => only.split(',').includes(k))) test('rides at ' + id, () => {
  const [W, G] = world(id);
  for (const kind of offers(id)) if (!only || only.split(',').includes(kind)) {
    const f = G.open(0, id === 'bir' ? 5600 : 0, 0, 600, 12) ?? [0, 0], t0 = performance.now(), r = makeTour(kind, W, G, id, { x: f[0], z: f[1], h: 0 }), ms = performance.now() - t0; assert.ok(r, id + ' has no room for ' + kind);
    let bumps = 0; const cues = {}; r.onBump = () => bumps++; r.onCue = c => cues[c] = (cues[c] ?? 0) + 1; assert.ok(r.exit() || r.aloft, 'can get off'); let t = 0, top = 0;
    for (; t < 900 && !r.done; t += dt) { const was = [r.x, r.y, r.z]; r.step(dt, good(r)); for (const q of r.flowers) if (!q.got && Math.hypot(q.x - r.x, q.z - r.z) < r.grab && Math.abs(q.y - r.y - 1) < r.grab + 1.5) q.got = true; top = Math.max(top, r.v); check(r, W, id, was); }
    console.log(id, kind, r.done ? r.stars + ' stars' : 'NOT DONE', 'in', Math.round(t), 's, flowers', r.got + '/' + r.flowers.length, 'top', Math.round(top * 3.6), 'km/h, path', Math.round(r.gone), 'm, line', Math.round(r.line?.len ?? 0), 'bumps', bumps, JSON.stringify(cues), Math.round(ms) + ' ms'); assert.ok(r.done, id + ' ' + kind + ' can be finished'); assert.ok(r.stars >= 2, id + ' ' + kind + ' ' + r.stars); assert.ok(r.exit(), id + ' ' + kind + ' somewhere to get off');
    // nobody at the controls, then a careless pair of hands
    for (const wild of [0, 1]) { const q = makeTour(kind, W, G, id, { x: f[0], z: f[1], h: 0 }); for (let i = 0; i < 60 * 80; i++) { const was = [q.x, q.y, q.z]; q.step(dt, wild ? { steer: Math.sin(i * 0.011) * 1.2 > 0.4 ? 1 : Math.sin(i * 0.005), go: i % 700 < 520 ? 1 : 0, brake: i % 700 > 600 ? 1 : 0 } : { steer: 0, go: 0, brake: 0 }); check(q, W, id, was); } }
  }
});
test('every ride has a place, and every place exists', () => { const ids = JSON.parse(readFileSync(new URL('index.json', dir), 'utf8')).map(p => p.id); for (const k of TOURS) for (const p of OFFER[k]) assert.ok(p === 'bir' || ids.includes(p), p); assert.ok(TOURS.length <= 20); });
test('every ride has its words in both languages, and a friend can see which one you are on', async () => {
  const { RIDE, CUE, NAME } = await import('../src/tales/rides.ts'), { DOING } = await import('../src/game/friends.ts'), { Safari } = await import('../src/game/rides.ts'), two = t => Array.isArray(t) && t.length === 2 && t.every(x => x.length > 1) && /[\u0900-\u097f]/.test(t[1]) && !/—/.test(t.join());
  for (const k of TOURS) { const w = RIDE[k]; for (const f of ['tip', 'go', 'brake', 'done']) assert.ok(two(w[f]), k + ' ' + f); for (const p of OFFER[k]) assert.ok(two(w.at?.[p] ?? w.fact), k + ' fact at ' + p); for (const p in w.at ?? {}) assert.ok(OFFER[k].includes(p), k + ' has a fact for ' + p); }
  for (const k in CUE) assert.ok(two(CUE[k]), k); for (const k of new Set(Object.values(Safari.KINDS).flat())) assert.ok(NAME[k], k);
  assert.equal(DOING.indexOf('ride'), 9); TOURS.forEach((k, i) => { const r = i / 10; assert.ok(r <= 2); assert.equal(TOURS[Math.round(Math.round(r * 1000) / 1000 * 10)], k); });   // the room server keeps turns of -2 to 2 and doings of 0 to 9
});
