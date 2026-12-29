#!/usr/bin/env node
// Turns the first game's own world into small files, one for each place: land, water, roads, buildings, trees and facts.
//   node tools/bake-places.cjs            writes public/places/*.bin.gz, public/models/*.bin.gz and two lists
// It runs the first game's code from ../source with no page and no drawing. A player's home ground is never exported.
const fs = require('fs'), path = require('path'), os = require('os');
if (!process.env.BAKE_OUT) {
  const root = path.join(__dirname, '..', '..'), list = fs.readFileSync(path.join(root, 'tools', 'test.js'), 'utf8').match(/const mainSrc = (\[[^\]]+\])/)[1];
  const src = JSON.parse(list.replace(/'/g, '"')).map(f => fs.readFileSync(path.join(root, 'source', f), 'utf8')).join('\n'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bake-')), file = path.join(dir, 'bake.cjs');
  fs.writeFileSync(file, 'const __ROOT = ' + JSON.stringify(root) + ';\n' + src + '\n{\n' + fs.readFileSync(__filename, 'utf8').split('// ==== RUN ====\n')[1] + '\n}');
  // four parts at once: each does every fourth place, then the lists are joined
  const out = path.join(__dirname, '..', 'public'), N = 4, P = path.join(out, 'places'); fs.mkdirSync(P, { recursive: true }); fs.mkdirSync(path.join(out, 'models'), { recursive: true }); // the true-size places are made by bake-real.mjs: they and their entries stay
  const listing = path.join(P, 'index.json'), real = fs.existsSync(listing) ? JSON.parse(fs.readFileSync(listing, 'utf8')).filter(q => q.real) : [], keep = new Set(['bir.bin.gz', ...real.map(q => q.id + '.bin.gz')]);
  for (const f of fs.readdirSync(P)) if (!keep.has(f) && f !== 'index.json') fs.unlinkSync(path.join(P, f));
  const runs = [...Array(N).keys()].map(k => new Promise((ok, no) => require('child_process').spawn(process.execPath, ['--no-warnings', file], { stdio: 'inherit', env: { ...process.env, BAKE_OUT: out, BAKE_PART: k + '/' + N, BAKE_TMP: dir } }).on('exit', c => c ? no(new Error('part ' + k + ' failed')) : ok())));
  Promise.allSettled(runs).then(r => { const bad = r.find(q => q.reason); if (!bad) { const all = [...Array(N).keys()].flatMap(k => JSON.parse(fs.readFileSync(path.join(dir, 'part' + k + '.json'), 'utf8'))).sort((a, b) => a.o - b.o).map(({ o, ...q }) => q); all.unshift(...real); fs.writeFileSync(listing, JSON.stringify(all)); const mb = d => (fs.readdirSync(path.join(out, d)).reduce((a, f) => a + fs.statSync(path.join(out, d, f)).size, 0) / 1048576).toFixed(1); console.log(all.length + ' places, ' + all.reduce((a, q) => a + q.n, 0) + ' sights; places ' + mb('places') + ' MB, shapes ' + mb('models') + ' MB'); } fs.rmSync(dir, { recursive: true }); if (bad) { console.error(bad.reason.message); process.exit(1); } });
  return;
}
// ==== RUN ====
const _fs = require('fs'), _path = require('path'), _zip = require('zlib'), OUT = process.env.BAKE_OUT;
let ALL = null; const _solid = solidProcessJob; solidProcessJob = function* (R) { const P = yield* _solid(R); ALL = P; return P; };
placeLandmarks();
const G = 512, GC = 32, HALF = G * GC / 2, GP = G * G, slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// what the main sight is, for its picture; and a state where the first game's region only repeats the name
const MAINS = [[/falls/i, 'falls'], [/lake|tso|sangam|backwater|chilika|nainital|udaipur|majuli|sundarban|rishikesh|devprayag|haridwar/i, 'lake'], [/beach|cliff|andaman|kanyakumari|gokarna|puducherry|gateway/i, 'beach'], [/setu|bridge$/i, 'seabridge'], [/taj|gumbaz|charminar/i, 'tomb'], [/golden temple/i, 'gurudwara'], [/meenakshi|mahabalipuram|rameshwaram/i, 'gopuram'], [/mcleod|tawang|spiti|leh|nubra|sanchi|bodh|gangtok|kaza/i, 'gompa'], [/munnar|darjeeling|ooty/i, 'tea'], [/kaziranga|corbett/i, 'safari'], [/fort|chittor|kumbhal|hawa|palace|mahal|dholavira|citadel|baoli|hampi/i, 'fort'], [/auli|gulmarg|kailash|everest/i, 'pass'], [/kasol|khajjiar|pahalgam|coorg|kodaikanal|ziro|root|kamshet|lonavala|mahabalesh|pachmarhi|abu|rock garden/i, 'garden'], [/city|shimla|mussoorie|manali|hota|thumba|kulasek|wonder|imagic|essel|sriharikota/i, 'village'], [/rann/i, 'dunes'], [/statue|temple|khajuraho|ajanta|adiyogi|lepakshi|puri|vaishno|nath|varanasi/i, 'temple']];
const mainKind = (n, holy) => { const k = (MAINS.find(([r]) => r.test(n)) || [0, 'garden'])[1]; return holy && k === 'garden' ? 'temple' : k; };
const STATE = { Hampi: 'Karnataka', Thumba: 'Kerala', Kulasekarapattinam: 'Tamil Nadu', 'Rann of Kutch': 'Gujarat', Sundarbans: 'West Bengal', 'Varkala Cliff': 'Kerala', 'Darjeeling Hills': 'West Bengal', 'Spiti Valley': 'Himachal Pradesh', Shimla: 'Himachal Pradesh', Haridwar: 'Uttarakhand', Gulmarg: 'Kashmir', 'Nubra Valley': 'Ladakh', 'Prayagraj Sangam': 'Uttar Pradesh', Munnar: 'Kerala', 'Mysuru Palace': 'Karnataka', Kanyakumari: 'Tamil Nadu', 'Ajanta Caves': 'Maharashtra', Puri: 'Odisha', 'Cyber City Gurugram': 'Haryana', Kumbhalgarh: 'Rajasthan', 'Ranthambore Fort': 'Rajasthan', Chilika: 'Odisha', Majuli: 'Assam', 'Loktak Lake': 'Manipur', 'Jim Corbett': 'Uttarakhand', 'Bhangarh Fort': 'Rajasthan', Lepakshi: 'Andhra Pradesh' };
const worldOf = new Map(WORLDS.filter(w => w.site).map(w => [w.site, w])), AREAS = [];
for (const S of SITES) {
  if (S.home) continue;
  const w = worldOf.get(S), m = PLACES.find(p => p.si === S.i && p.main) || { name: S.name }, reg = REGIONS[SITE_REGION0 + S.i];
  AREAS.push({ name: S.name, sub: STATE[S.name] || reg.name, lat: w && w.lat, lon: w && w.lon, cx: S.cx, cz: S.cz, alt: S.alt, p: S.p, S, wet: (x, z) => siteWater(x, z), roads: ROADS[S.i],
    places: [{ name: S.name, x: 0, z: 0, note: PLACE_NOTES[m.name] || '', holy: m.holy || 0, kind: mainKind(S.name, m.holy), main: 1 }, ...SITE_STOPS[S.i].map(q => ({ name: q.name, x: q.ox, z: q.oz, note: q.note, holy: CK[q.kind].holy || 0, kind: q.kind, lat: q.lat, lon: q.lon }))] });
}
const DRY = [0.60, 0.52, 0.42, 0], GREEN = [0.26, 0.38, 0.18, 0.85], VLOOK = { manali: GREEN, rishikesh: GREEN, devprayag: [0.4, 0.38, 0.24, 0.45], kedarnath: [0.36, 0.38, 0.24, 0.3], badrinath: [0.44, 0.4, 0.28, 0.2] };
const VNAME = { manali: ['Manali', 'Kullu valley, Himachal'], chandra: ['Chandra Taal', 'Lahaul, Himachal'], kaza: ['Kaza', 'Spiti, Himachal'], leh: ['Leh', 'Ladakh'], pangong: null, rishikesh: ['Rishikesh', 'Garhwal, Uttarakhand'], devprayag: ['Devprayag', 'Garhwal, Uttarakhand'], kedarnath: ['Kedarnath', 'Garhwal, Uttarakhand'], badrinath: ['Badrinath', 'Garhwal, Uttarakhand'], mansarovar: ['Mansarovar', 'Kailash, Tibet'], kailash: ['Mount Kailash', 'Kailash, Tibet'], everest: ['Mount Everest', 'Khumbu, Nepal'] };
const VLL = { manali: [32.24, 77.19], chandra: [32.48, 77.61], kaza: [32.23, 78.07], leh: [34.16, 77.58], rishikesh: [30.12, 78.31], devprayag: [30.15, 78.60], kedarnath: [30.73, 79.07], badrinath: [30.74, 79.49], mansarovar: [30.68, 81.47], kailash: [31.07, 81.31], everest: [27.99, 86.90] };
for (const V of VALS) {
  if (!VNAME[V.id]) continue;   // Pangong is already one of the sites
  const [name, sub] = VNAME[V.id], c = VLOOK[V.id] || DRY;
  AREAS.push({ name, sub, lat: VLL[V.id][0], lon: VLL[V.id][1], cx: V.gx, cz: V.gz, alt: 0, p: [0, 0, 0, c, [0, 0.5, 0.45, 0.4]], roads: [], himal: 1, wet: (x, z) => valW(V, x, z) > 0.5 && (valWatD(V, x - V.gx, z - V.gz) < 0 || Math.abs(x - V.gx - valRiver(V, z - V.gz)) < 14),
    places: V.places.map((p, i) => { const q = PLACES.find(o => o.name === p.name); return { name: p.name, x: p.x, z: p.z, note: PLACE_NOTES[p.name] || '', holy: q && q.holy || (p.name === 'Mount Kailash' ? 1 : 0), kind: /Taal|Mansarovar|Pangong/.test(p.name) ? 'lake' : /Pass|La$/.test(p.name) ? 'pass' : /Mount|Patthar|Camp/.test(p.name) ? 'peak' : /Monastery|Stupa/.test(p.name) ? 'gompa' : /Valley/.test(p.name) ? 'garden' : q && q.holy ? 'temple' : 'village', main: i ? 0 : 1 }; }) });
}
{ const c = [kashiGX(0) - 500, 1800]; AREAS.push({ name: 'Varanasi', sub: 'Kashi, Uttar Pradesh', lat: 25.31, lon: 83.01, cx: c[0], cz: c[1], alt: KASHI.alt, p: [0, 0, 0, [0.5, 0.47, 0.32, 0.3], [0.6, 0.5, 0.45, 0.4]], roads: [], wet: (x, z) => waterAt(x, z),
  places: PLACES.filter(p => p.kashi).map((p, i) => ({ name: p.name, x: p.x - c[0], z: p.z - c[1], note: PLACE_NOTES[p.name] || '', holy: p.holy || 0, kind: /Ghat/.test(p.name) ? 'ghat' : /Fort/.test(p.name) ? 'fort' : /Sarnath/.test(p.name) ? 'stupa' : 'temple', main: i ? 0 : 1 })) }); }

const TREES = { tree: 1, palm: 2, pine: 0, cypress: 0 }, HOUSE = { house1: 0, house2: 1, shop1: 2, shop2: 1 }, LEFT = new Set(['roof', 'plate', 'cloth', 'pool']);
const cellOf = v => Math.floor(v / 2000), key = (x, z) => cellOf(x) + ',' + cellOf(z), near = new Map(), nearM = new Map(), push = (m, k, v) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(v); };
for (const b of ALL) push(near, key(b[0], b[2]), b); MDL.list.forEach((m, i) => { if (m) push(nearM, key(m[1], m[3]), [m, i + 1]); });
const gather = (m, cx, cz) => { const o = []; for (let i = cellOf(cx - HALF); i <= cellOf(cx + HALF); i++) for (let j = cellOf(cz - HALF); j <= cellOf(cz + HALF); j++) o.push(...(m.get(i + ',' + j) || [])); return o; };
const usedModels = new Set(), index = [], gz = b => _zip.gzipSync(b, { level: 9 }), clamp8 = v => Math.max(0, Math.min(255, Math.round(v)));
const [PART, PARTS] = process.env.BAKE_PART.split('/').map(Number);

for (const [order, A] of AREAS.entries()) {
  if (order % PARTS !== PART) continue;
  // the first game's z runs north; here z runs south, so z turns round everywhere
  const H = new Float32Array(GP), wx = i => A.cx - HALF + i * GC, wz = j => A.cz + HALF - j * GC;
  for (let j = 0, k = 0; j < G; j++) for (let i = 0; i < G; i++, k++) H[k] = terrainHeight(wx(i), wz(j)) - A.alt;
  let lo = 1e9, hi = -1e9; for (const h of H) { if (h < lo) lo = h; if (h > hi) hi = h; } const base = Math.floor(lo) - 2, unit = hi - base > 8000 ? 0.25 : 0.125;
  const planes = [], plane = () => { const p = new Uint8Array(GP); planes.push(p); return p; }, a0 = plane(), a1 = plane(), forest = plane(), farm = plane(), tea = plane(), yard = plane(), water = plane(), q = new Int32Array(GP);
  for (let j = 0, k = 0; j < G; j++) for (let i = 0; i < G; i++, k++) { q[k] = Math.round((H[k] - base) / unit); const d = q[k] - (i ? q[k - 1] : 0) - (j ? q[k - G] : 0) + (i && j ? q[k - G - 1] : 0), z = d >= 0 ? d * 2 : -d * 2 - 1; a0[k] = z & 255; a1[k] = z >> 8; if (z > 65535) throw new Error('too steep to pack ' + A.name); }
  for (let j = 0, k = 0; j < G; j++) for (let i = 0; i < G; i++, k++) { let n = 0; for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) if (A.wet(wx(i) + (a - 1) * 10.6, wz(j) + (b - 1) * 10.6)) n++; water[k] = n * 28.3; }
  const hAt = (x, z) => { const fx = Math.max(0, Math.min(G - 1.001, (x + HALF) / GC)), fz = Math.max(0, Math.min(G - 1.001, (z + HALF) / GC)), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * G + i; return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + G] * (1 - u) + H[k + G + 1] * u) * v; };
  // buildings: boxes drawn as they are, boxes that are only solid (a model is drawn there), and far-off houses
  const boxes = [], models = [], trees = [], skip = new Map(), ms = gather(nearM, A.cx, A.cz), lx = x => x - A.cx, lz = z => A.cz - z, inside = (x, z) => Math.abs(x) < HALF - 40 && Math.abs(z) < HALF - 40;
  for (const [m, id] of ms) {
    const n = MDL.names[m[0]], x = lx(m[1]), z = lz(m[3]); if (!inside(x, z)) continue;
    if (n in TREES) { skip.set(id, 1); if (trees.length < 9000) trees.push([x, z, TREES[n], Math.max(0.2, Math.min(4, m[5] * MDL_R[m[0]][1] / { tree: 9, palm: 9.4, pine: 17.5, cypress: 17.5 }[n]))]); continue; }
    if (LEFT.has(n) && n !== 'roof') continue;
    const R = MDL_R[m[0]], o = { n, x, y: m[2] - A.alt, z, sx: m[4], sy: m[5], sz: m[6], r: m[7], c: [m[8], m[9], m[10]] };
    if (n in HOUSE) { skip.set(id, 2); o.n = 'house' + HOUSE[n]; o.sx *= R[0] * 2; o.sy *= R[1]; o.sz *= R[2] * 2; o.y = hAt(x, z) - 0.25; } else if (n === 'roof') { continue; } else usedModels.add(n);
    models.push(o);
  }
  const roofs = new Set(ms.filter(([m]) => MDL.names[m[0]] === 'roof' || LEFT.has(MDL.names[m[0]])).map(([, id]) => id));
  for (const b of gather(near, A.cx, A.cz)) {
    const x = lx(b[0]), z = lz(b[2]), t = b[11] || 0, id = Math.abs(t), s = skip.get(id); if (!inside(x, z) || s === 1 || b[3] < 0.02 || b[4] < 0.02 || b[5] < 0.02) continue;
    boxes.push([x, b[1] - A.alt, z, b[3], b[4], b[5], b[6], b[7], b[8], b[9], b[10], s === 2 ? 2 : t > 0 && !roofs.has(id) ? 1 : 0]);
  }
  const solidMap = new Uint8Array(GP); for (const b of boxes) { const r = Math.hypot(b[3], b[5]) / 2 + 6, top = b[1] + b[4] - hAt(b[0], b[2]); if (top < 1.4) continue; for (let j = Math.floor((b[2] - r + HALF) / GC); j <= (b[2] + r + HALF) / GC; j++) for (let i = Math.floor((b[0] - r + HALF) / GC); i <= (b[0] + r + HALF) / GC; i++) if (i >= 0 && j >= 0 && i < G && j < G) solidMap[j * G + i] = 1; }
  const roadMap = new Uint8Array(GP); for (const l of A.roads) for (let n = 0; n + 1 < l.length; n++) for (let s = 0; s <= 6; s++) { const x = lx(l[n][0] + (l[n + 1][0] - l[n][0]) * s / 6), z = lz(l[n][1] + (l[n + 1][1] - l[n][1]) * s / 6), i = Math.round((x + HALF) / GC), j = Math.round((z + HALF) / GC); if (i >= 0 && j >= 0 && i < G && j < G) roadMap[j * G + i] = 1; }
  // colours and what grows, from the first game's own ground
  const c0 = A.p[3], fields = A.p[4][0], tint = new Uint8Array(GP * 3), snowless = A.himal || (A.lat > 27 && A.places && A.alt < -500);
  for (let j = 0, k = 0; j < G; j++) for (let i = 0; i < G; i++, k++) {
    const X = wx(i), Z = wz(j), sx = (H[Math.min(GP - 1, k + 1)] - H[Math.max(0, k - 1)]) / 64, sz = (H[Math.min(GP - 1, k + G)] - H[Math.max(0, k - G)]) / 64, st = Math.hypot(sx, sz), big = vnoise2(X * 0.0011, Z * 0.0011), fine = vnoise2(X * 0.006, Z * 0.006);
    let col = c0.slice(0, 3), veg = c0[3], fm = fields * smoothstep(0.16, 0.05, st) * smoothstep(0.35, 0.6, big * 0.7 + fine * 0.3), te = 0;
    if (A.S) { const gi = Math.round((X - A.cx + DEM_HALF) / DEM_CELL), gj = Math.round((Z - A.cz + DEM_HALF) / DEM_CELL); if (gi >= 0 && gj >= 0 && gi < DEM_N && gj < DEM_N) { const v = CIRC_TINT[A.S.i * CIRC_N + gj * DEM_N + gi], w = v % 1, code = CIRC_GROUND[v | 0]; if (w > 0) { const T = CIRC_COL[v | 0]; col = col.map((c, n) => c + (T[n] - c) * w); veg = veg * (1 - w) + ({ l: 0.95, e: 0.25, f: 0.12, t: 0.04 }[code] || 0) * w; if (code === 't') te = w; if (code === 'f') fm = Math.max(fm, w * 0.95); else fm *= 1 - w; } } }
    const cap = A.lat > 27 ? 3900 : 9000, f = veg * smoothstep(0.62 - veg * 0.5, 0.8 - veg * 0.5, big * 0.55 + fine * 0.45) * smoothstep(1.3, 0.8, st) * smoothstep(cap, cap - 500, H[k]), dry = 1 - Math.min(1, water[k] / 60), open = solidMap[k] || roadMap[k] ? 0 : 1;
    forest[k] = clamp8(255 * f * dry * open * (1 - fm) * (1 - te)); farm[k] = clamp8(255 * fm * dry * (solidMap[k] ? 0.2 : 1)); tea[k] = clamp8(255 * te * dry * open * smoothstep(0.03, 0.09, st + fine * 0.1)); yard[k] = solidMap[k] ? 90 : 0;
    for (let n = 0; n < 3; n++) tint[k + n * GP] = clamp8(255 * Math.pow(Math.max(0, col[n]), 1 / 2.2));
  }
  { const y2 = new Uint8Array(yard); for (let j = 1; j < G - 1; j++) for (let i = 1; i < G - 1; i++) { const k = j * G + i; yard[k] = (y2[k] * 2 + y2[k - 1] + y2[k + 1] + y2[k - G] + y2[k + G]) / 6; } }
  // a landing field: the flattest open ground near the main sight, clear of water, walls and roads
  const main = A.places[0]; let field = null; const free = (x, z, r) => { let a = 1e9, b = -1e9, wetN = 0; for (let j = Math.floor((z - r + HALF) / GC); j <= (z + r + HALF) / GC; j++) for (let i = Math.floor((x - r + HALF) / GC); i <= (x + r + HALF) / GC; i++) { if (i < 0 || j < 0 || i >= G || j >= G) return null; const k = j * G + i; if (solidMap[k] || water[k] > 40) return null; if (roadMap[k]) wetN++; a = Math.min(a, H[k]); b = Math.max(b, H[k]); } return (b - a) / r + wetN * 0.02; };
    const wayIn = (X, Z, R, y) => { let ok = 0; for (let n = 0; n < 16; n++) { const a = n * Math.PI / 8; let c = 1; for (let e = R * 0.6; e <= 820; e += 32) if (hAt(X - Math.sin(a) * e, Z - Math.cos(a) * e) > y + 3 + (e - R * 0.6) * 0.09) { c = 0; break; } ok += c; } return ok; };   // how many ways down to it are open
  for (const [R, far] of [[120, 1500], [120, 3200], [90, 3200], [64, 4500], [48, 6000]]) { let best = 1e9; for (let z = -far; z <= far; z += 48) for (let x = -far; x <= far; x += 48) { const d = Math.hypot(x, z); if (d > far || d < 260) continue; const X = Math.max(-4000, Math.min(4000, main.x)) + x, Z = Math.max(-4000, Math.min(4000, -main.z)) + z; if (Math.abs(X) > 5300 || Math.abs(Z) > 5300) continue; const f = free(X, Z, R); if (f === null || f > 0.36) continue; const s = f * 6 + Math.abs(d - 650) / 900; if (s < best && wayIn(X, Z, R, hAt(X, Z)) > 2) { best = s; field = { x: X, z: Z, r: R }; } } if (field) break; }
  if (!field) throw new Error('no landing field at ' + A.name);
  // a launch: high ground with a clean way down to the field. Where the land is flat, a winch tows you up instead
  const fy = hAt(field.x, field.z); let launch = null, best = 1e9;
  for (let j = 24; j < G - 24; j += 2) for (let i = 24; i < G - 24; i += 2) {
    const k = j * G + i, x = i * GC - HALF, z = j * GC - HALF, drop = H[k] - fy, d = Math.hypot(field.x - x, field.z - z); if (Math.abs(x) > 6000 || Math.abs(z) > 6000 || drop < 200 || d < 1100 || d > 6200 || d > drop * 9 || solidMap[k] || water[k] || roadMap[k]) continue;
    const a = Math.atan2(field.x - x, field.z - z), sn = Math.sin(a), cs = Math.cos(a), s1 = (H[k] - hAt(x + sn * 60, z + cs * 60)) / 60, s0 = (hAt(x - sn * 40, z - cs * 40) - H[k]) / 40, side = Math.abs(hAt(x + cs * 30, z - sn * 30) - hAt(x - cs * 30, z + sn * 30)) / 60; if (s1 < 0.12 || s1 > 0.95 || s0 < -0.35 || side > 0.3) continue;
    let ok = true; for (let e = 90; e < d && ok; e += 60) if (hAt(x + sn * e, z + cs * e) > H[k] - e / 10.5 - Math.min(18, e * 0.12)) ok = false; if (!ok) continue;
    const s = Math.abs(drop - 650) / 420 + Math.abs(d - 3300) / 2200 + side * 2 + Math.abs(s1 - 0.4) + forest[k] / 255 * 0.5; if (s < best) { best = s; launch = { x, z, a: +a.toFixed(3), drop: Math.round(drop) }; }
  }
  if (!launch) { let bd = -1, ba = 0; for (let n = 0; n < 16; n++) { const a = n * Math.PI / 8; let c = 0; for (let e = 40; e < 1100; e += 40) { const x = field.x + Math.sin(a) * e, z = field.z + Math.cos(a) * e; c += hAt(x, z) - fy > e * 0.18 ? -5 : 1; const i = Math.round((x + HALF) / GC), j = Math.round((z + HALF) / GC); if (e < 260 && (i < 0 || j < 0 || i >= G || j >= G || solidMap[j * G + i])) c -= 8; } const toMain = Math.cos(a - Math.atan2(main.x - field.x, -main.z - field.z)); if (c + toMain > bd) { bd = c + toMain; ba = a; } } const back = field.r * 0.55; launch = { x: field.x - Math.sin(ba) * back, z: field.z - Math.cos(ba) * back, a: +ba.toFixed(3), tow: 1 }; }
  for (const [p, r] of [[field, field.r + 24], [launch, launch.tow ? 40 : 74]]) for (let j = Math.floor((p.z - r + HALF) / GC); j <= (p.z + r + HALF) / GC; j++) for (let i = Math.floor((p.x - r + HALF) / GC); i <= (p.x + r + HALF) / GC; i++) if (i >= 0 && j >= 0 && i < G && j < G) { const k = j * G + i; forest[k] = 0; tea[k] = 0; if (p === field) farm[k] = 0; }
  const clearTree = t => Math.hypot(t[0] - field.x, t[1] - field.z) > field.r + 12 && Math.hypot(t[0] - launch.x, t[1] - launch.z) > 60, T = trees.filter(clearTree);
  // pack it: a list of what is inside, then every number of one kind together, which squeezes best
  const names = [...new Set(models.map(m => m.n))], id = slug(A.name), n = boxes.length, m = models.length, cm = v => Math.round(v * 100), sz = v => Math.min(65535, Math.max(1, Math.round(v * 50))), ang = r => Math.round(((r / (2 * Math.PI)) % 1 + 1) % 1 * 65535), arr = [];
  const I32 = (l, f) => arr.push(Buffer.from(Int32Array.from(l, f).buffer)), U16 = (l, f) => { const a = Uint16Array.from(l, f); arr.push(Buffer.from(a.buffer)); if (l.length & 1) arr.push(Buffer.alloc(2)); }, U8 = (l, f) => { const a = Uint8Array.from(l, f); arr.push(Buffer.from(a.buffer)); if (l.length & 3) arr.push(Buffer.alloc(4 - (l.length & 3))); };
  for (const c of [0, 1, 2]) I32(boxes, b => cm(b[c])); for (const c of [3, 4, 5]) U16(boxes, b => sz(b[c])); U16(boxes, b => ang(b[6])); for (const c of [7, 8, 9]) U8(boxes, b => clamp8(255 * Math.pow(Math.min(1, b[c]), 1 / 2.2))); U8(boxes, b => clamp8(b[10] * 20)); U8(boxes, b => b[11]);
  for (const c of ['x', 'y', 'z']) I32(models, b => cm(b[c])); for (const c of ['sx', 'sy', 'sz']) I32(models, b => Math.round(b[c] * 1000)); U16(models, b => ang(b.r)); for (const c of [0, 1, 2]) U8(models, b => clamp8(255 * Math.pow(Math.min(1, b.c[c]), 1 / 2.2))); U8(models, b => names.indexOf(b.n));
  I32(T, t => cm(t[0])); I32(T, t => cm(t[1])); U8(T, t => t[2]); U8(T, t => clamp8(t[3] * 60));
  const round = v => Math.round(v), places = A.places.map(p => ({ name: p.name, x: round(p.x), z: round(-p.z), note: p.note, kind: p.kind, ...(p.holy ? { holy: 1 } : {}), ...(p.main ? { main: 1 } : {}) }));
  const head = { v: 1, id, name: A.name, sub: A.sub, lat: A.lat, lon: A.lon, n: G, cell: GC, base, unit, low: round(lo), high: round(hi), launch: { ...launch, x: round(launch.x), z: round(launch.z) }, field: { x: round(field.x), z: round(field.z), r: field.r }, places, boxes: n, models: m, names, trees: T.length, dry: c0[3] < 0.12, roads: A.roads.map(l => l.map(p => [round(lx(p[0])), round(lz(p[1]))])) };
  const text = Buffer.from(JSON.stringify(head)), pad = Buffer.alloc((4 - (text.length & 3)) & 3, 32), len = Buffer.alloc(4); len.writeUInt32LE(text.length + pad.length);
  const whole = gz(Buffer.concat([len, text, pad, ...planes.map(p => Buffer.from(p.buffer)), Buffer.from(tint.buffer), ...arr])); _fs.writeFileSync(_path.join(OUT, 'places', id + '.bin.gz'), whole);
  index.push({ o: order, id, name: A.name, sub: A.sub, lat: +(+A.lat).toFixed(3), lon: +(+A.lon).toFixed(3), n: places.length, h: round(hAt(launch.x, launch.z)), tow: launch.tow || 0, kb: Math.round(whole.length / 1024), k: A.places[0].holy ? 'holy' : A.himal || lo > 1100 ? 'hills' : planes[6].some((v, i) => v > 200 && i > 0) ? 'water' : 'plain' });
  console.log(id.padEnd(24), String(index.at(-1).kb).padStart(4) + ' KB', n + ' boxes', m + ' models', T.length + ' trees', 'land ' + round(lo) + '-' + round(hi) + ' m', launch.tow ? 'tow' : 'hill ' + launch.drop + ' m', 'field r' + field.r);
}
_fs.writeFileSync(_path.join(process.env.BAKE_TMP, 'part' + PART + '.json'), JSON.stringify(index));
if (!PART) _fs.writeFileSync(_path.join(OUT, 'places', 'india.json'), JSON.stringify({ out: IMAP.out }));

// the shapes: full detail, and a light copy for seeing from afar (points that fall in one small cell become one)
for (const name of usedModels) {
  const d = MODEL_DATA[name], v = mdlBytes(d.v), dv = new DataView(v.buffer), ix = mdlCorners(d.i), n = v.length / 10, P = [], N = [], C = [];
  for (let k = 0; k < n; k++) { const s = k * 10; for (let a = 0; a < 3; a++) { P.push(d.lo[a] + dv.getUint16(s + a * 2, true) / 65535 * (d.hi[a] - d.lo[a])); N.push(dv.getInt8(s + 6 + a)); } const pal = d.pal[dv.getUint8(s + 9)]; C.push(pal[0], pal[1], pal[2], pal[3] ? 255 : 0); }
  const pack = (P, N, C, ix) => { const nv = P.length / 3, h = Buffer.alloc(8); h.writeUInt32LE(nv, 0); h.writeUInt32LE(ix.length, 4); const p = Float32Array.from(P, (x, i) => i % 3 === 2 ? -x : x), nn = new Int8Array(nv * 4), i2 = new Uint32Array(ix.length); for (let k = 0; k < nv; k++) { nn[k * 4] = N[k * 3]; nn[k * 4 + 1] = N[k * 3 + 1]; nn[k * 4 + 2] = -N[k * 3 + 2]; } for (let k = 0; k < ix.length; k += 3) { i2[k] = ix[k]; i2[k + 1] = ix[k + 2]; i2[k + 2] = ix[k + 1]; } return Buffer.concat([h, Buffer.from(p.buffer), Buffer.from(nn.buffer), Buffer.from(Uint8Array.from(C).buffer), Buffer.from(i2.buffer)]); };
  const light = cells => { const size = Math.max(...[0, 1, 2].map(a => d.hi[a] - d.lo[a])) / cells, map = new Map(), P2 = [], N2 = [], C2 = [], to = []; for (let k = 0; k < n; k++) { const q = [0, 1, 2].map(a => Math.round((P[k * 3 + a] - d.lo[a]) / size)).join() + ',' + [0, 1, 2].map(a => Math.round(N[k * 3 + a] / 127)).join() + ',' + C.slice(k * 4, k * 4 + 3).join(); let e = map.get(q); if (e === undefined) { map.set(q, e = P2.length / 3); P2.push(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]); N2.push(N[k * 3], N[k * 3 + 1], N[k * 3 + 2]); C2.push(...C.slice(k * 4, k * 4 + 4)); } to.push(e); }
    const i2 = [], pos = e => [0, 1, 2].map(a => Math.round((P2[e * 3 + a] - d.lo[a]) / size)).join(); for (let k = 0; k < ix.length; k += 3) { const a = to[ix[k]], b = to[ix[k + 1]], c = to[ix[k + 2]], x = pos(a), y = pos(b), z = pos(c); if (x !== y && y !== z && x !== z) i2.push(a, b, c); } return [P2, N2, C2, i2]; };
  let far = null; if (ix.length / 3 > 500) for (const c of [34, 26, 20, 15, 11]) { far = light(c); if (far[3].length / 3 < 800) break; } if (far && (far[3].length < 60)) far = light(16);
  const one = pack(P, N, C, ix), two = far ? pack(...far) : Buffer.alloc(0); _fs.writeFileSync(_path.join(OUT, 'models', name + '.bin.gz'), gz(Buffer.concat([one, two])));
}
