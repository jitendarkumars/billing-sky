// ---- the agent pilot: fast "hands" for an AI player (tools/agent) ----
// A slow planner (a vision model, a script) sets a goal; pilotStep turns it into W/S/A/D/Space
// 60 times a second, with a terrain guard that overrides every goal. Pure: no DOM, no allocations per step.
//   goals: 'off' | 'glide' (to tx,tz) | 'heading' (hold hdg) | 'thermal' (find + climb) | 'wingover' | 'land' (at tx,tz)
const pilot = {
  on: false, goal: 'off', tx: 0, tz: 0, hdg: 0, until: 0, t: 0, phase: '', turnDir: 0, flare: false,
  th: -1, climbT: 0, wo: 0, woT: 0, guard: false, up: false, lx: undefined, lz: 0, lh: 0, status: '', circled: false, startAlt: 0, best: 0
};

function pilotSet(p, goal, a) {
  a = a || {};
  p.on = goal !== 'off'; p.goal = goal; p.t = 0; p.phase = ''; p.turnDir = 0; p.flare = false; p.th = -1;
  p.climbT = 0; p.wo = 0; p.woT = 0; p.circled = false; p.status = ''; p.guard = false;
  if (a.x !== undefined) { p.tx = a.x; p.tz = a.z; }
  if (a.hdg !== undefined) p.hdg = a.hdg;
  p.until = a.seconds || 0;
  p.best = 0;
}

function pilotAngle(e) { while (e > Math.PI) e -= 2 * Math.PI; while (e < -Math.PI) e += 2 * Math.PI; return e; }

// steer towards heading h; A decreases heading, D increases it. Commit to a side until roughly aligned
function pilotSteer(g, p, h, inp, dead) {
  const err = pilotAngle(h - g.heading);
  if (Math.abs(err) < (dead || 0.1)) p.turnDir = 0;
  else if (!p.turnDir) p.turnDir = err > 0 ? 1 : -1;
  if (p.turnDir > 0 && err > 0.2) inp.d = true;
  if (p.turnDir < 0 && err < -0.2) inp.a = true;
  return err;
}

// clearance along a heading: lowest gap between our glide line and the ground over the next `dist` metres
function pilotClear(g, h, dist) {
  // only rising ground counts: gliding down onto flat ground is not an obstacle
  let worst = 1e9;
  const sx = Math.sin(h), sz = Math.cos(h), sink = 1 / 6, h0 = terrainHeight(g.px, g.pz);   // plan on a 6:1 glide
  for (let d = 40; d <= dist; d += 40) {
    const th = terrainHeight(g.px + sx * d, g.pz + sz * d);
    if (th < h0 + 15) continue;
    const gap = g.py - d * sink - th;
    if (gap < worst) worst = gap;
  }
  return worst;
}

// a flat open spot near (x,z), for landing out away from the Bir field
function pilotFlatSpot(x, z) {
  let best = 1e9, bx = x, bz = z;
  for (let r = 0; r <= 1500; r += 150) for (let k = 0; k < 12; k++) {
    const a = k * 0.5236, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, h = terrainHeight(px, pz);
    const s = Math.abs(terrainHeight(px + 30, pz) - h) + Math.abs(terrainHeight(px, pz + 30) - h)
      + Math.abs(terrainHeight(px - 30, pz) - h) + Math.abs(terrainHeight(px, pz - 30) - h);
    const score = s + h * 0.01 + r * 0.004;   // flat first, then low ground, then close
    if (score < best) { best = score; bx = px; bz = pz; }
  }
  return { x: bx, z: bz };
}

function pilotStep(g, p, dt, inp) {
  inp.w = inp.s = inp.a = inp.d = inp.space = false; inp.steer = 0; inp.jump = false;
  if (!p.on) return inp;
  p.t += dt;
  if (g.state === 'ground' || g.state === 'inflating') { inp.w = true; p.up = false; p.lx = g.px; p.lz = g.pz; p.lh = g.heading; p.status = 'launching'; return inp; }
  if (g.state !== 'flying') { p.status = g.state; return inp; }
  const groundH = terrainHeight(g.px, g.pz), agl = g.py - groundH;
  if (agl > 25) p.up = true;   // clear of the launch: from now on low means landing
  if (p.until && p.t > p.until && p.goal !== 'land') { pilotSet(p, 'heading', { hdg: g.heading }); p.on = true; p.status = 'time up'; }

  // getaway: after a launch fly straight out from the hill until well clear of it, like the pilots at Billing do
  if (p.lx !== undefined && Math.hypot(g.px - p.lx, g.pz - p.lz) < 500 && agl < 150) { pilotSteer(g, p, p.lh, inp); inp.w = agl > 60; p.status = 'getting away from the hill'; return inp; }
  // ---- terrain guard: beats every goal except the last metres of a landing ----
  const landingLow = p.goal === 'land' && agl < 60;
  if (!landingLow) {
    const ahead = pilotClear(g, g.heading, 360);
    if (ahead < 35 || p.guard && ahead < 70) {
      p.guard = true; p.status = 'terrain ahead: turning away';
      // which way is the ground falling away? try both sides, steer to the clearer one, no bar or ears
      const l = pilotClear(g, g.heading - 1.2, 360), r = pilotClear(g, g.heading + 1.2, 360);
      if (r >= l) inp.d = true; else inp.a = true;
      // too low to get away anywhere: land on the best flat ground ahead instead
      if (Math.max(l, r, ahead) < 15 && p.goal !== 'land') { const s = pilotFlatSpot(g.px + Math.sin(g.heading) * 300, g.pz + Math.cos(g.heading) * 300); pilotSet(p, 'land', s); p.on = true; }
      return inp;
    }
    p.guard = false;
  }

  if (p.goal === 'heading') { pilotSteer(g, p, p.hdg, inp); p.status = 'holding heading'; return inp; }

  if (p.goal === 'wingover') {
    if (agl < 180) { pilotSet(p, 'heading', { hdg: g.heading }); p.on = true; p.status = 'too low for wingovers'; return inp; }
    p.woT += dt;
    if (p.woT > 1.7) { p.woT = 0; p.wo++; }
    if (p.wo >= 8) { pilotSet(p, 'heading', { hdg: g.heading }); p.on = true; p.status = 'wingovers done'; return inp; }
    if (p.wo % 2) inp.d = true; else inp.a = true;
    p.status = 'wingover ' + (p.wo + 1) + '/8';
    return inp;
  }

  if (p.goal === 'thermal') {
    if (p.th < 0) {   // the best nearby thermal: strong, reachable, with room above us
      let best = -1e9;
      for (let i = 0; i < THERMALS.length; i++) {
        const T = THERMALS[i], d = Math.hypot(T.x - g.px, T.z - g.pz);
        if (d > 4000 || T.top < g.py + 100) continue;
        const sc = T.str * 400 - d - (g.py - d / 6 < terrainHeight(T.x, T.z) + 150 ? 1e6 : 0);
        if (sc > best) { best = sc; p.th = i; }
      }
      if (p.th < 0) { pilotSet(p, 'heading', { hdg: g.heading }); p.on = true; p.status = 'no thermal in reach'; return inp; }
      p.startAlt = g.py;
    }
    const T = THERMALS[p.th], d = Math.hypot(T.x - g.px, T.z - g.pz);
    if (d > T.r * 0.7 && !p.circled) { pilotSteer(g, p, Math.atan2(T.x - g.px, T.z - g.pz), inp); p.status = 'to thermal ' + (d | 0) + ' m'; return inp; }
    if (!p.circled) { p.circled = true; p.startAlt = g.py; p.best = g.py; }
    p.climbT += dt; if (g.py > p.best) p.best = g.py;
    // orbit the core on a vector field: straight in from far out, tangent on a ~70 m circle, outwards inside it
    const R0 = 70, k = Math.max(0, Math.min(1.6, 1 - (d - R0) / R0));
    const want = pilotAngle(Math.atan2(T.x - g.px, T.z - g.pz) - k * Math.PI / 2), e = pilotAngle(want - g.heading);   // orbit anticlockwise (A side)
    if (e > 0.18) inp.d = true; else if (e < -0.18) inp.a = true;
    p.status = 'circling +' + (g.py - p.startAlt | 0) + ' m';
    if (g.py > T.top - 80 || p.climbT > 240 || (p.climbT > 40 && g.py < p.best - 60)) { pilotSet(p, 'heading', { hdg: g.heading }); p.on = true; p.status = 'thermal done'; }
    return inp;
  }

  // ---- glide to a point / land at a point (same planner, the landing adds the approach and flare) ----
  const dx = p.tx - g.px, dz = p.tz - g.pz, dist = Math.hypot(dx, dz);
  const tH = terrainHeight(p.tx, p.tz), fieldAGL = g.py - tH;
  if (p.goal === 'glide') {
    pilotSteer(g, p, Math.atan2(dx, dz), inp);
    p.status = 'gliding ' + (dist | 0) + ' m to go';
    if (dist < 150) { pilotSet(p, 'thermal'); p.on = true; p.status = 'arrived, looking for lift'; }
    return inp;
  }
  // land
  const excess = (g.py - (tH + 60 + dist / 5.5)) / 100;
  if (dist < 260 && fieldAGL > 70 && !p.circled) p.phase = 'circle';
  if (p.phase === 'circle') {
    if (fieldAGL < 70 || dist > 330) { p.phase = 'final'; p.circled = true; p.turnDir = 0; }
    else { inp.d = true; inp.space = fieldAGL > 150; p.status = 'circling down over the field ' + (fieldAGL | 0) + ' m'; return inp; }
  }
  if (agl > 15) pilotSteer(g, p, Math.atan2(dx, dz), inp);
  if (excess > 1.5) { inp.w = true; inp.space = true; } else if (excess > 0.3) inp.w = true;
  if (agl < 40) { inp.w = false; inp.space = false; }
  if (agl < 15) { inp.a = false; inp.d = false; }
  if (agl < 2.5 && p.up) p.flare = true;
  if (p.flare) inp.s = true;
  p.status = p.flare ? 'flare' : 'approach ' + (dist | 0) + ' m, ' + (agl | 0) + ' m up';
  return inp;
}
