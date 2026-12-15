// ---- more of India's wild places, each on real ground (Copernicus elevation, ESA WorldCover water):
// the white Rann of Kutch, the Kerala backwaters, the Sundarbans mangroves and Dudhsagar Falls.
// Landmarks are built from the same boxes as the monuments (put: x, y bottom, z, width, height, depth, turn, r, g, b, finish).

function palm(put, x, y, z, h, i) {   // a coconut palm: a leaning trunk and a crown of fronds
  const lean = Math.sin(i * 2.3) * 1.2;
  put(x, y, z, 0.6, h, 0.6, 0.2 * i, 0.5, 0.4, 0.28, 0);
  for (let k = 0; k < 4; k++) put(x + lean, y + h - 0.6, z, 9, 0.6, 1.8, k * 0.785 + i, 0.16, 0.42, 0.14, 2);
}
// water spots near a site's centre: real water, open enough for a boat, spread apart
function waterSpots(S, n, r0, r1, gap) {
  const o = [];
  for (let ring = r0; ring <= r1 && o.length < n; ring += 40) for (let a = 0; a < 6.283 && o.length < n; a += 40 / ring) {
    const x = S.cx + Math.cos(a) * ring, z = S.cz + Math.sin(a) * ring;
    if (!siteWater(x, z) || !siteWater(x + 18, z) || !siteWater(x - 18, z) || !siteWater(x, z + 18) || !siteWater(x, z - 18)) continue;
    if (o.some(p => Math.hypot(p[0] - x, p[1] - z) < gap)) continue;
    o.push([x, z]);
  }
  return o;
}
// Dudhsagar: walk west from the viewpoint and find where the ground falls away (top of the falls) and levels out (the pool)
function fallsLine(S) {
  if (S.falls) return S.falls;
  const H = lx => terrainHeight(S.cx + lx, S.cz);
  let top = -400, bot = -1100;
  for (let lx = -150; lx > -1600; lx -= 10) if ((H(lx) - H(lx - 30)) / 30 > 0.45) { top = lx; break; }
  for (let lx = top - 60; lx > -1800; lx -= 10) if ((H(lx) - H(lx - 30)) / 30 < 0.12) { bot = lx; break; }
  S.falls = [top, bot];
  return S.falls;
}
// which way the sea (or the nearest big water) lies from a site's centre, as an angle in the x-z plane
function seaDir(S) {
  let sx = 0, sz = 0;
  for (let d = 150; d <= 2400; d += 150) for (let a = 0; a < 6.283; a += 0.1) if (siteWater(S.cx + Math.cos(a) * d, S.cz + Math.sin(a) * d)) { sx += Math.cos(a); sz += Math.sin(a); }
  return Math.atan2(sz, sx);
}
// Jog Falls: the Sharavathi drops west into its gorge north of the gallery. Try lines across the slope and keep the one with the
// greatest drop from the lip (where the ground starts to fall away) to the foot (where it levels out): [top x, foot x, z] from the centre
function jogLine(S) {
  if (S.falls) return S.falls;
  const H = (lx, dz) => terrainHeight(S.cx + lx, S.cz + dz);
  let best = [-100, -400, 650], drop = 0;
  for (let dz = 350; dz <= 1000; dz += 25) {
    let top = null, bot = null;
    for (let lx = 400; lx > -900; lx -= 10) if ((H(lx, dz) - H(lx - 30, dz)) / 30 > 0.5) { top = lx; break; }
    if (top === null) continue;
    for (let lx = top - 40; lx > -1200; lx -= 10) if ((H(lx, dz) - H(lx - 30, dz)) / 30 < 0.15) { bot = lx; break; }
    if (bot === null) continue;
    const d = H(top, dz) - H(bot, dz);
    if (d > drop) { drop = d; best = [top, bot, dz]; }
  }
  S.falls = best; S.fallsDrop = drop;
  return best;
}
// the four streams of Jog, side by side down the cliff: Raja (the widest), Rani, Roarer and Rocket
function writeJog(S, time) {
  const [top, bot, z0] = jogLine(S), x = S.cx, z = S.cz + z0, Hx = (lx, dz) => Math.max(terrainHeight(x + lx, z + dz), drawnHeight(x + lx, z + dz)) + 3, n = 22;
  for (const [dz, w, c] of [[-42, 22, 1], [-14, 12, 0.94], [10, 15, 0.97], [34, 8, 0.9]]) {
    for (let k = 0; k < n; k++) {
      const a = top + (bot - top) * k / n, b = top + (bot - top) * (k + 1) / n, t = (k + 0.5) / n;
      const ww = w * (0.7 + 0.5 * Math.sin(t * 3.14)), pulse = 0.5 + 0.5 * Math.sin(time * 7 - k * 0.9 + dz);
      putSolid(x + a, Hx(a, dz), z + dz, x + b, Hx(b, dz), z + dz, ww, ww, 8, 0.07, 0, 0.9 * c, 0.95 * c, c, 0.9, 0.25 + 0.35 * pulse);
    }
  }
  const fy = terrainHeight(x + bot - 20, z);
  for (let k = 0; k < 7; k++) {   // spray rising from the pool
    const ph = time * 0.6 + k * 0.9, r = 16 + 12 * (ph % 1), sx = x + bot - 20 - (k % 3) * 14, sz = z + Math.sin(k * 2.1) * 30;
    putSolid(sx, fy + 2 + (ph % 1) * 20, sz, sx, fy + 4 + (ph % 1) * 20, sz, r, r, 2, 0.6, 0, 0.92, 0.94, 0.96, 0.2, 0.25);
  }
}

const RATH_X = [118, 168, 218];   // how far down the Grand Road of Puri each chariot stands, all clear of the road that crosses it at 265
function placeModel(put, S) {
  const x = S.cx, z = S.cz, y = terrainHeight(x, z), Y = (a, b) => terrainHeight(a, b);
  switch (S.m) {
    case 14: { // Rann of Kutch: the Rann Utsav tent town, round bhunga huts with conical thatch, a viewing tower on the salt
      for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {   // rows of white festival tents with saffron trim
        const tx = x - 120 + c * 16, tz = z + 70 + r * 18, ty = Y(tx, tz);
        put(tx, ty, tz, 9, 3.2, 7, 0, 0.97, 0.96, 0.93, 0); put(tx, ty + 3.2, tz, 9.4, 0.5, 7.4, 0, 1, 0.55, 0.12, 1);
        put(tx, ty + 3.7, tz, 6, 1.8, 7, 0, 0.95, 0.94, 0.9, 0); put(tx, ty + 0, tz + 3.55, 2, 2.6, 0.1, 0, 0.75, 0.15, 0.12, 1);
      }
      for (let i = 0; i < 7; i++) {   // bhungas: round mud huts, white walls with a painted band, a cone of thatch
        const a = i * 0.9, hx = x + 90 + Math.cos(a) * 40, hz = z - 60 + Math.sin(a) * 40, hy = Y(hx, hz);
        for (let k = 0; k < 2; k++) put(hx, hy, hz, 7, 3.4, 7, k * 0.785, 0.95, 0.92, 0.86, 0);
        put(hx, hy + 1.6, hz, 7.15, 0.5, 7.15, 0, 0.8, 0.25, 0.15, 1);
        for (let t = 0; t < 4; t++) put(hx, hy + 3.4 + t * 1.1, hz, 8.4 - t * 2, 1.1, 8.4 - t * 2, t * 0.4, 0.62, 0.5, 0.3, 0);
      }
      const vx = x - 40, vz = z - 80, vy = Y(vx, vz);   // the viewing tower
      for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) put(vx + a, vy, vz + b, 0.6, 12, 0.6, 0, 0.55, 0.4, 0.25, 0);
      put(vx, vy + 12, vz, 9, 0.6, 9, 0, 0.6, 0.45, 0.28, 0); put(vx, vy + 12.6, vz, 9.4, 1, 9.4, 0, 0.5, 0.36, 0.22, 0);
      put(vx, vy + 15.5, vz, 10, 1.4, 10, 0.785, 0.85, 0.3, 0.15, 1);
      for (let k = 0; k < 9; k++) put(vx + 4, vy + k * 1.35, vz - 5.5 - k * 0.6, 1.6, 0.25, 0.8, 0, 0.5, 0.36, 0.22, 0);   // the stair
      for (let k = 0; k < 16; k++) { const lz = z - 400 + k * 60, lx = x - 300; put(lx, Y(lx, lz), lz, 0.3, 3, 0.3, 0, 0.3, 0.25, 0.2, 0); put(lx, Y(lx, lz) + 3, lz, 0.8, 0.8, 0.8, 0, 1, 0.8, 0.4, 3); }   // lantern posts out onto the salt
      const cx = x + 30, cz = z + 20, cy = Y(cx, cz);   // a camel cart
      mdlFor('cart', cx, cy, cz, 1, 1, 1, 0, WHITE3, () => put(cx, cy, cz, 2.4, 1.5, 4.2, 0, 0.55, 0.38, 0.2, 0));
      mdlKeep(() => { beast('camel', cx, Y(cx, cz + 4.6), cz + 4.6, 0, 0, 0, 0, [0.78, 0.61, 0.4], 1, 0, 0); person({ head: 'heads', top: [0.95, 0.94, 0.9], low: [0.95, 0.94, 0.9], cap: [0.85, 0.2, 0.15], skirt: 'robe' }, cx + 1.6, Y(cx + 1.6, cz + 5), cz + 5, -0.4, 0, 0, 1, 0, 0); });
      break;
    }
    case 15: { // Kerala backwaters: kettuvallam houseboats moored on the lake, a long snake boat with its rowers, palms on the bunds
      const W = waterSpots(S, 7, 120, 1600, 90);
      W.forEach(([bx, bz], i) => {
        if (i === 6) return;
        const f = i * 0.7, wl = Y(bx, bz) + 0.3;   // the real water surface there
        mdlFor('houseboat', bx, wl, bz, 1, 1, 1, f, WHITE3, () => {   // a jackwood hull, a cabin of woven bamboo under a curved thatch
          put(bx, wl - 0.6, bz, 4.4, 1.6, 22, f, 0.32, 0.2, 0.12, 0); put(bx, wl + 1, bz, 3.8, 2.6, 13, f, 0.85, 0.78, 0.6, 0);
        });
      });
      if (W.length > 6) {   // the chundan vallam: a snake boat 40 m long, its stern rising high, rowers in a line
        const [bx, bz] = W[6], wl = Y(bx, bz) + 0.3;
        mdlFor('snakeboat', bx, wl, bz, 1, 1, 1, 0, WHITE3, () => put(bx, wl - 0.2, bz, 1.6, 0.9, 38, 0, 0.08, 0.07, 0.06, 2));
      }
      for (let i = 0; i < 30; i++) {   // palms along the banks nearest the centre
        const a = i * 0.71, r = 60 + (i % 5) * 45, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        if (siteWater(px, pz)) continue;
        palm(put, px, Y(px, pz), pz, 11 + (i % 4) * 2, i);
      }
      const jx = x + 20, jz = z, jy = Y(jx, jz);   // a little jetty and a toddy shop
      put(jx, jy - 0.5, jz, 6, 3.6, 5, 0, 0.75, 0.6, 0.4, 0); put(jx, jy + 3.1, jz, 7, 1.6, 6, 0, 0.62, 0.48, 0.28, 1);
      break;
    }
    case 16: { // Sundarbans: the Sajnekhali-style watchtower, a forest camp on stilts, a launch at the jetty, mangroves on the banks
      const tx = x - 30, tz = z + 30, ty = Y(tx, tz);
      for (const [a, b] of [[-3.5, -3.5], [3.5, -3.5], [-3.5, 3.5], [3.5, 3.5]]) put(tx + a, ty, tz + b, 0.7, 18, 0.7, 0, 0.62, 0.62, 0.6, 0);
      for (let k = 1; k < 4; k++) put(tx, ty + k * 5.6, tz, 8, 0.4, 8, 0, 0.55, 0.55, 0.53, 0);   // the landings
      put(tx, ty + 18, tz, 9.5, 0.6, 9.5, 0, 0.6, 0.6, 0.58, 0); put(tx, ty + 18.6, tz, 9.5, 1.1, 9.5, 0, 0.3, 0.5, 0.3, 0);   // lookout and its green rail
      put(tx, ty + 21.6, tz, 10.5, 0.8, 10.5, 0.785, 0.2, 0.42, 0.22, 1);
      for (let i = 0; i < 3; i++) { const hx = x + 40 + i * 16, hz = z - 30, hy = Y(hx, hz); for (const [a, b] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) put(hx + a, hy, hz + b, 0.4, 2.2, 0.4, 0, 0.4, 0.3, 0.2, 0);
        put(hx, hy + 2.2, hz, 9, 3.2, 7, 0, 0.82, 0.76, 0.62, 0); put(hx, hy + 5.4, hz, 10, 1.8, 8, 0, 0.35, 0.3, 0.22, 1); }
      const W = waterSpots(S, 1, 200, 1400, 50);
      if (W.length) { const [bx, bz] = W[0], wl = Y(bx, bz) + 0.3; mdlFor('launch', bx, wl, bz, 1, 1, 1, 0.3, [0.2, 0.36, 0.55], () => { put(bx, wl - 0.5, bz, 3.6, 1.6, 13, 0.3, 0.2, 0.36, 0.55, 0); put(bx, wl + 1.1, bz, 3, 2.2, 6, 0.3, 0.92, 0.92, 0.88, 0); }); }
      for (let i = 0; i < 60; i++) {   // mangroves where the land meets the creeks: a canopy on splayed stilt roots
        const a = i * 0.37, r = 150 + (i * 53) % 900, mx = x + Math.cos(a) * r, mz = z + Math.sin(a) * r;
        if (siteWater(mx, mz) || !(siteWater(mx + 30, mz) || siteWater(mx - 30, mz) || siteWater(mx, mz + 30) || siteWater(mx, mz - 30))) continue;
        const my = Y(mx, mz);
        for (let k = 0; k < 4; k++) put(mx + Math.cos(k * 1.57) * 1.6, my - 0.3, mz + Math.sin(k * 1.57) * 1.6, 0.3, 2.2, 0.3, k, 0.3, 0.26, 0.2, 0);
        put(mx, my + 2, mz, 0.5, 4, 0.5, 0, 0.32, 0.26, 0.2, 0); put(mx, my + 5, mz, 7, 3, 7, i, 0.14, 0.32, 0.14, 2);
      }
      break;
    }
    case 17: { // Dudhsagar: the falls as white sheets down the real cliff, mist over the pool, the railway bridge across the front
      const [top, bot] = fallsLine(S), Hx = lx => Y(x + lx, z);   // the falling water itself is drawn every frame (writeDudhsagar)
      const py = Hx(bot - 30);
      put(x + bot - 40, py - 0.8, z, 70, 1, 80, 0, 0.2, 0.42, 0.42, 2);   // the pool
      const bxL = top + (bot - top) * 0.42, by = Hx(bxL) + 6, bx = x + bxL - 14;   // the railway bridge, partway down, across the front
      put(bx, by, z, 7, 1.4, 340, 0, 0.42, 0.38, 0.34, 0);                    // the deck
      for (let k = -4; k <= 4; k++) { const pz = z + k * 38, gy = Y(bx, pz); if (gy < by) put(bx, gy, pz, 5, by - gy, 5, 0, 0.45, 0.4, 0.36, 0); }   // stone piers
      for (const s of [-1, 1]) put(bx + s * 3.2, by + 1.4, z, 0.3, 1, 340, 0, 0.35, 0.32, 0.3, 0);   // parapets
      for (const sd of [-0.78, 0.78]) put(bx + sd, by + 1.4, z, 0.1, 0.15, 340, 0, 0.4, 0.38, 0.38, 1);   // the rails
      for (let k = 0; k < 7; k++) {   // a train stopped on the bridge: an engine and six maroon coaches
        const cz = z - 90 + k * 23;
        mdlFor(k ? 'ecoach' : 'eloco', bx, by + 1.55, cz, 1, 1, 1, Math.PI, [0.55, 0.12, 0.1], () => put(bx, by + 1.4, cz, 3.1, 4.2, 21, 0, 0.55, 0.12, 0.1, 0));
      }
      const vx = x + 10, vz = z - 40, vy = Y(vx, vz);   // a viewpoint shelter at the top
      for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) put(vx + a, vy, vz + b, 0.4, 3, 0.4, 0, 0.4, 0.3, 0.2, 0);
      put(vx, vy + 3, vz, 8, 1.4, 8, 0.785, 0.6, 0.22, 0.14, 1);
      break;
    }
    case 18: { // Varkala: the helipad launch on the cliff top, cafés and palms along the edge, steps down to Papanasam beach,
      // fishing boats on the sand, and the old Janardanaswamy temple a little inland
      const tide = lz => -(S.p[2][1] + Math.sin(lz * 0.0004) * 200), edge = lz => tide(lz) + COAST_BEACH + COAST_FACE + 6;
      const hx = x + 40, hz = z, hy = Y(hx, hz);   // the helipad: a white H on a pale disc, where the tandem pilots launch
      put(hx, hy, hz, 30, 0.25, 30, 0.785, 0.62, 0.6, 0.55, 0); put(hx, hy, hz, 30, 0.26, 30, 0, 0.62, 0.6, 0.55, 0);
      for (const s of [-1, 1]) put(hx + s * 4, hy + 0.27, hz, 1.6, 0.05, 11, 0, 0.97, 0.97, 0.95, 0);
      put(hx, hy + 0.27, hz, 8, 0.05, 1.6, 0, 0.97, 0.97, 0.95, 0);
      const wx = hx + 22, wz = hz + 14, wy = Y(wx, wz);   // a windsock: onshore means it points inland
      put(wx, wy, wz, 0.2, 6, 0.2, 0, 0.6, 0.6, 0.6, 1); put(wx + 1.6, wy + 5.6, wz, 3.2, 0.8, 0.8, 0, 1, 0.45, 0.1, 1);
      for (let k = 0; k < 22; k++) {   // the cliff-top walk: palms on the edge, cafés behind them with thatch and bright awnings
        const cz = z - 1400 + k * 130, ex = x + edge(cz - z) + 4, ey = Y(ex, cz);
        palm(put, ex + (k % 3) * 3, ey, cz + 20, 9 + (k % 4) * 2, k);
        if (k % 2) continue;
        const bx = ex + 22, by = Y(bx, cz), c = [[0.9, 0.3, 0.2], [0.15, 0.55, 0.6], [0.95, 0.75, 0.2], [0.5, 0.3, 0.6]][k % 4];
        put(bx, by, cz, 12, 3.4, 9, 0, 0.82, 0.74, 0.6, 0); put(bx, by + 3.4, cz, 13, 1.6, 10, 0.785, 0.6, 0.45, 0.25, 0);
        put(bx - 7, by + 2.6, cz, 2.4, 0.15, 9, 0, c[0], c[1], c[2], 1);
      }
      const sz = z + 260, top = edge(sz - z), foot = tide(sz - z) + COAST_BEACH;   // steps down the face to the beach
      for (let k = 0; k < 14; k++) { const t = k / 13, sx = x + top - 6 - (top - 6 - foot + 4) * t; put(sx, Y(sx, sz) - 0.3, sz, 3, 0.6, 3.6, 0, 0.62, 0.36, 0.26, 0); }
      for (let i = 0; i < 9; i++) {   // fishing boats drawn up on the sand, and a few out beyond the surf
        const bz = z + 420 + i * 70, onSand = i < 6, bx = x + tide(bz - z) + (onSand ? 18 + (i % 2) * 14 : -120 - i * 25), by = onSand ? Y(bx, bz) : S.wl;
        const c = [i % 2 ? 0.2 : 0.75, 0.35, i % 2 ? 0.55 : 0.2], f = 0.15 * (i % 3) + (onSand ? 1.35 : 0);   // on the sand their prows point to the sea
        mdlFor('boat', bx, by + (onSand ? 0.38 : 0), bz, 1, 1, 1, f, c, () => put(bx, by, bz, 2.1, 1, 8.4, f, c[0], c[1], c[2], 1));
      }
      const tx = x + 520, tz = z + 300, ty = Y(tx, tz);   // Janardanaswamy temple: a Kerala temple, low walls and tiered sloping roofs
      put(tx, ty, tz, 22, 4, 22, 0, 0.9, 0.86, 0.78, 0);
      for (let t = 0; t < 3; t++) put(tx, ty + 4 + t * 2.4, tz, 18 - t * 5, 2.4, 18 - t * 5, 0, 0.45, 0.22, 0.14, 1);
      put(tx, ty + 11.2, tz, 1.4, 2.2, 1.4, 0, 0.95, 0.75, 0.25, 1);
      for (let i = 0; i < 6; i++) put(tx - 16, ty, tz - 8 + i * 3, 0.3, 4, 0.3, 0, 0.8, 0.7, 0.4, 3);   // a lamp tower
      break;
    }
    case 19: { // Darjeeling: the Batasia Loop (the toy train is drawn every frame: writeToyTrain), its garden and memorial,
      // a ridge of bright houses, Ghoom monastery, prayer flags, and tea bushes in rows down the slopes
      const [lx0, lz0, R] = BATASIA, bx = x + lx0, bz = z + lz0, by = Y(bx, bz);
      for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283, rx = bx + Math.cos(a) * R, rz = bz + Math.sin(a) * R; put(rx, Y(rx, rz) - 0.1, rz, 2.6, 0.3, 1.2, -a, 0.3, 0.26, 0.22, 0); }   // the track bed
      put(bx, by - 0.2, bz, R * 1.5, 0.35, R * 1.5, 0, 0.26, 0.5, 0.2, 0); put(bx, by - 0.2, bz, R * 1.5, 0.36, R * 1.5, 0.785, 0.26, 0.5, 0.2, 0);   // the garden
      for (let i = 0; i < 24; i++) { const a = i * 0.8, r = 8 + (i * 7) % 30; put(bx + Math.cos(a) * r, by + 0.1, bz + Math.sin(a) * r, 1.4, 0.6, 1.4, 0, ...[[0.9, 0.2, 0.3], [1, 0.8, 0.2], [0.9, 0.5, 0.8]][i % 3], 0); }   // flower beds
      put(bx, by, bz, 3, 1.2, 3, 0, 0.6, 0.58, 0.55, 0); put(bx, by + 1.2, bz, 1.4, 9, 1.4, 0, 0.62, 0.6, 0.58, 0);   // the war memorial
      for (let k = 0; k < 16; k++) {   // houses down the ridge: white, pink, blue and green walls, red and green tin roofs
        const hx = x - 220 + (k % 4) * 16, hz = z - 160 + Math.floor(k / 4) * 22, hy = Y(hx, hz), c = [[0.95, 0.93, 0.88], [0.95, 0.6, 0.65], [0.5, 0.7, 0.9], [0.6, 0.85, 0.6]][k % 4];
        put(hx, hy - 2, hz, 10, 6 + (k % 3) * 2.5, 9, 0, c[0], c[1], c[2], 0); put(hx, hy + 4 + (k % 3) * 2.5, hz, 11, 1.2, 10, 0, k % 2 ? 0.7 : 0.2, k % 2 ? 0.15 : 0.45, k % 2 ? 0.12 : 0.25, 1);
      }
      const gx = x + 300, gz = z - 120, gy = Y(gx, gz);   // Ghoom monastery: white walls, a red band, a gold roof
      put(gx, gy - 1, gz, 18, 8, 14, 0.2, 0.95, 0.93, 0.88, 0); put(gx, gy + 5, gz, 18.2, 1.2, 14.2, 0.2, 0.65, 0.12, 0.1, 1);
      put(gx, gy + 7, gz, 20, 1.4, 16, 0.2, 0.85, 0.65, 0.2, 1); put(gx, gy + 8.4, gz, 3, 2.5, 3, 0.2, 0.95, 0.75, 0.25, 3);
      for (let f = 0; f < 3; f++) for (let k = 0; k < 14; k++) {   // prayer flags strung down from the monastery: blue, white, red, green, yellow
        const t = k / 13, fx = gx - 10 - t * 60, fz = gz + 10 + f * 12 + t * 20, fy = Y(fx, fz) + 7 - Math.sin(t * 3.14) * 3;
        put(fx, fy, fz, 0.8, 1, 0.05, 0.5, ...[[0.2, 0.35, 0.9], [0.95, 0.95, 0.95], [0.9, 0.15, 0.12], [0.15, 0.65, 0.25], [1, 0.85, 0.1]][k % 5], 1);
      }
      for (let row = 0; row < 12; row++) for (let k = 0; k < 11; k++) {   // tea: low clipped bushes in rows along the slope, shade trees among them
        const tx = x + 420 + k * 9, tz = z + 60 + row * 7 + (k % 2) * 1.5, ty = Y(tx, tz);
        put(tx, ty - 0.2, tz, 1.6, 1.1, 1.6, k * 0.3, 0.12, 0.36, 0.12, 2);
        if (row % 4 === 0 && k % 5 === 2) { put(tx, ty, tz, 0.4, 7, 0.4, 0, 0.4, 0.32, 0.24, 0); put(tx, ty + 7, tz, 6, 2, 6, 0, 0.2, 0.42, 0.16, 2); }
      }
      break;
    }
    case 20: { // Spiti: Key monastery stacked white up its hill, whitewashed village houses with flat roofs, barley fields, chortens
      const [kx, kz] = keyGompa(S), ky = Y(kx, kz);
      for (let k = 0; k < 9; k++) {   // stacked buildings, climbing the slope toward the top of the hill
        const a = k * 0.7, r = 26 - k * 2.4, hx = kx + Math.cos(a) * r, hz = kz + Math.sin(a) * r, hy = Y(hx, hz);
        put(hx, hy - 3, hz, 12 - k * 0.6, 7 + (k % 3) * 2, 10 - k * 0.5, a, 0.94, 0.92, 0.88, 0);
        put(hx, hy + 4 + (k % 3) * 2, hz, 12.4 - k * 0.6, 0.8, 10.4 - k * 0.5, a, 0.55, 0.15, 0.12, 1);   // the maroon parapet
        for (let w = -1; w <= 1; w++) put(hx + Math.cos(a + 1.57) * w * 3, hy + 1.5, hz + Math.sin(a + 1.57) * w * 3, 1, 1.6, 10.6 - k * 0.5, a, 0.12, 0.1, 0.1, 0);   // dark windows
      }
      put(kx, ky + 8, kz, 6, 5, 6, 0, 0.95, 0.93, 0.9, 0); put(kx, ky + 13, kz, 6.4, 1, 6.4, 0, 0.85, 0.65, 0.2, 3);   // the top hall, its gilt roof
      for (let i = 0; i < 14; i++) {   // the village by the fields: flat-roofed whitewashed houses, firewood stacked on the roofs
        const vx = x - 160 + (i % 5) * 18, vz = z + 120 + Math.floor(i / 5) * 20, vy = Y(vx, vz);
        put(vx, vy - 1, vz, 9, 5, 8, 0.1, 0.92, 0.9, 0.86, 0); put(vx, vy + 4, vz, 8, 0.8, 7, 0.1, 0.45, 0.33, 0.2, 0);
      }
      for (let i = 0; i < 6; i++) { const fx = x + 60 + (i % 3) * 48, fz = z + 140 + Math.floor(i / 3) * 40; put(fx, Y(fx, fz) - 0.2, fz, 40, 0.4, 34, 0, ...(i % 2 ? [0.55, 0.7, 0.25] : [0.75, 0.68, 0.3]), 0); }   // barley and peas
      for (let i = 0; i < 5; i++) { const cx = x + 20 + i * 9, cz = z - 60, cy = Y(cx, cz); put(cx, cy, cz, 3, 2, 3, 0, 0.95, 0.94, 0.9, 0); put(cx, cy + 2, cz, 1.8, 2.4, 1.8, 0.785, 0.95, 0.94, 0.9, 0); put(cx, cy + 4.4, cz, 0.5, 1.6, 0.5, 0, 0.85, 0.6, 0.2, 3); }   // chortens
      break;
    }
    default: if (S.m >= 21) hillModel(put, S, x, y, z, Y);   // the popular North India places (below)
  }
}

// Darjeeling's Batasia Loop: centre (local x, z) and radius of the circle of track, on the flat ground by the landing field
const BATASIA = [60, 40, 55];
const toyTrain = { on: false, x: 0, y: 0, z: 0 };   // where its engine is now, for the sound
// the toy train: a little blue engine and three coaches running round the loop, drawn every frame while you are near
function writeToyTrain(S, time) {
  const [lx0, lz0, R] = BATASIA, cx = S.cx + lx0, cz = S.cz + lz0, a0 = time * 3 / R;   // about 3 m/s, as slow as the real one on the loop
  for (let i = 0; i < 4; i++) {
    const a = a0 - i * 6.5 / R, b = a - 5.8 / R, ax = cx + Math.cos(a) * R, az = cz + Math.sin(a) * R, bx = cx + Math.cos(b) * R, bz = cz + Math.sin(b) * R;
    const y = terrainHeight((ax + bx) / 2, (az + bz) / 2) + 0.2;
    carModel(i ? 'coach' : 'loco', ax, y, az, bx, y, bz);
    if (!i) { toyTrain.on = true; toyTrain.x = ax; toyTrain.y = y + 1.5; toyTrain.z = az; }
    if (!i) for (let p = 0; p < 5; p++) { const f = (time * 0.5 + p / 5) % 1, u = a - (1.2 + f * 5) / R; solidBall(cx + Math.cos(u) * R, y + 3.1 + f * 3, cz + Math.sin(u) * R, 0.2 + f * 0.6, 0.2 + f * 0.5, 0.2 + f * 0.6, 0.75 + f * 0.15, 0.75 + f * 0.15, 0.78 + f * 0.15, 0, 0); }   // steam
  }
}
// Spiti: Key monastery's hill, the highest point on gentle-enough ground 500 m to 1.6 km from the landing field
function keyGompa(S) {
  if (S.key) return S.key;
  let best = null, bh = -1e9;
  for (let r = 500; r <= 1600; r += 100) for (let a = 0; a < 6.283; a += 0.2) {
    const x = S.cx + Math.cos(a) * r, z = S.cz + Math.sin(a) * r, h = terrainHeight(x, z);
    if (h - S.p[0][2] > 260 || groundSlope(x, z) > 0.55) continue;
    if (h > bh) { bh = h; best = [x, z]; }
  }
  S.key = best || [S.cx + 600, S.cz];
  return S.key;
}

// Dudhsagar's water, drawn every frame while you are near: one smooth sheet down the real slope in three streams,
// brightening and dimming down its length so it seems to pour, and spray puffing at the foot
function writeDudhsagar(S, time) {   // (was writeFalls: that name is env.js's monsoon falls, and the two clashed)
  const [top, bot] = fallsLine(S), x = S.cx, z = S.cz, Hx = (lx, dz) => Math.max(terrainHeight(x + lx, z + dz), drawnHeight(x + lx, z + dz)) + 3, n = 22;
  for (const [dz, w, c] of [[0, 30, 1], [-34, 12, 0.92], [36, 10, 0.92]]) {
    for (let k = 0; k < n; k++) {
      const a = top + (bot - top) * k / n, b = top + (bot - top) * (k + 1) / n, t = (k + 0.5) / n;
      const ww = w * (0.7 + 0.5 * Math.sin(t * 3.14)), pulse = 0.5 + 0.5 * Math.sin(time * 7 - k * 0.9 + dz);
      putSolid(x + a, Hx(a, dz), z + dz, x + b, Hx(b, dz), z + dz, ww, ww, 8, 0.07, 0, 0.9 * c, 0.95 * c, c, 0.9, 0.25 + 0.35 * pulse);
    }
  }
  const fy = terrainHeight(x + bot - 25, z);
  for (let k = 0; k < 7; k++) {   // spray at the foot
    const ph = time * 0.6 + k * 0.9, r = 14 + 10 * (ph % 1), sx = x + bot - 20 - (k % 3) * 14, sz = z + Math.sin(k * 2.1) * 18;
    putSolid(sx, fy + 2 + (ph % 1) * 16, sz, sx, fy + 4 + (ph % 1) * 16, sz, r, r, 2, 0.6, 0, 0.92, 0.94, 0.96, 0.2, 0.25);
  }
}

// ---- a task at each new place (SITE_TASKS is by site index, after the three launch sites) ----
SITE_TASKS.push(
  { what: '🏮 Rann Utsav: fly the lantern trail over the white desert', item: [1, 0.75, 0.35], time: 220, reward: 2400, done: 'The white Rann by lantern light',
    lay: S => { const o = []; for (let k = 0; k < 7; k++) { const a = k * 0.9, d = 500 + k * 220, x = S.cx - 300 + Math.cos(a) * d * 0.4, z = S.cz - 400 + k * 230; o.push([x, terrainHeight(x, z) + 25, z]); } return o; } },
  { what: '🚣 Snake-boat race: skim the buoys across Punnamada lake', item: [1, 0.85, 0.2], time: 200, reward: 2400, done: 'Nehru Trophy pace · Alappuzha',
    lay: S => waterSpots(S, 7, 160, 2400, 220).map(([x, z]) => [x, terrainHeight(x, z) + 12, z]) },
  { what: '🐅 Tiger watch: check the creeks from the air for pugmarks', item: [1, 0.6, 0.1], time: 240, reward: 2500, done: 'Pugmarks by every creek · Sundarbans',
    lay: S => waterSpots(S, 6, 300, 3000, 400).map(([x, z]) => [x, terrainHeight(x, z) + 12, z]) },
  { what: '🌊 Sea of milk: fly down the falls from the top to the pool', item: [0.85, 0.95, 1], time: 160, reward: 2500, done: 'Down Dudhsagar, through the spray',
    lay: S => { const [top, bot] = fallsLine(S), o = []; for (let k = 0; k < 6; k++) { const lx = top + 40 - (top - bot + 80) * k / 5; o.push([S.cx + lx, terrainHeight(S.cx + lx, S.cz) + 22, S.cz]); } return o; } },
  { what: '🪂 Cliff run: soar the rings along the Varkala cliff band, out over the beach', item: [1, 0.55, 0.3], time: 240, reward: 2600, done: 'The length of the Varkala cliff',
    // just seaward of the edge, 25 to 45 m over the cliff top: where the sea breeze, thrown up by the face, holds you
    lay: S => { const o = []; for (let k = 0; k < 7; k++) { const lz = -900 + k * 300, lx = -(S.p[2][1] + Math.sin(lz * 0.0004) * 200) + COAST_BEACH - 10; o.push([S.cx + lx, S.p[0][2] + 25 + (k % 3) * 10, S.cz + lz]); } return o; } },
  { what: '🚂 Toy train: circle the Batasia Loop over the train, then down over the tea', item: [0.3, 0.55, 1], time: 200, reward: 2400, done: 'Round the Batasia Loop with the toy train',
    lay: S => { const [lx0, lz0, R] = BATASIA, o = []; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283, x = S.cx + lx0 + Math.cos(a) * (R + 40), z = S.cz + lz0 + Math.sin(a) * (R + 40); o.push([x, terrainHeight(x, z) + 40, z]); }
      for (let k = 0; k < 2; k++) { const x = S.cx + 450 + k * 60, z = S.cz + 100; o.push([x, terrainHeight(x, z) + 30, z]); } return o; } },
  { what: '🏔️ Key Gompa: ring the monastery on its hill, in the thin air at 4,000 m', item: [0.95, 0.9, 0.8], time: 240, reward: 2600, done: 'Around Key monastery, in the thin air of Spiti',
    lay: S => { const [kx, kz] = keyGompa(S), o = []; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, x = kx + Math.cos(a) * 140, z = kz + Math.sin(a) * 140; o.push([x, Math.max(terrainHeight(x, z), terrainHeight(kx, kz)) + 45, z]); } return o; } },
);

// ---- the popular places of North India (SITES m 21 to 35), each on its real ground ----
// small builders shared by them: a deodar, a hill-town house, a row of prayer flags, boats on the real water, the shore
function deodar(put, Y, x, z, h, i) {   // a tall Himalayan cedar: a straight trunk and tiers of drooping branches, narrowing to the top
  const y = Y(x, z); put(x, y, z, 0.7, h, 0.7, 0, 0.32, 0.24, 0.18, 0);
  for (let t = 0; t < 4; t++) put(x, y + h * (0.3 + t * 0.17), z, h * (0.42 - t * 0.09), h * 0.16, h * (0.42 - t * 0.09), i * 0.7 + t * 0.4, 0.12, 0.26, 0.15, 2);
}
function hillHouse(put, Y, x, z, i, cols) {   // walls in the town's colours on a stone plinth, a pitched tin roof (red or green)
  const y = Y(x, z), c = cols[i % cols.length], w = 8 + (i % 3) * 2, h = 6 + (i % 4) * 2.2, r = (i * 0.37) % 0.5;
  put(x, y - 2.5, z, w + 0.6, 2.6, w * 0.8 + 0.6, r, 0.45, 0.43, 0.4, 0);
  put(x, y, z, w, h, w * 0.8, r, c[0], c[1], c[2], 0);
  put(x, y + h, z, w + 1.4, 1.6, w * 0.8 + 1.4, r, ...(i % 3 ? [0.62, 0.16, 0.12] : [0.18, 0.42, 0.26]), 1);
  put(x, y + h + 1.6, z, w * 0.6, 1.2, w * 0.8 + 1, r, ...(i % 3 ? [0.55, 0.14, 0.1] : [0.15, 0.36, 0.22]), 1);
}
function flagLine(put, Y, x0, z0, x1, z1, up, n) {   // Tibetan prayer flags: blue, white, red, green, yellow
  for (let k = 0; k < n; k++) { const t = k / (n - 1), x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = Math.max(Y(x0, z0), Y(x1, z1)) + up - Math.sin(t * 3.14) * up * 0.35;
    put(x, y, z, 0.9, 1.1, 0.05, Math.atan2(x1 - x0, z1 - z0) + 1.57, ...[[0.2, 0.35, 0.9], [0.95, 0.95, 0.95], [0.9, 0.15, 0.12], [0.15, 0.65, 0.25], [1, 0.85, 0.1]][k % 5], 1); }
}
function boatsOn(put, Y, S, n, r0, r1, gap, kind) {   // boats on the real water: 0 rowing boats, 1 shikaras, 2 houseboats, 3 Sangam boats
  waterSpots(S, n, r0, r1, gap).forEach(([bx, bz], i) => {
    const f = i * 0.9, wl = Y(bx, bz) + 0.3;
    if (kind === 2) { put(bx, wl - 0.6, bz, 5, 1.8, 24, f, 0.36, 0.22, 0.12, 0); put(bx, wl + 1.2, bz, 4.6, 3, 18, f, 0.55, 0.36, 0.2, 0); put(bx, wl + 4.2, bz, 5.2, 0.8, 19, f, 0.3, 0.2, 0.12, 1); }
    else if (kind === 1) { put(bx, wl - 0.3, bz, 1.4, 0.7, 9, f, 0.3, 0.16, 0.1, 0); put(bx, wl + 1.4, bz, 1.6, 0.3, 4, f, ...[[0.85, 0.15, 0.2], [0.95, 0.75, 0.2], [0.2, 0.5, 0.8]][i % 3], 1); for (const e of [-1.6, 1.6]) put(bx + Math.sin(f) * e, wl + 0.3, bz + Math.cos(f) * e, 0.15, 1.1, 0.15, f, 0.3, 0.2, 0.1, 0); }
    else if (kind === 3) { put(bx, wl - 0.3, bz, 2.6, 0.9, 10, f, 0.5, 0.3, 0.15, 0); put(bx, wl + 0.6, bz, 2.8, 0.2, 3, f, 0.95, 0.55, 0.1, 1); }
    else { put(bx, wl - 0.3, bz, 1.6, 0.6, 5, f, ...[[0.85, 0.2, 0.15], [0.95, 0.95, 0.9], [0.2, 0.45, 0.85]][i % 3], 0); if (i % 3 === 0) { put(bx, wl, bz, 0.15, 6, 0.15, f, 0.9, 0.9, 0.88, 0); put(bx + 0.6, wl + 1.5, bz, 0.05, 4, 2.2, f, 0.97, 0.97, 0.95, 1); } }
  });
}
// dry ground right by the real water: n spots between r0 and r1 from the centre, gap apart (for ghats, diyas, the lake shore)
function shoreSpots(S, n, r0, r1, gap) {
  const o = [];
  for (let ring = r0; ring <= r1 && o.length < n; ring += 25) for (let a = 0; a < 6.283 && o.length < n; a += 25 / ring) {
    const x = S.cx + Math.cos(a) * ring, z = S.cz + Math.sin(a) * ring;
    if (siteWater(x, z) || !(siteWater(x + 30, z) || siteWater(x - 30, z) || siteWater(x, z + 30) || siteWater(x, z - 30))) continue;
    if (o.some(p => Math.hypot(p[0] - x, p[1] - z) < gap)) continue;
    o.push([x, z]);
  }
  return o;
}
// the highest ground between r0 and r1 from the centre (a ridge top, the head of a ski run), or the lowest (the foot of a yatra)
function siteTop(S, r0, r1, low) {
  const k = low ? 'low' + r1 : 'top' + r1; S.tops = S.tops || {}; if (S.tops[k]) return S.tops[k];
  let best = [S.cx + r0, S.cz], bh = low ? 1e9 : -1e9;
  for (let r = r0; r <= r1; r += 100) for (let a = 0; a < 6.283; a += 100 / r) {
    const x = S.cx + Math.cos(a) * r, z = S.cz + Math.sin(a) * r, h = terrainHeight(x, z);
    if (siteWater(x, z)) continue;
    if (low ? h < bh : h > bh) { bh = h; best = [x, z]; }
  }
  return (S.tops[k] = best);
}
// a line of n points from the centre (or from a) to b, each up metres over the ground
function lineTo(a, b, n, up, k0) { const o = []; for (let k = k0 === undefined ? 1 : k0; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; o.push([x, terrainHeight(x, z) + up, z]); } return o; }

// ---- the great bridges: where each one really crosses (from the site's centre, on its dry bank) ----
// [east, north of a point on it, bearing in degrees from north (null: the shortest crossing of the water there), deck over the water, underside, length (bearing only)]
const SITE_BRIDGES = {
  'Howrah Bridge': [-905, 0, null, 10, 8],              // 22.5851 N 88.3468 E, across the Hooghly
  'Bogibeel Bridge': [-1789, 2587, null, 17, 12],        // 27.4086 N 94.7603 E (Wikipedia), across the Brahmaputra
  'Atal Setu': [1284, 110, 110, 17, 14, 4600],           // out from Sewri across Mumbai harbour toward Chirle
};
const _sbr = {};
function siteBridge(S) {
  if (S.name in _sbr) return _sbr[S.name];
  const B = SITE_BRIDGES[S.name]; if (!B) return (_sbr[S.name] = null);
  let mx = S.cx + B[0], mz = S.cz + B[1], ax, az, bx, bz;
  if (B[2] !== null) {   // a long sea bridge: from the shore out along its bearing
    const a = B[2] * Math.PI / 180, dx = Math.sin(a), dz = Math.cos(a);
    let s = 0; while (s < 1500 && !siteWater(mx + dx * s, mz + dz * s)) s += 10;
    ax = mx + dx * (s - 80); az = mz + dz * (s - 80);
    let L = B[5]; while (L > 500 && Math.hypot(ax + dx * L - S.cx, az + dz * L - S.cz) > 6300) L -= 100;
    bx = ax + dx * L; bz = az + dz * L;
  } else {               // a river bridge: the shortest way across, through its real spot
    if (!siteWater(mx, mz)) { let bd = 1e9; for (let r = 20; r < 700; r += 20) for (let k = 0; k < 24; k++) { const x = mx + Math.cos(k * 0.2618) * r, z = mz + Math.sin(k * 0.2618) * r; if (siteWater(x, z) && r < bd) { bd = r; ax = x; az = z; } } if (bd < 1e9) { mx = ax; mz = az; } }
    const shore = (dx, dz) => { let run = 0; for (let s = 0; s < 6000; s += 20) { if (siteWater(mx + dx * s, mz + dz * s)) run = 0; else if ((run += 20) >= 240) return s - run + 20; } return -1; };
    let best = 1e9;
    for (let k = 0; k < 36; k++) {
      const a = k * Math.PI / 36, dx = Math.cos(a), dz = Math.sin(a), p = shore(dx, dz), q = shore(-dx, -dz);
      if (p < 0 || q < 0 || p + q >= best) continue;
      best = p + q; ax = mx - dx * (q + 50); az = mz - dz * (q + 50); bx = mx + dx * (p + 50); bz = mz + dz * (p + 50);
    }
    if (best === 1e9) return (_sbr[S.name] = null);
  }
  let w = 1e9; for (let t = 0.05; t < 0.96; t += 0.05) { const x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (siteWater(x, z)) w = Math.min(w, terrainHeight(x, z)); }
  if (w === 1e9) w = terrainHeight((ax + bx) / 2, (az + bz) / 2);
  return (_sbr[S.name] = { name: S.name, ax, az, bx, bz, water: w, top: w + B[3], bot: w + B[4] });
}
// draw a bridge from siteBridge: 'cant' Howrah's riveted cantilever, 'truss' Bogibeel's two-deck steel truss, 'sea' Atal Setu's concrete viaduct
function drawBridge(put, L, style) {
  const dx = L.bx - L.ax, dz = L.bz - L.az, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, nx = -uz, nz = ux, rot = Math.atan2(dz, dx);
  const P = (t, o) => [L.ax + ux * t + nx * (o || 0), L.az + uz * t + nz * (o || 0)];
  const seg = (t0, y0, t1, y1, o, w, h, c) => { const p0 = P(t0, o), p1 = P(t1, o), l = Math.hypot(t1 - t0, y1 - y0), mx = (p0[0] + p1[0]) / 2, mz = (p0[1] + p1[1]) / 2, my = (y0 + y1) / 2;
    if (Math.abs(y1 - y0) < 0.5) put(mx, my - h / 2, mz, l, h, w, rot, c[0], c[1], c[2], 0);
    else { const n = Math.max(1, Math.ceil(Math.abs(y1 - y0) / 2.2)); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, p = P(t0 + (t1 - t0) * f, o); put(p[0], y0 + (y1 - y0) * f - h / 2, p[1], Math.abs(t1 - t0) / n + 0.6, h, w, rot, c[0], c[1], c[2], 0); } } };
  const ground = t => { const p = P(t); return terrainHeight(p[0], p[1]); };
  if (style === 'cant') {
    const G = [0.56, 0.6, 0.6], W = 22, top = L.top, span = Math.min(457, len * 0.66), t1 = (len - span) / 2, t2 = t1 + span, H = 72;
    for (let t = 0; t < len; t += 12) { const p = P(t + 6); put(p[0], top - 1.4, p[1], 12.4, 1.4, W, rot, 0.42, 0.42, 0.42, 0); }   // the deck
    for (const o of [-W / 2, W / 2]) {
      for (const tt of [t1, t2]) { const p = P(tt, o); put(p[0], Math.min(ground(tt), L.water) - 2, p[1], 5, top + H - Math.min(ground(tt), L.water) + 2, 4, rot, ...G, 0); }   // the two great towers
      const curve = t => t < t1 ? top + 8 + (H - 8) * t / t1 : t > t2 ? top + 8 + (H - 8) * (len - t) / (len - t2) : top + 22 + (H - 22) * Math.pow(Math.abs((t - (t1 + t2) / 2) / (span / 2)), 1.6);
      for (let t = 0; t < len - 1; t += 16) { const t2b = Math.min(len, t + 16); seg(t, curve(t), t2b, curve(t2b), o, 1.6, 1.6, G); seg(t, top + 3, t2b, top + 3, o, 1.4, 1.4, G);
        const p = P(t, o), c = curve(t); put(p[0], top, p[1], 1, c - top, 1, rot, ...G, 0); }   // the top chord, the bottom chord and the verticals
    }
    for (let t = 8; t < len; t += 32) { const p = P(t), c = Math.min(top + 30, top + 8 + (H - 8) * 0.3); put(p[0], c, p[1], 1, 1, W, rot, ...G, 0); }   // cross girders overhead
  } else if (style === 'truss') {
    const G = [0.6, 0.63, 0.66], W = 14, top = L.top;
    for (let t = 0; t < len; t += 12) { const p = P(t + 6); put(p[0], top - 1.2, p[1], 12.4, 1.2, W, rot, 0.4, 0.4, 0.4, 0); put(p[0], top - 9, p[1], 12.4, 1, W, rot, 0.36, 0.32, 0.28, 0); }   // road on top, the railway below
    for (let t = 0; t <= len; t += 125) { const p = P(t), g = Math.min(ground(t), L.water); put(p[0], g - 2, p[1], 7, top - 9 - g + 2, W - 2, rot, 0.75, 0.74, 0.7, 0); }   // the piers, 125 m apart
    for (const o of [-W / 2, W / 2]) { seg(0, top + 8, len, top + 8, o, 1.2, 1.4, G); for (let t = 0; t < len; t += 25) { const p = P(t, o); put(p[0], top - 9, p[1], 1, 17, 1, rot, ...G, 0); seg(t, top - 8, t + 12.5, top + 7, o, 0.8, 0.8, G); seg(t + 12.5, top + 7, t + 25, top - 8, o, 0.8, 0.8, G); } }
  } else {
    const C = [0.8, 0.78, 0.74], W = 27, top = L.top;
    for (let t = 0; t < len; t += 12) { const p = P(t + 6); put(p[0], top - 2.6, p[1], 12.4, 2.6, W, rot, 0.45, 0.45, 0.46, 0); }
    for (let t = 30; t < len; t += 60) { const p = P(t), g = Math.min(ground(t), L.water); put(p[0], g - 2, p[1], 5, top - 2.6 - g + 2, 9, rot, ...C, 0); }
    for (const o of [-W / 2, W / 2]) { seg(0, top + 0.6, len, top + 0.6, o, 0.6, 1.2, [0.9, 0.9, 0.88]); for (let t = 20; t < len; t += 60) { const p = P(t, o); put(p[0], top, p[1], 0.3, 10, 0.3, rot, 0.3, 0.3, 0.3, 0); put(p[0], top + 10, p[1], 0.6, 0.4, 0.6, rot, 1, 0.95, 0.75, 3); } }
  }
}

// ---- the parks' roller coasters: one closed track, used for the drawing and for the ring ride along it ----
const _coast = {};
function coasterPath(S) {
  if (_coast[S.name]) return _coast[S.name];
  const ox = S.cx + 170, oz = S.cz - 40, base = terrainHeight(ox, oz), o = [];
  for (let i = 0; i < 96; i++) {
    const t = i / 96 * 6.2832, x = ox + Math.cos(t) * 150 + Math.sin(2 * t) * 40, z = oz + Math.sin(t) * 80;
    const h = 14 + 22 * Math.max(0, Math.sin(t * 2 + 0.6)) + 10 * Math.max(0, Math.sin(t * 5)), g = terrainHeight(x, z);
    o.push([x, Math.max(base + h, g + 6), z]);
  }
  return (_coast[S.name] = o);
}
function bridgeRings(S) { const L = siteBridge(S); if (!L) return tourRing(S, 6, 300, 30); const o = [], dx = L.bx - L.ax, dz = L.bz - L.az, n = Math.hypot(dx, dz); for (let k = 0; k < 8; k++) { const t = (k + 0.5) / 8, s = k % 2 ? 1 : -1; o.push([L.ax + dx * t - dz / n * s * 45, L.top + 22, L.az + dz * t + dx / n * s * 45]); } return o; }
function coasterRings(S) { const P = coasterPath(S), o = []; for (let i = 0; i < 12; i++) { const p = P[i * 8]; o.push([p[0], p[1] + 9, p[2]]); } return o; }
// a giant statue from the people's own models, s metres to a metre of a person: 'stand' in a robe and shawl, 'sit' with
// legs crossed, or 'bust' from the waist. Feet (or seat) at y, facing -z. The plain boxes drawn by boxes() stay as its walls
function statueFig(how, x, y, z, s, c, head, arms, boxes) {
  const first = MDL.list.length, sit = how !== 'stand', by = sit ? y - 0.8 * s + (how === 'sit' ? 0.12 * s : 0) : y;
  const at = (n, a, b, d, pitch, roll, col, sc, h) => mdlDyn('st' + n, x - a * s, by + b * s, z - d * s, Math.PI + (h || 0), pitch, roll, col, sc ? sc.map(v => v * s) : s);
  mdlFor('sttorso', x, by, z, s, s, s, -Math.PI, c, boxes);
  mdlKeep(() => {
    at(head, 0, 1.5, 0.01, 0, 0, c);
    for (let l = -1; l <= 1; l += 2) {
      at('arm', l * 0.215, 1.385, -0.005, arms[l < 0 ? 0 : 1], l * (how === 'stand' ? 0.1 : 0.22), c);
      if (how === 'sit') { at('arm', l * 0.09, 0.84, 0.02, 1.2, 0, c, [2.4, 0.72, 1.5], l * 0.85); at('trouser', l * 0.44, 0.78, 0.33, -1.5, 0, c, [1.25, 0.5, 0.8], Math.PI - l * 1.4); }
    }
    if (how === 'stand') { at('robe', 0, 0, 0, 0, 0, c.map(v => v * 0.9)); at('shawl', 0, 0, 0, 0, 0, c.map(v => v * 1.15)); }
  });
  return first;
}
function statueHair(put, x, y, z, R, H, c) { mdlFor('domer', x, y, z, R, H, R, 0, c, () => put(x, y, z, R, H, R, 0, ...c, 0)); }
// a statue's spiral: rings round it, climbing from its foot to its head
function statueSpiral(S, r, h0, h1, n, turns) { const o = [], y = terrainHeight(S.cx, S.cz); for (let k = 0; k < n; k++) { const a = k / n * 6.2832 * (turns || 1.5); o.push([S.cx + Math.cos(a) * r, y + h0 + (h1 - h0) * k / (n - 1), S.cz + Math.sin(a) * r]); } return o; }
// a whole amusement park: the coaster, a giant wheel, water slides and pools, rides, and the gate
function funPark(put, Y, S, gate) {
  const P = coasterPath(S), LEG = [0.85, 0.85, 0.85];
  for (let i = 0; i < P.length; i++) {
    const a = P[i];   // the posts: the track and its train are fun.js's
    if (i % 3 === 0) { const g = Y(a[0], a[2]); put(a[0], g, a[2], 0.6, a[1] - g - 0.5, 0.6, 0, ...LEG, 0); }
  }
  const wx = S.cx - 120, wz = S.cz + 90, wy = Y(wx, wz), R = 24;   // the giant wheel
  put(wx, wy, wz, 3, R + 4, 3, 0, ...LEG, 0);
  // its cabins and spokes turn: fun.js draws them
  for (let k = 0; k < 4; k++) {   // the water slides into the pools
    const sx = S.cx - 60 + k * 26, sz = S.cz - 120, sy = Y(sx, sz), c = PASTEL_RIDE[(k + 2) % PASTEL_RIDE.length];
    put(sx, sy, sz, 6, 18, 6, 0, 0.92, 0.9, 0.85, 0);
    for (let s = 0; s < 8; s++) put(sx + 2, sy + 17 - s * 2.2, sz - 6 - s * 5, 3, 0.8, 5.4, 0, ...c, 0);
    put(sx + 2, sy - 0.3, sz - 50, 18, 0.6, 14, 0, 0.3, 0.65, 0.85, 3);
  }
  put(S.cx - 20, Y(S.cx - 20, S.cz - 190) - 0.3, S.cz - 190, 70, 0.6, 30, 0, 0.3, 0.62, 0.86, 3);   // the wave pool
  for (let k = 0; k < 3; k++) { const cx = S.cx + 20 + k * 50, cz = S.cz + 120, cy = Y(cx, cz); put(cx, cy, cz, 2, 12, 2, 0, ...LEG, 0); put(cx, cy + 12, cz, 18, 1, 18, 0.39, ...PASTEL_RIDE[k], 1); }   // the spinning rides
  const gx = S.cx - 200, gz = S.cz, gy = Y(gx, gz);   // the gate
  if (gate === 'castle') { for (const s of [-1, 1]) { put(gx, gy, gz + s * 14, 9, 22, 9, 0, 0.62, 0.5, 0.78, 0); put(gx, gy + 22, gz + s * 14, 7, 6, 7, 0.785, 0.95, 0.75, 0.3, 1); } put(gx, gy + 12, gz, 6, 6, 20, 0, 0.62, 0.5, 0.78, 0); }
  else { for (const s of [-1, 1]) put(gx, gy, gz + s * 12, 4, 12, 4, 0, ...PASTEL_RIDE[s + 1], 0); put(gx, gy + 12, gz, 5, 3, 30, 0, 0.98, 0.85, 0.25, 0); }
  for (let k = 0; k < 10; k++) { const tx = S.cx - 160 + k * 14, tz = S.cz + 30, ty = Y(tx, tz); put(tx, ty, tz, 8, 3.5, 6, 0, ...PASTEL_RIDE[k % PASTEL_RIDE.length], 0); put(tx, ty + 3.5, tz, 9, 1, 7, 0, 0.95, 0.95, 0.92, 1); }   // food stalls
}
const PASTEL_RIDE = [[0.95, 0.3, 0.3], [0.3, 0.6, 0.95], [0.98, 0.8, 0.2], [0.35, 0.8, 0.45], [0.85, 0.45, 0.9], [1, 0.55, 0.2]];

function hillModel(put, S, x, y, z, Y) {
  const pw = (px, py, pz, w, h, d, r, cr, cg, cb, k) => put(px, py, pz, w, h, d, r, cr, cg, cb, k || (h > 4.5 ? 0.25 : 0));   // tall boxes as plain stone, steel or bronze: no rows of windows on a statue
  const PASTEL = [[0.95, 0.9, 0.78], [0.9, 0.62, 0.55], [0.62, 0.75, 0.88], [0.95, 0.85, 0.55], [0.75, 0.88, 0.7]];
  const town = (cx, cz, n, cols, sx, sz) => { for (let k = 0; k < n; k++) { const hx = cx + (k % 6) * (sx || 16) + ((k * 7) % 5), hz = cz + Math.floor(k / 6) * (sz || 18); if (!siteWater(hx, hz)) hillHouse(put, Y, hx, hz, k, cols); } };
  const trees = (cx, cz, n, r0, r1, h) => { for (let i = 0; i < n; i++) { const a = i * 2.39, r = r0 + ((i * 37) % 100) / 100 * (r1 - r0), tx = cx + Math.cos(a) * r, tz = cz + Math.sin(a) * r; if (!siteWater(tx, tz)) deodar(put, Y, tx, tz, h + (i % 4) * 3, i); } };
  // a business district: n glass towers between r0 and r1 from (cx, cz), on dry ground, at least 48 m apart, each on a podium with a pale crown
  const glassCity = (cx, cz, n, r0, r1, h0, h1, seed, cols, skip) => {
    const rnd = makeRng(seed), at = [], C = cols || [[0.42, 0.62, 0.78], [0.36, 0.55, 0.72], [0.55, 0.7, 0.82], [0.7, 0.72, 0.72]];
    for (let t = 0; t < n * 25 && at.length < n; t++) {
      const a = rnd() * 6.283, r = r0 + Math.sqrt(rnd()) * (r1 - r0), bx = cx + Math.cos(a) * r, bz = cz + Math.sin(a) * r;
      if (siteWater(bx, bz) || siteWater(bx + 25, bz) || siteWater(bx - 25, bz) || siteWater(bx, bz + 25) || siteWater(bx, bz - 25) || at.some(p => Math.hypot(p[0] - bx, p[1] - bz) < 48) || (skip && skip(bx, bz))) continue;
      at.push([bx, bz]);
      const w = 20 + rnd() * 16, d = 16 + rnd() * 14, h = h0 + rnd() * rnd() * (h1 - h0), rot = rnd() < 0.7 ? 0 : 0.35, c = C[at.length % C.length], by = Math.min(Y(bx - w / 2, bz), Y(bx + w / 2, bz), Y(bx, bz - d / 2), Y(bx, bz + d / 2)) - 1;
      put(bx, by, bz, w + 10, 7, d + 10, rot, 0.78, 0.76, 0.72, 0);                    // the podium
      put(bx, by + 7, bz, w, h, d, rot, ...c, 0);                                          // the glass
      put(bx, by + 7 + h, bz, w * 0.7, 4, d * 0.7, rot, 0.82, 0.83, 0.84, 0);              // the crown
    }
  };
  switch (S.m) {
    // ---- 15 places across India (m 36 to 50) ----
    case 36: { // Munnar: tea bushes in rings round the hill, the tea factory with its long tin roof and chimney, silver oaks for shade
      put(x + 40, y, z - 30, 46, 9, 16, 0.2, 0.92, 0.9, 0.85, 0); put(x + 40, y + 9, z - 30, 48, 2.5, 18, 0.2, 0.62, 0.62, 0.6, 1); put(x + 62, y, z - 22, 2.2, 16, 2.2, 0, 0.5, 0.3, 0.2, 0);
      for (let r = 0; r < 14; r++) for (let k = 0; k < 18; k++) { const a = k / 18 * 6.283 + r * 0.1, R = 90 + r * 14, tx = x + Math.cos(a) * R, tz = z + Math.sin(a) * R; if (!siteWater(tx, tz)) put(tx, Y(tx, tz), tz, 6, 1.1, 1.6, a + 1.57, 0.16, 0.42, 0.14, 2); }
      for (let i = 0; i < 30; i++) { const a = i * 2.39, R = 100 + (i * 37 % 200), tx = x + Math.cos(a) * R, tz = z + Math.sin(a) * R; if (!siteWater(tx, tz)) { const ty = Y(tx, tz); put(tx, ty, tz, 0.5, 12, 0.5, 0, 0.42, 0.36, 0.3, 0); put(tx, ty + 12, tz, 4, 5, 4, i, 0.2, 0.36, 0.18, 2); } }
      town(x - 140, z + 60, 18, PASTEL);
      break;
    }
    case 37: { // Ooty: St Stephen's church, the blue toy train at its station, rowing boats on the real lake, tall eucalyptus
      put(x + 30, y, z + 20, 12, 9, 26, 0.3, 0.95, 0.92, 0.85, 0); put(x + 30, y + 9, z + 20, 13, 3, 27, 0.3, 0.55, 0.2, 0.15, 1); put(x + 25, y, z + 8, 5, 20, 5, 0.3, 0.95, 0.92, 0.85, 0); put(x + 25, y + 20, z + 8, 3.6, 4, 3.6, 1.085, 0.55, 0.2, 0.15, 1);
      const sx = x - 60, sz = z - 40;
      if (!siteWater(sx, sz)) { const sy = Y(sx, sz); put(sx, sy - 0.2, sz, 70, 0.6, 8, 0, 0.6, 0.58, 0.55, 0); put(sx, sy, sz + 7, 24, 5, 6, 0, 0.95, 0.85, 0.6, 0); put(sx, sy + 5, sz + 7, 26, 1.5, 8, 0, 0.6, 0.2, 0.15, 1);
        for (let k = 0; k < 4; k++) { const cx = sx - 24 + k * 13; put(cx, sy + 0.8, sz, 12, 3.2, 2.8, 0, ...(k ? [0.18, 0.35, 0.7] : [0.12, 0.12, 0.14]), 0); put(cx, sy + 2.6, sz, 12.2, 0.7, 2.9, 0, 0.95, 0.9, 0.75, 1); } }
      boatsOn(put, Y, S, 12, 60, 1500, 50, 0);
      for (let i = 0; i < 40; i++) { const a = i * 2.39, R = 160 + (i * 41 % 450), tx = x + Math.cos(a) * R, tz = z + Math.sin(a) * R; if (!siteWater(tx, tz)) { const ty = Y(tx, tz); put(tx, ty, tz, 0.6, 22, 0.6, 0, 0.75, 0.7, 0.62, 0); put(tx, ty + 16, tz, 4, 10, 4, i, 0.25, 0.38, 0.3, 2); } }
      town(x - 150, z + 60, 24, PASTEL);
      break;
    }
    case 38: { // Mysuru Palace: grey granite, three storeys of arches, pink-domed towers round the gilded central dome, the forecourt and gates
      const G = [0.74, 0.7, 0.66], PK = [0.92, 0.66, 0.64], AU = [1, 0.8, 0.3];
      put(x, y - 0.3, z + 50, 150, 0.6, 70, 0, 0.82, 0.76, 0.6, 0);
      put(x, y, z, 76, 20, 34, 0, ...G, 0); put(x, y + 20, z, 77, 1.5, 35, 0, 0.92, 0.9, 0.86, 1);
      for (let k = -6; k <= 6; k++) for (let fl = 0; fl < 3; fl++) arch(put, x + k * 5.6, y + 2 + fl * 6, z + 17.2, 0, 3.2, 4.4, 0.6, [0.2, 0.16, 0.14]);
      put(x, y + 20, z, 16, 14, 16, 0, ...G, 0); dome(put, x, y + 34, z, 8, 12, AU, 0.3); put(x, y + 46, z, 0.8, 5, 0.8, 0, ...AU, 3);
      for (const [dx, dz] of [[-34, -15], [34, -15], [-34, 15], [34, 15]]) { put(x + dx, y + 20, z + dz, 7, 8, 7, 0, ...G, 0); dome(put, x + dx, y + 28, z + dz, 4, 6, PK, 0.3); }
      for (const dx of [-20, -10, 10, 20]) chhatri(put, x + dx, y + 21.5, z + 15, 3, PK);
      for (const dx of [-70, 70]) { put(x + dx, y, z + 80, 8, 14, 8, 0, 0.9, 0.86, 0.78, 0); dome(put, x + dx, y + 14, z + 80, 4, 5, PK, 0.3); }
      town(x - 200, z - 150, 30, [[0.95, 0.85, 0.7], [0.85, 0.7, 0.55], [0.95, 0.95, 0.9]], 16, 18);
      break;
    }
    case 39: { // Kanyakumari: the Kumari Amman temple by the shore, the Gandhi Mandapam, fishing boats on the sea, palms along the coast
      dravidian(put, x, y, z, 0, { L: 50, W: 36, wall: 6, g1w: 10, g1h: 18, paint: [0.93, 0.88, 0.8] });
      put(x + 50, y, z + 30, 12, 10, 12, 0, 0.95, 0.85, 0.7, 0); put(x + 50, y + 10, z + 30, 6, 12, 6, 0, 0.95, 0.8, 0.6, 0); dome(put, x + 50, y + 22, z + 30, 3, 4, [0.9, 0.7, 0.5], 0.2);
      boatsOn(put, Y, S, 14, 150, 1500, 60, 0);
      shoreSpots(S, 30, 60, 1500, 40).forEach(([px, pz], i) => palm(put, px, Y(px, pz), pz, 11 + (i % 4) * 2, i));
      town(x - 130, z - 110, 24, [[0.95, 0.9, 0.8], [0.9, 0.6, 0.5], [0.6, 0.8, 0.9]], 14, 15);
      break;
    }
    case 40: { // Mahabalipuram: the Shore Temple's two granite towers on the sea front, rows of Nandis on its wall, fishing boats, palms
      const GR = [0.62, 0.56, 0.5];
      put(x, y - 0.5, z, 34, 2, 22, 0, ...GR, 0);
      for (const [dx, h, w] of [[-7, 18, 9], [8, 12, 7]]) for (let t = 0; t < 6; t++) put(x + dx, y + 1.5 + t * h / 6, z, w * (1 - t * 0.13), h / 6, w * (1 - t * 0.13), 0, ...mul(GR, 1 - t * 0.03), t === 5 ? 1 : 0);
      for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, nx = x + Math.cos(a) * 22, nz = z + Math.sin(a) * 16; put(nx, Y(nx, nz), nz, 1.2, 1.4, 2, a, ...GR, 0); }
      boatsOn(put, Y, S, 16, 120, 1500, 60, 0);
      shoreSpots(S, 26, 80, 1500, 45).forEach(([px, pz], i) => palm(put, px, Y(px, pz), pz, 11 + (i % 4) * 2, i));
      town(x - 160, z - 120, 20, [[0.95, 0.9, 0.82], [0.85, 0.75, 0.6]], 14, 15);
      break;
    }
    case 41: { // Udaipur: the City Palace, white towers and balconies along the shore, the Lake Palace on the water, boats on Pichola
      const WH = [0.96, 0.94, 0.88];
      for (let k = 0; k < 6; k++) { const px = x + 40, pz = z - 100 + k * 40, h = 20 + (k % 3) * 8; put(px, Y(px, pz), pz, 18, h, 36, 0, ...WH, 0); for (const dz of [-12, 0, 12]) chhatri(put, px - 9, Y(px, pz) + h, pz + dz, 3, WH); }
      const W = waterSpots(S, 1, 200, 1200, 100); if (W.length) { const [lx, lz] = W[0], ly = Y(lx, lz) + 0.4; put(lx, ly, lz, 40, 7, 30, 0, ...WH, 0); for (const [a, b] of [[-14, -10], [14, -10], [-14, 10], [14, 10]]) dome(put, lx + a, ly + 7, lz + b, 2.6, 3, WH, 0.2); }
      boatsOn(put, Y, S, 12, 100, 1500, 60, 0);
      town(x - 80, z - 140, 36, [[0.96, 0.94, 0.88], [0.95, 0.85, 0.65], [0.6, 0.75, 0.9]], 13, 14);
      break;
    }
    case 42: { // Kamshet: the launch on the ridge top (windsock, a launch mat, wings laid out), the landing field and its tents below
      const T = siteTop(S, 300, 1500), ty = Y(T[0], T[1]);
      put(T[0], ty, T[1], 0.15, 7, 0.15, 0, 0.6, 0.6, 0.6, 0); put(T[0] + 1.6, ty + 6.3, T[1], 3, 0.8, 0.8, 0, 1, 0.45, 0.1, 1);   // windsock
      put(T[0] - 12, ty + 0.05, T[1], 16, 0.1, 10, 0, 0.3, 0.55, 0.25, 0);   // launch mat
      for (let k = 0; k < 4; k++) put(T[0] - 24 - k * 3, ty + 0.1, T[1] - 10 + k * 7, 2.5, 0.1, 9, 0.3, ...[[0.95, 0.3, 0.2], [0.2, 0.5, 0.95], [0.95, 0.8, 0.2], [0.3, 0.8, 0.4]][k], 1);   // wings laid out
      put(x, y + 0.05, z, 60, 0.1, 40, 0, 0.38, 0.55, 0.22, 0);   // the landing field
      for (let k = 0; k < 6; k++) { const tx = x + 40 + (k % 3) * 8, tz = z + 25 + Math.floor(k / 3) * 9; put(tx, Y(tx, tz), tz, 4, 2.4, 4, 0.785, ...[[0.95, 0.5, 0.1], [0.2, 0.5, 0.85], [0.85, 0.15, 0.2]][k % 3], 1); }
      put(x - 40, y, z + 20, 12, 4, 8, 0, 0.8, 0.75, 0.65, 0); put(x - 40, y + 4, z + 20, 13, 1, 9, 0, 0.6, 0.2, 0.15, 1);   // the school hut
      break;
    }
    case 43: { // Mount Abu: Nakki Lake with its rowing boats, the Raghunath temple by the shore, Toad Rock squatting over the water
      nagara(put, x, y, z, 0, { w: 6, h: 14, stone: [0.97, 0.95, 0.9] });
      const T = shoreSpots(S, 1, 150, 900, 100); if (T.length) { const [rx, rz] = T[0], ry = Y(rx, rz); put(rx, ry, rz, 22, 9, 14, 0.4, 0.5, 0.45, 0.4, 0); put(rx + 6, ry + 7, rz, 12, 6, 9, 0.4, 0.52, 0.47, 0.42, 0); }
      boatsOn(put, Y, S, 12, 60, 1500, 50, 0);
      town(x - 140, z - 110, 24, [[0.95, 0.9, 0.8], [0.9, 0.7, 0.5], [0.8, 0.85, 0.9]], 14, 15);
      trees(x, z, 30, 150, 600, 12);
      break;
    }
    case 44: { // Ajanta: a curved basalt cliff with the dark mouths of the caves along it, pillared verandas, the chaitya's horseshoe window
      const B = [0.44, 0.38, 0.32];
      for (let k = 0; k < 14; k++) { const a = -1.2 + k * 0.17, cx = x + Math.cos(a) * 90, cz = z + Math.sin(a) * 90, f = a + Math.PI / 2, cy = Y(cx, cz);
        put(cx, cy - 2, cz, 13, 30, 10, f, ...B, 0);   // the cliff
        arch(put, cx - Math.cos(a) * 5.2, cy + 1, cz - Math.sin(a) * 5.2, f, 5, 6, 0.8, [0.08, 0.07, 0.06]);   // the cave mouth
        for (const s2 of [-1.6, 1.6]) put(cx - Math.cos(a) * 5.6 + Math.cos(f) * s2, cy, cz - Math.sin(a) * 5.6 + Math.sin(f) * s2, 0.6, 5, 0.6, f, 0.55, 0.48, 0.4, 0); }
      trees(x, z, 26, 140, 450, 10);
      break;
    }
    case 45: { // Khajuraho: Kandariya Mahadeva and its neighbours on their high plinths, in a lawn with paths
      const SS = [0.82, 0.7, 0.52];
      put(x, y - 0.3, z, 200, 0.6, 150, 0, 0.42, 0.56, 0.26, 0);
      nagara(put, x, y + 4, z, 0, { w: 14, h: 31, stone: SS, halls: 3 }); put(x, y, z, 40, 4, 60, 0, ...mul(SS, 0.9), 0);
      for (const [dx, dz, w, h] of [[-60, 30, 10, 24], [60, 30, 10, 24], [-60, -40, 8, 18], [55, -45, 8, 18]]) { put(x + dx, y, z + dz, w * 2.6, 3, w * 3.6, 0, ...mul(SS, 0.9), 0); nagara(put, x + dx, y + 3, z + dz, 0, { w, h, stone: SS, halls: 2 }); }
      town(x - 200, z - 160, 20, [[0.92, 0.86, 0.72], [0.85, 0.7, 0.55]], 14, 15);
      break;
    }
    case 46: { // Pachmarhi: Christ Church in red stone, colonial bungalows under the sal trees, a sandstone outcrop
      put(x + 30, y, z + 10, 12, 9, 26, 0, 0.62, 0.32, 0.24, 0); put(x + 30, y + 9, z + 10, 13, 3.4, 27, 0, 0.35, 0.36, 0.38, 1); put(x + 30, y, z - 6, 5, 18, 5, 0, 0.62, 0.32, 0.24, 0); put(x + 30, y + 18, z - 6, 3.6, 5, 3.6, 0.785, 0.35, 0.36, 0.38, 1);
      for (let k = 0; k < 10; k++) { const bx = x - 140 + (k % 5) * 40, bz = z - 90 + Math.floor(k / 5) * 60; if (!siteWater(bx, bz)) { const by = Y(bx, bz); put(bx, by, bz, 18, 5, 12, 0, 0.95, 0.92, 0.82, 0); put(bx, by + 5, bz, 20, 2.5, 14, 0, 0.55, 0.22, 0.16, 1); } }
      trees(x, z, 60, 120, 600, 14);
      break;
    }
    case 47: { // Puri: the white spire of Jagannath with its wheel and flag inside the Meghanada wall, and three Rath Yatra chariots on the Bada Danda
      const WH = [0.95, 0.93, 0.88];
      for (const s2 of [-1, 1]) for (const q of [-1, 1]) { put(x + s2 * 100, y, z + q * 56, 4, 7, 88, 0, 0.8, 0.72, 0.62, 0); put(x + q * 56, y, z + s2 * 100, 88, 7, 4, 0, 0.8, 0.72, 0.62, 0); put(x + s2 * 100, y, z + q * 12, 7, 11, 5, 0, 0.9, 0.62, 0.3, 0); put(x + q * 12, y, z + s2 * 100, 5, 11, 7, 0, 0.9, 0.62, 0.3, 0); }   // the Meghanada wall, with a gate on each side (the Lion Gate to the east)
      nagara(put, x, y, z, 0, { w: 22, h: 58, stone: WH, halls: 3 });
      put(x, y + 62, z, 0.4, 7, 6, 0, 0.75, 0.7, 0.6, 3); put(x + 0.5, y + 68, z, 0.1, 3, 5, 0, 0.95, 0.4, 0.1, 1);   // the Nila Chakra and the flag
      put(x + 220, y - 0.3, z, 340, 0.6, 50, 0, 0.7, 0.66, 0.58, 0);   // the Bada Danda, the grand road
      [[0.1, 0.1, 0.14], [0.06, 0.42, 0.3], [0.98, 0.78, 0.12]].forEach((c, k) => { const cx = x + RATH_X[k], cy = Y(cx, z); mdlFor('rath', cx, cy, z, 1, 1, 1, -Math.PI / 2, c, () => { put(cx, cy, z, 9.6, 5, 9.6, 0, 0.6, 0.2, 0.15, 0); put(cx, cy + 5, z, 9, 8, 9, 0, ...c, 2); }); });   // Subhadra's, Balabhadra's and Jagannath's chariots
      { const cx = x + 385, cy = Y(cx, z); mdlFor('ratgate', cx, cy, z, 1, 1, 1, -Math.PI / 2, WH, () => { for (const s2 of [-1, 1]) put(cx, cy, z + s2 * 9, 2.4, 11, 2.4, 0, ...WH, 0); }); }
      boatsOn(put, Y, S, 14, 200, 1500, 60, 0);
      town(x - 200, z - 160, 40, [[0.95, 0.9, 0.82], [0.95, 0.8, 0.6], [0.7, 0.85, 0.9]], 13, 14);
      break;
    }
    case 48: { // Bodh Gaya: the Mahabodhi temple's straight-sided tower with its four corner towers, the Bodhi tree behind, the stone railing
      const BR = [0.78, 0.68, 0.5];
      put(x, y - 0.5, z, 60, 1.6, 60, 0, 0.75, 0.72, 0.66, 0);
      for (let t = 0; t < 9; t++) put(x, y + 1 + t * 5.6, z, 16 - t * 1.3, 5.6, 16 - t * 1.3, 0, ...mul(BR, 1 - t * 0.02), 0);
      put(x, y + 51, z, 1.6, 4, 1.6, 0, 1, 0.8, 0.3, 3);
      for (const [a, b] of [[-11, -11], [11, -11], [-11, 11], [11, 11]]) for (let t = 0; t < 4; t++) put(x + a, y + 1 + t * 3, z + b, 4 - t * 0.7, 3, 4 - t * 0.7, 0, ...BR, 0);
      const ty = Y(x, z - 30); put(x, ty, z - 30, 2.4, 8, 2.4, 0, 0.42, 0.34, 0.26, 0); put(x, ty + 8, z - 30, 22, 12, 22, 0, 0.2, 0.42, 0.16, 2);   // the Bodhi tree
      for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283, rx = x + Math.cos(a) * 30, rz = z + Math.sin(a) * 30; put(rx, Y(rx, rz), rz, 4.8, 1.6, 0.5, a + 1.57, 0.7, 0.62, 0.5, 0); }
      for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, mx = x + Math.cos(a) * 180, mz = z + Math.sin(a) * 180; if (!siteWater(mx, mz)) { const my = Y(mx, mz); put(mx, my, mz, 18, 8, 18, a, 0.95, 0.9, 0.8, 0); put(mx, my + 8, mz, 20, 4, 20, a, ...[[0.85, 0.6, 0.15], [0.7, 0.15, 0.1], [0.2, 0.4, 0.7]][k % 3], 1); } }   // the monasteries of many lands
      break;
    }
    case 49: { // Gangtok: MG Marg's shops either side of its paved walk, prayer flags across the slope, the ropeway's pylons up the ridge
      put(x, y - 0.3, z, 12, 0.6, 140, 0, 0.6, 0.58, 0.56, 0);
      for (const s2 of [-1, 1]) for (let k = 0; k < 9; k++) hillHouse(put, Y, x + s2 * 14, z - 64 + k * 16, k + (s2 > 0 ? 9 : 0), [[0.95, 0.92, 0.85], [0.95, 0.85, 0.55], [0.75, 0.85, 0.9]]);
      for (let f = 0; f < 5; f++) flagLine(put, Y, x - 60 + f * 14, z + 90, x - 40 + f * 14, z + 150, 9, 14);
      const T = siteTop(S, 300, 1200); for (let k = 1; k < 7; k++) { const px = x + (T[0] - x) * k / 7, pz = z + (T[1] - z) * k / 7; put(px, Y(px, pz), pz, 1.2, 18, 1.2, 0, 0.55, 0.55, 0.58, 0); }
      town(x - 150, z - 140, 36, [[0.95, 0.92, 0.85], [0.95, 0.85, 0.55], [0.85, 0.3, 0.25], [0.75, 0.85, 0.9]], 14, 15);
      break;
    }
    case 50: { // Tawang: the monastery's white walls and red-and-gold prayer hall on its spur, monks' houses round it, flags and a chorten
      put(x, y - 1, z, 120, 2, 90, 0, 0.75, 0.72, 0.68, 0);
      for (const s2 of [-1, 1]) { put(x + s2 * 60, y, z, 3, 6, 90, 0, 0.96, 0.95, 0.92, 0); put(x, y, z + s2 * 45, 120, 6, 3, 0, 0.96, 0.95, 0.92, 0); }
      put(x, y, z, 30, 16, 24, 0, 0.96, 0.95, 0.9, 0); put(x, y + 12, z + 12.2, 30, 4, 0.4, 0, 0.6, 0.1, 0.08, 1); put(x, y + 16, z, 32, 1.4, 26, 0, 0.6, 0.12, 0.1, 1); put(x, y + 17.4, z, 14, 4, 12, 0, 0.88, 0.66, 0.2, 3);   // the Dukhang
      for (let k = 0; k < 16; k++) hillHouse(put, Y, x - 50 + (k % 8) * 13, z - 34 + Math.floor(k / 8) * 64, k, [[0.96, 0.95, 0.92], [0.95, 0.85, 0.55]]);
      for (let f = 0; f < 4; f++) flagLine(put, Y, x - 30 + f * 18, z - 60, x - 10 + f * 18, z - 120, 8, 14);
      const cx = x + 80, cz = z + 70, cy = Y(cx, cz); put(cx, cy, cz, 8, 3, 8, 0, 0.96, 0.95, 0.92, 0); put(cx, cy + 3, cz, 5, 5, 5, 0.785, 0.96, 0.95, 0.92, 0); put(cx, cy + 8, cz, 1.2, 4, 1.2, 0, 0.9, 0.7, 0.25, 3);   // a chorten
      break;
    }
    // ---- 10 more (m 51 to 60): three tech hubs, Chennai's Marina, and the Western Ghats and southern hills ----
    case 51: { // HITEC City: the curved Cyber Towers on its podium, and a city of glass offices all round it
      put(x, y - 1, z, 120, 2, 90, 0, 0.72, 0.7, 0.66, 0);   // the podium and forecourt
      for (let k = 0; k < 9; k++) { const f = k * 0.2 - 0.8; put(x + Math.sin(f) * 36, y + 1, z + Math.cos(f) * 36 - 32, 13, 46, 9, -f, 0.42, 0.62, 0.78, 0); }   // the curving glass wings
      put(x, y + 1, z - 32, 14, 52, 14, 0, 0.84, 0.84, 0.82, 0); put(x, y + 47, z - 4, 50, 2, 20, 0, 0.75, 0.78, 0.8, 0);   // the core and the crown
      for (let k = -4; k <= 4; k++) { put(x + k * 12, y + 1, z + 30, 2.6, 0.7, 2.6, 0, 0.62, 0.6, 0.56, 0); put(x + k * 12, y + 1.7, z + 30, 2.2, 1.6, 2.2, 0, 0.2, 0.48, 0.2, 2); }   // stone planters along the front, a clipped bush in each
      glassCity(x, z, 75, 170, 1000, 35, 125, 51);
      break;
    }
    case 52: { // Cyber City Gurugram: tall glass towers in a ring, the Rapid Metro looping round them on its viaduct, Cyber Hub's lit terraces
      const offLoop = (bx, bz) => { const e = Math.hypot((bx - x) / 330, (bz - z) / 264); return e > 0.8 && e < 1.25; };
      glassCity(x, z, 55, 110, 950, 50, 150, 52, [[0.36, 0.5, 0.62], [0.5, 0.62, 0.7], [0.62, 0.66, 0.68], [0.3, 0.42, 0.55]], offLoop);
      const R = 330, N = 44;   // the metro: piers and a deck on a loop round the towers, and a train standing on it
      for (let k = 0; k < N; k++) {
        const a = k / N * 6.283, b = (k + 1) / N * 6.283, px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R * 0.8, qx = x + Math.cos(b) * R, qz = z + Math.sin(b) * R * 0.8;
        const len = Math.hypot(qx - px, qz - pz), rot = Math.atan2(-(qx - px), qz - pz), mx = (px + qx) / 2, mz = (pz + qz) / 2, gy = Y(mx, mz);
        put(px, Y(px, pz) - 1, pz, 2.4, 13, 2.4, rot, 0.78, 0.78, 0.76, 0);
        put(mx, gy + 12, mz, 9, 1.6, len + 0.5, rot, 0.82, 0.82, 0.8, 0);
        if (k < 3) put(mx, gy + 13.6, mz, 2.8, 3.4, len - 1, rot, 0.2, 0.4, 0.75, 0);   // the train: three blue cars
      }
      put(x, y, z, 90, 7, 40, 0, 0.72, 0.62, 0.5, 0); put(x, y + 7, z, 92, 0.6, 42, 0, 0.95, 0.75, 0.35, 3);   // Cyber Hub's terraces in the middle
      for (let k = 0; k < 10; k++) put(x - 40 + k * 9, y + 7.6, z + 20, 0.2, 3, 0.2, 0, 1, 0.85, 0.5, 3);   // and its lamps
      break;
    }
    case 53: { // Electronic City: low glass campuses on lawns, a glass pyramid, and the long elevated expressway on Hosur Road
      put(x, y - 0.5, z, 160, 1, 160, 0, 0.3, 0.52, 0.24, 2);   // the lawn
      for (let k = 0; k < 4; k++) { const s = k < 2 ? -1 : 1, t = k % 2 ? -1 : 1; put(x + s * 52, y, z + t * 52, 38, 18, 26, 0, 0.42, 0.6, 0.72, 0); put(x + s * 52, y + 18, z + t * 52, 30, 2, 20, 0, 0.78, 0.8, 0.8, 0); }
      for (let t = 0; t < 6; t++) put(x, y + t * 4.5, z, 34 - t * 6, 4.5, 34 - t * 6, 0.785, 0.4 + t * 0.05, 0.62, 0.78, 0);   // the glass pyramid
      const ex = x - 240;
      glassCity(x, z, 45, 200, 1000, 18, 60, 53, [[0.45, 0.62, 0.74], [0.75, 0.74, 0.7], [0.42, 0.55, 0.65]], (bx, bz) => Math.abs(bx - ex) < 60 && bz > z - 660 && bz < z + 1460);   // the expressway: a deck on tall piers running north toward the city
      for (let k = 0; k < 40; k++) { const ez = z - 600 + k * 50, gy = Y(ex, ez); if (siteWater(ex, ez)) continue; put(ex, gy - 1, ez, 3, 15, 3, 0, 0.75, 0.74, 0.72, 0); put(ex, gy + 14, ez, 18, 1.4, 50.5, 0, 0.6, 0.6, 0.6, 0);
        if (k % 2 === 0) { put(ex - 9, gy + 15.4, ez, 0.2, 7, 0.2, 0, 0.5, 0.5, 0.52, 0); put(ex - 8, gy + 22, ez, 2, 0.3, 0.6, 0, 1, 0.9, 0.6, 3); } }
      break;
    }
    case 54: { // Marina Beach: the lighthouse on the sand, food stalls and kite sellers in a line, catamarans pulled up at the water
      const sd = seaDir(S), ux = Math.cos(sd), uz = Math.sin(sd), vx = -uz, vz = ux;
      put(x, y - 0.5, z, 12, 3, 12, 0, 0.78, 0.76, 0.72, 0);   // the lighthouse: a tall square shaft with a red lantern and its gallery
      put(x, y + 2, z, 8, 40, 8, 0, 0.94, 0.92, 0.86, 0); put(x, y + 42, z, 11, 1, 11, 0, 0.3, 0.3, 0.32, 0); put(x, y + 43, z, 5, 4, 5, 0, 0.85, 0.2, 0.15, 0); put(x, y + 47, z, 6, 1.2, 6, 0, 0.3, 0.3, 0.32, 0);
      for (let k = -8; k <= 8; k++) {   // stalls with striped awnings along the beach
        const sx = x + ux * 70 + vx * k * 22, sz = z + uz * 70 + vz * k * 22, sy = Y(sx, sz); if (siteWater(sx, sz)) continue;
        put(sx, sy, sz, 4, 2.2, 3, -sd, 0.62, 0.45, 0.3, 0); put(sx, sy + 2.6, sz, 5, 0.3, 4, -sd, ...[[0.95, 0.3, 0.2], [0.2, 0.5, 0.9], [0.95, 0.75, 0.2], [0.3, 0.7, 0.35]][(k + 8) % 4], 1);
        for (const [a, b] of [[-2, -1.6], [2, -1.6], [-2, 1.6], [2, 1.6]]) put(sx + a * Math.cos(sd) - b * Math.sin(sd), sy, sz + a * Math.sin(sd) + b * Math.cos(sd), 0.15, 2.6, 0.15, 0, 0.5, 0.4, 0.3, 0);
      }
      shoreSpots(S, 12, 100, 2200, 70).forEach(([bx, bz], i) => { const by = Y(bx, bz); put(bx, by, bz, 1.6, 0.7, 8, sd + i * 0.1, 0.42, 0.28, 0.16, 0); put(bx + 1.6, by, bz, 0.3, 0.4, 6, sd + i * 0.1, 0.42, 0.28, 0.16, 0); });   // catamarans: log boats and outriggers
      const lx = x - ux * 90, lz = z - uz * 90, ly = Y(lx, lz);   // the Triumph of Labour: four workers heaving a rock, on a plinth
      put(lx, ly, lz, 8, 3, 8, 0, 0.75, 0.72, 0.66, 0); put(lx, ly + 3, lz, 4, 2.2, 3, 0.3, 0.45, 0.42, 0.38, 0);
      for (let k = 0; k < 4; k++) { const a = k * 1.57; put(lx + Math.cos(a) * 2.6, ly + 3, lz + Math.sin(a) * 2.6, 0.9, 2.4, 0.9, a, 0.35, 0.3, 0.26, 0); }
      put(x - ux * 160, Y(x - ux * 160, z - uz * 160) - 0.3, z - uz * 160, 40, 0.6, 1400, -sd + Math.PI / 2, 0.4, 0.4, 0.42, 0);   // Kamarajar Salai, the road behind the beach
      town(x - ux * 320 - 80, z - uz * 320 - 80, 30, [[0.95, 0.92, 0.84], [0.9, 0.8, 0.6], [0.75, 0.85, 0.9]], 18, 18);
      break;
    }
    case 55: { // Lonavala: the chikki bazaar with its bright awnings, the railway station of the Bhor Ghat line, houses up the green slopes
      for (let k = 0; k < 14; k++) { const sx = x - 90 + k * 13, sy = Y(sx, z + 20);   // shops facing the street
        put(sx, sy, z + 20, 11, 6, 9, 0, ...[[0.95, 0.85, 0.6], [0.9, 0.62, 0.5], [0.95, 0.92, 0.85]][k % 3], 0); put(sx, sy + 3.2, z + 14.6, 11, 0.3, 3, 0, ...[[0.85, 0.15, 0.15], [0.95, 0.6, 0.1], [0.15, 0.5, 0.3]][k % 3], 1);
        put(sx, sy + 6, z + 20, 11.4, 1, 9.4, 0, 0.55, 0.2, 0.15, 1); }
      put(x, y - 0.3, z, 200, 0.6, 14, 0, 0.42, 0.4, 0.38, 0);   // the street
      const rz = z - 110;   // the station: a long platform, its canopy and a red-roofed building, and the tracks
      put(x, Y(x, rz), rz, 220, 1, 10, 0, 0.7, 0.68, 0.62, 0); put(x, Y(x, rz) + 5, rz, 160, 0.5, 10, 0, 0.6, 0.25, 0.18, 1);
      for (let k = -6; k <= 6; k++) put(x + k * 12, Y(x, rz) + 1, rz, 0.3, 4, 0.3, 0, 0.3, 0.3, 0.32, 0);
      put(x + 40, Y(x + 40, rz - 14), rz - 14, 36, 6, 10, 0, 0.95, 0.9, 0.78, 0); put(x + 40, Y(x + 40, rz - 14) + 6, rz - 14, 38, 2.5, 12, 0, 0.7, 0.25, 0.18, 1);
      for (const t of [-8, -3]) put(x, Y(x, rz + t), rz + t, 900, 0.3, 0.2, 0, 0.35, 0.33, 0.32, 1);
      town(x - 160, z + 70, 30, PASTEL); town(x + 90, z + 110, 18, PASTEL);
      trees(x, z, 50, 200, 900, 14);
      break;
    }
    case 56: { // Coorg: Raja's Seat, the kings' pavilion over the valley; coffee bushes under tall shade trees, wound with pepper vines
      put(x, y - 0.5, z, 40, 1, 40, 0, 0.6, 0.56, 0.5, 0);
      for (const [a, b] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) put(x + a, y + 0.5, z + b, 1.2, 5, 1.2, 0, 0.95, 0.93, 0.88, 0);
      put(x, y + 5.5, z, 13, 1, 13, 0, 0.95, 0.93, 0.88, 0); for (let t = 0; t < 3; t++) put(x, y + 6.5 + t, z, 10 - t * 3, 1, 10 - t * 3, 0.785, 0.7, 0.3, 0.2, 1);   // the pavilion and its roof
      for (let k = 0; k < 16; k++) put(x - 16 + k * 2.2, y + 0.5, z + 16, 1.8, 0.6, 1.8, 0, ...[[0.9, 0.2, 0.3], [0.95, 0.7, 0.2], [0.9, 0.9, 0.9]][k % 3], 2);   // flower beds
      for (let r = 0; r < 10; r++) for (let k = 0; k < 22; k++) {   // coffee in rings below
        const a = k / 22 * 6.283 + r * 0.13, R = 110 + r * 18, tx = x + Math.cos(a) * R, tz = z + Math.sin(a) * R; if (siteWater(tx, tz)) continue;
        const ty = Y(tx, tz); put(tx, ty, tz, 2.2, 1.6, 2.2, a, 0.12, 0.32, 0.12, 2);
        if (k % 4 === 0) { put(tx + 3, ty, tz, 0.6, 16, 0.6, 0, 0.45, 0.38, 0.3, 0); put(tx + 3, ty + 12, tz, 7, 5, 7, a, 0.18, 0.4, 0.16, 2); put(tx + 3, ty + 2, tz, 1.1, 8, 1.1, 0, 0.1, 0.36, 0.1, 2); }   // silver oak, pepper vine
      }
      town(x - 200, z - 170, 24, [[0.95, 0.93, 0.85], [0.85, 0.6, 0.45], [0.75, 0.8, 0.7]]);
      break;
    }
    case 57: { // Kodaikanal: the boat club on the lake, rowing boats and pedal boats out on the water, eucalyptus and the town up the slope
      boatsOn(put, Y, S, 16, 40, 1400, 60, 0);
      const bx = x + 20, bz = z + 10, by = Y(bx, bz);   // the boat club: a long white house with a green roof and a jetty
      put(bx, by, bz, 24, 6, 10, 0, 0.95, 0.94, 0.9, 0); put(bx, by + 6, bz, 26, 2.5, 12, 0, 0.2, 0.42, 0.25, 1);
      const W = waterSpots(S, 1, 30, 400, 0); if (W.length) { const [wx, wz] = W[0], a = Math.atan2(wz - bz, wx - bx); put((bx + wx) / 2, Y(wx, wz) + 0.4, (bz + wz) / 2, 3, 0.4, Math.hypot(wx - bx, wz - bz), -a + Math.PI / 2, 0.5, 0.38, 0.25, 0); }
      for (let i = 0; i < 60; i++) { const a = i * 2.39, r = 80 + ((i * 37) % 100) / 100 * 700, tx = x + Math.cos(a) * r, tz = z + Math.sin(a) * r; if (siteWater(tx, tz)) continue;   // eucalyptus: tall pale trunks
        const ty = Y(tx, tz), h = 20 + (i % 5) * 3; put(tx, ty, tz, 0.7, h, 0.7, 0, 0.82, 0.78, 0.7, 0); put(tx, ty + h - 6, tz, 5, 8, 5, i, 0.32, 0.42, 0.3, 2); }
      town(x - 180, z + 120, 30, PASTEL); town(x + 120, z - 220, 18, PASTEL);
      break;
    }
    case 58: { // Mahabaleshwar: strawberry beds on the red earth, the market street, and a stone temple of the old town
      for (let r = 0; r < 18; r++) { const fz = z + 40 + r * 7; for (let c = 0; c < 6; c++) { const fx = x - 75 + c * 30, fy = Y(fx, fz); if (siteWater(fx, fz)) continue;
        put(fx, fy, fz, 26, 0.6, 3, 0, 0.16, 0.38, 0.14, 2); for (let b = 0; b < 4; b++) put(fx - 9 + b * 6, fy + 0.6, fz, 0.6, 0.4, 0.6, 0, 0.9, 0.1, 0.12, 1); } }   // strawberry rows, berries peeping out
      for (let k = 0; k < 12; k++) { const sx = x - 70 + k * 12, sy = Y(sx, z - 30);   // the market
        put(sx, sy, z - 30, 10, 5, 8, 0, ...[[0.95, 0.9, 0.75], [0.85, 0.55, 0.4], [0.9, 0.85, 0.8]][k % 3], 0); put(sx, sy + 2.8, z - 25.5, 10, 0.3, 2.6, 0, ...[[0.9, 0.15, 0.2], [0.95, 0.65, 0.15]][k % 2], 1); }
      const tx = x + 120, tz = z - 80, ty = Y(tx, tz); put(tx, ty, tz, 14, 6, 18, 0, 0.42, 0.36, 0.3, 0); put(tx, ty + 6, tz, 8, 9, 8, 0.785, 0.46, 0.38, 0.32, 0); put(tx, ty + 15, tz, 2, 2, 2, 0, 0.85, 0.65, 0.25, 3);   // a black-stone temple
      town(x - 170, z - 160, 28, [[0.95, 0.9, 0.8], [0.8, 0.5, 0.4], [0.9, 0.85, 0.6]]);
      trees(x, z, 40, 220, 900, 16);
      break;
    }
    case 59: { // Goa: beach shacks of palm thatch, sun beds and umbrellas on the sand, fishing canoes, and a white church with twin towers
      const sd = seaDir(S), ux = Math.cos(sd), uz = Math.sin(sd), vx = -uz, vz = ux;
      for (let k = -7; k <= 7; k++) {
        const sx = x - ux * 10 + vx * k * 34, sz = z - uz * 10 + vz * k * 34, sy = Y(sx, sz); if (siteWater(sx, sz)) continue;
        put(sx, sy, sz, 9, 3, 7, -sd, 0.55, 0.38, 0.22, 0); put(sx, sy + 3, sz, 11, 2.4, 9, -sd, 0.72, 0.6, 0.35, 1);   // the shack and its thatch
        for (let u = 0; u < 3; u++) { const ex = sx + ux * (16 + u * 7), ez = sz + uz * (16 + u * 7), ey = Y(ex, ez); if (siteWater(ex, ez)) break;
          put(ex, ey, ez, 0.1, 2.4, 0.1, 0, 0.9, 0.9, 0.88, 0); put(ex, ey + 2.4, ez, 3, 0.25, 3, k + u, ...[[0.95, 0.3, 0.25], [0.2, 0.55, 0.9], [0.98, 0.85, 0.2]][(k + u + 21) % 3], 1); put(ex + 1.4, ey, ez, 0.8, 0.3, 2, -sd, 0.95, 0.95, 0.92, 0); }
        palm(put, sx - ux * 14, Y(sx - ux * 14, sz - uz * 14), sz - uz * 14, 11 + (k % 3), k);
      }
      shoreSpots(S, 10, 60, 2000, 60).forEach(([bx, bz], i) => { const by = Y(bx, bz); put(bx, by, bz, 1.4, 0.8, 9, sd + i * 0.15, ...[[0.2, 0.45, 0.8], [0.9, 0.3, 0.2], [0.95, 0.85, 0.2]][i % 3], 0); put(bx + 2, by, bz, 0.3, 0.4, 7, sd + i * 0.15, 0.5, 0.36, 0.2, 0); });
      const cx = x - ux * 230, cz = z - uz * 230, cy = Y(cx, cz);   // the church: whitewashed, a gable front and two towers with little domes
      put(cx, cy, cz, 16, 12, 30, -sd + Math.PI / 2, 0.97, 0.96, 0.93, 0); put(cx, cy + 12, cz, 17, 2, 31, -sd + Math.PI / 2, 0.7, 0.3, 0.2, 1);
      for (const s of [-1, 1]) { const tx = cx + ux * 15 + vx * s * 9, tz = cz + uz * 15 + vz * s * 9; put(tx, cy, tz, 5, 20, 5, 0, 0.97, 0.96, 0.93, 0); put(tx, cy + 20, tz, 3.6, 3, 3.6, 0.785, 0.97, 0.96, 0.93, 0); }
      put(cx + ux * 15, cy + 15, cz + uz * 15, 1, 4, 0.3, -sd, 0.95, 0.85, 0.4, 3);   // the cross
      for (let i = 0; i < 40; i++) { const a = i * 2.39, r = 120 + ((i * 37) % 100) / 100 * 600, tx = x - ux * r * 0.5 + Math.cos(a) * r, tz = z - uz * r * 0.5 + Math.sin(a) * r; if (!siteWater(tx, tz)) palm(put, tx, Y(tx, tz), tz, 10 + (i % 5), i); }
      town(cx - 60, cz - 90, 24, [[0.95, 0.85, 0.35], [0.4, 0.65, 0.85], [0.9, 0.45, 0.35], [0.95, 0.95, 0.92]], 15, 15);
      break;
    }
    case 60: { // Jog Falls: the viewing gallery on the south rim, steps down, and forest; the water itself is drawn every frame (writeJog)
      jogLine(S);
      put(x, y - 0.5, z + 30, 40, 1, 14, 0, 0.6, 0.58, 0.54, 0);   // the gallery, looking north across the gorge
      for (let k = -5; k <= 5; k++) put(x + k * 4, y + 0.5, z + 37, 0.3, 1.1, 0.3, 0, 0.3, 0.3, 0.3, 0);
      put(x, y + 1.5, z + 37, 40, 0.15, 0.15, 0, 0.3, 0.3, 0.3, 0);
      put(x - 25, y, z, 12, 4, 8, 0, 0.92, 0.85, 0.6, 0); put(x - 25, y + 4, z, 13, 1.6, 9, 0, 0.6, 0.25, 0.18, 1);   // the old inspection bungalow
      for (let k = 0; k < 20; k++) { const sx = x + 22 + k * 1.2, sz = z + 32 + k * 3; put(sx, Y(sx, sz), sz, 2.4, 0.4, 1.2, 0, 0.55, 0.52, 0.48, 0); }   // the first of the steps down
      trees(x, z, 60, 80, 900, 16);
      break;
    }
    // ---- 13 more places (m 61 to 73) ----
    case 61: { // Chittorgarh: the nine-storey Vijay Stambh, a long battlemented wall round the hilltop, and Padmini's white palace by its pool
      const tx = x - 30, tz = z + 20, ty = Y(tx, tz);
      put(tx, ty, tz, 12, 3, 12, 0, 0.72, 0.6, 0.44, 0);   // the plinth
      for (let k = 0; k < 9; k++) put(tx, ty + 3 + k * 4, tz, 8 - k * 0.3, 4, 8 - k * 0.3, 0, k % 2 ? 0.78 : 0.72, k % 2 ? 0.64 : 0.58, 0.44, 0);
      put(tx, ty + 39, tz, 5, 3, 5, 0.785, 0.85, 0.72, 0.5, 1);
      for (let k = 0; k < 30; k++) { const a = k / 30 * 6.283, wx = x + Math.cos(a) * 230, wz = z + Math.sin(a) * 160, wy = Y(wx, wz);
        put(wx, wy, wz, 34, 7, 3, -a + Math.PI / 2, 0.66, 0.55, 0.4, 0); if (k % 5 === 0) put(wx, wy, wz, 7, 10, 7, 0, 0.7, 0.58, 0.42, 0); }
      const px = x + 90, pz = z - 60, py = Y(px, pz); put(px, py, pz, 16, 7, 12, 0, 0.96, 0.95, 0.9, 0); put(px, py + 7, pz, 5, 4, 5, 0, 0.96, 0.95, 0.9, 1);
      put(px - 20, py - 0.3, pz, 18, 0.5, 18, 0, 0.3, 0.5, 0.6, 3);   // the pool
      town(x - 140, z - 100, 18, [[0.85, 0.75, 0.55], [0.95, 0.9, 0.8]]);
      break;
    }
    case 62: { // Kumbhalgarh: the great wall snaking over the ridges with round bastions, and Badal Mahal at the top
      for (let k = 0; k < 60; k++) { const a = k / 60 * 6.283, r = 320 + Math.sin(a * 5) * 60, wx = x + Math.cos(a) * r, wz = z + Math.sin(a) * r, wy = Y(wx, wz);
        put(wx, wy, wz, 36, 9, 5, -a + Math.PI / 2, 0.62, 0.56, 0.46, 0); if (k % 6 === 0) put(wx, wy, wz, 10, 12, 10, 0.4, 0.64, 0.58, 0.48, 0); }
      put(x, y, z, 30, 10, 20, 0, 0.66, 0.6, 0.5, 0); put(x, y + 10, z, 22, 8, 14, 0, 0.95, 0.93, 0.88, 0); put(x, y + 18, z, 14, 4, 8, 0, 0.6, 0.75, 0.85, 1);
      trees(x, z, 40, 360, 900, 10);
      break;
    }
    case 63: { // Ranthambore: the fort gate and walls on the rock, the red Jogi Mahal by the lake, and the dry forest
      put(x, y, z, 14, 14, 10, 0, 0.62, 0.52, 0.4, 0); put(x, y + 14, z, 16, 2, 12, 0, 0.56, 0.46, 0.36, 1);
      for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, wx = x + Math.cos(a) * 150, wz = z + Math.sin(a) * 150; put(wx, Y(wx, wz), wz, 58, 7, 4, -a + Math.PI / 2, 0.6, 0.5, 0.38, 0); }
      const W = waterSpots(S, 1, 200, 2000, 0); if (W.length) { const [wx, wz] = W[0], jx = wx + 40, jz = wz; put(jx, Y(jx, jz), jz, 14, 7, 10, 0, 0.72, 0.28, 0.2, 0); }
      trees(x, z, 70, 180, 1200, 9);
      break;
    }
    case 64: { // Sanchi: the Great Stupa (a dome of rings), the harmika and umbrella on top, the railing and four carved gateways
      for (let k = 0; k < 7; k++) { const r = 36 * Math.cos(k / 7 * 1.45); put(x, y + 3 + k * 2.6, z, r, 2.7, r, 0, 0.78, 0.72, 0.6, 0); }
      put(x, y, z, 40, 3, 40, 0, 0.72, 0.66, 0.56, 0);   // the drum
      put(x, y + 21, z, 5, 3, 5, 0, 0.7, 0.62, 0.5, 0); put(x, y + 24, z, 0.5, 4, 0.5, 0, 0.6, 0.55, 0.45, 0); put(x, y + 27, z, 6, 0.6, 6, 0, 0.7, 0.62, 0.5, 0);
      for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; put(x + Math.cos(a) * 25, y, z + Math.sin(a) * 25, 7, 3, 0.8, -a + Math.PI / 2, 0.75, 0.7, 0.6, 0); }
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, gx = x + Math.cos(a) * 28, gz = z + Math.sin(a) * 28, ux = -Math.sin(a), uz = Math.cos(a);
        for (const s of [-1, 1]) put(gx + ux * s * 3, y, gz + uz * s * 3, 1, 8, 1, 0, 0.74, 0.66, 0.52, 0);
        for (let b = 0; b < 3; b++) put(gx, y + 8 + b * 1.6, gz, 9, 0.8, 1, -a, 0.74, 0.66, 0.52, 0); }
      trees(x, z, 20, 90, 300, 8);
      break;
    }
    case 65: { // the Statue of Unity: Sardar Patel in bronze, 182 m, on his pedestal above the Narmada, with the viewing gallery in the chest
      const by = y; put(x, by, z, 60, 10, 60, 0, 0.78, 0.76, 0.72, 0); pw(x, by + 10, z, 36, 46, 36, 0, 0.7, 0.68, 0.64, 0);   // the base and pedestal
      const sy = by + 56, B = [0.45, 0.38, 0.3];
      statueFig('stand', x, sy - 9, z, 77.5, B, 'headm', [0.06, 0.06], () => {
        put(x, sy, z, 30, 60, 18, 0, ...B, 0);                  // the dhoti and legs under the shawl
        put(x, sy + 60, z, 34, 50, 20, 0, ...B, 0);             // the body in its shawl
        put(x - 19, sy + 62, z, 7, 46, 8, 0, ...B, 0); put(x + 19, sy + 62, z, 7, 46, 8, 0, ...B, 0);   // the arms
        put(x, sy + 110, z, 9, 6, 9, 0, ...B, 0); put(x, sy + 116, z, 13, 10, 13, 0, ...B, 0);   // neck and head
      });
      put(x, sy + 92, z - 12, 11, 2.4, 1.6, 0, 0.9, 0.85, 0.6, 3);   // the gallery's windows at 153 m
      trees(x, z, 30, 120, 600, 10);
      break;
    }
    case 66: { // Dholavira: the stone citadel and its gate, walls in a grid of streets, and a great reservoir cut in the rock
      const ST = [0.72, 0.64, 0.5];
      put(x, y, z, 70, 6, 50, 0, ...ST, 0); put(x, y + 6, z, 50, 3, 34, 0, 0.68, 0.6, 0.46, 0);   // the castle mound
      put(x, y + 6, z - 18, 10, 6, 4, 0, 0.66, 0.58, 0.44, 0); put(x, y + 12.5, z - 20.5, 8, 1, 0.3, 0, 0.95, 0.95, 0.9, 3);   // the gate and its signboard
      for (let i = -3; i <= 3; i++) for (let j = 1; j <= 4; j++) put(x + i * 30, Y(x + i * 30, z + 40 + j * 28), z + 40 + j * 28, 22, 2, 18, 0, ...ST, 0);   // the lower town's walls
      put(x + 110, Y(x + 110, z) - 2, z, 60, 2.4, 30, 0, 0.36, 0.5, 0.56, 3);   // the reservoir
      break;
    }
    case 67: { // Puducherry: the Promenade on the sea, yellow French houses with white shutters, the Gandhi statue and the old lighthouse
      const sd = seaDir(S), ux = Math.cos(sd), uz = Math.sin(sd), vx = -uz, vz = ux;
      for (let k = -8; k <= 8; k++) { const hx = x - ux * 60 + vx * k * 22, hz = z - uz * 60 + vz * k * 22; if (siteWater(hx, hz)) continue; const hy = Y(hx, hz);
        put(hx, hy, hz, 16, 10, 14, -sd, ...[[0.98, 0.82, 0.4], [0.97, 0.95, 0.9], [0.95, 0.7, 0.5]][(k + 9) % 3], 0); put(hx + ux * 7.1, hy + 5, hz + uz * 7.1, 0.3, 3, 12, -sd, 0.95, 0.95, 0.95, 0); }
      put(x - ux * 20, Y(x - ux * 20, z - uz * 20), z - uz * 20, 2, 5, 2, 0, 0.35, 0.33, 0.3, 0);   // Gandhi on his plinth
      const lx = x - ux * 30 + vx * 120, lz = z - uz * 30 + vz * 120, ly = Y(lx, lz); put(lx, ly, lz, 5, 26, 5, 0, 0.97, 0.96, 0.92, 0); put(lx, ly + 26, lz, 3, 3, 3, 0, 1, 0.9, 0.5, 3);
      for (let i = 0; i < 20; i++) { const a = i * 2.39, r = 120 + (i * 37 % 300); const tx = x - ux * 200 + Math.cos(a) * r, tz = z - uz * 200 + Math.sin(a) * r; if (!siteWater(tx, tz)) palm(put, tx, Y(tx, tz), tz, 10, i); }
      break;
    }
    case 68: { // Satapada: fishing boats out on Chilika, the jetty and its sheds, and the village by the lagoon
      boatsOn(put, Y, S, 14, 60, 1500, 70, 0);
      const W = waterSpots(S, 1, 30, 600, 0);
      if (W.length) { const [wx, wz] = W[0], a = Math.atan2(wz - z, wx - x); put((x + wx) / 2, Y(wx, wz) + 0.4, (z + wz) / 2, 3, 0.4, Math.hypot(wx - x, wz - z), -a + Math.PI / 2, 0.5, 0.38, 0.2, 0); }
      put(x, y, z, 14, 4, 8, 0, 0.92, 0.9, 0.85, 0); put(x, y + 4, z, 15, 1.5, 9, 0, 0.3, 0.45, 0.6, 1);
      town(x - 120, z + 60, 20, [[0.95, 0.9, 0.8], [0.6, 0.75, 0.85], [0.85, 0.6, 0.45]]);
      for (let i = 0; i < 20; i++) { const a = i * 2.39, r = 80 + (i * 37 % 300), tx = x + Math.cos(a) * r, tz = z + Math.sin(a) * r; if (!siteWater(tx, tz)) palm(put, tx, Y(tx, tz), tz, 9, i); }
      break;
    }
    case 69: { // Gokarna: the Mahabaleshwara temple's tower, the town's tiled houses and palms down to the beach
      put(x, y, z, 20, 6, 26, 0, 0.5, 0.45, 0.4, 0); for (let k = 0; k < 5; k++) put(x, y + 6 + k * 3, z - 8, 10 - k * 1.6, 3, 10 - k * 1.6, 0, 0.55, 0.48, 0.42, 0);
      put(x, y + 21, z - 8, 2, 2, 2, 0, 0.9, 0.7, 0.3, 3);
      town(x - 100, z + 40, 24, [[0.95, 0.92, 0.85], [0.78, 0.4, 0.3], [0.9, 0.8, 0.6]]);
      for (let i = 0; i < 40; i++) { const a = i * 2.39, r = 100 + (i * 37 % 700), tx = x + Math.cos(a) * r, tz = z + Math.sin(a) * r; if (!siteWater(tx, tz)) palm(put, tx, Y(tx, tz), tz, 10 + (i % 3), i); }
      break;
    }
    case 70: { // Majuli: the satra's long namghar of thatch, Mising houses up on stilts against the floods, bamboo and river boats
      put(x, y, z, 14, 5, 44, 0, 0.92, 0.88, 0.8, 0); put(x, y + 5, z, 16, 4, 46, 0, 0.7, 0.58, 0.35, 1);   // the namghar
      for (let k = 0; k < 14; k++) { const hx = x + 60 + (k % 5) * 18, hz = z - 40 + Math.floor(k / 5) * 22, hy = Y(hx, hz);
        for (const [dx, dz] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) put(hx + dx, hy, hz + dz, 0.4, 2.5, 0.4, 0, 0.5, 0.4, 0.28, 0);
        put(hx, hy + 2.5, hz, 10, 3.5, 7, 0, 0.75, 0.66, 0.45, 0); put(hx, hy + 6, hz, 11, 2, 8, 0, 0.62, 0.52, 0.3, 1); }
      boatsOn(put, Y, S, 8, 100, 2000, 80, 0);
      trees(x, z, 40, 80, 800, 12);
      break;
    }
    case 71: { // Loktak: round phumdis floating on the lake, fishermen's huts on them, and the boats
      const W = waterSpots(S, 18, 60, 2200, 90);
      W.forEach(([wx, wz], i) => { const wy = Y(wx, wz), r = 22 + (i * 7 % 18); if (typeof roadDist === 'function' && roadDist(wx, wz) < r + 12) return;   // never across the causeway
        for (let k = 0; k < 4; k++) put(wx, wy + 0.2, wz, r, 0.6, r, k * 0.4, 0.32, 0.45, 0.2, 2);
        if (i % 3 === 0) { put(wx, wy + 0.8, wz, 4, 2.4, 3, i, 0.6, 0.5, 0.32, 0); put(wx, wy + 3.2, wz, 5, 1.2, 4, i, 0.55, 0.48, 0.3, 1); } });
      boatsOn(put, Y, S, 8, 60, 1500, 80, 0);
      put(x, y, z, 16, 5, 10, 0, 0.92, 0.9, 0.85, 0); put(x, y + 5, z, 17, 1.5, 11, 0, 0.5, 0.3, 0.2, 1);   // Sendra's lodge
      trees(x, z, 20, 40, 200, 8);
      break;
    }
    case 72: { // Ziro: terraced rice fields on the valley floor, Apatani bamboo houses in rows, and pine groves on the hillocks
      for (let i = -6; i <= 6; i++) for (let j = -4; j <= 4; j++) { const fx = x + 60 + i * 26, fz = z + j * 22; if (siteWater(fx, fz)) continue;
        const fy = Y(fx, fz); put(fx, fy, fz, 24, 0.5, 20, 0, 0.42, 0.62, 0.3, 2); put(fx, fy, fz + 10, 25, 0.9, 1, 0, 0.45, 0.4, 0.3, 0); }
      for (let k = 0; k < 24; k++) { const hx = x - 140 + (k % 8) * 14, hz = z - 60 + Math.floor(k / 8) * 16, hy = Y(hx, hz);
        put(hx, hy, hz, 10, 1.5, 7, 0, 0.5, 0.4, 0.28, 0); put(hx, hy + 1.5, hz, 9, 3, 6, 0, 0.72, 0.62, 0.42, 0); put(hx, hy + 4.5, hz, 10, 2, 7, 0, 0.35, 0.33, 0.3, 1); }
      trees(x, z, 50, 300, 1000, 16);
      break;
    }
    case 73: { // Jim Corbett: the Dhikala forest lodge, a wooden watchtower over the grassland, and sal forest all round
      put(x, y, z, 24, 5, 10, 0, 0.92, 0.88, 0.78, 0); put(x, y + 5, z, 26, 2, 12, 0, 0.55, 0.25, 0.18, 1);   // the old forest rest house
      const tx = x + 70, tz = z + 40, ty = Y(tx, tz);
      for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) put(tx + dx, ty, tz + dz, 0.4, 9, 0.4, 0, 0.45, 0.32, 0.2, 0);
      put(tx, ty + 9, tz, 6, 2, 6, 0, 0.5, 0.36, 0.22, 0); put(tx, ty + 12, tz, 7, 1, 7, 0, 0.4, 0.3, 0.2, 1);   // the machan
      trees(x, z, 120, 120, 1400, 18);
      break;
    }
    // ---- 15 more places (m 74 to 88): legends, rides, giant statues, great bridges and famous wonders ----
    case 74: { // Bhangarh: the ruined town of the 1570s, its broken walls and roofless bazaar, the palace climbing the hill, temples that still stand
      const ST = [0.64, 0.56, 0.44], rnd = makeRng(74);
      for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283, wx = x + Math.cos(a) * 260, wz = z + Math.sin(a) * 200; pw(wx, Y(wx, wz), wz, 56, 3 + rnd() * 6, 3, -a + Math.PI / 2, ...ST, 0); }   // the broken town wall
      for (let k = 0; k < 14; k++) for (const s of [-1, 1]) { const bx = x - 180 + k * 12, bz = z + s * 9; pw(bx, Y(bx, bz), bz, 9, 2 + rnd() * 3.5, 7, 0, ...ST, 0); }   // the Jauhari bazaar: shops with no roofs
      const px = x + 60, pz = z + 70, py = Y(px, pz);   // the palace, storey on storey up the slope
      for (let k = 0; k < 4; k++) pw(px + k * 6, py + k * 7, pz + k * 9, 48 - k * 8, 7 + (k === 3 ? 0 : 1), 30 - k * 4, 0, 0.6 - k * 0.02, 0.52, 0.42, 0);
      for (const [tx, tz] of [[x - 30, z - 40], [x + 10, z + 20]]) { const ty = Y(tx, tz); pw(tx, ty, tz, 10, 6, 10, 0, 0.7, 0.6, 0.46, 0); for (let k = 0; k < 4; k++) pw(tx, ty + 6 + k * 3, tz, 8 - k * 1.8, 3, 8 - k * 1.8, 0, 0.72, 0.62, 0.48, 0); }   // Gopinath and Someshwar
      const gx = x - 250, gz = z, gy = Y(gx, gz); pw(gx, gy, gz - 8, 6, 11, 6, 0, ...ST, 0); pw(gx, gy, gz + 8, 6, 11, 6, 0, ...ST, 0); pw(gx, gy + 9, gz, 6, 3, 22, 0, ...ST, 0);   // the Hanuman gate
      pw(gx + 14, gy, gz + 18, 0.2, 2.4, 3.2, 0, 0.4, 0.3, 0.2, 0); pw(gx + 14, gy + 2.4, gz + 18, 0.3, 1.6, 3.6, 0, 0.9, 0.85, 0.6, 3);   // the board: no entry between sunset and sunrise
      trees(x, z, 40, 120, 900, 9);
      break;
    }
    case 75: { // Agrasen ki Baoli: the long stepwell of red-brown stone, three storeys of arches, steps down to the dark water, in the middle of New Delhi
      const B = [0.58, 0.38, 0.28], ang = 0, L = 60, W = 15;
      for (const s of [-1, 1]) { pw(x, y, z + s * (W / 2 + 2), L, 14, 4, ang, ...B, 0); for (let k = 0; k < 3; k++) for (let i = 0; i < 12; i++) pw(x - L / 2 + 3 + i * 4.9, y + 1.5 + k * 4.4, z + s * (W / 2), 2.6, 3.2, 0.4, ang, 0.18, 0.12, 0.1, 0); }   // the long walls and their arched niches
      pw(x + L / 2 + 2, y, z, 4, 16, W + 8, ang, ...B, 0); pw(x + L / 2 + 6, y, z, 8, 18, 10, ang, 0.55, 0.36, 0.26, 0);   // the deep end, with its well
      for (let s = 0; s < 18; s++) pw(x - L / 2 + s * 3.2, y + 13 - s * 0.72, z, 3.3, 0.8, W - 1, ang, 0.62, 0.45, 0.34, 0);   // the steps going down
      pw(x + L / 2 - 6, y - 0.2, z, 10, 0.5, W - 1, ang, 0.12, 0.18, 0.16, 3);   // the dark water at the bottom
      glassCity(x, z, 18, 260, 1100, 20, 70, 75, [[0.96, 0.95, 0.9], [0.85, 0.82, 0.76], [0.7, 0.72, 0.72]]);
      for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283, cx2 = x - 600 + Math.cos(a) * 180, cz2 = z + 500 + Math.sin(a) * 180; pw(cx2, Y(cx2, cz2), cz2, 26, 12, 14, -a + Math.PI / 2, 0.97, 0.96, 0.92, 0); }   // the white ring of Connaught Place
      trees(x, z, 50, 120, 1200, 10);
      break;
    }
    case 76: { // Dumas: the dark sand beach, casuarina groves, food stalls on the promenade, and the Dariya Ganesh temple
      const sd = seaDir(S), ux = Math.cos(sd), uz = Math.sin(sd), vx = -uz, vz = ux;
      for (let k = -10; k <= 10; k++) { const hx = x - ux * 40 + vx * k * 14, hz = z - uz * 40 + vz * k * 14; if (siteWater(hx, hz)) continue; const hy = Y(hx, hz); pw(hx, hy, hz, 7, 3, 5, 0, ...PASTEL_RIDE[(k + 10) % 6], 0); pw(hx, hy + 3, hz, 8, 0.6, 6, 0, 0.95, 0.95, 0.9, 1); }   // bhajiya and tomato-bhajiya stalls
      const tx = x - ux * 90, tz = z - uz * 90, ty = Y(tx, tz); pw(tx, ty, tz, 10, 6, 10, 0, 0.97, 0.9, 0.75, 0); pw(tx, ty + 6, tz, 6, 6, 6, 0, 0.95, 0.55, 0.2, 1);   // Dariya Ganesh
      trees(x - ux * 250, z - uz * 250, 80, 40, 700, 12);
      break;
    }
    case 77: case 78: case 79: { // the amusement parks: Wonderla near Bengaluru, Imagicaa below the Sahyadris, EsselWorld by the sea at Gorai
      funPark(pw, Y, S, S.m === 78 ? 'castle' : 'arch');
      if (S.m === 79) { const sx = x + 90, sz = z + 260, sy = Y(sx, sz); dome(put, sx, sy + 14, sz, 28, 30, [0.92, 0.78, 0.36]); pw(sx, sy, sz, 64, 14, 64, 0, 0.9, 0.86, 0.76, 0); }   // the Global Vipassana Pagoda's golden dome next door
      trees(x, z, 70, 260, 1100, 10);
      break;
    }
    case 80: { // the Statue of Equality: Ramanuja seated in five metals, 216 ft with the Bhadra Vedi, the lotus, and 108 little shrines round it
      const G = [0.86, 0.68, 0.32], V = [0.88, 0.84, 0.74];
      pw(x, y, z, 64, 6, 64, 0, ...V, 0); pw(x, y + 6, z, 52, 5.5, 52, 0, ...V, 0); pw(x, y + 11.5, z, 40, 5, 40, 0, 0.84, 0.8, 0.7, 0);   // the three-storey Bhadra Vedi, 54 ft
      for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; pw(x + Math.cos(a) * 15, y + 16.5, z + Math.sin(a) * 15, 10, 3, 5, -a + Math.PI / 2, 0.95, 0.75, 0.45, 0); }   // the lotus petals
      const sy = y + 19.5;
      statueFig('sit', x, sy, z + 4, 40, G, 'headm', [0.75, 0.75], () => {
        pw(x, sy, z, 26, 10, 18, 0, ...G, 0); pw(x, sy + 10, z + 1, 16, 20, 11, 0, ...G, 0); pw(x, sy + 24, z - 6, 5, 7, 3, 0, ...G, 0);   // the crossed legs, the body, and the hands joined in front
        pw(x, sy + 30, z + 1, 5, 3, 5, 0, ...G, 0); pw(x, sy + 33, z + 1, 8, 9, 8, 0, ...G, 0); });
      pw(x + 11, sy + 10, z - 4, 1, 34, 1, 0, ...G, 0); pw(x + 11, sy + 44, z - 4, 2.4, 3, 0.6, 0, ...G, 0);   // the head, and the staff (tridandam) beside him
      for (let k = 0; k < 108; k++) { const a = k / 108 * 6.283, r = 120 + (k % 2) * 8, hx = x + Math.cos(a) * r, hz = z + Math.sin(a) * r, hy = Y(hx, hz); pw(hx, hy, hz, 4, 4, 4, -a, 0.9, 0.86, 0.76, 0); pw(hx, hy + 4, hz, 2.6, 3, 2.6, 0, 0.88, 0.7, 0.35, 1); }   // the 108 Divya Desams
      trees(x, z, 50, 190, 1000, 9);
      break;
    }
    case 81: { // Adiyogi: the black steel bust of Shiva, 112 ft, his matted hair, the third eye, the crescent moon, the snake, and the trishul beside him
      const K = [0.1, 0.1, 0.11];
      pw(x, y, z, 30, 2, 22, 0, 0.6, 0.58, 0.55, 0);   // the platform
      statueFig('bust', x, y - 14, z, 53, K.map(v => v * 2), 'head', [0, 0], () => {
        pw(x, y + 2, z, 26, 10, 12, 0, ...K, 0); pw(x, y + 12, z, 18, 6, 10, 0, ...K, 0);   // the shoulders and chest
        pw(x, y + 18, z, 7, 3, 7, 0, ...K, 0); pw(x, y + 21, z, 10, 12, 10, 0, ...K, 0);   // neck and face
        pw(x, y + 33, z, 12, 3, 11, 0, ...K, 0); });
      statueHair(put, x, y + 33, z + 1, 4, 5, K); pw(x, y + 30.5, z - 6.1, 0.7, 1.4, 0.3, 0, 0.6, 0.55, 0.45, 0);   // his coiled hair, and the third eye
      pw(x + 2.5, y + 36.5, z - 3.5, 3, 0.8, 0.8, 0.5, 0.85, 0.82, 0.72, 0);   // the coiled hair and the moon
      for (let k = 0; k < 6; k++) pw(x - 9 + k * 3.6, y + 14.5 + Math.abs(k - 2.5) * 0.5, z - 9, 3.6, 1, 1, 0, 0.16, 0.16, 0.16, 0);   // the snake round his neck
      const tx = x + 40, tz = z - 10, ty = Y(tx, tz); pw(tx, ty, tz, 1.2, 26, 1.2, 0, 0.12, 0.12, 0.12, 0); pw(tx, ty + 26, tz, 8, 0.8, 0.8, 0, 0.12, 0.12, 0.12, 0); for (const s of [-1, 0, 1]) pw(tx + s * 3.6, ty + 26, tz, 0.7, s ? 4 : 6, 0.7, 0, 0.12, 0.12, 0.12, 0);   // the trishul
      pw(x, y - 0.2, z - 40, 60, 0.4, 30, 0, 0.55, 0.7, 0.45, 0);   // the lawn where people sit
      trees(x, z, 90, 120, 1300, 14);
      break;
    }
    case 82: { // the Statue of Belief: Shiva, 369 ft, on Ganesh Tekri above Nathdwara, with his trishul and Nandi
      const C = [0.64, 0.5, 0.38];
      pw(x, y, z, 70, 8, 60, 0, 0.82, 0.78, 0.7, 0);   // the base and its halls
      pw(x, y + 8, z + 8, 64, 4, 40, 0, 0.6, 0.53, 0.46, 0);   // the rock he sits on
      statueFig('sit', x, y + 11, z + 14, 94, C, 'head', [0.35, 0.95], () => {
        pw(x, y + 8, z, 60, 28, 44, 0, ...C, 0); pw(x, y + 36, z + 4, 36, 40, 24, 0, ...C, 0);     // the folded legs and the body
        for (const s of [-1, 1]) pw(x + s * 22, y + 36, z + 2, 9, 36, 10, 0, ...C, 0);   // the arms
        pw(x, y + 76, z + 4, 12, 6, 12, 0, ...C, 0); pw(x, y + 82, z + 4, 20, 22, 20, 0, ...C, 0); });   // neck and head
      statueHair(put, x, y + 109, z + 15, 6, 7, C.map(v => v * 0.7)); pw(x, y + 116, z + 14, 1.4, 4, 1.4, 0, 0.8, 0.85, 0.95, 0);   // the jata and the Ganga in it
      const tx = x + 34, tz = z - 6; pw(tx, y + 8, tz, 2.4, 92, 2.4, 0, 0.5, 0.45, 0.4, 0); pw(tx, y + 100, tz, 16, 1.6, 1.6, 0, 0.5, 0.45, 0.4, 0); for (const s of [-1, 0, 1]) pw(tx + s * 7, y + 100, tz, 1.4, s ? 8 : 12, 1.4, 0, 0.5, 0.45, 0.4, 0);   // the trishul
      const nx = x, nz = z - 70, ny = Y(nx, nz); mdlFor('stcow', nx, ny - 3, nz, 7, 7, 7, 0, C, () => { pw(nx, ny, nz, 8, 6, 14, 0, ...C, 0); pw(nx, ny + 6, nz + 4, 5, 3, 5, 0, ...C, 0); }); mdlAdd('stcowh', nx, ny + 6.5, nz + 5.8, 7, 7, 7, 0, C);   // Nandi facing him
      town(x - 420, z + 260, 30, [[0.96, 0.93, 0.86], [0.95, 0.8, 0.6]]);
      trees(x, z, 40, 160, 1000, 9);
      break;
    }
    case 83: case 84: case 85: { // the great bridges: Howrah's cantilever over the Hooghly, Atal Setu across Mumbai harbour, Bogibeel across the Brahmaputra
      const L = siteBridge(S); if (L) drawBridge(pw, L, S.m === 83 ? 'cant' : S.m === 84 ? 'sea' : 'truss');
      if (S.m === 83) {   // Kolkata: the city, the yellow taxis' streets, the Victoria Memorial's white dome away south
        town(x - 60, z - 180, 36, [[0.86, 0.72, 0.55], [0.8, 0.45, 0.35], [0.92, 0.9, 0.82]], 18, 20); town(x + 120, z + 60, 30, [[0.9, 0.85, 0.7], [0.75, 0.6, 0.45]], 18, 20);
        for (let k = 0; k < 12; k++) { const hx = x + 40 + k * 9, hz = z - 40, hy = Y(hx, hz); mdlFor('taxi', hx, hy, hz, 1, 1, 1, Math.PI / 2, [0.98, 0.78, 0.1], () => pw(hx, hy, hz, 4.4, 1.6, 1.7, 0, 0.98, 0.82, 0.1, 0)); }   // yellow taxis waiting
      } else if (S.m === 84) { glassCity(x - 600, z, 14, 0, 900, 30, 110, 84); pw(x + 300, Y(x + 300, z + 120) - 0.2, z + 120, 160, 0.3, 90, 0, 0.62, 0.55, 0.48, 0); }   // Mumbai's towers, and the Sewri mudflats
      else { trees(x, z, 60, 300, 1500, 12); town(x + 300, z - 300, 18, [[0.85, 0.85, 0.8], [0.6, 0.7, 0.5]]); }
      break;
    }
    case 86: { // the Rock Garden: Nek Chand's walls of broken pots and tiles, crowds of little figures, waterfalls and archways, under the Shivaliks
      const rnd = makeRng(86);
      for (let k = 0; k < 18; k++) { const a = k * 0.62, r = 30 + k * 9, wx = x + Math.cos(a) * r, wz = z + Math.sin(a) * r; pw(wx, Y(wx, wz), wz, 26, 4 + rnd() * 3, 2, a, 0.66 - rnd() * 0.1, 0.58, 0.5, 0); }   // the winding walls
      for (let k = 0; k < 120; k++) { const a = rnd() * 6.283, r = 20 + rnd() * 150, fx = x + Math.cos(a) * r, fz = z + Math.sin(a) * r, fy = Y(fx, fz), c = PASTEL_RIDE[k % 6]; pw(fx, fy, fz, 0.8, 1.6, 0.6, a, c[0] * 0.9, c[1] * 0.9, c[2] * 0.9, 0); pw(fx, fy + 1.6, fz, 0.6, 0.6, 0.6, 0, 0.95, 0.92, 0.86, 0); }   // the figures in rows: dancers, animals, musicians
      for (let k = 0; k < 6; k++) { const ax = x - 80 + k * 12, az = z - 60, ay = Y(ax, az); pw(ax - 3, ay, az, 1.4, 7, 2, 0, 0.7, 0.62, 0.5, 0); pw(ax + 3, ay, az, 1.4, 7, 2, 0, 0.7, 0.62, 0.5, 0); pw(ax, ay + 7, az, 8, 1.4, 2, 0, 0.7, 0.62, 0.5, 0); }   // the archway of arches
      const fx = x + 70, fz = z + 40, fy = Y(fx, fz); pw(fx, fy, fz, 14, 12, 6, 0, 0.5, 0.46, 0.4, 0); pw(fx, fy + 0.5, fz - 3.2, 6, 11, 0.4, 0, 0.75, 0.88, 0.95, 3); pw(fx, fy - 0.2, fz - 9, 16, 0.4, 10, 0, 0.35, 0.6, 0.75, 3);   // the waterfall
      glassCity(x + 300, z - 900, 10, 0, 500, 12, 30, 86, [[0.82, 0.78, 0.7], [0.75, 0.72, 0.66]]);   // Le Corbusier's grey city of sectors
      trees(x, z, 70, 180, 1200, 10);
      break;
    }
    case 87: { // Gol Gumbaz: the great dome of 1656 on its cube, four seven-storey octagonal towers, and the whispering gallery inside
      const G = [0.62, 0.6, 0.56], H = 34;
      pw(x, y, z, 47, H, 47, 0, ...G, 0);
      for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { pw(x + s * 23.6, y + 6 + k * 9, z, 0.4, 5, 12, 0, 0.2, 0.2, 0.22, 0); pw(x, y + 6 + k * 9, z + s * 23.6, 12, 5, 0.4, 0, 0.2, 0.2, 0.22, 0); }   // the great arches of the walls
      pw(x, y + H, z, 44, 2, 44, 0, 0.66, 0.64, 0.6, 0); for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; pw(x + Math.cos(a) * 18, y + H + 2, z + Math.sin(a) * 18, 4, 3, 1.2, -a + Math.PI / 2, 0.68, 0.66, 0.6, 0); }   // the drum and its petals
      dome(put, x, y + H + 3, z, 22, 24, [0.7, 0.68, 0.64]);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const tx = x + sx * 23.5, tz = z + sz * 23.5; for (let k = 0; k < 7; k++) { pw(tx, y + k * 6, tz, 7.5, 6, 7.5, 0, ...G, 0); pw(tx, y + k * 6, tz, 7.5, 6, 7.5, 0.785, ...G, 0); pw(tx, y + k * 6 + 5.4, tz, 9, 0.6, 9, 0.39, 0.7, 0.68, 0.64, 0); } dome(put, tx, y + 42, tz, 4.5, 5, [0.72, 0.7, 0.66]); }
      pw(x, y - 0.2, z - 70, 30, 0.4, 70, 0, 0.45, 0.62, 0.4, 0); pw(x, y - 0.1, z - 70, 4, 0.4, 70, 0, 0.35, 0.55, 0.75, 3);   // the garden and its water channel
      town(x - 320, z + 180, 30, [[0.88, 0.8, 0.66], [0.92, 0.9, 0.84]]);
      break;
    }
    case 88: { // Lepakshi: the Veerabhadra temple of the 1530s on its tortoise-shaped rock, the hall of pillars with the one that hangs, the great Nandi, and Jatayu on his rock
      const R = [0.7, 0.64, 0.54];
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; pw(x + Math.cos(a) * 45, y, z + Math.sin(a) * 45, 90, 5, 3, a + Math.PI / 2, ...R, 0); }   // the walls
      pw(x + 10, y, z, 18, 12, 14, 0, ...R, 0); for (let k = 0; k < 4; k++) pw(x + 10, y + 12 + k * 3, z, 14 - k * 3, 3, 12 - k * 2.6, 0, 0.72, 0.66, 0.56, 0);   // the shrine and its tower
      for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) { const lift = i === 3 && j === 5 ? 0.25 : 0; pw(x - 22 + i * 4, y + lift, z - 12 + j * 4, 1.1, 6 - lift, 1.1, 0, 0.74, 0.68, 0.56, 0); }   // the hall of 70 pillars: one hangs
      pw(x - 10, y + 6, z, 30, 1.2, 30, 0, 0.7, 0.64, 0.52, 0);
      const nx = x, nz = z - 210, ny = Y(nx, nz); pw(nx, ny, nz, 4.5, 3, 8.2, 0, 0.42, 0.42, 0.44, 0); pw(nx, ny + 3, nz + 0.5, 4.4, 1.6, 7.4, 0, 0.42, 0.42, 0.44, 0); pw(nx, ny + 2.5, nz + 4.8, 2.2, 3.6, 2.2, 0, 0.42, 0.42, 0.44, 0); pw(nx, ny + 4.4, nz - 2, 2, 1.4, 2.4, 0, 0.4, 0.4, 0.42, 0);   // the Nandi from one rock
      const jx = x + 160, jz = z + 120, jy = Y(jx, jz); pw(jx, jy, jz, 26, 10, 20, 0.3, 0.55, 0.5, 0.45, 0); pw(jx, jy + 10, jz, 8, 6, 4, 0.3, 0.45, 0.38, 0.3, 0); pw(jx + 2, jy + 16, jz, 3, 3, 3, 0.3, 0.45, 0.38, 0.3, 0); pw(jx, jy + 12, jz, 24, 1, 6, 0.3, 0.42, 0.36, 0.3, 0);   // Jatayu on his rock, wings spread
      town(x - 260, z + 140, 24, [[0.92, 0.86, 0.72], [0.8, 0.5, 0.4]]);
      trees(x, z, 40, 200, 900, 8);
      break;
    }
    case 21: { // Shimla: Christ Church, butter-yellow with white trim and its clock tower, on the open Ridge; the Mall's houses down the slope
      put(x, y - 0.3, z, 90, 0.6, 40, 0, 0.72, 0.7, 0.66, 0);   // the Ridge: a paved open square
      const cx = x + 30, cz = z + 10;
      put(cx, y, cz, 14, 13, 30, 0, 0.93, 0.82, 0.45, 0); put(cx, y + 13, cz, 15, 2.5, 31, 0, 0.5, 0.22, 0.16, 1);   // nave
      put(cx, y, cz - 18, 7, 30, 7, 0, 0.93, 0.82, 0.45, 0); put(cx, y + 30, cz - 18, 4, 6, 4, 0.785, 0.5, 0.22, 0.16, 1);   // tower and spire
      put(cx, y + 22, cz - 21.6, 2.6, 2.6, 0.3, 0, 0.98, 0.97, 0.92, 3);   // the clock face
      for (let k = -2; k <= 2; k++) put(cx - 7.2, y + 4, cz + k * 5.5, 0.4, 6, 2, 0, 0.98, 0.97, 0.9, 1);   // white trim on the windows
      town(x - 140, z - 120, 24, PASTEL); town(x + 70, z - 160, 12, PASTEL);
      trees(x, z, 40, 180, 520, 18);
      break;
    }
    case 22: { // McLeod Ganj: Tsuglagkhang, the Dalai Lama's temple: a pale hall with a gilt roof, a row of prayer wheels, flags across the slope
      put(x, y - 1, z, 30, 2, 30, 0, 0.8, 0.76, 0.7, 0);
      put(x, y + 1, z, 22, 9, 22, 0, 0.95, 0.9, 0.7, 0); put(x, y + 10, z, 24, 1.2, 24, 0, 0.55, 0.12, 0.1, 1); put(x, y + 11.2, z, 14, 4, 14, 0, 0.88, 0.66, 0.2, 3);
      put(x, y + 15.2, z, 2, 3, 2, 0, 0.95, 0.75, 0.25, 3);
      for (let k = 0; k < 18; k++) { const a = k / 18 * 6.283, wx = x + Math.cos(a) * 19, wz = z + Math.sin(a) * 19; put(wx, Y(wx, wz), wz, 1, 1.6, 1, a, 0.85, 0.62, 0.2, 3); }   // prayer wheels round the kora
      for (let f = 0; f < 5; f++) flagLine(put, Y, x - 40 + f * 16, z + 30, x - 20 + f * 16, z + 90, 9, 14);
      town(x - 120, z - 110, 24, [[0.95, 0.93, 0.88], [0.95, 0.85, 0.55], [0.85, 0.3, 0.25]], 14, 15);
      trees(x, z, 36, 160, 520, 20);
      break;
    }
    case 23: { // Kasol: wooden cafés and guest houses among the pines by the Parvati, tents of the trekkers, a footbridge
      town(x - 80, z - 60, 18, [[0.55, 0.38, 0.24], [0.62, 0.45, 0.3], [0.9, 0.88, 0.8]], 14, 16);
      for (let k = 0; k < 8; k++) { const tx = x + 50 + (k % 4) * 9, tz = z + 40 + Math.floor(k / 4) * 10, ty = Y(tx, tz); put(tx, ty, tz, 3.4, 2.2, 4.4, 0.785, ...[[0.95, 0.5, 0.1], [0.2, 0.5, 0.85], [0.85, 0.15, 0.2]][k % 3], 1); }
      const W = shoreSpots(S, 1, 40, 500, 100); if (W.length) { const [bx, bz] = W[0], by = Y(bx, bz); put(bx, by + 2, bz, 2.4, 0.4, 40, Math.atan2(bx - x, bz - z), 0.45, 0.32, 0.2, 0); flagLine(put, Y, bx - 2, bz - 18, bx + 2, bz + 18, 6, 12); }
      trees(x, z, 60, 90, 600, 22);
      break;
    }
    case 24: { // Khajjiar: Khajji Nag temple in the hill style (stone and timber, a sloping wooden roof) at the edge of the meadow, deodars all round
      put(x - 60, y, z, 10, 7, 10, 0, 0.62, 0.58, 0.52, 0); put(x - 60, y + 7, z, 14, 1.4, 14, 0, 0.42, 0.28, 0.18, 1); put(x - 60, y + 8.4, z, 10, 3.5, 10, 0.785, 0.46, 0.3, 0.2, 1); put(x - 60, y + 11.9, z, 1.5, 2.5, 1.5, 0, 0.88, 0.68, 0.22, 3);
      for (let k = 0; k < 30; k++) { const a = k / 30 * 6.283, fx = x + Math.cos(a) * 120, fz = z + Math.sin(a) * 90; if (!siteWater(fx, fz)) put(fx, Y(fx, fz), fz, 0.25, 1.1, 0.25, 0, 0.5, 0.38, 0.25, 0); }   // the meadow's fence posts
      trees(x, z, 70, 190, 650, 24);
      mdlKeep(() => { for (let k = 0; k < 3; k++) { const hx = x + 30 + k * 14, hz = z - 30; beast('ass', hx, Y(hx, hz), hz, k, 0, 0, 0, [[0.45, 0.3, 0.2], [0.9, 0.88, 0.84], [0.2, 0.15, 0.12]][k], 1, 0, 0); } });
      break;
    }
    case 25: { // Nainital: Naina Devi temple on the shore, the Mall's houses, sailing and rowing boats on the real lake
      put(x, y, z, 12, 8, 12, 0, 0.95, 0.92, 0.85, 0); put(x, y + 8, z, 6, 10, 6, 0.785, 0.9, 0.55, 0.2, 1); put(x, y + 18, z, 1.2, 2.5, 1.2, 0, 0.95, 0.75, 0.25, 3);
      town(x - 160, z - 140, 30, PASTEL);
      boatsOn(put, Y, S, 14, 60, 900, 45, 0);
      trees(x, z, 40, 250, 700, 18);
      break;
    }
    case 26: { // Mussoorie: the Mall with its clock tower and bandstand, houses down both sides of the ridge
      put(x, y - 0.3, z, 80, 0.6, 14, 0, 0.66, 0.64, 0.6, 0);
      put(x + 30, y, z, 5, 18, 5, 0, 0.9, 0.85, 0.75, 0); put(x + 30, y + 13, z - 2.6, 2.4, 2.4, 0.3, 0, 0.98, 0.97, 0.92, 3); put(x + 30, y + 18, z, 6, 3, 6, 0.785, 0.55, 0.2, 0.15, 1);   // the clock tower
      put(x - 25, y, z + 10, 10, 0.8, 10, 0, 0.8, 0.78, 0.74, 0); put(x - 25, y + 4, z + 10, 11, 1, 11, 0.785, 0.2, 0.45, 0.3, 1); for (const [a, b] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) put(x - 25 + a, y, z + 10 + b, 0.4, 4, 0.4, 0, 0.95, 0.95, 0.92, 0);   // bandstand
      town(x - 130, z - 90, 24, PASTEL); town(x - 120, z + 40, 18, PASTEL);
      trees(x, z, 44, 170, 600, 18);
      break;
    }
    case 27: { // Auli: the ski lodge, a chair lift running up the slope on its pylons, a ropeway tower, snow fences
      const T = siteTop(S, 500, 1500), dx = T[0] - x, dz = T[1] - z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
      put(x - 30, y, z - 20, 26, 7, 14, 0.3, 0.55, 0.36, 0.22, 0); put(x - 30, y + 7, z - 20, 28, 2.5, 16, 0.3, 0.7, 0.15, 0.12, 1);   // the lodge
      for (let k = 0; k <= 10; k++) { const px = x + ux * L * k / 10 + uz * 6, pz = z + uz * L * k / 10 - ux * 6; put(px, Y(px, pz), pz, 0.6, 9, 0.6, 0, 0.5, 0.5, 0.52, 0); put(px, Y(px, pz) + 9, pz, 4, 0.4, 0.4, Math.atan2(ux, uz) + 1.57, 0.4, 0.4, 0.42, 0); }   // chair lift pylons
      put(x + 40, y, z + 30, 6, 12, 6, 0, 0.75, 0.75, 0.78, 0); put(x + 40, y + 12, z + 30, 10, 3, 6, 0, 0.85, 0.2, 0.15, 1);   // ropeway station
      for (let k = 0; k < 12; k++) { const fx = x - 60 + k * 10, fz = z + 60; put(fx, Y(fx, fz), fz, 9, 1.2, 0.2, 0, 0.85, 0.35, 0.15, 0); }   // snow fence
      trees(x, z, 30, 250, 700, 16);
      break;
    }
    case 28: { // Haridwar: Har Ki Pauri: steps down to the Ganga, the clock tower, little temples with saffron flags, diyas on the water's edge
      const W = shoreSpots(S, 10, 20, 600, 30);
      W.forEach(([gx, gz], i) => { const gy = Y(gx, gz); for (let st = 0; st < 4; st++) put(gx, gy - st * 0.5, gz, 26 - st * 2, 0.5, 6, Math.atan2(gx - x, gz - z), 0.82, 0.72, 0.6, 0); put(gx, gy, gz, 0.6, 0.4, 0.6, 0, 1, 0.65, 0.2, 3); if (i % 3 === 0) nagara(put, gx + 10, gy, gz + 6, 0, { w: 5, h: 11, stone: [0.97, 0.92, 0.85], spire: [1, 0.6, 0.25] }); });
      put(x, y, z, 6, 20, 6, 0, 0.86, 0.58, 0.42, 0); put(x, y + 15, z - 3.1, 2.6, 2.6, 0.3, 0, 0.98, 0.97, 0.92, 3); put(x, y + 20, z, 7, 3, 7, 0.785, 0.9, 0.55, 0.2, 1);   // the clock tower
      town(x - 150, z - 120, 30, [[0.95, 0.75, 0.45], [0.95, 0.9, 0.8], [0.9, 0.55, 0.4], [0.85, 0.85, 0.6]], 14, 15);
      break;
    }
    case 29: { // Gulmarg: St Mary's stone church with its green roof, the gondola's base station and its towers up toward Kongdoori, log huts
      const T = siteTop(S, 800, 2200), dx = T[0] - x, dz = T[1] - z, L = Math.hypot(dx, dz);
      put(x + 40, y, z - 30, 18, 6, 12, 0.4, 0.62, 0.6, 0.58, 0); put(x + 40, y + 6, z - 30, 19, 3, 13, 0.4, 0.2, 0.42, 0.3, 1);   // gondola station
      for (let k = 1; k < 9; k++) { const px = x + 40 + dx * k / 9, pz = z - 30 + dz * k / 9; put(px, Y(px, pz), pz, 1.4, 22, 1.4, 0, 0.55, 0.55, 0.58, 0); put(px, Y(px, pz) + 22, pz, 6, 0.6, 0.6, Math.atan2(dx, dz) + 1.57, 0.5, 0.5, 0.52, 0); }
      put(x - 50, y, z + 20, 10, 8, 20, 0, 0.6, 0.58, 0.55, 0); put(x - 50, y + 8, z + 20, 11, 3, 21, 0, 0.18, 0.45, 0.25, 1); put(x - 50, y, z + 6, 4, 16, 4, 0, 0.6, 0.58, 0.55, 0); put(x - 50, y + 16, z + 6, 3, 4, 3, 0.785, 0.18, 0.45, 0.25, 1);   // St Mary's
      town(x - 160, z - 140, 16, [[0.5, 0.34, 0.22], [0.6, 0.42, 0.28]], 22, 24);
      trees(x, z, 60, 300, 900, 22);
      break;
    }
    case 30: { // Dal Lake: carved houseboats moored along the shore, shikaras with their canopies, the Boulevard's houses, chinar trees
      boatsOn(put, Y, S, 12, 40, 700, 40, 2); boatsOn(put, Y, S, 18, 60, 1400, 35, 1);
      town(x - 130, z - 120, 20, [[0.7, 0.5, 0.35], [0.85, 0.8, 0.7], [0.6, 0.4, 0.3]], 16, 18);
      for (let i = 0; i < 24; i++) { const a = i * 2.39, r = 60 + (i * 31) % 300, tx = x + Math.cos(a) * r, tz = z + Math.sin(a) * r; if (siteWater(tx, tz)) continue; const ty = Y(tx, tz); put(tx, ty, tz, 1.4, 7, 1.4, 0, 0.4, 0.3, 0.22, 0); put(tx, ty + 9, tz, 14, 8, 14, i, 0.2 + (i % 3) * 0.12, 0.42, 0.14, 2); }   // chinars
      break;
    }
    case 31: { // Pahalgam: log huts and hotels by the Lidder, ponies waiting, a wooden bridge, pines on every slope
      town(x - 90, z - 70, 20, [[0.5, 0.34, 0.22], [0.85, 0.8, 0.7], [0.6, 0.42, 0.28]], 16, 18);
      const W = shoreSpots(S, 1, 40, 600, 100); if (W.length) { const [bx, bz] = W[0], by = Y(bx, bz); put(bx, by + 1.5, bz, 3, 0.5, 36, Math.atan2(bx - x, bz - z), 0.45, 0.32, 0.2, 0); }
      mdlKeep(() => { for (let k = 0; k < 4; k++) { const hx = x + 20 + k * 6, hz = z + 30; beast('ass', hx, Y(hx, hz), hz, 0.3 * k, 0, 0, 0, [[0.45, 0.3, 0.2], [0.9, 0.88, 0.84], [0.2, 0.15, 0.12], [0.6, 0.45, 0.3]][k], 1, 0, 0); } });
      trees(x, z, 80, 150, 800, 24);
      break;
    }
    case 32: { // Vaishno Devi: the Bhawan: white halls with red and gold trim stacked on the hillside, the cave's gate, red flags, the yatra path
      for (let k = 0; k < 8; k++) { const hx = x - 40 + (k % 4) * 22, hz = z - 20 + Math.floor(k / 4) * 26, hy = Y(hx, hz); put(hx, hy - 2, hz, 18, 9 + (k % 2) * 4, 14, 0, 0.96, 0.95, 0.92, 0); put(hx, hy + 7 + (k % 2) * 4, hz, 18.4, 1, 14.4, 0, 0.8, 0.15, 0.12, 1); }
      put(x, y, z + 50, 10, 9, 4, 0, 0.9, 0.7, 0.25, 3); put(x, y + 9, z + 50, 6, 4, 4, 0, 0.85, 0.2, 0.15, 1);   // the cave gate
      nagara(put, x + 40, y, z + 40, 0, { w: 6, h: 14, stone: [0.97, 0.95, 0.9], spire: [0.95, 0.4, 0.2] });
      const F = siteTop(S, 800, 2500, 1); for (let k = 1; k < 30; k++) { const px = x + (F[0] - x) * k / 30, pz = z + (F[1] - z) * k / 30, py = Y(px, pz); put(px, py - 0.2, pz, 4, 0.4, 4, 0, 0.7, 0.65, 0.58, 0); if (k % 3 === 0) { put(px + 2.5, py, pz, 0.15, 4, 0.15, 0, 0.6, 0.5, 0.4, 0); put(px + 3.1, py + 3.4, pz, 1.2, 0.8, 0.05, 0, 0.9, 0.12, 0.1, 1); } }   // the path down toward Katra
      break;
    }
    case 33: { // Nubra: Diskit monastery climbing its hill, the great Maitreya Buddha over the valley, two-humped camels by the dunes
      const [kx, kz] = keyGompa(S), ky = Y(kx, kz);
      for (let k = 0; k < 8; k++) { const a = k * 0.7, r = 24 - k * 2.4, hx = kx + Math.cos(a) * r, hz = kz + Math.sin(a) * r, hy = Y(hx, hz); put(hx, hy - 3, hz, 11 - k * 0.6, 7 + (k % 3) * 2, 9 - k * 0.5, a, 0.94, 0.92, 0.88, 0); put(hx, hy + 4 + (k % 3) * 2, hz, 11.4 - k * 0.6, 0.8, 9.4 - k * 0.5, a, 0.55, 0.15, 0.12, 1); }
      const bx = x + 60, bz = z + 50, by = Y(bx, bz);   // Maitreya, seated, facing down the valley: a 32 m figure on its plinth
      put(bx, by, bz, 22, 4, 22, 0, 0.95, 0.93, 0.88, 0); put(bx, by + 4, bz, 18, 8, 12, 0, 0.9, 0.7, 0.3, 3); put(bx, by + 12, bz, 10, 12, 7, 0, 0.9, 0.7, 0.3, 3); put(bx, by + 24, bz, 6, 6, 6, 0, 0.9, 0.7, 0.3, 3); put(bx, by + 30, bz, 3.5, 3, 3.5, 0.785, 0.2, 0.3, 0.7, 1);
      mdlKeep(() => { for (let k = 0; k < 4; k++) { const cx = x - 80 + k * 9, cz = z - 60 + k * 3; beast('camel', cx, Y(cx, cz), cz, 0.4 * k, 0, 0, 0, [0.72, 0.56, 0.38], 1, 0, 0); } });
      for (let i = 0; i < 10; i++) { const vx = x - 140 + (i % 5) * 18, vz = z + 100 + Math.floor(i / 5) * 20, vy = Y(vx, vz); put(vx, vy - 1, vz, 9, 5, 8, 0.1, 0.92, 0.9, 0.86, 0); put(vx, vy + 4, vz, 8, 0.8, 7, 0.1, 0.45, 0.33, 0.2, 0); }
      break;
    }
    case 34: { // Tso Moriri: Korzok's whitewashed houses and its monastery, chortens, the tents of the Changpa herders by the shore
      const [kx, kz] = keyGompa(S), ky = Y(kx, kz);
      put(kx, ky - 1, kz, 16, 9, 12, 0, 0.95, 0.93, 0.88, 0); put(kx, ky + 8, kz, 16.4, 1, 12.4, 0, 0.55, 0.15, 0.12, 1); put(kx, ky + 9, kz, 6, 3, 6, 0, 0.85, 0.65, 0.2, 3);
      for (let i = 0; i < 14; i++) { const vx = x - 120 + (i % 5) * 16, vz = z - 60 + Math.floor(i / 5) * 18, vy = Y(vx, vz); if (siteWater(vx, vz)) continue; put(vx, vy - 1, vz, 8, 4.5, 7, 0.1, 0.93, 0.91, 0.87, 0); put(vx, vy + 3.5, vz, 7, 0.8, 6, 0.1, 0.45, 0.33, 0.2, 0); }
      for (let i = 0; i < 6; i++) { const cx = x + 20 + i * 8, cz = z - 30, cy = Y(cx, cz); put(cx, cy, cz, 3, 2, 3, 0, 0.95, 0.94, 0.9, 0); put(cx, cy + 2, cz, 1.8, 2.4, 1.8, 0.785, 0.95, 0.94, 0.9, 0); }
      for (let i = 0; i < 5; i++) { const tx = x + 60 + i * 14, tz = z + 40, ty = Y(tx, tz); if (!siteWater(tx, tz)) put(tx, ty, tz, 6, 2.6, 6, 0.785, 0.12, 0.1, 0.09, 0); }   // black yak-hair tents
      flagLine(put, Y, kx - 30, kz, kx + 30, kz + 10, 8, 16);
      break;
    }
    case 35: { // Prayagraj: the Sangam: boats crowding the meeting of the rivers, the Kumbh's tent city on the sand, saffron flags, bathing steps
      boatsOn(put, Y, S, 24, 40, 900, 30, 3);
      for (let r = 0; r < 6; r++) for (let c = 0; c < 10; c++) { const tx = x - 120 + c * 14, tz = z - 140 + r * 14; if (siteWater(tx, tz)) continue; const ty = Y(tx, tz); put(tx, ty, tz, 9, 3, 9, 0, 0.96, 0.95, 0.9, 0); put(tx, ty + 3, tz, 9.5, 2, 9.5, 0.785, ...(c % 3 ? [0.96, 0.94, 0.88] : [0.95, 0.55, 0.15]), 1); }
      for (let k = 0; k < 12; k++) { const fx = x - 130 + k * 12, fz = z + 10; if (siteWater(fx, fz)) continue; const fy = Y(fx, fz); put(fx, fy, fz, 0.2, 10, 0.2, 0, 0.6, 0.5, 0.4, 0); put(fx + 1, fy + 9, fz, 2, 1.2, 0.05, 0, 0.98, 0.55, 0.1, 1); }
      shoreSpots(S, 6, 20, 500, 60).forEach(([gx, gz]) => { const gy = Y(gx, gz); for (let st = 0; st < 3; st++) put(gx, gy - st * 0.5, gz, 18, 0.5, 5, Math.atan2(gx - x, gz - z), 0.75, 0.68, 0.58, 0); });
      break;
    }
  }
}
SITE_TASKS.push(
  { what: '⛪ The Ridge to Jakhoo: fly from Christ Church up to the top of Shimla', item: [1, 0.8, 0.3], time: 200, reward: 2400, done: 'From the Ridge to Jakhoo, over the roofs of Shimla',
    lay: S => lineTo([S.cx, S.cz], siteTop(S, 400, 1600), 6, 35) },
  { what: '☸️ Kora: walk round Tsuglagkhang, turning the prayer wheels', item: [0.95, 0.75, 0.25], time: 150, reward: 1800, done: 'The kora is complete · Om mani padme hum',
    lay: S => { const o = []; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, x = S.cx + Math.cos(a) * 24, z = S.cz + Math.sin(a) * 24; o.push([x, ground(x, z), z]); } return o; } },
  { what: '🌲 Up the Parvati: fly the river valley to Manikaran', item: [0.5, 0.85, 1], time: 220, reward: 2200, done: 'Up the Parvati, over the pines',
    lay: S => { const W = waterSpots(S, 6, 300, 3000, 380); return (W.length >= 4 ? W : lineTo([S.cx, S.cz], siteTop(S, 800, 2000), 6, 0).map(p => [p[0], p[2]])).map(([x, z]) => [x, terrainHeight(x, z) + 25, z]); } },
  { what: '🏞️ Round the meadow: a ring of flags over Khajjiar', item: [0.4, 0.9, 0.4], time: 180, reward: 2000, done: 'Round Khajjiar, over the deodars',
    lay: S => { const o = []; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, x = S.cx + Math.cos(a) * 230, z = S.cz + Math.sin(a) * 180; o.push([x, terrainHeight(x, z) + 30, z]); } return o; } },
  { what: '⛵ Regatta: round the buoys on Naini lake', item: [1, 0.3, 0.25], time: 200, reward: 2200, done: 'Round the buoys on Naini lake',
    lay: S => waterSpots(S, 7, 80, 1200, 140).map(([x, z]) => [x, terrainHeight(x, z) + 12, z]) },
  { what: '🌄 Gun Hill run: from the Mall up over the ridge of Mussoorie', item: [1, 0.7, 0.35], time: 200, reward: 2200, done: 'Over Gun Hill and along the ridge',
    lay: S => lineTo([S.cx, S.cz], siteTop(S, 400, 1500), 6, 35) },
  { what: '⛷️ Ski Auli: down through the gates from the top of the lift (skis from the shop, or fly)', item: [0.3, 0.6, 1], time: 220, reward: 2400, done: 'Down the Auli slope, facing Nanda Devi',
    lay: S => lineTo(siteTop(S, 500, 1500), [S.cx, S.cz], 7, 2, 0).slice(0, 7) },
  { what: '🪔 Ganga aarti: set the diyas along Har Ki Pauri', item: [1, 0.6, 0.2], time: 150, reward: 2000, done: 'The diyas float down the Ganga',
    lay: S => shoreSpots(S, 8, 20, 700, 45).map(([x, z]) => [x, ground(x, z), z]) },
  { what: '🚡 Up the gondola line to Kongdoori', item: [0.95, 0.95, 1], time: 240, reward: 2500, done: 'Up the gondola line toward Apharwat',
    lay: S => lineTo([S.cx, S.cz], siteTop(S, 800, 2200), 7, 40) },
  { what: '🛶 Shikara round: visit the houseboats across Dal Lake', item: [0.9, 0.3, 0.4], time: 220, reward: 2300, done: 'A shikara round on the Dal',
    lay: S => waterSpots(S, 7, 120, 1800, 200).map(([x, z]) => [x, terrainHeight(x, z) + 12, z]) },
  { what: '🐎 Pony trail: up through the pines to the meadow of Baisaran', item: [0.85, 0.6, 0.3], time: 220, reward: 2200, done: 'Up to the high meadow, over the Lidder',
    lay: S => lineTo([S.cx, S.cz], siteTop(S, 600, 1800), 6, 30) },
  { what: '🛕 Yatra: climb the path from below to the Bhawan · Jai Mata Di', item: [0.95, 0.2, 0.15], time: 240, reward: 2400, done: 'Darshan at the holy cave · Jai Mata Di',
    lay: S => lineTo(siteTop(S, 800, 2500, 1), [S.cx, S.cz], 7, 1.4, 1) },
  { what: '🐫 Round the great Buddha of Diskit, high over the valley', item: [0.95, 0.8, 0.35], time: 220, reward: 2400, done: 'Around the Maitreya of Diskit',
    lay: S => { const o = []; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, x = S.cx + 60 + Math.cos(a) * 110, z = S.cz + 50 + Math.sin(a) * 110; o.push([x, terrainHeight(S.cx + 60, S.cz + 50) + 40, z]); } return o; } },
  { what: '🦢 With the geese: fly the shore of Tso Moriri', item: [0.9, 0.9, 0.95], time: 240, reward: 2600, done: 'Along Tso Moriri with the bar-headed geese',
    lay: S => waterSpots(S, 7, 200, 3000, 350).map(([x, z]) => [x, terrainHeight(x, z) + 14, z]) },
  { what: '🌊 Sangam: take the boats out to the meeting of the rivers', item: [1, 0.6, 0.15], time: 200, reward: 2400, done: 'A dip at the Triveni Sangam',
    lay: S => waterSpots(S, 7, 100, 1500, 160).map(([x, z]) => [x, terrainHeight(x, z) + 10, z]) },
);

// ---- the tasks of the 15 places across India (SITE_TASKS, in SITES order after the Prayagraj Sangam) ----
const tourRing = (S, n, r, up, rz) => { const o = []; for (let k = 0; k < n; k++) { const a = k / n * 6.283, x = S.cx + Math.cos(a) * r, z = S.cz + Math.sin(a) * (rz || r); o.push([x, terrainHeight(x, z) + up, z]); } return o; };
const tourWet = (S, n, r0, r1, gap, up) => { const W = waterSpots(S, n, r0, r1, gap); return W.length >= 4 ? W.map(([x, z]) => [x, terrainHeight(x, z) + up, z]) : tourRing(S, 6, 260, up + 20); };
SITE_TASKS.push(
  { what: '🍃 Over the tea: from the factory up to the top of the estate', item: [0.35, 0.85, 0.35], time: 200, reward: 2400, done: 'Over the tea gardens of Munnar',
    lay: S => lineTo([S.cx, S.cz], siteTop(S, 500, 1800), 6, 35) },
  { what: '⛵ Round the lake at Ooty, over the rowing boats', item: [0.4, 0.75, 1], time: 200, reward: 2200, done: 'Round Ooty lake in the blue hills',
    lay: S => tourWet(S, 7, 60, 1500, 140, 14) },
  { what: '💡 Dasara lights: ring the palace towers, then over the gilded dome', item: [1, 0.85, 0.3], time: 170, reward: 2000, done: 'Round the lit palace of Mysuru',
    lay: S => tourRing(S, 7, 75, 45).concat([[S.cx, terrainHeight(S.cx, S.cz) + 70, S.cz]]) },
  { what: '🌅 Three seas: out over the sea off the tip of India and back', item: [1, 0.6, 0.3], time: 200, reward: 2400, done: 'Out over the meeting of the three seas',
    lay: S => tourWet(S, 6, 250, 1500, 220, 18) },
  { what: '🌊 Along the shore from the Shore Temple, over the fishing boats', item: [0.4, 0.8, 1], time: 200, reward: 2200, done: 'Along the Coromandel shore at Mahabalipuram',
    lay: S => { const W = shoreSpots(S, 7, 100, 2500, 250); return (W.length >= 4 ? W : tourRing(S, 6, 300, 0).map(p => [p[0], p[2]])).map(([x, z]) => [x, terrainHeight(x, z) + 22, z]); } },
  { what: '🏯 Over Lake Pichola: from the City Palace out across the water', item: [0.95, 0.95, 0.85], time: 200, reward: 2200, done: 'Over the lakes of Udaipur',
    lay: S => tourWet(S, 7, 120, 1500, 150, 16) },
  { what: '🪂 Top to bottom: from the launch on the ridge down to the landing field', item: [0.3, 0.8, 0.4], time: 180, reward: 2000, done: 'Launch to landing at Kamshet',
    lay: S => lineTo(siteTop(S, 300, 1500), [S.cx, S.cz], 6, 40, 0) },
  { what: '⛰️ Over the Aravalli: from Nakki Lake up to the highest ridge near by', item: [0.9, 0.75, 0.5], time: 220, reward: 2400, done: 'Over the top of Mount Abu',
    lay: S => lineTo([S.cx, S.cz], siteTop(S, 600, 2400), 7, 40) },
  { what: '🪷 The horseshoe: round the bend of the gorge past the caves', item: [0.95, 0.75, 0.4], time: 180, reward: 2000, done: 'Round the horseshoe gorge of Ajanta',
    lay: S => tourRing(S, 8, 150, 40) },
  { what: '🛕 Spire to spire: circle the Western Group of temples', item: [1, 0.7, 0.4], time: 170, reward: 2000, done: 'Over the spires of Khajuraho',
    lay: S => tourRing(S, 8, 90, 45) },
  { what: '🌳 Up from the town to the high ground of the Satpuras', item: [0.4, 0.85, 0.45], time: 220, reward: 2400, done: 'Over the Satpura plateau',
    lay: S => lineTo([S.cx, S.cz], siteTop(S, 800, 4000), 7, 40) },
  { what: '🎡 Rath Yatra: go out by the east gate of the temple to the three great chariots, then on down the Grand Road to the arch', item: [0.95, 0.3, 0.25], time: 260, reward: 2200, done: 'Down the chariots\' road of Puri',
    lay: S => [[100, 0], [RATH_X[0], 9], [RATH_X[1], -9], [RATH_X[2], 9], [320, 0], [385, 0]].map(([dx, dz]) => [S.cx + dx, ground(S.cx + dx, S.cz + dz), S.cz + dz]) },
  { what: '☸️ Round the Bodhi tree: walk the circuit of the Mahabodhi temple', item: [0.95, 0.8, 0.3], time: 150, reward: 1800, done: 'Round the Bodhi tree, as pilgrims do',
    lay: S => { const o = []; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, x = S.cx + Math.cos(a) * 40, z = S.cz + Math.sin(a) * 40; o.push([x, ground(x, z), z]); } return o; } },
  { what: '🚡 Up the ropeway line and over the ridge of Gangtok', item: [0.4, 0.85, 1], time: 200, reward: 2200, done: 'Over the ridge of Gangtok',
    lay: S => lineTo([S.cx, S.cz], siteTop(S, 300, 1200), 6, 35) },
  { what: '☸️ Ring the great monastery of Tawang, high on its spur', item: [0.95, 0.75, 0.25], time: 220, reward: 2600, done: 'Round Tawang monastery, high in the eastern Himalaya',
    lay: S => { const o = []; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, x = S.cx + Math.cos(a) * 150, z = S.cz + Math.sin(a) * 150; o.push([x, Math.max(terrainHeight(x, z), terrainHeight(S.cx, S.cz)) + 45, z]); } return o; } },
  // ---- 10 more: m 51 to 60 ----
  { what: '🏙️ Over the glass city: ring the Cyber Towers high above HITEC City', item: [0.45, 0.75, 1], time: 200, reward: 2200, done: 'Over the towers of HITEC City',
    lay: S => tourRing(S, 8, 300, 170) },
  { what: '🚝 Follow the Rapid Metro round the towers of Cyber City', item: [0.3, 0.55, 1], time: 180, reward: 2200, done: 'Round Cyber City on the metro\'s line',
    lay: S => { const o = []; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, x = S.cx + Math.cos(a) * 330, z = S.cz + Math.sin(a) * 264; o.push([x, terrainHeight(x, z) + 32, z]); } return o; } },
  { what: '🛣️ Down the elevated expressway into Electronic City', item: [0.95, 0.8, 0.3], time: 170, reward: 2000, done: 'Along the Hosur Road expressway',
    lay: S => lineTo([S.cx - 240, S.cz + 1400], [S.cx - 240, S.cz - 500], 7, 38, 0) },
  { what: '🪁 Along the Marina: over the stalls, the lighthouse and the catamarans', item: [1, 0.55, 0.3], time: 200, reward: 2200, done: 'Along the Marina by the Bay of Bengal',
    lay: S => { const W = shoreSpots(S, 7, 100, 2500, 250); return (W.length >= 4 ? W : tourRing(S, 6, 300, 0).map(p => [p[0], p[2]])).map(([x, z]) => [x, terrainHeight(x, z) + 24, z]); } },
  { what: '🌧️ Monsoon run: from the chikki bazaar up to the top of the Sahyadri', item: [0.35, 0.8, 0.45], time: 220, reward: 2400, done: 'Over the green Ghats of Lonavala',
    lay: S => lineTo([S.cx, S.cz], siteTop(S, 500, 2500), 7, 40) },
  { what: '☕ Round Raja\'s Seat over the coffee and the pepper vines', item: [0.55, 0.35, 0.2], time: 170, reward: 2000, done: 'Over the coffee hills of Coorg',
    lay: S => tourRing(S, 8, 200, 35) },
  { what: '🚣 Round Kodai Lake, over the rowing boats', item: [0.4, 0.75, 1], time: 200, reward: 2200, done: 'Round the star-shaped lake of Kodaikanal',
    lay: S => tourWet(S, 7, 60, 1500, 140, 14) },
  { what: '🍓 From the strawberry fields up to the top of the plateau', item: [0.95, 0.2, 0.25], time: 200, reward: 2200, done: 'Over the plateau of Mahabaleshwar',
    lay: S => lineTo([S.cx, S.cz], siteTop(S, 400, 2000), 6, 35) },
  { what: '🌴 Along the sands of North Goa, over the shacks and the canoes', item: [1, 0.8, 0.3], time: 200, reward: 2200, done: 'Along the beaches of Goa',
    lay: S => { const W = shoreSpots(S, 7, 100, 2500, 250); return (W.length >= 4 ? W : tourRing(S, 6, 300, 0).map(p => [p[0], p[2]])).map(([x, z]) => [x, terrainHeight(x, z) + 22, z]); } },
  { what: '💧 Down Jog Falls: from the lip of the Sharavathi into the gorge', item: [0.7, 0.9, 1], time: 180, reward: 2600, done: 'Down the face of Jog Falls',
    lay: S => { const [top, bot, z0] = jogLine(S), h0 = terrainHeight(S.cx + top, S.cz + z0) + 30, h1 = terrainHeight(S.cx + bot, S.cz + z0) + 45, o = [];
      for (let k = 0; k < 6; k++) { const t = k / 5, x = S.cx + top + 60 + (bot - 150 - top - 60) * t, z = S.cz + z0 - 110; o.push([x, Math.max(terrainHeight(x, z) + 30, h0 + (h1 - h0) * t), z]); } return o; } },
);
// ---- the tasks of the 13 more places (SITE_TASKS, in SITES order after Jog Falls) ----
SITE_TASKS.push(
  { what: '🚩 Round the walls of Chittor, past the Tower of Victory', item: [1, 0.55, 0.15], time: 200, reward: 2200, done: 'Round the walls of Chittorgarh',
    lay: S => tourRing(S, 8, 450, 60) },
  { what: '🧱 Along the great wall of Kumbhalgarh over the Aravallis', item: [0.85, 0.7, 0.5], time: 220, reward: 2400, done: 'Along the great wall of Kumbhalgarh',
    lay: S => tourRing(S, 9, 600, 50) },
  { what: '🐅 Over the jungle lakes of Ranthambore, looking for tigers', item: [1, 0.6, 0.15], time: 200, reward: 2200, done: 'Over the lakes of Ranthambore',
    lay: S => tourWet(S, 7, 200, 2500, 200, 30) },
  { what: '☸️ Round the Great Stupa, through its four gateways', item: [1, 0.85, 0.5], time: 160, reward: 1800, done: 'Round the Great Stupa of Sanchi',
    lay: S => tourRing(S, 8, 140, 25) },
  { what: '🗿 Spiral up the Statue of Unity to its gallery at 153 m', item: [0.6, 0.5, 0.35], time: 200, reward: 2600, done: 'Up the Statue of Unity',
    lay: S => { const o = []; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 * 1.5, x = S.cx + Math.cos(a) * 90, z = S.cz + Math.sin(a) * 90; o.push([x, terrainHeight(S.cx, S.cz) + 30 + k * 16, z]); } return o; } },
  { what: '🏺 Over the reservoirs and the citadel of Dholavira', item: [0.9, 0.7, 0.45], time: 180, reward: 2000, done: 'Over the Harappan city of Dholavira',
    lay: S => tourRing(S, 7, 260, 30) },
  { what: '🌊 Along the Promenade, past the old lighthouse', item: [1, 0.85, 0.3], time: 200, reward: 2200, done: 'Along the Promenade of Puducherry',
    lay: S => { const W = shoreSpots(S, 7, 100, 2500, 250); return (W.length >= 4 ? W : tourRing(S, 6, 300, 0).map(p => [p[0], p[2]])).map(([x, z]) => [x, terrainHeight(x, z) + 24, z]); } },
  { what: '🐬 Over the lagoon at Satapada, where the dolphins surface', item: [0.5, 0.75, 1], time: 200, reward: 2200, done: 'Over the dolphins of Chilika',
    lay: S => tourWet(S, 7, 100, 2500, 200, 16) },
  { what: '🕉️ Along the cliffs from the temple town to Om Beach', item: [1, 0.7, 0.3], time: 200, reward: 2200, done: 'Along the beaches of Gokarna',
    lay: S => { const W = shoreSpots(S, 7, 100, 2500, 250); return (W.length >= 4 ? W : tourRing(S, 6, 300, 0).map(p => [p[0], p[2]])).map(([x, z]) => [x, terrainHeight(x, z) + 24, z]); } },
  { what: '🛶 Over the satras and the channels of the Brahmaputra', item: [1, 0.8, 0.4], time: 200, reward: 2200, done: 'Over the satras of Majuli',
    lay: S => tourRing(S, 8, 500, 30) },
  { what: '🏝️ Over the floating phumdis of Loktak', item: [0.45, 0.8, 0.4], time: 200, reward: 2200, done: 'Over the floating islands of Loktak',
    lay: S => tourWet(S, 7, 100, 2500, 200, 14) },
  { what: '🌾 Over the rice fields of the Apatani valley', item: [0.6, 0.85, 0.3], time: 200, reward: 2200, done: 'Over the rice valley of Ziro',
    lay: S => tourRing(S, 8, 500, 40) },
  { what: '🐘 Along the Ramganga, over the grasslands of Dhikala', item: [0.5, 0.7, 0.3], time: 200, reward: 2200, done: 'Along the Ramganga in Corbett',
    lay: S => tourWet(S, 7, 100, 2500, 200, 30) },
);
// ---- the tasks of the 15 more places: rides, statue spirals and bridges ----
SITE_TASKS.push(
  { what: '🏚️ Round the ruined walls of Bhangarh, before the sun goes down', item: [0.75, 0.6, 0.45], time: 200, reward: 2200, done: 'Round the ruins of Bhangarh',
    lay: S => tourRing(S, 8, 240, 30) },
  { what: '🦇 Over the stepwell and round the white ring of Connaught Place', item: [0.7, 0.4, 0.3], time: 180, reward: 2000, done: 'Over Agrasen ki Baoli',
    lay: S => [[S.cx, terrainHeight(S.cx, S.cz) + 30, S.cz], ...tourRing(S, 6, 320, 40), [S.cx - 600, terrainHeight(S.cx - 600, S.cz + 500) + 40, S.cz + 500]] },
  { what: '🌑 Along the black sands of Dumas', item: [0.4, 0.4, 0.45], time: 200, reward: 2200, done: 'Along Dumas Beach',
    lay: S => { const W = shoreSpots(S, 7, 100, 2500, 250); return (W.length >= 4 ? W : tourRing(S, 6, 300, 0).map(p => [p[0], p[2]])).map(([x, z]) => [x, terrainHeight(x, z) + 24, z]); } },
  { what: '🎢 Ride the roller coaster: every ring over its track', item: [0.95, 0.3, 0.3], time: 150, reward: 2400, done: 'Rode the coaster at Wonderla',
    lay: S => coasterRings(S) },
  { what: '🎢 Ride the roller coaster past the castle gate', item: [0.62, 0.5, 0.78], time: 150, reward: 2400, done: 'Rode the coaster at Imagicaa',
    lay: S => coasterRings(S) },
  { what: '🎡 Ride the roller coaster, then wave to the pagoda', item: [0.98, 0.8, 0.2], time: 150, reward: 2400, done: 'Rode the coaster at EsselWorld',
    lay: S => coasterRings(S) },
  { what: '🙏 Spiral up the Statue of Equality to Ramanuja\'s face', item: [0.86, 0.68, 0.32], time: 180, reward: 2400, done: 'Up the Statue of Equality',
    lay: S => statueSpiral(S, 55, 12, 72, 9) },
  { what: '🔱 Spiral up Adiyogi to his crescent moon', item: [0.3, 0.3, 0.35], time: 160, reward: 2200, done: 'Up to the face of Adiyogi',
    lay: S => statueSpiral(S, 38, 6, 44, 8) },
  { what: '🕉️ Spiral up the Statue of Belief, 369 ft, to the Ganga in Shiva\'s hair', item: [0.66, 0.58, 0.5], time: 220, reward: 2800, done: 'Up the Statue of Belief',
    lay: S => statueSpiral(S, 75, 16, 124, 10, 2) },
  { what: '🌉 Weave along Howrah Bridge over the Hooghly', item: [0.56, 0.6, 0.6], time: 180, reward: 2400, done: 'Along Howrah Bridge',
    lay: S => bridgeRings(S) },
  { what: '🌊 Out along Atal Setu over Mumbai harbour', item: [0.8, 0.78, 0.74], time: 220, reward: 2600, done: 'Along Atal Setu',
    lay: S => bridgeRings(S) },
  { what: '🚆 Along Bogibeel across the Brahmaputra', item: [0.6, 0.63, 0.66], time: 220, reward: 2600, done: 'Along Bogibeel Bridge',
    lay: S => bridgeRings(S) },
  { what: '🧩 Over Nek Chand\'s Rock Garden and Sukhna Lake', item: [0.85, 0.45, 0.9], time: 180, reward: 2000, done: 'Over the Rock Garden',
    lay: S => tourRing(S, 8, 170, 25) },
  { what: '🔊 Round the whispering dome and its four towers', item: [0.7, 0.68, 0.64], time: 160, reward: 2000, done: 'Round Gol Gumbaz',
    lay: S => tourRing(S, 8, 95, 55) },
  { what: '🐂 From the temple of the hanging pillar to the great Nandi and Jatayu', item: [0.7, 0.64, 0.54], time: 180, reward: 2000, done: 'Over Lepakshi',
    lay: S => tourRing(S, 8, 200, 25) },
);
