import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { FIELD, LAUNCH, Land } from '../src/core/land.ts'; import { Air } from '../src/game/air.ts'; import { Pilot } from '../src/game/flight.ts'; import { SOUND, Storm } from '../src/game/storm.ts';
import { FRESH, Live, liveUrl, readReply, realKind } from '../src/game/live.ts'; import { AUTO, BIR, climate, india, skyNow } from '../src/game/weather.ts';
const D = new URL('../public/places/', import.meta.url), un = f => new Uint8Array(gunzipSync(readFileSync(new URL(f, D)))), spots = JSON.parse(readFileSync(new URL('index.json', D))), L = new Land(un('bir.bin.gz')), mid = [(LAUNCH.x + FIELD.x) / 2, (LAUNCH.z + FIELD.z) / 2];
const run = (s, secs, at, each) => { for (let i = 0; i < secs * 10; i++) { s.step(0.1, ...at); each?.(i / 10); } }, fresh = () => { const s = new Storm(L); s.begin(); return s; };
test('a storm is seen far off, warns twice, arrives, passes, and another comes after a rest', () => {
  const s = fresh(), at = [mid[0], 2000, mid[1]], first = {}, seen = []; let passed = 0; s.onLevel = l => seen.push(l); s.onPassed = () => passed++;
  run(s, 1300, at, t => { first[s.level] ??= t; assert.ok(s.rain >= 0 && s.rain <= 1 && s.dark <= 1 && s.gust <= 1); });
  assert.ok(first[1] < 5, 'warned at once'); assert.ok(first[2] > 120 && first[2] < 260, 'time to fly first: ' + first[2]); assert.ok(first[3] - first[2] > 90, 'time to land: ' + (first[3] - first[2])); assert.deepEqual(seen.slice(0, 3), [1, 2, 3]); assert.equal(passed, 1);
  assert.ok(s.on || s.quiet); assert.equal(seen.filter((l, i) => i && l === seen[i - 1]).length, 0);
});
test('it rains under the storm and stays dry far away', () => {
  const s = fresh(); let wet = 0, far = 0; run(s, 560, [mid[0], 2000, mid[1]], () => { wet = Math.max(wet, s.rain); }); const f = fresh(); run(f, 560, [mid[0], 2000, mid[1] + 9000], () => { far = Math.max(far, f.rain, f.gust); }); assert.ok(wet > 0.85, wet); assert.ok(far < 0.02, far);
});
test('the edge lifts, the rain sinks, and gusts blow outward', () => {
  const s = fresh(); run(s, 200, [mid[0], 2000, mid[1]]); const y = s.base - 300, mean = (x, z) => { let a = 0; for (let i = 0; i < 400; i++) { s.step(0.02, mid[0], 2000, mid[1]); a += s.lift(s.x + x, y, s.z + z); } return a / 400; };
  assert.ok(mean(s.r * 1.35, 0) > 3); assert.ok(mean(0, 0) < -3); assert.ok(Math.abs(mean(s.r * 3, 0)) < 0.01); assert.ok(s.windX(s.x + s.r * 1.2, s.z) > 3); assert.ok(s.windX(s.x - s.r * 1.2, s.z) < -3); assert.equal(s.windX(s.x + s.r * 3, s.z), 0);
});
test('thunder comes later the farther the flash, flashes are never close together or on top of you', () => {
  const s = fresh(), at = [mid[0], 1500, mid[1]], bolts = [], heard = []; let last = null, now = 0; s.onThunder = d => heard.push([now, d]);
  run(s, 700, at, t => { now = t; if (s.bolt !== last) { last = s.bolt; if (last) bolts.push([t, Math.hypot(last.x - at[0], last.z - at[2])]); } });
  assert.ok(bolts.length > 25); for (let i = 1; i < bolts.length; i++) assert.ok(bolts[i][0] - bolts[i - 1][0] >= 4.9); for (const [, d] of bolts) assert.ok(d > 500);
  for (const [t, d] of heard) { const b = bolts.find(q => Math.abs(q[1] - d) < 0.01); assert.ok(Math.abs(t - b[0] - d / SOUND) < 0.3); }
});
test('starting again gives you the same storm from the beginning', () => {
  const s = fresh(), a = [s.x, s.z]; run(s, 100, [0, 2000, 0]); s.again(); assert.deepEqual([s.x, s.z, s.level], [...a, 0]); s.stop(); assert.equal(s.lift(s.x, 1000, s.z), 0); assert.equal(s.rock(), 0);
});
test('a pilot who heads down at the warning lands before the gusts, and nothing in a storm breaks the flight', () => {
  const air = new Air(L), s = air.storm = new Storm(L), go = plan => { s.begin(); const p = new Pilot(L, air), r = { gust: null, end: null }; p.onLand = l => { r.end = 'land'; r.level = s.level; }; p.onCrash = () => { r.end = 'crash'; }; for (let i = 0; i < 120 * 900 && !r.end; i++) { p.step(1 / 120, p.mode === 'ready' ? { steer: 0, go: 1, brake: 0 } : plan(p)); if (p.mode !== 'ready') s.step(1 / 120, p.x, p.y, p.z); assert.ok(Number.isFinite(p.x + p.y + p.z + p.heading)); } r.t = p.time; return r; };
  const home = p => { const a = Math.atan2(FIELD.x - p.x, FIELD.z - p.z) - p.heading, d = Math.hypot(FIELD.x - p.x, FIELD.z - p.z), high = p.agl > d / 5 + 60; return { steer: high && d < 500 ? 0.8 : Math.max(-1, Math.min(1, -Math.atan2(Math.sin(a), Math.cos(a)) * 1.5)), go: high ? 1 : 0, brake: p.agl < 12 ? 1 : 0 }; }, r = go(home);
  assert.equal(r.end, 'land'); assert.ok(r.level < 3, 'level ' + r.level + ' after ' + r.t);
  const w = go(p => { const a = Math.atan2(s.x - p.x, s.z - p.z) - p.heading; return { steer: Math.max(-1, Math.min(1, -Math.atan2(Math.sin(a), Math.cos(a)))), go: 0, brake: 0 }; }); assert.ok(w.t < 901);   // chasing it: the test is that no number breaks
});
test('caught in the pull under the cloud, flying straight and fast away from it always gets you out', () => {
  const air = new Air(L), s = air.storm = new Storm(L); for (let k = 0; k < 8; k++) {
    s.begin(); run(s, 300, [mid[0], 2000, mid[1]]); const a = k * Math.PI / 4, p = new Pilot(L, air); p.toLaunch(); p.mode = 'fly'; p.time = 60; p.x = s.x + Math.sin(a) * s.r * 1.35; p.z = s.z + Math.cos(a) * s.r * 1.35; p.y = s.base - 250; p.heading = a; p.speed = 17; assert.ok(air.lift(p.x, p.y, p.z) > 2, 'pulled up at ' + k);
    let t = 0; while (t < 240 && p.mode === 'fly' && Math.hypot(p.x - s.x, p.z - s.z) < s.r * 2.7) { const b = Math.atan2(p.x - s.x, p.z - s.z) - p.heading; p.step(1 / 60, { steer: Math.max(-1, Math.min(1, -Math.atan2(Math.sin(b), Math.cos(b)) * 2)), go: 1, brake: 0 }); s.step(1 / 60, p.x, p.y, p.z); t += 1 / 60; }
    assert.equal(p.mode, 'fly', 'side ' + k); assert.ok(t < 180, 'side ' + k + ' took ' + t); assert.ok(p.y < s.base + 700, 'side ' + k + ' reached ' + (p.y - s.base));
  }
});
test('the storm reaches every place in time, with its cloud above the launch', () => {
  for (const id of ['bir', ...spots.map(s => s.id)]) { const M = new Land(un(id + '.bin.gz')), s = new Storm(M); s.begin(); const x = (LAUNCH.x + FIELD.x) / 2, z = (LAUNCH.z + FIELD.z) / 2; assert.ok(s.base > M.height(LAUNCH.x, LAUNCH.z) + 400, id); let t = 0; while (s.level < 3 && t < 600) { s.step(0.5, x, 1000, z); t += 0.5; } assert.ok(t > 220 && t < 420, id + ' ' + t); }
});
test('storm days: before the monsoon and in it, never in the cold desert, by themselves only after noon', () => {
  const dry = { id: 'leh', lat: 34.16, lon: 77.58, high: 5500, dry: true }, east = { id: 'puri', lat: 19.8, lon: 85.83, high: 40 }; let n = 0; assert.equal(climate(dry), 'cold');
  for (let d = 1; d <= 365; d++) { const noon = new Date(Date.UTC(2027, 0, d, 8)), dawn = new Date(Date.UTC(2027, 0, d, 1)); assert.notEqual(skyNow(dry, AUTO, noon).kind, 'storm'); const k = skyNow(east, AUTO, noon); if (k.kind === 'storm') { n++; assert.ok(k.season === 'summer' || k.season === 'rains'); assert.equal(skyNow(east, AUTO, dawn).kind, 'cloudy'); } }
  assert.ok(n > 8 && n < 50, n);
});
test('live weather: only the place is sent, replies are checked, and your own choice still wins', async () => {
  const u = new URL(liveUrl(BIR)); assert.equal(u.host, 'api.open-meteo.com'); assert.deepEqual([...u.searchParams.keys()], ['latitude', 'longitude', 'current']); assert.equal(u.searchParams.get('latitude'), '32.04');
  assert.deepEqual([0, 1, 3, 45, 61, 75, 80, 85, 95, 99].map(c => realKind(c, 10, 0)), ['clear', 'clear', 'cloudy', 'mist', 'rain', 'snow', 'rain', 'snow', 'storm', 'storm']); assert.equal(realKind(1, 80, 0), 'cloudy'); assert.equal(realKind(2, 30, 0.5), 'rain');
  const good = { current: { weather_code: 95, cloud_cover: 90, precipitation: 2, temperature_2m: 21.6, wind_speed_10m: 14.2 } }; assert.deepEqual(readReply(good, 'bir', 5), { id: 'bir', at: 5, kind: 'storm', temp: 22, wind: 14 }); for (const bad of [null, {}, { current: {} }, { current: { ...good.current, temperature_2m: 900 } }, { current: { ...good.current, weather_code: '95' } }]) assert.equal(readReply(bad, 'bir', 5), null);
  const t = new Date(Date.UTC(2027, 0, 5, 1)); assert.equal(skyNow(BIR, AUTO, t, false, 'storm').kind, 'storm'); assert.equal(skyNow(BIR, { ...AUTO, kind: 'mist' }, t, false, 'storm').kind, 'mist'); assert.equal(skyNow(BIR, AUTO, t, true, 'storm').kind, 'clear'); assert.ok(india(t).hour < 9);
  let asks = 0, ok = true; const l = new Live(BIR, async (_, o) => { asks++; assert.equal(o.credentials, 'omit'); assert.equal(o.referrerPolicy, 'no-referrer'); if (!ok) throw new Error('offline'); return { ok: true, json: async () => good }; }); await l.look(0); assert.equal(asks, 0, 'off by itself');
  l.on = true; await l.look(1e6); assert.equal(l.state, 'live'); await l.look(1e6 + FRESH - 1); assert.equal(asks, 1); ok = false; await l.look(1e6 + FRESH); assert.equal(l.state, 'live'); assert.equal(asks, 2); await l.look(1e6 + FRESH + 60e3); assert.equal(asks, 2); await l.look(1e6 + FRESH * 5); assert.equal(l.state, 'none'); assert.equal(l.real, null); l.set(false); assert.equal(l.state, 'off');
});
