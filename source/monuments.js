// ---- the Monument Trail: models built from boxes and spires (domes are stacked octagonal slices), and a task
// at each monument that begins when you explore it. ----
const MARBLE = [0.95, 0.94, 0.90], REDSTONE = [0.66, 0.30, 0.22], PINK = [0.90, 0.56, 0.44], GOLDM = [1.0, 0.78, 0.25];
// a dome: octagonal slices on a circular profile; onion > 0 swells it out above the drum like a Mughal dome
function dome(put, x, y, z, R, H, c, onion) {
  mdlFor((onion || 0) >= 0.15 ? 'dome' : 'domer', x, y, z, R, H, R, 0, c, () => {
  const N = 9;
  for (let k = 0; k < N; k++) {
    const t = (k + 0.5) / N, r = R * Math.sqrt(Math.max(0, 1 - t * t)) * (1 + (onion || 0) * Math.sin(Math.PI * Math.min(1, t * 1.4)));
    for (const a of [0, Math.PI / 4]) put(x, y + k * H / N, z, r * 1.85, H / N + 0.05, r * 1.85, a, ...c, 0);
  }
  put(x, y + H, z, R * 0.12, H * 0.32, R * 0.12, 0, ...GOLDM, 2);   // finial
  });
}
function chhatri(put, x, y, z, s, c, cap) {   // a small pavilion: four posts and a dome
  mdlFor('chhatri', x, y, z, s, s, s, 0, c, () => {
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) put(x + dx * s * 0.4, y, z + dz * s * 0.4, s * 0.12, s * 0.9, s * 0.12, 0, ...c, 0);
    put(x, y + s * 0.9, z, s * 1.05, s * 0.12, s * 1.05, 0, ...c, 0);
  });
  dome(put, x, y + s, z, s * 0.48, s * 0.6, cap || c, 0.15);
}
function minaret(put, x, y, z, r, h, c, cap) {   // a tapering tower with balconies and a chhatri on top
  mdlFor('minaret', x, y, z, r, h, r, 0, c, () => { for (let k = 0; k < 3; k++) {
    const rr = r * (1 - k * 0.12), yy = y + k * h / 3;
    for (const a of [0, Math.PI / 4]) put(x, yy, z, rr * 2, h / 3, rr * 2, a, ...c, 0);
    put(x, yy + h / 3 - 0.6, z, rr * 2.7, 0.8, rr * 2.7, Math.PI / 8, ...mul(c, 0.92), 0);   // balcony
  } });
  chhatri(put, x, y + h, z, r * 2.2, c, cap);
}
function arch(put, x, y, z, f, w, h, d, c) {   // a dark arched recess on a facade: the opening and its frame
  mdlFor('arch', x, y, z, w, h, d * 1.8, f, c, () => put(x, y, z, w, h, d, f, ...mul(c, 0.35), 0));
}
function wheel(put, x, y, z, f, R, c) {   // a stone chariot wheel: rotated slabs make a disc, with a hub
  mdlFor('wheel', x, y + R, z, R, R, 0.9, f + Math.PI / 2, c, () => {
  for (let a = 0; a < Math.PI; a += Math.PI / 6) {
    const sx = Math.cos(a) * R, sy = Math.sin(a) * R;
    put(x, y + R - Math.abs(sy) - 0.01, z, 0.7, 2 * Math.abs(sy) + 0.2, 2 * Math.abs(sx) + 0.2, f, ...mul(c, 0.9 + 0.1 * Math.cos(a * 3)), 0);
  }
  put(x, y + R - 0.4, z, 1.0, 0.8, 0.8, f, ...mul(c, 0.6), 0);
  });
}
const GOP_PAINT = [[0.95, 0.35, 0.3], [0.3, 0.6, 0.9], [0.95, 0.8, 0.3], [0.3, 0.7, 0.45], [0.9, 0.5, 0.75], [0.95, 0.6, 0.25]];
function paintedGopuram(put, x, y, z, f, w, H) {   // Meenakshi: every tier crowded with brightly painted figures
  const stone = [0.66, 0.62, 0.56];
  mdlFor('gopuramp', x, y - 1, z, w, H * 0.98, w, f, stone, () => {
  put(x, y - 1, z, w, H * 0.2, w * 0.5, f, ...stone, 0);
  const T = 9, th = H * 0.66 / T;
  for (let t = 0; t < T; t++) {
    const k = 1 - t * 0.06;
    put(x, y - 1 + H * 0.2 + t * th, z, w * k * 0.92, th, w * 0.5 * k * 0.92, f, ...GOP_PAINT[(t + Math.round(Math.abs(x + z))) % GOP_PAINT.length], 0);
  }
  const ty = y - 1 + H * 0.2 + T * th;
  put(x, ty, z, w * (1 - T * 0.06) * 0.92, H * 0.12, w * 0.2, f, 0.95, 0.75, 0.3, 1);
  });
}

// ---- the living root bridge (tools/models/bridge.js), like the double-decker at Nongriat: two decks, one above the other,
// from bank to bank where the real valley is narrowest, and stone steps down to them from the village. Everything is
// fitted to the ground as it is drawn. u runs across the stream (+ toward the village), v along it
const ROOT_AT = [320, -128], ROOT_DIR = Math.PI * 15 / 16, ROOT_SAG = 0.5;
const ROOT_PATH = [[60, 0], [140, 0], [175, -20], [215, -40], [240, -80], [240, -105], [245, -125], [245, -155], [285, -134]];   // the way down, from the village
function rootBridge(S) {
  if (S.root) return S.root;
  const ux = Math.cos(ROOT_DIR), uz = Math.sin(ROOT_DIR), cx = S.cx + ROOT_AT[0], cz = S.cz + ROOT_AT[1], bed = drawnHeight(cx, cz);
  const B = { cx, cz, ux, uz, bed, rot: -Math.atan2(ux, uz) }, pt = (u, v) => [cx + ux * u - uz * v, cz + uz * u + ux * v], G = (u, v) => drawnHeight(...pt(u, v || 0));
  const deck = h => { const y = bed + h, e = [0, 0]; for (const i of [0, 1]) { let u = 0; while (Math.abs(u) < 45 && G(u) < y) u += i ? 0.1 : -0.1; e[i] = u; } return { y, u0: e[0], u1: e[1] }; };
  B.pt = pt; B.low = deck(4.4); B.up = deck(8);
  // the steps: flat stones on the ground, closer where it is steep, down to the upper deck, then from each end of it down to the lower one
  B.steps = []; const walk = P => { for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 0.55), Math.ceil(Math.abs(drawnHeight(bx, bz) - drawnHeight(ax, az)) / 0.24)); for (let j = i > 1 ? 1 : 0; j <= n; j++) { const x = ax + (bx - ax) * j / n, z = az + (bz - az) * j / n; B.steps.push([x, drawnHeight(x, z) + 0.12, z, Math.atan2(bx - ax, bz - az)]); } } };
  const U = B.up, L = B.low;
  walk([...ROOT_PATH.map(([a, b]) => [S.cx + a, S.cz + b]), pt(U.u1 + 2.6, 2.4), pt(U.u1 + 0.7, 0)]); B.down = B.steps.length;
  walk([pt(U.u1 + 2.6, 2.4), pt(U.u1, 3.6), pt(L.u1 + 2.4, 3.2), pt(L.u1 + 0.7, 0)]);
  walk([pt(U.u0 - 0.7, 0), pt(U.u0 - 2, 2.4), pt(U.u0, 3.6), pt(L.u0 - 2.4, 3.2), pt(L.u0 - 0.7, 0)]);
  // the stream: down (and up) the valley floor from under the bridge
  B.stream = [[cx, bed, cz]];
  for (const way of [1, -1]) { let x = cx, z = cz, a = Math.atan2(ux * way, -uz * way), far = 0; for (let i = 0; i < 34; i++) { let best = 1e9, q = a; for (let t = -0.6; t <= 0.61; t += 0.1) { const h = drawnHeight(x + Math.sin(a + t) * 9, z + Math.cos(a + t) * 9) + Math.abs(t) * 0.3; if (h < best) { best = h; q = a + t; } } a = q; x += Math.sin(a) * 3.6; z += Math.cos(a) * 3.6; const p = [x, drawnHeight(x, z), z], r = Math.hypot(x - cx, z - cz); if (r < far + 1.5) break; far = r; if (way > 0) B.stream.push(p); else B.stream.unshift(p); } }   // it stops where the valley floor turns back on itself
  return S.root = B;
}
// a point on a deck's walking line, t from -1 to 1
function rootAt(B, D, t) { const m = (D.u0 + D.u1) / 2, h = (D.u1 - D.u0) / 2, p = B.pt(m + h * t, 0); return [p[0], D.y - ROOT_SAG * Math.max(0, 1 - t * t), p[1]]; }
function rootBridgePut(put, S) {
  const B = rootBridge(S), rnd = makeRng(11.4);
  for (const D of [B.low, B.up]) {
    const m = (D.u0 + D.u1) / 2, h = (D.u1 - D.u0) / 2, c = B.pt(m, 0);
    mdlFor('rootdeck', c[0], D.y, c[1], 1, 1, h / 20, B.rot, WHITE3, () => {   // the model is drawn; short boxes along it are what you walk on and lean against
      const n = Math.ceil((h * 2 + 2) / 0.8), d = (h * 2 + 2) / n;
      for (let i = 0; i < n; i++) {
        const u = -h - 1 + d * (i + 0.5), y = rootAt(B, D, Math.max(-1, Math.min(1, u / h)))[1], p = B.pt(m + u, 0);
        put(p[0], y - 0.5, p[1], 2.1, 0.5, d + 0.04, B.rot, 0.4, 0.32, 0.22, 0);
        if (Math.abs(u) < h - 0.3) for (const v of [-1.18, 1.18]) { const q = B.pt(m + u, v); put(q[0], y - 0.4, q[1], 0.28, 1.4, d + 0.04, B.rot, 0.4, 0.32, 0.22, 0); }
      }
    });
  }
  for (const [x, y, z, a] of B.steps) { const g = 0.4 + rnd() * 0.14, w = 1.5 + rnd() * 0.35; put(x, y - 0.5, z, w, 0.5, 0.72, -a + (rnd() - 0.5) * 0.1, g, g * 0.98, g * 0.88, 0); }
  for (const [u, v, s] of [[B.up.u1 + 2.5, -4.6, 1], [B.up.u0 - 2.5, -4.6, 1.1], [B.low.u0 - 3, -5.5, 0.8]]) {   // the rubber figs whose roots it is grown from
    const p = B.pt(u, v), y = drawnHeight(p[0], p[1]); mdlFor('figtree', p[0], y, p[1], s, s, s, u, WHITE3, () => put(p[0], y - 1, p[1], 1.8 * s, 7, 1.8 * s, u, 0.36, 0.3, 0.22, 0));
  }
  // the forest of the gorge, clear of the steps, the decks and the water
  const keep = [...B.steps.filter((_, i) => i % 4 === 0), ...B.stream]; let trees = 0;
  for (let i = 0; i < 900 && trees < 130; i++) {
    const u = (rnd() - 0.5) * 190, v = (rnd() - 0.5) * 230, [tx, tz] = B.pt(u, v), big = rnd() < 0.12, s = big ? 0.7 + rnd() * 0.4 : 6 + rnd() * 7;
    if (Math.abs(v) < 11 && Math.abs(u) < 42 || rnd() < Math.hypot(u, v) / 190 || keep.some(q => Math.hypot(q[0] - tx, q[2] - tz) < (big ? 8 : 5))) continue;
    const ty = drawnHeight(tx, tz), g = 0.2 + rnd() * 0.1; keep.push([tx, ty, tz]); trees++;
    if (big) mdlFor('figtree', tx, ty, tz, s, s, s, u, WHITE3, () => put(tx, ty - 1, tz, 1.8 * s, 7, 1.8 * s, u, 0.36, 0.3, 0.22, 0));
    else mdlFor('tree', tx, ty - 0.3, tz, s * 0.75, s, s * 0.75, u, [g * 0.45, g, g * 0.35], () => put(tx, ty - 0.3, tz, s * 0.6, s, s * 0.6, u, g * 0.45, g, g * 0.35, 2));
  }
  const W = B.stream, lvl = W.map((p, i) => { let t = 0, n = 0; for (let j = Math.max(0, i - 3); j <= Math.min(W.length - 1, i + 3); j++) { t += W[j][1]; n++; } return Math.max(t / n, p[1] - 0.1) + 0.35; });   // the water's surface: the bed, smoothed
  for (let i = 1; i < W.length - 1; i++) {
    const [x, y, z] = W[i], a = W[i - 1], b = W[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), f = Math.atan2(dx, dz), side = [Math.cos(f), -Math.sin(f)], wd = 5.4 + Math.sin(i * 1.3) * 1.1;
    mdlAdd('pool', x, lvl[i], z, wd, 1, 10, -f, WHITE3); MDL.list[MDL.list.length - 1][13] = Math.atan2(lvl[i + 1] - lvl[i - 1], L);
    for (let j = 0; j < 2; j++) if (rnd() < 0.75) {   // boulders in and beside it
      const o = (rnd() < 0.5 ? -1 : 1) * (wd * 0.3 + rnd() * 3), r = 0.6 + rnd() * rnd() * 2.6, rx = x + side[0] * o, rz = z + side[1] * o, ry = drawnHeight(rx, rz) - r * 0.18, g = 0.34 + rnd() * 0.14, t = rnd() * 6;
      mdlFor('rock', rx, ry, rz, r * 1.25, r * 0.85, r, t, [g * 0.95, g, g * 0.82], () => put(rx, ry, rz, r * 0.9, r * 0.6, r * 0.72, t, g, g, g, 0));
    }
  }
}

function monumentModel(put, S) {
  const x = S.cx, z = S.cz, y = terrainHeight(x, z), Y = (a, b) => terrainHeight(a, b), W = Math.PI / 2;   // W: face west
  switch (S.m) {
    case 0: { // Taj Mahal: marble mausoleum on its plinth, four minarets, the char bagh garden to the west, river behind
      put(x, y - 2, z, 96, 9, 96, 0, ...MARBLE, 0);
      mdlFor('taj', x, y + 7, z, 1, 1, 1, 0, MARBLE, () => {   // the great arches are in the model
        put(x, y + 7, z, 56, 30, 56, 0, ...MARBLE, 0); put(x, y + 37, z, 34, 9, 34, 0, ...MARBLE, 0);
      });
      dome(put, x, y + 46, z, 17, 28, MARBLE, 0.28);
      for (const dx of [-1, 1]) for (const dz of [-1, 1]) { chhatri(put, x + dx * 19, y + 37, z + dz * 19, 9, MARBLE); minaret(put, x + dx * 44, y + 7, z + dz * 44, 2.6, 38, MARBLE); }
      put(x - 200, y - 0.6, z, 300, 0.8, 7, 0, 0.25, 0.45, 0.55, 0);   // the long water channel
      for (let k = 0; k < 24; k++) for (const s of [-1, 1]) mdlFor('cypress', x - 70 - k * 12, y, z + s * 12, 2.6, 9, 2.6, 0, [0.1, 0.24, 0.1], () => put(x - 70 - k * 12, y, z + s * 12, 2.4, 9, 2.4, 0, 0.12, 0.26, 0.12, 2));   // cypress rows
      put(x - 350, y - 1, z, 20, 24, 40, 0, ...REDSTONE, 0); arch(put, x - 340, y, z, W, 14, 18, 1, REDSTONE);   // the great gate
      for (const s of [-1, 1]) { put(x, y - 1, z + s * 90, 36, 14, 22, 0, ...REDSTONE, 0); dome(put, x, y + 13, z + s * 90, 7, 8, MARBLE, 0.2); }   // mosque and guest house
      break;
    }
    case 1: { // Red Fort: tall red sandstone walls, the Lahori Gate on the west, white-domed palaces inside
      const L = 420, Wd = 260;
      for (const s of [-1, 1]) { put(x, y - 1, z + s * Wd / 2, L, 18, 8, 0, ...REDSTONE, 0); put(x + s * L / 2, y - 1, z, 8, 18, Wd, 0, ...REDSTONE, 0); }
      for (const dx of [-1, 1]) for (const dz of [-1, 1]) { put(x + dx * L / 2, y - 1, z + dz * Wd / 2, 16, 22, 16, Math.PI / 4, ...REDSTONE, 0); chhatri(put, x + dx * L / 2, y + 21, z + dz * Wd / 2, 7, REDSTONE, MARBLE); }
      const gx = x - L / 2 - 6;
      put(gx, y - 1, z, 22, 30, 34, 0, ...REDSTONE, 0); arch(put, gx - 11, y, z, W, 10, 16, 1, REDSTONE);
      for (let k = -2; k <= 2; k++) chhatri(put, gx, y + 29, z + k * 6, 4.5, REDSTONE, MARBLE);
      put(gx, y + 33, z, 0.3, 12, 0.3, 0, 0.8, 0.8, 0.8, 0);
      put(gx + 2.2, y + 42, z, 4, 0.9, 0.1, 0, 1, 0.55, 0.15, 3); put(gx + 2.2, y + 41.1, z, 4, 0.9, 0.1, 0, 0.98, 0.98, 0.98, 3); put(gx + 2.2, y + 40.2, z, 4, 0.9, 0.1, 0, 0.1, 0.55, 0.2, 3);
      put(x - 40, y - 1, z, 50, 12, 30, 0, ...REDSTONE, 0);                                                              // Diwan-i-Aam
      for (let k = 0; k < 3; k++) { put(x + 150, y - 1, z - 70 + k * 70, 30, 9, 22, 0, ...MARBLE, 0); for (const s of [-1, 1]) chhatri(put, x + 150 + s * 12, y + 8, z - 70 + k * 70, 4, MARBLE, GOLDM); }   // the white palaces on the river side
      put(x + 60, y - 1, z + 80, 20, 8, 14, 0, ...MARBLE, 0); dome(put, x + 60, y + 7, z + 80, 4, 5, MARBLE, 0.25);       // Moti Masjid
      break;
    }
    case 2: { // Hawa Mahal: a five-storey pink honeycomb facade of latticed windows, crowned with little domes
      const f = W, fx = x - 4;
      for (let s = 0; s < 5; s++) {
        const w = 60 - s * 10 - (s > 2 ? 8 : 0), yy = y + s * 5.4;
        put(x, yy - (s ? 0 : 1), z, 10, 5.4 + (s ? 0 : 1), w, 0, ...PINK, 0);
        for (let c = -w / 2 + 2.5; c < w / 2 - 1.5; c += 3.2) {
          put(fx - 1.2, yy + 1, z + c, 2.2, 3.4, 2.6, 0, ...mul(PINK, 1.05), 0);       // jharokha bay
          put(fx - 2.35, yy + 1.6, z + c, 0.1, 1.9, 1.5, 0, 0.25, 0.15, 0.12, 0);     // its latticed window
          put(fx - 1.2, yy + 4.4, z + c, 2.6, 1.2, 2.8, 0, 0.95, 0.85, 0.8, 2);       // the little dome over it
        }
      }
      put(x + 30, y - 1, z, 50, 12, 80, 0, ...mul(PINK, 0.95), 0);
      put(x - 30, y - 1.3, z, 30, 1, 400, 0, 0.45, 0.42, 0.38, 0);   // the street
      const rnd = makeRng(2.2);
      for (let i = 0; i < 400; i++) {   // the Pink City around it
        const bx = x + (rnd() - 0.5) * 1100, bz = z + (rnd() - 0.5) * 1100;
        if (Math.abs(bx - x) < 70 && Math.abs(bz - z) < 220) continue;
        const h = 6 + rnd() * 8; put(bx, Y(bx, bz) - 1, bz, 10 + rnd() * 10, h, 10 + rnd() * 10, 0, ...mul(PINK, 0.85 + rnd() * 0.15), 0);
      }
      break;
    }
    case 3: { // Harmandir Sahib: gold upper storey and dome on a marble base, in the middle of the pool; causeway and gate
      const wl = S.wl, top = wl + 11;
      put(x, top - 1, z, 20, 9, 20, 0, ...MARBLE, 0);
      put(x, top + 8, z, 18, 8, 18, 0, ...GOLDM, 0);
      for (const dx of [-1, 1]) for (const dz of [-1, 1]) chhatri(put, x + dx * 8, top + 16, z + dz * 8, 3, GOLDM);
      dome(put, x, top + 16, z, 6.5, 9, GOLDM, 0.3);
      put(x - 70, wl + 3, z, 100, 1.2, 6, 0, ...MARBLE, 0);   // the causeway
      for (let k = 0; k < 20; k++) put(x - 24 - k * 4.5, wl + 4.2, z + 2.6, 0.2, 1.3, 0.2, 0, ...GOLDM, 0);   // its gilded lamps
      put(x - 120, y - 1, z, 16, 18, 20, 0, ...MARBLE, 0); dome(put, x - 120, y + 17, z, 5, 6, GOLDM, 0.3);   // Darshani Deori
      for (let a = 0; a < 6.283; a += 0.21) { const r = 150; put(x + Math.cos(a) * r, y - 1, z + Math.sin(a) * r, 18, 10, 18, -a, ...MARBLE, 0); }   // the white parikrama ring
      put(x + 110, y - 1, z + 100, 8, 34, 8, 0, ...MARBLE, 0); chhatri(put, x + 110, y + 33, z + 100, 7, MARBLE, GOLDM);
      put(x + 40, y - 1, z - 160, 1, 32, 1, 0, 0.8, 0.8, 0.8, 0); put(x + 42.5, y + 28, z - 160, 5, 3, 0.1, 0, 1, 0.55, 0.1, 3);   // Nishan Sahib
      break;
    }
    case 4: { // Gateway of India: a basalt arch with four turrets on the waterfront; the domed hotel behind
      const gx = x + 40, c = [0.86, 0.76, 0.56];
      for (const s of [-1, 1]) put(gx, y - 1, z + s * 11, 14, 22, 8, 0, ...c, 0);
      put(gx, y + 21, z, 14, 6, 30, 0, ...c, 0);
      for (let i = 0; i < 8; i++) {   // the great round arch: stepped courses closing in from both pillars under the top
        const t = (i + 1) / 8, half = 7 * Math.sqrt(1 - t * t), w = 7 - half;
        for (const sd of [-1, 1]) put(gx, y + 13 + i, z + sd * (half + w / 2), 13.6, 1.05, w, 0, ...mul(c, 0.97), 0);
      }
      for (const s of [-1, 1]) for (const t of [-1, 1]) { put(gx + t * 5.5, y + 27, z + s * 13, 3, 8, 3, 0, ...c, 0); dome(put, gx + t * 5.5, y + 35, z + s * 13, 1.8, 2.4, c, 0.2); }
      dome(put, gx, y + 27, z, 6, 6, c, 0.1);
      put(gx + 4, y - 3, z, 30, 2.6, 220, 0, 0.6, 0.58, 0.55, 0);   // the sea wall promenade, flush with the ground (a raised one gets stairs and a walkway cut that took out the south pillar)
      const hx = x - 120, hz = z + 40, hc = [0.82, 0.72, 0.58];
      put(hx, y - 1, hz, 40, 34, 90, 0, ...hc, 0); dome(put, hx, y + 33, hz, 9, 12, [0.75, 0.3, 0.2], 0.2);
      for (const s of [-1, 1]) dome(put, hx, y + 33, hz + s * 36, 5, 7, [0.75, 0.3, 0.2], 0.2);
      for (let i = 0; i < 18; i++) { const bx = x + 140 + (i % 6) * 14, bz = z - 50 + Math.floor(i / 6) * 40; put(bx, S.wl - 0.5, bz, 3, 1.6, 10, 0, ...(i % 3 ? [0.9, 0.9, 0.88] : [0.2, 0.4, 0.7]), 0); }
      break;
    }
    case 5: { // Charminar: four great arches under a square, a minaret at each corner, little domes on top
      const c = [0.86, 0.80, 0.68];
      for (const dx of [-1, 1]) for (const dz of [-1, 1]) put(x + dx * 7.5, y - 1, z + dz * 7.5, 6, 21, 6, 0, ...c, 0);
      put(x, y + 20, z, 21, 8, 21, 0, ...c, 0); put(x, y + 28, z, 18, 5, 18, 0, ...mul(c, 0.96), 0);
      for (const dx of [-1, 1]) for (const dz of [-1, 1]) minaret(put, x + dx * 10.5, y - 1, z + dz * 10.5, 1.7, 48, c);
      dome(put, x, y + 33, z, 4, 4, c, 0.2);
      const rnd = makeRng(5.5), BZ = [[0.9, 0.7, 0.5], [0.85, 0.85, 0.8], [0.7, 0.55, 0.45], [0.95, 0.85, 0.5]];
      for (let i = 0; i < 360; i++) {   // the old city and its bazaars
        const a = rnd() * 6.283, d = 30 + Math.pow(rnd(), 0.6) * 520, bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d;
        if (Math.abs(bx - x) < 18 || Math.abs(bz - z) < 18) continue;   // the four streets out from the arches
        put(bx, Y(bx, bz) - 1, bz, 8 + rnd() * 8, 5 + rnd() * 8, 8 + rnd() * 8, 0, ...BZ[(rnd() * 4) | 0], 0);
      }
      laadStalls(S).forEach(([sx, sz, h], k) => { const sy = Y(sx, sz); mdlFor('stall', sx, sy, sz, 1, 1, 1, -h, [[0.9, 0.2, 0.5], [0.2, 0.5, 0.8], [0.95, 0.6, 0.1], [0.2, 0.6, 0.35]][k % 4], () => put(sx, sy, sz, 3.2, 2.8, 2, 0, 0.5, 0.3, 0.2, 0)); });   // Laad Bazaar, west of the arches
      break;
    }
    case 6: { // Hampi: Virupaksha's gopuram, the stone chariot of Vittala, boulders everywhere
      gopuram(put, x, y, z - 40, 0, 26, 50, [0.82, 0.78, 0.68]);
      const cx = x + 90, cz = z + 40, cy = Y(cx, cz), gs = [0.62, 0.56, 0.48];
      put(cx, cy - 1, cz, 10, 4, 7, 0, ...gs, 0); put(cx, cy + 3, cz, 6, 5, 5, 0, ...gs, 0); put(cx, cy + 8, cz, 6.5, 3, 5.5, 0, ...mul(gs, 0.9), 2);
      for (const s of [-1, 1]) for (const t of [-1, 1]) wheel(put, cx + t * 3.4, cy - 1, cz + s * 3.8, W, 1.8, gs);
      for (let k = 0; k < 40; k++) put(cx + 25 + (k % 8) * 4, cy - 1, cz - 10 + Math.floor(k / 8) * 5, 0.9, 6, 0.9, 0, ...gs, 0);   // the musical pillars
      put(cx + 39, cy + 5, cz, 34, 1, 26, 0, ...mul(gs, 0.9), 0);
      const rnd = makeRng(6.6);
      for (let i = 0; i < 260; i++) {   // granite boulders, stacked on the hills
        const bx = x + (rnd() - 0.5) * 2600, bz = z + (rnd() - 0.5) * 2600;
        if (Math.hypot(bx - x, bz - z) < 170 || siteWater(bx, bz)) continue;
        const s = 5 + rnd() * 12, by = Y(bx, bz);
        const boulder = (px, py, sx, sy, sz, a, c, w = 1.25, t = 1.08) => mdlFor('rock', px, py, bz, sx * w, sy * t, sz * w * 0.9, a, c, () => put(px, py, bz, sx, sy, sz, a, ...c, 0));
        boulder(bx, by - s * 0.3, s, s * 0.8, s * 0.9, rnd() * 3, [0.66, 0.52, 0.42]);
        if (rnd() < 0.4) boulder(bx + 1, by + s * 0.45, s * 0.6, s * 0.6, s * 0.6, rnd() * 3, [0.7, 0.56, 0.45], 1.75, 0.85);   // a flatter slab balanced on top
      }
      break;
    }
    case 7: { // Konark: the Sun's chariot in stone, twelve pairs of wheels, seven horses pulling east
      const c = [0.48, 0.40, 0.36];
      put(x, y - 1, z, 60, 9, 40, 0, ...c, 0);
      // the jagamohana. Walls and the lowest roof step are four strips each: one wide flat box would be given stairs (solid.js)
      for (let k = -1.5; k < 2; k++) put(x - 15 + k * 8.45, y + 8, z, 8.45, 7.2, 33.8, 0, ...c, 0);
      mdlFor('mandapa', x - 15, y + 15, z, 37, 27, 37, 0, c, () => {
        for (let k = -1.5; k < 2; k++) put(x - 15 + k * 9.25, y + 15, z, 9.25, 3.4, 37, 0, ...c, 0);
        for (let k = 1; k < 6; k++) { const w = 37 * (1 - k * 0.145); put(x - 15, y + 15 + k * 3.375, z, w, 3.4, w, 0, ...c, 0); }
        put(x - 15, y + 35.2, z, 8, 4, 8, 0, ...c, 0);
      });
      for (let k = 0; k < 6; k++) for (const s of [-1, 1]) wheel(put, x - 24 + k * 9, y - 1, z + s * 20.6, W, 3.2, c);   // twelve wheels along the sides
      for (let h = 0; h < 7; h++) { const hz = z - 12 + h * 4, hx = x + 40; mdlFor('horse', hx, y, hz, 0.95, 0.95, 0.95, -W, c, () => { put(hx, y + 1, hz, 6, 2.6, 1.6, 0, ...c, 0); put(hx + 3.5, y + 2.6, hz, 1.6, 2.4, 1.2, 0, ...c, 0); for (const l of [-2, 2]) put(hx + l, y - 1, hz, 0.6, 2.2, 0.6, 0, ...c, 0); }); }
      break;
    }
    case 8: { // Meenakshi Amman: four great painted gopurams on the walls, ten smaller, the golden lotus tank
      const L = 250, Wd = 220, st = [0.70, 0.64, 0.56];
      for (const s of [-1, 1]) { put(x, y - 1, z + s * Wd / 2, L, 9, 3, 0, ...st, 0); put(x + s * L / 2, y - 1, z, 3, 9, Wd, 0, ...st, 0); }
      paintedGopuram(put, x - L / 2, y, z, W, 34, 50); paintedGopuram(put, x + L / 2, y, z, W, 32, 46);
      paintedGopuram(put, x, y, z - Wd / 2, 0, 32, 48); paintedGopuram(put, x, y, z + Wd / 2, 0, 33, 52);
      for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; paintedGopuram(put, x + Math.cos(a) * 70, y, z + Math.sin(a) * 60, a, 12, 18 + (k % 3) * 4); }
      put(x + 30, y - 0.5, z + 40, 40, 1, 30, 0, ...st, 0); put(x + 30, y + 0.2, z + 40, 32, 0.6, 22, 0, 0.2, 0.4, 0.45, 0);   // the tank
      put(x + 30, y + 1, z + 40, 3, 1.5, 3, 0, ...GOLDM, 2);                                                                     // its golden lotus
      put(x - 20, y - 1, z - 10, 16, 10, 16, 0, ...st, 0); put(x - 20, y + 9, z - 10, 10, 6, 10, 0, ...GOLDM, 2);                 // the gilded sanctum towers
      put(x + 10, y - 1, z - 10, 12, 8, 12, 0, ...st, 0); put(x + 10, y + 7, z - 10, 8, 5, 8, 0, ...GOLDM, 2);
      break;
    }
    case 9: { // Jaisalmer: the golden fort on its hill, ringed with round bastions, havelis packed inside
      const c = [0.86, 0.68, 0.40];
      put(x, y - 4, z, 300, 30, 200, 0, ...mul(c, 0.85), 0);                                   // Trikuta hill
      const top = y + 26;
      for (let a = 0; a < 6.283; a += 0.16) { const bx = x + Math.cos(a) * 145, bz = z + Math.sin(a) * 95; for (const r of [0, Math.PI / 4]) put(bx, top - 2, bz, 10, 14, 10, r, ...c, 0); }   // bastions
      for (let a = 0; a < 6.283; a += 0.08) put(x + Math.cos(a) * 140, top - 1, z + Math.sin(a) * 92, 4, 9, 14, -a, ...c, 0);   // the wall between them
      const rnd = makeRng(9.9);
      for (let i = 0; i < 160; i++) { const hx = x + (rnd() - 0.5) * 240, hz = z + (rnd() - 0.5) * 150; if ((hx - x) ** 2 / 125 ** 2 + (hz - z) ** 2 / 80 ** 2 > 1) continue; put(hx, top - 1, hz, 8 + rnd() * 6, 6 + rnd() * 9, 8 + rnd() * 6, 0, ...mul(c, 0.92 + rnd() * 0.12), 0); }
      put(x + 20, top - 1, z, 30, 22, 26, 0, ...c, 0); for (let k = -1; k <= 1; k++) chhatri(put, x + 20, top + 21, z + k * 9, 5, c);   // the palace
      break;
    }
    case 10: { // Kaziranga: a wooden watchtower in the grass, a forest lodge with a tin roof
      const tx = x - 60, tz = z + 40, ty = Y(tx, tz);
      for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) put(tx + a, ty, tz + b, 0.5, 9, 0.5, 0, 0.45, 0.32, 0.2, 0);
      put(tx, ty + 9, tz, 8, 0.6, 8, 0, 0.5, 0.36, 0.22, 0); put(tx, ty + 9.6, tz, 8.5, 3, 8.5, 0, 0.42, 0.3, 0.18, 1);
      for (let i = 0; i < 4; i++) { const lx = x + 40 + i * 16, lz = z - 50; put(lx, Y(lx, lz), lz, 12, 4, 8, 0, 0.75, 0.68, 0.55, 0); put(lx, Y(lx, lz) + 4, lz, 13, 3, 9, 0, 0.6, 0.18, 0.12, 1); }
      break;
    }
    case 11: { // Meghalaya: a double-decker living root bridge over the stream in its valley, stone steps down from the village
      rootBridgePut(put, S);
      for (let i = 0; i < 6; i++) { const hx = x - 120 + i * 30, hz = z + 90 + (i % 2) * 20; put(hx, Y(hx, hz), hz, 7, 4, 6, 0, 0.55, 0.4, 0.28, 0); put(hx, Y(hx, hz) + 4, hz, 8, 3, 7, 0, 0.3, 0.32, 0.36, 1); }
      break;
    }
    case 12: { // Andaman: beach shacks and tall palms along the sand, a small jetty into the bay
      const bx = x + S.p[2][1] - 60;
      for (let i = 0; i < 12; i++) { const pz = z - 240 + i * 42, px = bx - 30 + (i % 3) * 14, py = Y(px, pz); mdlFor('palm', px, py, pz, 11, 17, 11, i, [0.2, 0.46, 0.16], () => { put(px, py, pz, 0.7, 14, 0.7, 0.1 * i, 0.5, 0.38, 0.25, 0); put(px, py + 14, pz, 7, 2, 7, i, 0.18, 0.5, 0.18, 2); }); }
      for (let i = 0; i < 4; i++) { const hz = z - 60 + i * 30, hx = bx - 70; put(hx, Y(hx, hz), hz, 8, 3.5, 6, 0, 0.72, 0.58, 0.4, 0); put(hx, Y(hx, hz) + 3.5, hz, 9, 3, 7, 0, 0.55, 0.45, 0.25, 1); }
      put(bx + 90, S.wl + 1.5, z + 60, 120, 0.8, 4, 0, 0.5, 0.38, 0.26, 0);
      break;
    }
    case 13: { // Pangong: a white chorten with a gold spire, prayer flags and a row of tents by the shore
      const cx = x - 120, cy = Y(cx, z);
      mdlFor('stupa', cx, cy, z, 10, 18, 10, 0, MARBLE, () => { put(cx, cy, z, 10, 4, 10, 0, 0.95, 0.94, 0.9, 0); put(cx, cy + 4, z, 7, 5, 7, 0, 0.95, 0.94, 0.9, 0); put(cx, cy + 9, z, 2, 9, 2, 0, ...GOLDM, 2); });
      for (let i = 0; i < 6; i++) put(cx + 8 + i * 5, cy + 3, z + 6, 5, 1, 0.1, 0, [0.15, 0.95, 0.85, 0.12, 0.98][i % 5], [0.35, 0.95, 0.12, 0.55, 0.8][i % 5], [0.85, 0.95, 0.1, 0.25, 0.12][i % 5], 3);
      for (let i = 0; i < 5; i++) { const tx = x - 60 + i * 18, tz = z + 60; put(tx, Y(tx, tz), tz, 7, 4, 9, 0, 0.92, 0.9, 0.82, 1); }
      break;
    }
    default: placeModel(put, S);   // the newer wild places (places.js)
  }
}

// ---------- the monument tasks: begin when you explore (E); appended to the site task list ----------
function mesaTops(S, n) {   // the highest points around a site, spread apart
  const o = [];
  for (let k = 0; k < n; k++) {
    let bx = 0, bz = 0, bh = -1;
    for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) {
      const x = S.cx + i * 90, z = S.cz + j * 90; if (Math.hypot(i, j) < 3 || siteWater(x, z) || o.some(p => Math.hypot(p[0] - x, p[2] - z) < 300)) continue;
      const h = terrainHeight(x, z); if (h > bh) { bh = h; bx = x; bz = z; }
    }
    o.push([bx, ground(bx, bz), bz]);
  }
  return o;
}
// Laad Bazaar: two rows of bangle stalls facing each other down the street west of the Charminar: [x, z, the way it faces]
function laadStalls(S) { const o = []; for (let k = 0; k < 8; k++) for (const s of [-1, 1]) o.push([S.cx - 30 - k * 8, S.cz + s * 6.5, s > 0 ? Math.PI : 0]); return o; }
const MON_TASKS = [
  { what: '📷 Photograph the Taj from six viewpoints, three of them from the air', item: [1, 1, 1], time: 240, reward: 2500, done: 'The Taj in every light',
    lay: S => [[S.cx - 345, ground(S.cx - 345, S.cz), S.cz], [S.cx - 120, ground(S.cx - 120, S.cz + 20), S.cz + 20], [S.cx + 70, ground(S.cx + 70, S.cz - 120), S.cz - 120],
      [S.cx, terrainHeight(S.cx, S.cz) + 110, S.cz - 60], [S.cx + 60, terrainHeight(S.cx, S.cz) + 95, S.cz + 60], [S.cx - 80, terrainHeight(S.cx, S.cz) + 85, S.cz]] },
  { what: '🏰 Walk through the Red Fort: the halls and palaces inside', item: [1, 0.6, 0.4], time: 200, reward: 2000, done: 'Lal Qila explored · Jai Hind',
    lay: S => [[-240, 0], [-40, 20], [150, -70], [150, 70], [60, 95]].map(([dx, dz]) => [S.cx + dx, ground(S.cx + dx, S.cz + dz), S.cz + dz]) },
  { what: '🪁 Kite festival: catch the kites over the Pink City', item: [1, 0.3, 0.5], time: 180, reward: 2000, done: 'Jaipur\'s sky is yours · kai po che!',
    lay: S => { const o = [], rnd = makeRng(1.3); for (let k = 0; k < 8; k++) { const a = rnd() * 6.283, d = 80 + rnd() * 400, x = S.cx + Math.cos(a) * d, z = S.cz + Math.sin(a) * d; o.push([x, terrainHeight(x, z) + 40 + rnd() * 50, z]); } return o; } },
  { what: '🍲 Langar seva: serve plates around the parikrama', item: [1, 0.8, 0.4], time: 160, reward: 2000, done: 'Seva done · Waheguru',
    lay: S => { const o = []; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, x = S.cx + Math.cos(a) * 128, z = S.cz + Math.sin(a) * 128; o.push([x, ground(x, z), z]); } return o; } },
  { what: '⛴ Ferry to Elephanta: fly low over the harbour buoys', item: [1, 0.35, 0.2], time: 200, reward: 2200, done: 'Across the harbour to Elephanta',
    lay: S => { const o = []; for (let k = 0; k < 6; k++) { const x = S.cx + 300 + k * 260, z = S.cz + Math.sin(k) * 200; o.push([x, S.wl + 9, z]); } return o; } },
  { what: '💍 Laad Bazaar: walk down the bangle street west of the Charminar and stop at seven stalls', item: [0.9, 0.3, 0.8], time: 160, reward: 1800, done: 'Bangles from Laad Bazaar',
    lay: S => laadStalls(S).filter((q, k) => k % 4 === 0 || k % 4 === 3).slice(0, 7).map(([x, z, h]) => { const zz = z + Math.cos(h) * 2.4; return [x, ground(x, zz), zz]; }) },
  { what: '🪨 Boulder hop: stand on the six highest rocks of Hampi', item: [1, 0.7, 0.3], time: 300, reward: 2500, done: 'King of the boulders',
    lay: S => mesaTops(S, 6) },
  { what: '☀ The Sun chariot: visit the wheels, then greet the horses', item: [1, 0.75, 0.2], time: 150, reward: 2000, done: 'The chariot of Surya, complete',
    lay: S => { const o = []; for (let k = 0; k < 6; k++) { const x = S.cx - 24 + k * 9, z = S.cz + (k % 2 ? 25 : -25); o.push([x, ground(x, z), z]); } o.push([S.cx + 48, ground(S.cx + 48, S.cz), S.cz]); return o; } },
  { what: '🌺 Visit the four great gopurams and the golden lotus tank', item: [1, 0.45, 0.6], time: 180, reward: 2000, done: 'Meenakshi Amman · all four gates',
    lay: S => [[-140, 0], [138, 0], [0, -122], [0, 122], [30, 62]].map(([dx, dz]) => [S.cx + dx, ground(S.cx + dx, S.cz + dz), S.cz + dz]) },
  { what: '🐪 Desert safari: ride the dunes of the Thar to the camp flags', item: [1, 0.5, 0.15], time: 240, reward: 2200, done: 'Sam dunes at sunset',
    lay: S => { const o = [], rnd = makeRng(7.7); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + rnd(), d = 600 + rnd() * 700, x = S.cx + Math.cos(a) * d, z = S.cz + Math.sin(a) * d; o.push([x, ground(x, z), z]); } return o; } },
  { what: '🦏 Elephant safari: check the five watering holes for rhino', item: [0.6, 0.9, 1], time: 240, reward: 2200, done: 'Rhino spotted at every beel',
    lay: S => { const o = []; for (let k = 0; k < 5; k++) { const a = k * 1.26 + 0.4, x = S.cx - 200 + Math.cos(a) * 550, z = S.cz + Math.sin(a) * 550; o.push([x, ground(x, z), z]); } return o; } },
  { what: '🌉 Take the stone steps down to the double-decker root bridge of Nongriat and cross both decks', item: [0.5, 1, 0.5], time: 420, reward: 2200, done: 'Across the living bridges',
    lay: S => { const B = rootBridge(S), P = B.steps, at = f => { const p = P[Math.floor((B.down - 1) * f)]; return [p[0], p[1], p[2]]; }; return [at(0), at(0.35), at(0.7), rootAt(B, B.up, 0), rootAt(B, B.low, 0)]; } },
  { what: '🐠 Snorkel run: skim low over the reef buoys in the bay', item: [0.2, 0.9, 1], time: 200, reward: 2400, done: 'The reef is alive · Radhanagar',
    lay: S => { const o = []; for (let k = 0; k < 6; k++) { const x = S.cx + S.p[2][1] + 120 + (k % 2) * 160, z = S.cz - 300 + k * 120; o.push([x, S.wl + 14, z]); } return o; } },
  { what: '🏔 Fly the shore of Pangong to the five chortens', item: [0.4, 0.8, 1], time: 260, reward: 2500, done: 'Blue, green and grey · Pangong',
    lay: S => { const o = []; for (let k = 0; k < 5; k++) { const z = S.cz - 1600 + k * 800, x = S.cx + siteRiverX(S, z - S.cz) - 600; o.push([x, ground(x, z), z]); } return o; } },
];
SITE_TASKS.push(...MON_TASKS);
