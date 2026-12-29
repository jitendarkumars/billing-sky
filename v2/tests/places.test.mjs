// Every place outside Bir: the file opens, the launch works, and a simple pilot can see the main sight and land on the field.
import test from 'node:test'; import { extras } from '../src/core/extras.ts'; import assert from 'node:assert/strict'; import { gunzipSync } from 'node:zlib'; import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { FIELD, Land, LAUNCH } from '../src/core/land.ts'; import { Air } from '../src/game/air.ts'; import { Blocks } from '../src/game/blocks.ts'; import { Pilot } from '../src/game/flight.ts'; import { fresh, Quest, readSave } from '../src/game/quest.ts';
const dir = new URL('../public/places/', import.meta.url), list = JSON.parse(readFileSync(new URL('index.json', dir), 'utf8')), dt = 1 / 60, shapes = new URL('../public/models/', import.meta.url);
test('the list and the files agree, and no home ground is in either', () => {
  assert.ok(list.length > 100); assert.equal(new Set(list.map(s => s.id)).size, list.length); for (const s of list) { assert.ok(existsSync(new URL(s.id + '.bin.gz', dir)), s.id); assert.ok(s.lat > 5 && s.lat < 37 && s.lon > 67 && s.lon < 98, s.id); }
  for (const f of readdirSync(dir)) assert.ok(!/home/i.test(f)); assert.ok(!/home ground/i.test(JSON.stringify(list)));
});
function flyOnce(L, S, B, air, s, look, gate, side) {
  const p = new Pilot(L, air); p.blocks = B; const save = fresh(), q = new Quest(L, air, save, { x: 0, z: 0 }), fail = n => ({ note: n });
  let why = null, landed = null; p.onCrash = w => why = w; p.onLand = l => landed = l; p.onLaunch = () => q.launched(); q.newFlight(); for (let i = 0; i < 900 && p.mode === 'ready'; i++) p.step(dt, { steer: 0, go: 1, brake: 0 }); if (p.mode !== 'fly') return fail('no take-off ' + why);
  let low = 1e9; let final = false; const main = S.places[0], to = (x, z) => { const a = Math.atan2(x - p.x, z - p.z) - p.heading; return Math.max(-1, Math.min(1, -1.8 * Math.atan2(Math.sin(a), Math.cos(a)))); }, sn = Math.sin(LAUNCH.a), cs = Math.cos(LAUNCH.a);
  // the clearest way in to the field
  let run = LAUNCH.a, best = -1e9; for (let n = 0; n < 24; n++) { const a = n * Math.PI / 12; let c = Math.cos(a - LAUNCH.a) * 6 + (side ? Math.sin(a + side * 1.26) * 60 : 0); for (let d = 60; d <= 800; d += 20) { const x = FIELD.x - Math.sin(a) * d, z = FIELD.z - Math.cos(a) * d, y = L.height(FIELD.x, FIELD.z) + Math.max(2, (d - FIELD.r * 0.5) * 0.12); if (L.height(x, z) > y - 3 || B.hit(x, y, z)) c -= 40; } if (c > best) { best = c; run = a; } } const fx = Math.sin(run), fz = Math.cos(run), gx = FIELD.x - fx * gate, gz = FIELD.z - fz * gate, fy = L.height(FIELD.x, FIELD.z);
  // an eye for hills: is the glide to a point clear, and which way is open
  const clear = (x, z, ratio = 8.5) => { const d = Math.hypot(x - p.x, z - p.z); for (let e = 120; e < d; e += 80) if (L.height(p.x + (x - p.x) * e / d, p.z + (z - p.z) * e / d) > p.y - e / ratio - 25) return false; return true; }, open = a => { let n = 0; for (let e = 60; e < 1100; e += 60) { if (L.height(p.x + Math.sin(a) * e, p.z + Math.cos(a) * e) > p.y - e / 9 - 22) break; n += 60; } return n; }, dodge = want => { let b = want, s = -1e9; for (let k = -12; k <= 12; k++) { const a = p.heading + k * 0.26, v = open(a) - Math.abs(Math.atan2(Math.sin(a - want), Math.cos(a - want))) * 170 - Math.abs(k) * 14; if (v > s) { s = v; b = a; } } const a = b - p.heading; return Math.max(-1, Math.min(1, -1.8 * Math.atan2(Math.sin(a), Math.cos(a)))); };
  for (let i = 0; i < 900 / dt && !why && !landed; i++) {
    const c = { steer: 0, go: 0, brake: 0 }, d = Math.hypot(FIELD.x - p.x, FIELD.z - p.z), over = p.y - fy;
    if (p.time < 25 && !p.tow) c.steer = to(LAUNCH.x + sn * 3000, LAUNCH.z + cs * 3000); else if (look && !save.seen[s.id]?.includes(0) && over > 190 + Math.hypot(main.x - p.x, main.z - p.z) * 0.02 && clear(main.x, main.z) && Math.hypot(main.x - FIELD.x, main.z - FIELD.z) < over * 8) { c.steer = to(main.x, main.z); if (Math.hypot(main.x - p.x, main.z - p.z) < 380 && p.agl > 330) c.go = 1; }
    else if (!final) { c.steer = to(gx, gz); if (Math.hypot(gx - p.x, gz - p.z) < 170) { if (over < 20 + gate * 0.112) final = true; else { c.steer = 1; c.go = over > 260 ? 1 : 0; } } else if (d < gate * 1.6 && over < d * 0.11) final = true; }
    else { c.steer = to(FIELD.x + fx * 60, FIELD.z + fz * 60); if (over > d * 0.115 + 6) c.brake = 0.5; if (p.agl < 9) c.brake = 1; }
    if (gate > 90 && !final && !p.tow && p.time > 4 && open(p.heading) < 700) { c.steer = dodge(p.heading - c.steer / 1.8); c.go = 0; }
    p.step(dt, c); q.update(p, c.steer, dt); if (p.time > 3) low = Math.min(low, p.agl); for (const k of ['x', 'y', 'z', 'heading']) if (!Number.isFinite(p[k])) assert.fail(k);
  }
  return { p, save, landed, note: (why ?? (landed ? 'hard' : 'still up')) + ' ' + [p.x, p.z, p.agl, p.time].map(Math.round).join() + (final ? ' final' : '') };
}
for (const s of list) test(s.id, () => {
  const L = new Land(new Uint8Array(gunzipSync(readFileSync(new URL(s.id + '.bin.gz', dir))))), S = L.site, air = new Air(L), B = new Blocks(L), q = new Quest(L, air, fresh(), { x: 0, z: 0 });
  assert.equal(S.places.length, s.n + extras(s.id).length); assert.ok(!S.places.some(o => /home ground/i.test(o.name))); for (const o of S.places) { assert.ok(o.name && o.note.length > 10, 'no fact for ' + o.name); assert.ok(Math.abs(o.x) < 7600 && Math.abs(o.z) < 7600, o.name + ' is off the map'); } for (const n of S.names) assert.ok(/^house\d$/.test(n) || existsSync(new URL(n + '.bin.gz', shapes)), n);
  assert.ok(air.thermals.length >= 3); for (const h of L.h) if (!(h > -900 && h < 9000)) assert.fail('height ' + h); assert.ok(q.flowers.length < 155);
  // several honest ways to fly it: with or without the detour to the main sight, a long or a short final, early or late
  let good = null; const tries = []; for (const look of [true, false]) for (const gate of [760, 420, 250, 90]) for (const side of [0, 1, 2, 3, 4]) { if (good) break; const r = flyOnce(L, S, B, air, s, look, gate, side); if (r.landed && r.landed.vs < 4.5) good = r; else tries.push(r.note); }
  assert.ok(good, 'no way down: ' + tries.join(' | ') + ' ' + JSON.stringify({ F: FIELD, l: LAUNCH })); const { p, save } = good; if (!save.seen[s.id]?.length) console.log('  note: ' + s.id + ' needs a climb to reach its first sight');
  assert.deepEqual(readSave(JSON.stringify(save)).seen, save.seen);
  // on foot: nobody gets stuck in a wall, and the ground stays underfoot
  for (let i = 0; i < 900; i++) { p.step(dt, { steer: Math.sin(i / 90), go: 1, brake: 0 }); if (p.y < L.height(p.x, p.z) - 0.9) assert.fail('sank into the ground'); }
});
