// The main character's file, and going into the temple you stand at.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { gunzipSync } from 'node:zlib';
const at = p => new URL('../' + p, import.meta.url), has = fs.existsSync(at('public/models/hero.bin.gz')), file = has && fs.readFileSync(at('public/models/hero.bin.gz'));   // the young flyer is not in the repository
test('the character is small, whole, and every point hangs on its joints', { skip: !has }, () => {
  assert.ok(file.length + fs.statSync(at('public/models/hero.webp')).size < 450e3, 'light enough for a phone'); const b = gunzipSync(file), n0 = b.readUInt32LE(0), H = JSON.parse(b.toString('utf8', 4, 4 + n0)), n = H.n; let o = 4 + n0; assert.equal(o % 4, 0); assert.equal(H.joints.length, 11);
  assert.equal(b.length, o + n * 24 + (H.body + H.shoe) * 2, 'no bytes left over'); const j = o + n * 16, w = j + n * 4, ix = w + n * 4; for (let i = 0; i < n; i++) { let sum = 0; for (let k = 0; k < 4; k++) { assert.ok(b[j + i * 4 + k] < 11); sum += b[w + i * 4 + k]; } assert.equal(sum, 255); } for (let i = 0; i < H.body + H.shoe; i++) assert.ok(b.readUInt16LE(ix + i * 2) < n);
  assert.ok(H.hi[1] > 1.5 && H.hi[1] < 1.75 && Math.abs(H.lo[1]) < 0.02, 'stands on the ground');
});
const open = who => { const f = fs.readFileSync(at(`public/models/${who}.bin.gz`)), b = gunzipSync(f), n0 = b.readUInt32LE(0), H = JSON.parse(b.toString('utf8', 4, 4 + n0)); return { size: f.length + fs.statSync(at(`public/models/${who}.webp`)).size, b, H, o: 4 + n0, parts: [['body', H.body], ['shoe', H.shoe], ...H.more], tri: l => l.reduce((a, q) => a + q[1], 0) / 3 }; };
for (const who of ['man', 'woman']) {
  test(`the ${who} is light, whole, and hangs on the same joints, plus wrists`, () => {
    const { size, b, H, o, parts, tri } = open(who), n = H.n; assert.ok(size < 600e3, 'light enough for a phone: ' + size); assert.equal(o % 4, 0); assert.equal(H.joints.length, 13); assert.equal(H.ends.length, 13); assert.equal(H.palms.length, 2); assert.ok(n < 65536);
    assert.equal(b.length, o + n * 24 + tri(parts) * 6 + tri(H.far) * 6, 'no bytes left over'); const j = o + n * 16, w = j + n * 4, ix = w + n * 4; for (let i = 0; i < n; i++) { let sum = 0; for (let k = 0; k < 4; k++) { assert.ok(b[j + i * 4 + k] < 13); sum += b[w + i * 4 + k]; } assert.equal(sum, 255); } for (let i = ix; i < b.length; i += 2) assert.ok(b.readUInt16LE(i) < n);
    assert.ok(H.hi[1] > 1.55 && H.hi[1] < 1.85 && Math.abs(H.lo[1]) < 0.03, 'a grown-up who stands on the ground');
  });
  test(`the ${who} draws at most 20,000 triangles close by and 5,000 far away`, () => {
    const { H, parts, tri } = open(who), pick = (l, k) => tri(l.filter(q => k.includes(q[0]))); assert.deepEqual(parts.map(q => q[0]), ['body', 'shoe', 'feet', 'cap', 'pack', 'veil', 'hair', 'brow', 'tail']); assert.ok(parts.every(q => q[1] > 0 && q[1] % 3 === 0));
    assert.ok(pick(parts, ['body', 'shoe', 'cap', 'pack', 'brow', 'tail']) <= 20000); assert.ok(pick(parts, ['body', 'feet', 'veil', 'hair', 'brow', 'tail']) <= 20000); assert.ok(tri(H.far) <= 5000, 'far: ' + tri(H.far));
  });
  test(`the ${who}'s joints are where a body has them, the same on both sides`, () => {
    const { H } = open(who), J = H.joints, E = H.ends; assert.ok(J[0][1] < J[1][1] && J[1][1] < J[2][1] && J[2][1] < H.hi[1]); for (const [r, l] of [[3, 5], [4, 6], [7, 9], [8, 10], [11, 12]]) { assert.ok(J[r][0] < 0 && J[l][0] > 0, 'right is minus x'); for (let k = 0; k < 3; k++) assert.ok(Math.abs(Math.abs(J[r][k]) - Math.abs(J[l][k])) < 0.012); }
    assert.ok(H.tilak[1] > J[2][1] && H.tilak[1] < H.hi[1] && H.tilak[2] > H.skull[2], 'the tilak goes on the forehead'); for (const i of [4, 6]) assert.ok(E[i][1] > 0.03 && E[i][1] < 0.14, 'ankles');
  });
}
test('three characters to choose from, each with a picture and a name in both languages; the first stays the usual one', () => {
  const c = fs.readFileSync(at('src/game/comfort.ts'), 'utf8'), h = fs.readFileSync(at('src/world/hero.ts'), 'utf8'), t = fs.readFileSync(at('src/ui/text.ts'), 'utf8'); assert.ok(c.includes("who: ['young', 'man', 'woman']")); assert.ok(h.includes("WHO = ['young', 'man', 'woman']")); for (const k of ['young', 'man', 'woman']) { if (has || k !== 'young') assert.ok(fs.statSync(at(`public/models/who-${k}.webp`)).size < 40e3); assert.equal(t.split(`p_${k}:`).length, 3); }
});
const book = JSON.parse(fs.readFileSync(at('public/rites/index.json'), 'utf8')).temples, more = JSON.parse(fs.readFileSync(at('tools/more-temples.json'), 'utf8')).list;
test('all five Khajuraho sights have an inside, and no two temples share a spot', () => { assert.deepEqual(book.filter(t => t.p === 'khajuraho').map(t => t.i).sort(), [0, 1, 2, 3, 4]); assert.equal(new Set(book.map(t => t.p + ':' + t.i)).size, book.length); assert.ok(more.every(m => book.some(t => t.p === m[0] && t.i === m[1]))); });
test('a protected monument with no daily worship has no bell, priest, offering or prasad', () => { for (const m of more.filter(q => q[7].quiet)) { const T = book.find(t => t.p === m[0] && t.i === m[1]); assert.deepEqual(T.steps.map(s => s[0]), ['shoes', 'bow', 'darshan', 'round'], T.n); } });
test('the button at a temple goes in, and does not open a list', () => { const ui = fs.readFileSync(at('src/ui/ui.ts'), 'utf8'); assert.ok(ui.includes("one = T ? id : F ? fest : ''") && ui.includes("b.dataset.do = one ? 'visit' : 'open'")); });
