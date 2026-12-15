// ---- endless run: a course of rings streamed ahead of the pilot, pickups, obstacles, score ----
// DOM-free (runs in node for tests). All pools are preallocated; nothing is allocated per frame.
//
// Height is fuel: gliding burns it, blue wind rings give it back. Marigold rings build a combo,
// power-ups give a boost, a coin magnet, a shield or double coins, prayer-flag gates are checkpoints, and lines of coins
// lead from ring to ring. At cruise speed the course is laid wider and everything on it grows to match (courseK). Eagles circle across the
// line (a hit costs height and the combo), power cables span the valleys (a hit is a crash).

const RING_N = 8;               // rings alive ahead of the pilot (~2 km)
const RING = { MARIGOLD: 0, WIND: 1, ORB: 2, GATE: 3 };
const RING_R = [23, 25, 24, 32]; // capture radius per type (courseSize grows it at speed)
const POW = { BOOST: 0, MAGNET: 1, SHIELD: 2, DOUBLE: 3 };
const POW_NAME = ['⚡ Boost!', '🧲 Coin magnet · 15 s', '🛡 Shield · takes one hit', '✖2 Double coins · 20 s'];
const AC_N = 40, AC_R = 11;     // coins in the air, and how close you pick one up
const EAGLE_N = 20, WIRE_N = 6;
const BURST_N = 8, DEB_N = 48, STREAK_N = 28; // effects pools

const run = {
  on: false, score: 0, combo: 0, bestCombo: 0, coins: 0, dist: 0, rings: 0, t: 0,
  land: { on: false, x: 0, y: 0, z: 0, h: 0, veh: 0 },   // the last place you stood, or your vehicle did (landMark)
  cp: { x: 0, y: 0, z: 0, h: 0 },               // last checkpoint
  hitT: 0, rng: null, seed: 1,
  // course: ring slots (ring buffer in path order)
  rx: new Float64Array(RING_N), ry: new Float64Array(RING_N), rz: new Float64Array(RING_N),
  ryaw: new Float64Array(RING_N), rtype: new Uint8Array(RING_N), ralive: new Uint8Array(RING_N),
  rserial: new Int32Array(RING_N), head: 0, serial: 0, rpow: new Uint8Array(RING_N), layK: 0, offT: 0,
  // coins in the air, and the power-ups you carry
  cx: new Float64Array(AC_N), cy: new Float64Array(AC_N), cz: new Float64Array(AC_N), calive: new Uint8Array(AC_N), cNext: 0, coinGot: 0, coinRow: 0, coinRowT: 0,
  magT: 0, shield: 0, dblT: 0, lx: 0, ly: 0, lz: 0, help: 1,
  last: { x: 0, y: 0, z: 0, h: 0 },             // where the course generator is
  // eagles circle a point on the course
  ex: new Float64Array(EAGLE_N), ey: new Float64Array(EAGLE_N), ez: new Float64Array(EAGLE_N),
  ecx: new Float64Array(EAGLE_N), ecz: new Float64Array(EAGLE_N), ephase: new Float64Array(EAGLE_N),
  erad: new Float64Array(EAGLE_N), espd: new Float64Array(EAGLE_N), ealive: new Uint8Array(EAGLE_N), eNext: 0,
  // cables: two pylons and a sagging span across the course
  wax: new Float64Array(WIRE_N), waz: new Float64Array(WIRE_N), wbx: new Float64Array(WIRE_N), wbz: new Float64Array(WIRE_N),
  wy: new Float64Array(WIRE_N), wlo: new Float64Array(WIRE_N), wbase: new Float64Array(WIRE_N * 2), walive: new Uint8Array(WIRE_N), wNext: 0,
  // effects: expanding ring bursts, debris/sparks, speed streaks; shake + FOV kick + flash for the camera/UI
  bx: new Float64Array(BURST_N), by: new Float64Array(BURST_N), bz: new Float64Array(BURST_N), byaw: new Float64Array(BURST_N),
  btype: new Uint8Array(BURST_N), bt: new Float64Array(BURST_N), bNext: 0,
  px: new Float64Array(DEB_N), py: new Float64Array(DEB_N), pz: new Float64Array(DEB_N),
  pvx: new Float64Array(DEB_N), pvy: new Float64Array(DEB_N), pvz: new Float64Array(DEB_N),
  plife: new Float64Array(DEB_N), psize: new Float64Array(DEB_N), pgrav: new Float64Array(DEB_N), pcol: new Float64Array(DEB_N * 3), pNext: 0,
  sx: new Float64Array(STREAK_N), sy: new Float64Array(STREAK_N), sz: new Float64Array(STREAK_N),
  shake: 0, kick: 0, flash: 0, flashR: 1, flashG: 1, flashB: 1,
  // crash: with crashDelay > 0 the wreck lies there for a moment before the respawn (the game sets it; tests keep 0)
  crashDelay: 0, dead: 0, wx: 0, wy0: 0, wz: 0, why: '',
  // events for the UI/audio this step (bit flags + values), cleared every step
  ev: 0, evScore: 0, evText: '', onLine: false,
  // on foot: nearest place within reach, places honoured on foot this run, interact request from the game
  near: -1, seenA: new Uint8Array(4096), footA: new Uint8Array(4096),   // one slot per place (tested to fit them all)
  interact: false, grounded: false,
};
// wing designs unlocked with coins (or a place): main colour, tip colour, design (0 classic, 1 prayer flags, 2 two-tone)
const WINGS = [
  { name: 'Billing Orange', col: [1.0, 0.36, 0.04], tip: [0.30, 0.32, 0.36], design: 0, coins: 0 },
  { name: 'Marigold', col: [1.0, 0.62, 0.05], tip: [0.85, 0.15, 0.05], design: 2, coins: 60 },
  { name: 'Glacier Blue', col: [0.10, 0.45, 0.85], tip: [0.95, 0.96, 1.0], design: 2, coins: 200 },
  { name: 'Prayer Flags', col: [0.2, 0.4, 0.85], tip: [0.95, 0.8, 0.15], design: 1, coins: 450 },
  { name: 'Kailash Night', col: [0.05, 0.07, 0.18], tip: [1.0, 0.75, 0.2], design: 2, coins: 0, place: 'Mount Kailash' },
  { name: 'Mor Pankh', col: [0.05, 0.35, 0.55], tip: [0.1, 0.55, 0.3], design: 3, coins: 0, ach: 'safari4', why: 'Photograph 4 animals' },
  { name: 'Kamal', col: [0.98, 0.55, 0.7], tip: [1.0, 0.95, 0.95], design: 4, coins: 0, ach: 'fest2', why: 'Celebrate 2 festivals' },
  { name: 'Madhubani', col: [0.85, 0.12, 0.14], tip: [0.98, 0.78, 0.1], design: 3, coins: 0, ach: 'craft5', why: 'See 5 crafts (Gyaan)' },
  { name: 'Pattachitra', col: [0.95, 0.72, 0.2], tip: [0.55, 0.05, 0.06], design: 4, coins: 0, ach: 'craft12', why: 'See 12 crafts (Gyaan)' },
];
function wingUnlocked(i, totalCoins, places, ach) { const w = WINGS[i]; if (w.ach) return !!(ach && ach[w.ach]); return w.place ? !!(places && places[w.place]) : totalCoins >= w.coins; }
const EV = { RING: 1, MISS: 2, ORB: 4, WIND: 8, GATE: 16, EAGLE: 32, CRASH: 64, REGION: 128, PLACE: 256, LAND: 512, SHRINE: 1024, LAUNCH: 2048 };

const WORLD = { xMin: -4600, xMax: 4600, zMin: 300, zMax: 9200, cx: 0, cz: 4600 };

function runStart(g, r, seed) {
  r.seed = seed || 1;
  r.rng = makeRng(r.seed);
  gliderReset(g);
  g.arcade = true; g.state = 'flying'; g.inflation = 1; g.message = '';
  g.px = LAUNCH.x; g.pz = LAUNCH.z + 90; g.heading = 0;
  g.py = Math.max(terrainHeight(g.px, g.pz) + 230, LAUNCH.h + 40);   // just off the launch, well clear of the spur below
  g.airspeed = 24; r.land.on = false;
  questReset(); lifeReset(); kashiReset(); siteReset(); bharatReset(); if (typeof lrnReset === 'function') lrnReset(); if (typeof playReset === 'function') playReset(); if (typeof yearReset === 'function') yearReset(); if (typeof coastReset === 'function') coastReset(); yj.on = false; ride.on = false; r.hubBoard = 0; r.on = true; r.dir = 1; r.kora = 0; r.koraDone = false; r.region = -1; r.place = -1; r.seenA.fill(0); r.footA.fill(0); r.near = -1; r.grounded = false; r.interact = false; r.score = 0; r.combo = 0; r.bestCombo = 0; r.coins = 0; r.coinsB = 0; r.dist = 0; r.rings = 0; r.t = 0; r.hitT = 0;
  r.magT = r.dblT = r.shield = r.coinRow = r.coinGot = 0; if (typeof fxReset === 'function') fxReset();
  setCheckpoint(r, g.px, g.py, g.pz, g.heading);
  buildCourse(g, r);
}

function setCheckpoint(r, x, y, z, h) { r.cp.x = x; r.cp.y = y; r.cp.z = z; r.cp.h = h; }

function buildCourse(g, r) {
  r.ralive.fill(0); r.ealive.fill(0); r.walive.fill(0); r.calive.fill(0); r.layK = courseK(g); r.offT = 0; r.lx = g.px; r.ly = g.py; r.lz = g.pz;
  r.last.x = g.px; r.last.z = g.pz; r.last.y = g.py; r.last.h = g.heading;
  r.head = 0; r.serial = 0;
  for (let i = 0; i < RING_N; i++) spawnRing(r, i, g);
}

// how much of the full cruise you are carrying (0..1), and how big and how far apart that makes the course
const courseK = g => Math.max(0, Math.min(1, (g.cruiseV || 0) / CRUISE_MAX));
const courseSize = g => 1 + 2 * courseK(g);
// the speed has changed a lot: keep the next ring, lay the rest again at the new spacing
function relayCourse(g, r) {
  const n = nextRing(r, g); if (n < 0) { buildCourse(g, r); return; }
  r.layK = courseK(g); r.last.x = r.rx[n]; r.last.y = r.ry[n]; r.last.z = r.rz[n]; r.last.h = r.ryaw[n]; r.serial = r.rserial[n] + 1;
  r.ealive.fill(0); r.walive.fill(0); r.calive.fill(0);
  for (let i = 0; i < RING_N; i++) if (i !== n) spawnRing(r, i, g);
}

// place ring slot i one step further along the course
function spawnRing(r, i, g) {
  const L = r.last, rnd = r.rng, K = r.layK;
  // wander: try a few headings and prefer the one over the lowest ground (flyable lines down valleys)
  let h = L.h, bestG = 1e9;
  for (let k = 0; k < 3; k++) {
    const hk = L.h + (rnd() - 0.5) * (0.8 - 0.4 * K);
    const gk = terrainHeight(L.x + Math.sin(hk) * 300, L.z + Math.cos(hk) * 300) + rnd() * 40;
    if (gk < bestG) { bestG = gk; h = hk; }
  }
  // follow the route: north up the corridor, turn back at its end (and at the southern plains)
  if (L.x < -80000) { const S = SITES[siteIdx(L.x, L.z)]; if (L.z > S.cz + 5000) r.dir = -1; else if (L.z < S.cz - 5000) r.dir = 1; }
  else if (L.x < -25000) { if (L.z > 8500) r.dir = -1; else if (L.z < -5500) r.dir = 1; }   // Kashi: up and down the ghats
  else if (L.z > (L.x > 20000 ? EROUTE_END : ROUTE_END) - 1500) r.dir = -1; else if (L.z < (L.x > 20000 ? 1500 : 2500)) r.dir = 1;
  let az = L.z + r.dir * 1600, ax = routeCX(L.x, az);
  // on the way somewhere: the rings lead there
  const T = typeof navTarget === 'function' ? navTarget() : null;
  if (T && T.w === worldOf(L.x, L.z) && Math.hypot(T.go[0] - L.x, T.go[1] - L.z) > 600) { ax = T.go[0]; az = T.go[1]; }
  const off = Math.abs(L.x - routeCX(L.x, L.z));
  {
    let err = Math.atan2(ax - L.x, az - L.z) - h;
    while (err > Math.PI) err -= 2 * Math.PI; while (err < -Math.PI) err += 2 * Math.PI;
    const lim = off > 1200 ? 0.8 : 0.35;
    h += Math.max(-lim, Math.min(lim, err));
  }
  const step = (200 + rnd() * 140) * (1 + 2.8 * K), flat = 1 + 5 * K;   // faster: further apart and flatter, the same few seconds between rings
  let x = L.x + Math.sin(h) * step, z = L.z + Math.cos(h) * step;
  // parikrama: on the eastern route the course makes one full circle around Kailash before going on
  const KR = 2700;
  if (!r.kora && !r.koraDone && L.x > 20000 && r.dir > 0 && L.z > KAILASH.z - 4500 && L.z < KAILASH.z) {
    r.kora = 1; r.koraA = Math.atan2(L.x - KAILASH.x, L.z - KAILASH.z); r.koraLeft = Math.PI * 2;
  }
  if (r.kora) {
    const da = step / KR;
    r.koraA -= da; r.koraLeft -= da;
    x = KAILASH.x + Math.sin(r.koraA) * KR; z = KAILASH.z + Math.cos(r.koraA) * KR;
    h = Math.atan2(x - L.x, z - L.z);
    if (r.koraLeft <= 0) { r.kora = 0; r.koraDone = true; h = 0; }
  }
  // glide down the line at about 1:12; refill with a wind ring when the line gets low
  let ground = -1e9; for (let s = 1; s <= 6; s++) { const f = s / 4; if (f > 1 && K < 0.1) break; ground = Math.max(ground, terrainHeight(L.x + (x - L.x) * f, L.z + (z - L.z) * f)); }
  let y = L.y - step / (12 * flat) + (rnd() - 0.5) * 14;
  // never above what the pilot can still reach from where they are now
  // rings close to the pilot must be reachable from where they are now; further ones follow the planned line
  const dPil = Math.hypot(x - g.px, z - g.pz);
  const reach = g.py - dPil / (13 * flat) - 4;
  if (dPil < 700 && y > reach) y = reach;
  const n = r.serial++;
  let type = RING.MARIGOLD;
  if (n % 10 === 9) type = RING.GATE;
  else if (n % 5 === 2) { type = RING.ORB; r.rpow[i] = (n / 5 | 0) % 4; }
  const low = 70 + 50 * K;
  if (y < ground + 220) { if (type === RING.MARIGOLD && (K < 0.1 || n % 3 === 0)) type = RING.WIND; y = Math.max(y, ground + low); }
  if (y > ground + 900) y = ground + 900;
  if (y < L.y - step / (5.5 * flat)) y = L.y - step / (5.5 * flat);      // never steeper than a dive can follow
  if (y < ground + 60) y = ground + 60;
  // a line of coins from the last ring to this one on every other leg, bowed a little so it reads as a path
  if (n % 2 === 0 && n > 0) for (let j = 0; j < 5; j++) {
    const c = r.cNext, f = 0.22 + j * 0.14, bow = Math.sin(f * Math.PI) * 5, X = L.x + (x - L.x) * f, Z = L.z + (z - L.z) * f; r.cNext = (c + 1) % AC_N;
    r.cx[c] = X; r.cz[c] = Z; r.cy[c] = Math.max(L.y + (y - L.y) * f + bow, terrainHeight(X, Z) + 40); r.calive[c] = 1;
  }
  r.rx[i] = x; r.ry[i] = y; r.rz[i] = z; r.ryaw[i] = h; r.rtype[i] = type; r.ralive[i] = 1; r.rserial[i] = n;
  // after a wind ring the line can climb again (the ring gives an updraft)
  L.x = x; L.z = z; L.h = h; L.y = type === RING.WIND ? y + 150 : y;
  // obstacles on some legs: eagles circling the middle of the leg, cables across it
  const mx = x - Math.sin(h) * step * 0.5, mz = z - Math.cos(h) * step * 0.5, my = y + step / 14;
  const sacred = (x > 20000 && Math.hypot(x - KAILASH.x, z - KAILASH.z) < 9000) || x < -25000;   // no cables or eagles at Kailash, Kashi or the Jyotirlinga sites  // no obstacles near the holy mountain
  if (!sacred && K < 0.45 && n > 2 && n % 3 === 1) spawnEagles(r, mx, my, mz, n > 20 ? 4 : 3);
  if (!sacred && K < 0.12 && n > 5 && n % 4 === 3) spawnWire(r, mx, my, mz, h, n > 12 && n % 8 === 7);
}

function spawnEagles(r, x, y, z, k) {
  const rnd = r.rng;
  for (let j = 0; j < k; j++) {
    const e = r.eNext; r.eNext = (r.eNext + 1) % EAGLE_N;
    r.ecx[e] = x + (rnd() - 0.5) * 30; r.ecz[e] = z + (rnd() - 0.5) * 30; r.ey[e] = y + (rnd() - 0.5) * 16;
    r.erad[e] = 18 + rnd() * 22; r.ephase[e] = j * 2.09 + rnd(); r.espd[e] = (rnd() > 0.5 ? 1 : -1) * (0.45 + rnd() * 0.25);
    r.ealive[e] = 1;
    r.ex[e] = r.ecx[e] + Math.cos(r.ephase[e]) * r.erad[e]; r.ez[e] = r.ecz[e] + Math.sin(r.ephase[e]) * r.erad[e];
  }
}

function spawnWire(r, x, y, z, h, pair) {
  const w = r.wNext; r.wNext = (r.wNext + 1) % WIRE_N;
  const px = Math.cos(h), pz = -Math.sin(h), half = 75; // perpendicular to the course
  r.wax[w] = x - px * half; r.waz[w] = z - pz * half; r.wbx[w] = x + px * half; r.wbz[w] = z + pz * half;
  r.wy[w] = y + 32;   // cable sags 32 m above the racing line: follow the rings and you pass under it
  r.wlo[w] = pair ? y - 34 : 0; // later legs: a second, lower cable — thread the gap between them
  r.wbase[w * 2] = drawnHeight(r.wax[w], r.waz[w]); r.wbase[w * 2 + 1] = drawnHeight(r.wbx[w], r.wbz[w]);
  r.walive[w] = 1;
}

// cable height at parameter t (0..1) along the span: catenary-ish sag between pylon tops
function wireY(r, w, t) { return r.wy[w] + 8 - Math.sin(t * Math.PI) * 8; }

function award(r, pts, text) { r.score += pts; r.evScore += pts; r.evText = text; }


function flashFx(r, k, cr, cg, cb) { if (k >= r.flash) { r.flash = k; r.flashR = cr; r.flashG = cg; r.flashB = cb; } }
function burst(r, x, y, z, yaw, type) {
  const b = r.bNext; r.bNext = (b + 1) % BURST_N;
  r.bx[b] = x; r.by[b] = y; r.bz[b] = z; r.byaw[b] = yaw; r.btype[b] = type; r.bt[b] = 0.0001;
}
// n particles from (x,y,z): speed spd, upward bias up, colour, size, gravity
function spray(r, n, x, y, z, spd, up, cr, cg, cb, size, grav) {
  const rnd = r.rng;
  for (let j = 0; j < n; j++) {
    const p = r.pNext; r.pNext = (p + 1) % DEB_N;
    const a = rnd() * 6.283, e = rnd() * 2 - 1, s = spd * (0.4 + rnd() * 0.6), c = Math.sqrt(1 - e * e);
    r.px[p] = x; r.py[p] = y; r.pz[p] = z;
    r.pvx[p] = Math.cos(a) * c * s; r.pvy[p] = e * s * 0.6 + up * (0.5 + rnd()); r.pvz[p] = Math.sin(a) * c * s;
    r.plife[p] = 0.9 + rnd() * 0.9; r.psize[p] = size * (0.5 + rnd()); r.pgrav[p] = grav;
    const v = 0.8 + rnd() * 0.4; r.pcol[p * 3] = cr * v; r.pcol[p * 3 + 1] = cg * v; r.pcol[p * 3 + 2] = cb * v;
  }
}
function fxStep(g, r, dt) {
  r.shake *= Math.exp(-dt * 4); r.kick *= Math.exp(-dt * 3); r.flash = Math.max(0, r.flash - dt * 2.2);
  for (let b = 0; b < BURST_N; b++) if (r.bt[b] > 0) { r.bt[b] += dt * 1.8; if (r.bt[b] >= 1) r.bt[b] = 0; }
  for (let p = 0; p < DEB_N; p++) {
    if (r.plife[p] <= 0) continue;
    r.plife[p] -= dt;
    const d = Math.exp(-dt * 1.2);
    r.pvx[p] *= d; r.pvz[p] *= d; r.pvy[p] = r.pvy[p] * d - r.pgrav[p] * dt;
    r.px[p] += r.pvx[p] * dt; r.py[p] += r.pvy[p] * dt; r.pz[p] += r.pvz[p] * dt;
    const gy = drawnHeight(r.px[p], r.pz[p]);
    if (r.py[p] < gy) { r.py[p] = gy; r.pvy[p] *= -0.3; r.pvx[p] *= 0.5; r.pvz[p] *= 0.5; }
  }
  // speed streaks: air rushing past, recycled ahead of the pilot
  const sp = g.airspeed, fx = Math.sin(g.heading), fz = Math.cos(g.heading), rnd = r.rng;
  for (let s = 0; s < STREAK_N; s++) {
    const dx = r.sx[s] - g.px, dz = r.sz[s] - g.pz, ahead = dx * fx + dz * fz;
    if (ahead < -8 || ahead > 200 || Math.abs(dx * fz - dz * fx) > 40) {
      // never through the pilot: keep a clear 8 m tube round the flight line so no streak smears across the wing or pack
      const f = 40 + rnd() * 150, l0 = (rnd() - 0.5) * 60, l = l0 + Math.sign(l0 || 1) * 8, y0 = (rnd() - 0.5) * 30;
      r.sx[s] = g.px + fx * f + fz * l; r.sz[s] = g.pz + fz * f - fx * l; r.sy[s] = g.py + 2 + y0;
    }
  }
}

// the shield takes one hit: an eagle, or a cable (which snaps)
function shieldHit(g, r, what, w) {
  if (r.easy && !r.shield) { r.hitT = 1.5; if (w !== undefined) r.walive[w] = 0; award(r, 0, '🧸 Bounced off ' + what + ' · easy mode'); r.shake = 0.5; return true; }
  if (!r.shield) return false;
  r.shield = 0; r.hitT = 1.5; if (w !== undefined) r.walive[w] = 0;
  award(r, 0, '🛡 The shield took ' + what); r.ev |= EV.ORB; r.shake = 0.8; flashFx(r, 0.4, 0.4, 0.8, 1); spray(r, 14, g.px, g.py + 2, g.pz, 14, 2, 0.4, 0.8, 1, 0.3, 1); return true;
}
// flying help (Settings): near the line to a ring, a power-up or a coin, the wing leans gently toward it and rises or sinks to its
// height. It never works against your own steering, only starts once you are pointing roughly the right way, and stays out of
// landings. g.asTurn is a share of full bank (+ is left, as A), g.asLift metres a second; gliderStep uses both
function courseAssist(g, r) {
  g.asTurn = g.asLift = 0;
  if (!r.help || !g.arcade || g.state !== 'flying' || (typeof wtBusy === 'function' && wtBusy(g)) || g.noCruiseRace) return;
  const agl = g.py - terrainHeight(g.px, g.pz); if (agl < 45 || (g.dive > 0.5 && agl < 110)) return;
  const n = nextRing(r, g); if (n < 0) return;
  const v = Math.max(25, g.airspeed), size = courseSize(g); let x = r.rx[n], y = r.ry[n], z = r.rz[n], d = Math.hypot(x - g.px, z - g.pz);
  if (d / v > 3 || d < 1) return;
  let e = Math.atan2(x - g.px, z - g.pz) - g.heading; e = Math.atan2(Math.sin(e), Math.cos(e));
  const near = (1 - smoothstep(0.12, 0.34, Math.abs(e))) * (1 - smoothstep(1.8, 3, d / v)) * r.help; if (near <= 0) return;
  // steer to pass well inside, not through the exact middle: once the line is good the help lets go
  const off = Math.sin(e) * d, R = RING_R[r.rtype[n]] * size * 0.45, want = Math.sign(off) * Math.max(0, Math.abs(off) - R) / d / Math.max(0.6, d / v * 0.45);
  const turn = -Math.max(-0.3, Math.min(0.3, want / (ARC_TURN - 0.25 * courseK(g)))) * near, you = Math.sign(Math.round(g.roll * 6));
  g.asTurn = you && you !== Math.sign(turn) ? turn * 0.35 : turn;
  const t = Math.max(0.7, d / v), dy = y - g.py, over = Math.sign(dy) * Math.max(0, Math.abs(dy) - R) / t, m = 8 + 30 * courseK(g);
  const L = Math.max(-m, Math.min(m, over + (Math.abs(dy) < R ? 0 : 3 * Math.sign(dy)))) * near;
  g.asLift = (L > 0 && g.dive > 0.3) || (L < 0 && g.climbing) ? 0 : L;
}

// one step of the run. Call after gliderStep. Returns event bit flags (r.ev).
function runStep(g, r, dt) {
  r.ev = 0; r.evScore = 0;
  if (!r.on) return 0;
  fxStep(g, r, dt);
  if (r.dead > 0) { // the wreck lies still, then the pilot is back on land, or at the checkpoint
    r.dead -= dt; g.px = r.wx; g.py = r.wy0; g.pz = r.wz; g.state = 'wreck';
    g.roll += (1.25 - g.roll) * Math.min(1, dt * 3); g.pitch += (-0.5 - g.pitch) * Math.min(1, dt * 3);
    if (r.dead <= 0) { respawn(g, r); flashFx(r, 1, 1, 1, 1); }
    return r.ev;
  }
  r.t += dt;
  if (typeof sacredKeep === 'function') sacredKeep(g, r, dt);   // nobody stands on a temple's roof (aadar.js)
  if (typeof raazStep === 'function') raazStep(g, r, dt);   // the missions (raaz.js): whoever you are to talk to takes the E first
  if (typeof mandirStep === 'function' && mandirStep(g, r, dt)) return r.ev;   // inside a temple (mandir.js): nothing else runs; at its door E goes in
  if (typeof funStep === 'function' && funStep(g, r, dt)) return r.ev;   // on a ride or in a game at a place (fun.js)
  kashiStep(g, r, dt);
  siteStep(g, r, dt);
  bharatStep(g, r, dt);
  if (typeof learnStep === 'function') learnStep(g, r, dt);   // the Gyaan games (learn.js)
  if (typeof playStep === 'function') playStep(g, r, dt);   // the treasure hunt (play.js)
  if (typeof yearStep === 'function') yearStep(g, r, dt);   // migrations and festivals (seasons.js)
  yatraStep(g, r, dt);
  if (typeof fxStepTrails === 'function') fxStepTrails(g, dt);
  if (rideStep(g, r, dt)) return r.ev;
  landMark(g, r);
  navStep(g, r, dt);
  climbStep(g, r);
  if (g.bumped) { if (r.hitT <= 0) { r.hitT = 1; r.shake = Math.min(1.5, 0.4 + g.bumped * 0.03); r.ev |= EV.EAGLE; award(r, 0, typeof sacredZone === 'function' && sacredZone(g.px, g.pz) ? '🧱 Bumped a wall · steer away and land on open ground' : '🧱 Bumped a wall · steer away, or come down on the roof'); spray(r, 8, g.px, g.py, g.pz, 4, 2, 0.6, 0.55, 0.48, 0.3, 6); } g.bumped = 0; }
  scanStep(g, r, dt, scanPress); scanPress = false;
  if (typeof mpStep === 'function') mpStep(g, dt);
  lifeStep(g, r, dt);
  if (g.state === 'vehicle') {
    if (g.vehCrash) { crash(g, r, g.vehCrash); return r.ev; }
    if (g.veh === VEH.ROCKET) {
      if (g.moonLand) { g.moonLand = 0; award(r, 10000, '🇮🇳 Touchdown on the Moon!'); r.coins += 100; r.ev |= EV.PLACE; flashFx(r, 0.4, 1, 1, 1); }
      if (g.moonCrash) { award(r, 0, '💥 Hard landing at ' + g.moonCrash + ' km/h · back to 3 km, try again'); g.moonCrash = 0; }
      if (g.rkSpace) { g.rkSpace = 0; award(r, 5000, 'Welcome to space!'); r.coins += 50; r.ev |= EV.PLACE; flashFx(r, 0.4, 0.6, 0.8, 1); }
      if (g.rkHome) {   // back through the atmosphere: your own wing opens over the launch site
        const S = SITES[g.rkSite]; g.rkHome = 0; g.state = 'flying'; g.veh = 0; g.rk = 0; g.arcade = true;
        g.px = S.cx - 600; g.pz = S.cz - 600; g.py = drawnHeight(g.px, g.pz) + 1800; g.heading = Math.PI / 4;
        g.airspeed = 30; g.vy = 0; g.pitch = 0; g.roll = 0; g.dive = 0; g.boost = 0; g.cruiseV = 0; g.updraft = 0;
        r.grounded = true; award(r, 3000, 'Home from space · under the canopy over ' + S.name); r.ev |= EV.LAUNCH;
        if (typeof game !== 'undefined' && game.snapCamera) game.snapCamera();
        return r.ev;
      }
    }
    if (g.veh === VEH.RAFT) {
      if (g.rockHit && r.hitT <= 0) { r.hitT = 1; r.shake = 1.2; award(r, -50, 'Hit a boulder!'); r.ev |= EV.EAGLE; spray(r, 12, g.px, g.py - 0.5, g.pz, 5, 3, 0.9, 0.95, 1, 0.3, 6); g.cleanD = 0; }
      if (g.cleanD > 500) { g.cleanD = 0; award(r, 300, 'Clean line · 500 m'); r.ev |= EV.RING; }
      if (Math.random() < Math.min(1, riverDrop(g.pz) * 30) * 0.3) spray(r, 1, g.px + (Math.random() - 0.5) * 3, g.py - 0.6, g.pz - 2, 3, 2.5, 0.92, 0.96, 1, 0.25, 7);  // spray in the rapids
    }
    if (g.veh === VEH.SKATE && g.spinDone > 0) {
      const t = g.spinDone, name = t >= 3 ? 'Triple' : t >= 2 ? 'Double' : t >= 1.5 ? 'Axel' : 'Single';
      award(r, Math.round(t * 400), name + ' spin · ' + t + ' turns'); r.ev |= EV.RING; g.spinDone = 0;
      spray(r, 10, g.px, g.py - 1.1, g.pz, 4, 1, 0.9, 0.95, 1, 0.2, 4);   // ice shavings
    }
    if (g.airDone > 0) { award(r, Math.round(g.airDone * 150), 'Big air · ' + g.airDone.toFixed(1) + ' s'); r.ev |= EV.RING; g.airDone = 0; }
    r.dist += Math.abs(g.vspd) * dt; r.score += Math.abs(g.vspd) * dt * 0.05;
    // the helicopter discovers places like the glider does
    const pl = placeNear(g.px, g.pz, 1500);
    if (pl !== r.place) { r.place = pl; if (pl >= 0 && !(r.seenA[pl])) { r.seenA[pl] = 1; award(r, 1000, PLACES[pl].name); r.ev |= EV.PLACE; } }
    questStep(g, r, dt); footStep(g, r); return r.ev;
  }
  if (g.state === 'walking' || g.state === 'inflating') { questStep(g, r, dt); footStep(g, r); return r.ev; }
  if (r.grounded) { // just took off again: a fresh course from here, and this is the new checkpoint
    r.grounded = false; g.updraft = 14; g.energy = 1;
    setCheckpoint(r, g.px, g.py + 60, g.pz, g.heading); buildCourse(g, r);
    r.ev |= EV.LAUNCH; r.evText = 'Airborne!';
  }
  if (r.hitT > 0) r.hitT -= dt;
  const sp = Math.hypot(g.vx, g.vz);
  r.dist += sp * dt;
  r.score += sp * dt * 0.1;          // 1 point per 10 m flown
  const fx = Math.sin(g.heading), fz = Math.cos(g.heading);

  // keep the course with the pilot: lay it again when the speed changes a lot, or when you have flown off somewhere else
  if (Math.abs(courseK(g) - r.layK) > 0.2) relayCourse(g, r);
  {
    const n = nextRing(r, g), ex = n < 0 ? 0 : r.rx[n] - g.px, ez = n < 0 ? 0 : r.rz[n] - g.pz, ed = Math.hypot(ex, ez);
    if (n < 0) r.offT += dt * 3;
    r.offT = n < 0 || ex * fx + ez * fz < 0.4 * ed || ed > 1100 * (1 + 2.8 * r.layK) ? r.offT + dt : 0;
    if (r.offT > 4) { r.combo = 0; buildCourse(g, r); }
  }
  courseAssist(g, r);
  r.magT = Math.max(0, r.magT - dt); r.dblT = Math.max(0, r.dblT - dt);
  const size = courseSize(g), pull = 1 - Math.exp(-dt * 7);
  // the line flown this step (a fast pass never skips a ring); after a jump, only where you are
  let sx = r.lx, sy = r.ly, sz = r.lz; if (Math.hypot(g.px - sx, g.py - sy, g.pz - sz) > 60) { sx = g.px; sy = g.py; sz = g.pz; }
  r.lx = g.px; r.ly = g.py; r.lz = g.pz;
  const vX = g.px - sx, vY = g.py - sy, vZ = g.pz - sz, vv = vX * vX + vY * vY + vZ * vZ;
  const gap = (x, y, z) => { const t = vv > 0 ? Math.max(0, Math.min(1, ((x - sx) * vX + (y - sy) * vY + (z - sz) * vZ) / vv)) : 0; return Math.hypot(sx + vX * t - x, sy + vY * t - y, sz + vZ * t - z); };
  // coins in the air: near ones fly to you (from much further with the magnet)
  if ((r.coinRowT -= dt) <= 0) r.coinRow = 0;
  for (let c = 0; c < AC_N; c++) {
    if (!r.calive[c]) continue;
    const d = gap(r.cx[c], r.cy[c], r.cz[c]), reach = (r.magT > 0 ? 170 : 40) * size;
    if (d < AC_R * size) {
      r.calive[c] = 0; r.coinRow = Math.min(12, r.coinRow + 1); r.coinRowT = 2.5; r.coinGot++; const k = r.dblT > 0 ? 2 : 1;
      r.coins += k; r.score += 10 * r.coinRow * k; spray(r, 3, r.cx[c], r.cy[c], r.cz[c], 8, 2, 1, 0.8, 0.3, 0.18, 2); continue;
    }
    if (d < reach || r.calive[c] === 2) {   // once it is coming it keeps up with you
      r.calive[c] = 2; r.cx[c] += vX + (g.px - r.cx[c]) * pull; r.cy[c] += vY + (g.py - r.cy[c]) * pull; r.cz[c] += vZ + (g.pz - r.cz[c]) * pull;
    } else if ((r.cx[c] - g.px) * fx + (r.cz[c] - g.pz) * fz < -60 * size) r.calive[c] = 0;
  }
  // rings: capture inside the radius, recycle the ones left behind
  for (let i = 0; i < RING_N; i++) {
    if (!r.ralive[i]) continue;
    const dx = r.rx[i] - g.px, dy = r.ry[i] - g.py, dz = r.rz[i] - g.pz;
    const type = r.rtype[i];
    const rd = gap(r.rx[i], r.ry[i], r.rz[i]);
    if (type === RING.ORB && rd < (r.magT > 0 ? 170 : 70) * size && rd > 4) {   // a power-up drifts across to meet you
      const q = 1 - Math.exp(-dt * 3); r.rx[i] += (g.px - r.rx[i]) * q; r.ry[i] += (g.py - r.ry[i]) * q; r.rz[i] += (g.pz - r.rz[i]) * q;
    }
    if (rd < RING_R[type] * size * (r.easy ? 1.6 : 1)) {   // easy mode: a bigger hoop
      r.ralive[i] = 0;
      burst(r, r.rx[i], r.ry[i], r.rz[i], r.ryaw[i], type);
      { const c = RING_COL[type]; spray(r, type === RING.ORB ? 16 : 10, r.rx[i], r.ry[i], r.rz[i], 22, 2, c[0], c[1], c[2], 0.5, 2); flashFx(r, type === RING.ORB ? 0.55 : 0.3, c[0], c[1], c[2]); }
      r.kick = Math.max(r.kick, type === RING.ORB ? 1 : type === RING.WIND ? 0.6 : 0.35); r.shake = Math.max(r.shake, 0.25);
      if (type === RING.MARIGOLD) { r.combo++; r.rings++; award(r, 100 * Math.min(r.combo, 10), 'Ring  ×' + Math.min(r.combo, 10)); r.ev |= EV.RING; r.coins += r.dblT > 0 ? 2 : 1; g.energy = Math.min(1, g.energy + 0.25); }
      else if (type === RING.WIND) { g.updraft = 22; g.energy = 1; award(r, 50, 'Updraft · climb energy full'); r.ev |= EV.WIND; }
      else if (type === RING.ORB) {
        const p = r.rpow[i]; g.energy = 1; r.coins += r.dblT > 0 ? 6 : 3; award(r, 250, POW_NAME[p]); r.ev |= EV.ORB;
        if (p === POW.BOOST) { if (!(g.boost > 0 && g.boostK > 1.5)) { g.boost = 5; g.boostK = 1.4; } }
        else if (p === POW.MAGNET) r.magT = 15; else if (p === POW.SHIELD) r.shield = 1; else r.dblT = 20;
      }
      else { setCheckpoint(r, r.rx[i], r.ry[i], r.rz[i], r.ryaw[i]); r.coins += 3; award(r, 500, 'Checkpoint'); r.ev |= EV.GATE; }
      spawnRing(r, i, g);
      continue;
    }
    // behind the pilot and far enough: missed
    if (dx * fx + dz * fz < -40) {
      if (type === RING.MARIGOLD && r.combo > 0) { r.combo = r.combo >> 1; r.ev |= EV.MISS; r.evText = r.combo ? 'Missed · combo down to ×' + r.combo : 'Missed'; }
      // a missed wind ring: the line was planned with its lift, so re-plan from the pilot
      if (type === RING.WIND) { r.last.y = Math.min(r.last.y, g.py - 40); }
      if ((r.last.x - g.px) * fx + (r.last.z - g.pz) * fz < 0) { r.ralive[i] = 0; continue; }   // the course leads back behind you: let it run out, a fresh one is laid ahead
      spawnRing(r, i, g);
    }
  }
  if (r.combo > r.bestCombo) r.bestCombo = r.combo;

  // eagles circle; a strike knocks the pilot down
  for (let e = 0; e < EAGLE_N; e++) {
    if (!r.ealive[e]) continue;
    r.ephase[e] += r.espd[e] * dt;
    r.ex[e] = r.ecx[e] + Math.cos(r.ephase[e]) * r.erad[e];
    r.ez[e] = r.ecz[e] + Math.sin(r.ephase[e]) * r.erad[e];
    const dx = r.ex[e] - g.px, dy = r.ey[e] - (g.py + 3), dz = r.ez[e] - g.pz;
    if (r.hitT <= 0 && courseK(g) < 0.45 && dx * dx + dy * dy + dz * dz < 6 * 6) {
      if (shieldHit(g, r, 'the eagle')) continue;
      r.hitT = 2; r.combo = 0; g.vy -= 6; g.updraft = -6; g.rollRate += 1.5;
      award(r, -150, 'Eagle strike!'); r.ev |= EV.EAGLE;
      r.shake = 1.4; flashFx(r, 0.5, 1, 0.3, 0.2); spray(r, 14, r.ex[e], r.ey[e], r.ez[e], 9, 1, 0.35, 0.24, 0.14, 0.45, 1.5); spray(r, 6, r.ex[e], r.ey[e], r.ez[e], 7, 1, 0.95, 0.92, 0.85, 0.35, 1.5);
    }
    if (dx * fx + dz * fz < -400) r.ealive[e] = 0;
  }

  // cables and pylons: a hit is a crash
  for (let w = 0; w < WIRE_N; w++) {
    if (!r.walive[w] || courseK(g) > 0.45) continue;
    const ax = r.wax[w], az = r.waz[w], bx = r.wbx[w], bz = r.wbz[w];
    const ux = bx - ax, uz = bz - az, L2 = ux * ux + uz * uz;
    const t = Math.max(0, Math.min(1, ((g.px - ax) * ux + (g.pz - az) * uz) / L2));
    const cx = ax + ux * t, cz = az + uz * t, cy = wireY(r, w, t);
    const hd = Math.hypot(g.px - cx, g.pz - cz);
    // the canopy is 7 m above the pilot: anything from the pod to the wing top can snag
    if (hd < 4 && cy > g.py - 1 && cy < g.py + 8) { if (shieldHit(g, r, 'the cable', w)) continue; crash(g, r, 'Hit a power cable'); return r.ev; }
    if (r.wlo[w]) { const ly = cy - r.wy[w] + r.wlo[w]; if (hd < 4 && ly > g.py - 1 && ly < g.py + 8) { if (shieldHit(g, r, 'the cable', w)) continue; crash(g, r, 'Hit the low cable'); return r.ev; } }
    for (let k = 0; k < 2; k++) {
      const px = k ? bx : ax, pz = k ? bz : az;
      if (Math.hypot(g.px - px, g.pz - pz) < 4 && g.py < r.wy[w] + 10) { if (shieldHit(g, r, 'the pylon', w)) break; crash(g, r, 'Hit a pylon'); return r.ev; }
    }
    if ((cx - g.px) * fx + (cz - g.pz) * fz < -500) r.walive[w] = 0;
  }

  // regions and places: banners, and a bonus for every place discovered this run
  const reg = regionAt(g.pz, g.px);
  if (reg !== r.region) { if (r.region >= 0) { r.ev |= EV.REGION; r.evText = REGIONS[reg].name; } r.region = reg; }
  const pl = placeNear(g.px, g.pz, 1500);
  if (pl !== r.place) {
    r.place = pl;
    if (pl >= 0 && !(r.seenA[pl])) { r.seenA[pl] = 1; if (r.t > 3) { award(r, 1000, PLACES[pl].name); r.ev |= EV.PLACE; } }
  }

  // the ground: any touchdown ends this attempt (endless mode is about staying up)
  if (g.state === 'crashed' && r.easy) { g.state = 'landed'; g.landVS = 0; g.py = Math.max(g.py, drawnHeight(g.px, g.pz)); }   // easy mode: the hill sets you down on your feet
  if (g.state === 'landed') {
    // a soft touchdown on gentle ground is a landing: pack up and walk. Steep or fast ones tumble.
    const resDown = !!(g.wt && g.wt.down);   // under the reserve: a hard arrival, but you roll and walk away
    if (resDown || g.treeDown || r.easy || (g.landVS < 4 && (g.onRoof || groundSlope(g.px, g.pz) < 0.9))) {
      if (resDown) g.wt.down = false;
      const treeD = g.treeDown; g.treeDown = false;
      g.state = 'walking'; g.walkV = Math.min(3, g.airspeed * 0.2); g.airspeed = 0; g.roll = 0; g.pitch = 0; g.boost = 0; g.dive = 0;
      r.grounded = true; r.combo = 0;
      for (let e = 0; e < EAGLE_N; e++) r.ealive[e] = 0;
      for (let w = 0; w < WIRE_N; w++) r.walive[w] = 0;
      for (let i = 0; i < RING_N; i++) r.ralive[i] = 0;
      r.calive.fill(0);
      award(r, resDown || treeD ? 100 : 200, resDown ? '🪂 Down under the reserve · rolled it · the crew brings a spare wing' : treeD ? '🌲 Down from the pine on a rope · the wing needs a few patches' : 'Landed');
      spray(r, 10, g.px, g.py - 1.1, g.pz, 4, 1.5, 0.5, 0.42, 0.3, 0.35, 6);
      r.ev |= EV.LAND;
    } else crash(g, r, 'Hard landing — tumbled');
  } else if (g.state === 'crashed') crash(g, r, 'Crashed into the hillside');
  return r.ev;
}

// on foot: find the nearest place; E honours it once per run (bell at temples, prayer wheel elsewhere)
function footStep(g, r) {
  r.near = placeNear(g.px, g.pz, 160);
  const reg = regionAt(g.pz, g.px);
  if (reg !== r.region) { r.region = reg; }
  if (r.interact) {
    r.interact = false;
    if (typeof mandirTry === 'function' && mandirTry(g, r)) { /* in through the temple door (mandir.js) */ }
    else if (r.near >= 0 && r.footA[r.near] && typeof expCan === 'function' && expCan(PLACES[r.near])) expOpen(PLACES[r.near], g, r, true);   // explore again as often as you like (the points come once)
    else if (r.near >= 0 && !(r.footA[r.near])) footVisit(g, r, r.near);
  }
}
// the first visit to a place on foot: its points and stamp, the drone card, and the place's own task. later: a function that
// keeps the task until something else is over (going into a temple), and then no drone card
function footVisit(g, r, i, later) {
  r.footA[i] = 1;
  const P = PLACES[i], go = !later && typeof expCan === 'function' && expCan(P);
  const begin = si => later ? later(() => siteBeginTask(si, r)) : go ? expDefer(() => siteBeginTask(si, r)) : siteBeginTask(si, r);   // a ring task starts once you are done exploring
  if (go) expOpen(P, g, r);   // the drone fly-around and the card (explore.js)
  award(r, 500, P.done ? P.done : P.home ? 'Home sweet home · rest and a cup of chai' : P.holy ? 'Rang the temple bell · ' + P.name : P.mon >= 0 || P.isro ? 'Explored · ' + P.name : P.kashi ? 'Offered marigolds · ' + P.name : 'Spun the prayer wheel · ' + P.name);
  if (P.jyotir) { award(r, 2500, 'Jyotirlinga darshan · ' + P.name); r.darshanJ = P.jyotir; r.coins += 25; if (P.site) begin(P.si); }
  else if (P.home) begin(P.si);
  else if (P.mon >= 0) { award(r, 1500, 'Monument Trail stamp · ' + P.name); r.monStamp = P.mon + 1; r.coins += 15; begin(P.si); }
  else if (P.isro) { award(r, 1500, 'Spaceport visit · ' + P.name + ' · L at the pad for a rocket'); r.coins += 15; begin(P.si); }
  r.ev |= EV.SHRINE; r.coins += 10;
  spray(r, 14, g.px, g.py + 1, g.pz, 3, 3, 1, 0.8, 0.3, 0.12, -0.6);   // marigold petals drifting up
  if (!(r.seenA[i])) { r.seenA[i] = 1; r.ev |= EV.PLACE; }
}

// lose the combo and a slice of the score, then go back: to the last place on land, or if there is none, flying at the last checkpoint
function crash(g, r, why) {
  const pen = Math.min(r.score, 300 + r.score * 0.05);
  r.score -= pen; r.evScore -= pen; r.combo = 0;
  r.ev |= EV.CRASH; r.evText = why; g.veh = 0;
  // impact: dust and stones thrown up, a hard shake, a red flash
  const gy = drawnHeight(g.px, g.pz), wire = why.indexOf('cable') >= 0 || why.indexOf('pylon') >= 0;
  spray(r, 30, g.px, Math.max(gy, g.py - 1), g.pz, 14 + Math.abs(g.vy) * 2, 6, 0.42, 0.34, 0.24, 0.9, 9);
  spray(r, 12, g.px, g.py + 4, g.pz, 10, 3, wire ? 1 : 0.9, wire ? 0.85 : 0.4, wire ? 0.4 : 0.1, 0.5, 6);  // canopy scraps / sparks
  r.shake = 3; flashFx(r, 0.8, 1, 0.15, 0.1);
  if (r.crashDelay > 0) { r.dead = r.crashDelay; r.wx = g.px; r.wz = g.pz; r.wy0 = wire ? Math.max(gy + 1.2, g.py) : gy + 1.2; g.state = 'wreck'; return; }
  respawn(g, r);
}
// remember the last place on land: on foot, on a bike, skis, skates or an animal, or in a parked helicopter or aeroplane.
// Taking off keeps it, so a crash brings you back there; only fast travel and a new run forget it
function landMark(g, r) {
  let veh = 0;
  if (yj.on || (typeof MD !== 'undefined' && MD.in)) return;   // never remember a spot inside a temple room (mandir.js)
  if (g.state === 'walking') { if (g.air > 0) return; }
  else if (g.state === 'inflating') { if (g.inflation > 0.15) return; }   // where the launch run began, not the edge it ends at
  else if (g.state === 'vehicle') {
    if (g.vehCrash || g.air > 0) return;
    veh = g.veh;
    if (veh === VEH.HELI || veh === VEH.PLANE) { if (modeCanSwitch(g)) return; }
    else if (veh !== VEH.BIKE && veh !== VEH.SKI && veh !== VEH.YAK && veh !== VEH.SKATE) return;
  } else return;
  if (waterAt(g.px, g.pz) && g.py - drawnHeight(g.px, g.pz) < 1.9) return;   // wading; a bridge over the water counts
  const L = r.land; L.on = true; L.x = g.px; L.y = g.py; L.z = g.pz; L.h = g.heading; L.veh = veh;
}
// open, dry, gentle ground near a spot, clear of buildings, or null
function landSpot(x, z) {
  for (let d = 0; d <= 600; d += 20) for (let a = 0, n = d ? 16 : 1; a < n; a++) {
    const px = x + Math.sin(a / n * 2 * Math.PI) * d, pz = z + Math.cos(a / n * 2 * Math.PI) * d;
    if (groundSlope(px, pz) > 0.45 || waterAt(px, pz)) continue;
    solidAt(px, pz, drawnHeight(px, pz)); if (SOL.block < 0) return { x: px, z: pz };
  }
  return null;
}
const LAND_BACK = 3000;   // metres: a crash further than this from the last place on land leaves you where you fell instead
// after a crash, back on land as you were. False if you have not been on land since the run or the fast travel began
function landBack(g, r, start) {
  const L = r.land; if (!L.on) return false;
  const far = Math.hypot(g.px - L.x, g.pz - L.z) > LAND_BACK, p = far ? landSpot(g.px, g.pz) : null;
  g.tree = null; g.treeDown = false; g.arcade = true; g.vehCrash = '';
  if (typeof troubleClear === 'function') troubleClear(g);
  g.vx = g.vy = g.vz = 0; g.roll = g.rollRate = g.pitch = g.pitchRate = 0; g.airspeed = 0; g.inflation = 0; g.walkV = 0; g.vspd = 0; g.air = 0; g.jv = 0;
  g.boost = 0; g.dive = 0; g.updraft = 0; g.cruiseV = 0; g.landVS = 0; g.brakePos = g.barPos = g.ears = 0; g.message = ''; g.onGnd = false; g.blockBox = -1;
  g.state = 'walking'; g.veh = 0;
  if (p) { g.px = p.x; g.pz = p.z; g.py = drawnHeight(p.x, p.z) + 1.2; }
  else {
    g.px = L.x; g.pz = L.z; g.heading = L.h;
    if (L.veh) { vehicleEnter(g, L.veh); g.thr = 0; g.planeAir = 0; g.vw = worldOf(g.px, g.pz); }
    g.py = Math.max(L.y, drawnHeight(g.px, g.pz) + 1.2);
  }
  r.grounded = true; r.ealive.fill(0); r.walive.fill(0); r.ralive.fill(0);   // taking off again lays a fresh course
  if (typeof game !== 'undefined' && game.snapCamera) game.snapCamera();
  if (typeof game !== 'undefined' && game.toast) game.toast(start ? (L.veh && !p ? 'Back where you were' : '🚶 On foot where you were · L for the glider') : p ? '🚶 Back on your feet near where you came down · L for the glider' : L.veh ? 'Back where you were' : '🚶 Back where you last stood · L for the glider', 3);
  return true;
}
// the last place on land as a list for the logbook, [x, y, z, heading, vehicle, world], or null if you have only been flying.
// Riding something that never touched land (a train, a boat you started on) counts as the open ground beside it
function landKeep(g, r) {
  const L = r.land, k = v => Math.round(v * 100) / 100;
  if (L.on) return [k(L.x), k(L.y), k(L.z), k(L.h), g.crewJeep ? 0 : L.veh, worldOf(L.x, L.z)];   // the crew has the jeep back when a run starts
  if (g.state !== 'walking' && (g.state !== 'vehicle' || g.veh === VEH.ROCKET)) return null;
  const p = landSpot(g.px, g.pz); return p && [k(p.x), k(drawnHeight(p.x, p.z) + 1.2), k(p.z), k(g.heading), 0, worldOf(p.x, p.z)];
}
// a run has just been started at [x, z, world]: stand where you were, if K (from landKeep) is a place on land in this world
function landStart(g, r, K, w) {
  if (!Array.isArray(K) || K.length !== 6 || !K.every(Number.isFinite) || K[5] !== w || worldOf(K[0], K[2]) !== w) return false;
  const veh = [VEH.BIKE, VEH.SKI, VEH.YAK, VEH.SKATE, VEH.HELI, VEH.PLANE].includes(K[4]) ? K[4] : 0;
  Object.assign(r.land, { on: true, x: K[0], y: K[1], z: K[2], h: K[3], veh });
  landBack(g, r, true); landMark(g, r); return true;
}
// keep where you are for Continue: the spot, the world and the last place on land
function posKeep(lb, g, r) { const w = worldOf(g.px, g.pz); lb.lastPos = [Math.round(g.px), Math.round(g.pz), w]; lb.world = w; lb.lastLand = landKeep(g, r); }
function respawn(g, r) {
  if (typeof hike !== 'undefined' && hike.on && hikeTumble(g)) return;   // a hike and fly has no rescue flight: you get up where you fell (hike.js)
  if (landBack(g, r)) return;   // you were on land: back there, not up on the glider
  g.state = 'flying'; g.arcade = true; g.tree = null; g.treeDown = false;
  if (typeof troubleClear === 'function') troubleClear(g);
  g.px = r.cp.x; g.pz = r.cp.z; g.heading = r.cp.h;
  g.py = Math.max(r.cp.y, terrainHeight(g.px, g.pz) + 120);
  g.vx = 0; g.vy = 0; g.vz = 0; g.roll = 0; g.rollRate = 0; g.pitch = 0; g.pitchRate = 0;
  g.airspeed = 24; g.updraft = 4; g.boost = 0; g.landVS = 0; g.energy = Math.max(g.energy, 0.6);
  buildCourse(g, r);
}

// fast travel (map click): drop in 350 m above the valley floor heading up the route, fresh course + checkpoint
function travelTo(g, r, x, z) {
  g.px = x; g.pz = z; g.heading = x < -25000 ? 0 : z > (x > 20000 ? EROUTE_END : ROUTE_END) - 3000 ? Math.PI : 0; r.dir = g.heading ? -1 : 1;
  g.py = terrainHeight(x, z) + 350;
  g.state = 'flying'; g.arcade = true; g.inflation = 1;
  if (typeof troubleClear === 'function') troubleClear(g);
  g.vx = 0; g.vy = 0; g.vz = 0; g.roll = 0; g.rollRate = 0; g.pitch = 0; g.pitchRate = 0;
  g.airspeed = 24; g.updraft = 0; g.boost = 0; g.energy = 1;
  r.dead = 0; r.land.on = false; r.grounded = false; r.combo = 0; r.region = -1; r.place = -1; r.kora = 0; r.koraDone = false;
  for (let e = 0; e < EAGLE_N; e++) r.ealive[e] = 0;
  for (let w = 0; w < WIRE_N; w++) r.walive[w] = 0;
  setCheckpoint(r, g.px, g.py, g.pz, g.heading);
  buildCourse(g, r);
}

// index of the next ring to fly to (lowest serial still alive)
// index of the next ring ahead (lowest serial that is not already behind the pilot)
function nextRing(r, g) {
  let best = -1, bs = 1 << 30;
  const fx = Math.sin(g.heading), fz = Math.cos(g.heading);
  for (let i = 0; i < RING_N; i++) {
    if (!r.ralive[i] || r.rserial[i] >= bs) continue;
    if ((r.rx[i] - g.px) * fx + (r.rz[i] - g.pz) * fz < -10) continue;
    bs = r.rserial[i]; best = i;
  }
  return best;
}

// ---- render data: fill a 16-float-per-instance array for ACTOR_SHADER (rings first, then beams) ----
const ACTOR_MAX = 2048;
const actorData = new Float32Array(ACTOR_MAX * 16);
const actorCount = { rings: 0, beams: 0, solids: 0 };
// smooth solids fill the top of the actor list downwards, so they draw as one range with their own vertex count
const SOLID_MAX = 560, SOLID_V = 12 * 16 * 6;
let solidN = 0;
function putSolid(ax, ay, az, bx, by, bz, r0, r1, pe, fl, roll, cr, cg, cb, gl, em) {
  if (solidN >= SOLID_MAX) return;
  const o = (ACTOR_MAX - 1 - solidN) * 16, a = actorData; solidN++;
  a[o] = ax - ORG.x; a[o + 1] = ay - ORG.y; a[o + 2] = az - ORG.z; a[o + 3] = -1 - Math.max(0.02, gl);
  a[o + 4] = bx - ORG.x; a[o + 5] = by - ORG.y; a[o + 6] = bz - ORG.z; a[o + 7] = r0;
  a[o + 8] = cr; a[o + 9] = cg; a[o + 10] = cb; a[o + 11] = em || 0;
  a[o + 12] = r1; a[o + 13] = pe; a[o + 14] = fl; a[o + 15] = roll;
}
// an ellipsoid with radii rx (side), ry (up), rz (along z) in world space
function solidBall(x, y, z, rx, ry, rz, cr, cg, cb, gl, em) { putSolid(x, y, z - rz, x, y, z + rz, rx, rx, 2, ry / rx, 0, cr, cg, cb, gl, em); }
const POW_COL = [[1, 0.72, 0.12], [1, 0.25, 0.28], [0.25, 0.65, 1], [0.35, 0.9, 0.4]];
const GOLD = [1, 0.62, 0.16];
const RING_COL = [[1.0, 0.55, 0.06], [0.35, 0.85, 1.0], [1.0, 0.85, 0.25], [1.0, 0.96, 0.88]];
const RING_OK = [0.35, 1.0, 0.45];
const RING_EM = [1.2, 1.4, 2.0, 1.2];
const RING_DRAW_R = [17, 19, 7.5, 25];
const RING_TUBE = [1.5, 1.0, 0.4, 1.6];
function putActor(k, ax, ay, az, kind, bx, by, bz, bw, cr, cg, cb, em, d0, d1) {
  if (k >= ACTOR_MAX - SOLID_MAX) return;
  const o = k * 16, a = actorData, e = kind === 4 ? 1 : 0;   // only a beam has a second point
  a[o] = ax - ORG.x; a[o + 1] = ay - ORG.y; a[o + 2] = az - ORG.z; a[o + 3] = kind;
  a[o + 4] = bx - ORG.x * e; a[o + 5] = by - ORG.y * e; a[o + 6] = bz - ORG.z * e; a[o + 7] = bw;
  a[o + 8] = cr; a[o + 9] = cg; a[o + 10] = cb; a[o + 11] = em;
  a[o + 12] = d0; a[o + 13] = d1; a[o + 14] = 0; a[o + 15] = 0;
}
function sprite(k, x, y, z, rad, cr, cg, cb, em) { putActor(k, x, y, z, 5, 0, 0, 0, rad, cr, cg, cb, em, 0, 0); }
// a gold coin turning on its edge; a power-up (picture 0-3) or a marigold head (4)
function coinAt(k, x, y, z, R, yaw) { putActor(k, x, y, z, 6, yaw, 0, 0, R, GOLD[0], GOLD[1], GOLD[2], 1, 0, 0); }
function orbAt(k, x, y, z, R, pic, c, em) { putActor(k, x, y, z, 7, pic, 0, 0, R, c[0], c[1], c[2], em || 1, 0, 0); }
function beam(k, ax, ay, az, bx, by, bz, w, h, cr, cg, cb) { putActor(k, ax, ay, az, 4, bx, by, bz, w, cr, cg, cb, 0, h, 0); }
function writeActors(g, r, time) {
  let k = 0;
  solidN = 0; actorCount.solids = 0;
  if (!r.on) { actorCount.rings = 0; actorCount.beams = 0; return; }
  const nx = nextRing(r, g);
  // will the current flight path go through the next ring? (straight-line prediction: heading + sink rate)
  r.onLine = false;
  if (nx >= 0) {
    const dx = r.rx[nx] - g.px, dz = r.rz[nx] - g.pz, d = Math.hypot(dx, dz), sp = Math.max(10, Math.hypot(g.vx, g.vz));
    const fx = Math.sin(g.heading), fz = Math.cos(g.heading), t = d / sp, R = RING_R[r.rtype[nx]] * courseSize(g);
    r.onLine = dx * fx + dz * fz > 0 && Math.abs(g.py + 3 + g.vy * t - r.ry[nx]) < R * 0.8 && Math.abs(dx * fz - dz * fx) < R * 0.8 + d * 0.03;
  }
  const size = courseSize(g);
  for (let i = 0; i < RING_N; i++) {
    if (!r.ralive[i]) continue;
    if (r.rtype[i] === RING.ORB) { const c = POW_COL[r.rpow[i]]; putActor(k++, r.rx[i], r.ry[i], r.rz[i], 2, time * 1.6 + i, 0, 0, RING_DRAW_R[2] * size, c[0], c[1], c[2], 1.6, RING_TUBE[2] * size, 0); continue; }   // the hoop spinning round a power-up
    const t = r.rtype[i], c = (i === nx && r.onLine) ? RING_OK : RING_COL[t];
    putActor(k++, r.rx[i], r.ry[i], r.rz[i], t, r.ryaw[i], 0, 0, RING_DRAW_R[t] * size, c[0], c[1], c[2], RING_EM[t] * (i === nx ? 1.6 : 1), RING_TUBE[t] * size, i === nx ? 0.6 : 0);
  }
  for (let b = 0; b < BURST_N; b++) {
    const t = r.bt[b]; if (t <= 0) continue;
    const ty = r.btype[b], c = RING_COL[ty];
    putActor(k++, r.bx[b], r.by[b], r.bz[b], ty, r.byaw[b], 0, 0, RING_DRAW_R[ty] * size * (1 + t * 1.4), c[0], c[1], c[2], RING_EM[ty] * 2.5 * (1 - t), RING_TUBE[ty] * size * (1 - t) * 0.8, 0);
  }
  k = writeVehicleTori(g, k);
  actorCount.rings = k;
  // depth cues: a bright aim dot in the hole of the next ring, and a thin mast from each ring down to the ground
  for (let i = 0; i < RING_N; i++) if (r.ralive[i] && r.rtype[i] === RING.ORB) orbAt(k++, r.rx[i], r.ry[i] + Math.sin(time * 2 + i) * 0.5, r.rz[i], 5.6 * size, r.rpow[i], POW_COL[r.rpow[i]], 1);
  for (let c = 0; c < AC_N; c++) if (r.calive[c]) coinAt(k++, r.cx[c], r.cy[c], r.cz[c], (r.calive[c] === 2 ? 1.4 : 2.3) * size, time * 2.6 + c * 0.5);
  if (r.shield && g.state === 'flying') for (let s = 0; s < 3; s++) { const a = time * 2.2 + s * 2.094; sprite(k++, g.px + Math.cos(a) * 3.2, g.py + 2 + Math.sin(time * 3 + s) * 1.2, g.pz + Math.sin(a) * 3.2, 0.16, 0.3, 0.75, 1, 3); }   // the shield: three lights circling you
  if (nx >= 0 && r.rtype[nx] !== RING.ORB) { const c = r.onLine ? RING_OK : RING_COL[r.rtype[nx]]; sprite(k++, r.rx[nx], r.ry[nx], r.rz[nx], 1.1 * size, c[0], c[1], c[2], 3); }
  for (let i = 0; i < RING_N; i++) {
    if (!r.ralive[i] || r.rtype[i] === RING.ORB) continue;
    const c = RING_COL[r.rtype[i]], y0 = r.ry[i] - RING_DRAW_R[r.rtype[i]] * size, gy = drawnHeight(r.rx[i], r.rz[i]);
    if (y0 > gy) beam(k++, r.rx[i], gy, r.rz[i], r.rx[i], y0, r.rz[i], 0.3, 0.3, c[0] * 0.6, c[1] * 0.6, c[2] * 0.6);
    for (let s = 0; s < 3; s++) puff(r.rx[i] + Math.sin(s * 2.1 + i) * 1.2, gy + 1.4 + s * 0.9, r.rz[i] + Math.cos(s * 2.1 + i) * 1.2, 2.4, c[0] * 0.8, c[1] * 0.8, c[2] * 0.8, 0.5, i + s);  // smoke on the ground below it
  }
  for (let e = 0; e < EAGLE_N; e++) {
    if (!r.ealive[e]) continue;
    const ang = r.ephase[e] + (r.espd[e] > 0 ? Math.PI / 2 : -Math.PI / 2); // flying tangent to its circle
    soar(r.ex[e], r.ey[e], r.ez[e], Math.PI / 2 - ang, 2.6, r.espd[e] > 0 ? -0.25 : 0.25, Math.sin(time * 5 + e) * 0.3 * (0.5 + 0.5 * Math.sin(time * 0.7 + e * 2)), [0.36, 0.23, 0.13]);   // a few beats, then a glide
  }
  for (let w = 0; w < WIRE_N; w++) {
    if (!r.walive[w]) continue;
    const ax = r.wax[w], az = r.waz[w], bx = r.wbx[w], bz = r.wbz[w], top = r.wy[w] + 10;
    beam(k++, ax, r.wbase[w * 2] - 2, az, ax, top, az, 1.2, 1.2, 0.55, 0.55, 0.58);
    beam(k++, bx, r.wbase[w * 2 + 1] - 2, bz, bx, top, bz, 1.2, 1.2, 0.55, 0.55, 0.58);
    beam(k++, ax - 3 * (bz - az) / 150, top - 2, az + 3 * (bx - ax) / 150, ax + 3 * (bz - az) / 150, top - 2, az - 3 * (bx - ax) / 150, 0.5, 0.5, 0.5, 0.5, 0.52);
    beam(k++, bx - 3 * (bz - az) / 150, top - 2, bz + 3 * (bx - ax) / 150, bx + 3 * (bz - az) / 150, top - 2, bz - 3 * (bx - ax) / 150, 0.5, 0.5, 0.5, 0.5, 0.52);
    for (let s = 0; s < 6; s++) { // sagging cable, red/white marker balls implied by colour bands
      const t0 = s / 6, t1 = (s + 1) / 6;
      beam(k++, ax + (bx - ax) * t0, wireY(r, w, t0), az + (bz - az) * t0, ax + (bx - ax) * t1, wireY(r, w, t1), az + (bz - az) * t1,
        0.25, 0.25, s % 2 ? 0.9 : 0.85, s % 2 ? 0.9 : 0.15, s % 2 ? 0.9 : 0.1);
      if (r.wlo[w]) { const d = r.wlo[w] - r.wy[w];
        beam(k++, ax + (bx - ax) * t0, wireY(r, w, t0) + d, az + (bz - az) * t0, ax + (bx - ax) * t1, wireY(r, w, t1) + d, az + (bz - az) * t1,
          0.25, 0.25, s % 2 ? 0.85 : 0.9, s % 2 ? 0.15 : 0.9, s % 2 ? 0.1 : 0.9); }
    }
  }
  for (let p = 0; p < DEB_N; p++) {
    if (r.plife[p] <= 0) continue;
    const s = r.psize[p] * Math.min(1, r.plife[p] * 2) * 0.6;
    if (r.pgrav[p] < 3) sprite(k++, r.px[p], r.py[p], r.pz[p], s, r.pcol[p * 3], r.pcol[p * 3 + 1], r.pcol[p * 3 + 2], 1.2);
    else puff(r.px[p], r.py[p], r.pz[p], s * 1.8, r.pcol[p * 3], r.pcol[p * 3 + 1], r.pcol[p * 3 + 2], 0.75 * Math.min(1, r.plife[p] * 2), p);
  }
  const sp = Math.min(60, g.airspeed - (g.cruiseV || 0));
  if (sp > 30 && r.dead <= 0 && g.state !== 'vehicle') {   // the aeroplane and rocket carry their own sense of speed
    const len = (sp - 26) * 0.18, fx = Math.sin(g.heading), fz = Math.cos(g.heading), c = Math.min(0.9, (sp - 30) * 0.05);
    for (let s = 0; s < STREAK_N; s++)
      beam(k++, r.sx[s], r.sy[s], r.sz[s], r.sx[s] - fx * len, r.sy[s], r.sz[s] - fz * len, 0.05, 0.05, c, c, c * 1.05);
  }
  k = writePeople(g, k, time);
  if (typeof writeMandir === 'function') k = writeMandir(g, k, time);
  if (typeof writeAadar === 'function') writeAadar(g, time);
  k = writeEnv(g, k, time);
  if (typeof writeStorms === 'function') k = writeStorms(g, k, time);
  k = writeKashi(g, k, time);
  k = writeSites(g, k, time);
  k = writeBharat(g, k, time);
  if (typeof writeYear === 'function') k = writeYear(g, k, time);
  k = writeYatra(g, k, time);
  k = writeNav(g, k, time);
  if (typeof writeFx === 'function') k = writeFx(g, k, time);
  k = writeScan(g, k, time);
  if (typeof writeGhosts === 'function') k = writeGhosts(g, k, time);
  if (typeof writeCrew === 'function') k = writeCrew(g, k);
  if (typeof writeTrouble === 'function') k = writeTrouble(g, k);
  if (typeof writeEncounters === 'function') k = writeEncounters(g, k, time);
  if (typeof writePlay === 'function') k = writePlay(g, k, time);   // the treasure's sparkle (play.js)
  if (typeof writeLearn === 'function') k = writeLearn(g, k, time);   // the crop fields' green beacons (learn.js)
  if (typeof writeXC === 'function') k = writeXC(g, k, time);
  if (typeof writeGuide === 'function') k = writeGuide(g, k, time);   // the griffon guide (comp.js)
  if (typeof writeFlights === 'function') k = writeFlights(g, k, time);   // a replayed track and the XC ghost (replay.js)
  if (typeof writeTandem === 'function') k = writeTandem(g, k);   // the passenger in the front seat (tandem.js)
  if (typeof writeRaaz === 'function') k = writeRaaz(g, k, time);   // the people, cars and scraps of a mission (raaz.js)
  if (typeof writeSchool === 'function') k = writeSchool(g, k);   // a lesson's smoke marker and circuit lines (school.js)
  if (typeof writeHike === 'function') k = writeHike(g, k, time);   // the hike's gate on the pass and the flags in Manali (hike.js)
  if (typeof writeAI === 'function') k = writeAI(g, k);   // the computer pilots (aipilots.js)
  k = writeQuests(g, r, k, time);
  k = writeJourney(g, k, time);
  k = writeTrack(g, k);
  k = writeVehicle(g, k, time);
  k = writeIsroPads(g, k, time);
  actorCount.beams = Math.min(k, ACTOR_MAX - SOLID_MAX) - actorCount.rings;
  actorCount.solids = solidN;
}
