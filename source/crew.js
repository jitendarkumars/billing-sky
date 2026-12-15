// ---- the ground crew: a retrieve jeep that chases your flight and picks you up where you land ----
// While you fly, the crew drives the terrain toward where you will come down; once you land it comes to you
// (F beside it to take the wheel). Tab swaps who you play: take over the jeep while your pilot flies on under a
// simple AI (circles in lift, keeps clear of hills and storms, lands when low), Tab again to fly yourself.
// The crew radios what they see, storms included. DOM-free apart from crewSay(); runs in node for the tests.

const crew = {
  on: false, mode: 'ai',          // 'ai' = the crew drives; 'player' = you are driving the jeep (g is the jeep)
  px: 0, py: 0, pz: 0, heading: 0, roll: 0, pitch: 0, vspd: 0,
  world: -1, gp: null,            // gp: your pilot, flown by pilotAI, while you drive
  stuckT: 0, lastD: 0, detour: 0, detourT: 0,
  landT: -1, arrived: false, radioT: 20, said: '',
  wheel: 0,
};
function crewSay(text) {
  crew.said = text;
  if (typeof hudToast !== 'undefined' && hudToast) { hudToast.textContent = '📻 Crew: ' + text; hudToast.className = 'on'; toastT = Math.max(3, text.length * 0.06); }   // long enough to read
}
// park on drivable ground near (x, z)
function crewPark(x, z, heading) {
  crew.px = x; crew.pz = z; crew.py = drawnHeight(x, z) + 1.2; crew.heading = heading || 0; crew.vspd = 0; crew.roll = crew.pitch = 0;
  crew.world = worldOf(x, z); crew.stuckT = 0; crew.lastD = 0; crew.detourT = 0;
}
function crewReset(g) {
  crew.on = true; crew.mode = 'ai'; crew.gp = null; crew.landT = -1; crew.arrived = false; crew.radioT = 25; crew.said = '';
  const L = typeof LAUNCH !== 'undefined' ? LAUNCH : { x: g.px, z: g.pz };
  const P = crewParkSpot(L.x, L.z);
  crewPark(P[0], P[1], Math.atan2(L.x - P[0], L.z - P[1]) + Math.PI);   // nose pointing away from the launch, ready to go
}
// a clear place to park near (x0, z0): gentle dry ground with no building, wall or tree within 15 m,
// so the jeep is easy to see and the chase camera has room when you take the wheel
function crewSpotClear(x, z) {
  if (typeof waterAt === 'function' && waterAt(x, z)) return false;
  if (typeof groundSlope === 'function' && groundSlope(x, z) > 0.3) return false;
  if (typeof solidAt === 'function') for (let dx = -15; dx <= 15; dx += 5) for (let dz = -15; dz <= 15; dz += 5) {
    const gy = drawnHeight(x + dx, z + dz);
    if (solidAt(x + dx, z + dz, gy + 0.5) > gy - 1) return false;
  }
  return true;
}
function crewParkSpot(x0, z0) {
  for (const r of [35, 50, 65, 85, 110, 140]) for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6 + 0.3, x = x0 + Math.sin(a) * r, z = z0 + Math.cos(a) * r;
    if (crewSpotClear(x, z)) return [x, z];
  }
  return [x0 - 30, z0 + 22];
}

// ---- driving: steer toward the target, picking the gentlest way among a fan of headings ----
const CREW_FAN = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.45, -1.45];
function crewCost(x, z, h) {
  // steepness along the next 45 m and any water on it
  let worst = 0, wet = 0, y0 = terrainHeight(x, z);
  for (let s = 1; s <= 3; s++) {
    const xs = x + Math.sin(h) * 15 * s, zs = z + Math.cos(h) * 15 * s, y1 = terrainHeight(xs, zs);
    worst = Math.max(worst, Math.abs(y1 - y0) / 15); y0 = y1;
    if (typeof waterAt === 'function' && waterAt(xs, zs)) wet = 1;
  }
  return worst * 1 + wet * 3;
}
function crewDrive(c, tx, tz, dt, stopR, camD) {
  const dx = tx - c.px, dz = tz - c.pz, d = Math.hypot(dx, dz);
  if (d < stopR) {   // there: roll to a stop
    c.vspd = Math.max(0, c.vspd - 8 * dt);
  } else {
    const want = Math.atan2(dx, dz);
    let best = want, bestC = 1e9, slopeAhead = 0;
    for (const o of CREW_FAN) {
      const h = want + o + (c.detourT > 0 ? c.detour : 0), s = crewCost(c.px, c.pz, h);
      const cost = Math.abs(o) * 0.5 + Math.max(0, s - 0.22) * 8;
      if (cost < bestC) { bestC = cost; best = h; slopeAhead = s; }
    }
    let err = best - c.heading; while (err > Math.PI) err -= 2 * Math.PI; while (err < -Math.PI) err += 2 * Math.PI;
    c.heading += Math.max(-1.3 * dt, Math.min(1.3 * dt, err));
    // speed: up to 16 m/s on the flat, slower on steep ground and when nearly there
    let v = 16 * (c.fast || 1) * Math.max(0.2, 1 - slopeAhead / 0.55);   // crew.fast: the shop's 4x4
    v = Math.min(v, 2 + (d - stopR) / 5);
    if (camD > 2500 && d > 3000) v *= 4;      // out of sight: the crew takes the highway
    c.vspd += Math.max(-10 * dt, Math.min(5 * dt, v - c.vspd));
  }
  c.detourT = Math.max(0, c.detourT - dt);
  const ox = c.px, oz = c.pz;
  c.px += Math.sin(c.heading) * c.vspd * dt; c.pz += Math.cos(c.heading) * c.vspd * dt;
  if (typeof waterAt === 'function' && waterAt(c.px, c.pz)) { c.px = ox; c.pz = oz; c.vspd = 0; c.detour = (Math.random() < 0.5 ? 1 : -1) * 1.2; c.detourT = 3; }
  const gy = drawnHeight(c.px, c.pz);
  c.py = gy + 1.2;
  // sit on the slope: pitch along the heading, roll across it
  const f = 2, fx = Math.sin(c.heading), fz = Math.cos(c.heading);
  c.pitch = Math.atan2(drawnHeight(c.px + fx * f, c.pz + fz * f) - drawnHeight(c.px - fx * f, c.pz - fz * f), 2 * f);
  c.roll = -Math.atan2(drawnHeight(c.px + fz * f, c.pz - fx * f) - drawnHeight(c.px - fz * f, c.pz + fx * f), 2 * f);
  c.wheel += c.vspd * dt / 0.42;
  // stuck? check progress every 4 s: try a detour, and if it is still stuck out of sight, hop ahead along the road
  c.stuckT += dt;
  if (c.stuckT > 4) {
    if (d > stopR * 2 && c.lastD - d < 8) {
      c.detour = (Math.random() < 0.5 ? 1 : -1) * (0.8 + Math.random() * 0.8); c.detourT = 3;
      if (camD > 600) { const s = Math.min(200, d - stopR) / d; c.px += dx * s; c.pz += dz * s; c.py = drawnHeight(c.px, c.pz) + 1.2; }
    }
    c.stuckT = 0; c.lastD = d;
  }
  return d;
}

// ---- your pilot, flown by a simple AI while you drive ----
function pilotAI(p) {
  const inp = { w: false, s: false, a: false, d: false, space: false };
  if (p.state !== 'flying') return inp;
  const gy = terrainHeight(p.px, p.pz), agl = p.py - gy;
  const turn = dir => { if (dir > 0) inp.d = true; else inp.a = true; };   // D turns right (heading +), A left
  // 1. hills ahead: turn toward the lower side
  const ahead = (o, r) => terrainHeight(p.px + Math.sin(p.heading + o) * r, p.pz + Math.cos(p.heading + o) * r);
  // (below 150 m it is committed to landing: it only turns for ground it would actually fly into)
  const hill = agl > 150 ? ahead(0, 260) + 110 > p.py || ahead(0, 120) + 70 > p.py : ahead(0, 90) > p.py - 8;
  if (hill) { turn(ahead(0.9, 200) < ahead(-0.9, 200) ? 1 : -1); return inp; }
  // 2. storms: keep out of the rain core, and don't get sucked up into the cloud
  if (typeof storm !== 'undefined') for (const c of storm.cells) {
    const d = Math.hypot(p.px - c.x, p.pz - c.z);
    if (d < c.r * 1.25 && stormPhase(c) > 0.2) {
      const away = Math.atan2(p.px - c.x, p.pz - c.z);
      let e = away - p.heading; while (e > Math.PI) e -= 2 * Math.PI; while (e < -Math.PI) e += 2 * Math.PI;
      if (Math.abs(e) > 0.3) turn(e); if (p.py > stormBase(c) - 300) inp.space = true;   // big ears to come down
      return inp;
    }
  }
  // 3. lift: circle in it to climb (a steady right-hand turn)
  const lift = thermalLift(p.px, p.py, p.pz) + (typeof stormLift === 'function' ? stormLift(p.px, p.py, p.pz) : 0);
  if (lift > 0.9 && agl > 150) { inp.d = true; return inp; }
  // 4. low: fly straight into the wind and let the arcade flare land it
  return inp;
}

// ---- the swap (Tab) ----
function crewCanSwitch(g) {
  if (!crew.on || typeof flow === 'undefined' || !flow.endless) return 'No crew here';
  if ((typeof ride !== 'undefined' && ride.on) || (typeof yj !== 'undefined' && yj.on)) return 'Not while travelling';
  if (crew.mode === 'player') return crew.gp ? '' : 'Your pilot is riding in the jeep';
  if (g.state !== 'flying' && g.state !== 'walking') return 'Only from the wing or on foot';
  if (typeof wtBusy === 'function' && wtBusy(g)) return 'Fly the wing first!';
  if (typeof xc !== 'undefined' && (xc.on || (xc.phase === 'goal' && g.state === 'flying'))) return '🏁 Not during the XC task: land first';
  if (typeof hike !== 'undefined' && hikeNoRide()) return hikeNoRide();   // hike.js: no rides   // xc.js keeps you on the real wing till then
  if (crew.world !== worldOf(g.px, g.pz)) return 'The crew is still on the road to this place';
  return '';
}
function crewSwitch(g) {
  const why = crewCanSwitch(g); if (why) return why;
  if (crew.mode === 'ai') {
    crew.land = Object.assign({}, run.land); run.land.on = false;   // your pilot's last place on land, not the jeep's
    crew.gp = Object.assign({}, g);                    // your pilot carries on without you, at a real wing's speed
    crew.gp.wt = null;                                 // the AI pilot flies clean air (wing trouble is yours alone)
    crew.gp.noCruise = true; crew.gp.cruiseV = 0; crew.gp.boost = 0;
    g.px = crew.px; g.pz = crew.pz; g.heading = crew.heading;
    vehicleEnter(g, VEH.BIKE); g.crewJeep = true; g.vspd = crew.vspd; g.py = drawnHeight(g.px, g.pz) + 1.2;
    crew.mode = 'player';
    return 'Driving the retrieve jeep — your pilot flies on. Tab to switch back';
  }
  // back to the pilot: the jeep stays where you left it
  crew.px = g.px; crew.pz = g.pz; crew.heading = g.heading; crew.vspd = Math.max(0, g.vspd || 0); crew.py = drawnHeight(g.px, g.pz) + 1.2;
  const wt = g.wt; Object.assign(g, crew.gp); g.wt = wt; g.crewJeep = false; g.noCruise = false; crew.gp = null; crew.mode = 'ai';
  if (crew.land) { Object.assign(run.land, crew.land); crew.land = null; }
  return g.state === 'flying' ? 'Back on the wing' : 'Back with your pilot';
}
// F beside the jeep: climb in and drive it yourself (the pilot rides along)
function crewNear(g, r) { return crew.on && crew.mode === 'ai' && g.state === 'walking' && Math.hypot(g.px - crew.px, g.pz - crew.pz) < (r || 9); }
function crewBoard(g) {
  g.px = crew.px; g.pz = crew.pz; g.heading = crew.heading;
  vehicleEnter(g, VEH.BIKE); g.crewJeep = true; g.py = drawnHeight(g.px, g.pz) + 1.2;
  crew.mode = 'player'; crew.gp = null;
}
// leaving the jeep (F): only when your pilot is aboard; the crew takes it back
function crewBlocksExit(g) { return g.crewJeep && crew.gp ? 'Tab back to your pilot first' : ''; }
function crewLeave(g) {
  if (!g.crewJeep) return;
  crew.px = g.px + Math.cos(g.heading) * 2.5; crew.pz = g.pz - Math.sin(g.heading) * 2.5; crew.heading = g.heading; crew.vspd = 0;
  crew.py = drawnHeight(crew.px, crew.pz) + 1.2; g.crewJeep = false; crew.mode = 'ai'; crew.arrived = true;
}

// ---- each frame ----
function crewStep(g, dt) {
  if (!crew.on) return;
  const camD = typeof camX !== 'undefined' ? Math.hypot(crew.px - camX, crew.pz - camZ) : 1e9;
  if (crew.mode === 'player') {
    const p = crew.gp; if (!p) return;
    if (p.state === 'flying') {
      gliderStep(p, dt, pilotAI(p));
      if (p.state === 'landed' || p.state === 'crashed') {
        const hard = p.state === 'crashed' || p.landVS > 4;
        p.state = 'walking'; p.walkV = 0; p.airspeed = 0; p.roll = 0; p.pitch = 0; p.veh = 0;
        crew.landT = 0;
        crewSay(hard ? 'Your pilot came down hard, but is walking. Go and get them!' : 'Your pilot is down safely, ' + crewWhere(g, p) + '. Go and pick them up!');
      }
    } else if (p.state === 'walking') {
      crew.landT += dt;
      // drive up to your pilot: pick-up
      if (Math.hypot(g.px - p.px, g.pz - p.pz) < 14 && Math.abs(g.vspd || 0) < 4) {
        const t = crew.landT;
        Object.assign(p, { px: g.px, pz: g.pz });
        crew.gp = null;                                  // the pilot climbs in: you now drive with them aboard
        const pts = crewRetrieved(g, t);
        crewSay('Pilot picked up in ' + fmtRetrieve(t) + ' · +' + pts + '. Tab to switch to them, or drive on.');
      }
    }
    return;
  }
  // the crew drives on its own
  const w = worldOf(g.px, g.pz);
  if (crew.world !== w || Math.hypot(crew.px - g.px, crew.pz - g.pz) > 15000) {
    // a new place: the crew drives over by road and turns up near the pilot a little later
    const back = (g.heading || 0) + Math.PI, x = g.px + Math.sin(back) * 700, z = g.pz + Math.cos(back) * 700;
    if (!(typeof waterAt === 'function' && waterAt(x, z))) crewPark(x, z, g.heading);
    else crewPark(g.px, g.pz, g.heading);
    crew.world = w;
  }
  let tx = g.px, tz = g.pz, stop = 18;
  if (g.state === 'flying') {
    // where will they come down? glide ahead for the time it takes to sink to the ground (capped)
    const agl = g.py - terrainHeight(g.px, g.pz), T = Math.min(90, Math.max(0, agl / 1.4)), sp = Math.min(3000, Math.hypot(g.vx || 0, g.vz || 0) * T);
    tx = g.px + Math.sin(g.heading) * sp; tz = g.pz + Math.cos(g.heading) * sp; stop = 60;
    crew.landT = -1; crew.arrived = false;
    if (crew.task) { tx = crew.task.x; tz = crew.task.z; stop = 25; }   // an errand while you fly: fetch a trekker (encounters.js)
  } else if (g.state === 'walking') {
    if (crew.landT < 0) crew.landT = 0; else crew.landT += dt;
  } else { stop = 80; }   // on another vehicle: follow at a distance
  const busy = g.state === 'vehicle' && (g.veh === VEH.HELI || g.veh >= VEH.BOAT);
  if (busy) { crew.vspd = Math.max(0, crew.vspd - 8 * dt); return; }
  const d = crewDrive(crew, tx, tz, dt, stop, camD);
  if (crew.task && g.state === 'flying' && Math.hypot(crew.px - crew.task.x, crew.pz - crew.task.z) < 32) { const t = crew.task; crew.task = null; if (t.done) t.done(); }
  if (g.state === 'walking' && d < 30 && !crew.arrived) {
    crew.arrived = true;
    const pts = crewRetrieved(g, crew.landT);
    crewSay('Here we are' + (pts ? ' · retrieve ' + fmtRetrieve(crew.landT) + ' · +' + pts : '') + (crew.fixed ? '. Spare wing out and your reserve repacked: good to fly again' : '') + (typeof hike !== 'undefined' && hike.on ? '! Chai and a snack, then walk on: no rides on a hike.' : '! Press F to take the wheel, or walk on.'));
  }
  // radio chatter while you fly
  crew.radioT -= dt;
  if (crew.radioT <= 0 && g.state === 'flying') {
    crew.radioT = 70 + Math.random() * 60;
    const dd = Math.hypot(crew.px - g.px, crew.pz - g.pz);
    crewSay(dd < 1500 ? 'We can see you right above us. Looking good!' : 'Following you, ' + (dd / 1000).toFixed(1) + ' km behind. Land anywhere, we will find you.');
  }
}
function fmtRetrieve(t) { return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); }
function crewWhere(g, p) { const d = Math.hypot(p.px - g.px, p.pz - g.pz); return (d / 1000).toFixed(1) + ' km ' + compass8(Math.atan2(p.px - g.px, p.pz - g.pz)); }
// retrieve score: quick ones earn more
function crewRetrieved(g, t) {
  if (!(t >= 0)) return 0;
  const pts = t < 60 ? 500 : t < 180 ? 300 : 150;
  if (typeof run !== 'undefined' && run.on && typeof award === 'function') { award(run, pts, 'Retrieve'); run.evScore = 0; }
  crew.lastRetrieve = t; crew.lastPts = pts;
  if (typeof storyEvent === 'function') storyEvent('crew:retrieve');
  crew.fixed = false;
  if (g.wt && (g.wt.torn || !g.wt.packed)) { g.wt.torn = false; g.wt.packed = true; g.wt.down = false; crew.fixed = true; }   // a spare wing and a repacked reserve
  return pts;
}
// the crew's take on the weather (called when a storm warning gets worse)
function crewRadioStorm(lvl) {
  if (!crew.on) return;
  if (lvl === 1) crewSay('Storm building ' + storm.nearDir + ' of you. Watch it.');
  else if (lvl === 2) crewSay('That storm is close! Land before it reaches you — we are on our way.');
}

// ---- drawing: an open jeep with a roll bar (yours to drive, or the crew's), and your pilot while you drive ----
const CREW_PAINT = [0.93, 0.93, 0.9];
function drawJeep(o, withDriver) {
  const p = vbody(o, 0, -1.2, 0); mdlDyn('jeep', p[0], p[1], p[2], o.heading, o.pitch, o.roll, CREW_PAINT);   // the model stands on its wheels
  if (withDriver) {   // the driver sits on the right (Indian roads)
    const q = vbody(o, 0.36, -0.15, -0.15); sitter(q[0], q[1], q[2], o.heading, [0.12, 0.32, 0.55], 1);
  }
}
// your pilot under the wing (or standing with the wing packed) while you drive
function drawPilot(p, col) {
  const c = col || [0.95, 0.42, 0.08], fx = Math.sin(p.heading), fz = Math.cos(p.heading), rx = fz, rz = -fx;
  if (p.state === 'flying') {
    const cy = p.py + 6.8, roll = p.roll || 0, sr = Math.sin(roll), cr = Math.cos(roll);
    for (let s = -1; s <= 1; s += 2) {
      const ox = rx * 3.1 * s * cr, oz = rz * 3.1 * s * cr, oy = -0.9 + 3.1 * s * sr;
      putSolid(p.px + ox * 0.05, cy + 0.1, p.pz + oz * 0.05, p.px + ox * 1.9, cy + oy, p.pz + oz * 1.9, 1.25, 1.0, 3, 0.16, roll, c[0], c[1], c[2], 0.35, 0);
    }
    putSolid(p.px - fx * 0.6, p.py, p.pz - fz * 0.6, p.px + fx * 0.6, p.py - 0.15, p.pz + fz * 0.6, 0.32, 0.25, 2.4, 0.9, 0, 0.2, 0.22, 0.26, 0.5, 0);
    sitter(p.px, p.py, p.pz, p.heading, c);
  } else {
    const gy = drawnHeight(p.px, p.pz);
    person({ head: 'head', top: c, low: PILOT_LOW }, p.px, gy, p.pz, p.heading, 0, 0, 1, 0, 0);
    solidBall(p.px + rx * 0.9, gy + 0.35, p.pz + rz * 0.9, 0.45, 0.35, 0.45, c[0] * 0.8, c[1] * 0.8, c[2] * 0.8, 0.2, 0);   // the packed wing
  }
}
function writeCrew(g, k) {
  if (typeof khelIn === 'function' && khelIn(crew.px, crew.pz)) return k;   // not in the middle of a game (khel.js)
  if (!crew.on) return k;
  if (crew.mode === 'ai' && Math.hypot(crew.px - camX, crew.pz - camZ) < 3000) drawJeep(crew, true);
  if (crew.mode === 'player' && crew.gp && Math.hypot(crew.gp.px - camX, crew.gp.pz - camZ) < 6000) drawPilot(crew.gp);
  return k;
}
