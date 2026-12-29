// Plays the whole guided flight with only the controls a player has, then checks scoring and saving.
import test from 'node:test'; import assert from 'node:assert/strict'; import { gunzipSync } from 'node:zlib'; import { readFileSync } from 'node:fs';
import { COLONY, FIELD, Land } from '../src/core/land.ts'; import { Air } from '../src/game/air.ts'; import { Pilot } from '../src/game/flight.ts'; import { fresh, Quest, readSave, STEPS, WINGS, PLACES } from '../src/game/quest.ts';
const raw = gunzipSync(readFileSync(new URL('../public/places/bir.bin.gz', import.meta.url))), L = new Land(new Uint8Array(raw)), air = new Air(L), GOMPA = { x: COLONY.x + 40, z: COLONY.z - 60 };
export function autopilot(p, q, air, mem) {
  const i = { steer: 0, go: 0, brake: 0 }; if (p.mode === 'ready') { i.go = 1; return i; } if (p.mode !== 'fly') return i;
  const to = (x, z) => { const a = Math.atan2(x - p.x, z - p.z) - p.heading; return Math.max(-1, Math.min(1, -1.8 * Math.atan2(Math.sin(a), Math.cos(a)))); }, s = q.now;
  if (s === 'turn') { i.steer = p.time % 6 < 3 ? -0.7 : 0.7; return i; }
  if (s === 'climb') { const t = air.thermals[0], d = Math.hypot(t.x - p.x, t.z - p.z); i.steer = d > 95 ? to(t.x, t.z) : 0.75; return i; }
  // a person steers at the marigolds just ahead
  const see = q.flowers.filter(f => { if (f.got) return false; const e = Math.hypot(f.x - p.x, f.z - p.z), a = Math.atan2(f.x - p.x, f.z - p.z) - p.heading; return e > 12 && e < 420 && Math.cos(a) > 0.85 && Math.abs(f.y - p.y) < e * 0.35 + 15; }).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
  if (s === 'gompa') { i.steer = see ? to(see.x, see.z) : to(q.gompa.x, q.gompa.z); if (see) { i.up = see.y > p.y + 8 ? 1 : 0; i.down = see.y < p.y - 14 ? 1 : 0; return i; } i.go = p.agl > 150 ? 1 : 0; return i; }
  // lose height north of the field, then a long straight final facing south into the breeze
  const d = Math.hypot(FIELD.x - p.x, FIELD.z - p.z), gate = Math.hypot(p.x - FIELD.x, p.z - 3900); if (!mem.final && gate < 150 && p.agl < 96) mem.final = true;
  if (!mem.final) { i.steer = to(FIELD.x, 3900); if (p.agl > 96) { i.go = p.agl > 170 ? 1 : 0; if (gate < 300) i.steer = 1; } } else { i.steer = to(FIELD.x, FIELD.z + 60); if (p.agl > d * 0.13 + 6) i.brake = 0.5; if (p.agl < 9) i.brake = 1; }
  return i;
}
const play = (p, q, max = 900) => { const mem = {}, dt = 1 / 120; let t = 0; while (t < max) { const i = autopilot(p, q, air, mem); p.step(dt, i); q.update(p, i.steer, dt); t += dt; if (p.mode === 'walk' || p.mode === 'crash') break; } return t; };
const setup = save => { const p = new Pilot(L, air), q = new Quest(L, air, save, GOMPA), log = { steps: [], places: [], result: null, why: null }; q.onStep = s => log.steps.push(s); q.onPlace = s => log.places.push(s); p.onLaunch = () => q.launched(); p.onLand = l => log.result = q.landed(p, l); p.onCrash = w => log.why = w; q.newFlight(); return { p, q, log }; };
test('the guided flight can be finished with the player’s controls', () => {
  const save = fresh(), { p, q, log } = setup(save), t = play(p, q);
  assert.equal(log.why, null, 'crashed: ' + log.why + ' at ' + [p.x, p.z].map(Math.round)); assert.ok(log.result, 'never landed, step ' + q.now + ' ' + [p.x, p.agl, p.z].map(Math.round)); assert.ok(log.result.landing.onField, JSON.stringify(log.result.landing)); assert.ok(log.result.landing.soft, 'touchdown ' + log.result.landing.vs);
  assert.deepEqual(log.steps, ['run', 'turn', 'climb', 'gompa', 'land', null]); assert.ok(save.guided); assert.ok(t > 90 && t < 600, 'took ' + t); assert.ok(log.result.gain >= 80); assert.ok(log.result.flowers >= 10, 'only ' + log.result.flowers + ' marigolds on the guided route'); for (const k of ['billing', 'gompa', 'field']) assert.ok(save.found.includes(k), k);
  assert.equal(save.points, log.result.total + save.found.length * 100); console.log('flight', Math.round(t) + ' s', JSON.stringify(log.result), log.places.join());
});
test('missing the warm air does not leave a new player stuck', () => {
  const save = fresh(), { p, q } = setup(save); q.launched(); q.step = STEPS.indexOf('climb'); p.mode = 'fly'; p.x = 200; p.z = 3000; p.y = 1900; q.update(p, 0, 0.01); assert.equal(q.now, 'gompa');
});
test('a second flight is free, and points add up once', () => {
  const save = fresh(); save.guided = true; const { p, q, log } = setup(save); assert.equal(q.now, null); play(p, q); assert.equal(log.why, null); assert.ok(log.result); const n = save.points; q.newFlight(); assert.equal(save.points, n); assert.equal(q.now, null);
});
test('saves survive a round trip and damaged ones are made safe', () => {
  const s = { ...fresh(), points: 950, found: ['tea', 'snow'], guided: true, wing: 'kangra' }; assert.deepEqual(readSave(JSON.stringify(s)), s);
  for (const bad of [null, '', '{', '[]', 'null', '7', '{"points":-5}', '{"points":"x","found":"no","wing":"zzz"}', '{"points":1e999}', '{"found":["tea","tea","moon"]}', '{"wing":"monal","points":0}']) { const r = readSave(bad); assert.ok(Number.isFinite(r.points) && r.points >= 0, bad); assert.ok(WINGS.some(w => w.id === r.wing && w.cost <= r.points), 'wing ' + bad); assert.equal(new Set(r.found).size, r.found.length); assert.ok(r.found.every(f => PLACES.includes(f))); }
});
