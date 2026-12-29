// Starting on foot or in a vehicle: a safe, open spot at every place.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { Land } from '../src/core/land.ts'; import { Roads } from '../src/core/roads.ts'; import { Blocks } from '../src/game/blocks.ts'; import { Ground } from '../src/game/story.ts'; import { groundStart } from '../src/game/start.ts'; import { Ride } from '../src/game/drive.ts'; import { comfort } from '../src/game/comfort.ts';
const dir = new URL('../public/places/', import.meta.url), list = JSON.parse(readFileSync(new URL('index.json', dir), 'utf8')), ids = [...new Set(['bir', ...(Array.isArray(list) ? list : list.places ?? Object.values(list)[0]).map(p => p.id ?? p[0])])];
test('every place has a dry, open ground start, clear of holy places, for feet and wheels', () => {
  assert.ok(ids.length >= 127); let near = 0; const plain = [];
  for (const id of ids) { const L = new Land(new Uint8Array(gunzipSync(readFileSync(new URL(id + '.bin.gz', dir))))), B = L.site ? new Blocks(L) : null, R = new Roads(L), G = new Ground(L, B, [], R);
    for (const drive of [false, true]) { const s = groundStart(G, [], drive); assert.ok(Number.isFinite(s.x + s.z + s.h), id); assert.ok(!L.wet(s.x, s.z), id + ' starts in water'); assert.ok(G.free(s.x, s.z), id + ' starts in a wall'); assert.ok(G.steep(s.x, s.z) < 2.6, id + ' starts on a cliff'); if (s.to) near++; else plain.push(id + (drive ? ' wheels' : ' feet'));
      for (const q of L.site?.places ?? []) if (q.holy && s.to) assert.ok(Math.hypot(q.x - s.x, q.z - s.z) > 140, id + ' starts too near ' + q.name);
      if (drive) { let far = 0; for (const turn of [0, 1.57, 3.14, 4.71]) { const r = new Ride({ L, blocks: B, solids: [], roads: R, traffic: null }, 'jeep', s.x, s.z, s.h + turn); for (let i = 0; i < 240; i++) r.step(1 / 60, { steer: 0, go: 1, brake: 0 }); far = Math.max(far, Math.hypot(r.x - s.x, r.z - s.z)); } assert.ok(far > 20, id + ': a jeep cannot get away, ' + far.toFixed(0) + ' m'); } } }
  console.log('beside a sight', near, 'of', ids.length * 2, '| at the landing field:', plain.join(', ')); assert.ok(near > ids.length);
});
test('the choice is remembered, and a damaged one means the glider', () => { assert.equal(comfort({ start: 'bike' }).start, 'bike'); assert.equal(comfort({ start: 'rocket' }).start, 'wing'); assert.equal(comfort(null).start, 'wing'); });
