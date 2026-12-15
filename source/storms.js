// ---- regional weather: storm cells that live in one place, not everywhere at once ----
// Each world has a climate (Meghalaya and the coasts are wet, the Rann and Ladakh are dry; the monsoon doubles it).
// A cell grows, peaks and dies over 8-15 minutes while drifting downwind. Near it the weather is the storm's:
// rain, low cloud, gusts and lightning, while the next valley can stay sunny. In the air it is both bait and danger:
// strong lift along the leading edge pulls you up toward the cloud, the rain core underneath sinks you hard.
// DOM-free (runs in node for the tests); drawing is writeStorms(), called with the other actors.

const STORM_MAX = 3;
const storm = {
  cells: [],          // { x, z, r, age, life, peak, vx, vz, seed, boltT, bolt }
  spawnT: 60,         // seconds to the next chance of a new cell
  rng: Math.random,   // tests swap in a seeded one
  // local weather at the pilot, folded into env by envApply()
  rain: 0, cloud: 0, fog: 0, gust: 0,
  near: -1, nearD: 1e9, nearDir: '', warnLevel: 0,
  thunderQ: [],       // pending thunder claps: [seconds until heard, where the bolt fell x, z]
};

// how stormy a world is, 0 (desert) .. 1 (monsoon coast)
const STORM_WET = { 'Shimla': 0.55, 'McLeod Ganj': 0.8, 'Kasol': 0.5, 'Khajjiar': 0.6, 'Nainital': 0.6, 'Mussoorie': 0.65, 'Auli': 0.4, 'Haridwar': 0.5, 'Gulmarg': 0.45, 'Dal Lake': 0.35, 'Pahalgam': 0.4, 'Vaishno Devi': 0.5, 'Nubra Valley': 0.04, 'Tso Moriri': 0.04, 'Prayagraj Sangam': 0.45,
  'Munnar': 0.85, 'Ooty': 0.6, 'Mysuru Palace': 0.5, 'Kanyakumari': 0.6, 'Mahabalipuram': 0.6, 'Udaipur': 0.3, 'Kamshet': 0.8, 'Mount Abu': 0.35, 'Ajanta Caves': 0.5, 'Khajuraho': 0.45, 'Pachmarhi': 0.6, 'Puri': 0.75, 'Bodh Gaya': 0.5, 'Gangtok': 0.85, 'Tawang': 0.65,
  'HITEC City': 0.45, 'Cyber City Gurugram': 0.3, 'Electronic City': 0.55, 'Marina Beach': 0.65, 'Lonavala': 0.95, 'Coorg': 0.9, 'Kodaikanal': 0.7, 'Mahabaleshwar': 0.95, 'Goa Beaches': 0.85, 'Jog Falls': 0.95,
  'Chittorgarh': 0.35, 'Kumbhalgarh': 0.4, 'Ranthambore Fort': 0.4, 'Sanchi': 0.5, 'Statue of Unity': 0.6, 'Dholavira Citadel': 0.2, 'Puducherry': 0.65, 'Chilika': 0.7, 'Gokarna': 0.9, 'Majuli': 0.9, 'Loktak Lake': 0.8, 'Ziro': 0.85, 'Jim Corbett': 0.8,
  'Bhangarh Fort': 0.35, 'Agrasen ki Baoli': 0.45, 'Dumas Beach': 0.65, 'Wonderla': 0.6, 'Imagicaa': 0.9, 'EsselWorld': 0.85, 'Statue of Equality': 0.5, 'Adiyogi': 0.55, 'Statue of Belief': 0.4, 'Howrah Bridge': 0.8, 'Atal Setu': 0.85, 'Bogibeel Bridge': 0.9, 'Rock Garden': 0.5, 'Gol Gumbaz': 0.3, 'Lepakshi': 0.3,
  'Living Root Bridges': 1, 'Kerala Backwaters': 0.95, 'Sundarbans': 0.9, 'Dudhsagar Falls': 0.95, 'Varkala Cliff': 0.8, 'Darjeeling Hills': 0.75, 'Spiti Valley': 0.05, 'Kaziranga': 0.85,
  'Andaman Islands': 0.85, 'Gateway of India': 0.7, 'Thumba': 0.75, 'Kulasekarapattinam': 0.6, 'Konark Sun Temple': 0.6,
  'Rann of Kutch': 0.08, 'Jaisalmer Fort': 0.06, 'Pangong Tso': 0.05, 'Nageshwar': 0.18, 'Somnath': 0.25, 'Hawa Mahal': 0.25,
  'Himachal': 0.55, 'Uttarakhand': 0.5, 'Kashi': 0.35 };
function stormClimate(x, z) {
  const w = WORLDS[worldOf(x, z)];
  let c = w && STORM_WET[w.name] !== undefined ? STORM_WET[w.name] : 0.4;
  if (typeof dryAt === 'function' && x > -25000) c *= 1 - 0.85 * Math.min(1, dryAt(x, z));   // the cold desert beyond the passes
  const si = typeof season !== 'undefined' ? season.i : 0;
  return c * (si === 2 ? 2 : si === 3 ? 0.5 : si === 1 ? 1.2 : 0.9);                         // Varsha doubles, Shishir halves
}
// strength 0..1 through a cell's life: builds for the first third, holds, then rains itself out
function stormPhase(c) {
  const t = c.age / c.life; if (t <= 0 || t >= 1) return 0;
  if (t < 0.35) { const u = t / 0.35; return u * u * (3 - 2 * u); }
  return t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
}

function stormReset() { storm.cells.length = 0; storm.spawnT = 60; storm.rain = storm.cloud = storm.fog = storm.gust = 0; storm.near = -1; storm.warnLevel = 0; storm.thunderQ.length = 0; }

// a new cell a few km away, upwind of the pilot so it comes toward them, inside the same world
function stormSpawn(x, z, force) {
  const R = storm.rng, w0 = worldOf(x, z);
  for (let tries = 0; tries < 8; tries++) {
    const a = R() * Math.PI * 2, d = force ? 2500 + R() * 1500 : 4000 + R() * 3500;
    const cx = x + Math.sin(a) * d, cz = z + Math.cos(a) * d;
    if (worldOf(cx, cz) !== w0) continue;
    if (x < -80000) { const S = SITES[siteIdx(x, z)]; if (Math.abs(cx - S.cx) > 6500 || Math.abs(cz - S.cz) > 6500) continue; }
    // drift: toward the pilot's side of the sky, 2-5 m/s, so a storm is something you watch arrive
    const sp = 2 + R() * 3, dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1, wob = (R() - 0.5) * 1.2;
    const vx = (dx / l * Math.cos(wob) - dz / l * Math.sin(wob)) * sp, vz = (dz / l * Math.cos(wob) + dx / l * Math.sin(wob)) * sp;
    const c = { x: cx, z: cz, r: 900 + R() * 700, age: force ? 200 : 0, life: 480 + R() * 420, peak: 0.75 + R() * 0.25, vx, vz, seed: R() * 1000, boltT: 4 + R() * 6, bolt: 0, bx: 0, bz: 0 };
    storm.cells.push(c);
    return c;
  }
  return null;
}

// vertical air from the storms (m/s, + up): inflow lift along the edge, a sinking rain core
function stormLift(x, y, z) {
  let v = 0;
  for (let i = 0; i < storm.cells.length; i++) {
    const c = storm.cells[i], p = stormPhase(c) * c.peak; if (p <= 0.01) continue;
    const d = Math.hypot(x - c.x, z - c.z), r = c.r;
    if (d > r * 2.6) continue;
    const base = stormBase(c);
    // core: rain-cooled air pouring down, strongest near the ground under the cloud
    v -= 6.5 * p * Math.exp(-(d * d) / (r * r * 0.36));
    // inflow: a ring of rising air just outside the rain, stronger with height (cloud suck) and only below the base
    const ring = Math.exp(-Math.pow((d - r * 1.35) / (r * 0.45), 2));
    const hk = Math.min(1.6, Math.max(0.3, 1 - (base - y) / 2500)) * (y > base + 300 ? 0.2 : 1);
    v += 4.2 * p * ring * hk;
  }
  return v;
}
// cloud base over a cell: well above the ground under it
function stormBase(c) { return Math.max(terrainHeight(c.x, c.z) + 1400, 2400); }

function stormStep(dt, px, py, pz) {
  const R = storm.rng;
  // drift, age, die
  for (let i = storm.cells.length - 1; i >= 0; i--) {
    const c = storm.cells[i];
    c.age += dt; c.x += c.vx * dt; c.z += c.vz * dt;
    if (c.age >= c.life || Math.hypot(c.x - px, c.z - pz) > 30000 || worldOf(c.x, c.z) !== worldOf(px, pz)) storm.cells.splice(i, 1);
  }
  // new cells, more often in wet places
  storm.spawnT -= dt;
  if (storm.spawnT <= 0) {
    const clim = stormClimate(px, pz);
    storm.spawnT = 120 + R() * 180;   // a chance every 2-5 minutes: about 4-5 storms an hour in Meghalaya, hardly any in the Rann
    if (storm.cells.length < STORM_MAX && R() < clim * 0.38 * (typeof wxStormMul === 'function' ? wxStormMul() : 1)) stormSpawn(px, pz, false);   // the briefing's storm risk: afternoons on strong days
  }
  // the weather here: the strongest nearby cell decides
  let rain = 0, cloud = 0, gust = 0, nd = 1e9, ni = -1;
  for (let i = 0; i < storm.cells.length; i++) {
    const c = storm.cells[i], p = stormPhase(c) * c.peak, d = Math.hypot(px - c.x, pz - c.z), r = c.r;
    if (d - r < nd) { nd = d - r; ni = i; }
    rain = Math.max(rain, p * sstepJ(r * 1.25, r * 0.55, d));
    cloud = Math.max(cloud, p * sstepJ(r * 3.2, r * 1.0, d));
    gust = Math.max(gust, p * sstepJ(r * 2.6, r * 0.9, d) * 2.2);
    // lightning in a mature cell: a bolt somewhere under it; thunder arrives at the speed of sound
    if (p > 0.6) {
      c.boltT -= dt; c.bolt = Math.max(0, c.bolt - dt * 4);
      if (c.boltT <= 0) {
        c.boltT = 3 + R() * 9 / p; c.bolt = 1;
        const a = R() * 6.283, rr = R() * r * 0.6; c.bx = c.x + Math.cos(a) * rr; c.bz = c.z + Math.sin(a) * rr; c.bseed = R() * 100;
        const dist = Math.hypot(px - c.bx, pz - c.bz);
        if (dist < 12000) storm.thunderQ.push([dist / 340, c.bx, c.bz]);
        if (dist < r * 1.5 && typeof env !== 'undefined') env.flash = Math.max(env.flash, 1 - dist / (r * 1.5));
      }
    }
  }
  const k = Math.min(1, dt * 0.6);   // ease, so walking out of the rain is a gradual thing
  storm.rain += (rain - storm.rain) * k; storm.cloud += (cloud - storm.cloud) * k; storm.gust += (gust - storm.gust) * k;
  storm.fog = storm.rain * 0.55;
  storm.near = ni; storm.nearD = Math.max(0, nd);
  if (ni >= 0) { const c = storm.cells[ni], b = Math.atan2(c.x - px, c.z - pz); storm.nearDir = compass8(b); }
  // thunder
  for (let i = storm.thunderQ.length - 1; i >= 0; i--) {
    const q = storm.thunderQ[i]; q[0] -= dt;
    if (q[0] <= 0) { storm.thunderQ.splice(i, 1); if (typeof sfx === 'function') sfx('thunder', [q[1], q[2]]); }
  }
  // warnings: 1 = storm about (within 6 km), 2 = close (within 1.5 km), 3 = inside the rain
  const lvl = ni < 0 || stormPhase(storm.cells[ni]) < 0.25 ? 0 : storm.rain > 0.5 ? 3 : storm.nearD < 1500 ? 2 : storm.nearD < 6000 ? 1 : 0;
  const up = lvl > storm.warnLevel; storm.warnLevel = lvl;
  return up ? lvl : 0;   // a new, worse warning level (for a toast / the crew's radio)
}
function sstepJ(a, b, x) { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
// heading in the game's convention (atan2(dx, dz), +z north, +x east)
function compass8(b) { return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][((Math.round(b / (Math.PI / 4)) % 8) + 8) % 8]; }
function stormLabel() {
  if (storm.near < 0 || storm.warnLevel === 0) return '';
  if (storm.warnLevel === 3) return '⛈ In the storm — heavy sink, get out';
  return '⛈ Storm ' + (storm.nearD / 1000).toFixed(1) + ' km ' + storm.nearDir;
}

// ---- drawing: the cloud itself is soft puffs for the cloud pipeline (writeStormPuffs); the rain curtain and the
// odd bolt are actors (writeStorms) ----
const STORM_PUFF_MAX = 720;
const _puffs = [];
// a soft puff of coloured powder, smoke, dust or spray for this frame: s its radius in metres, al how thick (0-1), seed its shape
const PUFFS = [];
let PUFF_MARKS = 0;   // marks on the ground have their own share of the puffs
function puff(x, y, z, s, cr, cg, cb, al, seed) { if (PUFFS.length - PUFF_MARKS < 400 && al > 0.01) PUFFS.push([x, y, z, s, s * 2, 0, al, seed || 0, 0, cr, cg, cb]); }
// a flame (kind 6), and a mark pressed into the ground (kind 4 a print, 5 a length of track): yaw, half width and half length,
// the slope it lies on, metres along the track, surface (0 soil, 1 sand, 2 snow) + 4 x shape
function flame(x, y, z, s, cr, cg, cb, al, seed) { if (PUFFS.length - PUFF_MARKS < 460 && al > 0.01) PUFFS.push([x, y, z, s, s * 2, 0, al, seed || 0, 0, cr, cg, cb, 6]); }
function groundMark(kind, x, y, z, yaw, hw, hl, sx, sz, m, code, al) { PUFF_MARKS++; PUFFS.push([x, y, z, hw, hl, code, al, m, 0, yaw, sx, sz, kind]); }
function writeStormPuffs(out) {
  _puffs.length = 0;
  for (let i = 0; i < storm.cells.length; i++) {
    const c = storm.cells[i], p = stormPhase(c) * c.peak; if (p < 0.05) continue;
    if (Math.hypot(c.x - camX, c.z - camZ) > 30000) continue;
    const base = stormBase(c), top = base + 1800 + 6500 * p, r = c.r, add = (x, y, z, hw, H, lum, al, sd) => _puffs.push([x, y, z, hw, H, lum, al, sd]);
    // the dark base deck
    for (let j = 0; j < 8; j++) {
      const a = j * 0.785 + c.seed, rr = r * 0.55 * envHash(c.seed + j + 700);
      add(c.x + Math.cos(a) * rr, base + 250, c.z + Math.sin(a) * rr, r * 1.5, 1000, 0.28 + 0.06 * envHash(c.seed + j), Math.min(1, p * 2), c.seed + j);
    }
    // the tower: puffs climbing, paler with height
    for (let j = 0; j < 22; j++) {
      const t = j / 21, h1 = envHash(c.seed + j), h2 = envHash(c.seed + j + 50), h3 = envHash(c.seed + j + 90);
      const a = h2 * 6.283, rr = r * 0.6 * (1 - t * 0.3) * h1, hw = r * (1.2 + 0.35 * h3) * (0.6 + 0.4 * p);
      add(c.x + Math.cos(a) * rr, base + 450 + t * (top - base - 700), c.z + Math.sin(a) * rr, hw, hw * 1.5, 0.34 + t * 0.55, 1, c.seed + j + 20);
    }
    // the rain shaft: a soft grey veil from the base to the ground
    if (p > 0.3) for (let j = 0; j < 5; j++) {
      const a = j * 1.257 + c.seed, rr = r * 0.3 * envHash(c.seed + j + 800), x = c.x + Math.cos(a) * rr, z = c.z + Math.sin(a) * rr;
      const gy = terrainHeight(x, z), H = base - gy;
      add(x, (base + gy) * 0.5 + 100, z, r * (0.45 + 0.12 * envHash(c.seed + j + 830)), H * 1.9, 0.36, 0.55 * p, c.seed + j + 90);
    }
    if (p > 0.45) {   // the anvil: a flat pale spread at the top, pushed downwind
      const sp = Math.hypot(c.vx, c.vz) || 1, ax = c.vx / sp, az = c.vz / sp;
      for (let j = 0; j < 10; j++) {
        const h1 = envHash(c.seed + j + 200), h2 = envHash(c.seed + j + 260), a = h1 * 6.283, rr = r * (0.4 + h2 * 1.2) * p;
        add(c.x + Math.cos(a) * rr + ax * r * p, top - 200 + h2 * 250, c.z + Math.sin(a) * rr + az * r * p, r * 1.7, 800, 0.88, 0.9, c.seed + j + 60);
      }
    }
  }
  for (const q of PUFFS) _puffs.push(q); PUFFS.length = PUFF_MARKS = 0;
  // far ones first, so the blending stacks properly (too many: the farthest are left out)
  for (const q of _puffs) q[8] = (q[0] - camX) * (q[0] - camX) + (q[1] - camY) * (q[1] - camY) + (q[2] - camZ) * (q[2] - camZ);
  _puffs.sort((a, b) => b[8] - a[8]);
  const n = Math.min(STORM_PUFF_MAX, _puffs.length);
  for (let i = 0; i < n; i++) {
    const q = _puffs[_puffs.length - n + i], o = i * 12, soft = q.length > 9;
    out[o] = q[0]; out[o + 1] = q[1]; out[o + 2] = q[2]; out[o + 3] = soft ? q[9] : 0;
    out[o + 4] = q[3]; out[o + 5] = q[4]; out[o + 6] = soft ? q[10] : 0; out[o + 7] = soft ? q[11] : 0;
    out[o + 8] = q[7] % 97; out[o + 9] = q[5]; out[o + 10] = q[6]; out[o + 11] = soft ? q[12] || 2 : 1;
  }
  return n;
}
function writeStorms(g, k, time) {
  for (let i = 0; i < storm.cells.length; i++) {
    const c = storm.cells[i], p = stormPhase(c) * c.peak; if (p < 0.05) continue;
    const dCam = Math.hypot(c.x - camX, c.z - camZ); if (dCam > 26000) continue;
    const base = stormBase(c), top = base + 1800 + 6500 * p, r = c.r;
    // a bolt: a jagged bright line from the base to the ground, there for a moment
    if (c.bolt > 0.3) {
      let x0 = c.bx, z0 = c.bz, y0 = base;
      const gy = terrainHeight(c.bx, c.bz), segs = 7;
      for (let s = 1; s <= segs; s++) {
        const t = s / segs, h = envHash(c.bseed + s);
        const x1 = c.bx + (h - 0.5) * 260 * (1 - t), z1 = c.bz + (envHash(c.bseed + s + 9) - 0.5) * 260 * (1 - t), y1 = base + (gy - base) * t;
        putActor(k++, x0, y0, z0, 4, x1, y1, z1, 9, 0.85, 0.9, 1.0, 9 * c.bolt, 9, 0);
        x0 = x1; y0 = y1; z0 = z1;
      }
    }
  }
  return k;
}
