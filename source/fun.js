// ---- fun: something to DO at every place (DOM-free, runs in node for the tests). Q starts it, Q again stops it. ----
// rides: you sit in and are carried along a path (roller coaster, giant wheel, water slides, boats, safaris, trains, cable cars, balloons)
// games: on the spot (an aarti or drum on the beat, popping balloons with a bow at a fort)
// ghosts: cartoon ghosts and bats round the haunted places, always there, and a ghost hunt after dark
// Never at home: khojHome places are left out, as everywhere else.

const FUN_NEAR = 450, FUN_SHOW = 900, FUN_AGL = 400, FUN_GHOSTS = 6, FUN_HUNT_T = 100, FUN_BEATS = 12, FUN_BEAT = 1.5, FUN_POPS = 8, FUN_AIM_T = 50;
const fun = { on: null, hint: '', near: null, want: false, act: false, in: { a: 0, d: 0 }, cam: [0, 0, 0, 0, 0, 0], mem: null, spook: null, turn: {}, cool: 0, t: 0, loops: {} };

// engine: path (you ride), beat, aim, ghost. skin: what carries you. v: speed m/s. get: what lies along the way
// mode 'lane': steer A/D to the stars · 'spot': Space as you pass an animal · 'cheer': Space on the big drops · '': just look
const FUN = {
  coaster: { icon: '🎢', name: 'roller coaster', verb: 'ride the roller coaster', engine: 'path', mode: 'cheer' },
  wheel: { icon: '🎡', name: 'giant wheel', verb: 'ride the giant wheel', engine: 'path', mode: '' },
  slide: { icon: '💦', name: 'water slides', verb: 'ride the water slides', engine: 'path', mode: 'lane' },
  ghost: { icon: '👻', name: 'ghost hunt', verb: 'start the ghost hunt', engine: 'ghost' },
  lift: { icon: '🛗', name: 'lift to the top', verb: 'ride the lift to the top', engine: 'path', mode: '' },
  balloon: { icon: '🎈', name: 'balloon ride', verb: 'ride a hot-air balloon', engine: 'path', mode: '' },
  boat: { icon: '🛶', name: 'boat ride', verb: 'ride a boat', engine: 'path', mode: 'lane', water: 1, v: 9 },
  houseboat: { icon: '🛶', name: 'houseboat cruise', verb: 'ride a houseboat', engine: 'path', mode: 'lane', water: 1, v: 7 },
  speedboat: { icon: '🚤', name: 'speedboat', verb: 'ride a speedboat', engine: 'path', mode: 'lane', water: 1, v: 15 },
  jeep: { icon: '🚙', name: 'jeep safari', verb: 'ride the safari jeep', engine: 'path', mode: 'spot', v: 9 },
  camel: { icon: '🐪', name: 'camel ride', verb: 'ride a camel', engine: 'path', mode: 'lane', v: 5.5 },
  tonga: { icon: '🛞', name: 'cart ride', verb: 'ride the cart', engine: 'path', mode: 'lane', v: 7 },
  train: { icon: '🚂', name: 'toy train', verb: 'ride the toy train', engine: 'path', mode: 'lane', v: 9, rail: 1 },
  metro: { icon: '🚇', name: 'metro', verb: 'ride the metro', engine: 'path', mode: '', v: 16, rail: 1, up: 11 },
  bus: { icon: '🚌', name: 'bridge drive', verb: 'ride across the bridge', engine: 'path', mode: 'lane', v: 24 },
  ropeway: { icon: '🚡', name: 'cable car', verb: 'ride the cable car', engine: 'path', mode: '' },
  aarti: { icon: '🪔', name: 'aarti', verb: 'join the aarti', engine: 'beat', say: 'Ring the bell' },
  drum: { icon: '🥁', name: 'drum circle', verb: 'join the drum circle', engine: 'beat', say: 'Hit the drum' },
  kirtan: { icon: '🎶', name: 'kirtan', verb: 'join the kirtan', engine: 'beat', say: 'Sing and keep the beat' },   // at a gurdwara: hymns sung together
  prayer: { icon: '📿', name: 'prayers', verb: 'join the prayers', engine: 'beat', say: 'Keep the beat of the prayer drum' },   // with the monks
  choir: { icon: '🎶', name: 'choir', verb: 'join the choir', engine: 'beat', say: 'Sing on the beat' },
  count: { icon: '🚀', name: 'launch countdown', verb: 'run the launch countdown', engine: 'beat', say: 'Press on the count' },
  aim: { icon: '🏹', name: 'royal archery', verb: 'try the royal archery', engine: 'aim' },
};
// the famous places, by name
const FUN_SITE = {};
(function () {
  const put = (kinds, names) => names.split('|').forEach(n => { FUN_SITE[n] = kinds.split(' '); });
  put('coaster wheel slide', 'Wonderla|Imagicaa|EsselWorld');
  put('ghost', 'Bhangarh Fort|Agrasen ki Baoli|Dumas Beach|Kuldhara|Shaniwar Wada');
  put('lift', 'Statue of Unity|Statue of Belief'); put('balloon', 'Statue of Equality|Dudhsagar Falls|Jog Falls|Mahabaleshwar|Coorg|Munnar|Kamshet|Lonavala|Pachmarhi|Mount Abu|Hampi|Ziro|Tawang|McLeod Ganj|Kasol|Living Root Bridges');
  put('drum', 'Adiyogi|Konark Sun Temple|Rock Garden|Kisama Heritage Village|Weiking Ground|Asanang|Medaram'); put('boat balloon', 'Howrah Bridge'); put('bus', 'Atal Setu|Bogibeel Bridge');
  put('ropeway', 'Gulmarg|Auli|Mussoorie|Gangtok|Vaishno Devi'); put('train', 'Darjeeling Hills|Shimla|Ooty'); put('metro', 'HITEC City|Cyber City Gurugram|Electronic City');
  put('boat', 'Dal Lake|Udaipur|Nainital|Chilika|Loktak Lake|Majuli|Sundarbans|Prayagraj Sangam|Kodaikanal'); put('houseboat', 'Kerala Backwaters');
  put('speedboat', 'Goa Beaches|Andaman Islands|Marina Beach|Varkala Cliff|Gokarna|Puducherry|Gateway of India'); put('jeep', 'Kaziranga|Jim Corbett|Ranthambore Fort|Spiti Valley|Pangong Tso|Tso Moriri|Khajjiar|Pahalgam');
  put('camel', 'Jaisalmer Fort|Rann of Kutch|Nubra Valley|Dholavira Citadel'); put('tonga', 'Taj Mahal|Hawa Mahal|Charminar|Mysuru Palace|Gol Gumbaz|Ajanta Caves|Sanchi|Mahabalipuram');
  put('aim', 'Red Fort|Chittorgarh|Kumbhalgarh'); put('count', 'Sriharikota|Thumba|Kulasekarapattinam'); put('aarti', 'Haridwar|Golden Temple|Puri|Bodh Gaya|Khajuraho|Meenakshi Temple|Lepakshi|Kanyakumari');
  FUN_SITE['Golden Temple'] = ['kirtan']; FUN_SITE['Bodh Gaya'] = ['prayer'];
})();
// every other place, by what stands there (the stop kinds of circuits.js)
const FUN_KIND = {};
(function () {
  const put = (t, kinds) => kinds.split(' ').forEach(k => { FUN_KIND[k] = t; });
  put('aim', 'fort towerfort gatefort flatfort shorefort'); put('aarti', 'temple jain keralatemple gopuram rocktemple hilltemple ghat');
  put('kirtan', 'gurudwara'); put('prayer', 'gompa stupa buddha'); put('choir', 'lotus church'); put('boat', 'lake lakepalace buddhalake wetland dam caperock rockmemorial bird');
  put('speedboat', 'beach harbour lighthouse seabridge camp'); put('jeep', 'safari grove tea'); put('camel', 'dunes geysers'); put('train', 'station');
  put('tonga', 'dargah shoredargah palace shippalace haveli market village tomb cenotaphs mosque jail observatory stepwell stables ruins gate garden towers stadium'); put('balloon', 'tower falls caves pass highbridge');
})();
// what kids see beside the road on a safari, by place
const FUN_WILD = { Kaziranga: ['rhino', 'eleph', 'chital'], 'Ranthambore Fort': ['tiger', 'chital', 'leo'], 'Jim Corbett': ['tiger', 'eleph', 'chital'], 'Pangong Tso': ['yak', 'goat', 'ass'], 'Tso Moriri': ['yak', 'ass', 'sheep'], 'Spiti Valley': ['yak', 'ass', 'goat'], Khajjiar: ['sheep', 'goat', 'cow'], Pahalgam: ['sheep', 'goat', 'yak'] };
const FUN_WILD_ANY = ['chital', 'monkey', 'cow', 'goat'];
const FUN_WILD_NAME = { rhino: 'rhino', eleph: 'elephant', chital: 'spotted deer', tiger: 'tiger', leo: 'leopard', yak: 'yak', goat: 'mountain goat', ass: 'wild ass', sheep: 'sheep', cow: 'cow', monkey: 'monkey' };
const FUN_WILD_COL = { rhino: [0.42, 0.4, 0.39], eleph: [0.4, 0.38, 0.37], yak: [0.16, 0.13, 0.12], goat: [0.7, 0.62, 0.52], ass: [0.66, 0.5, 0.34], sheep: [0.9, 0.88, 0.82], cow: [0.8, 0.75, 0.66], monkey: [0.5, 0.4, 0.28], tiger: [1, 1, 1], leo: [1, 1, 1], chital: [1, 1, 1] };

// what there is to do at a place: a list of FUN keys, best first
function funAt(P) {
  if (!P || (typeof khojHome === 'function' && khojHome(P))) return [];
  const u = typeof UTS_AT !== 'undefined' && UTS_AT[P.name], L = funAll(P); return u ? [u, ...L] : L;   // its temple festival first (utsav.js)
}
function funAll(P) {
  const own = FUN_SITE[P.name], K = typeof KHEL_AT !== 'undefined' && KHEL_AT[P.name]; if (own) return K ? [...own, ...K] : own;   // and the games of khel.js
  if (K) return [...K, ...funUsual(P)];
  return funUsual(P);
}
function funUsual(P) {
  if (P.stop) return [FUN_KIND[P.stop.kind] || 'tonga'];
  if (P.jyotir || P.holy || P.kashi) return ['aarti'];
  return ['balloon'];
}
const FUN_HAUNT = () => fun.hauntP || (fun.hauntP = PLACES.filter(p => (FUN_SITE[p.name] || [])[0] === 'ghost'));
function funBook() {
  const L = typeof logbook !== 'undefined' && logbook ? logbook : (fun.mem || (fun.mem = {})), B = L.fun || (L.fun = {});
  if (fun.moved !== B) { fun.moved = B; for (const k of Object.keys(B)) if (k.endsWith('|drum')) { const P = PLACES.find(p => p.name === k.slice(0, -5)), id = P && funAll(P)[0]; if (id && id !== 'drum') { const n = P.name + '|' + id; if (!(B[n] > B[k])) B[n] = B[k]; delete B[k]; } } }   // stars won when a gurdwara or monastery had a drum circle go to its kirtan or prayers
  return B;
}
function funReset() { fun.on = null; fun.hint = ''; fun.near = null; fun.want = false; fun.act = false; fun.spook = null; fun.cool = 0; fun.in.a = fun.in.d = fun.in.w = fun.in.s = 0; }
const funSeated = () => !!(fun.on && !fun.on.free);   // carried along or standing in a game: the pilot's own controls are off
// another mode has the pilot
function funBusy(g) {
  return (typeof yj !== 'undefined' && yj.on) || (typeof ride !== 'undefined' && ride.on) || (typeof xc !== 'undefined' && xc.on) || (typeof tandem !== 'undefined' && tandem.on)
    || (typeof school !== 'undefined' && school.on) || (typeof hike !== 'undefined' && hike.on);
}

// ---- paths: a smooth curve through points, by distance along it ----
function funPath(pts, closed) {
  const n = pts.length, segs = closed ? n : n - 1, at = (i, c) => pts[closed ? (i % n + n) % n : Math.max(0, Math.min(n - 1, i))][c], P = { pts: [], s: [0], closed, len: 0 }, K = 5;
  for (let i = 0; i < segs; i++) for (let k = 0; k < K; k++) {
    const t = k / K, q = [0, 1, 2].map(c => { const a = at(i - 1, c), b = at(i, c), d = at(i + 1, c), e = at(i + 2, c); return 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t); });
    P.pts.push(q);
  }
  P.pts.push(closed ? P.pts[0].slice() : pts[n - 1].slice());
  for (let i = 1; i < P.pts.length; i++) { const a = P.pts[i - 1], b = P.pts[i]; P.s.push(P.len += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }
  return P;
}
function funOn(P, s) {
  if (P.closed) s = ((s % P.len) + P.len) % P.len; else s = Math.max(0, Math.min(P.len, s));
  let lo = 0, hi = P.s.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P.s[m] <= s) lo = m; else hi = m; }
  const t = (s - P.s[lo]) / ((P.s[hi] - P.s[lo]) || 1), a = P.pts[lo], b = P.pts[hi];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
function funDir(P, s) { const a = funOn(P, s - 1.5), b = funOn(P, s + 1.5), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; }
// a ring of 24 points: on the water (the widest round patch within 1.5 km), or on the gentlest, driest, emptiest ground round the place. null: no water
function funLoop(P, wet) {
  const key = P.name + '|' + P.x + (wet ? 'w' : 'g'); if (fun.loops[key] !== undefined) return fun.loops[key];
  const ring = (cx, cz, r) => { const o = []; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832; o.push([cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r * 0.8]); } return o; };
  const home = worldOf(P.x, P.z), here = (x, z) => worldOf(x, z) === home;
  let best = null, bs = -1e9;
  if (wet) {
    for (let i = -15; i <= 15; i++) for (let j = -15; j <= 15; j++) {
      const cx = P.x + i * 100, cz = P.z + j * 100; if (!here(cx, cz) || !waterAt(cx, cz)) continue;
      for (const r of [140, 90, 60, 40]) {
        const sc = r * 4 - Math.hypot(i, j) * 100; if (sc <= bs) break;
        if (ring(cx, cz, r + 10).every(p => here(p[0], p[2]) && waterAt(p[0], p[2]))) { bs = sc; best = ring(cx, cz, r); break; }
      }
    }
  } else for (const r of [90, 120, 160, 210, 270]) for (let k = 0; k < 9; k++) {
    const cx = P.x + (k ? Math.cos(k * 0.785) * r * 0.9 : 0), cz = P.z + (k ? Math.sin(k * 0.785) * r * 0.9 : 0), o = ring(cx, cz, r);
    let sc = -r * 0.02 - (k ? 1 : 0), py = null;
    for (const p of [...o, o[0]]) {
      const y = drawnHeight(p[0], p[2]); if (!here(p[0], p[2]) || waterAt(p[0], p[2])) sc -= 60;
      if (py !== null && Math.abs(y - py) > r * 0.26 * 0.3) sc -= 6; py = y;
      const top = solidAt(p[0], p[2], y); if (SOL.block >= 0 || top > y + 0.8) sc -= 5;
    }
    if (sc > bs) { bs = sc; best = o; }
  }
  return (fun.loops[key] = best);
}
// the path of a ride, or null where it cannot run
function funTrack(id, P) {
  const F = FUN[id], S = P.site ? SITES[P.si] : null, Y = (x, z) => drawnHeight(x, z);
  if (id === 'coaster') return funPath(coasterPath(S).map(p => [p[0], p[1] + 1.1, p[2]]), true);
  if (id === 'wheel') { const W = funWheel(S), o = []; for (let i = 0; i < 48; i++) { const a = -Math.PI / 2 + i / 48 * 6.2832; o.push([W.x + Math.cos(a) * W.R, W.y + Math.sin(a) * W.R, W.z]); } return funPath(o, true); }
  if (id === 'slide') {
    const o = []; { const x = S.cx - 58, z = S.cz - 120, y = terrainHeight(S.cx - 60, z); o.push([x, y + 19.6, z - 1]); for (let s = 0; s < 8; s++) o.push([x, y + 18.2 - s * 2.2, z - 6 - s * 5]); o.push([x, y + 1.1, z - 48], [x, y + 0.8, z - 56]); }
    return funPath(o, false);
  }
  if (id === 'lift') { const y = terrainHeight(P.x, P.z), top = P.name === 'Statue of Unity' ? 182 : 112, r = P.name === 'Statue of Unity' ? 55 : 60, o = []; for (let i = 0; i <= 40; i++) { const a = -Math.PI / 2 + i / 40 * Math.PI * 1.5; o.push([P.x + Math.cos(a) * r, y + 3 + (top + 8) * i / 40, P.z + Math.sin(a) * r]); } return funPath(o, false); }
  if (id === 'balloon') {
    const o = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = -Math.PI / 2 + t * 6.2832, r = 150 + 60 * t, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; o.push([x, Math.max(Y(x, z), terrainHeight(P.x, P.z)) + 4 + 130 * Math.min(1, t * 1.6), z]); }
    return funPath(o, false);
  }
  if (id === 'ropeway') {   // up to the highest ground 400 to 900 m off
    let bx = 0, bz = 0, by = -1e9; for (let a = 0; a < 24; a++) for (let d = 400; d <= 900; d += 100) { const x = P.x + Math.cos(a * 0.2618) * d, z = P.z + Math.sin(a * 0.2618) * d; if (worldOf(x, z) !== worldOf(P.x, P.z) || waterAt(x, z)) continue; const y = Y(x, z); if (y > by) { by = y; bx = x; bz = z; } }
    const L = Math.hypot(bx - P.x, bz - P.z), ux = (bx - P.x) / L, uz = (bz - P.z) / L, ax = P.x + ux * 60, az = P.z + uz * 60, ay = Y(ax, az), n = 24, o = [];
    let lift = 14; for (let i = 0; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; lift = Math.max(lift, Y(x, z) + 14 - (ay + (by - ay) * t)); }
    for (let i = 0; i <= n; i++) { const t = i / n; o.push([ax + (bx - ax) * t, ay + (by - ay) * t + lift * Math.min(1, t * 8, (1 - t) * 8) + 4, az + (bz - az) * t]); }
    return funPath(o, false);
  }
  if (id === 'bus') { const L = siteBridge(S); if (!L) return null; const n = 40, o = []; for (let i = 0; i <= n; i++) { const t = 0.03 + 0.94 * i / n; o.push([L.ax + (L.bx - L.ax) * t, L.top + 1.4, L.az + (L.bz - L.az) * t]); } return funPath(o, false); }
  const R = funLoop(P, F.water); if (!R) return null;
  const up = F.up || 0, o = R.map(p => [p[0], Math.max(Y(p[0], p[2]), F.water ? -1e9 : terrainHeight(p[0], p[2])) + up, p[2]]);
  if (up) { const m = Math.max(...o.map(p => p[1])); for (const p of o) p[1] = m; }   // the viaduct runs level
  return funPath(o, true);
}
function funWheel(S) { const x = S.cx - 120, z = S.cz + 90; return { x, z, R: 24, y: terrainHeight(x, z) + 28 }; }

// ---- starting and stopping ----
// the nearest place with something to do, and what
function funLook(g) {
  const w = worldOf(g.px, g.pz); let P = null, bd = FUN_NEAR;
  for (const p of PLACES) {
    const dx = p.x - g.px, dz = p.z - g.pz; if (dx > bd || dx < -bd || dz > bd || dz < -bd) continue;
    const d = Math.hypot(dx, dz); if (d >= bd || worldOf(p.x, p.z) !== w || !funAt(p).length) continue;
    P = p; bd = d;
  }
  return P;
}
function funNext(P) { const m = typeof khelMatchHere === 'function' && khelMatchHere(P); if (m && funAt(P).includes(m)) return m; const L = funAt(P); return L[(fun.turn[P.name] || 0) % L.length]; }
const funOkState = g => g.state === 'walking' || g.state === 'landed' || (g.state === 'flying' && g.py - drawnHeight(g.px, g.pz) < FUN_AGL);
// off your own wing or feet and into the game
function funTake(g, x, y, z, h) {
  g.state = 'walking'; g.veh = 0; g.air = 0; g.walkV = 0; g.vx = g.vy = g.vz = 0; g.roll = 0; g.rollRate = 0; g.pitch = 0; g.pitchRate = 0; g.airspeed = 0; g.boost = 0; g.dive = 0; g.updraft = 0;
  g.px = x; g.py = y; g.pz = z; g.heading = h;
}
function funStart(g, r, P, id) {
  let F = FUN[id], T = null, A;
  if (F.engine === 'utsav') return utsStart(g, r, P, id);
  if (F.engine === 'khel') return khelStart(g, r, P, id);
  if (F.engine === 'path') { T = funTrack(id, P); if (!T) { id = 'balloon'; F = FUN[id]; T = funTrack(id, P); } }
  const spot = typeof landSpot === 'function' ? landSpot(P.x, P.z) : null, home = spot || { x: g.px, z: g.pz };
  A = fun.on = { id, F, P, T, t: 0, s: 0, v: F.v || 6, lane: 0, n: 0, of: 0, free: F.engine === 'ghost', back: home, it: [], msg: '', msgT: 0, w: worldOf(P.x, P.z), seed: 1 };
  fun.act = false; fun.want = false;
  if (r) { r.grounded = true; r.combo = 0; r.interact = false; flashFx(r, 0.5, 1, 0.95, 0.8); if (r.ralive) r.ralive.fill(0); r.ev |= EV.GATE; award(r, 0, F.icon + ' ' + F.name + ' · ' + P.name); }
  const rnd = makeRng(Math.floor(Math.abs(P.x * 7 + P.z * 3)) + id.length);
  if (F.engine === 'path') {
    const long = id === 'bus' ? Math.min(T.len, 1800) : T.len, along = (n, f) => { for (let i = 0; i < n; i++) A.it.push(f((i + 0.7) / (n + 0.4) * long, i)); };
    if (id === 'slide') { A.v = 3; along(5, (s, i) => ({ s, l: i % 2 ? 1 : -1, got: 0 })); }
    else if (F.mode === 'lane') along(10, s => ({ s, l: (rnd() < 0.5 ? -1 : 1) * (rnd() < 0.3 ? 0 : 1), got: 0 }));
    else if (F.mode === 'spot') { const K = FUN_WILD[P.name] || FUN_WILD_ANY; along(6, (s, i) => ({ s, l: i % 2 ? 1 : -1, k: K[i % K.length], got: 0 })); }
    else if (F.mode === 'cheer') { let was = false; for (let s = 20; s < long; s += 2) { const d = funDir(T, s)[1] < -0.3; if (d && !was) A.it.push({ s, got: 0 }); was = d; } }
    A.of = A.it.length;
    if (id === 'wheel') A.v = long * 1.5 / 42; else if (id === 'lift') A.v = long / 32; else if (id === 'balloon') A.v = long / 48; else if (id === 'ropeway') A.v = long / 40;
    else if (id === 'bus') A.v = Math.max(24, long / 50); else if (id !== 'coaster' && id !== 'slide') A.v = Math.min(F.v * 1.8, Math.max(F.v, long / 70));
    A.end = id === 'wheel' ? long * 1.5 : long;
    const p = funOn(T, 0), d = funDir(T, 0); funTake(g, p[0], p[1] + 1.2, p[2], Math.atan2(d[0], d[2])); A.x = g.px; A.z = g.pz;
  } else if (F.engine === 'ghost') {
    if (g.state !== 'walking') { funTake(g, home.x, drawnHeight(home.x, home.z) + 1.2, home.z, Math.atan2(P.x - home.x, P.z - home.z)); }
    if (typeof env !== 'undefined' && env.night < 0.5 && !(typeof xc !== 'undefined' && xc.on)) env.hour = 20.5;   // ghosts keep to the dark: the clock jumps to night
    A.of = FUN_GHOSTS; funSpookLay(P); for (const q of fun.spook.L) q.got = 0;
    lrnSay('👻 Ghost hunt at ' + P.name, 'Walk or fly into ' + FUN_GHOSTS + ' cheeky ghosts before the cock crows. They run when you come near! (It is only a game: no real ghosts here.)');
  } else {
    funTake(g, home.x, drawnHeight(home.x, home.z) + 1.2, home.z, Math.hypot(P.x - home.x, P.z - home.z) > 2 ? Math.atan2(P.x - home.x, P.z - home.z) : g.heading); A.x = g.px; A.z = g.pz; A.h = g.heading;
    A.of = F.engine === 'aim' ? FUN_POPS : FUN_BEATS; A.next = 2.5; A.rnd = rnd;
  }
  return true;
}
const funStars = A => A.stars ? A.stars : A.of ? (A.n >= A.of * 0.85 ? 3 : A.n >= A.of * 0.5 ? 2 : 1) : 3;
function funEnd(g, r, done) {
  const A = fun.on; if (!A) return; fun.on = null; fun.act = false; fun.want = false; fun.cool = 2;
  if (A.F.engine === 'khel' && typeof khelTurnEnd === 'function') khelTurnEnd(A);   // a match with friends: the turn is scored, finished or not
  if (!A.free && (done || worldOf(g.px, g.pz) === A.w) && Math.hypot(g.px - A.x, g.pz - A.z) < 400) {
    if (done && (A.id === 'lift' || A.id === 'balloon')) {   // at the top: your own wing opens
      g.state = 'flying'; g.arcade = true; g.inflation = 1; g.py += 4; g.airspeed = 24; g.vx = g.vy = g.vz = 0; if (r) { r.grounded = true; r.ev |= EV.LAUNCH; }
    } else { g.px = A.back.x; g.pz = A.back.z; g.py = drawnHeight(g.px, g.pz) + 1.2; g.state = 'walking'; g.walkV = 0; g.air = 0; }
    if (typeof game !== 'undefined' && game.snapCamera) game.snapCamera();
  }
  if (!done) return;
  const st = funStars(A), B = funBook(), k = A.P.name + '|' + A.id, first = !B[k]; if (st > (B[k] || 0)) B[k] = st;
  if (r) { r.coins += 5 * st + (first ? 20 : 0); award(r, 300 * st, A.F.icon + ' ' + '★'.repeat(st) + ' ' + A.F.name + (A.res ? ' · ' + A.res : A.of ? ' · ' + A.n + ' of ' + A.of : '') + ' · ' + A.P.name); r.ev |= EV.SHRINE; flashFx(r, 0.4, 1, 0.9, 0.6); }
  fun.turn[A.P.name] = (fun.turn[A.P.name] || 0) + 1;   // Q next time: the place's next ride
  bh.out.push('fun:' + A.P.name.replace(/[:,]/g, ' ') + ',' + A.id + ',' + st);
  const H = A.id === 'ghost' && HAUNT.find(h => h[0] === A.P.name); if (H) lrnSay('👻 The legend of ' + H[0], H[1] + ' ' + H[2]);
}

// ---- every frame. True while you are carried along (the run skips everything else) ----
function funStep(g, r, dt) {
  fun.hint = ''; fun.t += dt; fun.cool = Math.max(0, fun.cool - dt);
  const A = fun.on; if (typeof utsClean === 'function' && !utsOn()) utsClean(); if (typeof khelClean === 'function' && !khelOn()) khelClean();   // shoes back on, the chariot back in its place
  if (!A) {
    const act = fun.want; fun.want = false; fun.near = null;
    if (funBusy(g) || (r && r.dead > 0) || !funOkState(g)) { funSpook(g, r, dt); return false; }
    const P = funLook(g); fun.near = P;
    if (P && fun.cool <= 0) {
      const id = funNext(P), F = FUN[id], B = funBook()[P.name + '|' + id], more = funAt(P).length > 1 ? ' · then the ' + FUN[funAt(P)[((fun.turn[P.name] || 0) + 1) % funAt(P).length]].name : '';
      fun.hint = F.icon + ' ' + P.name + ' · Q to ' + F.verb + (F.engine === 'utsav' ? ' · ' + utsWhen(id, utsNow()) : '') + (B ? ' · best ' + '★'.repeat(B) : '') + more;
      if (typeof khelMatchHint === 'function' && khelMatchHere(P) === id) fun.hint = khelMatchHint(P);
      if (act) { funStart(g, r, P, id); return funSeated(); }
    }
    funSpook(g, r, dt); return false;
  }
  A.t += dt; A.msgT -= dt; const press = fun.act; fun.act = false;
  if (fun.want && A.t > 0.5) { funEnd(g, r, false); if (r) { r.ev |= EV.GATE; award(r, 0, 'Back on your feet'); } return false; }
  fun.want = false;
  // sent somewhere else (the map, a new run): let go
  if (A.free ? Math.hypot(g.px - A.P.x, g.pz - A.P.z) > 900 || worldOf(g.px, g.pz) !== A.w : Math.hypot(g.px - A.x, g.pz - A.z) > 40) { fun.on = null; return false; }
  const say = t => { A.msg = t; A.msgT = 1.6; };
  if (A.F.engine === 'ghost') { funHunt(g, r, dt); return false; }
  if (A.F.engine === 'utsav') return utsStep(g, r, dt, press);
  if (A.F.engine === 'khel') return khelStep(g, r, dt, press);
  if (A.F.engine === 'path') funRide(g, r, dt, press, say);
  else if (A.F.engine === 'beat') funBeat(g, r, dt, press, say);
  else funAim(g, r, dt, press, say);
  if (fun.on && !A.free) { A.x = g.px; A.z = g.pz; if (r) r.interact = false; }
  return true;
}
function funScore(r, A, n) { A.n++; if (r) { r.coins += 1; award(r, n || 60, ''); r.evText = A.F.icon + ' ' + A.n + ' of ' + A.of; r.ev |= EV.RING; } }
function funRide(g, r, dt, press, say) {
  const A = fun.on, T = A.T, d0 = funDir(T, A.s);
  if (A.id === 'coaster') {   // up the first hill on the chain, then gravity does it
    const top = A.top || (A.top = Math.max(...T.pts.map(p => p[1])) + 3), y = funOn(T, A.s)[1], want = Math.max(d0[1] > 0.15 && A.s < 60 ? 7 : 10, Math.min(30, Math.sqrt(19.6 * Math.max(0, top - y)) * 1.1));
    A.v += (want - A.v) * Math.min(1, dt * 2.5);
  } else if (A.id === 'slide') A.v = Math.min(8.5, A.v + 1.1 * dt);
  const s0 = A.s; A.s = Math.min(A.end, A.s + A.v * dt);
  const wide = A.id === 'slide' ? 0.9 : A.F.mode === 'lane' ? (A.F.water ? 6 : A.id === 'bus' ? 6 : 0) + (A.F.water || A.id === 'bus' || A.F.rail ? 0 : 3.5) + (A.F.rail ? 1.2 : 0) : 0;
  const st = (fun.in.d ? 1 : 0) - (fun.in.a ? 1 : 0); A.lane += (st - A.lane) * Math.min(1, dt * 2.6);
  A.wide = wide;
  const p = funOn(T, A.s), d = funDir(T, A.s), l = Math.hypot(d[0], d[2]) || 1, rx = d[2] / l, rz = -d[0] / l, F = A.F;
  let x = p[0] + rx * A.lane * wide, z = p[2] + rz * A.lane * wide, y = p[1];
  if (F.water) y += 0.5 + Math.sin(fun.t * 1.6) * 0.08; else if (!F.up && (A.id === 'jeep' || A.id === 'camel' || A.id === 'tonga' || A.id === 'train')) y = Math.max(drawnHeight(x, z), p[1] - 1) + (A.id === 'camel' ? 1.3 : 0.2);
  A.y = y; g.state = 'walking'; g.walkV = 0; g.air = 0; g.px = x; g.pz = z; g.py = y + (A.id === 'coaster' ? 0.75 : A.id === 'slide' ? 0.6 : A.id === 'wheel' ? 0.2 : 1.2);
  if (l > 0.12 || A.id === 'lift') g.heading = A.id === 'lift' || A.id === 'wheel' ? (A.id === 'wheel' ? 0 : Math.atan2(A.P.x - x, A.P.z - z)) : Math.atan2(d[0], d[2]);
  g.pitch = 0; A.dir = d;
  if (F.mode === 'lane') for (const it of A.it) { if (!it.got && A.s >= it.s && s0 < it.s) { if (Math.abs(A.lane - it.l) < 0.62) { it.got = 1; funScore(r, A); say('✨ Got it!'); } else { it.got = 2; say('Missed: lean ' + (it.l < A.lane ? 'left (A)' : 'right (D)')); } } }
  else if (F.mode === 'spot') { const it = A.it.find(q => !q.got && Math.abs(q.s - A.s) < 16); if (it && press) { it.got = 1; funScore(r, A, 120); say('📸 A ' + FUN_WILD_NAME[it.k] + '!'); } else if (it) { say('👀 ' + FUN_WILD_NAME[it.k] + ' on the ' + (it.l > 0 ? 'right' : 'left') + '!'); } }
  else if (F.mode === 'cheer') { const it = A.it.find(q => !q.got && A.s >= q.s - 4 && A.s < q.s + 34); if (it && press) { it.got = 1; funScore(r, A, 120); say('🙌 Wheee!'); } else if (it) say('🙌 NOW! Hands up!'); if (r && d[1] < -0.3) r.shake = Math.max(r.shake || 0, 0.12); }
  if (A.id === 'slide' && A.s > A.end - 14 && r && Math.floor(A.s) !== Math.floor(s0)) spray(r, 8, x, y, z, 6, 3, 0.75, 0.9, 1, 0.3, 7);
  const how = { lane: 'A/D to steer to the gold stars', spot: 'Space to snap each animal you pass', cheer: 'Space to throw your hands up on the drops', '': 'look around and enjoy the view' }[F.mode];
  fun.hint = F.icon + ' ' + (A.msgT > 0 ? A.msg : how) + (A.of ? ' · got ' + A.n + ' of ' + A.of : '') + ' · ' + Math.round(A.s / A.end * 100) + '% · Q to get off';
  // the camera: behind and above, looking along the track ahead
  const C = fun.cam, q = funOn(T, A.s + (A.id === 'coaster' ? 14 : 20));
  if (A.id === 'wheel') { C[0] = x + 4; C[1] = y + 7; C[2] = z - 26; C[3] = x; C[4] = y + 1; C[5] = z + 30; }
  else if (A.id === 'lift') { const ux = (x - A.P.x), uz = (z - A.P.z), k = 1 + 34 / (Math.hypot(ux, uz) || 1); C[0] = A.P.x + ux * k; C[1] = y + 6; C[2] = A.P.z + uz * k; C[3] = A.P.x; C[4] = y; C[5] = A.P.z; }
  else if (A.id === 'balloon') { const ux = (x - A.P.x), uz = (z - A.P.z), k = 1 + 30 / (Math.hypot(ux, uz) || 1); C[0] = A.P.x + ux * k; C[1] = y + 8; C[2] = A.P.z + uz * k; C[3] = A.P.x; C[4] = y - 30; C[5] = A.P.z; }
  else { const b = A.id === 'coaster' ? 8 : A.id === 'slide' ? 7 : F.rail ? 22 : A.id === 'houseboat' ? 22 : A.id === 'ropeway' ? 16 : 12, e = funOn(T, A.id === 'coaster' || F.rail ? A.s - b : A.s), up = A.id === 'coaster' ? 3.4 : F.rail ? 9 : A.id === 'houseboat' ? 9 : 5; const kx = A.id === 'coaster' || F.rail ? e[0] : x - d[0] / l * b, kz = A.id === 'coaster' || F.rail ? e[2] : z - d[2] / l * b;
    C[0] = kx; C[1] = Math.max((A.id === 'coaster' ? Math.max(e[1], y) : y) + up, drawnHeight(kx, kz) + 1.5); C[2] = kz; C[3] = q[0]; C[4] = A.id === 'coaster' ? q[1] + 0.5 : y + 1; C[5] = q[2]; }
  if (A.s >= A.end) funEnd(g, r, true);
}
// on the beat: a ring of lamps closes in; press as it meets the middle
function funBeat(g, r, dt, press, say) {
  const A = fun.on, n = Math.floor((A.t - A.next) / FUN_BEAT), off = A.t - A.next - Math.round((A.t - A.next) / FUN_BEAT) * FUN_BEAT, k = Math.round((A.t - A.next) / FUN_BEAT);
  A.phase = A.t < A.next ? A.t / A.next : ((A.t - A.next) / FUN_BEAT) % 1; A.beatI = k;
  if (press && k >= 0 && k < FUN_BEATS) {
    if (A.hit === k) { /* once a beat */ } else if (Math.abs(off) < 0.32) { A.hit = k; funScore(r, A, 80); if (r && (A.id === 'aarti' || A.id === 'prayer')) r.ev |= EV.SHRINE; say(Math.abs(off) < 0.14 ? '✨ Perfect!' : 'Good!'); if (r) spray(r, 10, g.px, g.py + 1.2, g.pz, 4, 3, 1, 0.75, 0.25, 0.15, 1); } else say(off < 0 ? 'Too early' : 'Too late');
  }
  funStand(g, r, dt); const c = A.id === 'count' ? 'T−' + Math.max(0, FUN_BEATS - 1 - Math.max(0, n)) + ' · ' : '';
  fun.hint = A.F.icon + ' ' + c + (A.msgT > 0 ? A.msg : A.F.say + ': Space as the lamps close in on you') + ' · got ' + A.n + ' of ' + A.of + ' · Q to stop';
  if (A.t > A.next + FUN_BEAT * FUN_BEATS + 0.5) { if (r && A.id === 'count') { spray(r, 40, A.P.x, drawnHeight(A.P.x, A.P.z) + 8, A.P.z, 12, 22, 1, 0.7, 0.2, 0.9, 1); r.shake = 1.2; } funEnd(g, r, true); }
}
// archery: A/D to aim, Space to shoot the balloons
function funAim(g, r, dt, press, say) {
  const A = fun.on; A.h += ((fun.in.d ? 1 : 0) - (fun.in.a ? 1 : 0)) * 1.0 * dt; A.h0 = A.h0 === undefined ? A.h : A.h0; A.h = Math.max(A.h0 - 1.1, Math.min(A.h0 + 1.1, A.h));
  if (!A.bal || A.bal.t > 9) A.bal = { a: A.h0 + (A.rnd() - 0.5) * 1.5, d: 26 + A.rnd() * 20, h: 3 + A.rnd() * 5, w: (A.rnd() - 0.5) * 0.35, c: (A.rnd() * 6) | 0, t: 0, ph: A.rnd() * 6 };
  const b = A.bal; b.t += dt; const ba = b.a + Math.sin(b.t * 0.9 + b.ph) * 0.2; b.x = g.px + Math.sin(ba) * b.d; b.z = g.pz + Math.cos(ba) * b.d; b.y = g.py + b.h + Math.sin(b.t * 1.3) * 0.6;
  A.arrow = A.arrow && A.arrow.t < 0.45 ? (A.arrow.t += dt, A.arrow) : null;
  if (press && !A.arrow) { const e = Math.atan2(Math.sin(ba - A.h), Math.cos(ba - A.h)), hit = Math.abs(e) < 0.085; A.arrow = { t: 0, a: A.h, hit };
    if (hit) { funScore(r, A, 120); say('🎯 Pop!'); if (r) { const c = PASTEL_RIDE[b.c]; spray(r, 18, b.x, b.y, b.z, 6, 2, c[0], c[1], c[2], 0.3, 3); } A.bal = null; } else say(e < 0 ? 'A little more left (A)' : 'A little more right (D)'); }
  g.heading = A.h; funStand(g, r, dt, 1); fun.hint = '🏹 ' + (A.msgT > 0 ? A.msg : 'A/D to aim the golden dots · Space to shoot the balloon') + ' · got ' + A.n + ' of ' + A.of + ' · ⏱ ' + Math.max(0, Math.ceil(FUN_AIM_T - A.t)) + ' s · Q to stop';
  if (A.n >= A.of || A.t > FUN_AIM_T) funEnd(g, r, true);
}
function funStand(g, r, dt, aim) {
  const A = fun.on, C = fun.cam, s = Math.sin(g.heading), c = Math.cos(g.heading); g.state = 'walking'; g.walkV = 0; g.air = 0;
  C[0] = g.px - s * (aim ? 6 : 11); C[1] = g.py + (aim ? 2.6 : 5); C[2] = g.pz - c * (aim ? 6 : 11); C[3] = g.px + s * 20; C[4] = g.py + (aim ? 4 : 1); C[5] = g.pz + c * 20; C[1] = Math.max(C[1], drawnHeight(C[0], C[2]) + 1);
}

// ---- ghosts ----
function funSpookLay(P) {
  const w = P.name; if (fun.spook && fun.spook.P === P) return;
  const rnd = makeRng(7 + w.length * 31), L = [];
  for (let i = 0; i < FUN_GHOSTS; i++) { const o = { got: 0, t: rnd() * 6, boo: 0 }; funGhostSpot(P, o, rnd); L.push(o); }
  fun.spook = { P, L, rnd, boo: 0, hoot: 6 };
}
function funGhostSpot(P, o, rnd) {
  for (let t = 0; t < 40; t++) { const a = rnd() * 6.2832, d = 18 + rnd() * 75, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d; if (waterAt(x, z) && t < 39) continue; o.x = x; o.z = z; break; }
  o.life = 10 + rnd() * 8; o.fade = 0; o.h = rnd() * 6.2832;
}
const funGhostY = o => Math.max(drawnHeight(o.x, o.z), Math.min(drawnHeight(o.x, o.z) + 9, solidAt(o.x, o.z, drawnHeight(o.x, o.z) + 9))) + 1.1;
// they drift, peep, run when you come near, and pop up somewhere else
function funSpook(g, r, dt) {
  let P = null; for (const p of FUN_HAUNT()) if (Math.abs(p.x - g.px) < FUN_SHOW && Math.abs(p.z - g.pz) < FUN_SHOW && Math.hypot(p.x - g.px, p.z - g.pz) < FUN_SHOW) P = p;
  if (!P) { fun.spook = null; return; }
  funSpookLay(P); const K = fun.spook, hunt = fun.on && fun.on.id === 'ghost'; K.boo = Math.max(0, K.boo - dt);
  for (const o of K.L) {
    if (hunt && o.got) continue;
    o.t += dt; o.life -= dt; o.fade = Math.min(1, o.fade + dt * 0.8); if (o.life < 1.2) o.fade = Math.max(0, o.life / 1.2);
    const dx = o.x - g.px, dz = o.z - g.pz, d = Math.hypot(dx, dz) || 1, nearG = d < 24 && Math.abs(g.py - funGhostY(o)) < 30;
    if (nearG && hunt) { o.h = Math.atan2(dx, dz) + Math.sin(o.t * 2) * 0.6; o.x += Math.sin(o.h) * 3.2 * dt; o.z += Math.cos(o.h) * 3.2 * dt; }
    else { o.h += Math.sin(o.t * 0.7) * 0.8 * dt; o.x += Math.sin(o.h) * 1.2 * dt; o.z += Math.cos(o.h) * 1.2 * dt; if (Math.hypot(o.x - P.x, o.z - P.z) > 95) o.h = Math.atan2(P.x - o.x, P.z - o.z); }
    if (nearG && d < 12 && !hunt && K.boo <= 0 && r) { K.boo = 6; o.life = Math.min(o.life, 1.2); award(r, 0, ['👻 BOO! … hee hee!', '👻 Wooooo!', '👻 You cannot catch me!'][(o.t * 10 | 0) % 3]); r.ev |= EV.MISS; r.shake = Math.max(r.shake || 0, 0.25); }
    if (o.life <= 0) funGhostSpot(P, o, K.rnd);
  }
}
function funHunt(g, r, dt) {
  const A = fun.on; funSpook(g, r, dt); const K = fun.spook; if (!K) { fun.on = null; return; }
  let nd = 1e9;
  for (const o of K.L) {
    if (o.got) continue; const d = Math.hypot(o.x - g.px, o.z - g.pz); if (d < nd) { nd = d; A.nx = o.x; A.nz = o.z; }
    if (d < (g.state === 'flying' ? 14 : 5) && Math.abs(g.py - funGhostY(o)) < 16 && o.fade > 0.2) { o.got = 1; funScore(r, A, 200); if (r) { spray(r, 22, o.x, funGhostY(o), o.z, 5, 4, 0.75, 0.9, 1, 0.3, 0.5); r.evText = '👻 Caught! ' + A.n + ' of ' + A.of; } }
  }
  const a = Math.atan2(A.nx - g.px, A.nz - g.pz) - g.heading, side = Math.atan2(Math.sin(a), Math.cos(a));
  fun.hint = '👻 Ghosts ' + A.n + ' of ' + A.of + ' · nearest ' + Math.round(nd) + ' m ' + (Math.abs(side) < 0.5 ? 'ahead' : Math.abs(side) > 2.4 ? 'behind you' : side > 0 ? 'to the right' : 'to the left') + ' · ⏱ ' + Math.ceil(FUN_HUNT_T - A.t) + ' s · Q to stop';
  if (A.n >= A.of || A.t >= FUN_HUNT_T) funEnd(g, r, true);
}

// ---- drawing ----
function funGhostDraw(k, x, y, z, h, t, size, glow) {
  const s = size, fx = Math.sin(h), fz = Math.cos(h), rx = fz, rz = -fx, c = [0.86, 0.93, 1], bob = Math.sin(t * 2) * 0.25; y += bob;
  solidBall(x, y + 1.35 * s, z, 0.62 * s, 0.66 * s, 0.62 * s, c[0], c[1], c[2], 0.2, 0.04 + glow * 0.2);   // head
  putSolid(x, y + 1.25 * s, z, x - fx * 0.25 * s, y + 0.05 * s, z - fz * 0.25 * s, 0.6 * s, 0.85 * s, 2, 1, 0, c[0], c[1], c[2], 0.2, 0.03 + glow * 0.16);   // the sheet
  for (let i = 0; i < 5; i++) { const a = i * 1.2566 + t; solidBall(x + Math.cos(a) * 0.6 * s, y + 0.02 * s + Math.sin(t * 4 + i) * 0.08, z + Math.sin(a) * 0.6 * s, 0.26 * s, 0.28 * s, 0.26 * s, c[0], c[1], c[2], 0.2, 0.03 + glow * 0.16); }   // the wavy hem
  for (const e of [-1, 1]) { solidBall(x + fx * 0.52 * s + rx * 0.2 * e * s, y + 1.45 * s, z + fz * 0.52 * s + rz * 0.2 * e * s, 0.12 * s, 0.17 * s, 0.12 * s, 0.03, 0.03, 0.06, 0.8, 0); putSolid(x + rx * 0.5 * e * s, y + 1.0 * s, z + rz * 0.5 * e * s, x + rx * 0.95 * e * s + fx * 0.35, y + (1.25 + Math.sin(t * 3 + e) * 0.15) * s, z + rz * 0.95 * e * s + fz * 0.35, 0.2 * s, 0.13 * s, 2, 1, 0, c[0], c[1], c[2], 0.2, 0.03 + glow * 0.16); }   // eyes and little arms
  solidBall(x + fx * 0.56 * s, y + 1.16 * s, z + fz * 0.56 * s, 0.1 * s, 0.13 * s, 0.1 * s, 0.1, 0.03, 0.06, 0.4, 0);   // a round mouth
  return k;
}
function writeFun(g, k, time) {
  if (typeof writeKhel === 'function' && fun.on && fun.on.F.engine === 'khel') return writeKhel(g, k, time);
  const A = fun.on, K = fun.spook, night = typeof env !== 'undefined' ? env.night : 0;
  if (K) {
    const hunt = A && A.id === 'ghost', P = K.P, py = drawnHeight(P.x, P.z);
    for (const o of K.L) if (!(hunt && o.got) && o.fade > 0.05) { const near = Math.hypot(o.x - g.px, o.z - g.pz) < 45; k = funGhostDraw(k, o.x, funGhostY(o) - 0.9, o.z, near ? Math.atan2(g.px - o.x, g.pz - o.z) : o.h, time + o.t, (0.5 + 0.8 * o.fade) * 1.25, 0.15 + night * 0.85); if (hunt) { const y = funGhostY(o); beam(k++, o.x, y + 6, o.z, o.x, y + 40, o.z, 0.3, 0.3, 0.5, 0.75, 1); } }
    for (let i = 0; i < 14; i++) {   // bats, flapping round and round
      const a = time * (0.5 + (i % 4) * 0.12) + i * 2.1, R = 22 + (i * 13) % 50, x = P.x + Math.cos(a) * R, z = P.z + Math.sin(a) * R, y = py + 12 + (i * 7) % 18 + Math.sin(time * 1.3 + i) * 3;
      soar(x, y, z, -a, 1.5, 0.35, Math.sin(time * 16 + i) * 0.7, [0.09, 0.07, 0.1]);
    }
    for (let i = 0; i < 12; i++) { const a = i * 0.5236 + time * 0.05, R = 26 + (i % 3) * 18, x = P.x + Math.cos(a) * R, z = P.z + Math.sin(a) * R; sprite(k++, x, drawnHeight(x, z) + 1.8 + Math.sin(time + i) * 0.8, z, 0.14 + night * 0.1, i % 2 ? 0.25 : 0.6, i % 2 ? 1 : 0.3, i % 2 ? 0.5 : 1, 0.5 + night * 1.3); }   // will-o'-the-wisps, green and violet
  }
  k = funPark2(g, k, time);
  if (A && A.F.engine === 'utsav') return writeUtsav(g, k, time);
  if (!A || A.free) return k;
  if (A.F.engine === 'beat') {
    const R = 1.1 + 5 * (1 - A.phase), n = 18; for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + time * 0.3; sprite(k++, g.px + Math.cos(a) * R, g.py + 0.2, g.pz + Math.sin(a) * R, 0.13, 1, 0.55, 0.12, 1.5); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832; sprite(k++, g.px + Math.cos(a) * 1.1, g.py - 0.9, g.pz + Math.sin(a) * 1.1, 0.07, 1, 0.8, 0.35, 1); }
    return k;
  }
  if (A.F.engine === 'aim') {
    for (let i = 2; i <= 9; i++) { const d = i * 3.4; orbAt(k++, g.px + Math.sin(A.h) * d, g.py + 0.6 + i * 0.35, g.pz + Math.cos(A.h) * d, 0.16, 4, [1, 0.75, 0.2], 1.4); }
    const b = A.bal; if (b && b.x !== undefined) { const c = PASTEL_RIDE[b.c]; solidBall(b.x, b.y, b.z, 1.15, 1.4, 1.15, c[0], c[1], c[2], 0.9, 0.15); beam(k++, b.x, b.y - 1.4, b.z, b.x, b.y - 5, b.z, 0.05, 0.05, 0.9, 0.9, 0.9); }
    if (A.arrow) { const d = A.arrow.t / 0.45 * 40, sx = Math.sin(A.arrow.a), sz = Math.cos(A.arrow.a); beam(k++, g.px + sx * d, g.py + 0.8 + d * 0.11, g.pz + sz * d, g.px + sx * (d + 1.6), g.py + 1 + d * 0.11, g.pz + sz * (d + 1.6), 0.09, 0.09, 0.5, 0.3, 0.1); }
    return k;
  }
  // what carries you
  const x = g.px, z = g.pz, y = A.y === undefined ? g.py - 1.2 : A.y, d = A.dir || [0, 0, 1], h = Math.atan2(d[0], d[2]), id = A.id;
  if (id === 'boat') mdlDyn('boat', x, y + 0.1, z, h, 0, Math.sin(time * 1.4) * 0.05); else if (id === 'houseboat') mdlDyn('houseboat', x, y - 0.3, z, h, 0, 0); else if (id === 'speedboat') mdlDyn('speedboat', x, y + 1, z, h, -0.05, 0);
  else if (id === 'jeep' || id === 'bus') { if (id === 'bus') mdlDyn('bus', x, y - 1.2, z, h, 0, 0, [0.85, 0.16, 0.12]); else mdlDyn('jeep', x, y, z, h, Math.asin(Math.max(-1, Math.min(1, -d[1]))) * 0, 0, [0.35, 0.45, 0.25]); }
  else if (id === 'camel') beast('camel', x, y - 1.3, z, h, time * 5, 0.35, 0, [0.72, 0.55, 0.36], 1.2, time, 0);
  else if (id === 'tonga') { mdlDyn('cart', x - d[0] * 0.5, y - 0.1, z - d[2] * 0.5, h, 0, 0); beast('cow', x + d[0] * 4.4, drawnHeight(x + d[0] * 4.4, z + d[2] * 4.4), z + d[2] * 4.4, h, time * 6, 0.4, 0, [0.9, 0.86, 0.78], 1.1, time, 0); }
  else if (A.F.rail) {
    const T = A.T; for (let i = -10; i < 24; i++) { const a = funOn(T, A.s + i * 4), b = funOn(T, A.s + i * 4 + 4), da = funDir(T, A.s + i * 4); for (const sd of [-0.5, 0.5]) beam(k++, a[0] + da[2] * sd, a[1] + 0.15, a[2] - da[0] * sd, b[0] + da[2] * sd, b[1] + 0.15, b[2] - da[0] * sd, 0.12, 0.14, 0.5, 0.5, 0.52); if (A.F.up) beam(k++, a[0], a[1] - 0.6, a[2], b[0], b[1] - 0.6, b[2], 4, 1.1, 0.7, 0.7, 0.7); if (A.F.up && i % 4 === 0) beam(k++, a[0], drawnHeight(a[0], a[2]), a[2], a[0], a[1] - 1, a[2], 1.6, 1.6, 0.62, 0.62, 0.62); }
    for (let c = 0; c < 4; c++) { const L = A.F.up ? 22.8 : 6.2, a = funOn(T, A.s + 3 - c * L), b = funOn(T, A.s + 3 - c * L - L + 0.5); if (A.F.up && c > 1) break; carModel(A.F.up ? 'ecoach' : c ? 'coach' : 'loco', a[0], a[1] + 0.25, a[2], b[0], b[1] + 0.25, b[2], A.F.up ? [0.75, 0.82, 0.95] : null); }
  } else if (id === 'ropeway') {
    const T = A.T, n = 24; for (let i = 0; i < n; i++) { const a = funOn(T, T.len * i / n), b = funOn(T, T.len * (i + 1) / n); beam(k++, a[0], a[1] + 4.6, a[2], b[0], b[1] + 4.6, b[2], 0.14, 0.14, 0.15, 0.15, 0.17); }
    beam(k++, x, y - 0.3, z, x + 0.01, y - 0.1, z + 0.01, 2.8, 2.8, 0.8, 0.15, 0.15); for (const e of [-1, 1]) for (const f of [-1, 1]) beam(k++, x + e * 1.2, y - 0.2, z + f * 1.2, x + e * 1.2, y + 2.6, z + f * 1.2, 0.14, 0.14, 0.85, 0.2, 0.15);
    solidBall(x, y + 2.7, z, 1.8, 0.35, 1.8, 0.85, 0.2, 0.15, 0.5, 0); beam(k++, x, y + 2.8, z, x, y + 4.6, z, 0.2, 0.2, 0.3, 0.3, 0.3);
  } else if (id === 'balloon') {
    for (let i = 0; i < 1; i++) { solidBall(x, y + 13.5, z, 6.2, 7, 6.2, 1, 0.5, 0.12, 0.3, 0.15); solidBall(x, y + 13.5, z, 6.28, 2.2, 6.28, 0.98, 0.95, 0.9, 0.3, 0.1); solidBall(x, y + 10.6, z, 5.1, 1.6, 5.1, 0.1, 0.5, 0.2, 0.3, 0.1); }
    putSolid(x, y - 0.2, z, x, y + 0.75, z, 1.15, 1.3, 4, 1, 0, 0.5, 0.34, 0.18, 0.1, 0); for (const e of [-1, 1]) for (const f of [-1, 1]) beam(k++, x + e * 0.9, y + 0.7, z + f * 0.9, x + e * 2.4, y + 8, z + f * 2.4, 0.06, 0.06, 0.3, 0.25, 0.2); sprite(k++, x, y + 3.4, z, 0.6 + 0.2 * Math.sin(time * 17), 1, 0.6, 0.15, 3);
  } else if (id === 'lift') { beam(k++, x, y - 0.2, z, x + 0.01, y, z + 0.01, 3, 3, 0.8, 0.65, 0.25); for (const e of [-1, 1]) for (const f of [-1, 1]) beam(k++, x + e * 1.3, y, z + f * 1.3, x + e * 1.3, y + 3, z + f * 1.3, 0.14, 0.14, 0.9, 0.75, 0.3); beam(k++, x, y + 3, z, x + 0.01, y + 3.2, z + 0.01, 3, 3, 0.8, 0.65, 0.25); }
  else if (id === 'slide') putSolid(x, y - 0.05, z, x, y + 0.35, z, 0.95, 0.95, 2, 1, 0, 1, 0.85, 0.15, 0.6, 0);   // a yellow tube
  // the stars, or the animals, along the way
  if (A.F.mode === 'lane') for (const it of A.it) if (!it.got && it.s > A.s - 5 && it.s < A.s + 160) { const p = funOn(A.T, it.s), e = funDir(A.T, it.s), l = Math.hypot(e[0], e[2]) || 1, o = it.l * A.wide, gx = p[0] + e[2] / l * o, gz = p[2] - e[0] / l * o; coinAt(k++, gx, Math.max(p[1], id === 'slide' || A.F.water || id === 'bus' ? -1e9 : drawnHeight(gx, gz)) + 1.4, gz, id === 'slide' ? 0.5 : 0.9, time * 2.5); }
  if (A.F.mode === 'spot') for (const it of A.it) if (Math.abs(it.s - A.s) < 180) { const p = funOn(A.T, it.s), e = funDir(A.T, it.s), l = Math.hypot(e[0], e[2]) || 1, gx = p[0] + e[2] / l * it.l * 9, gz = p[2] - e[0] / l * it.l * 9, gy = drawnHeight(gx, gz); beast(it.k, gx, gy, gz, h + 1.4, time, 0.06, -0.1, FUN_WILD_COL[it.k], 1.2, time, 0); if (!it.got) sprite(k++, gx, gy + 4.4 + Math.sin(time * 3) * 0.3, gz, 0.35, 1, 0.8, 0.2, 2.4); }
  return k;
}
// the parks run all day: the train on its track, the giant wheel and the spinning rides turning, you aboard or not
function funPark2(g, k, time) {
  if (g.px > -80000) return k;
  const S = SITES[siteIdx(g.px, g.pz)]; if (!FUN_SITE[S.name] || FUN_SITE[S.name][0] !== 'coaster' || Math.hypot(S.cx - g.px, S.cz - g.pz) > 1600) return k;
  const A = fun.on && fun.on.P.si === S.i ? fun.on : null, T = fun.parkT && fun.parkT.S === S ? fun.parkT.T : (fun.parkT = { S, T: funTrack('coaster', { name: S.name, site: 1, si: S.i }) }).T;
  const at = A && A.id === 'coaster' ? A.s : time * 16;
  for (let c = 0; c < 4; c++) {   // the train
    const s = at - c * 3.1, p = funOn(T, s), d = funDir(T, s), q = PASTEL_RIDE[c % PASTEL_RIDE.length], h = Math.atan2(d[0], d[2]);
    mdlDyn('ccar', p[0], p[1] - 0.45, p[2], h, Math.asin(Math.max(-1, Math.min(1, d[1]))), 0, q);
    if (c || !(A && A.id === 'coaster')) sitter(p[0], p[1] + 0.75, p[2], h, PASTEL_RIDE[(c + 2) % 6], 0);   // hands up!
  }
  for (let i = 0; i + 4 < T.pts.length; i += 4) {   // the track: a steel spine and, close to you, two rails with ties
    const a = T.pts[i], b = T.pts[i + 4], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, rx = (b[2] - a[2]) / l * 0.7, rz = -(b[0] - a[0]) / l * 0.7, near = Math.hypot(a[0] - g.px, a[2] - g.pz) < 110;
    beam(k++, a[0], a[1] - 1.35, a[2], b[0], b[1] - 1.35, b[2], 0.7, 0.6, 0.85, 0.2, 0.2);
    if (near) { for (const e of [-1, 1]) beam(k++, a[0] + rx * e, a[1] - 0.7, a[2] + rz * e, b[0] + rx * e, b[1] - 0.7, b[2] + rz * e, 0.2, 0.2, 0.95, 0.85, 0.25); beam(k++, a[0] - rx, a[1] - 0.95, a[2] - rz, a[0] + rx, a[1] - 0.95, a[2] + rz, 0.18, 0.2, 0.5, 0.5, 0.52); }
  }
  const W = funWheel(S), wa = A && A.id === 'wheel' ? A.s / W.R - Math.PI / 2 : time * 0.22;
  for (let i = 0; i < 16; i++) { const a = wa + i / 16 * 6.2832, b = a + 6.2832 / 16, x = W.x + Math.cos(a) * W.R, y = W.y + Math.sin(a) * W.R, c = PASTEL_RIDE[i % 6], x2 = W.x + Math.cos(b) * W.R, y2 = W.y + Math.sin(b) * W.R;
    beam(k++, W.x, W.y, W.z, x, y, W.z, 0.25, 0.25, 0.9, 0.9, 0.92); beam(k++, x, y, W.z, x2, y2, W.z, 0.35, 0.35, 0.95, 0.35, 0.35); beam(k++, x - 1.2, y - 0.9, W.z, x + 1.2, y - 0.9, W.z, 2.2, 1, c[0], c[1], c[2]); beam(k++, x - 1.3, y + 1.3, W.z, x + 1.3, y + 1.3, W.z, 2.4, 0.2, c[0], c[1], c[2]); beam(k++, x, y - 0.5, W.z, x, y + 1.3, W.z, 0.12, 0.12, 0.3, 0.3, 0.3); }
  for (let n = 0; n < 3; n++) { const cx = S.cx + 20 + n * 50, cz = S.cz + 120, cy = terrainHeight(cx, cz) + 9; for (let a = 0; a < 8; a++) { const t = time * (1 + n * 0.2) + a * 0.785, c = PASTEL_RIDE[(a + n) % 6], x = cx + Math.cos(t) * 9, z = cz + Math.sin(t) * 9, y = cy - 1.2 + Math.sin(t * 2) * 1.2; beam(k++, cx, cy + 3, cz, x, y + 1, z, 0.12, 0.12, 0.8, 0.8, 0.8); beam(k++, x - 0.7, y, z, x + 0.7, y, z, 1.4, 1.2, c[0], c[1], c[2]); } }   // swing chairs
  return k;
}
