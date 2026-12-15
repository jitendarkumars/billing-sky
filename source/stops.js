// ---- what stands at each place of a circuit (circuits.js): forts, palaces, shrines, lakes, dunes, caves and the rest, each
// built from a few measurements in the style and stone of the real one, then its town, the houses and trees along the
// roads, and the causeways where a road crosses water. Same boxes and models as the monuments ----
const ST_COL = { p: [0.90, 0.58, 0.46], b: [0.42, 0.58, 0.82], g: [0.86, 0.70, 0.44], w: [0.95, 0.93, 0.88], r: [0.70, 0.36, 0.26], m: [0.93, 0.80, 0.62], h: [0.62, 0.59, 0.54], t: [0.66, 0.52, 0.38] };
const ST_TOWN = { p: [[0.90, 0.58, 0.46], [0.86, 0.50, 0.40], [0.93, 0.66, 0.52]], b: [[0.38, 0.55, 0.82], [0.48, 0.64, 0.88], [0.32, 0.48, 0.76], [0.92, 0.91, 0.88]], g: [[0.87, 0.72, 0.46], [0.82, 0.66, 0.42], [0.90, 0.77, 0.54]], w: [[0.95, 0.94, 0.90], [0.91, 0.88, 0.80], [0.96, 0.90, 0.78]],
  r: [[0.72, 0.42, 0.32], [0.80, 0.56, 0.44], [0.90, 0.80, 0.66]], m: [[0.95, 0.85, 0.55], [0.60, 0.80, 0.90], [0.95, 0.70, 0.70], [0.75, 0.90, 0.70], [0.96, 0.95, 0.92], [0.92, 0.62, 0.42]], h: [[0.66, 0.62, 0.55], [0.90, 0.88, 0.82], [0.58, 0.66, 0.60]], t: [[0.74, 0.58, 0.42], [0.82, 0.70, 0.52], [0.66, 0.50, 0.36]] };
const ST_FLAGS = [[0.2, 0.4, 0.85], [0.95, 0.95, 0.95], [0.85, 0.15, 0.12], [0.15, 0.6, 0.3], [0.95, 0.8, 0.15]], ST_ROCK = { r: [0.62, 0.34, 0.24], g: [0.60, 0.50, 0.38], t: [0.40, 0.38, 0.34], m: [0.58, 0.52, 0.46] };
// cars, buses and autos stand on the ground under their wheels, not on the stop's level pad (on a pass the
// land falls away past the pad, and a row of jeeps once hung 8 m up at Khardung La), and never park on the road itself
const ST_ROADCAR = { taxi: 1, auto: 1, bus: 1, truck: 1, jeeptop: 1 };
// the tools for one stop: everything in its own frame (u across, dy above its ground, v toward the front)
function stopKit(put, q) {
  const S = SITES[q.si], X = S.cx + q.ox, Z = S.cz + q.oz, T = tframe(X, Z, q.f), Y = q.kind === 'highbridge' ? terrainHeight(q.x, q.z) : terrainHeight(X, Z), rnd = makeRng(q.lat * 3.7 + q.lon * 1.3);
  const K = { put, q, X, Z, Y, T, f: q.f, rnd, col: ST_COL[q.town] || ST_COL.m };
  K.box = (u, dy, v, w, h, d, c, kind, turn) => { const p = T(u, v); put(p[0], Y + dy, p[1], w, h, d, q.f + (turn || 0), c[0], c[1], c[2], kind || (h > 4.5 && !K.win ? 0.25 : 0)); };   // tall boxes are plain walls unless the place has rows of windows (K.win)
  K.gy = (u, v) => { const p = T(u, v); return terrainHeight(p[0], p[1]) - Y; };
  K.dome = (u, dy, v, R, H, c, o) => { const p = T(u, v); dome(put, p[0], Y + dy, p[1], R, H, c, o); };
  K.chh = (u, dy, v, s, c, cap) => { const p = T(u, v); chhatri(put, p[0], Y + dy, p[1], s, c, cap); };
  K.min = (u, v, r, h, c, cap) => { const p = T(u, v); minaret(put, p[0], Y - 0.5, p[1], r, h, c, cap); };
  K.arch = (u, dy, v, w, h, c, turn) => { const p = T(u, v); arch(put, p[0], Y + dy, p[1], q.f + (turn || 0), w, h, 0.8, c); };
  K.mdl = (n, u, dy, v, sx, sy, sz, c, turn) => { const p = T(u, v); if (ST_ROADCAR[n] && dy === 0) { if (roadDist(p[0], p[1]) < ROAD_W + 1.5) return 0; dy = terrainHeight(p[0], p[1]) - Y; } if ((n === 'rock' || n === 'stupa') && dy < 9 && roadDist(p[0], p[1]) < Math.max(sx, sz) * 0.5 + ROAD_W) return 0; return mdlAdd(n, p[0], Y + dy, p[1], sx, sy, sz, q.f + (turn || 0), c || WHITE3); };
  K.tree = (u, v, kind, h) => { const p = T(u, v); if (!siteWater(p[0], p[1])) stTree(put, p[0], p[1], kind, h || 7 + rnd() * 5, rnd); };
  K.oct = (u, dy, v, r, h, c) => { K.box(u, dy, v, r * 1.85, h, r * 1.85, c); K.box(u, dy, v, r * 1.85, h, r * 1.85, c, 0, Math.PI / 4); };   // a round tower or drum
  K.tower = (u, dy, v, r, h, c) => { K.oct(u, dy, v, r, h, c); K.oct(u, dy + h, v, r * 1.12, 1.6, mul(c, 0.92)); };
  // a straight wall in pieces under 30 m (longer ones would each be given a gate), with a lighter coping and battlements
  K.wall = (u0, v0, u1, v1, dy, h, t, c) => { const L = Math.hypot(u1 - u0, v1 - v0), n = Math.ceil(L / 28), a = Math.atan2(v1 - v0, u1 - u0), l = L / n; for (let i = 0; i < n; i++) { const s = (i + 0.5) / n, u = u0 + (u1 - u0) * s, v = v0 + (v1 - v0) * s; K.box(u, dy, v, l + 0.2, h, t, mul(c, i % 2 ? 0.97 : 1), 0, a); for (let m = 0; m < 3; m++) { const g = (i + (m + 0.5) / 3) / n; K.box(u0 + (u1 - u0) * g, dy + h, v0 + (v1 - v0) * g, l / 5, 1.5, t * 0.5, mul(c, 0.94), 0, a); } } };
  // a storeyed building: ledges, rows of arched windows on the front and back, a parapet
  K.hall = (u, dy, v, w, h, d, c, o) => { o = o || {}; K.box(u, dy - 1, v, w, h + 1, d, c); const F = Math.max(1, Math.round(h / 5)), n = Math.min(12, Math.max(1, Math.floor(w / (o.gap || 6)))); for (let i = 1; i <= F; i++) K.box(u, dy + h * i / F - 0.4, v, w + 1, 0.5, d + 1, mul(c, 0.86)); for (let i = 0; i < F; i++) for (let j = 0; j < n; j++) for (const s of o.back ? [1, -1] : [1]) K.arch(u + (j - (n - 1) / 2) * w / n, dy + h * i / F + 0.5, v + s * (d / 2 + 0.05), Math.min(3, w / n * 0.5), h / F * 0.62, c); };
  K.flag = (u, dy, v, h, c) => { K.box(u, dy, v, 0.25, h, 0.25, [0.7, 0.7, 0.7]); const p = T(u, v); put(p[0] + 1.6, Y + dy + h - 2, p[1], 3, 1.8, 0.08, 0, ...(c || [1, 0.5, 0.1]), 3); };
  K.flags = (u0, dy0, v0, u1, dy1, v1, n) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = T(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t); put(p[0], Y + dy0 + (dy1 - dy0) * t - Math.sin(t * Math.PI) * 1.6, p[1], 1.1, 0.9, 0.05, q.f + Math.atan2(v1 - v0, u1 - u0), ...ST_FLAGS[i % 5], 3); } };
  K.house = (u, v, fl, turn) => { const p = T(u, v); stHouse(put, p[0], p[1], q.town, fl, q.f + (turn || 0), rnd); };
  K.nagara = (u, dy, v, w, h, st, sp, halls) => { const p = T(u, v); nagara(put, p[0], Y + dy, p[1], q.f, { w, h, stone: st, spire: sp, halls: halls || 1 }); };
  K.gop = (u, v, w, h, paint, turn) => { const p = T(u, v); (paint ? gopuram(put, p[0], Y, p[1], q.f + (turn || 0), w, h, paint) : paintedGopuram(put, p[0], Y, p[1], q.f + (turn || 0), w, h)); };
  K.water = (u, dy, v, w, d) => { const p = T(u, v); put(p[0], Y + dy, p[1], w, 0.12, d, q.f, 0.14, 0.36, 0.42, 0); };
  K.boat = (u, v, c, k, n) => { const p = T(u, v); if (!siteWater(p[0], p[1])) return; const s = k || 1; mdlFor(n || 'boat', p[0], terrainHeight(p[0], p[1]) + (n ? 0.1 : 0.05), p[1], s, s, s, rnd() * 6.28, c, () => put(p[0], terrainHeight(p[0], p[1]) - 0.3, p[1], 2.2 * s, 1.1, 7 * s, 0, ...c, 0)); };
  K.stalls = (n, u0, v0, du) => { for (let i = 0; i < n; i++) { const u = u0 + i * du, y = K.gy(u, v0), c = ST_TOWN.m[i % 6]; K.box(u, y - 0.4, v0, 4, 1.3, 2, [0.5, 0.36, 0.22]); K.box(u, y + 0.9, v0, 3.4, 0.4, 1.6, mul(c, 0.9)); for (const s of [-1, 1]) K.box(u + s * 2, y, v0 + 1, 0.15, 2.6, 0.15, [0.4, 0.3, 0.2]); K.box(u, y + 2.5, v0, 5, 0.7, 3.4, c, 1); } };
  return K;
}
// a tree: broadleaf, palm, pine or a dry thorn bush, drawn as a model when near
function stTree(put, x, z, kind, h, rnd) {
  const y = terrainHeight(x, z), a = rnd() * 6.28;
  if (kind === 'palm') { const H = h * 1.35; mdlFor('palm', x, y - 0.3, z, H * 0.75, H, H * 0.75, a, [0.2, 0.42, 0.15], () => { put(x, y - 0.3, z, 0.5, H * 0.85, 0.5, 0, 0.45, 0.36, 0.25, 0); put(x, y + H * 0.72, z, H * 0.6, H * 0.2, H * 0.6, a, 0.18, 0.40, 0.14, 2); }, true); return; }
  if (kind === 'pine') { const H = h * 1.7; mdlFor('pine', x, y - 0.4, z, H * 0.42, H, H * 0.42, a, [0.09, 0.22, 0.09], () => put(x, y - 0.4, z, H * 0.34, H, H * 0.34, a, 0.07, 0.16, 0.07, 2), true); return; }
  const dry = kind === 'bush', H = dry ? 2.2 + rnd() * 2 : h, c = dry ? [0.36, 0.38, 0.17] : [0.10 + rnd() * 0.07, 0.26 + rnd() * 0.08, 0.08];
  mdlFor('tree', x, y - 0.4, z, H * 0.95, H, H * 0.95, a, c, () => { put(x, y - 0.4, z, 0.5, H * 0.45, 0.5, 0, 0.35, 0.25, 0.15, 0); put(x, y + H * 0.25, z, H * 0.6, H * 0.65, H * 0.6, a, ...c, 2); }, true);
}
// one house of a town: flat roofs on the plains and in the desert, slate in the hills, thatch in the delta
function stHouse(put, x, z, town, fl, rot, rnd) {
  const y = terrainHeight(x, z), C = ST_TOWN[town] || ST_TOWN.m, c = C[(rnd() * C.length) | 0], pitched = town === 'h' || town === 't', w = 6 + rnd() * 5, d = 6 + rnd() * 3, h = 3.2 * fl + 0.4;
  mdlFor(houseKind(fl > 1, x, z), x, y - 0.8, z, w, h + 0.8, d, rot, c, () => put(x, y - 0.8, z, w, h + 0.8, d, rot, ...c, 0), true);
  if (pitched) { const rc = town === 'h' ? [0.32, 0.36, 0.38] : [0.62, 0.50, 0.28], rh = 1.8 + rnd(); mdlFor('roof', x, y + h, z, w * 1.16, rh, d * 1.14, rot, rc, () => put(x, y + h, z, w * 1.16, rh, d * 1.14, rot, ...rc, 1), true); }
  else put(x, y + h, z, w + 0.3, 0.6, d + 0.3, rot, c[0] * 0.86, c[1] * 0.86, c[2] * 0.86, 0);
}
const stTreeKind = q => { const a = q.lat, c = CIRC_GROUND[q.ground]; return c === 's' || c === 'd' || c === 'q' || (c === 'e' && a > 22) ? 'bush' : q.town === 'h' && a > 22 ? 'pine' : c === 'k' && a > 30 ? '' : (a < 14.5 || q.town === 't' && a < 23) ? 'palm' : 'tree'; };   // what grows there

// waterfalls: [streams, width, drops, height, rock, ice]
const ST_FALLS = { 'Nohkalikai Falls': [1, 5, 1], 'Seven Sisters Falls': [7, 4, 1], 'Athirappilly Falls': [4, 12, 1, 44, [0.27, 0.25, 0.23]], 'Raneh Falls': [5, 5, 1, 40, [0.62, 0.40, 0.36]], 'Kempty Falls': [1, 7, 3], 'Kovai Kutralam Falls': [1, 8, 3, 64], 'Pykara Falls': [1, 14, 4, 52], 'Attukad Waterfalls': [1, 7, 4], 'Duchess Falls': [1, 5, 3], 'Panchpula': [5, 2.4, 2, 50], 'Saptakund Falls': [1, 6, 4, 70, [0.40, 0.36, 0.30]], 'Abbey Falls': [2, 8, 2, 50], 'Nuranang Falls': [1, 12, 1], 'Malshej Ghat': [5, 3, 2], 'Lakkam Waterfalls': [1, 9, 2, 40], 'Bhagsu Waterfall': [1, 5, 2, 56, [0.40, 0.41, 0.43]], 'Bee Falls': [1, 8, 1, 50, [0.52, 0.38, 0.28]], 'Apsara Vihar': [1, 9, 1, 28, [0.52, 0.38, 0.28]], 'Pandav Falls': [2, 5, 1, 44, [0.46, 0.36, 0.28]], 'Menal': [2, 6, 1, 56, [0.50, 0.42, 0.34]], 'Corbett Falls': [1, 7, 1, 40], 'Drung Waterfall': [3, 5, 1, 60, [0.46, 0.48, 0.5], 'ice'], 'Iruppu Falls': [1, 7, 3, 70], 'Bear Shola Falls': [1, 4, 2, 46], 'Lingmala Falls': [1, 5, 1, 80], 'Zarwani Waterfall': [1, 10, 2, 34], 'Zenith Waterfall': [1, 5, 2, 54], 'Chadwick Falls': [1, 4, 2], 'Ban Jhakri Falls': [1, 4, 2, 46], 'Kakochang Waterfall': [2, 6, 3, 60] };
const STOP_BUILD = {
  fort(K) {
    const q = K.q, c = q.town === 'b' ? [0.72, 0.48, 0.36] : q.town === 'w' ? ST_COL.g : K.col, N = 13, R = 92;
    for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * 6.2832 + Math.PI / 2, b = a + 6.2832 / N, r1 = R * (0.92 + 0.1 * Math.sin(i * 2.1)), r2 = R * (0.92 + 0.1 * Math.sin(((i + 1) % N) * 2.1)), u = Math.cos(a) * r1, v = Math.sin(a) * r1; K.tower(u, -5, v, 6.5, 22, c); if (i < N - 1) K.wall(u, v, Math.cos(b) * r2, Math.sin(b) * r2, -5, 17, 4, c); }
    K.box(0, 11, R * 0.9, 24, 5, 9, c); for (const s of [-1, 1]) { K.box(s * 10, -4, R * 0.9, 7, 20, 11, mul(c, 1.04)); K.chh(s * 10, 16, R * 0.9, 5, c); }   // the gate
    K.hall(0, 0, -38, 74, 22, 22, mul(c, 1.05)); K.hall(-38, 0, -2, 26, 15, 30, c); K.hall(40, 0, -6, 24, 18, 34, mul(c, 0.96));
    for (const u of [-34, -12, 12, 34]) K.chh(u, 22, -38, 6, mul(c, 1.05)); for (const s of [-1, 1]) { K.box(s * 22, 8, -26, 5, 12, 4, mul(c, 1.1)); K.dome(s * 22, 20, -26, 2.8, 2.6, mul(c, 1.08), 0.15); }
    K.chh(-38, 15, 6, 6, c); K.chh(40, 18, 4, 6, c); K.flag(0, 22, -38, 11);
  },
  towerfort(K) {   // Chittorgarh: the fort with its Tower of Victory, nine storeys
    STOP_BUILD.fort(K); const c = mul(K.col, 1.03); K.box(0, -0.5, 26, 16, 2.4, 16, mul(c, 0.9));
    for (let i = 0; i < 9; i++) { const w = 9.5 - i * 0.45 + (i > 6 ? 1 : 0); K.box(0, 1.9 + i * 4, 26, w, 3.6, w, c); K.box(0, 5.2 + i * 4, 26, w + 1.8, 0.6, w + 1.8, mul(c, 0.84)); K.arch(0, 2.6 + i * 4, 26 + w / 2, 2, 2.4, c); } K.dome(0, 37.9, 26, 4, 3.4, c, 0.1);
  },
  gatefort(K) {   // Fatehpur Sikri: the Buland Darwaza over its steps, the courtyard mosque and Salim Chishti's white tomb
    const c = K.col; for (let i = 0; i < 8; i++) K.box(0, -6 + i * 0.9, 106 - i * 2.2, 46, 6, 3, mul(c, 1.05 - (i % 2) * 0.05));
    for (const s of [-1, 1]) { K.box(s * 14, 0, 76, 10, 34, 16, c); K.wall(s * 19, 72, s * 80, 72, -2, 11, 4, c); K.wall(s * 80, 72, s * 80, -60, -2, 11, 4, c); K.wall(s * 80, -60, 0, -60, -2, 11, 4, c); }
    K.box(0, 24, 76, 19, 14, 14, c); K.box(0, 0, 70, 19, 24, 1, mul(c, 0.4)); for (let i = -4; i <= 4; i++) K.chh(i * 4.2, 38, 76, 3, c, MARBLE); for (const s of [-1, 1]) K.chh(s * 15, 34, 76, 5, c, MARBLE);
    K.hall(0, 0, -50, 90, 13, 16, c); K.dome(0, 13, -50, 10, 11, MARBLE, 0.15); for (const s of [-1, 1]) K.dome(s * 28, 13, -50, 6, 7, MARBLE, 0.15);
    K.box(-24, -0.5, 8, 16, 7, 16, MARBLE); K.box(-24, 6.5, 8, 20, 0.6, 20, MARBLE); K.dome(-24, 7, 8, 5, 5, MARBLE, 0.1);
    for (let i = 0; i < 5; i++) { const w = 22 - i * 4; K.box(34, i * 5, 0, w, 0.8, w, mul(c, 1.05)); for (const a of [-1, 1]) for (const b of [-1, 1]) K.box(34 + a * w * 0.42, i * 5 - 4.4, b * w * 0.42, 0.9, 4.6, 0.9, c); } K.chh(34, 20.8, 0, 4, c);   // Panch Mahal
  },
  flatfort(K) {
    const c = K.col, A = 96, B = 74, H = 15;
    for (const s of [-1, 1]) { K.wall(s * A, -B, s * A, B, -2, H, 5, c); K.wall(-A, -B * 1, 0, -B, -2, s > 0 ? H : 0.1, 5, c); K.wall(s * 14, B, s * A, B, -2, H, 5, c); }
    K.wall(0, -B, A, -B, -2, H, 5, c);
    for (const a of [-1, 0, 1]) for (const b of [-1, 1]) if (a || b < 0) { K.tower(a * A, -2, b * B, 9, 20, c); K.chh(a * A, 20, b * B, 7, c, K.q.town === 'r' ? MARBLE : c); }
    for (const s of [-1, 1]) { K.tower(s * 14, -2, B, 8, 24, mul(c, 1.04)); K.chh(s * 14, 24, B, 6, c, MARBLE); } K.box(0, 13, B, 22, 8, 8, c); K.arch(0, 13.5, B + 4, 4, 5, c);
    K.hall(-30, 0, -44, 60, 13, 18, mul(c, 1.06)); K.hall(42, 0, -30, 26, 10, 36, K.q.town === 'r' ? MARBLE : mul(c, 1.1)); for (const s of [-1, 1]) K.chh(-30 + s * 24, 13, -44, 5, c); K.dome(42, 10, -30, 6, 7, MARBLE, 0.2);
    K.water(10, 0.05, 20, 14, 44); for (let i = 0; i < 10; i++) K.tree(-40 + (i % 5) * 18, i < 5 ? 4 : 38, i % 2 ? 'tree' : stTreeKind(K.q) || 'tree', 6);
  },
  shorefort(K) {
    const c = K.col, A = 58; for (const s of [-1, 1]) { K.wall(s * A, -44, s * A, 44, -4, 13, 6, c); K.wall(-A, -44, A, -44, -4, s > 0 ? 13 : 0.1, 6, c); K.wall(s * 8, 44, s * A, 44, -4, 13, 6, c); for (const b of [-1, 1]) K.tower(s * A, -4, b * 44, 9, 15, c); }
    K.box(0, 7, 44, 18, 5, 8, c); K.oct(10, -1, -12, 5, 22, MARBLE); K.oct(10, 5, -12, 5.2, 5, [0.85, 0.2, 0.15]); K.oct(10, 14, -12, 5.2, 4, [0.85, 0.2, 0.15]); K.box(10, 21, -12, 6, 4, 6, [0.35, 0.5, 0.6]); K.box(10, 25, -12, 7, 3, 7, [0.6, 0.15, 0.1], 2);
    K.hall(-28, 0, -18, 28, 7, 14, mul(c, 1.1)); for (let i = 0; i < 6; i++) K.box(-45 + i * 18, 9, -42, 1, 1, 5, [0.15, 0.15, 0.16]);   // old guns on the wall
  },
  jail(K) { K.win = 1;   // the Cellular Jail: long wings of cells round a central watchtower
    const c = [0.84, 0.66, 0.46]; K.oct(0, -1, 0, 9, 26, c); K.dome(0, 25, 0, 8, 6, [0.6, 0.3, 0.22]); for (const a of [-0.9, 0, 0.9]) { const s = Math.sin(a + Math.PI), k = Math.cos(a + Math.PI); K.box(s * 50, -1, k * 50, 11, 13, 80, c, 0, -a); K.box(s * 50, 12, k * 50, 13, 3, 82, [0.55, 0.28, 0.2], 0, -a); for (let i = 0; i < 12; i++) { const t = 16 + i * 6; for (let l = 0; l < 3; l++) K.box(s * t + k * 5.6, 1 + l * 4, k * t - s * 5.6, 0.5, 2.6, 2, [0.16, 0.12, 0.1], 0, -a); } }
    K.hall(0, 0, 70, 46, 11, 12, mul(c, 1.06)); for (const s of [-1, 1]) K.tower(s * 25, -1, 70, 5, 16, c); K.box(-34, -0.5, 30, 4, 12, 4, MARBLE, 2); K.box(34, -0.5, 30, 10, 1, 10, MARBLE);
  },
  palace(K) {
    const q = K.q, c = K.col, big = /Umaid|Rashtrapati/.test(q.name), long = /City Palace/.test(q.name);
    K.box(0, -2, -10, 150, 2.6, 70, mul(c, 0.86));
    K.hall(0, 0.6, -18, 46, 22, 30, c); for (const s of [-1, 1]) { K.hall(s * 46, 0.6, -18, 46, 15, 24, mul(c, 0.98)); K.hall(s * 66, 0.6, 2, 18, 18, 22, c); K.chh(s * 66, 18.6, 2, 8, c); K.chh(s * 30, 15.6, -10, 5, c); K.chh(s * 18, 22.6, -8, 6, c); }
    if (big) { K.oct(0, 22.6, -18, 13, 12, mul(c, 0.97)); K.dome(0, 34.6, -18, 13, 15, q.town === 'r' ? [0.42, 0.40, 0.38] : c); } else if (q.town === 'r') { K.box(0, 22.6, -18, 34, 12, 30, [0.55, 0.22, 0.16], 1); } else { K.dome(0, 22.6, -18, 9, 10, c, 0.15); for (const s of [-1, 1]) K.dome(s * 46, 15.6, -18, 5, 6, c, 0.15); }
    if (long) for (let i = 0; i < 6; i++) { K.tower(-62 + i * 25, 0, -36, 6, 26 + (i % 2) * 5, c); K.dome(-62 + i * 25, 27.6 + (i % 2) * 5, -36, 5, 5, c, 0.1); }
    K.water(0, 0.05, 52, 12, 46); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) if (i % 2) K.tree(s * 18, 30 + i * 6, 'tree', 6); else K.mdl('cypress', s * 18, -0.2, 30 + i * 6, 3, 8, 3, [0.10, 0.25, 0.10]);
    for (let i = 0; i < 9; i++) K.box(-6 + (i % 3) * 6, 0.6, 1.5 + (i / 3 | 0) * 1.2 - 2, 5.6, 1.4 - (i / 3 | 0) * 0.45, 1.3, mul(c, 1.02));
  },
  shippalace(K) {   // Jahaz Mahal: a long low hall on a spit between two waters
    const c = K.col; K.box(0, -2, 80, 26, 3.4, 170, mul(c, 0.85)); K.box(0, 1.4, 60, 18, 11, 110, c); K.box(0, 12.4, 60, 20, 1, 112, mul(c, 0.88)); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) K.arch(s * 9.1, 2, 10 + i * 9, 4, 7, c, Math.PI / 2); for (const v of [10, 60, 110]) { K.chh(0, 13.4, v, 9, c); } for (const s of [-1, 1]) K.boat(s * 60, -20, [0.5, 0.35, 0.2]);
  },
  lakepalace(K) {
    const q = K.q, c = q.town === 'p' ? [0.88, 0.66, 0.46] : ST_COL.w, L = 225;
    K.box(0, -3, 0, 78, 5, 60, mul(c, 0.84)); K.hall(0, 2, 0, 66, 12, 46, c, { back: 1 }); K.hall(0, 14, 0, 34, 6, 24, mul(c, 1.02)); for (const a of [-1, 1]) for (const b of [-1, 1]) { K.tower(a * 33, -2, b * 23, 5, 17, c); K.chh(a * 33, 16.6, b * 23, 7, c); } K.chh(0, 20, 0, 9, c, q.town === 'p' ? c : MARBLE); for (let i = 0; i < 6; i++) K.tree(-20 + i * 8, i % 2 ? 17 : -17, 'tree', 5);
    for (let i = 0; i < 6; i++) K.box(0, -1 + i * 0.35, L - 12 + i * 3, 120, 0.8, 3.2, [0.84, 0.76, 0.64]);   // the ghat on the shore
    for (const s of [-1, 1]) { K.chh(s * 46, 1.2, L + 8, 7, c); K.chh(s * 62, 1.2, L + 4, 5, c); } for (let i = 0; i < 9; i++) K.boat(-110 + i * 27, 90 + (i % 3) * 35, ST_TOWN.m[i % 6]);
  },
  buddhalake(K) {
    const c = [0.90, 0.89, 0.85]; K.box(0, -2, 0, 40, 4, 40, [0.5, 0.48, 0.45]); K.oct(0, 2, 0, 9, 4, c); stBuddha(K, 0, 6, 0, 1.25, c); for (let i = 0; i < 6; i++) K.box(0, -1 + i * 0.35, 213 + i * 3, 150, 0.8, 3.2, [0.8, 0.78, 0.74]); for (let i = 0; i < 12; i++) K.boat(-130 + i * 24, 80 + (i % 4) * 30, ST_TOWN.m[i % 6], 1, i % 4 === 0 ? 'launch' : ''); for (let i = 0; i < 14; i++) K.tree(-110 + i * 17, 246, 'palm', 8);
  },
  lake(K) {
    const q = K.q, c = [0.84, 0.75, 0.62], L = 185, wild = !/Pushkar|Gadisar|Vandiyur|Ramkund|Gopi|Fateh|Kotiteertha|Rajsamand|Taj Bawdi/.test(q.name), tk = stTreeKind(q) || 'tree';
    if (!wild) { for (let i = 0; i < 7; i++) K.box(0, -1.2 + i * 0.35, L + 6 + i * 3, 160, 0.9, 3.2, mul(c, i % 2 ? 0.95 : 1)); for (const s of [-1, 1]) { K.chh(s * 62, 1.4, L + 24, 7, K.col); K.chh(s * 40, 1.4, L + 26, 5, K.col); } K.nagara(-92, 0, L + 34, 7, 19, K.col, q.town === 'w' ? [0.96, 0.95, 0.92] : [0.9, 0.5, 0.25]); K.nagara(92, 0, L + 34, 5, 14, K.col, [0.96, 0.6, 0.25]); K.box(0, -2, 0, 18, 3.4, 18, mul(c, 0.9)); K.chh(0, 1.4, 0, 9, K.col); }
    else { K.box(0, -0.6, L - 4, 3, 1, 34, [0.45, 0.34, 0.22]); for (let i = 0; i < 5; i++) K.house(-70 + i * 30, L + 60, 1, 0); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; if (Math.sin(a) < 0.75) K.tree(Math.cos(a) * (L + 45 + (i % 3) * 14), Math.sin(a) * (L + 45 + (i % 4) * 11), tk); } }
    for (let i = 0; i < 9; i++) K.boat(-100 + i * 25, 120 - (i % 3) * 60, ST_TOWN.m[i % 6]);
  },
  ghat(K) {   // steps down to the water, wherever it is from here, with bathing kiosks, shrines and boats
    let a = -Math.PI / 2, bw = -1; for (let i = 0; i < 24; i++) { let w = 0; for (let r = 70; r < 330; r += 20) { const p = K.T(Math.cos(i * 0.2618) * r, Math.sin(i * 0.2618) * r); if (siteWater(p[0], p[1])) w++; } if (w > bw) { bw = w; a = i * 0.2618; } }
    let e = 60; for (; e < 320; e += 4) { const p = K.T(Math.cos(a) * e, Math.sin(a) * e); if (siteWater(p[0], p[1])) break; } if (e >= 320) e = 80;
    const ca = Math.cos(a), sa = Math.sin(a), at = (t, o) => [ca * o - sa * t, sa * o + ca * t], st = [0.84, 0.74, 0.60], lo = K.gy(...at(0, e + 8));
    for (let i = 0; i < 9; i++) for (let j = -3; j <= 3; j++) { const [u, v] = at(j * 22, e + 8 - i * 3); K.box(u, lo - 1.5, v, 3.1, 1.6 + i * 0.36, 22.2, mul(st, i % 2 ? 0.94 : 1), 0, a); }
    for (const t of [-66, -40, 40, 66]) { const [u, v] = at(t, e - 26); K.chh(u, Math.max(K.gy(u, v), lo + 2.2), v, 6, K.col, [0.95, 0.6, 0.25]); } for (const t of [-84, 84]) { const [u, v] = at(t, e - 34); K.nagara(u, K.gy(u, v), v, 6, 17, K.col, t < 0 ? [0.96, 0.95, 0.92] : [0.96, 0.58, 0.25]); }
    for (let i = 0; i < 12; i++) { const [u, v] = at(-100 + i * 18, e + 26 + (i % 3) * 16); K.boat(u, v, ST_TOWN.m[i % 6]); if (i < 9) { const [x, z] = at(-60 + i * 15, e - 20), c = ST_TOWN.m[(i * 5) % 6], y = K.gy(x, z); K.box(x, y, z, 0.12, 2.6, 0.12, [0.5, 0.4, 0.3]); K.box(x, y + 2.2, z, 3.6, 0.9, 3.6, c, 2); } } K.nagara(0, 0, -20, 8, 24, K.col, [0.95, 0.93, 0.88], 2); K.stalls(5, -22, 30, 9);
  },
  wetland(K) {
    const L = 190, rd = [0.42, 0.50, 0.20], tk = stTreeKind(K.q) || 'bush'; for (let i = 0; i < 90; i++) { const a = K.rnd() * 6.283, r = L * (0.72 + K.rnd() * 0.35), u = Math.cos(a) * r, v = Math.sin(a) * r; if (v > L * 0.85 && Math.abs(u) < 40) continue; K.box(u, K.gy(u, v) - 0.4, v, 2 + K.rnd() * 3, 1.6 + K.rnd(), 2 + K.rnd() * 3, mul(rd, 0.8 + K.rnd() * 0.4), 2, a); }
    for (let i = 0; i < 70; i++) { const a = K.rnd() * 6.283, r = L * Math.sqrt(K.rnd()) * 0.8, u = Math.cos(a) * r, v = Math.sin(a) * r; K.mdl('flamingo', u, K.gy(u, v) - 0.25, v, 1, 1, 1, WHITE3, a); }
    stHide(K, 0, L + 28); K.box(0, -0.5, L - 2, 2.6, 1, 40, [0.45, 0.34, 0.22]); for (let i = 0; i < 14; i++) { const a = -0.4 - i * 0.2; K.tree(Math.cos(a) * 240, Math.sin(a) * 240, tk); }
  },
  dam(K) {
    const c = [0.72, 0.70, 0.66], F = 84;   // a broad dam: the lake laps its back, the face drops to the river bed
    K.box(0, -46, F / 2 - 4, 270, 50.5, F, c); for (const s of [-1, 1]) K.box(0, 4.5, F / 2 - 4 + s * (F / 2 - 1), 268, 1.2, 0.6, mul(c, 1.1)); K.box(0, 4.5, 16, 268, 0.06, 9, [0.24, 0.24, 0.25]);
    for (let i = -6; i <= 6; i++) { K.box(i * 14, -46, F - 2, 3, 59, 9, mul(c, 1.06)); if (i < 6) { K.box(i * 14 + 7, -7, F - 3.6, 10.4, 11, 1.2, [0.28, 0.40, 0.48]); if (i % 3 === 0) { K.box(i * 14 + 7, -46, F - 2.6, 9, 42, 3, [0.92, 0.96, 0.98]); K.box(i * 14 + 7, K.gy(i * 14 + 7, F + 14) - 1, F + 12, 15, 9, 24, [0.95, 0.97, 0.99], 2); } } } K.box(0, 13, F - 2, 180, 1.2, 4, mul(c, 0.8)); K.water(0, K.gy(0, 150) + 0.6, 148, 50, 90); for (let i = 0; i < 12; i++) K.tree(-66 + (i % 2) * 132, 100 + i * 10, 'tree'); K.boat(-30, -60, [0.9, 0.9, 0.9], 1, 'launch');
  },
  haveli(K) {
    const c = K.col; for (let i = 0; i < 5; i++) { const u = -52 + i * 26, h = 15 + (i % 2) * 5; K.hall(u, 0, -20, 24, h, 18, mul(c, 0.95 + (i % 3) * 0.04), { gap: 4.4 }); for (let s = -1; s <= 1; s++) { K.box(u + s * 7, h * 0.45, -10, 4.6, h * 0.34, 3, mul(c, 1.08)); K.dome(u + s * 7, h * 0.79, -10, 2.3, 1.8, mul(c, 1.05), 0.15); } K.chh(u, h, -20, 5, c); }
    for (let i = 0; i < 14; i++) K.house(-91 + (i % 7) * 30, i < 7 ? -58 : 60, 2 + (i % 2), 0); for (const s of [-1, 1]) { K.box(s * 9, -0.5, 88, 4, 13, 5, c); K.chh(s * 9, 12.5, 88, 4, c); } K.box(0, 9, 88, 15, 4, 4, c); K.stalls(5, -40, 24, 9); K.stalls(4, 14, 24, 9);
  },
  market(K) { K.win = 1;
    const C = ST_TOWN.m; for (let i = 0; i < 18; i++) { const s = i < 9 ? -1 : 1, v = -92 + (i % 9) * 21, h = 7 + ((i * 7) % 4) * 3, c = C[(i * 5) % 6]; K.box(s * 17, -1, v, 13, h + 1, 19, c); K.box(s * 17, h, v, 14, 0.7, 20, mul(c, 0.8)); K.box(s * 10, 3, v, 3, 0.3, 17, C[(i * 3 + 1) % 6], 0); K.box(s * 10.4, 4.2, v, 0.3, 1.6, 12, C[(i + 2) % 6]); for (let w = 0; w < 3; w++) K.box(s * 10.4, 6.2, v - 6 + w * 6, 0.4, 1.8, 1.6, [0.2, 0.24, 0.3]); } K.stalls(6, -8, 100, 5); for (const v of [-60, -18, 24, 66]) K.flags(-10, 9, v, 10, 9, v, 12);
    if (/Film/.test(K.q.name)) { K.hall(0, 0, -112, 60, 18, 10, [0.95, 0.9, 0.8]); K.dome(0, 18, -112, 8, 8, [0.4, 0.6, 0.7]); } for (let i = 0; i < 8; i++) K.house(i < 4 ? -48 : 48, -70 + (i % 4) * 42, 2, 1.57);
  },
  village(K) {
    const q = K.q, hut = q.town === 't', dry = /Banni/.test(q.name); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 24 + (i / 26) * 78, u = Math.cos(a) * r, v = Math.sin(a) * r; if (Math.abs(u) < 10 && v > 0) continue; if (dry) { K.oct(u, -0.5, v, 3.2, 3.2, [0.82, 0.62, 0.44]); K.box(u, 2.7, v, 8.4, 3.8, 8.4, [0.70, 0.56, 0.32], 2, a); } else K.house(u, v, hut ? 1 : 1 + (i % 2), a); }
    K.oct(0, -0.4, 0, 5, 1.2, [0.75, 0.7, 0.62]); K.tree(0, 0, 'tree', 13); if (q.lat > 31.5 && q.lon > 77) { for (let i = 0; i < 3; i++) K.mdl('stupa', 22 + i * 8, -0.3, 48, 5, 8, 5, [0.95, 0.94, 0.9]); K.flags(-20, 6, 30, 20, 6, 46, 26); } else K.nagara(-26, 0, 22, 4.5, 12, [0.95, 0.9, 0.82], [1, 0.55, 0.2]);
    if (/Raipur|Majuli|Kuttanad|Gosaba|Banni/.test(q.name)) for (let i = 0; i < 4; i++) K.mdl('cart', 30 - i * 7, 0, 70, 1, 1, 1, [0.6, 0.4, 0.22], 0.4);
  },
  towers(K) { K.win = 1;
    const sea = /Marine/.test(K.q.name); for (let i = 0; i < 13; i++) { const a = -1.3 + i * 0.216, R = 105, u = Math.sin(a) * R, v = 50 - Math.cos(a) * R, h = sea ? 20 + (i % 4) * 4 : 45 + ((i * 37) % 60), c = sea ? ST_TOWN.m[i % 6] : [0.40 + (i % 3) * 0.1, 0.56 + (i % 4) * 0.06, 0.72]; K.box(u, -1, v, 17, h, 15, c, 0, -a); for (let l = 1; l < h / 5; l++) K.box(u, l * 5, v, 17.5, 0.5, 15.5, sea ? mul(c, 0.75) : [0.82, 0.84, 0.86], 0, -a); if (!sea && i % 3 === 0) K.box(u, h, v, 6, 5, 6, [0.8, 0.8, 0.82], 0, -a); }
    for (let i = 0; i < 12; i++) { const a = -1.2 + i * 0.218; K.tree(Math.sin(a) * 78, 50 - Math.cos(a) * 78, sea ? 'palm' : 'tree', 8); K.box(Math.sin(a) * 70, 0, 50 - Math.cos(a) * 70, 0.25, 8, 0.25, [0.4, 0.4, 0.42]); K.box(Math.sin(a) * 70, 8, 50 - Math.cos(a) * 70, 1, 0.5, 1, [1, 0.9, 0.6]); }
    if (!sea) { K.water(0, 0.05, 10, 30, 16); K.box(0, 0.1, 10, 2, 5, 2, [0.9, 0.95, 1], 2); }
  },
  temple(K) {
    const q = K.q, n = q.name, st = K.col, sp = q.town === 'm' ? [0.95, 0.58, 0.28] : q.town === 'r' ? [0.72, 0.38, 0.26] : q.town === 'g' ? mul(st, 0.95) : [0.97, 0.96, 0.92], big = /Jagannath|Lingaraj|Akshardham|Prem|Dwarkadhish|Naulakha|Janmabhoomi|Gangasagar|Shirdi|Siddhi/.test(n);
    K.box(0, -1.5, 0, 96, 2.1, 92, mul(st, 0.84)); for (const s of [-1, 1]) { K.wall(s * 46, -44, s * 46, 44, 0.6, 4.5, 1.6, mul(st, 0.92)); K.wall(s * 8, 44, s * 46, 44, 0.6, 4.5, 1.6, mul(st, 0.92)); K.nagara(s * 30, 0.6, -26, 5, 13, st, sp); K.nagara(s * 30, 0.6, 18, 4.5, 12, st, sp); } K.wall(-46, -44, 46, -44, 0.6, 4.5, 1.6, mul(st, 0.92));
    K.nagara(0, 0.6, big ? -20 : -12, big ? 15 : 10, big ? 46 : 27, st, sp, big ? 3 : 2); for (const s of [-1, 1]) { K.box(s * 6, 0.6, 45, 4, 11, 5, mul(st, 1.02)); } K.box(0, 10, 45, 16, 4, 5, sp); K.box(0, 14, 45, 10, 4, 5, sp, 2);
    if (/Harsiddhi|Mangeshi/.test(n)) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) K.oct(s * 16, 0.8 + i * 2.2, 30, 3 - i * 0.22, 2.1, n === 'Mangeshi Temple' ? MARBLE : [0.5, 0.3, 0.22]);   // lamp towers
    K.stalls(4, -44, 60, 9); K.stalls(4, 17, 60, 9); for (let i = 0; i < 8; i++) K.tree(i < 4 ? -62 : 62, -36 + (i % 4) * 24, stTreeKind(q) || 'tree', 8);
  },
  jain(K) {
    const st = mul(K.col, 1.02); K.box(0, -1.5, 0, 110, 3, 80, mul(st, 0.86)); for (let i = 0; i < 9; i++) for (const v of [-34, 34]) if (v < 0 || i !== 4) K.nagara(-48 + i * 12, 1.5, v - 2, 3.4, 8, st, st); for (const u of [-34, 0, 34]) K.nagara(u, 1.5, -10, u ? 8 : 11, u ? 20 : 29, st, mul(st, 0.98), u ? 1 : 2); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) K.box(s * 5, 1.5, 12 + i * 2.6, 0.8, 5, 0.8, st); K.box(0, 6.5, 21, 13, 1, 22, st); K.dome(0, 7.5, 21, 5, 3.5, st); for (let i = 0; i < 10; i++) K.tree(-65 + i * 14, -58, stTreeKind(K.q) || 'tree', 9);
  },
  keralatemple(K) {
    const w = [0.95, 0.92, 0.84], t = [0.52, 0.26, 0.18]; for (const s of [-1, 1]) { K.box(s * 34, -1, 0, 5, 5, 74, w); K.box(s * 34, 4, 0, 8, 3, 76, t, 0); K.box(s * 21, -1, 38, 24, 5, 5, w); K.box(s * 21, 4, 38, 26, 2.6, 8, t, 1); } K.box(0, -1, -38, 66, 5, 5, w); K.box(0, 4, -38, 70, 2.6, 8, t, 1);
    K.oct(0, -0.5, -8, 9, 5.5, w); K.box(0, 5, -8, 24, 7, 24, t, 2); K.box(0, 11.6, -8, 1, 2.4, 1, GOLDM, 2); for (let i = 0; i < 3; i++) { K.box(0, 4 + i * 4.4, 38, 18 - i * 4, 3, 10 - i * 2, w); K.box(0, 7 + i * 4.4, 38, 21 - i * 4, 2, 13 - i * 2, t, 1); } K.box(0, 0, 22, 0.8, 18, 0.8, GOLDM); K.box(0, -0.5, 14, 3, 4, 3, [0.3, 0.28, 0.25]); K.water(62, 0.05, 0, 34, 34); for (let i = 0; i < 18; i++) K.tree(Math.cos(i * 0.35) * (54 + (i % 3) * 8), Math.sin(i * 0.35) * 60, 'palm', 10);
  },
  gopuram(K) {
    const q = K.q, gold = /Tirumala/.test(q.name), paint = q.town === 'g' ? [0.86, 0.74, 0.52] : q.town === 'w' ? [0.95, 0.93, 0.88] : null, p = K.T(0, 0), tall = /Tiruchendur|Srikalahasti|Padmana/.test(q.name);
    dravidian(K.put, p[0], K.Y, p[1], q.f, { L: 130, W: 96, wall: 8, g1w: tall ? 27 : 21, g1h: tall ? 46 : 34, paint: paint || [0.9, 0.6, 0.4], side: !gold, goldVimana: gold }); if (!paint) { K.gop(-30, 78, 14, 24, null); } K.water(74, 0.05, 10, 34, 46); for (const s of [-1, 1]) { K.box(74 + s * 18, -0.4, 10, 2, 1, 48, [0.75, 0.68, 0.58]); K.box(74, -0.4, 10 + s * 24, 36, 1, 2, [0.75, 0.68, 0.58]); } K.box(74, 0, 10, 6, 5, 6, [0.8, 0.72, 0.6]); K.box(74, 5, 10, 7, 4, 7, [0.9, 0.7, 0.4], 2); K.stalls(7, -50, 88, 8);
  },
  rocktemple(K) {
    const q = K.q, r = ST_ROCK[q.town] || ST_ROCK.g, kai = /Kailasa/.test(q.name); stCliff(K, r, kai ? 120 : 90, 40); if (kai || /Bhojpur/.test(q.name)) { K.box(0, -1, 10, 34, 7, 56, mul(r, 1.05)); for (let i = 0; i < 4; i++) K.box(0, 6 + i * 6, -6, 24 - i * 5, 6, 24 - i * 5, mul(r, 1.12 - i * 0.02)); K.box(0, 30, -6, 8, 5, 8, mul(r, 1.1), 2); K.box(0, 6, 24, 16, 8, 18, mul(r, 1.1)); for (const s of [-1, 1]) { K.box(s * 22, -0.5, 30, 3, 17, 3, mul(r, 1.05)); K.box(s * 26, -0.5, 14, 4, 4.5, 7, mul(r, 0.9)); } } else { K.gop(0, 26, 22, 34, null); K.box(0, -1, -6, 34, 10, 44, [0.72, 0.64, 0.54]); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) K.box(s * 14, -0.5, 24 + i * 5, 1.2, 8, 1.2, [0.78, 0.7, 0.6]); } K.stalls(6, -24, 70, 9);
  },
  hilltemple(K) {
    const q = K.q, ass = /Kamakhya/.test(q.name), st = q.town === 'm' ? [0.94, 0.86, 0.72] : K.col, south = q.lat < 14; K.box(0, -2, 0, 66, 2.6, 60, mul(st, 0.86));
    if (south) { K.gop(0, 22, 18, 26, null); K.box(0, 0.6, -8, 22, 8, 26, [0.78, 0.7, 0.6]); K.box(0, 8.8, -12, 10, 5, 10, GOLDM); K.box(0, 13.8, -12, 8, 5, 8, GOLDM, 2); } else if (ass) { K.oct(0, 0.6, -8, 9, 7, [0.62, 0.5, 0.42]); K.dome(0, 7.6, -8, 9.4, 14, [0.66, 0.40, 0.28]); K.box(0, 0.6, 12, 13, 6, 22, [0.62, 0.5, 0.42]); K.box(0, 6.8, 12, 15, 4, 24, [0.6, 0.3, 0.22], 1); } else { K.nagara(0, 0.6, -8, 9, 25, st, q.town === 'g' ? mul(st, 0.95) : [0.97, 0.95, 0.9], 2); K.nagara(-22, 0.6, -14, 4.5, 12, st, [1, 0.6, 0.25]); K.nagara(22, 0.6, -14, 4.5, 12, st, [1, 0.6, 0.25]); }
    for (let i = 0; i < 46; i++) { const v = 44 + i * 5, y = K.gy(9, v); K.box(9, y - 1.2, v, 5, 1.6, 5.1, [0.93, 0.91, 0.86]); if (i % 4 === 0) { K.box(12, y, v, 0.3, 3, 0.3, [0.6, 0.5, 0.4]); K.flags(12, y + 3, v, 12, K.gy(0, v + 20) + 3, v + 20, 5); } }   // the white steps up
    K.flag(0, 0, 30, 14); for (let i = 0; i < 6; i++) K.tree(-28 + i * 11, -34, stTreeKind(q) || 'bush', 6);
  },
  dargah(K) {
    const w = ST_COL.w; K.box(0, -1.5, 0, 100, 2.1, 90, [0.86, 0.84, 0.8]); for (const s of [-1, 1]) { K.wall(s * 48, -43, s * 48, 43, 0.6, 6, 2, w); K.wall(s * 10, 43, s * 48, 43, 0.6, 6, 2, w); K.min(s * 10, 43, 2, 24, w, [0.2, 0.55, 0.35]); } K.wall(-48, -43, 48, -43, 0.6, 6, 2, w); K.box(0, 9, 43, 18, 9, 5, [0.2, 0.55, 0.35]); K.box(0, 18, 43, 12, 5, 4, w);
    K.hall(0, 0.6, -8, 22, 9, 22, w, { gap: 5 }); K.dome(0, 9.6, -8, 8, 10, K.q.kind === 'dargah' && /Ajmer/.test(K.q.name) ? GOLDM : MARBLE, 0.2); for (const a of [-1, 1]) for (const b of [-1, 1]) K.chh(a * 10, 9.6, -8 + b * 10, 3, w, GOLDM); K.hall(-30, 0.6, -26, 26, 8, 14, MARBLE); for (let i = -1; i <= 1; i++) K.dome(-30 + i * 8, 8.6, -26, 3, 3.6, MARBLE, 0.2); K.flags(-40, 8, 20, 40, 8, 20, 40); K.stalls(8, -40, 58, 9.5); for (const s of [-1, 1]) { K.oct(s * 24, 0.6, 24, 4, 3.4, [0.42, 0.32, 0.24]); }   // the two great cooking cauldrons
  },
  shoredargah(K) {
    const w = [0.97, 0.96, 0.93]; K.box(0, -2, 0, 78, 2.6, 66, [0.85, 0.83, 0.78]); K.hall(0, 0.6, -6, 26, 10, 22, w, { gap: 5 }); K.dome(0, 10.8, -6, 8, 10, w, 0.2); K.min(26, -18, 2.6, 28, w, w); for (const a of [-1, 1]) for (const b of [-1, 1]) K.chh(a * 34, 0.6, b * 28, 6, w); K.flag(-18, 0.6, 16, 12, [0.15, 0.55, 0.3]); K.stalls(5, -20, 40, 8);
  },
  mosque(K) {
    const c = REDSTONE; K.box(0, -2, 0, 130, 7, 110, mul(c, 0.9)); K.hall(0, 5, -38, 84, 14, 22, c); K.box(0, 5, -26, 20, 20, 5, c); K.arch(0, 6, -23.4, 12, 15, c); for (const u of [-24, 0, 24]) { K.oct(u, 19, -38, u ? 7 : 9, 4, MARBLE); K.dome(u, 23, -38, u ? 8 : 10, u ? 11 : 14, MARBLE, 0.2); } for (const s of [-1, 1]) { K.box(s * 48, 3, -30, 6, 2, 6, c); const p = K.T(s * 48, -30); minaret(K.put, p[0], K.Y + 4, p[1], 2.8, 40, [0.82, 0.62, 0.54], MARBLE); K.box(s * 62, 5, 2, 4, 8, 96, c); K.chh(s * 62, 13, 48, 7, c, MARBLE); K.box(s * 36, 5, 52, 46, 8, 4, c); } K.box(0, 5, 52, 18, 14, 8, c); K.arch(0, 5.5, 56.2, 8, 10, c); K.water(0, 5.05, 10, 16, 14); for (let i = 0; i < 12; i++) K.box(0, -2 + i * 0.55, 66 - i * 0.95, 34, 2, 1.2, mul(c, 1.1));
  },
  gurudwara(K) {
    const w = [0.97, 0.96, 0.93]; for (const s of [-1, 1]) { K.hall(s * 62, 0, 0, 8, 9, 120, w, { gap: 99 }); K.hall(s * 34, 0, 62, 44, 9, 8, w); for (const b of [-1, 1]) K.chh(s * 62, 9, b * 62, 7, w, GOLDM); } K.hall(0, 0, -62, 120, 9, 8, w); K.water(10, 0.1, -10, 96, 84); K.box(10, -0.3, -10, 102, 0.5, 90, MARBLE); K.box(-34, -0.5, 10, 26, 2, 26, MARBLE); K.hall(-34, 1.5, 10, 18, 8, 18, w, { back: 1 }); K.hall(-34, 9.5, 10, 12, 5, 12, GOLDM); K.dome(-34, 14.5, 10, 6, 7, GOLDM, 0.2); for (const a of [-1, 1]) for (const b of [-1, 1]) K.chh(-34 + a * 7, 9.5, 10 + b * 7, 3, w, GOLDM); K.flag(-12, 0, 48, 34, [1, 0.6, 0.1]); K.box(0, 9, 62, 24, 8, 10, w); K.dome(0, 17, 62, 5, 6, GOLDM, 0.2);
  },
  church(K) {
    const n = K.q.name, c = /Shillong/.test(n) ? [0.62, 0.80, 0.90] : /Basilica/.test(n) ? [0.66, 0.40, 0.28] : [0.96, 0.95, 0.92], t = [0.45, 0.22, 0.16]; K.box(0, -1, -14, 18, 15, 50, c); K.box(0, 14, -14, 20, 8, 52, t, 0); K.box(0, 14, -14, 52, 0.01, 1, t); K.box(0, 22, -14, 14, 3, 50, mul(t, 0.9)); K.box(0, -1, 12, 24, 24, 5, c); K.box(0, 23, 12, 13, 5, 4, c); K.box(0, 28, 12, 8, 4, 4, c, 2); for (let l = 0; l < 3; l++) for (const u of [-7, 0, 7]) K.arch(u, 1 + l * 7, 14.6, l || u ? 2.4 : 4, 5, c); for (const s of [-1, 1]) { K.box(s * 14, -1, 10, 7, 30, 7, c); K.box(s * 14, 29, 10, 8, /Shillong/.test(n) ? 14 : 7, 8, /Shillong/.test(n) ? mul(c, 0.8) : t, 2); for (let i = 0; i < 5; i++) K.arch(s * 9.1, 2, -34 + i * 9, 2.4, 7, c, Math.PI / 2); } K.box(0, 32, 12, 0.5, 5, 0.5, MARBLE); K.box(0, 34.6, 12, 2.6, 0.5, 0.5, MARBLE); for (let i = 0; i < 10; i++) K.tree(i < 5 ? -34 : 34, -40 + (i % 5) * 18, stTreeKind(K.q) || 'palm', 9);
  },
  tomb(K) {
    const q = K.q, n = q.name, body = q.town === 'r' ? REDSTONE : q.town === 'g' ? [0.78, 0.68, 0.52] : MARBLE, cap = q.town === 'g' ? body : MARBLE, akb = /Akbar/.test(n), baby = /Itimad|Lotus Mahal/.test(n), qutb = /Qutb/.test(n);
    if (/APJ/.test(n)) { K.box(0, -1, -10, 70, 10, 34, [0.94, 0.9, 0.82]); K.oct(0, 8, -10, 9, 4, [0.9, 0.5, 0.3]); K.dome(0, 12, -10, 10, 10, [0.94, 0.92, 0.88]); for (const s of [-1, 1]) { K.box(s * 26, 9, -10, 10, 5, 10, [0.9, 0.5, 0.3]); K.dome(s * 26, 14, -10, 5, 5, MARBLE); } K.box(22, -0.5, 34, 3, 22, 3, MARBLE, 2); }   // with a rocket in the garden
    else { for (let i = 0; i < (qutb ? 5 : 1); i++) { const u = qutb ? [0, -52, 52, -30, 34][i] : 0, v = qutb ? [-20, 0, -6, 46, 44][i] : -14, s = qutb ? [1, 0.7, 0.75, 0.55, 0.5][i] : baby ? 0.6 : 1; K.box(u, -1.5, v, 58 * s, 1.5 + 5 * s, 58 * s, mul(body, 0.92)); K.hall(u, 5 * s, v, 34 * s, 16 * s, 34 * s, body, { gap: 11 * s, back: 1 }); if (akb) { for (let l = 0; l < 3; l++) { K.box(u, 21 + l * 5, v, 28 - l * 6, 5, 28 - l * 6, l < 2 ? body : MARBLE); for (const a of [-1, 1]) for (const b of [-1, 1]) K.chh(u + a * (13 - l * 3), 26 + l * 5, v + b * (13 - l * 3), 3.4, body, MARBLE); } } else { K.oct(u, 21 * s, v, 10 * s, 5 * s, cap); K.dome(u, 26 * s, v, 12 * s, 16 * s, cap, qutb ? 0.25 : 0.15); for (const a of [-1, 1]) for (const b of [-1, 1]) K.chh(u + a * 13 * s, 21 * s, v + b * 13 * s, 6 * s, body, cap); } if (/Bibi|Itimad|Mahabat/.test(n)) for (const a of [-1, 1]) for (const b of [-1, 1]) K.min(u + a * 29 * s, v + b * 29 * s, 2.4, 30 * s, cap, cap); } K.water(0, 0.06, 58, 6, 54); for (let i = 0; i < 10; i++) K.mdl('cypress', i % 2 ? 9 : -9, -0.2, 34 + i * 5.4, 3, 8, 3, [0.10, 0.25, 0.10]); }
  },
  cenotaphs(K) { const c = K.col; for (let i = 0; i < 19; i++) { const u = -66 + (i % 7) * 22, v = -44 + (i / 7 | 0) * 34, s = 8 + ((i * 5) % 4) * 2; K.box(u, -1, v, s * 1.5, 2.4, s * 1.5, mul(c, 0.9)); K.chh(u, 1.4, v, s, c); } for (const s of [-1, 1]) K.mdl('windmill', s * 150, K.gy(s * 150, -120), -120, 1, 1, 1, WHITE3); },
  lotus(K) { const w = [0.98, 0.98, 0.97]; K.oct(0, -1, 0, 46, 2, [0.75, 0.62, 0.5]); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; K.box(Math.cos(a) * 36, 0.9, Math.sin(a) * 36, 20, 0.3, 11, [0.2, 0.5, 0.6], 0, a); for (const [r, h, w2, t] of [[24, 15, 15, 0], [16, 27, 14, 0.35], [9, 36, 12, 0]]) { K.box(Math.cos(a + t) * r, 1, Math.sin(a + t) * r, 7, h, w2, w, 2, a + t); K.box(Math.cos(a + t) * (r - 3), 1, Math.sin(a + t) * (r - 3), 5, h * 0.55, w2 * 0.8, mul(w, 0.97), 0, a + t); } } K.dome(0, 14, 0, 9, 14, w); for (let i = 0; i < 18; i++) K.tree(Math.cos(i * 0.349) * 72, Math.sin(i * 0.349) * 72, 'tree', 7); },
  stupa(K) {
    const n = K.q.name, gold = /Vipassana/.test(n), c = gold ? [0.96, 0.76, 0.26] : /Sanchi|^Stupa \d/.test(n) ? [0.74, 0.62, 0.48] : [0.96, 0.95, 0.92], R = gold ? 30 : 19; K.oct(0, -1.5, 0, R * 1.6, 4, mul(c, 0.94)); K.oct(0, 2.5, 0, R * 1.2, 3, mul(c, 0.97)); K.dome(0, 5.5, 0, R, R * 0.95, c, 0); if (gold) { for (let i = 0; i < 6; i++) K.oct(0, 5.5 + R * 0.9 + i * 4, 0, 8 - i * 1.2, 4, c); K.box(0, 5.5 + R * 0.9 + 24, 0, 4, 18, 4, c, 2); } else { K.box(0, 5 + R, 0, 5, 3, 5, mul(c, 0.95)); K.box(0, 8 + R, 0, 3, 9, 3, GOLDM, 2); }
    for (let i = 0; i < 4; i++) { const a = i * 1.5708, u = Math.cos(a) * R * 1.75, v = Math.sin(a) * R * 1.75; for (const s of [-1, 1]) K.box(u - Math.sin(a) * s * 2.6, -0.5, v + Math.cos(a) * s * 2.6, 1, 10, 1, mul(c, 0.92), 0, a); for (let l = 0; l < 3; l++) K.box(u, 6 + l * 1.7, v, 0.8, 0.7, 9, mul(c, 0.92), 0, a); if (!/Sanchi|^Stupa \d/.test(n)) K.box(Math.cos(a) * R * 1.02, 6, Math.sin(a) * R * 1.02, 2.4, 6, 4, GOLDM, 0, a); }   // gateways, and a golden Buddha on each side
    for (let i = 0; i < 14; i++) K.tree(Math.cos(i * 0.45) * 66, Math.sin(i * 0.45) * 66, stTreeKind(K.q) || 'bush', 7); K.flags(-30, 8, 40, 30, 8, 40, 30);
  },
  gompa(K) {
    const red = K.q.town === 'r', w = red ? [0.74, 0.56, 0.40] : [0.95, 0.94, 0.90], m = [0.48, 0.14, 0.12]; if (K.q.lat < 28) { o3Gompa(K, o2Kit(K), {}); return; }
    else for (let t = 0; t < 5; t++) { const n = 7 - t, y = t * 6 - 2; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 12, v = 26 - t * 12; K.box(u, y, v, 11.6, 9 + ((i * 3 + t) % 3) * 1.5, 12, t === 4 ? m : w); K.box(u, y + 9, v, 12, 0.9, 12.4, m); for (const s of [-3, 3]) K.box(u + s, y + 4, v + 6.1, 1.8, 2.6, 0.3, [0.12, 0.10, 0.10]); } } if (!K.SKIP) { K.box(0, 31, -22, 10, 4, 10, GOLDM, 2); }
    for (let i = 0; i < 5; i++) K.mdl('stupa', -40 + i * 9, -0.4, 48, 6, 10, 6, [0.95, 0.94, 0.9]); K.flags(-46, 14, 40, 0, 30, -20, 30); K.flags(46, 14, 40, 0, 30, -20, 30); for (let i = 0; i < 12; i++) { K.box(14 + i * 2.2, 0, 46, 1.1, 2, 1.1, i % 2 ? GOLDM : [0.75, 0.2, 0.12]); }
  },
  buddha(K) { const sh = /Oneness/.test(K.q.name), c = sh ? [0.62, 0.48, 0.34] : [0.92, 0.80, 0.50]; K.oct(0, -1, -8, 16, 4, [0.85, 0.72, 0.6]); K.oct(0, 3, -8, 11, 3, sh ? [0.75, 0.6, 0.5] : [0.9, 0.5, 0.45]); if (sh) { K.box(0, 6, -8, 9, 22, 7, c); K.box(0, 28, -8, 6, 5, 5, c); K.box(0, 6, -8, 13, 12, 9, mul(c, 1.1), 2); K.box(6.5, 6, -5, 0.8, 31, 0.8, mul(c, 0.8)); } else stBuddha(K, 0, 6, -8, 1.3, c, true); K.flags(-30, 7, 30, 30, 7, 30, 34); for (let i = 0; i < 4; i++) K.house(-40 + i * 27, -44, 1, 0); },
  bird(K) { const c = [0.62, 0.56, 0.48]; K.box(0, -2, 0, 40, 10, 26, mul(c, 0.9)); K.mdl('rock', 10, -2, 4, 34, 18, 30, mul(c, 0.95)); K.box(-4, 8, 0, 30, 9, 12, c, 0, 0.1); K.box(20, 10, 0, 20, 7, 9, c, 0, -0.1); K.box(33, 13, 0, 8, 7, 7, c); K.box(39, 13, 0, 8, 4, 4, [0.75, 0.6, 0.3], 1); for (let i = 0; i < 8; i++) { K.box(-18 - i * 5, 8 + i * 3, 10 + i * 4, 26, 2, 9, mul(c, 1 - (i % 2) * 0.08), 0, 0.7); K.box(6 - i * 2, 6, -12 - i * 5, 24 - i * 2, 2, 6, mul(c, 1 - (i % 2) * 0.08), 0, 0.1); } },   // Jatayu fallen on his back, one wing raised
  rockmemorial(K) {
    const g = [0.60, 0.48, 0.40]; for (let i = 0; i < 12; i++) K.mdl('rock', Math.cos(i * 0.52) * 88, -6, Math.sin(i * 0.52) * 88, 26, 12, 24, [0.5, 0.44, 0.4], i); K.box(-26, -1.5, 0, 56, 4, 60, mul(g, 1.1)); K.hall(-26, 2.5, -6, 22, 9, 30, g); K.oct(-26, 11.5, -10, 8, 4, g); K.dome(-26, 15.5, -10, 8, 9, [0.55, 0.3, 0.26], 0.1); K.box(-26, 2.5, 16, 14, 8, 8, g); K.box(-26, 10.5, 16, 15, 4, 9, [0.55, 0.3, 0.26], 1);
    const s = [0.68, 0.64, 0.58]; for (let i = 0; i < 3; i++) K.box(48, -2 + i * 4, 0, 26 - i * 5, 4.2, 26 - i * 5, mul(s, 0.95 - i * 0.02)); K.box(48, 10, 0, 8, 19, 6, s); K.box(48, 29, 0, 5, 5.5, 4.6, s); K.box(48, 34, 0, 3.4, 2.4, 3.4, s, 2); K.box(53, 18, 2, 2.4, 10, 2.4, s, 0); K.box(43, 16, 2, 2.4, 9, 2.4, s);   // Thiruvalluvar
  },
  caperock(K) {   // the two rocks in their bay, seen from the steps at the tip of the land
    STOP_BUILD.rockmemorial(K); for (let i = 0; i < 16; i++) { const a = i * 0.785, b = i > 7; K.mdl('rock', (b ? 48 : -26) + Math.cos(a) * (b ? 17 : 34), -6, Math.sin(a) * (b ? 17 : 34), 15, 8.5, 14, [0.46, 0.40, 0.36], i); }
    for (let i = 0; i < 6; i++) K.box(0, -1 + i * 0.35, 213 + i * 3, 130, 0.8, 3.2, [0.80, 0.70, 0.56]); for (let i = 0; i < 8; i++) K.boat(-120 + i * 32, 110 + (i % 3) * 30, ST_TOWN.m[i % 6]); for (let i = 0; i < 12; i++) K.tree(-120 + i * 21.5, 250, 'palm', 9); K.stalls(5, 64, 244, 8);
  },
  observatory(K) {
    const c = K.q.town === 'p' ? [0.90, 0.72, 0.48] : [0.94, 0.90, 0.80], m = MARBLE; for (let i = 0; i < 18; i++) K.box(0, -1, 36 - i * 3.2, 4, 1.5 + i * 1.5, 3.3, i % 2 ? c : mul(c, 0.96)); K.chh(0, 26, -19, 5, c); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = i * 0.17; K.box(s * (4 + Math.sin(a) * 18), 0, 2, 3.4, 1 + (1 - Math.cos(a)) * 18, 5, m); }   // the great sundial and its arcs
    for (const [u, v] of [[-48, -14], [-48, 26]]) { for (let i = 0; i < 12; i++) K.box(u + Math.cos(i * 0.5236) * 11, -0.5, v + Math.sin(i * 0.5236) * 11, 3, 8, 2, c, 0, i * 0.5236); K.box(u, -0.5, v, 1, 8, 1, c); } for (let i = 0; i < 12; i++) { const u = 34 + (i % 4) * 11, v = -22 + (i / 4 | 0) * 18; for (let k = 0; k < 5; k++) K.box(u, -0.5, v - k * 1.4, 2, 1.4 + k * 1.1, 1.4, c); } for (const s of [-1, 1]) { K.box(s * 18, -0.8, 52, 12, 1.2, 12, m); K.oct(s * 18, 0.2, 52, 4, 0.5, [0.3, 0.3, 0.3]); } K.wall(-70, -50, 70, -50, -1, 4, 1.4, c);
  },
  stepwell(K) {   // the ground is level here, so the well stands as a rim of inward steps round a deep green pool
    const c = K.col, N = 9; for (let i = 0; i < N; i++) { const r = 18 + i * 3.4, h = 1 + i * 1.15; for (const s of [-1, 1]) { K.box(s * (r + 1.7), -1, -4, 3.4, h, r * 2 + 6.8, mul(c, i % 2 ? 0.94 : 1)); K.box(0, -1, -4 + s * (r + 1.7), r * 2, s > 0 && i > 5 ? 0.01 : h, 3.4, mul(c, i % 2 ? 0.97 : 1.02)); } for (let j = -i; j <= i + 4; j += 2) for (const s of [-1, 1]) K.box(s * (r + 0.4), h - 1, -4 + j * 3, 1.4, 0.6, 1.5, mul(c, 0.75)); } K.water(0, 0.1, -4, 36, 36); K.hall(0, 9, -54, 60, 11, 10, mul(c, 1.04)); for (const s of [-1, 0, 1]) K.chh(s * 22, 20, -54, 6, c); K.nagara(-58, 0, 28, 6, 12, mul(c, 0.94), mul(c, 0.88));
  },
  stables(K) { const c = K.col, rang = /Rang/.test(K.q.name); if (rang) { K.oct(0, -1, 0, 22, 8, c); K.box(0, -1, 0, 54, 8, 24, c); K.box(0, 7, 0, 46, 6, 20, mul(c, 1.05)); K.dome(0, 13, 0, 16, 8, c); for (const u of [-18, 0, 18]) for (const s of [-1, 1]) K.arch(u, 0, s * 12.1, 5, 6, c); } else for (let i = 0; i < 11; i++) { const u = (i - 5) * 11; K.box(u, -1, -10, 10.8, 11, 15, c); K.arch(u, 0, -2.4, 6, 8, c); if (i % 2) K.box(u, 10, -10, 10, 3, 12, mul(c, 0.95)); K.dome(u, i === 5 ? 15 : i % 2 ? 13 : 10, -10, 4.6, 5, mul(c, 0.96)); } if (!rang) K.box(0, 10, -10, 9, 5, 9, c); for (let i = 0; i < 8; i++) K.tree(-60 + i * 17, 40, 'tree', 9); },
  ruins(K) {
    const c = /Ross/.test(K.q.name) ? [0.62, 0.36, 0.28] : K.q.town === 'r' ? [0.70, 0.46, 0.34] : [0.80, 0.68, 0.48]; for (let i = 0; i < 30; i++) { const u = -80 + (i % 6) * 32, v = -70 + (i / 6 | 0) * 32; if (Math.abs(u) < 12) continue; const w = 12 + K.rnd() * 5, d = 11 + K.rnd() * 5, a = (K.rnd() - 0.5) * 0.2; for (const [du, dv, l, t] of [[0, d / 2, w, 0], [0, -d / 2, w, 0], [w / 2, 0, d, 1.571], [-w / 2, 0, d, 1.571]]) if (K.rnd() < 0.8) K.box(u + du, -0.6, v + dv, l * (0.5 + K.rnd() * 0.5), 1.4 + K.rnd() * 3.4, 0.8, mul(c, 0.9 + K.rnd() * 0.15), 0, t + a); }
    if (/Dhola/.test(K.q.name)) for (const s of [-1, 1]) { K.water(s * 96, 0.06, 0, 26, 60); } if (/Dhanush/.test(K.q.name)) { K.box(0, -0.5, -50, 12, 13, 1.4, c); K.box(0, 12.5, -50, 6, 4, 1.4, c, 2); for (const s of [-1, 1]) K.box(s * 7, -0.5, -40, 1.2, 6 + s, 24, c); } else K.nagara(0, 0, -56, 5, 13, mul(c, 1.05), mul(c, 0.95)); if (/Ross|Neti/.test(K.q.name)) for (let i = 0; i < 4; i++) K.mdl('figtree', -56 + i * 38, 0, -24 + (i % 2) * 40, 1, 1, 1, WHITE3, i);
  },
  caves(K) {
    const r = ST_ROCK[K.q.town] || ST_ROCK.t; stCliff(K, r, K.q.isle ? 70 : 120, K.q.isle ? 18 : 34); const n = K.q.isle ? 3 : 7; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 17, b = i === (n >> 1); const w = b ? 13 : 9, h = b ? 11 : 7; K.box(u, 0, -20, w, h, 3, mul(r, 0.28)); for (let p = 0; p < (b ? 4 : 3); p++) K.box(u + (p / (b ? 3 : 2) - 0.5) * w * 0.8, 0, -18.2, 1, h, 1.2, mul(r, 1.2)); K.box(u, h, -18.6, w + 2, 1.2, 3, mul(r, 1.12)); if (b) K.arch(u, h + 1.4, -18.3, 7, 6, r); if (i % 2 && n > 3) { K.box(u, 12, -22, 7, 5, 3, mul(r, 0.3)); K.box(u, 17, -21.6, 9, 1, 3, mul(r, 1.12)); } } K.box(0, -0.6, -10, n * 17, 1, 18, mul(r, 1.1)); for (let i = 0; i < 12; i++) K.tree(-66 + i * 12, 46, stTreeKind(K.q) || 'tree', 8); K.stalls(3, 20, 34, 9);
  },
  falls(K) {   // each by name: how many streams, how wide, in how many drops, the rock and the trees round it
    const o = ST_FALLS[K.q.name] || [1, 7, 2], [N, w, T] = o, H = o[3] || 84, r = o[4] || [0.36, 0.34, 0.31], gap = N > 4 ? 18 : w * 2.1, W = 160, ice = o[5] === 'ice', wc = k => ice ? [0.80 + k * 0.06, 0.92, 1] : k ? [0.90, 0.95, 0.98] : [0.96, 0.98, 1]; stCliff(K, r, W, H);
    for (let i = 0; i < N; i++) { const u0 = (i - (N - 1) / 2) * gap; for (let t = 0; t < T; t++) { const u = u0 + (T > 1 ? (t % 2 ? 1 : -1) * Math.min(7, 2 + T) * (N > 1 ? 0.3 : 1) : 0), hi = H * (1 - t / T), lo = H * (1 - (t + 1) / T), z = -15.2 + t * 2.4 - (T - 1) * 0.6, n = Math.max(2, Math.round((hi - lo) / 12)); for (let s = 0; s < n; s++) { const y = hi - (hi - lo) * (s + 1) / n; K.box(u + Math.sin(i + s + t) * 0.5, y, z + s * 0.35, w * (0.9 + t * 0.12 + s * 0.05), (hi - lo) / n + 0.5, 1.6, wc(s % 2), 0.25); for (const q of [-1, 1]) K.box(u + q * w * 0.42, y, z + 0.5 + s * 0.35, w * 0.18, (hi - lo) / n, 0.9, wc(1 - s % 2), 0.25); } if (t < T - 1) { K.box(u, lo - 2.5, z + 1, w + 9, 2.5, 10, r, 0.4); K.box(u, lo - 0.1, z + 3.6, w * 2.2, 0.5, 5, [0.80, 0.90, 0.95], 0.25); } K.box(u, lo - 0.6, z + 3, w * 1.9, 4 + w * 0.3, 7, [0.94, 0.97, 0.99], 2); } K.box(u0, H - 0.2, -42, w * 0.9, 0.9, 50, [0.55, 0.70, 0.75], 0.25); }
    K.water(0, 0.08, 6, N > 1 ? Math.max(70, N * gap) : 46, 30); for (let i = 0; i < 3; i++) K.water(Math.sin(i) * 3 - 24, 0.06, 24 + i * 9, 9, 12); for (let i = 0; i < 18; i++) { const a = i * 0.8; K.mdl('rock', Math.cos(a) * (N > 1 ? 58 : 34), -1, 5 + Math.sin(a) * 19, 6 + (i % 3) * 3, 4 + (i % 4), 6, mul(r, 1.05), a); } const tk = stTreeKind(K.q) || 'tree'; for (let i = 0; i < 30; i++) { const u = -126 + i * 8.7; if (Math.abs(u) > 14) K.tree(u, 40 + (i * 7 % 3) * 9, i % 3 ? 'tree' : tk === 'bush' ? 'tree' : tk, 12); } for (const s of [-1, 1]) for (let i = 0; i < 7; i++) K.tree(s * (50 + i * 9), -4 + (i % 3) * 12, 'tree', 13);
    K.box(30, -0.5, 34, 12, 1.4, 8, [0.5, 0.36, 0.22], 0.25); for (let i = 0; i < 5; i++) K.box(24 + i * 3, 0.9, 30, 0.2, 1.1, 0.2, [0.5, 0.36, 0.22]); K.box(30, 1.9, 30, 12.4, 0.15, 0.2, [0.5, 0.36, 0.22], 0.25);
  },
  gate(K) {
    const wagah = /Wagah/.test(K.q.name), c = [0.88, 0.78, 0.58]; if (wagah) { for (const s of [-1, 1]) { K.box(s * 13, -1, 0, 7, 22, 8, REDSTONE); K.chh(s * 13, 21, 0, 6, REDSTONE, MARBLE); for (let i = 0; i < 10; i++) K.box(s * (16 + i * 2.4), -1, 44, 2.4, 2 + i * 1.3, 56, ST_TOWN.m[i % 6]); K.flag(s * 5, 0, -24, 44, s > 0 ? [1, 0.6, 0.2] : [0.15, 0.5, 0.25]); } K.box(0, 15, 0, 20, 5, 6, REDSTONE); for (let i = 0; i < 2; i++) K.box(i ? 4 : -4, 0, -20, 7, 5, 0.5, i ? [1, 0.6, 0.2] : [0.15, 0.5, 0.25]); }
    else { K.box(0, -1, 0, 60, 1.6, 44, mul(c, 0.8)); for (const s of [-1, 1]) K.box(s * 13, 0, 0, 12, 31, 14, c); K.box(0, 25, 0, 38, 12, 14, c); K.box(0, 37, 0, 30, 3, 12, mul(c, 1.04)); K.box(0, 40, 0, 12, 2.4, 9, c); K.box(0, 23, 0, 40, 1, 16, mul(c, 0.85)); for (const s of [-1, 1]) K.water(s * 40, 0.05, 10, 16, 90); K.box(0, -0.5, -40, 8, 2, 8, c); for (const a of [-1, 1]) for (const b of [-1, 1]) K.box(a * 3, 1.5, -40 + b * 3, 1.1, 11, 1.1, c); K.box(0, 12.5, -40, 9, 3, 9, c); for (let i = 0; i < 16; i++) K.tree(i % 2 ? 60 : -60, -60 + i * 8, 'tree', 9); }
  },
  tower(K) { const c = [0.74, 0.42, 0.30]; let y = -1; [[8, 29], [6.8, 15.5], [5.6, 12.5], [4.6, 9], [3.6, 6.5]].forEach(([r, h], i) => { for (let a = 0; a < 3; a++) K.box(0, y, 0, r * 1.8, h, r * 1.8, i > 2 ? MARBLE : mul(c, 1 - a * 0.05), 0, a * 0.5236); K.oct(0, y + h - 1.4, 0, r * 1.2, 1.4, mul(c, 0.85)); y += h; }); K.box(0, y, 0, 3, 2, 3, MARBLE, 2); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { K.box(s * 38, -0.5, -40 + i * 7, 1.2, 5, 1.2, mul(c, 0.95)); if (i < 11) K.box(s * 38, 4.5, -36.5 + i * 7, 3, 0.9, 7, mul(c, 0.9)); } for (const s of [-1, 1]) K.box(s * 5, -0.5, -34, 3, 15, 2.4, c); K.box(0, 12, -34, 13, 4, 2.4, c); K.box(0, -0.5, -22, 0.5, 7.2, 0.5, [0.18, 0.17, 0.17]); K.box(-30, -1, 30, 14, 11, 14, REDSTONE); K.dome(-30, 10, 30, 6, 6, MARBLE, 0.1); },   // Qutub Minar, the colonnade, the iron pillar, Alai Darwaza
  garden(K) {
    const n = K.q.name, tk = stTreeKind(K.q) || 'tree'; for (const s of [-1, 1]) { K.box(s * 32, -0.6, 0, 54, 0.8, 110, [0.34, 0.50, 0.18]); for (let i = 0; i < 9; i++) K.tree(s * (14 + (i % 3) * 20), -48 + (i / 3 | 0) * 44, i % 2 ? 'tree' : tk, 8); for (let i = 0; i < 12; i++) K.box(s * 7, 0, -50 + i * 9, 2.4, 0.9, 5, ST_TOWN.m[(i * 5) % 6]); } K.water(0, 0.05, 0, 6, 90); K.box(0, 0, 0, 3, 3, 3, [0.9, 0.95, 1], 2);
    if (/Jallian/.test(n)) { K.box(0, -0.5, -58, 9, 15, 7, [0.72, 0.34, 0.26], 2); K.wall(-60, -66, 60, -66, -1, 6, 2, [0.64, 0.34, 0.26]); K.wall(-60, -66, -60, 56, -1, 6, 2, [0.64, 0.34, 0.26]); K.wall(60, -66, 60, 56, -1, 6, 2, [0.64, 0.34, 0.26]); } else if (/Batasia/.test(n)) { K.box(0, 0.5, -20, 3, 12, 3, [0.2, 0.2, 0.22], 2); K.oct(0, -0.5, -20, 10, 1.6, MARBLE); } else { K.chh(0, 0.2, -54, 14, K.col); for (const s of [-1, 1]) K.chh(s * 56, 0, 52, 8, K.col); }
  },
  grove(K) {   // a wood of its own kind of tree; the standing stones are the Khasis'
    const n = K.q.name, pine = /Pine|Dhanaulti|Pulga/.test(n), rows = /^Pine Forest/.test(n), dry = /KBR|Aravalli/.test(n), bam = /Nisarga/.test(n); for (let i = 0; i < 130; i++) { const a = i * 2.4, r = 14 + Math.sqrt(i / 130) * 120, u = rows ? -84 + (i % 13) * 14 : Math.cos(a) * r, v = rows ? -70 + (i / 13 | 0) * 14 : Math.sin(a) * r; if (Math.abs(u) < 6 && v > (rows ? -80 : 0)) continue; if (bam && i % 2) { const y = K.gy(u, v); for (let k = 0; k < 5; k++) { K.box(u + Math.cos(k * 1.3) * 0.9, y - 0.4, v + Math.sin(k * 1.3) * 0.9, 0.25, 8 + k, 0.25, [0.45, 0.55, 0.2], 0.25); } K.box(u, y + 6, v, 5, 6, 5, [0.36, 0.52, 0.18], 2); continue; } K.tree(u, v, pine ? 'pine' : dry && i % 3 ? 'bush' : 'tree', dry ? 8 : 12 + K.rnd() * 6); }
    if (/Mawphlang/.test(n)) for (let i = 0; i < 9; i++) K.mdl('rock', -8 + (i % 3) * 8, -0.3, -12 + (i / 3 | 0) * 8, 2, 4 + (i % 3) * 2, 1.2, [0.45, 0.46, 0.42], i); if (bam) { for (let i = 0; i < 16; i++) K.box(0, 0.4 + Math.pow((i - 7.5) / 8, 2) * 2, 26 + i * 3, 3, 0.3, 3.1, [0.5, 0.36, 0.22], 0.25); for (const s of [-1, 1]) for (const v of [24, 74]) K.box(s * 1.8, -0.5, v, 0.6, 8, 0.6, [0.45, 0.45, 0.46], 0.25); K.water(0, 0.1, 50, 70, 34); } if (/KBR/.test(n)) for (let i = 0; i < 4; i++) K.mdl('rock', -40 + i * 26, -1, -30, 12, 7, 10, [0.6, 0.5, 0.42], i);
    for (let i = 0; i < 4; i++) K.box(-9 + (i % 2) * 18, -0.1, 20 + (i >> 1) * 16, 3, 0.8, 1, [0.45, 0.32, 0.2], 0.25); for (let i = 0; i < 3; i++) K.house(46 + i * 12, 100, 1, 0);
  },
  tea(K) {
    const vine = /Vine/.test(K.q.name), c = vine ? [0.30, 0.42, 0.14] : /Spice/.test(K.q.name) ? [0.16, 0.36, 0.12] : [0.10, 0.32, 0.09]; for (let j = 0; j < 22; j++) for (let i = 0; i < 9; i++) { const v = -170 + j * 14, u = -150 + i * 34 + (j % 2) * 8; if (Math.hypot(u, v) < 52 || (Math.abs(u) < 14 && v > 0)) continue; const p = K.T(u, v); if (siteWater(p[0], p[1])) continue; const y0 = K.gy(u - 13, v), y1 = K.gy(u + 13, v), y = K.gy(u, v); if (Math.abs(y1 - y0) > 7) { K.box(u - 7, K.gy(u - 7, v) - 1, v, 13, 2, 2.4, c); K.box(u + 7, K.gy(u + 7, v) - 1, v, 13, 2, 2.4, c); } else K.box(u, y - 1, v, 28, 2, 2.4, mul(c, 0.92 + K.rnd() * 0.16)); }
    K.box(0, -1, -8, 46, 8, 16, [0.93, 0.92, 0.88]); K.box(0, 7, -8, 48, 5, 18, vine ? [0.55, 0.28, 0.2] : [0.22, 0.45, 0.35], 1); for (let i = 0; i < 7; i++) K.arch(-18 + i * 6, 1, 0.1, 2.4, 4, [0.93, 0.92, 0.88]); K.box(26, -1, -8, 3, 17, 3, [0.6, 0.3, 0.22]); { const t = [[-30, 16], [30, 16], [-30, -26], [30, -26]].find(([u, v]) => roadDist(...K.T(u, v)) > ROAD_W + 7); if (t) K.mdl('truck', t[0], K.gy(...t), t[1], 1, 1, 1, [0.2, 0.5, 0.3], 1.2); } for (let i = 0; i < 12; i++) K.tree(-140 + i * 25, -60 + (i % 4) * 40, 'tree', 10);
  },
  dunes(K) {
    const red = K.q.town === 'r'; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; if (Math.sin(a) > 0.9) continue; const u = Math.cos(a) * 44, v = Math.sin(a) * 44; K.box(u, -0.3, v, 6, 2.4, 7, [0.95, 0.93, 0.86], 0, a); K.box(u, 2.1, v, 7, 2.6, 8, i % 2 ? [0.92, 0.30, 0.16] : [0.96, 0.76, 0.28], 2, a); } K.oct(0, -0.4, 0, 9, 0.9, [0.82, 0.3, 0.22]); for (let i = 0; i < 5; i++) K.box(Math.cos(i) * 1, 0.5, 14 + Math.sin(i), 0.4, 1.4, 2.6, [0.35, 0.22, 0.12], 0, i * 1.2); K.box(0, 0.6, 14, 1.6, 2, 1.6, [1, 0.55, 0.12], 2); K.flags(-40, 6, 30, 40, 6, 30, 44);
    for (let t = 0; t < 3; t++) for (let i = 0; i < 5; i++) { const u = -170 + t * 130 + i * 6.5, v = [100, -150, 130][t] + i * 2; K.mdl('camel', u, K.gy(u, v), v, 1, 1, 1, WHITE3, -1.3); K.mdl('cloth', u, K.gy(u, v), v, 1, 1, 1, ST_TOWN.m[i % 6], -1.3); const h = K.T(u + 0.9, v + 0.25); mdlAdd('camelh', h[0], K.Y + K.gy(u, v) + 1.75, h[1], 1, 1, 1, K.f - 1.3, WHITE3); for (const [a, b] of [[-0.75, 0.22], [-0.75, -0.22], [0.65, 0.22], [0.65, -0.22]]) K.box(u + a, K.gy(u, v) - 0.1, v + b, 0.16, 1.4, 0.16, [0.62, 0.46, 0.28]); }
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 110 + i * 9; K.tree(Math.cos(a) * r, Math.sin(a) * r, red ? 'palm' : 'bush', 6); }
  },
  camp(K) { for (let i = 0; i < 18; i++) { const u = -70 + (i % 6) * 28, v = -50 + (i / 6 | 0) * 30; K.box(u, K.gy(u, v) - 0.3, v, 6, 3.6, 8, [[0.95, 0.94, 0.9], [0.95, 0.6, 0.2], [0.25, 0.5, 0.75]][i % 3], 1, 1.571); } K.box(0, -0.3, 34, 1.4, 1.6, 1.4, [1, 0.55, 0.12], 2); for (let i = 0; i < 7; i++) K.box(Math.cos(i * 0.9) * 4, -0.2, 34 + Math.sin(i * 0.9) * 4, 1, 0.8, 1, [0.4, 0.3, 0.2]); K.flags(-60, 7, 48, 60, 7, 48, 60); for (let i = 0; i < 3; i++) { K.mdl('stupa', 70, -0.4, 10 + i * 12, 5, 8, 5, [0.95, 0.94, 0.9]); K.mdl('jeeptop', -70 + i * 7, 0, 46, 1, 1, 1, ST_TOWN.m[i]); } },
  safari(K) {
    const q = K.q, tk = stTreeKind(q) || 'pine', cold = q.lat > 31.5; stHide(K, 26, -20); for (const s of [-1, 1]) { K.box(s * 7, -0.5, 60, 1.4, 8, 1.4, [0.4, 0.28, 0.16]); K.box(s * 22, -0.3, 60, 26, 1.6, 0.4, [0.5, 0.38, 0.24]); } K.box(0, 7, 60, 18, 2, 1, [0.4, 0.28, 0.16]); for (let i = 0; i < 4; i++) K.mdl('jeep', -34 + i * 5, 0, 36, 1, 1, 1, [0.25, 0.36, 0.18]); K.house(-40, 4, 1, 0); K.house(-54, 4, 1, 0);
    const herd = /Kohora|Orchid/.test(q.name) ? 'rhino' : cold ? 'yak' : /Sundar|Sajne|Sudhan|Bonnie|Rantham|Srisailam|Mollem/.test(q.name) ? 'chital' : /Desert|Gir/.test(q.name) ? 'deer' : 'chital', hd = { rhino: ['rhinoh', 1.45, 1.2], yak: ['yakh', 1.3, 0.95], chital: ['deerh', 1.15, 0.55], deer: ['deerh', 1.15, 0.55] }[herd];
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 96 + (i % 4) * 22, u = Math.cos(a) * r, v = Math.sin(a) * r, t = K.rnd() * 6.28, p = K.T(u, v); if (siteWater(p[0], p[1])) continue; const y = K.gy(u, v), rot = K.f + t; mdlAdd(herd, p[0], K.Y + y, p[1], 1, 1, 1, rot, WHITE3); mdlAdd(hd[0], p[0] - Math.sin(rot) * hd[2], K.Y + y + hd[1], p[1] + Math.cos(rot) * hd[2], 1, 1, 1, rot, WHITE3); const l = herd === 'rhino' ? 0.34 : 0.16, e = herd === 'rhino' ? 0.9 : 0.42; for (const a2 of [-1, 1]) for (const b of [-1, 1]) { const s = tframe(p[0], p[1], rot)(a2 * l * 1.1, b * e); K.put(s[0], K.Y + y - 0.1, s[1], l, 0.95, l, rot, 0.36, 0.30, 0.24, 0); } }
    if (!cold) for (let i = 0; i < 70; i++) { const a = i * 2.4, r = 84 + i * 1.9, u = Math.cos(a) * r, v = Math.sin(a) * r; if (Math.abs(u) < 10 && v > 0) continue; K.tree(u, v, tk); } K.water(-60, 0.05, -70, 30, 22);
  },
  beach(K) { const C = ST_TOWN.m; for (let i = 0; i < 14; i++) { const u = -80 + i * 12, v = -24 - (i % 3) * 8, y = K.gy(u, v); K.box(u, y - 0.2, v, 0.15, 2.8, 0.15, [0.8, 0.8, 0.8]); K.box(u, y + 2.2, v, 4.4, 1.2, 4.4, C[i % 6], 2); K.box(u + 1.6, y - 0.1, v, 1, 0.5, 2.2, MARBLE); } for (let i = 0; i < 26; i++) K.tree(-104 + i * 8, 18 + (i % 4) * 9, /Elephant|Kalap|Palolem|Shivraj/.test(K.q.name) && i % 3 === 0 ? 'tree' : 'palm', 10); for (let i = 0; i < 4; i++) { const u = -40 + i * 26; K.box(u, -0.4, 52, 8, 3.4, 6, [0.74, 0.58, 0.40]); K.box(u, 3, 52, 10, 2.6, 8, [0.62, 0.50, 0.28], 1); } K.stalls(5, -20, 4, 9); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; K.boat(Math.cos(a) * 190, Math.sin(a) * 190, C[i % 6]); } if (/Alappuzha/.test(K.q.name)) { K.oct(-60, -0.5, 40, 4, 24, MARBLE); K.oct(-60, 8, 40, 4.2, 5, [0.85, 0.2, 0.15]); K.box(-60, 23.5, 40, 5, 4, 5, [0.6, 0.15, 0.1], 2); } },
  harbour(K) {
    const C = ST_TOWN.m, nets = /Nets/.test(K.q.name), ship = /Shipyard/.test(K.q.name); for (let i = 0; i < 30; i++) { const a = i * 0.21, r = 120 + (i % 4) * 34; K.boat(Math.cos(a) * r, Math.sin(a) * r, C[i % 6], 1.2, i % 6 === 0 ? 'launch' : ''); } K.box(0, -1, -50, 10, 2.4, 60, [0.7, 0.68, 0.64]); K.hall(-44, 0, 10, 40, 8, 14, [0.85, 0.82, 0.74]); K.stalls(7, -10, 14, 8); for (let i = 0; i < 6; i++) K.box(30 + (i % 3) * 7, -0.4, 34 + (i / 3 | 0) * 8, 5, 3, 5, C[i]);
    if (nets) for (let i = 0; i < 6; i++) { const u = -62 + i * 24, v = -44; for (const s of [-1, 1]) K.box(u + s * 4, K.gy(u, v) - 1, v, 0.5, 13, 0.5, [0.4, 0.3, 0.2]); K.box(u, K.gy(u, v) + 11, v - 8, 0.5, 0.5, 26, [0.4, 0.3, 0.2]); K.box(u, K.gy(u, v) + 4, v - 20, 14, 3, 14, [0.72, 0.68, 0.58], 2); }
    if (ship) for (let i = 0; i < 2; i++) { const u = -20 + i * 46; for (let l = 0; l < 4; l++) K.box(u, l * 2.2, -8, 6 + l * 1.8, 2.3, 26 + l * 3, [0.55 - l * 0.02, 0.38, 0.22]); for (let r = 0; r < 8; r++) for (const s of [-1, 1]) K.box(u + s * 6.6, -0.5, -20 + r * 3.6, 0.4, 13, 0.4, [0.6, 0.46, 0.3]); }
  },
  lighthouse(K) { const r = /Dwarka/.test(K.q.name) ? [0.15, 0.15, 0.17] : [0.86, 0.18, 0.14]; for (let i = 0; i < 8; i++) K.oct(0, -1 + i * 4.6, -8, 4.6 - i * 0.2, 4.7, i % 2 ? r : MARBLE); K.oct(0, 35.8, -8, 4.4, 0.9, [0.3, 0.3, 0.32]); K.box(0, 36.7, -8, 4, 4, 4, [0.7, 0.88, 0.95]); K.box(0, 40.7, -8, 5.2, 3, 5.2, r, 2); K.box(-16, -0.5, 2, 13, 5, 9, MARBLE); K.box(-16, 4.5, 2, 14, 3, 10, [0.6, 0.25, 0.18], 1); for (let i = 0; i < 16; i++) K.tree(Math.cos(i * 0.4) * (44 + (i % 3) * 8), Math.sin(i * 0.4) * 46, 'palm', 10); for (let i = 0; i < 8; i++) K.mdl('rock', Math.cos(i * 0.8) * 60, -1, -10 - Math.abs(Math.sin(i * 0.8)) * 60, 8, 5, 7, [0.35, 0.33, 0.32], i); },
  seabridge(K) {   // Pamban: the railway on its piers out to sea, with the lifting span between two towers
    let a = 0, bw = -1; for (let i = 0; i < 24; i++) { let w = 0; for (let r = 60; r < 620; r += 40) { const p = K.T(Math.cos(i * 0.2618) * r, Math.sin(i * 0.2618) * r); if (siteWater(p[0], p[1])) w++; } if (w > bw) { bw = w; a = i * 0.2618; } } const g = [0.55, 0.60, 0.64]; for (let i = 0; i < 30; i++) { const r = 30 + i * 18, u = Math.cos(a) * r, v = Math.sin(a) * r, up = i === 16; K.box(u, -10, v, 3, 17, 4, [0.7, 0.68, 0.64], 0, a); K.box(u + Math.cos(a) * 9, 7, v + Math.sin(a) * 9, 18.2, 1.2, 5, g, 0, a); for (const s of [-1, 1]) K.box(u + Math.cos(a) * 9 - Math.sin(a) * s * 2.4, 8.2, v + Math.sin(a) * 9 + Math.cos(a) * s * 2.4, 18, 0.3, 0.3, mul(g, 0.8), 0, a); if (up || i === 18) for (const s of [-1, 1]) K.box(u - Math.sin(a) * s * 3, 7, v + Math.cos(a) * s * 3, 1.4, 26, 1.4, g, 0, a); } const u = Math.cos(a) * 336, v = Math.sin(a) * 336; K.box(u, 31, v, 40, 2, 7, g, 0, a); for (let c = 0; c < 4; c++) { const r = 120 + c * 23, p = K.T(Math.cos(a) * r, Math.sin(a) * r); mdlAdd(c === 3 ? 'eloco' : 'ecoach', p[0], K.Y + 8.5, p[1], 1, 1, 1, K.f + a - Math.PI / 2, COACH_BLUE); } K.stalls(5, -20, 24, 9); for (let i = 0; i < 10; i++) K.tree(-50 + i * 11, 44, 'palm', 9);
  },
  highbridge(K) { const g = [0.80, 0.22, 0.16], L = 124; K.box(0, -1, 0, L * 2 + 10, 1.4, 5, [0.5, 0.5, 0.5]); for (const s of [-1, 1]) { for (const t of [-1, 1]) { K.box(s * 96, K.gy(s * 96, 0) - 4, t * 3.4, 2.4, 22 - K.gy(s * 96, 0), 2, g); K.box(0, 0.4, t * 2.6, L * 2, 1.1, 0.15, g); } K.box(s * 96, 15, 0, 2.2, 2, 9, g); } for (let i = 0; i < 24; i++) { const t = (i + 0.5) / 24 * 2 - 1, y = 2 + 15 * t * t; for (const s of [-1, 1]) { K.box(t * 96, y, s * 3, 8.4, 0.35, 0.35, [0.3, 0.3, 0.32]); K.box(t * 96, 0, s * 3, 0.15, y, 0.15, [0.4, 0.4, 0.42]); } } K.flags(-100, 10, 10, -60, 4, 12, 24); K.flags(130, 5, 20, 160, 5, -20, 30); for (let i = 0; i < 3; i++) K.mdl('stupa', 140 + i * 8, K.gy(140 + i * 8, 34) - 0.3, 34, 5, 8, 5, [0.95, 0.94, 0.9]); },
  pass(K) {   // prayer flags and a chorten where Buddhists tie them; elsewhere a viewpoint with its rail, telescope and tea stall
    const n = K.q.name, bud = / La$|Tiger Hill|Triund|Sela/.test(n), ice = /Glacier|Apharwat|Kongdoori|Khilan/.test(n), rope = /Gun Hill|Snow View|Kongdoori|Apharwat/.test(n), shrine = /Dainkund|Kheerganga|Sanjhi/.test(n);
    if (bud) { for (let i = 0; i < 6; i++) K.flags(-44 + i * 4, 3, -30 + i * 10, 44 - i * 4, 8, -24 + i * 10, 40); K.mdl('stupa', 0, -0.4, 0, 9, 15, 9, [0.95, 0.94, 0.9]); K.box(-24, -0.5, 24, 12, 3.2, 6, [0.4, 0.5, 0.35]); K.box(-24, 2.7, 24, 13, 1.8, 7, [0.6, 0.2, 0.15], 1); if (/ La$/.test(n)) { K.box(24, -0.5, -10, 14, 3.4, 8, [0.5, 0.52, 0.5]); K.box(24, 2.9, -10, 15, 1.6, 9, [0.25, 0.4, 0.3], 1); } }
    else {
      const wd = [0.46, 0.33, 0.2]; K.box(0, -1.5, -20, 34, 2, 16, wd, 0.25); for (let i = 0; i < 12; i++) K.box(-16.5 + i * 3, 0.5, -27.6, 0.2, 1.2, 0.2, wd, 0.25); K.box(0, 1.6, -27.6, 34, 0.15, 0.2, wd, 0.25); for (const t of [-8, 8]) { K.box(t, 0.5, -24, 0.3, 1.4, 0.3, [0.3, 0.3, 0.32], 0.25); K.box(t, 1.9, -24.4, 0.5, 0.5, 1.5, [0.3, 0.36, 0.4], 0.25); } K.box(22, -0.5, 4, 10, 3.6, 7, [0.75, 0.65, 0.5]); K.box(22, 3.1, 4, 12, 2.2, 9, [0.5, 0.25, 0.18], 1); for (let i = 0; i < 4; i++) { K.box(-20 + i * 5, K.gy(-20 + i * 5, 6) - 0.2, 6, 3, 0.8, 0.9, wd, 0.25); } K.stalls(3, 20, 18, 7);
      if (shrine) { K.nagara(-18, 0, -8, 5, 13, [0.95, 0.92, 0.86], [0.95, 0.92, 0.86], 1); K.flag(-8, 0, -6, 10); } if (/Kheerganga/.test(n)) { K.water(-8, 0.5, 14, 10, 8); for (const s of [-1, 1]) { K.box(-8 + s * 5.6, -0.4, 14, 1.2, 1.4, 10, [0.6, 0.58, 0.55], 0.25); K.box(-8, -0.4, 14 + s * 4.6, 11, 1.4, 1.2, [0.6, 0.58, 0.55], 0.25); } for (let i = 0; i < 5; i++) K.box(-30, K.gy(-30, -20 + i * 9), -20 + i * 9, 6, 3.2, 5, ST_TOWN.m[i], 1); }
      if (rope) { K.box(-30, -1, 0, 18, 8, 16, [0.86, 0.86, 0.84]); K.box(-30, 7, 0, 20, 1, 18, [0.7, 0.2, 0.16], 0.25); for (let i = 0; i < 3; i++) { const v = 24 + i * 34, y = K.gy(-30, v); K.box(-30, y - 1, v, 1.4, 14, 1.4, [0.6, 0.6, 0.62], 0.25); K.box(-30, y + 13, v, 8, 0.8, 1, [0.6, 0.6, 0.62], 0.25); K.box(-30 + (i % 2 ? 3 : -3), y + 9, v + 8, 2.4, 2.8, 3, i % 2 ? [0.9, 0.2, 0.15] : [0.2, 0.45, 0.8], 0.25); } }
      if (ice) for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 30 + i * 3, u = Math.cos(a) * r, v = Math.sin(a) * r; if (Math.abs(u) < 12 && v > 0) continue; K.mdl('rock', u, K.gy(u, v) - 1, v, 9 + (i % 3) * 5, 2 + (/Glacier/.test(n) ? i % 4 * 2 : 0), 9, [0.88, 0.94, 0.98], i); }
      for (let i = 0; i < 10; i++) K.tree(-50 + i * 11, -40, stTreeKind(K.q) || 'tree', 9);
    }
    K.box(14, -0.5, 30, 5, 3, 0.5, [0.98, 0.85, 0.2]); for (let i = 0; i < 3; i++) K.mdl('jeeptop', 30 + i * 5, 0, 30, 1, 1, 1, ST_TOWN.m[i * 2]);
  },
  station(K) { const c = [0.80, 0.66, 0.46]; K.hall(0, 0, -20, 110, 18, 20, c, { gap: 8 }); K.hall(0, 18, -18, 30, 8, 20, c); K.oct(0, 26, -18, 9, 5, c); K.dome(0, 31, -18, 10, 15, mul(c, 0.8), 0); K.box(0, 49, -18, 1.4, 6, 1.4, MARBLE); for (const s of [-1, 1]) { K.hall(s * 46, 0, 6, 22, 18, 36, c); K.box(s * 46, 18, 6, 22, 9, 30, [0.45, 0.28, 0.22], 1); for (const b of [-1, 1]) { K.tower(s * 46 + b * 11, -1, 24, 2.6, 27, c); K.box(s * 46 + b * 11, 27.6, 24, 5, 7, 5, mul(c, 0.8), 2); } K.tower(s * 16, -1, -8, 3, 34, c); K.box(s * 16, 34.6, -8, 6, 9, 6, mul(c, 0.8), 2); } K.box(0, 21, -7.8, 5, 5, 0.4, MARBLE); K.stalls(6, -22, 46, 9); for (let i = 0; i < 4; i++) K.mdl('ecoach', -36 + i * 24, 0, -60, 1, 1, 1, [0.5, 0.16, 0.14], Math.PI / 2); K.box(0, 8, -60, 110, 1, 30, [0.6, 0.62, 0.64]); for (let i = 0; i < 10; i++) K.box(-50 + i * 11, 0, -46, 0.6, 8, 0.6, [0.5, 0.5, 0.5]); },
  stadium(K) { for (let i = 0; i < 12; i++) { const a = (i - 5.5) * 0.13; for (let r = 0; r < 7; r++) K.box(Math.sin(a) * (70 + r * 3), -1, 60 - Math.cos(a) * (70 + r * 3), 10.5, 1.8 + r * 1.2, 3.1, [[1, 0.6, 0.25], [0.95, 0.95, 0.92], [0.2, 0.55, 0.3]][Math.floor(i / 4)], 0, -a); } K.box(-58, -1, 10, 7, 42, 7, MARBLE); K.box(-58, 41, 10, 5, 10, 5, [0.85, 0.3, 0.2], 2); K.box(-58, 12, 10, 7.3, 4, 7.3, [1, 0.5, 0.15]); for (const s of [-1, 1]) K.box(-58 + s * 6, -1, 10, 4, 22, 4, MARBLE); K.hall(56, 0, 14, 40, 9, 18, [0.9, 0.92, 0.94]); K.flag(0, 0, 40, 20); },   // the gallery, and a full-size model of a rocket
  geysers(K) { const m = [0.56, 0.54, 0.50]; for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 6 + i * 3.6, u = Math.cos(a) * r, v = Math.sin(a) * r, h = 1 + (i * 7 % 5) * 0.6; K.box(u, -0.3, v, 6 + h * 2, h + 1, 6 + h * 2, m, 2, a); K.box(u, h * 0.5, v, 2, 0.3, 2, mul(m, 0.7), 0, a); } K.oct(0, -0.5, 0, 40, 0.7, mul(m, 1.1)); for (let i = 0; i < 24; i++) K.box(Math.cos(i * 0.2618) * 62, 0, Math.sin(i * 0.2618) * 62, 0.3, 1.2, 0.3, [0.5, 0.36, 0.22]); for (let i = 0; i < 40; i++) K.tree(Math.cos(i * 0.6) * (74 + i), Math.sin(i * 0.6) * (74 + i), 'tree', 11); },
};
function stBuddha(K, u, dy, v, s, c, sit) {   // standing with a hand raised, or seated in the lotus position
  if (sit) { K.box(u, dy, v, 15 * s, 3.4 * s, 10 * s, c); K.box(u, dy + 3.2 * s, v - 1 * s, 8 * s, 8.6 * s, 5.4 * s, c); K.box(u, dy + 11.6 * s, v - 0.6 * s, 4 * s, 4.4 * s, 4 * s, [c[0], c[1] * 0.98, c[2] * 0.9]); K.box(u, dy + 15.6 * s, v - 0.8 * s, 2.6 * s, 2.2 * s, 2.6 * s, [0.12, 0.14, 0.3], 2); for (const t of [-1, 1]) K.box(u + t * 4.8 * s, dy + 4 * s, v + 0.6 * s, 2 * s, 6.6 * s, 2.6 * s, mul(c, 0.94)); return; }
  K.box(u, dy, v, 5.2 * s, 11 * s, 3.6 * s, c); K.box(u, dy + 11 * s, v, 3 * s, 3.4 * s, 3 * s, c); K.box(u, dy + 14.4 * s, v, 1.8 * s, 1.6 * s, 1.8 * s, c, 2); for (const t of [-1, 1]) K.box(u + t * 3.2 * s, dy + 3 * s, v + (t > 0 ? 1.2 * s : 0), 1.4 * s, 8 * s, 1.4 * s, c);
}
function stHide(K, u, v) {   // a watchtower on legs
  const w = [0.48, 0.36, 0.22], y = K.gy(u, v); for (const a of [-1, 1]) for (const b of [-1, 1]) K.box(u + a * 3, y - 1, v + b * 3, 0.6, 12, 0.6, w); K.box(u, y + 10, v, 8, 0.5, 8, w); for (const a of [-1, 1]) { K.box(u + a * 3.9, y + 10.5, v, 0.2, 1.1, 8, w); K.box(u, y + 10.5, v + a * 3.9, 8, 1.1, 0.2, w); for (const b of [-1, 1]) K.box(u + a * 3.6, y + 10.5, v + b * 3.6, 0.3, 3, 0.3, w); } K.box(u, y + 13.5, v, 10, 2.8, 10, [0.62, 0.50, 0.28], 2); for (let i = 0; i < 14; i++) K.box(u + 5 + (13 - i) * 0.7, y - 0.4, v, 0.8, 0.8 + i * 0.75, 1.6, w);
}
function stCliff(K, c, W, H) {   // a rock face across the back in broken beds, grass on its ledges, joined to the raised ground behind it
  const L = Math.max(4, Math.round(H / 8)), lh = H / L, rk = (u, dy, v, w, h, d, k, t) => K.box(u, dy, v, w, h, d, mul(c, k), 0.4, t);
  for (let l = 0; l < L; l++) {
    const wl = W * (1 - 0.28 * (l / L) * (l / L)), n = Math.max(4, Math.round(wl / 14));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5 - n / 2 + 0.22 * Math.sin(i * 2.7 + l * 1.9)) * wl / n, e = Math.abs(u) / (W / 2), j = 0.5 + 0.5 * Math.sin(i * 2.3 + l * 0.7), front = -20.5 - l * (H > 50 ? 1.1 : 0.6) - j * 2.4 - e * e * 16, y = l ? l * lh - 0.6 : -2, h = lh + (l ? 0.6 : 2) + (l === L - 1 ? j * 3 : 0);
      rk(u, y, front - 30, wl / n * 1.3, h, 60, 0.88 + 0.07 * ((l * 2 + i) % 3) + 0.05 * Math.sin(i * 2.9 + l), 0.09 * Math.sin(i * 3.1 + l));
      rk(u, y + h - 0.7, front - 29.5, wl / n * 1.32, 0.8, 60.2, 0.7, 0.09 * Math.sin(i * 3.1 + l));
      if ((i * 5 + l * 3) % 8 < 4 && (l > 1 || Math.abs(u) > 13)) K.mdl('rock', u + Math.sin(i * 5 + l) * 3, y - h * 0.15, front - 1.2, wl / n * (2 + j), h * (1.1 + j * 0.4), 8, mul(c, 0.66 + 0.04 * ((i + l * 2) % 4)), Math.sin(i * 1.7 + l) * 0.2);   // weathered lumps that break up the beds
      if ((i * 3 + l * 2) % 4 === 1 && Math.abs(u) > 8) K.box(u, y + h - 0.2, front - 1, 5 + j * 3, 1.8 + j * 1.6, 3.4, [0.20, 0.34 + j * 0.06, 0.12], 2, i);
      if (l === L - 1) K.box(u, y + h, front - 31, wl / n * 1.3, 0.8, 58, [0.28, 0.40, 0.16], 0.25);
      if (!l && i % 2 && Math.abs(u) > 9) K.mdl('rock', u, -1.5, front + 4, 9, 4 + j * 4, 8, mul(c, 0.95), i);
    }
  }
}

// ---- towns, roadsides and causeways ----
const STOP_USED = new Set();   // what is built already, by 12 m squares, so houses and trees never stand in anything
const stKey = (x, z) => Math.round(x / 12) * 100003 + Math.round(z / 12);
function stMark(x, z, r) { const n = Math.ceil(r / 12); for (let i = -n; i <= n; i++) { const a = Math.round((x + i * 12) / 12) * 100003; for (let j = -n; j <= n; j++) STOP_USED.add(a + Math.round((z + j * 12) / 12)); } }
let ST_HUBS = null, ST_HUBN = -1;   // the hubs of each site (a site's land ends kilometres before the next one's hubs)
function stHubs(x, z) {
  if (x > -80000) return HUBS;
  if (ST_HUBN !== HUBS.length) { ST_HUBN = HUBS.length; ST_HUBS = SITES.map(() => []); for (const b of HUBS) if (b.x < -80000) ST_HUBS[siteIdx(b.x, b.z)].push(b); }
  return ST_HUBS[siteIdx(x, z)];
}
function stFree(x, z, road, rise) {   // rise: how many metres the ground may climb in 6 (trees stand on steeper ground than houses)
  if (STOP_USED.has(stKey(x, z)) || roadDist(x, z) < (road || 10) || siteWater(x, z) || siteWater(x + 8, z) || siteWater(x, z + 8) || siteWater(x - 8, z) || siteWater(x, z - 8)) return false;
  const h = terrainHeight(x, z), m = rise || 1.9; if (Math.abs(terrainHeight(x + 6, z) - h) > m || Math.abs(terrainHeight(x, z + 6) - h) > m) return false;
  for (const b of stHubs(x, z)) if (Math.abs(b.x - x) < 125 && Math.abs(b.z - z) < (b.kind === HUB.AIR ? 480 : b.kind === HUB.RAIL ? 200 : 60)) return false;
  return true;
}
const ST_BIG = new Set(['haveli', 'market', 'towers', 'flatfort', 'mosque', 'station']);
function stopTown(put, q) {   // streets round the place: rings of houses, close together in a city, a hamlet in the country
  const S = SITES[q.si], k = CK[q.kind], rnd = makeRng(q.lat * 7.1 + q.lon * 2.9), g = CIRC_GROUND[q.ground], X = S.cx + q.ox, Z = S.cz + q.oz, wild = /safari|falls|grove|wetland|dunes|camp|pass|tea|geysers|highbridge/.test(q.kind) || q.isle;
  const want = wild ? 5 : g === 'u' || ST_BIG.has(q.kind) || q.town === 'b' || q.town === 'p' ? 90 : g === 'l' || g === 'k' ? 22 : 40, r0 = k.lake ? k.lake * 1.2 + 24 : k.hill && k.rad > 250 ? k.hill[1] + k.hill[2] * 0.72 : k.pad + 24; let n = 0;
  for (let r = r0; r < r0 + 190 && n < want; r += 24) { const m = Math.floor(6.283 * r / 23), a0 = rnd() * 6.283; for (let i = 0; i < m && n < want; i++) { if (rnd() < 0.28) continue; const a = a0 + i / m * 6.283, x = X + Math.cos(a) * r + (rnd() - 0.5) * 5, z = Z + Math.sin(a) * r + (rnd() - 0.5) * 5; if (Math.hypot(x - q.x, z - q.z) < 34 || !stFree(x, z, 11)) continue; stHouse(put, x, z, q.town, g === 'u' || q.town === 'b' ? 1 + (rnd() * 2.6 | 0) : 1 + (rnd() < 0.3 ? 1 : 0), Math.PI / 2 + a, rnd); stMark(x, z, 5); n++; } }
  const tk = stTreeKind(q), T = !tk ? 0 : g === 'l' ? 60 : tk === 'bush' ? 22 : 30;   // and the trees beyond
  if (k.hill && k.rad > 250) for (let i = 0, t = 0; i < 260 && t < (tk === 'bush' || !tk ? 46 : 90); i++) {   // the slopes of its own hill: woods, or boulders and scrub where it is dry
    const a = rnd() * 6.283, r = k.hill[1] + 8 + rnd() * (k.hill[2] * 0.9), x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r; if (Math.hypot(x - q.x, z - q.z) < 26 || !stFree(x, z, 9, 6)) continue; t++;
    if (!tk || (tk === 'bush' && rnd() < 0.5)) { const s = 2 + rnd() * 4.5, y = terrainHeight(x, z) - s * 0.35; mdlFor('rock', x, y, z, s * 1.3, s, s * 1.2, a, [0.50, 0.45, 0.39], () => put(x, y, z, s, s * 0.8, s, a, 0.50, 0.45, 0.39, 0), true); } else stTree(put, x, z, tk, 6 + rnd() * 6, rnd);
  }
  for (let i = 0, t = 0; i < T * 3 && t < T; i++) { const a = rnd() * 6.283, r = r0 + 30 + Math.sqrt(rnd()) * (k.rad * 0.5 + 260), x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r; if (!stFree(x, z, 9, 4.5)) continue; stTree(put, x, z, g === 'l' && rnd() < 0.5 && tk === 'palm' ? 'tree' : tk, 7 + rnd() * 6, rnd); t++; }
}
function stopStyle(S, x, z) { let b = SITE_STOPS[S.i][0], bd = 1e9; for (const q of SITE_STOPS[S.i]) { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; b = q; } } return b; }
function roadside(put, S) {
  const rnd = makeRng(S.i * 3.3 + 1.7); let s = 0, next = 60, side = 1;
  for (const L of ROADS[S.i]) for (let i = 0; i < L.length - 1; i++) {
    const [ax, az] = L[i], [bx, bz] = L[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 1) continue; const ux = (bx - ax) / l, uz = (bz - az) / l;
    if (siteWater((ax + bx) / 2, (az + bz) / 2) || siteWater(ax, az) || siteWater(bx, bz)) { s += l; next = Math.max(next, s); continue; }   // the causeway (roadWorks)
    for (s += l; s > next; next += 20 + rnd() * 24) {
      side = -side; const t = rnd(), px = ax + (bx - ax) * t, pz = az + (bz - az) * t, q = stopStyle(S, px, pz), nx = uz * side, nz = -ux * side, f = Math.atan2(nx, -nz), r = rnd(), g = CIRC_GROUND[q.ground], at = d => [px + nx * d, pz + nz * d];
      if (r < 0.30) { for (let h = 0; h < 2 + (rnd() * 3 | 0); h++) { const [x, z] = [px + nx * 14 + ux * (h * 13 - 10), pz + nz * 14 + uz * (h * 13 - 10)]; if (!stFree(x, z, 11.5)) continue; stHouse(put, x, z, q.town, 1 + (rnd() < 0.35 ? 1 : 0), f, rnd); stMark(x, z, 5); } }
      else if (r < 0.36) { const [x, z] = at(13); if (stFree(x, z, 10)) { const y = terrainHeight(x, z), c = ST_TOWN.m[(rnd() * 6) | 0]; put(x, y - 0.6, z, 5, 3, 3.4, f, ...c, 0); put(x, y + 2.4, z, 6.4, 0.3, 5, f, 0.62, 0.64, 0.68, 0); stMark(x, z, 4); const [bx2, bz2] = at(8.5); put(bx2, terrainHeight(bx2, bz2) - 0.2, bz2, 2.6, 0.7, 0.8, f, 0.5, 0.36, 0.22, 0); } }   // a tea stall and its bench
      else if (r < 0.39) { const [x, z] = at(9), y = terrainHeight(x, z); if (stFree(x, z, 7)) { put(x, y - 0.3, z, 0.7, 1.1, 0.4, f, 0.96, 0.95, 0.9, 0); put(x, y + 0.8, z, 0.7, 0.4, 0.4, f, 0.95, 0.8, 0.1, 0); } }   // a milestone
      else if (r < 0.42) { const [x, z] = at(10); if (stFree(x, z, 8)) { const id = mdlAdd(['truck', 'jeeptop', 'bus', 'taxi', 'auto', 'auto'][(rnd() * 6) | 0], x, terrainHeight(x, z), z, 1, 1, 1, Math.atan2(-ux, uz), ST_TOWN.m[(rnd() * 6) | 0]); mdlLean(id, 2.5, 1); stMark(x, z, 3); } }
      else if (r < 0.45) { const [x, z] = at(24); if (stFree(x, z, 14)) { nagara(put, x, terrainHeight(x, z), z, f, { w: 4, h: 11, stone: [0.95, 0.9, 0.82], spire: q.town === 'h' ? [0.5, 0.4, 0.32] : [1, 0.56, 0.2] }); stMark(x, z, 12); } }
      else { const tk = stTreeKind(q); if (tk) for (let h = 0; h < (g === 'l' ? 3 : 2); h++) { const [x, z] = [px + nx * (9 + rnd() * 16) + ux * (h * 12 - 8), pz + nz * (9 + rnd() * 16) + uz * (h * 12 - 8)]; if (stFree(x, z, 7.5, 4.5)) stTree(put, x, z, tk, 6 + rnd() * 6, rnd); } }
    }
  }
}
// the open country: clumps of what grows there, thickest near the roads, thinning out toward the edge of the world
function openCountry(put, S) {
  const rnd = makeRng(S.i * 5.1 + 2.3);
  const wet = SITE_STOPS[S.i].filter(q => 'lt'.includes(CIRC_GROUND[q.ground])).length / SITE_STOPS[S.i].length;   // how much of the region is forest
  for (let c = 0; c < 300 + 420 * wet; c++) {
    const a = rnd() * 6.283, r = 500 + Math.sqrt(rnd()) * 4900, cx = S.cx + Math.cos(a) * r, cz = S.cz + Math.sin(a) * r, q = stopStyle(S, cx, cz), tk = stTreeKind(q); if (!tk || siteWater(cx, cz) || terrainHeight(cx, cz) - altOffset(cx, cz) > 3900) continue;
    const n = tk === 'bush' ? 2 + (rnd() * 4 | 0) : 2 + (rnd() * 6 | 0), rock = CIRC_GROUND[q.ground] === 'k' && rnd() < 0.4;
    for (let i = 0; i < n; i++) { const b = rnd() * 6.283, d = 8 + rnd() * 48, x = cx + Math.cos(b) * d, z = cz + Math.sin(b) * d; if (!stFree(x, z, 8, 4.5)) continue;
      if (rock) { const s = 2 + rnd() * 5; mdlFor('rock', x, terrainHeight(x, z) - s * 0.25, z, s * 1.3, s, s * 1.2, b, [0.50, 0.45, 0.39], () => put(x, terrainHeight(x, z) - s * 0.25, z, s, s * 0.8, s, b, 0.50, 0.45, 0.39, 0), true); } else stTree(put, x, z, tk, 6 + rnd() * 7, rnd); }
  }
}
// last of all, the roads themselves: small things standing on the tarmac are cleared away, and where a road crosses water or
// a low platform it runs on a deck that climbs no more than 12 cm a metre, with parapets over the water
function roadWorks(put, R) { runAll(roadWorksJob(put, R)); }
function* roadWorksJob(put, R) {
  const big = new Map(), all = R.slice(), K = (x, z) => Math.floor(x / 128) * 100003 + Math.floor(z / 128); let n = 0;
  const on = (b, x, z, m) => { const dx = x - b[0], dz = z - b[2], c = Math.cos(b[6]), s = Math.sin(b[6]); return Math.abs(dx * c + dz * s) < b[3] / 2 + m && Math.abs(-dx * s + dz * c) < b[5] / 2 + m; };
  yield* slices(all.length, 12000, (q, e) => { for (; q < e; q++) {
    const b = all[q]; let keep = true; const x = b[0], z = b[2], L = Math.max(b[3], b[5]);
    if (x < -80000 && b[10] < 2.5) {
      if (L < 47) {
        const r = Math.hypot(b[3], b[5]) / 2 + ROAD_W;
        if (roadDist(x, z) >= r + 0.5) { R[n++] = b; continue; }   // most boxes are nowhere near a road: the ground under them need not be measured
        const c0 = Math.cos(b[6]), s0 = Math.sin(b[6]); let lo = terrainHeight(x, z);   // the lowest ground under it: on a slope a box can stand proud on its downhill side
        for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const ux = u * b[3] / 2, vz = v * b[5] / 2; lo = Math.min(lo, terrainHeight(x + ux * c0 - vz * s0, z + ux * s0 + vz * c0)); }
        if (b[1] < terrainHeight(x, z) + 9 && b[1] + b[4] > lo + 0.2) {   // walk its outline and middle: is any of it on the road?
          const c = Math.cos(b[6]), s = Math.sin(b[6]), nu = Math.max(1, Math.ceil(b[3] / 3)), nv = Math.max(1, Math.ceil(b[5] / 3));
          for (let i = 0; i <= nu && keep; i++) for (let j = 0; j <= nv; j++) { const u = (i / nu - 0.5) * b[3], v = (j / nv - 0.5) * b[5]; if (roadDist(x + u * c - v * s, z + u * s + v * c) < ROAD_W + 0.3) { keep = false; break; } }
        }
      } else if (b[10] < 0.5) { const r = Math.hypot(b[3], b[5]) / 2 + 2; for (let i = Math.floor((x - r) / 128); i <= Math.floor((x + r) / 128); i++) for (let j = Math.floor((z - r) / 128); j <= Math.floor((z + r) / 128); j++) { const k = i * 100003 + j, l = big.get(k); if (l) l.push(b); else big.set(k, [b]); } }
    }
    if (keep) R[n++] = b;
  } });
  R.length = n; mdlPrune(R, all); yield;
  const STEP = 5, ends = new Map(), lines = [], key = p => Math.round(p[0]) + ',' + Math.round(p[1]), down = (h, g, d) => h - d * (h > g + 4 ? 0.28 : 0.12);   // high over a drop the deck comes down faster
  for (const S of SITES) { yield; for (const L of ROADS[S.i]) {
    const P = []; for (let i = 0; i < L.length - 1; i++) { const [ax, az] = L[i], [bx, bz] = L[i + 1], l = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(l / STEP)); for (let k = 0; k < m; k++) P.push([ax + (bx - ax) * k / m, az + (bz - az) * k / m]); } P.push(L[L.length - 1]);
    const N = P.length, g = P.map(p => terrainHeight(p[0], p[1])), h = g.slice(), at = new Float64Array(N), wet = new Uint8Array(N), top = new Float64Array(N);
    for (let i = 0; i < N; i++) { const [x, z] = P[i]; if (i) at[i] = at[i - 1] + Math.hypot(x - P[i - 1][0], z - P[i - 1][1]); wet[i] = siteWater(x, z) ? 1 : 0; }
    for (let i = 0; i < N; i++) if (!wet[i] && (wet[i - 1] || wet[i + 1] || wet[i - 2] || wet[i + 2])) h[i] = g[i] = Math.min(g[i], drawnHeight(P[i][0], P[i][1]));   // by the water the drawn bank dips below the true one: the ramp starts from what you see
    for (let i = 0; i < N; i++) { const [x, z] = P[i];
      if (wet[i]) { if (Math.abs(g[Math.min(N - 1, i + 1)] - g[Math.max(0, i - 1)]) < 4) h[i] = Math.max(h[i], g[i] + 1.5); else wet[i] = 0; }   // (a steep bank is not the water)
      for (const b of big.get(K(x, z)) || []) { const t = b[1] + b[4]; if (t > h[i] + 0.1 && t < g[i] + 4.3 && b[1] < g[i] + 0.8 && on(b, x, z, STEP / 2)) { h[i] = t; top[i] = on(b, x, z, 0) ? t : 0; } } }
    lines.push([P, N, g, h, at, wet, top]);
  } }
  const spot = new Map(), SK = (x, z) => Math.floor(x / 11) * 100003 + Math.floor(z / 11);
  const hot = new Uint8Array(1 << 20), HK = k => (Math.imul(k, 0x9E3779B1) ^ k) & 0xFFFFF;   // a quick "maybe something raised nearby" by square: most road points have nothing to level with
  const keys = lines.map(([P]) => Float64Array.from(P, p => SK(p[0], p[1])));
  for (let pass = 0; pass < 10; pass++) {   // level with one another where they meet or run side by side
    yield; spot.clear(); for (const [P, N, g, h] of lines) for (let i = 0; i < N; i++) if (h[i] > g[i] + 0.05) { const k = SK(P[i][0], P[i][1]), l = spot.get(k); if (l) l.push([P[i], h[i]]); else spot.set(k, [[P[i], h[i]]]); }
    hot.fill(0); for (const k of spot.keys()) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) hot[HK(k + a * 100003 + b)] = 1;
    if (pass) for (let li = 0; li < lines.length; li++) for (let [P, N, g, h] = lines[li], i = 0; i < N; i++) if (hot[HK(keys[li][i])]) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const [p, y] of spot.get(SK(P[i][0] + a * 11, P[i][1] + b * 11)) || []) { const d = Math.hypot(p[0] - P[i][0], p[1] - P[i][1]); if (d < 11) h[i] = Math.max(h[i], y - 0.12 * d); }
    for (const [P, N, g, h, at] of lines) {
    for (const i of [0, N - 1]) h[i] = Math.max(h[i], ends.get(key(P[i])) || -1e9);
    for (let i = 1; i < N; i++) if (h[i - 1] > g[i - 1] + 0.05) h[i] = Math.max(h[i], down(h[i - 1], g[i], at[i] - at[i - 1]));
    for (let i = N - 2; i >= 0; i--) if (h[i + 1] > g[i + 1] + 0.05) h[i] = Math.max(h[i], down(h[i + 1], g[i], at[i + 1] - at[i]));
    for (const i of [0, N - 1]) ends.set(key(P[i]), h[i]);
  } }
  yield* slices(lines.length, 80, (q, e) => { for (; q < e; q++) for (let [P, N, g, h, at, wet, top] = lines[q], i = 0; i < N - 1; i++) {
    const gm = Math.min(g[i], g[i + 1]), [ax, az] = P[i], [bx, bz] = P[i + 1], l = at[i + 1] - at[i]; if (l < 0.5 || (top[i] && top[i + 1] && h[i] < top[i] + 0.05 && h[i + 1] < top[i + 1] + 0.05) || Math.max(h[i] - g[i], h[i + 1] - g[i + 1]) < 0.06) continue;
    const f = Math.atan2(-(bx - ax), bz - az), x = (ax + bx) / 2, z = (az + bz) / 2, nx = (bz - az) / l, nz = -(bx - ax) / l, yy = (h[i] + h[i + 1]) / 2, m = Math.max(1, Math.ceil(Math.abs(h[i + 1] - h[i]) / 0.4));
    for (let k = 0; k < m; k++) { const t = (k + 0.5) / m; const y = h[i] + (h[i + 1] - h[i]) * t, b = yy > gm + 5 ? y - 1.3 : gm - 2; put(ax + (bx - ax) * t, b, az + (bz - az) * t, 9, y - b, l / m + 0.3, f, 0.34, 0.34, 0.35, 0.25); }
    if (yy > gm + 5 && i % 5 === 0) put(x, gm - 2, z, 7, yy - gm + 0.6, 1.8, f, 0.66, 0.64, 0.60, 0.25);   // high up it is a bridge on piers
    if (wet[i] || wet[i + 1] || yy > gm + 2) for (const d of [-1, 1]) if (roadDist(x + nx * d * 12, z + nz * d * 12) > 7) put(x + nx * d * 4.3, yy, z + nz * d * 4.3, 0.4, 0.5, l + 0.6, f, 0.9, 0.88, 0.8, 0);
  } });
}
function stopLandmarks(put, R) { runAll(stopLandmarksJob(put, R)); }
function* stopLandmarksJob(put, R) {
  yield* circuitRoadsJob(); STOP_USED.clear();
  const from = R.length;
  yield* slices(STOPS.length, 10, (a, b) => { for (; a < b; a++) buildStop(stopKit(put, STOPS[a])); });
  yield* slices(R.length, 20000, (i, e) => { for (; i < e; i++) { const b = R[i]; if (b[0] < -80000 && (i >= from || b[10] < 3)) stMark(b[0], b[2], Math.min(70, Math.hypot(b[3], b[5]) / 2 + 3)); } });
  for (const S of SITES) if (SITE_STOPS[S.i].length) { roadside(put, S); yield; }
  yield* slices(STOPS.length, 8, (a, b) => { for (; a < b; a++) stopTown(put, STOPS[a]); });
  for (const S of SITES) if (SITE_STOPS[S.i].length) { openCountry(put, S); yield; }
}
