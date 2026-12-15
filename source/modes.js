// ---- L: one key for every way to get about. The picker offers what fits where you stand: on water a boat or a raft,
// on land the glider, a bike or a jetpack, a camel in the desert, a yak and skis on the snow, an aeroplane and a helicopter
// at the airport, and at ISRO's launch pads a rocket to space. DOM-free (runs in node for tests). ----
VEH.BOAT = 8; VEH.JET = 9; VEH.PLANE = 10; VEH.ROCKET = 11;
VEH_NAME.push('boat', 'jetpack', 'aeroplane', 'rocket');
const SPACE_ALT = 100000;   // the Karman line: space begins here (metres above the pad)
const ORBIT_ALT = 400000;   // where the rocket settles: about the height of the space station
const VIEW_MAX = 36000000;  // W in orbit climbs the view as high as a geostationary satellite (the rocket itself stays at
                            // 400 km; only the view of the Earth rises, so the game's 32-bit positions never get coarse)

// ---- where things are ----
// water you can float on: a site's real rivers, lakes and sea, the Ganga at Kashi, the rafting Ganga in Uttarakhand
function waterAt(x, z) {
  if (x < -80000) return siteWater(x, z);
  if (x < -25000) return Math.abs(x - kashiGX(z)) < KASHI.hw - 8;
  return x > 20000 && z > RAFT_Z0 + 200 && z < RAFT_Z1 && Math.abs(x - raftRiverX(z)) < RAFT_HALF;
}
// the nearest water within r metres (into out), or false
function waterNear(x, z, r, out) {
  if (waterAt(x, z)) { out[0] = x; out[1] = z; return true; }
  for (let d = 8; d <= r; d += 8) for (let a = 0; a < 16; a++) {
    const wx = x + Math.cos(a * 0.3927) * d, wz = z + Math.sin(a * 0.3927) * d;
    if (waterAt(wx, wz)) { out[0] = wx; out[1] = wz; return true; }
  }
  return false;
}
function dryNear(x, z, r, out) {
  for (let d = 6; d <= r; d += 6) for (let a = 0; a < 16; a++) {
    const wx = x + Math.cos(a * 0.3927) * d, wz = z + Math.sin(a * 0.3927) * d;
    if (!waterAt(wx, wz)) { out[0] = wx; out[1] = wz; return true; }
  }
  return false;
}
const _mw = [0, 0];
// an ISRO launch site's pad within reach: the site, or null
function isroPadNear(x, z, r) {
  if (x > -80000) return null;
  const S = SITES[siteIdx(x, z)];
  return S.isro && Math.hypot(x - S.cx, z - S.cz) < (r || 450) ? S : null;
}
function hubNear(kind, x, z, r) {
  if (typeof hubsInit === 'function') hubsInit();
  for (let i = 0; i < HUBS.length; i++) { const h = HUBS[i]; if (h.kind === kind && Math.hypot(h.x - x, h.z - z) < r) return h; }
  return null;
}

// ---- the menu ----
const MODES = {
  walk: ['🚶', 'On foot'], glider: ['🪂', 'Paraglider'], bike: ['🏍', 'Trail bike'], jet: ['🎒', 'Jetpack'],
  boat: ['🚤', 'Speedboat'], raft: ['🛶', 'Raft'], camel: ['🐪', 'Camel'], yak: ['🐃', 'Yak'], ski: ['⛷', 'Skis'],
  skate: ['⛸', 'Ice skates'], train: ['🚂', 'Toy train'], plane: ['✈', 'Aeroplane'], heli: ['🚁', 'Helicopter'], rocket: ['🚀', 'Rocket to space'],
};
function modesAt(g) {
  const x = g.px, z = g.pz, L = [], wet = waterAt(x, z), nearW = waterNear(x, z, 60, _mw);
  if (g.state === 'vehicle') L.push('walk');
  if (isroPadNear(x, z)) L.push('rocket');
  if (hubNear(HUB.AIR, x, z, 700)) L.push('plane');
  if (hubNear(HUB.AIR, x, z, 700) || hubNear(HUB.HELI, x, z, 250) || vehicleAt(x, z) === VEH.HELI) L.push('heli');
  if (nearW) L.push('boat', 'raft');
  if (!wet) {
    L.push('glider');
    const ice = iceAt(x, z) >= 0, snow = !ice && snowAt(x, z);
    if (ice) L.push('skate');
    if (snow) L.push('ski', 'yak');
    else if ((x > -25000 && dryAt(x, z) > 0.55) || (x < -80000 && SITES[siteIdx(x, z)].name === 'Pangong Tso')) L.push('yak');   // the cold desert
    if (desertAt(x, z)) L.push('camel');
    if (!ice) L.push('bike');
    L.push('jet');
    if (vehicleAt(x, z) === VEH.TRAIN) L.push('train');
  }
  const cur = modeOf(g);
  return L.filter((m, i) => L.indexOf(m) === i && m !== cur);
}
// what you are on now, as a menu id
function modeOf(g) {
  if (g.state === 'walking') return 'walk';
  if (g.state !== 'vehicle') return 'glider';
  const v = g.veh;
  return v === VEH.BIKE ? 'bike' : v === VEH.SKI ? 'ski' : v === VEH.HELI ? 'heli' : v === VEH.RAFT ? 'raft' : v === VEH.TRAIN ? 'train' : v === VEH.SKATE ? 'skate'
    : v === VEH.YAK ? (desertAt(g.px, g.pz) ? 'camel' : 'yak') : v === VEH.BOAT ? (g.craft ? 'raft' : 'boat') : v === VEH.JET ? 'jet' : v === VEH.PLANE ? 'plane' : 'rocket';
}
// can you switch now? (stopped, on the ground or the water). Returns '' or the reason not
function modeCanSwitch(g) {
  if (g.state === 'walking') return '';
  if (g.state === 'flying' || g.state === 'inflating') return 'Land first';
  if (g.state !== 'vehicle') return 'Not now';
  if (g.veh === VEH.ROCKET) return g.rk ? 'Not during a launch' : '';
  const gy = floorAt(g.px, g.pz, g.py - 1.2);
  if (g.veh === VEH.HELI || g.veh === VEH.JET) return g.py - gy > 3 ? 'Land first' : Math.hypot(g.hvx || 0, g.hvz || 0) > 4 ? 'Slow down first' : '';
  if (g.veh === VEH.PLANE) return g.py - gy > 3 ? 'Land first' : Math.abs(g.vspd) > 6 ? 'Stop on the runway first' : '';
  return Math.abs(g.vspd || 0) > 5 ? 'Slow down first' : '';
}
// switch to a mode (the caller checked modeCanSwitch); returns a short line for the toast
function modeSelect(g, id) {
  if (g.state === 'vehicle') modeLeave(g);
  const x = g.px, z = g.pz;
  if (id === 'walk') return 'On foot';
  if (id === 'glider' && g.wt && g.wt.torn) return '🪡 Your wing is torn · the crew carries a spare (Tab, or wait for the jeep)';
  if (id === 'glider') { g.state = 'inflating'; g.runY = undefined; g.inflation = 0; g.airspeed = Math.max(0, g.walkV || 0); g.message = 'Hold W and run — the wing is coming up'; return 'Paraglider · hold W and run to launch'; }
  if (id === 'boat' || id === 'raft') {
    if (!waterNear(x, z, 60, _mw)) return 'No water here';
    g.px = _mw[0]; g.pz = _mw[1];
    if (id === 'raft' && x > 20000) { vehicleEnter(g, VEH.RAFT); return 'On the raft · ride the Ganga'; }
    vehicleEnter(g, VEH.BOAT); g.craft = id === 'raft' ? 1 : 0; g.vspd = 0; g.vw = worldOf(g.px, g.pz);
    // face the open water
    let best = g.heading, bw = -1;
    for (let a = 0; a < 16; a++) { let n = 0; for (let d = 20; d <= 120; d += 20) if (waterAt(g.px + Math.sin(a * 0.3927) * d, g.pz + Math.cos(a * 0.3927) * d)) n++; if (n > bw) { bw = n; best = a * 0.3927; } }
    g.heading = best; g.py = drawnHeight(g.px, g.pz) + 0.9;
    return id === 'raft' ? 'On a raft · W paddle, A/D steer' : 'Speedboat · W throttle, A/D steer, B boost';
  }
  if (id === 'jet') { vehicleEnter(g, VEH.JET); g.vw = worldOf(x, z); g.py = g.deckY + 1.2; return 'Jetpack · Space up, Shift down, W forward'; }
  if (id === 'plane') {
    const h = hubNear(HUB.AIR, x, z, 700); if (!h) return 'No airport here';
    vehicleEnter(g, VEH.PLANE); g.px = h.x; g.pz = h.z - 380; g.heading = 0; g.thr = 0; g.vspd = 0; g.vy = 0; g.vw = worldOf(g.px, g.pz);
    g.py = drawnHeight(g.px, g.pz) + 1.9; g.pitch = 0; g.roll = 0; g.planeAir = 0;
    return 'Aeroplane on the runway · hold W for throttle, Space to lift off';
  }
  if (id === 'heli') {
    const h = hubNear(HUB.HELI, x, z, 700) || hubNear(HUB.AIR, x, z, 700);
    if (h && h.kind === HUB.HELI) { g.px = h.x; g.pz = h.z; } else if (h) { g.px = h.x + 70; g.pz = h.z + 120; }
    vehicleEnter(g, VEH.HELI); return 'Helicopter · Space up, Shift down, W forward';
  }
  if (id === 'rocket') {
    const S = isroPadNear(x, z); if (!S) return 'No launch pad here';
    vehicleEnter(g, VEH.ROCKET); g.px = S.cx; g.pz = S.cz; g.py = terrainHeight(S.cx, S.cz) + 1; g.heading = Math.PI / 2;   // the trajectory heads east, over the sea
    g.rk = 0; g.rkT = 0; g.rkV = 0; g.rkBase = g.py; g.rkSite = S.i; g.pitch = 0; g.roll = 0; g.hvx = 0; g.hvz = 0; g.boosters = 1; g.fairing = 1; g.moon = 0; g.moonR = 0; g.moonBurn = 0;
    return 'On the pad at ' + S.name + ' · W or Space to start the countdown';
  }
  const kind = id === 'bike' ? VEH.BIKE : id === 'ski' ? VEH.SKI : id === 'skate' ? VEH.SKATE : id === 'train' ? VEH.TRAIN : VEH.YAK;
  vehicleEnter(g, kind);
  return 'On the ' + (id === 'camel' ? 'camel' : VEH_NAME[kind]);
}
// leave whatever you are on, onto your feet (dry ground)
function modeLeave(g) {
  let feet = g.py - 1.2, moved = g.veh === VEH.BOAT || g.veh === VEH.RAFT || g.veh === VEH.TRAIN || g.veh === VEH.ROCKET;
  if (g.veh === VEH.BOAT || g.veh === VEH.RAFT) { if (dryNear(g.px, g.pz, 400, _mw)) { g.px = _mw[0]; g.pz = _mw[1]; } }
  if (g.veh === VEH.TRAIN) g.pz = railZ(g.px) - 6;
  if (g.veh === VEH.ROCKET) { const S = SITES[g.rkSite]; if (S) { g.px = S.cx - 45; g.pz = S.cz - 30; } }
  g.state = 'walking'; g.veh = 0; g.walkV = 0; g.vspd = 0; g.vy = 0; g.air = 0; g.roll = 0; g.pitch = 0; g.rk = 0;
  g.py = (moved ? drawnHeight(g.px, g.pz) : floorAt(g.px, g.pz, feet)) + 1.2;   // on a roof you step out onto the roof
}

// ---- driving the new ones (called from vehicleStepCore) ----
// keep a craft inside the world it started in: turn it round at the edge
function modeBounds(g, dt) {
  if (inWorld(g.vw, g.px, g.pz)) { g.vlx = g.px; g.vlz = g.pz; return; }
  g.px = g.vlx === undefined ? g.px : g.vlx; g.pz = g.vlz === undefined ? g.pz : g.vlz; g.heading += Math.PI * dt * 2;
}
function modeStep(g, dt, inp, steer) {
  const dirX = Math.sin(g.heading), dirZ = Math.cos(g.heading);
  if (g.veh === VEH.BOAT) {
    // speedboat: W throttle, S astern, A/D steer (harder when fast); a raft paddles slowly. The shore stops you.
    const top = (g.craft ? 5 : 26) * ((g.boostT || 0) > 0 ? 1.7 : 1);
    const want = inp.w ? top : inp.s ? -top * 0.3 : 0;
    g.vspd += (want - g.vspd) * Math.min(1, dt * (inp.w || inp.s ? 0.9 : 0.5));
    g.heading -= steer * (g.craft ? 0.9 : 0.5 + Math.min(1, Math.abs(g.vspd) / 15) * 0.5) * dt;
    const nx = g.px + Math.sin(g.heading) * g.vspd * dt, nz = g.pz + Math.cos(g.heading) * g.vspd * dt;
    if (waterAt(nx, nz)) { g.px = nx; g.pz = nz; } else g.vspd *= -0.3;   // ran onto the bank: bump back
    modeBounds(g, dt);
    const t = (g.rt = (g.rt || 0) + dt), sp = Math.abs(g.vspd);
    g.py = drawnHeight(g.px, g.pz) + 0.9 + Math.sin(t * 2.3) * 0.08 + Math.sin(t * 7) * 0.04 * Math.min(1, sp / 10);
    g.pitch += ((g.craft ? 0 : Math.min(0.14, sp * 0.006)) + Math.sin(t * 1.7) * 0.03 - g.pitch) * Math.min(1, dt * 3);   // the bow lifts as it planes
    g.roll += (steer * Math.min(0.2, sp * 0.01) + Math.sin(t * 1.3) * 0.03 - g.roll) * Math.min(1, dt * 3);
    g.airspeed = sp; g.vx = Math.sin(g.heading) * g.vspd; g.vz = Math.cos(g.heading) * g.vspd; g.walkPhase += dt * (g.craft && inp.w ? 3 : 0);
    return;
  }
  if (g.veh === VEH.JET) {
    // jetpack: hovers on its own; Space climbs, Shift sinks, W/S fly forward and back, A/D turn. About 140 km/h flat out.
    g.rotor = (g.rotor || 0) + dt;
    g.heading -= steer * 1.6 * dt;
    const thrust = ((inp.w ? 16 : 0) - (inp.s ? 10 : 0)) * ((g.boostT || 0) > 0 ? 1.8 : 1);
    g.hvx += dirX * thrust * dt; g.hvz += dirZ * thrust * dt;
    const d = Math.exp(-dt * 0.4); g.hvx *= d; g.hvz *= d;
    const climb = (inp.jump ? 9 : 0) - (inp.run ? 9 : 0);
    g.vy += (climb - g.vy) * Math.min(1, dt * 2.5);
    g.px += g.hvx * dt; g.pz += g.hvz * dt; g.py += g.vy * dt;
    modeBounds(g, dt);
    g.vspd = g.hvx * dirX + g.hvz * dirZ;
    g.pitch += (-Math.max(-0.35, Math.min(0.35, g.vspd * 0.012)) - g.pitch) * Math.min(1, dt * 3);
    g.roll += (steer * 0.25 * Math.min(1, Math.abs(g.vspd) / 10) - g.roll) * Math.min(1, dt * 3);
    const gy = drawnHeight(g.px, g.pz) + 1.2;
    if (g.py < gy) { g.py = gy; g.vy = Math.max(0, g.vy); g.hvx *= 0.85; g.hvz *= 0.85; }
    if (g.py > gy + 2500) { g.py = gy + 2500; g.vy = Math.min(0, g.vy); }
    g.airspeed = Math.hypot(g.hvx, g.hvz); g.vx = g.hvx; g.vz = g.hvz; g.walkPhase = 0;
    return;
  }
  if (g.veh === VEH.PLANE) { planeStep(g, dt, inp, steer); return; }
  if (g.veh === VEH.ROCKET) { rocketStep(g, dt, inp, steer); return; }
}
// aeroplane: W/S throttle, Space pull up, Shift push down, A/D bank and turn. Rotate past 230 km/h; land under 300 km/h,
// gently, wings level. The airport's runway runs north-south.
function planeStep(g, dt, inp, steer) {
  g.thr = Math.max(0, Math.min(1, (g.thr || 0) + ((inp.w ? 0.45 : 0) - (inp.s ? 0.6 : 0)) * dt));
  const air = g.planeAir > 0, gy = drawnHeight(g.px, g.pz) + 1.9;
  const top = 40 + g.thr * 190 * ((g.boostT || 0) > 0 ? 1.4 : 1);   // up to ~830 km/h
  g.vspd += ((top - g.vspd) * (air ? 0.25 : 0.35) - (!air && inp.s && g.thr < 0.05 ? 9 : 0)) * dt;
  if (!air && g.thr < 0.02 && !inp.w) g.vspd = Math.max(0, g.vspd - 6 * dt);
  g.vspd = Math.max(0, g.vspd);
  const pitchIn = (inp.jump ? 1 : 0) - (inp.run ? 1 : 0);
  if (!air) {
    g.heading -= steer * 0.35 * Math.min(1, g.vspd / 20) * dt;
    g.roll += (0 - g.roll) * Math.min(1, dt * 5);
    g.pitch += ((pitchIn > 0 && g.vspd > 64 ? 0.16 : 0) - g.pitch) * Math.min(1, dt * 2);
    g.vy = 0; g.py = gy;
    if (g.pitch > 0.12 && g.vspd > 64) { g.planeAir = 1; g.vy = 3; }
  } else {
    g.roll += (steer * 0.75 - g.roll) * Math.min(1, dt * 1.6);
    g.pitch += (pitchIn * 0.35 - g.pitch * 0.15) * dt * 1.5;
    g.pitch = Math.max(-0.6, Math.min(0.5, g.pitch));
    g.heading -= Math.tan(g.roll) * 9.81 / Math.max(40, g.vspd) * dt * 1.6;
    const lift = Math.min(1, g.vspd / 70);   // below ~250 km/h the wing gives up: the nose drops and you sink
    g.vy += ((Math.sin(g.pitch) * g.vspd) - (1 - lift) * 25 - g.vy) * Math.min(1, dt * 2);
    g.py += g.vy * dt;
    if (g.py > gy + 12000) { g.py = gy + 12000; g.vy = Math.min(0, g.vy); }
    if (g.py <= gy) {   // touchdown: gentle and level is a landing, anything else is a crash
      if (g.vy < -7 || Math.abs(g.roll) > 0.35 || g.vspd > 95) g.vehCrash = g.vspd > 95 ? 'Too fast to land' : 'Hard landing in the aeroplane';
      g.py = gy; g.vy = 0; g.planeAir = 0; g.pitch = 0; g.roll = 0;
    }
  }
  g.px += Math.sin(g.heading) * Math.cos(g.pitch) * g.vspd * dt; g.pz += Math.cos(g.heading) * Math.cos(g.pitch) * g.vspd * dt;
  modeBounds(g, dt);
  g.rotor = (g.rotor || 0) + dt * (5 + g.thr * 40);
  g.airspeed = g.vspd; g.vx = Math.sin(g.heading) * g.vspd; g.vz = Math.cos(g.heading) * g.vspd;
}
// rocket: 0 on the pad, 1 countdown, 2 powered ascent, 3 in orbit, 4 coming home. A PSLV-like stack: six strap-ons drop at
// 25 s, the fairing opens above 80 km; the trajectory leans east over the sea. E (or L) in orbit brings you home.
function rocketStep(g, dt, inp, steer) {
  g.rkT += dt;
  const S = SITES[g.rkSite], alt = g.py - g.rkBase;
  g.rkMsg = '';
  if (g.rk === 0) {
    g.rkMsg = '🚀 ' + (S ? S.name : '') + ' · W or Space: start the countdown · L to get out';
    if (inp.w || inp.jump) { g.rk = 1; g.rkT = 0; g.rkCount = 5; }
    return;
  }
  if (g.rk === 1) {
    const left = 5 - Math.floor(g.rkT);
    g.rkMsg = left > 0 ? 'T – ' + left : 'Lift-off!';
    if (g.rkT >= 5.5) { g.rk = 2; g.rkT = 0; g.rkV = 0; }
    return;
  }
  if (g.rk === 2) {
    // thrust builds as the stack lightens; the pitch-over starts at 12 s and leans to 18 degrees
    const a = 22 + g.rkT * 3.2;
    g.rkV += a * dt;
    const lean = smoothstep(12, 40, g.rkT) * 0.31;
    g.pitch = -lean;
    g.py += g.rkV * Math.cos(lean) * dt;
    const hx = g.rkV * Math.sin(lean) * dt;
    if (S && Math.abs(g.px + hx - S.cx) < 5500) g.px += hx;   // downrange, but never out of the site's map
    if (g.rkT > 25) g.boosters = 0;
    if (alt > 80000) g.fairing = 0;
    g.rkMsg = alt < 1000 ? 'Lift-off · ' + Math.round(g.rkV * 3.6) + ' km/h' : (alt / 1000).toFixed(1) + ' km up · ' + Math.round(g.rkV * 3.6).toLocaleString('en-IN') + ' km/h' + (g.boosters ? '' : ' · strap-ons gone');
    if (alt > SPACE_ALT) { g.rk = 3; g.rkT = 0; g.rkSpace = 1; g.rkX = 0; g.rkView = ORBIT_ALT; g.heading = 0; }   // face north, toward India
    g.airspeed = g.rkV;
    return;
  }
  if (g.rk === 3) {
    // coasting up to orbit height and staying there; A/D turn to look round the Earth
    g.rkV += (0 - g.rkV) * Math.min(1, dt * 0.15);
    g.py += (g.rkBase + ORBIT_ALT - g.py) * Math.min(1, dt * 0.35);   // the upper stage raises the orbit: about 10 s
    g.pitch += (-1.35 - g.pitch) * Math.min(1, dt * 0.4);   // lie over into orbit
    g.heading -= steer * 0.6 * dt;
    // W climbs higher for a wider view (to see the whole of India and the Moon beside it), S comes back down
    g.rkView = Math.max(ORBIT_ALT, Math.min(VIEW_MAX, (g.rkView || ORBIT_ALT) * Math.exp(((inp.w ? 1 : 0) - (inp.s ? 1 : 0)) * 0.75 * dt)));
    g.rkX += (g.rkView - ORBIT_ALT - (g.rkX || 0)) * Math.min(1, dt * 3);
    const H = ORBIT_ALT + g.rkX, kmh = Math.round(3.6 * Math.sqrt(3.986e14 / (6371000 + H)));
    g.rkMsg = '🌏 ' + Math.round(H / 1000).toLocaleString('en-IN') + ' km above India · ' + kmh.toLocaleString('en-IN') + ' km/h · W higher · S lower · A/D look round · Space to the Moon · E come home';
    g.airspeed = 7660;
    if (inp.jump && g.rkT > 1.5) { g.rk = 5; g.rkT = 0; g.rkX0 = g.rkX || 0; }   // trans-lunar burn
    return;
  }
  if (g.rk === 5) {
    // to the Moon: the Earth falls away behind and the Moon swells ahead, about 16 s for 3,84,400 km
    const t = Math.min(1, g.rkT / 16);
    g.rkX = g.rkX0 + (VIEW_MAX - ORBIT_ALT - g.rkX0) * smoothstep(0, 0.55, t);
    g.moonR = 0.045 + 0.5 * smoothstep(0.35, 1, t) * smoothstep(0.35, 1, t);
    g.pitch += (-1.35 - g.pitch) * Math.min(1, dt * 0.4);
    g.heading -= steer * 0.6 * dt;
    g.rkMsg = '🌙 Trans-lunar coast · ' + Math.round(384400 * (1 - smoothstep(0, 1, t))).toLocaleString('en-IN') + ' km to the Moon';
    g.airspeed = 10900 * (1 - t * 0.7);
    if (t >= 1) { g.rk = 6; g.rkT = 0; g.moon = 1; g.moonH = 3000; g.moonV = -40; g.moonFuel = 100; g.rkX = 0; g.moonR = 0; g.pitch = 0; g.moonTries = (g.moonTries || 0); }
    return;
  }
  if (g.rk === 6) {
    // powered descent onto the Moon: one-sixth gravity, W fires the engine (fuel runs out), land under 4 m/s
    g.pitch += (0 - g.pitch) * Math.min(1, dt * 2); g.roll = 0;
    g.heading -= steer * 0.8 * dt;
    const burn = inp.w && g.moonFuel > 0;
    if (burn) g.moonFuel = Math.max(0, g.moonFuel - 2.4 * dt);
    g.moonBurn = burn ? 1 : 0;
    g.moonV += ((burn ? 4.4 : 0) - 1.62) * dt;
    g.moonH += g.moonV * dt;
    if (g.moonH <= 0) {
      if (g.moonV > -4.5) { g.rk = 7; g.rkT = 0; g.moonH = 0; g.moonV = 0; g.moonBurn = 0; g.moonLand = 1; }
      else { g.moonCrash = Math.round(-g.moonV * 3.6); g.moonTries++; g.moonH = 3000; g.moonV = -40; g.moonFuel = 100; }
      return;
    }
    g.rkMsg = '🌙 ' + Math.round(g.moonH).toLocaleString('en-IN') + ' m above the Moon · falling ' + Math.max(0, -g.moonV).toFixed(1) + ' m/s · fuel ' + Math.round(g.moonFuel) + '% · hold W to burn · land under 4 m/s';
    g.airspeed = Math.abs(g.moonV);
    return;
  }
  if (g.rk === 7) {
    g.moonBurn = 0; g.airspeed = 0; g.heading -= steer * 0.4 * dt;
    g.rkMsg = '🇮🇳 On the Moon, near its south pole · P for a postcard · A/D look round · E fly home';
    return;
  }
  if (g.rk === 4) {
    // re-entry: down through the fire, then the parachute (your own wing) opens over the pad
    // fast through the vacuum, then the air brakes you: about a minute from orbit to the parachute
    g.rkX = Math.max(0, (g.rkX || 0) * (1 - Math.min(1, dt * 1.5))); g.rkView = ORBIT_ALT;   // the view sinks back to orbit first
    const vt = alt > 70000 ? 12000 : alt > 15000 ? 1500 : 350;
    g.rkV += (vt - g.rkV) * Math.min(1, dt * (alt > 70000 ? 0.6 : 1.2));
    g.py -= g.rkV * dt;
    if (S) { g.px += (S.cx - g.px) * Math.min(1, dt * 0.3); g.pz += (S.cz - g.pz) * Math.min(1, dt * 0.3); }
    g.pitch += (Math.PI - 0.1 - g.pitch) * Math.min(1, dt * 0.8);   // heat shield first
    g.rkMsg = alt > 70000 ? '🔥 Re-entry · ' + Math.round(alt / 1000) + ' km' : 'Falling home · ' + Math.round(alt / 1000) + ' km';
    if (alt < 3500) g.rkHome = 1;   // the game turns this into a glider flight over the pad
    g.airspeed = g.rkV;
  }
}

// ---- the Moon lander: a gold-foil box on four splayed legs with round pads, a top deck, an antenna and a rover
// ramp; its engine burns blue-white while W is held. Feet at y = 0.
function writeLander(g, time) {
  const G = [0.85, 0.66, 0.25], W = [0.92, 0.92, 0.9], DK = [0.2, 0.21, 0.23], O = [1, 0.55, 0.1], GN = [0.1, 0.55, 0.25];
  vsol(g, 0, 1.6, 0, 0, 3.6, 0, 2.1, 2.1, 4, 1, 0.785, ...G, 0.95);                    // the gold-foil body
  vsol(g, 0, 3.6, 0, 0, 4.4, 0, 1.6, 1.4, 4, 1, 0.785, ...W, 0.7);                     // top deck
  vsol(g, 0, 1.1, 0, 0, 1.6, 0, 0.7, 0.9, 12, 1, 0, ...DK, 0.6);                       // engine bell
  for (let i = 0; i < 4; i++) {
    const a = i * 1.5708 + 0.785, cx = Math.sin(a), cz = Math.cos(a);
    vsol(g, cx * 1.5, 2.4, cz * 1.5, cx * 3.2, 0.25, cz * 3.2, 0.12, 0.12, 12, 1, 0, ...MOON_LEG, 0.7);   // splayed leg
    vsol(g, cx * 3.2, 0, cz * 3.2, cx * 3.2, 0.2, cz * 3.2, 0.45, 0.45, 12, 1, 0, ...DK, 0.5);          // footpad
  }
  vsol(g, -1.2, 4.4, 0.6, -1.2, 6.2, 0.6, 0.06, 0.06, 12, 1, 0, ...W, 0.6);            // antenna mast
  vsol(g, -1.2, 6.2, 0.6, -1.2, 6.5, 0.6, 0.55, 0.1, 2, 1, 0, ...W, 0.7);              // its dish
  vsol(g, 1.0, 4.4, -0.9, 1.0, 4.4, 1.3, 1.6, 1.6, 12, 0.05, 0, 0.12, 0.2, 0.45, 0.9);  // solar panel on the deck
  vsol(g, 0, 3.1, 2.12, 0, 3.6, 2.12, 0.5, 0.5, 4, 0.05, 0, ...O, 0.5);                 // the tricolour
  vsol(g, 0, 2.6, 2.12, 0, 3.1, 2.12, 0.5, 0.5, 4, 0.05, 0, 1, 1, 1, 0.5);
  vsol(g, 0, 2.1, 2.12, 0, 2.6, 2.12, 0.5, 0.5, 4, 0.05, 0, ...GN, 0.5);
  if (g.rk === 7) vsol(g, 0, 1.9, 2.2, 0, 0.05, 5.2, 0.7, 0.7, 12, 0.08, 0, ...W, 0.5);  // the rover ramp, down once landed
  if (g.moonBurn) {   // the engine: a blue-white cone that flickers
    const f = 0.85 + 0.15 * Math.sin(time * 60);
    vsol(g, 0, 1.1, 0, 0, 1.1 - 4.5 * f, 0, 0.7, 0.05, 12, 1, 0, 0.7, 0.85, 1, 0, 6);
    vsol(g, 0, 1.1, 0, 0, 1.1 - 2.2 * f, 0, 0.4, 0.05, 12, 1, 0, 1, 1, 1, 0, 9);
  }
}
const MOON_LEG = [0.75, 0.75, 0.78];

// ---- company in orbit: a space station drifts past every 45 s and two small satellites cross further out ----
// Drawn in the rocket's own frame (y along the rocket, x to its side), so they slide by as the orbits differ.
function writeOrbitTraffic(g, time) {
  const t = (time % 45) / 45, y = 700 - t * 1400, x = 95, z = -30;   // the station: past from ahead to behind
  const W = [0.92, 0.92, 0.9], P = [0.12, 0.2, 0.45], G = [0.85, 0.66, 0.25], DK = [0.25, 0.26, 0.28];
  vsol(g, x - 55, y, z, x + 55, y, z, 1.1, 1.1, 12, 1, 0, ...DK, 0.5);                    // the long truss
  for (let i = 0; i < 4; i++) {                                                         // solar wings at the truss ends
    const sx = x + (i < 2 ? -46 : 46) + (i % 2 ? 7 : -7);
    for (const s of [-1, 1]) {
      vsol(g, sx, y, z + s * 3, sx, y, z + s * 32, 5, 5, 12, 0.06, Math.PI / 2, ...P, 0.9);    // blue panels
      vsol(g, sx, y, z + s * 3, sx, y, z + s * 32, 0.18, 0.18, 12, 1, 0, ...G, 0.6);     // the gold mast down the middle
    }
  }
  vsol(g, x, y - 18, z, x, y + 20, z, 2.3, 2.3, 12, 1, 0, ...W, 0.7);                     // pressurised modules along the spine
  vsol(g, x - 8, y + 4, z, x + 8, y + 4, z, 2.0, 2.0, 12, 1, 0, ...W, 0.7);               // the node across it
  vsol(g, x, y + 20, z, x, y + 23, z, 1.3, 0.9, 12, 1, 0, ...G, 0.6);                     // docking port
  for (const s of [-1, 1]) vsol(g, x + s * 6, y - 8, z, x + s * 6, y - 8, z + 14, 2.8, 2.8, 12, 0.08, 0, ...W, 0.4);   // white radiators
  vsol(g, x, y + 4, z + 2.3, x, y + 4, z + 3.4, 0.5, 0.5, 12, 1, 0, 0.1, 1, 0.2, 0.5, (time * 1.3 % 1) < 0.15 ? 8 : 0);   // a blinking light
  // two small satellites crossing further out, gold foil and blue wings
  for (let n = 0; n < 2; n++) {
    const u = ((time + n * 13) % 26) / 26, sx = -160 + n * 330, sy = (n ? -1 : 1) * (500 - u * 1000), sz = 40 - n * 90;
    vsol(g, sx, sy, sz, sx, sy + 3, sz, 1.2, 1.2, 4, 1, 0, ...G, 0.9);
    vsol(g, sx - 9, sy + 1.5, sz, sx + 9, sy + 1.5, sz, 2.2, 2.2, 12, 0.06, Math.PI / 2, ...P, 0.9);
    vsol(g, sx, sy + 3, sz, sx, sy + 4.5, sz, 0.9, 0.2, 2, 1, 0, 0.9, 0.9, 0.9, 0.6);       // the dish
  }
}

// ---- models (writeVehicle hands the new kinds here) ----
function writeMode(g, k, time) {
  const nightL = 1 + env.night * 3;
  if (g.veh === VEH.BOAT && !g.craft) {
    mdlDyn('speedboat', g.px, g.py, g.pz, g.heading, g.pitch, g.roll);   // the boat is a model; its lights are drawn here, its wake is foam (fx.js)
    vball(k++, g, -0.95, -0.15, 2.4, 0.07, 1, 0.1, 0.08, 1.5 * nightL); vball(k++, g, 0.95, -0.15, 2.4, 0.07, 0.1, 1, 0.2, 1.5 * nightL);   // running lights
  } else if (g.veh === VEH.BOAT) {
    // raft: a yellow inflatable with fat tubes swept up at bow and stern, a grab line, two thwarts, a dark floor and a paddle
    const Y = 0.95, YG = 0.72, YB = 0.12;
    for (let s = -1; s <= 1; s += 2) {
      vsol(g, s * 0.9, -0.62, -1.3, s * 0.9, -0.62, 1.3, 0.27, 0.27, 8, 1, 0, Y, YG, YB, 0.5);
      vsol(g, s * 0.9, -0.62, 1.1, s * 0.75, -0.45, 1.95, 0.27, 0.24, 4, 1, 0, Y, YG, YB, 0.5);
      vsol(g, s * 0.9, -0.62, -1.1, s * 0.75, -0.48, -1.9, 0.27, 0.24, 4, 1, 0, Y, YG, YB, 0.5);
      vsol(g, s * 1.13, -0.5, -1.3, s * 1.13, -0.5, 1.3, 0.012, 0.012, 12, 1, 0, 0.1, 0.1, 0.12, 0.2);          // grab line
      vsol(g, s * 0.88, -0.36, -1.0, s * 0.88, -0.36, 1.0, 0.045, 0.045, 10, 0.3, 0, 0.12, 0.18, 0.5, 0.4);       // tube stripe
    }
    vsol(g, -0.78, -0.45, 1.92, 0.78, -0.45, 1.92, 0.24, 0.24, 4, 1, 0, Y, YG, YB, 0.5);                           // bow tube
    vsol(g, -0.78, -0.48, -1.88, 0.78, -0.48, -1.88, 0.24, 0.24, 4, 1, 0, Y, YG, YB, 0.5);                         // stern tube
    for (let t = -1; t <= 1; t += 2) vsol(g, -0.8, -0.64, t * 0.6, 0.8, -0.64, t * 0.6, 0.15, 0.15, 6, 1, 0, Y * 0.9, YG * 0.9, YB, 0.5);   // thwarts
    vsol(g, 0, -0.84, -1.75, 0, -0.84, 1.75, 0.8, 0.8, 8, 0.08, 0, 0.14, 0.16, 0.22, 0.3);                        // floor
    const pa = Math.sin(g.walkPhase) * 0.6, ax = 0.4, ay = 0.25, az = 0.3, bx = 1.25, by = -0.95, bz = 0.3 - pa;
    const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz);
    vsol(g, ax, ay, az, bx, by, bz, 0.018, 0.018, 12, 1, 0, 0.08, 0.08, 0.09, 0.5);                               // paddle shaft
    vsol(g, ax - 0.06, ay, az, ax + 0.06, ay, az, 0.025, 0.025, 6, 1, 0, 0.08, 0.08, 0.09, 0.4);                  // T-grip
    vsol(g, bx - dx / L * 0.05, by - dy / L * 0.05, bz - dz / L * 0.05, bx + dx / L * 0.42, by + dy / L * 0.42, bz + dz / L * 0.42, 0.1, 0.09, 4, 0.15, 0.4, 0.1, 0.3, 0.85, 0.7);   // blade
  } else if (g.veh === VEH.JET) {
    // jetpack: a dark back frame, twin silver tanks with domed caps and saffron bands, bell nozzles
    // and two control arms (the straps and belt are the pilot's own, character.js) forward to the hands with a throttle grip and a little gauge
    const C = [0.8, 0.82, 0.86], DK = [0.12, 0.12, 0.14], O = [1, 0.55, 0.1];
    vsol(g, 0, -0.42, -0.2, 0, 0.26, -0.2, 0.2, 0.2, 10, 0.3, 0, ...DK, 0.5);             // back frame
    for (let s = -1; s <= 1; s += 2) {
      vsol(g, s * 0.16, -0.42, -0.31, s * 0.16, 0.3, -0.31, 0.12, 0.12, 12, 1, 0, ...C, 0.95);   // tank
      vell(g, s * 0.16, 0.3, -0.31, 0.12, 0.08, 0.12, ...C, 0.95);                          // domed cap
      vsol(g, s * 0.16, 0.06, -0.31, s * 0.16, 0.14, -0.31, 0.125, 0.125, 12, 1, 0, ...O, 0.7);   // saffron band
      vsol(g, s * 0.16, -0.34, -0.31, s * 0.16, -0.3, -0.31, 0.127, 0.127, 12, 1, 0, ...DK, 0.6);
      vsol(g, s * 0.16, -0.4, -0.31, s * 0.16, -0.56, -0.31, 0.06, 0.1, 10, 1, 0, 0.25, 0.24, 0.24, 0.8);   // bell nozzle
      vsol(g, s * 0.24, -0.16, -0.18, s * 0.32, 0.06, 0.32, 0.02, 0.02, 12, 1, 0, ...DK, 0.6);         // control arm
      vsol(g, s * 0.32, 0.05, 0.31, s * 0.32, 0.18, 0.33, 0.02, 0.02, 10, 1, 0, 0.08, 0.08, 0.08, 0.2); // grip
      if (g.py - drawnHeight(g.px, g.pz) > 1.3 || g.vy > 0.5) {
        // a crisp flame: white-hot core inside a tapered orange cone, flickering in length
        const f = 0.8 + 0.2 * Math.sin(time * 37 + s * 2.1) + 0.1 * Math.sin(time * 71 + s);
        for (let p = 0; p < 6; p++) { const q = vbody(g, s * 0.16, -0.58 - p * 0.15 * f, -0.31); flame(q[0], q[1], q[2], 0.1 - p * 0.011, 1.5, 0.6 - p * 0.07, 0.12 + (5 - p) * 0.05, 0.95 - p * 0.1, p + s); }
      }
    }
    vell(g, -0.32, 0.22, 0.31, 0.04, 0.04, 0.016, 0.9, 0.9, 0.85, 0.8); vell(g, -0.32, 0.22, 0.297, 0.028, 0.028, 0.01, 0.2, 0.9, 0.4, 0.5, 0.8);   // gauge, facing you
  } else if (g.veh === VEH.PLANE) {
    k = writePlane(g, k, time, nightL);
  } else if (g.veh === VEH.ROCKET) {
    k = writeRocket(g, k, time, 1);
  }
  return k;
}
// the airliner is a model in white with a saffron and green line and a tricolour tail; its wheels are another, gone once airborne
function writePlane(g, k, time, nightL) {
  mdlDyn('airliner', g.px, g.py, g.pz, g.heading, g.pitch, g.roll);
  if (!(g.planeAir > 0)) mdlDyn('airgear', g.px, g.py, g.pz, g.heading, g.pitch, g.roll);
  // lights: red left tip, green right tip, white tail light, a red beacon that blinks on top and under, white strobes
  vball(k++, g, -12.7, 0.75, -2.5, 0.16, 1, 0.1, 0.08, 2 * nightL); vball(k++, g, 12.7, 0.75, -2.5, 0.16, 0.1, 1, 0.2, 2 * nightL);
  vball(k++, g, 0, 1.4, -13.75, 0.12, 1, 1, 0.95, 1.5 * nightL);
  if ((time * 1.1) % 1 < 0.12) { vball(k++, g, 0, 2.0, -1.5, 0.2, 1, 0.12, 0.08, 3 * nightL); vball(k++, g, 0, -1.0, 2.5, 0.2, 1, 0.12, 0.08, 3 * nightL); }
  if ((time * 0.9 + 0.5) % 1 < 0.06) for (let s = -1; s <= 1; s += 2) vball(k++, g, s * 12.8, 0.8, -2.8, 0.22, 1, 1, 1, 4 * nightL);
  if (!(g.planeAir > 0) && env.night > 0.3) for (let s = -1; s <= 1; s += 2) vball(k++, g, s * 1.6, -0.1, 1.6, 0.15, 1, 0.95, 0.85, 3);   // landing lights
  return k;
}
// PSLV-like: white core, six strap-on boosters, a bulbous fairing; flames and smoke while the engines burn
function writeRocket(g, k, time, live) {
  if (g.moon) { writeLander(g, time); return k; }
  if (g.rk === 3 && (g.rkX || 0) < 150000) writeOrbitTraffic(g, time);
  const W = [0.95, 0.95, 0.94], DK = [0.2, 0.21, 0.23], O = [1, 0.55, 0.1], GN = [0.1, 0.55, 0.25], B = [0.12, 0.3, 0.62], MT = [0.45, 0.45, 0.48];
  // core: first and second stages, dark interstage rings, third/fourth stage
  vsol(g, 0, 0, 0, 0, 30, 0, 1.4, 1.4, 12, 1, 0, ...W, 0.7);
  for (const y of [0.6, 13, 29.4]) vsol(g, 0, y, 0, 0, y + 1.2, 0, 1.43, 1.43, 12, 1, 0, ...DK, 0.5);
  for (let i = 0; i < 4; i++) vsol(g, 0, 3 + i * 2.2, 0, 0, 3.7 + i * 2.2, 0, 1.415, 1.415, 12, 1, 0, ...DK, 0.4);   // roll-pattern bands
  vsol(g, 0, 30, 0, 0, 36, 0, 1.4, 1.1, 12, 1, 0, ...W, 0.7);
  vsol(g, 1.42, 2, 0, 1.42, 34, 0, 0.12, 0.12, 12, 0.6, 0, ...MT, 0.5);       // cable raceways down the sides
  vsol(g, -1.42, 15, 0, -1.42, 34, 0, 0.1, 0.1, 12, 0.6, 0, ...MT, 0.5);
  // the tricolour and an ISRO-blue band on the side
  vsol(g, 0, 22.2, 1.41, 0, 23.6, 1.41, 0.55, 0.55, 4, 0.05, 0, ...O, 0.5);
  vsol(g, 0, 20.8, 1.41, 0, 22.2, 1.41, 0.55, 0.55, 4, 0.05, 0, 1, 1, 1, 0.5);
  vsol(g, 0, 19.4, 1.41, 0, 20.8, 1.41, 0.55, 0.55, 4, 0.05, 0, ...GN, 0.5);
  vsol(g, 0, 16.0, 0, 0, 17.2, 0, 1.42, 1.42, 12, 1, 0, ...B, 0.6);
  // nose: the bulbous payload fairing with its seam and an ogive tip, or the gold-foil satellite once it opens
  if (g.fairing) {
    vsol(g, 0, 35.5, 0, 0, 36.3, 0, 1.25, 1.6, 12, 1, 0, ...W, 0.75);
    vsol(g, 0, 36, 0, 0, 41, 0, 1.6, 1.6, 12, 1, 0, ...W, 0.75);
    vsol(g, 0, 40.4, 0, 0, 46, 0, 1.6, 0.05, 2.2, 1, 0, ...W, 0.75);
    vsol(g, -0.02, 36.2, 0, 0.02, 43.5, 0, 1.62, 1.62, 12, 0.02, Math.PI / 2, ...DK, 0.3);   // separation seam
  } else {
    vsol(g, 0, 36, 0, 0, 38.2, 0, 0.9, 0.8, 8, 1, 0, 0.85, 0.7, 0.2, 0.9);   // satellite in gold foil
    for (let s = -1; s <= 1; s += 2) vsol(g, s * 0.9, 37.1, 0, s * 4.2, 37.1, 0, 0.5, 0.5, 12, 0.06, 0, 0.12, 0.18, 0.45, 1);   // solar panels
  }
  // engine bells under the core
  vsol(g, 0, 0.2, 0, 0, -1.6, 0, 0.6, 1.0, 6, 1, 0, ...MT, 0.8);
  if (g.boosters) for (let b = 0; b < 6; b++) {
    const a = b * Math.PI / 3 + 0.5, x = Math.cos(a) * 1.9, z = Math.sin(a) * 1.9;
    vsol(g, x, 0.5, z, x, 11, z, 0.5, 0.5, 12, 1, 0, ...W, 0.7);
    vsol(g, x, 10.6, z, x, 13.4, z, 0.5, 0.02, 2.2, 1, 0, ...W, 0.7);   // nose cone
    vsol(g, x, 1.2, z, x, 1.8, z, 0.52, 0.52, 12, 1, 0, ...DK, 0.5);
    vsol(g, x, 0.6, z, x, -0.5, z, 0.25, 0.42, 6, 1, 0, ...MT, 0.8);    // nozzle
    vsol(g, x * 0.86, 9.6, z * 0.86, x * 0.74, 9.6, z * 0.74, 0.12, 0.12, 12, 1, 0, ...MT, 0.6);   // attach strut
  }
  // flames: sharp cones (white core, orange sheath) that grow with the burn, not glowing balls
  if (live && (g.rk === 2 || (g.rk === 1 && g.rkT > 4.5))) {
    const f = 0.85 + 0.15 * Math.sin(time * 41) + 0.06 * Math.sin(time * 97), big = g.rk === 2 ? 1 : 0.4;
    vsol(g, 0, -1.4, 0, 0, -1.4 - 16 * f * big, 0, 1.0, 0.1, 3, 1, 0, 1, 0.5, 0.12, 0.01, 1.8);
    vsol(g, 0, -1.5, 0, 0, -1.5 - 8 * f * big, 0, 0.62, 0.05, 3, 1, 0, 1, 0.92, 0.7, 0.01, 2.6);
    if (g.boosters) for (let b = 0; b < 6; b += 2) { const a = b * Math.PI / 3 + 0.5, x = Math.cos(a) * 1.9, z = Math.sin(a) * 1.9;
      vsol(g, x, -0.4, z, x, -0.4 - 9 * f * big, z, 0.42, 0.05, 3, 1, 0, 1, 0.55, 0.15, 0.01, 1.8); }
    const alt = g.py - g.rkBase;
    // the exhaust column: one soft-edged pillar of smoke from the pad up to just under the flame, wide at the bottom
    if (alt > 25 && alt < 6000) {
      const top = g.py - 12 * big, n = Math.min(34, Math.ceil(alt / 7));
      for (let p = 0; p < n; p++) {   // thickest and widest where it has hung longest
        const f = 1 - (p + 0.5) / n, y = g.rkBase + (top - g.rkBase) * (1 - f), sw = (3 + alt / n * 0.75) * (0.8 + 0.5 * f), a = p * 2.4;
        puff(g.px + Math.sin(a + time * 0.12) * sw * 0.35, y, g.pz + Math.cos(a) * sw * 0.35, sw, 0.9, 0.89, 0.87, 0.85, p);
      }
      if (alt < 1500) for (let p = 0; p < 12; p++) { const a = p * 0.524, r = 6 + Math.min(26, alt * 0.12); puff(g.px + Math.cos(a) * r, g.rkBase + 3 + (p % 3) * 2, g.pz + Math.sin(a) * r, 9, 0.86, 0.82, 0.76, 0.75 * (1 - alt / 1500), p + 40); }   // rolling out over the pad
    }
  }
  // re-entry: a glowing shock cone wrapped round the base
  if (live && g.rk === 4 && g.py - g.rkBase > 30000) {
    vsol(g, 0, -3, 0, 0, 14, 0, 2.6, 1.6, 3, 1, 0, 1, 0.42, 0.12, 0.01, 1.6);
    vsol(g, 0, -3.5, 0, 0, 4, 0, 2.2, 1.6, 3, 1, 0, 1, 0.8, 0.5, 0.01, 2.2);
  }
  return k;
}
// idle rockets on every pad nearby (not the one you are riding)
const _rkg = { px: 0, py: 0, pz: 0, heading: 0, roll: 0, pitch: 0, boosters: 1, fairing: 1 };
function writeIsroPads(g, k, time) {
  if (g.px > -80000) return k;
  const S = SITES[siteIdx(g.px, g.pz)];
  if (S.m === 17 && Math.hypot(g.px - S.cx, g.pz - S.cz) < 9000) writeDudhsagar(S, time);   // Dudhsagar's water (places.js)
  if (S.m === 19 && Math.hypot(g.px - S.cx, g.pz - S.cz) < 6000) writeToyTrain(S, time);
  if (S.m === 60 && Math.hypot(g.px - S.cx, g.pz - S.cz) < 9000) writeJog(S, time);   // Jog Falls' four streams (places.js)   // Darjeeling's toy train on the Batasia Loop (places.js)
  if (!S.isro || (g.state === 'vehicle' && g.veh === VEH.ROCKET)) return k;
  _rkg.px = S.cx; _rkg.pz = S.cz; _rkg.py = terrainHeight(S.cx, S.cz) + 1;
  return writeRocket(_rkg, k, time, 0);
}
// the launch complex (static): pad deck and flame trench, the umbilical tower with its swing arms, four lightning masts,
// the vehicle assembly building, mission control and the road between them
function isroModel(put, S) {
  const x = S.cx, z = S.cz, y = terrainHeight(x, z), GR = [0.6, 0.6, 0.58], OR = [0.9, 0.42, 0.14];
  put(x, y - 3, z, 80, 4, 80, 0, ...GR, 0);                                      // the pad deck
  put(x, y - 2.6, z + 40, 16, 4, 50, 0, 0.18, 0.17, 0.16, 0);                    // flame trench running out to the sea side
  put(x, y + 0.6, z, 9, 1.2, 9, 0, 0.35, 0.35, 0.36, 0);                         // launch mount
  put(x - 12, y, z, 9, 62, 9, 0, 0.55, 0.56, 0.6, 0);                            // umbilical tower
  for (let h = 6; h < 62; h += 8) put(x - 12, y + h, z, 9.6, 0.8, 9.6, 0, ...OR, 0);   // its floors
  for (const h of [18, 30, 42]) put(x - 6.5, y + h, z, 5, 1, 2, 0, ...OR, 0);    // swing arms reaching the rocket
  put(x - 12, y + 62, z, 3, 8, 3, 0, 0.9, 0.2, 0.15, 0);                         // red top
  for (const [dx, dz] of [[-45, -45], [45, -45], [-45, 45], [45, 45]]) put(x + dx, y - 1, z + dz, 1.4, 90, 1.4, 0, 0.8, 0.8, 0.82, 0);   // lightning masts
  const vx = x - 420, vz = z - 120, vy = terrainHeight(vx, vz);
  put(vx, vy - 2, vz, 50, 78, 70, 0, 0.94, 0.94, 0.95, 0); put(vx, vy + 60, vz - 35.4, 50.2, 6, 0.6, 0, 0.12, 0.3, 0.65, 0);   // assembly building, ISRO blue band
  put(vx, vy - 2, vz - 35.2, 22, 66, 0.6, 0, 0.5, 0.52, 0.55, 0);                // its tall door
  for (let t = 0; t < 26; t++) { const fz = z - 30 - t * 3.4, fx = vx + (x - vx) * t / 26; put(fx, terrainHeight(fx, fz) - 0.8, fz, 7, 1, 4, 0, 0.32, 0.32, 0.33, 0); }   // the rail road to the pad
  const mx = x - 1200, mz = z - 700, my = terrainHeight(mx, mz);
  put(mx, my - 2, mz, 60, 16, 34, 0, 0.92, 0.9, 0.86, 0); put(mx, my + 14, mz, 62, 2, 36, 0, 0.12, 0.3, 0.65, 0);   // mission control
  put(mx + 40, my - 2, mz, 6, 40, 6, 0, 0.9, 0.9, 0.9, 0); put(mx + 40, my + 38, mz, 14, 3, 14, 0, 0.9, 0.9, 0.92, 0);   // tracking antenna
}

// ---- a task at each launch site (SITE_TASKS is by site index; 24 is your home, which has its own list) ----
while (SITE_TASKS.length < 25) SITE_TASKS.push(SITE_TASKS[SITE_TASKS.length - 1]);
const isroTour = S => [[0, 0], [-12, 30], [-420, -60], [-1200, -660], [-1160, -700], [-300, 300]].map(([dx, dz]) => [S.cx + dx, ground(S.cx + dx, S.cz + dz), S.cz + dz]);
SITE_TASKS.push(
  { what: '🛰 Walk the spaceport: the pad, the tower, the assembly building and mission control', item: [0.3, 0.7, 1], time: 240, reward: 2500, done: 'Ready for launch · Sriharikota', lay: isroTour },
  { what: '🚀 Thumba, 1963: find the pad where a Nike-Apache climbed into the sky', item: [1, 0.6, 0.2], time: 220, reward: 2400, done: 'Where India\'s rockets began · Thumba', lay: isroTour },
  { what: '🛰 The new spaceport: check the pad, the tower and the control room', item: [0.3, 0.9, 0.6], time: 220, reward: 2400, done: 'Kulasekarapattinam is go', lay: isroTour },
);
