// Records the rooms of the famous places (forts, palaces, tombs, caves, stepwells, museums) from the first game.
//   node tools/bake-insides.cjs            writes public/insides/*.json and the shapes they need into public/models
// The recorder itself is the one in bake-rites.cjs. A player's home ground is never exported.
const fs = require('fs'), path = require('path'), os = require('os');
if (!process.env.RITES_OUT) {
  const root = path.join(__dirname, '..', '..'), list = JSON.parse(fs.readFileSync(path.join(root, 'tools', 'test.js'), 'utf8').match(/const mainSrc = (\[[^\]]+\])/)[1].replace(/'/g, '"'));
  // the first game made walls on one side brighter to suit its own light; here the light is different
  let src = list.map(f => fs.readFileSync(path.join(root, 'source', f), 'utf8')).join('\n'); const lee = /^const adLee = .*$/m; if (!lee.test(src)) throw new Error('adLee has moved'); src = src.replace(lee, 'const adLee = c => c;');
  const rites = fs.readFileSync(path.join(__dirname, 'bake-rites.cjs'), 'utf8').split('// ==== RUN ====\n')[1], recorder = rites.split('// ---- the temples ----')[0], shapes = rites.split('// ---- the shapes')[1].split('\n').slice(1).join('\n').split('if (odd.size)')[0], dir = fs.mkdtempSync(path.join(os.tmpdir(), 'insides-')), file = path.join(dir, 'insides.cjs');
  // the words: written by hand in tools/insides-*.txt, English and Hindi side by side
  const words = {}; let w = null; for (const l of [1, 2].flatMap(n => fs.readFileSync(path.join(__dirname, 'insides-' + n + '.txt'), 'utf8').split('\n'))) { const k = l[0], p = l.slice(2).split(' | ').map(q => q.trim()); if (k === '#') w = words[p[0]] = { kind: p[1], ...(p[2] ? { nophoto: 1 } : {}), see: [], a: [] }; else if (k === '-') w.see.push({ id: p[0], t: [p[1], p[2]], x: [p[3], p[4]] }); else if (k === '+') w.a.push(p); else if (k) w[{ '>': 'enter', '*': 'find', '?': 'q', '=': 'why' }[k]] = p; }
  fs.writeFileSync(file, 'const __WORDS = ' + JSON.stringify(words) + ';\nconst __ROOT = ' + JSON.stringify(root) + ';\n' + src + '\n{\n' + recorder + '\n' + fs.readFileSync(__filename, 'utf8').split('// ==== RUN ====\n')[1].replace('/*SHAPES*/', () => shapes) + '\n}');
  const r = require('child_process').spawnSync(process.execPath, ['--no-warnings', file], { stdio: 'inherit', env: { ...process.env, RITES_OUT: process.env.INSIDES_OUT || path.join(__dirname, '..', 'public'), RITES_DIR: 'insides' } });
  fs.rmSync(dir, { recursive: true, force: true }); if (!r.status && !process.env.INSIDES_OUT) for (const f of ['make-jal-mahal.mjs', 'make-rooms.mjs']) require('child_process').spawnSync(process.execPath, [path.join(__dirname, f)], { stdio: 'inherit' }); process.exit(r.status);
}
// ==== RUN ====
const far = { px: 1e5, py: 0, pz: 1e5, heading: 0 }, rooms = [], six = v => v && [R3(-v[0]), R3(v[1]), R3(v[2]), R3(-v[3]), R3(v[4]), R3(v[5])];
/** a round floor as thin strips; x runs the other way here */
const strips = inside => { const o = []; for (let z = -4; z < 34; z += 0.25) { let from = null; for (let x = -16; x <= 16.01; x += 0.125) { const on = x < 16 && inside(-x, z + 0.125); if (on && from === null) from = x; if (!on && from !== null) { o.push([R3(from), R3(z - 0.02), R3(x - 0.125), R3(z + 0.27)]); from = null; } } } return o; };
for (const n in ANDAR) {
  const D = ANDAR[n], at = where.get(n === 'Ellora Caves' ? 'Kailasa Temple' : n); if (!at) { console.log('no such sight: ' + n); continue; }
  const W = __WORDS[slug(n)]; if (!W || W.see.map(s => s.id).join() !== D.see.map(s => s[0]).join() || W.a.length !== 4) throw new Error('the words of ' + n + ' do not fit the room'); W.see.forEach((s, i) => { if (D.see[i][3]) s.act = D.see[i][3]; });
  const R = mdRoom(D), S = R.spot, tiles = R.tiles, find = S.find; R.tiles = []; delete S.find; const open = R.ceil.some(c => c[9] > 1); /* sheets of soft light: under a dome they would hide it */ R.ceil = R.ceil.filter(c => c[9] > 1 || Math.abs(c[1] - R.H + 0.04) < 0.02); Object.assign(MD, { in: true, P: { name: n }, D, R, O: [0, 0, 0], offered: 0, lit: 0, hold: 0, bellT: 0, t: 0 }); MD.aarti = { on: false }; AD.act = ''; AD.dark = 0;
  const shot = time => rec(() => writeMandir(far, 0, time || 0)), base = shot(), moves = {};
  // what moves: only the parts that change, a few times a second
  for (const s of D.see) { const A = AD_ACT[s[3]]; if (!A) continue; const T = []; AD.act = s[3]; for (let t = 0; t <= A[0]; t += 0.2) { AD.actT = t; T.push(shot()); } AD.act = ''; const still = T.reduce((a, b) => minus(a, minus(a, b)), base); if (T.some(f => minus(f, still).length)) { moves[s[0]] = { hide: base.length - still.length, every: 0.2, frames: T.map(f => pack(minus(f, still))), rest: pack(minus(base, still)) }; } }
  const mv = Object.values(moves), gone = mv.flatMap(m => Object.entries(m.rest).flatMap(([k, l]) => l.map(e => key([k, ...e])))), later = shot(1.3), amb = minus(later, base).length;
  const fl = R.floor ? [...Array(Math.ceil((Math.max(...R.walk.map(w => w[3])) + 4) * 2))].map((_, i) => R3(R.floor(0, i / 2 - 3))) : null, id = slug(n); let side = 0; if (R.floor) for (let z = -2; z < 30; z += 0.5) side = Math.max(side, Math.abs(R.floor(0, z) - R.floor(2, z)));
  write(id, { words: W, sky: open ? 1 : 0, ...pack(base.filter(e => !gone.includes(key(e.map((v, i) => i && typeof v === 'number' ? R3(v) : v))))), moves, tiles: tiles.map(p => [R3(-p[0]), R3(p[1]), R3(p[2])]), walk: R.inside ? strips(R.inside) : R.walk.map(rect), block: R.block.map(rect), H: R.H, fl, light: D.k === 'cave' || /belum|gompa/.test(D.k) ? 'dim' : D.k === 'mirror' ? 'mirror' : open ? 'day' : 'warm', spot: Object.fromEntries(Object.entries(S).filter(([k]) => k !== 'flicker').map(([k, v]) => [k, spot(v)])), find: spot(find), view: Object.fromEntries(Object.entries(R.view).map(([k, v]) => [k, six(v)])), wall: hex((AD_STYLE[D.s] || AD_STYLE.marble).wall) });
  if (process.env.LOUD) console.log(id, at.slice(0, 2).join('#'), 'parts', base.length, 'moves', Object.entries(moves).map(([k, m]) => k + ':' + m.frames.map(f => Object.values(f).flat().length).join(',')).join(' '), 'ambient', amb, 'tiles', tiles.length, 'floor', fl ? Math.min(...fl) + '..' + Math.max(...fl) : 0, side > 0.05 ? 'SLOPES SIDEWAYS ' + side : '', 'H', R.H, 'views', D.see.filter(s => !R.view[s[0]]).map(s => 'NO ' + s[0]).join(), D.see.filter(s => !S[s[0]]).map(s => 'NOSPOT ' + s[0]).join());
  rooms.push({ id, n, p: at[0], i: at[1], in: at[2], kind: W.kind, sees: W.see.length, enter: W.enter });
}
/*SHAPES*/
const size = _fs.readdirSync(DIR).map(f => _fs.statSync(_path.join(DIR, f)).size / 1024); console.log(rooms.length + ' rooms, ' + Math.round(size.reduce((a, b) => a + b, 0)) + ' KB, the largest ' + Math.round(Math.max(...size)) + ' KB, ' + made + ' new shapes'); if (odd.size) console.log('other heads:', [...odd]);
_fs.writeFileSync(_path.join(DIR, 'index.json'), JSON.stringify(rooms));
