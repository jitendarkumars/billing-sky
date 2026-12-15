// ---- the Jyotirlinga sites: temples in their regional styles (static props) and a task at each one that
// begins after darshan. Nagara spires in the north and west, Dravidian gopurams in the south, black and red
// basalt in the Deccan; shells on the Somnath shore, the parikrama of Omkareshwar island, the 22 wells of
// Rameshwaram, the Ellora caves and more. ----
const ST_N = 24;
const site = {
  task: -1, left: 0, timer: 0, hint: '', msgT: 0, near: -1, done: new Uint8Array(SITES.length),
  x: new Float32Array(ST_N), y: new Float32Array(ST_N), z: new Float32Array(ST_N), alive: new Uint8Array(ST_N),
};
function siteReset() { site.task = -1; site.left = 0; site.timer = 0; site.hint = ''; site.done.fill(0); site.alive.fill(0); }
const NAGESH_STATUE = [-120, 150];   // the seated Shiva at Nageshwar, offset from the temple

// ---------- builders (put: x, y, z, sx, sy, sz, rot, r, g, b, kind: 0 box, 1 gable, 2 spire, 3 flag) ----------
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
function tframe(x, z, f) { const c = Math.cos(f), s = Math.sin(f); return (dx, dz) => [x + dx * c - dz * s, z + dx * s + dz * c]; }
// Nagara: plinth, sanctum, a curving spire of shrinking courses with smaller spires clustered on it, the ribbed
// amalaka and golden kalash, and pyramid-roofed halls in front. Faces local +z.
function nagara(put, x, y, z, f, o) {
  const P = tframe(x, z, f), w = o.w, H = o.h, st = o.stone, sp = o.spire || o.stone, gold = [1, 0.8, 0.28];
  const n = o.halls || 1;
  let q = P(0, w * 0.6 * n); put(q[0], y - 3, q[1], w * 2.2, 4.4, w * (2.2 + 1.2 * n), f, ...mul(st, 0.88), 0);
  put(x, y + 1.4, z, w, w * 0.85, w, f, ...st, 0);
  const base = y + 1.4 + w * 0.85, N = 7, top = base + H * 0.78;
  mdlFor('shikhara', x, base, z, w, H * 0.94, w, f, sp, () => {
  for (let k = 0; k < N; k++) {
    const t = k / N, wk = w * (1.08 - 0.62 * Math.pow(t, 1.5)), hk = H * 0.78 / N;
    put(x, base + k * hk, z, wk, hk * 0.92, wk, f, ...mul(sp, k % 2 ? 0.93 : 1), 0);
    put(x, base + k * hk + hk * 0.9, z, wk * 1.04, hk * 0.12, wk * 1.04, f, ...mul(sp, 0.8), 0);   // the course ledge
  }
  put(x, top, z, w * 0.5, H * 0.1, w * 0.5, f, ...sp, 2);
  put(x, top + H * 0.06, z, w * 0.56, H * 0.035, w * 0.56, f, ...mul(st, 0.75), 0);               // amalaka
  put(x, top + H * 0.095, z, w * 0.14, H * 0.06, w * 0.14, f, ...gold, 2);                        // kalash
  for (const [dx, dz] of [[-0.52, 0], [0.52, 0], [0, -0.52]]) {                                     // urushringa
    q = P(dx * w, dz * w); put(q[0], base, q[1], w * 0.36, H * 0.42, w * 0.36, f, ...sp, 2);
  }
  q = P(0, 0.55 * w); put(q[0], base, q[1], w * 0.42, H * 0.5, w * 0.3, f, ...sp, 2);               // the front face spire (shukanasa)
  });
  for (let m = 0; m < n; m++) {                                                                      // mandapas
    q = P(0, w * (1.05 + m * 1.15)); const hw = w * (1.05 - m * 0.08);
    put(q[0], y + 1.4, q[1], hw, w * 0.55, hw, f, ...st, 0);
    mdlFor('mandapa', q[0], y + 1.4 + w * 0.55, q[1], hw * 1.12, w * 0.67, hw * 1.12, f, mul(sp, 0.95), () => {
      put(q[0], y + 1.4 + w * 0.55, q[1], hw * 1.12, w * 0.55, hw * 1.12, f, ...mul(sp, 0.95), 2);
      put(q[0], y + 1.4 + w * 1.1, q[1], hw * 0.16, w * 0.12, hw * 0.16, f, ...gold, 2);
    });
  }
  q = P(0, w * (1.2 + n * 1.15)); put(q[0], y + 1.4, q[1], 2.2, 2.4, 3.4, f, 0.18, 0.17, 0.16, 0);   // Nandi
  put(x + 0.6, top + H * 0.1, z, 0.2, 6, 0.2, 0, 0.5, 0.4, 0.3, 0); put(x + 1.9, top + H * 0.1 + 4.4, z, 2.6, 1.5, 0.1, 0, 1, 0.45, 0.05, 3);
}
// Dravidian gopuram: a granite base and a tapering tower of painted tiers, a barrel roof and a row of kalashas.
function gopuram(put, x, y, z, f, w, H, paint) {
  const stone = [0.66, 0.62, 0.56];
  mdlFor('gopuram', x, y - 1, z, w, H * 0.98, w, f, paint, () => {
  put(x, y - 1, z, w, H * 0.24, w * 0.5, f, ...stone, 0);
  const T = 7, th = H * 0.62 / T;
  for (let t = 0; t < T; t++) {
    const k = 1 - t * 0.075;
    put(x, y - 1 + H * 0.24 + t * th, z, w * k * 0.92, th, w * 0.5 * k * 0.92, f, ...mul(paint, t % 2 ? 0.92 : 1), 0);
  }
  const ty = y - 1 + H * 0.24 + T * th, tw = w * (1 - T * 0.075) * 0.92;
  put(x, ty, z, tw, H * 0.12, w * 0.22, f, ...mul(paint, 0.9), 1);
  const P = tframe(x, z, f);
  for (let i = -2; i <= 2; i++) { const q = P(i * tw * 0.18, 0); put(q[0], ty + H * 0.11, q[1], 0.9, 2.2, 0.9, f, 1, 0.8, 0.28, 2); }
  });
}
// a walled Dravidian court: high walls, gopurams on the axis, a vimana over the sanctum; pillared corridors if asked
function dravidian(put, x, y, z, f, o) {
  const P = tframe(x, z, f), L = o.L, W = o.W, wall = o.wall || 7, st = [0.70, 0.64, 0.56], paint = o.paint;
  for (const s of [-1, 1]) {
    let q = P(s * W / 2, 0); put(q[0], y - 1, q[1], 3, wall, L, f, ...st, 0);
    q = P(0, s * L / 2); put(q[0], y - 1, q[1], W, wall, 3, f, ...st, 0);
  }
  let q = P(0, L / 2); gopuram(put, q[0], y, q[1], f, o.g1w, o.g1h, paint);
  q = P(0, -L / 2); gopuram(put, q[0], y, q[1], f, o.g1w * 0.8, o.g1h * 0.75, paint);
  if (o.side) for (const s of [-1, 1]) { q = P(s * W / 2, 0); gopuram(put, q[0], y, q[1], f + Math.PI / 2, o.g1w * 0.7, o.g1h * 0.6, paint); }
  // the vimana: a stepped pyramid with a domed crown
  q = P(0, -L * 0.1);
  put(q[0], y - 1, q[1], 16, 9, 16, f, ...st, 0);
  for (let t = 0; t < 4; t++) put(q[0], y + 8 + t * 3.2, q[1], 15 - t * 2.8, 3.2, 15 - t * 2.8, f, ...(o.goldVimana && t > 1 ? [1, 0.78, 0.25] : mul(st, 1 - t * 0.04)), 0);
  put(q[0], y + 20.8, q[1], 6, 4, 6, f, ...(o.goldVimana ? [1, 0.8, 0.28] : st), 2);
  q = P(0, L * 0.12); put(q[0], y - 1, q[1], 20, 7, 24, f, ...st, 0);                   // mandapa
  q = P(0, L * 0.3); put(q[0], y - 1, q[1], 1.2, 14, 1.2, f, 1, 0.8, 0.3, 0);           // the gilded flag mast (dhwajastambha)
  if (o.corridors) {                                                                        // long pillared corridors inside the walls
    for (const s of [-1, 1]) for (let r = 0; r < 2; r++) {
      const off = W / 2 - 8 - r * 7;
      for (let k = -L / 2 + 12; k < L / 2 - 12; k += 6) { q = P(s * off, k); put(q[0], y - 0.5, q[1], 1.2, 6.5, 1.2, f, ...mul(st, 1.08), 0); }
      q = P(s * (W / 2 - 11.5), 0); put(q[0], y + 6, q[1], 10, 1, L - 24, f, ...mul(st, 0.9), 0);
    }
    for (const s of [-1, 1]) for (let r = 0; r < 2; r++) {
      const off = L / 2 - 8 - r * 7;
      for (let k = -W / 2 + 14; k < W / 2 - 14; k += 6) { q = P(k, s * off); put(q[0], y - 0.5, q[1], 1.2, 6.5, 1.2, f, ...mul(st, 1.08), 0); }
      q = P(0, s * (L / 2 - 11.5)); put(q[0], y + 6, q[1], W - 24, 1, 10, f, ...mul(st, 0.9), 0);
    }
  }
}
function steps(put, x0, z0, x1, z1, wl, n, c) {   // ghat steps from (x0, z0) down toward the water at (x1, z1)
  const len = Math.hypot(x1 - x0, z1 - z0), f = Math.atan2(x1 - x0, z1 - z0);
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    put(x, wl - 2, z, 60, 2 + (n - k) * 0.8, len / n + 0.5, -f, ...mul(c, k % 2 ? 0.94 : 1), 0);
  }
}

// the home ground: a house with a courtyard and a tulsi planter, a launch ramp on the hill, a windsock and a flag
function homeModel(put, S) {
  const x = S.cx, z = S.cz, y = terrainHeight(x, z);
  put(x, y - 0.5, z, 12, 5.5, 9, 0, 0.92, 0.84, 0.70, 0);                // house
  put(x, y + 5, z, 13, 3.2, 10, 0, 0.72, 0.25, 0.16, 1);                 // tiled roof
  put(x + 7.5, y - 0.5, z - 2, 3, 2.6, 5, 0, 0.88, 0.80, 0.66, 0);       // verandah
  put(x, y - 0.9, z - 9, 20, 1.2, 0.5, 0, 0.82, 0.74, 0.62, 0); put(x - 10, y - 0.9, z - 4.5, 0.5, 1.2, 9, 0, 0.82, 0.74, 0.62, 0); put(x + 10, y - 0.9, z - 4.5, 0.5, 1.2, 9, 0, 0.82, 0.74, 0.62, 0);   // courtyard wall
  put(x - 3, y - 0.3, z - 6, 1.2, 1.1, 1.2, 0, 0.75, 0.45, 0.3, 0); put(x - 3, y + 0.8, z - 6, 0.9, 0.9, 0.9, 0, 0.2, 0.5, 0.18, 0);   // tulsi planter
  // the launch: highest ground within 900 m, with a ramp and a windsock beside it
  let lx = x, lz = z, ly = y;
  for (let a = 0; a < 24; a++) for (let d = 150; d <= 900; d += 150) { const xx = x + Math.cos(a * 0.2618) * d, zz = z + Math.sin(a * 0.2618) * d, h = terrainHeight(xx, zz); if (h > ly) { ly = h; lx = xx; lz = zz; } }
  S.launch = [lx, lz];
  put(lx, ly - 1, lz, 8, 1.2, 14, 0, 0.55, 0.42, 0.28, 0);
  put(lx + 6, ly, lz, 0.25, 7, 0.25, 0, 0.8, 0.8, 0.82, 0); put(lx + 6, ly + 6.4, lz + 1.2, 0.5, 0.5, 2.4, 0, 1, 0.45, 0.1, 0);   // windsock
  put(x + 8, y, z + 6, 0.2, 9, 0.2, 0, 0.8, 0.8, 0.8, 0);                                                                        // flag: saffron, white, green
  put(x + 8, y + 8.4, z + 7.1, 0.05, 0.5, 2, 0, 1, 0.55, 0.15, 0); put(x + 8, y + 7.9, z + 7.1, 0.05, 0.5, 2, 0, 0.97, 0.97, 0.95, 0); put(x + 8, y + 7.4, z + 7.1, 0.05, 0.5, 2, 0, 0.1, 0.5, 0.2, 0);
}
// the mohalla: lanes of painted houses, the temple, market stalls, the cricket ground, a water tank and a banyan
const HOME_HOUSES = [];
{ const rnd = makeRng(9.1); for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, d = 120 + rnd() * 700; HOME_HOUSES.push([Math.cos(a) * d, Math.sin(a) * d, 7 + rnd() * 6, 6 + rnd() * 5, 4 + Math.floor(rnd() * 3) * 3.2, Math.floor(rnd() * 6), rnd() * 0.6]); } }
const HOUSE_COL = [[0.95, 0.75, 0.55], [0.6, 0.8, 0.9], [0.95, 0.9, 0.6], [0.85, 0.6, 0.7], [0.7, 0.88, 0.7], [0.96, 0.94, 0.9]];
function homeTown(put, S) {
  const near = (dx, dz) => HOME_SPOTS.some(h => Math.hypot(h[1] - dx, h[2] - dz) < 70) || Math.hypot(dx, dz) < 60;
  for (const h of HOME_HOUSES) {
    if (near(h[0], h[1])) continue;
    const x = S.cx + h[0], z = S.cz + h[1], y = terrainHeight(x, z), c = HOUSE_COL[h[5]];
    put(x, y - 1, z, h[2], h[4] + 1, h[3], h[6], ...c, 0);
    put(x, y + h[4], z, h[2] + 0.4, 0.5, h[3] + 0.4, h[6], ...mul(c, 0.8), 0);                     // parapet roof
    put(x + 1, y + h[4] + 0.5, z, 1.4, 1.6, 1.4, h[6], 0.3, 0.35, 0.4, 0);                         // water tank on the roof
  }
  const at = n => { const h = HOME_SPOTS.find(q => q[0] === n); const x = S.cx + h[1], z = S.cz + h[2]; return [x, terrainHeight(x, z), z]; };
  let [x, y, z] = at('Mohalla Mandir');
  nagara(put, x, y, z, 0, { w: 7, h: 18, stone: [0.97, 0.92, 0.85], spire: [1, 0.6, 0.25] });
  [x, y, z] = at('Sabzi Mandi');
  for (let i = 0; i < 8; i++) { const sx = x + (i % 4) * 9 - 13, sz = z + (i < 4 ? -8 : 8), cl = [[0.9, 0.2, 0.15], [0.3, 0.7, 0.2], [1, 0.6, 0.1], [0.2, 0.5, 0.9]][i % 4];
    put(sx, y - 0.5, sz, 6, 1.4, 3, 0, 0.55, 0.4, 0.25, 0); put(sx, y + 0.9, sz, 5, 0.5, 2.4, 0, ...cl, 0); put(sx, y + 3, sz, 7, 0.2, 4, 0, ...mul(cl, 0.7), 1); }
  [x, y, z] = at('Cricket Maidan');
  put(x, y - 1.2, z, 90, 1.25, 90, 0, 0.62, 0.55, 0.38, 0); put(x, y - 0.1, z, 3, 0.2, 20, 0, 0.8, 0.72, 0.5, 0);
  for (const s of [-10, 10]) put(x, y, z + s, 0.8, 0.8, 0.1, 0, 0.95, 0.9, 0.8, 0);                 // stumps
  [x, y, z] = at('Chai Tapri');
  put(x, y - 0.5, z, 4, 2.5, 3, 0, 0.35, 0.55, 0.7, 0); put(x, y + 2.2, z, 5, 0.3, 4, 0, 0.9, 0.3, 0.2, 1); put(x + 3.5, y - 0.5, z, 3, 0.5, 1, 0, 0.5, 0.35, 0.2, 0);
  [x, y, z] = at('Old Banyan');
  put(x, y - 1, z, 3, 9, 3, 0, 0.4, 0.3, 0.2, 0);
  for (let i = 0; i < 8; i++) { const a = i * 0.785; put(x + Math.cos(a) * 9, y - 1, z + Math.sin(a) * 9, 0.6, 8, 0.6, 0, 0.45, 0.35, 0.25, 0); }
  put(x, y + 7, z, 26, 6, 26, 0, 0.2, 0.42, 0.16, 2);
  x = S.cx - 200; z = S.cz - 520; y = terrainHeight(x, z);                                           // the overhead water tank
  for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) put(x + a, y - 1, z + b, 0.6, 20, 0.6, 0, 0.75, 0.75, 0.72, 0);
  put(x, y + 18, z, 11, 6, 11, 0, 0.82, 0.82, 0.78, 0);
}
// your city's landmarks around the home ground
function homeCityModels(put) {
  const MARB = [0.96, 0.95, 0.92], ST = [0.62, 0.56, 0.46];
  for (const p of PLACES) {
    if (!p.city) continue;
    const x = p.x, z = p.z, y = terrainHeight(x, z);
    if (p.city === 'charminar') monumentModel(put, { cx: x, cz: z, m: 5 });
    else if (p.city === 'fort') {   // terraced walls up the granite hill and the Bala Hisar on top
      for (let t = 0; t < 3; t++) { const R = 90 - t * 28, yy = terrainHeight(x, z) + t * 9;
        for (let a = 0; a < 20; a++) { const f = a / 20 * 6.283, wx = x + Math.cos(f) * R, wz = z + Math.sin(f) * R; put(wx, Math.min(yy, terrainHeight(wx, wz)) - 2, wz, 4, 10 + t * 3, R * 0.33, -f, ...mul(ST, 1 - t * 0.05), 0);
          if (a % 4 === 0) put(wx, Math.min(yy, terrainHeight(wx, wz)) - 2, wz, 7, 14 + t * 3, 7, 0, ...mul(ST, 0.92), 0); } }
      put(x, y + 24, z, 16, 12, 12, 0, ...ST, 0); put(x, y + 36, z, 17, 1.2, 13, 0, ...mul(ST, 0.85), 0); put(x - 5, y + 37, z, 3, 3, 3, 0, ...mul(ST, 0.9), 2);
    } else if (p.city === 'birla') {
      put(x, y - 3, z + 8, 40, 6, 50, 0, ...mul(MARB, 0.95), 0);
      nagara(put, x, y + 3, z, 0, { w: 11, h: 32, stone: MARB, halls: 2 });
    } else if (p.city === 'buddha') {   // the statue on its rock, with a stepped base
      put(x, y - 2, z, 22, 5, 22, 0, 0.45, 0.42, 0.4, 0); put(x, y + 3, z, 9, 3, 9, 0, ...MARB, 0);
      put(x, y + 6, z, 5.2, 11, 3.6, 0, ...MARB, 0); put(x, y + 17, z, 3.2, 3, 3, 0, ...MARB, 0); put(x, y + 20, z, 1.6, 1.6, 1.6, 0, ...MARB, 2);
      for (const s of [-1, 1]) put(x + s * 3.2, y + 9, z, 1.4, 8, 1.4, 0, ...MARB, 0);
    } else if (p.city === 'cyber') {   // the curving glass tower and its neighbours in HITEC City
      for (let k = 0; k < 7; k++) { const f = k * 0.22 - 0.66; put(x + Math.sin(f) * 30, y - 1, z + Math.cos(f) * 30 - 30, 14, 52, 9, -f, 0.42, 0.62, 0.78, 0); }
      put(x, y + 51, z - 2, 40, 2, 16, 0, 0.75, 0.78, 0.8, 0);
      const rnd = makeRng(3.3); for (let k = 0; k < 9; k++) { const bx = x + 60 + rnd() * 160, bz = z - 120 + rnd() * 240; put(bx, terrainHeight(bx, bz) - 1, bz, 18 + rnd() * 14, 30 + rnd() * 60, 18 + rnd() * 14, rnd(), 0.5 + rnd() * 0.2, 0.62 + rnd() * 0.15, 0.72, 0); }
    }
  }
}
function siteLandmarks(put) {
  const E = -Math.PI / 2;   // facing east
  const Y = (x, z) => terrainHeight(x, z);
  SITES.forEach(S => {
    if (S.home) { homeModel(put, S); homeTown(put, S); homeCityModels(put); return; }
    if (S.m !== undefined) { monumentModel(put, S); return; }
    if (S.isro) { isroModel(put, S); return; }
    const x = S.cx, z = S.cz, y = Y(x, z), P = S.p;
    switch (S.i) {
      case 0: { // Somnath: the Chalukya-style shikhara in cream sandstone, on the sea wall
        nagara(put, x, y, z, E, { w: 15, h: 50, stone: [0.92, 0.82, 0.62], halls: 2 });
        const sx = x + P[2][1] - 10;
        put(sx, y - 2, z, 6, 3.4, 260, 0, 0.85, 0.78, 0.64, 0);                                      // sea wall promenade
        put(sx + 2, y + 1.4, z - 30, 1.4, 9, 1.4, 0, 0.9, 0.86, 0.78, 0); put(sx + 2, y + 10.4, z - 30, 1, 2.4, 1, 0, 0.3, 0.3, 0.32, 2);   // the Baan Stambh, arrow to the south pole
        put(x - 120, y - 1, z, 12, 16, 30, E, 0.9, 0.8, 0.6, 0); put(x - 120, y + 15, z, 13, 5, 31, E, 0.85, 0.72, 0.5, 1);   // Digvijay gate
        break;
      }
      case 1: // Mallikarjuna: a high-walled Dravidian court with four gopurams and a gilded vimana
        dravidian(put, x, y, z, E, { L: 170, W: 120, wall: 9, g1w: 24, g1h: 42, paint: [0.93, 0.90, 0.82], side: true, goldVimana: true });
        break;
      case 2: { // Mahakaleshwar: a tall spire over a three-storey shrine, and Ram Ghat on the Shipra
        put(x, y - 1, z, 34, 8, 34, E, 0.80, 0.62, 0.46, 0); put(x, y + 7, z, 26, 6, 26, E, 0.86, 0.68, 0.50, 0);
        nagara(put, x, y + 13, z, E, { w: 14, h: 34, stone: [0.88, 0.70, 0.50], spire: [0.92, 0.66, 0.40], halls: 1 });
        const rx = x + siteRiverX(S, 0) - P[2][0];
        for (let k = 0; k < 4; k++) steps(put, rx - 40, z - 90 + k * 60, rx + 2, z - 90 + k * 60, S.wl, 6, [0.82, 0.70, 0.56]);
        break;
      }
      case 3: { // Omkareshwar: a white shrine on the island top, ghats at the water and a hanging bridge
        nagara(put, x, y, z, E, { w: 10, h: 26, stone: [0.96, 0.95, 0.91], halls: 1 });
        const R = P[2][2], wl = S.wl;
        for (let a = 0; a < 6.28; a += 0.5) put(x + Math.cos(a) * (R - 8), wl - 2, z + Math.sin(a) * (R - 8), 30, 3.5, 14, -a, 0.82, 0.74, 0.62, 0);
        put(x + R + P[2][0] / 2, wl + 14, z - 120, P[2][0] + 40, 1, 3, 0, 0.75, 0.72, 0.68, 0);     // the hanging bridge across the Narmada
        for (const s of [-1, 1]) put(x + R + P[2][0] / 2 + s * (P[2][0] / 2 + 15), wl - 2, z - 120, 4, 30, 5, 0, 0.9, 0.88, 0.84, 0);
        break;
      }
      case 4: { // Bhimashankar: Hemadpanti stone in the forest, and the great bronze bell
        nagara(put, x, y, z, E, { w: 10, h: 22, stone: [0.38, 0.35, 0.32], halls: 1 });
        const bx = x + 26, bz = z + 18;
        for (const s of [-1, 1]) put(bx, y, bz + s * 3, 0.8, 6, 0.8, 0, 0.3, 0.25, 0.2, 0);
        put(bx, y + 6, bz, 1, 0.8, 7.6, 0, 0.3, 0.25, 0.2, 0); put(bx, y + 2.6, bz, 3.2, 3.4, 3.2, 0, 0.55, 0.42, 0.22, 2);
        break;
      }
      case 5: { // Trimbakeshwar: black basalt with three halls in a walled court, and the Kushavarta tank
        nagara(put, x, y, z, E, { w: 13, h: 30, stone: [0.26, 0.25, 0.24], halls: 2 });
        for (const s of [-1, 1]) { put(x + 15, y - 1, z + s * 45, 110, 6, 2.5, 0, 0.3, 0.28, 0.27, 0); put(x + 15 + s * 55, y - 1, z, 2.5, 6, 90, 0, 0.3, 0.28, 0.27, 0); }
        const kx = x + 130, kz = z - 60;
        for (let k = 0; k < 4; k++) put(kx, y - 1 - k, kz, 36 - k * 6, 1.2, 36 - k * 6, 0, 0.42, 0.40, 0.38, 0);
        put(kx, y - 4.4, kz, 16, 0.6, 16, 0, 0.1, 0.3, 0.32, 0);
        break;
      }
      case 6: { // Baidyanath: a tall white spire crowned with five tridents, ringed by small shrines
        nagara(put, x, y, z, E, { w: 11, h: 28, stone: [0.95, 0.93, 0.88], spire: [0.95, 0.92, 0.86], halls: 1 });
        const top = y + 1.4 + 11 * 0.85 + 28 * 0.9;
        for (let i = -2; i <= 2; i++) put(x, top, z + i * 0.8, 0.15, 4 - Math.abs(i) * 0.6, 0.15, 0, 1, 0.8, 0.3, 0);
        for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, xx = x + Math.cos(a) * 52, zz = z + Math.sin(a) * 52; nagara(put, xx, Y(xx, zz), zz, a + Math.PI / 2, { w: 4, h: 9, stone: [0.94, 0.9, 0.84], spire: i % 3 ? [0.94, 0.9, 0.84] : [0.85, 0.35, 0.2], halls: 0 }); }
        break;
      }
      case 7: { // Nageshwar: a pale temple and a great seated Shiva in blue, trishul beside
        nagara(put, x, y, z, E, { w: 12, h: 20, stone: [0.95, 0.88, 0.84], spire: [0.92, 0.78, 0.74], halls: 1 });
        const sx = x + NAGESH_STATUE[0], sz = z + NAGESH_STATUE[1], sy = Y(sx, sz), b = [0.36, 0.48, 0.66];
        put(sx, sy - 1, sz, 22, 5, 18, E, 0.85, 0.82, 0.76, 0);
        put(sx, sy + 4, sz, 18, 5, 10, E, ...b, 0);                       // crossed legs
        put(sx - 1, sy + 9, sz, 6, 10, 8.5, E, ...b, 0);                  // body
        put(sx - 1, sy + 17, sz, 6, 2.4, 13, E, ...b, 0);                 // shoulders
        for (const s of [-1, 1]) put(sx + 1, sy + 9, sz + s * 5.6, 3, 8.5, 2, E, ...b, 0);   // arms resting on the knees
        put(sx - 1, sy + 19.4, sz, 4.4, 1.2, 3, E, ...b, 0);              // neck
        put(sx - 1, sy + 20.6, sz, 5, 5.2, 4.8, E, ...b, 0);               // head
        put(sx - 1.6, sy + 25.6, sz, 3.4, 3.6, 3.4, E, 0.25, 0.2, 0.18, 2); // jata
        put(sx + 2, sy + 21.6, sz - 1.2, 0.4, 0.9, 0.6, E, 1, 1, 1, 0); put(sx + 2, sy + 21.6, sz + 1.2, 0.4, 0.9, 0.6, E, 1, 1, 1, 0);
        put(sx, sy + 4, sz - 12, 0.5, 30, 0.5, 0, 0.75, 0.72, 0.7, 0);     // trishul
        for (const d of [-1.6, 0, 1.6]) put(sx, sy + 33, sz - 12 + d, 0.4, d ? 3 : 4, 0.4, 0, 0.75, 0.72, 0.7, 2);
        break;
      }
      case 8: // Rameshwaram: the vast court with towering gopurams and the long pillared corridors
        dravidian(put, x, y, z, E, { L: 260, W: 200, wall: 10, g1w: 36, g1h: 54, paint: [0.84, 0.80, 0.72], side: true, corridors: true });
        break;
      case 9: { // Grishneshwar: red basalt, five-tier spire; the Ellora caves cut into the cliff to the west
        nagara(put, x, y, z, E, { w: 12, h: 26, stone: [0.62, 0.36, 0.28], spire: [0.66, 0.40, 0.30], halls: 1 });
        const cx = x + P[5][0] - 6;
        for (let k = 0; k < 5; k++) {
          const zz = z - 500 + k * 250, yy = Y(cx + 20, zz);
          put(cx, yy - 1, zz, 4, 14, 26, 0, 0.12, 0.10, 0.09, 0);                                     // the dark cave front
          for (let c = -2; c <= 2; c++) put(cx + 2.5, yy - 1, zz + c * 5.5, 1.6, 12, 1.6, 0, 0.55, 0.42, 0.34, 0);   // its rock-cut pillars
        }
        const kx = cx + 60, kz = z + 520, ky = Y(kx, kz);                                                // Kailasa, carved from one rock
        nagara(put, kx, ky, kz, E, { w: 12, h: 26, stone: [0.52, 0.42, 0.36], halls: 1 });
        break;
      }
    }
  });
}

// ---------- tasks: begin after darshan; collect the items before the time runs out ----------
const ground = (x, z, up) => drawnHeight(x, z) + (up || 1.4);
const SITE_TASKS = [
  { what: '🐚 Gather sea shells on the Somnath shore before the tide', item: [1, 0.92, 0.85], time: 100, reward: 1500, done: 'The sea gave you seven shells',
    lay: S => { const o = []; for (let k = 0; k < 7; k++) { const lz = -330 + k * 110, x = S.cx + S.p[2][1] + Math.sin(lz * 0.0004) * 200 - 30; o.push([x, ground(x, S.cz + lz), S.cz + lz]); } return o; } },
  { what: '🔔 Ring the bells on the forest path down to Pathala Ganga', item: [1, 0.8, 0.3], time: 150, reward: 1800, done: 'The path to the Krishna rings with bells',
    lay: S => { const o = []; const rx = S.cx + siteRiverX(S, 0) - S.p[2][0] - 20; for (let k = 0; k < 6; k++) { const x = S.cx + 90 + (rx - S.cx - 90) * k / 5, z = S.cz + Math.sin(k) * 40; o.push([x, ground(x, z), z]); } return o; } },
  { what: '🪔 Light the diyas on Ram Ghat by the Shipra', item: [1, 0.6, 0.2], time: 100, reward: 1600, done: 'Ram Ghat glows on the Shipra',
    lay: S => { const o = []; for (let k = 0; k < 7; k++) { const z = S.cz - 90 + k * 30, x = S.cx + siteRiverX(S, z - S.cz) - S.p[2][0] - 8; o.push([x, ground(x, z), z]); } return o; } },
  { what: '🛕 Walk the parikrama of Om island: eight shrines around it', item: [1, 0.55, 0.2], time: 180, reward: 2000, done: 'Parikrama complete · Om Namah Shivaya',
    lay: S => { const o = []; const R = S.p[2][2] - 60; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, x = S.cx + Math.cos(a) * R, z = S.cz + Math.sin(a) * R; o.push([x, ground(x, z), z]); } return o; } },
  { what: '🐿 Spot the giant squirrels in the Bhimashankar forest', item: [0.85, 0.35, 0.15], time: 140, reward: 1600, done: 'Six shekru spotted in the canopy',
    lay: S => { const o = [], rnd = makeRng(4.4); for (let k = 0; k < 6; k++) { const a = rnd() * 6.283, d = 80 + rnd() * 260, x = S.cx + Math.cos(a) * d, z = S.cz + Math.sin(a) * d; o.push([x, ground(x, z, 7 + rnd() * 5), z]); } return o; } },
  { what: '⛰ Climb Brahmagiri to the source of the Godavari', item: [0.4, 0.8, 1], time: 300, reward: 2500, done: 'At the source of the Godavari',
    lay: S => { let bx = S.cx, bz = S.cz, bh = -1; for (let i = -16; i <= 16; i++) for (let j = -16; j <= 16; j++) { const x = S.cx + i * 100, z = S.cz + j * 100, h = terrainHeight(x, z); if (h > bh && Math.hypot(i, j) > 4) { bh = h; bx = x; bz = z; } }
      const o = []; for (let k = 1; k <= 5; k++) { const x = S.cx + (bx - S.cx) * k / 5, z = S.cz + (bz - S.cz) * k / 5; o.push([x, ground(x, z), z]); } return o; } },
  { what: '🏺 Kanwar: carry Ganga water from the river to Baba Baidyanath', item: [0.5, 0.8, 1], time: 120, reward: 1800, done: 'Water offered to Baba Baidyanath',
    lay: S => { const o = []; const rx = S.cx + siteRiverX(S, 0) + S.p[2][0] + 10; for (let k = 0; k < 6; k++) { const x = rx + (S.cx - 40 - rx) * k / 5, z = S.cz + Math.sin(k * 1.3) * 25; o.push([x, ground(x, z), z]); } return o; } },
  { what: '🔱 Fly a circle of lamps around the great Shiva (take off with L)', item: [1, 0.75, 0.3], time: 150, reward: 2200, done: 'Lamps lit around Nageshwar Mahadev',
    lay: S => { const o = [], sx = S.cx + NAGESH_STATUE[0], sz = S.cz + NAGESH_STATUE[1]; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, x = sx + Math.cos(a) * 34, z = sz + Math.sin(a) * 34; o.push([x, ground(sx, sz, 24 + k * 2), z]); } return o; } },
  { what: '💧 Bathe at the 22 holy wells inside the temple', item: [0.45, 0.75, 1], time: 200, reward: 2500, done: 'All 22 teerthams · purified',
    lay: S => { const o = []; for (let k = 0; k < 22; k++) { const x = S.cx - 85 + (k % 11) * 17, z = S.cz + (k < 11 ? -62 : 62); o.push([x, ground(x, z, 0.9), z]); } return o; } },
  { what: '🗿 Visit the Ellora caves along the cliff, and Kailasa', item: [1, 0.85, 0.5], time: 240, reward: 2200, done: 'Ellora explored · Kailasa, carved from one rock',
    lay: S => { const o = []; for (let k = 0; k < 5; k++) { const x = S.cx + S.p[5][0] + 20, z = S.cz - 500 + k * 250; o.push([x, ground(x, z), z]); } o.push([S.cx + S.p[5][0] + 54, ground(S.cx + S.p[5][0] + 54, S.cz + 520 + 25), S.cz + 545]); return o; } },
];
// the home missions: E at your house starts the next one; they take turns and can be flown again and again
const HOME_TASKS = [
  { what: '🪁 Kite festival: fly through the 8 kites over the mohalla (take off from the ramp with L)', item: [1, 0.3, 0.5], time: 240, reward: 2000, done: 'Every kite caught · Sankranti over the mohalla',
    lay: S => { const o = []; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, d = 380 + (k % 2) * 160, x = S.cx + Math.cos(a) * d, z = S.cz + Math.sin(a) * d; o.push([x, ground(x, z, 45 + (k % 3) * 15), z]); } return o; } },
  { what: '🍱 Deliver tiffins to 6 neighbours (walk, or ride a bike)', item: [0.9, 0.85, 0.3], time: 220, reward: 1600, done: 'Six tiffins delivered · the mohalla is fed',
    lay: S => { const o = []; for (let k = 0, n = 0; k < HOME_HOUSES.length && n < 6; k += 7, n++) { const h = HOME_HOUSES[k], x = S.cx + h[0] + h[2] / 2 + 2.5, z = S.cz + h[1]; o.push([x, ground(x, z), z]); } return o; } },
  { what: '🪔 Diwali: light 10 diyas from your house to the mandir and the banyan', item: [1, 0.6, 0.15], time: 180, reward: 1800, done: 'The lanes glow · Shubh Deepavali',
    lay: S => { const o = [], m = HOME_SPOTS[0], b = HOME_SPOTS[4]; for (let k = 1; k <= 10; k++) { const t = k / 10, x = S.cx + (k <= 5 ? m[1] * t * 2 : m[1] + (b[1] - m[1]) * (t - 0.5) * 2) - 12, z = S.cz + (k <= 5 ? m[2] * t * 2 : m[2] + (b[2] - m[2]) * (t - 0.5) * 2); o.push([x, ground(x, z, 0.9), z]); } return o; } },
];
let homeTask = 0, homeCount = 0;
const homeDone = () => Math.max(homeCount, typeof logbook !== 'undefined' ? logbook.homeTasks || 0 : 0);
const siteT = i => SITES[i].home ? HOME_TASKS[homeTask % HOME_TASKS.length] : SITE_TASKS[i];
function siteBeginTask(i, r) {
  const S = SITES[i];
  if (S.home) { homeTask = homeDone() % HOME_TASKS.length; site.done[i] = 0; }
  const T = siteT(i);
  if (S.j === 3 && env.hour >= 4 && env.hour < 6) { award(r, 2000, 'Bhasma aarti darshan at dawn'); r.coins += 20; }
  if (site.done[i]) return;
  const L = T.lay(S); site.alive.fill(0);
  for (let k = 0; k < L.length && k < ST_N; k++) {
    let [x, y, z] = L[k];
    if (y - S.wl < 4 && siteWater(x, z)) { bhDry(x, z, SFREE); x = SFREE[0]; z = SFREE[1]; y = drawnHeight(x, z) + 1.4; }   // the real shore can differ from the layout: step onto land
    if (y - drawnHeight(x, z) < 4) { solidFree(x, z, SFREE); x = SFREE[0]; z = SFREE[1]; y = drawnHeight(x, z) + 1.4; }   // never inside a building
    site.x[k] = x; site.y[k] = y; site.z[k] = z; site.alive[k] = 1;
  }
  site.task = i; site.left = Math.min(L.length, ST_N); site.timer = T.time; site.msgT = 12;
}

const SFREE = [0, 0];
function siteStep(g, r, dt) {
  site.hint = '';
  site.wetT = Math.max(0, (site.wetT || 0) - dt);
  if (g.wetStop) { g.wetStop = 0; if (site.wetT <= 0) { site.wetT = 4; award(r, 0, '🌊 Too deep to drive · find a bridge, or take a boat'); } }
  { const pn = typeof binoPinStep === 'function' ? binoPinStep(g) : ''; if (pn) { award(r, 50, '📍 You made it to ' + pn); r.ev |= EV.GATE; } }   // a place pinned through the binoculars
  if (g.px > -80000) { if (site.task >= 0) { site.task = -1; site.alive.fill(0); } return; }
  const i = siteIdx(g.px, g.pz), S = SITES[i];
  // too deep to wade: a boatman takes you to the nearest dry ground
  if (!yj.on && (g.state === 'walking' || g.state === 'landed') && siteWater(g.px, g.pz) && g.py - drawnHeight(g.px, g.pz) < 1.9 && !(g.air > 0)) {   // not from a bridge, a causeway or a roof
    let bx = g.px, bz = g.pz, bd = 1e9;
    for (let a = 0; a < 16; a++) for (let d = 10; d < 600; d += 10) {
      const x = g.px + Math.cos(a * 0.3927) * d, z = g.pz + Math.sin(a * 0.3927) * d;
      if (!siteWater(x, z)) { if (d < bd) { bd = d; bx = x; bz = z; } break; }
    }
    g.px = bx; g.pz = bz; g.py = drawnHeight(bx, bz) + 1.2; award(r, 0, 'A boatman rows you ashore'); r.ev |= EV.GATE;
  }
  if (site.task >= 0 && site.task !== i) { site.task = -1; site.alive.fill(0); }
  if (g.state === 'vehicle' && g.veh === VEH.ROCKET && g.rk) return;   // on the way to space: no walking hints
  if (site.task < 0) {
    if (S.home) { const d = Math.hypot(S.cx - g.px, S.cz - g.pz), nt = HOME_TASKS[homeDone() % HOME_TASKS.length];
      site.hint = '🏠 ' + WORLDS[HOME_W].name.replace('Home · ', '') + ' · next mission: ' + nt.what.split(':')[0] + ' — walk to your house' + (d > 60 ? ' (' + (d > 999 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m') + ')' : '') + ', E to start · M for the mohalla map'; return; }
    return;   // the map, the compass and the saffron beam show the way to the place, and the E key chip what to do there
  }
  const T = siteT(site.task), fly = g.state === 'flying', R = fly ? 9 : 4.5;
  for (let k = 0; k < ST_N; k++) {
    if (!site.alive[k]) continue;
    const dx = site.x[k] - g.px, dy = site.y[k] - g.py, dz = site.z[k] - g.pz;
    if (dx * dx + dy * dy * 0.5 + dz * dz < R * R) {
      site.alive[k] = 0; site.left--;
      award(r, 150, site.left > 0 ? site.left + ' to go' : 'Done!'); r.coins += 2; r.ev |= EV.SHRINE;
      spray(r, 12, site.x[k], site.y[k], site.z[k], 4, 3, T.item[0], T.item[1], T.item[2], 0.35, 3);
    }
  }
  site.timer -= dt;
  if (site.left <= 0) {
    award(r, T.reward, T.done); r.ev |= EV.PLACE; r.coins += 25; flashFx(r, 0.6, 1, 0.8, 0.4);
    site.done[i] = 1; r.siteDone = i + 1; site.task = -1;
    if (S.home) { homeCount++; if (typeof logbook !== 'undefined') { logbook.homeTasks = homeDone(); saveLog(logbook); } r.footA[PLACES.findIndex(p => p.main && p.si === i)] = 0; }
  } else if (site.timer <= 0) {
    award(r, 0, 'Out of time · go back to the place and press E to try again'); r.ev |= EV.MISS; site.task = -1; site.alive.fill(0);
    r.footA[PLACES.findIndex(p => p.main && p.si === i)] = 0;
  } else {
    // what to do, said once; after that the map keeps count (taskMarks) and shows the way
    let nd = 1e9; site.near = -1; for (let k = 0; k < ST_N; k++) if (site.alive[k]) { const d = Math.hypot(site.x[k] - g.px, site.z[k] - g.pz); if (d < nd) { nd = d; site.near = k; } }
    site.msgT -= dt; site.nd = nd;
    const up = site.near >= 0 && taskAir(site.near) && !fly && !(g.state === 'vehicle' && g.veh >= VEH.HELI);
    if (site.msgT > 0) site.hint = T.what + (up && !/take off/.test(T.what) ? ' · the rings are up in the air: take off with L' : ' · follow the dots on the map');
  }
}

// a spot of a task that is up in the air, or out over the water: a ring to fly through
function taskAir(n) { return site.y[n] - drawnHeight(site.x[n], site.z[n]) > 6 || siteWater(site.x[n], site.z[n]); }
// what stands at each spot on the ground: the thing the task talks about, or else a flag
const TASK_PROP = { '🐚': ['shellp', 1.6], '🔔': ['bellp', 1], '🪔': ['deepa', 1], '🛕': ['shrinep', 1], '🐿': ['squirrel', 2], '🏺': ['potp', 1], '💧': ['wellp', 0.8], '🍲': ['thali', 1], '🍱': ['tiffin', 0.8], '🪁': ['kitep', 2], '🏔': ['stupa', [5, 8, 5]], '💍': 0, '🎡': 0 };
function taskProp(T) { const e = Object.keys(TASK_PROP).find(q => T.what.startsWith(q)); return e === undefined ? ['flagp', 1] : TASK_PROP[e]; }
function writeTask(g, k, time) {
  const T = siteT(site.task), c = T.item, Q = taskProp(T);
  for (let n = 0; n < ST_N; n++) {
    if (!site.alive[n]) continue;
    const x = site.x[n], y = site.y[n], z = site.z[n], nx = n === site.near, gy = drawnHeight(x, z);
    if (taskAir(n)) {
      if (Q && Q[0] === 'kitep' && y - gy > 6) mdlDyn('kitep', x, y + Math.sin(time * 1.3 + n), z, time * 0.4 + n, 0, Math.sin(time * 2 + n) * 0.2, c, 2);
      const dx = g.px - x, dz = g.pz - z, l = Math.hypot(dx, dz) || 1, ux = -dz / l, uz = dx / l, m = nx ? 14 : 8;   // a hoop, always turned to you
      for (let j = 0; j < m; j++) { const a = j / m * 6.2832 + (nx ? time * 0.6 : 0); sprite(k++, x + ux * Math.cos(a) * 7, y + Math.sin(a) * 7, z + uz * Math.cos(a) * 7, nx ? 0.9 : 0.6, c[0], c[1], c[2], nx ? 2.4 : 1.2); }
      if (siteWater(x, z)) mdlDyn('buoy', x, gy + Math.sin(time * 1.6 + n) * 0.15, z, n, 0, Math.sin(time * 1.2 + n) * 0.08, [0.95, 0.35, 0.15]);
    } else {
      if (/^🦏/.test(T.what)) beast('rhino', x, standY(x, z), z, n * 2, n, 0, BEASTS.rhino.graze * (0.5 + 0.5 * Math.sin(time * 0.3 + n * 2)), FUN_WILD_COL.rhino, 1, time, tiltAt(x, z, n * 2, BEASTS.rhino.hip[0][2]));
      else if (Q) mdlDyn(Q[0], x, Q[0] === 'stupa' ? gy - 0.3 : gy, z, Q[0] === 'flagp' ? time * 0.1 : n, 0, 0, Q[0] === 'stupa' ? null : c, Q[1]);
      const b = y + 2.6 + Math.sin(time * 3 + n) * 0.25; for (let j = 0; j < 3; j++) sprite(k++, x, b - j * 0.32, z, 0.4 - j * 0.1, c[0], c[1], c[2], 2);   // a bobbing arrow over it
    }
    if (nx) putActor(k++, x, y + 4, z, 4, x, y + 46, z, 0.3, c[0], c[1], c[2], 1.2, 0.3, 0);   // a beam on the nearest only
  }
  return k;
}
// ---- what you are after right now, for the map: marks to draw [x, z, colour, the one to head for], and a line under it ----
function taskMarks(g) {
  const M = [], far = (x, z) => fmtD(Math.hypot(x - g.px, z - g.pz)); let label = '';
  if (site.task >= 0) {
    const T = siteT(site.task), c = 'rgb(' + T.item.map(v => Math.round(255 * Math.min(1, 0.25 + v * 0.75))) + ')'; let b = -1, bd = 1e9;
    for (let n = 0; n < ST_N; n++) if (site.alive[n]) { const d = Math.hypot(site.x[n] - g.px, site.z[n] - g.pz); if (d < bd) { bd = d; b = n; } }
    for (let n = 0; n < ST_N; n++) if (site.alive[n]) M.push([site.x[n], site.z[n], c, n === b]);
    if (b >= 0) label = T.what.split(' ')[0] + ' ' + site.left + ' left · ' + far(site.x[b], site.z[b]) + ' · ' + Math.ceil(site.timer) + ' s';
  } else if (typeof vj !== 'undefined' && vj.show && vj.got > 0) {
    M.push([vj.rx[vj.got], vj.rz[vj.got], '#ff9a2e', true]); label = '🚩 ' + far(vj.rx[vj.got], vj.rz[vj.got]);
  } else if (jr.kind === 1 || jr.kind === 3) {
    M.push([jr.x, jr.z, jr.kind === 3 ? '#ff9a3a' : '#6dff86', true]);
    label = (jr.kind === 3 ? '🚁 ' : '🏁 ') + jr.name + ' ' + far(jr.x, jr.z) + (jr.kind === 1 ? ' · ' + Math.floor(jr.t / 60) + ':' + String(Math.floor(jr.t % 60)).padStart(2, '0') : '');
  }
  return { M, label };
}

function writeSites(g, k, time) {
  if (g.px > -80000) return k;
  const i = siteIdx(g.px, g.pz), S = SITES[i];
  if (site.task >= 0) {
    k = writeTask(g, k, time);
  } else if (!site.done[i] && !S.home) {   // a saffron beam over the shrine until you take darshan
    const y = terrainHeight(S.cx, S.cz);
    putActor(k++, S.cx, y + 30, S.cz, 4, S.cx, y + 260, S.cz, 1.2, 1, 0.55, 0.15, 1.5, 1.2, 0);
  }
  if (env.night > 0.15) {   // lamps around the temple court at night
    const y = terrainHeight(S.cx, S.cz);
    for (let j = 0; j < 16; j++) { const a = j / 16 * 6.283; sprite(k++, S.cx + Math.cos(a) * 40, y + 1.5, S.cz + Math.sin(a) * 40, 0.22, 1, 0.55, 0.2, 1.2 * env.night); }
  }
  return k;
}
