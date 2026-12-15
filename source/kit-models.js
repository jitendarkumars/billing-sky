// ---- houses and vehicles built in code, in layers the way real ones are: dark shiny glass set in raised frames with a
// sill under and a sunshade over, plinths, string courses and bracketed cornices; on wheels, a curved body with its
// glass, trim, lamps, bumpers and hubbed wheels. Metres; the front faces +z. Palette rows: r, g, b, tinted, shine (-1 glows at night) ----
(function () {
  const pack = KIT.pack, TAU = Math.PI * 2;
  function make() {
    const F = [], o = { F };
    o.quad = (a, b, c, d, out, m) => { F.push([[a, b, c], out, [m, m, m]], [[a, c, d], out, [m, m, m]]); };
    // a box: middle x and z, bottom y; w, h, d
    o.box = (x, y, z, w, h, d, m) => {
      const X = [x - w / 2, x + w / 2], Y = [y, y + h], Z = [z - d / 2, z + d / 2];
      for (const s of [0, 1]) { const q = s * 2 - 1;
        o.quad([X[s], Y[0], Z[0]], [X[s], Y[1], Z[0]], [X[s], Y[1], Z[1]], [X[s], Y[0], Z[1]], [q, 0, 0], m);
        o.quad([X[0], Y[s], Z[0]], [X[1], Y[s], Z[0]], [X[1], Y[s], Z[1]], [X[0], Y[s], Z[1]], [0, q, 0], m);
        o.quad([X[0], Y[0], Z[s]], [X[1], Y[0], Z[s]], [X[1], Y[1], Z[s]], [X[0], Y[1], Z[s]], [0, 0, q], m); }
    };
    // an outline pushed along an axis (0 x: points are [z, y]; 2 z: points are [x, y]) from a to b, its two ends bevelled by e
    o.push = (P, ax, a, b, m, e, me) => {
      const n = P.length, c = [P.reduce((s, p) => s + p[0], 0) / n, P.reduce((s, p) => s + p[1], 0) / n], at = (p, t) => ax ? [p[0], p[1], t] : [t, p[1], p[0]], vec = (u, v, t) => ax ? [u, v, t] : [t, v, u];
      let A = 0; for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; } const sg = A > 0 ? 1 : -1;
      const big = Math.max(...P.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))), k = e ? 1 - e / big : 1, I = P.map(p => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]), end = me === undefined ? m : me;
      for (let i = 0; i < n; i++) {
        const p = P[i], q = P[(i + 1) % n], p2 = I[i], q2 = I[(i + 1) % n], N = [(q[1] - p[1]) * sg, -(q[0] - p[0]) * sg], l = Math.hypot(...N) || 1, u = N[0] / l, v = N[1] / l, e0 = e || 0;
        o.quad(at(p, a + e0), at(q, a + e0), at(q, b - e0), at(p, b - e0), vec(u, v, 0), m);
        for (const [t0, t1, s] of [[a, a + e0, -1], [b, b - e0, 1]]) { if (e0) o.quad(at(p2, t0), at(q2, t0), at(q, t1), at(p, t1), vec(u, v, s * 1.2), m); F.push([[at(c, t0), at(p2, t0), at(q2, t0)], vec(0, 0, s), [end, end, end]]); }
      }
    };
    o.rod = (p, q, r, m, n) => {
      n = n || 6; const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(...d), w = d.map(v => v / L), h = Math.abs(w[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      let u = [w[1] * h[2] - w[2] * h[1], w[2] * h[0] - w[0] * h[2], w[0] * h[1] - w[1] * h[0]]; const ul = Math.hypot(...u); u = u.map(v => v / ul);
      const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]], at = (c, a) => [0, 1, 2].map(i => c[i] + (u[i] * Math.cos(a) + v[i] * Math.sin(a)) * r);
      for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, mid = (a + b) / 2; o.quad(at(p, a), at(p, b), at(q, b), at(q, a), [0, 1, 2].map(k => u[k] * Math.cos(mid) + v[k] * Math.sin(mid)), m); F.push([[p, at(p, a), at(p, b)], w.map(x => -x), [m, m, m]], [[q, at(q, a), at(q, b)], w, [m, m, m]]); }
    };
    // a wheel on an axle along x: rounded tyre, rim, dish and hub on the outside (s the way it faces)
    o.wheel = (x, y, z, R, w, s, ty, rim, hub) => {
      const N = 18, S = [[-w / 2, R * 0.6, ty], [-w / 2, R * 0.93, ty], [-w * 0.32, R, ty], [w * 0.32, R, ty], [w / 2, R * 0.93, ty], [w / 2, R * 0.66, rim], [w * 0.42, R * 0.6, rim], [w * 0.22, R * 0.48, rim], [w * 0.3, R * 0.22, hub], [w * 0.52, R * 0.18, hub], [w * 0.56, 0, hub]];
      for (let k = 0; k + 1 < S.length; k++) for (let i = 0; i < N; i++) {
        const P = (q, j) => { const a = j / N * TAU; return [x + S[q][0] * s, y + Math.sin(a) * S[q][1], z + Math.cos(a) * S[q][1]]; }, a = (i + 0.5) / N * TAU, dx = S[k + 1][0] - S[k][0], dr = S[k + 1][1] - S[k][1], out = [-dr * s, Math.sin(a) * dx, Math.cos(a) * dx], m = S[k][2];
        F.push([[P(k, i), P(k, i + 1), P(k + 1, i + 1)], out, [m, m, m]], [[P(k, i), P(k + 1, i + 1), P(k + 1, i)], out, [m, m, m]]);
      }
    };
    // something flat on a wall: side 0 front, 1 right, 2 back, 3 left of a W by D house; u along the wall (to the right, seen from outside), y its bottom, e how far out it starts, t how thick
    o.on = (W, D, side, u, y, e, w, h, t, m) => {
      const q = (side % 2 ? W : D) / 2 + e + t / 2;
      if (side === 0) o.box(u, y, q, w, h, t, m); else if (side === 2) o.box(-u, y, -q, w, h, t, m); else if (side === 1) o.box(q, y, -u, t, h, w, m); else o.box(-q, y, u, t, h, w, m);
    };
    return o;
  }
  // rounded rectangle outline, its bottom at y
  const rr = (w, h, y, r, top) => { const P = [], n = 4, rt = top || r; for (const [cx, cy, a0, R] of [[w / 2 - r, y + r, -Math.PI / 2, r], [w / 2 - rt, y + h - rt, 0, rt], [-w / 2 + rt, y + h - rt, Math.PI / 2, rt], [-w / 2 + r, y + r, Math.PI, r]]) for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI / 2; P.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); } return P; };

  // ---- houses: modelled in metres, then shrunk to the 1 x 1 x 1 the game stretches to each house's own size ----
  const HP = [[255, 255, 255, 1, 0], [214, 208, 194, 1, 0], [244, 238, 222, 0, 0], [44, 58, 70, 0, -1], [118, 110, 102, 0, 0], [104, 62, 36, 0, 10], [70, 42, 26, 0, 0], [58, 60, 64, 0, 40], [40, 104, 112, 0, 8], [176, 168, 154, 0, 0], [176, 48, 34, 0, 10], [232, 176, 40, 0, 10], [92, 96, 102, 0, 30], [201, 162, 63, 0, 80]];
  const WALL = 0, SHADE = 1, TRIM = 2, GLASS = 3, STONE = 4, WOOD = 5, DARK = 6, IRON = 7, SHUT = 8, PALE = 9, RED = 10, YELL = 11, STEEL = 12, BRASS = 13;
  function win(o, W, D, s, u, y, w, h, kind) {   // y: the bottom of the glass
    const b = (du, dy, e, ww, hh, t, m) => o.on(W, D, s, u + du, y + dy, e, ww, hh, t, m);
    b(0, 0, 0, w, h, 0.02, GLASS);
    for (const q of [-1, 1]) b(q * (w / 2 + 0.06), -0.06, 0, 0.12, h + 0.12, 0.1, TRIM);
    b(0, h, 0, w + 0.24, 0.12, 0.1, TRIM); b(0, -0.1, 0, w + 0.4, 0.1, 0.2, TRIM);                 // head, sill
    b(0, 0, 0.02, 0.05, h, 0.04, TRIM); b(0, h * 0.62, 0.02, w, 0.05, 0.04, TRIM);                  // glazing bars
    b(0, h + 0.2, 0, w + 0.7, 0.09, 0.5, SHADE); for (const q of [-1, 1]) b(q * (w / 2 + 0.2), h + 0.04, 0, 0.1, 0.16, 0.3, SHADE);   // the chajja, a sunshade on two brackets
    if (kind === 1) for (const q of [-1, 1]) { b(q * (w / 2 + 0.34), 0, 0, w * 0.46, h, 0.06, SHUT); for (let k = 0; k < 4; k++) b(q * (w / 2 + 0.34), h * (0.1 + k * 0.22), 0.06, w * 0.36, 0.05, 0.03, SHUT); }   // louvred shutters
    if (kind === 2) for (let k = 0; k < 5; k++) b(-w / 2 + w * (k + 0.5) / 5, 0, 0.1, 0.03, h, 0.03, IRON);   // a grille
  }
  function door(o, W, D, s, u, y, w, h, m) {
    const b = (du, dy, e, ww, hh, t, c) => o.on(W, D, s, u + du, y + dy, e, ww, hh, t, c);
    for (const q of [-1, 1]) { b(q * w / 4, 0, 0, w / 2 - 0.03, h, 0.05, m); for (const k of [0.12, 0.54]) b(q * w / 4, h * k, 0.05, w * 0.3, h * 0.33, 0.03, DARK); b(q * (w / 2 + 0.08), 0, 0, 0.16, h + 0.16, 0.14, TRIM); }
    b(0, h, 0, w + 0.5, 0.2, 0.18, TRIM); b(0.09, h * 0.48, 0.05, 0.06, 0.12, 0.05, BRASS);
    for (let k = 0; k < 2; k++) b(0, -0.2 - k * 0.2, 0, w + 0.5 + k * 0.4, 0.2, 0.35 + k * 0.32, STONE);
  }
  function cornice(o, W, D, y) {
    for (let s = 0; s < 4; s++) {
      const L = s % 2 ? D : W; o.on(W, D, s, 0, y - 0.16, 0, L + 0.1, 0.16, 0.22, TRIM); o.on(W, D, s, 0, y - 0.5, 0, L, 0.06, 0.06, SHADE);
      for (let x = -L / 2 + 0.3; x < L / 2; x += 0.62) o.on(W, D, s, x, y - 0.4, 0, 0.16, 0.24, 0.16, TRIM);
    }
  }
  const shrink = (F, W, H, D) => F.map(([P, out, m]) => [P.map(p => [p[0] / W, p[1] / H, p[2] / D]), [out[0] * W, out[1] * H, out[2] * D], m]);
  const G = 0.8;   // this much of a house is under the ground
  function base(o, W, H, D) { o.box(0, 0, 0, W, H, D, WALL); o.box(0, 0, 0, W + 0.2, G + 0.35, D + 0.2, STONE); for (const x of [-1, 1]) for (const z of [-1, 1]) o.box(x * (W / 2 - 0.12), G, z * (D / 2 - 0.12), 0.36, H - G, 0.36, SHADE); }
  function pipe(o, W, H, D) { o.rod([W / 2 + 0.1, G, D / 2 - 0.5], [W / 2 + 0.1, H - 0.1, D / 2 - 0.5], 0.05, STEEL, 6); }
  for (const v of [0, 1]) {   // one storey: a village house, or a shop
    const W = 8.5, H = 4.6, D = 6.5, o = make(), y = G + 0.35; base(o, W, H, D);
    if (!v) {
      door(o, W, D, 0, -0.4, y, 1.2, 2.2, WOOD); win(o, W, D, 0, -2.9, y + 0.85, 1.1, 1.3, 1); win(o, W, D, 0, 2.5, y + 0.85, 1.3, 1.3, 1);
      o.box(0, G + 2.95, D / 2 + 0.5, W + 0.1, 0.1, 1.0, SHADE); for (const x of [-4, -1.5, 1.1, 4]) { o.box(x, G + 0.35, D / 2 + 0.85, 0.16, 2.6, 0.16, WOOD); o.box(x, G + 2.75, D / 2 + 0.85, 0.4, 0.2, 0.22, WOOD); }   // a veranda on wooden posts
      o.box(0, 0, D / 2 + 0.5, W + 0.1, G + 0.3, 1.0, STONE);
    } else {   // rolled shutter half up, the counter, a striped awning and the signboard
      o.on(W, D, 0, -1.2, y, 0, 4.6, 2.4, 0.04, DARK); o.on(W, D, 0, -1.2, y + 1.7, 0.04, 4.6, 0.8, 0.08, STEEL); for (let k = 0; k < 5; k++) o.on(W, D, 0, -1.2, y + 1.74 + k * 0.15, 0.12, 4.6, 0.05, 0.03, IRON);
      for (const q of [-1, 1]) o.on(W, D, 0, -1.2 + q * 2.42, y, 0, 0.24, 2.6, 0.2, TRIM); o.on(W, D, 0, -1.2, y, 0.05, 4, 0.9, 0.5, WOOD); o.on(W, D, 0, -1.2, y + 0.9, 0.0, 4.2, 0.07, 0.65, PALE);
      for (let k = 0; k < 10; k++) { const x = -3.6 + k * 0.48 + 0.24, z = D / 2, m = k % 2 ? RED : TRIM; o.quad([x - 0.24, y + 2.75, z + 0.06], [x + 0.24, y + 2.75, z + 0.06], [x + 0.24, y + 2.3, z + 1.25], [x - 0.24, y + 2.3, z + 1.25], [0, 1, 0.4], m); o.box(x, y + 2.12, z + 1.25, 0.48, 0.2, 0.03, m); }
      o.on(W, D, 0, -1.2, y + 2.78, 0, 5, 0.6, 0.12, YELL); o.on(W, D, 0, -1.2, y + 2.86, 0.12, 4.7, 0.44, 0.02, RED); for (let k = 0; k < 8; k++) o.on(W, D, 0, -3.1 + k * 0.54, y + 2.95, 0.14, 0.34, 0.26, 0.02, TRIM);
      for (const [x, m] of [[-2.8, RED], [-2.2, YELL], [-1.5, SHUT], [-0.8, YELL], [0, RED]]) o.on(W, D, 0, x, y + 0.97, 0.2, 0.42, 0.34, 0.36, m);
      door(o, W, D, 0, 2.7, y, 1.1, 2.2, SHUT);
    }
    win(o, W, D, 1, -1.5, y + 0.9, 1.0, 1.2, 2); win(o, W, D, 1, 1.5, y + 0.9, 1.0, 1.2, 2); win(o, W, D, 3, -1.5, y + 0.9, 1.0, 1.2, 2); win(o, W, D, 3, 1.5, y + 0.9, 1.0, 1.2, 2);
    win(o, W, D, 2, -2.4, y + 0.9, 1.0, 1.2, 0); door(o, W, D, 2, 1.6, y, 1.0, 2.1, WOOD); cornice(o, W, D, H); pipe(o, W, H, D);
    pack(v ? 'shop1' : 'house1', shrink(o.F, W, H, D), HP);
  }
  for (const v of [0, 1]) {   // two storeys: a town house with a balcony, or a shop under a home with a jharokha
    const W = 8.5, H = 7.8, D = 7.5, o = make(), y = G + 0.35, y2 = G + 3.6; base(o, W, H, D);
    for (let s = 0; s < 4; s++) { o.on(W, D, s, 0, y2 - 0.25, 0, (s % 2 ? D : W) + 0.1, 0.22, 0.14, TRIM); o.on(W, D, s, 0, y2 - 0.36, 0, (s % 2 ? D : W), 0.08, 0.07, SHADE); }
    if (!v) {
      door(o, W, D, 0, -0.2, y, 1.3, 2.3, WOOD); win(o, W, D, 0, -2.8, y + 0.85, 1.2, 1.4, 1); win(o, W, D, 0, 2.6, y + 0.85, 1.2, 1.4, 1);
      o.box(-0.2, y2 - 0.3, D / 2 + 0.55, 5.4, 0.18, 1.1, SHADE); for (const x of [-2.5, -0.9, 0.7, 2.2]) { o.box(x, y2 - 0.75, D / 2 + 0.2, 0.16, 0.45, 0.4, SHADE); o.box(x, y2 - 0.5, D / 2 + 0.45, 0.16, 0.2, 0.8, SHADE); }   // the balcony on its brackets
      o.box(-0.2, y2 + 0.8, D / 2 + 1.05, 5.4, 0.08, 0.1, WOOD); for (let k = 0; k < 19; k++) o.box(-2.83 + k * 0.292, y2 - 0.12, D / 2 + 1.05, 0.05, 0.92, 0.05, k % 6 ? IRON : WOOD); for (const q of [-1, 1]) { o.box(-0.2 + q * 2.65, y2 + 0.8, D / 2 + 0.55, 0.1, 0.08, 1.1, WOOD); for (let k = 0; k < 4; k++) o.box(-0.2 + q * 2.65, y2 - 0.12, D / 2 + 0.15 + k * 0.25, 0.05, 0.92, 0.05, IRON); }
      door(o, W, D, 0, -0.2, y2 - 0.1, 1.2, 2.1, SHUT); win(o, W, D, 0, -2.2, y2 + 0.75, 0.9, 1.4, 0); win(o, W, D, 0, 1.8, y2 + 0.75, 0.9, 1.4, 0);
    } else {
      for (const x of [-2.2, 1.6]) { o.on(W, D, 0, x, y, 0, 3, 2.3, 0.04, DARK); o.on(W, D, 0, x, y + (x < 0 ? 1.9 : 0), 0.04, 3, x < 0 ? 0.4 : 2.3, 0.06, STEEL); if (x > 0) for (let k = 0; k < 13; k++) o.on(W, D, 0, x, y + 0.08 + k * 0.17, 0.1, 3, 0.05, 0.03, IRON); for (const q of [-1, 1]) o.on(W, D, 0, x + q * 1.62, y, 0, 0.24, 2.5, 0.2, TRIM); o.on(W, D, 0, x, y + 2.35, 0, 3.4, 0.5, 0.14, x < 0 ? RED : SHUT); for (let k = 0; k < 6; k++) o.on(W, D, 0, x - 1.2 + k * 0.48, y + 2.47, 0.14, 0.3, 0.24, 0.02, TRIM); }
      o.on(W, D, 0, -2.2, y, 0.05, 2.6, 0.9, 0.5, WOOD); for (let k = 0; k < 4; k++) o.on(W, D, 0, -3 + k * 0.5, y + 0.9, 0.15, 0.36, 0.3, 0.3, [RED, YELL, SHUT, YELL][k]);
      const jx = 0, jz = D / 2;   // the jharokha: a bay of arches on corbels, under a little curved roof
      o.box(jx, y2 + 0.1, jz + 0.45, 2.6, 0.5, 0.9, SHADE); o.box(jx, y2 - 0.1, jz + 0.35, 2.2, 0.2, 0.7, TRIM); o.box(jx, y2 - 0.3, jz + 0.2, 1.8, 0.2, 0.4, TRIM); o.box(jx, y2 + 0.6, jz + 0.1, 2.3, 1.6, 0.2, GLASS);
      for (const x of [-1.2, -0.4, 0.4, 1.2]) o.box(jx + x, y2 + 0.6, jz + 0.8, 0.14, 1.6, 0.14, TRIM); for (const x of [-0.8, 0, 0.8]) { o.box(jx + x, y2 + 2, jz + 0.8, 0.7, 0.2, 0.1, TRIM); o.box(jx + x, y2 + 0.6, jz + 0.84, 0.66, 0.5, 0.04, WALL); o.box(jx + x, y2 + 0.72, jz + 0.87, 0.4, 0.26, 0.03, TRIM); }
      o.box(jx, y2 + 2.2, jz + 0.5, 3, 0.1, 1.2, TRIM); o.push([[-1.4, y2 + 2.3], [1.4, y2 + 2.3], [1.15, y2 + 2.62], [0.6, y2 + 2.88], [0, y2 + 2.96], [-0.6, y2 + 2.88], [-1.15, y2 + 2.62]], 2, jz - 0.05, jz + 0.95, SHADE, 0.12);
      win(o, W, D, 0, -2.9, y2 + 0.75, 1.1, 1.4, 1); win(o, W, D, 0, 2.9, y2 + 0.75, 1.1, 1.4, 1);
    }
    for (const s of [1, 3]) for (const u of [-2.2, 0.2, 2.4]) { win(o, W, D, s, u, y + 0.9, 0.9, 1.3, 2); win(o, W, D, s, u, y2 + 0.75, 0.9, 1.3, 0); }
    for (const u of [-2.4, 2.4]) { win(o, W, D, 2, u, y2 + 0.75, 1, 1.3, 0); win(o, W, D, 2, u, y + 0.9, 1, 1.3, 2); } door(o, W, D, 2, 0, y, 1.1, 2.1, WOOD); cornice(o, W, D, H); pipe(o, W, H, D);
    pack(v ? 'shop2' : 'house2', shrink(o.F, W, H, D), HP);
  }
  {   // a gable roof of tile or slate in courses, with its ridge, fascias and the gable walls; 1 x 1 x 1, the ridge along x
    const o = make(), n = 9, T = (z, y) => y;
    for (const s of [-1, 1]) for (let k = 0; k < n; k++) {   // each course sits a little proud of the one below
      const z0 = 0.5 - k * 0.5 / n, z1 = 0.5 - (k + 1) * 0.5 / n - 0.004, y0 = 1 - z0 * 2 + 0.035, y1 = 1 - z1 * 2 + 0.008, m = k % 2;
      o.quad([-0.5, y0, s * z0], [0.5, y0, s * z0], [0.5, y1, s * z1], [-0.5, y1, s * z1], [0, 1, s * 2], m); o.quad([-0.5, y0 - 0.05, s * z0], [0.5, y0 - 0.05, s * z0], [0.5, y0, s * z0], [-0.5, y0, s * z0], [0, 0, s], 2);
    }
    o.box(0, 0.98, 0, 1.01, 0.055, 0.035, 0); for (const x of [-1, 1]) { o.F.push([[[x * 0.475, 0, -0.48], [x * 0.475, 0, 0.48], [x * 0.475, 0.97, 0]], [x, 0, 0], [3, 3, 3]]); o.box(x * 0.476, 0.34, 0, 0.02, 0.2, 0.09, 4); for (const s of [-1, 1]) o.quad([x * 0.5, 0.03, s * 0.5], [x * 0.5, -0.07, s * 0.5], [x * 0.5, 0.92, 0], [x * 0.5, 1.02, 0], [x, 0, 0], 4); }
    for (const s of [-1, 1]) for (let k = 0; k < 11; k++) o.box(-0.47 + k * 0.094, -0.04, s * 0.475, 0.018, 0.06, 0.05, 4);   // rafter ends under the eaves
    pack('roof', o.F, [[255, 255, 255, 1, 4], [222, 222, 222, 1, 4], [128, 128, 128, 1, 0], [206, 196, 178, 0, 0], [102, 66, 41, 0, 0]]);
  }

  // ---- vehicles ----
  const VP = [[255, 255, 255, 1, 60], [238, 230, 208, 0, 45], [20, 30, 38, 0, 100], [26, 26, 29, 0, 8], [16, 16, 18, 0, 4], [196, 200, 206, 0, 100], [250, 236, 190, 0, -1], [214, 34, 26, 0, -1], [112, 68, 40, 0, 10], [150, 120, 60, 0, 0], [60, 62, 66, 0, 40], [190, 46, 36, 0, 20], [34, 116, 66, 0, 50], [246, 196, 40, 0, 40], [240, 150, 30, 0, -1]];
  const BODY = 0, CREAM = 1, PANE = 2, BLACK = 3, TYRE = 4, CHROME2 = 5, LAMP = 6, TAIL = 7, WOOD2 = 8, SACK = 9, STEEL2 = 10, RED2 = 11, GREEN = 12, GOLD = 13, AMBER = 14;
  // nothing but the wing casts a shadow, and a car without one looks as if it hangs in the air: a dark patch under each
  const under = (o, w, z0, z1) => o.box(0, 0.05, (z0 + z1) / 2, w, 0.02, z1 - z0, TYRE);
  const four = (o, zf, zb, x, R, w) => { for (const z of [zf, zb]) for (const s of [-1, 1]) { o.wheel(s * x, R, z, R, w, s, TYRE, STEEL2, CHROME2); o.push([...Array(9)].map((_, i) => { const a = i / 8 * Math.PI; return [z + Math.cos(a) * R * 1.18, R + Math.sin(a) * R * 1.18]; }).concat([[z - R * 1.18, R * 0.7], [z + R * 1.18, R * 0.7]]), 0, s * (x + w * 0.5 + 0.012) - 0.01, s * (x + w * 0.5 + 0.012) + 0.01 - s * 0.16, BLACK); } };
  {   // a state-transport bus: 10 m, with a raked windscreen, sliding windows between pillars, and luggage on the roof
    const o = make(), S = [[-5, 0.5], [-5.02, 1.4], [-4.96, 2.7], [-4.75, 2.98], [-4.4, 3.08], [4.2, 3.08], [4.6, 2.98], [4.78, 2.75], [5.0, 1.55], [5.06, 1.2], [5.02, 0.5]];
    o.push(S, 0, -1.25, 1.25, BODY, 0.12);
    for (const s of [-1, 1]) {
      const X = s * 1.256; o.box(X, 1.42, -0.1, 0.02, 0.1, 9.8, CREAM); o.box(X, 2.5, -0.3, 0.02, 0.1, 9, CREAM); o.box(X, 0.86, -0.1, 0.02, 0.06, 9.8, CREAM); o.box(X, 0.5, 0, 0.03, 0.2, 9.9, BLACK);
      for (let k = 0; k < 8; k++) { const z = -4.2 + k * 1.02; if (s > 0 && k === 7) continue; o.box(X, 1.6, z, 0.018, 0.84, 0.9, PANE); o.box(X + s * 0.006, 1.6, z, 0.02, 0.84, 0.035, CHROME2); o.box(X + s * 0.008, 1.62, z, 0.02, 0.03, 0.9, CHROME2); for (const b of [1.76, 1.9]) o.box(X + s * 0.02, b, z, 0.015, 0.02, 0.94, STEEL2); }
      o.box(X, 1.6, 4.25, 0.018, 0.84, 0.7, PANE); o.rod([s * 1.22, 2.2, 4.75], [s * 1.5, 2.25, 4.95], 0.02, BLACK); o.box(s * 1.54, 1.95, 4.95, 0.07, 0.42, 0.22, BLACK);
      o.rod([s * 1.0, 3.35, -4], [s * 1.0, 3.35, 2], 0.025, STEEL2); for (let k = 0; k < 7; k++) o.rod([s * 1.0, 3.06, -4 + k], [s * 1.0, 3.35, -4 + k], 0.02, STEEL2);
    }
    o.box(-1.257, 0.55, 2.95, 0.02, 1.95, 0.85, BLACK); o.box(-1.262, 1.5, 2.95, 0.02, 0.9, 0.7, PANE); o.box(-1.28, 0.42, 2.95, 0.2, 0.08, 0.9, STEEL2);   // the door, on the left
    o.quad([-1.08, 1.62, 5.0], [1.08, 1.62, 5.0], [1.02, 2.66, 4.81], [-1.02, 2.66, 4.81], [0, 0.18, 1], PANE); o.box(0, 1.62, 4.93, 0.05, 1.06, 0.16, BLACK); o.box(0, 2.72, 4.72, 1.9, 0.26, 0.14, BLACK); o.box(0, 2.77, 4.8, 1.6, 0.16, 0.02, AMBER);
    o.box(0, 0.95, 5.05, 1.3, 0.36, 0.04, BLACK); for (let k = 0; k < 4; k++) o.box(0, 0.98 + k * 0.09, 5.08, 1.24, 0.03, 0.03, CHROME2); for (const s of [-1, 1]) { o.rod([s * 0.88, 1.12, 5.0], [s * 0.88, 1.12, 5.1], 0.15, CHROME2, 12); o.rod([s * 0.88, 1.12, 5.09], [s * 0.88, 1.12, 5.115], 0.12, LAMP, 12); o.box(s * 1.1, 1.06, 5.05, 0.1, 0.14, 0.04, AMBER); o.box(s * 1.05, 1.0, -5.02, 0.14, 0.3, 0.05, TAIL); o.rod([s * 0.4 - 0.4, 0.6, -5.12], [s * 0.4 - 0.4, 3.1, -5.12], 0.025, STEEL2); o.rod([s * 0.5, 1.66, 5.02], [s * 0.2, 2.2, 4.94], 0.012, BLACK); }
    for (let k = 0; k < 7; k++) o.rod([-0.8, 0.75 + k * 0.34, -5.12], [0, 0.75 + k * 0.34, -5.12], 0.018, STEEL2); o.box(0, 0.42, 5.1, 2.4, 0.22, 0.16, CHROME2); o.box(0, 0.42, -5.1, 2.4, 0.2, 0.14, STEEL2); o.box(0.5, 1.6, -5.0, 1.0, 0.8, 0.04, PANE); o.box(0.5, 0.7, -5.04, 0.6, 0.16, 0.03, GOLD);
    for (const [x, z, w, h, d, m] of [[-0.3, -3, 1.1, 0.4, 0.9, WOOD2], [0.4, -2, 0.8, 0.55, 0.7, SACK], [-0.4, -1.2, 0.9, 0.35, 0.6, RED2], [0.3, -0.3, 1, 0.45, 0.8, SACK], [-0.4, 0.9, 0.8, 0.5, 0.9, GREEN]]) o.box(x, 3.08, z, w, h, d, m);
    four(o, 3.45 - 1.6, -2.9, 1.08, 0.5, 0.32); under(o, 2.4, -4.9, 4.9); pack('bus', o.F, VP);
  }
  {   // the round-shouldered city taxi: an old Ambassador
    const o = make(); o.push([[-2.08, 0.36], [-2.14, 0.6], [-2.06, 0.86], [-1.8, 0.98], [-1.2, 1.04], [0.9, 1.04], [1.5, 1.02], [1.92, 0.94], [2.1, 0.74], [2.12, 0.5], [2.08, 0.36]], 0, -0.82, 0.82, BODY, 0.16);
    o.push([[-1.42, 1.0], [-1.2, 1.16], [-0.86, 1.42], [-0.5, 1.55], [0, 1.585], [0.3, 1.55], [0.5, 1.45], [0.95, 1.0]], 0, -0.72, 0.72, BODY, 0.14);
    for (const s of [-1, 1]) {
      const X = s * 0.724; o.quad([X, 1.08, -1.08], [X, 1.08, -0.3], [X, 1.45, -0.3], [X, 1.4, -0.76], [s, 0, 0], PANE); o.quad([X, 1.08, -0.2], [X, 1.08, 0.74], [X, 1.42, 0.4], [X, 1.46, -0.2], [s, 0, 0], PANE);
      o.box(s * 0.822, 0.92, -0.1, 0.02, 0.03, 3.4, CHROME2); for (const z of [-0.95, -0.25, 0.78]) o.box(s * 0.82, 0.42, z, 0.012, 0.56, 0.018, BLACK); for (const z of [-0.45, 0.5]) o.box(s * 0.835, 0.86, z, 0.04, 0.03, 0.14, CHROME2);
      o.rod([s * 0.56, 0.78, 1.96], [s * 0.56, 0.78, 2.14], 0.15, BODY, 14); o.rod([s * 0.56, 0.78, 2.13], [s * 0.56, 0.78, 2.17], 0.135, CHROME2, 14); o.rod([s * 0.56, 0.78, 2.165], [s * 0.56, 0.78, 2.185], 0.115, LAMP, 14); o.rod([s * 0.56, 0.58, 2.08], [s * 0.56, 0.58, 2.15], 0.05, AMBER, 8);
      o.box(s * 0.66, 0.66, -2.12, 0.12, 0.22, 0.06, TAIL); o.rod([s * 0.8, 1.06, 0.75], [s * 0.95, 1.16, 0.78], 0.015, CHROME2); o.box(s * 0.98, 1.1, 0.78, 0.1, 0.12, 0.05, CHROME2);
    }
    o.quad([-0.6, 1.1, 0.872], [0.6, 1.1, 0.872], [0.54, 1.43, 0.542], [-0.54, 1.43, 0.542], [0, 1, 1], PANE); o.quad([-0.56, 1.14, -1.262], [0.56, 1.14, -1.262], [0.5, 1.4, -0.912], [-0.5, 1.4, -0.912], [0, 1, -1], PANE);
    o.box(0, 0.56, 2.1, 0.78, 0.34, 0.06, BLACK); for (let k = 0; k < 6; k++) o.box(0, 0.58 + k * 0.055, 2.14, 0.76, 0.022, 0.03, CHROME2); for (const z of [2.2, -2.22]) { o.push(rr(1.66, 0.16, 0.34, 0.06), 2, z - 0.05, z + 0.05, CHROME2); for (const s of [-1, 1]) o.box(s * 0.4, 0.32, z, 0.08, 0.26, 0.14, CHROME2); }
    o.box(0, 0.44, 2.27, 0.5, 0.13, 0.02, CREAM); o.box(0, 0.62, -2.15, 0.5, 0.13, 0.02, GOLD); o.box(0, 1.58, -0.1, 0.5, 0.17, 0.2, BLACK); o.box(0, 1.6, 0.01, 0.44, 0.12, 0.02, AMBER); o.box(0, 1.02, 1.6, 0.04, 0.05, 0.9, CHROME2); four(o, 1.3, -1.28, 0.7, 0.33, 0.2); under(o, 1.6, -2.05, 2.05); pack('taxi', o.F, VP);
  }
  {   // the auto-rickshaw: green below, yellow above, open at the sides
    const o = make(); o.box(0, 0.3, 0, 1.2, 0.08, 2.3, BLACK);
    o.push([[-1.3, 0.36], [-1.36, 0.8], [-1.25, 1.02], [-0.42, 1.02], [-0.36, 0.36]], 0, -0.64, 0.64, GREEN, 0.07); o.push([[0.62, 0.36], [0.66, 0.86], [0.8, 1.02], [1.02, 1.0], [1.22, 0.7], [1.2, 0.42]], 0, -0.46, 0.46, GREEN, 0.1);
    for (const s of [-1, 1]) { o.box(s * 0.645, 0.8, -0.85, 0.02, 0.12, 0.9, GOLD); o.box(s * 0.6, 0.38, 0.15, 0.06, 0.14, 1.1, GREEN); o.rod([s * 0.52, 0.95, 0.85], [s * 0.56, 1.66, 0.55], 0.025, BLACK); o.rod([s * 0.6, 1.0, -0.4], [s * 0.58, 1.66, -0.3], 0.025, BLACK); o.box(s * 0.63, 1.1, -0.92, 0.02, 0.36, 0.5, PANE); o.rod([s * 0.5, 1.12, 0.84], [s * 0.68, 1.2, 0.86], 0.012, CHROME2); o.box(s * 0.7, 1.14, 0.86, 0.1, 0.12, 0.03, CHROME2); o.box(s * 0.5, 0.62, -1.36, 0.12, 0.14, 0.04, TAIL); o.box(s * 0.34, 0.76, 1.16, 0.1, 0.06, 0.06, AMBER); }
    o.push([[-1.3, 1.0], [-1.28, 1.5], [-1.1, 1.72], [-0.7, 1.8], [0.4, 1.8], [0.62, 1.7], [0.62, 1.62], [-0.42, 1.62], [-0.5, 1.0]], 0, -0.62, 0.62, GOLD, 0.08); o.box(0, 1.1, -1.3, 0.7, 0.36, 0.03, PANE); o.box(0, 1.63, 0.1, 1.26, 0.05, 1.1, BLACK); for (const z of [-0.9, -0.3, 0.3]) o.push(rr(1.27, 0.05, 1.78, 0.02), 2, z, z + 0.04, BLACK);
    o.quad([-0.46, 1.04, 0.86], [0.46, 1.04, 0.86], [0.5, 1.62, 0.6], [-0.5, 1.62, 0.6], [0, 0.4, 1], PANE); o.box(0, 0.52, -0.55, 1.1, 0.16, 0.5, RED2); o.box(0, 0.68, -0.78, 1.1, 0.45, 0.14, RED2); o.box(0, 0.5, 0.2, 0.5, 0.24, 0.4, BLACK); o.rod([0, 0.6, 0.75], [0, 1.0, 0.6], 0.03, STEEL2); o.rod([-0.3, 1.02, 0.58], [0.3, 1.02, 0.58], 0.02, BLACK);
    o.rod([0, 0.84, 1.1], [0, 0.82, 1.2], 0.12, CHROME2, 12); o.rod([0, 0.82, 1.195], [0, 0.82, 1.215], 0.1, LAMP, 12); o.box(0, 0.44, 1.22, 0.4, 0.1, 0.03, GOLD); o.push([...Array(7)].map((_, i) => { const a = i / 6 * Math.PI; return [0.98 + Math.cos(a) * 0.3, 0.24 + Math.sin(a) * 0.3]; }), 0, -0.1, 0.1, GOLD);
    o.wheel(0, 0.22, 0.98, 0.22, 0.12, 1, TYRE, STEEL2, CHROME2); for (const s of [-1, 1]) o.wheel(s * 0.54, 0.22, -0.82, 0.22, 0.13, s, TYRE, STEEL2, CHROME2); under(o, 1.15, -1.2, 1.2); pack('auto', o.F, VP);
  }
  {   // the toy train's coach: cream over blue, a red clerestory roof, end platforms with railings, trussed underneath
    const o = make(), C = [[240, 227, 189, 0, 30], [31, 77, 153, 0, 55], [143, 33, 25, 0, 25], [24, 34, 42, 0, -1], [25, 25, 28, 0, 10], [219, 163, 56, 0, 100], [104, 64, 36, 0, 20], [90, 94, 100, 0, 60], [250, 236, 190, 0, -1]], Y = 0.75;
    o.box(0, 0.62, 0, 1.5, 0.14, 5.9, 4); o.box(0, Y, 0, 1.7, 0.66, 4.9, 1); o.box(0, Y + 0.66, 0, 1.68, 0.86, 4.88, 0);
    for (const s of [-1, 1]) {
      const X = s * 0.855; o.box(X, Y + 0.62, 0, 0.05, 0.07, 4.96, 0); o.box(X, Y + 0.02, 0, 0.04, 0.05, 4.96, 5); o.box(X, Y + 0.1, 0, 0.02, 0.025, 4.6, 5); o.box(X, Y + 0.5, 0, 0.02, 0.025, 4.6, 5); o.box(X, Y + 1.42, 0, 0.05, 0.08, 4.96, 1);
      for (let k = 0; k < 6; k++) { const z = -2.03 + k * 0.812; o.box(X, Y + 0.76, z, 0.015, 0.56, 0.58, 3); for (const e of [-1, 1]) o.box(X + s * 0.015, Y + 0.72, z + e * 0.32, 0.045, 0.64, 0.06, 6); o.box(X + s * 0.015, Y + 1.32, z, 0.045, 0.06, 0.7, 6); o.box(X + s * 0.02, Y + 0.7, z, 0.08, 0.05, 0.72, 6); o.box(X + s * 0.008, Y + 1.06, z, 0.02, 0.03, 0.58, 6); o.box(X, Y + 0.14, z, 0.03, 0.34, 0.03, 1); }
      o.rod([s * 0.7, 0.6, -2], [s * 0.7, 0.4, -0.8], 0.02, 4); o.rod([s * 0.7, 0.4, -0.8], [s * 0.7, 0.4, 0.8], 0.02, 4); o.rod([s * 0.7, 0.4, 0.8], [s * 0.7, 0.6, 2], 0.02, 4); o.box(s * 0.72, 0.5, 0, 0.16, 0.2, 0.9, 7);
      for (const e of [-1, 1]) { o.rod([s * 0.8, Y, e * 2.9], [s * 0.8, Y + 0.85, e * 2.9], 0.03, 5); o.rod([s * 0.8, Y + 0.85, e * 2.9], [s * 0.28, Y + 0.85, e * 2.9], 0.022, 5); for (let k = 0; k < 4; k++) o.rod([s * (0.3 + k * 0.14), Y, e * 2.9], [s * (0.3 + k * 0.14), Y + 0.85, e * 2.9], 0.012, 4); o.rod([s * 0.8, Y + 0.8, e * 2.9], [s * 0.82, Y + 1.6, e * 2.9], 0.025, 5); for (const q of [0, 1]) o.box(s * 0.84, 0.34 + q * 0.2, e * 2.66, 0.24, 0.04, 0.36, 6); o.rod([s * 0.5, 0.68, e * 2.95], [s * 0.5, 0.68, e * 3.08], 0.09, 7, 10); o.box(s * 0.5, Y + 0.7, e * 2.45, 0.34, 0.62, 0.02, 3); }
    }
    for (const e of [-1, 1]) { o.box(0, Y - 0.02, e * 2.68, 1.6, 0.06, 0.5, 6); o.box(0, Y + 0.05, e * 2.455, 0.56, 1.4, 0.03, 6); o.box(0, Y + 0.75, e * 2.47, 0.36, 0.55, 0.02, 3); o.rod([0, 0.66, e * 2.9], [0, 0.66, e * 3.14], 0.05, 4); o.rod([0.6, Y + 1.62, e * 2.95], [0.6, Y + 1.62, e * 3.0], 0.07, 8, 8); for (const z of [-0.45, 0.45]) o.box(0, 0.4, e * 1.75 + z, 1.2, 0.16, 0.12, 4); for (const s of [-1, 1]) o.box(s * 0.7, 0.4, e * 1.75, 0.1, 0.22, 1.3, 7); }
    const arc = (w, h, y, n) => [...Array(n + 1)].map((_, i) => { const t = -1 + 2 * i / n; return [t * w / 2, y + h * (1 - t * t)]; }).concat([[w / 2, y - 0.06], [-w / 2, y - 0.06]]);
    o.push(arc(1.92, 0.22, Y + 1.5, 12), 2, -3.0, 3.0, 2, 0.06); o.push(arc(0.9, 0.16, Y + 1.8, 8), 2, -2.3, 2.3, 2, 0.05); o.box(0, Y + 1.66, 0, 0.8, 0.16, 4.5, 0); for (const s of [-1, 1]) for (let k = 0; k < 8; k++) o.box(s * 0.405, Y + 1.7, -1.96 + k * 0.56, 0.02, 0.09, 0.4, 3); for (const z of [-1.4, 0, 1.4]) o.rod([0, Y + 1.94, z], [0, Y + 2.06, z], 0.09, 7, 8);
    pack('coach', o.F, C);
  }
  {   // a roller-coaster car: a rounded tub with a nose, padded seats, the lap bar and its wheels on the rail
    const o = make(); o.push([[-1.35, 0], [-1.42, 0.35], [-1.3, 0.78], [-1.0, 0.84], [-0.9, 0.5], [0.3, 0.5], [0.75, 0.74], [1.1, 0.62], [1.42, 0.3], [1.45, 0.08], [1.3, 0]], 0, -0.8, 0.8, BODY, 0.14);
    for (const s of [-1, 1]) { o.push([[-1.3, 0.3], [-1.28, 0.72], [-0.9, 0.78], [0.35, 0.6], [0.85, 0.74], [1.1, 0.5], [1.3, 0.24]], 0, s * 0.76 - 0.06, s * 0.76 + 0.06, BODY, 0.03); o.box(s * 0.826, 0.3, -0.1, 0.02, 0.07, 2.3, CREAM); o.box(s * 0.826, 0.12, -0.1, 0.02, 0.05, 2.5, GOLD); o.box(s * 0.36, 0.5, -0.5, 0.58, 0.14, 0.6, BLACK); o.push([[-1.0, 0.6], [-1.12, 1.35], [-1.0, 1.42], [-0.86, 1.36], [-0.78, 0.64]], 0, s * 0.36 - 0.27, s * 0.36 + 0.27, BLACK, 0.08); o.push([[-0.79, 0.7], [-0.87, 1.28], [-0.82, 1.28], [-0.74, 0.7]], 0, s * 0.36 - 0.18, s * 0.36 + 0.18, RED2, 0.02); o.rod([s * 0.46, 0.6, 0.95], [s * 0.46, 0.56, 1.22], 0.13, CHROME2, 12); o.rod([s * 0.46, 0.555, 1.215], [s * 0.46, 0.55, 1.24], 0.1, LAMP, 12); for (const z of [-0.95, 0.95]) { o.wheel(s * 0.7, -0.12, z, 0.15, 0.14, s, TYRE, STEEL2, CHROME2); o.box(s * 0.7, -0.4, z, 0.1, 0.2, 0.3, STEEL2); } o.rod([s * 0.62, 0.55, 0.1], [s * 0.6, 0.92, -0.2], 0.03, CHROME2); }
    o.rod([-0.62, 0.92, -0.2], [0.62, 0.92, -0.2], 0.045, GOLD); o.box(0, 0.3, 1.43, 0.5, 0.14, 0.04, GOLD); o.box(0, -0.12, 0, 0.3, 0.14, 2.9, STEEL2); pack('ccar', o.F, VP);
  }

  // ---- things to find and see: the bangle stall, the Rath Yatra chariot, and what the tasks at the places ask for ----
  const TP = [[255, 255, 255, 1, 10], [108, 66, 38, 0, 10], [244, 240, 228, 0, 0], [235, 186, 48, 0, 90], [196, 36, 34, 0, 20], [34, 130, 74, 0, 20], [44, 92, 190, 0, 30], [226, 60, 150, 0, 80], [28, 28, 32, 0, 0], [150, 150, 156, 0, 30], [255, 196, 96, 0, -1], [252, 140, 30, 0, 10], [130, 60, 170, 0, 80], [60, 190, 200, 0, 80]];
  const TINT = 0, WD = 1, WHT = 2, GLD = 3, RD = 4, GRN = 5, BLU = 6, PNK = 7, BLK = 8, GRY = 9, GLOW = 10, SAF = 11, VIO = 12, TEAL = 13;
  {   // a bangle stall: a wooden counter under a striped awning, hung and stacked with rods of bright bangles; the front faces +z
    const o = make(), BG = [RD, GLD, GRN, PNK, BLU, VIO, TEAL, GLD];
    o.box(0, 0, 0.55, 3, 0.9, 0.7, WD); o.box(0, 0.9, 0.55, 3.2, 0.06, 0.9, WHT); o.box(0, 0, -0.95, 3.2, 2.7, 0.1, WD); for (const x of [-1.55, 1.55]) { o.box(x, 0, 0, 0.1, 2.6, 2, WD); o.box(x, 0, 1, 0.12, 2.5, 0.12, WD); }
    for (let k = 0; k < 8; k++) { const x = -1.4 + k * 0.4, m = k % 2 ? WHT : TINT; o.quad([x - 0.2, 2.95, -1], [x + 0.2, 2.95, -1], [x + 0.2, 2.5, 1.5], [x - 0.2, 2.5, 1.5], [0, 1, 0.2], m); o.quad([x - 0.2, 2.2, 1.5], [x + 0.2, 2.2, 1.5], [x + 0.2, 2.5, 1.5], [x - 0.2, 2.5, 1.5], [0, 0, 1], m); }
    for (let k = 0; k < 4; k++) o.box(-1.2 + k * 0.8, 0.12, 0.9, 0.7, 0.66, 0.03, k % 2 ? TINT : GLD);
    for (let r = 0; r < 3; r++) { const y = 1.35 + r * 0.42; o.rod([-1.45, y, -0.8], [1.45, y, -0.8], 0.03, WD, 4); for (let k = 0; k < 13; k++) o.rod([-1.36 + k * 0.21, y, -0.8], [-1.22 + k * 0.21, y, -0.8], 0.15, BG[(k + r * 3) % 8], 9); }   // rods of bangles at the back
    for (let k = 0; k < 7; k++) for (let j = 0; j < 3; j++) o.rod([-1.3 + k * 0.43, 0.96 + j * 0.09, 0.5], [-1.3 + k * 0.43, 1.03 + j * 0.09, 0.5], 0.14, BG[(k * 2 + j) % 8], 9);   // stacks on the counter
    for (const x of [-1, 0, 1]) { o.rod([x, 2.42, 1.2], [x, 2.2, 1.2], 0.01, BLK, 4); o.rod([x, 2.2, 1.2], [x, 2.05, 1.2], 0.09, GLOW, 8); }
    o.box(0, 2.62, 1.42, 2.8, 0.5, 0.06, PNK); o.box(0, 2.67, 1.46, 2.66, 0.4, 0.02, WHT); for (let k = 0; k < 7; k++) o.rod([-1.1 + k * 0.37, 2.87, 1.47], [-1.1 + k * 0.37, 2.87, 1.5], 0.12, BG[k], 10);
    pack('stall', o.F, TP);
  }
  {   // a chariot of the Rath Yatra: sixteen wheels, a carved car of pillars with the deity inside, the tall striped canopy, four horses and the ropes; the front faces +z
    const o = make(); for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (const i of [0, 1]) o.wheel(s * (i ? 4.7 : 2.2), 1.05, -3.9 + r * 2.6, 1.05, 0.34, s, RD, GLD, TINT);
    for (let r = 0; r < 4; r++) o.rod([-4.9, 1.05, -3.9 + r * 2.6], [4.9, 1.05, -3.9 + r * 2.6], 0.14, WD); o.box(0, 1.5, 0, 9, 0.7, 9.4, WD); o.box(0, 2.2, 0, 9.6, 0.35, 10, RD); o.box(0, 2.55, 0, 9.2, 0.25, 9.6, GLD);
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { o.box(s * 4.62, 1.55, -4 + k, 0.06, 0.6, 0.6, k % 2 ? GLD : TINT); o.box(-4 + k, 1.55, s * 4.82, 0.6, 0.6, 0.06, k % 2 ? GLD : TINT); }
    for (const x of [-3.6, -1.3, 1.3, 3.6]) for (const z of [-3.6, -1.3, 1.3, 3.6]) if (Math.abs(x) > 2 || Math.abs(z) > 2) { o.box(x, 2.8, z, 0.34, 2.6, 0.34, RD); o.box(x, 2.8, z, 0.5, 0.3, 0.5, GLD); o.box(x, 5.1, z, 0.5, 0.3, 0.5, GLD); }
    o.box(0, 2.8, 0, 2.2, 0.6, 2.2, GLD); o.rod([0, 3.4, 0], [0, 4.5, 0], 0.7, BLK, 12); o.rod([0, 4.4, 0], [0, 4.8, 0], 0.55, SAF, 10); for (const s of [-1, 1]) { o.rod([s * 0.3, 4.1, 0.66], [s * 0.3, 4.1, 0.74], 0.22, WHT, 12); o.rod([s * 0.3, 4.1, 0.73], [s * 0.3, 4.1, 0.77], 0.1, RD, 10); }
    const C = [[5.4, 5], [6.2, 4.55], [7.1, 4.2], [8, 3.75], [8.9, 3.2], [9.8, 2.6], [10.7, 1.95], [11.5, 1.35], [12.1, 0.9]];   // the canopy, in bands of cloth
    for (let k = 0; k + 1 < C.length; k++) { const [y0, a] = C[k], [y1, b] = C[k + 1]; for (let q = 0; q < 8; q++) { const m = (q + k) % 2 ? TINT : RD, t0 = q / 4 - 1, t1 = (q + 1) / 4 - 1; for (const s of [-1, 1]) { o.quad([a * t0, y0, s * a], [a * t1, y0, s * a], [b * t1, y1, s * b], [b * t0, y1, s * b], [0, a - b, s * (y1 - y0)], m); o.quad([s * a, y0, a * t0], [s * a, y0, a * t1], [s * b, y1, b * t1], [s * b, y1, b * t0], [s * (y1 - y0), a - b, 0], m); } } if (!(k % 2)) for (const s of [-1, 1]) { o.box(0, y0 - 0.08, s * a, a * 2 + 0.16, 0.18, 0.1, GLD); o.box(s * a, y0 - 0.08, 0, 0.1, 0.18, a * 2, GLD); } }
    for (let k = 0; k < 12; k++) for (const s of [-1, 1]) { const t = -4.6 + k * 0.84; o.push([[t - 0.36, 5.35], [t + 0.36, 5.35], [t, 4.75]], 2, s * 5 - 0.02, s * 5 + 0.02, k % 2 ? GLD : SAF); o.push([[t - 0.36, 5.35], [t + 0.36, 5.35], [t, 4.75]], 0, s * 5 - 0.02, s * 5 + 0.02, k % 2 ? GLD : SAF); }
    o.box(0, 12.05, 0, 2, 0.25, 2, GLD); o.rod([0, 12.3, 0], [0, 12.7, 0], 0.55, GLD, 12); o.rod([0, 12.7, 0], [0, 13.1, 0], 0.28, GLD, 10); o.rod([0, 13.1, 0], [0, 15.4, 0], 0.05, WD, 6); o.quad([0, 14.3, 0], [0, 15.4, 0], [0.02, 15.1, -2.2], [0.02, 14.6, -2.2], [1, 0, 0], SAF);
    for (const x of [-2.1, -0.7, 0.7, 2.1]) { const z = 7.4; for (const a of [-0.2, 0.2]) for (const b of [-0.8, 0.7]) o.rod([x + a, 0, z + b], [x + a, 1.15, z + b], 0.09, TINT); o.box(x, 1.0, z, 0.6, 0.75, 1.9, TINT); o.rod([x, 1.55, z + 0.8], [x, 2.35, z + 1.25], 0.2, TINT, 8); o.rod([x, 2.3, z + 1.1], [x, 2.1, z + 1.75], 0.15, TINT, 8); o.box(x, 1.7, z - 0.1, 0.64, 0.1, 0.8, GLD); o.box(x, 2.45, z + 1.15, 0.08, 0.35, 0.08, RD); }
    for (const x of [-3, -1, 1, 3]) o.rod([x * 0.6, 2.3, 5], [x, 0.9, 24], 0.07, GLD, 6);   // the ropes the crowd pulls
    pack('rath', o.F, TP);
  }
  const bits = {
    flagp: o => { o.rod([0, 0, 0], [0, 3.4, 0], 0.05, WD); o.rod([0, 3.4, 0], [0, 3.55, 0], 0.09, GLD); o.push([[0.05, 3.3], [1.3, 3.0], [1.0, 2.85], [1.3, 2.5], [0.05, 2.4]], 2, -0.02, 0.02, TINT); o.rod([0, 0, 0], [0, 0.18, 0], 0.35, GRY, 10); },
    bellp: o => { for (const x of [-0.6, 0.6]) o.box(x, 0, 0, 0.12, 2.1, 0.12, WD); o.box(0, 2.1, 0, 1.6, 0.14, 0.2, WD); o.rod([0, 2.1, 0], [0, 1.85, 0], 0.03, GRY); for (const [y, r] of [[1.75, 0.14], [1.6, 0.22], [1.45, 0.26], [1.3, 0.3], [1.2, 0.36]]) o.rod([0, y, 0], [0, y + 0.16, 0], r, GLD, 12); o.rod([0, 1.1, 0], [0, 1.25, 0], 0.08, GRY, 8); },
    shrinep: o => { o.box(0, 0, 0, 1.7, 0.4, 1.7, GRY); for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) o.box(x, 0.4, z, 0.16, 1.2, 0.16, WHT); o.box(0, 0.4, -0.5, 1.2, 1.2, 0.1, WHT); o.rod([0, 0.4, 0], [0, 0.9, 0], 0.2, BLK, 12); o.box(0, 1.6, 0, 1.6, 0.16, 1.6, TINT); for (let k = 0; k < 6; k++) o.box(0, 1.76 + k * 0.2, 0, 1.3 - k * 0.2, 0.2, 1.3 - k * 0.2, k % 2 ? TINT : WHT); o.rod([0, 2.96, 0], [0, 3.3, 0], 0.08, GLD); o.push([[0.02, 3.3], [0.5, 3.15], [0.02, 3.0]], 2, -0.01, 0.01, SAF); },
    shellp: o => { for (let k = 0; k < 8; k++) o.rod([-0.36 + k * 0.1, 0.14, 0], [-0.26 + k * 0.1, 0.14 + k * 0.006, 0], [0.06, 0.12, 0.2, 0.26, 0.24, 0.19, 0.13, 0.07][k], k % 2 ? TINT : WHT, 10); },
    squirrel: o => { o.rod([0, 0.18, -0.3], [0, 0.3, 0.2], 0.16, TINT, 8); o.rod([0, 0.4, 0.2], [0, 0.42, 0.45], 0.13, TINT, 8); o.rod([0, 0.36, 0.45], [0, 0.36, 0.52], 0.06, WHT, 6); for (const s of [-1, 1]) { o.box(s * 0.08, 0.5, 0.28, 0.06, 0.12, 0.04, BLK); o.rod([s * 0.1, 0, 0.14], [s * 0.1, 0.24, 0.14], 0.04, WHT); o.rod([s * 0.11, 0, -0.24], [s * 0.11, 0.2, -0.22], 0.06, TINT); } for (let k = 0; k < 6; k++) o.rod([0, 0.2 + k * 0.1, -0.36 - k * 0.1], [0, 0.32 + k * 0.1, -0.48 - k * 0.1], 0.1 + 0.03 * Math.sin(k), BLK, 8); },
    kitep: o => { const z = 0.02; for (const s of [-1, 1]) { o.quad([0, 0.9, s * z], [0.75, 0, s * z], [0, 0, s * z], [0, 0.9, s * z], [0, 0, s], TINT); o.quad([0, 0.9, s * z], [-0.75, 0, s * z], [0, 0, s * z], [0, 0.9, s * z], [0, 0, s], GLD); o.quad([0, -0.9, s * z], [0.75, 0, s * z], [0, 0, s * z], [0, -0.9, s * z], [0, 0, s], GLD); o.quad([0, -0.9, s * z], [-0.75, 0, s * z], [0, 0, s * z], [0, -0.9, s * z], [0, 0, s], TINT); } o.rod([0, -0.9, 0], [0, 0.9, 0], 0.03, WD); for (let k = 0; k < 5; k++) o.box((k % 2 ? 0.12 : -0.12), -1.2 - k * 0.3, 0, 0.3, 0.16, 0.03, k % 2 ? RD : BLU); },
    thali: o => { o.box(0, 0, 0, 0.9, 0.7, 0.6, WD); o.rod([0, 0.7, 0], [0, 0.74, 0], 0.36, GRY, 16); for (const [x, z, m] of [[-0.16, -0.1, GLD], [0.1, -0.18, RD], [0.2, 0.06, GRN]]) o.rod([x, 0.74, z], [x, 0.8, z], 0.09, m, 10); o.rod([-0.05, 0.74, 0.14], [-0.05, 0.78, 0.14], 0.13, WHT, 10); },
    buoy: o => { o.rod([0, -0.4, 0], [0, 0.3, 0], 1, TINT, 12); o.rod([0, 0.3, 0], [0, 0.6, 0], 0.7, WHT, 12); o.rod([0, 0.6, 0], [0, 2.4, 0], 0.16, TINT, 8); o.rod([0, 2.4, 0], [0, 2.8, 0], 0.26, GLOW, 8); },
    wellp: o => { for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; o.box(Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95, 0.46, 0.75, 0.46, k % 2 ? GRY : WHT); } o.rod([0, 0, 0], [0, 0.45, 0], 0.75, BLU, 14); for (const x of [-0.95, 0.95]) o.box(x, 0.6, 0, 0.12, 1.4, 0.12, WD); o.rod([-1, 1.9, 0], [1, 1.9, 0], 0.08, WD); o.rod([0, 1.9, 0], [0, 1.2, 0], 0.015, BLK); o.rod([0, 1.2, 0], [0, 0.95, 0], 0.16, GLD, 10); },
    potp: o => { for (const [y, r] of [[0, 0.2], [0.1, 0.34], [0.24, 0.42], [0.42, 0.38], [0.56, 0.24], [0.64, 0.14], [0.76, 0.2]]) o.rod([0, y, 0], [0, y + 0.15, 0], r, TINT, 14); o.rod([0, 0.9, 0], [0, 0.93, 0], 0.16, BLU, 12); },
    tiffin: o => { for (let k = 0; k < 4; k++) { o.rod([0, 0.02 + k * 0.2, 0], [0, 0.19 + k * 0.2, 0], 0.22, GRY, 14); o.rod([0, 0.19 + k * 0.2, 0], [0, 0.22 + k * 0.2, 0], 0.24, GLD, 14); } for (const x of [-0.26, 0.26]) o.rod([x, 0, 0], [x, 1, 0], 0.02, GRY); o.rod([-0.26, 1, 0], [0.26, 1, 0], 0.03, WD); },
    ratgate: o => { for (const x of [-9, 9]) { o.box(x, 0, 0, 2.2, 11, 2.2, WHT); for (let k = 0; k < 4; k++) o.box(x, 1.5 + k * 2.4, 0, 2.5, 0.5, 2.5, k % 2 ? SAF : RD); o.box(x, 11, 0, 2.8, 0.6, 2.8, GLD); o.rod([x, 11.6, 0], [x, 15, 0], 0.12, WD); o.push([[x, 15], [x + 3, 14.4], [x, 13.6]], 2, -0.03, 0.03, SAF); } o.box(0, 9.2, 0, 16, 1.8, 1.2, SAF); o.box(0, 9.5, 0, 12, 1.2, 1.3, WHT); for (let k = 0; k < 15; k++) o.rod([-7.6 + k * 1.09, 9.2, 0], [-7.6 + k * 1.09, 8 + 0.5 * Math.cos(k * 1.57), 0], 0.16, k % 2 ? SAF : GLD, 6); },
  };
  for (const n in bits) { const o = make(); bits[n](o); pack(n, o.F, TP); }
})();
