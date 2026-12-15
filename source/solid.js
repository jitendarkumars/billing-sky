// ---- solid buildings: the landmark boxes become walls you bump into and floors you stand on. At build time the
// box list is tidied so every building can be reached: plinths and terraces get a flight of stairs on the side you
// arrive from (with a way cut through any wall behind it), and long walls get a gate. Tall buildings can be climbed
// from their wall with E to see the view. ----
const SOL = { n: 0, d: null, e: null, grid: new Map(), hi: new Map(), hint: '', block: -1, lean: false, w: [0, 0], p: [0, 0], q: [0, 0], o: [0, 0] };   // hi: the highest top in each square
const SOL_CELL = 24, SOL_R = 3.2;   // the widest body kept out of the walls (the helicopter)
// solid things drawn outside the landmark list (tree trunks, village houses, the monastery), added before solidProcess
const SOL_EXTRA = [];
// inst: 12-float instance records; trees (kind 2) get a trunk, boxes and gable roofs (kinds 0 and 1) are solid as drawn, flags are skipped
function solidAddInstances(inst, count) {
  for (let i = 0; i < count; i++) {
    const o = i * 12, kind = inst[o + 11];
    if (kind === 2) SOL_EXTRA.push([inst[o], inst[o + 1], inst[o + 2], 1.0, inst[o + 4] * 0.7, 1.0, 0, 0, 0, 0, 0]);
    else if (kind === 0 && inst[o + 4] > 1.5 || kind === 1) SOL_EXTRA.push([inst[o], inst[o + 1], inst[o + 2], inst[o + 3], inst[o + 4], inst[o + 5], inst[o + 6], 0, 0, 0, kind]);
  }
}
const solKey = (ix, iz) => ix * 73856093 ^ iz * 19349663;

// R: records [x, y, z, sx, sy, sz, rot, r, g, b, kind]; returns the records to draw (stairs and gates added)
function solidProcess(R) { return runAll(solidProcessJob(R)); }
function* solidProcessJob(R) {
  // a platform on sloping ground reaches down to the ground at its low side: no edge left hanging in the air to walk under
  const low = b => {
    if (b[10] >= 0.5 || b[11] || Math.min(b[3], b[5]) < 10 || b[4] < 0.5 || b[4] > 14 || b[1] > terrainHeight(b[0], b[2]) + 0.3) return b;
    const c = Math.cos(b[6]), s = Math.sin(b[6]); let lo = b[1];
    for (const u of [-0.5, 0, 0.5]) for (const v of [-0.5, 0, 0.5]) { const x = u * b[3], z = v * b[5]; lo = Math.min(lo, terrainHeight(b[0] + x * c - z * s, b[2] + x * s + z * c) - 0.5); }
    if (lo >= b[1] || lo < b[1] - 25) return b;
    const q = b.slice(); q[4] += b[1] - lo; q[1] = lo; return q;
  };
  { const A = new Array(R.length), F = R; yield* slices(F.length, 30000, (i, e) => { for (; i < e; i++) A[i] = low(F[i]); }); R = A; }
  const sac = typeof sacredMark === 'function' ? yield* sacredMarkJob(R) : null;   // no stairs up onto a temple's roof (aadar.js)
  const out = [], cuts = [];   // cuts: corridors through a plinth's walls [x, z, c, s, halfLen, halfW, floorY]
  const G = (x, z) => terrainHeight(x, z);
  yield* slices(R.length, 30000, (ri, end) => { for (; ri < end; ri++) {
    const b = R[ri], [x, y, z, sx, sy, sz, rot, cr, cg, cb, kind] = b;
    if (kind !== 0 || sac && sac[ri]) continue;
    const top = y + sy, h = top - G(x, z), m = Math.min(sx, sz);
    // a plinth or terrace you should be able to climb: stairs on the face that looks most toward -z (where you arrive)
    if (m >= 10 && h > 0.9 && h < 32 && h <= 0.55 * m) {
      const c = Math.cos(rot), s = Math.sin(rot);
      const faces = [[0, 1, sz / 2, sx], [0, -1, sz / 2, sx], [1, 0, sx / 2, sz], [-1, 0, sx / 2, sz]];   // local normal, distance, face length
      let best = faces[0], bz = 1e9;
      for (const f of faces) { let wz = f[0] * s + f[1] * c; if (roadDist(x + (f[0] * c - f[1] * s) * (f[2] + h), z + (f[0] * s + f[1] * c) * (f[2] + h)) < h + 6) wz += 3;   // not down onto a road
        if (wz < bz) { bz = wz; best = f; } }
      const nx = best[0] * c - best[1] * s, nz = best[0] * s + best[1] * c;   // outward normal in the world
      const fx = x + nx * best[2], fz = z + nz * best[2], wdt = Math.min(7, best[3] * 0.4), rise = 0.32, run = 0.5;
      const N = Math.ceil(h / rise);
      let placed = 0;
      const srot = Math.atan2(-nx, nz);
      for (let k = 0; k < N; k++) {
        const t = top - (k + 1) * rise + rise, px = fx + nx * (k + 0.5) * run, pz = fz + nz * (k + 0.5) * run, gy = G(px, pz);
        if (t < gy + 0.1 || roadDist(px, pz) < ROAD_W + wdt / 2 + 0.3 && k > 2) break;
        out.push([px, gy - 1, pz, wdt + k * 0.05, t - gy + 1, run + 0.04, srot, cr * 0.86, cg * 0.86, cb * 0.86, 0]);
        placed++;
      }
      // the way in: a corridor from the top of the stairs toward the middle
      // low temple platforms: only through the edge (where their walls stand), since deeper in are the shrines and halls
      // themselves; tall fort rocks keep a lane all the way up into the town on top
      const len = Math.min(h > 12 ? 120 : 16, best[2]);
      cuts.push([fx - nx * len / 2, fz - nz * len / 2, nx, nz, len / 2, wdt / 2 + 1.5, top, h > 12 ? 0 : 1, fx, fz, x, z]);
    }
  } });
  const near = new Map(), K = (i, j) => i * 100003 + j, none = [];   // the corridors by 128 m squares (a box in one is under 40 m, so its middle is at most 25 m outside)
  for (const C of cuts) { const r = C[4] + C[5] + 25; for (let i = Math.floor((C[0] - r) / 128); i <= Math.floor((C[0] + r) / 128); i++) for (let j = Math.floor((C[1] - r) / 128); j <= Math.floor((C[1] + r) / 128); j++) { const k = K(i, j), L = near.get(k); if (L) L.push(C); else near.set(k, [C]); } }
  yield* slices(R.length, 20000, (ri, end) => { for (; ri < end; ri++) {
    const b = R[ri], [x, y, z, sx, sy, sz, rot, cr, cg, cb, kind] = b;
    // anything standing in a corridor (walls, bastions, houses) is left out, so the way through is open
    let cut = false;
    if (Math.max(sx, sz) < 40) for (const C of near.get(K(Math.floor(x / 128), Math.floor(z / 128))) || none) {
      const dx = x - C[0], dz = z - C[1], along = dx * C[2] + dz * C[3], across = -dx * C[3] + dz * C[2];
      if (!(Math.abs(along) < C[4] + 2 && Math.abs(across) < C[5] + Math.min(sx, sz) * 0.5 && y < C[6] + 3 && y + sy > C[6] + 0.8)) continue;
      // on a low platform only what reaches its edge (a wall, a railing) is opened up; a shrine standing inside stays
      if (Math.hypot(x - C[10], z - C[11]) < Math.max(sx, sz) * 0.5 + 10) continue;   // the main shrine at the platform's heart always stays
      if (C[7] && ((x - C[8]) * -C[2] + (z - C[9]) * -C[3]) - Math.max(sx, sz) * 0.5 > 2) continue;
      cut = true; break;
    }
    if (cut) continue;
    const top = y + sy, h = top - terrainHeight(x, z), L = Math.max(sx, sz), T = Math.min(sx, sz);
    if (kind === 0 && L >= 30 && T <= 8 && h >= 2.2 && y - terrainHeight(x, z) < 2.2) {   // a long wall (not a bridge you can walk under): open a gate in the middle, with pillars and a lintel
      const alongX = sx >= sz, c = Math.cos(rot), s = Math.sin(rot), gap = 7, half = (L - gap) / 2;
      const ax = alongX ? c : -s, az = alongX ? s : c;
      for (const sg of [-1, 1]) {
        const o = gap / 2 + half / 2;
        out.push([x + ax * o * sg, y, z + az * o * sg, alongX ? half : sx, sy, alongX ? sz : half, rot, cr, cg, cb, 0]);
        const p = gap / 2 + 0.9;
        out.push([x + ax * p * sg, y, z + az * p * sg, alongX ? 1.8 : T + 1, sy + 1.5, alongX ? T + 1 : 1.8, rot, cr * 0.9, cg * 0.9, cb * 0.9, 0]);
      }
      if (h >= 5.5) out.push([x, top - 1.6, z, alongX ? gap + 1 : T + 0.6, 2.2, alongX ? T + 0.6 : gap + 1, rot, cr * 0.92, cg * 0.92, cb * 0.92, 0]);
      continue;
    }
    out.push(b);
  } });
  if (typeof mdlPrune === 'function') mdlPrune(out, R); yield;
  yield* solidBuildJob(SOL_EXTRA.length ? out.concat(SOL_EXTRA) : out);
  return out;
}

// Every solid is a block that may narrow toward its top: D = [x, z, cos, sin, half x, half z, base, top], E = [half x and half z
// at the top, flags]. A house is a plain box, a gable roof narrows to its ridge, a spire to a point, a dome is a few slices.
// Flags: 1 round, 2 narrows, 4 too steep to stand on, 8 thin (a post or trunk: it stops you on foot, not in the air)
const SOL_STEEP = 1.2;
// leaves, reeds and spray are not walls: the trees of models.js, and any spire painted green or the blue-white of water
const solSoft = b => (b[11] ? /^(tree|palm|pine|cypress|snakeboat)$/.test(MDL.names[(MDL.list[Math.abs(b[11]) - 1] || [-1])[0]]) : (b[8] > b[7] * 1.08 && b[8] > b[9] * 1.08) || b[9] > b[7] + 0.04 && (b[7] > 0.85 || b[4] < 1.5));
function solidBuild(list) { runAll(solidBuildJob(list)); }
function* solidBuildJob(list) {
  const N = [], has = typeof MDL !== 'undefined', own = new Uint8Array(has ? MDL.list.length + 1 : 1);   // N: [x, base, z, sx, h, sz, turn, half x at the top, half z at the top, flags]
  yield* slices(list.length, 40000, (q, end) => { for (; q < end; q++) {
    const b = list[q], id = Math.abs(b[11] || 0), e = id && has ? MDL.list[id - 1] : null, k = b[10];
    if (id) { if (own[id]) continue; if (e && mdlSolids(e, N)) { own[id] = 1; continue; } }   // solid in the shape it is drawn
    if (k > 2.5 || !(b[4] > 0.3) || !(Math.min(b[3], b[5]) > 0.25)) continue;
    if (k < 0.5) N.push([b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[3] / 2, b[5] / 2, 0]);
    else if (k < 1.5) N.push([b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[3] / 2, 0, 2]);
    else if (has && !solSoft(b)) N.push([b[0], b[1], b[2], b[3], b[4], b[5], b[6], 0, 0, 2]);
  } });
  if (has) { const had = new Uint8Array(MDL.list.length + 1); for (const b of list) if (b[11]) had[Math.abs(b[11])] = 1; MDL.list.forEach((e, i) => { if (e && !had[i + 1]) mdlSolids(e, N, true); }); }   // models placed without any boxes
  yield; const sac = typeof sacredMark === 'function' ? yield* sacredMarkJob(N) : null;   // the roofs nobody stands on (aadar.js)
  const D = new Float32Array(N.length * 8), E = new Float32Array(N.length * 3), grid = new Map(), tops = new Map();   // built aside, then swapped in whole: the walls in use stay as they are until then
  yield* slices(N.length, 30000, (i, end) => { for (; i < end; i++) {
    const b = N[i], o = i * 8, q = i * 3, hx = b[3] / 2, hz = b[5] / 2; let f = b[9];
    if ((f & 2) && b[4] > SOL_STEEP * Math.max(hx - b[7], hz - b[8])) f |= 4;
    if (Math.max(hx, hz) < 0.45) f |= 8;
    D[o] = b[0]; D[o + 1] = b[2]; D[o + 2] = Math.cos(b[6]); D[o + 3] = Math.sin(b[6]);
    D[o + 4] = hx; D[o + 5] = hz; D[o + 6] = b[1]; D[o + 7] = b[1] + b[4];
    E[q] = b[7]; E[q + 1] = b[8]; E[q + 2] = f;
    const m = f & 8 ? 0.5 : SOL_R, c = Math.abs(D[o + 2]), s = Math.abs(D[o + 3]), rx = hx * c + hz * s + m, rz = hx * s + hz * c + m;   // and a body's width round it
    for (let ix = Math.floor((b[0] - rx) / SOL_CELL); ix <= Math.floor((b[0] + rx) / SOL_CELL); ix++)
      for (let iz = Math.floor((b[2] - rz) / SOL_CELL); iz <= Math.floor((b[2] + rz) / SOL_CELL); iz++) {
        const k = solKey(ix, iz); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(i);
        if (!(f & 8) && !(tops.get(k) >= D[o + 7])) tops.set(k, D[o + 7]);
      }
  } });
  SOL.sac = sac; SOL.n = N.length; SOL.d = D; SOL.e = E; SOL.grid = grid; SOL.hi = tops;
}
const solCell = (x, z) => SOL.grid.get(solKey(Math.floor(x / SOL_CELL), Math.floor(z / SOL_CELL)));
// the top of solid i at a point of its own frame, or -1e9 outside it. SOL.lean: the point is on a side too steep to stand on
function solTop(i, lx, lz) {
  const D = SOL.d, E = SOL.e, o = i * 8, q = i * 3, f = E[q + 2], hx = D[o + 4], hz = D[o + 5];
  SOL.lean = false; lx = Math.abs(lx); lz = Math.abs(lz);
  if (lx > hx || lz > hz) return -1e9;
  if (!f || f === 8) return D[o + 7];
  let t = 0;
  if (f & 1) { const r = Math.hypot(lx / hx, lz / hz), s = E[q] / hx; if (r > 1) return -1e9; if (r > s) t = (r - s) / (1 - s); }
  else { if (lx > E[q]) t = (lx - E[q]) / (hx - E[q]); if (lz > E[q + 1]) t = Math.max(t, (lz - E[q + 1]) / (hz - E[q + 1])); }
  SOL.lean = t > 0 && (f & 4) > 0;
  return D[o + 7] - (D[o + 7] - D[o + 6]) * t;
}
// how far out solid i reaches at height y, into SOL.w
function solWide(i, y) {
  const D = SOL.d, E = SOL.e, o = i * 8, q = i * 3;
  if (!(E[q + 2] & 2)) { SOL.w[0] = D[o + 4]; SOL.w[1] = D[o + 5]; return; }
  const t = Math.max(0, Math.min(1, (y - D[o + 6]) / (D[o + 7] - D[o + 6])));
  SOL.w[0] = D[o + 4] + (E[q] - D[o + 4]) * t; SOL.w[1] = D[o + 5] + (E[q + 1] - D[o + 5]) * t;
}
// highest floor under (x, z) you can step onto from feet height, or -1e9; SOL.block = a solid in the way (or -1). fly: ignore posts and trunks
function solidAt(x, z, feet, fly) {
  SOL.block = -1;
  if (!SOL.n) return -1e9;
  const a = solCell(x, z);
  if (!a) return -1e9;
  let stand = -1e9;
  for (let j = 0; j < a.length; j++) {
    const i = a[j], o = i * 8, dx = x - SOL.d[o], dz = z - SOL.d[o + 1];
    if (fly && (SOL.e[i * 3 + 2] & 8)) continue;
    const top = solTop(i, dx * SOL.d[o + 2] + dz * SOL.d[o + 3], -dx * SOL.d[o + 3] + dz * SOL.d[o + 2]);
    if (top < -1e8) continue;
    if (SOL.lean) { if (top > feet + 0.1 && SOL.d[o + 6] < feet + 1.7) SOL.block = i; }
    else if (top <= feet + 0.75) { if (top > stand) stand = top; }
    else if (SOL.d[o + 6] < feet + 1.7) SOL.block = i;
  }
  return stand;
}
// what is under the feet at (x, z): the drawn ground, or a floor or roof no more than 75 cm above them
const floorAt = (x, z, feet, fly) => Math.max(drawnHeight(x, z), solidAt(x, z, feet, fly));
// jumping from feet height f0 up to f1 at (x, z): how high the feet can go before the head (1.75 m up) meets a ceiling
function solidHead(x, z, f0, f1) {
  const a = SOL.n ? solCell(x, z) : null, D = SOL.d; let y = f1; if (!a || f1 <= f0) return f1;
  for (let j = 0; j < a.length; j++) {
    const o = a[j] * 8, b = D[o + 6] - 1.75; if (b >= y || b < f0 - 0.1) continue;
    const dx = x - D[o], dz = z - D[o + 1]; if (solTop(a[j], dx * D[o + 2] + dz * D[o + 3], -dx * D[o + 3] + dz * D[o + 2]) > -1e8) y = Math.max(f0, b);
  }
  return y;
}
// move SOL.p (a point in solid i's frame, hx and hz wide here) out until it is r clear. from: where it came from, to pick the side.
// Returns how far it was from the wall before (0: inside), and the way out in SOL.o
function solOut(round, hx, hz, r, from) {
  const p = SOL.p, O = SOL.o; O[0] = O[1] = 0;
  if (round) {
    const ax = p[0] / Math.max(hx, 0.01), az = p[1] / Math.max(hz, 0.01), q = Math.hypot(ax, az), l = Math.hypot(p[0], p[1]);
    const R = q > 1e-6 ? l / q : Math.min(hx, hz), d = l - R; if (d >= r) return d;
    if (l < 1e-6) O[0] = 1; else { O[0] = p[0] / l; O[1] = p[1] / l; }
    p[0] = O[0] * (R + r); p[1] = O[1] * (R + r); return Math.max(0, d);
  }
  const ex = p[0] - Math.max(-hx, Math.min(hx, p[0])), ez = p[1] - Math.max(-hz, Math.min(hz, p[1])), d = Math.hypot(ex, ez);
  if (d >= r) return d;
  if (d > 1e-6) { O[0] = ex / d; O[1] = ez / d; p[0] += O[0] * (r - d); p[1] += O[1] * (r - d); return d; }
  let px = hx - Math.abs(p[0]), pz = hz - Math.abs(p[1]), sx = p[0] < 0 ? -1 : 1, sz = p[1] < 0 ? -1 : 1;
  if (from) { const fx = Math.abs(from[0]) - hx, fz = Math.abs(from[1]) - hz; if (fx > 0 && fx >= fz) { px = -1; sx = from[0] < 0 ? -1 : 1; } else if (fz > 0) { pz = -1; sz = from[1] < 0 ? -1 : 1; } }
  if (px < pz) { O[0] = sx; p[0] = sx * (hx + r); } else { O[1] = sz; p[1] = sz * (hz + r); }
  return 0;
}
// keep a body of radius r out of the walls: moves out = [x, z] clear of every solid in its way, so it slides along them.
// SOL.block is the one it touches (or -1). False if it is deep inside one, or squeezed between two
function solidPush(out, feet, r) {
  let touch = -1; const D = SOL.d, p = SOL.p, x0 = out[0], z0 = out[1];
  for (let it = 0; it < 3 && SOL.n; it++) {
    const a = solCell(out[0], out[1]); if (!a) break;
    let moved = false;
    for (let j = 0; j < a.length; j++) {
      const i = a[j], o = i * 8, f = SOL.e[i * 3 + 2], y = Math.max(D[o + 6], feet + (f & 4 ? 0.05 : 0.75));
      if (D[o + 7] <= y || D[o + 6] >= feet + 1.7) continue;
      const dx = out[0] - D[o], dz = out[1] - D[o + 1], c = D[o + 2], s = D[o + 3]; solWide(i, y); const hx = SOL.w[0], hz = SOL.w[1];
      p[0] = dx * c + dz * s; p[1] = -dx * s + dz * c;
      if (Math.abs(p[0]) > hx + r + 0.06 || Math.abs(p[1]) > hz + r + 0.06) continue;
      if (Math.min(hx - Math.abs(p[0]), hz - Math.abs(p[1])) > 1 && (!(f & 1) || Math.hypot(p[0] / hx, p[1] / hz) < 1 - 1 / Math.min(hx, hz))) { SOL.block = i; return false; }
      const d = solOut(f & 1, hx, hz, r, null);
      if (d > r + 0.06) continue;
      touch = i;
      if (d >= r) continue;
      out[0] = D[o] + p[0] * c - p[1] * s; out[1] = D[o + 1] + p[0] * s + p[1] * c; moved = true;
    }
    if (!moved) break;
  }
  if (Math.hypot(out[0] - x0, out[1] - z0) > r + 1.1) { out[0] = x0; out[1] = z0; SOL.block = touch; return false; }   // passed from block to block: no way through here
  solidAt(out[0], out[1], feet);
  const ok = SOL.block < 0; if (ok) SOL.block = touch;
  return ok;
}
// anything that flies: it has just moved from (x0, y0, z0) to g.px, g.py, g.pz. Its body is r wide, from lo below that point to hi
// above it. In short steps, so nothing is fast enough to pass through a wall: it stops at walls, comes down on roofs and bumps
// its head on ceilings. FLY says what it met: wall (and the way out of it, nx and nz), floor (its height), head
const FLY = { wall: false, floor: false, head: false, y: 0, nx: 0, nz: 0 };
function solidFly(g, x0, y0, z0, r, lo, hi) {
  FLY.wall = FLY.floor = FLY.head = false; FLY.nx = FLY.nz = 0;
  if (!SOL.n) return FLY;
  const X = g.px - x0, Y = g.py - y0, Z = g.pz - z0, n = Math.max(1, Math.ceil(Math.hypot(X, Y, Z) / 0.6)), D = SOL.d, p = SOL.p, q = SOL.q;
  let x = x0, y = y0, z = z0;
  for (let k = 0; k < n; k++) {
    const ox = x, oy = y, oz = z, feet0 = oy - lo, head0 = oy + hi; x += X / n; y += Y / n; z += Z / n;
    const key = solKey(Math.floor(x / SOL_CELL), Math.floor(z / SOL_CELL)); if (!(SOL.hi.get(key) > y - lo)) continue;   // above everything here
    let hit = false;
    for (let it = 0; it < 4; it++) {
      const a = solCell(x, z); if (!a) break;
      let moved = false;
      for (let j = 0; j < a.length; j++) {
        const i = a[j], o = i * 8, f = SOL.e[i * 3 + 2]; if ((f & 8) || D[o + 7] <= y - lo || D[o + 6] >= y + hi) continue;
        const c = D[o + 2], s = D[o + 3], dx = x - D[o], dz = z - D[o + 1], lx = dx * c + dz * s, lz = -dx * s + dz * c;
        if (Math.abs(lx) > D[o + 4] + r || Math.abs(lz) > D[o + 5] + r) continue;
        const top = solTop(i, lx, lz);
        if (top > -1e8 && !SOL.lean && top <= feet0 + 0.6) { if (top > y - lo) { y = top + lo; FLY.floor = true; FLY.y = top; moved = true; } continue; }
        if (D[o + 6] >= head0 - 0.05) { if (top > -1e8) { y = D[o + 6] - hi; FLY.head = true; moved = true; } continue; }
        const yy = Math.max(D[o + 6], y - lo + (f & 4 ? 0 : 0.6)); if (yy >= D[o + 7]) continue;
        solWide(i, yy); p[0] = lx; p[1] = lz; const fx = ox - D[o], fz = oz - D[o + 1]; q[0] = fx * c + fz * s; q[1] = -fx * s + fz * c;
        if (solOut(f & 1, SOL.w[0], SOL.w[1], r, q) >= r - 1e-4) continue;
        x = D[o] + p[0] * c - p[1] * s; z = D[o + 1] + p[0] * s + p[1] * c; moved = hit = true;
        FLY.nx += SOL.o[0] * c - SOL.o[1] * s; FLY.nz += SOL.o[0] * s + SOL.o[1] * c;
      }
      if (!moved) break;
    }
    if (hit) FLY.wall = true;
    if (solidIn(x, y, z, lo, hi)) {   // squeezed between walls: stay where it was, or if that is inside too, come up on top
      if (!solidIn(ox, oy, oz, lo, hi)) { x = ox; y = oy; z = oz; FLY.wall = true; FLY.nx -= X; FLY.nz -= Z; break; }
      y = solidTopAt(x, z) + lo; FLY.floor = true; FLY.y = y - lo; break;
    }
    if (hit && n > 1 && k < n - 1 && X * FLY.nx + Z * FLY.nz < 0 && Math.hypot(X, Z) > 2) break;   // fast into a wall: stop there
  }
  g.px = x; g.py = y; g.pz = z;
  if (FLY.wall) { const l = Math.hypot(FLY.nx, FLY.nz); if (l > 1e-6) { FLY.nx /= l; FLY.nz /= l; } else { const m = Math.hypot(X, Z) || 1; FLY.nx = -X / m; FLY.nz = -Z / m; } }
  return FLY;
}
// is the middle of a flying body inside something solid?
function solidIn(x, y, z, lo, hi) {
  const a = solCell(x, z), D = SOL.d; if (!a) return false;
  for (let j = 0; j < a.length; j++) {
    const i = a[j], o = i * 8; if ((SOL.e[i * 3 + 2] & 8) || D[o + 7] <= y - lo + 0.61 || D[o + 6] >= y + hi - 0.05) continue;
    const dx = x - D[o], dz = z - D[o + 1], t = solTop(i, dx * D[o + 2] + dz * D[o + 3], -dx * D[o + 3] + dz * D[o + 2]);
    if (t > y - lo + 0.61) return true;
  }
  return false;
}
// how far along the line from the pilot's head to the camera is clear of walls and the ground (0..1), so the camera stays on
// the pilot's side of a wall. Posts, trunks and low railings do not count: they only cross the view for a moment
function solidSight(x0, y0, z0, x1, y1, z1) {
  let best = 1; const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(L / SOL_CELL * 2)), pad = 0.3;
  const seen = [];
  for (let i = 0; i <= n && SOL.n; i++) {
    const a = solCell(x0 + dx * i / n, z0 + dz * i / n);
    if (!a || seen.includes(a)) continue; seen.push(a);
    for (let j = 0; j < a.length; j++) {
      const o = a[j] * 8, q = a[j] * 3, D = SOL.d, E = SOL.e, c = D[o + 2], s = D[o + 3], H = D[o + 7] - D[o + 6];
      if (Math.max(D[o + 4], D[o + 5]) < 1 || H < 0.5) continue;
      const ax = x0 - D[o], az = z0 - D[o + 1], px = ax * c + az * s, py = y0 - D[o + 6], pz = -ax * s + az * c, vx = dx * c + dz * s, vz = -dx * s + dz * c;
      let t0 = -1e9, t1 = 1;
      // each face is a plane: outside is a x + b y + c z > d
      const cut = (p, v, d) => { if (Math.abs(v) < 1e-9) { if (p > d) t0 = 2; return; } const t = (d - p) / v; if (v < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); };
      const m = E[q + 2] & 1 ? 0.88 : 1, kx = (D[o + 4] - E[q]) * m / H, kz = (D[o + 5] - E[q + 1]) * m / H, wx = D[o + 4] * m + pad, wz = D[o + 5] * m + pad;
      cut(py, dy, H + pad); cut(-py, -dy, pad);
      cut(px + kx * py, vx + kx * dy, wx); cut(-px + kx * py, -vx + kx * dy, wx); cut(pz + kz * py, vz + kz * dy, wz); cut(-pz + kz * py, -vz + kz * dy, wz);
      if (t0 > 0 && t0 <= t1 && t0 < best) best = t0;   // t0 <= 0: the head is already within the padding
    }
  }
  for (let d = 0.5; d < L * best; d += 0.5) { const t = d / L; if (y0 + dy * t < drawnHeight(x0 + dx * t, z0 + dz * t) + 0.35) { best = Math.max(0, t - 0.5 / L); break; } }
  return best;
}
// the slope of whatever a walker stands on, ahead and to the right, for planting the feet
function footSlope(g, out) {
  const feet = g.py - 1.2, sx = Math.sin(g.heading), sz = Math.cos(g.heading), F = (x, z) => Math.max(drawnHeight(x, z), solidAt(x, z, feet));
  const s = (ax, az, d) => { const v = F(g.px + ax * d, g.pz + az * d) - F(g.px - ax * d, g.pz - az * d); return Math.abs(v) > 0.9 || g.air > 0 ? 0 : Math.max(-0.8, Math.min(0.8, v / (2 * d))); };
  out[0] += (s(sx, sz, 0.35) - out[0]) * 0.25; out[1] += (s(sz, -sx, 0.25) - out[1]) * 0.25;
  return out;
}
// standing height at a spot for placing things: the top of whatever is there, or the ground
// the very highest thing standing here, domes on pillars and all
function solidPeak(x, z) {
  let t = drawnHeight(x, z); const a = SOL.n ? solCell(x, z) : null, D = SOL.d;
  for (let j = 0; a && j < a.length; j++) { const o = a[j] * 8, dx = x - D[o], dz = z - D[o + 1]; t = Math.max(t, solTop(a[j], dx * D[o + 2] + dz * D[o + 3], -dx * D[o + 3] + dz * D[o + 2])); }
  return t;
}
// where a person or animal stands: on the ground, or up on a plaza, step or low platform (up to 3 m); NaN inside a wall or building
const LIFE_UP = 3;
function lifeY(x, z) {
  const g0 = drawnHeight(x, z), a = SOL.n ? solCell(x, z) : null, D = SOL.d; let s = g0;
  for (let k = 0; a && k < 8; k++) {
    let t = s; for (let j = 0; j < a.length; j++) { const o = a[j] * 8; if (D[o + 6] > s + 0.5) continue; const dx = x - D[o], dz = z - D[o + 1], y = solTop(a[j], dx * D[o + 2] + dz * D[o + 3], -dx * D[o + 3] + dz * D[o + 2]); if (y > t) t = y; }
    if (t <= s) break; if (t > g0 + LIFE_UP) return NaN; s = t;
  }
  for (let j = 0; a && j < a.length; j++) { const o = a[j] * 8; if (D[o + 6] <= s + 0.5 || D[o + 6] >= s + 1.7 || (SOL.e[a[j] * 3 + 2] & 8)) continue;   // something at head or chest height: no room to stand
    const dx = x - D[o], dz = z - D[o + 1]; if (solTop(a[j], dx * D[o + 2] + dz * D[o + 3], -dx * D[o + 3] + dz * D[o + 2]) > -1e8) return NaN; }
  return s;
}
function standY(x, z) { const y = lifeY(x, z); return y === y ? y : drawnHeight(x, z); }   // for drawing: on the plaza if there is one
function solidTopAt(x, z) {
  let s = drawnHeight(x, z); const a = SOL.n ? solCell(x, z) : null, D = SOL.d;
  for (let k = 0; a && k < 12; k++) {   // up through everything that leaves no room to stand
    let t = s; for (let j = 0; j < a.length; j++) { const o = a[j] * 8, dx = x - D[o], dz = z - D[o + 1], y = solTop(a[j], dx * D[o + 2] + dz * D[o + 3], -dx * D[o + 3] + dz * D[o + 2]); if (y > t && D[o + 6] < s + 1.7) t = y; }
    if (t <= s) break; s = t;
  }
  return s;
}
// someone on foot or wheels who is inside a building all the same (an old saved place, say): out to the nearest open spot at that height, or up on top
function solidRescue(g) {
  const feet = g.py - 1.2;
  for (let r = 0.5; r < 12; r += 0.5) for (let a = 0; a < 16; a++) {
    const x = g.px + Math.cos(a * 0.3927) * r, z = g.pz + Math.sin(a * 0.3927) * r, t = solidAt(x, z, feet);
    if (SOL.block < 0 && Math.abs(Math.max(t, drawnHeight(x, z)) - feet) < 1.5) { g.px = x; g.pz = z; return; }
  }
  g.py = solidTopAt(g.px, g.pz) + 1.2;
}
// E at a wall: climb to the top of that building (for the view)
function climbStep(g, r) {
  SOL.hint = '';
  if (g.state !== 'walking' || g.blockBox === undefined || g.blockBox < 0) return;
  if (SOL.sac && SOL.sac[g.blockBox]) { const q = sacredZone(SOL.d[g.blockBox * 8], SOL.d[g.blockBox * 8 + 1]) || sacredNear(g.px, g.pz); if (g.walkV > 0.05 && SOL.d[g.blockBox * 8 + 7] - g.py > 1) SOL.hint = '🙏 ' + sacredWhy(q).replace(/^./, c => c.toUpperCase()); return; }
  const o = g.blockBox * 8, top = SOL.d[o + 7], feet = g.py - 1.2;
  if (top - feet > 60 || Math.min(SOL.d[o + 4], SOL.d[o + 5]) < 1.2 || (SOL.e[g.blockBox * 3 + 2] & 4)) return;   // nor up a spire
  SOL.hint = '🧗 E to climb up (' + Math.round(top - feet) + ' m) and look out';
  if (r.interact) {
    r.interact = false;
    // step onto the top just inside the edge you walked into
    const cx = SOL.d[o], cz = SOL.d[o + 1], dx = g.px - cx, dz = g.pz - cz, c = SOL.d[o + 2], s = SOL.d[o + 3];
    let lx = dx * c + dz * s, lz = -dx * s + dz * c;
    lx = Math.max(-SOL.d[o + 4] + 0.8, Math.min(SOL.d[o + 4] - 0.8, lx)); lz = Math.max(-SOL.d[o + 5] + 0.8, Math.min(SOL.d[o + 5] - 0.8, lz));
    g.px = cx + lx * c - lz * s; g.pz = cz + lx * s + lz * c; g.py = solTop(g.blockBox, lx, lz) + 1.2; g.air = 0; g.blockBox = -1;
    award(r, 0, 'Up on top · walk off the edge to come down'); r.ev |= EV.GATE;
  }
}
// move a ground-level spot out of any building, to the nearest open ground
function solidFree(x, z, out) {
  out[0] = x; out[1] = z;
  const y = drawnHeight(x, z); solidAt(x, z, y); if (SOL.block < 0) return out;
  for (let r = 2; r < 80; r += 2) for (let a = 0; a < 12; a++) {
    const px = x + Math.cos(a * 0.5236) * r, pz = z + Math.sin(a * 0.5236) * r;
    solidAt(px, pz, drawnHeight(px, pz)); if (SOL.block < 0) { out[0] = px; out[1] = pz; return out; }
  }
  return out;
}
