// Records the temple rooms and festival scenes of the first game, so that this one can show them.
//   node tools/bake-rites.cjs            writes public/rites/*.json and the shapes they need into public/models
// It runs the first game's own drawing code from ../source, with nothing on screen, and writes down every shape it asks for.
// Run it after bake-places.cjs (which empties nothing in public/rites). A player's home ground is never exported.
const fs = require('fs'), path = require('path'), os = require('os');
if (!process.env.RITES_OUT) {
  const root = path.join(__dirname, '..', '..'), list = fs.readFileSync(path.join(root, 'tools', 'test.js'), 'utf8').match(/const mainSrc = (\[[^\]]+\])/)[1];
  const src = JSON.parse(list.replace(/'/g, '"')).map(f => fs.readFileSync(path.join(root, 'source', f), 'utf8')).join('\n'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rites-')), file = path.join(dir, 'rites.cjs');
  fs.writeFileSync(file, 'const __ROOT = ' + JSON.stringify(root) + ';\n' + src + '\n{\n' + fs.readFileSync(__filename, 'utf8').split('// ==== RUN ====\n')[1] + '\n}');
  const r = require('child_process').spawnSync(process.execPath, ['--no-warnings', file], { stdio: 'inherit', env: { ...process.env, RITES_OUT: path.join(__dirname, '..', 'public'), RITES_HI: path.join(__dirname, 'rites-hi.json'), RITES_MORE: path.join(__dirname, 'more-temples.json') } });
  fs.rmSync(dir, { recursive: true, force: true }); process.exit(r.status);
}
// ==== RUN ====
const _fs = require('fs'), _path = require('path'), OUT = process.env.RITES_OUT, DIR = _path.join(OUT, process.env.RITES_DIR || 'rites'); _fs.mkdirSync(DIR, { recursive: true }); for (const f of _fs.readdirSync(DIR)) _fs.unlinkSync(_path.join(DIR, f));
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), R3 = v => Math.round(v * 1000) / 1000, hex = c => [0, 1, 2].map(i => Math.round(255 * Math.max(0, Math.min(1, c[i])))).reduce((a, v) => a * 256 + v, 0);
const over = c => Math.max(1, c[0], c[1], c[2]);
// ---- the recorder. The first game's x runs the other way, so everything is written mirrored in x ----
let T = null; const used = new Set(), beasts = new Set();
putSolid = (ax, ay, az, bx, by, bz, r0, r1, pe, fl, roll, r, g, b, gl, em) => T.push(['s', -ax, ay, az, -bx, by, bz, r0, r1, Math.max(1.2, pe), fl, -(roll || 0), hex([r, g, b]), gl || 0, em || 0]);
putActor = (k, x, y, z, kind, bx, by, bz, w, r, g, b, em) => {
  if (kind === 5) T.push(['f', -x, y, z, w, hex([r, g, b])]); else if (kind === 7) T.push(['o', -x, y, z, w, hex([r, g, b]), em > 1 ? 1 : 0]);
  else if (kind === 4) T.push(['s', -x, y, z, -bx, by, bz, Math.max(0.008, w / 2), Math.max(0.008, w / 2), 8, 1, 0, hex([r, g, b]), 0.3, 0]);
};
mdlDyn = (name, x, y, z, heading, pitch, roll, c, s) => {
  if (MDL_ID[name] === undefined) throw new Error('no model ' + name); const S = s && s.length ? s : [s || 1, s || 1, s || 1]; c = c || [1, 1, 1];
  const cp = Math.cos(pitch || 0), sp = Math.sin(pitch || 0), cr = Math.cos(roll || 0), sr = Math.sin(roll || 0), k = Math.cos(-heading), q = Math.sin(-heading);
  const turn = v => { const y1 = v[1] * cp + v[2] * sp, z1 = -v[1] * sp + v[2] * cp, x2 = v[0] * cr - y1 * sr, y2 = v[0] * sr + y1 * cr; return [x2 * k - z1 * q, y2, x2 * q + z1 * k]; };
  if (name === 'plate' && !pitch && !roll) return void T.push(['b', -x, y - 0.6 * S[1], z, S[0], 0.6 * S[1], S[2], -heading, hex(c)]);
  used.add(name); const X = turn([S[0], 0, 0]), Y = turn([0, S[1], 0]), Z = turn([0, 0, -S[2]]);   // the shapes are stored turned round in z
  T.push(['m', name, -x, y, z, -X[0], X[1], X[2], -Y[0], Y[1], Y[2], -Z[0], Z[1], Z[2], hex(c.map(v => v / over(c)))]);
};
const HEADS = { head: 0, headcap: 1, headw: 2, heads: 3, headm: 4 }, odd = new Set();
person = (P, x, y, z, h, ph, gait, s, wave, time, arms) => {
  if (!(P.head in HEADS)) odd.add(P.head); const kind = (HEADS[P.head] ?? 0) + (P.skirt ? 8 : 0) + (P.shawl ? 16 : 0), a = arms || [gait ? -1 : 0, gait ? -1 : 0]; let r = a[1]; if (wave) r = wave * 2.6;
  T.push(['p', -x, y, z, Math.atan2(Math.sin(-h), Math.cos(-h)), kind, a[0], r, gait || 0, s || 1, hex(P.top), hex(P.low), hex(P.cap || P.top), P.shawl ? hex(P.shawl) : 0]);
};
beast = (kind, x, y, z, h, ph, gait, look, c, s, time, tilt) => { const keep = _beast; if (kind !== 'eleph') return keep(kind, x, y, z, h, 0, 0, look, c, s, 0, 0); beasts.add(kind); T.push(['e', -x, y, z, -h, s || 1, hex(c)]); };
const _beast = (() => { const B = BEASTS; return (kind, x, y, z, h, ph, gait, look, c, s) => { const Q = B[kind], fx = Math.sin(h), fz = Math.cos(h), at = (n, a, b, d, p, col, sc) => mdlDyn(n, x + (fz * a + fx * d) * s, y + b * s, z + (-fx * a + fz * d) * s, h, p, 0, col, sc || s); s = s || 1; at(kind, 0, 0, 0, 0, c); if (Q.head) at(Q.head, 0, Q.neck[0], Q.neck[1], look, c); for (let l = 0; l < 4; l++) { const H = Q.hip[l < 2 ? 0 : 1], n = Q.legs[l < 2 ? 0 : 1]; at(n, H[0] * (l % 2 ? 1 : -1), H[1], H[2], 0, Q.legc || c, [Q.fat * s, H[1] * s / -MODEL_DATA[n].lo[1], Q.fat * s]); } }; })();
drawnHeight = () => 0; terrainHeight = () => 0; solidAt = () => -1e9; solidPeak = () => -1e9; waterAt = () => 0; groundSlope = () => 0;
const rec = fn => { const was = T; T = []; fn(); const o = T; T = was; return o; }, key = e => e.map(v => typeof v === 'number' ? Math.round(v * 200) : v).join(), minus = (a, b) => { const m = new Map(); for (const e of b) { const k = key(e); m.set(k, (m.get(k) || 0) + 1); } return a.filter(e => { const k = key(e), n = m.get(k) || 0; if (n) m.set(k, n - 1); return !n; }); };
const pack = l => { const o = {}; for (const e of l) (o[e[0]] ??= []).push(e.slice(1).map(v => typeof v === 'number' ? R3(v) : v)); return o; }, write = (n, o) => _fs.writeFileSync(_path.join(DIR, n + '.json'), JSON.stringify(o));
const spot = p => p && [R3(-p[0]), ...p.slice(1).map(R3)], rect = q => [R3(-q[2]), R3(q[1]), R3(-q[0]), R3(q[3]), ...(q[4] ? [1] : [])];

// ---- where each one is in this game ----
const places = JSON.parse(_fs.readFileSync(_path.join(OUT, 'places', 'index.json'), 'utf8')), where = new Map();
for (const e of places) { const raw = require('zlib').gunzipSync(_fs.readFileSync(_path.join(OUT, 'places', e.id + '.bin.gz'))), v = raw.readUInt32LE(0), h = headOf(raw); h.places.forEach((p, i) => { if (!where.has(p.name)) where.set(p.name, [e.id, i, e.name]); }); void v; }
function headOf(raw) { const a = raw.indexOf('{'); let d = 0, q = false; for (let i = a; i < raw.length; i++) { const c = raw[i]; if (q) { if (c === 92) i++; else if (c === 34) q = false; } else if (c === 34) q = true; else if (c === 123) d++; else if (c === 125 && !--d) return JSON.parse(raw.toString('utf8', a, i + 1)); } throw new Error('no header'); }

// ---- the temples ----
const far = { px: 1e5, py: 0, pz: 1e5, heading: 0 }, temples = [], NOBOW = {};
const spots = new Map(); for (const e of places) headOf(require('zlib').gunzipSync(_fs.readFileSync(_path.join(OUT, 'places', e.id + '.bin.gz')))).places.forEach((p, i) => spots.set(e.id + ':' + i, [e.id, i, e.name, p.name]));
const visit = (n, D, at) => {
  const g = MD_GROUP(D.f), F = D.c && MD_FORM[D.f], own = F && F.c; if (F) F.c = D.c;
  const R = mdRoom(D); Object.assign(MD, { in: true, P: { name: n }, D, R, O: [0, 0, 0], offered: 0, lit: 0, hold: 0, bellT: 0, t: 0 }); MD.aarti = { on: false };
  const shot = () => rec(() => writeMandir(far, 0, 0)), base = shot().filter(e => !D.quiet || !['p', 'f', 'o'].includes(e[0])); MD.offered = 1; const given = minus(shot(), base); MD.offered = 0; MD.lit = 3; const lit = minus(shot(), base); MD.lit = 0; MD.in = false;
  const S = R.spot, cam = MD_CAM[D.f] || [2.3, 1.6, 0.75], fl = R.floor ? [...Array(41)].map((_, i) => R3(R.floor(0, i / 2 - 3))) : null, id = slug(n);
  // in a gurdwara the granthi holds the chaur in a raised hand, beside the Guru Granth Sahib
  if (S.ragi) for (const e of base) { if (e[0] === 's' && e[12] === 16447472 && Math.abs(e[1]) < 0.1) { e[1] = 0.3; e[4] = 0.2; e[2] -= 0.12; e[5] -= 0.12; e[3] -= 0.2; e[6] -= 0.32; } if (e[0] === 'p' && Math.abs(e[1]) < 0.1 && Math.abs(e[3] - S.priest[S.priest.length - 1]) < 0.1) e[6] = 2.2; }
  write('t-' + id, { ...pack(base), given: pack(given), lit: pack(lit), walk: R.walk.map(rect), block: R.block.map(rect), H: R.H, fl, cam, spot: Object.fromEntries(Object.entries(S).filter(([k]) => k !== 'flicker').map(([k, v]) => [k, spot(v)])), wall: hex((MD_STYLE[D.s] || MD_STYLE.nagara).wall) });
  if (F) F.c = own; const steps = mdSteps(D).filter(k => !D.quiet || ['shoes', 'bow', 'darshan', 'round'].includes(k)).map(k => { const w = k === 'bless' ? mdBlessOf(D) : mdWords(D, k); return [k, w[1].replace(/ \(at 6:00 and 18:30\)| \(the Bhasma Aarti at 4:00, or 6:00 and 18:30\)/, ''), k === 'bless' ? w[4] : mdWhy(g, k) || (k === 'head' ? 'A covered head shows respect before the Guru Granth Sahib. Anyone can borrow a scarf at the gate.' : ''), ...(k === 'bless' ? [w[3], w[5]] : [])]; });
  temples.push({ id, n, p: at[0], i: at[1], in: at[2], g, who: D.who, t: D.t, src: D.src, bhasma: D.bhasma ? 1 : undefined, steps });
};
for (const n in MANDIR) { const D = MANDIR[n]; if (MD_GROUP(D.f) === 'place') continue; const at = where.get(n); if (!at) throw new Error('no such sight: ' + n); visit(n, D, at); }
// the temples this game adds itself
for (const [p, i, f, s, who, t, src, X] of JSON.parse(_fs.readFileSync(process.env.RITES_MORE, 'utf8')).list) { const at = spots.get(p + ':' + i); if (!at) throw new Error('no such sight: ' + p + ' ' + i); if (temples.some(q => q.p === p && q.i === i)) throw new Error('twice: ' + at[3]); visit(X.n || at[3], { f, s, who, t, src, ...X }, at); }
if (new Set(temples.map(q => q.id)).size !== temples.length) throw new Error('two temples share a name');

// ---- the festivals ----
const DAYS = { thaipusam: { 2027: ['01-22', '01-22'] }, purnima: { 2027: ['05-20', '05-20'] }, gurpurab: { 2027: ['11-14', '11-14'] }, idfitr: { 2027: ['03-10', '03-10'] }, chithirai: { 2027: ['04-18', '04-18'] }, mahavir: { 2027: ['04-18', '04-19'] } }, MOON = { idfitr: 1, urs: 1, chithirai: 1, mahavir: 1 };
const fests = [];
for (const k in UTS) {
  const U = UTS[k], at = where.get(U.at); if (!at) throw new Error('no such sight: ' + U.at); const mv = !!UTS_MOVES[U.scene], L = { x: 0, z: 0, h: 0, len: U.len, half: U.half }, steps = []; let d = 0;
  const A = { id: k, F: FUN[k], P: { name: U.at, x: 0, z: 0 }, U, L, T: null, t: 0, n: 0, of: 1, free: true, step: 0, d: 0, vd: 0, st: 20, spots: [], msg: '', msgT: 0, on: false, bt: 2, phase: 0, hit: -1, beatI: -1, lit: 0, it: [], back: { x: 0, z: 0 }, w: 0 }; fun.on = A;
  const shot = (time, g) => rec(() => writeUtsav(g || far, 0, time));
  U.steps.forEach((S, i) => {
    const kind = S[0], O = S[4]; A.step = i; A.spots = []; A.on = kind === 'beat' || kind === 'pull' || kind === 'bow'; A.bt = 2; A.lit = 0; A.d = d; A.vd = 0; const end = kind === 'walk' ? U.len : kind === 'pull' ? U.len - 22 : d, out = { spots: [] };
    if (kind === 'walk' || kind === 'pull') {
      A.d = 6; A.vd = 1; const a = shot(0.3), a2 = shot(0.7); A.d = 12; const b = shot(0.3), have = new Map(b.map(e => [key(e), 1])), shift = e => { const q = e.slice(); if (q[0] === 'm') q[4] += 6; else q[3] += 6; if (q[0] === 's') q[6] += 6; return q; };
      // legs and arms move with the distance walked, so people are matched by where they are and what they wear
      const near = e => e[0] === 'p' ? b.some(q => q[0] === 'p' && Math.hypot(q[1] - e[1], q[3] - e[3] - 6) < 0.2 && q[10] === e[10] && q[11] === e[11] && q[5] === e[5]) && !b.some(q => q[0] === 'p' && Math.hypot(q[1] - e[1], q[3] - e[3]) < 0.05 && q[10] === e[10]) : have.has(key(shift(e))) || Math.abs(e[0] === 'm' ? e[4] - 6 : e[3] - 6) < 40 && !have.has(key(e));
      const move = a.filter(near), still = a.filter(e => !near(e)); out.move = pack(move.map(e => { const q = e.slice(); if (q[0] === 'm') q[4] -= 6; else q[3] -= 6; if (q[0] === 's') q[6] -= 6; return q; })); out.still = still; out.from = kind === 'walk' ? 0 : d; out.to = end; d = end; void a2;
    } else {
      const a = shot(0.3); A.bt = 2.75; const b = shot(0.72); A.bt = 2;   // people who move on the beat are written with both ends of it
      if (a.length === b.length) a.forEach((e, j) => { const q = b[j]; if (e[0] === 'p' && q[0] === 'p' && key(e) !== key(q) && Math.hypot(e[1] - q[1], e[3] - q[3]) < 2.5) e.push(q[1], q[2], q[3], q[4], q[6], q[7]); });
      out.still = a;
    }
    if (kind === 'give') for (let j = 0; j < O.n; j++) {
      const s = { x: (j % 2 ? 1 : -1) * (U.half - 0.7), z: 5 + (U.len - 10) * (j + 0.5) / O.n, y: 0, got: false, t: -9, side: j % 2 ? 1 : -1 }, g = { px: s.x * 0.35, py: 1.2, pz: s.z, heading: 0 }, base = (A.spots = [], rec(() => writeUtsav({ ...g, px: 1e5 }, 0, 0.3)));
      const all = q => { A.spots = [...Array(j).keys()].map(() => ({ ...s, x: 900, got: true })).concat([q]); return minus(rec(() => writeUtsav({ ...g }, 0, 0.3)), base).filter(e => Math.abs((e[0] === 'm' ? e[2] : e[1]) + s.x) < 6 && Math.abs((e[0] === 'm' ? e[4] : e[3]) - s.z) < 6); };
      out.spots.push({ at: spot([s.x, s.z]), pre: pack(all({ ...s })), post: pack(all({ ...s, got: true })) });
    }
    A.spots = []; steps.push({ out, S });
  });
  fun.on = null; const common = steps.map(q => q.out.still).reduce((a, b) => { const extra = minus(a, b); return minus(a, extra); });
  // the scarf of a woman in the crowd stays with her; it does not go off with the procession
  const scarf = q => (Math.abs(q[7] - 0.125) < 1e-3 && Math.abs(q[8] - 0.125) < 1e-3 || Math.abs(q[7] - 0.115) < 1e-3 && Math.abs(q[8] - 0.15) < 1e-3) && q[1] !== undefined && Math.abs(q[1]) > U.half - 1;
  const own = o => { if (o.move && !Array.isArray(o.move)) { const stay = (o.move.s ?? []).filter(q => scarf(['s', ...q])); if (stay.length) { o.move.s = o.move.s.filter(q => !scarf(['s', ...q])); if (!o.move.s.length) delete o.move.s; (o.still.s ??= []).push(...stay); } } return o; };
  write('f-' + k, { len: U.len, half: U.half, mv: mv ? 1 : 0, base: pack(common), steps: steps.map(({ out }) => ({ ...out, still: pack(minus(out.still, common)) })).map(own) });
  const gap = S => S[4].gap || UTS_GAP[U.scene] || 3.6;
  fests.push({ id: k, n: U.name, at: U.at, p: at[0], i: at[1], in: at[2], faith: utsFaith(U) || undefined, tribe: U.tribe, when: U.when, day: DAYS[k] || (U.every ? undefined : U.day), every: U.every, moon: MOON[k], why: U.why, fact: U.fact, hour: U.hour, quiet: U.quiet ? 1 : undefined, scarf: U.scarf ? 1 : undefined, shod: U.shod ? 1 : undefined, river: U.river ? 1 : undefined, mv: mv ? 1 : 0,
    steps: U.steps.map(S => ({ k: S[0], t: S[2], w: S[3], n: S[4].n, say: S[4].say, pose: S[4].pose, secs: S[4].secs, do: S[4].do, petals: S[4].petals, rock: S[4].rock, night: S[4].midnight, bare: S[4].bare, item: S[4].item, gap: gap(S) })) });
}
if (beasts.size) for (const n of ['eleph', 'elephh', 'bigleg', 'ear']) used.add(n);
const LAZY = { legs: BEASTS.eleph.hip.map(h => h.map(R3)), neck: BEASTS.eleph.neck, fat: BEASTS.eleph.fat, foot: -MODEL_DATA.bigleg.lo[1] };

// ---- the words in Hindi, where they have been written ----
let hi = {}; try { hi = JSON.parse(_fs.readFileSync(process.env.RITES_HI, 'utf8')); } catch { console.log('no Hindi yet'); } const want = new Set();
try { for (const q of JSON.parse(_fs.readFileSync(_path.join(DIR, '..', 'insides', 'index.json'), 'utf8'))) want.add(q.n); } catch { console.log('no halls yet'); }
for (const q of temples) for (const w of [q.n, q.who, ...q.t]) want.add(w);
for (const q of temples) for (const s of q.steps) { want.add(s[1]); if (s[2]) want.add(s[2]); if (s[3]) want.add(s[3]); }
for (const q of fests) { for (const w of [q.n, q.when, q.why, q.fact]) want.add(w); for (const s of q.steps) for (const w of [s.t, s.w, s.do, s.say]) if (w) want.add(w); }
const miss = [...want].filter(w => !hi[w]); if (process.env.RITES_MISS) _fs.writeFileSync(process.env.RITES_MISS, JSON.stringify(miss, null, 1));
_fs.writeFileSync(_path.join(DIR, 'index.json'), JSON.stringify({ temples, fests, eleph: LAZY })); _fs.writeFileSync(_path.join(DIR, 'hi.json'), JSON.stringify(Object.fromEntries([...want].filter(w => hi[w]).map(w => [w, hi[w]]))));

// ---- the shapes: the murtis in full, everything stored turned round in z like the others ----
let made = 0; for (const name of used) {
  const f = _path.join(OUT, 'models', name + '.bin.gz'); if (_fs.existsSync(f)) continue; made++;
  const d = MODEL_DATA[name], v = mdlBytes(d.v), dv = new DataView(v.buffer), ix = mdlCorners(d.i), n = v.length / 10, h = Buffer.alloc(8), P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), I = new Uint32Array(ix.length); h.writeUInt32LE(n, 0); h.writeUInt32LE(ix.length, 4);
  for (let k = 0; k < n; k++) { const s = k * 10, pal = d.pal[dv.getUint8(s + 9)]; for (let a = 0; a < 3; a++) { const m = a === 2 ? -1 : 1; P[k * 3 + a] = m * (d.lo[a] + dv.getUint16(s + a * 2, true) / 65535 * (d.hi[a] - d.lo[a])); N[k * 4 + a] = m * Math.max(-127, dv.getInt8(s + 6 + a)); C[k * 4 + a] = pal[a]; } C[k * 4 + 3] = pal[3] ? 255 : 0; }
  for (let k = 0; k < ix.length; k += 3) { I[k] = ix[k]; I[k + 1] = ix[k + 2]; I[k + 2] = ix[k + 1]; }
  _fs.writeFileSync(f, require('zlib').gzipSync(Buffer.concat([h, Buffer.from(P.buffer), Buffer.from(N.buffer), Buffer.from(C.buffer), Buffer.from(I.buffer)]), { level: 9 }));
}
if (odd.size) console.log('other heads:', [...odd]); const kb = _fs.readdirSync(DIR).map(f => _fs.statSync(_path.join(DIR, f)).size / 1024);
console.log(temples.length + ' temples, ' + fests.length + ' festivals, ' + kb.length + ' files, ' + Math.round(kb.reduce((a, b) => a + b, 0)) + ' KB, the largest ' + Math.round(Math.max(...kb)) + ' KB, ' + used.size + ' shapes (' + made + ' new), ' + miss.length + ' lines without Hindi');
