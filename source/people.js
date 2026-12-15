// ---- Phase C: living places. Villagers, pilgrims, monks and sadhus who stroll, stop, turn to look and wave;
// cows, goats, dogs, yaks, sheep and monkeys that graze, startle and run, follow you, or snatch a coin.
// They are drawn by bodies.js, spawned around you when you are low or on the ground. ----
const PP_N = 22, AN_N = 14;
const pp = {
  x: new Float64Array(PP_N), z: new Float64Array(PP_N), hx: new Float64Array(PP_N), hz: new Float64Array(PP_N),
  tx: new Float64Array(PP_N), tz: new Float64Array(PP_N), h: new Float64Array(PP_N), ph: new Float64Array(PP_N),
  wait: new Float64Array(PP_N), wave: new Float64Array(PP_N), spd: new Float64Array(PP_N),
  look: new Uint8Array(PP_N), alive: new Uint8Array(PP_N), kind: new Uint8Array(PP_N), greeted: new Uint8Array(PP_N),
  c: new Float32Array(PP_N * 9),   // top rgb, bottom rgb, hair/cap rgb
  hop: new Float64Array(PP_N),
};
// person kinds: 0 villager (cap, shirt, trousers) · 1 woman in a kurta and long skirt · 2 monk in maroon robes · 3 sadhu in saffron · 4 child
const PK_NAME = ['villager', 'villager', 'monk', 'sadhu', 'child'];
const an = {
  x: new Float64Array(AN_N), z: new Float64Array(AN_N), hx: new Float64Array(AN_N), hz: new Float64Array(AN_N),
  tx: new Float64Array(AN_N), tz: new Float64Array(AN_N), h: new Float64Array(AN_N), ph: new Float64Array(AN_N),
  wait: new Float64Array(AN_N), spd: new Float64Array(AN_N), mood: new Float64Array(AN_N), // >0 fleeing / chasing
  alive: new Uint8Array(AN_N), kind: new Uint8Array(AN_N), shade: new Float64Array(AN_N), hop: new Float64Array(AN_N), eat: new Float64Array(AN_N),   // eat: how far the head is down, 0-1
};
// animal kinds: 0 cow · 1 goat · 2 dog · 3 yak · 4 sheep · 5 monkey
const AN_NAME = ['cow', 'goat', 'dog', 'yak', 'sheep', 'monkey', 'camel'];
//                    length width height legLen  walk run  flee radius
const AN_DIM = [[1.7, 0.55, 0.7, 0.72, 0.9, 3.2, 9], [0.85, 0.28, 0.36, 0.45, 0.8, 5, 11], [0.75, 0.22, 0.3, 0.36, 1.4, 6.5, 0],
  [1.9, 0.8, 0.95, 0.55, 0.7, 3.5, 10], [0.95, 0.5, 0.5, 0.36, 0.7, 4.5, 12], [0.45, 0.2, 0.26, 0.3, 1.2, 6, 0],
  [2.0, 0.6, 0.8, 1.35, 0.8, 3.5, 10]];   // 6: camel, tall-legged
const people = { region: -1, active: false, greet: 0, spawnT: 0 };

// what lives here: 0 Kangra / Garhwal villages · 1 the Ganga at Rishikesh (pilgrims, sadhus, monkeys) · 2 high dry land (monks, yaks, sheep)
const inGanga = (x, z) => x < -80000 ? siteWater(x, z) : x < -25000 && Math.abs(x - kashiGX(z)) < KASHI.hw + 2;
// the Thar and Kutch: camels and goats, not yaks or monkeys
const DESERT_SITES = new Set(['Jaisalmer Fort', 'Hawa Mahal', 'Nageshwar', 'Rann of Kutch']);
const desertAt = (x, z) => x < -80000 && DESERT_SITES.has(SITES[siteIdx(x, z)].name);
function lifeZone(x, z) {
  if (x < -25000) return 1;   // Kashi: pilgrims, sadhus, monkeys on the ghats
  if (x > 20000) { if (z < 2500) return 1; return routeLerp(EROUTE_DRY, z) > 0.5 ? 2 : 0; }
  if (z > 22000) return 2;
  return 0;
}
// where to put someone: crowds gather at places, halts, the temple, the ghat
const _sp = new Float64Array(2);
function lifeSpot(g, rnd) {
  // hotspots near the player get most of the crowd
  let hx = 0, hz = 0, hr = 0, best = 600;
  for (let i = 0; i < PLACES.length; i++) { const d = Math.hypot(PLACES[i].x - g.px, PLACES[i].z - g.pz); if (d < best) { best = d; hx = PLACES[i].x; hz = PLACES[i].z; hr = 70; } }
  if (g.px < 20000 && g.pz < 9000) for (let h = -1; h < HALTS.length; h++) {
    const x = h < 0 ? STATION.x : HALTS[h].x, z = railZ(x) - (h === HALTS.length - 1 ? 40 : 8), d = Math.hypot(x - g.px, z - g.pz);
    if (d < best) { best = d; hx = x; hz = z; hr = 16; }
  }
  if (g.px > 20000) { const x = raftRiverX(GHAT_Z - 60), d = Math.hypot(x - g.px, GHAT_Z - 60 - g.pz); if (d < best) { best = d; hx = x + (rnd() < 0.5 ? -1 : 1) * 36; hz = GHAT_Z - 60; hr = 40; } }
  if (g.px < -25000) for (let i = 0; i < GHATS.length; i++) { const z = GHATS[i][1], x = ghatTop(z) + 40, d = Math.hypot(x - g.px, z - g.pz); if (d < best) { best = d; hx = x + 20; hz = z; hr = 45; } }
  if (best < 600 && rnd() < 0.65) {
    const a = rnd() * 6.283, d = Math.sqrt(rnd()) * hr; _sp[0] = hx + Math.cos(a) * d; _sp[1] = hz + Math.sin(a) * d;
  } else {
    const a = rnd() * 6.283, d = 45 + rnd() * 170; _sp[0] = g.px + Math.sin(a) * d; _sp[1] = g.pz + Math.cos(a) * d;
  }
  const x = _sp[0], z = _sp[1];
  if (slopeAt(x, z) > 0.35 || iceAt(x, z) >= 0 || snowAt(x, z) || !(lifeY(x, z) > -1e8)) return false;   // (NaN: inside a wall or building)
  if (x > 20000 && z > RAFT_Z0 && z < RAFT_Z1 && Math.abs(x - raftRiverX(z)) < RAFT_HALF + 4) return false;   // not in the river
  if (x < -25000) { if (inGanga(x, z) || inGanga(x + 3, z) || inGanga(x - 3, z)) return false; }   // not in the Ganga
  else if (x < 20000 && Math.abs(x - riverX(z)) < 30 && z > 600) return false;
  if (Math.abs(x - STATION.x) < 20 && Math.abs(z - STATION.z + 3) < 7) return false;   // not inside the platform or the station house
  if (x > RAIL_X0 - 10 && x < RAIL_X1 + 10 && Math.abs(z - railZ(x)) < 3.5) return false;                    // not on the rails
  return true;
}
function spawnPerson(i, g, rnd) {
  if (!lifeSpot(g, rnd)) return;
  const zone = lifeZone(_sp[0], _sp[1]);
  let kind = rnd() < 0.15 ? 4 : rnd() < 0.5 ? 0 : 1;
  if (zone === 1 && rnd() < 0.45) kind = 3;
  if (zone === 2 && rnd() < 0.55) kind = 2;
  if (zone === 0 && g.px < 20000 && Math.hypot(_sp[0] - 420, _sp[1] - 3700) < 1400 && rnd() < 0.2) kind = 2;   // Bir's Tibetan colony
  pp.kind[i] = kind; pp.x[i] = pp.hx[i] = pp.tx[i] = _sp[0]; pp.z[i] = pp.hz[i] = pp.tz[i] = _sp[1];
  pp.h[i] = rnd() * 6.283; pp.ph[i] = rnd() * 6; pp.wait[i] = rnd() * 4; pp.wave[i] = 0; pp.greeted[i] = 0; pp.hop[i] = 0;
  pp.spd[i] = kind === 4 ? 1.5 : 1.0 + rnd() * 0.4;
  const c = pp.c, o = i * 9, pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const BRIGHT = [[0.85, 0.15, 0.2], [0.95, 0.55, 0.1], [0.2, 0.45, 0.85], [0.15, 0.6, 0.35], [0.9, 0.8, 0.2], [0.7, 0.2, 0.6], [0.92, 0.9, 0.85]];
  let top = pick(BRIGHT), bot = kind === 1 ? pick(BRIGHT) : pick([[0.18, 0.18, 0.22], [0.35, 0.3, 0.22], [0.25, 0.3, 0.4]]), cap = [0.06, 0.05, 0.05];
  if (kind === 0 && rnd() < 0.6) cap = [[0.1, 0.45, 0.3], [0.65, 0.12, 0.15], [0.2, 0.3, 0.6]][Math.floor(rnd() * 3)];    // Himachali topi
  if (kind === 2) { top = [0.55, 0.08, 0.1]; bot = [0.5, 0.07, 0.09]; cap = [0.12, 0.1, 0.1]; }
  if (kind === 3) { top = [0.98, 0.5, 0.08]; bot = [0.95, 0.45, 0.05]; cap = [0.98, 0.55, 0.1]; }
  c[o] = top[0]; c[o + 1] = top[1]; c[o + 2] = top[2]; c[o + 3] = bot[0]; c[o + 4] = bot[1]; c[o + 5] = bot[2]; c[o + 6] = cap[0]; c[o + 7] = cap[1]; c[o + 8] = cap[2];
  pp.alive[i] = 1;
}
function spawnAnimal(i, g, rnd) {
  if (!lifeSpot(g, rnd)) return;
  const zone = lifeZone(_sp[0], _sp[1]);
  const r = rnd();
  const desert = desertAt(_sp[0], _sp[1]);
  let kind = desert ? (r < 0.6 ? 6 : r < 0.8 ? 1 : r < 0.92 ? 0 : 2) : zone === 1 ? (r < 0.45 ? 5 : r < 0.75 ? 0 : 2) : zone === 2 ? (r < 0.5 ? 3 : r < 0.85 ? 4 : 2) : (r < 0.35 ? 0 : r < 0.65 ? 1 : r < 0.85 ? 2 : 4);
  an.kind[i] = kind; an.x[i] = an.hx[i] = an.tx[i] = _sp[0]; an.z[i] = an.hz[i] = an.tz[i] = _sp[1];
  an.h[i] = rnd() * 6.283; an.ph[i] = rnd() * 6; an.wait[i] = rnd() * 5; an.mood[i] = 0; an.spd[i] = 0; an.hop[i] = 0;
  an.shade[i] = rnd(); an.alive[i] = 1;
}

function lifeReset() { pp.alive.fill(0); an.alive.fill(0); people.greet = 0; }

// steer a walker toward (tx,tz): returns distance left
function walkTo(x, z, h, tx, tz, spd, dt, o) {
  const dx = tx - x, dz = tz - z, d = Math.hypot(dx, dz);
  if (d < 0.3) { o[0] = x; o[1] = z; o[2] = h; return d; }
  const want = Math.atan2(dx, dz); let dh = want - h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
  const nh = h + Math.max(-dt * 4, Math.min(dt * 4, dh));
  const step = Math.min(d, spd * dt);
  o[0] = x + Math.sin(nh) * step; o[1] = z + Math.cos(nh) * step; o[2] = nh;
  const y0 = lifeY(x, z), y1 = lifeY(o[0], o[1]);
  if (!(y1 <= (y0 === y0 ? y0 : y1) + 0.9)) { o[0] = x; o[1] = z; return 0; }   // a wall, a building or a sheer step: stop, and pick somewhere else to go
  return d;
}
const _w = new Float64Array(3);

function lifeStep(g, r, dt) {
  const agl = g.py - drawnHeight(g.px, g.pz);
  const low = g.state === 'walking' || g.state === 'vehicle' || g.state === 'inflating' || g.state === 'landed' || agl < 260;
  people.active = low && !(g.state === 'vehicle' && g.veh === VEH.HELI && agl > 120);
  if (!people.active) { lifeReset(); return; }
  const rnd = r.rng || Math.random;
  const onFoot = g.state === 'walking' && !(typeof MD !== 'undefined' && MD.in);   // the rooms lie deep under their doors (mandir.js): nobody out there can reach you inside
  const vsp = g.state === 'vehicle' ? Math.abs(g.vspd || 0) + Math.hypot(g.hvx || 0, g.hvz || 0) : onFoot ? Math.abs(g.walkV || 0) : 0;
  const ground = onFoot || (g.state === 'vehicle' && g.veh !== VEH.HELI);
  // spawn a few per second, recycle the ones far away
  people.spawnT -= dt;
  for (let i = 0; i < PP_N; i++) if (pp.alive[i] && Math.hypot(pp.x[i] - g.px, pp.z[i] - g.pz) > 420) pp.alive[i] = 0;
  for (let i = 0; i < AN_N; i++) if (an.alive[i] && Math.hypot(an.x[i] - g.px, an.z[i] - g.pz) > 420) an.alive[i] = 0;
  if (people.spawnT <= 0) {
    people.spawnT = 0.12;
    for (let i = 0; i < PP_N; i++) if (!pp.alive[i]) { spawnPerson(i, g, rnd); break; }
    for (let i = 0; i < AN_N; i++) if (!an.alive[i]) { spawnAnimal(i, g, rnd); break; }
  }
  // people
  let nearP = -1, nearD = 4;
  for (let i = 0; i < PP_N; i++) {
    if (!pp.alive[i]) continue;
    const dx = g.px - pp.x[i], dz = g.pz - pp.z[i], d = Math.hypot(dx, dz);
    pp.hop[i] = Math.max(0, pp.hop[i] - dt);
    // a vehicle bearing down: jump aside
    if (ground && !onFoot && d < 3.2 && vsp > 4 && pp.hop[i] <= 0) {
      pp.hop[i] = 0.6; const s = (dx * Math.cos(g.heading) - dz * Math.sin(g.heading)) > 0 ? -1 : 1;
      pp.x[i] += Math.cos(g.heading) * s * 3; pp.z[i] -= Math.sin(g.heading) * s * 3;
      award(r, -50, 'Careful — nearly hit someone!'); r.ev |= EV.MISS; continue;
    }
    pp.look[i] = d < 22 ? 1 : 0;
    if (pp.look[i]) {          // turn to watch you, wave when you come close or fly over low
      const want = Math.atan2(dx, dz); let dh = want - pp.h[i]; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      pp.h[i] += Math.max(-dt * 3, Math.min(dt * 3, dh));
      pp.wave[i] = Math.min(1, pp.wave[i] + dt * 3);
      pp.spd[i] = 0;
      if (onFoot && d < nearD) { nearD = d; nearP = i; }
      continue;
    }
    pp.wave[i] = Math.max(0, pp.wave[i] - dt * 2);
    if (pp.wait[i] > 0) { pp.wait[i] -= dt; pp.spd[i] = 0; continue; }
    const left = walkTo(pp.x[i], pp.z[i], pp.h[i], pp.tx[i], pp.tz[i], pp.kind[i] === 4 ? 1.5 : 1.1, dt, _w);
    pp.x[i] = _w[0]; pp.z[i] = _w[1]; pp.h[i] = _w[2]; pp.ph[i] += dt * 6.5; pp.spd[i] = 1;
    if (left < 0.5) { // pick a new stroll target near home, then stand a while
      const a = rnd() * 6.283, rr = 4 + rnd() * 22; pp.tx[i] = pp.hx[i] + Math.cos(a) * rr; pp.tz[i] = pp.hz[i] + Math.sin(a) * rr;
      if (slopeAt(pp.tx[i], pp.tz[i]) > 0.4 || inGanga(pp.tx[i], pp.tz[i])) { pp.tx[i] = pp.hx[i]; pp.tz[i] = pp.hz[i]; }
      pp.wait[i] = 2 + rnd() * 6;
    }
  }
  // E greets the nearest person (before places take the key)
  if (onFoot && r.interact && nearP >= 0) {
    r.interact = false;
    const k = pp.kind[nearP];
    if (!pp.greeted[nearP]) {
      pp.greeted[nearP] = 1; people.greet++;
      // villagers and children greet you in the place's own language (learn.js: the Bhasha phrasebook)
      const own = k !== 2 && k !== 3 && typeof bhashaGreet === 'function' ? bhashaGreet(worldOf(g.px, g.pz), r, nearP * 131 + people.greet) : null;
      const line = own !== null ? own || '🗣 They greet you in their language…' : k === 2 ? 'Tashi delek!' : k === 3 ? 'Har Har Gange!' : k === 4 ? 'The child waves back, giggling' : 'Namaste!';
      award(r, 75, line); r.ev |= EV.SHRINE; r.coins++;
      if (people.greet % 5 === 0) { award(r, 300, line + ' · ' + people.greet + ' friends made'); r.coins += 3; }
    } else { award(r, 0, k === 3 ? 'The sadhu smiles and blesses you' : 'They wave again'); }
    pp.wave[nearP] = 1;
  }
  // animals
  for (let i = 0; i < AN_N; i++) {
    if (!an.alive[i]) continue;
    const kind = an.kind[i], D = AN_DIM[kind];
    const dx = an.x[i] - g.px, dz = an.z[i] - g.pz, d = Math.hypot(dx, dz);
    an.hop[i] = Math.max(0, an.hop[i] - dt);
    if (ground && !onFoot && d < D[0] + 1.6 && vsp > 4 && an.hop[i] <= 0 && g.py - drawnHeight(an.x[i], an.z[i]) < 3.5) { // ran into it (on the ground: a plane or jet passing over does not)
      an.hop[i] = 0.8; an.mood[i] = 4;
      award(r, -80, 'Mind the ' + AN_NAME[kind] + '!'); r.ev |= EV.MISS; r.shake = Math.max(r.shake, 0.5);
      if (g.vspd !== undefined) g.vspd *= 0.4;
    }
    let speed = 0;
    if (kind === 2 && d < 40 && (onFoot || ground)) {
      // dogs trot over and follow you at heel; walking on foot they get a pat with E
      const fx = g.px - Math.sin(g.heading) * 2.5 + Math.cos(g.heading) * 1.2, fz = g.pz - Math.cos(g.heading) * 2.5 - Math.sin(g.heading) * 1.2;
      const left = walkTo(an.x[i], an.z[i], an.h[i], fx, fz, Math.min(D[5], 1.5 + vsp * 1.1), dt, _w);
      if (left > 0.6) { an.x[i] = _w[0]; an.z[i] = _w[1]; an.h[i] = _w[2]; speed = left > 3 ? 2 : 1; }
      if (onFoot && r.interact && d < 3) { r.interact = false; award(r, 60, 'Good dog! It wags its tail'); r.ev |= EV.SHRINE; an.mood[i] = 2; }
      if (an.mood[i] > 0) an.mood[i] -= dt;
    } else if (kind === 5 && onFoot && d < 18 && !utsOn()) {   // not during a festival (utsav.js)
      // monkeys come for your coins: jump (Space) to scare them off
      if (g.air > 0 && d < 8) { an.mood[i] = 3; }
      if (an.mood[i] > 0) { // scared: scamper off
        an.mood[i] -= dt; const left = walkTo(an.x[i], an.z[i], an.h[i], an.x[i] + dx / (d || 1) * 20, an.z[i] + dz / (d || 1) * 20, D[5], dt, _w);
        an.x[i] = _w[0]; an.z[i] = _w[1]; an.h[i] = _w[2]; speed = 2; void left;
      } else {
        const left = walkTo(an.x[i], an.z[i], an.h[i], g.px, g.pz, D[5] * 0.8, dt, _w);
        an.x[i] = _w[0]; an.z[i] = _w[1]; an.h[i] = _w[2]; speed = 2;
        if (left < 1.2) {
          if (r.coins > 0) { r.coins--; award(r, -30, 'A monkey snatched a coin! (Space scares them)'); } else award(r, 0, 'The monkey finds your pockets empty');
          r.ev |= EV.MISS; an.mood[i] = 4;
        }
      }
    } else if (D[6] > 0 && d < D[6] && (onFoot || vsp > 2 || g.state === 'flying')) {
      an.mood[i] = 2.5;   // startled
    }
    if (an.mood[i] > 0 && kind !== 2 && kind !== 5) {
      an.mood[i] -= dt;
      const ax = an.x[i] + dx / (d || 1) * 30, az = an.z[i] + dz / (d || 1) * 30;
      walkTo(an.x[i], an.z[i], an.h[i], ax, az, D[5], dt, _w);
      if (slopeAt(_w[0], _w[1]) < 0.55 && !inGanga(_w[0], _w[1])) { an.x[i] = _w[0]; an.z[i] = _w[1]; }
      an.h[i] = _w[2]; speed = 2;
      if (an.mood[i] <= 0) { an.hx[i] = an.x[i]; an.hz[i] = an.z[i]; an.tx[i] = an.x[i]; an.tz[i] = an.z[i]; an.wait[i] = 3; }
    } else if (speed === 0) {
      if (an.wait[i] > 0) an.wait[i] -= dt;   // grazing
      else {
        const left = walkTo(an.x[i], an.z[i], an.h[i], an.tx[i], an.tz[i], D[4], dt, _w);
        an.x[i] = _w[0]; an.z[i] = _w[1]; an.h[i] = _w[2]; speed = 1;
        if (left < 0.4) { const a = rnd() * 6.283, rr = 3 + rnd() * 14; an.tx[i] = an.hx[i] + Math.cos(a) * rr; an.tz[i] = an.hz[i] + Math.sin(a) * rr; an.wait[i] = 3 + rnd() * 8; }
      }
    }
    an.spd[i] = speed; an.ph[i] += dt * (speed === 2 ? 11 : speed === 1 ? 5 : 0);
  }
}

// ---- drawing (the bodies and how they walk: bodies.js) ----
const AN_COL = [[0.88, 0.85, 0.8], [0.5, 0.36, 0.24], [0.62, 0.46, 0.28], [0.2, 0.14, 0.1], [0.93, 0.91, 0.85], [0.55, 0.48, 0.4], [0.78, 0.61, 0.4]];
function writePeople(g, k, time) {
  if (!people.active) return k;
  for (let i = 0; i < PP_N; i++) {
    if (!pp.alive[i]) continue;
    const x = pp.x[i], z = pp.z[i];
    if (Math.hypot(x - g.px, z - g.pz) > 330) continue;
    const ly = lifeY(x, z); if (ly !== ly) { pp.alive[i] = 0; continue; }   // pushed into a wall: gone, a new one comes
    const y = ly + (pp.hop[i] > 0 ? Math.sin(pp.hop[i] / 0.6 * Math.PI) * 0.6 : 0);
    const kind = pp.kind[i], s = kind === 4 ? 0.64 : 1, o = i * 9, C = j => [pp.c[o + j], pp.c[o + j + 1], pp.c[o + j + 2]], top = C(0), low = C(3), cap = C(6);
    const head = kind === 1 ? 'headw' : kind === 2 ? 'headm' : kind === 3 ? 'heads' : kind === 0 && cap[0] + cap[1] + cap[2] > 0.2 ? 'headcap' : 'head';
    person({ head, top, low, cap, skirt: kind === 1 ? 'skirt' : kind === 2 || kind === 3 ? 'robe' : '', shawl: kind === 2 || kind === 3 ? top.map(v => v * 0.85) : null },
      x, y, z, pp.h[i], pp.ph[i], pp.spd[i] > 0 ? (kind === 4 ? 0.5 : 0.29) * Math.min(1, pp.spd[i]) : 0, s, pp.wave[i] > 0.05 ? pp.wave[i] : 0, time);
    if (env.night > 0.3 && i % 3 === 0) sprite(k++, x + Math.cos(pp.h[i]) * 0.3 * s + Math.sin(pp.h[i]) * 0.15, y + 0.75 * s, z - Math.sin(pp.h[i]) * 0.3 * s + Math.cos(pp.h[i]) * 0.15, 0.13, 1, 0.7, 0.3, 5);  // lantern
  }
  for (let i = 0; i < AN_N; i++) {
    if (!an.alive[i]) continue;
    const x = an.x[i], z = an.z[i];
    if (Math.hypot(x - g.px, z - g.pz) > 330) continue;
    const kind = an.kind[i], B = BEASTS[AN_NAME[kind]], sh = an.shade[i], run = an.spd[i] === 2, go = an.spd[i] > 0;
    const ly = lifeY(x, z); if (ly !== ly) { an.alive[i] = 0; continue; }   // pushed into a wall: gone, a new one comes
    const y = ly + (an.hop[i] > 0 ? Math.sin(an.hop[i] / 0.8 * Math.PI) * 0.8 : 0);
    const c = kind === 0 && sh >= 0.5 ? [0.45, 0.3, 0.18] : kind === 1 && sh < 0.4 ? [0.14, 0.12, 0.11] : AN_COL[kind];
    an.eat[i] += ((go ? 0 : 1) - an.eat[i]) * 0.06;   // grazing animals put their head down while they stand
    beast(AN_NAME[kind], x, y, z, an.h[i], an.ph[i], go ? stride(AN_DIM[kind][run ? 5 : 4], run ? 11 : 5, B.hip[0][1]) : 0, kind === 2 ? (an.mood[i] > 0 ? 0.25 : 0) : (B.graze || 0) * an.eat[i], c, 1, time, tiltAt(x, z, an.h[i], B.hip[0][2]));
  }
  return k;
}
