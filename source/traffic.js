// ---- traffic: autos, taxis, buses, jeeps and lorries on the roads round you, keeping left, slowing for the one in front
// and stopping for you. They are solid: ride into one and you bump back or slide along it, unhurt (trafficHit) ----
const TRAFFIC_KIND = [['auto', 8, [1, 1, 1]], ['taxi', 12, [0.98, 0.78, 0.1]], ['bus', 11, [0.85, 0.16, 0.12]], ['auto', 9, [1, 1, 1]], ['jeeptop', 12, [0.92, 0.92, 0.9]], ['truck', 10, [0.95, 0.55, 0.1]], ['taxi', 13, [0.9, 0.9, 0.88]], ['bus', 10, [0.15, 0.42, 0.65]], ['taxi', 12, [0.55, 0.1, 0.12]]];
const traffic = { S: null, L: [] };
function trafficSite(S) {   // the site's roads, measured, with what drives on them
  traffic.S = S; traffic.L = []; if (!S || S.home) return;
  ROADS[S.i].forEach((P, li) => {
    const c = [0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; P.forEach((p, i) => { if (i) c.push(c[i - 1] + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1])); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); });
    const len = c[c.length - 1]; if (len < 200) return; const V = [], n = Math.min(40, Math.floor(len / 95));
    for (let k = 0; k < n; k++) { const K = TRAFFIC_KIND[Math.floor(gdHash(li, k, 3) * TRAFFIC_KIND.length)], top = K[1] * (0.85 + gdHash(li, k, 5) * 0.3); V.push({ K, way: k % 2 ? 1 : -1, s: (k + gdHash(li, k, 4) * 0.6) / n * len, v: top, top }); }
    traffic.L.push({ P, c, len, V, box: [x0, x1, z0, z1] });
  });
}
function roadAt(L, s) { let a = 0, b = L.c.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (L.c[m] <= s) a = m; else b = m; } const A = L.P[a], B = L.P[b], l = L.c[b] - L.c[a] || 1, t = (s - L.c[a]) / l; return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, (B[0] - A[0]) / l, (B[1] - A[1]) / l]; }
function writeTraffic(g, time, dt) {
  if (g.px > -80000) return;
  const S = SITES[siteIdx(g.px, g.pz)]; if (S !== traffic.S) trafficSite(S);
  if (g.py - drawnHeight(g.px, g.pz) > 500) return;
  const fest = typeof utsOn === 'function' && utsOn();   // the traffic waits for a procession (utsav.js)
  for (const L of traffic.L) {
    const b = L.box; if (g.px < b[0] - 600 || g.px > b[1] + 600 || g.pz < b[2] - 600 || g.pz > b[3] + 600) continue;
    for (const o of L.V) {
      o.on = false; const w = o.way, q = roadAt(L, o.s), ux = q[2] * w, uz = q[3] * w, x = q[0] - uz * 1.75, z = q[1] + ux * 1.75, gx = g.px - x, gz = g.pz - z, al = gx * ux + gz * uz, off = Math.abs(gx * uz - gz * ux);   // the left of the road
      let want = o.hold > 0 ? 0 : o.top; o.hold = Math.max(0, (o.hold || 0) - dt); if (al > 0 && al < 16 && off < 2.6 && Math.abs(g.py - 1.2 - drawnHeight(x, z)) < 4) want = 0;
      if (fest && utsRoad(fest, x + ux * 9, z + uz * 9)) want = 0;
      for (const p of L.V) if (p !== o && p.way === w) { const gap = (p.s - o.s) * w; if (gap > 0 && gap < 22) want = Math.min(want, gap < 13 ? 0 : p.v); }
      o.v += Math.max(-14 * dt, Math.min(3 * dt, want - o.v)); if (o.v < 0) o.v = 0;
      o.s += o.v * w * dt; if (o.s > L.len) o.s -= L.len; else if (o.s < 0) o.s += L.len;
      if (gx * gx + gz * gz > 360000 || siteWater(x, z) || fest && utsRoad(fest, x, z)) continue;
      const near = Math.min(o.s, L.len - o.s), sc = Math.min(1, near / 10); if (sc < 0.05) continue;   // it grows out of the end of the road, rather than popping
      const yf = drawnHeight(x + ux * 2, z + uz * 2), yb = drawnHeight(x - ux * 2, z - uz * 2), yl = drawnHeight(x - uz, z + ux), yr = drawnHeight(x + uz, z - ux);
      o.on = sc > 0.8; o.x = x; o.y = (yf + yb) / 2; o.z = z; o.ux = ux; o.uz = uz;   // where it is now, for trafficHit
      mdlDyn(o.K[0], x, (yf + yb) / 2 + 0.02, z, Math.atan2(ux, uz), Math.atan2(yf - yb, 4), Math.atan2(yr - yl, 2), o.K[2], sc);
    }
  }
}
// you against the traffic, on foot or riding: from (x0, z0) to where you are now, in short steps so that a boosting bike
// cannot jump through a car. Each vehicle is a box the size of its model; high enough over it you clear it
function trafficHit(g, x0, z0) {
  if (g.px > -80000) return false;
  const X = g.px - x0, Z = g.pz - z0, len = Math.hypot(X, Z), n = Math.min(40, Math.max(1, Math.ceil(len / 0.4))), feet = g.py - 1.2, ride = g.state === 'vehicle', r = ride ? 0.45 : 0.3;
  for (const L of traffic.L) for (const o of L.V) {
    if (!o.on || Math.abs(o.x - g.px) > 14 + len || Math.abs(o.z - g.pz) > 14 + len) continue;
    const M = MODEL_DATA[o.K[0]]; if (feet > o.y + M.hi[1] - 0.3 || feet < o.y - 3) continue;
    const a = M.lo[0] - r, b = M.hi[0] + r, c = M.lo[2] - r, d = M.hi[2] + r;
    for (let k = 0; k <= n; k++) {
      const dx = x0 + X * k / n - o.x, dz = z0 + Z * k / n - o.z, u = dx * o.uz - dz * o.ux, v = dx * o.ux + dz * o.uz;   // across it, along it
      if (u <= a || u >= b || v <= c || v >= d) continue;
      const e = [u - a, b - u, v - c, d - v], m = Math.min(...e), i = e.indexOf(m), nu = i === 0 ? -1 : i === 1 ? 1 : 0, nv = i === 2 ? -1 : i === 3 ? 1 : 0;   // out through the nearest side
      const nx = nu * o.uz + nv * o.ux, nz = -nu * o.ux + nv * o.uz, rest = Math.min(0, X * (1 - k / n) * nx + Z * (1 - k / n) * nz);   // what is left of the way slides along the side
      const x = x0 + X - nx * rest + nx * (m + 0.02), z = z0 + Z - nz * rest + nz * (m + 0.02), y = Math.max(feet, drawnHeight(x, z));
      solidAt(x, z, y); if (SOL.block >= 0) { g.px = x0; g.pz = z0; } else { g.px = x; g.pz = z; }
      o.v = 0; o.hold = 1.5;
      if (ride) { const into = len > 1e-6 ? -(X * nx + Z * nz) / len : 0; if (into > 0.6) g.vspd = -(g.vspd || 0) * 0.25; else if (into > 0) g.vspd *= 1 - into * 0.5; if (!(g.air > 0)) g.py = rideTop(g.px, g.pz, feet) + 1.2; }
      return true;
    }
  }
  return false;
}
