import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { Land } from '../src/core/land.ts'; import { Blocks } from '../src/game/blocks.ts'; import { Roads } from '../src/core/roads.ts'; import { Ground } from '../src/game/story.ts';
import { pack, unpack, tagOf, SKIES, TINTS, CUTS } from '../src/game/shot.ts'; import { ALBUM, THEMES, checks, daysLeft, fits, match, slack, starsOf, themeOf, weekOf } from '../src/game/album.ts';
import { mark, sees, stand } from '../src/game/view.ts'; import { canFall, SEASONS, HOURS } from '../src/game/weather.ts'; import { fresh, readSave } from '../src/game/quest.ts';
const un = f => new Uint8Array(gunzipSync(readFileSync(new URL('../public/places/' + f, import.meta.url)))), bir = new Land(un('bir.bin.gz')), atlas = JSON.parse(readFileSync(new URL('../public/places/index.json', import.meta.url)));
const shot = (o = {}) => ({ place: 'taj-mahal', x: 120.4, y: 171.2, z: -310.7, yaw: -2.1, pitch: -0.12, fov: 55, wide: 1.78, look: 'warm', frame: 'card', season: 'winter', kind: 'mist', hour: 'morning', mx: 118, my: 169, mz: -316, air: false, ...o });
const facts = (o = {}) => ({ ...shot(), look: 'plain', frame: 'full', season: 'summer', kind: 'clear', hour: 'day', seen: [], pilot: false, up: 3, ...o });

test('a photo link keeps the view, and says nothing about who took it', () => {
  let seed = 7; const R = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296;
  for (let i = 0; i < 4000; i++) {
    const mx = (R() - 0.5) * 15000, my = R() * 5000, mz = (R() - 0.5) * 15000, s = shot({ x: mx + R() * 90 - 45, y: my + R() * 60, z: mz + R() * 90 - 45, yaw: (R() - 0.5) * 6.28, pitch: (R() - 0.5) * 3, fov: 12 + Math.floor(R() * 68), wide: 0.4 + R() * 2, mx, my, mz, air: R() > 0.5, look: TINTS[i % 6], frame: CUTS[i % 3], season: SEASONS[i % 4], kind: SKIES[i % 5], hour: HOURS[i % 4] }), c = pack(s), q = unpack(c);
    assert.ok(q, c); assert.match(c, /^[a-z0-9_-]+$/); assert.ok(c.length < 110, c); for (const k of ['x', 'y', 'z']) assert.ok(Math.abs(q[k] - s[k]) < 0.06); assert.ok(Math.abs(q.yaw - s.yaw) < 0.001 && Math.abs(q.pitch - s.pitch) < 0.001); for (const k of ['place', 'look', 'frame', 'season', 'kind', 'hour', 'air']) assert.equal(q[k], s[k]); assert.equal(pack(q), c); assert.ok(match(q, s, 100) >= 99);
  }
  assert.deepEqual(Object.keys(unpack(pack(shot({ name: 'someone', email: 'x' })))).sort(), Object.keys(shot()).sort());
});
test('a broken or invented link is refused, never half read', () => {
  const c = pack(shot()); for (const bad of [null, '', 'x', '1', c + '_1', c.slice(0, -1), c.replace('taj', '../'), c.replace('1_', '2_'), '<img src=x onerror=1>', '1_' + 'a'.repeat(200), '_'.repeat(13)]) assert.equal(unpack(bad), null, String(bad));
  let through = 0; for (let i = 0; i < c.length; i++) for (const ch of '0z-_%<') { const d = c.slice(0, i) + ch + c.slice(i + 1); if (d !== c && unpack(d)) through++; } assert.ok(through <= 1, through + ' altered links were read');
  assert.equal(unpack(pack(shot({ mx: 5000 }))), null, 'the camera cannot be far from the pilot'); const far = unpack(pack(shot({ x: 1e9, mx: 1e9 }))); assert.ok(far === null || Math.abs(far.x) <= 20000);
});
test('a better match always scores higher, and the same view scores full', () => {
  const s = shot(); assert.equal(match(s, s, 300), 100); assert.equal(starsOf(100), 3); let last = 101; for (const d of [0, 8, 16, 30, 60, 120, 400]) { const m = match(s, { ...s, x: s.x + d }, 300); assert.ok(m < last || m === 0, d + ' m: ' + m); last = m; }
  last = 101; for (const a of [0, 0.05, 0.12, 0.25, 0.5, 1, 2, 3]) { const m = match(s, { ...s, yaw: s.yaw + a }, 300); assert.ok(m < last || m === 0); last = m; } assert.equal(starsOf(match(s, { ...s, yaw: s.yaw + Math.PI }, 300)), 0);
  assert.ok(Math.abs(match(shot({ yaw: 3.14 }), shot({ yaw: -3.14 }), 100) - 100) <= 1, 'south from either side is the same'); assert.ok(match(s, { ...s, fov: 25 }, 300) < 75); assert.ok(match(s, { ...s, look: 'mono', frame: 'full' }, 300) >= 85, 'the look alone never costs a star');
  assert.ok(slack(shot(), 2) >= 7 && slack(shot(), 1e4) <= 60 && slack(shot({ air: true }), 2) >= 45);
});
test('everyone has the same theme for a week, and each comes round once in twelve weeks', () => {
  const mon = Date.UTC(2026, 11, 21), w = weekOf(mon); assert.equal(weekOf(mon - 1), w - 1); assert.equal(weekOf(mon + 7 * 864e5 - 1), w); assert.equal(weekOf(mon + 7 * 864e5), w + 1); assert.equal(daysLeft(mon), 7); assert.equal(daysLeft(mon + 7 * 864e5 - 1), 1);
  assert.equal(new Set(Array.from({ length: 12 }, (_, i) => themeOf(w + i).id)).size, 12);
});
test('each theme can be met, and an empty picture meets none that ask for a sight', () => {
  const one = { id: 'x:0', d: 90 }, two = [one, { id: 'x:1', d: 500 }], good = { gold: { hour: 'evening', seen: [one] }, wing: { air: true, pilot: true }, rain: { kind: 'storm', seen: [one] }, high: { up: 320 }, duo: { seen: two }, night: { hour: 'night', seen: [one] }, close: { seen: [one] }, mist: { kind: 'mist', seen: [one] }, past: { look: 'mono', seen: [one] }, winter: { season: 'winter', seen: [one] }, card: { frame: 'card', seen: [one] }, self: { pilot: true, seen: [one] } };
  for (const t of THEMES) { assert.ok(fits(t.need, facts(good[t.id]), 'x'), t.id); assert.ok(!fits(t.need, facts(), 'x'), t.id + ' met by an empty picture'); assert.ok(checks(t.need, facts(), 'x').every(c => c[0][0] && /[\u0900-\u097f]/.test(c[0][1])), t.id); assert.ok(t.title[1] && t.tip[1]); }
});
test('every page of the album is a real sight, not a holy one, that can be photographed as asked', () => {
  assert.equal(new Set(ALBUM.map(p => p.id)).size, ALBUM.length); assert.equal(ALBUM.length, 12);
  for (const P of ALBUM) {
    const n = P.need; for (const t of [P.title, P.tip, P.where]) assert.match(t[1], /[\u0900-\u097f]/); if (P.place === 'bir') { assert.ok(n.air && n.sight === undefined); continue; }
    const a = atlas.find(s => s.id === P.place); assert.ok(a, P.place); const L = new Land(un(P.place + '.bin.gz')), s = L.site.places[n.sight]; assert.ok(s, P.id); assert.ok(!s.holy, s.name + ' is a holy place'); for (const k of n.kind ?? []) assert.ok(canFall({ id: P.place, lat: a.lat, lon: a.lon, high: L.site.high, dry: !!L.site.dry }, k), P.place + ' never has ' + k);
    if (!n.air && !n.up) { const B = new Blocks(L), m = mark(L, B, n.sight), { x, z, tall } = m, q = stand(new Ground(L, B, [], new Roads(L)), m, n.near ? 50 : tall < 20 ? 30 : 110, n.near ? n.near - 15 : 420); assert.ok(q, 'no clear view to stand at in ' + P.place); assert.ok(sees(L, B, q[0], L.height(...q) + 2.6, q[1], x, z, tall)); assert.ok(!B.wall(q[0], q[1], L.height(...q)) && !L.wet(...q)); }
    assert.ok(fits(n, facts({ seen: [{ id: P.place + ':' + n.sight, d: 90 }], air: !!n.air, pilot: !!n.pilot, up: n.up ?? 3, hour: n.hour?.[0] ?? 'day', kind: n.kind?.[0] ?? 'clear', season: n.season?.[0] ?? 'summer', frame: n.frame ?? 'full' }), P.place), P.id);
  }
});
test('a building or a hill in the way hides a sight', () => {
  const flat = { height: () => 0 }, wall = (at, top) => ({ hit: (x, y) => x > at - 1 && x < at + 1 && y < top ? {} : null }); assert.ok(sees(flat, null, 0, 2, 0, 300, 0, 60)); assert.ok(!sees(flat, wall(20, 40), 0, 2, 0, 300, 0, 60), 'a high wall just in front'); assert.ok(sees(flat, wall(20, 4), 0, 2, 0, 300, 0, 60), 'over a low wall'); assert.ok(sees(flat, wall(290, 60), 0, 2, 0, 300, 0, 60), 'the wall of the sight itself');
  assert.ok(!sees({ height: x => x > 90 && x < 200 ? 80 : 0 }, null, 0, 2, 0, 300, 0, 60), 'behind a hill'); assert.ok(sees(flat, wall(20, 12), 0, 2, 0, 300, 0, 300), 'the top of a tower over the roofs');
});
test('photo progress is kept, and a damaged save is mended', () => {
  const s = fresh(); s.pics = { week: 2971, weeks: 4, done: ['taj', 'bir'], mine: [tagOf('a')], paid: { [tagOf('b')]: 2 } }; assert.deepEqual(readSave(JSON.stringify(s)).pics, s.pics); assert.deepEqual(readSave('{"points":50}').pics, fresh().pics);
  const b = readSave(JSON.stringify({ ...s, pics: { week: 'x', weeks: -2, done: [1, '<b>', 'taj', 'taj'], mine: 'no', paid: { '<i>': 3, ok: 9, fine: 1 } } })).pics; assert.deepEqual(b, { week: 0, weeks: 0, done: ['taj'], mine: [], paid: { fine: 1 } });
}); void bir;
