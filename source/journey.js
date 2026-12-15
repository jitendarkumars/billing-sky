// ---- journeys between worlds: instead of a jump on the map, arrive by an express train (ride in the open door,
// chai at the halts) or fly in along a marigold trail. Real cities on the way tick past on a route strip. ----
const CITIES = [
  ['Delhi', 28.61, 77.21], ['Chandigarh', 30.73, 76.78], ['Amritsar', 31.63, 74.87], ['Jammu', 32.73, 74.86], ['Dehradun', 30.32, 78.03],
  ['Haridwar', 29.95, 78.16], ['Agra', 27.18, 78.01], ['Jaipur', 26.91, 75.79], ['Jodhpur', 26.24, 73.02], ['Bikaner', 28.02, 73.31],
  ['Udaipur', 24.59, 73.71], ['Ajmer', 26.45, 74.64], ['Kota', 25.18, 75.83], ['Gwalior', 26.22, 78.18], ['Kanpur', 26.45, 80.33],
  ['Lucknow', 26.85, 80.95], ['Prayagraj', 25.44, 81.85], ['Patna', 25.59, 85.14], ['Gaya', 24.79, 85.0], ['Ranchi', 23.34, 85.31],
  ['Kolkata', 22.57, 88.36], ['Bhubaneswar', 20.3, 85.82], ['Visakhapatnam', 17.69, 83.22], ['Vijayawada', 16.51, 80.65], ['Chennai', 13.08, 80.27],
  ['Madurai', 9.93, 78.12], ['Tiruchirappalli', 10.8, 78.69], ['Bengaluru', 12.97, 77.59], ['Mysuru', 12.3, 76.64], ['Kochi', 9.93, 76.27],
  ['Goa', 15.49, 73.83], ['Pune', 18.52, 73.86], ['Mumbai', 19.08, 72.88], ['Nashik', 20.0, 73.79], ['Surat', 21.17, 72.83],
  ['Vadodara', 22.31, 73.18], ['Ahmedabad', 23.02, 72.57], ['Rajkot', 22.3, 70.8], ['Bhopal', 23.26, 77.41], ['Indore', 22.72, 75.86],
  ['Jabalpur', 23.18, 79.95], ['Nagpur', 21.15, 79.09], ['Raipur', 21.25, 81.63], ['Hyderabad', 17.39, 78.49], ['Kurnool', 15.83, 78.04],
  ['Hubballi', 15.36, 75.12], ['Aurangabad', 19.88, 75.34], ['Jhansi', 25.45, 78.57], ['Varanasi', 25.32, 82.97], ['Shimla', 31.1, 77.17],
];
const JT_N = 64;      // track height samples
const yj = {
  on: false, mode: 0, from: 0, to: 0, km: 0, stops: [], halts: 0,
  sx: 0, sz: 0, tx: 0, tz: 0, len: 0, dx: 0, dz: 0, s: 0, v: 0, wait: 0, halt: 0, chai: false,
  ty: new Float64Array(JT_N + 1), hint: '', strip: '', passed: 0, t: 0,
};
const JM = { TRAIN: 2, FLY: 1 };

// cities near the straight line between two worlds, in order along the way
function yatraCities(a, b) {
  const out = [], cl = Math.cos((a.lat + b.lat) / 2 * Math.PI / 180);
  const ax = a.lon * cl, ay = a.lat, bx = b.lon * cl - ax, by = b.lat - ay, L2 = bx * bx + by * by;
  if (L2 < 1e-6) return out;
  for (const c of CITIES) {
    const px = c[2] * cl - ax, py = c[1] - ay, t = (px * bx + py * by) / L2;
    if (t < 0.04 || t > 0.96) continue;
    const ex = px - bx * t, ey = py - by * t, off = Math.hypot(ex, ey) * 111;
    if (off < 110 && kmBetween({ lat: c[1], lon: c[2] }, b) > 60 && kmBetween({ lat: c[1], lon: c[2] }, a) > 60) out.push([c[0], t]);
  }
  out.sort((p, q) => p[1] - q[1]);
  while (out.length > 7) out.splice(1 + ((out.length - 2) * 0.5 | 0), 1);   // keep the ends, thin the middle
  return out;
}
// keep a spot inside the world's flyable bounds
function jClamp(w, x, z, out) {
  const W = WORLDS[w], m = 700;
  if (W.site) { out[0] = Math.max(W.site.cx - 7000 + m, Math.min(W.site.cx + 7000 - m, x)); out[1] = Math.max(W.site.cz - 7000 + m, Math.min(W.site.cz + 7000 - m, z)); return out; }
  if (W.kashi) { const kx = KASHI.x + 400; out[0] = Math.max(kx - 7000 + m, Math.min(kx + 7000 - m, x)); out[1] = Math.max(-9000 + m, Math.min(11000 - m, z)); return out; }
  out[1] = Math.max(-2600 + m, Math.min((W.place === 'Rishikesh' ? EROUTE_END : ROUTE_END) + 3000 - m, z));
  const cx = W.place === 'Rishikesh' ? eastX(out[1]) : out[1] > 9000 ? routeX(out[1]) : 0, lim = (W.place === 'Rishikesh' || out[1] > 9000 ? 7000 : 6000) - m;
  out[0] = Math.max(cx - lim, Math.min(cx + lim, x)); return out;
}
const JTMP = [0, 0];
// track height: smoothed ground, never below it, a bridge over water
function jTrackY(s) { const f = Math.max(0, Math.min(1, s / yj.len)) * JT_N, i = Math.min(JT_N - 1, f | 0), t = f - i; return yj.ty[i] + (yj.ty[i + 1] - yj.ty[i]) * t; }

function yatraStart(g, r, from, to, mode) {
  const A = WORLDS[from], B = WORLDS[to];
  yj.km = kmBetween(A, B); yj.to = to; yj.from = from; yj.mode = mode;
  yj.stops = yatraCities(A, B); yj.passed = 0; yj.t = 0;
  const [tx, tz] = worldSpawn(B);
  // arrive from the side of the map you set out from (+x east, +z north)
  let ex = (A.lon - B.lon) * Math.cos(B.lat * Math.PI / 180), ez = A.lat - B.lat; const el = Math.hypot(ex, ez) || 1; ex /= el; ez /= el;
  if (el < 1e-6) { ex = 0; ez = -1; }
  const L = mode === JM.TRAIN ? 4200 : 3600;
  jClamp(to, tx + ex * L, tz + ez * L, JTMP);
  yj.sx = JTMP[0]; yj.sz = JTMP[1]; yj.tx = tx + 30; yj.tz = tz;
  yj.len = Math.hypot(yj.tx - yj.sx, yj.tz - yj.sz);
  if (yj.len < 1500) {   // pinned against a wall: come in along the other axis instead
    jClamp(to, tx - ez * L, tz + ex * L, JTMP); yj.sx = JTMP[0]; yj.sz = JTMP[1]; yj.len = Math.hypot(yj.tx - yj.sx, yj.tz - yj.sz);
  }
  yj.dx = (yj.tx - yj.sx) / yj.len; yj.dz = (yj.tz - yj.sz) / yj.len;
  travelTo(g, r, yj.sx, yj.sz);
  g.heading = Math.atan2(yj.dx, yj.dz); r.dir = 1; setCheckpoint(r, g.px, g.py, g.pz, g.heading);
  yj.on = true; yj.s = 0; yj.v = 0; yj.wait = 0; yj.halt = 0; yj.chai = false;
  if (mode === JM.TRAIN) {
    // overnight expresses: the clock moves on with the distance
    envSkip(Math.min(9, yj.km / 90));
    const tmp = new Float64Array(JT_N + 1);
    for (let i = 0; i <= JT_N; i++) { const s = i / JT_N * yj.len; tmp[i] = drawnHeight(yj.sx + yj.dx * s, yj.sz + yj.dz * s); }
    for (let i = 0; i <= JT_N; i++) { let a = 0, n = 0; for (let k = -3; k <= 3; k++) { const j = i + k; if (j >= 0 && j <= JT_N) { a += tmp[j]; n++; } } yj.ty[i] = Math.max(a / n, tmp[i] + 0.3); }
    yj.halts = Math.min(3, yj.stops.length);
    g.state = 'walking'; g.walkV = 0; jrPlace(g);
  } else { g.py = drawnHeight(g.px, g.pz) + 260; g.airspeed = 26; }
  jrStrip();
}
// the pilot stands in the open door of the third coach, looking ahead
function jrPlace(g) {
  const s = Math.max(0, yj.s - 50), x = yj.sx + yj.dx * s, z = yj.sz + yj.dz * s;
  g.px = x + yj.dz * 1.9; g.pz = z - yj.dx * 1.9; g.py = jTrackY(s) + 1.5; g.heading = Math.atan2(yj.dx, yj.dz); g.walkV = 0;
}
function jrStrip() {
  const A = WORLDS[yj.from], B = WORLDS[yj.to];
  let s = (yj.mode === JM.TRAIN ? '🚆 ' : '🪂 ') + A.name;
  for (let i = 0; i < yj.stops.length; i++) s += (i < yj.passed ? ' ✓ ' : ' · ') + yj.stops[i][0];
  yj.strip = s + ' → ' + B.name + ' · ' + Math.round(yj.km).toLocaleString('en-IN') + ' km';
}
function jrHaltName() {   // the city nearest this halt along the way
  const t = yj.halt / (yj.halts + 1); let best = '', bd = 9;
  for (const c of yj.stops) if (Math.abs(c[1] - t) < bd) { bd = Math.abs(c[1] - t); best = c[0]; }
  return best;
}
function jrProgress() { return yj.mode === JM.TRAIN ? yj.s / yj.len : Math.max(0, 1 - Math.hypot(yj.tx - g.px, yj.tz - g.pz) / yj.len); }

function yatraStep(g, r, dt) {
  yj.hint = ''; if (!yj.on) return;
  yj.t += dt;
  const p = jrProgress();
  while (yj.passed < yj.stops.length && p >= yj.stops[yj.passed][1]) { yj.passed++; jrStrip(); r.evText = 'Passing ' + yj.stops[yj.passed - 1][0]; r.ev |= EV.GATE; }
  if (yj.mode === JM.TRAIN) {
    const nextHalt = yj.halt < yj.halts ? yj.len * (yj.halt + 1) / (yj.halts + 1) : yj.len;
    if (yj.wait > 0) {
      yj.wait -= dt;
      const name = jrHaltName();
      yj.hint = '☕ ' + name + ' Junction · chai garam! ' + (yj.chai ? '' : 'E for a kulhad of chai');
      if (r.interact) { r.interact = false; if (!yj.chai) { yj.chai = true; award(r, 150, '☕ Kulhad chai at ' + name); r.coins += 2; r.ev |= EV.GATE; } }
      if (yj.wait <= 0) { r.ev |= EV.LAUNCH; }
    } else {
      const toGo = nextHalt - yj.s, vmax = 42;
      const want = Math.min(vmax, Math.sqrt(Math.max(0, toGo) * 2 * 1.2) + 1);
      yj.v += Math.max(-3, Math.min(1.4, want - yj.v)) * dt * 1.5;
      yj.s = Math.min(yj.len, yj.s + yj.v * dt);
      if (toGo < 1.5 && yj.v < 2.5) {
        yj.v = 0;
        if (yj.halt < yj.halts) { yj.halt++; yj.wait = 7; yj.chai = false; yj.s = nextHalt; }
        else return yatraEnd(g, r);
      }
      yj.hint = yj.strip + '\n🚆 ' + Math.round(yj.v * 3.6) + ' km/h · Space for the horn · Esc map';
    }
    r.interact = false;
    jrPlace(g);
  } else {
    const d = Math.hypot(yj.tx - g.px, yj.tz - g.pz);
    yj.hint = yj.strip + '\n🪂 Follow the marigold trail · ' + (d > 999 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m') + ' to go';
    if (g.state === 'flying') { g.px += yj.dx * 3 * dt; g.pz += yj.dz * 3 * dt; }    // a friendly tailwind
    if (d < 350 || g.state !== 'flying' && d < 1200) yatraEnd(g, r);
  }
}
function yatraEnd(g, r) {
  const B = WORLDS[yj.to], pts = Math.round(500 + yj.km * 0.5);
  yj.on = false; yj.hint = '';
  if (yj.mode === JM.TRAIN) { g.px = yj.tx + yj.dz * 6; g.pz = yj.tz - yj.dx * 6; g.py = drawnHeight(g.px, g.pz) + 1.2; g.state = 'walking'; }
  award(r, pts, 'Arrived at ' + B.name + ' · ' + Math.round(yj.km).toLocaleString('en-IN') + ' km yatra'); r.coins += Math.min(40, 5 + (yj.km / 60 | 0)); r.ev |= EV.PLACE;
  flashFx(r, 0.4, 1, 0.85, 0.5);
  bh.out.push((yj.mode === JM.TRAIN ? 'train:' : 'flyin:') + yj.to);
}

// the train: a red-and-white electric loco and blue coaches; track, sleepers and bridge piers near the camera
function writeYatra(g, k, time) {
  if (!yj.on) return k;
  const dx = yj.dx, dz = yj.dz, nx = dz, nz = -dx;
  if (yj.mode === JM.FLY) {
    for (let i = 1; i < 40; i++) {           // marigold markers every 120 m along the way in
      const s = Math.round((Math.hypot(g.px - yj.sx, g.pz - yj.sz) / 120)) * 120 + i * 120; if (s > yj.len) break;
      const x = yj.sx + dx * s, z = yj.sz + dz * s, y = Math.max(drawnHeight(x, z) + 60, g.py - 10);
      orbAt(k++, x, y + Math.sin(time * 2 + i) * 0.6, z, 1.8, 4, [1, 0.5, 0.05], 1);
    }
    return k;
  }
  // track around the camera
  const cs = (camX - yj.sx) * dx + (camZ - yj.sz) * dz;
  for (let i = -30; i <= 30; i++) {
    const s = Math.floor(cs / 6) * 6 + i * 6; if (s < 0 || s > yj.len) continue;
    const x = yj.sx + dx * s, z = yj.sz + dz * s, y = jTrackY(s);
    beam(k++, x - nx * 1.4, y, z - nz * 1.4, x + nx * 1.4, y, z + nz * 1.4, 0.35, 0.18, 0.32, 0.28, 0.24);
    if (i % 5 === 0) { const gy = drawnHeight(x, z); if (y - gy > 1.5) beam(k++, x, gy - 1, z, x, y - 0.2, z, 1.6, 2.4, 0.55, 0.5, 0.45); }
  }
  const s0 = Math.max(0, cs - 180), s1 = Math.min(yj.len, cs + 180);
  for (let sd = -1; sd <= 1; sd += 2) for (let s = s0; s < s1; s += 30) {
    const a = s, b = Math.min(s1, s + 30);
    beam(k++, yj.sx + dx * a + nx * 0.75 * sd, jTrackY(a) + 0.15, yj.sz + dz * a + nz * 0.75 * sd, yj.sx + dx * b + nx * 0.75 * sd, jTrackY(b) + 0.15, yj.sz + dz * b + nz * 0.75 * sd, 0.08, 0.1, 0.55, 0.55, 0.58);
  }
  // the rake: an electric engine at the front, then 7 coaches of 22 m
  for (let c = 0; c < 8; c++) {
    const a = yj.s - c * 23, b = a - 21.5; if (b < -200) continue;
    const ya = jTrackY(a), yb = jTrackY(b), ax = yj.sx + dx * a, az = yj.sz + dz * a, bx = yj.sx + dx * b, bz = yj.sz + dz * b;
    if (Math.abs(ax - camX) + Math.abs(az - camZ) > 900) continue;
    carModel(c ? 'ecoach' : 'eloco', ax, ya + 0.2, az, bx, yb + 0.2, bz, COACH_BLUE);
    if (!c) sprite(k++, ax - dx * 1.1, ya + 3.82, az - dz * 1.1, 0.3, 1, 0.95, 0.8, 2 + env.night * 4);   // headlight
  }
  // at a halt: a platform with a chai stall
  if (yj.wait > 0) {
    const s = yj.s - 40, x = yj.sx + dx * s + nx * 5.5, z = yj.sz + dz * s + nz * 5.5, y = jTrackY(s);
    beam(k++, x - dx * 60, y + 0.5, z - dz * 60, x + dx * 60, y + 0.5, z + dz * 60, 5, 1, 0.6, 0.57, 0.52);
    beam(k++, x, y + 1, z, x, y + 3.5, z, 1.2, 1.2, 0.95, 0.75, 0.2);
    sprite(k++, x, y + 3.9, z, 0.3, 1, 0.6, 0.2, 1.5);
  }
  return k;
}
