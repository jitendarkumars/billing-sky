// ---- vehicles on the ground and in the air: trail bike, skis, helicopter. DOM-free (runs in node for tests). ----
// Which one you get depends on where you stand: a helipad near the high shrines and base camps, skis on snow,
// a trail bike anywhere else. g.py keeps the on-foot convention (1.2 m above the ground) for bike and skis.
const VEH = { NONE: 0, BIKE: 1, SKI: 2, HELI: 3, RAFT: 4, TRAIN: 5, SKATE: 6, YAK: 7 };
const VEH_NAME = ['', 'trail bike', 'skis', 'helicopter', 'raft', 'toy train', 'ice skates', 'yak'];
// frozen lakes: the lake index under (x, z), or -1
function iceAt(x, z) { for (let i = 0; i < LAKES.length; i++) if (lakeK(x, z, i) > 0.6) return i; return -1; }
// the cold desert (Spiti, Ladakh, the Tibetan plateau): yak country
function dryAt(x, z) { return x > 20000 ? routeLerp(EROUTE_DRY, z) : z > 9000 ? routeLerp(ROUTE_DRY, z) : 0; }

// ---- the Ganga for rafting: the real run from Shivpuri down to Rishikesh on the eastern route (z falls as you go downstream;
// the river is the one traced from the real water in the Rishikesh square, valleys.js) ----
const RAFT_Z0 = Math.round(valPlace('Rishikesh')[1]) - 400, RAFT_Z1 = Math.round(valPlace('Shivpuri')[1]) - 150, RAFT_HALF = 9;
function raftRiverX(z) { return routeRiverX(z, 1); }
// the water surface over the river: just above the highest drawn ground across the channel, so banks never poke through
function waterY(x, z) { return Math.max(drawnHeight(x - RAFT_HALF, z), drawnHeight(x, z), drawnHeight(x + RAFT_HALF, z)) + 0.25; }
function vhash(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
// rapids: where the bed drops fastest; boulders sit in the stream every 40 m in the rough sections
function riverDrop(z) { return (drawnHeight(raftRiverX(z + 60), z + 60) - drawnHeight(raftRiverX(z - 60), z - 60)) / 120; }
function rockAt(i, out) { // i = 40 m slot index; out = [offset, radius]; returns false when the slot is clear
  if (vhash(i * 1.7) < 0.45) return false;
  out[0] = (vhash(i) * 2 - 1) * (RAFT_HALF - 2); out[1] = 1.2 + vhash(i * 3.1) * 1.4; return true;
}
const _rock = new Float64Array(2);

// ---- the Kangra toy train: a narrow-gauge line along the valley floor south of Bir, running east-west ----
const RAIL_X0 = -2300, RAIL_X1 = 2500;   // the flat part of the valley floor
let RAIL_Z = 0;   // set once FIELD/Bir are known (below)
function railZ(x) { return RAIL_Z + Math.sin(x * 0.0011) * 260 + Math.sin(x * 0.0031 + 1) * 60; }
// track height: the ground smoothed along the line, so the grade stays gentle
function railYRaw(x) { let s = 0; for (let k = -3; k <= 3; k++) { const xx = x + k * 25; s += drawnHeight(xx, railZ(xx)); } return s / 7; }
const RAIL_STEP = 3, railTab = new Float64Array(Math.ceil((RAIL_X1 - RAIL_X0 + 400) / RAIL_STEP) + 2);
// the bed never dips below the drawn ground anywhere along the sleeper (no buried track)
function railY(x) { const f = (Math.max(RAIL_X0 - 200, Math.min(RAIL_X1 + 200, x)) - RAIL_X0 + 200) / RAIL_STEP, i = Math.floor(f), t = f - i; return railTab[i] + (railTab[i + 1] - railTab[i]) * t + 0.4; }
const STATION = { x: 0, z: 0 };
const HELIPADS = ['Manali', 'Kedarnath', 'Badrinath', 'Leh', 'Everest Base Camp', 'Mansarovar'];

function snowAt(x, z) {
  const dry = x > 20000 ? routeLerp(EROUTE_DRY, z) : z > 9000 ? routeLerp(ROUTE_DRY, z) : 0;
  return terrainHeight(x, z) > 4000 + dry * 1000 - Math.max(0, season.snow);   // the snow line as drawn: winter brings it down to Solang's slopes
}
// in the Thar and Kutch the riding animal is a camel
const rideH = (x, z) => desertAt(x, z) ? 2.3 : 1.5;   // how high you sit on the camel or the yak
const vehName = (v, x, z) => v === VEH.YAK && desertAt(x, z) ? 'camel' : VEH_NAME[v];
function vehicleAt(x, z) {
  if (x > 20000 && z > RAFT_Z0 + 200 && z < RAFT_Z1 && Math.abs(x - raftRiverX(z)) < 70) return VEH.RAFT;
  if (Math.hypot(x - STATION.x, z - STATION.z) < 250) return VEH.TRAIN;
  if (iceAt(x, z) >= 0) return VEH.SKATE;
  for (let i = 0; i < PLACES.length; i++) {
    const P = PLACES[i];
    if (HELIPADS.indexOf(P.name) >= 0 && Math.hypot(P.x - x, P.z - z) < 450) return VEH.HELI;
  }
  if (snowAt(x, z)) return VEH.SKI;
  return dryAt(x, z) > 0.55 ? VEH.YAK : VEH.BIKE;
}

function vehicleEnter(g, kind) {
  g.state = 'vehicle'; g.veh = kind; g.vspd = 0; g.vy = 0; g.air = 0; g.airT = 0; g.deckY = rideTop(g.px, g.pz, g.py - 1.2); g.deck = g.deckY > drawnHeight(g.px, g.pz) + 0.04;   // mounting on a bridge keeps you on it
  g.airH = 0; g.airDone = 0; g.vehCrash = '';
  g.rotor = 0; g.hvx = 0; g.hvz = 0; g.roll = 0; g.pitch = 0;
  if (kind === VEH.HELI) g.py = g.deckY + 1.6;
  if (kind === VEH.RAFT) { g.roff = Math.max(-RAFT_HALF, Math.min(RAFT_HALF, g.px - raftRiverX(g.pz))); g.cleanD = 0; g.rockHit = 0; }
  if (kind === VEH.TRAIN) { g.tx = STATION.x; g.vspd = 0; g.horn = 0; }
  if (kind === VEH.SKATE) { g.svx = 0; g.svz = 0; g.spin = 0; g.spinDone = 0; }
  if (kind === VEH.RAFT || kind === VEH.TRAIN) vehicleStep(g, 0, { w: false, s: false });
}
// leave the vehicle (only when slow and on the ground)
function vehicleExit(g) {
  if (g.veh >= VEH.BOAT) { if (modeCanSwitch(g)) return false; modeLeave(g); return true; }
  const gy = floorAt(g.px, g.pz, g.py - 1.2);
  if (g.veh === VEH.HELI ? g.py - gy > 2.5 || Math.hypot(g.hvx, g.hvz) > 3 : Math.abs(g.vspd) > 4 || g.air > 0) return false;
  if (g.veh === VEH.RAFT) { g.px = raftRiverX(g.pz) + (g.roff >= 0 ? 34 : -34); }          // step out onto the bank
  if (g.veh === VEH.TRAIN) { g.pz = railZ(g.px) - 6; }                                         // onto the platform side
  const heli = g.veh === VEH.HELI; g.state = 'walking'; g.veh = 0; g.walkV = 0; g.py = rideTop(g.px, g.pz, g.deck || heli ? g.py - 1.2 : drawnHeight(g.px, g.pz)) + 1.2; g.deck = false; g.roll = 0; g.pitch = 0; g.air = 0;
  return true;
}

// a landing is too hard only after a real drop: from more than [0] m above the ground, and more than [1] m/s into the slope
// you land on (the speed of a 45 m fall). Coming down a hill the ground falls away with you, so that part does not count
const JUMP_MAX = [35, 29.7];
function jumpHit(g) {   // m/s into the ground, straight at the slope
  const dir = Math.sign(g.vspd || 1), dx = Math.sin(g.heading) * dir, dz = Math.cos(g.heading) * dir;
  const s = Math.min(0, (drawnHeight(g.px + dx * 2, g.pz + dz * 2) - drawnHeight(g.px - dx * 2, g.pz - dz * 2)) / 4);   // a rising slope is not held against you
  return (s * Math.abs(g.vspd || 0) * speedMul(g) - g.vy) / Math.hypot(1, s);
}
// what the wheels stand on at (x, z): the ground, or a deck, ramp or step no more than 75 cm above the feet (solid.js)
const rideTop = (x, z, feet) => Math.max(drawnHeight(x, z), solidAt(x, z, feet));
// shared ground contact for bike and skis: follow the ground, leave it over crests (jumps), land again
function rideGround(g, dt, jump) {
  const gd = drawnHeight(g.px, g.pz) + 1.2, gy = Math.max(gd, solidAt(g.px, g.pz, g.py - 1.2) + 1.2), was = g.deck; g.deck = gy > gd + 0.04;
  if (g.air > 0) {
    g.vy -= 9.81 * dt; const y1 = solidHead(g.px, g.pz, g.py - 1.2, g.py - 1.2 + g.vy * dt) + 1.2; if (y1 < g.py + g.vy * dt - 1e-3) g.vy = 0; g.py = y1; g.air += dt; g.airH = Math.max(g.airH || 0, g.py - gy);   // (- 1e-3: only a real ceiling stops the fall, not the rounding of the - 1.2 + 1.2 round trip)
    if (g.py <= gy) {
      if (g.airH > JUMP_MAX[0] && jumpHit(g) > JUMP_MAX[1]) g.vehCrash = 'Landed the jump too hard';
      g.py = gy; if (g.air > 0.7) g.airDone = g.air;
      g.air = 0; g.vy = 0; g.airH = 0;
    }
    return;
  }
  if ((g.deck || was) && !jump) {   // on a bridge, causeway or platform: its ramps are low steps, rolled over smoothly; off its edge you drop
    const d = gy - g.py, m = (2 + Math.abs(g.vspd || 0) * 0.5) * dt;
    if (d < -1) { g.vy = 0; g.air = 0.001; return; }
    g.py += Math.max(-m, Math.min(m, d)); g.vy = 0; if (Math.abs(d) > m) g.deck = true;
    return;
  }
  const vyGround = (gy - g.py) / Math.max(dt, 1e-3);
  if (jump) { g.vy = (g.deck || was ? 0 : Math.max(vyGround, 0)) + 4.2; g.air = 0.001; return; }
  // the ground falls away faster than we would: fly off the crest
  if (vyGround < g.vy - 9.81 * dt * 1.6 && Math.abs(g.vspd) > 8) { g.air = 0.001; g.vy -= 9.81 * dt; g.py += g.vy * dt; return; }
  g.vy = vyGround; g.py = gy;
}

// inp: w/s throttle, a/d (or steer) turn, run = boost (bike) / descend (heli), jump = Space
// gears (Q down / E up) and a booster (B): every vehicle goes faster in higher gears and much faster while boosting
const GEAR_MUL = [0.6, 1.0, 1.6, 2.3];
function vehicleGear(g, d) { g.gear = Math.max(0, Math.min(3, (g.gear === undefined ? 1 : g.gear) + d)); return g.gear; }
function vehicleBoost(g) { if ((g.boostCd || 0) > 0 || (g.boostT || 0) > 0) return false; g.boostT = 2.5; g.boostCd = 7; return true; }
function speedMul(g) { return GEAR_MUL[g.gear === undefined ? 1 : g.gear] * ((g.boostT || 0) > 0 ? 1.9 : 1); }
function vehicleStep(g, dt, inp) {
  g.boostT = Math.max(0, (g.boostT || 0) - dt); g.boostCd = Math.max(0, (g.boostCd || 0) - dt);
  const px0 = g.px, py0 = g.py, pz0 = g.pz;
  vehicleStepCore(g, dt, inp);
  // extra distance from gear/boost, along the way the vehicle actually moved (train and raft handle it themselves)
  const m = speedMul(g);
  if (m !== 1 && g.state === 'vehicle' && g.veh !== VEH.TRAIN && g.veh !== VEH.RAFT && g.veh !== VEH.HELI && g.veh < VEH.BOAT) {
    const ex = (g.px - px0) * (m - 1), ez = (g.pz - pz0) * (m - 1), gy0 = drawnHeight(g.px, g.pz), deck = g.deck;
    if (Math.hypot(ex, ez) < 3) {
      if (g.veh !== VEH.SKATE || iceAt(g.px + ex, g.pz + ez) >= 0) {
        g.px += ex; g.pz += ez;
        if (deck) { if (g.veh !== VEH.YAK && !(g.air > 0)) rideGround(g, dt, false); } else if (!(g.air > 0)) g.py += drawnHeight(g.px, g.pz) - gy0;
        else g.py = Math.max(g.py, drawnHeight(g.px, g.pz) + 1.2);
      }
    }
  }
  if (g.veh === VEH.HELI && m !== 1) { g.px += g.hvx * dt * (m - 1); g.pz += g.hvz * dt * (m - 1); }
  // deep water stops a bike, the jeep, skis and the yak as a wall would (a boat or the raft is for water; skates have their
  // frozen lakes; a bridge, a causeway or a road through a ford is fine). On foot a boatman rows you ashore instead (sites.js)
  if (g.state === 'vehicle' && (g.veh === VEH.BIKE || g.veh === VEH.SKI || g.veh === VEH.YAK) && typeof waterAt === 'function'
    && waterAt(g.px, g.pz) && !waterAt(px0, pz0) && roadDist(g.px, g.pz) > 7 && !(g.py - (g.veh === VEH.YAK ? rideH(g.px, g.pz) : 1.2) > drawnHeight(g.px, g.pz) + 1)) {
    g.px = px0; g.pz = pz0; g.py = py0; g.vspd = -(g.vspd || 0) * 0.2; g.wetStop = 1;
  }
  if (g.state === 'vehicle' && g.veh !== VEH.TRAIN && g.veh !== VEH.RAFT && g.veh !== VEH.ROCKET) { if (g.veh === VEH.HELI || g.veh === VEH.JET || g.veh === VEH.PLANE) vehicleFly(g, px0, py0, pz0); else vehicleCollide(g, px0, pz0); }
  if (g.state === 'vehicle' && (g.veh === VEH.BIKE || g.veh === VEH.SKI || g.veh === VEH.YAK) && typeof trafficHit === 'function') trafficHit(g, px0, pz0);
}
// helicopter, jetpack and aeroplane among buildings: walls stop them, the first two can land on any roof (solid.js)
function vehicleFly(g, x0, y0, z0) {
  const heli = g.veh === VEH.HELI;
  if (g.veh === VEH.PLANE) {
    const air = g.planeAir > 0, H = solidFly(g, x0, y0, z0, 2.5, 1.6, 1.6);
    if (air && (H.wall || H.floor || H.head)) g.vehCrash = 'Flew the aeroplane into a building';
    else if (H.wall) { g.vspd = 0; g.thr = 0; }
    return;
  }
  const H = solidFly(g, x0, y0, z0, heli ? 3 : 0.7, heli ? 1.6 : 1.2, heli ? 1.8 : 0.8);
  if (H.head) g.vy = Math.min(0, g.vy);
  if (H.floor) {
    if (heli && (g.vy < -7.5 || Math.hypot(g.hvx, g.hvz) > 14)) g.vehCrash = 'Helicopter hit the roof too hard';
    g.vy = Math.max(0, g.vy); g.hvx *= 0.9; g.hvz *= 0.9;
  }
  if (H.wall) { const v = g.hvx * H.nx + g.hvz * H.nz; if (v < 0) { g.hvx -= v * 1.3 * H.nx; g.hvz -= v * 1.3 * H.nz; } g.vspd = g.hvx * Math.sin(g.heading) + g.hvz * Math.cos(g.heading); g.vx = g.hvx; g.vz = g.hvz; }
}
// buildings, walls and trees stop vehicles too: they slide along a wall met at an angle and bump back from one met head on.
// In short steps, so a fast bike never jumps through a thin wall
const _ride = [0, 0];
function vehicleCollide(g, px0, pz0) {
  const feet = g.py - (g.veh === VEH.YAK ? rideH(g.px, g.pz) : 1.2), X = g.px - px0, Z = g.pz - pz0, L = Math.hypot(X, Z), n = Math.max(1, Math.ceil(L / 0.5)), at = _ride; let x = px0, z = pz0, met = false;
  for (let k = 0; k < n; k++) {
    at[0] = x + X / n; at[1] = z + Z / n; const ax = at[0], az = at[1], y = Math.max(feet, drawnHeight(ax, az));
    if (!solidPush(at, y, 0.8)) { solidAt(x, z, g.air > 0 ? feet : floorAt(x, z, feet)); if (SOL.block >= 0) { met = null; break; } met = true; break; }   // squeezed: stay here
    if (at[0] !== ax || at[1] !== az) met = true;
    x = at[0]; z = at[1];
  }
  if (met === null) { solidRescue(g); g.vspd = 0; return; }
  if (!met) return;
  g.px = x; g.pz = z;
  const on = L > 1e-6 ? ((x - px0) * X + (z - pz0) * Z) / (L * L) : 0;   // how much of the way was still open
  if (on < 0.35) g.vspd = -(g.vspd || 0) * 0.2; else g.vspd *= 1 - (1 - Math.min(1, on)) * 0.5;
}
function vehicleStepCore(g, dt, inp) {
  const steer = (inp.a || inp.d) ? (inp.a ? 1 : 0) - (inp.d ? 1 : 0) : (inp.steer || 0);
  const dirX = Math.sin(g.heading), dirZ = Math.cos(g.heading);
  g.vehCrash = '';
  if (g.veh >= VEH.BOAT) { modeStep(g, dt, inp, steer); return; }   // boat, jetpack, aeroplane, rocket (modes.js)
  if (g.veh === VEH.RAFT) {
    // the current carries you downstream (z falling), faster through the drops; W paddles, S back-paddles; A/D ferry across
    const drop = Math.max(0, riverDrop(g.pz)), current = 4 + Math.min(10, drop * 260);
    // S back-paddles hard enough to hold station or creep upstream; W adds to the current
    const want = inp.s ? -2.5 : current + (inp.w ? 3 : 0);
    g.vspd += (want - g.vspd) * Math.min(1, dt * 1.5);
    g.roff -= steer * 6 * dt; g.roff = Math.max(-RAFT_HALF, Math.min(RAFT_HALF, g.roff));
    g.pz -= g.vspd * dt * speedMul(g);
    if (g.pz < RAFT_Z0 + 50) { g.pz = RAFT_Z0 + 50; g.vspd = 0; }
    const cx = raftRiverX(g.pz), ahead = raftRiverX(g.pz - 5);
    g.px = cx + g.roff;
    g.heading = Math.atan2(ahead - cx, -5);
    // rapids rock the raft
    const rough = Math.min(1, drop * 40), t = (g.rt = (g.rt || 0) + dt);
    g.py = waterY(cx, g.pz) + 1.0 + Math.max(0, Math.sin(t * 5.3)) * 0.25 * rough;   // afloat on the drawn water
    g.roll = Math.sin(t * 3.7) * 0.12 * rough + steer * 0.05; g.pitch = Math.sin(t * 4.4 + 1) * 0.1 * rough;
    // boulders: a hit spins you round and costs speed
    // a hit costs speed once (not every frame) and slides you clear to whichever side has room, so you never wedge
    g.rockHit = 0; g.rockCd = Math.max(0, (g.rockCd || 0) - dt);
    const i0 = Math.floor(g.pz / 40);
    for (let i = i0 - 1; i <= i0 + 1; i++) if (rockAt(i, _rock) && Math.abs(i * 40 + 20 - g.pz) < _rock[1] + 1.6 && Math.abs(_rock[0] - g.roff) < _rock[1] + 1.6) {
      const clear = _rock[1] + 1.7, left = _rock[0] - clear, right = _rock[0] + clear;
      const okL = left >= -RAFT_HALF, okR = right <= RAFT_HALF;
      g.roff = okL && (!okR || g.roff <= _rock[0]) ? left : right;
      if (g.rockCd <= 0) { g.rockHit = 1; g.vspd *= 0.4; g.rockCd = 0.8; }
    }
    g.cleanD += g.vspd * dt;
    g.airspeed = g.vspd; g.vx = 0; g.vz = -g.vspd; g.walkPhase += dt * 3;
    return;
  }
  if (g.veh === VEH.SKATE) {
    // ice: momentum carries you; W pushes off (stride), A/D carve the glide round, S drags the toe picks to stop.
    // Space jumps; while airborne A/D spin you, and full turns score on landing.
    const air = g.air > 0;
    if (air) { g.spin += steer * 9 * dt; g.heading -= steer * 9 * dt; }
    else {
      g.heading -= steer * (1.2 + Math.min(1.6, Math.hypot(g.svx, g.svz) * 0.12)) * dt;
      const fx = Math.sin(g.heading), fz = Math.cos(g.heading), sp = Math.hypot(g.svx, g.svz);
      // blades grip sideways: the glide turns toward the heading
      const along = g.svx * fx + g.svz * fz, k = Math.min(1, dt * 3.5);
      g.svx += (fx * along - g.svx) * k; g.svz += (fz * along - g.svz) * k;
      if (inp.w && sp < (inp.run ? 15 : 11)) { g.svx += fx * 3.4 * dt; g.svz += fz * 3.4 * dt; g.walkPhase += dt * 4; }
      const fr = inp.s ? 6 : 0.25, nsp = Math.max(0, sp - fr * dt);
      if (sp > 0) { g.svx *= nsp / sp; g.svz *= nsp / sp; }
    }
    let nx = g.px + g.svx * dt, nz = g.pz + g.svz * dt;
    if (iceAt(nx, nz) < 0) { g.svx *= -0.3; g.svz *= -0.3; nx = g.px; nz = g.pz; }   // the shore: bounce off the snowbank
    g.px = nx; g.pz = nz;
    const gy = drawnHeight(g.px, g.pz) + 1.2;
    if (!air && inp.jump && !g.jumpHeld) { g.vy = 4.8; g.air = 0.001; g.spin = 0; }
    g.jumpHeld = !!inp.jump;
    if (g.air > 0) {
      g.vy -= 9.81 * dt; g.py += g.vy * dt; g.air += dt;
      if (g.py <= gy) { g.py = gy; g.air = 0; g.vy = 0; const turns = Math.floor(Math.abs(g.spin) / Math.PI + 0.25) / 2; if (turns >= 1) g.spinDone = turns; g.spin = 0; }
    } else g.py = gy;
    g.vspd = Math.hypot(g.svx, g.svz); g.airspeed = g.vspd; g.vx = g.svx; g.vz = g.svz;
    g.roll += (steer * Math.min(0.4, g.vspd * 0.04) - g.roll) * Math.min(1, dt * 5); g.pitch = 0;
    return;
  }
  if (g.veh === VEH.YAK) {
    // a sure-footed walk (W), a lumbering trot (Shift): slow, but climbs slopes a bike cannot
    g.heading -= steer * 1.4 * dt;
    const want = (inp.w ? (inp.run ? 7.5 : 3.2) : 0) - (inp.s ? 1.2 : 0);
    g.vspd += (want - g.vspd) * Math.min(1, dt * 2.2);
    const dx = Math.sin(g.heading), dz = Math.cos(g.heading), h0 = drawnHeight(g.px, g.pz);
    let nx = g.px + dx * g.vspd * dt, nz = g.pz + dz * g.vspd * dt;
    const st = Math.hypot(nx - g.px, nz - g.pz);
    if (st > 0 && !(g.deck && drawnHeight(nx, nz) < g.deckY + 0.6) && (drawnHeight(nx, nz) - h0) / st > 1.8) { nx = g.px; nz = g.pz; g.vspd = 0; }
    g.px = nx; g.pz = nz;
    g.walkPhase += g.vspd * dt * (inp.run ? 1.5 : 2.4);
    const gait = Math.abs(Math.sin(g.walkPhase)) * Math.min(1, g.vspd / 3) * (inp.run ? 0.18 : 0.06);
    const gd = drawnHeight(g.px, g.pz), from = g.deck ? g.deckY : h0, gt = rideTop(g.px, g.pz, from), up = gt > gd + 0.04;   // it walks up onto decks and steps too
    g.deckY = up || g.deck ? Math.max(gd, from + Math.max(-9 * dt, Math.min((1 + Math.abs(g.vspd)) * dt, gt - from))) : gd; g.deck = up || g.deckY > gd + 0.04;
    g.py = g.deckY + rideH(g.px, g.pz) + gait;
    const along = (drawnHeight(g.px + dx * 1.5, g.pz + dz * 1.5) - drawnHeight(g.px - dx * 1.5, g.pz - dz * 1.5)) / 3;
    g.pitch += (Math.atan(along) - g.pitch) * Math.min(1, dt * 4); g.roll = Math.sin(g.walkPhase) * 0.04 * Math.min(1, g.vspd / 3);
    g.airspeed = Math.abs(g.vspd); g.vx = dx * g.vspd; g.vz = dz * g.vspd;
    return;
  }
  if (g.veh === VEH.TRAIN) {
    // W pulls, S brakes (and backs up when stopped); a toy train: 30 km/h top, slow to start
    g.vspd += ((inp.w ? 1.2 : 0) - (inp.s ? 1.8 : 0) - g.vspd * 0.02) * dt;
    if (!inp.w && !inp.s) g.vspd *= Math.exp(-dt * 0.08);
    const tm = speedMul(g);
    g.vspd += (inp.w ? 1.2 : 0) * (tm - 1) * dt;
    g.vspd = Math.max(-3, Math.min(8.5 * tm, g.vspd));
    if (g.vspd > 8.5 * tm) g.vspd = 8.5 * tm;
    g.tx += g.vspd * dt;
    if (g.tx > RAIL_X1 || g.tx < RAIL_X0) { g.tx = Math.max(RAIL_X0, Math.min(RAIL_X1, g.tx)); g.vspd = 0; }
    g.px = g.tx; g.pz = railZ(g.tx);
    const x2 = g.tx + 4;
    g.heading = Math.atan2(4, railZ(x2) - g.pz);
    g.py = railY(g.tx) + 1.3; g.pitch = Math.atan((railY(x2) - railY(g.tx)) / 4) * -1; g.roll = 0;
    g.horn = inp.jump ? 1 : 0;
    g.airspeed = Math.abs(g.vspd); g.vx = Math.sin(g.heading) * g.vspd; g.vz = Math.cos(g.heading) * g.vspd; g.rt = (g.rt || 0) + dt * g.vspd;
    return;
  }
  if (g.veh === VEH.HELI) {
    g.rotor += dt * 28;
    g.heading -= steer * 1.3 * dt;
    // velocity in the heading frame: W forward, S back; drag gives a ~48 m/s top speed (64 with Shift... no: Shift descends)
    const thrust = (inp.w ? 11 : 0) - (inp.s ? 8 : 0);
    g.hvx += dirX * thrust * dt; g.hvz += dirZ * thrust * dt;
    const d = Math.exp(-dt * 0.23); g.hvx *= d; g.hvz *= d;
    const climb = (inp.jump ? 7 : 0) - (inp.run ? 7 : 0);
    g.vy += (climb - g.vy) * Math.min(1, dt * 2.5);
    g.px += g.hvx * dt; g.pz += g.hvz * dt; g.py += g.vy * dt;
    g.vspd = g.hvx * dirX + g.hvz * dirZ;
    const side = g.hvx * dirZ - g.hvz * dirX;
    g.pitch += (-Math.max(-0.3, Math.min(0.3, thrust * 0.025)) - g.pitch) * Math.min(1, dt * 3);
    g.roll += (steer * 0.12 * Math.min(1, Math.abs(g.vspd) / 15) + side * 0.01 - g.roll) * Math.min(1, dt * 3);
    const gy = drawnHeight(g.px, g.pz) + 1.6;   // the ground; roofs and walls are in vehicleFly
    if (g.py < gy) {
      if (g.vy < -6 || Math.hypot(g.hvx, g.hvz) > 14) g.vehCrash = 'Helicopter hit the ground';
      g.py = gy; g.vy = Math.max(0, g.vy); g.hvx *= 0.9; g.hvz *= 0.9;
    }
    if (g.py > 9600) { g.py = 9600; g.vy = Math.min(0, g.vy); }
    g.airspeed = Math.hypot(g.hvx, g.hvz); g.vx = g.hvx; g.vz = g.hvz;
    return;
  }
  // ground slope along the heading (positive = uphill)
  const h0 = drawnHeight(g.px, g.pz), feet = g.py - 1.2, along = g.deck ? (rideTop(g.px + dirX * 3, g.pz + dirZ * 3, feet) - rideTop(g.px - dirX * 3, g.pz - dirZ * 3, feet)) / 6 * 0.5 : (drawnHeight(g.px + dirX * 2, g.pz + dirZ * 2) - h0) / 2;
  let acc = 0;
  if (g.veh === VEH.BIKE) {
    const top = inp.run ? 52 : 38;
    if (g.air <= 0) {
      if (inp.w && g.vspd < top) acc += 12;
      if (inp.s) acc -= g.vspd > 0.5 ? 14 : 3;
      acc -= 9.81 * along * 0.7 + g.vspd * 0.06;
      if (!inp.w && !inp.s) acc -= Math.sign(g.vspd) * 1.2;
    }
    g.heading -= steer * Math.min(1.9, Math.abs(g.vspd) / 6 + 0.25) * Math.sign(g.vspd || 1) * dt;
  } else { // skis: gravity does the work; W skates, S snowploughs
    if (g.air <= 0) {
      acc -= 9.81 * along * 0.95;
      acc -= 0.05 * 9.81 * Math.sign(g.vspd) + 0.0035 * g.vspd * Math.abs(g.vspd);
      if (inp.w && g.vspd < 7) acc += 2.2;
      if (inp.s) acc -= Math.sign(g.vspd) * 7;
      if (!snowAt(g.px, g.pz)) acc -= Math.sign(g.vspd) * 5;     // off the snow: skis bite into grass and rock
    }
    g.heading -= steer * Math.min(1.7, Math.abs(g.vspd) / 7 + 0.5) * dt;
  }
  g.vspd += acc * dt;
  if (Math.abs(g.vspd) < 0.05 && !inp.w && Math.abs(acc) < 1) g.vspd = 0;   // at rest stays at rest, unless the slope is enough to pull you off (a gentle one takes a few frames)
  let nx = g.px + dirX * g.vspd * dt, nz = g.pz + dirZ * g.vspd * dt;
  if (g.air <= 0 && !(g.deck && drawnHeight(nx, nz) < feet + 0.6) && (drawnHeight(nx, nz) - h0) / Math.max(0.01, Math.hypot(nx - g.px, nz - g.pz)) > 1.3) { nx = g.px; nz = g.pz; g.vspd *= -0.2; }
  g.px = nx; g.pz = nz;
  rideGround(g, dt, inp.jump && g.air <= 0 && !g.jumpHeld);
  g.jumpHeld = !!inp.jump;
  if (g.air > 0) g.airT = g.air;
  // lean into the turn, pitch with the slope
  const leanT = steer * Math.min(0.55, Math.abs(g.vspd) * 0.025);
  g.roll += (leanT - g.roll) * Math.min(1, dt * 6);
  g.pitch += ((g.air > 0 ? Math.atan(g.vy / Math.max(4, Math.abs(g.vspd))) * 0.5 : Math.atan(along)) - g.pitch) * Math.min(1, dt * 6);
  g.airspeed = Math.abs(g.vspd); g.vx = dirX * g.vspd; g.vz = dirZ * g.vspd;
}

// ---- models, drawn with the actor shapes (k = next actor slot); returns the new k ----
const _vb = new Float64Array(3);
// body-frame point (right x, up y, forward z) -> world, with heading, roll and pitch
function vbody(g, x, y, z) {
  const ch = Math.cos(g.heading), sh = Math.sin(g.heading), cr = Math.cos(g.roll), sr = Math.sin(g.roll), cp = Math.cos(g.pitch), sp = Math.sin(g.pitch);
  // pitch about x (nose up = +pitch lifts +z), then roll about z, then heading about y
  const y1 = y * cp + z * sp, z1 = -y * sp + z * cp;
  const x2 = x * cr - y1 * sr, y2 = x * sr + y1 * cr;
  _vb[0] = g.px + x2 * ch + z1 * sh; _vb[1] = g.py + y2; _vb[2] = g.pz - x2 * sh + z1 * ch;
  return _vb;
}
function vbeam(k, g, ax, ay, az, bx, by, bz, w, h, cr, cg, cb) {
  const a = vbody(g, ax, ay, az), x0 = a[0], y0 = a[1], z0 = a[2], b = vbody(g, bx, by, bz);
  beam(k, x0, y0, z0, b[0], b[1], b[2], w, h, cr, cg, cb);
}
function vball(k, g, x, y, z, rad, cr, cg, cb, em) { const p = vbody(g, x, y, z); sprite(k, p[0], p[1], p[2], rad, cr, cg, cb, em || 0); }
function vwheel(k, g, z, spin) { const p = vbody(g, 0, -0.85, z); putActor(k, p[0], p[1], p[2], 0, g.heading + Math.PI / 2, 0, 0, 0.31, 0.06, 0.06, 0.07, 0, 0.08, 0); }

// smooth solid in the vehicle's body frame (see putSolid): the cross-section rolls with the vehicle
function vsol(g, ax, ay, az, bx, by, bz, r0, r1, pe, fl, roll, cr, cg, cb, gl, em) {
  const a = vbody(g, ax, ay, az), x0 = a[0], y0 = a[1], z0 = a[2], b = vbody(g, bx, by, bz);
  putSolid(x0, y0, z0, b[0], b[1], b[2], r0, r1, pe, fl, roll + g.roll, cr, cg, cb, gl, em);
}
function vell(g, x, y, z, rx, ry, rz, cr, cg, cb, gl, em) { vsol(g, x, y, z - rz, x, y, z + rz, rx, rx, 2, ry / rx, 0, cr, cg, cb, gl, em); }
// the heading, pitch and roll of a part that has turned by a about the vehicle's own upright axis (a tilted rotor)
function vspin(g, a) {
  const o = { px: 0, py: 0, pz: 0, heading: g.heading, pitch: g.pitch, roll: g.roll }, c = Math.cos(a), s = Math.sin(a);
  const X = [...vbody(o, c, 0, -s)], yy = vbody(o, 0, 1, 0)[1], zy = vbody(o, s, 0, c)[1];
  return [Math.atan2(-X[2], X[0]), Math.atan2(zy, yy), Math.asin(Math.max(-1, Math.min(1, X[1])))];
}
// a helicopter with both rotors turning; its skids are 1.04 m below the origin
function heliModel(g, rotor) {
  mdlDyn('heli', g.px, g.py, g.pz, g.heading, g.pitch, g.roll);
  const a = vspin(g, rotor); let p = vbody(g, 0, 1.84, 0.2); mdlDyn('rotor', p[0], p[1], p[2], a[0], a[1], a[2]);
  p = vbody(g, 0.28, 1.4, -5.75); mdlDyn('trotor', p[0], p[1], p[2], g.heading, g.pitch + rotor * 1.7, g.roll);
}
// a railway engine or coach between two points of the rails, its front at a
function carModel(name, ax, ay, az, bx, by, bz, c) {
  const dx = ax - bx, dz = az - bz;
  mdlDyn(name, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, Math.atan2(dx, dz), Math.atan2(ay - by, Math.hypot(dx, dz)), 0, c);
}
// a wheel standing in the body frame: tyre, rim, spokes, hub (axle along x)
function vwheel3(g, y, z, R, w, rim, rc) {
  vsol(g, -w, y, z, w, y, z, R, R, 3, 1, 0, 0.045, 0.045, 0.05, 0.25);
  vsol(g, -w * 0.93, y, z, w * 0.93, y, z, R * 0.76, R * 0.76, 12, 1, 0, rc[0], rc[1], rc[2], 0.95);
  vsol(g, -w * 0.97, y, z, w * 0.97, y, z, R * 0.64, R * 0.64, 12, 1, 0, 0.16, 0.16, 0.17, 0.3);
  vsol(g, -w * 1.5, y, z, w * 1.5, y, z, R * 0.17, R * 0.17, 6, 1, 0, rim, rim, rim * 1.02, 0.9);
}
const _w0 = new Float64Array(3), _w1 = new Float64Array(3);
const CHROME = [0.78, 0.79, 0.82], BIKE_PAINT = [0.96, 0.36, 0.04];
// an engine or coach model centred at x, lined up with the rails half its length (h) each way
function trainModel(name, x, h) {
  const x0 = x - h, x1 = x + h, dx = x1 - x0, dz = railZ(x1) - railZ(x0), dy = railY(x1) - railY(x0);
  mdlDyn(name, x, (railY(x0) + railY(x1)) / 2, (railZ(x0) + railZ(x1)) / 2, Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz)), 0);
}
function trainWheels(x0, x1, n, R) {
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * (n > 1 ? i / (n - 1) : 0.5), y = railY(x) + 0.03 + R, z = railZ(x);
    for (let s = -1; s <= 1; s += 2) {
      putSolid(x, y, z + s * 0.6, x, y, z + s * 0.78, R, R, 6, 1, 0, 0.62, 0.1, 0.07, 0.6, 0);
      putSolid(x, y, z + s * 0.62, x, y, z + s * 0.84, R * 0.22, R * 0.22, 6, 1, 0, 0.75, 0.72, 0.6, 0.9, 0);
    }
  }
}
function writeVehicle(g, k, time) {
  if (g.state !== 'vehicle') return k;
  if (g.veh >= VEH.BOAT) return writeMode(g, k, time);
  if (g.crewJeep && g.veh === VEH.BIKE) { drawJeep(g, false); return k; }   // driving the crew's retrieve jeep (crew.js)
  const P = BIKE_PAINT, C = CHROME, nightL = 1 + env.night * 3;
  if (g.veh === VEH.BIKE) {
    // trail bike: knobbly tyres, gold forks, high fender, slim tank and shrouds, long flat seat, upswept silencer
    vwheel3(g, -0.85, 0.62, 0.35, 0.075, 0.8, C); vwheel3(g, -0.85, -0.62, 0.35, 0.08, 0.8, C);
    for (let s = -1; s <= 1; s += 2) {
      vsol(g, s * 0.1, -0.85, 0.62, s * 0.1, -0.45, 0.53, 0.03, 0.03, 12, 1, 0, C[0], C[1], C[2], 1);          // fork legs
      vsol(g, s * 0.1, -0.48, 0.535, s * 0.1, 0.0, 0.43, 0.046, 0.042, 12, 1, 0, 0.88, 0.62, 0.14, 0.9);       // gold stanchions
      vsol(g, s * 0.09, -0.66, -0.12, s * 0.09, -0.85, -0.62, 0.032, 0.028, 8, 1.5, 0, 0.62, 0.63, 0.66, 0.8); // swingarm
      vsol(g, s * 0.11, -0.3, 0.38, s * 0.16, -0.5, 0.08, 0.12, 0.08, 4, 0.22, Math.PI / 2, 0.94, 0.94, 0.92, 0.7); // radiator shrouds
      vsol(g, s * 0.11, -0.3, -0.5, s * 0.12, -0.26, -0.86, 0.085, 0.06, 4, 0.22, Math.PI / 2, 0.94, 0.94, 0.92, 0.7); // side plates
      vsol(g, s * 0.09, -0.7, 0.02, s * 0.23, -0.7, 0.02, 0.022, 0.022, 6, 1, 0, 0.3, 0.3, 0.32, 0.6);         // foot pegs
      vsol(g, s * 0.27, 0.05, 0.42, s * 0.38, 0.05, 0.42, 0.028, 0.028, 8, 1, 0, 0.05, 0.05, 0.05, 0.2);      // grips
      vsol(g, s * 0.3, 0.07, 0.47, s * 0.34, 0.06, 0.56, 0.02, 0.03, 4, 0.4, 0, 0.1, 0.1, 0.1, 0.4);          // hand guards
    }
    vsol(g, -0.13, -0.02, 0.44, 0.13, -0.02, 0.44, 0.045, 0.045, 8, 0.6, 0, 0.2, 0.2, 0.22, 0.6);           // triple clamp
    vsol(g, -0.36, 0.05, 0.42, 0.36, 0.05, 0.42, 0.016, 0.016, 12, 1, 0, C[0], C[1], C[2], 1);              // handlebar
    vsol(g, 0, -0.4, 0.4, 0, -0.47, 1.02, 0.125, 0.09, 4, 0.22, 0, P[0], P[1], P[2], 0.8);                  // front fender
    vell(g, 0, -0.17, 0.57, 0.13, 0.16, 0.055, 0.93, 0.93, 0.9, 0.7);                                       // number-plate cowl
    vell(g, 0, -0.15, 0.62, 0.06, 0.05, 0.025, 1, 0.95, 0.78, 1, 1.2 * nightL);                             // headlight
    vsol(g, 0, -0.2, 0.37, 0, -0.29, -0.06, 0.15, 0.17, 2.6, 0.8, 0, P[0], P[1], P[2], 0.95);               // tank
    vsol(g, 0, -0.24, 0.04, 0, -0.19, -0.8, 0.115, 0.1, 6, 0.5, 0, 0.07, 0.07, 0.08, 0.25);                 // seat
    vsol(g, 0, -0.22, -0.68, 0, -0.1, -1.1, 0.1, 0.05, 4, 0.25, 0, P[0], P[1], P[2], 0.85);                 // rear fender
    vsol(g, 0, -0.12, 0.4, 0, -0.6, 0.17, 0.03, 0.03, 10, 1, 0, 0.18, 0.18, 0.2, 0.7);                      // frame
    vsol(g, 0, -0.6, 0.17, 0, -0.74, -0.12, 0.03, 0.03, 10, 1, 0, 0.18, 0.18, 0.2, 0.7);
    vsol(g, 0, -0.2, 0.36, 0, -0.33, -0.25, 0.035, 0.03, 10, 1, 0, 0.18, 0.18, 0.2, 0.7);
    vell(g, 0, -0.62, -0.02, 0.12, 0.15, 0.17, 0.3, 0.31, 0.33, 0.6);                                       // crankcase
    vell(g, 0.11, -0.64, 0.0, 0.03, 0.09, 0.09, 0.55, 0.56, 0.6, 0.9);                                      // clutch cover
    vsol(g, 0, -0.55, 0.1, 0, -0.3, 0.2, 0.085, 0.08, 12, 1, 0, 0.42, 0.43, 0.45, 0.5);                     // cylinder
    for (let f = 0; f < 4; f++) { const t = 0.15 + f * 0.22, y = -0.55 + 0.25 * t, z = 0.1 + 0.1 * t;     // cooling fins
      vsol(g, 0, y - 0.008, z - 0.003, 0, y + 0.008, z + 0.003, 0.12, 0.12, 4, 1, 0, 0.5, 0.5, 0.52, 0.6); }
    vsol(g, 0.05, -0.36, 0.25, 0.13, -0.66, 0.24, 0.032, 0.032, 10, 1, 0, 0.55, 0.45, 0.35, 0.8);          // header pipe
    vsol(g, 0.13, -0.66, 0.24, 0.17, -0.5, -0.22, 0.032, 0.032, 10, 1, 0, 0.55, 0.45, 0.35, 0.8);
    vsol(g, 0.17, -0.44, -0.22, 0.19, -0.24, -0.88, 0.062, 0.055, 10, 1, 0, C[0], C[1], C[2], 0.95);       // silencer
    vsol(g, 0, -0.3, -0.22, 0, -0.63, -0.35, 0.045, 0.04, 10, 1, 0, 0.92, 0.16, 0.08, 0.6);                // rear shock spring
    vell(g, 0, -0.1, -1.08, 0.05, 0.025, 0.02, 1, 0.08, 0.05, 1, 1.2 * nightL);                            // tail light
    vsol(g, 0, -0.18, -1.05, 0, -0.32, -1.12, 0.1, 0.1, 6, 0.1, 0, 0.98, 0.85, 0.15, 0.4);                 // yellow number plate
    for (let s = -1; s <= 1; s += 2) {
      vsol(g, s * 0.3, 0.07, 0.42, s * 0.33, 0.26, 0.4, 0.008, 0.008, 12, 1, 0, 0.1, 0.1, 0.1, 0.5);       // mirror stalks
      vell(g, s * 0.34, 0.28, 0.4, 0.06, 0.035, 0.012, 0.15, 0.15, 0.17, 1);                                // mirrors
    }
    vsol(g, -0.13, -0.85, 0.62, -0.115, -0.85, 0.62, 0.22, 0.22, 12, 1, 0, 0.62, 0.63, 0.66, 1);           // front brake disc
    vsol(g, -0.1, -0.66, -0.02, -0.1, -0.85, -0.62, 0.02, 0.02, 12, 3, 0, 0.12, 0.12, 0.13, 0.6);          // chain
  } else if (g.veh === VEH.SKI) {
    for (let s = -1; s <= 1; s += 2) {
      vsol(g, s * 0.13, -1.17, -0.85, s * 0.13, -1.17, 0.92, 0.05, 0.046, 10, 0.18, 0, 0.1, 0.35, 0.95, 0.9);       // ski
      vsol(g, s * 0.13, -1.17, 0.88, s * 0.13, -1.06, 1.12, 0.046, 0.03, 4, 0.2, 0, 0.1, 0.35, 0.95, 0.9);         // tip
      vsol(g, s * 0.13, -1.16, -0.1, s * 0.13, -1.13, 0.18, 0.045, 0.04, 6, 0.6, 0, 0.12, 0.12, 0.13, 0.6);       // binding
      vsol(g, s * 0.13, -1.162, -0.8, s * 0.13, -1.162, 0.85, 0.018, 0.018, 12, 0.3, 0, 1, 0.55, 0.1, 0.7);       // saffron stripe
      vsol(g, s * 0.13, -1.16, -0.2, s * 0.13, -1.1, -0.1, 0.05, 0.05, 6, 0.6, 0, 0.9, 0.9, 0.92, 0.6);           // heel piece
      const ax = s * 0.42, ay = -0.25, az = 0.32, bx = s * 0.48, by = -1.15, bz = -0.2;
      vsol(g, ax, ay, az, bx, by, bz, 0.011, 0.009, 12, 1, 0, C[0], C[1], C[2], 1);                              // pole
      vsol(g, ax, ay, az, ax + (bx - ax) * 0.14, ay + (by - ay) * 0.14, az + (bz - az) * 0.14, 0.022, 0.02, 6, 1, 0, 0.05, 0.05, 0.05, 0.3);
      const t0 = 0.9, t1 = 0.92;
      vsol(g, ax + (bx - ax) * t0, ay + (by - ay) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, ay + (by - ay) * t1, az + (bz - az) * t1, 0.05, 0.05, 6, 1, 0, 0.1, 0.1, 0.1, 0.3);  // basket
    }
  } else if (g.veh === VEH.RAFT) {
    // inflatable: fat rounded tubes swept up at bow and stern, two thwarts, a dark floor, a grab line and paddles
    const Y = 0.95, YG = 0.72, YB = 0.12;
    for (let s = -1; s <= 1; s += 2) {
      vsol(g, s * 1.0, -0.75, -1.5, s * 1.0, -0.75, 1.5, 0.29, 0.29, 8, 1, 0, Y, YG, YB, 0.5);
      vsol(g, s * 1.0, -0.75, 1.3, s * 0.85, -0.55, 2.25, 0.29, 0.26, 4, 1, 0, Y, YG, YB, 0.5);
      vsol(g, s * 1.0, -0.75, -1.3, s * 0.85, -0.6, -2.2, 0.29, 0.26, 4, 1, 0, Y, YG, YB, 0.5);
      vsol(g, s * 1.25, -0.6, -1.5, s * 1.25, -0.6, 1.5, 0.012, 0.012, 12, 1, 0, 0.1, 0.1, 0.12, 0.2);          // grab line
      vsol(g, s * 0.98, -0.47, -1.2, s * 0.98, -0.47, 1.2, 0.05, 0.05, 10, 0.3, 0, 0.12, 0.18, 0.5, 0.4);       // tube stripe
    }
    vsol(g, -0.85, -0.55, 2.2, 0.85, -0.55, 2.2, 0.26, 0.26, 4, 1, 0, Y, YG, YB, 0.5);                           // bow tube
    vsol(g, -0.85, -0.6, -2.15, 0.85, -0.6, -2.15, 0.26, 0.26, 4, 1, 0, Y, YG, YB, 0.5);                         // stern tube
    for (let t = -1; t <= 1; t += 2) vsol(g, -0.9, -0.78, t * 0.65, 0.9, -0.78, t * 0.65, 0.17, 0.17, 6, 1, 0, Y * 0.9, YG * 0.9, YB, 0.5);  // thwarts
    vsol(g, 0, -0.98, -2.0, 0, -0.98, 2.0, 0.9, 0.9, 8, 0.08, 0, 0.14, 0.16, 0.22, 0.3);                        // floor
    const pa = Math.sin(time * 4) * 0.6;
    for (let s = -1; s <= 1; s += 2) {
      const ax = s * 0.45, ay = 0.0, az = 0.35, bx = s * 1.35, by = -1.05, bz = 0.35 - pa * s;
      const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz);
      vsol(g, ax, ay, az, bx, by, bz, 0.018, 0.018, 12, 1, 0, 0.08, 0.08, 0.09, 0.5);                         // shaft
      vsol(g, ax - dx / L * 0.06 - 0.06, ay, az, ax - dx / L * 0.06 + 0.06, ay, az, 0.025, 0.025, 6, 1, 0, 0.08, 0.08, 0.09, 0.4);  // T-grip
      vsol(g, bx - dx / L * 0.05, by - dy / L * 0.05, bz - dz / L * 0.05, bx + dx / L * 0.42, by + dy / L * 0.42, bz + dz / L * 0.42, 0.1, 0.09, 4, 0.15, s * 0.4, 0.1, 0.3, 0.85, 0.7);  // blade
    }
    // the water: a flowing ribbon of turquoise over the stony bed, upstream and down of the raft
    for (let z = Math.floor(g.pz / 10) * 10 - 160; z < g.pz + 120; z += 10) {
      const xa = raftRiverX(z), xb = raftRiverX(z + 10), ya = waterY(xa, z), yb = waterY(xb, z + 10);
      const rough = Math.min(1, Math.max(0, riverDrop(z)) * 40), w = 0.12 + 0.1 * Math.sin(z * 0.3 + time * 3) * rough;
      const nd = 1 - env.night * 0.62;   // the river darkens with the sky at night
      putActor(k++, xa, ya - 0.3, z, 4, xb, yb - 0.3, z + 10, RAFT_HALF * 2 + 6, (0.1 + w) * nd, (0.42 + w) * nd, (0.5 + w) * nd, 0.3 * nd, 0.6, 0);  // slight glow: water catches the sky
    }
    const i0 = Math.floor(g.pz / 40);
    for (let i = i0 - 4; i <= i0 + 1; i++) {
      if (!rockAt(i, _rock)) continue;
      const z = i * 40 + 20, x = raftRiverX(z) + _rock[0], y = waterY(raftRiverX(z), z) + 0.2, R = _rock[1];
      putSolid(x, y - R * 0.2, z - R, x + R * 0.1, y - R * 0.3, z + R, R, R * 0.85, 2.4, 0.72, i * 1.3, 0.42, 0.4, 0.37, 0.25, 0);  // boulder: wet grey stone
      puff(x + 0.8, y + 0.15, z + R + 0.6, 0.8, 0.95, 0.97, 1.0, 0.75, i);         // foam
      puff(x - 0.9, y + 0.1, z + R + 1.1, 0.7, 0.95, 0.97, 1.0, 0.75, i + 5);
    }
  } else if (g.veh === VEH.TRAIN) {
    // a little blue steam engine and two coaches, each piece placed on the rail at its own point so they follow the curves
    const tx = g.tx;
    trainModel('loco', tx, 2.2);
    trainWheels(tx - 1.9, tx + 1.6, 4, 0.42);
    for (let c = 0; c < 2; c++) {
      const a = tx - 3.4 - c * 6.4, b = a - 5.8;
      trainModel('coach', (a + b) / 2, 2.4);
      trainWheels(b + 0.7, b + 1.5, 2, 0.3); trainWheels(a - 1.5, a - 0.7, 2, 0.3);
    }
  } else if (g.veh === VEH.SKATE) {
    // steel blades on black holders under the boots, and the frozen lake: pale ice plates with cracks of blue
    for (let s = -1; s <= 1; s += 2) {
      vsol(g, s * 0.12, -1.2, -0.2, s * 0.12, -1.2, 0.26, 0.035, 0.03, 6, 0.12, Math.PI / 2, C[0], C[1], C[2], 1);
      vsol(g, s * 0.12, -1.15, -0.16, s * 0.12, -1.15, 0.2, 0.03, 0.03, 6, 0.6, 0, 0.06, 0.06, 0.07, 0.4);
    }
    const T = 22, cx = Math.floor(g.px / T) * T, cz = Math.floor(g.pz / T) * T;
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
      const x = cx + i * T + T / 2, z = cz + j * T + T / 2;
      if (iceAt(x, z) < 0) continue;
      const y = drawnHeight(x, z) + 0.05, n = vhash(i * 31 + j * 7 + cx * 0.13 + cz * 0.07) * 0.06;
      putActor(k++, x - T / 2 - 0.2, y, z, 4, x + T / 2 + 0.2, y, z, T + 0.4, 0.80 + n, 0.90 + n, 0.98, 0.6, 0.06, 0);
    }
  } else if (g.veh === VEH.YAK) {
    // a camel with its saddle cloth in the desert, a shaggy yak with a blanket and a bell in the mountains (bodies.js)
    const cam = desertAt(g.px, g.pz), gait = Math.min(1, Math.abs(g.vspd) / 2) * (cam ? 0.36 : 0.45);
    beast(cam ? 'camel' : 'yak', g.px, g.py - rideH(g.px, g.pz), g.pz, g.heading, g.walkPhase, gait, 0, cam ? [0.78, 0.61, 0.4] : [0.3, 0.21, 0.15], 1, time, g.pitch);
    if (!cam) {
      vsol(g, 0, -0.1, -0.28, 0, -0.08, 0.3, 0.46, 0.46, 6, 0.3, 0, 0.75, 0.15, 0.12, 0.3); vsol(g, 0, -0.1, 0.24, 0, -0.1, 0.3, 0.465, 0.465, 6, 0.305, 0, 0.1, 0.35, 0.7, 0.3);   // the saddle blanket and its blue border
      for (let s = -1; s <= 1; s += 2) vsol(g, s * 0.5, -0.45, -0.25, s * 0.5, -0.45, 0.2, 0.2, 0.2, 5, 0.5, Math.PI / 2, 0.55, 0.38, 0.2, 0.2);   // saddle bags
    }
  } else if (g.veh === VEH.HELI) {
    // light helicopter: the body and rotors are models, its lights are drawn here
    heliModel(g, g.rotor);
    vell(g, 0, -0.3, 1.95, 0.06, 0.05, 0.05, 1, 0.95, 0.8, 1, 1.5 * nightL);                                   // landing light
    vball(k++, g, -0.95, 0.95, -4.6, 0.06, 1, 0.1, 0.08, 1.5 * nightL); vball(k++, g, 0.95, 0.95, -4.6, 0.06, 0.1, 1, 0.2, 1.5 * nightL);   // nav lights
    if ((time * 1.2) % 1 < 0.12) vball(k++, g, 0, 1.38, -0.6, 0.08, 1, 0.12, 0.08, 3 * nightL);           // beacon
  }
  return k;
}
// the railway near the camera: two rails and sleepers, drawn whenever you are close to the line
function writeTrack(g, k) {
  if (g.px > 20000 || g.pz > 9000 || Math.abs(g.pz - railZ(Math.max(RAIL_X0, Math.min(RAIL_X1, g.px)))) > 900) return k;
  const x0 = Math.max(RAIL_X0, Math.floor((g.px - 420) / 12) * 12), x1 = Math.min(RAIL_X1, g.px + 420);
  for (let x = x0; x < x1; x += 12) {
    const za = railZ(x), zb = railZ(x + 12), ya = railY(x), yb = railY(x + 12);
    const tx = 12, tz = zb - za, L = Math.hypot(tx, tz), nx = -tz / L * 0.5, nz = tx / L * 0.5;
    // ballast bed, two dark steel rails, a sleeper every segment
    beam(k++, x, ya - 1.6, za, x + 12, yb - 1.6, zb, 2.4, 2.4, 0.36, 0.34, 0.32);
    beam(k++, x + nx, ya - 0.3, za + nz, x + 12 + nx, yb - 0.3, zb + nz, 0.08, 0.12, 0.22, 0.22, 0.24);
    beam(k++, x - nx, ya - 0.3, za - nz, x + 12 - nx, yb - 0.3, zb - nz, 0.08, 0.12, 0.22, 0.22, 0.24);
    beam(k++, x - nx * 1.8, ya - 0.4, za - nz * 1.8, x + nx * 1.8, ya - 0.4, za + nz * 1.8, 0.3, 0.1, 0.30, 0.20, 0.12);
  }
  // the station itself is a model (game.js)
  return k;
}
// wheels are tori, so they go in the ring section of the actor list
function writeVehicleTori(g, k) { return k; }   // wheels are smooth solids now (vwheel3)

// line placement needs Bir (regions.js) — vehicles.js loads before it, so finish on first use
function railInit() {
  if (RAIL_Z) return;
  const bir = PLACES.find(p => p.name === 'Bir');
  RAIL_Z = bir.z + 700; STATION.x = bir.x - 700; STATION.z = railZ(STATION.x) - 4;
  for (let i = 0; i < railTab.length; i++) { const x = RAIL_X0 - 200 + i * RAIL_STEP, z = railZ(x); railTab[i] = Math.max(drawnHeight(x, z) + 0.25, drawnHeight(x, z - 1.5) + 0.1, drawnHeight(x, z + 1.5) + 0.1); }
  for (let pass = 0; pass < 3; pass++) for (let i = 1; i < railTab.length - 1; i++) railTab[i] = Math.max(railTab[i], (railTab[i - 1] + railTab[i + 1]) * 0.5);
}
railInit();
