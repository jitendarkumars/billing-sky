// ---- flight model + world interaction. DOM-free (runs in node for tests). ----
const DEG = Math.PI / 180;
const CRASH_VS = 5.0;            // m/s vertical at touchdown
// easy mode (Settings, for children): the arcade wing in endless flight glides further, the wind and storms push less
const easyOn = g => !!g.arcade && typeof run !== 'undefined' && run.easy === 1;
const WIND = { x: 0, z: -1.2 };  // mutable: missions set it  // light valley breeze from the north (headwind for landing to north)
// a lesson that needs its own breeze holds it here; the day's forecast (weather.js) leaves WIND alone while it is on
const windHold = { on: false, x: 0, z: 0 };

// ---- ridge lift: wind meeting a slope is pushed up it, and spills down the far side ----
// Air is lifted by the ground it is about to reach, so the slope is read a little downwind of you, a little further the
// higher you are (the lift band leans out into the wind; read too far ahead and a pilot over the crest would feel its lee). The lift is the wind's speed up that slope (the wind along a ridge lifts
// nothing), and it fades with height over that ground across a band that grows with the wind: in a strong breeze you
// soar higher and further out. Behind a crest the same sum turns negative, sinking air, and in a real breeze, rotor.
// About 5 m/s straight onto Billing's 0.8 face is soarable; the 1.2 m/s valley breeze only helps on the steepest bits.
const RIDGE = { lift: 0, rotor: 0, up: 0 };
function ridgeAir(x, y, z) {
  RIDGE.lift = 0; RIDGE.rotor = 0; RIDGE.up = 0;
  const s = Math.hypot(WIND.x, WIND.z); if (s < 0.3) return 0;
  if (typeof coastLift === 'function' && coastLift(x, y, z, s)) return RIDGE.lift;   // a low sea cliff has its own shape of lift (coast.js)
  const h0 = terrainHeight(x, z), ahead = Math.min(200, 40 + Math.max(0, y - h0) * 0.3);
  const sx = x + WIND.x / s * ahead, sz = z + WIND.z / s * ahead, e = 90;
  let gx = (terrainHeight(sx + e, sz) - terrainHeight(sx - e, sz)) / (2 * e), gz = (terrainHeight(sx, sz + e) - terrainHeight(sx, sz - e)) / (2 * e);
  const gm = Math.hypot(gx, gz); if (gm > 1) { gx /= gm; gz /= gm; }   // a cliff lifts no more than a 45° slope: the flow breaks away
  const up = WIND.x * gx + WIND.z * gz;   // m/s: the wind's speed up (or down) the slope ahead
  const fade = Math.exp(-Math.max(0, y - Math.max(h0, terrainHeight(sx, sz))) / (120 + 45 * s));
  RIDGE.up = up;
  RIDGE.lift = (up > 0 ? Math.min(4, up) : Math.max(-3.5, up) * 0.85) * fade;
  if (s > 2.5 && up < -0.5) RIDGE.rotor = Math.min(2.5, (-up - 0.5) * s / 5) * fade;   // behind the hill: rough, folding air
  return RIDGE.lift;
}

function gliderReset(g) {
  g.state = 'ground';            // ground | inflating | flying | landed | crashed
  g.px = LAUNCH.x; g.py = terrainHeight(LAUNCH.x, LAUNCH.z); g.pz = LAUNCH.z;
  g.vx = 0; g.vy = 0; g.vz = 0;
  g.heading = 0;                 // 0 = north (+z), radians
  g.roll = 0; g.rollRate = 0;
  g.pitch = 0; g.pitchRate = 0; g.pitchSt = undefined; g.pitchStRate = 0;
  g.airspeed = 0;
  g.inflation = 0;               // 0..1 wing overhead
  g.brakePos = 0; g.barPos = 0; g.ears = 0;
  g.message = 'HOLD W to launch — keep it held ~3 s';
  g.landVS = 0; g.landGS = 0; g.flightTime = 0;
  g.groundRunDir = 0;
  // arcade (endless) mode: faster game-feel flight; sim mode keeps real paraglider numbers
  g.walkV = 0; g.walkPhase = 0; g.jv = 0; g.air = 0;
  g.arcade = false; g.wc = null; g.acro = false; g.acroSide = 0; g.acroPrev = 0; g.acroHold = 0; g.tree = null; g.treeDown = false; g.cruiseV = 0; g.cruiseTo = ''; g.boost = 0; g.boostK = 1.4; g.boostCd = 0; g.asTurn = g.asLift = 0; g.dive = 0; g.updraft = 0; g.energy = 1; g.climbing = false;
}

// input = {w,s,a,d,space} booleans
function gliderStep(g, dt, inp) {
  g.flightTime += dt;
  const brakeT = inp.s ? 1 : g.arcade ? inp.up || 0 : 0;   // inp.up, inp.down: how far the mouse points up or down (game.js)
  const barT = inp.w && (g.arcade || !inp.s) ? 1 : 0;   // on the real wing the brakes (S) are the flare: W with S does not push the bar
  g.brakePos += (brakeT - g.brakePos) * Math.min(1, dt * 8);
  g.barPos += (barT - g.barPos) * Math.min(1, dt * 8);
  const earsT = inp.space && !g.arcade ? 1 : 0;
  if (g.arcade) { g.dive += ((inp.space ? 1 : inp.down || 0) - g.dive) * Math.min(1, dt * 5); if (g.boost > 0) g.boost -= dt; if (g.boostCd > 0) g.boostCd -= dt; }
  g.ears += (earsT - g.ears) * Math.min(1, dt * 4);

  if (g.state === 'ground') {
    if (inp.w) { g.state = 'inflating'; g.message = 'Inflating — keep W held, running…'; }
    g.py = terrainHeight(g.px, g.pz) + 1.2;
    return;
  }
  if (g.state === 'inflating') {
    g.inflation += dt / 1.9;
    if (g.inflation > 1) g.inflation = 1;
    // run forward, building speed, on the ground or a roof. Walls stop you; a roof's edge is where you step off, once the wing is up
    const dirX = Math.sin(g.heading), dirZ = Math.cos(g.heading), x0 = g.px, z0 = g.pz, feet = g.runY === undefined || g.inflation < dt / 1.9 + 1e-6 ? g.py - 1.2 : g.runY, at = _walkAt;
    g.airspeed += dt * 5.5 * (g.inflation > 0.6 ? 1 : 0.3);
    at[0] = g.px + dirX * g.airspeed * dt; at[1] = g.pz + dirZ * g.airspeed * dt;
    if (solidPush(at, feet, 0.3)) { g.px = at[0]; g.pz = at[1]; } else g.airspeed *= 0.5;
    const roof = feet > terrainHeight(x0, z0) + 0.5; let fl = Math.max(terrainHeight(g.px, g.pz), solidAt(g.px, g.pz, feet)), off = roof && feet - fl > 1.5;
    if (off && g.inflation < 0.6) { g.px = x0; g.pz = z0; g.airspeed = 0; fl = feet; off = false; }
    if (!inp.w) g.airspeed = Math.max(0, g.airspeed - dt * 6);
    if (off || g.airspeed > 8.5 && g.inflation > 0.85) {
      g.state = 'flying'; g.message = ''; g.treeDown = false;
      g.vy = 0.5; g.inflation = 1; if (off) fl = feet;
    }
    g.runY = g.state === 'flying' ? undefined : fl; g.py = fl + 1.2;
    if (g.inflation > 0.5) g.py += (g.inflation - 0.5) * 2; // wing pulling up
    return;
  }
  if (g.state === 'tree') { treeStep(g, dt, inp); return; }   // caught in a pine (landing.js)
  if (g.state !== 'flying') return;
  // wing trouble (trouble.js): collapses, stalls, spirals; under the reserve the wing no longer flies at all
  const T = g.wt && g.wt.on ? troubleStep(g, dt, inp) : null;
  if (T && T.res) { reserveStep(g, dt, inp); return; }

  // ---- roll: weight shift, second order (pendulum lag) ----
  // keys give full bank; the mouse (inp.steer, -1..1) gives analog bank toward where you point
  const shift = (inp.a || inp.d) ? (inp.a ? 1 : 0) - (inp.d ? 1 : 0) : (inp.steer || 0);
  const bankMax = g.arcade ? 50 : g.acro ? acroBank(g, Math.sign(shift), dt, inp) : 30;   // the style wing (landing.js): wingovers and spirals
  // flying help (courseAssist, endless.js): a light lean toward the ring or power-up you are already flying at
  const help = g.arcade && g.state === 'flying' ? (g.asTurn || 0) : 0;
  const rollTarget = Math.max(-1, Math.min(1, shift + help)) * bankMax * DEG - g.brakePos * shift * 6 * DEG + shift * g.brakePos * 10 * DEG + (T ? T.roll : 0);
  if (g.arcade) {   // the arcade wing leans into a turn in under half a second and comes level without swinging past
    const w = 7 * (1 - 0.5 * (g.hypoxia || 0)); g.rollRate = (g.rollRate + (rollTarget - g.roll) * w * w * dt) * Math.exp(-1.8 * w * dt);
  } else {
    g.rollRate += (rollTarget - g.roll) * 9.0 * (1 - 0.55 * (g.hypoxia || 0)) * (g.tandem ? 0.65 : 1) * dt;   // hypoxia (shop.js): slow, clumsy hands; the big tandem wing (tandem.js) turns slower
    g.rollRate *= Math.exp(-3.1 * dt);          // underdamped -> slight overshoot
  }
  g.roll += g.rollRate * dt;

  // ---- pitch: trim + wingover coupling + damping ----
  const flare = inp.w && inp.s && g.arcade;   // the arcade's flare chord; the real wing flares on the brakes alone
  const pitchTrim = -2 * DEG - g.barPos * 6 * DEG + g.brakePos * 7 * DEG;
  g.pitchRate += (pitchTrim - g.pitch) * 6.0 * dt;
  g.pitchRate += -g.rollRate * (g.arcade ? 0.012 : 0.06); // wingover coupling
  if (T && T.pitchKick) { g.pitchRate += T.pitchKick; T.pitchKick = 0; }   // the surge as a wing reopens
  g.pitchRate *= Math.exp(-2.6 * dt);
  g.pitch += g.pitchRate * dt;
  // the pitch the wing settles at for these controls, on the same spring but without the swings (wingovers, surges):
  // only the difference moves the wing up or down, the steady glide is the polar below
  if (g.pitchSt === undefined || !Number.isFinite(g.pitchSt)) { g.pitchSt = g.pitch; g.pitchStRate = 0; }
  g.pitchStRate += (pitchTrim - g.pitchSt) * 6.0 * dt; g.pitchStRate *= Math.exp(-2.6 * dt); g.pitchSt += g.pitchStRate * dt;
  if (g.pitch > 60 * DEG) g.pitch = 60 * DEG;
  if (g.pitch < -60 * DEG) g.pitch = -60 * DEG;

  // ---- airspeed ----
  // big ears fold the tips: a little slower (~3 km/h) and about 3 m/s down; ears then bar, about 5 m/s (wing manuals give 3-5)
  const WC = !g.arcade && g.wc ? g.wc : null;   // the real wing's class (wingclass.js): B is the plain wing
  let vTarget = 10.5 * (WC ? WC.trim : 1) + 4.8 * (WC ? WC.bar : 1) * g.barPos - 3.4 * g.brakePos - 1.0 * g.ears;
  if (g.tandem) vTarget += 0.6;   // a loaded tandem trims at about 40 km/h
  if (g.arcade) {
    // ~25 m/s cruise, 34 on the bar, 42 in a dive; boost orbs add a third without extra sink
    vTarget = (13 + 5 * g.barPos - 4 * g.brakePos + 9 * g.dive) * 3.9 * (g.boost > 0 ? (g.boostK || 1.4) : 1);   // ~51 m/s cruise (180 km/h): a kilometre in 20 s; the B rocket doubles it
    if (flare) vTarget = 9;
  }
  // arcade cruise is the glider's normal speed: about 1100 km/h over open country, easing back to the old 180 km/h as you
  // come up on a place or your route target (to look and land), near the edge of the world and on the ring course
  if (g.arcade) {
    const C = cruiseOn && !g.noCruise ? cruiseTarget(g) : null;   // noCruise: your pilot flown by the AI while you drive (crew.js)
    let want = C ? C.v : 0;
    // rising ground ahead: the climb needed to stay 90 m over it in the next 4 s; steep ridges slow the cruise down
    g.cruiseClimb = 0;
    if (g.cruiseV > 5 || want > 5) {
      const hx = Math.sin(g.heading), hz = Math.cos(g.heading), v = Math.max(g.airspeed, 51);
      for (const t of [0.4, 1, 2, 3, 4]) g.cruiseClimb = Math.max(g.cruiseClimb, (terrainHeight(g.px + hx * v * t, g.pz + hz * v * t) + 90 - g.py) / t);
      want *= 1 - smoothstep(30, 120, g.cruiseClimb) * 0.85;
    }
    want *= 1 - 0.6 * smoothstep(0.35, 0.85, Math.abs(g.roll) / (50 * DEG));   // a hard turn slows the cruise, so you can come round to something
    if (g.wt) want *= 1 - smoothstep(1.2, 2.0, g.wt.turb || 0);   // rough air: off the bar, as a real pilot would be
    if (g.wt && typeof wtBusy === 'function' && wtBusy(g)) want = 0;   // a folded, stalled or dead wing does not cruise
    g.cruiseV += (want - g.cruiseV) * Math.min(1, dt * (want > g.cruiseV ? 0.8 : 2.5));
    g.cruiseTo = C && want > 5 ? C.name : '';   // '' = open country
    vTarget += g.cruiseV;
  } else g.cruiseV = 0;
  // arcade: close to the ground (and not diving) the pilot flares by itself, so a gentle approach lands softly
  if (g.arcade) { const agl = g.py - Math.max(terrainHeight(g.px, g.pz), solidAt(g.px, g.pz, g.py - 1.2, true)); if (agl < 30 && g.vy < 0.5) vTarget = Math.min(vTarget, 10 + agl * 0.55); }
  if (T) vTarget *= T.vMul;
  // the flare: braking hard at speed swaps the wing's speed for lift (about half of that energy; the rest goes in drag).
  // From trim that is worth about 1.5 m of height, from the bar about 4: come in with speed for a strong flare
  const swap = !g.arcade && g.brakePos > 0.3 && g.airspeed > vTarget && !(T && (T.col || T.stall)) ? Math.min(1, dt * 1.6) / dt * (g.airspeed - vTarget) * g.airspeed / 9.81 * 0.5 * g.brakePos : 0;
  g.airspeed += (vTarget - g.airspeed) * Math.min(1, dt * (g.arcade ? 2.4 : 1.6));

  // ---- heading: coordinated turn ----
  const wingV = Math.max(6, g.airspeed - (g.cruiseV || 0));   // the wing itself flies at its normal speed: cruise is carried, not flown
  let turnRate = (9.81 / wingV) * Math.tan(g.roll);
  if (g.arcade) {   // a game's turn, not a jet's: full bank is about 37 degrees a second (a real turn at this speed would be 13), gentler at cruise
    const k = Math.min(1, (g.cruiseV || 0) / CRUISE_MAX), q = Math.tan(Math.max(-1, Math.min(1, g.roll))) / Math.tan(50 * DEG) * (ARC_TURN - 0.25 * k);
    if (Math.abs(q) > Math.abs(turnRate)) turnRate = q;
  }
  g.heading -= turnRate * dt;
  if (T) g.heading -= T.yaw * dt;   // a collapsed side drags the wing round

  // ---- vertical ----
  // the real wing's polar (an EN B wing, as published for e.g. the Dudek Plus: 1.2 m/s down at 37 km/h, 2.0 at 48): about
  // 8.8:1 at trim (1.2 m/s at 38 km/h), 6.6:1 on full bar (2.3 m/s at 55 km/h), about 1.1 m/s on a touch of brake,
  // 3.3 m/s on big ears and 5 on ears + bar. Full brakes: slow (26 km/h) and about 1.8 m/s down. The wing loses lift only
  // as its speed bleeds away, so brakes pulled at speed first swing it up: pulled 2-4 m over the ground that is the flare
  const bled = Math.max(0, Math.min(1, (10.5 - g.airspeed) / 3.4));
  let glide = 8.8 - 4.86 * g.brakePos * bled - 5.92 * g.ears - 2.15 * g.barPos + 2.13 * g.barPos * g.ears;
  if (g.tandem && !g.arcade) glide *= 0.9;   // and glides a little worse than a solo wing
  if (WC) glide *= WC.glide;
  if (g.arcade) glide = (15 - 1.6 * g.barPos - 1.5 * g.brakePos - 6.5 * g.dive) * (g.boost > 0 ? ((g.boostK || 1.4) > 1.5 ? 3 : 1.35) : 1);
  let bankLoad = 1 / Math.max(0.35, Math.cos(g.roll)); if (g.arcade) bankLoad = 1 + (bankLoad - 1) * 0.4;   // turning costs the arcade wing little height
  let sink = wingV / Math.max(1.2, glide) * bankLoad + (T ? T.sink : 0);
  const easy = easyOn(g); if (easy) sink *= 0.6;
  if (g.acro && !g.arcade) sink += 14 * smoothstep(35 * DEG, 60 * DEG, Math.abs(g.roll));   // banked past 35° the style wing drops into a spiral dive
  let lift = thermalLift(g.px, g.py, g.pz);
  const ridge = ridgeAir(g.px, g.py, g.pz); g.ridgeRotor = RIDGE.rotor;   // the wind on the slopes (added after the arcade boost below)
  if (typeof stormLift === 'function' && storm.cells.length) lift += stormLift(g.px, g.py, g.pz) * (easy ? 0.4 : 1);   // regional storms (storms.js)
  if (typeof encLift === 'function' && enc.cur) lift += encLift(g.px, g.py, g.pz);   // the vultures' thermal (encounters.js)
  if (g.arcade) {
    lift = lift * 1.8 + g.updraft; g.updraft *= Math.exp(-dt / 7);
    // S (or the mouse held high) = climb: up to 15 m/s while there is energy; it refills by itself and from rings
    g.climbing = (inp.s || inp.up > 0.1) && g.energy > 0.02 && !wtBusy(g);   // in a collapse S pumps the brakes, it does not climb
    if (g.climbing) { lift += 15 * g.brakePos; g.energy = Math.max(0, g.energy - dt * 0.065 * g.brakePos); }
    else g.energy = Math.min(1, g.energy + dt * 0.09);
    lift += g.asLift || 0;
  }
  lift += ridge * (g.arcade ? 1.3 : 1);
  if (typeof magicLift === 'function') lift += magicLift(g.px, g.py, g.pz) * (g.arcade ? 1.3 : 1);   // the evening glass-off (weather.js)
  const dirX = Math.sin(g.heading), dirZ = Math.cos(g.heading);
  const wk = easy ? 0.35 : 1;
  g.vx = dirX * g.airspeed * Math.cos(g.pitch) + WIND.x * wk;
  g.vz = dirZ * g.airspeed * Math.cos(g.pitch) + WIND.z * wk;
  // pitch is relative to the horizon (roll does not project into the vertical here)
  if (g.cruiseV > 5) {   // cruising: climb over whatever is coming up so a ridge never arrives faster than you can rise
    const below = terrainHeight(g.px, g.pz) + 90 - g.py;
    lift += Math.min(220, Math.max(0, g.cruiseClimb || 0, below * 0.9) * Math.min(1, g.cruiseV / 20));
  }
  g.vy = (Math.sin(g.pitch) - (g.arcade ? 0 : Math.sin(g.pitchSt))) * wingV - sink + lift + swap;
  // arcade auto-flare: near the ground the wing is pulled into a flare, so however you come in (even diving) you can
  // sink no faster than 2.5 m/s + 0.4 m/s per metre of height: touchdown at about 2.5 m/s, well under the 4 m/s that tumbles
  if (g.arcade) {
    const agl = g.py - floorAt(g.px, g.pz, g.py - 1.2, true), floor = -2.5 - Math.max(0, agl - 1.2) * 0.4;
    if (agl < 45 && g.vy < floor && !(T && T.noFloor)) g.vy = floor;   // no rescue from a stall or spiral
  }

  const x0 = g.px, y0 = g.py, z0 = g.pz;
  g.px += g.vx * dt; g.py += g.vy * dt; g.pz += g.vz * dt;
  if (typeof treeCatch === 'function' && treeCatch(g)) return;   // into a pine (landing.js)
  const roof = wingBuildings(g, x0, y0, z0, dt); if (g.state !== 'flying') return;

  // ---- ground contact (the drawn surface) ----
  const gy = Math.max(drawnHeight(g.px, g.pz), roof);
  g.onRoof = false;
  if (g.py <= gy + 1.2) {
    g.onRoof = roof > drawnHeight(g.px, g.pz) + 0.3;
    g.landVS = Math.abs(g.vy); g.landGS = Math.hypot(g.vx, g.vz);   // down and over-the-ground speed at touchdown: a flare cuts the second
    g.py = gy + 1.2;
    if (g.arcade && g.onRoof) g.landVS = Math.min(g.landVS, 3.5);   // a roof comes up under you too suddenly for the auto-flare: you still land on your feet
    if (g.landVS > CRASH_VS) {
      g.state = 'crashed'; g.message = 'CRASH — touchdown at ' + g.landVS.toFixed(1) + ' m/s';
    } else {
      g.state = 'landed'; g.message = 'Landed at ' + g.landVS.toFixed(1) + ' m/s';
    }
  }
  // world boundary: soft push back, invisible from the valley
  if (g.px < -80000) {   // a Jyotirlinga site: stay within 7 km of the temple
    const S = SITES[siteIdx(g.px, g.pz)];
    if (g.px > S.cx + 7000) { g.px = S.cx + 7000; g.heading += Math.PI * dt * 2; }
    if (g.px < S.cx - 7000) { g.px = S.cx - 7000; g.heading += Math.PI * dt * 2; }
    if (g.pz > S.cz + 7000) { g.pz = S.cz + 7000; g.heading += Math.PI * dt * 2; }
    if (g.pz < S.cz - 7000) { g.pz = S.cz - 7000; g.heading += Math.PI * dt * 2; }
    return;
  }
  if (g.px < -25000) {   // Kashi has its own bounds
    const kx = KASHI.x + 400;
    if (g.px > kx + 7000) { g.px = kx + 7000; g.heading += Math.PI * dt * 2; }
    if (g.px < kx - 7000) { g.px = kx - 7000; g.heading += Math.PI * dt * 2; }
    if (g.pz > 11000) { g.pz = 11000; g.heading += Math.PI * dt * 2; }
    if (g.pz < -9000) { g.pz = -9000; g.heading += Math.PI * dt * 2; }
    return;
  }
  const cx = g.px > 20000 ? eastX(g.pz) : g.pz > 9000 ? routeX(g.pz) : 0, lim = g.pz > 9000 || g.px > 20000 ? 7000 : 6000;
  if (g.px > cx + lim) { g.px = cx + lim; g.heading += Math.PI * dt * 2; }
  if (g.px < cx - lim) { g.px = cx - lim; g.heading += Math.PI * dt * 2; }
  const rEnd = g.px > 20000 ? EROUTE_END : ROUTE_END;
  if (g.pz > rEnd + 3000) { g.pz = rEnd + 3000; g.heading += Math.PI * dt * 2; }
  if (g.pz < (g.px > 20000 ? -1500 : -2600)) { g.pz = -2600; g.heading += Math.PI * dt * 2; }
}

// the wing among buildings (solid.js): a wall stops you and turns you along it, a roof is a place to land. The arcade wing only
// bumps and loses speed; the real one, flown hard into a wall, is a crash. Returns the height of the roof you have come down on, or -1e9
function wingBuildings(g, x0, y0, z0, dt) {
  const H = solidFly(g, x0, y0, z0, 1.2, 1.2, 0.8);
  g.bumpT = Math.max(0, (g.bumpT || 0) - dt);
  if (H.head) g.vy = Math.min(0, g.vy);
  if (H.wall) {
    const into = -(g.vx * H.nx + g.vz * H.nz);
    if (!g.arcade && into > 7) { g.landVS = into; g.landGS = Math.hypot(g.vx, g.vz); g.state = 'crashed'; g.message = 'CRASH: flew into a building at ' + Math.round(into * 3.6) + ' km/h'; return -1e9; }
    if (into > 0) {
      if (g.bumpT <= 0 && into > 4) g.bumped = into;
      g.bumpT = 0.6; g.cruiseV *= 0.3; g.airspeed = Math.max(9, g.airspeed - into * Math.min(1, dt * 12));
      // turn the shorter way until you fly along the wall and a little away from it
      const along = Math.sin(g.heading) * -H.nz + Math.cos(g.heading) * H.nx, side = along < 0 ? -1 : 1, tx = -H.nz * side + H.nx * 0.5, tz = H.nx * side + H.nz * 0.5;
      const e = Math.atan2(tx, tz) - g.heading; g.heading += Math.max(-4.5 * dt, Math.min(4.5 * dt, Math.atan2(Math.sin(e), Math.cos(e)))); g.boost = 0;
    }
  }
  return H.floor ? H.y : -1e9;
}
// the pilot's stride (character.js draws it)
const strideLen = v => 1.1 + 0.28 * Math.abs(v);   // metres for two steps
const strideRate = v => 2 * Math.PI / strideLen(v);   // radians of stride for each metre (walkStep)

// ---- on foot: W/S walk, A/D (or the mouse) turn, Shift run, Space jump. Feet follow the ground. ----
function groundSlope(x, z) {
  const e = 2, h = drawnHeight(x, z);
  return Math.hypot(drawnHeight(x + e, z) - h, drawnHeight(x, z + e) - h) / e;
}
const _walkAt = [0, 0];
function walkStep(g, dt, inp) {
  const turn = inp.strafe ? (inp.steer || 0) * 2.2 : ((inp.a ? 1 : 0) - (inp.d ? 1 : 0)) * 2.4 + (inp.steer || 0) * 2.2;   // strafe: the mouse turns you (garden.js), so A and D step sideways
  g.heading -= turn * dt;
  let pace = inp.run ? 13 : 4.5;   // brisk: a kilometre on foot is about a minute and a half at a run
  const ground = g.room || drawnHeight;   // inside a temple (mandir.js) its own floor, not the hill above
  if (g.hikePace && !g.room) {   // on a hike and fly (hike.js): Tobler's hiking function sets the pace from the slope ahead, quickest a little downhill, and a trail run is no sprint
    const back = inp.s && !inp.w ? -1 : 1, s = (drawnHeight(g.px + Math.sin(g.heading) * 4 * back, g.pz + Math.cos(g.heading) * 4 * back) - drawnHeight(g.px, g.pz)) / 4;
    pace = (inp.run ? 4.8 : 3.4) * Math.exp(-3.5 * (Math.abs(s + 0.05) - 0.05));
  }
  const want = ((inp.w ? 1 : 0) - (inp.s ? 0.55 : 0)) * pace;
  g.walkV += (want - g.walkV) * Math.min(1, dt * 6);
  const dirX = Math.sin(g.heading), dirZ = Math.cos(g.heading);
  g.walkS = (g.walkS || 0) + ((inp.strafe ? ((inp.d ? 1 : 0) - (inp.a ? 1 : 0)) * pace * 0.8 : 0) - (g.walkS || 0)) * Math.min(1, dt * 6); if (Math.abs(g.walkS) < 1e-3) g.walkS = 0;
  // buildings: walls keep the whole body out (you slide along them), floors and steps carry you. In short steps, so a run
  // never jumps through a thin wall
  const n = Math.max(1, Math.ceil(Math.hypot(g.walkV, g.walkS) * dt / 0.25)), feet = g.py - 1.2, at = _walkAt;
  let floor = -1e9; g.blockBox = -1; const wx0 = g.px, wz0 = g.pz;
  solidAt(g.px, g.pz, feet); if (SOL.block >= 0) { g.walkIn = (g.walkIn || 0) + dt; if (g.walkIn > 0.3) { solidRescue(g); g.walkIn = 0; return; } } else g.walkIn = 0;   // inside a wall: out again
  for (let i = 0; i < n; i++) {
    const h0 = ground(g.px, g.pz);
    at[0] = g.px + (dirX * g.walkV + dirZ * g.walkS) * dt / n; at[1] = g.pz + (dirZ * g.walkV - dirX * g.walkS) * dt / n;
    const free = solidPush(at, feet, 0.3);
    if (SOL.block >= 0) g.blockBox = SOL.block;
    if (!free) { at[0] = g.px; at[1] = g.pz; g.walkV *= 0.3; g.walkS *= 0.3; }
    const h1 = ground(at[0], at[1]), step = Math.hypot(at[0] - g.px, at[1] - g.pz); floor = solidAt(at[0], at[1], feet);
    if (floor <= h1 + 0.05 && step > 1e-6 && (h1 - h0) / step > 1.0) { at[0] = g.px; at[1] = g.pz; g.walkV *= 0.3; floor = solidAt(at[0], at[1], feet); }  // too steep to climb
    if (step > 1e-6 && !(g.air > 0)) { const y = Math.max(h1, floor); solidAt(at[0], at[1], y); if (SOL.block >= 0) { solidAt(g.px, g.pz, Math.max(h0, solidAt(g.px, g.pz, feet))); if (SOL.block < 0) { at[0] = g.px; at[1] = g.pz; g.walkV *= 0.3; floor = solidAt(at[0], at[1], feet); } } }   // the ground climbs under a ceiling: no room ahead
    g.px = at[0]; g.pz = at[1];
  }
  if (!g.room && typeof trafficHit === 'function' && trafficHit(g, wx0, wz0)) g.walkV *= 0.3;   // a car on the road is as solid as a wall (traffic.js)
  const gnd = ground(g.px, g.pz), gy = Math.max(gnd, floor) + 1.2, onGnd = floor <= gnd;
  if (g.air <= 0 && g.py - gy > 1.5) { g.air = 0.01; g.jv = 0; }   // walked off an edge: fall
  if (g.air <= 0 && inp.jump) { g.jv = 4.6; g.air = 0.01; }
  if (g.air > 0) {
    g.jv -= 9.81 * dt; const y1 = solidHead(g.px, g.pz, g.py - 1.2, g.py - 1.2 + g.jv * dt) + 1.2; if (y1 < g.py + g.jv * dt) g.jv = 0; g.py = y1; g.air += dt;
    if (g.py <= gy) { g.py = gy; g.air = 0; g.jv = 0; }
  } else {
    // on open ground the feet follow the slope exactly (easing alone sank them up to 40 cm into a hill at a run); only steps are eased
    if (onGnd && g.onGnd && Math.abs(gnd - g.gndY) < 1.5) g.py += gnd - g.gndY;
    g.py += (gy - g.py) * Math.min(1, dt * 18);
    if (g.py < gy - 0.2) g.py = gy - 0.2;
  }
  g.onGnd = onGnd; g.gndY = gnd;
  if (g.walkV !== 0) g.walkPhase += g.walkV * dt * strideRate(g.walkV);   // the planted foot never slides (character.js)
  else if (g.walkS) g.walkPhase += g.walkS * dt * strideRate(g.walkS);
  g.vx = dirX * g.walkV + dirZ * g.walkS; g.vz = dirZ * g.walkV - dirX * g.walkS; g.vy = 0; g.airspeed = 0;
  g.roll = 0; g.rollRate = 0; g.pitch = 0; g.pitchRate = 0;
}

// the cruise on top of the normal speed (m/s) and what it is taking you towards: full over open country; slowing for the
// route target or a place ahead (within ~30 degrees) over its last few kilometres, and for the world's edge
// G switches cruise on and off; the choice is kept on this device
let cruiseOn = true;
try { cruiseOn = localStorage.getItem('billing-sky.cruise.v1') !== 'off'; } catch (e) { }
function cruiseToggle() { cruiseOn = !cruiseOn; try { localStorage.setItem('billing-sky.cruise.v1', cruiseOn ? 'on' : 'off'); } catch (e) { } return cruiseOn; }
const CRUISE_MAX = 260;   // m/s on top of the normal 51 (about 1100 km/h all in)
const CRUISE_COURSE = 65;   // m/s on top along the rings (about 420 km/h all in)
const ARC_TURN = 0.65;   // radians a second at full bank on the arcade wing
const cruiseRamp = d => Math.max(0, (d - 250) / 8);   // 0 inside 250 m, full past ~2.3 km: the approach takes about 15 s
function inWorld(w, x, z) {
  if (w >= 3) { const S = SITES[w - 3]; return Math.abs(x - S.cx) < 7000 && Math.abs(z - S.cz) < 7000; }
  if (w === 2) { const kx = KASHI.x + 400; return Math.abs(x - kx) < 7000 && z < 11000 && z > -9000; }
  const cx = w === 1 ? eastX(z) : z > 9000 ? routeX(z) : 0, lim = z > 9000 || w === 1 ? 7000 : 6000;
  return Math.abs(x - cx) < lim && z < (w === 1 ? EROUTE_END : ROUTE_END) + 3000 && z > (w === 1 ? -1500 : -2600);
}
function cruiseTarget(g) {
  if (g.state !== 'flying' || (g.dive || 0) > 0.5) return null;   // Space: back to the wing's own speed, to come down and land
  const hx = Math.sin(g.heading), hz = Math.cos(g.heading), w = worldOf(g.px, g.pz);
  let v = CRUISE_MAX, name = '';
  const T = typeof navTarget === 'function' ? navTarget() : null, far = T && T.w === w && Math.hypot(T.go[0] - g.px, T.go[1] - g.pz) > 3000;
  // rings ahead: an easier pace you can fly the course at. Hold W, or be on the way to somewhere, for the full cruise: the
  // course is then laid wider and bigger to match (endless.js), so you can still catch it
  if (!far && g.barPos < 0.5 && typeof run !== 'undefined' && run.on && run.ralive) for (let i = 0; i < run.ralive.length; i++) {
    if (!run.ralive[i]) continue;
    const dx = run.rx[i] - g.px, dz = run.rz[i] - g.pz, dd = Math.hypot(dx, dz);
    if (dd < 1600 && dx * hx + dz * hz > 0.866 * dd) { v = CRUISE_COURSE; name = 'rings'; break; }
  }
  const ahead = (x, z, nm) => {
    const dx = x - g.px, dz = z - g.pz, d = Math.hypot(dx, dz);
    if (d < 1 || (dx * hx + dz * hz) / d < 0.866) return;
    const r = cruiseRamp(d); if (r < v) { v = r; name = nm; }
  };
  if (T && T.w === w) ahead(T.go[0], T.go[1], T.name);
  for (const p of PLACES) if (Math.abs(p.x - g.px) < 7000 && Math.abs(p.z - g.pz) < 7000 && worldOf(p.x, p.z) === w) ahead(p.x, p.z, p.name);
  // the edge of the world: slow down before the soft wall turns you round
  for (let s = 200; s <= 6000; s += 200) if (!inWorld(w, g.px + hx * s, g.pz + hz * s)) { const r = Math.max(0, (s - 200) / 18); if (r < v) { v = r; name = 'edge'; } break; }
  return { v, name };
}
// the glider's rocket booster (B in flight): 4 s at about twice the speed, barely sinking, then 8 s to recharge
function gliderBoost(g) {
  if ((g.boostCd || 0) > 0) return false;
  g.boost = 4; g.boostK = 2.1; g.boostCd = 12; g.vy = Math.max(g.vy, 1.5);
  return true;
}
