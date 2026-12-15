// ---- Kashi gameplay: the ghat yatra (visit all eight ghats), the evening Ganga aarti at Dashashwamedh with a
// diya floated on the river, and kites (patang) drifting over the old city to catch on the wing. ----
const KT_N = 12, DY_N = 10;
const kashi = {
  ghats: 0, ghatsDone: false, aartiNight: -1, day: 0, lastHour: 16,
  kx: new Float64Array(KT_N), ky: new Float64Array(KT_N), kz: new Float64Array(KT_N), kalive: new Uint8Array(KT_N), kcol: new Uint8Array(KT_N),
  dx: new Float64Array(DY_N), dz: new Float64Array(DY_N), dt: new Float64Array(DY_N), dn: 0,
  hint: '', kites: 0,
};
const KITE_COL = [[1, 0.2, 0.25], [1, 0.75, 0.1], [0.2, 0.55, 1], [0.15, 0.75, 0.35], [0.95, 0.3, 0.85], [1, 0.5, 0.1]];
function kashiReset() { kashi.ghats = 0; kashi.ghatsDone = false; kashi.aartiNight = -1; kashi.kalive.fill(0); kashi.dn = 0; kashi.dt.fill(0); kashi.hint = ''; kashi.kites = 0; }
const inKashi = g => g.px < -25000 && g.px > -80000;
const aartiTime = () => env.hour >= 18 && env.hour < 21.5;
function dashashwamedh() { return ghatTop(0) + 30; }

function kashiStep(g, r, dt) {
  kashi.hint = '';
  if (env.hour < kashi.lastHour - 12) kashi.day++;          // the clock wrapped past midnight
  kashi.lastHour = env.hour;
  if (!inKashi(g)) return;
  // the river is too deep to wade: a boatman rows you to the nearest bank
  if (!yj.on && (g.state === 'walking' || g.state === 'landed') && Math.abs(g.px - kashiGX(g.pz)) < KASHI.hw - 1 && g.py - drawnHeight(g.px, g.pz) < 1.9 && !(g.air > 0)) {
    const d = g.px - kashiGX(g.pz);
    g.px = kashiGX(g.pz) + (d < 0 ? -KASHI.hw - 30 : KASHI.hw + 12); g.py = drawnHeight(g.px, g.pz) + 1.2;
    award(r, 0, d < 0 ? 'A boatman rows you to the ghat' : 'A boatman rows you to the sand bank'); r.ev |= EV.GATE;
  }
  const ground = drawnHeight(g.px, g.pz), low = g.state === 'walking' || g.state === 'vehicle' || g.py - ground < 70;
  // ghat yatra: pass each of the eight ghats on foot, by bike or flying low along the steps
  if (!kashi.ghatsDone && low) {
    let near = -1, nd = 1e9;
    for (let i = 0; i < GHATS.length; i++) {
      if (kashi.ghats & (1 << i)) continue;
      const z = GHATS[i][1], d = Math.hypot(ghatTop(z) + 20 - g.px, z - g.pz);
      if (d < nd) { nd = d; near = i; }
    }
    if (near >= 0 && nd < 60) {
      kashi.ghats |= 1 << near;
      let n = 0; for (let i = 0; i < GHATS.length; i++) n += (kashi.ghats >> i) & 1;
      award(r, 250, GHATS[near][0] + ' Ghat · ' + n + ' of ' + GHATS.length); r.ev |= EV.GATE; r.coins += 2;
      if (n === GHATS.length) { kashi.ghatsDone = true; award(r, 1500, 'Ghat yatra complete · Assi to Raj Ghat'); r.ev |= EV.PLACE; r.coins += 20; flashFx(r, 0.5, 1, 0.8, 0.4); }
    } else if (near >= 0) kashi.hint = '🛕 Ghat yatra: ' + GHATS[near][0] + ' Ghat ' + (nd > 999 ? (nd / 1000).toFixed(1) + ' km' : Math.round(nd) + ' m');
  }
  // Ganga aarti at Dashashwamedh: in the evening, on foot, float a diya on the river
  const ax = dashashwamedh(), ad = Math.hypot(ax - g.px, g.pz);
  if (g.state === 'walking' && ad < 110) {
    if (aartiTime() && kashi.aartiNight !== kashi.day) {
      kashi.hint = '🪔 The Ganga aarti has begun · E to float a diya on the river';
      if (r.interact) {
        r.interact = false; kashi.aartiNight = kashi.day;
        for (let i = 0; i < DY_N; i++) { kashi.dx[i] = kashiGX(0) - KASHI.hw + 4 + Math.random() * 6; kashi.dz[i] = (Math.random() - 0.5) * 16; kashi.dt[i] = 0.01 + i * 0.6; }
        award(r, 800, 'Diya offered to Ma Ganga · Har Har Gange'); r.ev |= EV.SHRINE; r.coins += 10;
        spray(r, 14, g.px, g.py + 1, g.pz, 3, 3, 1, 0.8, 0.3, 0.12, -0.6); flashFx(r, 0.3, 1, 0.75, 0.3);
      }
    } else if (!aartiTime()) kashi.hint = '🪔 The Ganga aarti is at 6 pm on this ghat · N skips 3 hours';
  }
  for (let i = 0; i < DY_N; i++) if (kashi.dt[i] > 0) { kashi.dt[i] += dt; kashi.dz[i] += dt * 0.7; kashi.dx[i] += dt * 0.35; if (kashi.dt[i] > 160) kashi.dt[i] = 0; }
  // kites over the city: catch them on the wing
  if (g.state === 'flying') {
    const fx = Math.sin(g.heading), fz = Math.cos(g.heading);
    for (let i = 0; i < KT_N; i++) {
      if (!kashi.kalive[i]) {
        const a = (Math.random() - 0.5) * 1.6, d = 160 + Math.random() * 380, x = g.px + Math.sin(g.heading + a) * d, z = g.pz + Math.cos(g.heading + a) * d;
        if (x > kashiGX(z) - KASHI.hw - 60) continue;              // only over the city side
        kashi.kx[i] = x; kashi.kz[i] = z; kashi.ky[i] = Math.max(drawnHeight(x, z) + 50, g.py + (Math.random() - 0.6) * 40);
        kashi.kalive[i] = 1; kashi.kcol[i] = (Math.random() * KITE_COL.length) | 0;
        continue;
      }
      const dx = kashi.kx[i] - g.px, dy = kashi.ky[i] - g.py, dz = kashi.kz[i] - g.pz;
      if (dx * dx + dy * dy + dz * dz < 81) {
        kashi.kalive[i] = 0; kashi.kites++; award(r, 150, 'Patang caught! · ' + kashi.kites); r.coins += 2; r.ev |= EV.RING;
        const c = KITE_COL[kashi.kcol[i]]; spray(r, 8, g.px, g.py, g.pz, 4, 3, c[0], c[1], c[2], 0.3, 2);
      } else if (dx * fx + dz * fz < -80 || dx * dx + dz * dz > 700 * 700) kashi.kalive[i] = 0;
    }
  } else kashi.kalive.fill(0);
}

function writeKashi(g, k, time) {
  if (!inKashi(g)) return k;
  // kites: a diamond with a tail, swaying on the breeze
  for (let i = 0; i < KT_N; i++) {
    if (!kashi.kalive[i]) continue;
    const c = KITE_COL[kashi.kcol[i]], x = kashi.kx[i] + Math.sin(time * 1.3 + i) * 1.5, y = kashi.ky[i] + Math.sin(time * 2.1 + i * 2) * 1.2, z = kashi.kz[i];
    beam(k++, x, y - 1.2, z, x, y + 1.2, z, 1.6, 0.08, c[0], c[1], c[2]);
    beam(k++, x - 1.1, y + 0.2, z, x + 1.1, y + 0.2, z, 0.5, 0.08, c[0], c[1], c[2]);
    beam(k++, x, y - 1.2, z, x + Math.sin(time * 3 + i) * 0.6, y - 3.4, z, 0.12, 0.05, 1, 1, 1);
  }
  const night = env.night;
  // the aarti: priests on the seven platforms swing tall many-flamed lamps in slow circles
  if (aartiTime() && Math.abs(g.pz) < 2500 && Math.abs(dashashwamedh() - g.px) < 2500) {
    for (let p = 0; p < 7; p++) {
      const z = -30 + p * 10, x = kashiGX(z) - KASHI.hw - 6, y = KASHI.wl + 16 * smoothstep(-KASHI.hw, -KASHI.hw - 70, -KASHI.hw - 6) + 0.8;
      const a = time * 1.4 + p * 0.3, lx = x + Math.cos(a) * 1.1, ly = y + 2.2 + Math.sin(a) * 1.1;
      for (let f = 0; f < 5; f++) sprite(k++, lx + (f - 2) * 0.18, ly + Math.abs(f - 2) * -0.18 + 0.4, z, 0.2, 1, 0.5, 0.12, 1.6 + night);
      putActor(k++, x, y, z, 4, x, y + 1.7, z, 0.35, 0.95, 0.75, 0.5, 0, 0.35, 0);   // the priest in white and saffron
    }
  }
  // floating diyas drift downstream
  for (let i = 0; i < DY_N; i++) if (kashi.dt[i] > 0) sprite(k++, kashi.dx[i], KASHI.wl + 0.25, kashi.dz[i], 0.22 + 0.04 * Math.sin(time * 8 + i), 1, 0.55, 0.15, 2.2);
  // the golden shikhara and the ghat-top lamps glow at night: Kashi, city of light
  if (night > 0.15) for (let i = 0; i < GHATS.length; i++) {
    const z = GHATS[i][1];
    for (let j = -3; j <= 3; j++) { const zz = z + j * 18; sprite(k++, kashiGX(zz) - KASHI.hw - 74, KASHI.wl + 17.5, zz, 0.3, 1, 0.55, 0.2, 1.8 * night); }
  }
  return k;
}
