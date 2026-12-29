// The ground games, the driving and the traffic: test players win, idle ones lose, and every place has room to play.
import test from 'node:test'; import assert from 'node:assert/strict'; import { gunzipSync } from 'node:zlib'; import { readFileSync } from 'node:fs';
import { FIELD, FOREST, Land, LAUNCH } from '../src/core/land.ts'; import { Roads } from '../src/core/roads.ts'; import { Blocks } from '../src/game/blocks.ts'; import { EDGE, HOLY, Ride, RIDES, Traffic } from '../src/game/drive.ts';
import { Waters } from '../src/game/water.ts'; import { ADD, CH, CRK, KB, layPitches, newGame, prize, shoot, SK, spot } from '../src/game/games.ts';
const dir = new URL('../public/places/', import.meta.url), list = JSON.parse(readFileSync(new URL('index.json', dir), 'utf8')), dt = 1 / 60, open = id => new Land(gunzipSync(readFileSync(new URL(id + '.bin.gz', dir)))), none = { x: 0, y: 0, tap: false };
const play = (g, bot, most = 400) => { let n = 0; while (!g.done && n++ < most / dt) g.step(dt, bot ? bot(g) : none, false); assert.ok(g.done, g.constructor.name + ' ends'); assert.ok(g.done.stars >= 0 && g.done.stars <= 3); return g; };
const bots = {
  cricket: g => { const want = g.b.q1 - g.bq; return { x: g.ph === 'hit' ? 0 : Math.max(-1, Math.min(1, want * 6)), y: 0, tap: g.ph === 'ball' && g.pt >= g.b.T - 0.02 }; },
  kabaddi: g => { if (g.ph !== 'raid') return none; const t = g.def.filter(o => !o.tag).sort((a, b) => Math.hypot(a.d - g.d, a.q - g.q) - Math.hypot(b.d - g.d, b.q - g.q))[0], D = t ? Math.hypot(t.d - g.d, t.q - g.q) : 9; if (g.tags) return { x: 0, y: -1, tap: true }; return { x: (t.q - g.q) / D, y: (t.d - g.d) / D, tap: g.d > KB.mid && D < 1.5 }; },
  sky: g => { const i = g.on ? g.on.i : g.hi, p = g.pl[Math.min(SK.n - 1, i + 1)], dx = p.x - g.px, dz = p.z - g.pz, D = Math.hypot(dx, dz) || 1, s = Math.sin(g.yaw), c = Math.cos(g.yaw), k = D < 0.3 ? 0 : 1; const edge = g.on ? Math.hypot(g.px - g.on.x, g.pz - g.on.z) : 0; return { y: (dx * s + dz * c) / D * k, x: (-dx * c + dz * s) / D * k, tap: !!g.on && p.off <= 0 && edge > g.on.r - 0.45 }; },
  chai: g => { const c = g.row.filter(w => w.d < 0.05).sort((a, b) => a.wait - b.wait)[0]; if (!c || Math.floor(g.t * 60) % 20) return none; const k = ADD.find(a => !!g.cup[a] !== !!c.o[a]); return { ...none, put: k ?? 'serve' }; },
};
test('Bir has all four games, and a player who tries wins them', () => {
  const L = open('bir'), P = layPitches(L, null, [], new Roads(L)); assert.equal(P.length, 4);
  for (const g of P) { let won = 0; for (let s = 1; s <= 12; s++) { const q = play(newGame(g.id, L, g, s % 4, s * 97), bots[g.id]); if (q.done.won) won++; assert.ok(prize(q.done, 3) <= 200); assert.ok(Math.hypot(q.me.x - g.x, q.me.z - g.z) < 60 && Number.isFinite(q.me.y)); } console.log(g.id, 'won', won, 'of 12'); assert.ok(won >= 8, g.id + ' ' + won); }
  for (const g of P) if (g.id !== 'sky') for (let s = 0; s < 150; s++) assert.equal(play(newGame(g.id, L, g, s % 7, s * 31 + 5)).done.won, false, g.id + ' is not won by standing still, seed ' + s);
});
test('cricket: timing, line and the fielders decide the shot', () => {
  const men = [{ a: 1, d: 20 }]; assert.ok(shoot(0.3, 0, false, 0, men).miss); assert.ok(shoot(0, 1, false, 0, men).miss); assert.equal(shoot(0, 0, true, 0, men).runs, 6); assert.equal(shoot(0, 0, false, 0, men).runs, 4); assert.equal(shoot(0.13, 0, true, 1, [{ a: 0.95, d: 20 }]).out, 'caught');
});
test('chai: the wrong glass is not taken, and biscuits pay more', () => { const L = open('bir'), g = newGame('chai', L, layPitches(L, null, [], new Roads(L)).find(p => p.id === 'chai'), 0, 3); while (!g.row.some(c => c.d < 0.05)) g.step(dt, none, false); const c = g.row[0], bad = ADD.find(k => !c.o[k]); g.cup = { ...c.o, [bad]: true }; g.step(dt, { ...none, put: 'serve' }, false); assert.equal(g.n, 0); g.cup = { ...c.o }; g.step(dt, { ...none, tap: true }, false); assert.equal(g.n, 1); assert.ok(CH.max === 3); });
test('sky: every step can be reached by a jump, on every course', () => { const L = open('bir'); for (let k = 0; k < 40; k++) { const g = newGame('sky', L, { id: 'sky', x: k * 31, z: k * 17, h: 0, y: 1400, r: 18 }, 0, 1); for (let i = 1; i < SK.n; i++) { const a = g.pl[i - 1], b = g.pl[i], v = a.k === 'dhol' ? SK.bounce : SK.jump, up = b.y - a.y, T = (v + Math.sqrt(v * v - 2 * SK.g * up)) / SK.g; assert.ok(v * v > 2 * SK.g * up + 4, 'high enough'); assert.ok(Math.hypot(a.x0 - b.x0, a.z0 - b.z0) + b.mv + a.mv - a.r - b.r < SK.v * T * 0.95, 'near enough ' + k + ' ' + i); } } });

test('every place: room to play clear of holy ground, and driving that respects walls, water and temples', () => {
  let few = [], cars = 0, noroad = 0;
  for (const s of list) {
    const L = open(s.id), S = L.site, B = new Blocks(L), R = new Roads(L), P = layPitches(L, B, [], R), holy = S.places.filter(p => p.holy); if (P.length < 4) few.push(s.id + ' ' + P.length);
    for (const p of P) { const [x, z] = spot(p, 10, 0); assert.ok(!L.wet(x, z) && !B.wall(x, z, L.height(x, z)), s.id); for (const h of holy) assert.ok(Math.hypot(h.x - x, h.z - z) > 190, s.id + ' ' + h.name); assert.ok(R.away(x, z) > 5); }
    const T = new Traffic(L, R), w = { L, blocks: B, solids: [], roads: R, traffic: T, water: new Waters(L, R) }; cars += T.cars.length ? 1 : 0; if (!R.lines.length) noroad++;
    // drive for a while with a careless driver, in each kind of vehicle
    for (const kind of Object.keys(RIDES)) { const r = new Ride(w, kind, FIELD.x, FIELD.z, LAUNCH.a); let told = 0; r.onHoly = () => told++; const wasIn = holy.some(h => Math.hypot(h.x - r.x, h.z - r.z) < HOLY); let y = r.y; for (let i = 0; i < 1500; i++) { T.update(r, dt * 2); r.step(dt * 2, { steer: Math.sin(i * 0.013 + s.id.length) * 0.7, go: i % 400 < 330 ? 1 : 0, brake: i % 400 > 370 ? 1 : 0 }); assert.ok(Number.isFinite(r.x + r.y + r.z + r.h + r.v), s.id); assert.ok(r.y >= L.height(r.x, r.z) - 0.05, s.id + ' under the ground'); assert.ok(Math.abs(r.x) <= EDGE && Math.abs(r.z) <= EDGE); assert.ok(r.v <= RIDES[kind].top * 1.9 && Math.abs(r.y - y) < 4, s.id + ' ' + kind + ' ' + r.v + ' ' + (r.y - y)); y = r.y; if (L.wet(r.x, r.z)) assert.ok(R.away(r.x, r.z) < 6.5 || B.floor(r.x, r.z, r.y) > L.height(r.x, r.z) || kind === 'hover' && w.water.at(r.x, r.z) !== 'sacred', s.id + ' ' + kind + ' in the water'); if (!wasIn) for (const h of holy) assert.ok(Math.hypot(h.x - r.x, h.z - r.z) > HOLY - 3 || R.away(r.x, r.z) < 9, s.id + ' drove into ' + h.name); } }
  }
  console.log('fewer than four games:', few.join(', ') || 'none', '| places with traffic', cars, '| without roads', noroad); assert.ok(few.length < 25);
});
test('traffic keeps left, queues, and stops for you', () => {
  const L = open('taj-mahal'), R = new Roads(L), T = new Traffic(L, R), c = T.cars[0]; for (let i = 0; i < 60; i++) T.update({ x: c.x || R.at(c.line, c.s)[0], y: 0, z: c.z || R.at(c.line, c.s)[1] }, dt); const [x, z] = R.at(c.line, c.s), right = -(c.x - x) * Math.cos(c.h) + (c.z - z) * Math.sin(c.h); assert.ok(right < -1, 'left of the middle');
  const me = { x: c.x + Math.sin(c.h) * 9, z: c.z + Math.cos(c.h) * 9 }; me.y = L.height(me.x, me.z); for (let i = 0; i < 240; i++) T.update(me, dt); assert.ok(c.v < 0.1 && Math.hypot(c.x - me.x, c.z - me.z) > 1.3); const m = { x: c.x, y: c.y, z: c.z }; assert.ok(T.push(m)); assert.ok(Math.hypot(m.x - c.x, m.z - c.z) > c.wide);
});
