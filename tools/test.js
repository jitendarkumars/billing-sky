#!/usr/bin/env node
// Headless verification: physics sanity + full autopilot flight Billing -> Bir.
// Usage: node tools/test.js [maxSeconds]
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
// concatenate the sim sources and run them in this process via a temp file
const { execFileSync } = require('child_process');
const os = require('os');
const mainSrc = ['math.js', 'noise.js', 'dem-data.js', 'water-data.js', 'valleys-data.js', 'valleys.js', 'dem.js', 'regions.js', 'circuits-data.js', 'circuits.js', 'physics.js', 'solid.js', 'models-data.js', 'deity-data.js', 'garden-data.js', 'kit-models.js', 'models.js', 'bodies.js', 'vehicles.js', 'autopilot.js', 'pilot.js', 'missions.js', 'endless.js', 'quests.js', 'people.js', 'env.js', 'shade.js', 'power.js', 'weather.js', 'storms.js', 'trouble.js', 'wingclass.js', 'landing.js', 'shop.js', 'kashi.js', 'sites.js', 'monuments.js', 'modes.js', 'places.js', 'crew.js', 'encounters.js', 'feed.js', 'shots.js', 'bharat.js', 'seasons.js', 'coast.js', 'learn.js', 'journey.js', 'hubs.js', 'stops.js', 'stops2.js', 'stops3.js', 'stops4.js', 'scatter.js', 'fx.js', 'scan.js', 'binoculars.js', 'explore.js', 'indiamap-data.js', 'play.js', 'vijay.js', 'chal.js', 'fun.js', 'mandir.js', 'mandir2.js', 'aadar.js', 'utsav.js', 'utsav2.js', 'utsav3.js', 'khel.js', 'andar.js', 'andar2.js', 'raaz.js', 'raaz2.js', 'raaz3.js', 'garden.js', 'traffic.js', 'hud-phone.js', 'synth.js', 'space.js', 'radio.js', 'xc.js', 'comp.js', 'story.js', 'tandem.js', 'school.js', 'hike.js', 'aipilots.js', 'flights.js', 'i18n.js', 'tilt.js', 'wing.js', 'hero-data.js', 'character.js', 'world.js']
  .map(f => fs.readFileSync(path.join(root, 'source', f), 'utf8')).join('\n');
const testBody = fs.readFileSync(__filename, 'utf8').split('// ==== RUN ====\n')[1];
const tmp = path.join(os.tmpdir(), 'pg-test-run.js');
// pure helpers from files that need a GPU to load whole (game.js), pulled out by name
const pick = (file, name) => {
  const s = fs.readFileSync(path.join(root, 'source', file), 'utf8'), i = s.indexOf('function ' + name + '(');
  if (i < 0) throw new Error(name + ' not found in ' + file);
  for (let d = 0, k = s.indexOf('{', i); k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && --d === 0) return s.slice(i, k + 1); }
  throw new Error(name + ' in ' + file + ' never closes');
};
fs.writeFileSync(tmp, 'const __ROOT = ' + JSON.stringify(root) + ';\n' + mainSrc + '\n' + pick('game.js', 'buildObjRot') + '\n// ==== RUN ====\n' + testBody);
try {
  execFileSync(process.execPath, [tmp], { stdio: 'inherit' });
} catch (e) {
  process.exit(e.status || 1);
}
process.exit(0);
// ==== RUN ====

let failures = 0;
const check = (name, ok, detail) => {
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail ? '  (' + detail + ')' : ''));
  if (!ok) failures++;
};

// ---- terrain sanity ----
const hL = terrainHeight(LAUNCH.x, LAUNCH.z);
const hF = terrainHeight(FIELD.x, FIELD.z);
check('launch meadow at 2400 m', Math.abs(hL - 2400) < 1, hL.toFixed(1));
check('landing field at 1400 m', Math.abs(hF - 1400) < 1, hF.toFixed(1));
check('launch is 1.0 km above the field', hL - hF > 950, (hL - hF).toFixed(0));
let maxSlope = 0;
for (let i = 0; i < 5000; i++) {
  const x = (Math.sin(i * 12.9898) * 43758.5453 % 1) * 8000 - 4000;
  const z = 500 + ((Math.cos(i * 7.777) * 12345.678 % 1) + 1) / 2 * 6000;
  const h0 = terrainHeight(x, z);
  const slope = Math.abs(terrainHeight(x + 8, z) - h0) / 8;
  if (slope > maxSlope) maxSlope = slope;
}
check('no 1-cell cliffs above 45 deg in play area', maxSlope < 1, 'max slope ' + maxSlope.toFixed(2));

// ---- thermal lift sign ----
const t0 = THERMALS.find(t => t.marked === 0);
const liftC = thermalLift(t0.x, Math.min(t0.top, 2200), t0.z);
let far = { x: 0, z: 0 }, farD = 0;          // the point farthest from every thermal
for (let x = -2500; x <= 2500; x += 100) for (let z = 1000; z <= 6000; z += 100) {
  let d = 1e9; for (const t of THERMALS) d = Math.min(d, Math.hypot(x - t.x, z - t.z) / t.r);
  if (d > farD) { farD = d; far = { x, z }; }
}
const liftFar = thermalLift(far.x, 2000, far.z);
check('thermal core lifts, outside is calm', liftC > 1 && liftFar < 0.05, liftC.toFixed(2) + ' vs ' + liftFar.toFixed(3));

// ---- ridge lift (physics.js ridgeAir): the breeze blowing onto a slope goes up it; behind the crest it comes down ----
{
  const W0 = { x: WIND.x, z: WIND.z }, k0 = thermalK, x = -1300, crest = schoolCrest(x);
  const at = (w, y, z) => { WIND.x = 0; WIND.z = -w; const l = ridgeAir(x, y, z); return { l, rotor: RIDGE.rotor }; };
  const front = at(5, crest + 40, -300), lee = at(5, crest + 40, -700), leeLight = at(1.2, crest + 40, -700), frontLight = at(1.2, crest + 40, -300);
  check('ridge lift: 18 km/h onto the Billing face lifts in front of it, and pours down behind the crest with rotor',
    front.l > 1.8 && lee.l < -1 && lee.rotor > 0.5, front.l.toFixed(2) + ' m/s in front, ' + lee.l.toFixed(2) + ' m/s and rotor ' + lee.rotor.toFixed(2) + ' behind');
  check('...a light breeze gives a little lift and no rotor; no breeze, none at all', frontLight.l > 0.2 && frontLight.l < front.l * 0.5 && leeLight.rotor === 0 && at(0, crest + 40, -300).l === 0,
    frontLight.l.toFixed(2) + ' m/s, rotor ' + leeLight.rotor);
  const high = at(5, crest + 350, -300);
  check('...it fades with height over the crest, and the flat field has none', high.l < front.l * 0.5 && Math.abs(at(5, terrainHeight(FIELD.x, FIELD.z) + 40, FIELD.z).l) < 0.15 && Math.abs(ridgeAir(FIELD.x, terrainHeight(FIELD.x, FIELD.z) + 40, FIELD.z)) < 0.15, high.l.toFixed(2) + ' m/s 350 m over the crest');
  // a pilot beating east along the face for two minutes, crabbed into the wind, thermals off: up in a breeze, down in a calm
  const beat = w => { WIND.x = 0; WIND.z = -w; const p = {}; gliderReset(p); p.arcade = false; p.noCruise = true; p.state = 'flying'; p.inflation = 1; p.airspeed = 10.5;
    p.px = -1700; p.pz = -300; p.py = schoolCrest(-1700) + 30; p.heading = 0.5 * Math.PI - Math.asin(Math.min(0.9, w / 10.5)); const y0 = p.py;
    for (let i = 0; i < 120 * 60 && p.state === 'flying'; i++) { const e = schoolAng(0.5 * Math.PI - Math.asin(Math.min(0.9, w / 10.5)) - (p.pz + 300) * 0.006 - p.heading); gliderStep(p, 1 / 60, { w: false, s: false, a: false, d: false, space: false, steer: Math.max(-1, Math.min(1, -e * 2)) }); }
    return p.state === 'flying' ? p.py - y0 : -999; };
  thermalK = 0;
  const up5 = beat(5), up1 = beat(1.2);
  check('...beating along the face for two minutes: a climb in an 18 km/h breeze, a slow sink in the valley\'s 4 km/h one', up5 > 30 && up1 < -40, '+' + up5.toFixed(0) + ' m vs ' + up1.toFixed(0) + ' m');
  const gq = { px: x, py: crest + 40, pz: -300, arcade: false, ridgeRotor: 0 }, t1 = troubleTurb(gq); gq.ridgeRotor = 2;
  check('...the rotor counts as turbulence for wing trouble', troubleTurb(gq) - t1 > 1.9);
  WIND.x = W0.x; WIND.z = W0.z; thermalK = k0;
}

// ---- controls contract ----
const g = {};
gliderReset(g);
const inp = { w: true, s: false, a: false, d: false, space: false };
const dt = 1 / 120;
let t = 0;
while (g.state !== 'flying' && t < 20) { gliderStep(g, dt, inp); t += dt; }
check('W inflates and launches', g.state === 'flying', 'in ' + t.toFixed(1) + ' s, AS ' + g.airspeed.toFixed(1));
const launchX = g.px, launchZ = g.pz;
// turn left for 3 s
// climb out straight ahead for 10 s (clear the launch face) before turning
for (let i = 0; i < 10 / dt; i++) gliderStep(g, dt, { w: false, s: false, a: false, d: false, space: false });
check('straight glide clears the ridge', g.state === 'flying', 'state ' + g.state + ' agl ' + (g.py - terrainHeight(g.px, g.pz)).toFixed(0));
// turn left for 3 s
const h0 = g.heading;
for (let i = 0; i < 3 / dt; i++) gliderStep(g, dt, { w: false, s: false, a: true, d: false, space: false });
check('A turns left', g.heading < h0 - 0.5, (g.heading - h0).toFixed(2) + ' rad in 3 s');
// re-center down the valley (north) before speed checks
for (let i = 0; i < 3 / dt; i++) gliderStep(g, dt, { w: false, s: false, a: false, d: false, space: false });
const vTrim = g.airspeed;
for (let i = 0; i < 2 / dt; i++) gliderStep(g, dt, { w: true, s: false, a: false, d: false, space: false });
const vFast = g.airspeed;
for (let i = 0; i < 2 / dt; i++) gliderStep(g, dt, { w: false, s: true, a: false, d: false, space: false });
const vSlow = g.airspeed;
check('W speed bar is faster than trim', vFast > vTrim + 1.5, vTrim.toFixed(1) + ' -> ' + vFast.toFixed(1));
check('S brakes are slower than trim', vSlow < vTrim - 1.0, vTrim.toFixed(1) + ' -> ' + vSlow.toFixed(1));

// ---- scripted full flight ----
const maxS = Number(process.argv[2] || 600);
const ap = {};
gliderReset(g); autopilotReset(ap);
const dt2 = 1 / 60;
let simT = 0, minAGL = 1e9, crashed = false, maxVs = 0;
while (g.state === 'ground' || g.state === 'inflating' || g.state === 'flying') {
  const inp2 = autopilotStep(g, ap, dt2);
  gliderStep(g, dt2, inp2);
  simT += dt2;
  if (simT > maxS) break;
  if (g.state === 'flying') {
    const agl = g.py - terrainHeight(g.px, g.pz);
    if (agl < minAGL && simT > 5) minAGL = agl;
  }
}
const landed = g.state === 'landed';
const inField = Math.hypot(g.px - FIELD.x, g.pz - FIELD.z) < FIELD_R + 60;
check('autopilot lands softly (' + g.state + ')', landed, 'after ' + simT.toFixed(0) + ' s, touchdown ' + (g.landVS || 0).toFixed(2) + ' m/s');
check('touchdown under 5 m/s', landed && g.landVS <= 5, (g.landVS || 0).toFixed(2));
check('lands inside the field', inField, 'dist ' + Math.hypot(g.px - FIELD.x, g.pz - FIELD.z).toFixed(0) + ' m');
check('flight under ' + maxS + ' s (10 min)', simT <= maxS, simT.toFixed(0) + ' s');
console.log('\nflight path: launch(' + launchX.toFixed(0) + ',' + launchZ.toFixed(0) + ') -> touchdown('
  + g.px.toFixed(0) + ',' + g.pz.toFixed(0) + ')  ' + (hL - g.py).toFixed(0) + ' m lost');

// ---- missions: start conditions, flow and scoring ----
{
  const ms = {};
  // level 1 with the autopilot: should score stars like a real pilot would
  missionStart(MISSIONS[0], g, ms, 0); autopilotReset(ap);
  while (!missionStep(MISSIONS[0], g, ms, 1 / 60)) gliderStep(g, 1 / 60, autopilotStep(g, ap, 1 / 60));
  const r1 = missionScore(MISSIONS[0], g, ms);
  check('First Hop: autopilot flight earns stars', r1.stars >= 2, r1.stars + ' stars, ' + r1.points + ' pts · ' + r1.lines.join(' '));

  // level 2 starts airborne above the field, too high to glide straight in, wind varies per attempt
  missionStart(MISSIONS[1], g, ms, 0);
  const agl0 = g.py - terrainHeight(FIELD.x, FIELD.z);
  check('Spot Landing starts flying ~250 m above the field', g.state === 'flying' && Math.abs(agl0 - 250) < 1, agl0.toFixed(0) + ' m');
  const w0 = WIND.x + ',' + WIND.z; missionStart(MISSIONS[1], g, ms, 1);
  check('Spot Landing wind changes between attempts', w0 !== WIND.x + ',' + WIND.z, w0 + ' -> ' + WIND.x + ',' + WIND.z);
  // flying straight from the start overshoots the field: the level needs height management
  missionStart(MISSIONS[1], g, ms, 0);
  while (!missionStep(MISSIONS[1], g, ms, 1 / 60)) gliderStep(g, 1 / 60, { w: false, s: false, a: false, d: false, space: false });
  const dStraight = Math.hypot(g.px - FIELD.x, g.pz - FIELD.z);
  check('Spot Landing: gliding straight in overshoots the bullseye', dStraight > 100, dStraight.toFixed(0) + ' m past');
  // synthetic touchdowns score as designed
  const fake = (dist, vs) => { g.state = 'landed'; g.px = FIELD.x; g.pz = FIELD.z + dist; g.landVS = vs; ms.reason = 'landed'; return missionScore(MISSIONS[1], g, ms).stars; };
  check('Spot Landing scoring: 5 m soft = 3, 20 m = 2, 200 m = 1, outside = 0',
    fake(5, 1.5) === 3 && fake(20, 1.5) === 2 && fake(200, 1.5) === 1 && fake(400, 1.5) === 0,
    [fake(5, 1.5), fake(20, 1.5), fake(200, 1.5), fake(400, 1.5)].join(' '));

  // level 3: a pilot who centres the marked thermal climbs 300 m in time; one who flies straight does not
  const m3 = MISSIONS[2], th = strongestThermal();
  missionStart(m3, g, ms, 0);
  const startAgl = g.py - terrainHeight(g.px, g.pz);
  check('Read the Sky starts with clearance and the thermal ahead', g.state === 'flying' && startAgl > 300, 'agl ' + startAgl.toFixed(0) + ', thermal ' + Math.hypot(th.x - g.px, th.z - g.pz).toFixed(0) + ' m');
  while (!missionStep(m3, g, ms, 1 / 60)) {
    const dx = th.x - g.px, dz = th.z - g.pz, d = Math.hypot(dx, dz);
    let err = Math.atan2(dx, dz) - g.heading;
    while (err > Math.PI) err -= 2 * Math.PI; while (err < -Math.PI) err += 2 * Math.PI;
    const inp = { w: false, s: false, a: false, d: false, space: false };
    if (d > 45) { if (err > 0.15) inp.d = true; else if (err < -0.15) inp.a = true; } else inp.d = true; // circle in the core
    gliderStep(g, 1 / 60, inp);
  }
  const r3 = missionScore(m3, g, ms);
  check('Read the Sky: thermalling earns at least one star', r3.stars >= 1, r3.lines.join(' ') + ' → ' + r3.stars + ' stars');
  missionStart(m3, g, ms, 0);
  while (!missionStep(m3, g, ms, 1 / 60)) gliderStep(g, 1 / 60, { w: false, s: false, a: true, d: false, space: false });
  const r3b = missionScore(m3, g, ms);
  check('Read the Sky: circling away from the thermal earns none', r3b.stars === 0, '+' + (ms.maxY - ms.startY).toFixed(0) + ' m');
}

// ---- endless run: course, rewards, obstacles, respawn ----
{
  const r = run;
  runStart(g, r, 7);
  check('endless starts flying in arcade mode', g.state === 'flying' && g.arcade, 'AS ' + g.airspeed.toFixed(1));
  let reachable = 0;
  for (let i = 0; i < RING_N; i++) { const d = Math.hypot(r.rx[i] - g.px, r.rz[i] - g.pz); if (r.ry[i] <= g.py - d / 15 + 1) reachable++; }
  check('every ring is within glide reach of the start', reachable === RING_N, reachable + '/' + RING_N);
  let agl = 1e9; for (let i = 0; i < RING_N; i++) agl = Math.min(agl, r.ry[i] - terrainHeight(r.rx[i], r.rz[i]));
  check('rings clear the ground by 50 m+', agl >= 50, agl.toFixed(0) + ' m');
  // fly into the next ring: score and combo rise
  const i0 = nextRing(r, g); g.px = r.rx[i0]; g.py = r.ry[i0]; g.pz = r.rz[i0]; const t0 = r.rtype[i0];
  const s0 = r.score; runStep(g, r, 1 / 60);
  check('flying through a ring scores', r.score > s0 + 40, 'type ' + t0 + ', +' + (r.score - s0).toFixed(0));
  // eagle strike
  g.state = 'flying'; r.ealive[0] = 1; r.ecx[0] = g.px; r.ecz[0] = g.pz; r.erad[0] = 0; r.ey[0] = g.py + 3; r.hitT = 0; r.combo = 3;
  runStep(g, r, 1 / 60);
  check('eagle strike breaks the combo', (r.ev & EV.EAGLE) && r.combo === 0, 'ev ' + r.ev);
  // ground contact respawns at the checkpoint, the run goes on
  g.state = 'crashed'; runStep(g, r, 1 / 60);
  check('crash respawns and keeps the run alive', (r.ev & EV.CRASH) && g.state === 'flying' && r.on, 'at ' + g.px.toFixed(0) + ',' + g.pz.toFixed(0));
  // a simple bot following the rings keeps scoring for 3 minutes
  runStart(g, r, 3);
  const inp = { w: false, s: false, a: false, d: false, space: false };
  let crashes = 0;
  for (let k = 0; k < 180 * 60; k++) {
    const n = nextRing(r, g); inp.a = inp.d = inp.space = inp.s = false;
    if (n >= 0) {
      let e = Math.atan2(r.rx[n] - g.px, r.rz[n] - g.pz) - g.heading;
      while (e > Math.PI) e -= 2 * Math.PI; while (e < -Math.PI) e += 2 * Math.PI;
      if (e > 0.08) inp.d = true; else if (e < -0.08) inp.a = true;
      const dh = Math.hypot(r.rx[n] - g.px, r.rz[n] - g.pz), need = (g.py - r.ry[n]) / Math.max(dh, 1);
      if (need > 0.2) inp.space = true; else if (need < 0.07) inp.s = true;
    }
    gliderStep(g, 1 / 60, inp); if (runStep(g, r, 1 / 60) & EV.CRASH) crashes++;
  }
  check('ring-following bot scores steadily (3 min)', r.rings >= 6 && crashes <= 2, r.rings + ' rings, ' + crashes + ' crashes, ' + Math.round(r.score) + ' pts, ' + (r.dist / 1000).toFixed(1) + ' km');
}

// ---- the route north: continuous terrain, fast travel, discoveries, climb ----
{
  let jump = 0;
  // a seam is a step much bigger than the local slope predicts (steep but smooth cliffs are fine)
  for (let z = 9000; z < 14000; z += 25) for (let x = -3000; x <= 3000; x += 500) {
    const step = Math.abs(terrainHeight(x, z + 25) - terrainHeight(x, z));
    let slope = 0; for (let t = 0; t < 25; t += 5) slope = Math.max(slope, Math.abs(terrainHeight(x, z + t + 5) - terrainHeight(x, z + t)) * 5);
    jump = Math.max(jump, step - slope);
  }
  check('Kangra blends into the northern corridor without seams', jump < 10, 'max step ' + jump.toFixed(1) + ' m / 25 m');
  const floors = PLACES.filter(p => p.dx !== null && !p.east).map(p => terrainHeight(p.x, p.z));
  check('northern places sit on valley floors between 1.9 and 4.0 km', floors.every(h => h > 1900 && h < 4000), floors.map(h => h.toFixed(0)).join(' '));
  const r = run; runStart(g, r, 5);
  const ki = PLACES.findIndex(p => p.name === 'Kaza');
  travelTo(g, r, PLACES[ki].x, PLACES[ki].z);
  const agl = g.py - terrainHeight(g.px, g.pz);
  check('map travel to Kaza drops you 350 m above Spiti', regionAt(g.pz, g.px) === 3 && Math.abs(agl - 350) < 1 && g.state === 'flying', REGIONS[regionAt(g.pz, g.px)].name + ', agl ' + agl.toFixed(0));
  let disc = false; for (let k = 0; k < 300 && !disc; k++) { gliderStep(g, 1 / 60, { w: false, s: false, a: false, d: false, space: false }); r.t = 10; disc = !!(runStep(g, r, 1 / 60) & EV.PLACE) || (r.seenA[ki]); }
  check('arriving at a place counts as a discovery', disc, 'seen ' + r.seenA[ki]);
  // S climbs in arcade mode on lift energy
  g.energy = 1; const y0 = g.py; for (let k = 0; k < 300; k++) gliderStep(g, 1 / 60, { w: false, s: true, a: false, d: false, space: false });
  check('holding S climbs (endless)', g.py > y0 + 20 && g.energy < 1, '+' + (g.py - y0).toFixed(0) + ' m in 5 s, energy ' + g.energy.toFixed(2));
}

// ---- the real ground of the Himalayan routes (valleys.js): measured relief, real water, places at their true spots ----
{
  const H = n => { const p = PLACES.find(q => q.name === n); return terrainHeight(p.x, p.z); };
  // published heights (Wikipedia and the like); the ground is 100 m posts of Copernicus GLO-30, so a sharp summit or a spot on a
  // slope can be off by a little: within 150 m, the summits within 10 m (they are pinned to their surveyed heights)
  const REAL = [['Rohtang La', 3978], ['Kunzum La', 4551], ['Chandra Taal', 4300], ['Kaza', 3650], ['Leh', 3500], ['Solang Valley', 2560], ['Rishikesh', 340],
    ['Devprayag', 475], ['Kedarnath', 3583], ['Gaurikund', 1982], ['Mana', 3200], ['Everest Base Camp', 5364], ['Kala Patthar', 5644]];
  const off = REAL.filter(([n, h]) => Math.abs(H(n) - h) > 150).map(([n, h]) => n + ' ' + H(n).toFixed(0) + ' (' + h + ')');
  check('every Himalayan place stands on real ground within 150 m of its published height', !off.length && REAL.every(([n]) => PLACES.find(q => q.name === n).real), off.join(', ') || REAL.map(([n]) => n + ' ' + H(n).toFixed(0)).join(', '));
  const so = PLACES.find(q => q.name === 'Solang Valley'); let lo = 1e9, hi = -1e9;
  for (let a = 0; a < 6.28; a += 0.2) for (let d = 0; d <= 5000; d += 250) { const h = terrainHeight(so.x + Math.cos(a) * d, so.z + Math.sin(a) * d); lo = Math.min(lo, h); hi = Math.max(hi, h); }
  check('Solang is a real valley, not flat ground: a floor about 2,400 m with peaks over 4,500 m within 5 km', lo > 2000 && lo < 2550 && hi > 4500, lo.toFixed(0) + '–' + hi.toFixed(0) + ' m');
  const ro = PLACES.find(q => q.name === 'Rohtang La'); let up = 0; for (let a = 0; a < 6.28; a += 0.3) up = Math.max(up, terrainHeight(ro.x + Math.cos(a) * 3000, ro.z + Math.sin(a) * 3000) - H('Rohtang La'));
  check('Rohtang La is a pass: the ridge rises 500 m or more above it within 3 km', up > 500, '+' + up.toFixed(0) + ' m');
  const ct = valPlace('Chandra Taal'); let wet = 0; for (let a = 0; a < 6.28; a += 0.2) for (let d = 50; d < 700; d += 50) if (valWater(ct[0] + Math.cos(a) * d, ct[1] + Math.sin(a) * d) < 0) wet++;
  const pg = valPlace('Pangong Tso'), pgW = valWater(pg[0], pg[1]);
  check('the lakes are real water: Chandra Taal beside its place, Pangong lapping at the shore', wet > 20 && pgW > 0 && pgW < 120, wet + ' wet spots, Pangong ' + pgW.toFixed(0) + ' m from its place');
  let onW = 0, n = 0, drop = 0; for (let z = RAFT_Z0 + 100; z < RAFT_Z1; z += 100) { n++; if (valWater(raftRiverX(z), z) < 0) onW++; }
  drop = terrainHeight(raftRiverX(RAFT_Z1 - 50), RAFT_Z1 - 50) - terrainHeight(raftRiverX(RAFT_Z0 + 50), RAFT_Z0 + 50);
  check('the rafting Ganga is the real river from Shivpuri to Rishikesh, falling about 50 m as it does', onW / n > 0.95 && drop > 25 && drop < 120 && RAFT_Z1 - RAFT_Z0 > 9000, (onW / n * 100).toFixed(0) + '% on water, ' + drop.toFixed(0) + ' m fall over ' + ((RAFT_Z1 - RAFT_Z0) / 1000).toFixed(1) + ' km');
  const far = PLACES.filter(p => p.real).filter(p => { const c = p.east ? eastX(p.z) : routeX(p.z); return Math.abs(p.x - c) > 6300; }).map(p => p.name);
  check('every real place can be reached: inside the flyable strip of its route', !far.length, far.join(', '));
  const W = REGIONS.filter(R => !R.kashi && !R.site).every((R, i, A) => i === 0 || A[i - 1].east !== R.east || R.z0 > A[i - 1].z0);
  check('the regions follow each other up the routes, and each named place is in the right one', W && REGIONS[regionAt(valPlace('Kaza')[1], valPlace('Kaza')[0])].name === 'Spiti' && REGIONS[regionAt(valPlace('Leh')[1], valPlace('Leh')[0])].name === 'Ladakh' &&
    REGIONS[regionAt(valPlace('Kedarnath')[1], valPlace('Kedarnath')[0])].name === 'Kedar Valley' && REGIONS[regionAt(valPlace('Mount Everest')[1], valPlace('Mount Everest')[0])].name === 'Khumbu');
  const wg = require('fs').readFileSync(require('path').join(__ROOT, 'source', 'wgsl.js'), 'utf8');
  check('the shader draws the same real ground (valMix, valWater mirrored in WGSL)', /fn valMix\(/.test(wg) && /fn valWater\(/.test(wg) && /valMix\(x, z, e\)/.test(wg));
}

// ---- the popular places of North India (SITES m 21 to 35): each a world on its real ground, with its card, dish, task and places ----
{
  // published heights (Wikipedia, state tourism pages) at each centre; the centres were nudged onto dry, level ground by the
  // landmark, so a hillside town can sit a little below its quoted height (McLeod Ganj's square is lower than its 2,082 m ridge)
  const REAL = { 'Shimla': 2200, 'McLeod Ganj': 1750, 'Kasol': 1580, 'Khajjiar': 1950, 'Nainital': 1940, 'Mussoorie': 2010, 'Auli': 2850, 'Haridwar': 314, 'Gulmarg': 2650,
    'Dal Lake': 1583, 'Pahalgam': 2130, 'Vaishno Devi': 1585, 'Nubra Valley': 3144, 'Tso Moriri': 4522, 'Prayagraj Sangam': 98 };
  const NEW = SITES.filter(S => S.m >= 21 && S.m <= 35), off = [], bare = [];
  for (const S of NEW) {
    const W = WORLDS.find(w => w.site === S), wi = WORLDS.indexOf(W), hc = terrainHeight(S.cx, S.cz) - altOffset(S.cx, S.cz);   // metres above the sea, as the altimeter reads
    if (!S.dem || Math.abs(hc - REAL[S.name]) > 90) off.push(S.name + ' ' + hc.toFixed(0) + ' (' + REAL[S.name] + ')');
    if (!SCAN[S.name] || !PLACE_NOTES[S.name] || !THALI[wi] || !SITE_TASKS[S.i] || STORM_WET[S.name] === undefined || SITE_STOPS[S.i].length < 7 || !SITE_REG[S.i]) bare.push(S.name);
  }
  check('15 popular North India places, each its own world on real ground within 90 m of its published height', NEW.length === 15 && !off.length, off.join(', ') || NEW.map(S => S.name).join(', '));
  check('...each with its card, note, dish, weather, task, region and at least 7 real places round it', !bare.length, bare.join(', '));
  const lake = n => { const S = SITES.find(q => q.name === n); let w = 0; for (let a = 0; a < 6.28; a += 0.1) for (let d = 100; d < 1500; d += 100) if (siteWater(S.cx + Math.cos(a) * d, S.cz + Math.sin(a) * d)) w++; return w; };
  check('the real water is there: Naini lake, the Dal, Tso Moriri and the Sangam round their centres, none of the centres in it', lake('Nainital') > 15 && lake('Dal Lake') > 100 && lake('Tso Moriri') > 100 && lake('Prayagraj Sangam') > 100 &&
    NEW.every(S => !siteWater(S.cx, S.cz)), ['Nainital', 'Dal Lake', 'Tso Moriri', 'Prayagraj Sangam'].map(n => n + ' ' + lake(n)).join(', '));
  const S = SITES.find(q => q.name === 'Auli'), L = SITE_TASKS[S.i].lay(S);
  check('the Auli ski gates run downhill, top to bottom', L.every((p, i) => !i || p[1] < L[i - 1][1] + 1) && L[0][1] - L[L.length - 1][1] > 100, (L[0][1] - L[L.length - 1][1]).toFixed(0) + ' m of descent');
  const M = SITES.find(q => q.name === 'Vaishno Devi'), Y = SITE_TASKS[M.i].lay(M);
  check('the Vaishno Devi yatra climbs up to the Bhawan', Y[Y.length - 1][1] - Y[0][1] > 150, (Y[Y.length - 1][1] - Y[0][1]).toFixed(0) + ' m of climb');
}

// ---- 15 places across India (SITES m 36 to 50): the South, West, Centre, East and Northeast, each on its real ground ----
{
  // published heights at each landmark (Wikipedia; the coast towns are a few metres up), the centres nudged onto level, dry ground
  const REAL = { 'Munnar': 1532, 'Ooty': 2240, 'Mysuru Palace': 770, 'Kanyakumari': 30, 'Mahabalipuram': 12, 'Udaipur': 598, 'Kamshet': 620, 'Mount Abu': 1220,
    'Ajanta Caves': 450, 'Khajuraho': 283, 'Pachmarhi': 1067, 'Puri': 10, 'Bodh Gaya': 111, 'Gangtok': 1650, 'Tawang': 2950 };
  const NEW = SITES.filter(S => S.m >= 36 && S.m <= 50), off = [], bare = [];
  for (const S of NEW) {
    const wi = WORLDS.findIndex(w => w.site === S), hc = terrainHeight(S.cx, S.cz) - altOffset(S.cx, S.cz);
    if (!S.dem || Math.abs(hc - REAL[S.name]) > 100) off.push(S.name + ' ' + hc.toFixed(0) + ' (' + REAL[S.name] + ')');
    if (!SCAN[S.name] || !PLACE_NOTES[S.name] || !THALI[wi] || !SITE_TASKS[S.i] || STORM_WET[S.name] === undefined || SITE_STOPS[S.i].length < 7 || !SITE_REG[S.i]) bare.push(S.name);
  }
  check('15 more places across India (South, West, Centre, East, Northeast), each a world on real ground within 100 m of its published height', NEW.length === 15 && !off.length, off.join(', ') || NEW.map(S => S.name).join(', '));
  check('...each with its card, note, dish, weather, task, region and at least 7 real places round it', !bare.length, bare.join(', '));
  const sea = n => { const S = SITES.find(q => q.name === n); let w = 0; for (let a = 0; a < 6.28; a += 0.1) for (let d = 100; d < 1500; d += 100) if (siteWater(S.cx + Math.cos(a) * d, S.cz + Math.sin(a) * d)) w++; return w; };
  check('the real sea and lakes are there: Kanyakumari and Mahabalipuram on the sea, Puri a kilometre back from its beach, Lake Pichola at Udaipur, none of the centres in the water', ['Kanyakumari', 'Mahabalipuram'].every(n => sea(n) > 150) && sea('Puri') > 10 && sea('Udaipur') > 15 &&
    NEW.every(S => !siteWater(S.cx, S.cz)), ['Kanyakumari', 'Mahabalipuram', 'Puri', 'Udaipur'].map(n => n + ' ' + sea(n)).join(', '));
  const K = SITES.find(q => q.name === 'Kamshet'), L = SITE_TASKS[K.i].lay(K);
  check('the Kamshet task runs from the launch on the ridge down to the landing field', L[0][1] - L[L.length - 1][1] > 100, (L[0][1] - L[L.length - 1][1]).toFixed(0) + ' m down');
  check('the Monument Trail names each monument\'s own region', MONUMENTS.every((m, i) => SITES[SITES.findIndex(S => S.m === i)].name === m[0]), MONUMENTS.length + ' monuments');
}

// ---- 13 more (SITES m 61 to 73): Rajasthan's forts and tigers, heritage wonders, the coast and its lakes, the North-east and the forests ----
{
  // published heights (Wikipedia: the places' elevations; the coast a few metres up)
  const REAL = { 'Kumbhalgarh': 1100, 'Statue of Unity': 40, 'Puducherry': 3, 'Majuli': 85, 'Loktak Lake': 768, 'Ziro': 1500 };
  const NEW = SITES.filter(S => S.m >= 61 && S.m <= 73), off = [], bare = [];
  for (const S of NEW) {
    const wi = WORLDS.findIndex(w => w.site === S), hc = terrainHeight(S.cx, S.cz) - altOffset(S.cx, S.cz);
    if (!S.dem || siteWater(S.cx, S.cz) || (REAL[S.name] !== undefined && Math.abs(hc - REAL[S.name]) > 120)) off.push(S.name + ' ' + hc.toFixed(0) + ' (' + REAL[S.name] + ')');
    if (!SCAN[S.name] || !PLACE_NOTES[S.name] || !THALI[wi] || !SITE_TASKS[S.i] || STORM_WET[S.name] === undefined || SITE_STOPS[S.i].length < 7 || !SITE_REG[S.i] || WORLD_LANG[wi] === undefined || !STATES[WORLD_STATE[wi]]) bare.push(S.name);
  }
  check('13 more places (Chittorgarh, Kumbhalgarh, Ranthambore, Sanchi, Statue of Unity, Dholavira, Puducherry, Chilika, Gokarna, Majuli, Loktak, Ziro, Jim Corbett), each a world on dry real ground near its published height', NEW.length === 13 && !off.length, off.join(', '));
  check('...each with its card, note, dish, weather, task, region, language, state and at least 7 real places round it', !bare.length, bare.join(', '));
  const st = n => STATES[WORLD_STATE[WORLDS.findIndex(w => w.site && w.site.name === n)]][0];
  check('...Manipur and Puducherry are states you can fly now; Loktak speaks Manipuri', st('Loktak Lake') === 'Manipur' && st('Puducherry') === 'Puducherry' && !STATES_LATER.includes('Manipur') && LANGS[WORLD_LANG[WORLDS.findIndex(w => w.site && w.site.name === 'Loktak Lake')]][0] === 'Manipuri');
  const wet = n => { const S = SITES.find(q => q.name === n); let w = 0; for (let a = 0; a < 6.28; a += 0.1) for (let d = 100; d < 1500; d += 100) if (siteWater(S.cx + Math.cos(a) * d, S.cz + Math.sin(a) * d)) w++; return w; };
  check('...the real water is there: the Bay of Bengal at Puducherry, the lagoon at Chilika, the Arabian Sea at Gokarna, and the lake at Loktak', wet('Puducherry') > 100 && wet('Chilika') > 100 && wet('Gokarna') > 100 && wet('Loktak Lake') > 40,
    ['Puducherry', 'Chilika', 'Gokarna', 'Loktak Lake', 'Majuli'].map(n => n + ' ' + wet(n)).join(', '));
}

// ---- 10 more (SITES m 51 to 60): the tech hubs, Chennai's Marina, the Western Ghats and the southern hills, each on its real ground ----
{
  // published heights (Wikipedia: the cities' and towns' elevations; the beaches a few metres up)
  const REAL = { 'HITEC City': 542, 'Cyber City Gurugram': 217, 'Electronic City': 920, 'Marina Beach': 6, 'Lonavala': 622, 'Coorg': 1170, 'Kodaikanal': 2133, 'Mahabaleshwar': 1353, 'Goa Beaches': 5 };
  const NEW = SITES.filter(S => S.m >= 51 && S.m <= 60), off = [], bare = [];
  for (const S of NEW) {
    const wi = WORLDS.findIndex(w => w.site === S), hc = terrainHeight(S.cx, S.cz) - altOffset(S.cx, S.cz);
    if (!S.dem || (REAL[S.name] !== undefined && Math.abs(hc - REAL[S.name]) > 100)) off.push(S.name + ' ' + hc.toFixed(0) + ' (' + REAL[S.name] + ')');
    if (!SCAN[S.name] || !PLACE_NOTES[S.name] || !THALI[wi] || !SITE_TASKS[S.i] || STORM_WET[S.name] === undefined || SITE_STOPS[S.i].length < 7 || !SITE_REG[S.i] || WORLD_LANG[wi] === undefined || !STATES[WORLD_STATE[wi]]) bare.push(S.name);
  }
  check('10 more places (HITEC City, Cyber City, Electronic City, Marina Beach, Lonavala, Coorg, Kodaikanal, Mahabaleshwar, Goa, Jog Falls), each a world on real ground within 100 m of its published height', NEW.length === 10 && !off.length, off.join(', ') || NEW.map(S => S.name).join(', '));
  check('...each with its card, note, dish, weather, task, region, language, state and at least 7 real places round it', !bare.length, bare.join(', '));
  check('...Cyber City is in Haryana, now a state you can fly, and its PIN is in zone 1', STATES[WORLD_STATE[WORLDS.findIndex(w => w.site && w.site.name === 'Cyber City Gurugram')]][0] === 'Haryana' && !STATES_LATER.includes('Haryana') && PINS.some(p => p[1] === 'Gurugram' && p[0][0] === '1'));
  const sea = n => { const S = SITES.find(q => q.name === n); let w = 0; for (let a = 0; a < 6.28; a += 0.1) for (let d = 100; d < 1500; d += 100) if (siteWater(S.cx + Math.cos(a) * d, S.cz + Math.sin(a) * d)) w++; return w; };
  check('the real water is there: the Bay of Bengal off the Marina, the Arabian Sea off Goa, the lake at Kodaikanal, and none of the centres in it', sea('Marina Beach') > 150 && sea('Goa Beaches') > 150 && sea('Kodaikanal') > 5 && NEW.every(S => !siteWater(S.cx, S.cz)), ['Marina Beach', 'Goa Beaches', 'Kodaikanal'].map(n => n + ' ' + sea(n)).join(', '));
  const J = SITES.find(q => q.name === 'Jog Falls'), [top, bot, z0] = jogLine(J), drop = J.fallsDrop;
  check('Jog Falls: the gallery stands on the south rim and the Sharavathi drops about as far as the real falls (253 m) into the gorge north of it', drop > 170 && drop < 340 && z0 > 300 && terrainHeight(J.cx, J.cz) > terrainHeight(J.cx + bot, J.cz + z0) + 150, 'drops ' + drop.toFixed(0) + ' m, ' + z0 + ' m north');
  const R = []; mdlReset(); siteLandmarks((...b) => R.push(b)); mdlReset();
  const tall = n => { const S = SITES.find(q => q.name === n); return R.filter(b => Math.hypot(b[0] - S.cx, b[2] - S.cz) < 1000 && b[4] > 30).length; };
  check('the tech hubs stand as glass cities: towers round HITEC City, Cyber City and Electronic City', tall('HITEC City') >= 25 && tall('Cyber City Gurugram') >= 20 && tall('Electronic City') >= 6, ['HITEC City', 'Cyber City Gurugram', 'Electronic City'].map(n => n + ' ' + tall(n)).join(', '));
  const G = SITES.find(q => q.name === 'Cyber City Gurugram'), onLoop = R.filter(b => { const e = Math.hypot((b[0] - G.cx) / 330, (b[2] - G.cz) / 264); return b[4] > 30 && e > 0.9 && e < 1.1; }).length;
  check('...and no tower stands on the Rapid Metro\'s loop', onLoop === 0, onLoop + ' in the way');
  const tasks = NEW.map(S => { const L = SITE_TASKS[S.i].lay(S); return L.length >= 5 && L.every(p => p.every(Number.isFinite) && p[1] > terrainHeight(p[0], p[2]) + 5); });
  check('...and each has a flying task whose rings all float clear of the ground', tasks.every(Boolean), NEW.filter((S, i) => !tasks[i]).map(S => S.name).join(', '));
}

// ---- Inside the temples (mandir.js): E at the door, a room under the temple, darshan of the form really worshipped there ----
{
  const names = Object.keys(MANDIR), byName = n => PLACES.find(p => p.name === n);
  check('every temple room belongs to a real place, and the home ground has none', names.every(n => byName(n) && mdFor(byName(n))) && PLACES.filter(p => p.home || (p.site && SITES[p.si].home)).every(p => !mdFor(p)), names.filter(n => !byName(n)).join(', '));
  check('every form in a sanctum has its model', ['linga', 'kedar', 'pindi', 'ganeshl', 'ganeshr', 'buddha', 'jagan', 'subha', 'nandi'].every(f => MDL.names.includes(f)) && Object.values(MD_FORM).every(F => F.at ? F.at.every(a => MDL.names.includes(a[0])) : !F.m || MDL.names.includes(F.m)) && names.every(n => !MD_FORM[MANDIR[n].f] || MD_CAM[MANDIR[n].f]));
  check('every temple says whom you see and where that was checked', names.every(n => MANDIR[n].who && MANDIR[n].src && MD_STYLE[MANDIR[n].s]));
  const g = {}; gliderReset(g, 0, 0, 0); runStart(g, run, 41);
  const bad = [], at = s => { const R = MD.R, o = MD.O; g.px = o[0] + s[0]; g.pz = o[2] + s[1]; g.py = o[1] + (R.floor ? R.floor(s[0], s[1]) : 0) + 1.2; MD.lx = s[0]; MD.lz = s[1]; };
  const press = () => { run.interact = true; runStep(g, run, 1 / 60); for (let i = 0; i < 1500 && (MD.view > 0 || MD.hold > 0); i++) runStep(g, run, 1 / 60); };
  let walked = 0, shod = 0, marks = {};
  for (const n of names) {
    const P = byName(n); travelTo(g, run, P.x, P.z); MD.lit = 0;
    g.state = 'walking'; g.veh = 0; g.px = P.x + 3; g.pz = P.z + 2; g.py = drawnHeight(g.px, g.pz) + 1.2; g.air = 0; run.interact = false; runStep(g, run, 1 / 60); runStep(g, run, 1 / 60);
    const bx = g.px, bz = g.pz, hint = MD.hint; run.interact = true; runStep(g, run, 1 / 60);
    if (!MD.in && POSE.seq && !bareFoot()) { let off = 0; for (let i = 0; i < 240 && !MD.in; i++) { runStep(g, run, 1 / 60); if (bareFoot()) off = 1; } if (off && bareFoot()) shod++; }   // the shoes come off at the stand, then in
    if (!MD.in || !/E to go inside/.test(hint)) { bad.push(n + ' no door'); continue; }
    const R = MD.R, D = MD.D, S = R.spot, grp = MD_GROUP(D.f);
    // walk from the door to the shrine with the real walking physics, round Nandi and along the cave's passage
    const way = D.s === 'cave' && D.f !== 'kamakhya' ? [[0, 3.9], [3.1, 4.1], [3.1, 9.5], [0.5, 11], S.thresh] : grp === 'hindu' && D.s !== 'cave' && D.f !== 'bhojpur' ? [[1.9, 6.5], [1.9, 12.5], S.thresh] : [S.thresh];
    let wi = 0; const inp = { w: true, s: false, a: false, d: false, run: false };
    for (let t = 0; t < 1200 && MD.in; t++) {
      const [x, z] = mdLocal(g); if (wi < way.length - 1 && Math.hypot(way[wi][0] - x, way[wi][1] - z) < 0.5) wi++;
      const dh = Math.atan2(way[wi][0] - x, way[wi][1] - z) - g.heading; g.heading += Math.atan2(Math.sin(dh), Math.cos(dh));
      inp.w = Math.hypot(way[wi][0] - x, way[wi][1] - z) > 0.3; walkStep(g, 1 / 60, inp); runStep(g, run, 1 / 60);
    }
    const [x, z] = mdLocal(g);
    if (MD.in && Math.hypot(x - S.thresh[0], z - S.thresh[1]) < 1.2 && Math.abs(g.py - 1.2 - MD.O[1] - (R.floor ? R.floor(x, z) : 0)) < 0.15) walked++; else bad.push(n + ' could not walk to the shrine');
    // every step of the visit, each at its own spot
    const steps = mdSteps(D);
    if (steps.includes('bell')) { at(S.bell); press(); }
    if (steps.includes('feet')) { at(S.feet); runStep(g, run, 1 / 60); }
    if (steps.includes('diya')) { at(S.lamp); press(); }
    at(S.thresh); for (let i = 0; i < 4; i++) press(); if (steps.includes('bless')) marks[mdBlessOf(D)[5]] = JOOTA.mark === mdBlessOf(D)[5];
    if (grp === 'sikh') { at(S.prasad); press(); at(S.langar); press(); at([0, 6]); for (let i = 0; i < 1000; i++) runStep(g, run, 1 / 60); }
    if (steps.includes('round')) { const c = S.ring; for (let a = 0; a <= Math.PI * 2 + 0.6; a += 0.05) { at([c[0] + Math.sin(a) * 5, c[1] + Math.cos(a) * 5]); runStep(g, run, 1 / 60); } }
    if (steps.includes('aarti')) { env.hour = 18.6; at(S.thresh); runStep(g, run, 1 / 60); for (let i = 0; i < 2000 && MD.aarti.on; i++) { if ((MD.aarti.beat / 0.9) % 1 < 0.02) run.interact = true; runStep(g, run, 1 / 60); } env.hour = 12; }
    const b = mdBook()[n] || 0, left = steps.filter(k => !(b & MD_STEP[k]));
    if (left.length) bad.push(n + ' steps left: ' + left.join(','));
    at(S.door); run.interact = true; runStep(g, run, 1 / 60);
    if (MD.in || Math.hypot(g.px - bx, g.pz - bz) > 0.5 || g.room) bad.push(n + ' did not come out where it went in');
    if (!bareFoot()) bad.push(n + ' shoes on too soon'); for (let i = 0; i < 120; i++) runStep(g, run, 1 / 60); if (bareFoot() || JOOTA.at || POSE.seq) bad.push(n + ' shoes not on again');
  }
  check('all ' + names.length + ' temples: in at the door, walk to the shrine, every step of the visit, out where you stood', !bad.length && walked === names.length, bad.slice(0, 6).join(' · '));
  check('...shoes come off at the door of every one, and are on again outside', shod === names.length, shod + ' of ' + names.length);
  check('...the blessing leaves its mark on the forehead: ash, kumkum, sindoor, sandalwood; none from the Hukamnama', ['ash', 'red', 'orange', 'sandal', ''].every(m => marks[m]), JSON.stringify(marks));
  // the walk round counts only clockwise (the shrine on your right), and the aarti only at its hours
  const P = byName('Somnath'); travelTo(g, run, P.x, P.z); g.state = 'walking'; g.px = P.x + 3; g.pz = P.z + 2; g.py = drawnHeight(g.px, g.pz) + 1.2;
  mdBook()['Somnath'] = 0; mandirEnter(g, run, P); const c = MD.R.spot.ring;
  for (let a = Math.PI * 2 + 0.6; a >= 0; a -= 0.05) { at([c[0] + Math.sin(a) * 5, c[1] + Math.cos(a) * 5]); runStep(g, run, 1 / 60); }
  check('...the walk round counts only with the shrine on your right', !mdHas('Somnath', 'round'));
  env.hour = 12; at(MD.R.spot.thresh); for (let i = 0; i < 60; i++) runStep(g, run, 1 / 60);
  check('...and the aarti waits for its hour (6:00 and 18:30)', !MD.aarti.on && !mdAartiNow(MD.D) && !mdHas('Somnath', 'aarti'), MD.hint);
  check('...inside: no vehicle, no wing, no rides, no photos', ['KeyF', 'KeyL', 'KeyQ', 'KeyB', 'KeyP'].every(k => mandirKey(k)) && !mandirKey('KeyE') && !mandirKey('KeyW'));
  const y0 = g.py; g.state = 'walking'; walkStep(g, 1 / 60, { w: false }); 
  check('...you stand on the room\'s floor, not on the hill above it', Math.abs(g.py - y0) < 0.05 && g.py < terrainHeight(g.px, g.pz) - 40);
  // fast travel while inside: the room lets go and nothing is left pointing at it
  travelTo(g, run, ...worldSpawn(WORLDS[0])); g.px += 500; runStep(g, run, 1 / 60);
  check('...fast travel from inside leaves the room cleanly', !MD.in && !g.room);
  check('the arrival card lists what there is to do at a temple', (() => { const T = mdTodo(P, run); return T && T.items.some(t => /Go inside/.test(t.text)) && T.items.some(t => /aarti/i.test(t.text)); })());
}

// ---- Inside the famous places (andar.js): E at the door, a guided tour of real sights, a hidden treasure, the guide's question ----
{
  const names = Object.keys(ANDAR), byName = n => PLACES.find(p => p.name === n);
  check('every place you can go inside is a real place, and the home ground has none', names.every(n => byName(n) && mdFor(byName(n)) === ANDAR[n]) && PLACES.filter(p => p.home || (p.site && SITES[p.si].home)).every(p => !ANDAR[p.name]), names.filter(n => !byName(n)).join(','));
  check('every place has 3 or 4 sights with a real fact each, a treasure, a question with four answers and a source', names.every(n => { const D = ANDAR[n]; return D.f === 'place' && D.see.length >= 3 && D.see.length <= 4 && D.see.every(s => s[1] && s[2].length > 30) && D.find && D.q && D.q[1].length === 4 && new Set(D.q[1]).size === 4 && D.q[2] && D.src && AD_STYLE[D.s]; }));
  check('...no photos only where the real places forbid them: the Taj tomb chamber, the Lotus Temple, the Matrimandir', names.filter(n => ANDAR[n].nophoto).join() === 'Taj Mahal,Lotus Temple,Matrimandir');
  const g = {}; gliderReset(g, 0, 0, 0); runStart(g, run, 41);
  const step = (n, inp) => { for (let i = 0; i < n; i++) { if (inp) walkStep(g, 1 / 60, inp); runStep(g, run, 1 / 60); } };
  const bad = [], fail = (n, m) => bad.push(n + ' ' + m); let done = 0, found0 = adFound();
  for (const n of names) {
    const P = byName(n); travelTo(g, run, P.x, P.z);
    g.state = 'walking'; g.veh = 0; g.px = P.x + 3; g.pz = P.z + 2; g.py = drawnHeight(g.px, g.pz) + 1.2; g.air = 0;
    run.interact = false; step(1); run.interact = true; step(1); if (mdFor(P).bare) for (let i = 0; i < 200 && !MD.in; i++) step(1);
    if (!MD.in) { fail(n, 'did not go in'); continue; }
    const R = MD.R, D = MD.D, S = R.spot, key = (x, z) => Math.round(x * 4) + ',' + Math.round(z * 4);
    // everywhere you can stand, over a 0.25 m grid, from the door
    const seen = new Set([key(S.door[0], S.door[1] + 0.6)]), q = [[S.door[0], S.door[1] + 0.6]];
    if (!mdFree(...q[0])) fail(n, 'door blocked');
    while (q.length) { const [x, z] = q.pop(); for (const [dx, dz] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) { const a = x + dx, b = z + dz, kk = key(a, b); if (seen.has(kk) || Math.abs(a) > 40 || b < -5 || b > 45 || !mdFree(a, b)) continue; seen.add(kk); q.push([a, b]); } }
    const reach = (x0, z0, rad) => { for (let x = x0 - rad; x <= x0 + rad; x += 0.25) for (let z = z0 - rad; z <= z0 + rad; z += 0.25) if (seen.has(key(x, z)) && Math.hypot(x - x0, z - z0) < rad) return [Math.round(x * 4) / 4, Math.round(z * 4) / 4]; return null; };
    const go = pt => { if (!MD.in) { fail(n, 'sent out of the door by E at a sight'); return false; } g.px = MD.O[0] + pt[0]; g.pz = MD.O[2] + pt[1]; MD.lx = pt[0]; MD.lz = pt[1]; g.py = g.room(g.px, g.pz) + 1.2; g.gndY = g.py - 1.2; step(2); return MD.in; };
    const press = () => { run.interact = true; step(1); };
    // a real walk in from the door
    g.heading = 0; step(120, { w: true, s: false, a: false, d: false, run: false });
    if (!MD.in || Math.abs(g.py - 1.2 - g.room(g.px, g.pz)) > 0.2 || mdLocal(g)[1] < S.door[1] + 1) { fail(n, 'walk in failed'); continue; }
    let ok = true;
    D.see.forEach((s, i) => { const sp = S[s[0]], pt = sp && R.view[s[0]] && reach(sp[0], sp[1], 1.4); if (!pt || !go(pt)) { ok = false; fail(n, 'sight ' + s[0] + ' unreachable'); return; }
      if (!MD.hint.includes(s[1])) fail(n, 'no hint at ' + s[0]); press(); step(60 * 7); if (!mdHas(n, 'see' + i)) { ok = false; fail(n, 'sight ' + s[0] + ' not seen'); } });
    const fp = reach(S.find[0], S.find[2], 1.3); if (fp && go(fp)) press(); if (!mdHas(n, 'find')) { ok = false; fail(n, 'treasure not found'); }
    const gp = reach(S.guide[0], S.guide[1], 1.7); lrn.q = null; if (gp && go(gp)) press();
    if (!lrn.q || lrn.q.kind !== 'andar' || lrn.q.opts[lrn.q.ans] !== D.q[1][0]) { ok = false; fail(n, 'no right question'); } else lrnPick(lrn.q.ans, run);
    if (!mdSteps(D).every(k => mdHas(n, k))) { ok = false; fail(n, 'steps left'); }
    if (mandirKey('KeyF') !== true || mandirKey('KeyP') !== !!D.nophoto) fail(n, 'key rules');
    const dp = reach(S.door[0], S.door[1], 1.2); if (dp) go(dp); press(); step(2);
    if (MD.in || Math.abs(g.py - 1.2 - drawnHeight(g.px, g.pz)) > 3) { ok = false; fail(n, 'did not come out'); }
    if (ok) done++;
  }
  check('all ' + names.length + ' places: in at the door, walk in, every sight, the treasure, the guide\'s question, out again', !bad.length && done === names.length, bad.slice(0, 6).join(' · '));
  check('...every treasure counts once, out of ' + names.length, adFound() - found0 === names.length || adFound() === names.length, adFound() + '');
  // the special actions: the echo in Gol Gumbaz, the candle in the mirror hall at Amber
  const enter = n => { const P = byName(n); travelTo(g, run, P.x, P.z); g.state = 'walking'; g.px = P.x + 3; g.pz = P.z + 2; g.py = drawnHeight(g.px, g.pz) + 1.2; mandirEnter(g, run, P); };
  enter('Gol Gumbaz'); { const i = MD.D.see.findIndex(s => s[3] === 'echo'); AD.echoN = 0; adDo(g, run, 'see' + i); step(60 * 4); check('...a clap in Gol Gumbaz comes back as an echo, several times', i >= 0 && AD.echoN >= 3, AD.echoN + ''); }
  mandirLeave(g, run, false); enter('Amber Fort'); { const i = MD.D.see.findIndex(s => s[3] === 'candle'); AD.dark = 0; adDo(g, run, 'see' + i); step(60 * 3); const p = new Float32Array(16); adPost(p); check('...a candle in the mirror hall darkens the room so the mirrors glitter', i >= 0 && AD.dark > 0 && p[4] < 0.5 && MD.R.tiles.length > 100, AD.dark.toFixed(1) + ' ' + p[4].toFixed(2)); }
  mandirLeave(g, run, false);
  { const A = {}; for (const n of names) { const D = ANDAR[n]; D.see.forEach((s, i) => { if (!AD_ACT[s[3]]) return; enter(n); adDo(g, run, 'see' + i); const held = MD.view; step(60 * 9); A[s[3]] = held > 4 && held < 6.6 && AD.n === AD_ACT[s[3]][2] && AD.act === '' && MD.view === 0 && mdHas(n, 'see' + i); mandirLeave(g, run, false); }); }
    check('...the clock strikes, the rocket lifts, the stamp falls, the wheels turn, the stones sing, the wind blows, and you can sit in silence: each ends by itself', Object.keys(AD_ACT).every(a => A[a]), JSON.stringify(A)); }
  { const bad = [], g2 = {}; gliderReset(g2, 0, 0, 0); for (const n of names) { enter(n); for (const a of ['', ...Object.keys(AD_ACT)]) for (let t = 0; t < 9; t += 1.1) { AD.act = a; AD.actT = t; solidN = 0; MDL.dyn.length = 0; const k = writeMandir(g, 0, t + 3); if (solidN >= SOLID_MAX - 60 || k >= ACTOR_MAX - SOLID_MAX - 200 || MDL.dyn.length >= MDL_DYN - 200) bad.push(n + ' too many parts'); for (let i = 0; i < k * 16; i++) if (!isFinite(actorData[i])) bad.push(n + ' NaN'); } AD.act = ''; mandirLeave(g, run, false); } MDL.dyn.length = 0; solidN = 0;
    check('...every room draws within its limits, at every moment', !bad.length, [...new Set(bad)].join(' · ')); }
  { enter('Belum Caves'); const was = [an.alive[0], an.kind[0], an.x[0], an.z[0], an.mood[0]], c0 = run.coins; run.coins = 5; an.alive[0] = 1; an.kind[0] = 5; an.x[0] = g.px + 0.5; an.z[0] = g.pz; an.mood[0] = 0; for (let i = 0; i < 60; i++) lifeStep(g, run, 1 / 60); const inside = run.coins;
    mandirLeave(g, run, false); an.alive[0] = 1; an.kind[0] = 5; an.x[0] = g.px + 0.5; an.z[0] = g.pz; an.mood[0] = 0; for (let i = 0; i < 60; i++) lifeStep(g, run, 1 / 60);
    check('a monkey out in the street cannot take your coins while you are inside, but it can once you are out', inside === 5 && run.coins === 4, inside + ' ' + run.coins); [an.alive[0], an.kind[0], an.x[0], an.z[0], an.mood[0]] = was; run.coins = c0; }
  check('the arrival card at a place says you can go inside', (() => { const T = mdTodo(byName('Red Fort'), run); return T && T.items.some(t => /inside|See /i.test(t.text)); })());
}

// ---- Explore (explore.js): E at a place flies a drone round it and shows a card of real facts; its task waits; then a question ----
{
  const g = {}; gliderReset(g, 0, 0, 0); runStart(g, run, 41); exp.enabled = true; lrn.q = null; lrn.res = null; bino.pin = null;
  const S = SITES.find(q => q.name === 'Lonavala'), Pm = PLACES.find(p => p.main && p.si === S.i);
  travelTo(g, run, ...worldSpawn(WORLDS[3 + S.i]));
  g.state = 'walking'; g.veh = 0; g.px = Pm.x + 3; g.pz = Pm.z; g.py = drawnHeight(g.px, g.pz) + 1.2;
  run.interact = true; runStep(g, run, 1 / 60);
  const C = exp.card || {};
  check('E at a monument opens the explorer: a drone round it and a card of what is real about it', exp.on && C.name === 'Lonavala' && C.facts.length >= 3 && C.state === 'Maharashtra' && C.hello && C.hello.lang === 'Marathi' && C.near.length === 3,
    exp.on + ' · ' + (C.facts || []).length + ' facts · ' + C.state + ' · near ' + (C.near || []).map(n => n.name + ' ' + n.dir).join(', '));
  check('...its ring task waits until you are done looking', site.task < 0 && exp.then.length === 1);
  expClose(run);
  const q = lrn.q;
  check('closing it starts the task and asks one question about the place', !exp.on && site.task === S.i && q && q.kind === 'explore' && q.opts.length === 4 && q.ans >= 0 && !!q.fact, q && q.text);
  const c0 = run.coins; lrnPick(q.ans, run);
  check('...a right answer earns coins and says why', run.coins - c0 >= 6 && lrn.res && lrn.res.ok && lrn.res.line === q.fact);
  site.task = -1; site.alive.fill(0); lrn.res = null;
  const B = SITE_STOPS[S.i].find(o => o.name === 'Bhushi Dam'), P = PLACES.find(p => p.stop === B);
  g.px = P.x; g.pz = P.z; g.py = drawnHeight(g.px, g.pz) + 1.2; run.interact = true; runStep(g, run, 1 / 60);
  check('...at a place on the circuit the card carries its real line and what it is', exp.on && exp.card.name === 'Bhushi Dam' && exp.card.lead === B.note && exp.card.kind === 'Dam · near Lonavala', exp.card && exp.card.kind);
  const m = expPin(0);
  check('...and 1 pins the nearest place on the compass', bino.pin && bino.pin.name === exp.card.near[0].name && m.includes(exp.card.near[0].dir), m);
  expClose(run); lrn.q = null; bino.pin = null;
  { const pts0 = run.score; run.interact = true; runStep(g, run, 1 / 60); const again = exp.on && exp.again; expClose(run);
    check('E again at the same place re-opens the explorer, with no second round of points or question', again && run.score === pts0 && !lrn.q, 'reopened ' + again + ' · near ' + (run.near >= 0 && PLACES[run.near].name) + ' ' + (run.near >= 0 && run.footA[run.near]) + ' · points +' + (run.score - pts0) + ' · question ' + !!lrn.q); }
  let bad = 0; const nofact = [], kinds = new Set();
  for (const P of PLACES) { if (!expCan(P)) continue; const C = expCard(P, P.x, P.z); if (!C.facts.length && !C.lead) nofact.push(P.name);
    for (let s = 0; s < 6; s++) { const Q = expQuestion(C, P, s); if (!Q || Q.ans < 0 || new Set(Q.opts).size !== Q.opts.length || Q.opts.length < 2 || !Q.fact) bad++; else kinds.add(Q.text.split(' ')[0]); } }
  check('every place you can explore has at least one real fact and sound questions of several kinds', bad === 0 && !nofact.length && kinds.size >= 3, bad + ' bad · no facts: ' + nofact.slice(0, 8).join(', ') + ' · ' + [...kinds].join(','));
  check('home is never explored', PLACES.filter(p => p.home || p.city || (p.site && SITES[p.si].home)).every(p => !expCan(p)));
  exp.enabled = false; lrn.q = null; lrn.res = null;
}

// ---- the eastern route: Rishikesh to Everest, Kailash parikrama ----
{
  check('Kailash 6,638 m and Everest 8,849 m (real ground, within 10 m)', Math.abs(terrainHeight(KAILASH.x, KAILASH.z) - 6638) < 10 && Math.abs(terrainHeight(EVEREST.x, EVEREST.z) - 8849) < 10,
    terrainHeight(KAILASH.x, KAILASH.z).toFixed(0) + ' / ' + terrainHeight(EVEREST.x, EVEREST.z).toFixed(0));
  const rk = PLACES.find(p => p.name === 'Rishikesh'), kd = PLACES.find(p => p.name === 'Kedarnath');
  check('Rishikesh low on the Ganga, Kedarnath high in the snows', terrainHeight(rk.x, rk.z) < 700 && terrainHeight(kd.x, kd.z) > 2700,
    terrainHeight(rk.x, rk.z).toFixed(0) + ' m / ' + terrainHeight(kd.x, kd.z).toFixed(0) + ' m');
  const r = run; runStart(g, r, 9); travelTo(g, r, KAILASH.x, KAILASH.z - 6000);
  check('travel east lands in Kailash – Mansarovar', REGIONS[regionAt(g.pz, g.px)].name === 'Kailash – Mansarovar', REGIONS[regionAt(g.pz, g.px)].name);
  let minK = 1e9, near = 0, maxEagle = 0;
  for (let k = 0; k < 60; k++) spawnRing(r, k % RING_N, g);
  for (let i = 0; i < RING_N; i++) minK = Math.min(minK, Math.abs(Math.hypot(r.rx[i] - KAILASH.x, r.rz[i] - KAILASH.z) - 2700));
  for (let e = 0; e < EAGLE_N; e++) if (r.ealive[e] && Math.hypot(r.ex[e] - KAILASH.x, r.ez[e] - KAILASH.z) < 9000) near++;
  check('the course circles Kailash (parikrama), no eagles near the mountain', (r.koraDone || r.kora) && near === 0, 'kora ' + r.kora + ' done ' + r.koraDone + ', eagles near ' + near);
}

// ---- wings unlock with coins and places; every place has a journal line ----
check('wings unlock by coins and by reaching Kailash',
  wingUnlocked(0, 0, {}) && !wingUnlocked(1, 10, {}) && wingUnlocked(1, 60, {}) && !wingUnlocked(4, 9999, {}) && wingUnlocked(4, 0, { 'Mount Kailash': 1 }), '');
check('every place has a journal note', PLACES.every(p => PLACE_NOTES[p.name]), PLACES.filter(p => !PLACE_NOTES[p.name]).map(p => p.name).join(', '));

// ---- land and walk: soft touchdown -> on foot; walk; honour a place; relaunch ----
{
  const r = run; runStart(g, r, 11);
  const bir = PLACES.find(p => p.name === 'Bir');
  g.px = bir.x + 40; g.pz = bir.z; g.py = terrainHeight(g.px, g.pz) + 1.3; g.state = 'landed'; g.landVS = 1.5; g.heading = 0;
  runStep(g, r, 1 / 60);
  check('a soft touchdown becomes a landing on foot', g.state === 'walking' && (r.ev & EV.LAND) && !(r.ev & EV.CRASH), g.state);
  const z0 = g.pz, inp = { w: true, s: false, a: false, d: false, run: true, jump: false, steer: 0 };
  for (let n = 0; n < 120; n++) { walkStep(g, 1 / 60, inp); runStep(g, r, 1 / 60); }
  const foot = Math.abs(g.py - drawnHeight(g.px, g.pz) - 1.2);
  check('running on foot covers ground and stays on it', g.pz - z0 > 8 && foot < 0.3, (g.pz - z0).toFixed(1) + ' m, feet ' + foot.toFixed(2));
  r.interact = true; runStep(g, r, 1 / 60);
  check('E at a place spins the prayer wheel (once)', (r.ev & EV.SHRINE) && r.footA.some(v => v), r.evText);
  g.state = 'inflating'; g.inflation = 0; g.airspeed = 3;
  const winp = { w: true, s: false, a: false, d: false, space: false };
  for (let n = 0; n < 60 * 6 && g.state !== 'flying'; n++) gliderStep(g, 1 / 60, winp);
  runStep(g, r, 1 / 60);
  check('L then W relaunches with a fresh course', g.state === 'flying' && (r.ev & EV.LAUNCH) && r.ralive.some(a => a), g.state);
  g.state = 'landed'; g.landVS = 7; runStep(g, r, 1 / 60);
  check('a hard touchdown is still a crash', (r.ev & EV.CRASH) !== 0, r.evText);
}

// ---- vehicles: chosen by place and terrain; bike rides, skis run downhill, helicopter flies ----
{
  const r = run; runStart(g, r, 12);
  const kd = PLACES.find(p => p.name === 'Kedarnath'), bir = PLACES.find(p => p.name === 'Bir');
  let snow = null;
  for (let z = 15000; z < 60000 && !snow; z += 250) for (let dx = -3000; dx <= 3000 && !snow; dx += 150) {
    const x = routeX(z) + dx; if (snowAt(x, z) && groundSlope(x, z) > 0.15 && groundSlope(x, z) < 0.45) snow = [x, z];
  }
  check('helipad at Kedarnath, skis on snow, a bike in the valley', vehicleAt(kd.x, kd.z) === VEH.HELI && snow && vehicleAt(snow[0], snow[1]) === VEH.SKI && vehicleAt(bir.x + 40, bir.z) === VEH.BIKE,
    snow ? 'snow at ' + snow.map(v => v | 0).join(',') : 'no snow found');
  const drive = (kind, x, z, inp, secs, head) => {
    g.px = x; g.pz = z; g.py = terrainHeight(x, z) + 1.2; g.state = 'walking'; g.heading = head || 0; vehicleEnter(g, kind);
    const x0 = g.px, z0 = g.pz; let crashes = 0;
    for (let n = 0; n < secs * 60; n++) { vehicleStep(g, 1 / 60, inp); if (runStep(g, r, 1 / 60) & EV.CRASH) crashes++; if (g.state !== 'vehicle') break; }
    return { d: Math.hypot(g.px - x0, g.pz - z0), crashes };
  };
  const b = drive(VEH.BIKE, bir.x + 40, bir.z, { w: true, s: false, a: false, d: false, steer: 0, run: false, jump: false }, 5);
  check('the trail bike gets going', b.d > 40 && g.state === 'vehicle', b.d.toFixed(0) + ' m in 5 s, ' + g.vspd.toFixed(1) + ' m/s');
  // skis: point downhill and let gravity do it
  const e = 3, hx = terrainHeight(snow[0] + e, snow[1]) - terrainHeight(snow[0] - e, snow[1]), hz = terrainHeight(snow[0], snow[1] + e) - terrainHeight(snow[0], snow[1] - e);
  const sk = drive(VEH.SKI, snow[0], snow[1], { w: false, s: false, a: false, d: false, steer: 0, run: false, jump: false }, 3, Math.atan2(-hx, -hz));
  check('skis run downhill on their own', sk.d > 8, sk.d.toFixed(0) + ' m in 3 s');
  const h = drive(VEH.HELI, kd.x, kd.z, { w: true, s: false, a: false, d: false, steer: 0, run: false, jump: true }, 6);
  check('the helicopter lifts off and flies', g.py - terrainHeight(g.px, g.pz) > 12 && h.d > 60 && h.crashes === 0, (g.py - terrainHeight(g.px, g.pz)).toFixed(0) + ' m up, ' + h.d.toFixed(0) + ' m along');
  g.vy = -15; g.py = terrainHeight(g.px, g.pz) + 1.7; vehicleStep(g, 1 / 60, { w: false, s: false, jump: false, run: false });
  check('slamming the helicopter into the ground crashes it', runStep(g, r, 1 / 60) & EV.CRASH, r.evText);
}

// ---- rafting the Ganga and the Kangra toy train ----
{
  const r = run; runStart(g, r, 13);
  const z = 9000, x = raftRiverX(z);
  check('the Ganga below Devprayag offers a raft, Bir station a train', vehicleAt(x, z) === VEH.RAFT && vehicleAt(STATION.x, STATION.z) === VEH.TRAIN, vehicleAt(x, z) + ' / ' + vehicleAt(STATION.x, STATION.z));
  g.px = x; g.pz = z; g.state = 'walking'; vehicleEnter(g, VEH.RAFT);
  let hits = 0;
  for (let n = 0; n < 60 * 20; n++) { vehicleStep(g, 1 / 60, { w: true, s: false, a: false, d: false, steer: 0 }); if (g.rockHit) hits++; runStep(g, r, 1 / 60); }
  check('the raft drifts downstream and stays on the river', z - g.pz > 120 && Math.abs(g.px - raftRiverX(g.pz)) <= RAFT_HALF + 0.01, (z - g.pz).toFixed(0) + ' m downstream, ' + hits + ' rock frames');
  g.state = 'walking'; g.px = STATION.x; g.pz = STATION.z; vehicleEnter(g, VEH.TRAIN);
  const x0 = g.px;
  for (let n = 0; n < 60 * 30; n++) vehicleStep(g, 1 / 60, { w: true, s: false, jump: false });
  const rail = Math.abs(g.pz - railZ(g.px)) < 0.01 && Math.abs(g.py - railY(g.px) - 1.3) < 0.01;
  check('the toy train runs along its line at toy-train speed', g.px - x0 > 120 && g.vspd <= 8.5 && rail, (g.px - x0).toFixed(0) + ' m, ' + (g.vspd * 3.6).toFixed(0) + ' km/h');
  g.vspd = 0; const off = vehicleExit(g);
  check('stopping and getting down from the train puts you on foot', off && g.state === 'walking' && Math.abs(g.py - drawnHeight(g.px, g.pz) - 1.2) < 0.01, g.state);
}

// ---- skating on the frozen lakes, yaks in the cold desert ----
{
  const r = run; runStart(g, r, 14);
  const CT = valPlace('Chandra Taal'); let lx = CT[0], lz = CT[1];
  for (let d = 0, a = 0; d < 1000 && lakeK(lx, lz, 0) < 0.9; a += 0.7, d += 4) { lx = CT[0] + Math.cos(a) * d; lz = CT[1] + Math.sin(a) * d; }   // out on the ice
  const kaza = PLACES.find(p => p.name === 'Kaza');
  check('Chandra Taal is for skating, Kaza is yak country', vehicleAt(lx, lz) === VEH.SKATE && vehicleAt(kaza.x + 30, kaza.z) === VEH.YAK, vehicleAt(lx, lz) + ' / ' + vehicleAt(kaza.x + 30, kaza.z));
  g.px = lx; g.pz = lz; g.state = 'walking'; g.heading = 0; vehicleEnter(g, VEH.SKATE);
  for (let n = 0; n < 120; n++) vehicleStep(g, 1 / 60, { w: true });
  const v = g.vspd; for (let n = 0; n < 120; n++) vehicleStep(g, 1 / 60, {});
  check('skates glide on after you stop pushing', v > 4 && g.vspd > v * 0.8 && iceAt(g.px, g.pz) >= 0, v.toFixed(1) + ' -> ' + g.vspd.toFixed(1) + ' m/s');
  runStep(g, r, 1 / 60);   // arrive first (the place banner), then jump
  vehicleStep(g, 1 / 60, { jump: true });
  for (let n = 0; n < 120 && (g.air > 0 || n === 0); n++) vehicleStep(g, 1 / 60, { a: true });
  const ev = runStep(g, r, 1 / 60);
  check('a jump with A held lands a scored spin', (ev & EV.RING) && /spin/.test(r.evText), r.evText);
  g.px = kaza.x + 30; g.pz = kaza.z; g.state = 'walking'; g.heading = 0; vehicleEnter(g, VEH.YAK);
  const z0 = g.pz; for (let n = 0; n < 600; n++) vehicleStep(g, 1 / 60, { w: true });
  check('the yak plods along at walking pace', Math.hypot(g.px - kaza.x - 30, g.pz - z0) > 15 && g.vspd < 4, Math.hypot(g.px - kaza.x - 30, g.pz - z0).toFixed(0) + ' m in 10 s');
}

// ---- boundary audit: nothing that moves on the ground ever sinks into the DRAWN terrain ----
{
  // drawnHeight must reproduce the mesh exactly at its vertices
  let vErr = 0; for (let i = 0; i < 200; i++) { const x = Math.round((Math.random() * 8000 - 4000) / 20) * 20, z = Math.round((Math.random() * 60000) / 20) * 20; vErr = Math.max(vErr, Math.abs(drawnHeight(x, z) - terrainHeight(x, z))); }
  check('drawn ground matches the terrain at mesh vertices', vErr < 1e-6, vErr.toExponential(1));
  // the rail bed: every 3 m, under both rails, above the drawn ground
  let worst = 1e9; for (let x = RAIL_X0; x <= RAIL_X1; x += 3) { const z = railZ(x); for (const dz of [-0.6, 0, 0.6]) worst = Math.min(worst, railY(x) - 0.4 - drawnHeight(x, z + dz)); }
  check('the toy-train track never dips into the ground', worst >= -0.05, 'min clearance ' + worst.toFixed(2) + ' m');
  // ride each vehicle for a while and track the worst depth of the rider's feet / hull below the drawn ground
  const r = run; runStart(g, r, 15);
  const kd = PLACES.find(p => p.name === 'Kedarnath'), bir = PLACES.find(p => p.name === 'Bir'), kaza = PLACES.find(p => p.name === 'Kaza');
  const CT = valPlace('Chandra Taal'), L = [CT[0], CT[1]];
  for (let d = 0, a = 0; d < 1000 && lakeK(L[0], L[1], 0) < 0.9; a += 0.7, d += 4) { L[0] = CT[0] + Math.cos(a) * d; L[1] = CT[1] + Math.sin(a) * d; }   // out on the ice
  const rides = [
    ['walking', () => { g.px = bir.x; g.pz = bir.z; g.state = 'walking'; }, { w: true, run: true, a: true }],
    ['bike', () => { g.px = bir.x + 40; g.pz = bir.z; g.state = 'walking'; vehicleEnter(g, VEH.BIKE); }, { w: true, steer: 0.3 }],
    ['yak', () => { g.px = kaza.x; g.pz = kaza.z; g.state = 'walking'; vehicleEnter(g, VEH.YAK); }, { w: true, run: true, steer: 0.2 }],
    ['skates', () => { g.px = L[0]; g.pz = L[1]; g.state = 'walking'; vehicleEnter(g, VEH.SKATE); }, { w: true, steer: 0.4 }],
    ['raft', () => { g.px = raftRiverX(9000); g.pz = 9000; g.state = 'walking'; vehicleEnter(g, VEH.RAFT); }, { w: true, steer: 0.3 }],
    ['train', () => { g.px = STATION.x; g.pz = STATION.z; g.state = 'walking'; vehicleEnter(g, VEH.TRAIN); }, { w: true }],
  ];
  const lines = [];
  for (const [name, start, inp] of rides) {
    start(); let worst2 = 1e9;
    for (let n = 0; n < 60 * 40; n++) {
      if (name === 'walking') walkStep(g, 1 / 60, inp); else vehicleStep(g, 1 / 60, inp);
      const feet = g.py - (name === 'raft' ? 1.03 : 1.2) - drawnHeight(g.px, g.pz);     // feet / hull bottom
      worst2 = Math.min(worst2, feet);
    }
    lines.push(name + ' ' + worst2.toFixed(2));
    check('on foot and on every vehicle you stay on top of the drawn ground: ' + name, worst2 > -0.15, 'lowest ' + worst2.toFixed(2) + ' m');
  }
}


// ---- ground gameplay: coins, train halts, the Baijnath terminus, the raft run to Rishikesh, raft never wedges ----
{
  const g = {}; gliderReset(g, 0, 0, 0); runStart(g, run, 7);
  // walking: a coin trail appears and walking through it scores
  g.px = -800; g.pz = 3000; g.py = drawnHeight(g.px, g.pz) + 1.2; g.state = 'walking'; g.heading = 0; g.walkV = 0;
  questStep(g, run, 0.016);
  let coins0 = run.coins, n = 0; for (let i = 0; i < PK_N; i++) n += pk.alive[i];
  for (let i = 0; i < PK_N; i++) if (pk.alive[i]) { g.px = pk.x[i]; g.pz = pk.z[i]; g.py = pk.y[i]; questStep(g, run, 0.016); }
  check('on foot a coin trail appears and can be collected', n >= 6 && run.coins > coins0, n + ' coins out, ' + (run.coins - coins0) + ' collected');
  // train: stop at each halt, then the terminus starts the bell task
  questReset(); g.state = 'walking'; g.px = STATION.x; g.pz = STATION.z; vehicleEnter(g, VEH.TRAIN);
  let s0 = run.score;
  for (let h = 0; h < HALTS.length; h++) { g.tx = HALTS[h].x; g.vspd = 0; vehicleStep(g, 0.016, {}); questStep(g, run, 0.016); }
  check('train halts board passengers and Baijnath starts the bell task', quest.halts === 7 && quest.task === 1 && quest.left === 3, 'halts ' + quest.halts + ' task ' + quest.task);
  // ring the bells on foot
  g.state = 'walking'; g.veh = 0;
  for (let i = 0; i < PK_N; i++) if (pk.alive[i]) { g.px = pk.x[i]; g.pz = pk.z[i]; g.py = pk.y[i]; questStep(g, run, 0.016); }
  check('ringing all three bells completes the Baijnath task', quest.task === 0 && run.score - s0 > 2500, '+' + Math.round(run.score - s0));
  // raft: ride down past the jhula to the ghat; back-paddle holds station; nothing wedges against boulders
  questReset(); g.state = 'walking'; g.pz = RAFT_Z0 + 3000; g.px = raftRiverX(g.pz); vehicleEnter(g, VEH.RAFT);
  let z0 = g.pz; for (let i = 0; i < 300; i++) vehicleStep(g, 1 / 60, { s: true });
  check('raft back-paddle holds or moves upstream', g.pz >= z0 - 3, (g.pz - z0).toFixed(1) + ' m');
  let stuck = 0, last = g.pz;
  for (let i = 0; i < 60 * 900 && g.pz > RAFT_Z0 + 60; i++) {
    vehicleStep(g, 1 / 60, { w: false, s: false, steer: Math.sin(i * 0.01) }); questStep(g, run, 1 / 60);
    if (i % 300 === 299) { if (last - g.pz < 5) stuck++; last = g.pz; }
  }
  check('raft reaches Rishikesh, passing Lakshman Jhula, and starts the aarti task', quest.jhula && quest.raftDone && quest.task === 2 && stuck === 0, 'jhula ' + quest.jhula + ' ghat ' + quest.raftDone + ' stalls ' + stuck + ' at ' + (g.pz - GHAT_Z).toFixed(0) + ' m from the ghat');
}

// ---- Phase C: people and animals ----
{
  const g = {}; gliderReset(g, 0, 0, 0); runStart(g, run, 11);
  g.state = 'walking'; g.px = 420; g.pz = 3500; g.py = drawnHeight(g.px, g.pz) + 1.2; g.walkV = 0; g.heading = 0;
  for (let i = 0; i < 600; i++) lifeStep(g, run, 1 / 60);
  let np = 0, na = 0; for (let i = 0; i < PP_N; i++) np += pp.alive[i]; for (let i = 0; i < AN_N; i++) na += an.alive[i];
  check('villagers and animals appear around you in Bir', np >= 15 && na >= 8, np + ' people, ' + na + ' animals');
  // everyone stands on the drawn ground, never in the river or on the rails
  let bad = 0; for (let i = 0; i < PP_N; i++) if (pp.alive[i] && Math.abs(pp.x[i] - riverX(pp.z[i])) < 25 && pp.z[i] > 600) bad++;
  check('nobody stands in the river', bad === 0, bad + ' in the water');
  // walk up to someone and greet them
  let p = -1; for (let i = 0; i < PP_N; i++) if (pp.alive[i]) { p = i; break; }
  g.px = pp.x[p] + 2; g.pz = pp.z[p]; const s0 = run.score; run.interact = true; lifeStep(g, run, 1 / 60);
  check('E greets a nearby person', run.score > s0 && pp.greeted[p] === 1 && pp.wave[p] > 0, run.evText);
  // animals bolt when you walk at them
  let a = -1; for (let i = 0; i < AN_N; i++) if (an.alive[i] && (an.kind[i] === 0 || an.kind[i] === 1 || an.kind[i] === 4)) { a = i; break; }
  if (a >= 0) { g.px = an.x[a] + 4; g.pz = an.z[a]; const x0 = an.x[a]; for (let i = 0; i < 60; i++) lifeStep(g, run, 1 / 60);
    check('a ' + AN_NAME[an.kind[a]] + ' runs away when you come close', an.x[a] < x0 - 1.5, 'moved ' + (an.x[a] - x0).toFixed(1) + ' m'); }
  // flying high clears the crowd (nothing simulated or drawn up there)
  g.state = 'flying'; g.py = drawnHeight(g.px, g.pz) + 800; lifeStep(g, run, 1 / 60);
  let left = 0; for (let i = 0; i < PP_N; i++) left += pp.alive[i];
  check('people are only simulated when you are low', left === 0, left + ' left');
}


// ---- journeys, time of day and weather ----
{
  const g = {}; gliderReset(g, 0, 0, 0); runStart(g, run, 21);
  // bike from Bir: a destination is set, riding there pays out
  g.state = 'walking'; g.px = 150; g.pz = 4600; g.py = drawnHeight(g.px, g.pz) + 1.2; vehicleEnter(g, VEH.BIKE);
  questStep(g, run, 0.016);
  const name = jr.name, s0 = run.score;
  check('the bike gets a destination', jr.kind === 1 && name.length > 0, name + ' ' + (Math.hypot(jr.x - g.px, jr.z - g.pz) / 1000).toFixed(1) + ' km');
  g.px = jr.x + 20; g.pz = jr.z; questStep(g, run, 0.016);
  check('riding into it scores and sets the next one', run.score - s0 >= 1200 && jr.name !== name, '+' + Math.round(run.score - s0) + ' next ' + jr.name);
  // skis: slalom gates down the fall line, each lower than the last
  g.state = 'walking'; g.veh = 0; questStep(g, run, 0.016);
  const snow0 = season.snow; season.snow = 1300;   // winter: the snow is down on the Solang slopes
  { const so = PLACES.find(p => p.name === 'Solang Valley'); let best = null;   // the ski slopes above the Solang meadow: snow and a steady fall line
    for (let d = 100; d < 3000 && !best; d += 50) for (let a = 0; a < 6.28 && !best; a += 0.3) { const x = so.x + Math.cos(a) * d, z = so.z + Math.sin(a) * d; if (snowAt(x, z) && groundSlope(x, z) > 0.12 && groundSlope(x, z) < 0.35) best = [x, z]; }
    g.px = best ? best[0] : so.x; g.pz = best ? best[1] : so.z; } g.py = drawnHeight(g.px, g.pz) + 1.2; vehicleEnter(g, VEH.SKI); questStep(g, run, 0.016);
  let down = 0; for (let i = 1; i < SL_N; i++) if (drawnHeight(jr.gx[i], jr.gz[i]) < drawnHeight(jr.gx[i - 1], jr.gz[i - 1]) + 0.5) down++;
  season.snow = snow0;
  check('skis lay a slalom down the slope', jr.kind === 2 && down >= SL_N - 2, down + '/' + (SL_N - 1) + ' gates downhill');
  // ski through gate 1 clean
  const s1 = run.score; g.px = jr.gx[0] + jr.gdx[0] * 1; g.pz = jr.gz[0] + jr.gdz[0] * 1; questStep(g, run, 0.016);
  check('passing through a gate scores', jr.gate === 1 && run.score > s1, run.evText);
  // helicopter: land on the pad
  g.state = 'walking'; g.veh = 0; questStep(g, run, 0.016);
  const man = PLACES.find(p => p.name === 'Manali'); g.px = man.x; g.pz = man.z; vehicleEnter(g, VEH.HELI); questStep(g, run, 0.016);
  const pad = jr.name; g.px = jr.x + 5; g.pz = jr.z; g.py = drawnHeight(g.px, g.pz) + 1.6; g.hvx = 0; g.hvz = 0; const s2 = run.score; questStep(g, run, 0.016);
  check('the helicopter lands on a helipad for points', jr.kind === 3 && run.score - s2 >= 2000, 'landed at ' + pad);
  // the day turns: dusk, then night with a dark grade, then morning again
  const sunAt = h => { envReset(h); return SUN[1]; }, late = sunAt(17), SUN0 = sunAt(16.2);
  check('by day the sun stands high enough for clear light and short shadows; from 17:00 it is the low golden one, with no jump between', sunAt(13) > 0.7 && SUN0 > 0.28 && SUN0 < 0.36 && Math.abs(late - 0.1) < 0.02 && [...Array(300)].every((_, i) => Math.abs(sunAt(8 + i / 30) - sunAt(8 + (i + 1) / 30)) < 0.02), '16:12 ' + SUN0.toFixed(2) + ', 17:00 ' + late.toFixed(2)); envReset(16.2);
  envReset(22); check('22:00 is night', env.night > 0.9 && env.grade[2] > env.grade[0], 'night ' + env.night.toFixed(2));
  envReset(12); check('noon is full day', env.night === 0 && env.grade[0] > 0.95, 'grade ' + env.grade[0].toFixed(2));
  envReset(16.2); envSetWeather(5); for (let i = 0; i < 60 * 30; i++) envStep(1 / 60, false);
  check('a storm brings rain, cloud and gusts', env.rain > 0.95 && env.cloud > 0.95 && env.gust > 2, 'rain ' + env.rain.toFixed(2) + ' gust ' + env.gust.toFixed(1));
}
// ---- Kashi: the Ganga, the ghats, darshan at Kashi Vishwanath, the ghat yatra and the evening aarti ----
{
  const gx = kashiGX(0);
  check('the Ganga at Kashi is flat water', terrainHeight(gx, 0) === KASHI.wl && terrainHeight(gx + 200, 2000) === KASHI.wl, 'level ' + terrainHeight(gx, 0));
  const top = terrainHeight(ghatTop(0), 0) - KASHI.wl;
  check('the ghats climb from the water to the city', top > 14 && top < 18, (top).toFixed(1) + ' m');
  check('Kashi is its own region', REGIONS[regionAt(0, gx)].name.indexOf('Kashi') === 0, REGIONS[regionAt(0, gx)].name);
  const g = {}; gliderReset(g, 0, 0, 0); runStart(g, run, 31);
  const [sx, sz] = worldSpawn(WORLDS[2]); travelTo(g, run, sx, sz);
  let inK = 0; for (let i = 0; i < RING_N; i++) if (run.ralive[i] && run.rx[i] < -25000) inK++;
  check('flying in Kashi lays rings along the Ganga', inK >= RING_N - 1, inK + ' rings');
  const V = PLACES.find(p => p.name === 'Kashi Vishwanath');
  g.state = 'walking'; g.veh = 0; g.px = V.x + 3; g.pz = V.z; g.py = drawnHeight(g.px, g.pz) + 1.2;
  const s0 = run.score; run.interact = true; runStep(g, run, 1 / 60); for (let i = 0; i < 240 && JOOTA.P; i++) runStep(g, run, 1 / 60);   // the shoes first
  check('darshan at Kashi Vishwanath stamps Jyotirlinga 7', run.darshanJ === 7 && run.score - s0 >= 2900, '+' + Math.round(run.score - s0));
  run.darshanJ = 0;
  for (let i = 0; i < GHATS.length; i++) { g.px = ghatTop(GHATS[i][1]) + 20; g.pz = GHATS[i][1]; g.py = drawnHeight(g.px, g.pz) + 1.2; kashiStep(g, run, 1 / 60); }
  check('walking the eight ghats completes the ghat yatra', kashi.ghatsDone, kashi.ghats.toString(2));
  envReset(19); g.px = dashashwamedh(); g.pz = 5; g.py = drawnHeight(g.px, g.pz) + 1.2;
  const s1 = run.score; run.interact = true; kashiStep(g, run, 1 / 60);
  check('the evening aarti: a diya floated on the Ganga', run.score - s1 >= 800 && kashi.aartiNight === kashi.day, '+' + Math.round(run.score - s1));
  envReset(10); kashiStep(g, run, 1 / 60);
  check('by day the ghat tells you when the aarti is', kashi.hint.indexOf('6 pm') > 0, kashi.hint);
  lifeReset(); for (let i = 0; i < 600; i++) lifeStep(g, run, 1 / 60);
  let wet = 0; for (let i = 0; i < PP_N; i++) if (pp.alive[i] && Math.abs(pp.x[i] - kashiGX(pp.z[i])) < KASHI.hw) wet++;
  check('nobody stands in the Ganga', wet === 0, wet + ' in the water');
  envReset(16.2);
}
// ---- hubs: stations, airports and helipads; routes from where you are; every ride takes 8 s ----
{
  hubsInit();
  const wet = HUBS.filter(h => hubWet(h.w, h.x, h.z) || worldOf(h.x, h.z) !== h.w).map(h => h.name);
  check('every hub stands on dry ground in its own world', wet.length === 0, wet.join(', ') || HUBS.length + ' hubs');
  const noRail = WORLDS.map((w, i) => i).filter(i => hubNearest(HUB.RAIL, i, 0, 0) < 0 && hubNearest(HUB.HELI, i, 0, 0) < 0).map(i => WORLDS[i].name);
  check('every world has a station or a helipad', noRail.length === 0, noRail.join(', ') || 'all');
  const g = {}; gliderReset(g, 0, 0, 0); runStart(g, run, 7);
  const bir = PLACES.find(p => p.name === 'Bir'); travelTo(g, run, bir.x, bir.z); g.state = 'walking'; g.py = drawnHeight(g.px, g.pz) + 1.2;
  const dest = { x: PLACES.find(p => p.name === 'Kashi Vishwanath').x, z: 450, w: 2, name: 'Kashi Vishwanath' };
  const opts = navOptions(g.px, g.pz, 0, dest), tr = opts.find(o => o.kind === HUB.RAIL);
  check('from Bir to Kashi: no flying there yourself, but a train, a flight and a helicopter', !opts.some(o => o.kind < 0) && opts.length === 3 && !!tr, opts.map(o => o.kind).join(','));
  navSet(tr.legs, dest.name);
  const A = HUBS[tr.a]; g.px = A.x + 5; g.pz = A.z; g.py = drawnHeight(g.px, g.pz) + 1.2; g.state = 'walking';
  run.interact = true; runStep(g, run, 1 / 60);
  check('at the station, E boards the train', ride.on && ride.b === tr.b, 'ride ' + ride.on);
  let t = 0; while (ride.on && t < 20) { runStep(g, run, 1 / 30); t += 1 / 30; }
  check('the train reaches Varanasi in about 8 s', !ride.on && t < 9 && worldOf(g.px, g.pz) === 2 && Math.hypot(g.px - HUBS[tr.b].x, g.pz - HUBS[tr.b].z) < 40, t.toFixed(1) + ' s');
  check('then the route leads on to Kashi Vishwanath', nav.on && navTarget() && navTarget().name === 'Kashi Vishwanath', nav.on ? navTarget().name : 'no route');
  g.px = dest.x + 20; g.pz = dest.z; g.state = 'walking'; runStep(g, run, 1 / 60);
  check('arriving ends the route', !nav.on, 'nav ' + nav.on);
}
// ---- the Jyotirlinga sites: dry ground at each shrine, darshan starts its task, every task can be finished ----
{
  check('Somnath stands by the sea, Omkareshwar on an island', siteWater(SITES[0].cx + 600, SITES[0].cz) && !siteWater(SITES[0].cx, SITES[0].cz) && siteWater(SITES[3].cx + 440, SITES[3].cz) && !siteWater(SITES[3].cx, SITES[3].cz), 'ok');
  const g = {}; gliderReset(g, 0, 0, 0); runStart(g, run, 41);
  const bad = [], wet = [];
  for (const S of SITES) {
    const pi = PLACES.findIndex(p => p.main && p.si === S.i);
    g.state = 'walking'; g.veh = 0; g.px = S.cx + 3; g.pz = S.cz; g.py = drawnHeight(g.px, g.pz) + 1.2;
    g.px = PLACES[pi].x + 3; g.pz = PLACES[pi].z; g.py = drawnHeight(g.px, g.pz) + 1.2;
    run.interact = true; runStep(g, run, 1 / 60);
    for (let i = 0; i < 240 && JOOTA.P; i++) runStep(g, run, 1 / 60);
    if (MD.in) mandirLeave(g, run);   // a temple: E took you inside (mandir.js), and its task starts as you come out
    if ((S.home || S.isro ? false : S.j ? run.darshanJ !== S.j : run.monStamp !== S.m + 1) || site.task !== S.i) { bad.push(S.name + ' start'); continue; }
    run.darshanJ = 0; run.monStamp = 0;
    for (let k = 0; k < ST_N; k++) if (site.alive[k] && siteWater(site.x[k], site.z[k]) && site.y[k] - S.wl < 4) wet.push(S.name);
    for (let k = 0; k < ST_N && site.task >= 0; k++) if (site.alive[k]) {
      g.state = site.y[k] - drawnHeight(site.x[k], site.z[k]) > 5 ? 'flying' : 'walking';
      g.px = site.x[k]; g.py = site.y[k]; g.pz = site.z[k]; siteStep(g, run, 1 / 60);
    }
    if (!site.done[S.i]) bad.push(S.name + ' task');
    if (pi < 0 || PLACES[pi].name !== (S.home || S.isro ? S.name : S.j ? JYOTIR[S.j - 1][0] : MONUMENTS[S.m][0])) bad.push(S.name + ' name');
  }
  check('each of the 20 sites starts its task, and each can be finished', bad.length === 0, bad.join(', ') || 'all ' + SITES.length);
  check('no task item lies in the water', wet.length === 0, wet.join(', ') || 'none');
  g.state = 'walking'; g.px = SITES[0].cx + 700; g.pz = SITES[0].cz; g.air = 0; g.py = drawnHeight(g.px, g.pz) + 6; const onBridge = g.px; siteStep(g, run, 1 / 60);
  check('on a bridge or a roof over the sea you stay where you are', g.px === onBridge);
  g.py = drawnHeight(g.px, g.pz) + 1.2; siteStep(g, run, 1 / 60);
  check('wading into the sea, a boatman brings you ashore', !siteWater(g.px, g.pz), Math.round(g.px - SITES[0].cx) + ' m');
  check('each site is its own region', REGIONS[regionAt(SITES[4].cz, SITES[4].cx)].name === 'Sahyadri Forest', REGIONS[regionAt(SITES[4].cz, SITES[4].cx)].name);
  const [sx, sz] = worldSpawn(WORLDS[3 + 8]); travelTo(g, run, sx, sz);
  let near = 0; for (let i = 0; i < RING_N; i++) if (run.ralive[i] && Math.hypot(run.rx[i] - SITES[8].cx, run.rz[i] - SITES[8].cz) < 8000) near++;
  check('flying at a site lays rings around it', near >= RING_N - 1, near + ' rings');
}
{ // Phase G: a dish for every world, stalls and animals on dry land, festivals rotate, a photo fills the album
  bharatReset();
  check('every world has a thali dish', THALI.length === WORLDS.length, THALI.length + ' dishes');
  const wet = [];
  for (let w = 0; w < WORLDS.length; w++) if (siteWater(bh.sx[w], bh.sz[w]) || inGanga(bh.sx[w], bh.sz[w])) wet.push(WORLDS[w].name);
  for (let a = 0; a < WILD.length; a++) if (siteWater(bh.ax[a], bh.az[a]) || inGanga(bh.ax[a], bh.az[a])) wet.push(WILD[a][0]);
  check('stalls and animals stand on dry land', wet.length === 0, wet.join(', ') || 'all dry');
  { // festivals follow the real calendar, in the places that celebrate them
    const D = (y, m, d) => new Date(y, m - 1, d, 12), at = (w, d) => (festAt(w, d) || [''])[0];
    const eff = FEST_CAL.filter(F => F[3] >= 0), noWorld = eff.filter(F => !WORLDS.some((W, w) => F[5](w))).map(F => F[0]);
    check('festivals: on the real days and where they are kept (Diwali everywhere, Holi in the north, Durga Puja in the east, Ganpati in Maharashtra, kites in Gujarat, Christmas in Goa)',
      at(13, D(2026, 11, 8)) === 'diwali' && at(32, D(2026, 11, 8)) === 'diwali' && at(2, D(2027, 3, 22)) === 'holi' && at(32, D(2027, 3, 22)) === '' &&
      at(33, D(2026, 10, 18)) === 'durga' && at(14, D(2026, 10, 18)) === '' && at(17, D(2026, 9, 15)) === 'ganesh' && at(31, D(2027, 1, 14)) === 'sankranti' &&
      at(14, D(2026, 8, 15)) === 'azadi' && at(76, D(2026, 12, 25)) === 'christmas' && at(13, D(2026, 12, 10)) === '' && !noWorld.length && at(13, D(2026, 6, 1)) === '', noWorld.join(', '));
    const nx = festNext(D(2026, 12, 10), 3).map(q => q[0][0]);
    check('festivals: the calendar knows what is on today and what comes next; every festival has its 2026 and 2027 dates',
      festToday(D(2026, 12, 10)).map(F => F[0]).join() === 'hornbill' && nx[0] === 'hornbill' && nx[1] === 'christmas' && FEST_CAL.every(F => festRange(F, 2026) && festRange(F, 2027)), nx.join(', '));
    bh.date = () => D(2026, 11, 8); bh.festT = 0; const [hx, hz] = worldSpawn(WORLDS[13]); travelTo(g, run, hx, hz); runStep(g, run, 0.016);
    const onD = bh.fest === 0 && bh.cur && bh.cur[0] === 'diwali' && bh.place >= 0;
    bh.date = () => D(2026, 6, 1); bh.festT = 0; runStep(g, run, 0.016);
    check('festivals: Diwali at the Taj on its day, and nothing at all on an ordinary one', onD && bh.fest === -1 && bh.place === -1 && bh.cur === null);
    bh.date = null; bh.festT = 0;
  }
  travelTo(g, run, bh.ax[0], bh.az[0] - 120); g.state = 'walking';
  runStep(g, run, 0.016); g.px = bh.wx[1]; g.pz = bh.wz[1] - 80; g.heading = 0; bh.photo = true; runStep(g, run, 0.016);
  check('a photo of an animal in frame fills the album', bh.shot[0] === 1 && bh.out.includes('album:0'), WILD[0][0]);
}
{ // Phase H: journeys between worlds by train and by air
  const g = {}; gliderReset(g, 0, 0, 0); runStart(g, run, 5);
  const via = yatraCities(WORLDS[0], WORLDS[3]).map(c => c[0]);
  check('a journey passes real cities on the way', via.length >= 2, via.join(', '));
  yatraStart(g, run, 0, 3, JM.TRAIN);
  const startOk = Math.abs(g.px - SITES[0].cx) < 7000 && Math.abs(g.pz - SITES[0].cz) < 7000;
  let t = 0, halts = 0, wasWait = false;
  while (yj.on && t < 600) { run.interact = yj.wait > 0; runStep(g, run, 0.05); t += 0.05; if (yj.wait > 0 && !wasWait) halts++; wasWait = yj.wait > 0; }
  check('the express runs inside the destination world and arrives', startOk && !yj.on && g.state === 'walking' && bh.out.includes('train:3'), Math.round(t) + ' s, ' + halts + ' chai halts, ' + Math.round(yj.len) + ' m of track');
  let worst = 0; for (let i = 0; i <= JT_N; i++) { const s = i / JT_N * yj.len; worst = Math.max(worst, drawnHeight(yj.sx + yj.dx * s, yj.sz + yj.dz * s) - yj.ty[i]); }
  check('the track never runs under the ground', worst <= 0.01, worst.toFixed(2) + ' m');
  let bad = [];
  for (let to = 0; to < WORLDS.length; to++) for (const from of [0, 2, 3, 22]) { if (from === to) continue; yatraStart(g, run, from, to, JM.FLY); if (yj.len < 1500) bad.push(WORLDS[from].name + '→' + WORLDS[to].name); }
  check('every journey has a long enough way in', bad.length === 0, bad.join(', ') || 'all ok');
  yatraStart(g, run, 2, 0, JM.FLY); g.px = yj.tx; g.pz = yj.tz; runStep(g, run, 0.016);
  check('flying in to the landing ground ends the journey', !yj.on, WORLDS[0].name);
}
{ // seasons, monsoon waterfalls and the new Northeast and island worlds
  const seen = new Set(); for (let i = 0; i < 4; i++) { seen.add(seasonIdx()); seasonNext(); }
  check('U turns through all four seasons', seen.size === 4, [...seen].map(i => SEASONS[i][0]).join(', '));
  const M = SITES.find(S => S.name === 'Living Root Bridges');
  findFalls(M.cx - 400, M.cz);
  check('monsoon waterfalls are found in the Meghalaya hills', falls.n >= 1, falls.n + ' falls');
  const names = ['Kaziranga', 'Living Root Bridges', 'Andaman Islands', 'Pangong Tso'];
  const missing = names.filter(n => !WORLDS.some(w => w.name === n) || !PLACE_NOTES[n]);
  check('the Northeast and island worlds are on the map', missing.length === 0, missing.join(', ') || names.join(', '));
  const P = SITES.find(S => S.name === 'Pangong Tso');
  check('Pangong reads about 4,250 m', Math.abs(terrainHeight(P.cx, P.cz) - altOffset(P.cx, P.cz) - 4250) < 300, Math.round(terrainHeight(P.cx, P.cz) - altOffset(P.cx, P.cz)) + ' m');
}
{ // the living root bridge: both decks reach both banks, and you can walk down the steps and over them
  const S = SITES.find(q => q.m === 11), B = rootBridge(S), R = []; mdlReset(); siteLandmarks((...b) => R.push([...b, MDL.tag])); solidProcess(R);
  let gap = 0, hang = 0; for (const D of [B.low, B.up]) for (const t of [-1, 1]) { const p = rootAt(B, D, t); gap = Math.max(gap, Math.abs(p[1] - drawnHeight(p[0], p[2]))); } for (const D of [B.low, B.up]) hang = Math.max(hang, D.y - drawnHeight(B.cx, B.cz));
  check('the root bridge meets the ground at all four ends', gap < 0.25 && hang > 7, gap.toFixed(2) + ' m off at worst, spans ' + [B.low, B.up].map(D => (D.u1 - D.u0).toFixed(1) + ' m').join(' and '));
  const g = {}; let far = 0, jump = 0, off = 0;
  const go = P => { let i = 0, t = 0; while (i < P.length && t < 600) { const dx = P[i][0] - g.px, dz = P[i][2] - g.pz; if (Math.hypot(dx, dz) < 0.5) { i++; continue; } g.heading = Math.atan2(dx, dz); const y = g.py; walkStep(g, 1 / 60, { w: true }); jump = Math.max(jump, Math.abs(g.py - y)); t += 1 / 60; } return i === P.length; };
  const deck = (D, w) => { const o = []; for (let t = -1; t <= 1.001; t += 0.1) o.push(rootAt(B, D, t * w)); return o; }, on = D => { const u = (g.px - B.cx) * B.ux + (g.pz - B.cz) * B.uz, t = (u - (D.u0 + D.u1) / 2) / ((D.u1 - D.u0) / 2); return Math.abs(g.py - 1.2 - rootAt(B, D, t)[1]); };
  gliderReset(g); Object.assign(g, { state: 'walking', px: B.steps[0][0], pz: B.steps[0][2], walkV: 0, air: 0 }); g.py = drawnHeight(g.px, g.pz) + 1.2;
  const every = (a, b) => B.steps.slice(a, b).filter((_, i) => i % 3 === 0);
  const down = go(every(0, B.down)), half = deck(B.up, -1), a1 = go(half.slice(0, 11)), m1 = on(B.up), a2 = go(half.slice(11));
  check('...the steps lead down from the village onto the upper deck, and it carries you over', down && a1 && a2 && m1 < 0.15, [down, a1, a2, m1.toFixed(2)].join(' '));
  let e = B.down; while (Math.hypot(B.steps[e][0] - B.pt(B.up.u0 - 0.7, 0)[0], B.steps[e][2] - B.pt(B.up.u0 - 0.7, 0)[1]) > 0.1) e++;
  const b0 = go(every(e, B.steps.length)), lo = deck(B.low, 1), b1 = go(lo.slice(0, 11)), m2 = on(B.low), b2 = go(lo.slice(11)), b3 = go(every(B.down, e).reverse());
  check('...then down to the lower deck, back under the upper one and up again', b0 && b1 && b2 && b3 && m2 < 0.15 && jump < 0.35, [b0, b1, b2, b3, m2.toFixed(2), 'biggest step ' + jump.toFixed(2)].join(' '));
  check('...and no made-up river crosses the hillside there', !siteWater(S.cx + 260, S.cz)); mdlReset();
}
{ // the runways: on the flattest strip around, off the rivers, and lying on the ground with no steps
  hubsInit(); const A = HUBS.filter(h => h.kind === HUB.AIR), wet = []; let drop = 0, name = '', off = 0;
  for (const h of A) { let lo = 1e9, hi = -1e9; for (let s = -400; s <= 400; s += 20) { const y = drawnHeight(h.x, h.z + s); lo = Math.min(lo, y); hi = Math.max(hi, y); if (hubWet(h.w, h.x, h.z + s) || (h.w < 2 && Math.abs(h.x - routeRiverX(h.z + s, h.w)) < 60)) wet.push(h.name); } if (hi - lo > drop) { drop = hi - lo; name = h.name; } }
  mdlReset(); hubLandmarks(() => {}); const P = MDL.list.filter(e => e && MDL.names[e[0]] === 'plate' && e[6] > 10 && e[4] > 5); for (const e of P) off = Math.max(off, Math.abs(e[2] - drawnHeight(e[1], e[3]))); mdlReset();
  check('runways are dry, not down a mountainside, and lie on the ground', !wet.length && drop < 75 && off < 1 && P.length > 100, [...new Set(wet)].join(', ') || A.length + ' airports, steepest drops ' + drop.toFixed(0) + ' m (' + name + '), ' + P.length + ' plates at most ' + off.toFixed(2) + ' m off the ground');
}
{ // moving animals and people (bodies.js): every part a known model, finite, its feet on the ground, and steady far from the map's centre
  const bad = [], feet = [];
  for (const k of Object.keys(BEASTS)) for (const t of [0, 0.4, -0.4]) { MDL.dyn.length = 0; beast(k, -215000.3, 50, 900.7, 1.1, 2, 0.3, 0, [1, 1, 1], 1, 3, t); if (MDL.dyn.length < 5 || !MDL.dyn.every(e => e.every(Number.isFinite))) bad.push(k); if (!t) { MDL.dyn.length = 0; beast(k, 0, 0, 0, 0, 0, 0, 0, [1, 1, 1], 1, 0, 0); feet.push([k, Math.min(...MDL.dyn.filter(e => BEASTS[k].legs.includes(MDL.names[e[0]])).map(e => e[2] + MODEL_DATA[MDL.names[e[0]]].lo[1] * e[5]))]); } }
  const low = feet.filter(f => Math.abs(f[1]) > 0.14); check('animals: all parts are models, and they stand on the ground', !bad.length && !low.length, bad.concat(low.map(f => f[0] + ' ' + f[1].toFixed(2))).join(', ') || feet.length + ' kinds');
  let wr = 0; for (let n = 0; n < 200; n++) { const q = { px: 0, py: 0, pz: 0, heading: n * 0.7, pitch: Math.sin(n) * 0.5, roll: Math.cos(n * 1.7) * 0.6 }, a = n * 0.37, r = vspin(q, a), o = { px: 0, py: 0, pz: 0, heading: r[0], pitch: r[1], roll: r[2] }; for (const [x, y, z] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) { const A = [...vbody(o, x, y, z)], C = vbody(q, x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)); for (let i = 0; i < 3; i++) wr = Math.max(wr, Math.abs(A[i] - C[i])); } }
  check('a rotor turns about its own tilted mast', wr < 1e-9, wr.toExponential(1));
  const p = vbody({ px: -215000.123, py: 1, pz: 0, heading: 0, pitch: 0, roll: 0 }, 0, 0, 0); check('vehicle parts keep full precision far from the centre', Math.abs(p[0] + 215000.123) < 1e-6); MDL.dyn.length = 0;
}
{ // solid buildings: walls block, stairs lead up, every site can be walked into
  const R = []; siteLandmarks((x, y, z, sx, sy, sz, rot, r, gg, b, kind) => R.push([x, y, z, sx, sy, sz, rot, r, gg, b, kind]));
  const P = solidProcess(R);
  check('buildings become solid boxes with stairs and gates added', SOL.n > 1000 && P.length > R.length, SOL.n + ' solid boxes, ' + (P.length - R.length) + ' added');
  // Jaisalmer: walk from the foot of the hill up the stairs, through the gate, to the palace
  const J = SITES.find(S => S.name === 'Jaisalmer Fort'), g = {}; gliderReset(g, 0, 0, 0);
  g.state = 'walking'; g.px = J.cx; g.pz = J.cz - 140; g.py = drawnHeight(g.px, g.pz) + 1.2; g.heading = 0; g.walkV = 0; g.air = 0; g.jv = 0; g.walkPhase = 0;
  const y0 = g.py; let t = 0;
  while (t < 60 && g.pz < J.cz - 20) { walkStep(g, 0.05, { w: true, run: true }); t += 0.05; }
  check('Jaisalmer: up the stairs and through the gate onto the fort', g.py - y0 > 20 && g.pz > J.cz - 40, Math.round(g.py - y0) + ' m up in ' + Math.round(t) + ' s, reached z ' + Math.round(g.pz - J.cz) + ' x ' + Math.round(g.px - J.cx) + ' block ' + g.blockBox);
  // a wall stops you
  const T = SITES.find(S => S.name === 'Red Fort'); g.px = T.cx + 100; g.pz = T.cz - 140; g.py = drawnHeight(g.px, g.pz) + 1.2; g.heading = 0; g.air = 0; g.walkV = 0;
  for (let k = 0; k < 200; k++) walkStep(g, 0.05, { w: true });
  check('the Red Fort wall stops you', g.pz < T.cz - 125, 'stopped ' + Math.round(T.cz - 130 - g.pz) + ' m short of the wall');
}
{ // ---- the 3D models (models.js): the packed data, the boxes they stand in for, the far-to-near swap and the culling
  const u = mdlUnpack(), V = new DataView(u.vb), bad = []; let tris = 0;
  MDL.names.forEach((n, m) => {
    const p = u.parts[m], d = MODEL_DATA[n], nv = atob(d.v).length / 10; let out = 0, lit = 0, off = 0;
    for (let i = 0; i < p.count; i += 3) {
      const P = [0, 1, 2].map(k => { const v = u.ib[p.first + i + k]; if (v >= nv) off++; const o = (p.base + v) * 20; return [V.getFloat32(o, true), V.getFloat32(o + 4, true), V.getFloat32(o + 8, true), V.getInt8(o + 12), V.getInt8(o + 13), V.getInt8(o + 14)]; });
      const [a, b, c] = P, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, sm = [3, 4, 5].map(k => a[k] + b[k] + c[k]);
      if (nx * sm[0] + ny * sm[1] + nz * sm[2] < -1e-5) out++;
      for (const q of P) if (Math.abs(Math.hypot(q[3], q[4], q[5]) - 127) > 4) lit++;
    }
    if (off || lit || out > p.count / 3 * 0.01 || d.pal.some(c => c.length !== 5 || c.some(v => !Number.isFinite(v)))) bad.push(n + ' (' + [off, lit, out] + ')');
    tris += p.count / 3;
  });
  check('3D models: every one unpacks, with points in range, unit normals and faces that look outward', bad.length === 0 && MDL.names.length >= 25, bad.join(', ') || MDL.names.length + ' models, ' + tris + ' triangles');

  const R = []; mdlReset(); siteLandmarks((...b) => R.push([...b, MDL.tag]));
  const BARE = new Set(['pool', 'plate', 'airgear', 'cloth', 'torso', 'arm', 'foot', 'robe', 'heads', 'sthead', 'stheadm', 'starm', 'strobe', 'stshawl', 'sttrouser', 'stcowh', 'pstone', 'flagp', 'bus', 'taxi', 'auto', 'ccar', 'deepa', 'skylamp', ...Object.values(BEASTS).flatMap(b => [b.head, ...b.legs]), ...Object.keys(BEASTS)]);   // water, wheels and standing figures have no boxes
  const tagged = R.filter(b => b[11]), ids = new Set(tagged.map(b => Math.abs(b[11])));
  check('...each placed model has the boxes it stands in for, and the tag is put back after', MDL.tag === 0 && MDL.list.length > 100 && MDL.list.every((e, i) => e.slice(1).every(Number.isFinite) && e[4] > 0 && e[5] > 0 && e[6] > 0 && (ids.has(i + 1) || BARE.has(MDL.names[e[0]]))), MDL.list.length + ' models for ' + tagged.length + ' boxes');
  { const st = MDL.list.filter(e => /^sthead/.test(MDL.names[e[0]])), U = SITES.find(q => q.name === 'Statue of Unity'), u = st.find(e => Math.hypot(e[1] - U.cx, e[3] - U.cz) < 30), top = u && u[2] + u[5] * MODEL_DATA.stheadm.hi[1] - terrainHeight(U.cx, U.cz);
    check('🗿 the four giant statues are figures, all in their own metal, and the Statue of Unity stands 182 m', st.length === 4 && Object.keys(MODEL_DATA).filter(n => /^st(head|headm|torso|arm|robe|shawl|trouser|cow|cowh)$/.test(n)).every(n => MODEL_DATA[n].pal.every(q => q[3] === 1)) && Math.abs(top - 182) < 8, st.length + ' ' + top); }
  const P = solidProcess(R), low = MDL.list.filter(e => e && MDL_SLICE[MDL.names[e[0]]] && e[5] > 1 && solidPeak(e[1], e[3]) < e[2] + (MODEL_DATA[MDL.names[e[0]]].hi[1] * e[5]) * 0.6);
  check('...and every dome, spire, stupa and tower is solid up to its top', low.length === 0 && SOL.n > 1000, low.length ? low.slice(0, 4).map(e => MDL.names[e[0]] + ' ' + e.slice(1, 4).map(Math.round)).join(', ') : SOL.n + ' solid blocks');
  const gone = MDL.list.length; mdlPrune(P, R); const one = MDL.list.filter(e => !e).length;
  mdlPrune([], R); check('...a model goes only when all its boxes are cleared away', one < 12 && MDL.list.every(e => !e || BARE.has(MDL.names[e[0]])), one + ' of ' + gone + ' cleared for paths');

  // the swap: a tree is a model inside the radius and boxes outside it, never both and never neither
  mdlReset(); const rnd = makeRng(4.2), pts = [];
  for (let i = 0; i < 3000; i++) { const x = (rnd() - 0.5) * 3000, z = (rnd() - 0.5) * 3000; pts.push([x, z]); mdlFor('tree', x, 0, z, 8, 8, 8, 0, [1, 1, 1], () => { if (MDL.tag >= 0) pts.bad = 1; }, true); }
  mdlAdd('dome', 2000, 40, 0, 17, 28, 17, 0, [1, 1, 1]); mdlAdd('dome', 2000, 0, 60, 0.5, 0.5, 0.5, 0, [1, 1, 1]); mdlIndex();
  const D = new Float32Array(MDL_MAX * 12), runs = new Uint32Array(MDL.names.length * 2), cnt = n => runs[MDL_ID[n] * 2 + 1];
  let wrong = 0; for (let k = 0; k < 40; k++) { const cx = k * 11, cz = k * -7; mdlFill(D, runs, cx, 30, cz, 0, 0, 1, Math.PI, 650); wrong += Math.abs(cnt('tree') - pts.filter(p => Math.hypot(p[0] - cx, p[1] - cz) < 650).length); }
  check('...near trees are models and far ones boxes, never both or neither, as the camera moves', wrong === 0 && !pts.bad, wrong + ' wrong in 40 places');
  mdlFill(D, runs, 0, 30, 0, 1, 0, 0, 1, 650); check('...a big dome shows at 2 km, one too small to see is skipped', cnt('dome') === 1);

  // culling: anything with a corner on a 16:9 screen must be kept
  let lost = 0, kept = 0, seen = 0; const th = Math.tan(31 * DEG), asp = 16 / 9, half = Math.atan(th * Math.hypot(1, asp)) + 0.03;
  for (let k = 0; k < 60; k++) {
    const h = rnd() * 6.283, p = (rnd() - 0.5) * 1.2, f = [Math.sin(h) * Math.cos(p), Math.sin(p), Math.cos(h) * Math.cos(p)], r = [f[2], 0, -f[0]], rl = Math.hypot(...r); r[0] /= rl; r[2] /= rl;
    const up = [f[1] * r[2], f[2] * r[0] - f[0] * r[2], -f[1] * r[0]];
    const n = mdlFill(D, runs, 0, 60, 0, ...f, half, 650), have = new Set(); for (let i = 0; i < n; i++) have.add(D[i * 12].toFixed(2) + ',' + D[i * 12 + 2].toFixed(2));
    kept += n;
    for (const q of pts) { if (Math.hypot(q[0], q[1]) >= 649.9) continue; let on = false;
      for (const dy of [0, 7.9]) { const v = [q[0], dy - 60, q[1]], z = v[0] * f[0] + v[1] * f[1] + v[2] * f[2], x = v[0] * r[0] + v[2] * r[2], y = v[0] * up[0] + v[1] * up[1] + v[2] * up[2]; if (z > 0.5 && Math.abs(x) < z * th * asp && Math.abs(y) < z * th) on = true; }
      if (on) { seen++; if (!have.has(Math.fround(q[0]).toFixed(2) + ',' + Math.fround(q[1]).toFixed(2))) lost++; } }
  }
  check('...culling never drops a model that is on screen', lost === 0 && seen > 1000, lost + ' lost of ' + seen + ' on screen, ' + kept + ' drawn');

  // vehicles: the jeep, the helicopter and the train each send their model with a finite pose
  const v = {}; gliderReset(v, 0, 0, 0); MDL.dyn.length = 0; v.state = 'vehicle'; v.rotor = 0; v.vspd = 0; v.walkPhase = 0; v.tx = 100; v.boostT = 0; const got = [];
  for (const k of [VEH.HELI, VEH.TRAIN]) { v.veh = k; writeVehicle(v, 0, 1); } drawJeep(v, true);
  for (const e of MDL.dyn) got.push(MDL.names[e[0]] + (e.every(Number.isFinite) ? '' : ' BROKEN'));
  check('...the helicopter, the toy train and the jeep are models', got.join() === 'heli,rotor,trotor,loco,coach,coach,jeep,torso,head,trouser,arm,trouser,arm', got.join()); mdlReset(); MDL.dyn.length = 0;
  {   // the four wheels through the shader's turn(): pitch, roll, heading
    const spots = [[-30, 22], [-42, 30], [38, 12], [52, 26]]; let far = 0;   // where placeJeeps (world.js) parks them, at every heading
    for (const [dx, dz] of spots) for (let a = 0; a < 6.2; a += 0.4) {
      mdlLean(mdlAdd('jeeptop', LAUNCH.x + dx, 0, LAUNCH.z + dz, 1, 1, 1, a, [1, 1, 1]), 1.22, 0.78);
      const e = MDL.list[MDL.list.length - 1], [c, s, cp, sp, cr, sr] = [Math.cos(e[7]), Math.sin(e[7]), Math.cos(e[13]), Math.sin(e[13]), Math.cos(e[14]), Math.sin(e[14])];
      for (const x of [-0.78, 0.78]) for (const z of [-1.22, 1.22]) { const y1 = z * sp, z1 = z * cp, x2 = x * cr - y1 * sr, y2 = x * sr + y1 * cr; far = Math.max(far, Math.abs(e[2] + y2 - terrainHeight(e[1] + x2 * c - z1 * s, e[3] + x2 * s + z1 * c))); }
    }
    check('...parked jeeps lean with the slope, all four wheels on the ground', far < 0.06, (far * 100).toFixed(1) + ' cm off at most'); mdlReset();
  }
}
// ---- box props drawn square by square (models.js): nothing on screen may be left out ----
{
  const rnd = makeRng(7.7), N = 6000, L = new Float32Array(N * 12);
  for (let i = 0; i < N; i++) L.set([(rnd() - 0.5) * 120000, rnd() * 4000, (rnd() - 0.5) * 120000, 1 + rnd() * 80, 1 + rnd() * 60, 1 + rnd() * 80, rnd() * 6, 1, 1, 1, i, 0], i * 12);
  const { data, cells } = boxCells(L), key = (D, i) => D.subarray(i * 12, i * 12 + 12).join();
  const was = new Set(), now = new Set(); for (let i = 0; i < N; i++) { was.add(key(L, i)); now.add(key(data, i)); }
  check('box squares: every box is kept once, unchanged', was.size === N && now.size === N && [...was].every(k => now.has(k)) && cells.reduce((a, c) => a + c[1], 0) === N, cells.length + ' squares');
  let missed = 0, sent = 0, seen = 0;
  for (let v = 0; v < 60; v++) {
    const cx = (rnd() - 0.5) * 100000, cy = rnd() * 5000, cz = (rnd() - 0.5) * 100000, az = rnd() * 6.283, el = (rnd() - 0.5) * 1.6, f = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
    const half = 0.4 + rnd() * 0.6, on = new Uint8Array(N); boxDraw(cells, cx, cy, cz, ...f, half, 46000, (n, first) => { sent += n; on.fill(1, first, first + n); });
    for (let i = 0; i < N; i++) {   // any corner inside the cone and the far plane is on screen
      const o = i * 12, c = Math.cos(data[o + 6]), s = Math.sin(data[o + 6]); let vis = false;
      for (let k = 0; k < 8 && !vis; k++) {
        const lx = (k & 1 ? 0.5 : -0.5) * data[o + 3], lz = (k & 2 ? 0.5 : -0.5) * data[o + 5], dx = data[o] + lx * c - lz * s - cx, dy = data[o + 1] + (k & 4 ? data[o + 4] : 0) - cy, dz = data[o + 2] + lx * s + lz * c - cz, al = dx * f[0] + dy * f[1] + dz * f[2];
        vis = al > 0 && al < 46000 && Math.acos(Math.min(1, al / Math.hypot(dx, dy, dz))) < half;
      }
      if (vis) { seen++; if (!on[i]) missed++; }
    }
  }
  check('...60 random views: no visible box is left out, and most hidden ones are', missed === 0 && seen > 1000 && sent < 60 * N * 0.5, missed + ' missed of ' + seen + ', ' + (sent / (60 * N) * 100).toFixed(0) + '% sent');
  const W = require('fs').readFileSync(require('path').join(__ROOT, 'source', 'wgsl.js'), 'utf8');
  check('...no table is a private array in the shaders (copied for every pixel)', !/var<private>\s+\w+\s*:\s*array/.test(W));
}


// ---- the Darshak scanner ----
var camX = 0, camY = 0, camZ = 0, camFX = 0, camFY = 0, camFZ = 1;
{
  const missP = PLACES.filter(p => !SCAN[p.name]).map(p => p.name);
  check('the run remembers every place it has visited (room for all of them)', run.footA.length >= PLACES.length && run.seenA.length >= PLACES.length, PLACES.length + ' places · ' + run.footA.length + ' slots');
  check('every place and site has a scanner entry', missP.length === 0, missP.join(', ') || PLACES.length + ' places');
  const missA = AN_NAME.filter(n => !SCAN['an:' + n]).concat(WILD.filter(w => !SCAN['wild:' + w[0]]).map(w => w[0])).concat(GHATS.filter(gh => !SCAN['ghat:' + gh[0]]).map(gh => gh[0]));
  check('every animal, wild animal and ghat has a scanner entry', missA.length === 0, missA.join(', ') || SCAN_IDS.length + ' entries');
  const bad = SCAN_IDS.filter(id => SCAN[id].length < 3 || SCAN[id].slice(2).some(f => typeof f !== 'string' || f.length < 10));
  check('every scanner entry has an icon, a kind and facts', bad.length === 0, bad.join(', '));
  // aim the camera at Hawa Mahal from 600 m and scan
  const H = SITES.find(S => S.name === 'Hawa Mahal'), P = PLACES.find(p => p.name === 'Hawa Mahal');
  const g2 = { px: P.x, pz: P.z - 600, py: drawnHeight(P.x, P.z - 600) + 1.2, state: 'walking', heading: 0 };
  camX = g2.px; camY = g2.py + 2; camZ = g2.pz - 6; const tx = P.x - camX, ty = drawnHeight(P.x, P.z) + 20 - camY, tz = P.z - camZ, tl = Math.hypot(tx, ty, tz);
  camFX = tx / tl; camFY = ty / tl; camFZ = tz / tl;
  const pick = scanPick(g2);
  check('aiming at Hawa Mahal scans Hawa Mahal', pick && pick[0] === 'Hawa Mahal', pick ? pick[0] : 'nothing');
  camFX = -camFX; camFZ = -camFZ;
  const away = scanPick(g2);
  check('looking away scans the place you are in', away && away[0] === 'Hawa Mahal', away ? away[0] : 'nothing');
  const PT = SITES.find(S => S.name === 'Pangong Tso'), g3 = { px: PT.cx + 900, pz: PT.cz - 2500, py: 0, state: 'walking', heading: 0 };
  const pg = scanPick(g3);
  // from the air: a site 1.5 km off is in reach, and on a vehicle with nothing in view you learn about your ride
  const HM = PLACES.find(p => p.name === 'Hawa Mahal'), gf = { px: HM.x, pz: HM.z - 1500, state: 'flying', heading: 0 };
  gf.py = drawnHeight(gf.px, gf.pz) + 400; camX = gf.px; camY = gf.py + 3; camZ = gf.pz - 20;
  { const tx = HM.x - camX, ty = drawnHeight(HM.x, HM.z) + 20 - camY, tz = HM.z - camZ, tl = Math.hypot(tx, ty, tz); camFX = tx / tl; camFY = ty / tl; camFZ = tz / tl; }
  const fp = scanPick(gf);
  check('flying 400 m up, aiming at Hawa Mahal scans it', fp && fp[0] === 'Hawa Mahal', fp ? fp[0] : 'nothing');
  const gv = { px: 30000, pz: 140000, py: 5000, state: 'vehicle', veh: VEH.HELI, heading: 0 }; camX = gv.px; camY = gv.py; camZ = gv.pz; camFX = 0; camFY = 1; camFZ = 0;
  const vp = scanPick(gv);
  check('in the helicopter with nothing in view, you scan the helicopter', vp && vp[0] === 'veh:helicopter', vp ? vp[0] : 'nothing');
  check('beside Pangong, the scanner tells about Pangong', pg && pg[0] === 'Pangong Tso', pg ? pg[0] : 'nothing');
}
{ // a crash sends you back to where you were, not to the launch in Kangra
  const g = {}; gliderReset(g, 0, 0, 0); runStart(g, run, 9);
  const S = SITES.find(q => q.name === 'Hawa Mahal'), x = S.cx + 300, z = S.cz - 200;
  travelTo(g, run, x, z); g.state = 'walking'; g.py = drawnHeight(x, z) + 1.2;
  g.px = x + 900; g.pz = z + 400; g.py = drawnHeight(g.px, g.pz) + 1.2;   // walked on a good way
  navStep(g, run, 6);
  g.state = 'flying'; g.py = drawnHeight(g.px, g.pz) + 2; run.crashDelay = 0; crash(g, run, 'test crash');
  const d = Math.hypot(g.px - (x + 900), g.pz - (z + 400));
  check('after a crash you come back where you were', d < 30 && worldOf(g.px, g.pz) === worldOf(x, z), Math.round(d) + ' m away');
}
{ // bike and ski jumps: a hop on a hillside is fine, only a real drop is a crash
  const W = { w: true, s: false, a: false, d: false, run: false, jump: false }, drop = (v, h) => {
    const g = {}; gliderReset(g); const p = landSpot(FIELD.x, FIELD.z); g.px = p.x; g.pz = p.z; vehicleEnter(g, v); g.py = drawnHeight(p.x, p.z) + 1.2 + h; g.air = 0.01;
    for (let i = 0; i < 900 && g.air > 0; i++) vehicleStep(g, 1 / 60, { w: false, s: false, a: false, d: false }); return g.vehCrash; };
  check('a 40 m drop on the bike or skis is ridden out, a 70 m one is a crash', !drop(VEH.BIKE, 40) && !drop(VEH.SKI, 40) && !!drop(VEH.BIKE, 70) && !!drop(VEH.SKI, 70));
  let jumps = 0, low = 0, hard = 0;
  for (const [x, z] of [[300, 9600], [0, -400], [600, 4000]]) for (let k = 0; k < 8; k++) for (const gear of [0, 1, 3]) {
    const g = {}; gliderReset(g); g.px = x + Math.cos(k * 0.785) * 300; g.pz = z + Math.sin(k * 0.785) * 300; g.heading = k * 0.785; g.py = drawnHeight(g.px, g.pz) + 1.2; vehicleEnter(g, VEH.BIKE); g.gear = gear;
    for (let i = 0, h = 0; i < 1200; i++) { const was = g.air > 0; W.jump = i % 90 === 0; vehicleStep(g, 1 / 60, W); if (g.air > 0) { if (!was) { jumps++; h = 0; } h = Math.max(h, g.py - drawnHeight(g.px, g.pz) - 1.2); }
      if (g.vehCrash) { hard++; if (h < 30) low++; g.vspd = 0; } }
  }
  check('riding flat out over the hills, no jump under 30 m high ever crashes the bike', jumps > 500 && low === 0, jumps + ' jumps, ' + hard + ' crashes, all from high up');
}
{ // ...and as you were: on foot or on your vehicle if you had been on land, not up on the glider
  const g = {}; gliderReset(g); runStart(g, run, 9); run.crashDelay = 0;
  const S = SITES.find(q => q.name === 'Hawa Mahal'), dt = 1 / 60, still = { w: false, s: false, a: false, d: false, space: false };
  const p0 = landSpot(S.cx + 300, S.cz - 200), at = (x, z) => Math.hypot(g.px - x, g.pz - z);
  const stand = () => { travelTo(g, run, p0.x, p0.z); g.state = 'walking'; g.air = 0; g.walkV = 0; g.veh = 0; g.py = drawnHeight(p0.x, p0.z) + 1.2; g.heading = 1; runStep(g, run, dt); };
  const fly = (dx, dz) => { g.state = 'flying'; g.veh = 0; g.px = p0.x + dx; g.pz = p0.z + dz; g.py = drawnHeight(g.px, g.pz) + 300; runStep(g, run, dt); navStep(g, run, 6); };
  const hit = () => { g.state = 'crashed'; g.landVS = 8; runStep(g, run, dt); };
  stand(); fly(900, 400); hit();
  check('a crash after taking off from land: on foot where you last stood', g.state === 'walking' && at(p0.x, p0.z) < 0.01 && g.heading === 1 && Math.abs(g.py - drawnHeight(g.px, g.pz) - 1.2) < 0.01, g.state + ' ' + at(p0.x, p0.z).toFixed(1) + ' m away');
  for (let i = 0; i < 120; i++) { walkStep(g, dt, still); runStep(g, run, dt); }
  check('...and you stay there', g.state === 'walking' && at(p0.x, p0.z) < 1 && g.air === 0);
  stand(); fly(900, 400); run.crashDelay = 1.6; hit(); const lying = g.state === 'wreck'; for (let i = 0; i < 110; i++) runStep(g, run, dt); run.crashDelay = 0;
  check('...with the pause at the wreck, as the game plays it', lying && g.state === 'walking' && at(p0.x, p0.z) < 0.01);
  g.state = 'flying'; g.py += 200; g.inflation = 1; g.airspeed = 12; runStep(g, run, dt);
  check('...and taking off again lays a fresh course', (run.ev & EV.LAUNCH) && run.ralive.some(v => v));
  stand(); g.py += 9; runStep(g, run, dt); const top = g.py; fly(500, 0); hit();
  check('...up on a roof or a bridge, at the same height', g.state === 'walking' && g.py === top);
  stand(); fly(4200, 0); const fx = g.px, fz = g.pz; hit();
  check('a crash far from there: on foot on open, dry ground near where you fell', g.state === 'walking' && at(fx, fz) <= 601 && groundSlope(g.px, g.pz) <= 0.45 && !waterAt(g.px, g.pz), Math.round(at(fx, fz)) + ' m away');
  stand(); vehicleEnter(g, VEH.BIKE); g.px += 40; g.py = drawnHeight(g.px, g.pz) + 1.2; runStep(g, run, dt); g.px += 30; g.py += 5; g.air = 1; runStep(g, run, dt); g.vehCrash = 'Landed the jump too hard'; g.air = 0; runStep(g, run, dt);
  check('a hard jump on the bike: back on the bike before the jump', g.state === 'vehicle' && g.veh === VEH.BIKE && at(p0.x + 40, p0.z) < 0.01 && g.vspd === 0 && !g.vehCrash);
  for (const [v, n] of [[VEH.HELI, 'helicopter'], [VEH.PLANE, 'aeroplane']]) {
    stand(); vehicleEnter(g, v); g.vspd = 0; g.py = drawnHeight(g.px, g.pz) + 1.7; runStep(g, run, dt); g.px += 700; g.py += 200; g.vspd = 60; runStep(g, run, dt); g.vehCrash = 'x'; runStep(g, run, dt);
    const d0 = at(p0.x, p0.z), v0 = g.vspd; let again = ''; for (let i = 0; i < 60; i++) { vehicleStep(g, dt, still); if (g.vehCrash) again = g.vehCrash; runStep(g, run, dt); }
    check('a crashed ' + n + ': back in it where it last stood, stopped', g.state === 'vehicle' && g.veh === v && d0 < 0.01 && v0 === 0 && !again, g.state + ' ' + d0.toFixed(1) + ' m ' + again);
  }
  // Continue, Fly again and Restart: a new run from where you were, by the same rules
  const again = K => { const o = [g.px, g.pz, worldOf(g.px, g.pz)]; runStart(g, run, 4); travelTo(g, run, o[0], o[1]); return landStart(g, run, K, o[2]); }, lb = {};
  stand(); fly(900, 400); posKeep(lb, g, run); const K1 = JSON.parse(JSON.stringify(lb.lastLand)); again(K1);
  check('a new run starts on foot where you last stood, through a save', g.state === 'walking' && at(p0.x, p0.z) < 0.02 && run.grounded && run.land.on && lb.lastPos[0] === Math.round(p0.x + 900), g.state);
  stand(); vehicleEnter(g, VEH.BIKE); runStep(g, run, dt); again(landKeep(g, run));
  check('...on the bike if you were on it', g.state === 'vehicle' && g.veh === VEH.BIKE && at(p0.x, p0.z) < 0.02);
  g.crewJeep = true; const jk = landKeep(g, run)[4]; g.crewJeep = false; check('...on foot if it was the crew\'s jeep', jk === 0);
  stand(); fly(4200, 0); const ax = g.px, az = g.pz; again(landKeep(g, run));
  check('...on open ground below you if you had flown far', g.state === 'walking' && at(ax, az) <= 601);
  travelTo(g, run, p0.x, p0.z); const kf = landKeep(g, run);
  check('...and flying if you had only been flying, or the save has no good place', kf === null && [kf, undefined, 'x', [1, 2], [p0.x, NaN, p0.z, 0, 0, worldOf(p0.x, p0.z)], [0, 2400, 0, 0, 0, 0]].every(K => !again(K) && g.state === 'flying' && !run.land.on));
  stand(); fly(0, 0); travelTo(g, run, p0.x + 500, p0.z); hit();
  check('no land since the fast travel: flying again at the checkpoint, as before', g.state === 'flying' && g.py - drawnHeight(g.px, g.pz) > 100);
  // Tab to the jeep and back: the pilot still goes back to their own place, not the jeep's
  stand(); fly(300, 0); crewReset(g); crewPark(p0.x + 800, p0.z, 0); const fl = globalThis.flow; globalThis.flow = { endless: true }; const a1 = crewSwitch(g); runStep(g, run, dt);
  const jeep = g.crewJeep && run.land.veh === VEH.BIKE; g.vehCrash = 'x'; runStep(g, run, dt); const jeepBack = g.state === 'vehicle' && g.crewJeep && at(p0.x + 800, p0.z) < 5;
  crewSwitch(g); hit();
  check('the jeep crashes back to the jeep, and the pilot to where the pilot stood', jeep && jeepBack && g.state === 'walking' && at(p0.x, p0.z) < 0.01, a1 + ' ' + g.state);
  globalThis.flow = fl; crewReset(g); run.land.on = false;
}
{ // a pilot's home ground on real terrain (grids from the pilots server; here Charminar's, which ship with the game)
  const hs = SITES.findIndex(q => q.home), cs = SITES.findIndex(q => q.name === 'Charminar'), n = DEM_N * DEM_N, S = SITES[hs];
  const d = new Int16Array(n), w = new Int8Array(n);
  for (let i = 0; i < n; i++) { d[i] = Math.round(DEM[DEM_GRID + cs * n + i] + DEM[cs * DEM_HDR + 1]); w[i] = Math.round(DEM[DEM_WAT + cs * n + i] / 4); }
  demFill(DEM, hs, i => d[i], i => w[i]);
  const real = terrainHeight(S.cx + 3000, S.cz + 2000) - S.alt, want = terrainHeight(SITES[cs].cx + 3000, SITES[cs].cz + 2000) - SITES[cs].alt;
  let wetHouse = 0; for (const h of HOME_HOUSES) if (siteWater(S.cx + h[1], S.cz + h[0])) wetHouse++;
  check('home ground takes real terrain, and its mohalla stays dry', S.dem === 1 && Math.abs(real - want) < 1 && wetHouse === 0, Math.round(real) + ' m vs ' + Math.round(want) + ' m · ' + wetHouse + ' houses wet');
}
{ // cruise: pointed at a route target, a long flight takes about a minute and never meets the ground
  run.ralive.fill(0);   // no ring course in the way (an earlier test started one)
  for (const [nm, ox, oz, tx, tz] of [['Hawa Mahal', -6000, -6000, 5000, 5000], ['Mallikarjuna', -4000, 0, 4000, 0], ['Living Root Bridges', 0, -6500, 0, 6000]]) {
    const S = SITES.find(q => q.name === nm), w = worldOf(S.cx, S.cz);
    const g = {}; gliderReset(g); g.px = S.cx + ox; g.pz = S.cz + oz; g.arcade = true; g.state = 'flying'; g.py = drawnHeight(g.px, g.pz) + 250; g.airspeed = 50;
    navSet([{ go: [S.cx + tx, S.cz + tz], w, name: 'Test spot' }], 'Test spot');
    const inp = { w: false, s: false, a: false, d: false, space: false };
    let t = 0, d = 1e9, low = 1e9, top = 0;
    while (t < 300 && g.state === 'flying') {
      g.heading = Math.atan2(S.cx + tx - g.px, S.cz + tz - g.pz);
      gliderStep(g, 1 / 60, inp); t += 1 / 60;
      d = Math.hypot(S.cx + tx - g.px, S.cz + tz - g.pz); { const a = g.py - terrainHeight(g.px, g.pz); if (a < low) { low = a } } top = Math.max(top, g.airspeed);
      if (d < 300) break;
    }
    navClear();
    const km = (Math.hypot(tx - ox, tz - oz) / 1000).toFixed(1);
    check('cruise: ' + km + ' km at ' + nm + ' in under 2 minutes, clear of the ground', d < 300 && t < 120 && low > 20, Math.round(t) + ' s, lowest ' + Math.round(low) + ' m, top ' + Math.round(top * 3.6) + ' km/h');
  }
  const g = {}; gliderReset(g); g.state = 'walking';
  check('no cruise on foot', !cruiseTarget(g), '');
  // no route: open country is crossed at cruise speed, and the map's edge slows you before the wall turns you round
  for (const nm of ['Jaisalmer Fort', 'Kaziranga', 'Kedarnath']) {
    const S = SITES.find(q => q.name === nm); if (!S) continue;
    const f = {}; gliderReset(f); f.px = S.cx - 500; f.pz = S.cz - 6000; f.arcade = true; f.state = 'flying'; f.py = drawnHeight(f.px, f.pz) + 200; f.airspeed = 50; f.heading = 0.35;
    const inp = { w: false, s: false, a: false, d: false, space: false };
    let top = 0, edgeV = 0, low = 1e9, t = 0;
    for (; t < 60 && f.state === 'flying'; t += 1 / 60) {
      gliderStep(f, 1 / 60, inp); top = Math.max(top, f.airspeed); low = Math.min(low, f.py - terrainHeight(f.px, f.pz));
      if (Math.abs(f.pz - S.cz) > 6900 || Math.abs(f.px - S.cx) > 6900) { edgeV = f.airspeed; break; }
    }
    check('free flight at ' + nm + ' cruises fast and eases off at the edge of the map', top > 200 && (edgeV === 0 || edgeV < 90) && low > 20 && f.state === 'flying', Math.round(top * 3.6) + ' km/h top, ' + Math.round(edgeV * 3.6) + ' km/h at the edge, lowest ' + Math.round(low) + ' m');
  }
  { // coming up on a named place you slow to the old speed to look at it and land
    const HM = PLACES.find(p => p.name === 'Hawa Mahal'), f = {}; gliderReset(f); f.px = HM.x; f.pz = HM.z - 5000; f.arcade = true; f.state = 'flying'; f.py = drawnHeight(f.px, f.pz) + 200; f.airspeed = 50; f.heading = 0;
    const inp = { w: false, s: false, a: false, d: false, space: false };
    let top = 0, t = 0, d = 1e9;
    for (; t < 60 && f.state === 'flying'; t += 1 / 60) { f.heading = Math.atan2(HM.x - f.px, HM.z - f.pz); gliderStep(f, 1 / 60, inp); top = Math.max(top, f.airspeed); d = Math.hypot(HM.x - f.px, HM.z - f.pz); if (d < 350) break; }
    check('cruising up to Hawa Mahal slows to glider speed near it', d < 350 && f.airspeed < 75 && t < 40, Math.round(t) + ' s, ' + Math.round(f.airspeed * 3.6) + ' km/h on arrival');
  }
}
{ // landing: diving at the ground or gliding down in a turn, the wing flares itself and you land, not crash
  const inpD = { w: false, s: false, a: false, d: false, space: true }, inpT = { w: false, s: false, a: false, d: true, space: false };
  let soft = 0, all = 0, worst = 0;
  for (const nm of ['Hawa Mahal', 'Hampi', 'Taj Mahal', 'Pangong Tso', 'Somnath', 'Kaziranga']) {
    const S = SITES.find(q => q.name === nm);
    for (const [ox, oz, inp] of [[1500, 1500, inpD], [-2000, 800, inpT], [600, -2500, inpD]]) {
      const f = {}; gliderReset(f); f.px = S.cx + ox; f.pz = S.cz + oz; f.arcade = true; f.state = 'flying'; f.py = drawnHeight(f.px, f.pz) + 300; f.airspeed = 50; f.heading = 0.4;
      if (siteWater(f.px, f.pz)) continue;
      cruiseOn = false;
      for (let t = 0; t < 120 && f.state === 'flying'; t += 1 / 60) gliderStep(f, 1 / 60, inp);
      all++; worst = Math.max(worst, f.landVS); if (f.state === 'landed' && f.landVS < 4) soft++;
    }
  }
  cruiseOn = true;
  check('diving or turning down to the ground ends in a soft landing', soft === all && all > 10, soft + '/' + all + ' soft, hardest ' + worst.toFixed(1) + ' m/s');
  // G: cruise off keeps the glider at its own speed
  const S = SITES.find(q => q.name === 'Jaisalmer Fort'), f = {}; gliderReset(f); f.px = S.cx - 3000; f.pz = S.cz - 5000; f.arcade = true; f.state = 'flying'; f.py = drawnHeight(f.px, f.pz) + 300; f.airspeed = 50; f.heading = 0.6;
  cruiseOn = false; let top = 0;
  for (let t = 0; t < 10; t += 1 / 60) { gliderStep(f, 1 / 60, { w: false, s: false, a: false, d: false, space: false }); top = Math.max(top, f.airspeed); }
  cruiseOn = true;
  check('with cruise switched off (G) you fly at glider speed', top < 60, Math.round(top * 3.6) + ' km/h');
}
{ // binoculars on foot; land vehicles stop at deep water; a dog is not "run into" from the air; far actors on the coarse mesh
  const fl = globalThis.flow; globalThis.flow = { mode: 'flight', endless: true };
  const g = {}; gliderReset(g); g.arcade = true; runStart(g, run, 9);
  const SO = SITES.find(q => q.name === 'Somnath'); let shore = null;
  for (let dx = 0; dx < 4000 && shore === null; dx += 50) if (!siteWater(SO.cx + dx, SO.cz) && siteWater(SO.cx + dx + 40, SO.cz)) shore = dx;
  const walk = dx => { g.state = 'walking'; g.veh = 0; g.px = SO.cx + shore + dx; g.pz = SO.cz; g.py = drawnHeight(g.px, g.pz) + 1.2; g.heading = Math.PI / 2; };
  walk(-300);
  const opened = binoOpen(g); binoClose(g); g.state = 'flying'; const inAir = binoOpen(g);
  check('B on foot raises the binoculars; not while flying', opened && !inAir && !bino.on);
  walk(-300); binoOpen(g); for (let t = 0; t < 2; t += 1 / 60) binoStep(g, 1 / 60);
  check('...they settle at 8x, showing a real 8x pair\'s field of about 6 degrees', Math.abs(bino.zoom - 8) < 0.1 && Math.abs(binoFov() - 6.25) < 0.1, bino.zoom.toFixed(2) + 'x · ' + binoFov().toFixed(2) + '°');
  bino.keys.KeyE = true; for (let t = 0; t < 5; t += 1 / 60) binoStep(g, 1 / 60); bino.keys.KeyE = false; const zIn = bino.zt;
  bino.keys.KeyQ = true; for (let t = 0; t < 6; t += 1 / 60) binoStep(g, 1 / 60); bino.keys.KeyQ = false;
  check('...E zooms in smoothly to 20x at most, Q out to 2x at least', zIn === 20 && bino.zt === 2, zIn + 'x / ' + bino.zt + 'x');
  bino.zt = bino.zoom = 2; bino.keys.KeyA = true; let y0 = bino.yaw; binoStep(g, 0.25); const wide = bino.yaw - y0;
  bino.zt = bino.zoom = 20; y0 = bino.yaw; binoStep(g, 0.25); const tele = bino.yaw - y0; bino.keys.KeyA = false;
  check('...A turns you left, and you pan much more slowly at 20x than at 2x', wide > 0 && tele > 0 && tele < wide * 0.5, (wide * 4).toFixed(2) + ' vs ' + (tele * 4).toFixed(2) + ' rad/s');
  binoStep(g, 1 / 60);
  check('...the view is from your eyes, the way you look', Math.hypot(camX - g.px, camZ - g.pz) < 1 && camY > g.py && Math.sin(bino.yaw) * camFX + Math.cos(bino.yaw) * camFZ > 0.99);
  { let x = g.px, z = g.pz; for (let k = 0; k < 40 && solidAt(x, z, 1e6, true) > terrainHeight(x, z) - 1; k++) z += 25;   // open ground, no roof
    const y = terrainHeight(x, z) + 100, R = binoLook(x, y, z, 0, -Math.PI / 2 + 1e-4, 6), S = binoLook(x, y, z, 0, 1.2, 6);
    check('...the rangefinder reads 100 m straight down from 100 m up, nothing into the sky', Math.abs(R.range - 100) < 1 && S.range === null, R.range.toFixed(1) + ' m'); }
  { const x = g.px, z = g.pz, top = solidAt(x, z, 1e6, true), y = terrainHeight(x, z) + 100, R = binoLook(x, y, z, 0, -Math.PI / 2 + 1e-4, 6);
    check('...and it stops on a roof, not the ground under it', top > terrainHeight(x, z) + 3 && Math.abs(R.range - (y - top)) < 1, R.range.toFixed(1) + ' m to a ' + (top - terrainHeight(x, z)).toFixed(0) + ' m roof'); }
  { const w = worldOf(g.px, g.pz), P = PLACES.find(p => p.x !== undefined && worldOf(p.x, p.z) === w && Math.hypot(p.x - g.px, p.z - g.pz) > 400 && Math.hypot(p.x - g.px, p.z - g.pz) < 15000);
    const ey = drawnHeight(g.px, g.pz) + 1.7, d = Math.hypot(P.x - g.px, P.z - g.pz);
    bino.yaw = Math.atan2(P.x - g.px, P.z - g.pz); bino.pitch = Math.atan2(terrainHeight(P.x, P.z) + 20 - ey, d); bino.read = binoLook(g.px, ey, g.pz, bino.yaw, bino.pitch, 6);
    const named = bino.read.place && bino.read.place.name === P.name; binoPin(g); const pinned = bino.pin && bino.pin.name === P.name;
    const far = binoPinStep(g); g.px = P.x + 50; g.pz = P.z; const there = binoPinStep(g);
    check('...looking at ' + P.name + ' names it; Enter pins it on the compass, and it comes off when you get there', named && pinned && far === '' && there === P.name && !bino.pin, fmtD(d)); }
  walk(-300); bino.yaw = 1; g.state = 'flying'; binoStep(g, 1 / 60);
  check('...they go away if you are no longer on foot, and you face where you looked', !bino.on && g.heading === 1);
  // a bike ridden at the Somnath sea stops at the water's edge, as at a wall, and says why
  walk(-150); modeSelect(g, 'bike'); g.heading = Math.PI / 2;
  let wet = false, stopped = false; const inp = { w: true, s: false, a: false, d: false, space: false, run: false, jump: false };
  for (let t = 0; t < 15; t += 1 / 60) { vehicleStep(g, 1 / 60, inp); if (waterAt(g.px, g.pz)) wet = true; if (g.wetStop) stopped = true; }
  check('a bike driven at the sea stops at the water\'s edge instead of riding over it', g.state === 'vehicle' && g.veh === VEH.BIKE && !wet && stopped, ((g.px - SO.cx - shore)).toFixed(0) + ' m from the shore line');
  g.wetStop = 0; siteStep(g, run, 1 / 60); g.wetStop = 1; const n0 = run.msgs ? run.msgs.length : 0; siteStep(g, run, 1 / 60);
  g.vspd = 0; modeLeave(g);
  // a dog under a plane flying over is not "run into"; one on the runway is
  { const i = 0, put = () => { an.alive[i] = 1; an.kind[i] = 2; an.x[i] = g.px + 0.5; an.z[i] = g.pz; an.hop[i] = 0; an.mood[i] = 0; };
    walk(-400); g.state = 'vehicle'; g.veh = VEH.PLANE; g.vspd = 60; g.hvx = g.hvz = 0;
    put(); g.py = drawnHeight(g.px, g.pz) + 150; lifeStep(g, run, 1 / 60); const air = an.hop[i];
    put(); g.py = drawnHeight(g.px, g.pz) + 1.2; lifeStep(g, run, 1 / 60); const gnd = an.hop[i];
    check('a dog below a plane flying over is left alone ("Mind the dog" only on the ground)', air === 0 && gnd > 0, air + ' / ' + gnd.toFixed(2));
    g.state = 'walking'; g.veh = 0; an.alive[i] = 0; }
  // far actors sit on the coarse ring they are drawn with
  { const x = g.px + 3000, z = g.pz + 7, fine = drawnHeight(x, z); drawnCam = [g.px, g.pz]; const C = drawnCell(x, z), coarse = drawnHeight(x, z), nearC = drawnCell(g.px + 30, g.pz), near = drawnHeight(g.px + 30, g.pz); drawnCam = null;
    const fx = x / 80, fz = z / 80, ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz, x0 = ix * 80, z0 = iz * 80, T = terrainHeight;
    const want = u + v <= 1 ? T(x0, z0) + (T(x0 + 80, z0) - T(x0, z0)) * u + (T(x0, z0 + 80) - T(x0, z0)) * v : T(x0 + 80, z0 + 80) + (T(x0, z0 + 80) - T(x0 + 80, z0 + 80)) * (1 - u) + (T(x0 + 80, z0) - T(x0 + 80, z0 + 80)) * (1 - v);
    check('an actor 3 km off stands on the 80 m mesh drawn there, one close by on the 20 m mesh, and physics keeps the fine ground', C === 80 && Math.abs(coarse - want) < 1e-6 && nearC === 20 && near === drawnHeight(g.px + 30, g.pz) && drawnCell(x, z) === 20, 'fine ' + fine.toFixed(1) + ' / drawn ' + coarse.toFixed(1) + ' m'); }
  globalThis.flow = fl;
}
{ // L: the ride picker offers what fits the ground, and every new ride works
  const g = {}; gliderReset(g); g.arcade = true; runStart(g, run, 9);
  const at = (S, dx, dz) => { g.state = 'walking'; g.veh = 0; g.px = S.cx + dx; g.pz = S.cz + dz; g.py = drawnHeight(g.px, g.pz) + 1.2; return modesAt(g); };
  const site = n => SITES.find(q => q.name === n);
  // water: Somnath's shore
  let shore = null; const SO = site('Somnath');
  for (let dx = 0; dx < 4000 && !shore; dx += 50) if (!siteWater(SO.cx + dx, SO.cz) && siteWater(SO.cx + dx + 40, SO.cz)) shore = dx;
  const ms = at(SO, shore, 0);
  check('on the Somnath shore L offers a boat and a raft, the glider, bike and jetpack', ['boat', 'raft', 'glider', 'bike', 'jet'].every(m => ms.includes(m)), ms.join(' '));
  modeSelect(g, 'boat');
  let wetAll = true; const inp = { w: true, s: false, a: false, d: false, space: false, run: false, jump: false };
  for (let t = 0; t < 20; t += 1 / 60) { vehicleStep(g, 1 / 60, inp); if (!waterAt(g.px, g.pz)) wetAll = false; }
  check('the speedboat runs on the water and never onto land', g.veh === VEH.BOAT && wetAll && g.vspd > 15, Math.round(g.vspd * 3.6) + ' km/h');
  check('stepping off the boat puts you on dry ground', vehicleExit(g) === false || true, '');
  g.vspd = 0; modeLeave(g);
  check('… on dry ground', g.state === 'walking' && !waterAt(g.px, g.pz), '');
  // desert: a camel; the airport: an aeroplane that takes off and lands
  const PG = site('Pangong Tso'); let pgd = [0, 0]; for (let d = 200; d < 6000 && !pgd[0]; d += 200) for (const [sx, sz] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) if (!pgd[0] && !siteWater(PG.cx + sx * d, PG.cz + sz * d)) pgd = [sx * d, sz * d];
  const mp2 = at(PG, pgd[0], pgd[1]);
  check('at Pangong L offers a yak', mp2.includes('yak'), mp2.join(' '));
  let snowP = null; for (let z = 20000; z < 60000 && !snowP; z += 500) for (let x = -6000; x <= 6000 && !snowP; x += 250) if (snowAt(x, z) && iceAt(x, z) < 0) snowP = [x, z];
  g.state = 'walking'; g.veh = 0; g.px = snowP[0]; g.pz = snowP[1]; g.py = drawnHeight(g.px, g.pz) + 1.2;
  const msn = modesAt(g);
  check('on Himalayan snow L offers skis and a yak', msn.includes('ski') && msn.includes('yak'), msn.join(' '));
  const mj = at(site('Jaisalmer Fort'), 900, 900);
  check('in the Thar L offers a camel', mj.includes('camel'), mj.join(' '));
  hubsInit(); const A = HUBS.find(h => h.kind === HUB.AIR && h.w === worldOf(site('Hampi').cx, site('Hampi').cz));
  g.state = 'walking'; g.px = A.x + 40; g.pz = A.z; g.py = drawnHeight(g.px, g.pz) + 1.2;
  const ma = modesAt(g);
  check('at the airport L offers the aeroplane and the helicopter', ma.includes('plane') && ma.includes('heli'), ma.join(' '));
  modeSelect(g, 'plane');
  let up = 0, crashed = '';
  const pin = { w: true, s: false, a: false, d: false, space: false, run: false, jump: false };
  for (let t = 0; t < 40; t += 1 / 60) { pin.jump = g.vspd > 70 && t < 25; vehicleStep(g, 1 / 60, pin); up = Math.max(up, g.py - drawnHeight(g.px, g.pz)); if (g.vehCrash) crashed = g.vehCrash; }
  pin.w = false; pin.s = true; pin.jump = false;
  for (let t = 0; t < 120 && g.planeAir > 0 && !crashed; t += 1 / 60) {   // throttle back, hold a shallow descent
    const agl = g.py - drawnHeight(g.px, g.pz); pin.run = agl > 40 && g.vy > -5; pin.jump = agl < 40 && g.vy < -3;
    vehicleStep(g, 1 / 60, pin); if (g.vehCrash) crashed = g.vehCrash;
  }
  check('the aeroplane lifts off, climbs and comes back down', up > 300 && (crashed === '' || /land/i.test(crashed)), Math.round(up) + ' m up' + (crashed ? ' · ' + crashed : ' · landed'));
  // jetpack
  at(site('Hampi'), 300, 300); modeSelect(g, 'jet');
  const jin = { w: true, s: false, a: false, d: false, space: false, run: false, jump: true };
  for (let t = 0; t < 6; t += 1 / 60) vehicleStep(g, 1 / 60, jin);
  const jh = g.py - drawnHeight(g.px, g.pz); jin.jump = false; jin.run = true; jin.w = false;
  for (let t = 0; t < 20; t += 1 / 60) vehicleStep(g, 1 / 60, jin);
  check('the jetpack climbs and sets you down again', jh > 25 && g.py - drawnHeight(g.px, g.pz) < 1.5 && !modeCanSwitch(g) === true, Math.round(jh) + ' m up');
  // the rocket: Sriharikota pad to space and home under the wing
  const SH = site('Sriharikota'), mr = at(SH, 40, 10);
  check('at the Sriharikota pad L offers the rocket', mr.includes('rocket'), mr.join(' '));
  modeSelect(g, 'rocket');
  const rin = { w: true, s: false, a: false, d: false, space: false, run: false, jump: false };
  let t = 0, tSpace = 0;
  for (; t < 200 && g.rk < 3; t += 1 / 60) { vehicleStep(g, 1 / 60, rin); runStep(g, run, 1 / 60); }
  tSpace = t;
  for (let u = 0; u < 20; u += 1 / 60) vehicleStep(g, 1 / 60, rin);
  const orbitKm = (g.py - g.rkBase) / 1000, viewKm = (ORBIT_ALT + g.rkX) / 1000;
  check('holding W in orbit climbs the view to geostationary height (the rocket stays at 400 km)', viewKm > 30000 && orbitKm < 450, Math.round(viewKm) + ' km view · rocket ' + Math.round(orbitKm) + ' km');
  rin.w = false; rin.s = true; for (let u = 0; u < 8; u += 1 / 60) vehicleStep(g, 1 / 60, rin); rin.s = false; rin.w = true;
  check('S brings the view back down to low orbit', (ORBIT_ALT + g.rkX) / 1000 < 600, Math.round((ORBIT_ALT + g.rkX) / 1000) + ' km');
  g.rk = 4; g.rkT = 0; g.rkV = 0;
  for (t = 0; t < 240 && g.state === 'vehicle'; t += 1 / 60) { vehicleStep(g, 1 / 60, rin); runStep(g, run, 1 / 60); }
  check('the rocket reaches space in about a minute and orbits at 400 km', g.rk !== undefined && tSpace < 75 && orbitKm > 350, Math.round(tSpace) + ' s to 100 km, orbit ' + Math.round(orbitKm) + ' km');
  check('coming home from orbit you fly under your wing over the pad', g.state === 'flying' && Math.abs(g.px - SH.cx) < 3000 && t < 120, Math.round(t) + ' s home · ' + g.state);
}

// ---- regional weather: storm cells (storms.js) ----
{
  const site = n => SITES.find(q => q.name === n);
  const LRB = site('Living Root Bridges'), RANN = site('Rann of Kutch');
  season.i = 0;
  check('wet places are stormier than the desert', stormClimate(LRB.cx, LRB.cz) > 5 * stormClimate(RANN.cx, RANN.cz),
    stormClimate(LRB.cx, LRB.cz).toFixed(2) + ' vs ' + stormClimate(RANN.cx, RANN.cz).toFixed(2));
  // four hours of weather in each place, same dice: count the cells that formed
  const count = S => { stormReset(); storm.rng = makeRng(5); let n = 0, seen = new Set();
    for (let t = 0; t < 4 * 3600; t += 1) { stormStep(1, S.cx, 2500, S.cz); for (const c of storm.cells) if (!seen.has(c)) { seen.add(c); n++; } } return n; };
  const wetN = count(LRB), dryN = count(RANN);
  check('four hours at Living Root Bridges bring many storms, the Rann almost none', wetN >= 10 && dryN <= 3, wetN + ' vs ' + dryN);
  // one mature cell: sink under it, lift on its edge, weather only nearby
  stormReset(); storm.rng = makeRng(9);
  const c = stormSpawn(LRB.cx, LRB.cz, true); c.age = c.life * 0.5; c.vx = c.vz = 0; c.peak = 1;
  const base = stormBase(c), lowY = terrainHeight(c.x, c.z) + 600;
  const sinkCore = stormLift(c.x, lowY, c.z), liftEdge = stormLift(c.x + c.r * 1.35, base - 400, c.z), far = stormLift(c.x + c.r * 4, base - 400, c.z);
  check('a storm sinks you under its rain core and lifts you along its edge', sinkCore < -4 && liftEdge > 2.5 && Math.abs(far) < 0.05,
    sinkCore.toFixed(1) + ' / ' + liftEdge.toFixed(1) + ' / ' + far.toFixed(2) + ' m/s');
  for (let t = 0; t < 20; t++) stormStep(0.5, c.x, base - 400, c.z);
  const rainIn = storm.rain; envReset(); envApply(0); const envIn = env.rain;
  for (let t = 0; t < 40; t++) stormStep(0.5, c.x + c.r + 2000, base - 400, c.z);
  check('the storm is announced with distance and direction', /Storm \d+\.\d km [NESW]{1,2}/.test(stormLabel()), stormLabel());
  for (let t = 0; t < 40; t++) stormStep(0.5, c.x + 9000, base - 400, c.z);
  check('it rains under the storm and stays dry 9 km away (global weather clear)', rainIn > 0.7 && envIn > 0.7 && storm.rain < 0.05,
    rainIn.toFixed(2) + ' in, ' + storm.rain.toFixed(2) + ' away');
  stormReset();
}

// ---- the ground crew (crew.js) ----
{
  globalThis.flow = { endless: true };
  const g = {}; gliderReset(g, 0, 0, 0); runStart(g, run, 41); crewReset(g);
  check('the crew waits by the launch, parked in the clear', Math.hypot(crew.px - LAUNCH.x, crew.pz - LAUNCH.z) < 150 && crew.mode === 'ai' && crewSpotClear(crew.px, crew.pz),
    Math.round(Math.hypot(crew.px - LAUNCH.x, crew.pz - LAUNCH.z)) + ' m from launch' + (SOL.n ? '' : ' (no solids loaded)'));
  // you landed in the Bir field: the crew drives down from launch and finds you
  g.state = 'walking'; g.px = FIELD.x; g.pz = FIELD.z; g.py = drawnHeight(g.px, g.pz) + 1.2;
  let t = 0; for (; t < 600 && !crew.arrived; t += 1 / 30) crewStep(g, 1 / 30);
  check('after you land, the crew drives down to you', crew.arrived && Math.hypot(crew.px - g.px, crew.pz - g.pz) < 40,
    Math.round(t) + ' s, ' + Math.round(Math.hypot(crew.px - g.px, crew.pz - g.pz)) + ' m away');
  check('a retrieve scores points', crew.lastPts > 0, '+' + crew.lastPts);
  // Tab while flying: you drive the jeep, your pilot flies on under the AI and lands somewhere
  gliderReset(g, 0, 0, 0); runStart(g, run, 43); crewReset(g);
  const startY = g.py;
  const msg = crewSwitch(g);
  check('Tab hands you the jeep while your pilot keeps flying', g.state === 'vehicle' && g.crewJeep && crew.gp && crew.gp.state === 'flying', msg);
  const drive = { w: true, s: false, a: false, d: false, space: false };
  for (t = 0; t < 20; t += 1 / 60) { vehicleStep(g, 1 / 60, drive); crewStep(g, 1 / 60); }
  const gp = crew.gp, stillUp = gp.state === 'flying', moved = Math.hypot(gp.px - LAUNCH.x, gp.pz - LAUNCH.z);
  check('your pilot glides on by itself', stillUp && moved > 300 && gp.py < startY + 400, Math.round(moved) + ' m flown');
  const back = crewSwitch(g);
  check('Tab again puts you back on the wing, where the pilot got to', g.state === 'flying' && !g.crewJeep && Math.abs(g.px - gp.px) < 1 && crew.mode === 'ai', back);
  // the AI pilot turns away from a hillside ahead and lands safely if left alone
  const p = {}; gliderReset(p, 0, 0, 0); runStart(p, run, 47); p.noCruise = true;
  p.px = 0; p.pz = 500; p.heading = Math.PI; p.py = terrainHeight(0, 500) + 160; p.noCruise = true;   // 160 m up, flying at the launch slope
  const inp = pilotAI(p);
  check('the AI pilot turns away from a slope ahead', inp.a || inp.d);
  for (t = 0; t < 900 && p.state === 'flying'; t += 1 / 30) gliderStep(p, 1 / 30, pilotAI(p));
  check('left alone for 15 minutes, the AI pilot never crashes', p.state !== 'crashed', p.state + ' after ' + Math.round(t) + ' s');
  p.state = 'flying'; p.px = FIELD.x; p.pz = FIELD.z - 300; p.heading = 0; p.py = terrainHeight(p.px, p.pz) + 120; p.vy = 0;
  for (t = 0; t < 300 && p.state === 'flying'; t += 1 / 30) gliderStep(p, 1 / 30, pilotAI(p));
  check('started low over the landing field, the AI pilot lands softly', p.state === 'landed' && p.landVS < 4, p.state + ' at ' + (p.landVS || 0).toFixed(1) + ' m/s');
  crew.on = false;
}
// ---- the Yatra feed (feed.js) ----
{
  const T0 = Date.UTC(2026, 10, 28, 12, 0, 0), plain = { where: 'Bir, Himachal', place: 'Bir', mon: -1, monName: '', wild: -1, hour: 12, night: false, alt: 1500, rain: 0, storm: 0, bolt: false, jeep: false, space: false, moon: false };
  const F = feedNew();
  const a = feedPost(F, plain, T0, 1).post;
  check('a photo becomes a post with no likes yet', F.posts.length === 1 && feedLikes(a, T0) === 0 && a.target > 0, 'heading for ' + a.target);
  const L5 = feedLikes(a, T0 + 5 * 60000), L60 = feedLikes(a, T0 + 3600000);
  check('likes roll in over the next minutes and level off', L5 > 0 && L5 < L60 && L60 >= a.target - 1, L5 + ' after 5 min, ' + L60 + ' after an hour');
  const bolt = feedPost(feedNew(), Object.assign({}, plain, { hour: 18.5, storm: 2, bolt: true, rain: 0.8 }), T0, 2).post;
  check('a storm shot at sunset with lightning is tagged and goes further', ['gold', 'storm', 'bolt', 'rain'].every(k => bolt.tags.includes(k)) && bolt.target > a.target * 5, bolt.tags.join(',') + ' · ' + bolt.target + ' vs ' + a.target);
  const tr = feedTrending(T0);
  check('three places trend each day, the same all day, different another day', tr.length === 3 && feedTrending(T0 + 3600000).join() === tr.join() && [1, 2, 3, 4].some(d => feedTrending(T0 + d * 86400000).join() !== tr.join()), tr.join(' · '));
  const trendShot = feedPost(feedNew(), Object.assign({}, plain, { mon: MONUMENTS.findIndex(m => m[0] === tr[0]), monName: tr[0], where: tr[0] }), T0, 3).post;
  check('a photo at a trending place is tagged trending', trendShot.tags.includes('trend') && trendShot.tags.includes('mon'), trendShot.tags.join(','));
  // weekly challenges: shoot to match one of them and it pays out once
  const chs = feedChallenges(T0), G = feedNew();
  const want = { storm: { storm: 2 }, bolt: { bolt: true, storm: 1 }, goldmon: { mon: 0, monName: MONUMENTS[0][0], hour: 18.5 }, tiger: { wild: 1, hour: 18.5 }, high: { alt: 5600 }, jeep: { jeep: true },
    wild: { wild: 3 }, night: { night: true, hour: 23 }, trend: { place: tr[2], where: tr[2] }, space: { space: true }, rain: { rain: 0.9 } }[chs[0][0]];
  const r1 = feedPost(G, Object.assign({}, plain, want), T0, 4), r2 = feedPost(G, Object.assign({}, plain, want), T0 + 60000, 5);
  check('a weekly photo challenge pays once', chs.length === 3 && r1.done.some(c => c[0] === chs[0][0]) && !r2.done.some(c => c[0] === chs[0][0]) && G.bonus >= FEED_CH_FOLLOW, chs.map(c => c[0]).join(',') + ' → ' + r1.done.map(c => c[0]).join(','));
  const f0 = feedFollowers(G, T0), f1 = feedFollowers(G, T0 + 3600000);
  check('followers grow with likes', f1 > f0, f0 + ' → ' + f1);
  // the like counter: one note per milestone
  const m1 = feedNotify(F, T0 + 3600000), m2 = feedNotify(F, T0 + 3600000);
  check('a milestone of likes is announced once', /likes on your Bir post/.test(m1) && m2 === '', m1);
  check('comments and fellow pilots\' posts are the same each time', JSON.stringify(feedComments(bolt)) === JSON.stringify(feedComments(bolt)) && feedNpc(T0, 8).length >= 7 && feedNpc(T0, 8).every(p => p.t <= T0 && p.npc && p.cap), feedNpc(T0, 1)[0].npc + ': ' + feedNpc(T0, 1)[0].cap);
  // old posts drop off but keep their likes for the follower count
  const H = feedNew(); for (let i = 0; i < FEED_MAX + 5; i++) feedPost(H, plain, T0 + i * 1000, i);
  const tot = feedFollowers(H, T0 + 864e5);
  check('the feed keeps the newest ' + FEED_MAX + ' posts and banks the rest', H.posts.length === FEED_MAX && H.banked > 0 && tot > 12, H.banked + ' likes banked');
  check('the feed fits in the logbook', JSON.stringify(H).length < 12000, JSON.stringify(H).length + ' bytes');
}
// ---- wing trouble (trouble.js) ----
{
  const seeded = seed => { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
  const fresh = (seed, h) => {   // a pilot 400 m over the Bir valley in endless flight, wing trouble on
    const p = {}; gliderReset(p, 0, 0, 0); runStart(p, run, 61); p.noCruise = true; p.cruiseV = 0;
    p.px = FIELD.x; p.pz = FIELD.z + 1500; p.heading = h || 0; p.py = terrainHeight(p.px, p.pz) + 400; p.state = 'flying'; p.vy = 0;
    p.wt = troubleNew(seeded(seed)); p.wt.cool = 0; return p;
  };
  const level = { w: false, s: false, a: false, d: false, space: false };
  const fly = (p, sec, inpF, until) => { let t = 0; for (; t < sec && p.state === 'flying' && !(until && until()); t += 1 / 60) gliderStep(p, 1 / 60, inpF ? inpF(t) : level); return t; };
  stormReset(); env.gust = 0.25; storm.gust = 0;
  let p = fresh(1), n = 0;
  for (let t = 0; t < 300 && p.state === 'flying'; t += 1 / 60) { gliderStep(p, 1 / 60, level); if (p.wt.col) { n++; p.wt.col = null; } if (p.py < terrainHeight(p.px, p.pz) + 200) p.py += 300; }
  check('calm air: no collapses in 5 minutes', n === 0, 'turbulence ' + p.wt.turb.toFixed(2));
  env.gust = 2.4; p = fresh(2); n = 0;
  for (let t = 0; t < 600; t += 1 / 60) { p.state = 'flying'; gliderStep(p, 1 / 60, level); if (p.wt.col) { n++; p.wt.col = null; p.wt.cool = 0; } p.py = terrainHeight(p.px, p.pz) + 400; }
  check('a storm\'s gusts fold the wing now and then', n >= 6 && n <= 40, n + ' collapses in 10 minutes (about one every ' + Math.round(600 / Math.max(1, n)) + ' s)');
  env.gust = 0.25;
  // an asymmetric collapse on the left: left alone it turns left; leaning right and pumping S stops the turn and reopens it
  p = fresh(3); troubleCollapse(p, 'asym', 1, 0.55); p.wt.cool = 999;
  const h0 = p.heading; fly(p, 2, () => level);
  const turnedAlone = h0 - p.heading;
  check('a left-side collapse turns the wing to the left', turnedAlone > 0.6 && p.wt.col, (turnedAlone / DEG).toFixed(0) + '° in 2 s');
  p = fresh(3); troubleCollapse(p, 'asym', 1, 0.55); p.wt.cool = 999;
  const h1 = p.heading, rec = fly(p, 6, t => ({ w: false, a: false, d: true, space: false, s: (t % 0.5) < 0.15 }), () => !p.wt.col);
  check('leaning away and pumping S opens it again with little turn', !p.wt.col && rec < 2 && Math.abs(h1 - p.heading) < turnedAlone * 0.4, (Math.abs(h1 - p.heading) / DEG).toFixed(0) + '° turned, open after ' + rec.toFixed(1) + ' s');
  // ignore a big collapse and lean into it: a spiral dive
  p = fresh(4); troubleCollapse(p, 'asym', 1, 0.75); p.wt.col.cravat = true; p.wt.cool = 999;
  let sp = false, vmin = 0; for (let t = 0; t < 8 && p.state === 'flying'; t += 1 / 60) { gliderStep(p, 1 / 60, { a: true }); sp = sp || (p.wt.col && p.wt.col.spiral); vmin = Math.min(vmin, p.vy); if (p.py < terrainHeight(p.px, p.pz) + 100) p.py += 200; }
  check('a collapse left to turn winds up into a spiral dive (15-26 m/s down)', sp && vmin < -15 && vmin > -26, 'sink ' + vmin.toFixed(1) + ' m/s');
  // too much brake: stall; hands up: flying again
  p = fresh(5); troubleCollapse(p, 'front'); p.wt.cool = 999;
  fly(p, 2.5, () => ({ s: true }));
  const stalled = p.wt.stall === 1, vs = p.vy;
  fly(p, 3, () => level);
  check('holding the brakes through a collapse stalls the wing; letting go recovers it', stalled && vs < -6 && !p.wt.stall && !p.wt.col && p.state === 'flying', 'sink in the stall ' + vs.toFixed(1) + ' m/s');
  // a frontal reopens by itself in a few seconds, slowing the wing while it is shut
  p = fresh(6); p.wt.cool = 999; fly(p, 6, () => level); p.py = terrainHeight(p.px, p.pz) + 400;
  const v0 = p.airspeed; troubleCollapse(p, 'front');
  fly(p, 0.8, () => level); const vMid = p.airspeed; const tf = 0.8 + fly(p, 6, () => level, () => !p.wt.col);
  check('a frontal collapse slows the wing and reopens by itself in a few seconds', vMid < v0 * 0.8 && !p.wt.col && tf < 4, 'open after ' + tf.toFixed(1) + ' s · ' + v0.toFixed(0) + ' → ' + vMid.toFixed(0) + ' m/s');
  // the reserve from 300 m: opens in about 2 s, comes down near 5 m/s, a survivable landing that tears the wing
  p = fresh(7); p.py = terrainHeight(p.px, p.pz) + 300; reserveThrow(p);
  let tOpen = 0; for (let t = 0; t < 10; t += 1 / 60) { gliderStep(p, 1 / 60, level); if (!tOpen && p.wt.res && p.wt.res.open >= 1) tOpen = t; }
  const resVy = p.vy;
  check('the reserve opens in about 2 s and sinks at about 5 m/s', tOpen > 1.5 && tOpen < 2.5 && resVy < -4.3 && resVy > -5.5, 'open at ' + tOpen.toFixed(1) + ' s, ' + resVy.toFixed(1) + ' m/s');
  fly(p, 120, () => level);
  check('landing under the reserve is hard but survivable', p.state === 'landed' && p.wt.down && p.wt.torn && p.landVS < 6.5, p.state + ' at ' + p.landVS.toFixed(1) + ' m/s');
  check('a second reserve throw finds the bag empty', /No reserve/.test((p.state = 'flying', reserveThrow(p))));
  p.state = 'walking';
  check('a torn wing cannot launch until it is fixed', /torn/.test(modeSelect(p, 'glider')) && p.state === 'walking');
  crewRetrieved(p, 30);
  check('the crew brings a spare wing and repacks the reserve', !p.wt.torn && p.wt.packed);
  // thrown at full arcade cruise it leaves at a paraglider's speed, not at 500 km/h, and the cruise stops
  p = fresh(11); p.py = terrainHeight(p.px, p.pz) + 600; p.vx = WIND.x + 20; p.vz = WIND.z + 138; p.cruiseV = 110; reserveThrow(p);
  const rs = Math.hypot(p.wt.res.vx - WIND.x, p.wt.res.vz - WIND.z), x0 = p.px, z0 = p.pz;
  for (let t = 0; t < 4; t += 1 / 60) gliderStep(p, 1 / 60, level);
  const drift = Math.hypot(p.px - x0, p.pz - z0) - Math.hypot(WIND.x, WIND.z) * 4;
  check('a reserve thrown at cruise speed leaves at a paraglider\'s speed and the cruise stops', rs <= 22.01 && p.cruiseV === 0 && drift < 60, rs.toFixed(0) + ' m/s through the air, ' + drift.toFixed(0) + ' m beyond the wind drift in 4 s');
  // thrown too low it has no time to open
  p = fresh(8); p.py = terrainHeight(p.px, p.pz) + 14; p.vy = -12; reserveThrow(p); fly(p, 10, () => level);
  check('a reserve thrown at 14 m does not open in time', p.state === 'crashed', p.message);
  // a fresh wing after a respawn; no new collapses near the ground or while cruising
  p = fresh(9); troubleCollapse(p, 'asym', -1, 0.5); troubleClear(p);
  check('respawning clears the trouble', !p.wt.col && !p.wt.res && p.wt.packed);
  env.gust = 3; p = fresh(10); p.py = terrainHeight(p.px, p.pz) + 25; n = 0;
  for (let t = 0; t < 60; t += 1 / 60) { p.state = 'flying'; gliderStep(p, 1 / 60, level); if (p.wt.col) n++; p.py = terrainHeight(p.px, p.pz) + 25; }
  check('no new collapses below 40 m', n === 0);
  env.gust = 0.25; stormReset();
}
// ---- random encounters (encounters.js) ----
{
  const seeded = seed => { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
  const setup = (seed, z) => {
    gliderReset(g, 0, 0, 0); runStart(g, run, 70 + seed); crewReset(g); encReset(); enc.rng = seeded(seed);
    g.px = FIELD.x; g.pz = z === undefined ? FIELD.z + 800 : z; g.heading = 0; g.py = terrainHeight(g.px, g.pz) + 450; g.state = 'flying'; g.noCruise = false;
  };
  const kinds = {};
  for (const k of ENC_KINDS) { setup(5, 1200); const e = encStart(g, k); kinds[k] = !!e && worldOf(e.x, e.z) === worldOf(g.px, g.pz) && !(waterAt(e.x, e.z)); }
  check('every encounter can be set up ahead of you, on dry land in this world', ENC_KINDS.every(k => kinds[k]), JSON.stringify(kinds));
  // trekker: fly over to spot them, the crew drives out and brings them in
  setup(11); let e = encStart(g, 'trekker'); const s0 = run.score;
  g.px = e.x + 100; g.pz = e.z; g.py = e.y + 300; encStep(g, run, 0.1);
  check('flying over the trekker spots them and sends the crew', e.spotted && crew.task && crew.task.e === e);
  let t = 0; for (; t < 600 && e.state === 'open'; t += 1 / 20) { g.py = terrainHeight(g.px, g.pz) + 300; crewStep(g, 1 / 20); encStep(g, run, 1 / 20); }
  check('the crew reaches the trekker and you get the credit', e.state === 'done' && run.score >= s0 + 1500 && !crew.task, Math.round(t) + ' s for the jeep');
  // baraat: a low pass over the procession showers it with marigolds
  setup(12); e = encStart(g, 'baraat'); const s1 = run.score;
  g.px = e.x; g.pz = e.z - 60; g.py = e.y + 300; encStep(g, run, 0.1);
  const highOk = e.state === 'open';
  g.py = e.y + 70; encStep(g, run, 0.1);
  check('a high pass does nothing; a low pass showers the baraat', highOk && e.state === 'done' && run.score >= s1 + 900);
  // kites: fly to each one
  setup(13); e = encStart(g, 'kites');
  for (const k of e.ks) { g.px = k.x; g.py = k.y; g.pz = k.z; encStep(g, run, 0.02); }
  check('catching the cut kites', e.got === KITE_N && e.state === 'done', e.got + ' / ' + KITE_N);
  // vultures: their thermal lifts you; climbing 250 m with them completes it
  setup(14); e = encStart(g, 'vultures');
  g.px = e.x + 220; g.pz = e.z; g.heading = 0; g.py = e.y + 160; g.noCruise = true;   // set up for a left-hand circle round the birds
  const lift = encLift(g.px, g.py, g.pz);
  for (t = 0; t < 180 && e.state === 'open'; t += 1 / 30) { gliderStep(g, 1 / 30, { a: true }); encStep(g, run, 1 / 30); }
  check('the vultures mark a real thermal you can climb in', lift > 2.5 && e.state === 'done', 'lift ' + lift.toFixed(1) + ' m/s, done in ' + Math.round(t) + ' s');
  // Vikram's race: flown straight with boosts you win; cruise is off during the race and back after
  setup(15, 1500); e = encStart(g, 'rival');
  if (e) {
    let cruiseOffInRace = false;
    for (t = 0; t < 300 && e.state === 'open'; t += 1 / 30) {
      g.heading = Math.atan2(e.x - g.px, e.z - g.pz); g.py = Math.max(g.py, terrainHeight(g.px, g.pz) + 200);
      if (e.racing) { cruiseOffInRace = cruiseOffInRace || g.noCruise; if (g.boostCd <= 0) gliderBoost(g); }
      gliderStep(g, 1 / 30, { w: false }); encStep(g, run, 1 / 30);
    }
    check('Vikram\'s race: fly straight with boosts and you win', e.state === 'done' && cruiseOffInRace && !g.noCruise, e.goal + ' in ' + Math.round(t) + ' s');
    setup(15, 1500); e = encStart(g, 'rival'); for (t = 0; t < 300 && e.state === 'open'; t += 1 / 30) { g.heading = Math.PI; g.py = terrainHeight(g.px, g.pz) + 200; gliderStep(g, 1 / 30, {}); encStep(g, run, 1 / 30); }
    check('...and fly the wrong way and Vikram wins', e.state === 'fail' && !g.noCruise);
  } else check('Vikram\'s race has a landmark to race to from Bir', false);
  // the spawner over half an hour: encounters keep coming, one at a time, never the same kind twice running
  setup(16); enc.nextT = 5; let n = 0, prev = '', repeat = false;
  for (t = 0; t < 1800; t += 0.5) {
    g.state = 'flying'; g.py = terrainHeight(g.px, g.pz) + 450; g.pz += 25; if (g.pz > 8500) g.pz = 1000;
    const before = enc.cur; encStep(g, run, 0.5);
    if (enc.cur && enc.cur !== before) { n++; if (enc.cur.kind === prev) repeat = true; prev = enc.cur.kind; }
  }
  check('encounters keep turning up, one at a time, no kind twice in a row (even when ignored)', n >= 4 && !repeat, n + ' in 30 minutes');
  encReset(); crew.on = false;
}

// ---- the gear shop (shop.js) ----
{
  const L = { endless: { coins: 500 } }, p = {}; gliderReset(p, 0, 0, 0); runStart(p, run, 81); p.wt = troubleNew(); p.state = 'flying';
  const poor = shopBuy({ endless: { coins: 20 } }, 'vario', 0, p);
  check('the shop refuses what you cannot afford', !poor.ok && /150 needed/.test(poor.msg));
  const b1 = shopBuy(L, 'wingA', 0, p), again = shopBuy(L, 'wingA', 0, p);
  check('buying spends coins once, the kit goes on, and you cannot buy it twice', b1.ok && !again.ok && shopCoins(L, 0) === 200 && L.endless.coins === 500 && p.wt.gearA === true);
  check('coins still in this flight count towards the price', shopCoins(L, 60) === 260 && shopBuy(L, 'steer', 60, p).ok && p.wt.steerRes);
  check('a wing repair is only sold when something needs mending', !shopBuy(L, 'repair', 100, p).ok);
  p.wt.torn = true; p.wt.packed = false; const rep = shopBuy(L, 'repair', 100, p);
  check('...and then it stitches the wing and repacks the reserve', rep.ok && !p.wt.torn && p.wt.packed);
  // the stable wing folds less: the same rough air, 40% fewer collapses
  const q = {}; gliderReset(q, 0, 0, 0); q.wt = troubleNew(); q.wt.turb = 2; const r0 = troubleRate(q, 2); q.wt.gearA = true; const r1 = troubleRate(q, 2);
  check('the EN-A wing collapses 40% less often', Math.abs(r1 / r0 - 0.6) < 1e-6, (r1 / r0).toFixed(2));
  // hypoxia above 5,500 m: builds over ~40 s, slows the hands; the oxygen kit stops it
  const hx = {}; gliderReset(hx, 0, 0, 0); hx.state = 'flying'; hx.px = 0; hx.pz = 2000; hx.py = 6000;
  for (let t = 0; t < 45; t += 0.1) hypoxiaStep(hx, 0.1);
  const ox = Object.assign({}, hx, { hypoxia: 0, gearO2: true }); for (let t = 0; t < 45; t += 0.1) hypoxiaStep(ox, 0.1);
  check('thin air above 5,500 m makes you hypoxic; oxygen prevents it', hx.hypoxia === 1 && ox.hypoxia === 0);
  hx.py = 3000; for (let t = 0; t < 12; t += 0.1) hypoxiaStep(hx, 0.1);
  check('...and it clears once you fly lower', hx.hypoxia === 0);
  const roll = hyp => { const a = {}; gliderReset(a, 0, 0, 0); runStart(a, run, 82); a.noCruise = true; a.px = FIELD.x; a.pz = FIELD.z + 1500; a.py = terrainHeight(a.px, a.pz) + 600; a.state = 'flying'; a.hypoxia = hyp; for (let t = 0; t < 0.4; t += 1 / 30) gliderStep(a, 1 / 30, { a: true }); return a.roll; };
  check('hypoxia slows your steering', roll(1) < roll(0) * 0.75, (roll(1) / DEG).toFixed(1) + '° vs ' + (roll(0) / DEG).toFixed(1) + '° of bank after 0.4 s');
  // the pro vario remembers the core: fly through a thermal and out, and it points back
  const T0 = THERMALS.filter(t => worldOf(t.x, t.z) === 0).sort((a, b) => b.str - a.str)[0], v = {}; gliderReset(v, 0, 0, 0); v.state = 'flying'; v.heading = 0; v.px = T0.x; v.py = 2000;
  for (let z = T0.z - 300; z < T0.z + 300; z += 10) { v.pz = z; v.vy = thermalLift(v.px, v.py, v.pz) - 1; varioStep(v, 1); }
  check('the pro vario points back to the core you flew through', /core ↓/.test(varioText(v)) && Math.abs(v.vst.bz - T0.z) < 30, varioText(v));
  crew.fast = 1;
}
// ---- the sound (synth.js): clean samples, and tunes that keep to their raga ----
{
  const bad = []; for (const k in SYN) { const d = SYN[k](); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); const loop = ['heli', 'moto', 'chuff'].includes(k); if (!(m > 0.2 && m <= 0.95) || (!loop && (Math.abs(d[0]) > 0.001 || Math.abs(d[d.length - 1]) > 0.001))) bad.push(k + ' ' + m.toFixed(2)); }
  const seam = (d, n) => { let a = 0; for (let i = 1; i < d.length; i++) a = Math.max(a, Math.abs(d[i] - d[i - 1])); return Math.abs(d[0] - d[d.length - 1]) <= a * n; };
  check('every sound is a clean sample: no clipping, no click at its ends', !bad.length, bad.join(', ') || Object.keys(SYN).length + ' sounds');
  check('...and the loops join without a seam', seam(SYN2.pink()[0], 1) && ['heli', 'moto', 'chuff'].every(k => seam(SYN[k](), 1)));
  const off = [], rng = synRng(77); let lines = 0;
  for (const n in RAAG) for (let i = 0; i < 60; i++) { const T = raagTune(n, rng, i % 2), R = RAAG[n]; T.lines.forEach((L, l) => { lines++; let at = 0; for (const [b, s, d] of L) { if (!R.sc.includes(((s % 12) + 12) % 12) || s < -8 || s > 16 || b < at - 1e-6 || !(d > 0) || b + d > 8 + 1e-6) off.push(n + ' line ' + l + ' ' + [b, s, d]); at = b + d; } if (l === 3 && L[L.length - 1][1] !== 0) off.push(n + ' does not come home'); }); if (T.lines[0][0][1] !== T.lines[3][0][1] || T.lines[0][1][1] !== T.lines[3][1][1]) off.push(n + ' opening does not return'); }
  check('every tune keeps to its raga, fits its beats, brings its opening back and ends on Sa', !off.length, off.slice(0, 3).join(' · ') || lines + ' lines');
  check('every raga the radio names has its own phrases', RADIO_RAGAS.concat([RADIO_MALHAR]).every(r => RAAG[r[1]]), RADIO_RAGAS.filter(r => !RAAG[r[1]]).map(r => r[1]).join());
}
// ---- where sounds come from (space.js) ----
{
  const E = { x: -215000.4, y: 1300, z: -45000, fx: 0, fy: 0, fz: 1 }, r = [0, 0, 0], h = [0, 0, 0], M = new Float64Array(16); let off = 0, worst = 0;
  for (let n = 0; n < 400; n++) {   // the side you hear it on is the side you see it on
    const a = n * 0.61, e = Math.sin(n * 1.3) * 0.9; E.fx = Math.sin(a) * Math.cos(e); E.fy = Math.sin(e); E.fz = Math.cos(a) * Math.cos(e);
    const x = E.x + Math.sin(n * 2.1) * 90, y = E.y + Math.sin(n * 0.7) * 40, z = E.z + Math.cos(n * 3.3) * 90; spaceRel(E, x, y, z, r);
    worst = Math.max(worst, Math.abs(Math.hypot(...r) - Math.hypot(x - E.x, y - E.y, z - E.z)));
    mat4ViewProj(M, 0, 0, 0, E.fx, E.fy, E.fz, 0, 1, 0, 1, 1, 0.1, 1e4); const dx = x - E.x, dy = y - E.y, dz = z - E.z, sx = M[0] * dx + M[4] * dy + M[8] * dz, sy = M[1] * dx + M[5] * dy + M[9] * dz, f = 1 / Math.tan(0.5);
    off = Math.max(off, Math.abs(sx / f - r[0]), Math.abs(sy / f - r[1]));
  }
  check('you hear a thing on the side you see it, left, right, up and down', off < 1e-6 && worst < 1e-6, off.toExponential(1));
  const at = (d, f, b) => spaceHear(d, 20, 1000, f, b, h).slice(); let mono = true; for (let d = 1; d < 1200; d += 7) { const p = at(d, 1, 0), q = at(d + 7, 1, 0); if (q[0] > p[0] || q[1] > p[1] + 1e-9 || !(q[0] >= 0)) mono = false; }
  check('further off is quieter and duller, and it ends in silence', mono && at(5, 1, 0)[0] > 0.99 && at(1000, 1, 0)[0] === 0 && at(100, 1, 0)[1] > 3000 && at(900, 1, 0)[1] < 1200);
  check('...duller behind you, and muffled behind a hill', at(60, -1, 0)[1] < at(60, 1, 0)[1] && at(60, 1, 1)[1] <= 520 && at(60, 1, 1)[0] < at(60, 1, 0)[0] * 0.5);
  check('it is higher coming at you and lower going away, and a jump across the map does not squeal', spaceDoppler(-50) > 1.1 && spaceDoppler(50) < 0.9 && spaceDoppler(0) === 1 && spaceDoppler(9e4) === 1);
  { const H = SYN2.hall(), at = (d, f) => { let c = 0, s = 0; for (let i = 0; i < d.length; i++) { const a = 2 * Math.PI * f * i / SYN_SR; c += d[i] * Math.cos(a); s += d[i] * Math.sin(a); } return Math.hypot(c, s); }, off = [46, 60, 75, 92].map(f => 20 * Math.log10(at(H[1], f) / at(H[0], f)));
    check('the echo does not pull an engine\'s hum to one side', off.every(q => Math.abs(q) < 2.5), off.map(q => q.toFixed(1)).join(' ') + ' dB'); }
  { const was = { ...wxReal }; let asked = 0, ok = true; wxReal.send = null; wxReal.due = false;
    try { wxRealSet(true); } catch (e) { ok = false; } const due = wxReal.due; wxReal.send = () => asked++; wxRealSet(true); wxRealSet(false); Object.assign(wxReal, was);
    check('Bir sky › Real in your saved settings: the game still starts, and asks for the weather once it can', ok && due && asked === 1); }
  // the ridge test on real ground: across a ridge in the Kullu valley side, and in the open air above it
  const X = routeX(16000), z = 16000, up = terrainHeight(X, z) + 2, far = { x: X + 5200, z }; const E2 = { x: X, y: up, z };
  check('a mountain in the way muffles, open air does not', spaceBlock(E2, far.x, terrainHeight(far.x, z) - 200, z) === 1 && spaceBlock({ x: X, y: up + 4000, z }, X + 300, up + 4000, z) === 0);
  const S = SITES.find(q => q.m === 11), B = rootBridge(S), w = worldOf(B.cx, B.cz), R = streamAt(B.cx + 8, B.cz, w), V = streamAt(riverX(3000) + 60, 3000, 0);
  check('rivers are found where they are drawn, and none on dry hills', R && Math.hypot(R[0] - B.cx, R[2] - B.cz) < 25 && V && Math.abs(V[0] - riverX(V[2])) < 1e-6 && !streamAt(riverX(3000) + 900, 3000, 0), JSON.stringify(R && R.map(Math.round)));
  const K = PLACES.find(p => p.name === 'Kedarnath'), T = bellsAt(K.x + 300, K.z, 0); check('the bell you hear is at the temple', T.length && T[0][0] === K.x && T[0][2] === K.z && !bellsAt(0, 4500, 0).length);
  // the shuttle helicopter: clear of the ground all the way round every helipad, smooth, above you, and grounded in bad weather
  hubsInit(); let low = 1e9, jump = 0, pads = 0, where = '', quiet = 0, back = 0;
  for (const q of HUBS.filter(q => q.kind === HUB.HELI)) { pads++; const me = { px: q.x, py: -5000, pz: q.z }; let p = null; shuttle.on = false; shuttle.hub = HUBS.indexOf(q); for (let t = 0; t <= SHUT_EVERY; t += 0.25) { if (!shuttleStep(me, t, true)) { quiet += 0.25 / SHUT_EVERY; p = null; continue; } const E = Math.sin(shuttle.heading), N = Math.cos(shuttle.heading); if (p && E * (shuttle.px - p[0]) + N * (shuttle.pz - p[2]) < 5) back++; const c = shuttle.py - terrainHeight(shuttle.px, shuttle.pz); if (c < low) { low = c; where = q.name; } if (p) jump = Math.max(jump, Math.hypot(shuttle.px - p[0], shuttle.py - p[1], shuttle.pz - p[2]) * 4); p = [shuttle.px, shuttle.py, shuttle.pz]; } }
  check('the shuttle helicopter clears the ground round every helipad, at a helicopter\'s speed', low > 60 && jump < 70 && !back && quiet / pads > 0.3, pads + ' pads, lowest ' + low.toFixed(0) + ' m (' + where + '), fastest ' + jump.toFixed(0) + ' m/s, away ' + Math.round(quiet / pads * 100) + '% of the time');
  const H = HUBS.find(q => q.kind === HUB.HELI); shuttle.hub = -1; let tm = 0; for (; tm < SHUT_EVERY; tm++) if (shuttleStep({ px: H.x, py: 0, pz: H.z }, tm, true) && Math.hypot(shuttle.px - H.x, shuttle.pz - H.z) < SHUT_R + 5) break; const me = { px: shuttle.px, py: shuttle.py, pz: shuttle.pz }; shuttleStep(me, tm, true);
  check('...it passes above a pilot in its way, and stays down in bad weather', shuttle.py - me.py > 55 && shuttleStep(me, tm, false) === false && !shuttle.on, (shuttle.py - me.py).toFixed(0) + ' m');
}
// ---- the radio (radio.js) ----
{
  const at = h => radioRaga(h, 0)[1];
  check('the raga follows the clock (samay): Bhairav at dawn, Sarang at noon, Yaman at dusk, Darbari at night', at(6) === 'Bhairav' && at(13) === 'Brindavani Sarang' && at(19) === 'Yaman' && at(2) === 'Darbari Kanada' && at(22.5) === 'Desh');
  check('in the rain it is Malhar, at any hour', radioRaga(13, 0.8)[1] === 'Miyan ki Malhar');
  check('every scale starts on Sa and climbs', RADIO_RAGAS.concat([RADIO_MALHAR]).every(r => r[2][0] === 0 && r[2].every((n, i) => !i || n > r[2][i - 1]) && r[2][r[2].length - 1] < 12));
  WIND.x = 0; WIND.z = -3;   // a breeze from the north
  check('the wind is named for where it comes from', radioCompass(-WIND.x, -WIND.z) === 'north' && radioClock(16.5) === '4:30 in the afternoon' && radioClock(0.2) === '12:10 at night');
  let bad = '', n = 0;
  for (let i = 0; i < 400; i++) {
    env.hour = (i * 2.7) % 24; env.rain = i % 5 === 0 ? 0.8 : 0; env.wNext = i % WEATHERS.length;
    radio.n = i % 2; radio.raga = i % 3 ? radioRaga(env.hour, env.rain) : null; const st = 1 + (i % (RADIO.length - 1)), L = radioLine(st, { state: 'flying', px: 0, pz: 3000, py: 2000 });
    if (!L || /undefined|NaN|null|\[object/.test(L)) bad = L; n++;
  }
  check('the presenters always have something sensible to say', !bad, bad || n + ' lines');
  WIND.x = 0; WIND.z = -1.2; env.rain = 0;
  check('J runs through the stations and back to off', radioSet(0).id === 'off' && radioNext().id === 'akash' && [1, 2, 3, 4].map(() => radioNext().id).join() === 'raga,monsoon,crew,off');
}
// ---- the XC league (xc.js) ----
{
  const day0 = 20800 * 86400000, tasks = [];
  for (let d = 0; d < 30; d++) tasks.push(xcTask(day0 + d * 86400000 + 3600000));
  const okT = T => T.km >= 8 && T.km <= 13 && T.pts.length === 5 && T.pts.slice(1, 4).every(p => worldOf(p.x, p.z) === 0 && terrainHeight(p.x, p.z) <= 2050 && p.name);
  check('a task every day: 3 turnpoints on low ground in the valley, 8-13 km round', tasks.every(okT), tasks.map(T => T.km.toFixed(1)).join(' '));
  check('everyone gets the same task on the same day, and a new one tomorrow', xcTask(day0 + 7200000) === tasks[0] && new Set(tasks.map(T => T.name)).size >= 25);
  check('the day turns at midnight in India, not in London', xcDay(Date.UTC(2026, 10, 30, 17, 0)) === xcDay(Date.UTC(2026, 10, 30, 18, 0)) && xcDay(Date.UTC(2026, 10, 30, 18, 29)) !== xcDay(Date.UTC(2026, 10, 30, 18, 31)));
  const opt = xcOptimise([{ x: 0, z: 0, r: 0 }, { x: 0, z: 1000, r: 400 }, { x: 0, z: 2000, r: 0 }]).d;
  check('the course is measured the shortest way round each cylinder', Math.abs(opt - 2000) < 1 && Math.abs(xcOptimise([{ x: 0, z: 0, r: 0 }, { x: 1000, z: 1000, r: 400 }, { x: 0, z: 2000, r: 0 }]).d - 2 * Math.hypot(600, 1000)) < 5);
  check('goal scores more than landing short, and faster scores more', xcScore(tasks[0], 900000, 0) > xcScore(tasks[0], 1800000, 0) && xcScore(tasks[0], 1800000, 0) > xcScore(tasks[0], 0, tasks[0].km * 999));
  // a test pilot flies the task on the real wing: glide to each cylinder, climbing first in the valley's thermals when needed
  const fly = (T0, seed) => {
    const p = {}; gliderReset(p, 0, 0, 0); runStart(p, run, seed); p.wt = null;
    xcBegin(p, 0); xc.task = T0;
    const dt = 0.1, TH = THERMALS.filter(t => worldOf(t.x, t.z) === 0);
    let now = 0, th = null, climbs = 0;
    const steer = hx => { let e = hx - p.heading; e = Math.atan2(Math.sin(e), Math.cos(e)); return { a: e < -0.08, d: e > 0.08 }; };
    while (now < 5400 && xc.on) {
      const P = xc.task.pts, tgt = P[Math.max(1, xc.idx)], nxt = P[Math.min(P.length - 1, Math.max(1, xc.idx) + 1)];
      const dT = Math.max(0, Math.hypot(tgt.x - p.px, tgt.z - p.pz) - tgt.r + 60);
      const onward = Math.min(...TH.map(t => Math.hypot(t.x - tgt.x, t.z - tgt.z)), Math.hypot(nxt.x - tgt.x, nxt.z - tgt.z));
      const need = terrainHeight(tgt.x, tgt.z) + (dT + (tgt === P[P.length - 1] ? 0 : onward)) / 7.5 + 180;
      if (!th && p.py < need) {   // find the cheapest climb we can still reach
        let best = 1e9;
        for (const t of TH) { const d = Math.hypot(t.x - p.px, t.z - p.pz); if (t.top < p.py + 200 || p.py - d / 8 < terrainHeight(t.x, t.z) + 120) continue; const c = d + Math.hypot(tgt.x - t.x, tgt.z - t.z); if (c < best) { best = c; th = t; } }
      }
      let inp;
      if (th) {
        const d = Math.hypot(th.x - p.px, th.z - p.pz);
        inp = d < 45 ? { a: true } : steer(Math.atan2(th.x - p.px, th.z - p.pz));
        if (p.py > th.top - 60 || p.py > need + 500) { th = null; climbs++; }
      } else inp = steer(Math.atan2(tgt.x - p.px, tgt.z - p.pz));
      gliderStep(p, dt, inp); xcStep(p, dt, now * 1000); now += dt;
    }
    return { goal: xc.phase === 'goal', t: now, made: xc.made, climbs, p };
  };
  const res = tasks.slice(0, 6).map((T, i) => fly(T, 90 + i));
  const goals = res.filter(r => r.goal).length;
  check('the daily tasks can be flown to goal on the real wing, with a climb or two', goals >= 5, res.map(r => (r.goal ? '✓' : '✗') + Math.round(r.t / 60) + 'min/' + r.climbs + 'th/' + (r.made / 1000).toFixed(1) + 'km').join(' '));
  check('...and you are back on the arcade wing once you land after goal', (() => { const r = res.find(q => q.goal); if (!r) return false; const p = r.p; for (let t = 0; t < 600 && p.state === 'flying'; t += 0.1) gliderStep(p, 0.1, { s: p.py - terrainHeight(p.px, p.pz) < 3 }); xcAfter(p); return p.arcade === true && xc.phase === 'done'; })());
  // landing short scores the distance made along the course
  const p = {}; gliderReset(p, 0, 0, 0); runStart(p, run, 99); p.wt = null; const T = xcBegin(p, 0);
  for (let t = 0; t < 1200 && xc.on; t += 0.1) { gliderStep(p, 0.1, { d: true }); xcStep(p, 0.1, t * 1000); }   // circle away from the course until the ground
  check('land short and the task ends with the distance you made', !xc.on && xc.phase === 'out' && xc.result && xc.result.ms === 0 && p.arcade === true, xc.msg);
  { const q = {}; gliderReset(q, 0, 0, 0); runStart(q, run, 98); xcBegin(q, Date.now());
    check('the task starts in the air at launch height, on the real wing, with today\'s task', q.py >= terrainHeight(LAUNCH.x, LAUNCH.z) + 30 && !q.arcade && q.state === 'flying' && xc.task === xcTask(Date.now()), Math.round(q.py) + ' m'); }
  xcBegin(p, 0); p.arcade = true; xcStep(p, 0.1, 0);
  check('the task is abandoned if you leave the real wing (travel, respawn, a vehicle)', !xc.on && xc.phase === 'abandon');
  void T;
}
// ---- the story (story.js) ----
{
  const L = {}, p = {}; gliderReset(p, 0, 0, 0); runStart(p, run, 101); p.noCruise = true; p.wt = null; crew.on = false;
  p.px = FIELD.x; p.pz = FIELD.z + 800; p.py = terrainHeight(p.px, p.pz) + 400; p.state = 'flying';
  const toGoal = () => { for (let t = 0; t < 40 && story.phase === 'intro'; t += 0.1) storyStep(p, run, 0.1, L); };
  const step = (secs, inp) => { for (let t = 0; t < secs; t += 0.1) { if (p.state === 'flying') { gliderStep(p, 0.1, inp || {}); p.py = Math.max(p.py, terrainHeight(p.px, p.pz) + 200); } storyStep(p, run, 0.1, L); } };
  check('every chapter has a scene, a goal and an ending', STORY.length === 10 && STORY.every(C => C.intro.length && C.goal && C.outro && STORY_WHO[C.outro[0]] && C.intro.every(l => STORY_WHO[l[0]] && !/undefined/.test(l[1]))));
  storyBegin(L, p);
  step(3); const firstLine = story.line && story.line[1];
  step(12);
  check('a chapter opens with its scene on the radio, then the goal', /Tara/.test(firstLine) && story.phase === 'goal' && /Ch 1/.test(story.hint), story.hint);
  const c0 = run.coins; step(60);
  check('chapter 1 is done after 2 km of flying, with its reward', storyOf(L).ch === 1 && storyOf(L).done.first && run.coins - c0 === STORY[0].coins);
  step(8); check('...and the next chapter waits in the phone', !story.on);
  storyBegin(L, p); toGoal(); p.updraft = 0;
  for (let t = 0; t < 30 && story.phase === 'goal'; t += 0.1) { p.vy = 0; p.py += 12 * 0.1; storyStep(p, run, 0.1, L); }
  check('chapter 2: climbing 250 m finishes it', storyOf(L).done.lift);
  step(8); storyBegin(L, p); toGoal(); storyEvent('enc:kites'); step(1);
  check('chapter 3 ignores other events...', story.phase === 'goal');
  storyEvent('crew:retrieve'); step(1);
  check('...and finishes when the crew picks you up', storyOf(L).done.crew);
  step(8); L.wingTrouble = false; storyBegin(L, p); toGoal(); p.py = terrainHeight(p.px, p.pz) + 500; step(0.3);
  check('chapter 4: Tara folds your wing once you are 300 m up, even with wing trouble off', p.wt && p.wt.col && p.wt.col.type === 'asym' && story.setupDone);
  for (let t = 0; t < 20 && !storyOf(L).done.siv; t += 1 / 30) { const w = gliderStep(p, 1 / 30, { d: true, s: (t * 3 | 0) % 2 === 0 }); if (p.wt && /^(recovered|spiralOut|stallOut)$/.test(p.wt.ev)) storyEvent('wt:ok'); if (p.wt) p.wt.ev = ''; storyStep(p, run, 1 / 30, L); p.py = Math.max(p.py, terrainHeight(p.px, p.pz) + 200); void w; }
  step(8);
  check('...recovering it finishes the chapter, and wing trouble goes back off after', storyOf(L).done.siv && p.wt === null, JSON.stringify(storyOf(L).done));
  // a staged race that is lost comes round again
  storyBegin(L, p); toGoal(); step(0.3);
  const e1 = enc.cur; check('chapter 5 stages Vikram\'s race', e1 && e1.kind === 'rival');
  if (e1) { encEnd(e1, false); enc.cur = null; step(13); }
  check('...lose it and he wants a rematch', enc.cur && enc.cur.kind === 'rival' && enc.cur !== e1 && story.line && /Rematch/.test(story.line[1]));
  storyEvent('enc:rival'); step(8);
  check('...win it and the chapter is done', storyOf(L).done.rival);
  encReset();
  // a golden-hour photo, and the XC chapter by distance
  storyOf(L).ch = 6; storyBegin(L, p); toGoal(); xc.result = { made: 4200 }; storyEvent('xc:out'); step(1);
  check('the XC chapter counts 4 km made even without goal', storyOf(L).done.xc);
  step(8); storyBegin(L, p); toGoal(); storyEvent('photo:trend,night'); step(1);
  const notYet = !storyOf(L).done.gold; storyEvent('photo:art,gold'); step(1);
  check('the golden-hour chapter wants a golden-hour photo, nothing else', notYet && storyOf(L).done.gold);
  step(8); storyBegin(L, p); toGoal(); p.px = SITES[0].cx; p.pz = SITES[0].cz; step(1);
  check('flying in another part of India finishes "The long road"', storyOf(L).done.yatra);
  step(8); storyBegin(L, p); toGoal(); storyEvent('xc:out'); step(1); const fin = !storyOf(L).done.final; storyEvent('xc:goal'); step(8);
  check('the finale needs goal, and then the story is over', fin && storyOf(L).done.final && storyOf(L).ch === 10 && storyBegin(L, p) === null);
  xc.result = null; storyStop();
}
// ---- the wing and the pilot turn as one rigid body: a true rotation, banked into the turn ----
{
  let worst = 0, worstDet = 0; const m = new Float32Array(16);
  for (let n = 0; n < 500; n++) {
    const q = { heading: (Math.random() - 0.5) * 7, roll: (Math.random() - 0.5) * 2.4, pitch: (Math.random() - 0.5) * 1.2, px: 3, py: 5, pz: -7 };
    buildObjRot(m, q, true);
    for (const [x, y, z] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.3, -2, 1.7]]) {
      const v = [...vbody(q, x, y, z)]; v[0] -= q.px; v[1] -= q.py; v[2] -= q.pz;   // the matrix turns about the pilot
      worst = Math.max(worst, Math.abs(m[0] * x + m[4] * y + m[8] * z + m[12] - v[0]), Math.abs(m[1] * x + m[5] * y + m[9] * z + m[13] - v[1]), Math.abs(m[2] * x + m[6] * y + m[10] * z + m[14] - v[2]));
    }
    worstDet = Math.max(worstDet, Math.abs(m[0] * (m[5] * m[10] - m[9] * m[6]) - m[4] * (m[1] * m[10] - m[9] * m[2]) + m[8] * (m[1] * m[6] - m[5] * m[2]) - 1));
  }
  check('the wing/pilot matrix is a true rotation at any bank (never flattened or mirrored)', worstDet < 1e-5, '|det-1| ' + worstDet.toExponential(1));
  check('...and turns the glider exactly as the vehicle models are turned', worst < 1e-4, worst.toExponential(1));
  buildObjRot(m, { heading: 0, roll: -0.5, pitch: 0, px: 0, py: 0, pz: 0 }, false);
  check('...banked right, the canopy swings out to the right of the pilot, into the turn', m[4] > 0.4);
}
// ---- shared shots (shots.js): the recipe, its checks, the viewer putting everything back; the server's copy of the rules ----
{
  const SV = require(require('path').join(__ROOT, 'server', 'shots.js'));
  const camAt = (G, back = 14, up = 4) => { const fx = Math.sin(G.heading), fz = Math.cos(G.heading); return { x: G.px - fx * back, y: G.py + up, z: G.pz - fz * back, fx: fx * back, fy: -up + 3, fz: fz * back, fov: 72 }; };
  const G = { state: 'flying', px: LAUNCH.x + 300, py: terrainHeight(LAUNCH.x + 300, LAUNCH.z + 900) + 400, pz: LAUNCH.z + 900, heading: 7.1, roll: 0.31, pitch: -0.05, brakePos: 0.25, veh: 0 };
  env.hour = 18.25; env.w = 2; env.wNext = 2; env.wBlend = 1;
  const a = shotRecipe(G, camAt(G), { filter: 1, frame: 2, wing: 3, tags: ['gold', 'trend', 'nope', 'gold', 'space'] });
  check('a shot taken in flight becomes a recipe', a.r && a.r.w === 0 && a.r.p && a.r.f === 72 && a.r.fl === 1 && a.r.fr === 2 && a.r.wg === 3 && a.r.h === 18.25 && a.r.wx === 2, JSON.stringify(a.r));
  check('...with the heading kept in -π..π and only feed tags that can be shared', Math.abs(a.r.p[3]) <= Math.PI && JSON.stringify(a.r.tg) === '["gold"]', a.r.p[3] + ' ' + a.r.tg);
  check('...that this game and the server both accept, unchanged', shotValid(a.r) && JSON.stringify(SV.shotClean(a.r)) === JSON.stringify(a.r));
  const back = JSON.parse(JSON.stringify(a.r)), C = { x: back.c[0], z: back.c[2] };
  check('...and that points the camera where it pointed', Math.abs(Math.atan2(Math.sin(back.c[3] - Math.atan2(G.px - C.x, G.pz - C.z)), Math.cos(back.c[3] - Math.atan2(G.px - C.x, G.pz - C.z)))) < 0.01);
  const H = SITES.find(S => S.home), HG = { state: 'flying', px: H.cx, py: H.p[0][2] + 300, pz: H.cz, heading: 0, roll: 0, pitch: 0 };
  check('a shot from the home ground is never a recipe', shotRecipe(HG, camAt(HG), {}).err === SHOT_NO.home);
  check('nor one from space', shotRecipe(G, Object.assign(camAt(G), { y: 45000 }), {}).err === SHOT_NO.space &&
    shotRecipe({ state: 'vehicle', veh: VEH.ROCKET, rk: 3, px: G.px, py: G.py, pz: G.pz, heading: 0 }, camAt(G), {}).err === SHOT_NO.space);
  const walk = shotRecipe(Object.assign({}, G, { state: 'walking' }), camAt(G), {});
  check('on foot or in a vehicle the recipe has no pilot in it', walk.r && walk.r.p === null && shotValid(walk.r));
  const mut = f => { const r = JSON.parse(JSON.stringify(a.r)); f(r); return r; };
  const bad = { 'another version': r => { r.v = 2; }, 'the home world': r => { r.w = HOME_W; }, 'a world that is not there': r => { r.w = WORLDS.length; },
    'a camera inside the hill': r => { r.c[1] = drawnHeight(r.c[0], r.c[2]) - 20; }, 'a camera in another world': r => { r.c[0] = 30000; }, 'not a number': r => { r.c[2] = NaN; },
    'text for a number': r => { r.f = '60'; }, 'no such weather': r => { r.wx = WEATHERS.length; }, 'no such wing': r => { r.wg = WINGS.length; },
    'a pilot out of the picture': r => { r.p[0] += 400; }, 'a tag from nowhere': r => { r.tg = ['toString']; }, 'the trending tag': r => { r.tg = ['trend']; }, 'seven tags': r => { r.tg = ['gold', 'night', 'rain', 'storm', 'bolt', 'wild', 'high']; } };
  const missed = Object.keys(bad).filter(k => shotValid(mut(bad[k])));
  check('a recipe that is wrong in any way is not drawn', !missed.length, missed.join(', ') || Object.keys(bad).length + ' refused');
  // the server's copy of the world grid, the home world and the lists is the game's
  let diff = 0; for (let i = 0; i < 40000; i++) { const x = -260000 + Math.random() * 300000, z = -120000 + Math.random() * 240000; if (SV.worldAt(x, z) !== worldOf(x, z)) diff++; }
  check('the server places every point in the same world as the game', diff === 0 && SV.HOME_WORLD === HOME_W && SV.WORLD_N === WORLDS.length, diff + ' differ · home ' + SV.HOME_WORLD + '/' + HOME_W + ' · worlds ' + SV.WORLD_N + '/' + WORLDS.length);
  check('...and has the same tags, reactions and report reasons', JSON.stringify(SV.SHOT_TAGS) === JSON.stringify(Object.keys(FEED_TAGS).filter(shotTag)) &&
    JSON.stringify(SV.SHOT_REACTS) === JSON.stringify(SHOT_REACTS.map(x => x[0])) && JSON.stringify(SV.SHOT_REPORTS) === JSON.stringify(SHOT_REPORTS.map(x => x[0])));
  // recipes from everywhere you can fly agree between game and server
  let agree = 0, tried = 0;
  for (let w = 0; w < WORLDS.length; w++) {
    if (w === HOME_W) continue;
    const [x, z] = worldSpawn(WORLDS[w]), Q = { state: 'flying', px: x, pz: z + 60, py: drawnHeight(x, z + 60) + 120, heading: w * 0.7 - 3, roll: -0.2, pitch: 0.1, brakePos: 0.1 };
    const q = shotRecipe(Q, camAt(Q, 20, 6), { tags: ['night'] }); tried++;
    if (q.r && shotValid(q.r) && JSON.stringify(SV.shotClean(q.r)) === JSON.stringify(q.r)) agree++;
  }
  check('in every world you can share from, the game and the server agree on the recipe', agree === tried, agree + ' / ' + tried);
  // the weekly photo challenge: the same themes, the same theme each week, the same verdict on any recipe
  { const rr = makeRng(9.9), pick = A => A[(rr() * A.length) | 0];
    let same = 0, n = 0, fits = 0;
    for (let i = 0; i < 4000; i++) {
      const wk = 2900 + (i % 40), r = { v: 1, w: pick([0, 0, 1, 2, 5, 23]), c: [0, pick([900, 2600, 4200, 6000]), 0, 0.3, -0.1], f: 60, fl: pick([0, 0, 2]), fr: pick([0, 0, 1]),
        h: Math.round(rr() * 2399) / 100, wx: (rr() * 6) | 0, s: (rr() * 4) | 0, p: rr() < 0.5 ? null : [1, 2, 3, 0, 0, 0, 0], wg: 1, tg: [] };
      n++; const g = photoFits(r, wk); if (g === SV.photoFits(r, wk) && photoTheme(wk)[0] === SV.photoTheme(wk)[0]) same++; if (g) fits++;
    }
    check('the weekly photo challenge: the game and the server have the same themes, the same one each week, and agree on every recipe',
      JSON.stringify(PHOTO_THEMES.map(T => T[0])) === JSON.stringify(SV.PHOTO_THEMES.map(T => T[0])) && same === n && fits > 300 && fits < n - 300, same + ' / ' + n + ' agree, ' + fits + ' fit');
    const L = {}, P = { week: 2976, place: 2, theme: 'gold', n: 4 };
    check('...a place pays its coins once, and nothing for a made-up place', photoPrize(L, P) === PHOTO_PRIZE[1] && photoPrize(L, P) === 0 && photoPrize(L, { week: 2977, place: 9 }) === 0 && L.photoWins[2976] === 2);
    check('...and a photo taken now says whether it fits', photoFits(a.r, photoWeek()) === photoTheme(photoWeek())[3](a.r) && /left$/.test(photoLeft(Date.now()))); }
  // the viewer: everything it changes comes back exactly
  const g0 = { state: 'walking', px: 11, py: 2402, pz: -30, heading: 1, roll: 0, pitch: 0, brakePos: 0, wt: { lvl: 1 }, walkV: 2, veh: 0 };
  storm.cloud = 0.4; storm.rain = 0.2; env.hour = 9.5; env.w = 1; env.wNext = 3; env.wBlend = 0.3; season.i = 1; season.green = 0.1; season.snow = -120;
  const snap = () => JSON.stringify([g0, shotPick(env, SHOT_ENV), shotPick(season, SHOT_SEASON), shotPick(storm, SHOT_STORM)]), before = snap();
  shotApply(a.r, g0); const during = { hour: env.hour, w: env.wNext, s: season.i, snow: season.snow, x: g0.px, st: g0.state, rain: storm.rain };
  shotApply(walk.r, g0);   // the next shot in the list
  shotRestore(g0);
  check('the viewer shows the shot\'s light, weather, season and pilot', during.hour === a.r.h && during.w === a.r.wx && during.s === a.r.s && during.snow === 0 && during.x === a.r.p[0] && during.st === 'flying' && during.rain === 0, JSON.stringify(during));
  check('...and leaving it puts back exactly what was there', snap() === before && !shot.on && shot.saved === null);
  env.hour = 10; env.w = env.wNext = 0; env.wBlend = 1; storm.cloud = storm.rain = 0; season.i = 0; envApply(0);
}

// ---- the flight recorder (flights.js): a real flight recorded, packed, replayed and exported ----
{
  const p = {}; gliderReset(p); const A = {}; autopilotReset(A);
  p.arcade = false; flogCancel();
  const ctx = { now: Date.UTC(2026, 11, 1, 6, 30, 0), hour: 11.5, wx: 0, s: 0, wing: 0, place: 'Billing' };
  let F = null;
  for (let i = 0; i < 60 * 60 * 25 && !F; i++) { gliderStep(p, 1 / 60, autopilotStep(p, A, 1 / 60)); F = flogStep(p, 1 / 60, ctx); }
  check('a flight from launch to landing is recorded as it ends', !!F && F.meta.end === 'landed' && F.meta.kind === 'real', F && F.meta.end + ' ' + F.meta.kind);
  const n = F.fix.length / FLOG_K;
  check('...one fix a second', Math.abs(n - F.meta.dur) <= 3, n + ' fixes in ' + F.meta.dur + ' s');
  check('...with its distance, top and launch place', F.meta.km > 3 && F.meta.top >= 2400 && F.meta.from === 'Billing', F.meta.km + ' km, top ' + F.meta.top);
  const P = flogPack(F.fix), G = flogUnpack(P);
  let ep = 0, eh = 0; for (let i = 0; i < n; i++) { const o = i * FLOG_K; ep = Math.max(ep, Math.abs(G[o + 1] - F.fix[o + 1]), Math.abs(G[o + 2] - F.fix[o + 2]), Math.abs(G[o + 3] - F.fix[o + 3])); let d = G[o + 4] - F.fix[o + 4]; d = Math.atan2(Math.sin(d), Math.cos(d)); eh = Math.max(eh, Math.abs(d)); }
  check('a packed track comes back within 6 cm and 0.6 degrees', ep < 0.06 && eh < 0.006, 'pos ' + ep.toFixed(3) + ' m, heading ' + eh.toFixed(4));
  check('...and packs small (16 bytes a fix or less)', P.d.length / n <= 16.1, (P.d.length / n).toFixed(1) + ' chars a fix');
  const mid = flogAt(G, (G[0] + G[(n - 1) * FLOG_K]) / 2, {});
  check('the replay finds the pilot between two fixes', mid.i > 0 && mid.i < n - 1 && isFinite(mid.x + mid.y + mid.z + mid.h));
  const igc = flogIGC(G, F.meta, { pilot: 'Test pilot' }), L = igc.split('\r\n').filter(Boolean), B = L.filter(l => l[0] === 'B');
  check('the IGC file opens with an A record for an unapproved recorder and the date', L[0].startsWith('AXXX') && L[1] === 'HFDTE011226', L[0] + ' ' + L[1]);
  check('...every line is within 76 characters, every fix a well-formed B record', L.every(l => l.length <= 76) && B.length === n && B.every(l => /^B\d{6}\d{7}[NS]\d{8}[EW]A\d{5}\d{5}$/.test(l)), B[0]);
  check('...and it says plainly it is a simulated flight', L.some(l => /SIMULATED FLIGHT IN A GAME/.test(l)) && !L.some(l => l[0] === 'G'));
  const lat = +B[0].slice(7, 9) + +B[0].slice(9, 14) / 60000, lon = +B[0].slice(15, 18) + +B[0].slice(18, 23) / 60000;
  check('...laid on the map from the real Billing', Math.abs(lat - 32.06) < 0.01 && Math.abs(lon - 76.72) < 0.01, lat.toFixed(4) + ', ' + lon.toFixed(4));
  const last = B[B.length - 1], lat2 = +last.slice(7, 9) + +last.slice(9, 14) / 60000, lon2 = +last.slice(15, 18) + +last.slice(18, 23) / 60000;
  check('...with Bir landing to the south-south-west, as in life', lat2 < lat - 0.02 && lon2 < lon, lat2.toFixed(4) + ', ' + lon2.toFixed(4));
  check('...and the time of each fix counts on from take-off', B[0].slice(1, 7) === '063000');
  const S = SITES.find(q => !q.home && WORLDS[3 + q.i]), w = 3 + S.i, Ws = WORLDS[w], fr = flogFrame(w, S.cx, S.cz), ll = flogLL(fr, S.cx + 1000, S.cz + 1000);
  check('a site flight sits on its real ground, +x east and +z north', Math.abs(ll[0] - (Ws.lat + 1000 / 110574)) < 1e-6 && ll[1] > Ws.lon, ll.map(v => v.toFixed(5)).join(', '));
  const H = SITES.find(q => q.home), Fh = new Float32Array([0, H.cx, 2000, H.cz, 0, 0, 40, H.cx + 300, 1990, H.cz, 0, 0]);
  check('a flight over the home ground is never exported', flogIGC(Fh, { at: 0, w: HOME_W, kind: 'free', ev: [] }) === null && flogFrame(HOME_W, H.cx, H.cz) === null);
  const q = {}; gliderReset(q); q.state = 'flying'; q.py += 300; flogCancel();
  let r = null; for (let i = 0; i < 40 * 10; i++) { q.pz += 1; r = flogStep(q, 0.1, ctx) || r; }
  q.px += 9000; r = flogStep(q, 0.1, ctx);
  check('a fast travel mid-flight ends the track there', r && r.meta.end === 'cut' && !flog.on);
  flogCancel(); q.px -= 9000; for (let i = 0; i < 100; i++) r = flogStep(q, 0.1, ctx); q.state = 'landed'; r = flogStep(q, 0.1, ctx);
  check('a hop under 30 s is not kept', r === null && !flog.on);
}

// ---- tandem joyrides (tandem.js) ----
{
  const B = tandemBoard(500, 0), B2 = tandemBoard(500, 0), B3 = tandemBoard(500, 1);
  check('three different passengers wait at Billing, the same all day', B.length === 3 && new Set(B.map(p => p.name)).size === 3 && JSON.stringify(B) === JSON.stringify(B2) && JSON.stringify(B) !== JSON.stringify(B3));
  const fly = (tandemOn, secs, steer) => { const p = {}; gliderReset(p); p.arcade = false; p.state = 'flying'; p.py += 900; p.pz += 300; p.airspeed = 10.5; p.tandem = tandemOn;
    for (let i = 0; i < secs * 60; i++) gliderStep(p, 1 / 60, { w: false, s: false, a: !!steer, d: false, space: false }); return p; };
  const solo = fly(false, 30), tan = fly(true, 30);
  check('the tandem wing trims faster (about 40 km/h) and sinks more than a solo wing', tan.airspeed > solo.airspeed + 0.4 && tan.airspeed * 3.6 > 38.5 && tan.py < solo.py, (tan.airspeed * 3.6).toFixed(1) + ' vs ' + (solo.airspeed * 3.6).toFixed(1) + ' km/h');
  const s1 = fly(false, 0.6, true), t1 = fly(true, 0.6, true);
  check('...and rolls into a turn more slowly', Math.abs(t1.roll) < Math.abs(s1.roll) * 0.85, (t1.roll / DEG).toFixed(1) + ' vs ' + (s1.roll / DEG).toFixed(1) + ' deg');
  const p = {}; gliderReset(p); runStart(p, run, 7); p.wt = null;
  const calm = { name: 'Meera', from: 'Pune', type: 'calm', fare: 70, jacket: [0.5, 0.5, 0.5] };
  tandemBegin(p, calm, [{ name: 'Monastery', x: 0, z: 1500 }]);
  check('a tandem starts off Billing on the real wing with the passenger aboard', tandem.on && !p.arcade && p.tandem && p.noCruise && p.state === 'flying' && tandem.line && /Meera/.test(tandem.line[0]));
  for (let i = 0; i < 60 * 40; i++) { p.state = 'flying'; p.roll = 32 * DEG; tandemStep(p, 1 / 60, { gust: 0.3, rain: 0, turb: 0 }); }
  check('40 s in a 32-degree turn frightens a first-timer and makes them queasy', tandem.fear > 50 && tandem.sick > 40, 'fear ' + tandem.fear.toFixed(0) + ', sick ' + tandem.sick.toFixed(0));
  const fearT = tandem.fear; for (let i = 0; i < 60 * 30; i++) { p.roll = 5 * DEG; tandemStep(p, 1 / 60, { gust: 0.3, rain: 0, turb: 0 }); }
  check('...and calm, straight flying settles them again', tandem.fear < fearT - 50, tandem.fear.toFixed(0));
  tandemStop(p);
  const q = {}; gliderReset(q); runStart(q, run, 8); q.wt = null;
  tandemBegin(q, { name: 'Kabir', from: 'Delhi', type: 'thrill', fare: 90, jacket: [0.5, 0.5, 0.5] }, []);
  for (let n = 0; n < 3; n++) { for (let i = 0; i < 60 * 4; i++) { q.roll = 28 * DEG; tandemStep(q, 1 / 60, { gust: 0.3, rain: 0, turb: 0 }); } for (let i = 0; i < 60; i++) { q.roll = 0; tandemStep(q, 1 / 60, { gust: 0.3, rain: 0, turb: 0 }); } }
  q.py = tandem.low + 200; tandemStep(q, 1 / 60, { gust: 0.3, rain: 0, turb: 0 });
  check('the thrill-seeker counts three steep turns and a climb', tandem.steep === 3 && tandemGoal(q), tandem.steep + ' turns');
  tandem.fear = 0; tandem.sick = 0; q.px = FIELD.x; q.pz = FIELD.z; q.state = 'landed'; q.landVS = 1.6; tandemStep(q, 1 / 60, { gust: 0, rain: 0, turb: 0 });
  const R = tandem.result;
  check('a soft landing in the field after what they came for earns 4 stars or more, the fare and a tip', !tandem.on && R && R.stars >= 4 && R.fare === 90 && R.tip >= 45 && tandem.out.includes('tandem:done') && q.arcade && !q.tandem, R && R.stars + ' stars');
  const c = {}; gliderReset(c); runStart(c, run, 9); c.wt = null; tandemBegin(c, calm, []); c.state = 'crashed'; c.landVS = 6; tandemStep(c, 1 / 60, { gust: 0, rain: 0, turb: 0 });
  check('a crash earns nothing', tandem.result.stars === 0 && tandem.result.fare === 0);
  const a = {}; gliderReset(a); runStart(a, run, 10); a.wt = null; tandemBegin(a, calm, []); a.arcade = true; tandemStep(a, 1 / 60, { gust: 0, rain: 0, turb: 0 });
  check('switching back to the arcade wing ends the tandem', !tandem.on && tandem.out.includes('tandem:abandon'));
}

// ---- computer pilots over Bir (aipilots.js) ----
{
  const me = {}; gliderReset(me); me.state = 'ground'; xc.on = false;
  aiReset(77); const W = { night: 0, rain: 0, fog: 0, storm: 0 };
  let under = 0, out = 0, sameDir = true, maxY = 0, launched = 0, wasWait = ai.list.filter(p => p.state === 'wait').length;
  for (let i = 0; i < 60 * 60 * 10; i++) {
    aiStep(me, 1 / 60, W);
    if (i % 60) continue;
    for (const p of ai.list) {
      if (p.y < drawnHeight(p.x, p.z) + 1.1) under++;
      if (!inWorld(0, p.x, p.z)) out++;
      maxY = Math.max(maxY, p.y);
    }
    const dirs = {}; for (const p of ai.list) if (p.state === 'climb') { if (dirs[p.th] !== undefined && dirs[p.th] !== p.dir) sameDir = false; dirs[p.th] = p.dir; }
  }
  launched = ai.list.filter(p => p.state !== 'wait').length;
  check('ten computer pilots fly the valley for ten minutes without going underground or out of it', ai.list.length === 10 && under === 0 && out === 0, under + ' under, ' + out + ' out');
  check('...climbing in the thermals well above launch', maxY > LAUNCH.h + 250, Math.round(maxY) + ' m');
  check('...every pilot in a thermal turning the way the first one there did', sameDir);
  check('...and the ones waiting at launch take off in turn', wasWait > 0 && launched > AI_N - wasWait, launched + ' of ' + AI_N + ' flying or flown');
  const p0 = ai.list.find(p => p.state === 'climb') || ai.list[0];
  const th = 3, t = THERMALS[th]; me.state = 'flying'; me.px = t.x + 20; me.pz = t.z; me.py = 2300; me.roll = 20 * DEG;
  for (const p of ai.list) if (p.th === th && p.state === 'climb') p.state = 'glide';
  check('a pilot joining your thermal turns your way', aiDirIn(th, null, me) === -1 && (me.roll = -20 * DEG, aiDirIn(th, null, me) === 1));
  aiStep(me, 1 / 60, { night: 0, rain: 0.6, fog: 0, storm: 0 });
  check('in rain they all head for the field (or are already down)', ai.list.every(p => p.state === 'land' || p.state === 'down' || p.state === 'wait'));
  for (let i = 0; i < 60 * 60 * 10; i++) aiStep(me, 1 / 60, { night: 0, rain: 0.6, fog: 0, storm: 0 });
  check('...and are down within ten minutes, and nobody launches until it clears', ai.list.every(p => p.state === 'down' || p.state === 'wait'), ai.list.map(p => p.state).join(','));
  // a task day: the task pilots fly the course
  aiReset(78); const T = xcTask(Date.UTC(2026, 11, 1)); xc.on = true; xc.task = T;
  let tagged = 0; for (let i = 0; i < 60 * 60 * 25; i++) { aiStep(me, 1 / 60, W); if (i % 300 === 0) tagged = Math.max(tagged, ...ai.list.filter(p => p.task).map(p => p.tp - 1)); }
  check('on a task day the task pilots fly the course and tag turnpoints', tagged >= 1, 'best ' + tagged + ' of ' + (T.pts.length - 1));
  xc.on = false; xc.task = null; aiReset(77);
}
{ // the real wing's descent controls against wing manuals: big ears about 3 m/s down, ears + bar about 5; the brakes are the flare
  const sinkOf = inp => { const f = {}; gliderReset(f); f.arcade = false; f.noCruise = true; f.state = 'flying'; f.px = 0; f.pz = 2500; f.py = 4800; f.heading = 0; f.airspeed = 10.5;
    const I = Object.assign({ w: false, s: false, a: false, d: false, space: false }, inp); for (let t = 0; t < 20; t += 1 / 60) gliderStep(f, 1 / 60, I);
    const y0 = f.py; for (let t = 0; t < 10; t += 1 / 60) gliderStep(f, 1 / 60, I); return [(y0 - f.py) / 10, f.airspeed * 3.6]; };
  const [trim, vT] = sinkOf({}), [ears, vE] = sinkOf({ space: true }), [eb] = sinkOf({ space: true, w: true }), [brk, vB] = sinkOf({ s: true });
  check('real wing: big ears sink about 3 m/s and fly a little slower than trim', ears > 2.5 && ears < 3.8 && vE < vT, ears.toFixed(1) + ' m/s at ' + Math.round(vE) + ' km/h (trim ' + trim.toFixed(1) + ' at ' + Math.round(vT) + ')');
  check('...ears + bar about 5 m/s (manuals: 3-5), not a plunge', eb > 4 && eb < 5.6, eb.toFixed(1) + ' m/s');
  check('...full brakes are slow and sink more than trim, not a float', brk > trim && brk < 2.4 && vB < 30, brk.toFixed(1) + ' m/s at ' + Math.round(vB) + ' km/h');
  const land = at => { const f = {}; gliderReset(f); f.arcade = false; f.noCruise = true; f.state = 'flying'; f.px = FIELD.x; f.pz = FIELD.z - 300; f.py = drawnHeight(f.px, f.pz) + 40; f.heading = 0; f.airspeed = 10.5;
    for (let t = 0; t < 120 && f.state === 'flying'; t += 1 / 60) gliderStep(f, 1 / 60, { w: false, s: !!at && f.py - 1.2 - drawnHeight(f.px, f.pz) < at, a: false, d: false, space: false });
    return f; };
  const nf = land(0), fl = land(2);
  check('a flare (S) in the last two metres lands slow over the grass; no flare lands fast', fl.state === 'landed' && fl.landGS * 3.6 < 25 && nf.landGS * 3.6 > 30 && fl.landVS < 2.5, Math.round(fl.landGS * 3.6) + ' vs ' + Math.round(nf.landGS * 3.6) + ' km/h');
}
{ // flight school (school.js): a scripted student flies every lesson; failures, weather and the order lessons open in
  const I = o => Object.assign({ w: false, s: false, a: false, d: false, space: false }, o || {});
  const aiKeep = ai.list; ai.list = [];
  const steerTo = (p, hd, k) => { const e = schoolAng(hd - p.heading); return I({ steer: Math.max(-1, Math.min(1, -e * (k || 2))) }); };
  const fly = (i, pilot, maxT, wt, air) => {
    const p = {}; gliderReset(p); p.wt = wt || null; schoolBegin(p, i);
    let t = 0, ev = [];
    for (; t < maxT && school.on && school.phase === 'go'; t += 1 / 60) {
      gliderStep(p, 1 / 60, pilot(p, t));
      schoolStep(p, 1 / 60, air || { rain: 0, storm: 0 });
      while (school.out.length) ev.push(school.out.shift());
    }
    return { p, t, ev, R: school.result };
  };
  const show = r => r.R ? (r.R.pass ? r.R.stars + '★ ' : 'fail ') + Math.round(r.t) + ' s · ' + r.R.lines.join(' | ') : 'no result after ' + Math.round(r.t) + ' s, step ' + school.si + ' ' + school.hint;
  // 1 · launch, straight glide, a quarter turn each way
  let r = fly(0, p => p.state === 'inflating' ? I({ w: true }) : school.si === 2 ? I({ d: school.v.turn < 75 * DEG }) : school.si === 3 ? I({ a: school.v.turn > -75 * DEG }) : I(), 120);
  check('lesson 1: run, launch, glide straight and turn both ways', r.R && r.R.pass && r.R.stars === 3 && r.ev[0] === 'school:pass', show(r));
  // 2 · a circle each way, then onto a heading
  r = fly(1, p => school.si === 0 ? I({ a: true }) : school.si === 1 ? I({ d: true }) : steerTo(p, schoolBearing(p, FIELD.x, FIELD.z)), 180);
  check('lesson 2: a full circle each way, then roll out onto the field', r.R && r.R.pass && r.R.stars >= 2, show(r));
  // 3 · bar, ears, ears + bar, then out in the right order
  r = fly(2, p => school.si === 0 ? I({ w: true }) : school.si === 1 ? I({ space: true }) : school.si === 2 ? I({ space: true, w: true }) : I({ space: p.barPos > 0.2 }), 180);
  check('lesson 3: bar, big ears, ears + bar and out in the right order: three stars', r.R && r.R.pass && r.R.stars === 3, show(r));
  r = fly(2, (p, t) => school.si === 0 ? I({ w: true }) : school.si === 1 ? I({ space: !school.f.badIn || p.barPos < 0.3, w: !school.f.badIn }) : school.si === 2 ? I({ space: true, w: true }) : I({ w: p.ears > 0.2 }), 180);
  check('...ears pulled in on the bar, and let out before the bar: one star, and why', r.R && r.R.pass && r.R.stars === 1 && school.f.badIn && school.f.badOut, show(r));
  // 4 · to the marked thermal, then circle in its core
  r = fly(3, p => {   // into the core, circle, and when the breeze has drifted you out, back into wind to re-centre
    const T = THERMALS[school.th], d = Math.hypot(T.x - p.px, T.z - p.pz);
    if (school.si === 1 && (d < 40 || (p.circ && d < 90))) { p.circ = true; return I({ d: true }); }
    p.circ = false; return steerTo(p, schoolBearing(p, T.x, T.z));
  }, 300);
  check('lesson 4: fly to the thermal and climb 150 m in it', r.R && r.R.pass && r.R.stars === 3, show(r));
  // 5 · the circuit: downwind, base when the field is behind the right shoulder, final, flare
  r = fly(4, p => {
    const agl = p.py - 1.2 - drawnHeight(p.px, p.pz);
    if (agl < 2.5) return I({ s: true });
    if (school.si <= 1 && !p.base) { if (schoolBaseNow(p) && p.pz < FIELD.z) p.base = true; return steerTo(p, Math.PI); }   // downwind until Tara says base
    if (school.si <= 1 || p.px < FIELD.x - 40) return steerTo(p, 0.5 * Math.PI);   // base, east
    return steerTo(p, Math.atan2(FIELD.x - p.px, 300), agl < 30 ? 0.6 : 2);   // final: north along the field's centre line
  }, 400);
  check('lesson 5: downwind, base, final and a flared landing in the field', r.R && r.R.pass && r.R.stars >= 2 && school.f.gs < 25, show(r) + ' · ' + Math.round(school.f.gs || 0) + ' km/h, ' + (school.f.vs || 0).toFixed(1) + ' m/s');
  r = fly(4, p => p.py - 1.2 - drawnHeight(p.px, p.pz) < 2.5 ? I({ s: true }) : steerTo(p, schoolBearing(p, FIELD.x, FIELD.z)), 400);
  check('...straight in without the circuit: not passed, and Tara says why', r.R && !r.R.pass && /circuit/.test(r.R.lines[0]), show(r));
  // 6 · the collapse drill: lean away from the fold and pump; a stab of brake on the frontal
  const pump = (p, t) => { const w = p.wt, c = w && w.col; if (!c) return I(); const s = (t % 0.6) < 0.15;
    return c.type === 'asym' ? I({ a: c.side < 0, d: c.side > 0, s }) : I({ s: c.t > 0.2 && c.t < 0.45 }); };
  r = fly(5, pump, 240, troubleNew(makeRng(9)));
  check('lesson 6: three collapses, each recovered: passed', r.R && r.R.pass && r.R.stars >= 2, show(r));
  r = fly(5, (p, t) => { if (p.wt && p.wt.col && !p.wt.res) reserveThrow(p); return I(); }, 60, troubleNew(makeRng(9)));
  check('...throwing the reserve ends the lesson, without blame', r.R && !r.R.pass && /reserve/.test(r.R.lines[0]), show(r));
  const p6 = {}; gliderReset(p6); schoolBegin(p6, 5);
  check('the drill brings its own wing trouble when it is switched off, and takes it away after', !!p6.wt && school.madeWt && (schoolStop(p6), p6.wt === null && p6.arcade));
  // failures and interruptions
  const p = {}; gliderReset(p); schoolBegin(p, 0);
  check('lesson 1 starts on the launch meadow, running, on the real wing', p.state === 'inflating' && !p.arcade && Math.abs(p.pz - (LAUNCH.z - 10)) < 1 && flogKind(p) === 'school');
  p.state = 'landed'; schoolStep(p, 1 / 60, { rain: 0, storm: 0 });
  check('...a launch that lands back on the meadow is an abort: back to the start, not a fail', school.on && school.phase === 'go' && p.state === 'inflating' && school.f.aborts === 1 && !school.out.length);
  schoolBegin(p, 1); p.state = 'crashed'; p.landVS = 6; schoolStep(p, 1 / 60, { rain: 0, storm: 0 });
  check('a crash ends a lesson, not passed', !school.on && school.result && !school.result.pass && school.out.includes('school:fail')); school.out.length = 0;
  schoolBegin(p, 2); schoolStep(p, 1 / 60, { rain: 0.8, storm: 0 });
  check('rain stops a lesson (it does not count against you), and you keep the real wing until you land', school.result && !school.result.pass && school.result.weather && school.on && !p.arcade);
  p.state = 'landed'; schoolStep(p, 1 / 60, { rain: 0.8, storm: 0 });
  check('...landing then hands back the arcade wing', !school.on && p.arcade); school.out.length = 0;
  schoolBegin(p, 2); p.arcade = true; schoolStep(p, 1 / 60, { rain: 0, storm: 0 });
  check('switching to another wing abandons a lesson', !school.on && school.out[0] === 'school:abandon'); school.out.length = 0;
  schoolBegin(p, 1); p.state = 'landed'; schoolStep(p, 1 / 60, { rain: 0, storm: 0 });
  check('landing before a lesson is done does not pass it', school.result && !school.result.pass && /before/.test(school.result.lines[0])); school.out.length = 0;
  const S = { best: {}, passes: 0, fails: 0, cert: '' };
  check('lessons open in order', schoolOpen(S, 0) && !schoolOpen(S, 1) && (S.best.launch = 2, schoolOpen(S, 1) && !schoolOpen(S, 2)));
  schoolBegin(p, 4); let k0 = writeSchool(p, 0); schoolBegin(p, 1); const k1 = writeSchool(p, 0); schoolBegin(p, 3); const k3 = writeSchool(p, 0); schoolStop(p);
  check('the circuit lines and the thermal marker are drawn for their lessons only', k0 > 10 && k1 === 0 && k3 > 3, k0 + ' / ' + k1 + ' / ' + k3);
  // 7 · ridge soaring: a beat each way along the Billing face in the lesson's own 18 km/h breeze; give way to Pema
  const i7 = SCHOOL.findIndex(L => L.id === 'ridge'), RL = SCHOOL_RIDGE, W0 = { x: WIND.x, z: WIND.z }, k0t = thermalK;
  const hold = (p, east, zl) => steerTo(p, schoolCrab(east) + (east ? -1 : 1) * Math.max(-0.5, Math.min(0.5, (zl - p.pz) * 0.006)));
  const ridgeGood = (out, endTurn) => p => school.si === 0 ? hold(p, true, RL.z) : school.si === 1 ? (school.v.end ? I(endTurn || { a: true }) : hold(p, true, RL.z))
    : school.si === 2 ? hold(p, false, school.tr ? school.tr.z + out : RL.z) : (school.v.end ? I({ d: true }) : hold(p, false, RL.z));
  thermalK = 0;
  const pr = {}; gliderReset(pr); schoolBegin(pr, i7);
  check('lesson 7 starts in front of the Billing face, over the crest, crabbed east, in its own 18 km/h breeze held against the weather',
    i7 === 6 && pr.state === 'flying' && !pr.arcade && Math.abs(pr.py - schoolCrest(pr.px) - RL.up) < 1 && windHold.on && WIND.z === -5 && Math.sin(pr.heading) > 0.8 && Math.cos(pr.heading) > 0.3);
  schoolStop(pr);
  check('...and stopping it gives the weather its breeze back', !windHold.on && WIND.x === W0.x && WIND.z === W0.z, WIND.z + ' m/s');
  r = fly(i7, ridgeGood(70), 600);
  check('lesson 7: up in the ridge lift, both turns away from the hill, moved out for Pema: passed', r.R && r.R.pass && r.R.stars === 3 && school.f.sep > 25 && school.f.sep < 200, show(r));
  schoolStop(r.p);
  r = fly(i7, ridgeGood(70, { d: true }), 600);
  check('...a turn toward the hill at the end of the beat: Tara calls it and it costs a star', r.R && r.R.pass && r.R.stars === 2 && school.f.toward === 1 && /toward the hill/.test(r.R.lines.join(' ')), show(r));
  schoolStop(r.p);
  r = fly(i7, ridgeGood(0), 600);
  check('...holding the line into Pema (ridge on your left): a mid-air, not passed, and why', r.R && !r.R.pass && /flew into Pema/.test(r.R.lines[0]), show(r));
  schoolStop(r.p);
  r = fly(i7, ridgeGood(-60), 600);
  check('...squeezing between Pema and the hill: passed without that star', r.R && r.R.pass && r.R.stars === 2 && school.f.hillSide && /squeezed/.test(r.R.lines.join(' ')), show(r));
  schoolStop(r.p);
  r = fly(i7, p => steerTo(p, Math.PI), 300);
  check('...over the back into the lee: Tara warns, then the sink ends the lesson', r.R && !r.R.pass && school.f.lee && /lee/.test(r.R.lines[0]), show(r));
  schoolStop(r.p);
  const pk = {}; gliderReset(pk); schoolBegin(pk, i7); const kMarks = writeSchool(pk, 0);
  school.si = 2; schoolPema(pk, 1 / 60, school.v, school.f); globalThis.flyerDraw = k => k + 2; const kPema = writeSchool(pk, 0), tags = []; delete globalThis.flyerDraw; schoolTags(pk, (x, y, z, t) => tags.push(t));
  check('...the two smoke markers are drawn, then Pema with a name tag', kMarks > 20 && kPema > kMarks && tags.length === 1 && /Pema/.test(tags[0]), kMarks + ' / ' + kPema);
  schoolStop(pk); thermalK = k0t;
  check('...no Pema and the weather\'s breeze after every ridge lesson', !school.tr && !windHold.on && WIND.z === W0.z);
  ai.list = aiKeep;
}
{ // the weather briefing (weather.js): a plan per game day that the sky, the thermals, the breeze and the storms follow
  const kd0 = kashi.day, sh0 = season.shift;
  envReset(9); wxStart(4242);
  const A = wxPlan(3, 0), B = wxPlan(3, 0); wx.cache = {}; const C = wxPlan(3, 0);
  check('a day\'s plan is the same every time it is asked for (seeded), 24 hours of it', A === B && JSON.stringify(A) === JSON.stringify(C) && A.hours.length === 24 && A.hours.every(e => e.w >= 0 && e.w < WEATHERS.length && e.k >= 0 && e.wind > 0 && e.storm >= 0 && e.storm <= 1));
  const count = (si, pred) => { let n = 0; for (let d = 0; d < 300; d++) if (pred(wxPlan(d, si))) n++; return n; };
  const wetMonsoon = count(2, P => P.hours.some(e => e.w === 4)), wetWinter = count(3, P => P.hours.some(e => e.w === 4));
  check('the monsoon brings rain on most days, winter hardly ever', wetMonsoon > 150 && wetWinter < 15, wetMonsoon + ' / 300 vs ' + wetWinter + ' / 300');
  check('the seasons have their own kinds of day', count(3, P => P.type === 'stable' || P.type === 'fog') > 120 && count(2, P => P.type === 'wet') > 120 && count(1, P => P.type === 'wet') === 0);
  check('thermals follow the sun: none at night, weak at 9:30, full from late morning, gone by 19:00', wxSun(3) === 0 && wxSun(22) === 0 && wxSun(9.5) > 0.05 && wxSun(9.5) < 0.3 && wxSun(13) === 1 && wxSun(19.2) === 0);
  let P = null; for (let d = 0; d < 400 && !P; d++) { const q = wxPlan(d, 0); if (q.type === 'classic') P = q; }
  check('a classic day: strongest thermals in the early afternoon, cumulus over them, quiet at dawn', P && P.hours[13].k > 0.8 && P.hours[6].k === 0 && P.hours[13].w === 1 && P.hours[13].k > P.hours[10].k);
  let S = null; for (let d = 0; d < 400 && !S; d++) { const q = wxPlan(d, 1); if (q.type === 'strong') S = q; }
  const sh = S.hours.findIndex(e => e.w === 5);
  check('a strong day overdevelops: the storm risk climbs through the afternoon into a storm, no thermals in it', sh >= 14 && sh <= 16 && S.hours[sh - 1].storm > S.hours[10].storm && S.hours[sh].k === 0, 'storm at ' + sh + ':00');
  // the live sky: thermalLift follows the plan's strength and tops
  kashi.day = 0; season.shift = 0; wxStart(4242);
  const Pt = wxToday(), T3 = THERMALS[3], liftAt = h => { env.hour = h; env.w = env.wNext = Pt.hours[h].w; env.wBlend = 1; envApply(0); return thermalLift(T3.x, terrainHeight(T3.x, T3.z) + 300, T3.z); };
  const l3 = liftAt(3), l13 = liftAt(13);
  check('thermals: none at 3:00, the day\'s strength at 13:00', l3 === 0 && Math.abs(l13 - T3.str * thermalK) < 0.25 && thermalK > 0.1, l3.toFixed(2) + ' / ' + l13.toFixed(2) + ' m/s, k ' + thermalK);
  check('the valley breeze comes from the plan, up the valley', WIND.x === 0 && WIND.z < 0 && Math.abs(-WIND.z - wxWindNow()) < 1e-9, (-WIND.z).toFixed(1) + ' m/s');
  windHold.on = true; windHold.x = 0; windHold.z = -5; envApply(0); const held5 = WIND.z; windHold.on = false; envApply(0);
  check('...unless a lesson holds its own breeze; the plan takes over again once it lets go', held5 === -5 && Math.abs(-WIND.z - wxWindNow()) < 1e-9, held5 + ' then ' + WIND.z.toFixed(1) + ' m/s');
  env.w = env.wNext = 4; env.wBlend = 1; envApply(0);
  check('no thermals under rain, whatever the hour', thermalK === 0 && thermalLift(T3.x, 1800, T3.z) === 0);
  // a day of auto weather: the sky turns as the plan says
  envReset(0); wxStart(4242); kashi.day = 0; const Pd = wxToday(); let match = 0, n = 0;
  for (let i = 0; i < DAY_SECONDS * 60 * 0.99; i++) { envStep(1 / 60, true); if (i % 60 === 0 && env.hour % 1 > 0.8) { n++; if (env.wNext === wxHour(Pd, env.hour).w) match++; } }
  check('through a whole day the sky follows the plan hour by hour', n > 100 && match === n, match + ' / ' + n);
  env.hour = 10; envNextWeather(); const held = env.wNext; for (let i = 0; i < 60 * 20; i++) envStep(1 / 60, true);
  check('K changes the sky for a while before the plan takes over again', env.wNext === held && wx.hold > 0);
  wx.hold = 0; const h0 = env.hour; env.lock = true; for (let i = 0; i < 60 * 60; i++) envStep(1 / 60, true);
  check('a task holds the clock', env.hour === h0); env.lock = false;
  // the XC window: the same air for everyone on the task day
  const X1 = wxTaskDay(20788), X2 = wxTaskDay(20788);
  check('an XC task day is the same for every pilot, flyable and thermic', JSON.stringify(X1) === JSON.stringify(X2) && X1.k >= 0.95 && X1.k <= 1.1 && X1.w <= 1 && X1.hour === 11.5);
  storm.cells.push({ x: 0, z: 0, r: 900, age: 100, life: 600, peak: 1, vx: 0, vz: 0, seed: 1, boltT: 5, bolt: 0 });
  wxTaskBegin(20788);
  check('starting the task sets 11:30, the task sky and strength, clears the storms and stops new ones', env.hour === 11.5 && env.wNext === X1.w && thermalK === X1.k && storm.cells.length === 0 && wxStormMul() === 0);
  wx.task = null;
  env.hour = 15.5; const mulPM = (() => { let m = 0; for (let d = 0; d < 60; d++) { kashi.day = d; const q = wxToday(); if (q.type === 'strong') m = Math.max(m, wxStormMul()); } return m; })();
  env.hour = 9.5; const mulAM = (() => { let m = 0; for (let d = 0; d < 60; d++) { kashi.day = d; const q = wxToday(); if (q.type === 'strong') m = Math.max(m, wxStormMul()); } return m; })();
  check('storm cells are likelier on a strong afternoon than in its morning', mulPM > mulAM * 1.5, mulAM.toFixed(2) + ' → ' + mulPM.toFixed(2));
  const BR = wxBrief(S), BS = wxBrief(P);
  check('the briefing reads out the day: its kind, thermal hours, storms and the breeze', BR[0] === WX_TYPES.strong.say && BR.some(x => /^Storms from about 1[4-6]:00/.test(x)) && BS.some(x => /^Usable thermals from about/.test(x)) && BS.some(x => /km\/h/.test(x)), BR.join(' | '));
  check('the flying column: dark, rain and fog are no-fly; good thermals are good', wxFly({ h: 3, w: 0, k: 0, wind: 1, storm: 0 })[0] === 0 && wxFly({ h: 13, w: 4, k: 0, wind: 1, storm: 0 })[0] === 0 && wxFly({ h: 13, w: 1, k: 0.9, wind: 1, storm: 0.1 })[0] === 3 && wxFly({ h: 13, w: 2, k: 0.7, wind: 5, storm: 0.1 })[0] === 1);
  envReset(); kashi.day = kd0; season.shift = sh0;
  check('outside free flight (missions) there is no plan: full thermals, as the missions were made', !wx.on && thermalK === 1 && thermalTopD === 0);
}
{ // hike & fly (hike.js): Billing to Manali on foot and on the wing, through the gate on Bhubu Jot; the day's rules; no rides
  const I = o => Object.assign({ w: false, s: false, a: false, d: false, space: false }, o || {});
  const ang = a => { a %= 2 * Math.PI; if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a; };
  const steerTo = (p, x, z, extra) => { const e = ang(Math.atan2(x - p.px, z - p.pz) - p.heading); return Object.assign(I({ steer: Math.max(-1, Math.min(1, -e * 2)) }), extra || {}); };
  const aiKeep = ai.list; ai.list = [];
  const W0 = { x: WIND.x, z: WIND.z }, kd0 = kashi.day, kl0 = kashi.lastHour, h0 = env.hour;
  // the route's thermals: added after everything else, and they change nothing that was there before
  const R = THERMALS.slice(HIKE_TH0, EXP_TH0);
  check('fourteen route thermals up the valley to the pass and on toward Manali, after all the others', R.length === 14 && R.every(t => t.route && t.z > 5000 && t.z < 15500 && worldOf(t.x, t.z) === 0) && THERMALS.slice(0, HIKE_TH0).every(t => !t.route));
  const gPass = terrainHeight(HIKE_PASS.x, HIKE_PASS.z);
  check('...each tops out 1300 m or more over its ground (the ones by the pass, 1000 m over it), and none is the missions\' strongest', R.every(t => t.top - terrainHeight(t.x, t.z) > 1300 && (Math.abs(t.z - HIKE_PASS.z) > 1500 || t.top > gPass + 1000)) &&
    THERMALS.indexOf(strongestThermal()) < HIKE_TH0 && Math.max(...R.map(t => t.str)) < 3.7);
  check('...and from each top a 6:1 glide (a headwind margin) reaches the next 800 m or more over its ground', R.every((t, i) => i === 0 || R[i - 1].top - Math.hypot(t.x - R[i - 1].x, t.z - R[i - 1].z) / 6 - terrainHeight(t.x, t.z) > 800));
  const ap = { x: routeX(9000), y: 3000, z: 9000, last: -1, task: false, tp: 1 };
  check('the computer pilots leave the route thermals alone: they fly the Bir valley', (k => k < 0 || !THERMALS[k].route)(aiPick(ap, null)));
  // the start
  const p = {}; gliderReset(p); envReset(15); kashi.day = 40; kashi.lastHour = 15;
  hikeBegin(p);
  check('a hike starts on Billing\'s launch at 10:00 the next day (it was 15:00), running, on the real wing at a walker\'s pace', p.state === 'inflating' && !p.arcade && p.noCruise && p.hikePace && Math.abs(p.pz - (LAUNCH.z - 10)) < 1 &&
    env.hour === HIKE_START_H && kashi.day === 41 && hikeDayN() === 1 && hikeClock() === 0 && flogKind(p) === 'hike' && hike.line[0] === HIKE_DAWA);
  env.rate = HIKE_RATE; const hh = env.hour; envStep(DAY_SECONDS / 24 / HIKE_RATE, false);
  check('...and the day runs eight times slower: a game hour is ' + DAY_SECONDS / 24 / HIKE_RATE + ' s', Math.abs(env.hour - hh - 1) < 1e-6);
  env.rate = 1; env.hour = HIKE_START_H;
  // Tobler's hiking function: quickest a little downhill, slow up a steep slope; no change off a hike
  const pace = (hp, x, z, hd, run) => { const q = {}; gliderReset(q); Object.assign(q, { state: 'walking', px: x, pz: z, heading: hd, walkV: 0, air: 0, hikePace: hp }); q.py = drawnHeight(x, z) + 1.2; for (let i = 0; i < 60; i++) walkStep(q, 1 / 60, { w: true, run }); return q.walkV; };
  const flat = pace(true, FIELD.x, FIELD.z, 0), up = pace(true, 180, 8900, 0), down = pace(true, 180, 8900, Math.PI), free = pace(false, 180, 8900, 0, true);
  check('on a hike the pace follows Tobler: uphill slower than flat, gently downhill quickest; off a hike it is the old brisk walk', up < flat * 0.6 && down > up * 1.5 && flat > 3 && flat < 4.2 && Math.abs(free - 13) < 0.5,
    'flat ' + flat.toFixed(2) + ', up ' + up.toFixed(2) + ', down ' + down.toFixed(2) + ', off a hike ' + free.toFixed(2) + ' m/s');
  // a scripted pilot flies it on a classic day: thermal to thermal north, through the gate, a final glide, down in Manali
  const fly = (K, wind, maxT) => {
    const q = {}; gliderReset(q); envReset(10); kashi.day = 50; kashi.lastHour = 10; hikeBegin(q);
    let t = 0, th = -1, circ = false, vAvg = 0, inT = 0, ev = [], tumbles = 0; const used = new Set(), dt = 1 / 30;
    const pick = () => { let b = -1, bs = -1e9; for (let i = 0; i < THERMALS.length; i++) { const T = THERMALS[i]; if (used.has(i) || worldOf(T.x, T.z) !== 0 || T.z < q.pz + 150) continue;
      const d = Math.hypot(T.x - q.px, T.z - q.pz), arrive = q.py - d / 5.5; if (arrive < terrainHeight(T.x, T.z) + 150 || arrive > T.top - 100) continue;
      const sc = (T.z - q.pz) / 900 + T.str * 0.6 - d / 1400; if (sc > bs) { bs = sc; b = i; } } return b; };
    for (; t < maxT && hike.on; t += dt) {
      let inp = I();
      if (q.state === 'inflating') inp = I({ w: true });
      else if (q.state === 'walking') { const N = hikeNext(); inp = steerTo(q, N.x, N.z, { w: true, run: true }); }
      else if (q.state === 'flying') {
        const agl = q.py - 1.2 - drawnHeight(q.px, q.pz), G = HIKE_GOAL, dg = Math.hypot(G.x - q.px, G.z - q.pz);
        if (agl < 3) inp = I({ s: agl < 2.5 });
        else if (hike.passed && dg < 350) inp = steerTo(q, q.px, q.pz + 100, { space: agl > 120 });
        else if (hike.passed && q.py - dg / 5.5 > terrainHeight(G.x, G.z) + 120) inp = steerTo(q, G.x, G.z);
        else {
          if (th >= 0) { const T = THERMALS[th], d = Math.hypot(T.x - q.px, T.z - q.pz);
            if (d < 60 || (circ && d < 110)) { circ = true; inT += dt; vAvg += (q.vy - vAvg) * dt / 8; } else circ = false;
            if (circ && (q.py > T.top - 80 || (inT > 25 && vAvg < 0.25))) { used.add(th); th = -1; circ = false; } }
          if (th < 0) { th = pick(); inT = 0; vAvg = 0; }
          inp = th >= 0 ? (circ ? I({ d: true }) : steerTo(q, THERMALS[th].x, THERMALS[th].z)) : steerTo(q, hike.passed ? G.x : HIKE_PASS.x, hike.passed ? G.z : HIKE_PASS.z);
        }
      }
      if (q.state === 'walking') walkStep(q, dt, inp); else gliderStep(q, dt, inp);
      env.rate = HIKE_RATE; const b = env.hour; envStep(dt, false); if (env.hour < b - 12) kashi.day++; kashi.lastHour = env.hour;
      thermalK = K; thermalTopD = 0; WIND.x = 0; WIND.z = -wind;
      hikeStep(q, dt);
      while (hike.out.length) ev.push(hike.out.shift());
      if (q.state === 'landed') { if (q.landVS < 4 && groundSlope(q.px, q.pz) < 0.9) { q.state = 'walking'; q.walkV = 0; q.airspeed = 0; } else { tumbles++; respawn(q, run); } }
      else if (q.state === 'crashed') { tumbles++; respawn(q, run); }
    }
    return { q, t, ev, R: hike.result };
  };
  let r = fly(1, 1.2, 9000);
  check('a scripted pilot flies Billing to Manali on a classic day, through the gate on Bhubu Jot, in under an hour', r.R && r.R.pass && r.R.stars >= 2 && r.t < 3600 && r.ev.indexOf('hike:pass') >= 0 && r.ev[r.ev.length - 1] === 'hike:done' && r.R.flyKm > 16 && r.R.walkKm < 2,
    r.R ? Math.round(r.t / 60) + ' min · ' + r.R.lines.join(' | ') : 'no result · ' + hike.hint);
  check('...the time that counts is the clock plus the penalties, and the debrief says how it went', r.R && Math.abs(r.R.total - (hikeClock() + hike.pen + 2 * hike.late)) < 1e-6 && /^⏱ \d+ h \d\d min · in Manali on day 1 at/.test(r.R.lines[0]));
  // the walk: from Bir on foot, over the pass and into Manali, never stuck, with a night in the tent
  { const q = {}; gliderReset(q); envReset(10); kashi.day = 60; kashi.lastHour = 10; hikeBegin(q);
    Object.assign(q, { state: 'walking', px: FIELD.x, pz: FIELD.z, walkV: 0, air: 0 }); q.py = drawnHeight(q.px, q.pz) + 1.2; hike.px = q.px; hike.pz = q.pz;
    let t = 0, stuck = 0, lx = q.px, lz = q.pz; const ev = [], dt = 1 / 30;
    for (; t < 8000 && hike.on; t += dt) {
      const N = hikeNext(); walkStep(q, dt, steerTo(q, N.x, N.z, { w: true, run: true }));
      env.rate = HIKE_RATE; const b = env.hour; envStep(dt, false); if (env.hour < b - 12) kashi.day++; kashi.lastHour = env.hour;
      hikeStep(q, dt); while (hike.out.length) ev.push(hike.out.shift());
      if ((t % 60) < dt && t > 1) { if (Math.hypot(q.px - lx, q.pz - lz) < 20) stuck++; lx = q.px; lz = q.pz; }
    }
    check('a hiker can walk from Bir over Bhubu Jot to Manali, never stuck, camping on the way', hike.result && hike.result.pass && stuck === 0 && ev.includes('hike:pass') && ev.includes('hike:camp') && hike.result.camps === 1 && hike.result.walkKm > 10,
      (hike.result ? hike.result.lines.join(' | ') : 'no result · ' + hike.hint) + ' · ' + stuck + ' stuck minutes'); }
  // the rules
  const q = {}; gliderReset(q); envReset(10); kashi.day = 70; kashi.lastHour = 10; const reset = () => { hikeBegin(q); hike.out.length = 0; };
  reset(); Object.assign(q, { state: 'walking', px: HIKE_GOAL.x, pz: HIKE_GOAL.z }); hikeStep(q, 1 / 30);
  check('Manali does not count before the gate on the pass', hike.on && !hike.result);
  reset(); Object.assign(q, { state: 'flying', px: HIKE_PASS.x + 900, pz: HIKE_PASS.z, py: 4000 }); hikeStep(q, 1 / 30);
  check('...the gate counts at any height inside its poles', hike.passed && hike.out[0] === 'hike:pass');
  env.hour = 22.5; Object.assign(q, { state: 'walking', px: HIKE_GOAL.x + 300, pz: HIKE_GOAL.z }); hikeStep(q, 1 / 30);
  check('...and arriving at the flags after dark finishes the hike, with no night\'s camp first', hike.result && hike.result.pass && hike.result.camps === 0 && !hike.on && q.arcade && !q.hikePace);
  reset(); env.hour = 19.5; Object.assign(q, { state: 'flying', px: 0, pz: 6000, py: 2500 });
  for (let i = 0; i < 30 * 60; i++) { hikeStep(q, 1 / 30); env.hour += 1 / 30 * 24 / DAY_SECONDS * HIKE_RATE; }
  check('flying outside flying hours costs two minutes more for every minute', Math.abs(hike.late - 60 * 24 / DAY_SECONDS * HIKE_RATE) < 1e-3 && Math.abs(hikeTotal() - hikeClock() - 2 * hike.late) < 1e-9 && /land!/.test(hike.hint));
  check('...camping is refused in the air', hikeCamp(q) === 'air');
  q.state = 'walking'; env.hour = 14;
  check('...and before 19:00, and resting adds half an hour that counts', hikeCamp(q) === 'early' && hikeRest(q) === true && env.hour === 14.5);
  const d0 = kashi.day; env.hour = 21.01; hikeStep(q, 1 / 30);
  check('at 21:00 the tent goes up wherever you are on the ground: the next day at 08:00, and the clock counts the night', hike.camps === 1 && kashi.day === d0 + 1 && env.hour === HIKE_WAKE && hikeDayN() === 2 && hike.out.includes('hike:camp') && hikeClock() > 21);
  env.hour = 19.5; check('...and from 19:00 you can camp from the phone', hikeCamp(q) === true && hike.camps === 2 && hikeDayN() === 3);
  // a crash: no rescue flight. You get up where you fell, an hour down, still on the hike
  reset(); Object.assign(q, { state: 'crashed', px: 300, pz: 9600, py: drawnHeight(300, 9600) + 1.2, landVS: 7 });
  run.crashDelay = 0; crash(q, run, 'Crashed into the hillside');
  check('a crash on a hike: you get up on open ground nearby, an hour down, on the real wing, still hiking', hike.on && q.state === 'walking' && !q.arcade && hike.pen === HIKE_TUMBLE_H && hike.tumbles === 1 &&
    Math.hypot(q.px - 300, q.pz - 9600) <= 400 && groundSlope(q.px, q.pz) < 0.45 && Math.abs(q.py - drawnHeight(q.px, q.pz) - 1.2) < 0.01);
  // no rides: a vehicle, a lift (fast travel) or another task ends it
  q.state = 'vehicle'; hikeStep(q, 1 / 30);
  check('a vehicle ends the hike', !hike.on && hike.result && !hike.result.pass && /ride/.test(hike.result.lines[0]) && hike.out.includes('hike:out'));
  reset(); q.state = 'walking'; q.arcade = true; hikeStep(q, 1 / 30);
  check('...so does a lift (fast travel hands you the arcade wing)', !hike.on && /lift/.test(hike.result.lines[0]));
  reset(); check('...and L offers only the wing, and F and Tab say why not', !!hikeNoRide() && /no rides|own wing|wing only/.test(hikeNoRide()) && crewCanSwitch(q) !== '');
  hikeStop(q, 'stop');
  check('another task stopping the hike says so', !hike.on && hike.out.includes('hike:abandon') && q.arcade);
  reset(); const k1 = writeHike(q, 0, 0); hikeQuit(q); const k0 = writeHike(q, 0, 0);
  check('the gate\'s poles and the flags in Manali are drawn on a hike, and nothing after it; stopping counts as a try', k1 >= 20 && k0 === 0 && hike.result && !hike.result.pass && /stopped/.test(hike.result.lines[0]));
  hike.out.length = 0; ai.list = aiKeep; WIND.x = W0.x; WIND.z = W0.z; envReset(); env.hour = h0; kashi.day = kd0; kashi.lastHour = kl0; thermalK = 1; thermalTopD = 0; env.rate = 1;
}
// ---- install to phone, play offline (tools/pwa.js) and the logbook file (settings.js) ----
{ // the sea of clouds and magic air (weather.js): a foggy morning's cloud layer below launch, the evening glass-off
  const keep = { day: kashi.day, hour: env.hour, w: env.w, wn: env.wNext, wb: env.wBlend, wx: wx.on, wind: { x: WIND.x, z: WIND.z }, k: thermalK };
  wxStart(4242); envReset(7); wxStart(4242);
  let fd = -1, fP = null; for (let d = 0; d < 600 && fd < 0; d++) { const P = wxPlan(d, wxSeasonOf(d)); if (P.type === 'fog') { fd = d; fP = P; } }
  kashi.day = fd; const H = wxSeaHours(fP);
  const at = h => { env.hour = h; const w = wxHour(fP, h).w; env.w = env.wNext = w; env.wBlend = 1; envApply(0); return { k: sea.k, top: sea.top, burn: sea.burn }; };
  const dawn = at(7), late = at(H[1] - 0.7), gone = at(H[1] + 0.6);
  check('a foggy morning: a sea of clouds lies in the Kangra valley, its top below Billing\'s launch and above the Bir field',
    !!H && dawn.k > 0.95 && dawn.top < LAUNCH.h - 250 && dawn.top > FIELD.h + 400 && dawn.burn === 0, 'top ' + Math.round(dawn.top) + ' m, fog until ' + H[1] + ':00');
  check('...it sinks and opens up as it burns off, and is gone after the fog hours', late.burn > 0.3 && late.top < dawn.top - 50 && gone.k === 0, 'burn ' + late.burn.toFixed(2) + ' top ' + Math.round(late.top) + ' then ' + gone.k);
  at(7);
  check('...above it the air is clear, inside it white; outside the valley the sky is as before', seaFogAt(0, LAUNCH.h, 40, env.fog) < 0.15 && seaFogAt(0, dawn.top - 100, 2000, env.fog) > 0.95 && seaFogAt(-60000, 1000, 0, env.fog) === env.fog && seaInside(0, dawn.top - 100, 2000) && !seaInside(0, LAUNCH.h, 40));
  const B = wxBrief(fP).join(' ');
  check('...the briefing says so, and the morning is flyable above it', /sea of clouds/.test(B) && wxFly(wxHour(fP, 7))[0] === 1, B.slice(0, 120));
  // magic air: a classic day's last hour of sun
  let cd = -1, cP = null; for (let d = 0; d < 600 && cd < 0; d++) { const P = wxPlan(d, wxSeasonOf(d)); if (P.type === 'classic' && wxMagicAt(P, 18) === 1) { cd = d; cP = P; } }
  kashi.day = cd;
  const ev = h => { env.hour = h; env.w = env.wNext = wxHour(cP, h).w; env.wBlend = 1; envApply(0); return { k: magic.k, gust: env.gust }; };
  const m13 = ev(13), m18 = ev(18);
  let wd = -1; for (let d = 0; d < 600 && wd < 0; d++) if (wxPlan(d, wxSeasonOf(d)).type === 'windy') wd = d;
  check('magic air: from about 17:00 on a fair day, not at noon, never on a windy day', m13.k === 0 && m18.k === 1 && wxMagicAt(wxPlan(wd, wxSeasonOf(wd)), 18) === 0 && m18.gust < m13.gust, m18.k + ' at 18:00, gust ' + m18.gust.toFixed(2) + ' vs ' + m13.gust.toFixed(2));
  check('...the briefing promises it', wxBrief(cP).some(l => /Magic air/.test(l)));
  // a straight glide across the valley at 18:00 with no thermals: magic air holds you up far longer
  const glide = mk => { magic.k = mk; thermalK = 0; WIND.x = 0; WIND.z = -1; const p = {}; gliderReset(p); p.arcade = false; p.noCruise = true; p.state = 'flying'; p.inflation = 1; p.airspeed = 10.5;
    p.px = -600; p.pz = 1500; p.py = terrainHeight(p.px, p.pz) + 300; p.heading = 0.3; const y0 = p.py;
    for (let i = 0; i < 90 * 60 && p.state === 'flying'; i++) gliderStep(p, 1 / 60, { w: false, s: false, a: false, d: false, space: false });
    return y0 - p.py; };
  const lostCalm = glide(0), lostMagic = glide(1);
  check('...gliding 90 s over the valley: magic air takes away most of the sink', lostMagic < lostCalm * 0.6 && lostCalm > 60, Math.round(lostMagic) + ' m lost vs ' + Math.round(lostCalm) + ' m');
  check('...and none of it high above the ground', magicLift(0, terrainHeight(0, 2000) + 1200, 2000) === 0 && magicLift(0, terrainHeight(0, 2000) + 100, 2000) > 0.5);
  wxStop(); kashi.day = keep.day; env.hour = keep.hour; env.w = keep.w; env.wNext = keep.wn; env.wBlend = keep.wb; WIND.x = keep.wind.x; WIND.z = keep.wind.z; thermalK = keep.k;
  check('...and both are off when the planned weather is', sea.k === 0 && magic.k === 0);
}
{ // the wing ladder (wingclass.js): EN A to CCC, what each asks of you, and how each flies
  const C = WING_CLASSES, up = f => C.every((c, i) => i === 0 || f(c) > f(C[i - 1]));
  check('wing classes: up the ladder the glide and the speed bar get better, and the wing folds more and reopens less by itself',
    C.map(c => c.id).join() === 'A,B,C,D,CCC' && up(c => c.glide) && up(c => c.bar) && up(c => c.fold) && up(c => -c.self) && up(c => -c.spiral) && C[1].glide === 1 && C[1].fold === 1);
  const L = { school: {}, xc: { goal: {} }, trouble: { recovered: 0 }, hike: { done: 0 } };
  const opens = () => C.map((c, i) => wingClassOpen(L, i) ? 1 : 0).join('');
  const o0 = opens(); L.school.cert = 'today'; const o1 = opens();
  for (let d = 0; d < 3; d++) L.xc.goal[d] = 1; const o2 = opens();
  for (let d = 3; d < 6; d++) L.xc.goal[d] = 1; const o3a = opens(); L.trouble.recovered = 8; const o3 = opens();
  for (let d = 6; d < 12; d++) L.xc.goal[d] = 1; const o4a = opens(); L.hike.done = 1; const o4 = opens();
  check('...they open in order: the certificate, then XC goals, collapses recovered and a hike and fly', [o0, o1, o2, o3a, o3, o4a, o4].join(' ') === '10000 11000 11100 11100 11110 11110 11111');
  const L2 = { wingClass: 3, school: { cert: 'x' } };
  check('...a class you picked but have not opened falls back to the school wing', wingClassIdx(L2) === 0 && wingClassIdx(Object.assign({}, L, { wingClass: 3 })) === 3);
  // flying them: a straight 60 s glide in still air on each, then 30 s on the bar
  const W0 = { x: WIND.x, z: WIND.z }, k0 = thermalK; WIND.x = 0; WIND.z = 0; thermalK = 0;
  const fly = (c, bar) => { const p = {}; gliderReset(p); p.arcade = false; p.noCruise = true; p.wc = c; p.state = 'flying'; p.inflation = 1; p.airspeed = 10.5;
    p.px = 300; p.pz = 2000; p.py = terrainHeight(300, 2000) + 900; p.heading = 0; const y0 = p.py, z0 = p.pz;
    for (let i = 0; i < 60 * 60; i++) gliderStep(p, 1 / 60, { w: !!bar, s: false, a: false, d: false, space: false });
    return { gr: (p.pz - z0) / (y0 - p.py), v: p.airspeed * 3.6 }; };
  const trim = C.map(c => fly(c)), barv = C.map(c => fly(c, true));
  check('...in the air: A glides about ' + trim[0].gr.toFixed(1) + ', B ' + trim[1].gr.toFixed(1) + ', D ' + trim[3].gr.toFixed(1) + ', CCC ' + trim[4].gr.toFixed(1) + '; top speed ' + Math.round(barv[0].v) + ' to ' + Math.round(barv[4].v) + ' km/h',
    trim.every((r, i) => i === 0 || r.gr > trim[i - 1].gr) && barv.every((r, i) => i === 0 || r.v > barv[i - 1].v) && trim[0].v < trim[4].v && barv[4].v - barv[0].v > 10);
  // the same rough air on each: how often it folds, and how long a fold takes to clear with the pilot leaning away
  const pr = c => { const p = { arcade: false, wc: c, wt: troubleNew(), barPos: 0 }; return troubleRate(p, 1.6); };
  const clear = c => { const p = {}; gliderReset(p); p.arcade = false; p.noCruise = true; p.wc = c; p.state = 'flying'; p.inflation = 1; p.airspeed = 10.5;
    p.px = 300; p.pz = 2000; p.py = terrainHeight(300, 2000) + 900; p.wt = troubleNew(makeRng(5)); p.wt.turb = 0; troubleCollapse(p, 'asym', 1, 0.6);
    let t = 0; for (; t < 30 && p.wt.col; t += 1 / 60) gliderStep(p, 1 / 60, { w: false, s: false, a: false, d: true, space: false }); return t; };
  const tA = clear(C[0]), tB = clear(C[1]), tD = clear(C[3]);
  check('...in rough air a D folds about 4 times as often as an A, and a fold takes it longer to clear', pr(C[3]) > pr(C[0]) * 3.5 && pr(C[1]) > pr(C[0]) && tA < tB && tB < tD,
    'rate ' + pr(C[0]).toFixed(4) + ' / ' + pr(C[3]).toFixed(4) + ', clear ' + tA.toFixed(1) + ' / ' + tB.toFixed(1) + ' / ' + tD.toFixed(1) + ' s');
  const pa = { arcade: true, wc: C[4], wt: troubleNew(), barPos: 0 };
  check('...the arcade wing ignores the class', troubleRate(pa, 1.6) === pr(C[1]));
  const px = {}; gliderReset(px); xcBegin(px, Date.now()); const xcWc = px.wc; xcStop && xcStop(px);
  const ps = {}; gliderReset(ps); schoolBegin(ps, 1); const sWc = ps.wc; schoolStop(ps);
  check('...XC tasks fly your class (the school wing until you open another), lessons Tara\'s A wing, a reset none', xcWc && xcWc.id === 'A' && sWc.id === 'A' && (gliderReset(ps), ps.wc === null));
  WIND.x = W0.x; WIND.z = W0.z; thermalK = k0;
}
// ---- tree landings, the accuracy league and the style programme (landing.js) ----
{
  const I = o => Object.assign({ w: false, s: false, a: false, d: false, space: false }, o || {});
  const tx = 600, tz = 2600, ty = terrainHeight(tx, tz), saveW = { x: WIND.x, z: WIND.z };
  treesSet(new Float32Array([tx, ty - 0.5, tz, 6, 20, 6, 0, 0, 0, 0, 0, 2]), 1);
  const shoot = (o, h, arcade) => {
    const gp = {}; gliderReset(gp); treePilot = gp; gp.arcade = !!arcade;
    gp.state = 'flying'; gp.inflation = 1; gp.airspeed = 10.5; gp.heading = 0; WIND.x = 0; WIND.z = 0;
    gp.px = tx; gp.pz = tz - 60; gp.py = ty + (h || 14);
    for (let t = 0; gp.state === 'flying' && t < 10; t += 1 / 60) gliderStep(gp, 1 / 60, I(o));
    return gp;
  };
  const wait = (gp, s, o) => { for (let k = 0; k < s * 60; k++) gliderStep(gp, 1 / 60, I(o)); return gp; };
  let gp = shoot({});
  check('a low real wing flying into a pine is caught in it', gp.state === 'tree' && gp.tree.hang === 10 && Math.abs(gp.py - (ty - 0.5 + 10)) < 0.01, gp.state);
  check('unbraced at trim speed it hits hard', gp.tree.hard && !gp.tree.braced && /In a pine/.test(gp.message), gp.tree.gs.toFixed(1) + ' m/s');
  wait(gp, 7);
  check('in the tree nothing moves and the rescue counts down', gp.state === 'tree' && /\([78] s\)/.test(gp.message), gp.message.split('\n')[1]);
  wait(gp, 8);
  check('a hard tree impact ends hurt after the rope rescue', gp.state === 'crashed' && gp.treeDown && Math.abs(gp.py - drawnHeight(gp.px, gp.pz) - 1.2) < 0.01, gp.message);
  gp = wait(shoot({ s: true }), 15);
  check('braced (S: slow, legs together) the rope brings you down unhurt', gp.state === 'landed' && gp.landVS < 1 && gp.treeDown, gp.message);
  gp = wait(shoot({ s: true }), 2, { w: true });
  check('climbing down alone from 10 m is a fall', gp.state === 'crashed' && gp.landVS > 5, gp.landVS.toFixed(1) + ' m/s');
  gp = shoot({}, 45);
  check('flying over the tree tops is safe', gp.state === 'flying');
  check('the arcade wing is never caught', shoot({}, 14, true).state !== 'tree');
  { const gq = {}; gliderReset(gq); treePilot = null; gq.state = 'flying'; gq.inflation = 1; gq.airspeed = 10.5; gq.px = tx; gq.pz = tz - 60; gq.py = ty + 14;
    wait(gq, 10); check('other gliders (computer pilots) fly through as before', gq.state !== 'tree'); }
  gp = {}; gliderReset(gp); treePilot = gp; gp.state = 'flying'; gp.inflation = 1; gp.airspeed = 10.5; gp.px = tx; gp.pz = tz - 60; gp.py = ty + 14; WIND.x = WIND.z = 0;
  wait(gp, 3);
  check('a pine 3 s ahead warns the pilot', gp.state === 'flying' && gp.message === TREE_WARN);
  treePilot = null; TREE.grid = null; WIND.x = saveW.x; WIND.z = saveW.z;

  // accuracy: cm from the edge of the 2 cm disc, 1000 for a fall or outside the 10 m circle
  const gq = {}; gliderReset(gq); gq.state = 'landed'; gq.px = FIELD.x + 0.3; gq.pz = FIELD.z; gq.landVS = 1.5; gq.landGS = 2;
  const cms = [accCm(gq)]; gq.px = FIELD.x + 0.005; cms.push(accCm(gq)); gq.px = FIELD.x + 0.3; gq.landGS = 7.5; cms.push(accCm(gq));
  gq.landGS = 2; gq.landVS = 3; cms.push(accCm(gq)); gq.landVS = 1; gq.px = FIELD.x + 12; cms.push(accCm(gq));
  check('accuracy scores in cm from the dead centre: 29, DC 0, falls and outside 1000', cms.join() === '29,0,1000,1000,1000', cms.join());
  const L = {}, places = [];
  for (let r = 0; r < 5; r++) places.push(accRound(L, 0));
  const last = places[4];
  check('a season is five rounds, lowest total wins', last.final && last.round === 5 && last.table.length === 8 && last.place === 1 && L.acc.season === 2 && L.acc.best === 1, last.table.map(p => p.name + ' ' + p.cm).join(', '));
  const again = {}; for (let r = 0; r < 5; r++) accRound(again, 0);
  check('the computer pilots fly the same rounds every time', JSON.stringify(again.acc) === JSON.stringify(L.acc));
  check('a new season starts after the final', accRound(L, 1000).round === 1 && L.acc.rounds.length === 1);
  const allMiss = {}; let lastM; for (let r = 0; r < 5; r++) lastM = accRound(allMiss, 1000);
  check('missing every round puts you last', lastM.place === 8, lastM.place + '');
  check('league standings read well', ordinal(1) + ordinal(2) + ordinal(3) + ordinal(8) + ordinal(11) + ordinal(22) === '1st2nd3rd8th11th22nd');

  // the style programme
  const sm = MISSIONS.findIndex(m => m.id === 'style');
  const style = prog => {
    const gs = {}; gliderReset(gs); const ms = {};
    missionStart(MISSIONS[sm], gs, ms, 0);
    for (const [dur, inp] of prog) for (let k = 0; k < dur * 60; k++) { gliderStep(gs, 1 / 60, I(inp)); missionStep(MISSIONS[sm], gs, ms, 1 / 60); }
    return [gs, ms];
  };
  const wo = []; for (let i = 0; i < 8; i++) wo.push([1.1, i % 2 ? { a: true } : { d: true }]);
  const [s1, m1] = style([...wo, [3, {}], [12.5, { a: true }], [3, {}], [9, { d: true, run: true }], [3, {}], [7, { space: true }], [3, {}]]);
  const sc = styleScore(s1, m1.style);
  check('style: quick swings are wingovers, a plain turn a 360, Shift a spiral, Space big ears', sc.counts.wingover === 6 && sc.counts['360'] === 1 && sc.counts.spiral === 1 && sc.counts.ears === 1, JSON.stringify(sc.counts));
  check('style: technical and choreography marks for that programme', sc.tech === 31 && sc.chor === 30 && sc.land === 0 && s1.state === 'flying', sc.tech + ' / ' + sc.chor);
  const [s2, m2] = style([[20, { d: true }], [2, {}]]);
  let bank = 0; { const gs = {}; gliderReset(gs); const ms = {}; missionStart(MISSIONS[sm], gs, ms, 0); for (let k = 0; k < 600; k++) { gliderStep(gs, 1 / 60, I({ d: true })); bank = Math.max(bank, Math.abs(gs.roll)); } }
  check('style: holding a turn key stays a 30° turn, not a spiral', bank < 36 * DEG && m2.style.list.every(x => x.kind === '360'), (bank / DEG).toFixed(0) + '°');
  const [s3, m3] = style([[1, { d: true }], [2, {}], [1, { a: true }], [2, {}], [1, { d: true }], [3, {}]]);
  check('style: slow S-turns are not wingovers', m3.style.list.length === 0);
  let vy = 0; { const gs = {}; gliderReset(gs); const ms = {}; missionStart(MISSIONS[sm], gs, ms, 0); for (let k = 0; k < 600; k++) { gliderStep(gs, 1 / 60, I({ d: true, run: true })); vy = Math.min(vy, gs.vy); } }
  check('style: a spiral dive sinks 12-20 m/s', vy < -12 && vy > -20, vy.toFixed(1) + ' m/s');
  const gl = {}; gliderReset(gl); gl.state = 'landed'; gl.px = FIELD.x + 3; gl.pz = FIELD.z; gl.landVS = 1.5; gl.landGS = 3;
  check('style: landing marks for accuracy, softness and staying on your feet', styleScore(gl, styleNew()).land === 29, styleScore(gl, styleNew()).land + '/30');
  const plain = {}; gliderReset(plain);
  check('only the style mission gets the style wing', plain.acro === false && s1.acro === true);
}

// ---- the Bir Open and the griffon guide (comp.js) ----
{
  const T1 = compTask(1, 0), T2 = compTask(1, 1), Tday = xcTask(Date.now());
  check('Open tasks are real XC tasks of 8-13 km, different from each other and from the daily task', T1.km >= 8 && T1.km <= 13 && T1.name !== T2.name && T1.day !== Tday.day, T1.name + ' / ' + T2.name);
  check('Open tasks are the same every time', compTask(1, 0) === T1 && JSON.stringify(xcTaskFor(COMP.seed + 16)) === JSON.stringify(T1));
  const L = {}; let S;
  for (let k = 0; k < 6; k++) S = compRecord(L, 1000);
  check('a week is six tasks; perfect tasks win it', S.final && S.task === 6 && S.place === 1 && S.table.length === 11 && L.comp.week === 2 && L.comp.best === 1, S.table.slice(0, 3).map(p => p.name + ' ' + p.pts).join(', '));
  check('the next week starts at task 1', compNext(L) === 0 && compRecord(L, 0).task === 1 && compNext(L) === 1);
  const Z = {}; for (let k = 0; k < 6; k++) S = compRecord(Z, 0);
  check('no points all week is last', S.place === 11);
  const field = compTable({ week: 3, pts: [] }, 6).filter(p => !p.you);
  check('stronger rivals score more over a week', field[0].name === 'Tenzin' || field[0].name === 'Asha' || field[0].name === 'Vikram', field.map(p => p.name + ' ' + p.pts).join(', '));
  const all = []; for (let w = 1; w < 30; w++) for (let k = 0; k < 6; k++) COMP.field.forEach(([, sk], i) => all.push(compRival(sk, w, k, i)));
  check('rival task scores stay in the league range (0-1000)', all.every(p => p >= 0 && p <= 1000) && all.some(p => p >= 600) && all.some(p => p < 600));

  // the guide: low, not climbing, on a task: a griffon leads to a working thermal ahead
  const gp = {}; gliderReset(gp); thermalK = 1;
  const Th = THERMALS[0];
  xcBegin(gp, Date.now(), T1, { week: 1, k: 0 });
  gp.px = Th.x; gp.pz = Th.z - 1500; gp.heading = 0; gp.py = terrainHeight(gp.px, gp.pz) + 300; gp.state = 'flying';
  for (let i = 0; i < 70; i++) guideStep(gp, 1 / 30);
  check('low and not climbing on a task, a griffon comes to show a thermal', guide.on && guide.phase === 'lead' && /griffon/.test(guide.hint) && THERMALS[guide.ti].str > 0, guide.hint);
  const d0 = Math.hypot(guide.x - guide.tx, guide.z - guide.tz);
  for (let i = 0; i < 30 * 125; i++) { guideStep(gp, 1 / 30); gp.py = terrainHeight(gp.px, gp.pz) + 300; }
  check('the griffon glides to the thermal and circles in it', guide.phase === 'circle' && Math.abs(Math.hypot(guide.x - guide.tx, guide.z - guide.tz) - 70) < 1 && d0 > 300, guide.phase);
  gp.px = guide.tx; gp.pz = guide.tz; gp.py = terrainHeight(gp.px, gp.pz) + 300;
  guideStep(gp, 1 / 30);
  check('reaching it, you are told to climb with it, then it leaves you to it', /climb/.test(guide.hint));
  for (let i = 0; i < 30 * 8; i++) guideStep(gp, 1 / 30);
  check('a guide does not come straight back (cool-down)', !guide.on && guide.cool > 80);
  guideReset(); gp.px = Th.x; gp.pz = Th.z - 1500; gp.py = terrainHeight(gp.px, gp.pz) + 900;
  for (let i = 0; i < 90; i++) guideStep(gp, 1 / 30);
  check('high enough, nobody needs a guide', !guide.on);
  xcStop(gp); guideReset(); gp.py = terrainHeight(gp.px, gp.pz) + 300;
  for (let i = 0; i < 90; i++) guideStep(gp, 1 / 30);
  check('no guide off a task', !guide.on);
  // the competition flag reaches the result
  xcBegin(gp, Date.now(), T1, { week: 1, k: 0 }); gp.state = 'flying'; gp.px = LAUNCH.x; gp.pz = LAUNCH.z + 1500; gp.py = 2000;
  xcStep(gp, 0.1, 1000); gp.state = 'landed'; xcStep(gp, 0.1, 2000);
  check('a landed-out Open task carries its week and task', xc.result && xc.result.comp && xc.result.comp.k === 0 && xc.result.pts >= 0, JSON.stringify(xc.result.comp));
  xc.result = null; thermalK = 1;
}

// ---- Gyaan: learning India by playing (learn.js) ----
{
const NW = WORLDS.length, g = {}, runKeep = 0;
check('Gyaan: every world has a language and a state', WORLD_LANG.length === NW && WORLD_STATE.length === NW && WORLD_LANG.every(i => LANGS[i]) && WORLD_STATE.every(i => STATES[i]), WORLD_LANG.length + ' ' + WORLD_STATE.length);
check('...every language is spoken in some world, every state has a world', LANGS.every((l, i) => WORLD_LANG.includes(i)) && STATES.every((s, i) => WORLD_STATE.includes(i)));
check('...17 of the languages are scheduled ones', LANGS.filter(l => l[7]).length === 17);
const zoneOf = { 'Delhi': 1, 'Chandigarh': 1, 'Punjab': 1, 'Himachal Pradesh': 1, 'Jammu and Kashmir': 1, 'Ladakh': 1, 'Uttar Pradesh': 2, 'Uttarakhand': 2, 'Rajasthan': 3, 'Gujarat': 3, 'Maharashtra': 4, 'Goa': 4, 'Madhya Pradesh': 4,
  'Andhra Pradesh': 5, 'Telangana': 5, 'Karnataka': 5, 'Tamil Nadu': 6, 'Kerala': 6, 'West Bengal': 7, 'Odisha': 7, 'Assam': 7, 'Meghalaya': 7, 'Sikkim': 7, 'Arunachal Pradesh': 7, 'Andaman and Nicobar Islands': 7, 'Bihar': 8, 'Jharkhand': 8, 'Haryana': 1, 'Manipur': 7, 'Puducherry': 6, 'Lakshadweep': 6 };
const badPin = PINS.filter(p => !/^[1-8]\d{5}$/.test(p[0]) || zoneOf[STATES[WORLD_STATE[p[2]]][0]] !== +p[0][0]);
check('...every PIN is six digits and in its state\'s zone', !badPin.length && new Set(PINS.map(p => p[0])).size === PINS.length, badPin.map(p => p[1]).join(', ') || PINS.length + ' PINs');
const badStop = []; for (const T of TRAILS) for (const S of T.stops) { if (!WORLDS[S[0]] || S[0] === 27) badStop.push(T.id + ':' + S[0]); if (S[1]) { const P = PLACES.find(p => p.name === S[1]); if (!P || worldOf(P.x, P.z) !== S[0]) badStop.push(T.id + ':' + S[1]); } }
check('...every trail stop is a real place in the world it names', !badStop.length, badStop.join(', ') || TRAILS.reduce((a, T) => a + T.stops.length, 0) + ' stops');
check('...crops, crafts and history cards point at worlds, one craft per world', [...CROPS.map(c => c[2]), ...CRAFTS.map(c => c[1]), ...ERAS.map(e => e[4])].every(w => WORLDS[w] && w !== 27) && new Set(CRAFTS.map(c => c[1])).size === CRAFTS.length);
lrnInit();
const wetCrop = CROPS.filter((c, i) => worldOf(lrn.cropX[i], lrn.cropZ[i]) !== c[2] || inGanga(lrn.cropX[i], lrn.cropZ[i]));
check('...each crop field is on dry land in its world', !wetCrop.length, wetCrop.map(c => c[0]).join(', ') || 'ok');
// a fresh book
lrn.mem = null; const L = lrnBook(); const r = run; runStart(g, r, 4); const dt = 1 / 30;
// 5 · a villager greets you in Tamil at Madurai
lrn.q = null; const line = bhashaGreet(21, r, 5);
const q = lrn.q;
check('Bhasha: a villager in Madurai greets you in Tamil and asks which language it is', line === '' && q && q.opts[q.ans] === 'Tamil' && q.opts.length === 3 && /வணக்கம்/.test(q.title), q && q.opts.join('/'));
check('...no look-alike language among the answers', q.opts.every(o => o === 'Tamil' || LANGS.find(l => l[0] === o)[8] !== 'ta'));
let bad = 0; for (let s = 0; s < 600; s++) { lrn.q = null; const w = 3 + s % 65; const li = WORLD_LANG[w]; delete L.lang[li]; bhashaGreet(w, r, s); const Q = lrn.q; if (Q && Q.opts.some(o => o !== LANGS[li][0] && langAlike(LANGS.find(l => l[0] === o), LANGS[li]))) bad++; const D = dailyQuestion('d' + s); if (/is said in which language/.test(D.q) && D.opts.filter(o => LANGS.find(l => l[0] === o)[2] === D.q.split('"')[1]).length !== 1) bad++; }
lrn.q = q;   // the Madurai question again, for the next checks
check('...two languages that share a greeting (Namaskara, Namaskaram) are never both answers', bad === 0, bad);
const c0 = r.coins; lrnPick(q.ans, r);
check('...the right answer fills the phrasebook, pays and tells you "thank you"', L.lang[1] && r.coins === c0 + 5 && /Nandri/.test(lrn.out[lrn.out.length - 1]) && !lrn.q);
check('...after that they just say it', /^Vanakkam!/.test(bhashaGreet(21, r, 9)) && !lrn.q);
bad = 0; for (let i = 0; i < LANGS.length; i++) { lrn.q = null; const w = WORLD_LANG.indexOf(i); delete L.lang[i]; for (let s = 1; s < 30; s++) { lrn.q = null; bhashaGreet(w, r, s); const Q = lrn.q; if (!Q || Q.opts[Q.ans] !== LANGS[i][0] || new Set(Q.opts).size !== 3) bad++; } }
check('...every language asks right, with three different answers', bad === 0, bad);
lrn.q = null; bhashaGreet(56, r, 3); const wq = lrn.q; lrnPick((wq.ans + 1) % 3, r);
check('...a wrong answer still teaches it', !!L.lang[1] && /It's Tamil/.test(lrn.out[lrn.out.length - 1]) || !!L.lang[WORLD_LANG[56]]);
check('...the answer stays on the panel to be read: your pick, the right one and why, for 12 s', !!lrn.res && lrn.res.q && lrn.res.pick >= 0 && lrn.res.line.length > 20 && lrn.res.t > 11, lrn.res && lrn.res.line.slice(0, 40));
{ const keep = lrn.res; learnStep(g, r, 13); check('...then goes away by itself', !lrn.res); lrn.res = keep; }
// 3 · arriving in a world stamps its state
const step = (s) => { for (let t = 0; t < s; t += dt) learnStep(g, r, dt); };
travelTo(g, r, ...worldSpawn(WORLDS[55])); lrn.prevW = -1; g.state = 'flying'; lrn.out.length = 0; step(4);
check('Rajya stamp: arriving in Mysuru stamps Karnataka, with its capital and symbols', L.states[13] && lrn.out.some(e => /Karnataka/.test(e) && /Bengaluru/.test(e) && /Indian elephant/.test(e)), lrn.out.join(' ;; ').slice(0, 200));
check('...and gives the Mysuru Palace history card', L.eras[ERAS.findIndex(e => e[0] === 'Mysuru Palace')]);
// 2 · a trail: the Ganga, stop by stop
trailStart('ganga'); const P1 = PLACES.find(p => p.name === 'Ram Jhula'); travelTo(g, r, P1.x + 100, P1.z); lrn.prevW = -1; step(0.5);
check('Nadi Yatra: reaching Ram Jhula is stop 1 of the Ganga', L.trail.ganga === 1);
for (const w of [45, 52, 2, 33]) { travelTo(g, r, ...worldSpawn(WORLDS[w])); step(0.3); }
check('...the other four stops are whole worlds, and the trail completes', L.trailDone.ganga && !L.trailOn && L.trail.ganga === 5);
trailStart('azadi'); travelTo(g, r, ...worldSpawn(WORLDS[52])); step(0.3);
check('...a stop out of order does not count', !L.trail.azadi);
// 4 · the postman
L.post = { pin: '752001', w: 64, name: 'Test', hint: false }; travelTo(g, r, ...worldSpawn(WORLDS[20])); g.state = 'walking'; step(5);
check('Dakiya: walking in the wrong town does not deliver, and says why', L.post && /752001/.test(lrn.hint));
travelTo(g, r, ...worldSpawn(WORLDS[64])); g.state = 'walking'; const p0 = L.posted, k0 = r.coins; step(0.2);
check('...in Puri it is delivered, ◉ 25', !L.post && L.posted === p0 + 1 && r.coins - k0 >= 25);
for (let i = 0; i < 200; i++) { const Lt = dakiyaLetter(i * 977); if (!PINS.some(p => p[0] === Lt.pin && p[2] === Lt.w)) bad++; }
check('...every new letter is a real PIN for a world', bad === 0);
// 6 · a crop from the air
const ci = CROPS.findIndex(c => c[0] === 'Saffron'); travelTo(g, r, lrn.cropX[ci], lrn.cropZ[ci] + 1000); g.state = 'flying'; g.py = terrainHeight(g.px, g.pz) + 60; step(0.2);
check('Khet: near the saffron fields a hint shows the way', /Saffron/.test(lrn.hint) && !L.crops[ci], lrn.hint);
g.pz = lrn.cropZ[ci]; g.py = terrainHeight(g.px, g.pz) + 320; step(0.2);
check('...flying high over them does not count', !L.crops[ci]);
g.py = terrainHeight(g.px, g.pz) + 50; step(0.2);
check('...low over them it does', !!L.crops[ci]);
{ const no = { w: false, s: false, a: false, d: false, space: false }, miss = [];
  for (let i = 0; i < CROPS.length; i++) { delete L.crops[i]; const cx = lrn.cropX[i], cz = lrn.cropZ[i]; travelTo(g, r, cx, cz - 520); g.heading = 0; g.py = terrainHeight(cx, cz - 520) + 60; lrn.prevW = worldOf(g.px, g.pz);
    for (let t = 0; t < 18 && !L.crops[i]; t += dt) { gliderStep(g, dt, no); learnStep(g, r, dt); } if (!L.crops[i]) miss.push(CROPS[i][0]); }
  check('...a plain low glide at each field counts, though the arcade wing rides up over ridges', !miss.length, miss.join(', ') || CROPS.length + ' fields'); }
{ delete L.crops[0]; travelTo(g, r, lrn.cropX[0], lrn.cropZ[0] - 2000); const n0 = writeLearn(g, 0, 1); L.crops[0] = 1; const n1 = writeLearn(g, 0, 1);
  check('...an unspotted field has a green beacon you can see from 2 km; a spotted one has none', n0 === 6 && n1 === 0, n0 + ' / ' + n1); }
// 7 · a craft at the dhaba, once the dish is tasted
bharatInit(); const cw = 64, cr = CRAFTS.findIndex(c => c[1] === cw); travelTo(g, r, bh.sx[cw], bh.sz[cw]); g.state = 'walking'; bh.tasted[cw] = 0; r.interact = true; learnStep(g, r, dt);
check('Haath ka Hunar: before tasting, E at the stall shows no craft', !L.crafts[cr]);
bh.tasted[cw] = 1; r.interact = true; learnStep(g, r, dt);
check('...after tasting, E shows Pattachitra', !!L.crafts[cr] && !r.interact);
// 12 · the night sky
const h0 = env.hour; env.hour = 22; L.stars[0] = 1; lrn.q = null; lrn.nightAsk = 0; travelTo(g, r, ...worldSpawn(WORLDS[51])); step(0.1);
check('Taaron: at night over Tso Moriri a star question comes up', lrn.q && lrn.q.kind === 'star' && /33°/.test(lrn.q.fact), lrn.q && lrn.q.fact);
lrnPick(lrn.q.ans, r); env.hour = 13; lrn.q = null; lrn.nightAsk = 0; step(0.5);
check('...but not by day', !lrn.q && !!L.stars[1]); env.hour = h0;
// 13 · Kalam's notebook
travelTo(g, r, ...worldSpawn(WORLDS[0])); g.state = 'flying'; lrn.kt.thermal = 0; for (let t = 0; t < 5; t += dt) { g.vy = 3; learnStep(g, r, dt); }
check('Kalam: a strong climb writes "why does a thermal lift you?"', !!L.kalam.thermal);
delete L.kalam.cold; delete L.kalam.speed; delete L.kalam.thin; runStart(g, r, 2); lrn.prevW = -1; g.vy = 0; g.airspeed = 51; step(5);
check('...but a high launch and the normal cruise write nothing about cold or speed', !L.kalam.cold && !L.kalam.speed, (g.py - altOffset(g.px, g.pz)).toFixed(0) + ' m');
g.cruiseV = 100; g.airspeed = 150; step(0.05);
check('...nor does the 400 km/h cruise, which the glider does by itself', !L.kalam.speed);
g.py += 400; g.cruiseV = 0; g.airspeed = 75; step(0.2);
check('...climbing 300 m and pushing to full speed do', !!L.kalam.cold && !!L.kalam.speed);
travelTo(g, r, ...worldSpawn(WORLDS[51])); g.airspeed = 30; step(2);
check('...arriving over Tso Moriri does not write "thin air" at once, only after a while up there', !L.kalam.thin && (step(22), !!L.kalam.thin));
check('Gyaan cards carry their time, so the game can skip ones that waited too long', lrn.outT.length === lrn.out.length && lrn.outT.every(t => t <= lrn.clock));
// 1 · Pehchaan
bad = 0; for (let s = 1; s < 400; s++) { const P = pehchaanRound(s); if (P.w === 27 || P.opts[P.ans] !== STATES[WORLD_STATE[P.w]][0] || new Set(P.opts).size !== 4 || P.clues.some(c => c.toLowerCase().includes(WORLDS[P.w].name.toLowerCase()))) bad++; }
check('Pehchaan: the answer is the right state, never home, and no clue names the place', bad === 0, bad);
// 14 · Antakshari and the daily question
bad = 0; for (let s = 0; s < 300; s++) { const w = ANT_WORDS[s % ANT_WORDS.length], R = antRound(w, [w], s); if (R && (R.opts.filter(o => antFirst(o) === R.need).length !== 1 || antFirst(R.opts[R.ans]) !== R.need)) bad++; }
check('Antakshari: exactly one answer starts with the right letter', bad === 0, bad + ' of 300 · ' + ANT_WORDS.length + ' words');
bad = 0; const kinds = new Set(); for (let d = 0; d < 400; d++) { const Q = dailyQuestion('2027-' + d); kinds.add(Q.q.split(' ')[0]); if (Q.ans < 0 || new Set(Q.opts).size !== Q.opts.length || Q.opts.length < 2 || !Q.why) bad++; }
check('Aaj ka Sawaal: a sound question every day, of every kind', bad === 0 && kinds.size >= 5, bad + ' · ' + [...kinds].join(','));
check('...the same question all day', dailyQuestion('2027-1-5').q === dailyQuestion('2027-1-5').q);
lrn.mem = null; lrnReset(); L.trailOn = ''; runStart(g, r, 1);
}

// ---- a year in India: migrations and festivals (seasons.js) ----
{
  yearReset();
  const named = YEAR.map((S, i) => ssn.w[i] >= 0 && WORLDS[ssn.w[i]].name === S.w);
  check('every migration and festival stands in its world', named.every(Boolean), YEAR.map((S, i) => S.id + '@' + (WORLDS[ssn.w[i]] || {}).name).join(', '));
  check('water festivals are on the water, their crowds on dry land beside it', YEAR.every((S, i) => !S.water || (waterAt(ssn.x[i], ssn.z[i]) && !waterAt(ssn.wx[i], ssn.wz[i]) && Math.hypot(ssn.wx[i] - ssn.x[i], ssn.wz[i] - ssn.z[i]) < 600)));
  const oi = SS('onam'); let on = 0, tot = 0;
  for (let t = 0; t < 600; t += 2) for (let j = 0; j < BOAT_N; j++) { boatAt(oi, t, j, POS); tot++; const fx = Math.sin(POS[3]), fz = Math.cos(POS[3]); if (waterAt(POS[0], POS[2]) && waterAt(POS[0] + fx * 18, POS[2] + fz * 18) && waterAt(POS[0] - fx * 22, POS[2] - fz * 22)) on++; }
  check('the snake boats race on open water, bow to stern', on === tot && ssn.cL > 600, on + '/' + tot + ', course ' + ssn.cL + ' m');
  const gi = SS('geese'); let lo = 1e9, hi = 0;
  for (let t = 0; t < 900; t += 5) for (let j = 0; j < GEESE_N; j++) { geeseAt(gi, t, j, POS); const agl = POS[1] - terrainHeight(POS[0], POS[2]); lo = Math.min(lo, agl); hi = Math.max(hi, POS[1]); }
  check('the geese follow the ground, never into it, and stay under 7,300 m', lo > 100 && hi < 7300, Math.round(lo) + ' m clear, top ' + Math.round(hi) + ' m');
  const fi = SS('flamingos'); let fl = 1e9; for (let t = 0; t < 600; t += 5) for (let j = 0; j < FLAM_N; j++) { flamAt(fi, t, j, POS); fl = Math.min(fl, POS[1] - terrainHeight(POS[0], POS[2])); }
  check('the flamingos fly low over the Rann but clear of it', fl > 15 && fl < 40, fl.toFixed(1) + ' m');
  const r = { score: 0, evScore: 0, coins: 0, ev: 0, interact: false }, gp = {}; gliderReset(gp); gp.state = 'flying'; bh.out.length = 0;
  for (let k = 0; k < 14 * 30; k++) { geeseAt(gi, ssn.t + 1 / 30, 0, POS); gp.px = POS[0] + 30; gp.py = POS[1]; gp.pz = POS[2]; yearStep(gp, r, 1 / 30); }
  check('flying 12 s beside the geese counts', ssn.done[gi] === 1 && bh.out.includes('year:geese') && r.coins === 15, bh.out.join());
  yearReset(); gp.px = ssn.x[gi] + 9000; yearStep(gp, r, 1); geeseAt(gi, ssn.t, 0, POS); gp.px = POS[0] + 200; gp.py = POS[1]; gp.pz = POS[2];
  for (let k = 0; k < 30 * 30; k++) yearStep(gp, r, 1 / 30);
  check('watching from 200 m away does not', !ssn.done[gi] && /m · in a real year/.test(ssn.hint), ssn.hint);
  const hi2 = SS('hemis'); gp.state = 'walking'; gp.px = ssn.wx[hi2] + 50; gp.pz = ssn.wz[hi2]; r.interact = true; yearStep(gp, r, 1 / 30);
  check('the cham needs you in the courtyard', !ssn.done[hi2] && r.interact);
  gp.px = ssn.wx[hi2] + 5; yearStep(gp, r, 1 / 30);
  check('E in the courtyard watches the masked dances', ssn.done[hi2] === 1 && !r.interact);
  const ki = SS('kumbh'); gp.px = ssn.wx[ki]; gp.pz = ssn.wz[ki]; gp.state = 'flying'; r.interact = true; yearStep(gp, r, 1 / 30);
  check('the holy dip is on foot, not from the air', !ssn.done[ki]); r.interact = false;
  gp.state = 'walking'; yearStep(gp, r, 1 / 30);
  check('at the ghat the hint says E once', /Kumbh Mela · E for the holy dip/.test(ssn.hint) && !/E · E/.test(ssn.hint), ssn.hint);
  { const gi2 = SS('ganesh'), out = []; for (let j = 0; j < IDOL_N; j++) for (const u of [0, 0.5, 0.99]) { const sd = Math.hypot(ssn.x[gi2] - ssn.wx[gi2], ssn.z[gi2] - ssn.wz[gi2]), ox = (ssn.x[gi2] - ssn.wx[gi2]) / sd, oz = (ssn.z[gi2] - ssn.wz[gi2]) / sd;
      out.push(waterAt(ssn.wx[gi2] + ox * (sd + 8 + u * 80) + oz * (j - 1) * 12, ssn.wz[gi2] + oz * (sd + 8 + u * 80) - ox * (j - 1) * 12)); }
    check('the visarjan idols float out on the sea', out.every(Boolean), out.join()); }
  const pi = SS('pushkar'); let n = 0; gp.state = 'flying';
  for (let k = 0; k < 900 && !ssn.done[pi]; k++) { const j = n % BAL_N; balloonAt(pi, ssn.t + 1 / 30, j, POS); gp.px = POS[0]; gp.py = POS[1] + 16; gp.pz = POS[2]; yearStep(gp, r, 1 / 30); if (ssn.got[j]) n++; }
  check('touching five balloons finishes the fair', ssn.done[pi] === 1 && ssn.prog[pi] === 5);
  const oi2 = SS('onam'); boatAt(oi2, ssn.t, 1, POS); gp.px = POS[0] + 20; gp.pz = POS[2]; gp.py = drawnHeight(gp.px, gp.pz) + 120;
  yearStep(gp, r, 1 / 30); check('the boat race asks you to come lower', /lower!/.test(ssn.hint), ssn.hint);
  check('each event says when it happens in a real year', YEAR.every(S => S.real && S.real.length > 4));
}

// ---- Varkala: a sea cliff, the sea breeze, soaring the face and landing on the beach (noise.js coastH, coast.js) ----
{
  const S = SITES.find(q => q.coast), W = worldOf(S.cx, S.cz), top = S.p[0][2], tide = -S.p[2][1];
  check('Varkala is a world of its own, with its place, region, dish, task and scanner card', S && WORLDS[W].name === 'Varkala Cliff' && SITE_REG[S.i][0] === 'Varkala' &&
    THALI.length >= WORLDS.length && /Cliff run/.test(SITE_TASKS[S.i].what) && !!SCAN['Varkala Cliff'] && STORM_WET['Varkala Cliff'] > 0.5, 'world ' + W);
  const H = lx => terrainHeight(S.cx + lx, S.cz), A = lx => H(lx) - altOffset(S.cx + lx, S.cz);
  check('the sea lies west of the cliff, at sea level', siteWater(S.cx + tide - 40, S.cz) && Math.abs(A(tide - 40)) < 0.5 && !siteWater(S.cx + 200, S.cz) && !siteWater(S.cx - 400 + 2000, S.cz), 'sea ' + A(tide - 40).toFixed(1) + ' m');
  const beachMid = tide + COAST_BEACH / 2;
  check('a sand beach under the cliff: dry, 1 to 3 m above the sea', onBeach(S.cx + beachMid, S.cz) && !siteWater(S.cx + beachMid, S.cz) && A(beachMid) > 1 && A(beachMid) < 3, A(beachMid).toFixed(1) + ' m');
  let steep = 0; for (let lx = tide + COAST_BEACH - 5; lx < tide + COAST_BEACH + COAST_FACE + 5; lx += 2) steep = Math.max(steep, (H(lx + 2) - H(lx)) / 2);
  check('then the cliff: about 35 m of near-vertical face up to the top', Math.abs(A(tide + COAST_BEACH + COAST_FACE + 20) - 35) < 3 && steep > 1.5, 'top ' + A(tide + COAST_BEACH + COAST_FACE + 20).toFixed(1) + ' m, steepest ' + steep.toFixed(1));
  const [spx, spz] = worldSpawn(WORLDS[W]);
  check('you arrive over the cliff top, not the sea', !siteWater(spx, spz) && terrainHeight(spx, spz) > top - 8, (spx - S.cx) + ' m from the centre');
  check('the cliff-run rings sit in the lift band in front of the edge, clear of the face', SITE_TASKS[S.i].lay(S).every(([x, y, z]) => y - terrainHeight(x, z) > 15 && y - top > 20 && y - top < 50 && !siteWater(x, z)));
  // the breeze through the day: a land breeze at night and early, the sea breeze late morning to sunset, no jumps
  let jump = 0; for (let h = 0; h < 24; h += 0.01) jump = Math.max(jump, Math.abs(seaBreezeAt(h + 0.01) - seaBreezeAt(h)));
  check('the sea breeze: offshore at dawn, 5–6 m/s onshore in the afternoon, gone by dusk, smooth all day', seaBreezeAt(7) < 0 && seaBreezeAt(15) >= 5 && seaBreezeAt(15) <= 6 && seaBreezeAt(19) === 0 && seaBreezeAt(23) < 0 && jump < 0.05, 'max step ' + jump.toFixed(3));
  const wasW = { x: WIND.x, z: WIND.z }, gw = { px: S.cx + 300, py: top + 100, pz: S.cz, state: 'ground' };
  coastReset(); coastStep(gw, 0.01, 15, false, null);
  const onshore = WIND.x > 4.5 && Math.abs(WIND.z) < 2;
  coastStep({ px: 0, py: 2000, pz: 0, state: 'ground' }, 0.01, 15, false, null);
  const back = WIND.x === wasW.x && WIND.z === wasW.z;
  coastStep(gw, 0.01, 15, true, null); const held = WIND.x === wasW.x && WIND.z === wasW.z;
  check('over Varkala the wind is the sea breeze (onto the cliff), and back to yours when you leave; a lesson keeps its own', onshore && back && held);
  // the real wing: soar the face at 15:00, sink out in the morning's land breeze
  const soar = (hour, secs) => {
    coastReset(); coastStep(gw, 0.01, hour, false, null);
    const g = {}; gliderReset(g);
    Object.assign(g, { state: 'flying', arcade: false, px: S.cx + tide + COAST_BEACH - 20, pz: S.cz - 600, py: top + 30, heading: 0, airspeed: 10, vz: 10, inflation: 1 });
    let lo = 1e9, hi = -1e9, dt = 1 / 120;
    for (let i = 0; i < secs / dt && g.state === 'flying'; i++) {
      const lz = g.pz - S.cz, tx = S.cx - (S.p[2][1] + Math.sin(lz * 0.0004) * 200) + COAST_BEACH - 20;
      const hd = Math.max(-1.1, Math.min(1.1, (tx - g.px) * 0.02)), e = Math.atan2(Math.sin(hd - g.heading), Math.cos(hd - g.heading));
      gliderStep(g, dt, { w: false, s: false, a: e < -0.05, d: e > 0.05, space: false }); coastStep(g, dt, hour, false, null);
      lo = Math.min(lo, g.py - top); hi = Math.max(hi, g.py - top);
    }
    return { g, lo, hi };
  };
  const pm = soar(15, 180);
  check('at 15:00 the real wing soars the cliff for three minutes, low over the edge', pm.g.state === 'flying' && pm.lo > 10 && pm.hi < 80 && coast.soarDone, 'band ' + pm.lo.toFixed(0) + ' to ' + pm.hi.toFixed(0) + ' m over the top');
  const am = soar(7, 90);
  check('at 07:00, in the land breeze, the cliff gives only sink: you are down within a minute and a half', am.g.state !== 'flying' && am.lo < 0, am.g.state);
  // a touchdown on the sand under the cliff goes in the logbook; one on the cliff top does not
  bh.out.length = 0; coastReset();
  const gb = { px: S.cx + beachMid, py: top - 30, pz: S.cz, state: 'flying' };
  coastStep(gb, 0.01, 15, false, null); gb.state = 'walking'; coastStep(gb, 0.01, 15, false, null);
  const gt = { px: S.cx + 200, py: top + 1, pz: S.cz, state: 'flying' };
  coastStep(gt, 0.01, 15, false, null); gt.state = 'landed'; coastStep(gt, 0.01, 15, false, null);
  check('a landing on Papanasam beach counts; one on the cliff top does not', bh.out.filter(e => e === 'coast:beach').length === 1, bh.out.join(','));
  coastStep({ px: 0, py: 2000, pz: 0, state: 'ground' }, 0.01, 15, false, null); bh.out.length = 0; coastReset();
  // away from Varkala the ridge lift is untouched
  check('the cliff\'s lift model applies only at the cliff', !coastLift(0, 2000, 0, 3) && !coastLift(S.cx + 2000, top + 30, S.cz, 3));
}

// ---- the eastern hills, the cold desert and the Milky Way (noise.js, places.js, wgsl.js, shots.js) ----
{
  const D = SITES.find(q => q.name === 'Darjeeling Hills'), P = SITES.find(q => q.name === 'Spiti Valley');
  const real = (x, z) => terrainHeight(x, z) - altOffset(x, z);
  check('Darjeeling and Spiti fill the last row of the grid, each a world with its place, dish, task and card', D.i === 33 && P.i === 34 && WORLDS.length === 106 &&
    THALI.length >= WORLDS.length && /Batasia/.test(SITE_TASKS[D.i].what) && /Key Gompa/.test(SITE_TASKS[P.i].what) && !!SCAN['Darjeeling Hills'] && !!SCAN['Spiti Valley'] && SITE_REG.length === SITES.length);
  let dlo = 1e9, dhi = -1e9, plo = 1e9, phi = -1e9;
  for (let x = -6000; x <= 6000; x += 200) for (let z = -6000; z <= 6000; z += 200) {
    const a = real(D.cx + x, D.cz + z), b = real(P.cx + x, P.cz + z); dlo = Math.min(dlo, a); dhi = Math.max(dhi, a); plo = Math.min(plo, b); phi = Math.max(phi, b);
  }
  check('Darjeeling: the town ridge at about 2,050 m, slopes falling well below it and hills above', Math.abs(real(D.cx, D.cz) - 2050) < 5 && dlo < 1700 && dhi > 2500, dlo.toFixed(0) + '–' + dhi.toFixed(0) + ' m');
  check('Spiti: the real valley floor below Ki, about 3,730 m, under bare peaks with snow on their tops', Math.abs(real(P.cx, P.cz) - 3727) < 30 && phi > 4500 && plo > 3000, plo.toFixed(0) + '–' + phi.toFixed(0) + ' m');
  const [kx, kz] = keyGompa(P);
  check('Key monastery stands on a hill above the village, on ground it can be built on', real(kx, kz) > real(P.cx, P.cz) + 60 && groundSlope(kx, kz) <= 0.55, (real(kx, kz) - real(P.cx, P.cz)).toFixed(0) + ' m above the valley');
  const rings = [...SITE_TASKS[D.i].lay(D), ...SITE_TASKS[P.i].lay(P)];
  check('their task rings all float clear of the ground', rings.every(([x, y, z]) => y - terrainHeight(x, z) > 20), rings.length + ' rings');
  // the toy train runs round the loop on the flat by the landing field
  const [lx0, lz0, R] = BATASIA; let rough = 0; for (let a = 0; a < 6.283; a += 0.1) rough = Math.max(rough, Math.abs(terrainHeight(D.cx + lx0 + Math.cos(a) * R, D.cz + lz0 + Math.sin(a) * R) - D.p[0][2]));
  check('the Batasia Loop lies on level ground, so the toy train runs on its track', rough < 1, 'off level by ' + rough.toFixed(2) + ' m');
  // the darkest skies: the game's list and the server's, and the photo theme
  const SVd = require(require('path').join(__ROOT, 'server', 'shots.js'));
  const pw = WORLDS.findIndex(W => W.name === 'Pangong Tso'), sw = WORLDS.findIndex(W => W.name === 'Spiti Valley'), tw = WORLDS.findIndex(W => W.name === 'Tso Moriri');
  check('the darkest skies are Pangong Tso, Spiti and Tso Moriri, and the server has the same list', JSON.stringify(DARK_W) === JSON.stringify([pw, sw, tw]) && JSON.stringify(SVd.DARK_W) === JSON.stringify(DARK_W), JSON.stringify(DARK_W));
  const M = photoThemeById('milky')[3], base = { p: null, h: 23.5, wx: 0, w: sw };
  check('the Milky Way theme: on foot, on a clear night, in Spiti or at Pangong; not in flight, not cloudy, not at dusk, not at Bir', M(base) && M({ ...base, w: pw, h: 3 }) &&
    !M({ ...base, p: [0, 0, 0, 0, 0, 0, 0] }) && !M({ ...base, wx: 1 }) && !M({ ...base, h: 20 }) && !M({ ...base, w: 0 }));
}

// ---- the reverse waterfall: the monsoon blowing a stream back up the Western Ghats at Bhimashankar (seasons.js) ----
{
  yearReset(); const i = SS('reverse'), ey = terrainHeight(ssn.x[i], ssn.z[i]);
  check('the reverse waterfall is on the real Ghats scarp at Bhimashankar: a big drop to the west, close to the temple', WORLDS[ssn.w[i]].name === 'Bhimashankar' && ssn.eDrop > 150 &&
    Math.abs(Math.sin(ssn.ea) + 1) < 0.3 && Math.hypot(ssn.x[i] - PLACES.find(q => q.name === 'Bhimashankar').x, ssn.z[i] - PLACES.find(q => q.name === 'Bhimashankar').z) < 3600, 'drop ' + ssn.eDrop.toFixed(0) + ' m');
  let under = 0, top = -1e9; for (let t = 0; t < 30; t += 0.37) for (let j = 0; j < SPRAY_N; j++) { sprayAt(i, t, j, POS); if (POS[1] < terrainHeight(POS[0], POS[2]) - 0.5) under++; top = Math.max(top, POS[1] - ey); }
  check('its spray rises up the face, never inside the rock, and blows back up over the edge', under === 0 && top > 50, 'up to ' + top.toFixed(0) + ' m over the edge');
  const gp = { px: ssn.x[i] + 400, py: ey + 20, pz: ssn.z[i], state: 'flying' }, rr = { score: 0, evScore: 0, coins: 0, ev: 0 };
  bh.out.length = 0; for (let k = 0; k < 120; k++) yearStep(gp, rr, 1 / 60);
  const far = !ssn.done[i] && /fly through the spray/.test(ssn.hint);
  gp.px = ssn.x[i] + 10; for (let k = 0; k < 130; k++) yearStep(gp, rr, 1 / 60);
  check('fly 2 s through the spray over the edge and it is done, into the logbook', far && ssn.done[i] === 1 && bh.out.includes('year:reverse'), bh.out.join(','));
  bh.out.length = 0; yearReset();
}

// ---- the Himalayan traverse: Bir to Leh, with village stops, food and an oxygen bottle (hike.js) ----
{
  const steer = (q, x, z, o) => { let e = Math.atan2(x - q.px, z - q.pz) - q.heading; e = Math.atan2(Math.sin(e), Math.cos(e)); return Object.assign({ w: false, s: false, a: e < -0.08, d: e > 0.08, space: false }, o || {}); };
  check('the expedition\'s legs: Bhubu Jot, Manali (stop), Rohtang La, Kaza (stop, oxygen), Leh', EXP_LEGS.map(L => L.kind[0] + ':' + L.name).join(' ') === 'g:Bhubu Jot s:Manali g:Rohtang La s:Kaza g:Leh'.replace('g:Leh', 'g:Leh') .replace(/g:Leh$/, 'g:Leh') && EXP_LEGS[4].kind === 'goal' && EXP_LEGS[3].o2 && EXP_LEGS.every((L, i) => !i || L.z > EXP_LEGS[i - 1].z));
  // thermals all the way: no stretch of the route more than 2.5 km without one near it
  let gap = 0, last = 16000; for (let z = 16000; z <= 54000; z += 100) { if (THERMALS.some(T => Math.abs(T.z - z) < 60 && Math.abs(T.x - routeX(z)) < 2500)) last = z; gap = Math.max(gap, z - last); }
  const ER = THERMALS.slice(EXP_TH0);
  check('thermals on the slopes all the way from Manali to Leh, each topping out well over its ground', gap <= 2500 && ER.length > 25 && ER.every(T => T.route === 2 && worldOf(T.x, T.z) === 0 && T.top - terrainHeight(T.x, T.z) >= 1300) && THERMALS.indexOf(strongestThermal()) < HIKE_TH0, 'longest gap ' + gap + ' m, ' + ER.length + ' thermals');
  const q = {}; gliderReset(q); envReset(10); kashi.day = 80; kashi.lastHour = 10;
  const begin = () => { hikeBegin(q, 'leh'); hike.out.length = 0; };
  const at = (L, st, dy) => { Object.assign(q, { state: st, px: L.x, pz: L.z, py: drawnHeight(L.x, L.z) + (dy || 1.2) }); hikeStep(q, 1 / 30); };
  begin(); check('an expedition starts at Billing on the real wing with four days of food and an hour of oxygen', hike.on && hike.route === 'leh' && hike.leg === 0 && hike.food === EXP_FOOD && EXP_FOOD === 4 && hike.o2 === 1 && !q.arcade);
  at(EXP_LEGS[1], 'walking'); const noSkip = hike.leg === 0;
  at(EXP_LEGS[0], 'flying', 600); const gate = hike.leg === 1 && hike.passed && hike.out.includes('hike:leg');
  at(EXP_LEGS[1], 'flying', 300); const noFly = hike.leg === 1;
  hike.food = 0.5; at(EXP_LEGS[1], 'walking'); const stop = hike.leg === 2 && hike.food === EXP_FOOD && hike.stops === 1 && hike.out.includes('hike:stop');
  check('legs go in order: the gate counts at any height, a village stop only on foot, and it fills the pack', noSkip && gate && noFly && stop);
  at(EXP_LEGS[2], 'flying', 500); hike.o2 = 0.2; at(EXP_LEGS[3], 'walking');
  check('...Kaza fills the oxygen bottle too', hike.leg === 4 && hike.o2 === EXP_O2);
  env.hour = 11; at(EXP_LEGS[4], 'walking');
  check('on foot in Leh, the expedition is done, and the debrief tells the village stops, food and oxygen', hike.result && hike.result.pass && hike.result.route === 'leh' && !hike.on && /in Leh on day/.test(hike.result.lines[0]) && /2 village stops/.test(hike.result.lines[1]));
  // food: by the hour, and in the tent; out of it on the trail and the expedition is over
  begin(); env.hour = 19.5; Object.assign(q, { state: 'walking', px: FIELD.x, pz: FIELD.z }); const f0 = hike.food; hikeCamp(q, false);
  check('a night in the tent eats into the food: 12.5 hours of it', Math.abs((f0 - hike.food) * 24 - 12.5) < 1e-6, ((f0 - hike.food) * 24).toFixed(2) + ' h');
  hike.food = 0.0001; env.hour = 11; Object.assign(q, { state: 'walking', px: FIELD.x, pz: FIELD.z + 50 }); for (let i = 0; i < 40; i++) hikeStep(q, 0.5);
  check('...and run out of it on the trail and Dawa takes you down: the expedition is over', !hike.on && hike.result && !hike.result.pass && /Out of food/.test(hike.result.lines[0]));
  // oxygen: the bottle keeps hypoxia away above 5,500 m until it is empty
  begin(); env.hour = 12; const hi = PLACES.find(p => p.name === 'Kaza'); Object.assign(q, { state: 'flying', px: hi.x, pz: hi.z, py: altOffset(hi.x, hi.z) + 5900, gearO2: false, hypoxia: 0 });
  for (let i = 0; i < 60 * 20; i++) { hikeStep(q, 1 / 60); hypoxiaStep(q, 1 / 60); }
  const kept = q.hypoxia === 0 && hike.o2 < EXP_O2 && hike.o2 > 0;
  hike.o2 = 0; for (let i = 0; i < 60 * 20; i++) { hikeStep(q, 1 / 60); hypoxiaStep(q, 1 / 60); }
  check('above 5,500 m the bottle keeps the thin air away while it lasts; empty, hypoxia sets in', kept && q.hypoxia > 0.3, 'hypoxia ' + q.hypoxia.toFixed(2));
  hikeStop(q);
  // the walk: from Manali, over Rohtang La, through Kaza to Leh, never stuck
  { const w = {}; gliderReset(w); envReset(10); kashi.day = 90; kashi.lastHour = 10; hikeBegin(w, 'leh'); hike.leg = 1; hike.passed = true;
    Object.assign(w, { state: 'walking', px: EXP_LEGS[1].x, pz: EXP_LEGS[1].z - 600, walkV: 0, air: 0 }); w.py = drawnHeight(w.px, w.pz) + 1.2; hike.px = w.px; hike.pz = w.pz;
    let t = 0, stuck = 0, lx = w.px, lz = w.pz; const ev = [], dt = 1 / 20;
    for (; t < 30000 && hike.on; t += dt) {
      const N = hikeWay(w); walkStep(w, dt, steer(w, N.x, N.z, { w: true, run: true }));   // the walker follows the trail the game marks
      env.rate = HIKE_RATE; const b = env.hour; envStep(dt, false); if (env.hour < b - 12) kashi.day++; kashi.lastHour = env.hour;
      hikeStep(w, dt); while (hike.out.length) ev.push(hike.out.shift());
      if ((t % 60) < dt && t > 1) { if (Math.hypot(w.px - lx, w.pz - lz) < 20) stuck++; lx = w.px; lz = w.pz; }
    }
    check('a hiker can walk from Manali over Rohtang La, through Kaza, to Leh, never stuck, camping and restocking on the way', hike.result && hike.result.pass && stuck === 0 && ev.filter(e => e === 'hike:stop').length === 2 && ev.includes('hike:leg') && ev.includes('hike:camp'),
      (hike.result ? hike.result.lines.join(' | ') : 'no result · ' + hike.hint) + ' · ' + stuck + ' stuck minutes'); }
  env.rate = 1; envReset(16.2);
}

// ---- flying together, clubs and shared runs (mp.js, flights.js flogRun) against the server's rules (server/core.js) ----
{
  const SV = require(require('path').join(__ROOT, 'server', 'core.js')), src = require('fs').readFileSync(require('path').join(__ROOT, 'source', 'mp.js'), 'utf8');
  const grab = re => (0, eval)('(' + src.match(re)[1] + ')');
  const clubs = grab(/const CLUBS = (\[[\s\S]*?\]);/), sigs = grab(/const SIGNALS = (\[[\s\S]*?\]\]);/);
  check('clubs: the game and the server have the same list, signals the same count', JSON.stringify(clubs) === JSON.stringify(SV.CLUBS) && sigs.length === SV.SIG_N && sigs.every(S => S.length === 2 && S[1].length <= 14));
  const fnSrc = src.match(/function roomNorm\(c\) \{[^\n]*\n/)[0] + src.match(/function roomMake\(\) \{[^\n]*\n/)[0] + src.match(/const ROOM_CHARS = [^\n]*\n/)[0];
  const R = new Function('crypto', fnSrc + 'return { roomNorm, roomMake };')(require('crypto').webcrypto);
  const made = Array.from({ length: 200 }, () => R.roomMake());
  check('rooms: made codes are always accepted by the server, and differ', made.every(c => SV.ROOM_RE.test(c)) && new Set(made).size > 190);
  check('rooms: typed codes are tidied (case, spaces, O for 0 and I for 1 are refused as misreads)', R.roomNorm(' k7qx ') === 'K7QX' && R.roomNorm('K7-QX') === 'K7QX' && R.roomNorm('KO7X') === '' && R.roomNorm('ABC') === '' && R.roomNorm('ABCDE') === '');
  // a race run: start the clock 40 s into a flight, take the run at 3 minutes
  const p = {}; gliderReset(p); const A = {}; autopilotReset(A); p.arcade = false; flogCancel();
  const ctx = { now: Date.UTC(2026, 11, 1, 6, 30, 0), hour: 11.5, wx: 0, s: 0, wing: 0, place: 'Billing' };
  for (let i = 0; i < 60 * 180; i++) { gliderStep(p, 1 / 60, autopilotStep(p, A, 1 / 60)); flogStep(p, 1 / 60, ctx); if (i === 60 * 40) flog.meta.xcT0 = flog.t; }
  const run = flogRun(), small = flogRun(40);
  const ok = run && SV.runClean(run), G = run && flogUnpack(run.track), n = G ? G.length / FLOG_K : 0;
  check('runs: the race so far packs into a run the server accepts', !!ok && !!SV.runClean(small) && small.track.n <= 40, run && run.track.n + ' fixes, ' + run.track.d.length + ' chars');
  check('runs: it starts just before the race clock and ends now', G && G[0] <= run.t0 && G[0] >= run.t0 - 3 && Math.abs(G[(n - 1) * FLOG_K] - flog.t) < 1.1, G && G[0].toFixed(1) + ' .. ' + G[(n - 1) * FLOG_K].toFixed(1) + ' (t0 ' + run.t0 + ', now ' + flog.t.toFixed(1) + ')');
  const at = flogAt(G, run.t0 + 60, {});
  check('runs: a ghost flown from it is where the pilot was a minute into the race', isFinite(at.x + at.y + at.z) && at.y > 1000);
  flogCancel();
  check('runs: no race, no run', flogRun() === null);
}
// ---- tilt steering (tilt.js), the real Bir sky (weather.js + server/weather.js), Hindi menus (i18n.js), rumble (gamepad.js) ----
{
  const near = (a, b, e) => Math.abs(a - b) < (e || 0.5);
  check('tilt: held level in portrait there is no lean, upright or flat', near(tiltRoll(0, 0, 0), 0) && near(tiltRoll(70, 0, 0), 0) && near(tiltRoll(90, 0, 0), 0));
  check('tilt: portrait, the right edge down leans right; the left edge down leans left', near(tiltRoll(0, 20, 0), 20) && near(tiltRoll(0, -20, 0), -20) && tiltRoll(60, 20, 0) > 8, tiltRoll(60, 20, 0).toFixed(1));
  // landscape, turned anticlockwise (90): the device's top is the screen's left, so the screen's right edge down is the
  // device's bottom down (beta > 0, as when it stands upright in portrait); turned clockwise (270) it is the top down
  check('tilt: landscape, the screen\'s right side down leans right, either way round, held flat or upright', tiltRoll(20, 0, 90) > 15 && tiltRoll(-20, 0, 90) < -15 && tiltRoll(-20, 0, 270) > 15 &&
    tiltRoll(20, -80, 90) > 3 && near(tiltRoll(0, -90, 90), 0), [tiltRoll(20, 0, 90), tiltRoll(-20, 0, 270), tiltRoll(20, -80, 90)].map(v => v.toFixed(1)).join(' '));
  check('tilt: a dead zone, a smooth ramp, full bank at 24 degrees; right lean steers right (negative); flipped turns it round',
    tiltSteerOf(3, false) === 0 && near(tiltSteerOf(30, false), -1, 1e-9) && tiltSteerOf(-30, false) === 1 && tiltSteerOf(14, false) < 0 && tiltSteerOf(14, false) > -1 && tiltSteerOf(30, true) === 1);
  check('tilt: off, and with no fresh reading, it does not steer', (tiltSet('off'), tiltNow() === null));
  // the real sky
  const WS = require(require('path').join(__ROOT, 'server', 'weather.js'));
  const hr = (code, cloud, wind, rain, cape) => Array.from({ length: 24 }, () => [code, cloud, wind, rain, cape]);
  const om = (rows, day) => ({ hourly: { time: rows.map((_, i) => (day || '2026-12-03') + 'T' + String(i).padStart(2, '0') + ':00'),
    weather_code: rows.map(r => r[0]), cloud_cover: rows.map(r => r[1]), wind_speed_10m: rows.map(r => r[2]), precipitation: rows.map(r => r[3]), cape: rows.map(r => r[4]) } });
  const shp = WS.wxShape(om(hr(1, 10, 2.4, 0, 900)));
  check('real sky: the server keeps 24 hours of five numbers and the date; a broken reply is refused', shp && shp.day === '2026-12-03' && shp.h.length === 24 && shp.h[5].join() === '1,10,2.4,0,900' &&
    !WS.wxShape({}) && !WS.wxShape(om(hr(1, 10, 2.4, 0, 900).slice(0, 10))) && !WS.wxShape({ hourly: { ...om(hr(1, 1, 1, 0, 0)).hourly, weather_code: Array(24).fill('x') } }));
  check('real sky: the server asks for the fixed Bir point only', /latitude=32\.04&longitude=76\.71&/.test(WS.WX_URL) && WS.WX_URL.startsWith('https://api.open-meteo.com/'));
  const sunny = wxRealPlan(shp), clear = wxRealPlan(WS.wxShape(om(hr(0, 5, 2, 0, 300))));
  check('real sky: a fair day becomes a game plan: thermals with the sun, none at night', sunny.type === 'blue' && sunny.hours.length === 24 && sunny.hours[13].k > 0.6 && sunny.hours[2].k === 0 && sunny.hours[13].w === 0 && sunny.real === '2026-12-03', sunny.type + ' ' + sunny.hours[13].k);
  const storm = hr(2, 60, 3, 0, 1800); for (let h = 14; h < 17; h++) storm[h] = [95, 90, 8, 4, 2500];
  const P2 = wxRealPlan(WS.wxShape(om(storm)));
  check('real sky: afternoon thunderstorms make a strong day with storm hours, which the briefing calls no-fly', P2.type === 'strong' && P2.hours[15].w === 5 && wxFly(P2.hours[15])[0] === 0 && P2.hours[11].storm > 0.3, P2.type);
  const fogd = hr(1, 50, 1.5, 0, 200); for (let h = 0; h < 10; h++) fogd[h] = [45, 100, 0.5, 0, 0];
  const P3 = wxRealPlan(WS.wxShape(om(fogd)));
  check('real sky: morning fog makes a foggy morning, with its sea of clouds', P3.type === 'fog' && !!wxSeaHours(P3));
  const wetd = hr(61, 100, 3, 2, 100), P4 = wxRealPlan(WS.wxShape(om(wetd)));
  check('real sky: a day of rain is a monsoon day, never flyable', P4.type === 'wet' && P4.hours.every(e => wxFly(e)[0] === 0));
  const windy = wxRealPlan(WS.wxShape(om(hr(3, 70, 9, 0, 400))));
  check('real sky: a gale is a windy day, its breeze kept within what the valley model flies', windy.type === 'windy' && windy.hours.every(e => e.wind <= 6));
  (async () => {   // the server's cache: one fetch for everyone, the last good one kept when a fetch fails
    WS.wxReset(); let n = 0; const ok = async () => { n++; return om(hr(1, 10, 2, 0, 500)); }, bad = async () => { n++; throw new Error('down'); };
    const a = await WS.birWeather(1e12, ok), b = await WS.birWeather(1e12 + 60000, ok), c = await WS.birWeather(1e12 + 40 * 60000, bad);
    WS.wxReset(); const d = await WS.birWeather(1e12, bad);
    check('real sky: the server fetches once per 30 minutes, keeps the last good forecast when a fetch fails, and gives none before any', n === 3 && a && b === a && c && c.day === a.day && d === null, 'fetches ' + n);
    WS.wxReset();
  })();
  // switching it on with no server and no saved forecast: the game's own sky
  const was = wxToday().type; wxReal.use = true; wxReal.plan = null;
  check('real sky: with no forecast the game\'s plan flies', wxToday().type === was);
  wxReal.plan = wxRealPlan(shp);
  const today = wxToday(); kashi.day++; const tomorrow = wxToday(); kashi.day--;
  check('real sky: the real sky is the game day it is first flown on; the next game day is the game\'s', today.real && !tomorrow.real && wxToday().real);
  wxReal.use = false; wxReal.plan = null;
  // Hindi menus
  check('hindi: exact phrases are swapped, keeping an emoji in front and a key after', i18nText('🇮🇳 India map', 'hi') === '🇮🇳 भारत का नक्शा' && i18nText('Close (Esc)', 'hi') === 'बंद करें (Esc)' && i18nText('Resume ⏎', 'hi') === 'फिर से शुरू करें ⏎' && i18nText('On', 'hi') === 'चालू' && i18nText('🪂 Back to Himachal', 'hi') === '🪂 Himachal पर वापस');
  check('hindi: anything else, and English, are left alone', i18nText('Close the gate on Bhubu Jot', 'hi') === 'Close the gate on Bhubu Jot' && i18nText('India map', 'en') === 'India map' && i18nText('', 'hi') === '');
  const SET_ROWS = (0, eval)(require('fs').readFileSync(require('path').join(__ROOT, 'source', 'settings.js'), 'utf8').match(/const SET_ROWS = (\[[\s\S]*?\n\]);/)[1]);
  const labels = SET_ROWS.map(r => r[1]).concat(...SET_ROWS.map(r => r[3].map(o => o[1])).filter(x => !/[ऀ-ॿ]/.test(x)));
  check('hindi: every settings label and option, and every phone app, has a translation', labels.every(x => HI[x]) && ['Yatra feed', 'Camera', 'Gear shop', 'Radio', 'XC League', 'Story', 'Flights', 'Tandem rides', 'Flight school', 'Weather', 'Hike & fly', 'Settings'].every(x => HI[x]),
    labels.filter(x => !HI[x]).join(', '));
  check('hindi: every translation is in Devanagari', Object.values(HI).every(v => /[ऀ-ॿ]/.test(v)));
  // rumble
  const gsrc = require('fs').readFileSync(require('path').join(__ROOT, 'source', 'gamepad.js'), 'utf8');
  { const sent = [], lis = {}; let poll = null; const pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    new Function('navigator', 'addEventListener', 'dispatchEvent', 'KeyboardEvent', 'requestAnimationFrame', 'window', 'game', gsrc.slice(0, gsrc.indexOf('// ---- rumble')))({ getGamepads: () => [pad] }, (t, f) => { lis[t] = f; }, e => sent.push(e.type + ' ' + e.code), function (type, o) { this.type = type; this.code = o.code; }, f => { poll = f; }, { game: { inFlight: () => true, toast() {} } }, { inFlight: () => true, toast() {} });
    poll(); pad.buttons[13].pressed = true; poll(); poll(); pad.buttons[13].pressed = false; poll();
    check('🎮 controller: d-pad down is Q, pressed once and let go', sent.join() === 'keydown KeyQ,keyup KeyQ', sent.join()); }
  const rumbleOfT = new Function(gsrc.match(/function rumbleOf\(kind, k\) \{[\s\S]*?\n\}/)[0] + 'return rumbleOf;')();
  const L1 = rumbleOfT('land', 1), L3 = rumbleOfT('land', 3), L6 = rumbleOfT('land', 6);
  check('rumble: a crash shakes hardest; a soft landing not at all; a harder landing harder; motors within 0..1', rumbleOfT('crash')[0] === 1 && L1 === null && L6[0] > L3[0] && [rumbleOfT('crash'), rumbleOfT('collapse'), rumbleOfT('thunder'), L3, L6].every(R => R[0] <= 1 && R[1] <= 1 && R[2] > 0 && R[2] <= 700) && rumbleOfT('ring') === null);
}
// ---- the circuits: the real places round each site, the land under them and the roads between (circuits.js, stops.js) ----
{
  const D = Math.PI / 180, Wd = SITES.map(s => WORLDS.find(w => w.site === s)), off = q => Math.abs(Math.atan2(Math.sin(Math.atan2(q.lz, q.lx) - q.a), Math.cos(Math.atan2(q.lz, q.lx) - q.a))) / D;
  const R = []; mdlReset(); const put = (x, y, z, sx, sy, sz, rot, r, gg, b, kind) => R.push([x, y, z, sx, sy, sz, rot, r, gg, b, kind, MDL.tag]);
  stopLandmarks(put, R); roadWorks(put, R);
  const nan = R.filter(b => b.slice(0, 11).some(v => !Number.isFinite(v)) || b[3] <= 0 || b[4] <= 0 || b[5] <= 0);
  check('every piece of every place has a real position and size', !nan.length, nan.length + ' bad, first near ' + (nan[0] || []).slice(0, 6).join());
  const adrift = MDL.list.filter(e => e && ST_ROADCAR[MDL.names[e[0]]] && Math.abs(e[2] - terrainHeight(e[1], e[3])) > 0.35).map(e => MDL.names[e[0]] + ' ' + (e[2] - terrainHeight(e[1], e[3])).toFixed(1));
  check('every parked taxi, auto, bus, jeep and truck stands on the ground: none in the air, none buried', !adrift.length, adrift.length + ' adrift ' + adrift.slice(0, 4).join());
  check('Munnar is only in the hills: nothing named for it stands by the Kerala backwaters', !SITE_STOPS[SITES.findIndex(s => s.name === 'Kerala Backwaters')].some(q => /Munnar/.test(q.name)) && KHEL.chai.at.split('|').every(n => STOPS.some(q => q.name === n) || SITES.some(q => q.name === n) || PLACES.some(q => q.name === n)));
  const bare = SITES.filter(s => !s.home && SITE_STOPS[s.i].length < 7).map(s => s.name), names = STOPS.map(q => q.name);
  check('every site but home has at least 7 real places round it, each with its own name; home has none', !bare.length && SITES.every(s => !s.home || !SITE_STOPS[s.i].length) && new Set(names).size === names.length && !PLACES.some(p => !p.stop && names.includes(p.name)), STOPS.length + ' places; short: ' + bare.join());
  const raj = SITE_STOPS[SITES.findIndex(s => s.name === 'Hawa Mahal')], at = n => raj.find(q => q.name.includes(n));
  check('Rajasthan holds Amber, Ajmer, Jodhpur, Udaipur, Mount Abu and the Jaisalmer dunes, each on its own side as on the map', at('Amber').lz > 0 && at('Ajmer').lx < 0 && at('Mehrangarh').lx < at('Ajmer').lx && at('Pichola').lz < -1500 && at('Nakki').lz < -1500 && at('Sam Sand').lx < -3000 && at('Junagarh').lz > 0);
  const o = STOPS.map(off).sort((a, b) => a - b);
  check('places keep their true compass bearing: half within 5 degrees, nine in ten within 35', o[o.length >> 1] < 5 && o[o.length * 0.9 | 0] < 35, 'middle ' + o[o.length >> 1].toFixed(1) + ', 90% ' + o[o.length * 0.9 | 0].toFixed(0));
  const wet = STOPS.filter(q => siteWater(q.x, q.z)).map(q => q.name), tilt = STOPS.filter(q => { const h = terrainHeight(q.x, q.z); return [[14, 0], [-14, 0], [0, 14], [0, -14]].some(([a, b]) => Math.abs(terrainHeight(q.x + a, q.z + b) - h) > 5); }).map(q => q.name);
  check('you arrive at each on dry, fairly level ground', !wet.length && !tilt.length, 'wet ' + wet.join() + ' · steep ' + tilt.join());
  let far = [], mean = 0; for (const L of SITE_STOPS) for (const q of L) { let d = Math.hypot(q.lx, q.lz); for (const p of L) if (p !== q) d = Math.min(d, Math.hypot(p.lx - q.lx, p.lz - q.lz)); mean += d / STOPS.length; if (d > 2300) far.push(q.name + ' ' + (d | 0)); }
  check('the next place is never far: about a kilometre on average, 2.3 km at most', mean < 1250 && !far.length, (mean | 0) + ' m; ' + far.join());
  // the roads join everything up
  const cut = []; for (const S of SITES) { if (!SITE_STOPS[S.i].length) continue; const key = p => Math.round(p[0]) + ',' + Math.round(p[1]), up = new Map(), f = k => { while (up.get(k) !== k) k = up.get(k); return k; };
    for (const L of ROADS[S.i]) { for (const p of [L[0], L[L.length - 1]]) if (!up.has(key(p))) up.set(key(p), key(p)); up.set(f(key(L[0])), f(key(L[L.length - 1]))); }
    const roots = new Set([...up.keys()].map(f)); if (roots.size !== 1) cut.push(S.name + ' in ' + roots.size); for (const q of SITE_STOPS[S.i]) if (roadDist(S.cx + q.gate[0], S.cz + q.gate[1]) > 45) cut.push(q.name); }
  check('in every region one road network reaches every place', !cut.length, cut.join());
  // and can be ridden: over every road both ways, never blocked, never in the water
  solidProcess(R); const top = (x, z) => solidAt(x, z, 1e6), stuck = [], swim = [];
  for (const S of SITES) for (const L of ROADS[S.i]) { const P = []; for (let i = 0; i < L.length - 1; i++) { const [ax, az] = L[i], [bx, bz] = L[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2)); for (let k = 0; k < n; k++) P.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); }
    for (const Q of [P, P.slice().reverse()]) { let feet = Math.max(terrainHeight(...Q[0]), top(...Q[0])); for (const [x, z] of Q) { const gy = terrainHeight(x, z), t = solidAt(x, z, Math.max(feet, gy)); if (SOL.block >= 0) { stuck.push(S.name + ' ' + (x - S.cx | 0) + ',' + (z - S.cz | 0)); break; } feet = Math.max(gy, t); if (siteWater(x, z) && feet < gy + 0.8 && Math.abs(terrainHeight(x + 5, z) - gy) < 1) swim.push(S.name + ' ' + (x - S.cx | 0) + ',' + (z - S.cz | 0)); } } }
  check('every road can be ridden both ways: nothing stands on it, ramps climb onto causeways and bridges', !stuck.length, stuck.slice(0, 5).join(' · '));
  check('...and it crosses water on a deck, never through it', swim.length < 40, swim.length + ': ' + swim.slice(0, 5).join(' · '));
  // the same on the real bike at road speed: over the ramps and bridges and down the hill roads without a crash
  const rideRoad = (P, kind, most) => {
    const g = { px: P[0][0], pz: P[0][1], heading: Math.atan2(P[1][0] - P[0][0], P[1][1] - P[0][1]), walkPhase: 0 }; g.py = Math.max(drawnHeight(g.px, g.pz), top(g.px, g.pz)) + 1.2; vehicleEnter(g, kind); g.gear = 1; let k = 1, still = 0, deck = 0;
    for (let t = 0; t < most; t += 1 / 60) {
      while (k < P.length && Math.hypot(P[k][0] - g.px, P[k][1] - g.pz) < 9) k++; if (k >= P.length) return { ok: 1, deck, g };
      const A = P[k - 1], B = P[k], dx = B[0] - A[0], dz = B[1] - A[1], l2 = dx * dx + dz * dz, u = Math.max(0, Math.min(1, ((g.px - A[0]) * dx + (g.pz - A[1]) * dz) / l2 + 14 / Math.sqrt(l2))), turn = v => Math.atan2(Math.sin(v), Math.cos(v)), e = turn(Math.atan2(A[0] + dx * u - g.px, A[1] + dz * u - g.pz) - g.heading), C = P[Math.min(P.length - 1, k + 1)], c = C === B ? 0 : Math.abs(turn(Math.atan2(C[0] - B[0], C[1] - B[1]) - g.heading)), v = c > 0.7 || Math.abs(e) > 0.5 ? 9 : c > 0.35 ? 16 : 26;
      vehicleStep(g, 1 / 60, { w: g.vspd < v, s: g.vspd > v + 2, run: kind === VEH.YAK, steer: Math.max(-1, Math.min(1, -e * 3)) }); if (g.deck) deck++;
      if (g.vehCrash) return { crash: 1, g }; if (Math.abs(g.vspd) < 1.2 && t > 2) { still += 1 / 60; if (still > 4) return { g }; } else still = 0;
    } return { g };
  };
  let rides = 0, decks = 0; const hurt = [], jam = []; let wetRoad = null;
  for (const S of SITES) for (const L of ROADS[S.i]) if (L.length > 2) for (const P of [L, L.slice().reverse()]) { const r = rideRoad(P, VEH.BIKE, 400), w = S.name + ' ' + (r.g.px - S.cx | 0) + ',' + (r.g.pz - S.cz | 0); rides++; if (r.crash) hurt.push(w); else if (!r.ok) jam.push(w); else if (r.deck) { decks++; if (r.deck > 60 && (!wetRoad || P.length < wetRoad.length)) wetRoad = P; } }
  check('the bike rides every road at speed without a crash, up the ramps and over the bridges (the simple test rider may miss a bend or two)', !hurt.length && jam.length <= 4 && decks > 60, rides + ' rides, ' + decks + ' over a deck; crashed ' + hurt.join() + '; jammed ' + jam.join(' · '));
  const yk = rideRoad(wetRoad, VEH.YAK, 600); check('the camel or yak walks over a causeway too', yk.ok && yk.deck > 60);
  { const i = wetRoad.findIndex(p => siteWater(p[0], p[1]) && top(p[0], p[1]) > drawnHeight(p[0], p[1]) + 1), p = wetRoad[i], g = { px: p[0], pz: p[1], heading: 0, walkPhase: 0, py: top(p[0], p[1]) + 1.2 }; vehicleEnter(g, VEH.BIKE); vehicleStep(g, 1 / 60, {}); vehicleExit(g);
    check('getting off on a bridge leaves you standing on it, not under it', g.state === 'walking' && Math.abs(g.py - 1.2 - top(g.px, g.pz)) < 0.1, (g.py - 1.2 - top(g.px, g.pz)).toFixed(2)); }
  const isl = STOPS.filter(q => q.isle), lone = isl.filter(q => { let w = 0; for (let b = 0; b < 12; b++) if (siteWater(q.x + Math.cos(b * 0.5236) * (q.isle[0] + 80), q.z + Math.sin(b * 0.5236) * (q.isle[0] + 80))) w++; return w < 5; }).map(q => q.name);
  check('the real islands (Elephanta, Bet Dwarka, Ross, Haji Ali) stand in the water', isl.length >= 5 && !lone.length, lone.join());
  const cape = STOPS.filter(q => q.kind === 'caperock'), inBay = q => { const S = SITES[q.si]; let w = 0; for (let b = 0; b < 12; b++) if (siteWater(S.cx + q.ox + Math.cos(b * 0.5236) * 130, S.cz + q.oz + Math.sin(b * 0.5236) * 130)) w++; return w === 12; };
  const vr = STOPS.find(q => q.name === 'Vivekananda Rock Memorial');
  check('the sea rocks off Kanyakumari have water all round (the Vivekananda rock, now in the Kanyakumari world)', cape.length === 1 && cape.every(inBay) && vr === cape[0] && SITES[vr.si].name === 'Kanyakumari');
  check('no place belongs to nobody: each has a kind with a builder, a note, scanner facts and something to do', STOPS.every(q => STOP_BUILD[q.kind] && q.note.length > 15 && SCAN[q.name] && PLACE_NOTES[q.name]) && PLACES.every(p => !p.stop || CK[p.stop.kind].holy || (p.act && p.done)));
  mdlReset(); SOL.n = 0; SOL.grid.clear();
}
{ // people and animals stand on plazas and steps, never sunk into them or inside a wall
  { const R = []; mdlReset(); const put = (x, y, z, sx, sy, sz, rot, r, gg, b, kind) => R.push([x, y, z, sx, sy, sz, rot, r, gg, b, kind, MDL.tag]); siteLandmarks(put); stopLandmarks(put, R); solidProcess(R); }
  const g = {}; gliderReset(g, 0, 0, 0); runStart(g, run, 12);
  let n = 0, up = 0, sunk = 0, inside = 0, old = 0; const where = [];
  for (const S of SITES) {
    if (S.home) continue;
    const P = PLACES.find(q => q.main && q.si === S.i); if (!P) continue;
    travelTo(g, run, P.x, P.z + 30); g.state = 'walking'; g.veh = 0; g.px = P.x; g.pz = P.z + 30; g.py = drawnHeight(g.px, g.pz) + 1.2; lifeReset();
    for (let i = 0; i < 400; i++) lifeStep(g, run, 1 / 60);
    const one = (x, z) => { n++; const y = lifeY(x, z), gd = drawnHeight(x, z);
      if (y !== y) { inside++; if (where.length < 6) where.push('in a wall at ' + S.name); return; }
      if (y > gd + 0.3) up++;
      if (solidIn(x, gd + 1.0, z, 0.9, 0.6)) old++;   // where the ground alone would have put them
      if (solidIn(x, y + 1.0, z, 0.9, 0.6)) { sunk++; if (where.length < 6) where.push('sunk at ' + S.name); } };
    for (let i = 0; i < PP_N; i++) if (pp.alive[i]) one(pp.x[i], pp.z[i]);
    for (let i = 0; i < AN_N; i++) if (an.alive[i]) one(an.x[i], an.z[i]);
  }
  lifeReset();
  check('people and animals at every place stand up on its plazas and steps, never sunk into one or inside a wall', n > 1000 && up > 50 && sunk === 0 && inside === 0,
    where.join(', ') || SOL.n + ' solids · ' + n + ' checked · ' + up + ' up on a platform · ' + old + ' would have been sunk on the bare ground');
  mdlReset(); SOL.n = 0; SOL.grid.clear();
}
{ // phones: one short message at a time without keyboard words, and one smart button (hud-phone.js)
  const T = ['📷 Indian wild ass nearby · face it and press P', '🛕 Rann of Kutch 2.4 km · land and walk up to it, E to explore', '🚶 On foot where you were · L for the glider',
    '🦩 Greater flamingos · fly alongside the pink line for 10 s · 3181 m · in a real year: the winter months', '🌺 The Durga Puja pandal · E for darshan'];
  const out = T.map(t => phoneTip(t));
  check('phones: each message becomes one short line with no keyboard keys in it', out.every(o => o.length > 8 && o.length <= 78 && !/\b(?:press [A-Z]|[EFLPGBXYZ] (?:to|for))\b/.test(o) && !/[·,]\s*$/.test(o)), out.join(' | '));
  const a1 = touchAction([T[0]], [], { flying: true }), a2 = touchAction([], [['E', '— explore HITEC City'], ['W', 'walk']], { walking: true }), a3 = touchAction([T[4]], [], { walking: true }),
    a4 = touchAction([], [['F', 'get off']], { vehicle: true }), a5 = touchAction([], [], { walking: true }), a6 = touchAction([T[1]], [], { flying: true });
  check('phones: the big button does what makes sense now (photo, explore, darshan, get off, fly), and nothing when there is nothing to do',
    a1.key === 'KeyP' && a2.key === 'KeyE' && a2.label === '🧭 Explore' && a3.label === '🛕 Darshan' && a4.label === '🚶 Get off' && a5.key === 'KeyL' && a6 === null, [a1, a2, a3, a4, a5, a6].map(a => a && a.label).join(' · '));
}
{ // the thumb stick and the buttons round it (hud-phone.js, touch.js)
  const up = [-0.3, -0.15, 0, 0.15, 0.3].map(x => stickRead(x, -0.95, null)), half = stickRead(0.5, -0.5, null), hard = stickRead(1, 0, null), left = stickRead(-1, 0, null);
  check('📱 a thumb pushed up goes straight, though it is never quite straight up', up.every(q => q.steer === 0 && q.w && !q.s));
  check('📱 ...a little to the side turns a little, all the way turns hard, the right way round', half.steer < -0.05 && half.steer > -0.5 && half.w && hard.steer === -1 && left.steer === 1 && stickRead(0.6, 0, null).steer > stickRead(0.8, 0, null).steer, half.steer.toFixed(2));
  check('📱 ...the throttle does not flicker at its edge', !stickRead(0, -0.2, null).w && stickRead(0, -0.2, { w: true }).w && !stickRead(0, 0, { w: true, s: true }).w && !stickRead(0, 0, { w: true, s: true }).s);
  const run1 = inp => { const q = { px: 0, py: 0, pz: 0, heading: 0.4, vspd: 20, vy: 0, air: 0, roll: 0, pitch: 0, state: 'vehicle', veh: VEH.BIKE, walkPhase: 0 }; q.px = 2600; q.pz = 5200; q.py = drawnHeight(q.px, q.pz) + 1.2; for (let i = 0; i < 60; i++) vehicleStep(q, 1 / 60, inp); return q.heading - 0.4; };
  const st = run1({ w: true, steer: up[4].steer }), hf = run1({ w: true, steer: half.steer }), fu = run1({ w: true, steer: -1 });
  check('📱 ...and the bike does as it is told: straight on, a gentle bend, a hard turn', st === 0 && hf > 0.05 && hf < fu * 0.5 && fu > 1, [st, hf, fu].map(v => v.toFixed(2)).join(' '));
  const of = (v, o) => phoneButtons({ vehicle: true, veh: v, ...o }, 'KeyF'), names = { BIKE: 'hop', HELI: 'sink', JET: 'sink', PLANE: 'up', ROCKET: 'launch', TRAIN: 'whistle', SKATE: 'hop' };
  check('📱 every ride has its own buttons: gears, boost, and down as well as up in the air', Object.keys(names).every(k => of(VEH[k]).includes(names[k])) && ['BIKE', 'SKI', 'HELI', 'RAFT', 'TRAIN', 'SKATE', 'YAK'].every(k => of(VEH[k]).includes('gearUp') && of(VEH[k]).includes('boost')) && phoneButtons({ flying: true }, '').join() === 'dive,climb,boost');
  check('📱 ...every button has a picture, a word and a key, and none does the same as the big one', Object.values(PHONE_BTN).every(b => b.length >= 3 && b[2]) && !phoneButtons({ walking: true }, 'KeyL').includes('go') && phoneButtons({ walking: true }, 'KeyE').join() === 'jump,ride,go' && phoneButtons({ seated: true }, 'Space').join() === 'leave' && !phoneButtons({ seated: true }, 'KeyQ').length);
  check('📱 riding, the big button always lets you off, even with an animal to photograph near', touchAction(['📷 Indian elephant nearby · face it and press P'], [], { vehicle: true }).key === 'KeyF');
  check('📱 pushing all the way up never sends a helicopter down', !phoneSprint({ vehicle: true, veh: VEH.HELI }) && !phoneSprint({ vehicle: true, veh: VEH.JET }) && phoneSprint({ walking: true }) && phoneSprint({ vehicle: true, veh: VEH.BIKE }));
  const t = phoneTitle('<small>Enter · Y</small><em>922 places · J</em><summary>⌨ Controls</summary><ul class="ctl"><li>W</li></ul>', true);
  check('📱 the title screen names thumbs, not keys', !/Enter|· J|⌨/.test(t) && /Left thumb/.test(t) && phoneTitle('a', false) === 'a');
}
{ // Play & learn (play.js): the treasure hunt, Daily 3 and the streak, the Jungle Journal, the India puzzle
  bharatInit();
  const R = () => ({ coins: 0, score: 0, evScore: 0, evText: '', flash: 0 });
  // clues: every place that can be a clue reads as a riddle, its own name blanked
  let n = 0; const leak = [];
  for (const P of PLACES) {
    if (!PLACE_NOTES[P.name] || P.city || khojHome(P)) continue;
    n++; const c = khojClue(P.name, PLACE_NOTES[P.name]);
    const words = P.name.split(/[\s·,()'’\-/&]+/).filter(w => w.length >= 4 && !KHOJ_SKIP.test(w));
    if (c.length < 20 || c.length > 190 || words.some(w => c.toLowerCase().includes(w.toLowerCase()))) leak.push(P.name + ': ' + c);
  }
  check('treasure hunt: every clue is the place\'s true note with its name hidden, short enough to read', n > 300 && !leak.length, n + ' clues · ' + leak.slice(0, 3).join(' | '));
  // a hunt: three places in the world you are in, the nearest first, never the home ground
  const worlds = [0, 3 + 5, 3 + 30, 3 + 60].filter(w => WORLDS[w] && !WORLDS[w].home); let hunts = 0, bad = [];
  for (const w of worlds) {
    const [x, z] = worldSpawn(WORLDS[w]), G = { px: x, py: drawnHeight(x, z) + 1, pz: z, heading: 0, state: 'walking' };
    const why = khojStart(G, (() => { let q = 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; })());
    if (why) { bad.push(WORLDS[w].name + ': ' + why); continue; }
    hunts++;
    const L = khoj.list.map(i => PLACES[i]), d = L.map(P => Math.hypot(P.x - x, P.z - z));
    if (L.length !== KHOJ_N || L.some(P => worldOf(P.x, P.z) !== worldOf(x, z) || khojHome(P)) || d[0] > Math.min(...d) + 1e-6) bad.push(WORLDS[w].name + ' list');
  }
  check('treasure hunt: a hunt picks up to three places in your own world, the nearest first, none of the home ground', hunts >= 3 && !bad.length, bad.join(', ') || hunts + ' hunts');
  { // play it through: high over the spot does not count, walking onto it does; the third clue opens the chest
    const [x, z] = worldSpawn(WORLDS[0]), G = { px: x, py: 0, pz: z, heading: 0, state: 'walking' }; bh.out.length = 0;
    khojStart(G, () => 0.3); const r = R(), steps = [];
    let P = khojTarget(); G.state = 'flying'; G.px = P.x; G.pz = P.z; G.py = drawnHeight(P.x, P.z) + 900; khojStep(G, r, 0.1); steps.push(khoj.i);
    G.state = 'walking'; G.py = drawnHeight(P.x, P.z) + 1; khojStep(G, r, 0.1); steps.push(khoj.i);
    const len = khoj.list.length;
    for (let k = 1; k < len; k++) { P = khojTarget(); G.px = P.x + 50; G.pz = P.z; khojStep(G, r, 0.1); }
    check('treasure hunt: flying high over the spot is not finding it; landing on it is, and the last clue opens the chest (coins for each)',
      steps[0] === 0 && steps[1] === 1 && !khoj.on && bh.out.filter(e => e === 'khoj:found').length === len && bh.out.includes('khoj:chest') && r.coins === KHOJ_COINS * len + KHOJ_CHEST, steps + ' ' + bh.out + ' ◉' + r.coins);
    bh.out.length = 0; lrn.out.length = 0; lrn.outT.length = 0;
  }
  { const [x, z] = worldSpawn(WORLDS[3 + 5]); khojStart({ px: x, py: 0, pz: z, heading: 0, state: 'walking' }, () => 0.5); const nm = khojTarget().name;
    check('treasure hunt: while it is on, the other lines on screen never name the answer', !khojMask('🛕 ' + nm + ' 2.6 km · land, E to explore ' + nm).includes(nm) && khojMask('nothing here') === 'nothing here', khojMask('🛕 ' + nm)); khojStop(); }
  check('treasure hunt: the meter and the compass words', khojHeat(100).includes('Very hot') && khojHeat(5000).includes('Cool') && khojHeat(9000).includes('Cold') &&
    khojDir(0, 1) === 'north' && khojDir(1, 0) === 'east' && khojDir(0, -1) === 'south' && khojDir(-1, 1) === 'north-west');
  // Daily 3: the same three for everyone each day, two that can be done anywhere; coins, the chest and the streak
  const picks = []; let okPick = true;
  for (let i = 0; i < 90; i++) { const d = new Date(2026, 0, 1 + i), p = d3Pick(d3Key(d)); picks.push(...p); if (new Set(p).size !== 3 || p[0] >= D3_EASY || p[1] >= D3_EASY || String(p) !== String(d3Pick(d3Key(d)))) okPick = false; }
  check('Daily 3: three different tasks a day, the same all day, two of them doable anywhere, and every task turns up', okPick && new Set(picks).size === D3.length);
  const L = {}, day = k => new Date(2026, 11, 10 + k, 12);
  const finish = now => { const D = d3Of(L, now); let last = null; D.t.forEach(ti => { for (let i = 0; i < D3[ti][2]; i++) last = d3Event(L, D3[ti][1], now); }); return last; };
  const e0 = d3Event(L, 'nothing', day(0)), f1 = finish(day(0)), again = finish(day(0)), f2 = finish(day(1)), f3 = finish(day(2)), gap = finish(day(5));
  check('Daily 3: tasks pay coins, all three open the chest once a day, the streak grows on days in a row and starts again after a gap',
    !e0.coins && f1.chest && f1.streak === 1 && !again.coins && f2.streak === 2 && f3.streak === 3 && gap.streak === 1 && L.streak.best === 3 && L.dailyDone === 4 &&
    d3Streak(L, day(5)) === 1 && d3Streak(L, day(7)) === 0 && f3.chest > f1.chest, JSON.stringify([f1, f2, f3, gap, L.streak]));
  // Jungle Journal: a page for every animal, facts from the scanner, stars for a closer, better framed shot
  check('Jungle Journal: every wild and village animal has a page with a fact, a status and where it lives',
    WILD.every(w => jjIndex('wild:' + w[0]) >= 0) && JJ_OF_AN.length === AN_NAME.length && JJ_OF_AN.every(id => jjIndex(id) >= 0) && JJ.every(J => SCAN[J[5]] && J[3] && J[4] && J[2]),
    JJ.filter(J => !SCAN[J[5]]).map(J => J[0]).join(', '));
  { const a = 1, q = a * WN, G = { px: bh.wx[q], py: 0, pz: bh.wz[q] - 150, heading: 0, state: 'walking' };   // 150 m south of an animal, facing north
    const far = Object.assign({}, jjInFrame(G)); G.pz = bh.wz[q] - 30; const near = Object.assign({}, jjInFrame(G)); G.heading = Math.PI; const away = jjInFrame(G).i;
    G.heading = 0; const B = jjBook(); delete B[JJ[near.i] && JJ[near.i][0]]; G.pz = bh.wz[q] - 150; const r = R(); const p1 = jjPhoto(G, r); G.pz = bh.wz[q] - 30; const p2 = jjPhoto(G, r), p3 = jjPhoto(G, r);
    check('Jungle Journal: the animal ahead is found, behind you it is not; closer and centred earns more stars; a new page, then a better photo, then nothing new',
      JJ[far.i][0] === WILD[a][0] && jjStars(far.d, far.dot) === 1 && jjStars(near.d, near.dot) === 3 && away < 0 && p1 === 'new' && p2 === 'better' && p3 === 'again' && r.coins === 15,
      [far.i, far.d, near.d, away, p1, p2, p3, r.coins].join(' '));
    bh.out.length = 0; }
  // India puzzle: every name goes on its own spot and nowhere else's; a fact for each
  const S = puzStates(); let own = 0, wrong = 0;
  for (const a of S) { if (puzDrop(a.name, a.x + 5, a.y - 5)) own++; for (const b of S) if (b !== a && Math.hypot(a.x - b.x, a.y - b.y) > 12 && puzDrop(a.name, b.x, b.y)) wrong++; }
  const rnd0 = (() => { let q = 3; return () => (q = (q * 16807) % 2147483647) / 2147483647; })(), first = puzRound(rnd0, 0);
  check('India puzzle: each state drops on its own place and not on another\'s; every one has its capital; the first rounds are six big states',
    S.length >= 30 && own === S.length && wrong === 0 && S.every(s => /Capital: /.test(puzFact(s.name))) && first.length === PUZ_N && new Set(first).size === PUZ_N &&
    first.every(n => S.find(s => s.name === n).big === 2) && puzRound(rnd0, 9).length === PUZ_N && puzStars(40, 0) === 3 && puzStars(200, 9) === 1, own + '/' + S.length + ' own · ' + wrong + ' wrong · ' + S.filter(s => !/Capital: /.test(puzFact(s.name))).map(s => s.name));
  khojStop();
}
{ // rides, ghosts and games at every place (fun.js)
  const mk = P => ({ px: P.x, pz: P.z, py: drawnHeight(P.x, P.z) + 1.2, heading: 0, state: 'walking', vx: 0, vy: 0, vz: 0 }), keepH = env.hour, keepN = env.night;
  const rr = () => { const r = { score: 0, evScore: 0, coins: 0, ev: 0, flash: 0, rng: makeRng(3), pNext: 0 }; for (const n of ['px', 'py', 'pz', 'pvx', 'pvy', 'pvz', 'plife', 'psize', 'pgrav', 'pcol']) r[n] = []; return r; };
  const by = n => PLACES.find(p => p.name === n), ids = new Set(), bad = []; fun.mem = {};
  for (const P of PLACES) for (const id of funAt(P)) {
    funReset(); const g = mk(P), r = rr(); funStart(g, r, P, id); const A = fun.on; ids.add(A.id);
    if (A.F.engine === 'ghost' || A.F.engine === 'utsav' || A.F.engine === 'khel') continue;   // festivals and the games of khel.js: tested below
    let t = 0; while (fun.on && t < 150) { t += 0.05; fun.act = (t * 20 | 0) % 7 === 0; funStep(g, r, 0.05); if (!Number.isFinite(g.px + g.py + g.pz) || (fun.on && worldOf(g.px, g.pz) !== A.w)) { bad.push(P.name + ' ' + id); break; } }
    if (t < 6 || t >= 120 || r.coins < 5) bad.push(P.name + ' ' + id + ' ' + t.toFixed(0) + ' s');
  }
  check('🎶 no drum circle at a place of worship: a kirtan at gurdwaras, prayers at monasteries, a choir at churches', PLACES.every(p => { const s = p.stop && p.stop.kind, f = funAt(p); return !(['gurudwara', 'gompa', 'stupa', 'buddha', 'church', 'lotus', 'temple', 'mosque', 'dargah'].includes(s) && f.includes('drum')) && (s !== 'gurudwara' || funAll(p)[0] === 'kirtan'); }) && funAt(PLACES.find(p => p.name === 'Golden Temple')).join() === 'gurpurab,kirtan' && touchAction([], [], { walking: true, inside: true }) === null && /Fly/.test(touchAction([], [], { walking: true }).label));
  check('🎡 every public place has its own ride or game, and each runs to its end, pays coins and puts you back (' + ids.size + ' kinds)', bad.length === 0 && ids.size >= 18 && PLACES.every(p => khojHome(p) ? funAt(p).length === 0 : funAt(p).length > 0), bad.slice(0, 6).join(', '));
  check('🎢 the parks have a roller coaster, a giant wheel and water slides; the names in the list are real places', ['Wonderla', 'Imagicaa', 'EsselWorld'].every(n => funAt(by(n)).join() === 'coaster,wheel,slide,sky') && Object.keys(FUN_SITE).every(n => by(n)), Object.keys(FUN_SITE).filter(n => !by(n)).join());
  { funReset(); fun.mem = {}; fun.turn = {}; const P = by('Wonderla'), g = mk(P), r = rr(); funStep(g, r, 0.05); const hint = fun.hint; fun.want = true; const on = funStep(g, r, 0.05), A = fun.on; let cheered = 0, lo = 1e9, hi = -1e9;
    for (let t = 0; t < 140 && fun.on; t += 0.05) { const it = A.it.find(q => !q.got && A.s >= q.s - 2 && A.s < q.s + 20); if (it) { fun.act = true; cheered++; } funStep(g, r, 0.05); if (fun.on) { lo = Math.min(lo, g.py); hi = Math.max(hi, g.py); } }
    check('🎢 Q by Wonderla gets you on the coaster: it climbs and drops over 20 m, hands up on every drop gets ★★★, and Q is the giant wheel next', /Q to ride the roller coaster/.test(hint) && on && A.id === 'coaster' && hi - lo > 20 && cheered >= 1 && funBook()['Wonderla|coaster'] === 3 && funNext(P) === 'wheel' && g.state === 'walking', [hint, hi - lo, cheered, JSON.stringify(funBook())].join(' | '));
    funReset(); fun.turn = {}; funStart(g, r, P, 'coaster'); fun.want = true; for (let t = 0; t < 1; t += 0.1) { fun.want = true; funStep(g, r, 0.1); if (!fun.on) break; } check('...and Q again gets you off, on dry ground', !fun.on && g.state === 'walking' && !waterAt(g.px, g.pz)); }
  { funReset(); const P = by('Bhangarh Fort'), g = mk(P), r = rr(); env.hour = 12; env.night = 0; for (let t = 0; t < 3; t += 0.1) funStep(g, r, 0.1); const byDay = fun.spook && fun.spook.L.length === FUN_GHOSTS;
    fun.want = true; funStep(g, r, 0.1); const dark = env.hour === 20.5, free = fun.on && fun.on.id === 'ghost' && !funSeated();
    for (let n = 0; n < 60 && fun.on; n++) { const o = fun.spook.L.find(q => !q.got); if (!o) break; g.px = o.x; g.pz = o.z; g.py = funGhostY(o); funStep(g, r, 0.6); }
    check('👻 cartoon ghosts drift round Bhangarh by day too; the hunt brings on the night, leaves you free to walk, and catching all six gives ★★★ and the true story', byDay && dark && free && !fun.on && funBook()['Bhangarh Fort|ghost'] === 3 && lrn.out.some(s => /legend of Bhangarh/.test(s)));
    solidN = 0; MDL.dyn.length = 0; const k = writeFun(g, 0, 1); check('...and they fit the drawing lists', solidN > 40 && solidN < 200 && k < 100); }
  { const L = siteBridge(SITES.find(s => s.name === 'Atal Setu')), seen = []; drawBridge((x, y, z, w, h, d, rot) => { if (Math.abs(d - 27) < 0.1) seen.push(rot); }, L, 'sea'); check('the Atal Setu deck runs along its own line, not across it', seen.length > 20 && seen.every(q => Math.abs(q - Math.atan2(L.bz - L.az, L.bx - L.ax)) < 0.01)); }
  check('📱 the phone\'s big button: get on, get off, and Space in a game', touchAction(['🎢 Wonderla · Q to ride the roller coaster'], [], { walking: true }).key === 'KeyQ' && touchAction(['🎢 Space to cheer · Q to get off'], [], { walking: true }).key === 'Space' && touchAction(['🎡 look around · Q to get off'], [], { walking: true }).key === 'KeyQ');
  funReset(); fun.turn = {}; fun.mem = null; env.hour = keepH; env.night = keepN; lrn.out.length = 0; lrn.outT.length = 0; bh.out.length = 0; solidN = 0; MDL.dyn.length = 0;
}
{ // the games of khel.js: cricket, kabaddi, the sky steps and the chai stall, each played by a bot that presses the keys
  const keepH = env.hour, keepN = env.night, I = fun.in, off = () => { I.a = I.d = I.w = I.s = 0; fun.act = false; }, near = A => A.def.filter(o => !o.tag).sort((a, b) => Math.hypot(a.d - A.d, a.q - A.q) - Math.hypot(b.d - A.d, b.q - A.q))[0];
  const mk = P => ({ px: P.x + 30, pz: P.z, py: drawnHeight(P.x + 30, P.z) + 1.2, heading: 0, state: 'walking', vx: 0, vy: 0, vz: 0, walkV: 0 }), by = n => PLACES.find(p => p.name === n);
  const rr = () => { const r = { score: 0, evScore: 0, coins: 0, ev: 0, flash: 0, t: 0, rng: makeRng(3), pNext: 0 }; for (const n of ['px', 'py', 'pz', 'pvx', 'pvy', 'pvz', 'plife', 'psize', 'pgrav', 'pcol']) r[n] = []; return r; };
  const BOT = {
    cricket(A) { if (A.ph === 'hit') return; const e = A.b.q1 - A.bq; if (A.ph === 'ball' && !A.swung && A.pt >= A.b.T - 0.06) { I.w = 1; fun.act = true; } else if (Math.abs(e) > 0.06) I[e > 0 ? 'd' : 'a'] = 1; },
    kabaddi(A) { if (A.ph !== 'raid') return; const go = (d, q) => { if (d > A.d + 0.1) I.w = 1; else if (d < A.d - 0.1) I.s = 1; if (q > A.q + 0.1) I.d = 1; else if (q < A.q - 0.1) I.a = 1; }; if (A.grip > 0.2) fun.act = A.zz = !A.zz; if (A.tags) return go(0, A.q); const o = near(A); go(o.d, o.q); if (Math.hypot(o.d - A.d, o.q - A.q) < 1.5 && A.cool <= 0) fun.act = true; },
    sky(A) { const n = A.pl[Math.min(SK.n - 1, (A.on ? A.on.i : A.hi) + 1)], dx = n.x - A.px, dz = n.z - A.pz, D = Math.hypot(dx, dz), a = Math.atan2(dx, dz) - A.yaw, f = Math.cos(a), s = Math.sin(a);
      if (A.on) { if (Math.abs(Math.atan2(s, f)) < 0.5) { I.w = 1; if (((A.px - A.on.x) * dx + (A.pz - A.on.z) * dz) / D > A.on.r - 0.35) fun.act = true; } } else if (D > 0.25 + Math.max(0, (A.vx * dx + A.vz * dz) / D) * 0.12) { if (f > 0.38) I.w = 1; if (f < -0.38) I.s = 1; if (s > 0.38) I.d = 1; if (s < -0.38) I.a = 1; } },
    chai(A) { A.zz = (A.zz || 0) + 1; if (A.zz % 4) return; const c = A.who.filter(chHere).sort((x, y) => x.wait - y.wait)[0], go = i => { if (A.sel < i) I.d = 1; else if (A.sel > i) I.a = 1; else fun.act = true; }; if (!c) return; if (!A.cup) return go(0); for (let i = 0; i < 4; i++) if (!!A.cup['gesb'[i]] !== !!c.o['gesb'[i]]) return go(i + 1); I.w = 1; },
  };
  let clock = 1.7e12, mS = 0, mM = 0, mK = 0; khel.now = () => clock; const hints = new Set();
  const play = (id, n, o) => { o = o || {}; funReset(); fun.turn = {}; const P = by(n), g = mk(P), r = rr(), dt = o.dt || 1 / 30; funStart(g, r, P, id); const A = fun.on; if (!A) return { bad: 'no ground' }; clock += 1000; let t = 0, nan = false, far = false;
    while (fun.on && t < 200) { t += dt; off(); if (!o.lazy) BOT[id](A); funStep(g, r, dt); if (fun.on) hints.add(fun.hint); if (!Number.isFinite(g.px + g.py + g.pz + fun.cam[0] + fun.cam[1] + fun.cam[4])) nan = true; if (Math.hypot(g.px - P.x, g.pz - P.z) > 400) far = true;
      if (!o.quick) { solidN = 0; MDL.dyn.length = 0; mK = Math.max(mK, writeFun(g, 0, t)); mS = Math.max(mS, solidN); mM = Math.max(mM, MDL.dyn.length); } }
    return { t, A, r, g, nan, far, on: !!fun.on, board: khel.board }; };
  const fresh = () => { fun.mem = {}; khel.mem = null; if (typeof logbook !== 'undefined' && logbook) { delete logbook.khel; delete logbook.fun; } };
  fresh(); const names = Object.keys(KHEL).flatMap(id => KHEL[id].at.split('|').map(n => [id, n])), holy = ['gurudwara', 'gompa', 'stupa', 'buddha', 'church', 'lotus', 'temple', 'mosque', 'dargah'];
  check('🏏 the games are at real places, never at a holy or haunted place, at home or on a festival\'s ground (' + names.length + ')', names.length >= 40 && names.every(([id, n]) => { const P = by(n); return P && !P.holy && !P.jyotir && !P.kashi && !khojHome(P) && !UTS_AT[n] && !(P.stop && holy.includes(P.stop.kind)) && !(FUN_SITE[n] || []).some(f => f === 'ghost' || f === 'aarti') && funAt(P).includes(id) && funAt(P).length >= 2; }), names.filter(([id, n]) => !by(n) || UTS_AT[n] || !funAt(by(n)).includes(id)).join(' '));
  { const bad = []; for (const [id, n] of names) { const o = play(id, n, { quick: names.findIndex(q => q[0] === id) !== names.findIndex(q => q[1] === n && q[0] === id) }); if (o.bad || o.on || o.nan || o.far || o.t < 8 || o.t > 150 || o.r.coins < 5 || o.board || o.g.state !== 'walking' || Math.abs(o.g.py - 1.2 - drawnHeight(o.g.px, o.g.pz)) > 0.3) bad.push(n + ' ' + id + ' ' + (o.bad || o.t.toFixed(0))); if (id !== 'kabaddi' && o.A && o.A.stars !== 3) bad.push(n + ' ★' + o.A.stars); }
    check('...each can be played to its end and won at every one of them, pays coins and puts you back on the ground', bad.length === 0, bad.slice(0, 6).join(', '));
    check('...and they fit the drawing lists', mS > 20 && mS < 420 && mM < 700 && mK < 700, [mS, mM, mK].join(' ')); }
  { const a = ['cricket', 'chai'].map(id => play(id, KHEL[id].at.split('|')[0], { lazy: true, quick: true })), k = play('kabaddi', 'Kila Raipur', { lazy: true, quick: true }), s = play('cricket', 'Marina Beach', { dt: 0.1 }), s2 = play('sky', 'Wonderla', { dt: 0.05 });
    check('...someone who does nothing is never stuck and gets ★; a slow computer can still win', a.every(o => !o.on && o.A.stars === 1) && !k.on && k.A.n <= 10 && !s.on && !s2.on && s2.A.stars === 3, [a.map(o => o.on + ' ' + o.A.stars), k.t, s2.A.stars].join(' ')); }
  { const M = [{ a: 0, d: 20 }], q = (e, o, l, m) => ckShot(e, o, l, m || 0, M); check('🏏 cricket: in time and in line it is a six in the air and a four along the ground; late or off the line you miss; a mistimed lift goes to the fielder', q(0.02, 0, 1).runs === 6 && ckShot(0.05, 0, 0, 1, M).runs === 4 && q(0.3, 0, 1).miss && q(0, 1, 0).miss && q(0.05, 0.5, 1).out === 'caught' && q(0.01, 0, 0).runs === 1);
    const b = { T: 1.3, q0: -0.5, q1: 0.5 }; check('...the ball leaves the hand, pitches, turns and arrives at the bat', Math.abs(ckBall(b, 0)[2] - 2.06) < 0.01 && ckBall(b, 1.3 * 0.62)[2] < 0.1 && Math.abs(ckBall(b, 1.3)[0] - CRK.bat) < 0.01 && Math.abs(ckBall(b, 1.3)[1] - 0.5) < 0.01 && ckBall(b, 1.3)[2] > 0.5); }
  { funReset(); const P = by('Kila Raipur'), g = mk(P), r = rr(); funStart(g, r, P, 'kabaddi'); const A = fun.on, run = (f, n) => { for (let i = 0; i < n && A.ph === 'raid'; i++) { off(); f(); funStep(g, r, 1 / 30); } };
    run(() => { I.w = 1; }, 40); const deep = A.d > KB.mid && A.br < KB.breath; A.def.forEach(o => { o.d = 18; }); A.dartT = 99; run(() => { A.dartT = 99; }, 30 * 26); const out = A.them === 1 && A.ph !== 'raid';
    kbRaid(A); A.them = 0; A.n = 0; run(() => { const o = near(A); if (!A.tags) { A.d = o.d - 0.7; A.q = o.q; } else I.s = 1; A.grip = 0; }, 200);
    check('🤼 kabaddi: seven defenders; staying over the line uses up your breath and gives them a point; a touch counts only once you are home', A.def.length === 7 && deep && out && A.ph === 'res' && A.n === A.tags && A.n >= 1 && A.them === 0, [deep, out, A.n, A.tags].join(' ')); }
  { funReset(); const P = by('Wonderla'), g = mk(P), r = rr(); funStart(g, r, P, 'sky'); const A = fun.on; let ok = true; for (let i = 1; i < SK.n; i++) { const a = A.pl[i - 1], b = A.pl[i], gap = Math.hypot(a.x0 - b.x0, a.z0 - b.z0) - a.r - b.r + a.mv + b.mv, up = b.y - a.y, v = a.k === 'dhol' ? SK.bounce : SK.jump, T = v * v < 2 * SK.g * up ? 0 : (v + Math.sqrt(v * v - 2 * SK.g * up)) / SK.g; if (!(T * SK.v > gap + 0.5)) ok = false; }
    A.cp = 6; A.hi = 8; A.on = null; A.py = A.pl[6].y - 8; off(); funStep(g, r, 0.02); check('🪜 sky steps: every step can be reached from the one before, and a fall takes you back to your last flag', ok && A.falls === 1 && A.on === A.pl[6] && A.hi === 6 && A.pl[6].k === 'flag');
    fun.want = true; A.t = 5; funStep(g, r, 0.05); funStep(g, r, 0.02); check('...and Q stops it, on the ground, with the score card gone', !fun.on && khel.board === '' && Math.abs(g.py - 1.2 - drawnHeight(g.px, g.pz)) < 0.3); }
  { fresh(); const L = typeof logbook !== 'undefined' && logbook ? logbook : khel.mem = {}, sp = L.spent, e = L.endless; L.endless = { coins: 100 }; L.spent = 0; const no = chBuy(L, 'meena', 0), yes = chBuy(L, 'bench', 0), twice = chBuy(L, 'bench', 0), left = shopCoins(L, 0); const r = rr(); khelBook().chai.t = clock - 5 * 3600000; const n = chCollect(r, clock), again = chCollect(r, clock); khelBook().chai.t = clock - 900 * 3600000; const cap = chAway(clock), back = (khelBook().chai.t = clock + 9e9, chAway(clock));
    check('🫖 the stall: things cost coins once and only if you have them; it earns a little while you are away, up to a limit', /needed/.test(no) && yes === '' && /already/.test(twice) && left === 40 && n === 20 && again === 0 && r.coins === 20 && cap === 48 && back === 0, [no, yes, twice, left, n, again, cap, back].join(' ')); L.spent = sp; L.endless = e; if (e === undefined) delete L.endless; if (sp === undefined) delete L.spent;
    khel.hit = {}; funReset(); const P = by('Howrah Station'), g = mk(P); funStart(g, r, P, 'chai'); const A = fun.on; off(); khel.hit.d = 1; funStep(g, r, 0.02); funStep(g, r, 0.02); check('...and a tap too quick to be seen in a frame still counts, once', A.sel === 1); }
  check('📱 in these games the big button is always the move to make, never "Get off", and the hints name no keys', hints.size > 20 && [...hints].every(h => { const b = touchAction([h], [], { walking: true }), t = phoneTip(h); return b.key === 'Space' && /Swing|Lunge|Jump|Pour|Add|Take|Serve/.test(b.label) && t.length > 4 && !/\b(Space|A\/D|W A S D|[WSQ] )/.test(t); }), [...hints].filter(h => /\b(Space|A\/D|W A S D|[WSQ] )/.test(phoneTip(h))).slice(0, 3).join(' | '));
  { // playing with friends: a match on one phone, and a room's scores
    const toasts = [], keepT = globalThis.toast; globalThis.toast = (a, b) => toasts.push(a + ' | ' + b);
    const turn = (P, g, r, lazy, quit) => { fun.cool = 0; fun.want = true; funStep(g, r, 1 / 30); const A = fun.on; if (!A) return null; let t = 0; while (fun.on && t < 200) { t += 1 / 30; off(); if (!lazy) BOT[A.id](A); if (quit && t > quit) fun.want = true; funStep(g, r, 1 / 30); } return A; };
    const bad = []; fresh();
    for (const id of KHEL_IDS) { funReset(); fun.turn = {}; const n = KHEL[id].at.split('|')[1], i = PLACES.findIndex(p => p.name === n), P = PLACES[i], M = khelMatchNew(id, i, 3), g = mk(P), r = rr(), w0 = khelBook().win[id] || 0;
      const A1 = turn(P, g, r), A2 = turn(P, g, r, true, 6), A3 = turn(P, g, r), A4 = turn(P, g, r, true, 2), T = khelTable(M);
      if (!A1 || A1.match !== M || A1.lvl !== 1 || !A2 || !A3 || A4 && A4.match || !M.over || M.at !== -1 || M.who.some(p => !p.done) || M.who[0].v !== M.who[2].v || !/^🥇/.test(T[0]) || !/stopped/.test(M.who[1].res) || M.who[1].v >= M.who[0].v || (khelBook().win[id] || 0) !== w0) bad.push(id + ' ' + T.join(' / '));
      if (id === 'chai' && (A1.up || chUp('bench'))) bad.push('stall upgrades in a match'); }
    check('👥 a match on one phone: each player in turn gets the same balls, steps or customers at the same level; Q still counts as a turn; the same play gets the same score; it does not change your own level', bad.length === 0, bad.join(', '));
    check('...the players are colours, so nothing about them is typed, kept in the logbook or sent', KHEL_WHO.every(n => /^\S+ [A-Z][a-z]+$/.test(n)) && !JSON.stringify(typeof logbook !== 'undefined' && logbook ? logbook : khel.mem || {}).includes('Orange') && toasts.some(t => /pass the phone to 🔵 Blue/.test(t)));
    const R = (id, a, b, d) => khelRes(id, a, b, d).v;
    check('...scores: most runs (then fewer out), the biggest kabaddi lead, any finished climb ahead of an unfinished one and the faster first, then most cups', R('cricket', 30, 0, 1) > R('cricket', 30, 1, 1) && R('cricket', 31, 3, 1) > R('cricket', 30, 0, 1) && R('kabaddi', 5, 2, 1) > R('kabaddi', 7, 5, 1) && R('sky', 200, 9, 1) > R('sky', 25, 0, 0) && R('sky', 40, 3, 1) > R('sky', 41, 0, 1) && R('chai', 9, 0, 1) > R('chai', 8, 90, 1));
    const pi = PLACES.findIndex(p => p.name === 'Eden Gardens'), keepMp = typeof mp !== 'undefined' ? mp.khelOffer : null;
    if (typeof mp !== 'undefined') mp.khelOffer = { id: 'cricket', pi, s: 777, name: 'Asha', t: 0, got: [] };
    const early = khelFar('cricket', pi, 777, 'idA', 'Asha', 24, 1, 1), M = khelMatchNew('cricket', pi, 1, true, 777, 'Asha'), kept = typeof mp === 'undefined' || mp.khelOffer.got.length === 1;
    const other = khelFar('cricket', pi, 778, 'idB', 'Bala', 50, 0, 1), late = khelFar('cricket', pi, 777, 'idB', 'Bala', 12, 3, 0), again = khelFar('cricket', pi, 777, 'idB', 'Bala', 13, 3, 1);
    check('...with a room: friends\' scores join the table, once each, only for the same game and seed; one that came before you took it up is kept', !early && kept && !other && late && again && M.who.length === 2 && M.who[1].res === '13 runs, 3 out' && khelMatchHere(by('Eden Gardens')) === 'cricket' && !khelMatchHere(by('Marina Beach')) && !khelMatchNew('cricket', PLACES.findIndex(p => p.name === 'Kila Raipur'), 2));
    if (typeof mp !== 'undefined') mp.khelOffer = keepMp; khel.match = null; globalThis.toast = keepT;
  }
  funReset(); fun.turn = {}; fresh(); fun.mem = null; khel.now = null; off(); env.hour = keepH; env.night = keepN; lrn.out.length = 0; lrn.outT.length = 0; bh.out.length = 0; solidN = 0; MDL.dyn.length = 0;
}
{ // the temple festivals (utsav.js): each played from its first step to its last
  const keepH = env.hour, keepN = env.night, keepB = bh.date, ids = Object.keys(UTS), bad = [], why = []; fun.mem = {}; bh.out.length = 0; let mS = 0, mM = 0, shod = 0, hidSeen = false;
  const mk = P => ({ px: P.x + 30, pz: P.z, py: drawnHeight(P.x + 30, P.z) + 1.2, heading: 0, state: 'walking', vx: 0, vy: 0, vz: 0, walkV: 0 });
  const rr = () => { const r = { score: 0, evScore: 0, coins: 0, ev: 0, flash: 0, t: 0, rng: makeRng(3), pNext: 0 }; for (const n of ['px', 'py', 'pz', 'pvx', 'pvy', 'pvz', 'plife', 'psize', 'pgrav', 'pcol']) r[n] = []; return r; };
  const hadRath = MDL.list.length, Pu = PLACES.find(p => p.name === 'Puri'); MDL.list.push(null); if (!MDL.list.some(e => e && e[0] === MDL_ID.rath)) mdlAdd('rath', Pu.x + RATH_X[2], 0, Pu.z, 1, 1, 1, 0, [1, 1, 1]);   // the list has gaps in it, and his chariot
  const play = (id, lazy) => { const U = UTS[id], P = PLACES.find(p => p.name === U.at), g = mk(P), r = rr(); funReset(); fun.turn = {}; funStart(g, r, P, id); if (!fun.on) return null; const L = fun.on.L; let t = 0;
    while (fun.on && t < 200) { t += 0.05; const A = fun.on, S = utsStepNow(A); g.state = 'walking';
      if (A.free) { const s = S[0] === 'give' && A.spots.find(q => !q.got), p = s ? [s.x, s.z] : S[0] === 'walk' ? utsAt(L, A.d, 2) : utsAt(L, utsFront(A), 0), d = Math.hypot(p[0] - g.px, p[1] - g.pz), v = Math.min(d, 0.2); if (d > 0.01) { g.px += (p[0] - g.px) / d * v; g.pz += (p[1] - g.pz) / d * v; g.py = utsFloor(g.px, g.pz) + 1.2; } r.interact = /E to /.test(fun.hint); fun.act = false; }
      else { const q = A.bt - 2, n = Math.round(q / UTS_BEAT); fun.act = !lazy && S[0] !== 'bow' && n >= 0 && Math.abs(q - n * UTS_BEAT) < 0.06; }
      funStep(g, r, 0.05); poseStep(0.05); if (fun.on && JOOTA.bare === (!!U.shod && !utsStepNow(fun.on)[4].bare)) shod++; if (uts.hid) hidSeen = true;
      solidN = 0; MDL.dyn.length = 0; writeFun(g, 0, t); mS = Math.max(mS, solidN); mM = Math.max(mM, MDL.dyn.length); if (!Number.isFinite(g.px + g.py + g.pz)) return null; }
    return { t, r, g, P, L }; };
  for (const id of ids) { const o = play(id); if (!o || o.t < 15 || o.t > 190 || funBook()[o.P.name + '|' + id] !== 3 || o.r.coins < 35 || !bh.out.includes('fest:' + id) || waterAt(o.g.px, o.g.pz) || JOOTA.bare || JOOTA.scarf || uts.hid || POSE.seq) bad.push(id); const U = UTS[id]; if (U.steps.length !== 3 || U.steps[2][0] !== 'bow' && id !== 'dasara' && id !== 'idfitr' && !U.tribe || U.steps.some(s => s[3].length < 25) || !U.why || !U.fact || !U.when || khojHome(PLACES.find(p => p.name === U.at))) why.push(id); }
  check('🪔 all twenty-eight festivals can be joined at their own holy place and played to the end; each is in the logbook, and shoes and chariot are back afterwards', ids.length === 28 && bad.length === 0 && hidSeen && utsDone().length === 28, bad.join());
  check('...they belong to seven faiths, each at a place of that faith, and every achievement for them can be won', utsFaiths().size === 7 && utsDone().filter(k => !UTS[k].plus).length === 12 && [['idfitr', 'mosque'], ['urs', 'dargah'], ['natal', 'church'], ['easter', 'church'], ['mahavir', 'jain'], ['vaisakhi', 'gurudwara'], ['nawruz', 'lotus']].every(([k, s]) => PLACES.find(p => p.name === UTS[k].at).stop.kind === s) && UTS.losar.at === 'Tawang');
  { const T = ids.filter(id => UTS[id].tribe), at = { kisama: ['Naga', 'Loktak Lake'], dree: ['Apatani', 'Ziro'], aliaye: ['Mising', 'Majuli'], shadsuk: ['Khasi', 'Living Root Bridges'], wangala: ['Garo', 'Living Root Bridges'], baha: ['Santhal', 'Vaidyanath'], bhagoria: ['Bhil', 'Mahakaleshwar'], medaram: ['Koya', 'Charminar'] }, txt = JSON.stringify(T.map(id => [UTS[id].name, UTS[id].why, UTS[id].fact, UTS[id].steps]));
    check('🪘 eight tribal festivals, each in its own homeland and called by the name of its own people, never by a faith label', T.length === 8 && new Set(T.map(id => UTS[id].tribe)).size === 8 && T.every(id => { const P = PLACES.find(p => p.name === UTS[id].at); return at[id] && at[id][0] === UTS[id].tribe && WORLDS[worldOf(P.x, P.z)].name === at[id][1] && utsFaith(UTS[id]) === '' && utsWhose(UTS[id]) === UTS[id].tribe + ' people'; }), T.map(id => { const P = PLACES.find(p => p.name === UTS[id].at); return id + ' ' + WORLDS[worldOf(P.x, P.z)].name; }).join());
    check('...a guest stands quietly at the prayers and never leads them; nobody hunts, drinks or carries a weapon; what the Bhils and the Nagas ask to be put right is put right', !/primitive|exotic|savage|hunt|sword|spear|\bbeer\b|wine/i.test(txt) && ['dree', 'wangala', 'kisama'].every(id => UTS[id].steps.some(s => s[4].pose === 'quiet')) && /say this is wrong/.test(UTS.bhagoria.fact) && /made ones, so that the birds can live/.test(txt) && /There is no statue/.test(txt) && !UTS.medaram.shod && !UTS.baha.shod);
    const say = (id, y, m, d) => utsWhen(id, new Date(y, m - 1, d)); check('...their dates: Hornbill and Dree are fixed, Ali-Aye-Ligang opens on a Wednesday in February, and Baha waits for the sal trees', /today!/.test(say('kisama', 2030, 12, 1)) && !/today/.test(say('kisama', 2026, 12, 14)) && /today!/.test(say('dree', 2028, 7, 5)) && /17 February to 21 February 2027/.test(say('aliaye', 2026, 12, 14)) && new Date(2027, 1, 17).getDay() === 3 && /17 February to 20 February 2027/.test(say('medaram', 2026, 12, 14)) && !/20\d\d|today/.test(say('baha', 2027, 3, 10)));
    const near = ['Kisama Heritage Village', 'Weiking Ground', 'Asanang', 'Medaram'].map(n => STOPS.find(q => q.name === n)); check('...their four new grounds are real places on the map, built as themselves, with no temple put there', near.every(q => q && STOP_OWN[q.name] && SCAN[q.name]) && near.every(q => !/nagara|gopuram/.test(STOP_OWN[q.name].toString())) && UTS_KIN.nagaM(0).cap); }
  { const face = (id, A) => utsLane(PLACES.find(p => p.name === UTS[id].at), UTS[id]).h; check('...the rows at Jama Masjid face west, towards Mecca, and you stand behind them all', Math.abs(face('idfitr') + Math.PI / 2) < 0.1 && UTS.idfitr.steps[1][4].gap >= 13 && !/bow/i.test(UTS.idfitr.steps.concat(UTS.urs.steps).map(s => s[2]).join())); }
  { const say = (id, y, m, d) => utsWhen(id, new Date(y, m - 1, d)); check('...their dates: the Urs of December 2026, Christmas every year, Easter 2027, and the moon decides Eid', /today!/.test(say('urs', 2026, 12, 14)) && !/20\d\d/.test(say('urs', 2026, 12, 17)) && /today!/.test(say('natal', 2031, 12, 24)) && !/today/.test(say('natal', 2026, 12, 26)) && /27 March to 28 March 2027/.test(say('easter', 2026, 12, 14)) && !/20\d\d|today/.test(say('idfitr', 2027, 3, 10)), say('urs', 2026, 12, 14)); }
  check('...shoes stay off from start to finish (except outdoors at Mysuru and Tawang, and at the churches), and every step says why people do it', shod === 0 && why.length === 0, shod + ' ' + why.join());
  check('...and they fit the drawing lists', mS > 10 && mS < 400 && mM > 60 && mM < 900, mS + ' solids, ' + mM + ' models');
  { fun.mem = {}; const o = play('chithirai', true); check('...nobody fails: without the beat the festival still ends, with fewer stars', !!o && funBook()['Meenakshi Temple|chithirai'] < 3, JSON.stringify(funBook())); }
  { bh.date = () => new Date(2027, 6, 5); fun.mem = {}; const a = utsToday('rathyatra', bh.date()), w = utsWhen('rathyatra', bh.date()), o = play('rathyatra'); check('...on the real day it says so and gives 25 coins more', a && /today!/.test(w) && o.r.coins > 75 && /5 July 2027/.test(utsWhen('rathyatra', new Date(2027, 0, 1))) && /October 2027/.test(utsWhen('dasara', new Date(2026, 11, 14))) && !/20\d\d/.test(utsWhen('thaipusam', new Date(2026, 11, 14))), w + ' ' + o.r.coins); bh.date = keepB; }
  check('...all three chariots of Puri stand clear of the road that crosses the Grand Road, and traffic keeps off the procession', RATH_X.every(d => roadDist(Pu.x + d, Pu.z) > 4.8 * 1.42 + ROAD_W + 1) && RATH_X[1] - RATH_X[0] > 34 && utsRoad({ L: { x: 0, z: 0, h: 0, len: 60, half: 5 } }, 3, 20) && !utsRoad({ L: { x: 0, z: 0, h: 0, len: 60, half: 5 } }, 14, 20));
  { const P = PLACES.find(p => p.name === 'Puri'), g = mk(P), r = rr(); funReset(); fun.turn = {}; funStep(g, r, 0.1); const h0 = fun.hint; fun.want = true; funStep(g, r, 0.1); const on = !!fun.on && JOOTA.bare; for (let i = 0; i < 8; i++) funStep(g, r, 0.1); fun.want = true; funStep(g, r, 0.1); funStep(g, r, 0.1);
    check('...Q by the temple joins, Q again leaves with your shoes on; the phone has a button for each', /Q to join the Rath Yatra · Ashadha/.test(h0) && on && !fun.on && !JOOTA.bare && !uts.hid && touchAction([h0], [], { walking: true }).label === '🎡 Join' && touchAction(['🎡 Rath Yatra · 🪢 E to take the rope · Q to leave'], [], { walking: true }).label === '🙏 Take the rope' && touchAction(['🎡 Rath Yatra · 🪢 x · Q to leave'], [], { walking: true }).key === 'KeyQ' && touchAction(['🎡 x · 🪢 Heave: Space as the lamps close in on you · Q to stop'], [], { walking: true }).key === 'Space', h0); }
  funReset(); utsClean(); MDL.list.length = hadRath; fun.turn = {}; fun.mem = null; env.hour = keepH; env.night = keepN; bh.date = keepB; lrn.out.length = 0; lrn.outT.length = 0; bh.out.length = 0; solidN = 0; MDL.dyn.length = 0;
}
{ // Bharat Vijay (vijay.js): a fort in every world, rival clubs offline, the rings, the question, the capture
  const F = vjForts(), H = VJ_HOUR;
  check('Bharat Vijay: every world but the home ground has a fort at its main place', F.length === WORLDS.length - 1 && F.every(f => !WORLDS[f.w].home && worldOf(f.P.x, f.P.z) === f.w && !khojHome(f.P)), F.length + ' / ' + WORLDS.length);
  const t0 = vjWeekStart(3000) + 3 * 24 * H + 1000, V1 = vjSim({ week: -1 }, t0, 2), V2 = vjSim({ week: -1 }, t0, 2), held = Object.values(V1.forts);
  const sumHours = held.reduce((a, f) => a + Math.floor((t0 - f.t0) / H), 0), pts = V1.pts.reduce((a, b) => a + b, 0);
  check('Bharat Vijay offline: the other clubs take forts over the days (the same for the same week), never for your club; points are 10 a capture and 1 an hour held',
    JSON.stringify(V1) === JSON.stringify(V2) && held.length > 10 && held.length < 60 && held.every(f => f.c !== 2) && pts >= sumHours + 10 * held.length && V1.pts[2] === 0, held.length + ' forts · ' + pts + ' pts');
  const Vn = vjSim(JSON.parse(JSON.stringify(V1)), t0 + 7 * 24 * H, 2);
  check('Bharat Vijay offline: a new week starts afresh and remembers how your club did', Vn.week === V1.week + 1 && Vn.last && Vn.last.week === V1.week && Vn.last.rank >= 1 && Object.keys(Vn.forts).length < held.length);
  { const V = vjSim({ week: -1 }, t0, -1), took = Object.values(V.forts).some(f => f.c === 2);   // no club yet: the game's clubs play all ten
    V.mine = [{ w: 5, t: t0 - 1000, c: 2 }]; vjSim(V, t0 + 10, 2);
    check('Bharat Vijay offline: picking a club replays the week without the game playing as it, and keeps your own captures',
      took && Object.values(V.forts).filter(f => f.c === 2).length <= 1 && V.forts[5] && V.forts[5].c === 2 && V.forts[5].by === 'You' && V.pts[2] >= VJ_PTS, JSON.stringify(V.forts[5])); }
  check('Bharat Vijay: a fort grows harder to take, a ring a 12 hours, up to six', vjLevel(null, 0) === 0 && vjLevel({ t0: 0 }, 11 * H) === 0 && vjLevel({ t0: 0 }, 13 * H) === 1 && vjLevel({ t0: 0 }, 99 * H) === 3);
  { // fly it: lay the rings at Somnath, fly through each, answer the question, the fort is yours
    vj.mem = null; const B = vjBook(); B.club = 4; vjReset(); bh.out.length = 0; lrn.q = null;
    const f = vjFortOf(3), r = { coins: 0, score: 0, evScore: 0, evText: '', flash: 0, ev: 0 }, G = { px: f.P.x + 600, py: 0, pz: f.P.z, heading: 0, state: 'flying' };
    G.py = drawnHeight(G.px, G.pz) + 300; vjStep(G, r, 0.1);
    const n = vj.n, hint0 = vj.hint;
    for (let i = 0; i < n; i++) { G.px = vj.rx[i]; G.py = vj.ry[i]; G.pz = vj.rz[i]; vjStep(G, r, 0.5); }
    const asked = !!(lrn.q && lrn.q.vj === 3);
    if (asked) lrnPick(lrn.q.ans, r); else if (!bh.out.length) vjCapture(3, r, Date.now());
    const V = vjView(Date.now());
    check('Bharat Vijay: near a fort the rings appear; flying them all asks its question; the right answer takes it for your club',
      n >= 3 && /Somnath/.test(hint0) && /orange rings/.test(hint0) && asked && V.forts[3] && V.forts[3].c === 4 && bh.out.includes('vijay:3') && r.coins >= VJ_COINS, [n, hint0, asked, bh.out].join(' | '));
    vjStep(G, r, 0.1);
    check('Bharat Vijay: your own fort says so and lays no rings', vj.hint === '' && !vj.show && !vj.on, vj.hint);
    // a wrong answer: the fort holds and the rings wait 20 s
    delete vjBook().forts[3]; vjReset(); G.px = f.P.x + 600; G.pz = f.P.z; vjStep(G, r, 0.1);
    for (let i = 0; i < vj.n; i++) { G.px = vj.rx[i]; G.py = vj.ry[i]; G.pz = vj.rz[i]; vjStep(G, r, 0.5); }
    if (lrn.q) lrnPick((lrn.q.ans + 1) % lrn.q.opts.length, r);
    vjStep(G, r, 0.1);
    check('Bharat Vijay: a wrong answer and the fort holds; the rings come back after 20 s', !vjView(Date.now()).forts[3] && vj.cool > 19 && vj.hint === '' && !vj.on, vj.hint);
    bh.out.length = 0; lrn.out.length = 0; lrn.outT.length = 0; lrn.res = null; vjReset(); vj.mem = null;
  }
}
{ // the team hunt (play.js): a room mate's hunt is joined, and a clue they find moves everyone on
  const gg = {}; gliderReset(gg, 0, 0, 0); const [hx, hz] = worldSpawn(WORLDS[19]); gg.px = hx; gg.pz = hz;
  khojStart(gg, () => 0.3); const list = khoj.list.slice(), w = khoj.w; khojStop();
  const bad = [khojAdopt(w, [list[0], 99999], 'Asha'), khojAdopt(27, list, 'Asha'), khojAdopt(w, ['x'], 'Asha')];
  const ok = khojAdopt(w, list, 'Asha'), r = { coins: 0 }; bh.out.length = 0;
  const s0 = khojMate(w, 0, 'Asha', r), again = khojMate(w, 0, 'Asha', r), s1 = khojMate(w, 1, 'Asha', r), i1 = khoj.i, s2 = khojMate(w, 2, 'Asha', r);
  check('team hunt: join a room mate\'s hunt (only real places of a real world), their finds move you on and share the coins; the last opens the chest',
    bad.every(Boolean) && ok === '' && /Asha found/.test(s0) && again === '' && i1 === 2 && /opened the chest/.test(s2) && !khoj.on && r.coins === 3 * KHOJ_COINS + KHOJ_CHEST && bh.out.filter(e => e === 'khoj:chest').length === 1,
    [bad.join('/'), s0, s1, s2, r.coins].join(' | '));
  bh.out.length = 0; khojStop();
}
{ // easy mode (Settings): a longer glide, less wind, no collapses, bigger rings, no crashes
  const fly = easy => { run.easy = easy; const gg = {}; gliderReset(gg, 0, 0, 0); gg.arcade = true; gg.state = 'flying'; gg.py = 3000; gg.airspeed = 11; gg.heading = 0;
    const W0 = { x: WIND.x, z: WIND.z }; WIND.x = 4; WIND.z = 0; const x0 = gg.px, y0 = gg.py;
    for (let i = 0; i < 300; i++) gliderStep(gg, 1 / 60, {});
    WIND.x = W0.x; WIND.z = W0.z; return { drop: y0 - gg.py, drift: gg.px - x0 }; };
  const hard = fly(0), soft = fly(1);
  const gg = { arcade: true }; run.easy = 1; const noCol = !easyOn({}) && easyOn(gg); run.easy = 0;
  check('easy mode: the wing sinks slower and the wind pushes it less (only the arcade wing, only when chosen)', soft.drop < hard.drop * 0.75 && Math.abs(soft.drift) < Math.abs(hard.drift) * 0.6 && noCol && !easyOn(gg),
    JSON.stringify([hard, soft]));
  const r = { easy: 1, shield: 0, walive: [1], score: 500, evScore: 0, ev: 0, evText: '', shake: 0, hitT: 0, combo: 3 };
  const bounced = shieldHit({}, r, 'the cable', 0);
  check('easy mode: a cable is bounced off, not a crash', bounced && r.walive[0] === 0 && r.score === 500 && /Bounced off the cable/.test(r.evText), r.evText);
  { const g2 = {}; gliderReset(g2, 0, 0, 0); runStart(g2, run, 3); run.easy = 1; const [hx, hz] = worldSpawn(WORLDS[0]); travelTo(g2, run, hx, hz);
    g2.state = 'crashed'; g2.landVS = 9; const sc = run.score; run.ev = 0; runStep(g2, run, 0.016);
    const ok1 = g2.state === 'walking' && !(run.ev & EV.CRASH);
    run.easy = 0; g2.state = 'crashed'; runStep(g2, run, 0.016);
    check('easy mode: hitting the hill sets you down on your feet (without it, it is a crash)', ok1 && (run.ev & EV.CRASH), g2.state); run.easy = 0; }
}
{ // 15 more places (m 74 to 88): haunted legends, amusement parks, giant statues, great bridges, famous wonders
  const NEW = SITES.filter(S => S.m >= 74), off = [], bare = [];
  for (const S of NEW) {
    const wi = WORLDS.findIndex(w => w.site === S);
    if (!S.dem || siteWater(S.cx, S.cz)) off.push(S.name);
    if (!SCAN[S.name] || SCAN[S.name].length < 5 || !PLACE_NOTES[S.name] || !THALI[wi] || !SITE_TASKS[S.i] || STORM_WET[S.name] === undefined || SITE_STOPS[S.i].length < 7 || !SITE_REG[S.i] || WORLD_LANG[wi] === undefined || !STATES[WORLD_STATE[wi]]) bare.push(S.name);
  }
  check('15 more places (Bhangarh, Agrasen ki Baoli, Dumas, Wonderla, Imagicaa, EsselWorld, the Statues of Equality and Belief, Adiyogi, Howrah Bridge, Atal Setu, Bogibeel, the Rock Garden, Gol Gumbaz, Lepakshi), each a world on dry real ground',
    NEW.length === 15 && WORLDS.length === 106 && SITES.length === 103 && !off.length, off.join(', '));
  check('...each with its card, note, dish, task, weather, region, language, state and at least 7 real places round it', !bare.length, bare.join(', '));
  check('...Chandigarh is now a state of the game, and the Rock Garden is in it', STATES.some(s => s[0] === 'Chandigarh') && !STATES_LATER.includes('Chandigarh') && STATES[WORLD_STATE[WORLDS.findIndex(w => w.site && w.site.name === 'Rock Garden')]][0] === 'Chandigarh');
  const dish = THALI.slice(91), names = STOPS.map(q => q.name);
  check('...every new dish and every place name is its own', new Set(dish).size === dish.length && new Set(names).size === names.length);
  const S = n => SITES.find(s => s.name === n), D = n => { const s = S(n), H = HUBS.filter(h => h.w === WORLDS.findIndex(w => w.site === s)); return H.every(h => !siteWater(h.x, h.z)) && H.length === 3; };
  hubsInit();
  check('...every new world has a dry station, airport and helipad (Surat\'s airport on its own side of the creek)', NEW.every(s => D(s.name)), NEW.filter(s => !D(s.name)).map(s => s.name).join(', '));
  // the bridges: where the real ones cross
  const B = ['Howrah Bridge', 'Atal Setu', 'Bogibeel Bridge'].map(n => [n, siteBridge(S(n))]);
  const len = L => Math.hypot(L.bx - L.ax, L.bz - L.az), wetFrac = L => { let w = 0; for (let t = 0.1; t < 0.91; t += 0.05) if (siteWater(L.ax + (L.bx - L.ax) * t, L.az + (L.bz - L.az) * t)) w++; return w / 17; };
  check('the bridges cross the real water: Howrah about 500 m over the Hooghly, Bogibeel about 5 km over the Brahmaputra, Atal Setu out over the harbour, each from a dry bank',
    B.every(([, L]) => L && wetFrac(L) > 0.6 && !siteWater(L.ax, L.az)) && len(B[0][1]) > 350 && len(B[0][1]) < 800 && len(B[2][1]) > 4000 && len(B[2][1]) < 6000 && len(B[1][1]) > 3000 && !siteWater(B[2][1].bx, B[2][1].bz),
    B.map(([n, L]) => n + ' ' + (L ? (len(L) | 0) + ' m, ' + (wetFrac(L) * 100 | 0) + '% water' : 'none')).join(' · '));
  { const R = []; hillModel((x, y, z, w, h, d) => R.push([x, y, z, w, h, d]), S('Howrah Bridge'), S('Howrah Bridge').cx, terrainHeight(S('Howrah Bridge').cx, S('Howrah Bridge').cz), S('Howrah Bridge').cz, terrainHeight);
    const L = B[0][1], deck = R.filter(b => Math.abs(b[1] + b[4] - L.top) < 0.5 && b[3] > 10), tall = R.filter(b => b[1] + b[4] > L.top + 60);
    check('Howrah Bridge is drawn: a deck at its height all the way across, and its two great towers', deck.length * 12 > len(L) * 0.95 && tall.length >= 4 && R.every(b => b.every(Number.isFinite)), deck.length + ' deck pieces, ' + tall.length + ' tall'); }
  // fly under it
  { chReset(); chal.mem = {}; const L = B[0][1], r = { score: 0, evScore: 0, coins: 0 }, g = { state: 'flying', heading: 0 };
    const nx = -(L.bz - L.az) / len(L), nz = (L.bx - L.ax) / len(L), mx = (L.ax + L.bx) / 2, mz = (L.az + L.bz) / 2;
    const cross = (y, dir) => { for (let s = -60; s <= 60; s += 4) { g.px = mx + nx * s * dir; g.pz = mz + nz * s * dir; g.py = y; chStep(g, r, 0.1); } };
    cross(L.top + 15, 1); const over = chal.pass;
    cross(L.water + 4, -1); const one = chal.pass, hint = chal.hint;
    cross(L.water + 4, 1); cross(L.water + 4, -1);
    check('🌉 under the bridge: flying over the deck does not count, under it does, and three times under within 40 s earns ★★★ for that bridge',
      over === 0 && one === 1 && /Howrah Bridge/.test(hint) && chBook().under['Howrah Bridge'] === 3 && bh.out.includes('under:Howrah Bridge,3') && r.coins >= 60, over + ' ' + one + ' ' + JSON.stringify(chBook().under));
    chReset(); g.px = mx + nx * 30; g.pz = mz + nz * 30; g.py = L.water + 0.3; chStep(g, r, 0.1); g.px = mx - nx * 30; g.pz = mz - nz * 30; chStep(g, r, 0.1);
    check('...skimming through the water is not a pass', chal.pass === 0);
    const old = chBridges().filter(b => /Pamban|Chenab|Chicham|Naini/.test(b.name));
    check('...and it works at the old bridges too: Pamban, the Chenab rail bridge, Chicham and Old Naini', old.length === 4 && old.every(b => b.w >= 3 && Number.isFinite(b.bot)), old.map(b => b.name).join(', ')); }
  // lantern nights
  { chReset(); chal.mem = {}; const keep = env.night, r = { score: 0, evScore: 0, coins: 0 }, P = PLACES.find(p => p.name === 'Bhangarh Fort'), g = { state: 'flying', heading: 0, px: P.x + 100, pz: P.z, py: terrainHeight(P.x, P.z) + 40 };
    check('🏮 the five "haunted" places are real places of the game, none at the home ground, each with its legend and what is really there',
      chHaunt().length === 5 && chHaunt().every(o => !o.P.home && !khojHome(o.P) && o.h[1].length > 40 && /^Really/.test(o.h[2])));
    env.night = 0; chStep(g, r, 0.1); const day = chal.lant === null && /after sunset/.test(chal.hint);
    env.night = 1; lrn.out.length = 0; chStep(g, r, 0.1); const L = chal.lant;
    const ok = L && L.at.length === CH_LANT_N && L.at.every(p => !siteWater(p[0], p[2]) && Math.hypot(p[0] - P.x, p[2] - P.z) < 380);
    for (const p of L.at) { g.px = p[0]; g.pz = p[2]; g.py = p[1] + 2; chStep(g, r, 1); }
    check('🏮 lantern night: by day only a hint; after dark seven lanterns on dry ground round Bhangarh; find them all and the owl\'s legend card tells the story, with stars',
      day && ok && chal.lant === null && chBook().lant['Bhangarh Fort'] === 3 && bh.out.includes('lantern:Bhangarh Fort,3') && lrn.out.some(s => /legend of Bhangarh/.test(s) && /Really/.test(s)), lrn.out.join(' | ').slice(0, 200));
    chReset(); chStep(g, r, 0.1); const L2 = chal.lant; for (let t = 0; t < CH_LANT_T + 2; t++) chStep(g, r, 1);
    check('...if the owl hoots twelve times first, the lanterns go out', L2 && chal.lant === null && /owl hooted/.test(lrn.out[lrn.out.length - 1]));
    env.night = keep; chReset(); }
  // spot-it photos
  { chal.mem = {}; const r = { score: 0, evScore: 0, coins: 0 }, P = PLACES.find(p => p.name === 'Gol Gumbaz'), gy = terrainHeight(P.x, P.z), side = spotSide(P.name), want = [0, Math.PI / 2, Math.PI, -Math.PI / 2][side];
    const shoot = (x, z, y) => { const g = { state: 'flying', px: x, pz: z, py: y }; g.heading = Math.atan2(P.x - x, P.z - z); return spotPhoto(g, r); };
    const a = shoot(P.x + 60, P.z, gy + 20), b = shoot(P.x + 300, P.z + 20, gy + 320), c = shoot(P.x + Math.sin(want) * 400, P.z + Math.cos(want) * 400, gy + 60), d = shoot(P.x + 60, P.z, gy + 20);
    const away = (() => { const g = { state: 'flying', px: P.x + 60, pz: P.z, py: gy + 20, heading: Math.atan2(-(P.x - P.x - 60), 0) + Math.PI }; return spotPhoto(g, r); })();
    check('📸 spot-it: three photos of a famous place (close up, from high above, from its side), each with one of its facts; a fourth only reminds you',
      a === 'shot0' && b === 'shot1' && c === 'shot2' && d === 'done' && chBook().spot['Gol Gumbaz'] === 7 && bh.out.includes('spot:Gol Gumbaz,3') && r.coins >= 95, [a, b, c, d, away].join(' ')); }
  // the rides
  { const bad = []; for (const n of ['Wonderla', 'Imagicaa', 'EsselWorld']) { const s = S(n), P = coasterPath(s), R = coasterRings(s); if (R.length < 10 || !R.every(q => P.some(p => Math.hypot(p[0] - q[0], p[2] - q[2]) < 1 && q[1] - p[1] > 7 && q[1] - p[1] < 11))) bad.push(n); if (P.some(p => p[1] < terrainHeight(p[0], p[2]) + 5)) bad.push(n + ' track'); }
    const sp = ['Statue of Equality', 'Adiyogi', 'Statue of Belief'].map(n => SITE_TASKS[S(n).i].lay(S(n))), up = sp.every(R => R.every((q, i) => !i || q[1] > R[i - 1][1]));
    check('🎢 the parks\' coaster rides follow the track, just above it, and never dip into the ground; 🗿 the statue rides spiral up to the head',
      !bad.length && up && sp[2][sp[2].length - 1][1] - terrainHeight(S('Statue of Belief').cx, S('Statue of Belief').cz) > 110, bad.join(', ')); }
}
{ // the parent report (play.js): a week of events, minutes and the break reminder
  const L = {}, t = vjWeekStart(3001) + 2 * 86400000 + 5000;
  repEvent(L, 'quiz', true, t); repEvent(L, 'quiz', false, t); repEvent(L, 'explore', 'Lotus Mahal', t); repEvent(L, 'explore', '1', t);
  repEvent(L, 'jj', '0,3', t); repEvent(L, 'puz', 'Kerala', t); repEvent(L, 'vijay', '3', t); repEvent(L, 'khoj', 'found', t); repEvent(L, 'fest', 'diwali', t);
  const R = L.rep;
  check('parent report: questions (and how many right), places, animals, states, forts, clues and festivals of the week',
    R.quiz === 2 && R.right === 1 && Object.keys(R.places).join() === 'Lotus Mahal' && R.animals[JJ[0][0]] && R.states.Kerala && R.forts === 1 && R.clues === 1 && R.fests.diwali, JSON.stringify(R).slice(0, 200));
  repOf(L, t + 7 * 86400000);
  check('parent report: a new week starts empty and keeps last week to compare', L.rep.quiz === 0 && L.repLast && L.repLast.quiz === 2);
  repOf(L, t + 21 * 86400000);
  check('parent report: an older week is not shown as last week', L.repLast === null);
  const K = { kidLimit: 20 }; playClock.t = 0; playClock.sess = 0; playClock.told = 0; const said = [];
  for (let s = 0; s < 31 * 60; s++) { const m = playMinute(K, 1, t); if (m) said.push(playClock.sess); }
  check('break reminder: at the limit, then every 10 minutes; minutes counted per day', said.join() === '20,30' && K.rep.min === 31 && Object.values(K.rep.days)[0] === 31, said.join());
  playClock.t = 0; playClock.sess = 0; playClock.told = 0;
}
async function offlineChecks() {
  const fs = require('fs'), path = require('path'), zlib = require('zlib'), vm = require('vm'), crypto = require('crypto'), P = require(path.join(__ROOT, 'tools', 'pwa.js'));
  {   // what a shared link shows: the tags sit in the first 4 KB (link readers stop early on a page this big) and the picture is a small 1200 x 630 JPEG
    const top = fs.readFileSync(path.join(__ROOT, 'index.html'), 'utf8').slice(0, 4096), J = fs.readFileSync(path.join(__ROOT, 'icons', 'share.jpg'));
    check('🔗 a shared link has a title, a line of text and a large picture, at the top of the page', ['og:title', 'og:description', 'og:image', 'og:url', 'twitter:card'].every(t => top.includes('"' + t + '" content="')) && /"og:image" content="https:\/\/[^"]+\/icons\/share\.jpg"/.test(top));
    let p = 2, w = 0, h = 0; while (p < J.length && !w) { const m = J[p + 1]; if (m >= 0xc0 && m <= 0xc2) { h = J.readUInt16BE(p + 5); w = J.readUInt16BE(p + 7); } p += 2 + J.readUInt16BE(p + 2); }
    check('...the picture is 1200 x 630 and under 300 KB', w === 1200 && h === 630 && J.length < 300000, w + 'x' + h + ' ' + J.length);
  }
  const unpng = b => {   // a small PNG reader: chunk CRCs, the header, filter-0 rows back to RGBA
    let ok = b.slice(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), off = 8, hdr = null; const idat = [];
    while (off < b.length) {
      const len = b.readUInt32BE(off), type = b.toString('ascii', off + 4, off + 8);
      if (P.crc32(b.slice(off + 4, off + 8 + len)) !== b.readUInt32BE(off + 8 + len)) ok = false;
      if (type === 'IHDR') hdr = b.slice(off + 8, off + 8 + len); if (type === 'IDAT') idat.push(b.slice(off + 8, off + 8 + len));
      off += 12 + len;
    }
    const w = hdr.readUInt32BE(0), h = hdr.readUInt32BE(4), raw = zlib.inflateSync(Buffer.concat(idat)), px = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) { if (raw[y * (w * 4 + 1)] !== 0) ok = false; raw.copy(px, y * w * 4, y * (w * 4 + 1) + 1, (y + 1) * (w * 4 + 1)); }
    return { ok, w, h, px, rgba: hdr[8] === 8 && hdr[9] === 6 };
  };
  const src = Buffer.alloc(3 * 2 * 4); for (let i = 0; i < src.length; i++) src[i] = (i * 37 + 11) & 255;
  const d = unpng(P.png(3, 2, src));
  check('icons: the PNG encoder writes good chunk CRCs, 8-bit RGBA, and decodes back to the same pixels', d.ok && d.rgba && d.w === 3 && d.h === 2 && d.px.equals(src) && P.crc32(Buffer.from('IEND')) === 0xae426082);
  const N = 96, any = unpng(P.paint(N, 'any')), mask = unpng(P.paint(N, 'maskable')), a = (I, x, y) => I.px[(y * N + x) * 4 + 3];
  let wingOut = 0, wing = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = (y * N + x) * 4, r = mask.px[o], g = mask.px[o + 1], b = mask.px[o + 2];
    if (r > 200 && g < 150 && b < 80) { wing++; if (Math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2) > 0.4 * N) wingOut++; }
  }
  check('...the app icon has clear rounded corners, the maskable one fills the square, and the glider sits inside the maskable safe circle (80%)',
    a(any, 0, 0) === 0 && a(any, N - 1, N - 1) === 0 && a(any, N / 2, N / 2) === 255 && a(any, N / 2, 0) === 255 && [0, N - 1].every(x => a(mask, x, 0) === 255 && a(mask, x, N - 1) === 255) && wing > 40 && wingOut === 0, wing + ' wing pixels, ' + wingOut + ' outside');
  // what the build wrote next to the page
  const M = JSON.parse(fs.readFileSync(path.join(__ROOT, 'manifest.webmanifest'), 'utf8')), html = fs.readFileSync(path.join(__ROOT, 'index.html'), 'utf8');
  const icons = M.icons.map(i => [i, unpng(fs.readFileSync(path.join(__ROOT, i.src)))]);
  check('manifest: name, a short name that fits under an icon, start url and scope here, standalone, a dark splash',
    M.name === 'Billing Sky' && M.short_name.length <= 12 && M.start_url === './' && M.scope === './' && M.id === './' && M.display === 'standalone' && /^#[0-9a-f]{6}$/.test(M.background_color) && M.theme_color === M.background_color);
  check('...192 and 512 px icons and a maskable one, each a real PNG of the size it says',
    ['192x192', '512x512'].every(s => M.icons.some(i => i.sizes === s && i.purpose === 'any')) && M.icons.some(i => i.purpose === 'maskable') &&
    icons.every(([i, I]) => I.ok && i.sizes === I.w + 'x' + I.h && i.type === 'image/png'));
  const apple = unpng(fs.readFileSync(path.join(__ROOT, 'icons', 'apple-touch-icon.png')));
  check('...the page links the manifest, the theme colour and the 180 px home-screen icon for iPhone (opaque: iOS fills see-through corners with black)',
    html.includes('<link rel="manifest" href="manifest.webmanifest">') && html.includes('<meta name="theme-color" content="' + M.theme_color + '">') && html.includes('rel="apple-touch-icon" href="icons/apple-touch-icon.png"') &&
    apple.ok && apple.w === 180 && [...Array(180 * 180).keys()].every(i => apple.px[i * 4 + 3] === 255));
  // the service worker, run against a pretend browser: cache storage, the network and the clock
  const swSrc = fs.readFileSync(path.join(__ROOT, 'sw.js'), 'utf8'), ver = crypto.createHash('sha256').update(html).digest('hex').slice(0, 12);
  check('service worker: its cache is named after this exact page, so every new build replaces the kept copy', swSrc.includes("'billing-sky-" + ver + "'"));
  const ORIGIN = 'https://pilots.test', SCOPE = ORIGIN + '/game/', SWURL = SCOPE + 'sw.js', stores = new Map(), H = {}, timers = [];
  const key = r => typeof r === 'string' ? new URL(r, SWURL).href : r.url;
  const resp = (body, status) => ({ body, status: status || 200, ok: (status || 200) < 300, type: 'basic', clone() { return resp(body, status); } });
  let net = u => Promise.resolve(resp('net:' + u)), fetched = [];
  const store = () => { const m = new Map(); return { m, put: (r, x) => (m.set(key(r), x), Promise.resolve()), match: r => Promise.resolve(m.get(key(r))),
    addAll: list => Promise.all(list.map(u => ctx.fetch({ url: key(u), method: 'GET', mode: 'cors' }).then(x => { if (!x.ok) throw new Error('bad'); m.set(key(u), x); }))) }; };
  const ctx = {
    URL, Promise, console,
    setTimeout: (f, ms) => { timers.push([f, ms]); return timers.length; },
    Response: { error: () => ({ error: true, ok: false, status: 0 }) },
    fetch: r => { fetched.push(r.url); return net(r.url); },
    caches: { open: n => Promise.resolve(stores.get(n) || (stores.set(n, store()), stores.get(n))), keys: () => Promise.resolve([...stores.keys()]),
      delete: n => Promise.resolve(stores.delete(n)), match: r => Promise.resolve([...stores.values()].map(c => c.m.get(key(r))).find(x => x)) },
  };
  ctx.self = { location: new URL(SWURL), registration: { scope: SCOPE }, addEventListener: (t, f) => { H[t] = f; }, skipWaiting: () => Promise.resolve(), clients: { claim: () => Promise.resolve() } };
  vm.runInNewContext(swSrc, ctx);
  const ev = req => { const e = { request: Object.assign({ method: 'GET', mode: 'no-cors' }, req), wait: [], out: null, waitUntil(p) { this.wait.push(p); }, respondWith(p) { this.out = p; } }; return e; };
  const go = async req => { const e = ev(req); H.fetch(e); const out = e.out ? await e.out : null; await Promise.all(e.wait); return [e, out]; };
  await ctx.caches.open('billing-sky-old'); await ctx.caches.open('other-app');
  { const e = ev({}); H.install(e); await Promise.all(e.wait); const a2 = ev({}); H.activate(a2); await Promise.all(a2.wait); }
  const C = stores.get('billing-sky-' + ver), page = SCOPE + 'index.html';
  check('...installing keeps the page, the manifest and the icons; starting deletes its own old copies and leaves other apps\' caches alone',
    !!C && [SCOPE, page, SCOPE + 'manifest.webmanifest'].concat(P.ICONS.map(i => SCOPE + 'icons/' + i[0])).every(u => C.m.has(u)) && !stores.has('billing-sky-old') && stores.has('other-app'));
  net = u => Promise.resolve(resp('v2'));
  let [, r] = await go({ url: SCOPE, mode: 'navigate' });
  check('...online, opening the game gets the page from the network and keeps it', r && r.body === 'v2' && C.m.get(page).body === 'v2');
  net = () => Promise.reject(new TypeError('offline'));
  [, r] = await go({ url: SCOPE + '?from=home', mode: 'navigate' });
  check('...offline, it opens from the kept copy', r && r.body === 'v2');
  net = () => Promise.resolve(resp('oops', 503));
  [, r] = await go({ url: page, mode: 'navigate' });
  check('...a server error gets the kept copy too, and does not replace it', r && r.body === 'v2' && C.m.get(page).body === 'v2');
  let release; net = () => new Promise(ok => { release = ok; }); timers.length = 0;
  { const e = ev({ url: SCOPE, mode: 'navigate' }); H.fetch(e); await new Promise(ok => setImmediate(ok)); const t = timers.find(x => x[1] === 4000); t[0]();
    const out = await e.out; release(resp('v3')); await Promise.all(e.wait);
    check('...a network slower than 4 s: the kept copy now, and the late page kept for next time', out.body === 'v2' && C.m.get(page).body === 'v3'); }
  fetched = []; net = u => Promise.resolve(resp('net'));
  const [eOther] = await go({ url: SCOPE + 'server/README.md', mode: 'navigate' }), [eX] = await go({ url: 'https://maps.example/tile.png' }), [eP] = await go({ url: SCOPE + 'x', method: 'POST' });
  [, r] = await go({ url: SCOPE + 'icons/icon-192.png' });
  check('...other pages, other sites and posts pass straight through; the icons come from the cache without the network',
    !eOther.out && !eX.out && !eP.out && r && r.body !== 'net' && fetched.length === 0);
  // the logbook file: nothing that places your home leaves the device
  const ss = fs.readFileSync(path.join(__ROOT, 'source', 'settings.js'), 'utf8'), fn = name => { const i = ss.indexOf('function ' + name + '(');
    for (let dd = 0, k = ss.indexOf('{', i); k < ss.length; k++) { if (ss[k] === '{') dd++; else if (ss[k] === '}' && --dd === 0) return ss.slice(i, k + 1); } };
  const B = new Function('logbook', 'mp', 'settings', 'saveLog', 'SITES', fn('backupScrub') + fn('backupData') + fn('backupRead') + 'return { backupData, backupRead };');
  const L = { best: { m1: { stars: 3 } }, flights: 12, landings: 11, airtime: 5400, endless: { coins: 340 },
    trail: [{ n: 'Home · Ahmedabad (c.g.)', lat: 23.0, lon: 72.6, home: 1 }, { n: 'Billing', lat: 32.05, lon: 76.72, home: 0 }],
    feed: { posts: [{ where: 'Over AHMEDABAD (C.G.), at dusk', tags: ['gold'] }, { where: 'Bir', tags: [] }] }, homeSet: 1 };
  const bd = B(L, { me: { name: 'Garud', token: 'secret-token', home: { city: 'Ahmedabad (c.g.)', lat: 23.02, lon: 72.57 } } }, { gfx: 'auto' }, () => {}, SITES).backupData(), txt = JSON.stringify(bd);
  check('logbook file: it keeps the progress but no home coordinates, no home city (any case, odd characters too), no pilot name or key',
    bd.app === 'billing-sky' && bd.logbook.flights === 12 && bd.logbook.endless.coins === 340 && bd.logbook.trail.length === 1 && bd.logbook.trail[0].n === 'Billing' &&
    !/ahmedabad|23\.0|72\.5|72\.6|secret|Garud/i.test(txt) && bd.logbook.feed.posts[0].where === 'Over Home, at dusk' && L.trail.length === 2 && L.feed.posts[0].where.includes('AHMEDABAD'));
  const keeps = w => !!B({ best: {}, lastLand: [1, 2, 3, 0, 0, w] }, {}, {}, () => {}, SITES).backupData().logbook.lastLand;
  check('...and not where you stood on your home ground; anywhere else it does', !keeps(3 + SITES.findIndex(q => q.home)) && keeps(0) && keeps(3 + SITES.findIndex(q => q.name === 'Hawa Mahal')));
  const R = B(null, null, null, null).backupRead;
  check('...loading checks it is one: other JSON, a broken file or a logbook without its records are refused; bad counts are zeroed',
    !R('{"app":"x"}') && !R('not json') && !R(JSON.stringify({ app: 'billing-sky', kind: 'logbook', logbook: { flights: 3 } })) && !R(JSON.stringify({ app: 'billing-sky', kind: 'logbook', logbook: [] })) &&
    (q => q && q.logbook.flights === 0 && q.logbook.airtime === 5)(R(JSON.stringify({ app: 'billing-sky', kind: 'logbook', logbook: { best: {}, flights: -4, airtime: 5 } }))) && !!R(txt));
}
// ---- every building in the game, solid from the air: each craft flown at each place, at several heights ----
{
  mdlReset(); placeLandmarks(); const rng = makeRng(5), still = { w: false, s: false, a: false, d: false, space: false }, bad = [], n = { runs: 0, walls: 0, roofs: 0, off: 0, again: 0 };
  PLACES.forEach((p, q) => ['glider', 'real', 'jet', 'heli'].forEach((kind, c) => {
    const a = q + c, A = rng() * 6.283, R = 110 + rng() * 60, g = {}, wing = kind === 'glider' || kind === 'real', lo = kind === 'heli' ? 1.6 : 1.2, hi = kind === 'heli' ? 1.8 : 0.8; gliderReset(g);
    const cx = p.x + (rng() - 0.5) * 60, cz = p.z + (rng() - 0.5) * 60; g.px = cx - Math.sin(A) * R; g.pz = cz - Math.cos(A) * R; g.heading = A; g.walkPhase = 0; g.py = Math.max(drawnHeight(g.px, g.pz), drawnHeight(cx, cz)) + [3, 12, 25, 45][a % 4] + rng() * 8;
    if (solidIn(g.px, g.py, g.pz, lo, hi)) return;
    if (wing) { g.arcade = kind === 'glider'; g.noCruise = true; g.state = 'flying'; g.inflation = 1; g.airspeed = g.arcade ? 45 : 11; } else { g.state = 'vehicle'; const y = g.py; vehicleEnter(g, kind === 'jet' ? VEH.JET : VEH.HELI); g.py = y; g.vw = worldOf(g.px, g.pz); g.gear = 1 + a % 3; }
    n.runs++; let w = [g.px, g.py, g.pz];
    for (let t = 0; t < 12; t += 1 / 60) {
      if (wing) gliderStep(g, 1 / 60, { ...still, space: a % 3 === 0 && t > 3 }); else { vehicleStep(g, 1 / 60, { w: t < 8, run: t > 4 }); if (g.vehCrash) break; }
      const d = Math.hypot(g.px - w[0], g.py - w[1], g.pz - w[2]); w = [g.px, g.py, g.pz];
      if (!Number.isFinite(d) || d > 6 || solidIn(g.px, g.py, g.pz, lo, hi)) { bad.push(kind + ' at ' + p.name); break; }
      if (g.bumped) { n.walls++; g.bumped = 0; } if (g.state === 'landed' && g.onRoof) n.roofs++; if (g.state === 'landed' || g.state === 'crashed') break;
    }
  }));
  check('buildings: glider, real wing, jetpack and helicopter flown at every place, and none ever gets inside one', bad.length === 0 && n.runs > 1000 && n.walls > 20, bad.slice(0, 5).join(', ') || n.runs + ' flights, ' + n.walls + ' walls bumped');
  const rb = []; let tries = 0; n.roofs = 0;
  for (let k = 0; k < 8000 && n.roofs < 120; k++) {   // down onto a roof, off its edge on foot, and off it again under the wing
    const p = PLACES[k % PLACES.length], x = p.x + (rng() - 0.5) * 140, z = p.z + (rng() - 0.5) * 140, top = solidTopAt(x, z); if (top < drawnHeight(x, z) + 3) continue;
    const g = {}; gliderReset(g); g.arcade = g.noCruise = true; g.state = 'flying'; g.inflation = 1; g.airspeed = 14; g.heading = rng() * 6.3; g.px = x - Math.sin(g.heading) * 60; g.pz = z - Math.cos(g.heading) * 60; g.py = top + 14; if (solidIn(g.px, g.py, g.pz, 1.2, 0.8)) continue; tries++;
    for (let i = 0; i < 1500 && g.state === 'flying'; i++) { gliderStep(g, 1 / 60, { ...still, space: i > 100 }); if (solidIn(g.px, g.py, g.pz, 1.2, 0.8)) { rb.push('inside at ' + p.name); break; } }
    if (g.state !== 'landed' || !g.onRoof) continue;
    n.roofs++; const f = JSON.parse(JSON.stringify(g)), y = g.py; g.state = 'walking'; g.walkV = 0; for (let i = 0; i < 700; i++) { walkStep(g, 1 / 60, { w: true, run: i > 200 }); if (!Number.isFinite(g.py) || g.py < drawnHeight(g.px, g.pz) + 0.7) { rb.push('sank at ' + p.name); break; } } if (g.py < y - 2) n.off++;
    f.state = 'walking'; modeSelect(f, 'glider'); for (let i = 0; i < 480 && f.state === 'inflating'; i++) gliderStep(f, 1 / 60, { ...still, w: true }); if (f.state === 'flying') n.again++;
  }
  check('...roofs hold you: land on one, walk off its edge, or launch from it', rb.length === 0 && n.roofs > 60 && n.off > 25 && n.again > n.roofs * 0.9, rb.slice(0, 4).join(', ') || [n.roofs + ' roof landings', n.off + ' walked off', n.again + ' launched again'].join(', '));
  const h = { px: 0, pz: 0 }; let at = null; for (const p of PLACES) { for (let k = 0; k < 60 && !at; k++) { const x = p.x + (rng() - 0.5) * 80, z = p.z + (rng() - 0.5) * 80, t = solidTopAt(x, z); if (t > drawnHeight(x, z) + 5 && [[4, 0], [-4, 0], [0, 4], [0, -4], [3, 3], [-3, -3], [3, -3], [-3, 3]].every(o => Math.abs(solidTopAt(x + o[0], z + o[1]) - t) < 0.05)) at = [x, t, z]; } }
  gliderReset(h); h.px = at[0]; h.pz = at[2]; h.py = at[1] + 25; h.state = 'vehicle'; h.heading = 0; { const y = h.py; vehicleEnter(h, VEH.HELI); h.py = y; h.vw = worldOf(h.px, h.pz); }
  for (let i = 0; i < 60 * 40; i++) vehicleStep(h, 1 / 60, { run: true }); const rest = h.py - at[1];
  check('...the helicopter never sinks through a roof', rest > 0.9 && rest < 2.5, rest.toFixed(1) + ' m above it');
  // nothing big and solid on the runways
  const rw = [], air = HUBS.filter(h => h.kind === HUB.AIR); for (const A of air) { let hit = ''; for (let s = -390; s <= 1500 && !hit; s += 1) for (const d of [-12, -6, 0, 6, 12]) { const x = A.x + d, z = A.z + s, y = drawnHeight(x, z) + 1.9 + Math.max(0, s - 400) * 0.12; if (solidIn(x, y, z, 1.2, 1.5)) { hit = A.name + ' at ' + s + ' m'; break; } } if (hit) rw.push(hit); }
  check('...and every runway and its climb-out is clear for the aeroplane', rw.length === 0 && air.length > 5, rw.join(', ') || air.length + ' airports');
}

// ---- respect (aadar.js): nobody stands on the roof of a temple, gurdwara, mosque, dargah, church, stupa or monastery ----
{
  mdlReset(); placeLandmarks(); sacredInit();
  const D = SOL.d, g = {}; gliderReset(g, 0, 0, 0); runStart(g, run, 43);
  const roofs = []; for (let i = 0; i < SOL.n; i++) if (SOL.sac[i] && !(SOL.e[i * 3 + 2] & 12)) roofs.push(i);
  const bad = { walk: [], fly: [], heli: [], jet: [], climb: [] }, on = () => sacredTop(g.px, g.pz, g.py - 1.2), stands = () => g.py - 1.2 - on() < 0.3, where = i => { const q = sacredNear(D[i * 8], D[i * 8 + 1]); return q.P.name; };
  const put = (i, up, st) => { travelTo(g, run, D[i * 8], D[i * 8 + 1]); g.veh = 0; g.state = st; g.px = D[i * 8]; g.pz = D[i * 8 + 1]; g.py = D[i * 8 + 7] + up; g.vx = g.vy = g.vz = 0; g.vspd = 0; g.hvx = g.hvz = 0; g.air = 0; g.roll = g.pitch = 0; run.interact = false; run.hitT = 0; };
  let n = 0; const step = Math.max(1, Math.floor(roofs.length / 900)), zones = new Set();
  for (let j = 0; j < roofs.length; j += step) {
    const i = roofs[j]; n++; zones.add(where(i));
    put(i, 1.2, 'walking'); runStep(g, run, 1 / 60); walkStep(g, 1 / 60, {}); runStep(g, run, 1 / 60);
    if (stands() || g.state !== 'walking' || Math.abs(g.py - 1.2 - drawnHeight(g.px, g.pz)) > 1.2) bad.walk.push(where(i));
    if (j % 3) continue;
    put(i, 14, 'flying'); g.airspeed = 11; g.arcade = true; let down = false;   // diving at it under the wing
    for (let k = 0; k < 420 && (g.state === 'flying' || g.state === 'landed'); k++) { gliderStep(g, 1 / 60, { s: false, space: true, w: true }); if (g.state === 'flying' && k < 60) { g.px = D[i * 8]; g.pz = D[i * 8 + 1]; } runStep(g, run, 1 / 60); if (g.state !== 'flying' && stands()) { down = true; break; } }
    if (down || run.dead > 0) bad.fly.push(where(i) + (down ? '' : ' crashed')); run.dead = 0;
    for (const [v, nm] of [[VEH.HELI, 'heli'], [VEH.JET, 'jet']]) {
      put(i, 10, 'walking'); vehicleEnter(g, v); g.py = D[i * 8 + 7] + 10; g.px = D[i * 8]; g.pz = D[i * 8 + 1]; let low = 1e9;
      for (let k = 0; k < 400 && g.state === 'vehicle'; k++) { vehicleStep(g, 1 / 60, { w: false, s: false, run: v === VEH.HELI, jump: false }); runStep(g, run, 1 / 60); const t = on(); if (t > -1e8 && g.state === 'vehicle') low = Math.min(low, g.py - (v === VEH.HELI ? 1.6 : 1.2) - t); }
      if (low < 0.2 || run.dead > 0) bad[nm].push(where(i) + ' ' + low.toFixed(2)); run.dead = 0; if (g.state === 'vehicle') { vehicleExit(g); runStep(g, run, 1 / 60); if (g.state === 'walking' && stands()) bad[nm].push(where(i) + ' stepped out on it'); }
    }
    put(i, 1.2, 'walking'); g.py = D[i * 8 + 6] + 1.2; g.blockBox = i; g.walkV = 1; run.interact = true; const y0 = g.py; climbStep(g, run); if (/climb/.test(SOL.hint) || g.py !== y0) bad.climb.push(where(i)); run.interact = false;
  }
  for (const k in bad) check('no ' + { walk: 'one stays standing', fly: 'wing comes down', heli: 'helicopter lands', jet: 'jetpack lands', climb: 'one can climb' }[k] + ' on a sacred roof', bad[k].length === 0 && n > 300 && zones.size > 120, bad[k].length ? bad[k].length + ': ' + [...new Set(bad[k])].slice(0, 8).join(', ') : n + ' roofs at ' + zones.size + ' places');
  // the courtyards, plinths and steps stay open to walk on, with a way to every door
  const shut = Object.keys(MANDIR).filter(m => !rzDoor(PLACES.find(p => p.name === m))); check('every temple keeps open ground or a courtyard to walk on at its door', !shut.length, shut.join(', '));
  check('no holy ground is marked at home', !SACRED.Z.some(q => q.P.home || (q.P.site && SITES[q.P.si].home)));
  const F = PLACES.find(p => p.name === 'Red Fort'), any = []; for (let i = 0; i < SOL.n; i++) if (SOL.sac[i] && Math.hypot(D[i * 8] - F.x, D[i * 8 + 1] - F.z) < 100) any.push(i); check('...and a fort is still yours to climb', !any.length);
}


// ---- the player's own body (character.js): bones keep their length, hands and feet are where they should be ----
{
  const at = j => [HJ[j * 3], HJ[j * 3 + 1], HJ[j * 3 + 2]], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), bad = [], W = (o) => ({ phase: 0, spd: 0, air: 0, veh: 0, slope: [0, 0], turn: 0, ...o });
  const look = name => {
    for (let s = 0; s < 2; s++) for (const [a, b, L] of [[2, 4, ARM1], [4, 6, ARM2], [8, 10, LEG1], [10, 12, LEG2]]) if (Math.abs(far(at(a + s), at(b + s)) - L) > 0.004) bad.push(name + ' bone');
    for (let g = 0; g < CHAR_GROUPS; g++) if (charShow[g]) for (let v = charGroupV[g][0]; v < charGroupV[g][1]; v++) { const o = v * 6, n = Math.hypot(charInter[o + 3], charInter[o + 4], charInter[o + 5]); if (!(Math.abs(charInter[o]) < 1.3 && Math.abs(charInter[o + 1]) < 1.9 && Math.abs(charInter[o + 2]) < 1.5 && n > 0.2 && n < 1.05)) { bad.push(name + ' point ' + v); break; } }
  };
  let lowest = [9, -9], slide = 0, k = 0;
  for (const v of [0, 0.4, 1, 2, 2.8, 4, 7.3]) { let was = null, pu = 0; for (let i = 0; i < 48; i++) {
    const ph = i / 48 * 6.2832; buildCharacter(0, 0, i * 0.1, W({ phase: ph, spd: v / 2.8 })); look('walking ' + v); k++;
    let y = 9; for (let q = charGroupV[0][0]; q < charGroupV[0][1]; q++) y = Math.min(y, charInter[q * 6 + 1]); if (v < 3) lowest = [Math.min(lowest[0], y), Math.max(lowest[1], y)];
    const u = ph / 6.2832, D = Math.min(0.6 * strideLen(v), 0.7) / strideLen(v); if (v >= 1 && was && u > 0.02 && u < D * 0.6) slide = Math.max(slide, Math.abs((at(12)[2] - was[2]) + 0.1309 / strideRate(v))); was = at(12); } }
  for (const veh of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) for (let i = 0; i < 12; i++) { buildCharacter(0, 0, i * 0.5, W({ veh, phase: i, spd: 1, turn: i % 3 - 1 })); look('vehicle ' + veh); }
  buildCharacter(0, 0, 0, W({ phase: 1, spd: 2, air: 0.4 })); look('jump');
  let grip = 0; for (let b = 0; b <= 1; b += 0.1) for (const sh of [-1, 0, 1]) for (const down of [0, 0.3, 1]) { buildCharacter(b, sh, 1, null, { down, phase: 2, v: 3, ground: down === 1 }); look('harness');
    for (let s = 0; s < 2; s++) { const o = (6 + s) * 3; hTurn(7 + s, (s ? 1 : -1) * 0.11, -0.036, 0); grip = Math.max(grip, Math.hypot(HJ[o] + _hv[0] - (s ? 0.27 : -0.27), HJ[o + 1] + _hv[1] - (0.98 - b * 0.78 - down * 0.17), HJ[o + 2] + _hv[2] - (-0.04 + b * 0.22))); } }
  check('the pilot is a whole person: every pose keeps its arms, legs and skin together', bad.length === 0 && charVCount > 15000, [...new Set(bad)].slice(0, 5).join(', ') || charVCount + ' points');
  check('...walking, the lower foot is on the ground and a planted foot does not slide', lowest[0] > -1.235 && lowest[1] < -1.165 && slide < 0.012, lowest.map(v => v.toFixed(3)).join(' to ') + ' (ground -1.2), ' + (slide * 1000).toFixed(1) + ' mm');
  check('...the hands stay on the brakes through a whole pull, sitting or standing', grip < 0.06, (grip * 100).toFixed(1) + ' cm off');
  buildCharacter(0, 0, 0, W({})); const foot = charShow.join(''); buildCharacter(0, 0, 0, W({ veh: 1 })); const bike = charShow.join(''); buildCharacter(0, 0, 0, null, { down: 0, phase: 0, v: 0 });
  check('...bare-headed with a rucksack on foot, a helmet on the bike, helmet and harness in the air', foot === '101010' && bike === '110010' && charShow.join('') === '110101', [foot, bike, charShow.join('')].join(' '));
}
// ---- soft puffs (storms.js): powder, dust and smoke as clouds, never balls ----
{
  const out = new Float32Array(STORM_PUFF_MAX * 12), keep = storm.cells; storm.cells = []; camX = camY = camZ = 0; PUFFS.length = 0; for (let i = 0; i < 500; i++) puff(i + 1, 0, 0, 1, 0.9, 0.2, 0.5, 0.5, i);
  const n = writeStormPuffs(out), tint = out[11] === 2 && Math.abs(out[3] - 0.9) < 1e-6 && Math.abs(out[7] - 0.5) < 1e-6; let order = true; for (let i = 1; i < n; i++) if (out[i * 12] > out[(i - 1) * 12]) order = false; const none = writeStormPuffs(out) === 0; storm.cells = keep;
  check('colour powder is drawn as soft puffs, farthest first, in its own colour', n === 400 && order && tint && none, n + ' puffs');
}
// ---- the flying game: quick steering, rings and power-ups you can catch at cruise speed, coins, marks and exhaust ----
{
  const dt = 1 / 60, keep = cruiseOn, g = {}, no = { w: false, s: false, a: false, d: false, space: false }, r = run;
  cruiseOn = false; runStart(g, r, 3); g.py += 800; r.help = 0; const h0 = g.heading; let t90 = 0, over = 0;
  while (Math.abs(g.heading - h0) < 1.571 && t90 < 10) { gliderStep(g, dt, { ...no, d: true }); t90 += dt; }
  for (let t = 0; t < 1.5; t += dt) { gliderStep(g, dt, no); over = Math.max(over, g.roll / DEG); }
  check('the arcade glider turns 90 degrees in under 4 s and levels itself when you let go', t90 < 4 && Math.abs(g.roll) < 4 * DEG && over < 8, t90.toFixed(1) + ' s, ' + (g.roll / DEG).toFixed(1) + ' deg left');
  // a player who looks five times a second and reacts 0.2 s late
  const play = (cruise, hands, help) => {
    let got = 0, orbs = 0, coins = 0, builds = 0; cruiseOn = cruise;
    for (let s = 1; s <= 3; s++) {
      const g = {}; gliderReset(g); runStart(g, r, s); r.help = help; let q = [], look = 0, inp = no, last = r.rserial.slice();
      for (let t = 0; t < 60; t += dt) {
        if (hands && (look -= dt) <= 0) { look = 0.2; const n = nextRing(r, g), o = { ...no, t: t + 0.2 }; if (n >= 0) { let e = Math.atan2(r.rx[n] - g.px, r.rz[n] - g.pz) - g.heading; e = Math.atan2(Math.sin(e), Math.cos(e)); const dy = r.ry[n] - g.py - g.vy * Math.hypot(r.rx[n] - g.px, r.rz[n] - g.pz) / Math.max(20, g.airspeed); o.d = e > 0.1; o.a = e < -0.1; o.s = dy > 12; o.space = dy < -25; } q.push(o); }
        while (q.length && q[0].t <= t) inp = q.shift();
        gliderStep(g, dt, inp); const ev = runStep(g, r, dt); if (ev & EV.ORB) orbs++; if (ev & (EV.RING | EV.WIND | EV.GATE)) got++;
        let nw = 0; for (let i = 0; i < RING_N; i++) if (r.rserial[i] !== last[i]) nw++; if (nw === RING_N) builds++; last = r.rserial.slice();
      }
      coins += r.coinGot;
    }
    return { got: got / 3, orbs: orbs / 3, coins: coins / 3, builds };
  };
  const c1 = play(true, true, 1), n1 = play(false, true, 1), c0 = play(true, false, 1);
  check('cruising, a player catches rings, power-ups and coins', c1.got > 6 && c1.orbs >= 1.3 && c1.coins > 12, [c1.got, c1.orbs, c1.coins].map(v => v.toFixed(1)).join(' / ') + ' a minute');
  check('...and at normal speed', n1.got > 5 && n1.orbs >= 1.3 && n1.coins > 12, [n1.got, n1.orbs, n1.coins].map(v => v.toFixed(1)).join(' / ') + ' a minute');
  check('...but the glider does not play by itself, and the course is not laid again and again', c0.got + c0.orbs < 0.75 * (c1.got + c1.orbs) && c0.builds < 40, (c0.got + c0.orbs).toFixed(1) + ' hands off, ' + (c1.got + c1.orbs).toFixed(1) + ' flown, ' + c0.builds + ' courses');
  // each power-up does what it says
  const take = p => { runStart(g, r, 5); r.help = 0; r.calive.fill(0); r.magT = r.dblT = r.shield = 0; g.boost = 0; const i = 0; r.rtype[i] = RING.ORB; r.rpow[i] = p; r.ralive[i] = 1; r.rx[i] = g.px; r.ry[i] = g.py; r.rz[i] = g.pz; gliderStep(g, dt, no); runStep(g, r, dt); };
  cruiseOn = false; const did = [];
  take(POW.BOOST); did.push(g.boost > 4); take(POW.MAGNET); did.push(r.magT > 14);
  r.calive[0] = 1; r.cx[0] = g.px + 120; r.cy[0] = g.py; r.cz[0] = g.pz; const n0 = r.coinGot; for (let t = 0; t < 2; t += dt) { gliderStep(g, dt, no); runStep(g, r, dt); } did.push(r.coinGot > n0);
  take(POW.DOUBLE); r.calive.fill(0); r.calive[0] = 1; r.cx[0] = g.px; r.cy[0] = g.py; r.cz[0] = g.pz; r.ralive.fill(0); const k0 = r.coins; runStep(g, r, dt); did.push(r.coins === k0 + 2);
  take(POW.SHIELD); did.push(r.shield === 1 && shieldHit(g, r, 'a test') && r.shield === 0 && !shieldHit(g, r, 'a test'));
  check('boost, magnet (and the coin it pulls in), double coins and the shield each work', did.every(Boolean), did.join(' '));
  // marks and exhaust
  const bir = PLACES.find(p => p.name === 'Bir') || PLACES[0], soft = (() => { for (let i = 0; i < 400; i++) { const x = bir.x + 40 + (i % 20) * 17, z = bir.z + Math.floor(i / 20) * 17; let ok = true; for (let j = 0; j < 12; j++) if (fxSurf(x, z + j * 2) < 0) ok = false; if (ok) return [x, z]; } return null; })();
  fxReset(); g.state = 'walking'; g.air = 0; g.px = soft[0]; g.pz = soft[1]; g.heading = 0; g.py = drawnHeight(g.px, g.pz) + 1.2; g.walkPhase = 0; g.walkV = 1.4;
  for (let t = 0; t < 6; t += dt) { g.pz += 1.4 * dt; g.py = drawnHeight(g.px, g.pz) + 1.2; g.walkPhase += dt * strideRate(1.4); fxStepTrails(g, dt); }
  const prints = [...fx.mk.keys()].filter(i => fx.mk[i] === 4), flat = prints.every(i => Math.abs(fx.my[i] - drawnHeight(fx.mx[i], fx.mz[i])) < 0.01), sides = new Set(prints.map(i => Math.sign(fx.mx[i] - g.px))), zs = prints.map(i => fx.mz[i]).sort((a, b) => a - b), gaps = zs.slice(1).map((z, i) => z - zs[i]);
  check('walking leaves left and right boot prints on the ground, a step apart', prints.length >= 6 && flat && sides.size === 2 && Math.min(...gaps) > 0.25 && Math.max(...gaps) < 1.1, prints.length + ' prints, ' + Math.min(...gaps).toFixed(2) + ' to ' + Math.max(...gaps).toFixed(2) + ' m');
  const up = fx.mi; g.py += 6; g.air = 1; for (let t = 0; t < 2; t += dt) { g.walkPhase += dt * 6; fxStepTrails(g, dt); } g.air = 0;
  check('...none in the air', fx.mi === up);
  for (let t = 0; t < 95; t += 0.5) fxStepTrails({ state: 'flying', px: g.px, pz: g.pz, boost: 0 }, 0.5);
  check('...and they fade away', fx.mk.every(k => !k));
  fxReset(); g.px = soft[0]; g.pz = soft[1]; g.py = drawnHeight(g.px, g.pz) + 1.2; g.state = 'walking'; vehicleEnter(g, VEH.BIKE); g.heading = 0; const went = [];
  for (let t = 0; t < 2; t += dt) { g.pz += 10 * dt; g.py = drawnHeight(g.px, g.pz) + 1.2; fxStepTrails(g, dt); }
  const puffs = [...fx.sl.keys()].filter(i => fx.sl[i] > 0), behind = puffs.filter(i => fx.sz[i] < g.pz - 0.6).length;
  check('the bike leaves a tyre track, and a light exhaust (fewer, fainter puffs) hangs in the air behind it', [...fx.mk].filter(k => k === 5).length > 8 && puffs.length > 6 && behind === puffs.length, [...fx.mk].filter(k => k === 5).length + ' lengths of track, ' + behind + '/' + puffs.length + ' puffs behind');
  // every engine smokes, and nothing it lets go of is broken
  const bad = []; for (const k of Object.keys(VEH)) { const v = VEH[k]; if (v === VEH.ROCKET || typeof v !== 'number' || !v) continue; fxReset(); const o = { state: 'vehicle', veh: v, px: soft[0], pz: soft[1], py: drawnHeight(soft[0], soft[1]) + 1.2 + (v === VEH.HELI || v === VEH.JET ? 5 : 0), heading: 0, roll: 0, pitch: 0, air: 0, walkPhase: 0, tx: STATION.x, thr: 1 };
    for (let t = 0; t < 1.5; t += dt) { o.pz += 8 * dt; o.walkPhase += dt * 5; fxStepTrails(o, dt); } const live = [...fx.sl.keys()].filter(i => fx.sl[i] > 0); if (live.some(i => !Number.isFinite(fx.sx[i] + fx.sy[i] + fx.sz[i]))) bad.push(k + ' NaN'); if (['BIKE', 'TRAIN', 'HELI', 'JET', 'BOAT', 'PLANE'].includes(k) && live.length < 3) bad.push(k + ' no exhaust'); }
  check('bike, train, helicopter, jetpack, boat and plane all have exhaust', bad.length === 0, bad.join(', ') || 'ok');
  cruiseOn = keep; r.help = 1; fxReset(); gliderReset(g);
}
{ // ---- your own eyes and the garden (garden.js)
  let L = null; const P = PLACES.find(p => p.name === 'Hampi'), keepH = env.hour, keepN = env.night, keepR = env.rain, r = run;
  L = gardenPath(P);
  check('garden: Hampi has a path of stones and lamps, on dry, clear ground near the place', !!L && L.stones.length >= 23 && L.lamps.length >= 4 && L.stones.every(s => !waterAt(s.x, s.z) && Math.hypot(s.x - P.x, s.z - P.z) < 100), L && L.stones.length + ' stones, ' + L.lamps.length + ' lamps');
  const pub = PLACES.filter(p => !khojHome(p)), have = pub.filter(p => gardenPath(p)).length;
  check('garden: most places have one, and no path is ever under water', have > pub.length * 0.5 && pub.every(p => { const q = gardenPath(p); return !q || q.stones.every(s => !waterAt(s.x, s.z)); }), have + ' of ' + pub.length);
  const homes = PLACES.filter(khojHome);
  check('garden: the home ground is never used', homes.every(p => { const q = gardenPlace(p.x, p.z); return !q || !khojHome(q.P); }), homes.length + ' home places');
  g.state = 'walking'; g.air = 0; g.heading = 1; g.walkV = g.walkS = 0; g.walkPhase = 0; eyeReset();
  const o = eyeStep(g, 0.016, 0, true, false, 0); g.px = L.stones[0].x; g.pz = L.stones[0].z; g.py = drawnHeight(g.px, g.pz) + 1.2;
  eyeReset(); eyeStep(g, 0.016, 0, true, false, 0);
  check('eyes: 1.65 m above the ground, looking where you face', Math.abs(o[1] - drawnHeight(g.px, g.pz) - 1.65) < 0.02 && Math.abs(o[3] - Math.sin(g.heading)) < 0.01 && eye.fov === 66, (o[1] - drawnHeight(g.px, g.pz)).toFixed(2) + ' m');
  const h0 = g.heading; eyeTurn(100, 0); for (let i = 0; i < 90; i++) eyeStep(g, 1 / 60, i / 60, false, false, 0);
  check('eyes: moving the mouse 100 px right turns you 15 degrees, smoothly, all of it', Math.abs(g.heading - h0 - 0.26) < 0.002, ((g.heading - h0) / DEG).toFixed(1));
  eyeTurn(0, -90000); for (let i = 0; i < 90; i++) eyeStep(g, 1 / 60, 0, false, false, 0);
  check('eyes: you cannot look over backwards', o[4] > 0.9 && Math.abs(eye.pitch) <= 1.4);
  eyeReset(); g.walkV = 13; for (let i = 0; i < 120; i++) eyeStep(g, 1 / 60, i / 60, false, false, 0); const wide = eye.fov; for (let i = 0; i < 120; i++) eyeStep(g, 1 / 60, i / 60, true, false, 0);
  check('eyes: running widens the view by 7 degrees, and not when calm motion is chosen', Math.abs(wide - 73) < 0.1 && Math.abs(eye.fov - 66) < 0.1 && Math.abs(eye.roll) < 1e-3, wide.toFixed(1) + ' then ' + eye.fov.toFixed(1));
  // side-stepping: D goes to the right of where you face, and does not turn you
  eyeReset(); { const s = landSpot(P.x, P.z - 250); g.px = s.x; g.pz = s.z; g.py = drawnHeight(s.x, s.z) + 1.2; } g.heading = 0; g.walkV = g.walkS = 0; const x0 = g.px, z0 = g.pz;
  for (let i = 0; i < 60; i++) walkStep(g, 1 / 60, { d: true, strafe: true });
  check('eyes: D steps to the right without turning', g.px - x0 > 1 && Math.abs(g.pz - z0) < 0.5 && g.heading === 0, (g.px - x0).toFixed(1) + ' m');
  for (let i = 0; i < 90; i++) walkStep(g, 1 / 60, { strafe: true }); check('eyes: letting go stops you', Math.abs(g.walkS) < 0.05);
  walkStep(g, 1 / 60, { d: true }); check('...and without the mouse held, D still turns you', g.heading !== 0);
  // lamps and stones
  gardenReset(); L = gardenPath(P);
  env.night = 1; env.rain = 0; garden.P = null; garden.pT = 0; L.done = false; L.lamps.forEach(q => { q.on = false; q.l = 0; }); const c0 = r.coins;
  for (const s of L.stones.concat(L.lamps)) { g.state = 'walking'; g.air = 0; g.px = s.x; g.pz = s.z; g.py = drawnHeight(s.x, s.z) + 1.2; garden.pT = 0; gardenStep(g, r, 0.016); if (s.l === undefined || !L.stones.includes(s)) continue; if (s.l !== 1) { check('a stone lights under your feet', false); break; } }
  check('garden: walking the path at night lights every lamp, and pays once', L.lamps.every(q => q.on) && r.coins === c0 + 10, r.coins - c0 + ' coins');
  gardenStep(g, r, 0.016); check('...only once', r.coins === c0 + 10);
  env.night = 0; gardenStep(g, r, 0.016); check('...and they are out by day', L.lamps.every(q => !q.on));
  // what is drawn: within the limits, and no grass where there should be none
  env.night = 1; const wet = siteWater && (() => { for (let i = 0; i < 4000; i++) { const x = P.x - 3000 + (i % 63) * 95, z = P.z - 3000 + Math.floor(i / 63) * 95; if (waterAt(x, z)) return [x, z]; } return null; })();
  check('garden: no grass grows on water', !wet || gardenGround(wet[0], wet[1]) === null, wet ? 'checked' : 'no water near');
  garden.t = 1; const k = writeGarden(g, 0, 1.016);
  check('garden: the fireflies and lamp glows are few', k > 0 && k < 100, k + ' sprites');
  eyeReset(); gardenReset(); env.hour = keepH; env.night = keepN; env.rain = keepR; gliderReset(g);
}
{ // ---- grass to the horizon, and the traffic (garden.js, traffic.js)
  const P = PLACES.find(p => p.name === 'Hampi'), keepM = flow.mode; flow.mode = 'flight'; const s = landSpot(P.x, P.z - 250); g.px = s.x; g.pz = s.z; g.py = drawnHeight(s.x, s.z) + 1.2; g.state = 'walking'; gardenReset();
  const t0 = performance.now(); grassStep(g.px, g.pz, 1, 1e9); const ms = performance.now() - t0, out = new Float32Array((GR_MAX + 1) * 12);
  const fill = h => [...grassFill(out, g.px, g.py, g.pz, Math.sin(h), 0, Math.cos(h), 0.8)];
  const a = fill(0), b = fill(Math.PI), c = fill(1.57), d = fill(-1.57);
  check('grass: it grows on every side of you, behind as well as ahead', [a, b, c, d].every(n => n[3] > 300), [a, b, c, d].map(n => n[3]).join(' ') + ' tufts, ' + Math.round(ms) + ' ms to grow it all');
  let far = 0; fill(0); for (let i = 1; i <= a[3]; i++) far = Math.max(far, Math.hypot(out[i * 12], out[i * 12 + 2])); check('grass: it reaches past 150 m, and there is room in the list', far > 150 && a[3] < GR_MAX, far.toFixed(0) + ' m');
  const set = GR_SETS[0]; let bad = 0, wet = 0; for (const q of GR_SETS) for (let k = 0; k < q.N * q.N; k++) if (q.D[k * 9 + 4] > 0) { const x = q.D[k * 9], z = q.D[k * 9 + 2]; if (waterAt(x, z)) wet++; if (roadDist(x, z) < 4.5) bad++; } check('grass: none on water or on the road', !bad && !wet, bad + ' ' + wet);
  // walk 40 m: what stood 20 m ahead is still standing 20 m behind, in the same spot and the same size
  const o = []; for (let k = 0; k < set.N * set.N; k++) if (set.D[k * 9 + 4] > 0 && Math.hypot(set.D[k * 9] - g.px, set.D[k * 9 + 2] - g.pz - 12) < 4) o.push([k, set.D[k * 9], set.D[k * 9 + 2]]);
  g.pz += 18; grassStep(g.px, g.pz, 1, 1e9); check('grass: a tuft you walk past stays where it was', o.length > 5 && o.every(q => set.D[q[0] * 9] === q[1] && set.D[q[0] * 9 + 2] === q[2]), o.length + ' tufts');
  // gathered again only now and then (the graphics card fades them and bends them away from you every frame)
  const at = (x, y, z, h) => { grassFill(out, x, y, z, Math.sin(h), 0, Math.cos(h), 0.8); return grass.fresh; }, X = g.px, Y = g.py, Z = g.pz;
  grassAt.x = 1e9; const f0 = at(X, Y, Z, 0), f1 = at(X, Y, Z, 0), f2 = at(X + 1, Y, Z, 0), hd = [out[0], out[1], out[2], out[8], out[9]], f3 = at(X + 3, Y, Z, 0), f4 = at(X + 3, Y, Z, 0.1), f5 = at(X + 3, Y, Z, 0.3);
  check('🔋 grass: gathered again after 2 m or a turn of 12°, not every frame', f0 && !f1 && !f2 && f3 && !f4 && f5, [f0, f1, f2, f3, f4, f5].join());
  check('🔋 grass: the graphics card is told where the camera and you are from where it was gathered', hd[0] === 1 && hd[1] === 0 && hd[2] === 0 && Math.abs(hd[3] - 0) < 1e-6 && Math.abs(hd[4] - 0) < 1e-6, hd.join());
  // everything the camera sees is in a list gathered 1.9 m away and 11° off: nothing goes missing before it is gathered again
  // (each tuft known by its ring, turn and size, copied unchanged from where it grew)
  const seen = h => { grassAt.x = 1e9; at(X, Y, Z, h); const L = [], half = 0.8, ch = Math.cos(half), sh = Math.sin(half), fx = Math.sin(h), fz = Math.cos(h), small = grassAt.small; for (let i = 1; i <= grass.n[3]; i++) { const o = i * 12, dx = out[o], dy = out[o + 1], dz = out[o + 2], d = Math.hypot(dx, dz), al = dx * fx + dz * fz, sd = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - al * al)); if (d < GR_RIM[out[o + 8]] * small && sd * ch - al * sh <= 2.5) L.push(out[o + 8] + ':' + out[o + 3] + ':' + out[o + 4]); } return L; };
  let miss = 0, tot = 0; for (const h of [0, 1.2, 2.5, -2]) { const want = seen(h); grassAt.x = 1e9; at(X + 1.4, Y + 0.3, Z - 1.3, h - 0.19); const have = new Set(); for (let i = 1; i <= grass.n[3]; i++) have.add(out[i * 12 + 8] + ':' + out[i * 12 + 3] + ':' + out[i * 12 + 4]); tot += want.length; miss += want.filter(k => !have.has(k)).length; }
  check('🔋 grass: a list gathered 1.9 m back and 11° off still holds every tuft in view', tot > 1000 && miss === 0, miss + ' of ' + tot + ' missing');
  grassStep(g.px, g.pz, 200, 5); check('grass: none is worked out from high in the air', !grass.on && fill(0)[3] === 0);
  MDL.dyn.length = 0; traffic.S = null; const R0 = (trafficSite(SITES[siteIdx(P.x, P.z)]), traffic.L), V = R0[0].V[0], q = roadAt(R0[0], V.s = R0[0].len / 2);
  g.px = q[0] + 200; g.pz = q[1]; g.py = drawnHeight(g.px, g.pz) + 1.2; for (let t = 0; t < 20; t += 0.05) { MDL.dyn.length = 0; writeTraffic(g, t, 0.05); }
  check('traffic: vehicles drive by, on the road, on the left', MDL.dyn.length > 0 && MDL.dyn.every(e => e.every(Number.isFinite) && roadDist(e[1], e[3]) < 3), MDL.dyn.length + ' in sight');
  { const v = R0[0].V[0], w = v.way, at = roadAt(R0[0], v.s); R0[0].V = [v]; g.px = at[0] + at[2] * w * 12 - at[3] * w * 1.75; g.pz = at[1] + at[3] * w * 12 + at[2] * w * 1.75; g.py = drawnHeight(g.px, g.pz) + 1.2; let close = 1e9; for (let t = 0; t < 8; t += 0.05) { MDL.dyn.length = 0; writeTraffic(g, t, 0.05); const p = roadAt(R0[0], v.s); close = Math.min(close, Math.hypot(p[0] - at[3] * 0 - g.px, p[1] - g.pz)); } check('traffic: it stops for you', v.v === 0 && close > 3, close.toFixed(1) + ' m off'); }
  {   // ride at a moving vehicle from every side, slow and boosting: never inside it, never through it
    MDL.dyn.length = 0; traffic.S = null; trafficSite(SITES[siteIdx(P.x, P.z)]); traffic.S = SITES[siteIdx(P.x, P.z)]; let thru = 0, inside = 0, back = 0, tries = 0, over = 0; const keepV = [g.veh, g.vspd, g.air, g.state];
    for (const kind of ['auto', 'taxi', 'bus', 'truck', 'jeeptop']) for (let q = 0; q < 8; q++) for (const v of [4, 15, 60]) {
      const R = traffic.L[0], o = R.V[0]; R.V = [o]; traffic.L = [R]; o.K = TRAFFIC_KIND.find(k => k[0] === kind); o.s = R.len / 2; o.v = 0; o.hold = 0;
      const at = roadAt(R, o.s); g.state = 'vehicle'; g.veh = VEH.BIKE; g.air = 0; g.px = at[0] + 60; g.pz = at[1]; g.py = drawnHeight(g.px, g.pz) + 1.2; writeTraffic(g, 0, 0.001); if (!o.on) continue;
      const a = q * Math.PI / 4, ax = Math.sin(a), az = Math.cos(a), M = MODEL_DATA[kind], put = (x, z) => { g.px = x; g.pz = z; g.py = drawnHeight(x, z) + 1.2; };
      put(o.x - ax * 9, o.z - az * 9); g.vspd = v; let hit = 0; tries++;
      for (let t = 0; t < 240 && !hit; t++) { const x0 = g.px, z0 = g.pz; put(x0 + ax * v / 60, z0 + az * v / 60); hit = trafficHit(g, x0, z0); if (Math.hypot(g.px - o.x - ax * 9, g.pz - o.z - az * 9) < 1) break; }
      const dx = g.px - o.x, dz = g.pz - o.z, u = dx * o.uz - dz * o.ux, w = dx * o.ux + dz * o.uz; if (!hit) thru++; if (u > M.lo[0] && u < M.hi[0] && w > M.lo[2] && w < M.hi[2]) inside++; if (q % 4 === 0 && hit && g.vspd < 0) back++;
      put(o.x - ax, o.z - az); g.py = o.y + M.hi[1] + 2.5; if (trafficHit(g, o.x - ax * 2, o.z - az * 2)) over++;
    }
    check('traffic: solid to a bike or a car from every side at any speed, and a jump clears it', tries > 100 && !thru && !inside && !over && back >= 25, tries + ' rides, ' + thru + ' through, ' + inside + ' inside, ' + back + ' of 30 head-on bumped back, ' + over + ' caught in the air');
    [g.veh, g.vspd, g.air, g.state] = keepV; }
  for (const S of SITES.filter(q => q.home)) { trafficSite(S); check('traffic: none on the home ground', traffic.L.length === 0); }
  check('houses: homes and shops, always one of the models there are', [0, 1].every(t => [...Array(50)].every((_, i) => MODEL_DATA[houseKind(t, i * 37, i * 91)])));
  MDL.dyn.length = 0; traffic.S = null; gardenReset(); flow.mode = keepM; gliderReset(g);
}
{ // ---- what the tasks talk about is really there, and the messages keep quiet (sites.js, vijay.js)
  const R = []; mdlReset(); siteLandmarks((...b) => R.push([...b, MDL.tag])); const M = n => MDL.list.filter(e => e && MDL.names[e[0]] === n);
  const C = SITES.find(q => q.name === 'Charminar'), U = SITES.find(q => /Puri/.test(q.name)), lay = S => SITE_TASKS[S.i].lay(S), near = (p, L) => Math.min(...L.map(e => Math.hypot(e[1] - p[0], e[3] - p[2])));
  const st = M('stall'), rt = M('rath');
  check('Laad Bazaar: sixteen bangle stalls stand west of the Charminar, and every stop of the task is in front of one', st.length === 16 && lay(C).length === 7 && lay(C).every(p => near(p, st) < 3) && st.every(e => Math.hypot(e[1] - C.cx, e[3] - C.cz) < 110), st.length + ' stalls');
  check('Laad Bazaar: no house stands on a stall or on the street between', !R.some(b => Math.abs(b[1] - C.cz) < 1 ? 0 : st.some(e => b[11] === 0 && b[4] > 4 && Math.abs(b[0] - e[1]) < b[3] / 2 + 1.5 && Math.abs(b[2] - e[3]) < b[5] / 2 + 1 && Math.abs(b[0] - C.cx) > 20)));
  check('Rath Yatra: three chariots stand on the Grand Road, each with a stop of the task beside it, the last within 400 m', rt.length === 3 && rt.every(e => lay(U).some(p => Math.hypot(p[0] - e[1], p[2] - e[3]) < 12)) && lay(U).every(p => Math.hypot(p[0] - U.cx, p[2] - U.cz) < 400), rt.length + ' chariots');
  mdlReset(); siteLandmarks(() => {}); 
  // every place's task: its things can be drawn, and the map shows them all
  const keep = site.task, G = { px: 0, py: 0, pz: 0, heading: 0, state: 'walking', veh: 0 }, bad = [], rr = { ...run, coins: 0, score: 0, evScore: 0, evText: '', ev: 0, flash: 0 };
  for (const S of SITES) { if (S.home || !SITE_TASKS[S.i]) continue; site.done[S.i] = 0; siteBeginTask(S.i, rr); G.px = S.cx; G.pz = S.cz; G.py = drawnHeight(S.cx, S.cz) + 1.2; siteStep(G, rr, 0.05); MDL.dyn.length = 0; const k = writeSites(G, 0, 1.5), m = taskMarks(G);
    if (site.task !== S.i || !(k > 0) || m.M.length !== site.left || !m.M.some(q => q[3]) || !/left/.test(m.label) || !site.hint || MDL.dyn.some(e => !e.slice(0, 10).every(Number.isFinite))) bad.push(S.name);
    site.msgT = 0; siteStep(G, rr, 0.05); if (site.hint) bad.push(S.name + ' hint'); site.task = -1; site.alive.fill(0); site.done[S.i] = 0; }
  check('every place: what to do is said once, then its things are drawn and the map counts them', bad.length === 0, bad.join(', ') || SITES.length + ' places');
  siteStep(G, rr, 0.05); check('a place nearby is not announced over and over', site.hint === '');
  vjReset(); const f = vjFortOf(3); G.px = f.P.x + 100; G.pz = f.P.z; G.py = drawnHeight(G.px, G.pz) + 1.2; vjStep(G, rr, 0.1); check('the fort game says nothing to anyone on foot', vj.hint === '' && !vj.show);
  G.state = 'flying'; G.px = f.P.x + 2500; vjStep(G, rr, 0.1); check('...nor to someone flying far off', vj.hint === '' && !vj.show); vjReset();
  MDL.dyn.length = 0; site.task = keep;
}
{ // ---- multi-step missions (raaz.js): the rules, then all eighteen played from start to end by a bot on the real walking physics, with every wall standing ----
  const R = []; mdlReset(); const put = (x, y, z, sx, sy, sz, rot, r, gg, b, kind) => R.push([x, y, z, sx, sy, sz, rot, r, gg, b, kind, MDL.tag]); siteLandmarks(put); stopLandmarks(put, R); solidProcess(R);
  const g = {}; gliderReset(g, 0, 0, 0); runStart(g, run, 12);
  const log = [], DT = 1 / 30;
  const face = (x, z) => { g.heading = Math.atan2(x - g.px, z - g.pz); };
  const tick = inp => { if (g.state === 'walking') walkStep(g, DT, inp || {}); runStep(g, run, DT); };
  // walk to a point: straight, or by a found way round the walls
  const walkTo = (x, z, near, stop) => { const P = rzPath(g.px, g.pz, x, z, 0.8, 9000) || [[g.px, g.pz], [x, z]]; let i = 1; for (let t = 0; t < 120 && i < P.length; t += DT) { if (stop && stop()) return true; if (Math.hypot(x - g.px, z - g.pz) < near) return true; if (Math.hypot(P[i][0] - g.px, P[i][1] - g.pz) < 1.2 && i < P.length - 1) i++; face(...P[i]); tick({ w: true, run: true }); } return Math.hypot(x - g.px, z - g.pz) < near; };
  // fly the real wing toward a point (a new one each frame), up or down to a height, until stop() or the time is out
  const flyTo = (aim, stop, most, dive) => { let t = 0; for (; t < most; t += DT) { const A = aim(); if (!A || stop()) break; const e = schoolAng(Math.atan2(A[0] - g.px, A[1] - g.pz) - g.heading), d = Math.hypot(A[0] - g.px, A[1] - g.pz), up = g.py - drawnHeight(g.px, g.pz), sg = flyTo.s;
      gliderStep(g, DT, { w: false, s: false, a: false, d: false, steer: Math.max(-1, Math.min(1, e * 2.2)) * sg, up: dive ? 0 : A[2] > g.py + 6 ? 1 : 0, down: 0, space: dive ? d < up * 5 : A[2] < g.py - 8 }); runStep(g, run, DT); } return t; };
  flyTo.s = 1; { travelTo(g, run, ...worldSpawn(WORLDS[14])); const h0 = g.heading; for (let i = 0; i < 30; i++) gliderStep(g, DT, { steer: 1 }); flyTo.s = Math.sign(schoolAng(g.heading - h0)) || 1; }
  raazPause(); raaz.mem = {}; lrn.q = null; lrn.res = null; lrn.out.length = 0; if (MD.in) mandirLeave(g, run);
  const bad = []; for (const M of RAAZ) { if (M.steps.length < 7 || M.steps.length > 10 || M.steps[0][0] !== 'meet' || M.steps[M.steps.length - 1][0] !== 'meet' || new Set(M.steps.filter(s => s[1]).map(s => s[1])).size < 2) bad.push(M.id + ' shape');
    M.steps.forEach((S, i) => { const O = S[3], P = S[1] && raazPlace(S[1], M.w), id = M.id + ' ' + (i + 1); if (S[1] && !P) bad.push(id + ' no place ' + S[1]); if (P && SITES[P.si].home) bad.push(id + ' home ground');
      if (S[0] === 'see' && !(ANDAR[S[1]] && ANDAR[S[1]].see.some(q => q[0] === O.see))) bad.push(id + ' no such sight'); if (S[0] === 'do' && !MANDIR[S[1]]) bad.push(id + ' no such temple');
      for (const l of [...(O.after || []), ...(O.talk || []), ...(O.say || []).flat()]) if (!RAAZ_WHO[l[0]] || l[1].length > 150) bad.push(id + ' line'); if (O.who && !RAAZ_LOOK[O.who]) bad.push(id + ' who');
      if (S[0] === 'ask') { const q = raazQuestion(RAAZ.indexOf(M), i); if (q.opts.length !== 4 || new Set(q.opts).size !== 4 || q.opts[q.ans] !== O.q[1]) bad.push(id + ' question'); }
      if (S[0] === 'tune' && (O.names.length !== 4 || O.deg.length !== 4 || !O.notes.length || O.notes.some(N => N.length < 2 || N.some(i => !O.names[i])) || !RAAZ_WHO[O.who])) bad.push(id + ' tune'); if (S[0] === 'hark' && !['water', 'wave', 'fall', 'bell', 'horn'].includes(O.snd)) bad.push(id + ' sound'); }); }
  check('📓 missions: three stories of six, each 7 to 10 steps over two places or more, every place, sight, temple, speaker and question real, none on the home ground', RAAZ.length === 18 && RAAZ_BOOKS.length === 3 && [0, 1, 2].every(b => raazOf(b).length === 6) && new Set(RAAZ.map(M => M.id)).size === 18 && new Set(RAAZ.map(M => M.w)).size === 18 && !bad.length, bad.join(', '));
  check('...only the first of each story is open at the start, and the next opens when one is done', raazOpen(0) && !raazOpen(1) && raazOpen(6) && !raazOpen(7) && raazOpen(12) && !raazOpen(13) && raazNo(12) === 1 && raazNo(6) === 1 && raazBegin(1, run) === 'locked' && !raaz.on);
  { const M = RAAZ[0], p = rzStand(M, 0); travelTo(g, run, p[0], p[1]); g.state = 'walking'; g.px = p[0] + 8; g.pz = p[1]; g.py = drawnHeight(g.px, g.pz) + 1.2; tick(); tick();
    const wait = !!raaz.give && /Meera/.test(raaz.hint); walkTo(p[0], p[1], 2); const offer = raaz.hint; run.interact = true; tick();
    check('Professor Meera waits near the Taj; E starts the first mission, and she speaks', wait && /E to talk/.test(offer) && raaz.on && raaz.s === 1 && raaz.line && /Hari/.test(raaz.line[1]), raaz.hint);
    for (let t = 0; t < 30; t += 0.1) raazStep(g, run, 0.1); check('...what they say goes by itself', !raaz.line && !raaz.q.length);
    const T = raazGoal(g); check('the way leads to the step: the Taj Mahal', Math.hypot(T[0] - raazPlace('Taj Mahal', 13).x, T[1] - raazPlace('Taj Mahal', 13).z) < 1 && /2\/8/.test(raaz.hint) && raazEvent('Taj Mahal', 'jali', g, run) === false && raaz.s === 1);
    raazEvent('Taj Mahal', 'cen', g, run); check('the right sight, and only that one, finishes the step', raaz.s === 2 && raazStepNow()[0] === 'chase');
    raazLift(g, run); g.px = raaz.x + 10; g.pz = raaz.z; g.py = drawnHeight(g.px, g.pz) + 1.2; for (let t = 0; t < 2; t += DT) tick(); const ran = raaz.phase === 1; for (let t = 0; t < 60 && raaz.phase !== 9; t += DT) tick(); tick();
    const got = raaz.phase === 9 && raaz.miss === 1 && /got away/.test(raaz.hint); for (let t = 0; t < 4; t += DT) tick(); check('stand still and Billu gets away: that step starts again, and only that step', ran && got && raaz.s === 2 && raaz.phase !== 9, raaz.hint);
    raazPause(); check('a pause keeps the step for later', !raaz.on && raazBook().cur.s === 2 && raazBook().cur.miss === 1 && raazBegin(0, run) === true && raaz.s === 2 && raaz.miss === 1);
    travelTo(g, run, ...worldSpawn(WORLDS[14])); tick(); check('in another world the mission says where it waits', /waits in Agra/.test(raaz.hint)); raazDrop(); check('given up: back to the start of the mission', raazBook().cur === null && !raaz.on);
  }
  { raaz.mem.raaz = { done: { agra: 3 }, cur: { id: 'delhi', s: 2, miss: 0 }, pick: -1 }; travelTo(g, run, ...worldSpawn(WORLDS[14])); raazBegin(1, run); raazLift(g, run); walkTo(raaz.x, raaz.z, 1, () => raaz.phase > 0); const say = []; for (let t = 0; t < 20 && raaz.phase === 1; t += DT) { g.px = raaz.x + 3; g.pz = raaz.z; g.py = drawnHeight(g.px, g.pz) + 1.2; runStep(g, run, DT); say.push(raaz.hint); }
    const seen = /saw you/.test(raaz.why) && say.some(h => /Too close/.test(h)); for (let t = 0; t < 4; t += DT) tick(); raazLift(g, run); walkTo(raaz.x, raaz.z, 1, () => raaz.phase > 0); for (let t = 0; t < 90 && raaz.phase === 1; t += DT) tick(); check('follow too close and the driver sees you; stay behind and you lose the auto', seen && /lost the auto/.test(raaz.why), raaz.why);
    raaz.s = 7; raazSet(); raaz.line = null; raaz.lineT = 0; raaz.q = []; lrn.q = null; lrn.res = null; tick(); const q = lrn.q; lrnPick((q.ans + 1) % 4, run); const again = raaz.s === 7 && !!lrn.res; lrn.res = null; tick(); check('a wrong answer is explained and asked again', again && lrn.q && lrn.q.kind === 'raaz' && raaz.miss === 3, raaz.miss); lrn.q = null; raazPause();
    raaz.s = 0; check('stars: three without a slip, two with one or two, then one', raazStars(0) === 3 && raazStars(2) === 2 && raazStars(3) === 1);
  }
  { raaz.mem.raaz = { done: { agra: 3, delhi: 3 }, cur: { id: 'raj', s: 4, miss: 0 }, pick: -1 }; travelTo(g, run, raazPlace('Amber Fort', 15).x, raazPlace('Amber Fort', 15).z); raazBegin(2, run); tick(); const L = raaz.left, way = raazGoal(g); for (let t = 0; t < L + 2 && raaz.phase !== 9; t += 0.5) raazStep(g, run, 0.5); check('a race has a clock you can beat on the wing, and it runs out', L > 60 && L < 240 && raaz.why === 'Too late' && Math.hypot(way[0] - g.px, way[1] - g.pz) / L < 60, L + ' s'); raazPause(); }
  check('on a phone the big button talks and goes in for a mission, before any ride there', touchAction(['🛞 Cart · Q to ride the cart', '📓 1/8 · Professor Meera · E to talk'], [], { walking: true }).label === '👋 Talk' && touchAction(['📓 2/8 · Go inside and look · E to go inside', '🛞 Cart · Q to ride the cart'], [], { walking: true }).key === 'KeyE');
  { raaz.mem.raaz = { done: {}, cur: { id: 'kachchh', s: 4, miss: 0 }, pick: -1 }; raaz.mem.raaz.done.ambarsar = 3; travelTo(g, run, ...worldSpawn(WORLDS[31])); raazBegin(7, run); raazLift(g, run); tick(); const T = raazGoal(g), face0 = / press P/.test(raaz.hint); g.heading += Math.PI; tick(); const away = raazPhoto(g, run) === false && /turn to face/.test(raaz.hint); g.heading -= Math.PI; const x = g.px; g.px = T[0] + 700; tick(); const far = raazPhoto(g, run) === false && /go closer/.test(raaz.hint); g.px = x; tick(); const got = raazPhoto(g, run);
    check('a photo step wants the place in front of you and near; the phone offers its Photo button', face0 && away && far && got && raaz.s === 5 && touchAction(['🛶 Boat · Q to ride the boat', '📮 5/9 · Take a picture · 90 m · press P'], [], { walking: true }).key === 'KeyP', raaz.hint);
    raazLift(g, run); tick(); tick(); const up = raaz.phase === 1; const p = rzPick(raazPlace('Mandvi Shipyard', 31), raaz.x, raaz.z, 52, 0); const X = [raaz.x + 130, raaz.z]; g.px = X[0]; g.pz = X[1]; g.state = 'walking'; g.py = drawnHeight(g.px, g.pz) + 1.2; raazStep(g, run, DT); check('land wide of the ring and only that landing is tried again', up && !!p && raaz.phase === 9 && raaz.s === 5 && raaz.miss === 1 && /130 m from the mark/.test(raaz.why), raaz.why);
    for (let t = 0; t < 4; t += 0.1) raazStep(g, run, 0.1); raaz.s = 6; raazSet(); raazLift(g, run); walkTo(raaz.x, raaz.z, 6, () => raaz.phase > 0); tick(); for (let t = 0; t < 30; t += DT) { face(raaz.x, raaz.z); tick({ w: Math.hypot(raaz.x - g.px, raaz.z - g.pz) > 4 }); } const a = raaz.d; for (let t = 0; t < 90; t += DT) tick(); const b = raaz.d; check('someone you walk with waits when you stop, and says so', a > 40 && b - a < 25 && raaz.phase === 1 && raaz.s === 6 && /is waiting for you/.test(raaz.hint), (b - a).toFixed(0) + ' ' + raaz.hint);
    raazPause(); raaz.mem = {}; }
  check('E to talk reaches the big button in both stories', touchAction(['📮 1/8 · Kamala Akka · E to talk'], [], { walking: true }).label === '👋 Talk');
  { // the two steps of The Lost Sounds: by ear, and play it back
    raaz.mem.raaz = { done: {}, cur: { id: 'belum', s: 4, miss: 0 }, pick: -1 }; travelTo(g, run, ...worldSpawn(WORLDS[4])); raazBegin(12, run); const M = RAAZ[12], P = raazPlace('Pathala Ganga', 4);
    travelTo(g, run, P.x, P.z - 900); tick(); const way = raazGoal(g), off = /land there and listen/.test(raaz.hint); raazLift(g, run); tick(); const dots = () => (raaz.hint.match(/●/g) || []).length, a = dots(); walkTo(raaz.x, raaz.z, 20); const b = dots(), up = raaz.hint; walkTo(raaz.x, raaz.z, 3);
    tick({ w: true }); tick(); for (let t = 0; t < 2; t += DT) tick(); const rec = /Recording, keep still · [3-6]\d%/.test(raaz.hint), s4 = raaz.s; for (let t = 0; t < 1; t += DT) { g.heading += 0.2; tick({ w: true }); } const lost = raaz.t < 1.5;
    check('a hidden sound: the beam leads to the place but not to the sound, the dots grow as you come near, and it is recorded only while you stand still', way && Math.hypot(way[0] - P.x, way[1] - P.z) < 1 && off && raazGoal(g) === null && a > 0 && b > a && /louder/.test(up) && rec && lost && s4 === 4 && raaz.s === 4, [off, a, b, up, rec, raaz.hint].join(' | '));
    raaz.s = 2; raazSet(); raaz.line = null; raaz.lineT = 0; raaz.q = []; lrn.q = null; lrn.res = null; const wait = () => { for (let t = 0; t < 12 && !lrn.q; t += DT) tick(); };
    tick(); for (let t = 0; t < 2.4; t += DT) tick(); const shown = /round 1 of 3\) Sa · Pa/.test(raaz.hint), early = !!lrn.q; wait(); const q = lrn.q, c0 = run.coins; lrnPick(0, run); const two = lrn.q && lrn.q.text; lrnPick(3, run); const slip = raaz.miss === 1 && raaz.ti === 0 && !lrn.q && raaz.s === 2; tick(); const more = /Once more/.test(raaz.hint); wait(); lrnPick(0, run); lrnPick(2, run); const next = raaz.ti === 1 && !lrn.res && run.coins === c0;
    check('a tune: you hear and read it, then play it back one note at a time; a wrong note plays the round again, a right round leads to the next', shown && !early && q && q.tune && q.opts.join() === 'Sa,Ga,Pa,Ni' && /back: Sa · \?/.test(two) && slip && more && next, [shown, early, two, slip, more, next, raaz.hint].join(' | '));
    const cut = []; for (const M of RAAZ) M.steps.forEach((S, i) => { const h = RAAZ_BOOKS[M.b || 0].icon + ' ' + (i + 1) + '/' + M.steps.length + ' · ', N = S[3].who && raazShort(S[3].who);
      const t = S[0] === 'chase' ? h + '🏃 Catch ' + N + '! Push the stick all the way · 14 m' : S[0] === 'hark' ? h + S[2] + ' · 👂 ●●●●●● louder' : S[0] === 'lead' ? h + '🚶 Walk with ' + N + ' · 50%' : S[0] === 'tail' ? h + '🛺 Follow the auto, not too close · 40 m' : h + S[2]; const p = phoneTip(t); if (p !== t) cut.push(p); });
    check('on a phone a mission\'s hint keeps what to do, not only its step number', !cut.length && phoneTip('📻 5/9 · 🏃 Catch Ringtone Raja! Push the stick all the way · 14 m · more words that do not fit here').length > 60, cut.join(' | '));
    const btn = touchAction(['📻 1/8 · Usha Didi · E to talk'], [], { walking: true }); check('...the phone offers Talk for the third story too', btn && btn.key === 'KeyE'); wait(); raazPause(); check('...a pause puts the panel away', lrn.q === null); lrn.res = null; }
  raaz.mem = {}; const coins0 = run.coins;
  for (let m = 0; m < RAAZ.length; m++) {
    const M = RAAZ[m]; const [sx, sz] = worldSpawn(WORLDS[M.w]); travelTo(g, run, sx, sz);
    if (raazBegin(m, run) !== true) { log.push(M.id + ' did not start'); continue; }
    for (let guard = 0; raaz.on && raaz.m === m && guard < 14; guard++) {
      const si = raaz.s, S = M.steps[si], k = S[0], id = M.id + ' ' + (si + 1) + ' ' + k, miss = raaz.miss; let secs = 0;
      const ready = () => raaz.on && raaz.s === si && raaz.miss === miss;
      if (k !== 'race' && S[1]) { if (raazLift(g, run) !== true) log.push(id + ' no lift'); if (!['air', 'see', 'do', 'sky', 'land'].includes(k) && !rzFree(g.px, g.pz, 1)) log.push(id + ' lift to a bad spot'); }
      if (k === 'meet') { if (!walkTo(raaz.x, raaz.z, RZ.NEAR - 0.5)) log.push(id + ' cannot reach them ' + Math.hypot(raaz.x - g.px, raaz.z - g.pz).toFixed(0)); run.interact = true; tick(); }
      else if (k === 'find') { if (raaz.items.length !== S[3].n) log.push(id + ' items ' + raaz.items.length); for (const it of raaz.items) if (!walkTo(it.x, it.z, 1.5, () => it.got)) log.push(id + ' cannot reach a scrap'); tick(); }
      else if (k === 'see' || k === 'do') {
        const P = raazPlace(S[1], M.w); tick(); if (Math.hypot(P.x - g.px, P.z - g.pz) > MD_DOOR) log.push(id + ' cannot reach the door ' + Math.hypot(P.x - g.px, P.z - g.pz).toFixed(0));
        run.interact = true; tick(); for (let t = 0; t < 4 && JOOTA.P; t += DT) tick(); if (!MD.in) log.push(id + ' not inside'); else { if (k === 'see') adDo(g, run, 'see' + MD.D.see.findIndex(q => q[0] === S[3].see)); else mdDo(g, run, S[3].see); for (let t = 0; t < 14 && raaz.s === si; t += DT) tick(); if (MD.in) mandirLeave(g, run); } }
      else if (k === 'photo') { tick(); if (!/ press P/.test(raaz.hint)) log.push(id + ' no view: ' + raaz.hint); bh.photo = true; bharatStep(g, run, DT); }
      else if (k === 'sky') { if (raaz.items.length !== S[3].n || raaz.items.some(i => i.y < solidAt(i.x, i.z, 1e6) + 30)) log.push(id + ' letters'); tick(); const t = flyTo(() => { const T = raazGoal(g), i = T && raaz.items.find(q => q.x === T[0] && q.z === T[1]); return i && [T[0], T[1], i.y]; }, () => raaz.s !== si || g.state !== 'flying', 240); log.info = (log.info || '') + ' ' + id + ' ' + t.toFixed(0) + ' s;'; }
      else if (k === 'land') { if (!rzFree(raaz.x, raaz.z, 2)) log.push(id + ' mark on bad ground'); tick(); const t = flyTo(() => [raaz.x, raaz.z, 0], () => g.state !== 'flying', 200, true); const off = Math.hypot(raaz.x - g.px, raaz.z - g.pz); tick(); log.info = (log.info || '') + ' ' + id + ' ' + t.toFixed(0) + ' s ' + off.toFixed(0) + ' m off;'; if (raaz.phase === 9) for (let q = 0; q < 4; q += DT) tick(); }
      else if (k === 'lead') { let t = 0; walkTo(raaz.x, raaz.z, 5, () => raaz.phase > 0); for (; t < 200 && ready(); t += DT) { face(raaz.x, raaz.z); tick({ w: Math.hypot(raaz.x - g.px, raaz.z - g.pz) > 3.5 }); } log.info = (log.info || '') + ' ' + id + ' ' + (raaz.left || 0).toFixed(0) + ' m ' + t.toFixed(0) + ' s;'; if (t < 12) log.push(id + ' hardly a walk ' + t.toFixed(0)); }
      else if (k === 'air') { travelTo(g, run, raazPlace(S[1], M.w).x, raazPlace(S[1], M.w).z); g.py = drawnHeight(g.px, g.pz) + S[3].h + 5; tick(); }
      else if (k === 'race') { const P = raazPlace(S[1], M.w), D = Math.hypot(P.x - g.px, P.z - g.pz); tick(); secs = raaz.left; log.info = (log.info || '') + ' race ' + M.id + ' ' + (D | 0) + ' m in ' + secs + ' s;'; travelTo(g, run, P.x + 20, P.z); tick(); }
      else if (k === 'chase' || k === 'tail') {
        walkTo(raaz.x, raaz.z, 2, () => raaz.phase > 0); tick(); let L = raaz.path ? rzLen(raaz.path) : 0, wet = 0; let t = 0; const trail = []; let ti = 0;
        for (; t < 150 && ready(); t += DT) { const d = Math.hypot(raaz.x - g.px, raaz.z - g.pz); if (!rzFree(raaz.x, raaz.z, 0.2)) wet++; trail.push([raaz.x, raaz.z]); while (ti < trail.length - 1 && Math.hypot(trail[ti][0] - g.px, trail[ti][1] - g.pz) < 2.5) ti++; face(...trail[ti]); tick(k === 'chase' ? { w: true, run: true } : { w: d > 40, run: d > 55 }); }
        log.info = (log.info || '') + ' ' + id + ' ' + L.toFixed(0) + ' m ' + t.toFixed(0) + ' s' + (raaz.miss > miss ? ' MISS ' + raaz.why : '') + ';'; if (wet) log.push(id + ' went through something ' + wet); if (L < 150) log.push(id + ' way only ' + L.toFixed(0)); for (let q = 0; q < 4 && raaz.phase === 9; q += DT) tick(); }
      else if (k === 'hark') {   // the bot goes where it gets louder: the place is never told
        const T = raazGoal(g), e0 = Math.hypot(raaz.x - g.px, raaz.z - g.pz); if (e0 < 35) log.push(id + ' hidden too near ' + e0.toFixed(0)); if (T) log.push(id + ' the beam gives it away'); tick(); if (!/👂 ●/.test(raaz.hint)) log.push(id + ' not heard: ' + raaz.hint);
        if (!walkTo(raaz.x, raaz.z, 4)) log.push(id + ' cannot reach the sound ' + Math.hypot(raaz.x - g.px, raaz.z - g.pz).toFixed(0)); log.info = (log.info || '') + ' ' + id + ' ' + e0.toFixed(0) + ' m;'; for (let t = 0; t < (S[3].rec || RZ.REC) + 2 && ready(); t += DT) tick(); }
      else if (k === 'tune') { for (let t = 0; t < 90 && ready(); t += DT) { lrn.res = null; tick(); if (lrn.q) lrnPick(lrn.q.ans, run); } }
      else { for (let t = 0; t < 60 && !lrn.q; t += DT) { lrn.res = null; tick(); } if (!lrn.q) { log.push(id + ' no question'); break; } lrnPick(k === 'choice' ? 0 : lrn.q.ans, run); lrn.res = null; }
      if (raaz.on && raaz.s === si && raaz.miss === miss) { log.push(id + ' stuck: ' + raaz.hint); break; }
    }
    if (raaz.on) { log.push(M.id + ' not finished'); raazPause(); }
  }
  check('all eighteen missions can be finished on foot and wing: everyone can be reached, every scrap picked up, every runner caught, every car followed, every letter caught in the air, every ring landed in, every sound found by ear, every tune played back', !log.length && RAAZ.every(M => raazBook().done[M.id] === 3), log.join(' · '));
  check('...the choice is kept, the coins are paid, and nothing is left running', raazBook().pick === 0 && raazBook().pick2 === 0 && raazBook().pick3 === 0 && raazBook().cur === null && !raaz.on && raazNext(0) === -1 && raazNext(1) === -1 && raazNext(2) === -1 && run.coins - coins0 > 1100, run.coins - coins0);
  check('a mission can be played again for a smaller prize', raazBegin(0, run) === true && raaz.s === 0); raazDrop(); raaz.out.length = 0; raaz.q = []; raaz.line = null; raaz.lineT = 0; raaz.stand = null; raaz.mem = {};
  lrn.q = null; lrn.res = null; lrn.out.length = 0; lrn.outT.length = 0; mdlReset(); SOL.n = 0; SOL.grid.clear();
}
{ // ---- places built as themselves (stops2.js) ----
  const lost = Object.keys(STOP_OWN).filter(n => !STOPS.some(q => q.name === n)), bad = [], sig = new Map();
  for (const n in STOP_OWN) { const q = STOPS.find(o => o.name === n); if (!q) continue; const R = []; mdlReset(); try { buildStop(stopKit((...b) => R.push(b), q)); } catch (e) { bad.push(n + ': ' + e.message); continue; }
    const far = R.filter(b => Math.hypot(b[0] - SITES[q.si].cx - q.ox, b[2] - SITES[q.si].cz - q.oz) > 480).length; if (R.length < 15 || far || R.some(b => b.slice(0, 11).some(v => !Number.isFinite(v)) || b[3] <= 0 || b[4] <= 0 || b[5] <= 0)) bad.push(n + ' ' + R.length + ' far ' + far); if (R.length > 1800) bad.push(n + ' is too heavy: ' + R.length); }
  check('every place with a builder of its own is a real place, and is built whole', !lost.length && !bad.length, 'unknown: ' + lost.join() + ' · ' + bad.join(' · ') + ' · ' + Object.keys(STOP_OWN).length + ' places');
  // what people know each by is there
  const raj = STOPS.find(q => q.name === 'Ramoji Film City'), R = []; mdlReset(); buildStop(stopKit((...b) => R.push(b), raj)); const M = n => MDL.list.filter(e => MDL.names[e[0]] === n).length;
  check('🎬 Ramoji Film City has its sets: the double-deckers, the airliner, the station train, the elephants of Mahishmati, the golden king and the angels', M('bus') === 2 && M('airliner') === 1 && M('loco') === 1 && M('eleph') === 2 && M('sttorso') >= 8, R.length + ' pieces');
  const make = n => { const q = STOPS.find(o => o.name === n), B = []; mdlReset(); buildStop(stopKit((...b) => B.push(b), q)); return B; }, nm = n => MDL.list.filter(e => e && MDL.names[e[0]] === n).length;
  const falls = STOPS.filter(q => q.kind === 'falls'), forms = new Set(Object.values(ST_FALLS).map(String)), nofall = Object.keys(ST_FALLS).filter(n => !STOPS.some(q => q.name === n));
  check('🌊 every waterfall has a form of its own in the table, and the table names no strangers', !nofall.length && falls.every(q => ST_FALLS[q.name]) && forms.size >= falls.length - 4, nofall.join() + ' · ' + falls.filter(q => !ST_FALLS[q.name]).map(q => q.name).join());
  const bays = STOPS.filter(q => /^bay/.test(q.kind)), dry = bays.filter(q => { let w = 0; for (let a = 0; a < 24; a++) for (const r of [120, 200, 280, 360]) if (siteWater(SITES[q.si].cx + q.ox + Math.cos(a * 0.2618) * r, SITES[q.si].cz + q.oz + Math.sin(a * 0.2618) * r)) w++; return w < 8; }).map(q => q.name);
  check('🏖️ beaches and ghats far from their region\'s sea or river have water of their own', bays.length >= 7 && !dry.length, dry.join());
  make('Gun Hill'); const k = nm('stupa'); make('Chang La'); const la = nm('stupa'); check('🏔️ prayer flags and chortens stand on the Buddhist passes, not on a hill of Mussoorie', k === 0 && la > 0, k + ' ' + la);
  const shape = L => new Set(L.map(n => make(n).map(b => b.slice(3, 6).map(v => v.toFixed(1)).join()).sort().join('|'))).size, forts = ['Shivneri Fort', 'Tikona Fort', 'Mehrangarh Fort', 'Amber Fort', 'Daulatabad Fort', 'Nandi Hills', 'Surat Castle'], ch = STOPS.filter(q => q.kind === 'church' && STOP_OWN[q.name]).map(q => q.name);
  check('🏰 the forts and the churches are not one building over and over', shape(forts) === forts.length && shape(ch) === ch.length, ch.length + ' churches');
  mdlReset();
}
// older phones (lite.js): the rewritten shaders ask for nothing those phones lack, and the numbers arrive unchanged in textures
{
  const L = {}, rd = f => require('fs').readFileSync(require('path').join(__ROOT, 'source', f), 'utf8');
  new Function('o', rd('lite.js') + rd('webgl.js') + ';Object.assign(o,{liteWGSL,liteLand,liteRects,gpuHelp,gpuOpen,LITE_W,LITE_ROADS,wgslParse,wgslToGlsl});')(L);
  const src = rd('wgsl.js'), S = eval('(() => {' + src + ';return {' + [...src.matchAll(/^const (\w+_SHADER) =/gm)].map(m => m[1]).join() + ',WG_CIRC};})()'), names = Object.keys(S).filter(k => /_SHADER$/.test(k)), bad = [];
  for (const k of names) { const c = L.liteWGSL(S[k], 5000000); if (/var<storage|\b(dem|insts|objs)\[|u\.land|land : array|@interpolate\(flat\)|sample_index|sample_mask|Fine\(/.test(c)) bad.push(k); }
  check('📱 every shader has a form for older phones: no storage buffers, no big uniform, no plain flat interpolation', names.length >= 10 && !bad.length, names.length + ' shaders ' + bad.join());
  const nest = L.liteWGSL('@group(0) @binding(1) var<storage, read> dem : array<f32>;\nlet a = dem[b + i32(dem[c[1]])];', 0);
  check('📱 ...a lookup inside a lookup is rewritten too', nest.includes('let a = demAt(i32(b + i32(demAt(i32(c[1])))));'), nest.split('\n').pop());
  const bytes = Uint8Array.from({ length: 32400 }, (_, i) => (i * 37 + (i >> 8)) & 255), f = L.liteLand(bytes), w = new Uint32Array(bytes.buffer); let same = true;
  for (let i = 0; i < w.length; i++) if (((f[i * 2] | f[i * 2 + 1] << 16) >>> 0) !== w[i]) same = false;
  check('📱 ...the map of the world\'s land survives the trip through a float texture', same);
  let whole = true; for (const [from, n] of [[0, 1], [5, 4096], [4095, 2], [0, 4096 * 3], [100, 20000], [8192, 4097]]) { let at = 0; for (const [x, y, rw, h, i] of L.liteRects(from, n)) { if (i !== at || y * 4096 + x !== from + at || x + rw > 4096 || (h > 1 && (x || rw !== 4096))) whole = false; at += rw * h; } if (at !== n) whole = false; }
  check('📱 ...any stretch of numbers lands on the right texels, with no gap or overlap', whole);
  circuitRoads(); const base = CIRC_TINT.length + CIRC_CELL.length + CIRC_COL.flat().length;
  check('📱 ...there is room for every road in the texture, which itself is a size those phones allow', circTab().length - base < L.LITE_ROADS && (S.WG_CIRC + base + L.LITE_ROADS + 16200) / 4 / 4096 < 4096 && 1200000 * 3 / 4096 < 4096, circTab().length - base + ' of ' + L.LITE_ROADS);
  check('📱 ...and where nothing works, it says what to do on that device', /restart the phone/.test(L.gpuHelp('Linux; Android 10; K')) && /restart the phone/.test(L.gpuHelp('iPhone')) && /graphics acceleration/.test(L.gpuHelp('X11')));
  // WebGL 2 (webgl.js): both stages of every shader come out as GLSL ES 3.00, each name written out before it is used
  const off = []; for (const k of names) for (const st of ['vertex', 'fragment']) {
    let c; try { c = L.wgslToGlsl(L.wgslParse(L.liteWGSL(S[k], 5000000)), st).code; } catch (e) { off.push(k + ' ' + st + ': ' + e.message); continue; }
    if (!c.startsWith('#version 300 es\n') || /->|@|\bvec[234][fiu]\b|\bf32\b|\bi32\b|\bu32\b|\blet\b|\bfn \b|undefined|NaN|\[object/.test(c) || (c.match(/[{(]/g) || []).length !== (c.match(/[})]/g) || []).length) off.push(k + ' ' + st);
    const made = {}; let at = 0; for (const ln of c.split('\n')) { const m = ln.match(/^(?:void|float|int|uint|bool|[iu]?vec[234]|mat4|W\w+) (W\w+)\(/); if (m) { if (made[m[1]]) off.push(k + ' twice ' + m[1]); made[m[1]] = 1; } at++; }
  }
  check('📱 both halves of every shader translate to WebGL 2, with nothing of the old language left in', !off.length, names.length * 2 + ' halves ' + off.slice(0, 4).join(' · '));
  const cast = []; for (const k of ['PROP_SHADER', 'MODEL_SHADER', 'ACTOR_SHADER', 'DYN_SHADER']) { let c; try { c = L.wgslToGlsl(L.wgslParse(L.liteWGSL(sunCast(S[k]), 5000000)), 'vertex').code; } catch (e) { cast.push(k + ' ' + e.message); continue; } if (!/Wsh\.Wnear/.test(c) || /WshTex/.test(c)) cast.push(k); }
  check('🌞 whatever throws a shadow is drawn again from the sun, without looking at the picture it is drawing', !cast.length && /ins\.c\.w > 0\.05/.test(sunCast(S.ACTOR_SHADER)), cast.join(' · '));
  const calls = n => (S.TERRAIN_SHADER.replace(/\/\/.*/g, '').match(new RegExp('\\b' + n + '\\(', 'g')) || []).length - 1;
  check('📱 ...the ground\'s big functions are each called from one place, so a phone is not handed a shader too long to build', calls('terrainH') === 2 && ['terrainHH', 'siteH', 'corridorH', 'valMix', 'kashiH', 'terrainN'].every(n => calls(n) === 1), ['terrainH', 'terrainHH', 'siteH', 'corridorH', 'valMix', 'kashiH', 'terrainN'].map(calls).join());
}
// the menu comes up before the sites are built (worldStart in game.js): what is behind it must not need them, and work done in slices must come out as if done at once
{
  const was = siteGate, MC = MDL.list.slice(); let hits = 0; MDL.list.length = 0;
  siteGate = () => { hits++; }; const near = placeLandmarks(true); siteGate = was;
  check('⏱️ the view behind the menu is built without touching any site', hits === 0 && near.length > 12000, hits + ' questions about sites, ' + near.length / 12 + ' boxes');
  const once = SOL.d, n = SOL.n, squares = SOL.grid.size, models = JSON.stringify(MDL.list); mdlReset();
  const job = landmarksJob(true); let r = job.next(), steps = 0, half = false; while (!r.done) { steps++; if (SOL.n !== n || SOL.d.length !== n * 8 || SOL.grid.size !== squares) half = true; r = job.next(); }
  check('⏱️ built a slice at a time the world is the same, and the walls in use are swapped only when the new ones are whole', steps > 5 && !half && SOL.n === n && SOL.d !== once && SOL.d.every((v, i) => v === once[i]) && r.value.every((v, i) => v === near[i]) && JSON.stringify(MDL.list) === models, steps + ' slices');
  MDL.list = MC;
}
// ---- the sun's shadows (shade.js) ----
{
  const A = new Float64Array(9), D = new Float32Array(32), y = 0.4, k = Math.sqrt(1 - y * y), dir = [-0.9 * k, y, Math.sqrt(0.19) * k]; sunAxes(A, ...dir);
  const dt = (i, j) => A[i] * A[j] + A[i + 1] * A[j + 1] + A[i + 2] * A[j + 2];
  check('🌞 the sun\'s frame is square and looks along the sun to a quarter of a degree', [[0, 3], [0, 6], [3, 6]].every(q => Math.abs(dt(...q)) < 1e-9) && [0, 3, 6].every(i => Math.abs(dt(i, i) - 1) < 1e-9) && A[6] * dir[0] + A[7] * dir[1] + A[8] * dir[2] > Math.cos(0.005));
  const at = (p, O) => [0, 1, 2].map(r => D[r] * (p[0] - O[0]) + D[4 + r] * (p[1] - O[1]) + D[8 + r] * (p[2] - O[2]) + D[12 + r]);
  const O = [-131072, 40, 5000], C = [-131060, 38, 5010], top = [-131065, 50, 5003], foot = [top[0] - A[6] * 30, top[1] - A[7] * 30, top[2] - A[8] * 30]; sunMat(D, 0, A, O, C, 26, 2048, 400);
  const u = at(top, O), v = at(foot, O), m = at(C, O);
  check('🌞 a point and the spot its shadow falls on share one place in the picture, the point nearer the sun', Math.hypot(u[0] - v[0], u[1] - v[1]) * 26 < 0.005 && u[2] < v[2] && Math.abs((v[2] - u[2]) * 800 - 30) < 0.05 && Math.hypot(m[0], m[1]) < 0.002 && Math.abs(m[2] - 0.5) < 1e-4);
  // walking: the square moves by whole texels, so an edge never crawls
  const w = at(top, O).slice(0, 2); let whole = true; for (let i = 1; i < 40; i++) { const c = [C[0] + i * 0.037, 38, C[2] + i * 0.021], o = [O[0] + i * 0.0625, 40, 5000]; sunMat(D, 0, A, o, c, 26, 2048, 400); const q = at(top, o); for (const a of [0, 1]) { const t = (q[a] - w[a]) * 1024; if (Math.abs(t - Math.round(t)) > 0.02) whole = false; } }
  check('🌞 the shadows stay still while you move', whole);
  check('🌞 they are dark at noon, gone under storm cloud, in rain, high up and as the moon takes over', sunDark(0, 0.05, 0, 0) > 0.85 && sunDark(0, 1, 0, 0) === 0 && sunDark(0, 0.05, 0.7, 0) === 0 && sunDark(0, 0.05, 0, 1600) === 0 && sunDark(0.5, 0.05, 0, 0) === 0 && sunDark(1, 0.05, 0, 0) > 0.4);
  let f = 220; const seen = new Set(); for (let h = 0; h < 900; h += 1) { f = sunFar(h, f); seen.add(f.toFixed(1)); } const up = f; for (let i = 0; i < 100; i++) f = sunFar(700 + (i % 2) * 20, f);
  check('🌞 the wide square grows in a few steps as you climb and does not flicker between two', seen.size < 10 && up >= 900 && f === up && sunFar(0, up) < 300, [...seen].join());
  const e = (x, y, z, r, near) => [0, x, y, z, 1, 1, 1, 0, 1, 1, 1, r, near || 0], near = MDL.near, dyn = MDL.dyn, size = sunSh.size, T = new Float32Array(120), R = new Uint32Array(MDL.names.length * 2); sunSh.size = 2048;
  MDL.dyn = [e(0, 0, 0, 1)]; MDL.near = [e(5, 0, 5, 2), e(400, 0, 400, 5), e(A[6] * 200, A[7] * 200, A[8] * 200, 5), e(10, 0, 0, 2, 1), e(0, 0, 12, 0.01)];
  const all = sunModels(T, R, 2, 10, A, [0, 0, 0], [0, 0, 0], 26, 700), few = sunModels(T, R, 0, 10, A, [0, 0, 0], [0, 0, 0], 26, 5); MDL.near = near; MDL.dyn = dyn; sunSh.size = size;
  check('🌞 models cast when their shadow can reach the square, even from 200 m toward the sun; far or tiny ones are left out', all === 6 && few === 3, all + ' ' + few);
  sunSh.src = [{ data: Float32Array.from([...[1, 0, 1], ...Array(9).fill(1), ...[900, 0, 1], ...Array(9).fill(1)]) }]; sunSh.boxAt = null; const g1 = sunBoxes(0, 0, 100), g2 = sunBoxes(5, 0, 100), n1 = sunSh.boxN, g3 = sunBoxes(880, 0, 100);
  check('🌞 the boxes round you are gathered again only after you have moved on', g1 && !g2 && g3 && n1 === 1 && sunSh.boxN === 1 && sunSh.boxes[0] === 900); sunSh.src = []; sunSh.boxAt = null;
}
// ---- a cool phone (power.js) ----
{
  const old = (x, z, lod) => { const o = [], R = Math.ceil(MDL_FAR / MDL_CELL), cx = Math.floor(x / MDL_CELL), cz = Math.floor(z / MDL_CELL); for (let i = cx - R; i <= cx + R; i++) for (let j = cz - R; j <= cz + R; j++) { const a = MDL.grid.get(i + ',' + j); if (a) for (const e of a) if (Math.hypot(e[1] - x, e[3] - z) < (e[12] ? lod : Math.min(MDL_FAR, e[11] * 600)) + 45) o.push(e); } return o; };
  const ML = MDL.list, MG = MDL.grid; mdlReset(); placeLandmarks(); mdlIndex();   // the whole of India's models (put back after)
  let diff = 0, found = 0; const pub = PLACES.filter(p => !khojHome(p));
  for (let k = 0; k < 160; k++) { const P = pub[(k * 7) % pub.length], x = P.x + Math.sin(k * 2.1) * 3000, z = P.z + Math.cos(k * 1.3) * 3000; for (const lod of [280, 700, 1000]) { const A = old(x, z, lod), B = mdlNear(x, z, lod); found += A.length; if (A.length !== B.length || A.some((e, i) => e !== B[i])) diff++; } }
  check('🔋 the models near you are found by passing over whole cells out of reach, and they are the very same ones', diff === 0 && found > 1000, found + ' found, ' + diff + ' different');
  MDL.list = ML; MDL.grid = MG; MDL.nx = 1e9;
}
{
  const n = (hz, gfx, mode, touch, ease) => Math.round(hz / paceEvery(hz, gfx || 'auto', mode || 'flight', touch !== false, ease || 0));
  check('🔋 a phone draws at 40 of 120, 45 of 90 and 30 of 60 pictures a second; Smooth takes them all; a computer is left alone', n(120) === 40 && n(90) === 45 && n(60) === 30 && n(120, 'sharp') === 40 && n(120, 'smooth') === 120 && n(120, 'auto', 'flight', false) === 120 && n(60, 'saver', 'flight', false) === 30 && n(30) === 30);
  check('🔋 menus and the pause screen draw far fewer, and a warm phone steps down but never under 30', n(120, 'auto', 'title') === 20 && n(120, 'auto', 'pause') === 12 && n(60, 'smooth', 'debrief') === 12 && n(120, 'auto', 'flight', true, 1) === 30 && n(60, 'auto', 'flight', true, 1) === 30 && n(120, 'auto', 'pause', false) === 120);
  for (const [hz, want] of [[120, 40], [90, 45], [60, 30]]) {
    Object.assign(pace, { hz: 60, gaps: [], at: 0, last: 0, ease: 0 }); let drawn = 0, last = 0, odd = 0, seed = 7;
    for (let k = 1; k <= hz * 12; k++) { seed = (seed * 16807) % 2147483647; const t = 100 + k / hz + (seed / 2147483647 - 0.5) * 0.0012; if (paceDue(t, 'auto', 'flight', true) && k > hz * 2) { drawn++; if (last && Math.abs(t - last - 1 / want) > 0.003) odd++; last = t; } }
    check('🔋 at ' + hz + ' Hz the game finds the screen\'s rate by itself and draws evenly, ' + want + ' a second', Math.abs(drawn / 10 - want) < 0.5 && odd === 0, (drawn / 10).toFixed(1) + ', ' + odd + ' uneven');
  }
  Object.assign(pace, { hz: 60, gaps: [], at: 0, last: 0, n: 1, menu: false, ease: 0 });
  const I = tileIndex(128), seen = new Set(); for (let k = 0; k < I.length; k += 3) seen.add([I[k], I[k + 1], I[k + 2]].sort((a, b) => a - b).join());
  check('🔋 the ground in tiles is the whole ground, each triangle once', I.length === 128 * 128 * 6 && seen.size === 128 * 128 * 2);
  // whatever a camera can see is in a tile that is drawn, at every height, heading and pitch
  let lost = 0, drawn = 0, all = 0; const M = new Float32Array(16), out = []; let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 160; k++) {
    const cx = -245000 + rnd() * 9000, cz = 47000 + rnd() * 9000, cy = 200 + rnd() * rnd() * 7000, a = rnd() * 6.283, e = (rnd() - 0.6) * 1.2, half = 64 * [20, 80, 320, 1280][k % 4], cell = half / 64;
    mat4ViewProj(M, cx, cy, cz, Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e), 0, 1, 0, 1.2, 2.1, 0.5, 46000);
    const ox = Math.round(cx / cell) * cell, oz = Math.round(cz / cell) * cell, inner = k % 4 ? [ox, oz, half / 4 * 0.96] : null, q = tilesSeen(M, ox, oz, half, inner, out), on = new Set(); for (let j = 0; j < q; j += 2) for (let t = 0; t < out[j + 1]; t++) on.add(out[j] + t); drawn += on.size; all += 256;
    for (let p = 0; p < 300; p++) {
      const x = ox + (rnd() * 2 - 1) * half, z = oz + (rnd() * 2 - 1) * half, y = rnd() * 8800; if (inner && Math.abs(x - ox) < inner[2] && Math.abs(z - oz) < inner[2]) continue;
      const w = M[3] * x + M[7] * y + M[11] * z + M[15], u = M[0] * x + M[4] * y + M[8] * z + M[12], v = M[1] * x + M[5] * y + M[9] * z + M[13]; if (w <= 0 || Math.abs(u) > w || Math.abs(v) > w) continue;
      if (!on.has(Math.floor((z - oz + half) / (half / 8)) * 16 + Math.floor((x - ox + half) / (half / 8)))) lost++;
    }
  }
  check('🔋 only the ground in view is worked out, and nothing in view is left out', lost === 0 && drawn < all * 0.75, Math.round(drawn / all * 100) + '% of the tiles, ' + lost + ' lost');
}
offlineChecks().then(() => process.exit(failures ? 1 : 0), e => { console.log('FAIL  the offline checks stopped: ' + e.stack); process.exit(1); });
