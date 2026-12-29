import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { AUTO, BIR, canFall, climate, HOURS, KINDS, liftWord, seasonOf, SEASONS, skyNow } from '../src/game/weather.ts';
import { crop, css, LOOKS, table } from '../src/photo.ts'; import { fresh, Quest, readSave } from '../src/game/quest.ts'; import { Land } from '../src/core/land.ts'; import { Air } from '../src/game/air.ts';
const D = new URL('../public/places/', import.meta.url), spots = JSON.parse(readFileSync(new URL('index.json', D))), un = f => new Uint8Array(gunzipSync(readFileSync(new URL(f, D)))), at = (m, d, h = 6) => new Date(Date.UTC(2027, m - 1, d, h)), all = {};
const L = new Land(un('bir.bin.gz')), A = new Air(L), Q0 = A.thermals[0], Y0 = Q0.base + 500, FULL = A.lift(Q0.x, Y0, Q0.z); A.k = 0.15; const WET = A.lift(Q0.x, Y0, Q0.z);   // Bir first: other maps change the grid
for (const s of spots) { const S = new Land(un(s.id + '.bin.gz')).site; all[s.id] = { id: s.id, lat: s.lat, lon: s.lon, high: S.high, dry: !!S.dry }; } all.bir = BIR;
test('every place has the climate it should', () => {
  const want = { cold: ['leh', 'kaza', 'pangong-tso', 'nubra-valley', 'spiti-valley'], hills: ['bir', 'shimla', 'mcleod-ganj', 'nainital', 'gulmarg', 'darjeeling-hills', 'gangtok', 'tawang'], plains: ['taj-mahal', 'red-fort', 'golden-temple', 'varanasi', 'haridwar'], desert: ['jaisalmer-fort', 'rann-of-kutch'], west: ['gateway-of-india', 'goa-beaches', 'kerala-backwaters', 'varkala-cliff', 'andaman-islands', 'mysuru-palace'], inland: ['charminar', 'puri', 'udaipur', 'howrah-bridge'], southeast: ['marina-beach', 'rameshwaram', 'puducherry', 'meenakshi-temple', 'kanyakumari'], northeast: ['kaziranga', 'majuli', 'living-root-bridges'] };
  for (const c in want) for (const id of want[c]) assert.equal(climate(all[id]), c, id);
});
test('the seasons follow the calendar', () => {
  const s = (id, m, d) => seasonOf(climate(all[id]), m * 100 + d);
  assert.equal(s('bir', 8, 1), 'rains'); assert.equal(s('bir', 10, 20), 'autumn'); assert.equal(s('bir', 1, 10), 'winter'); assert.equal(s('bir', 5, 1), 'summer');
  assert.equal(s('varkala-cliff', 6, 10), 'rains'); assert.equal(s('red-fort', 6, 10), 'summer'); assert.equal(s('marina-beach', 7, 10), 'summer'); assert.equal(s('marina-beach', 11, 10), 'rains'); assert.equal(s('leh', 7, 20), 'summer');
});
test('every day of the year gives every place a possible sky, the same for all players', () => {
  const kinds = {}; for (const q of Object.values(all)) for (let d = 1; d <= 365; d += 2) { const n = skyNow(q, AUTO, at(1, d)); assert.ok(canFall(q, n.kind), q.id + n.kind); assert.ok(n.lift >= 0 && n.lift <= 1.2); assert.deepEqual(n, skyNow(q, AUTO, at(1, d))); (kinds[climate(q)] ??= new Set()).add(n.kind); if (n.kind === 'snow') assert.equal(n.season, 'winter'); }
  assert.ok(!kinds.cold.has('rain')); assert.ok(kinds.west.has('rain')); assert.ok(kinds.plains.has('mist')); assert.ok(kinds.hills.has('snow')); assert.ok(!kinds.inland.has('snow'));
});
test('your own choice wins, snow never falls in Goa, and a story gets a clear sky', () => {
  for (const season of SEASONS) for (const kind of KINDS) for (const hour of HOURS) { const n = skyNow(BIR, { season, kind, hour }, at(8, 1)); assert.deepEqual([n.season, n.kind, n.hour], [season, kind, hour]); assert.match(liftWord(n.lift), /^lift/); const f = skyNow(BIR, { season, kind, hour }, at(8, 1), true); assert.deepEqual([f.kind, f.hour, f.lift], ['clear', 'day', 1]); }
  assert.equal(skyNow(all['goa-beaches'], { ...AUTO, kind: 'snow' }, at(1, 5)).kind, 'clear'); assert.notEqual(skyNow(BIR, AUTO, at(1, 5, 18)).hour, 'night');
});
test('cloud and rain weaken the warm air but not the wind up a slope', () => {
  assert.ok(FULL > 4 && WET < FULL * 0.35, FULL + ' ' + WET);
});
test('photos: frames, looks and collecting', () => {
  assert.deepEqual(crop(1280, 720, 'full'), { x: 0, y: 0, w: 1280, h: 720 }); for (const [w, h] of [[1280, 720], [390, 780], [740, 360]]) for (const f of ['square', 'card']) { const c = crop(w, h, f); assert.ok(c.x >= 0 && c.y >= 0 && c.x + c.w <= w + 1e-6 && c.y + c.h <= h + 1e-6); if (f === 'square') assert.ok(Math.abs(c.w - c.h) < 1e-6); }
  const on = (l, p) => { const m = table(l); return [0, 1, 2].map(r => m[r * 4] * p[0] + m[r * 4 + 1] * p[1] + m[r * 4 + 2] * p[2] + m[r * 4 + 3]); }; assert.deepEqual(on([], [10, 20, 30]), [10, 20, 30]); const g = on(LOOKS.mono, [200, 100, 50]); assert.ok(Math.abs(g[0] - g[1]) < 0.01 && Math.abs(g[1] - g[2]) < 0.01); assert.equal(css([]), 'none'); for (const k in LOOKS) for (const v of on(LOOKS[k], [128, 128, 128])) assert.ok(v > 90 && v < 190, k);
  const s = Object.create(Quest.prototype); s.save = fresh(); s.points = n => { s.save.points += n; }; assert.deepEqual(s.photo(['bir:gompa']), ['bir:gompa']); assert.deepEqual(s.photo(['bir:gompa']), []); assert.equal(s.save.points, 20);
  assert.deepEqual(readSave(JSON.stringify({ ...fresh(), shots: ['taj-mahal:0', 'taj-mahal:0', 7, '<b>:1'] })).shots, ['taj-mahal:0']); const old = { ...fresh() }; delete old.shots; assert.deepEqual(readSave(JSON.stringify(old)).shots, []);
});
