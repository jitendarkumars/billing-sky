// ---- wing trouble: collapses, stalls, spiral dives and the reserve parachute (endless flight only) ----
// Rough air (a storm's gust front, windy weather, the sharp edge of a strong thermal) can fold part of the wing.
// What to do follows real paragliding practice:
//  · asymmetric collapse: one side folds and the wing turns toward it. Lean AWAY from the fold (A/D) to stop the turn,
//    then pump S (tap, tap) to blow the cells open. Left alone a good wing usually reopens in a few seconds, but a
//    collapse that keeps turning winds up into a spiral dive.
//  · frontal collapse: the leading edge tucks under and the wing drops back. A short stab of S speeds the reopening.
//  · holding the brakes down too long stalls the wing: let go of S and it flies again.
//  · Z throws the reserve. It takes about 2 s to open (EN 12491 allows up to 5 s) and comes down at about 5 m/s
//    (the EN limit is 5.5), so throw it high: below ~60 m it may not open in time. Land, roll, and the crew brings a
//    spare wing and repacks the reserve.
// DOM-free (runs in node for the tests). gliderStep() calls troubleStep() when the pilot has a g.wt object.

const WT_MIN_AGL = 40;          // no new collapses closer to the ground than this: the game stays fair near the hill
const WT_COOL = 15;             // seconds of quiet air after a recovery
const RES_OPEN = 2.0;           // s for the reserve to open
const RES_SINK = 4.8, RES_SINK_STEER = 3.7;   // m/s under a round reserve / a steerable one
const WT_STALL_HOLD = 1.6;      // s of S held through a collapse before the wing stalls

function troubleNew(rng) {
  return { on: true, rng: rng || Math.random, turb: 0, cool: 20, col: null, res: null, packed: true, torn: false, down: false,
    sHeld: 0, sPrev: false, pumpT: 0, stall: 0, stallT: 0, msg: '', lvl: 0, ev: '', gearA: false, steerRes: false };
}
function troubleClear(g) {   // a fresh wing: respawn, travel, a new run
  const w = g.wt; if (!w) return;
  w.col = null; w.res = null; w.stall = 0; w.stallT = 0; w.down = false; w.torn = false; w.packed = true; w.msg = ''; w.lvl = 0; w.cool = 20; w.sHeld = 0; w.ev = '';
}
// the real wing's class (wingclass.js) changes how easily it folds, reopens and spirals; the arcade wing is a plain B
const WT_PLAIN = { fold: 1, self: 1, spiral: 1 };
const wtClass = g => (!g.arcade && g.wc) || WT_PLAIN;
const wtBusy = g => !!(g.wt && (g.wt.col || g.wt.res || g.wt.stall));

// how rough the air is here (0 calm .. ~3 a storm's gust front): the weather's gusts, a storm cell's, and the shear at a
// strong thermal's edge (the lift changing fast across the wing is what folds it)
function troubleTurb(g) {
  let t = 0;
  if (typeof env !== 'undefined') t = Math.max(t, env.gust || 0);
  if (typeof storm !== 'undefined') t = Math.max(t, storm.gust || 0);
  const d = 25, lx = thermalLift(g.px + d, g.py, g.pz) - thermalLift(g.px - d, g.py, g.pz), lz = thermalLift(g.px, g.py, g.pz + d) - thermalLift(g.px, g.py, g.pz - d);
  const shear = Math.hypot(lx, lz) * (g.arcade ? 1.8 : 1);   // m/s across 50 m
  return t + Math.max(0, shear - 1.2) * 0.45 + (g.ridgeRotor || 0);   // and the rotor behind a ridge (physics.js ridgeAir)
}
// chance per second of a collapse
function troubleRate(g, turb) {
  if (turb <= 0.8) return 0;
  const speed = 1 + 1.0 * (g.barPos || 0) + 1.5 * (g.dive || 0);   // the speed bar and diving unload the wing: collapses come easier
  return 0.014 * Math.pow(turb - 0.8, 1.5) * speed * (g.wt.gearA ? 0.6 : 1) * wtClass(g).fold;
}
function troubleCollapse(g, type, side, amt) {
  const w = g.wt, R = w.rng;
  if (!type) {
    const pf = Math.min(0.7, 0.22 + 0.3 * (g.barPos || 0) + 0.3 * (g.dive || 0));
    type = R() < pf ? 'front' : 'asym';
  }
  side = side || (R() < 0.5 ? 1 : -1);   // +1 the left side (the way A leans), -1 the right
  const cravat = type === 'asym' && w.turb > 1.8 && R() < 0.15;   // a tip caught in the lines: it will not pump out easily
  if (amt === undefined) amt = type === 'front' ? 1 : Math.min(0.78, 0.35 + R() * 0.3 + Math.max(0, w.turb - 1) * 0.1);
  w.col = { type, side, amt, t: 0, cravat, spiral: false, spiralT: 0, outT: 0, maxAmt: amt };
  w.ev = 'collapse';
  if (typeof logbook !== 'undefined') { const s = logbook.trouble || (logbook.trouble = {}); s.collapses = (s.collapses || 0) + 1; }
  return w.col;
}
// the reserve: Z. Returns the line for the HUD
function reserveThrow(g) {
  const w = g.wt;
  if (!w || g.state !== 'flying') return '';
  if (w.res) return '';
  if (!w.packed) return '🪂 No reserve: it is still in the bag from last time. The crew repacks it.';
  // the reserve leaves at most at a paraglider's own top speed through the air (~80 km/h): the arcade cruise
  // is a game speed, and a canopy opening at 500 km/h would shoot off across the valley
  const hx = (g.vx || 0) - WIND.x, hz = (g.vz || 0) - WIND.z, hs = Math.hypot(hx, hz), cap = hs > 22 ? 22 / hs : 1;
  w.res = { t: 0, open: 0, vx: WIND.x + hx * cap, vz: WIND.z + hz * cap };
  g.cruiseV = 0;
  w.packed = false; w.col = null; w.stall = 0; w.ev = 'reserve';
  if (typeof logbook !== 'undefined') { const s = logbook.trouble || (logbook.trouble = {}); s.reserves = (s.reserves || 0) + 1; }
  return '🪂 Reserve thrown!';
}

// one step while flying. Returns g.wt with the effects for gliderStep: roll (rad), yaw (rad/s), vMul, sink (m/s),
// noFloor (the auto-flare does not save a stall or spiral), pitchKick
function troubleStep(g, dt, inp) {
  const w = g.wt;
  w.roll = 0; w.yaw = 0; w.vMul = 1; w.sink = 0; w.noFloor = false; w.pitchKick = 0;
  w.turb = troubleTurb(g);
  if (w.res) return w;
  const s = !!inp.s, rise = s && !w.sPrev; w.sPrev = s;
  w.sHeld = s ? w.sHeld + dt : 0; w.pumpT += dt;
  const lean = (inp.a || inp.d) ? (inp.a ? 1 : 0) - (inp.d ? 1 : 0) : (inp.steer || 0);
  const agl = g.py - terrainHeight(g.px, g.pz);
  // a stall: the wing drops back and the pilot falls under it until the brakes come up
  if (w.stall) {
    w.stallT += dt;
    w.vMul = 0.2; w.sink = 8.5; w.noFloor = true; w.roll = Math.sin(w.stallT * 3.1) * 0.25;
    if (!s && w.stallT > 0.4) {   // hands up: the wing surges forward and flies
      w.stall = 0; w.pitchKick = -0.9; w.cool = WT_COOL; w.ev = 'stallOut'; w.col = null;
    } else { w.msg = '⚠ STALL — let go of S! The wing flies again when the brakes come up'; w.lvl = 3; }
    return w;
  }
  if (!w.col) {
    w.msg = ''; w.lvl = 0;
    w.cool -= dt;
    if (w.cool <= 0 && agl > WT_MIN_AGL && !easyOn(g) && (g.cruiseV || 0) < 5 && (g.boost || 0) <= 0 && w.rng() < troubleRate(g, w.turb) * dt) troubleCollapse(g);
    if (!w.col) return w;
  }
  const c = w.col; c.t += dt;
  if (w.sHeld > WT_STALL_HOLD) { w.stall = 1; w.stallT = 0; w.col = null; w.ev = 'stall'; return w; }   // too much brake for too long
  if (c.type === 'asym') {
    const counter = Math.max(0, Math.min(1, -lean * c.side)), wrong = Math.max(0, Math.min(1, lean * c.side));
    // the open side flies on, the folded side drags: the wing turns toward the fold
    if (!c.spiral) {
      w.yaw = c.side * c.amt * 1.5 * (1 - 0.8 * counter) * (1 + 0.5 * wrong);
      w.roll = c.side * c.amt * 40 * DEG * (1 - 0.6 * counter);
      w.sink = c.amt * 3;
      w.vMul = 1 - 0.2 * c.amt;
      c.spiralT = counter < 0.3 && c.amt > 0.35 ? c.spiralT + dt : Math.max(0, c.spiralT - dt * 2);
      if (c.spiralT > 2.6 * wtClass(g).spiral) { c.spiral = true; c.outT = 0; w.ev = 'spiral'; }
    } else {   // spiral dive: steep bank, fast sink, high g. Lean out hard and pump to stop it
      w.yaw = c.side * 2.2 * (1 - 0.35 * counter); w.roll = c.side * 62 * DEG * (1 - 0.3 * counter);
      w.sink = 1.5 * (1 - 0.3 * counter); w.vMul = 1.05; w.noFloor = true;   // with the bank load: about 20 m/s down
      c.outT = counter > 0.5 && c.amt < 0.35 ? c.outT + dt : 0;
      if (c.outT > 1.4) { c.spiral = false; c.spiralT = 0; w.pitchKick = 0.5; w.ev = 'spiralOut'; }
    }
    // reopening: a good wing blows itself out; leaning away helps; each pump of the brake on S pushes air back in
    const self = c.cravat ? 0 : 0.09 * wtClass(g).self;
    c.amt -= (self + counter * 0.12) * dt;
    if (rise && w.pumpT > 0.3) { c.amt -= c.cravat ? 0.08 : 0.24; w.pumpT = 0; }
    w.msg = c.spiral ? '⚠ SPIRAL DIVE — lean ' + (c.side > 0 ? 'right (D)' : 'left (A)') + ' hard, pump S, or Z for the reserve'
      : '⚠ ' + (c.side > 0 ? 'LEFT' : 'RIGHT') + ' SIDE COLLAPSED' + (c.cravat ? ' · CRAVAT' : '') + ' — lean ' + (c.side > 0 ? 'right (D)' : 'left (A)') + ' · pump S' + (c.cravat ? ' · Z reserve if it won\'t clear' : '');
    w.lvl = c.spiral || c.cravat ? 3 : 2;
  } else {   // frontal: the whole leading edge tucks under; the wing drops behind, then surges as it reopens
    w.vMul = 1 - 0.55 * Math.min(1, c.amt); w.sink = 4 * c.amt; w.roll = Math.sin(c.t * 5) * 0.08 * c.amt;
    if (c.t > 0.6) c.amt -= 0.5 * dt;
    if (rise && w.pumpT > 0.3) { c.amt -= 0.35; w.pumpT = 0; }
    w.msg = '⚠ FRONTAL COLLAPSE — a quick stab of S, then hands up'; w.lvl = 2;
  }
  if (c.amt <= 0.02) {   // open again
    if (c.type === 'front') w.pitchKick = -0.7;
    w.ev = c.spiral ? 'spiralOut' : 'recovered'; w.col = null; w.cool = WT_COOL; w.msg = ''; w.lvl = 0;
    if (typeof logbook !== 'undefined') { const s = logbook.trouble || (logbook.trouble = {}); s.recovered = (s.recovered || 0) + 1; }
  }
  return w;
}

// under the reserve: it opens over ~2 s, then you hang under it at about 5 m/s, drifting with the wind
function reserveStep(g, dt, inp) {
  const w = g.wt, R = w.res;
  R.t += dt;
  R.open = Math.min(1, Math.max(0, (R.t - 0.5) / (RES_OPEN - 0.5)));
  const o = R.open, want = -(w.steerRes ? RES_SINK_STEER : RES_SINK);
  // before it opens you keep falling (the collapsed wing gives little drag); once open it pulls you up to its sink rate
  g.vy = o > 0 ? g.vy + (want - g.vy) * Math.min(1, dt * 3 * o) : Math.max(-30, g.vy - 6 * dt);
  const k = Math.exp(-dt * 1.4 * o);
  R.vx = WIND.x + (R.vx - WIND.x) * k; R.vz = WIND.z + (R.vz - WIND.z) * k;
  if (w.steerRes && o > 0.9) {   // a steerable reserve: A/D turn it, it drifts forward at ~2.5 m/s
    g.heading -= ((inp.a ? 1 : 0) - (inp.d ? 1 : 0) || inp.steer || 0) * 0.5 * dt;
    R.vx = WIND.x + Math.sin(g.heading) * 2.5; R.vz = WIND.z + Math.cos(g.heading) * 2.5;
  } else g.heading += 0.15 * o * dt;
  g.vx = R.vx; g.vz = R.vz;
  g.airspeed += (0 - g.airspeed) * Math.min(1, dt * 2);
  g.roll = 0.22 * Math.sin(R.t * 1.9) * Math.exp(-R.t * 0.25); g.rollRate = 0;
  g.pitch += (0 - g.pitch) * Math.min(1, dt * 3); g.pitchRate = 0;
  const x0 = g.px, y0 = g.py, z0 = g.pz;
  g.px += g.vx * dt; g.py += g.vy * dt; g.pz += g.vz * dt;
  const H = solidFly(g, x0, y0, z0, 0.8, 1.2, 0.8); if (H.wall) { const v = Math.min(0, R.vx * H.nx + R.vz * H.nz); R.vx -= v * H.nx; R.vz -= v * H.nz; }   // it slides down walls
  w.msg = o < 1 ? '🪂 Reserve opening…' : '🪂 Under the reserve · ' + Math.abs(g.vy).toFixed(1) + ' m/s down · feet together, knees bent, roll on landing';
  w.lvl = 1;
  const gy = Math.max(drawnHeight(g.px, g.pz), H.floor ? H.y : -1e9);
  if (g.py <= gy + 1.2) {
    g.py = gy + 1.2; g.landVS = Math.abs(g.vy);
    if (o > 0.9 && g.landVS < 6.5) { g.state = 'landed'; w.down = true; w.torn = true; g.message = 'Down under the reserve'; }
    else { g.state = 'crashed'; g.message = 'The reserve had no time to open'; }
    w.res = null; w.msg = ''; w.lvl = 0;
  }
}

// once per frame in endless flight: points and a line for the HUD for what just happened ('' if nothing)
function troubleEvent(g, r) {
  const w = g.wt; if (!w || !w.ev) return '';
  const e = w.ev; w.ev = '';
  if (e === 'recovered') { award(r, 400, 'Collapse recovered'); r.evScore = 0; return '✅ Wing open again · nicely flown  +400'; }
  if (e === 'spiralOut') { award(r, 800, 'Out of the spiral'); r.evScore = 0; return '✅ Out of the spiral · that was close  +800'; }
  if (e === 'stallOut') { award(r, 200, 'Stall recovered'); r.evScore = 0; return '✅ Flying again · gentle on the brakes  +200'; }
  if (e === 'spiral') return '⚠ Spiral dive!';
  if (e === 'stall') return '⚠ Stalled!';
  if (e === 'collapse') return '';
  if (e === 'reserve') return '🪂 Reserve thrown!';
  return '';
}

// the reserve canopy over the pilot (a white dome with a red crown) and its lines
function writeTrouble(g, k) {
  const w = g.wt; if (!w || !w.res) return k;
  const o = w.res.open, top = g.py + 1.5 + 7 * Math.max(0.15, o), rr = 0.6 + 3.4 * o;
  solidBall(g.px, top, g.pz, rr, 0.35 + 1.2 * o, rr, 0.96, 0.95, 0.92, 0.3, 0);
  if (o > 0.4) solidBall(g.px, top + 0.55 * o, g.pz, rr * 0.55, 0.9 * o, rr * 0.55, 0.85, 0.12, 0.1, 0.3, 0);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    beam(k++, g.px, g.py + 1.2, g.pz, g.px + Math.cos(a) * rr * 0.95, top - 0.2, g.pz + Math.sin(a) * rr * 0.95, 0.03, 0.03, 0.9, 0.9, 0.9);
  }
  return k;
}
