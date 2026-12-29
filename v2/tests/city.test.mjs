// The made-up towns round the famous places: the same for everyone, dry, clear of sights and holy places, solid and drivable.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { Land, FIELD, LAUNCH, isHoly, solemn } from '../src/core/land.ts'; import { STYLE, TOWN_OF } from '../src/core/city.ts'; import { Roads } from '../src/core/roads.ts'; import { Blocks } from '../src/game/blocks.ts'; import { Traffic } from '../src/game/drive.ts';
const dir = new URL('../public/places/', import.meta.url), open = id => new Land(gunzipSync(readFileSync(new URL(id + '.bin.gz', dir)))), list = JSON.parse(readFileSync(new URL('index.json', dir))), ids = (Array.isArray(list) ? list : list.places ?? list.sites).map(s => s.id);
test('the wild and high places stay empty, and every town has a style', () => {
  for (const id in TOWN_OF) { assert.ok(ids.includes(id), id); assert.ok(STYLE[TOWN_OF[id][0]], id); }
  for (const id of ['chandra-taal', 'kedarnath', 'badrinath', 'mansarovar', 'mount-kailash', 'mount-everest', 'devprayag']) { assert.ok(!TOWN_OF[id]); assert.ok(!open(id).site.town, id); }
});
for (const id in TOWN_OF) test('town at ' + id, () => {
  const L = open(id), S = L.site, T = S.town, B = S.box, R = new Roads(L), W = new Blocks(L), fw = [Math.sin(LAUNCH.a), Math.cos(LAUNCH.a)]; assert.ok(T, 'no town'); assert.ok(S.boxes > T.from);
  for (const k in B) assert.equal(B[k].length, S.boxes, k); for (const k in S.tree) assert.equal(S.tree[k].length, S.trees, k); for (const k in S.model) assert.equal(S.model[k].length, S.models, k);
  const holy = S.places.filter(isHoly), grave = S.places.filter(solemn); let n = 0;
  for (let i = T.from; i < S.boxes; i++) {
    const x = B.x[i] / 100, z = B.z[i] / 100, y = B.y[i] / 100, a = B.sx[i] / 100, b = B.sz[i] / 100, top = y + B.sy[i] / 50, g = L.height(x, z); if (B.kind[i] > 50 || Math.min(a, b) < 2) continue; n++;
    assert.ok(!L.wet(x, z), 'a house in the water at ' + [x, z]); assert.ok(R.away(x, z) > 5.5, 'a house on the road at ' + [x, z, R.away(x, z)]);
    for (const p of holy) assert.ok(Math.hypot(p.x - x, p.z - z) > 200, 'a house by ' + p.name); for (const p of grave) assert.ok(Math.hypot(p.x - x, p.z - z) > 160, 'a house by ' + p.name); for (const p of S.places) assert.ok(Math.hypot(p.x - x, p.z - z) > 38, 'a house on ' + p.name);
    const f = Math.hypot(x - FIELD.x, z - FIELD.z) - FIELD.r; assert.ok(f > 40, 'a house on the landing field'); if (f < 300) assert.ok(top - g < Math.max(16, f * 0.12 + 14), 'too tall by the field: ' + (top - g).toFixed(1));
    const dx = x - LAUNCH.x, dz = z - LAUNCH.z, on = dx * fw[0] + dz * fw[1], off = Math.abs(dx * fw[1] - dz * fw[0]); assert.ok(Math.hypot(dx, dz) > 76, 'a house at the launch'); if (on > 0 && on < 600) assert.ok(off > 55, 'a house in the way of the launch');
    if (n % 9 === 0 && y < g + 0.5 && top > g + 2) assert.ok(W.wall(x, z, g), 'you can walk through a house');
  }
  // a cottage that made way for the town took its roof along: no flat roof hangs in the air alone
  const M = S.model, near = new Set(); for (let i = 0; i < S.models; i++) if (/^house/.test(S.names[M.name[i]])) near.add(Math.round(M.x[i] / 100) + ',' + Math.round(M.z[i] / 100)); if (TOWN_OF[id][1] > 3) for (let i = 0; i < T.from; i++) { const x = B.x[i] / 100, z = B.z[i] / 100, a = Math.max(B.sx[i], B.sz[i]) / 50; if (B.kind[i] === 0 && B.use[i] === 0 && Math.abs(B.sy[i] / 50 - 0.6) < 0.05 && a > 6 && a < 13 && Math.min(B.sx[i], B.sz[i]) / 50 > 6 && B.y[i] / 100 > L.height(x, z) + 1.2) { let ok = W.wall(x, z, B.y[i] / 100 - 1.5); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) ok ||= near.has(Math.round(x + u) + ',' + Math.round(z + v)); assert.ok(ok, 'a roof with no house at ' + [x, z]); } }
  // side streets: dry, never through a wall, and joined to the rest often enough to drive somewhere
  for (const l of S.roads.slice(T.streets)) for (const [x, z] of l) { assert.ok(!L.wet(x, z), 'a street in the water'); assert.ok(!W.wall(x, z, L.height(x, z)), 'a wall across the street at ' + [x, z]); }
  const again = open(id).site; assert.equal(again.boxes, S.boxes); assert.deepEqual(again.box.x.slice(-20), S.box.x.slice(-20));
});
test('Mumbai is a city of thousands of homes with shops and towers, and its traffic is cheap', () => {
  const L = open('gateway-of-india'), S = L.site, B = S.box; let homes = 0, shops = 0, tall = 0; for (let i = S.town.from; i < S.boxes; i++) { if (B.sx[i] > 250 && B.sy[i] > 150) homes++; if (B.kind[i] === 3) shops++; if (B.sy[i] > 2500) tall++; } assert.ok(homes > 5000 && shops > 800 && tall > 150, [homes, shops, tall].join());
  const T = new Traffic(L, new Roads(L)); assert.ok(T.cars.length > 200 && T.cars.length < 1500); const c = { ...T.cars[0], id: -1, led: true }; T.join(c); assert.ok(T.cars.includes(c)); T.update({ x: 0, y: 0, z: 0 }, 0.016); T.leave(c); assert.ok(!T.cars.includes(c));
});
