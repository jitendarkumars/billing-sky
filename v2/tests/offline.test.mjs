import test from 'node:test'; import assert from 'node:assert/strict'; import vm from 'node:vm'; import { createHash, webcrypto } from 'node:crypto';
import { helper, isCore } from '../tools/offline.mjs'; import { mb, missing, placesIn, readWant, weigh } from '../src/keep.ts';
const F = { 'index.html': ['a', 10], 'places/index.json': ['b', 5], 'places/india.json': ['c', 5], 'places/bir.bin.gz': ['d', 500], 'places/taj-mahal.bin.gz': ['e', 300], 'models/tree.bin.gz': ['f', 40], 'rites/index.json': ['g', 7], 'insides/x.json': ['h', 9] };
test('saving a place fetches its land and the shared shapes, and only what is not there yet', () => {
  assert.deepEqual(placesIn(F), ['bir', 'taj-mahal']); assert.deepEqual(missing(F, new Set(), ['taj-mahal']), ['places/taj-mahal.bin.gz', 'models/tree.bin.gz', 'rites/index.json', 'insides/x.json']); assert.deepEqual(missing(F, new Set(['models/tree.bin.gz', 'rites/index.json', 'insides/x.json', 'places/bir.bin.gz']), 'all'), ['places/taj-mahal.bin.gz']); assert.deepEqual(missing(F, new Set(), []), []); assert.deepEqual(missing(F, new Set(Object.keys(F)), 'all'), []); assert.equal(weigh(F, missing(F, new Set(), ['nowhere'])), 56);
  assert.equal(mb(44_300_000), '44 MB'); assert.equal(mb(355_000), '0.4 MB'); assert.equal(mb(10), '0.1 MB');
});
test('a damaged list of saved places is mended', () => { assert.deepEqual(readWant(null), []); assert.equal(readWant('"all"'), 'all'); assert.deepEqual(readWant('["goa","goa","../x",4]'), ['goa']); for (const s of ['{', '7', 'null', '{"a":1}']) assert.deepEqual(readWant(s), []); });
test('the game can open at Bir from its core files alone, in both languages', () => { for (const p of ['index.html', 'places/bir.bin.gz', 'places/index.json', 'places/india.json', 'rites/index.json', 'insides/index.json', 'assets/index-x.js', 'assets/photo-x.js', 'assets/hind-devanagari-500-normal-x.woff2', 'licences.txt']) assert.ok(isCore(p), p); for (const p of ['places/taj-mahal.bin.gz', 'models/tree.bin.gz', 'assets/hind-latin-500-normal-x.woff', 'assets/baloo-2-vietnamese-x.woff2']) assert.ok(!isCore(p), p); });

// the helper itself, run with a pretend browser
const print = s => createHash('sha256').update(s).digest('hex').slice(0, 12), BASE = 'https://game.test/v2/';
function world(site, files, store = new Map()) {
  const on = {}, asked = [], w = { skipped: 0, tabs: [] }, res = b => { const r = new Response(b); Object.defineProperty(r, 'type', { value: 'basic' }); return r; };
  const cache = { keys: async () => [...store.keys()].map(url => ({ url })), put: async (k, r) => { store.set(k, Buffer.from(await r.arrayBuffer())); }, delete: async r => store.delete(r.url ?? r), };
  const self = { location: { href: BASE + 'sw.js' }, addEventListener: (k, f) => { on[k] = f; }, clients: { claim: async () => { }, matchAll: async () => w.tabs.map(url => ({ url })) }, skipWaiting: () => { w.skipped++; } };
  vm.runInNewContext(helper(files), { self, URL, Response, Uint8Array, Set, Promise, JSON, Object, Error, crypto: webcrypto, caches: { open: async () => cache, match: async k => store.has(k) ? new Response(store.get(k)) : undefined }, fetch: async q => { const u = (q.url ?? q).split('?')[0]; asked.push(u.slice(BASE.length)); if (w.down) throw new TypeError('no internet'); const p = u.slice(BASE.length) || 'index.html'; return p in site ? res(site[p]) : new Response('', { status: 404 }); } });
  const fire = async (k, x = {}) => { const l = []; let out = null; on[k]({ ...x, waitUntil: p => l.push(p), respondWith: p => { out = p; } }); const r = out && await out; await Promise.all(l); return r; }; return { ...w, w, store, asked, fire, get: p => fire('fetch', { request: { url: BASE + p, method: 'GET' } }) };
}
const listed = s => Object.fromEntries(Object.entries(s).map(([p, b]) => [p, [print(b), b.length]])), one = { 'index.html': 'page 1', 'assets/index-1.js': 'code 1', 'places/bir.bin.gz': 'bir', 'places/goa.bin.gz': 'goa' };
test('the helper keeps the game, answers without internet, and leaves everything else alone', async () => {
  const h = world(one, listed(one)); await h.fire('install'); assert.equal(h.store.size, 3); assert.equal(await (await h.get('places/goa.bin.gz')).text(), 'goa'); assert.equal(h.store.size, 4, 'a place that was visited is kept'); h.w.down = true;
  for (const [p, t] of [['', 'page 1'], ['?place=goa&lang=hi', 'page 1'], ['places/goa.bin.gz', 'goa'], ['assets/index-1.js', 'code 1']]) assert.equal(await (await h.get(p)).text(), t, p);
  for (const p of ['unknown.txt', 'places/goa.bin.gz?keep', 'constructor']) assert.equal(await h.get(p), null, p); assert.equal(await h.fire('fetch', { request: { url: 'https://game.test/index.html', method: 'GET' } }), null, 'the first game is not ours');
});
test('a wrong copy is never kept, and a new version with one is not installed', async () => {
  const h = world({ ...one, 'places/goa.bin.gz': 'broken' }, listed(one)); await h.fire('install'); await h.get('places/goa.bin.gz'); assert.equal(h.store.size, 3); await assert.rejects(world({ ...one, 'index.html': 'old page' }, listed(one)).fire('install'));
});
test('an update fetches only what changed, clears the old files, and waits for other tabs', async () => {
  const a = world(one, listed(one)); await a.fire('install'); await a.get('places/goa.bin.gz'); const two = { ...one, 'index.html': 'page 2', 'assets/index-2.js': 'code 2' }; delete two['assets/index-1.js']; const b = world(two, listed(two), a.store); await b.fire('install'); assert.deepEqual(b.asked.sort(), ['assets/index-2.js', 'index.html']); assert.equal(await (await a.get('')).text(), 'page 1', 'an open game stays whole until it is closed'); await b.fire('activate'); assert.equal(b.store.size, 4); assert.equal(await (await b.get('')).text(), 'page 2');
  b.w.tabs = [BASE, BASE + '?place=goa']; await b.fire('message', { data: { go: true } }); assert.equal(b.w.skipped, 0); b.w.tabs = [BASE, 'https://game.test/']; await b.fire('message', { data: { go: true } }); assert.equal(b.w.skipped, 1);
});
