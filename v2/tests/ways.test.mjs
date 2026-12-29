// Coming out of any building, you can walk away from it, and a ride taken there can drive away.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { Land } from '../src/core/land.ts'; import { Roads } from '../src/core/roads.ts'; import { Blocks } from '../src/game/blocks.ts'; import { Ground } from '../src/game/story.ts'; import { Waters } from '../src/game/water.ts'; import { outdoors, wander, Yard } from '../src/game/ways.ts';
const at = f => new URL('../public/' + f, import.meta.url), J = f => JSON.parse(readFileSync(at(f), 'utf8')), all = [...J('rites/index.json').temples, ...J('insides/index.json')];
test('nobody comes out of a building into a walled yard', () => {
  const bad = []; let far = 0; for (const id of new Set(all.map(t => t.p))) { if (id === 'bir') continue; const L = new Land(new Uint8Array(gunzipSync(readFileSync(at(`places/${id}.bin.gz`))))); if (!L.site) continue; const blocks = new Blocks(L), roads = new Roads(L), water = new Waters(L, roads), G = new Ground(L, blocks, [], roads), F = { L, blocks, water };
    for (const t of all.filter(t => t.p === id)) { const s = L.site.places[t.i], q = outdoors(F, G, s.x, s.z, 34); if (!q || !wander(F, ...q, G.top(...q)).out) { bad.push(t.id); continue; } far = Math.max(far, Math.hypot(q[0] - s.x, q[1] - s.z)); if (!wander(F, ...q, G.top(...q), 500, 60000, true).out && !outdoors(F, G, ...q, 4, 900, true)) bad.push(t.id + ' by car'); } }
  console.log('farthest way out', Math.round(far), 'm'); assert.deepEqual(bad, []);
});
test('landing in a closed yard is noticed at once, quickly, and the way out leads away', () => {
  const id = J('rites/index.json').temples.find(t => t.id === 'meenakshi-temple' || /Meenakshi/.test(t.n)).p, L = new Land(new Uint8Array(gunzipSync(readFileSync(at(`places/${id}.bin.gz`))))), blocks = new Blocks(L), roads = new Roads(L), water = new Waters(L, roads), G = new Ground(L, blocks, [], null), F = { L, blocks, water }, s = L.site.places.find(q => /Meenakshi/.test(q.name)), Y = new Yard(() => F);
  let shut = null, slow = 0; for (let r = 4; r < 120 && !shut; r += 6) for (let a = 0; a < 6.28; a += 0.5) { const x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r; if (!G.free(x, z)) continue; const t = performance.now(), q = new Yard(() => F).shut(x, z, G.top(x, z)); slow = Math.max(slow, performance.now() - t); if (q) { shut = [x, z]; break; } }
  assert.ok(shut, 'the temple has a closed yard'); assert.equal(Y.shut(...shut, G.top(...shut)), true); const n = Y.looks; for (let i = 0; i < 50; i++) Y.shut(...shut, G.top(...shut)); assert.equal(Y.looks, n, 'it looks only once');
  const q = outdoors(F, G, ...shut, 4); assert.ok(q); assert.equal(Y.shut(...q, G.top(...q)), false); console.log('longest look', slow.toFixed(1), 'ms, way out', Math.hypot(q[0] - shut[0], q[1] - shut[1]).toFixed(0), 'm'); assert.ok(slow < 400);
});
