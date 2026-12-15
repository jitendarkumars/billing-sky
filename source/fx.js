// ---- small effects that make motion felt: footprints, hoof prints and tyre tracks pressed into the ground, exhaust from every
// engine, dust, snow and spray thrown up behind you, and kites over the plains. DOM-free: fxStepTrails lays them, writeFx draws ----
const MARK_N = 230, SMOKE_N = 180;
const FXS = { SOIL: 0, SAND: 1, SNOW: 2, ICE: 3, HARD: -1 };   // what is underfoot (HARD: roads, floors and water keep no mark)
const fx = {
  // marks: kind 4 a print, 5 a length of track; age in seconds, life how long it lasts
  mk: new Uint8Array(MARK_N), mx: new Float64Array(MARK_N), my: new Float64Array(MARK_N), mz: new Float64Array(MARK_N), mh: new Float32Array(MARK_N), mw: new Float32Array(MARK_N), ml: new Float32Array(MARK_N),
  msx: new Float32Array(MARK_N), msz: new Float32Array(MARK_N), mm: new Float32Array(MARK_N), mc: new Uint8Array(MARK_N), ma: new Float32Array(MARK_N), age: new Float32Array(MARK_N), life: new Float32Array(MARK_N), mi: 0,
  // smoke, dust, spray and flame: it stays in the world where it was let go, spreads, and drifts off with the wind
  sx: new Float64Array(SMOKE_N), sy: new Float64Array(SMOKE_N), sz: new Float64Array(SMOKE_N), vx: new Float32Array(SMOKE_N), vy: new Float32Array(SMOKE_N), vz: new Float32Array(SMOKE_N), st: new Float32Array(SMOKE_N), sl: new Float32Array(SMOKE_N),
  ss: new Float32Array(SMOKE_N), sg: new Float32Array(SMOKE_N), sa: new Float32Array(SMOKE_N), sc: new Float32Array(SMOKE_N * 3), sk: new Uint8Array(SMOKE_N), si: 0,
  step: 0, foot: 0, rides: new Map(), n: 0,
};
function fxReset() { fx.mk.fill(0); fx.sl.fill(0); fx.rides.clear(); }
function fxSurf(x, z) {
  if (iceAt(x, z) >= 0) return FXS.ICE;
  if (roadDist(x, z) < 4.5 || (typeof waterAt === 'function' && waterAt(x, z))) return FXS.HARD;
  return snowAt(x, z) ? FXS.SNOW : desertAt(x, z) ? FXS.SAND : FXS.SOIL;
}
const FX_DUST = [[0.6, 0.5, 0.38], [0.95, 0.82, 0.6], [0.95, 0.97, 1], [0.95, 0.97, 1]];
const FX_DEEP = [0.5, 0.85, 1, 0.6];   // how strongly each ground keeps a mark: firm soil, sand, snow, ice
function fxMark(kind, x, z, yaw, hw, hl, m, surf, shape, life) {
  const i = fx.mi; fx.mi = (i + 1) % MARK_N; const e = Math.max(0.15, hl);
  fx.mk[i] = kind; fx.mx[i] = x; fx.mz[i] = z; fx.my[i] = drawnHeight(x, z); fx.mh[i] = yaw; fx.mw[i] = hw; fx.ml[i] = hl; fx.mm[i] = m;
  fx.msx[i] = (drawnHeight(x + e, z) - drawnHeight(x - e, z)) / (2 * e); fx.msz[i] = (drawnHeight(x, z + e) - drawnHeight(x, z - e)) / (2 * e);
  fx.mc[i] = (surf === FXS.ICE ? FXS.SNOW : surf) + 4 * shape; fx.ma[i] = Math.min(1, FX_DEEP[surf] * (surf === FXS.SOIL ? 1 + env.rain * 0.6 : 1)); fx.age[i] = 0; fx.life[i] = life;   // wet earth takes a deeper print
}
// let go of some smoke: where, how fast it leaves, its size and how far it spreads, seconds it lasts, colour, thickness
// vehicles' smoke, dust and steam: fewer puffs (FX_VEH_RATE) and each one fainter (fxSmokeK, set while a vehicle smokes)
const FX_VEH_RATE = 0.4;
let fxSmokeK = 1;
function fxSmoke(x, y, z, vx, vy, vz, size, grow, life, c, al, kind) {
  al *= fxSmokeK;
  const i = fx.si; fx.si = (i + 1) % SMOKE_N; fx.sx[i] = x; fx.sy[i] = y; fx.sz[i] = z; fx.vx[i] = vx; fx.vy[i] = vy; fx.vz[i] = vz; fx.st[i] = 0; fx.sl[i] = life; fx.ss[i] = size; fx.sg[i] = grow; fx.sa[i] = al; fx.sk[i] = kind || 2;
  const j = 0.92 + Math.random() * 0.16; fx.sc[i * 3] = c[0] * j; fx.sc[i * 3 + 1] = c[1] * j; fx.sc[i * 3 + 2] = c[2] * j;
}
const fxR = a => (Math.random() - 0.5) * a;
const FX_GREY = [0.62, 0.63, 0.67], FX_DARK = [0.2, 0.19, 0.19], FX_WHITE = [0.93, 0.95, 0.98], FX_FIRE = [1.5, 0.55, 0.1];
// one thing on wheels, blades, runners, hooves or engines. o: px, py, pz, heading, roll, pitch, vspd; kind a VEH, or 'jeep'
function fxRide(o, kind, dt, boost) { fxSmokeK = 0.65; try { fxRideCore(o, kind, dt, boost); } finally { fxSmokeK = 1; } }
function fxRideCore(o, kind, dt, boost) {
  let R = fx.rides.get(o); if (!R || R.kind !== kind) { R = { kind, x: o.px, y: o.py, z: o.pz, v: 0, m: 0, done: 0, e: 0, d: 0, step: 0, load: 0 }; fx.rides.set(o, R); }
  R.seen = fx.n;
  const dx = o.px - R.x, dy = o.py - R.y, dz = o.pz - R.z, L = Math.hypot(dx, dz); R.x = o.px; R.y = o.py; R.z = o.pz;
  if (L > 12) { R.done = R.m; return; }   // moved by the game, not driven
  const v = L / Math.max(dt, 1e-3), acc = (v - R.v) / Math.max(dt, 1e-3); R.v = v;
  R.load += (Math.max(0, Math.min(1, 0.12 + acc * 0.1 + v * 0.008 + (boost ? 0.6 : 0))) - R.load) * Math.min(1, dt * 5);   // how hard the engine is working
  const jeep = kind === 'jeep', bike = kind === VEH.BIKE, ski = kind === VEH.SKI, skate = kind === VEH.SKATE, beastR = kind === VEH.YAK, sh = Math.sin(o.heading), ch = Math.cos(o.heading);
  const down = jeep || bike || ski || skate || beastR ? o.py - (beastR ? rideH(o.px, o.pz) : 1.2) - drawnHeight(o.px, o.pz) < 0.35 && !(o.air > 0) : false;
  if (down) {
    const s = fxSurf(o.px, o.pz);
    if (beastR) {   // four feet, one print each quarter of the gait
      const n = Math.floor((o.walkPhase || 0) / (Math.PI / 2)); if (n !== R.step) { R.step = n; if (s >= 0 && v > 0.2) { const q = ((n % 4) + 4) % 4, side = q % 2 ? 0.24 : -0.24, f = q === 1 || q === 2 ? 0.65 : -0.65, cam = desertAt(o.px, o.pz); fxMark(4, o.px + sh * f + ch * side, o.pz + ch * f - sh * side, o.heading, cam ? 0.11 : 0.075, cam ? 0.13 : 0.085, 0, s, cam ? 3 : 2, 70); } }
    } else {
      R.m += L; const len = Math.min(1.5, 0.45 + v * 0.03);
      if (R.m - R.done > len && v > 0.3) {
        const l = R.m - R.done, yaw = Math.atan2(dx, dz), yx = Math.sin(yaw), yz = Math.cos(yaw), bx = o.px - yx * l / 2, bz = o.pz - yz * l / 2, m0 = (R.done + l / 2) % 90; R.done = R.m;
        if (s >= 0 && !(s === FXS.ICE && !skate)) {
          if (bike) fxMark(5, bx - sh * 0.62, bz - ch * 0.62, yaw, 0.065, l / 2, m0, s, 0, 55);
          else for (const e of [-1, 1]) { const w = jeep ? 0.72 : ski ? 0.13 : 0.12; fxMark(5, bx + ch * w * e, bz - sh * w * e, yaw, jeep ? 0.12 : ski ? 0.06 : 0.018, l / 2, m0, s, jeep ? 3 : ski ? 1 : 2, 50); }
        }
      }
      // what the wheels or edges throw up: dust when it is dry, spray in the rain, powder on snow. Little on a road
      const turn = Math.min(1, Math.abs(o.roll || 0) * 3), wet = env.rain > 0.25 && s !== FXS.SNOW && s !== FXS.ICE, k = Math.max(0, v - (skate ? 5 : 4)) / 14 * (s === FXS.HARD ? (wet ? 0.5 : 0.08) : s === FXS.SOIL && !wet ? 0.65 : 1) * (skate || ski ? 0.25 + turn : 1);
      R.d += dt * Math.min(34, k * 24) * FX_VEH_RATE; for (; R.d > 1; R.d--) {
        const c = wet ? [0.72, 0.75, 0.78] : FX_DUST[Math.max(0, s)], e = jeep ? (Math.random() < 0.5 ? -0.7 : 0.7) : 0, b = jeep ? 1.5 : ski || skate ? 0.2 : 0.75;
        fxSmoke(o.px - sh * b + ch * e, o.py - 1.12, o.pz - ch * b - sh * e, sh * v * 0.2 + fxR(1.6), 0.6 + Math.random() * (wet ? 1.8 : 1), ch * v * 0.2 + fxR(1.6), wet ? 0.1 : 0.22, wet ? 0.5 : 1.7, wet ? 0.45 : 1.6, c, (wet ? 0.35 : 0.55) * Math.min(1, 0.4 + k), 2);
      }
    }
  }
  // the exhaust: a light blue-grey haze that thickens as the engine works, and spits flame on the booster
  const at = (x, y, z) => vbody(o, x, y, z), puffs = (rate, fn) => { R.e += dt * rate * FX_VEH_RATE; for (; R.e > 1; R.e--) fn(); };
  if (bike || jeep) puffs(12 + R.load * 40, () => {
    const p = jeep ? at(-0.55, -0.82, -2.05) : at(0.19, -0.23, -0.92), f = Math.random() * L, x = p[0] - sh * f, z = p[2] - ch * f, y = p[1];
    fxSmoke(x, y, z, -sh * 1.6 + dx / Math.max(dt, 1e-3) * 0.25 + fxR(0.3), 0.25 + Math.random() * 0.3, -ch * 1.6 + dz / Math.max(dt, 1e-3) * 0.25 + fxR(0.3), jeep ? 0.11 : 0.085, 0.7, 0.8 + Math.random() * 0.6, R.load > 0.75 && Math.random() < 0.4 ? FX_DARK : FX_GREY, 0.3 + R.load * 0.35, 2);
    if (boost && Math.random() < 0.6) fxSmoke(x, y, z, dx / dt * 0.85 - sh * 3, 0.1, dz / dt * 0.85 - ch * 3, 0.07, 0.12, 0.12, FX_FIRE, 0.9, 6);
  });
  else if (kind === VEH.HELI) {
    const h = o.py - 1.04 - floorAt(o.px, o.pz, o.py - 1.04, true);
    puffs(16, () => { const p = at(0, 1.2, -2.35); fxSmoke(p[0], p[1], p[2], dx / dt * 0.5 - sh * 4, -0.8, dz / dt * 0.5 - ch * 4, 0.16, 1, 0.7, FX_GREY, 0.32, 2); });
    // low down the rotor blows the ground out from under you in a ring
    if (h < 16 && Math.abs(o.rotorV === undefined ? 1 : o.rotorV) > 0.1) { const s = fxSurf(o.px, o.pz), k = (1 - h / 16) * (s === FXS.HARD ? 0.15 : 1) * (env.rain > 0.3 && s < 2 ? 0.3 : 1); R.d += dt * 90 * k * FX_VEH_RATE; for (; R.d > 1; R.d--) { const a = Math.random() * 6.283, r = 3 + Math.random() * 3, x = o.px + Math.cos(a) * r, z = o.pz + Math.sin(a) * r; fxSmoke(x, drawnHeight(x, z) + 0.3, z, Math.cos(a) * 9, 0.8, Math.sin(a) * 9, 0.8, 3.4, 1.4, FX_DUST[Math.max(0, s)], 0.25 + 0.4 * k, 2); } }
  } else if (kind === VEH.JET) {
    const up = o.py - 1.2 - floorAt(o.px, o.pz, o.py - 1.2, true); if (up > 0.15) puffs(34, () => { const p = at(Math.random() < 0.5 ? -0.16 : 0.16, -1.25, -0.31); fxSmoke(p[0], p[1], p[2], dx / dt * 0.4 + fxR(0.5), -6, dz / dt * 0.4 + fxR(0.5), 0.15, 1.1, 1.1, [0.88, 0.88, 0.9], 0.55, 2); });
  } else if (kind === VEH.BOAT && !o.craft) {
    puffs(7 + R.load * 12, () => { const p = at(0.1, -0.35, -3.4); fxSmoke(p[0], p[1], p[2], dx / dt * 0.2, 0.3, dz / dt * 0.2, 0.1, 0.8, 0.9, FX_GREY, 0.14 + R.load * 0.14, 2); });
    R.d += dt * Math.min(62, v * 2.8); for (; R.d > 1; R.d--) {   // the wake: white water off the propeller and both sides of the hull
      const q = Math.random(), e = q < 0.4 ? 0 : q < 0.7 ? -1 : 1, b = e ? -0.4 : -3.5; const p = at(e * 1.15, -0.85, b);
      fxSmoke(p[0], p[1], p[2], ch * e * 2.6 + fxR(0.8), e ? 0.5 : 0.7 + v * 0.04, -sh * e * 2.6 + fxR(0.8), e ? 0.3 : 0.45, e ? 0.9 : 1.5, e ? 1.8 : 2, FX_WHITE, e ? 0.65 : 0.7, 2);
    }
  } else if (kind === VEH.PLANE) puffs(16 + 44 * (o.thr || 0), () => { const p = at(Math.random() < 0.5 ? -4.6 : 4.6, -0.92, -0.6 - Math.random() * L), hi = o.py - altOffset(o.px, o.pz) > 5200; fxSmoke(p[0], p[1], p[2], -sh * 14 + dx / dt * 0.1, 0, -ch * 14 + dz / dt * 0.1, 0.45, hi ? 1.8 : 1.1, hi ? 2.6 : 0.8, hi ? FX_WHITE : FX_GREY, (hi ? 0.5 : 0.28) * (0.3 + 0.7 * (o.thr || 0)), 2); });
  else if (kind === VEH.TRAIN) {   // four beats to a turn of the wheels: dark smoke pulling away, white steam rolling along
    R.m += L; const cx = o.tx + 2.2, beat = 0.66; R.e += (v < 0.4 ? dt * 1.6 : L / beat) * FX_VEH_RATE * 1.5; R.e = Math.min(R.e, 3);
    for (; R.e > 1; R.e--) { const c = 0.9 - 0.55 * R.load; for (let j = 0; j < 2; j++) fxSmoke(cx, railY(cx) + 3.1 + j * 0.2, railZ(cx), dx / dt * 0.35 + fxR(0.5), 3 + R.load * 2 + j * 0.6, fxR(0.5), 0.24, 1.5, 2 + Math.random(), [c, c, c + 0.02], 0.45 + R.load * 0.25, 2); }
    if (v > 0.3 && Math.random() < dt * 5) { const s = Math.random() < 0.5 ? -1 : 1, x = o.tx + 1.6; fxSmoke(x, railY(x) + 0.5, railZ(x) + s * 0.8, dx / dt * 0.3, 0.3, s * 2.2, 0.15, 0.9, 0.8, FX_WHITE, 0.4, 2); }   // steam from the cylinders
    if (boost && Math.random() < dt * 30) fxSmoke(cx, railY(cx) + 3.1, railZ(cx), dx / dt * 0.8, 4, 0, 0.12, 0.15, 0.25, FX_FIRE, 0.9, 6);
  }
}
function fxStepTrails(g, dt) {
  if (!(dt > 0)) return;
  fx.n++;
  for (let i = 0; i < MARK_N; i++) if (fx.mk[i] && (fx.age[i] += dt * (1 + env.rain * 2)) > fx.life[i]) fx.mk[i] = 0;   // rain washes marks away sooner
  const drag = Math.exp(-dt * 2.2);
  for (let i = 0; i < SMOKE_N; i++) {
    if (fx.sl[i] <= 0) continue;
    if ((fx.st[i] += dt) >= fx.sl[i]) { fx.sl[i] = 0; continue; }
    const wx = WIND.x * 0.5, wz = WIND.z * 0.5; fx.vx[i] = wx + (fx.vx[i] - wx) * drag; fx.vz[i] = wz + (fx.vz[i] - wz) * drag; fx.vy[i] = 0.25 + (fx.vy[i] - 0.25) * drag;
    fx.sx[i] += fx.vx[i] * dt; fx.sy[i] += fx.vy[i] * dt; fx.sz[i] += fx.vz[i] * dt;
  }
  // on foot: a print where each boot comes down (character.js plants it there), and a kick of dust at a run
  if (g.state === 'walking') {
    const n = Math.floor(g.walkPhase / Math.PI);
    if (n !== fx.step) {
      fx.step = n;
      if (!(g.air > 0) && g.onGnd !== false && Math.abs(g.walkV) > 0.25) {
        const v = Math.abs(g.walkV), s = fxSurf(g.px, g.pz), left = ((n % 2) + 2) % 2 === 0, run = smoothstep(2, 6, v), side = (left ? -1 : 1) * (0.095 - run * 0.03);
        const past = ((g.walkPhase % Math.PI) + Math.PI) % Math.PI / strideRate(v) * Math.sign(g.walkV), f = Math.min(0.6 * strideLen(v), 0.7) * Math.min(1, v / 0.9) * 0.46 - past + 0.06, sh = Math.sin(g.heading), ch = Math.cos(g.heading), x = g.px + sh * f + ch * side, z = g.pz + ch * f - sh * side;
        if (s >= 0 && s !== FXS.ICE) fxMark(4, x, z, g.heading + (left ? -0.12 : 0.12), 0.062, 0.155, 0, s, left ? 0 : 1, 90);
        if (v > (s === FXS.SNOW ? 3 : 6) && s !== FXS.HARD && s !== FXS.ICE && env.rain < 0.3) for (let j = 0; j < 2; j++) fxSmoke(x, drawnHeight(x, z) + 0.06, z, sh * v * 0.12 + fxR(0.8), 0.5 + Math.random() * 0.4, ch * v * 0.12 + fxR(0.8), 0.07, 0.5, 0.7, FX_DUST[s], 0.28, 2);
        fx.foot++;
      }
    }
  } else if (g.state === 'vehicle') fxRide(g, g.crewJeep && g.veh === VEH.BIKE ? 'jeep' : g.veh, dt, (g.boostT || 0) > 0);
  else if (g.state === 'flying' && g.boost > 0 && g.boostK > 1.5) {   // the glider's rocket booster: a trail of smoke left in the air
    const sh = Math.sin(g.heading), ch = Math.cos(g.heading); for (let j = 0; j < 2; j++) { const b = 3.4 + Math.random() * g.airspeed * dt; fxSmoke(g.px - sh * b, g.py - 0.3, g.pz - ch * b, fxR(1), fxR(0.6), fxR(1), 0.35, 1.6, 1.3, [0.86, 0.86, 0.88], 0.34, 2); }
  }
  if (typeof crew !== 'undefined' && crew.on && crew.mode === 'ai' && Math.hypot(crew.px - g.px, crew.pz - g.pz) < 150) fxRide(crew, 'jeep', dt, false);   // the crew's jeep on its way to you
  for (const [o, R] of fx.rides) if (R.seen !== fx.n) fx.rides.delete(o);
}
function writeFx(g, k, time) {
  const cx = typeof camX === 'undefined' ? g.px : camX, cz = typeof camZ === 'undefined' ? g.pz : camZ;
  for (let i = 0; i < MARK_N; i++) {
    if (!fx.mk[i] || Math.abs(fx.mx[i] - cx) > 75 || Math.abs(fx.mz[i] - cz) > 75) continue;
    const q = fx.age[i] / fx.life[i]; groundMark(fx.mk[i], fx.mx[i], fx.my[i] + 0.022, fx.mz[i], fx.mh[i], fx.mw[i], fx.ml[i], fx.msx[i], fx.msz[i], fx.mm[i], fx.mc[i], fx.ma[i] * Math.min(1, (1 - q) * 2.5));
  }
  for (let i = 0; i < SMOKE_N; i++) {
    if (fx.sl[i] <= 0) continue;
    const q = fx.st[i] / fx.sl[i], s = fx.ss[i] + fx.sg[i] * Math.sqrt(q), al = fx.sa[i] * (1 - q) * Math.min(1, 0.35 + q * 8);
    (fx.sk[i] === 6 ? flame : puff)(fx.sx[i], fx.sy[i], fx.sz[i], s, fx.sc[i * 3], fx.sc[i * 3 + 1], fx.sc[i * 3 + 2], al, i);
  }
  if (g.state === 'flying' && g.boost > 0 && g.boostK > 1.5) {   // the booster flame behind the harness
    const sh = Math.sin(g.heading), ch = Math.cos(g.heading), f = 0.85 + 0.15 * Math.sin(time * 40);
    for (let p = 0; p < 7; p++) { const b = 0.9 + p * 0.32 * f; flame(g.px - sh * b, g.py - 0.3, g.pz - ch * b, 0.3 - p * 0.03, 1.5 - p * 0.05, 0.62 - p * 0.06, 0.14, 0.95 - p * 0.1, p); }
  }
  // kites over the plains in the afternoon: diamonds on strings, tugging in the wind
  if (g.px < -25000 && env.night < 0.3) {
    const cx = Math.round(g.px / 400) * 400, cz = Math.round(g.pz / 400) * 400;
    const KC = [[1, 0.2, 0.3], [0.2, 0.5, 1], [1, 0.75, 0.1], [0.3, 0.85, 0.3], [0.9, 0.3, 0.9]];
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const x0 = cx + i * 400, z0 = cz + j * 400, hsh = Math.abs(Math.sin(x0 * 0.0071 + z0 * 0.0113) * 1e4) % 1;
      if (hsh > 0.35) continue;
      const gy = drawnHeight(x0, z0), sw = Math.sin(time * 1.3 + hsh * 20), kx = x0 + 25 + sw * 3, kz = z0 + 20, ky = gy + 45 + Math.sin(time * 0.9 + hsh * 9) * 4;
      const c = KC[(hsh * 50 | 0) % 5];
      beam(k++, kx, ky - 1.4, kz, kx, ky + 1.4, kz, 2.2, 0.08, c[0], c[1], c[2]);       // the diamond (a thin square on edge)
      beam(k++, kx, ky - 1.4, kz, kx + sw * 0.6, ky - 4, kz, 0.12, 0.12, c[0], c[1], c[2]);   // tail
      beam(k++, x0, gy + 1.2, z0, kx, ky - 1.2, kz, 0.03, 0.03, 0.9, 0.9, 0.9);          // string
    }
  }
  return k;
}
