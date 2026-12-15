// ---- the countryside between places: about every kilometre something new — a village, a temple, a water tank, a
// mobile tower, a brick kiln, a dhaba, a school, a solar farm, wind turbines, an orchard, haystacks, a mosque or a
// chorten — in the style of the region (slate roofs in the hills, flat mud roofs in the desert, bright plaster in the plains) ----
const SC_CELL = 1000, SC_SITE = 860;   // metres between features: the Himalaya and Kashi; the sites
function scatterOK(w, x, z) {
  if (worldOf(x, z) !== w || hubWet(w, x, z)) return false;
  const h = terrainHeight(x, z);
  if (h - altOffset(x, z) > 4200) return false;
  if (Math.abs(terrainHeight(x + 15, z) - h) + Math.abs(terrainHeight(x, z + 15) - h) > 7) return false;
  if (w > 2 && (!stFree(x, z, 45) || stopNear(x, z, 60))) return false;
  for (const p of PLACES) if (!p.stop && Math.abs(p.x - x) < 420 && Math.abs(p.z - z) < 420) return false;
  for (const hb of HUBS) if (Math.abs(hb.x - x) < 260 && Math.abs(hb.z - z) < (hb.kind === HUB.AIR ? 600 : 260)) return false;
  if (typeof nearRail === 'function' && nearRail(x, z, 40)) return false;
  return true;
}
// the style of a spot: 0 hills, 1 desert (hot or cold), 2 plains
function scStyle(x, z) {
  const d = typeof dryAt === 'function' ? dryAt(x, z) : 0;
  if (d > 0.55) return 1;
  return x > -25000 ? 0 : 2;
}
const SC_WALL = [[[0.62, 0.58, 0.52], [0.55, 0.45, 0.36], [0.70, 0.66, 0.58]], [[0.80, 0.68, 0.50], [0.92, 0.90, 0.86], [0.72, 0.58, 0.42]],
  [[0.95, 0.85, 0.55], [0.60, 0.80, 0.90], [0.95, 0.70, 0.70], [0.75, 0.90, 0.70], [0.96, 0.95, 0.92], [0.90, 0.60, 0.40]]];
const scClear = (x, z) => x > -80000 || stFree(x, z, 10);   // off the roads and out of other buildings
function scHouse(put, x, z, st, rnd, rot) {
  if (!scClear(x, z)) return;
  const y = terrainHeight(x, z), W = SC_WALL[st][(rnd() * SC_WALL[st].length) | 0];
  const w = 6 + rnd() * 5, d = 5 + rnd() * 4, h = st === 0 ? 3.5 + rnd() * 3 : 3 + (rnd() < 0.4 ? 3.2 : 0);
  mdlFor(houseKind(h > 5, x, z), x, y - 0.8, z, w, h + 0.8, d, rot, W, () => put(x, y - 0.8, z, w, h + 0.8, d, rot, ...W, 0), true);
  if (st === 0) { const rh = 1.6 + rnd(); mdlFor('roof', x, y + h, z, w * 1.15, rh, d * 1.12, rot, [0.32, 0.33, 0.36], () => put(x, y + h, z, w * 1.15, rh, d * 1.12, rot, 0.32, 0.33, 0.36, 1), true); }   // slate gable
  else { put(x, y + h, z, w + 0.3, 0.6, d + 0.3, rot, W[0] * 0.85, W[1] * 0.85, W[2] * 0.85, 0);    // flat roof with a parapet
    if (rnd() < 0.5) put(x + 1, y + h + 0.6, z, 1.3, 1.5, 1.3, rot, 0.25, 0.28, 0.3, 0); }          // black water tank
}
function scTree(put, x, z, rnd, fruit) {
  if (!scClear(x, z)) return;
  const y = terrainHeight(x, z), t = 6 + rnd() * 5;
  const a = rnd() * 3, c = [fruit ? 0.18 : 0.10, fruit ? 0.36 : 0.26, 0.08];
  mdlFor('tree', x, y - 0.5, z, t * 0.95, t * 0.9 + 0.5, t * 0.95, a, c, () => {
    put(x, y - 0.5, z, 0.6, t * 0.45, 0.6, 0, 0.35, 0.25, 0.15, 0);
    put(x, y + t * 0.3, z, t * 0.55, t * 0.6, t * 0.55, a, ...c, 2);
  }, true);
}
// one feature per cell; returns nothing (put adds the boxes)
function scFeature(put, x, z, st, rnd) {
  const y = terrainHeight(x, z), r = rnd(), rot = rnd() * 3.14;
  const pick = st === 0 ? (r < 0.45 ? 'village' : r < 0.6 ? 'orchard' : r < 0.72 ? 'temple' : r < 0.82 ? 'tower' : r < 0.9 ? 'hay' : 'school')
    : st === 1 ? (r < 0.4 ? 'village' : r < 0.55 ? 'chorten' : r < 0.68 ? 'wind' : r < 0.8 ? 'solar' : r < 0.9 ? 'tower' : 'dhaba')
    : (r < 0.34 ? 'village' : r < 0.42 ? 'temple' : r < 0.5 ? 'tank' : r < 0.57 ? 'tower' : r < 0.64 ? 'kiln' : r < 0.71 ? 'dhaba' : r < 0.77 ? 'school' : r < 0.83 ? 'solar' : r < 0.9 ? 'orchard' : r < 0.95 ? 'mosque' : 'hay');
  const c = Math.cos(rot), s = Math.sin(rot), P = (dx, dz) => [x + dx * c - dz * s, z + dx * s + dz * c];
  switch (pick) {
    case 'village': {
      const n = 5 + (rnd() * 9 | 0);
      for (let i = 0; i < n; i++) { const a = rnd() * 6.283, d = 15 + rnd() * 90, [hx, hz] = P(Math.cos(a) * d, Math.sin(a) * d); if (hubWet(worldOf(hx, hz), hx, hz)) continue; scHouse(put, hx, hz, st, rnd, rot + (rnd() < 0.5 ? 0 : 1.571)); }
      if (st !== 1) for (let i = 0; i < 6; i++) { const a = rnd() * 6.283, d = 110 + rnd() * 50, [tx, tz] = P(Math.cos(a) * d, Math.sin(a) * d); scTree(put, tx, tz, rnd, 0); }
      if (rnd() < 0.5) { const [tx, tz] = P(0, 0); nagara(put, tx, terrainHeight(tx, tz), tz, rot, { w: 4, h: 10, stone: [0.96, 0.92, 0.85], spire: [1, 0.55, 0.2] }); }
      break;
    }
    case 'temple': nagara(put, x, y, z, rot, { w: 6, h: 16, stone: st === 0 ? [0.6, 0.55, 0.48] : [0.97, 0.92, 0.85], spire: st === 0 ? [0.5, 0.4, 0.3] : [1, 0.55, 0.2] });
      for (let i = 0; i < 4; i++) { const [tx, tz] = P(-20 + i * 13, 25); scTree(put, tx, tz, rnd, 0); } break;
    case 'tank':   // the village overhead water tank
      for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) put(x + a, y - 1, z + b, 0.7, 18, 0.7, 0, 0.75, 0.75, 0.72, 0);
      put(x, y + 16, z, 10, 6, 10, 0, 0.85, 0.85, 0.8, 0); put(x, y + 22, z, 10.5, 0.8, 10.5, 0, 0.6, 0.6, 0.6, 0); break;
    case 'tower':  // mobile tower: lattice mast, dishes, red light on top
      put(x, y - 1, z, 2.4, 40, 2.4, 0, 0.62, 0.62, 0.64, 0); put(x, y + 39, z, 0.8, 3, 0.8, 0, 0.9, 0.15, 0.1, 0);
      for (let k = 0; k < 3; k++) put(x + 1.4, y + 30 + k * 3, z, 0.4, 2.2, 0.8, k * 2, 0.9, 0.9, 0.9, 0);
      put(x + 6, y - 0.5, z + 4, 3, 2.6, 4, 0, 0.8, 0.8, 0.78, 0); break;
    case 'kiln':   // brick kiln: tall chimney, the long kiln, stacks of red bricks
      put(x, y - 1, z, 3.4, 36, 3.4, 0, 0.55, 0.28, 0.2, 0); put(x, y + 34, z, 3.8, 1, 3.8, 0, 0.2, 0.18, 0.17, 0);
      { const [kx, kz] = P(0, 25); put(kx, y - 1, kz, 30, 3, 50, rot, 0.45, 0.3, 0.24, 0); }
      for (let i = 0; i < 10; i++) { const [bx, bz] = P(-40 + (i % 5) * 7, 60 + (i / 5 | 0) * 6); put(bx, terrainHeight(bx, bz) - 0.4, bz, 5, 1.6, 3, rot, 0.68, 0.3, 0.2, 0); } break;
    case 'dhaba':  // highway dhaba: tin-roofed stall, charpais, a parked truck
      put(x, y - 0.5, z, 10, 3.2, 6, rot, 0.85, 0.82, 0.7, 0); put(x, y + 2.7, z, 12, 0.3, 8, rot, 0.6, 0.62, 0.65, 0);
      for (let i = 0; i < 3; i++) { const [cx2, cz2] = P(-4 + i * 4, 7); put(cx2, y - 0.3, cz2, 1.6, 0.6, 2.4, rot, 0.6, 0.45, 0.3, 0); }
      { const [tx, tz] = P(14, 4), [cx2, cz2] = P(14, 9.5); mdlFor('truck', tx, terrainHeight(tx, tz), tz, 1, 1, 1, rot, [0.95, 0.55, 0.1], () => { put(tx, y - 0.3, tz, 3, 3.6, 9, rot, 0.95, 0.55, 0.1, 0); put(cx2, y - 0.3, cz2, 2.8, 3, 2.6, rot, 0.85, 0.15, 0.1, 0); }); mdlLean(MDL.list.length, 3, 1.1); } break;
    case 'school': // a long school block, a flagpole and a playground
      put(x, y - 1, z, 40, 7, 10, rot, 0.95, 0.88, 0.62, 0); put(x, y + 6, z, 41, 0.6, 11, rot, 0.6, 0.3, 0.2, 0);
      { const [fx, fz] = P(0, 18); put(fx, y - 0.5, fz, 0.25, 9, 0.25, 0, 0.85, 0.85, 0.85, 0); put(fx, y + 7.8, fz + 1, 0.05, 1.5, 2.2, 0, 1, 0.55, 0.15, 3);
        const [gx, gz] = P(0, 40); put(gx, terrainHeight(gx, gz) - 1.2, gz, 50, 1.25, 30, rot, 0.62, 0.52, 0.36, 0); } break;
    case 'solar':  // rows of blue panels
      for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const [px2, pz2] = P(-40 + j * 40, -35 + i * 10); put(px2, terrainHeight(px2, pz2) + 0.6, pz2, 30, 0.25, 4, rot, 0.12, 0.2, 0.42, 0); } break;
    case 'wind':   // three wind turbines on the ridge
      for (let i = 0; i < 3; i++) { const [tx, tz] = P(-120 + i * 120, 0), ty = terrainHeight(tx, tz);
        mdlFor('windmill', tx, ty, tz, 1, 1, 1, rot, WHITE3, () => put(tx, ty - 1, tz, 2.4, 61, 2.4, 0, 0.94, 0.94, 0.94, 0)); } break;
    case 'orchard': for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const [tx, tz] = P(-40 + i * 16, -30 + j * 15); scTree(put, tx, tz, rnd, 1); }
      { const [hx, hz] = P(60, 0); scHouse(put, hx, hz, st, rnd, rot); } break;
    case 'hay':    // haystacks and a cattle shed
      for (let i = 0; i < 7; i++) { const [hx, hz] = P(-30 + rnd() * 60, -30 + rnd() * 60); put(hx, terrainHeight(hx, hz) - 0.5, hz, 4, 5, 4, 0, 0.82, 0.68, 0.3, 2); }
      { const [sx, sz] = P(40, 0); put(sx, y - 0.5, sz, 14, 3, 7, rot, 0.5, 0.36, 0.24, 0); put(sx, y + 2.5, sz, 15, 1.6, 8, rot, 0.45, 0.45, 0.48, 1); } break;
    case 'mosque': put(x, y - 1, z, 18, 9, 14, rot, 0.95, 0.95, 0.92, 0);
      if (typeof dome === 'function') dome(put, x, y + 8, z, 4.5, 5, [0.95, 0.95, 0.92], 0.2);
      for (const sd of [-1, 1]) { const [mx, mz] = P(sd * 11, 7); put(mx, y - 1, mz, 1.6, 22, 1.6, 0, 0.95, 0.95, 0.92, 0); put(mx, y + 21, mz, 1.2, 2.4, 1.2, 0, 0.3, 0.6, 0.4, 2); } break;
    case 'chorten': // white chortens and a prayer-flag line
      for (let i = 0; i < 3; i++) { const [cx2, cz2] = P(-14 + i * 14, 0), cy = terrainHeight(cx2, cz2);
        mdlFor('stupa', cx2, cy - 0.5, cz2, 5, 8.5, 5, 0, [0.95, 0.94, 0.9], () => { put(cx2, cy - 1, cz2, 5, 2.5, 5, 0, 0.95, 0.94, 0.9, 0); put(cx2, cy + 1.5, cz2, 3.6, 2.6, 3.6, 0, 0.95, 0.94, 0.9, 0); put(cx2, cy + 4, cz2, 1.2, 3.5, 1.2, 0, 0.85, 0.65, 0.2, 2); }); }
      for (let i = 0; i < 12; i++) { const [fx, fz] = P(-28 + i * 5, 8); put(fx, y + 3 + Math.sin(i * 0.5) * 0.4, fz, 0.05, 0.8, 1, rot, ...[[0.2, 0.4, 0.85], [0.95, 0.95, 0.95], [0.85, 0.15, 0.12], [0.15, 0.6, 0.3], [0.95, 0.8, 0.15]][i % 5], 3); } break;
  }
}
function scatterCountryside(put) { return runAll(scatterJob(put)); }
function* scatterJob(put) {
  hubsInit();
  const cells = [];
  // the two Himalaya bands follow their routes; Kashi's countryside; every site world
  for (let z = -2000; z < Math.max(ROUTE_END, EROUTE_END) + 2400; z += SC_CELL) for (const w of [0, 1]) {
    const cx = w ? eastX(z) : z > 9000 ? routeX(z) : 0, lim = w || z > 9000 ? 6400 : 5400;
    for (let x = cx - lim; x <= cx + lim; x += SC_CELL) cells.push([w, x, z]);
  }
  for (let z = -8400; z < 10400; z += SC_CELL) for (let x = KASHI.x + 400 - 6400; x <= KASHI.x + 400 + 6400; x += SC_CELL) if (Math.abs(x - kashiGX(z)) > 2200) cells.push([2, x, z]);
  for (let i = 3; i < WORLDS.length; i++) { const S = WORLDS[i].site, keep = WORLDS[i].home ? 2400 : Math.max(700, S.p[2][3] * 1.4);
    for (let x = S.cx - 6400; x <= S.cx + 6400; x += SC_SITE) for (let z = S.cz - 6400; z <= S.cz + 6400; z += SC_SITE) if (Math.hypot(x - S.cx, z - S.cz) > keep) cells.push([i, x, z]); }
  let n = 0;
  yield* slices(cells.length, 150, (q, e) => { for (; q < e; q++) {
    const [w, x0, z0] = cells[q];
    const rnd = makeRng(x0 * 0.0137 + z0 * 0.0071 + 3.1);
    if (rnd() < (w > 2 ? 0.2 : 0.3)) continue;   // some cells stay open country
    const x = x0 + (rnd() - 0.5) * SC_SITE * 0.6, z = z0 + (rnd() - 0.5) * SC_SITE * 0.6;
    if (!scatterOK(w, x, z)) continue;
    scFeature(put, x, z, scStyle(x, z), rnd); n++;
  } });
  return n;
}
