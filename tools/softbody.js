// Soft bodies for animals and people: rounded shapes melted into one skin, as triangles for tools/models.js.
// A body is { cell, skin: [shapes], extra: [tubes and balls], paint(p, n, c), clip: [planes] }, in the game's own axes (metres, y up,
// front +z). Colours are [r, g, b] 0-1, or [r, g, b, 1] to be multiplied by the colour the game places the model with.
'use strict';
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
const unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// a limb from a to b, its radius going from ra to rb; flat squeezes it sideways (x), k is how softly it joins the rest
const limb = (a, b, ra, rb, c, o) => ({ t: 0, a, b, ra, rb, c, k: 0.06, flat: 1, ...o });
// an egg round p with radii r, tipped nose-up by tip
const egg = (p, r, c, o) => ({ t: 1, p, r, c, k: 0.06, tip: 0, ...o });
// the same shape on the other side too
const both = (...L) => L.flatMap(s => [s, { ...s, ...(s.t === 0 ? { a: [-s.a[0], s.a[1], s.a[2]], b: [-s.b[0], s.b[1], s.b[2]] } : s.t === 1 ? { p: [-s.p[0], s.p[1], s.p[2]] } : s.t === 2 ? { pts: s.pts.map(p => [-p[0], p[1], p[2]]) } : { p: [-s.p[0], s.p[1], s.p[2]], yaw: -(s.yaw || 0), lean: -(s.lean || 0) }) }]);
// not part of the skin: a tube through points with a radius at each (horns, tails), and a small ball (eyes, ears)
// a box round p with half sizes r and its edges rounded by e. On any of these, cut: true carves the shape away instead
const box = (p, r, e, c, o) => ({ t: 4, p, r, e, c, k: 0.03, tip: 0, ...o });
const tube = (pts, r, c, o) => ({ t: 2, pts, r, c, n: 7, ...o });
const ball = (p, r, c, o) => ({ t: 3, p, r, c, n: 8, m: 5, yaw: 0, tip: 0, lean: 0, ...o });

function dist(s, p) {
  if (s.t === 0) {
    const ax = s.a, d = sub(s.b, ax), q = sub(p, ax), L = dot(d, d) || 1e-9, h = Math.max(0, Math.min(1, dot(q, d) / L));
    const v = [(q[0] - d[0] * h) / s.flat, q[1] - d[1] * h, q[2] - d[2] * h];
    return (len(v) - (s.ra + (s.rb - s.ra) * h)) * Math.min(1, s.flat);
  }
  const q = sub(p, s.p), c = Math.cos(s.tip), n = Math.sin(s.tip), v = [q[0], q[1] * c - q[2] * n, q[1] * n + q[2] * c];
  if (s.t === 4) { const b = v.map((c, i) => Math.abs(c) - s.r[i] + s.e); return len(b.map(c => Math.max(0, c))) + Math.min(0, Math.max(...b)) - s.e; }
  const e = [v[0] / s.r[0], v[1] / s.r[1], v[2] / s.r[2]], k0 = len(e), k1 = len([e[0] / s.r[0], e[1] / s.r[1], e[2] / s.r[2]]);
  return k1 < 1e-9 ? -Math.min(...s.r) : k0 * (k0 - 1) / k1;
}
function field(S, p) { let d = 1e9; for (const s of S) { const e = dist(s, p), k = s.k, g = s.cut ? -e : e, h = Math.max(0, k - Math.abs(d - g)) / k; d = s.cut ? Math.max(d, g) + h * h * k * 0.25 : Math.min(d, g) - h * h * k * 0.25; } return S.bump ? d + S.bump(p) : d; }   // S.bump: folds and strands
function grad(S, p, e) { return unit([0, 1, 2].map(i => { const a = p.slice(), b = p.slice(); a[i] += e; b[i] -= e; return field(S, a) - field(S, b); })); }
// each shape's colour, weighted by how near its surface is
function shade(S, p, w) { let t = 0; const c = [0, 0, 0, 0]; for (const s of S) { if (s.cut) continue; const f = Math.exp(-Math.max(0, dist(s, p) + w) / w * 2.2); t += f; for (let i = 0; i < 4; i++) c[i] += (s.c[i] || 0) * f; } return c.map(v => v / t); }

// surface nets: one point in every cell the skin passes through, pulled onto the skin
function skin(S, cell, paint, T) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const s of S) for (let i = 0; i < 3 && !s.cut; i++) {
    const a = s.t ? [s.p[i] - Math.max(...s.r), s.p[i] + Math.max(...s.r)] : [Math.min(s.a[i], s.b[i]) - Math.max(s.ra, s.rb) * Math.max(1, s.flat), Math.max(s.a[i], s.b[i]) + Math.max(s.ra, s.rb) * Math.max(1, s.flat)];
    lo[i] = Math.min(lo[i], a[0] - cell * 2); hi[i] = Math.max(hi[i], a[1] + cell * 2);
  }
  lo[0] = -Math.ceil(Math.max(-lo[0], hi[0]) / cell) * cell; hi[0] = -lo[0];   // the same on both sides
  const N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell) + 1), at = (i, j, k) => (k * N[1] + j) * N[0] + i, V = new Float32Array(N[0] * N[1] * N[2]);
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) V[at(i, j, k)] = field(S, [lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell]);
  const pt = new Map();
  for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) {
    let m = 0; const v = []; for (let c = 0; c < 8; c++) { v[c] = V[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) m++; }
    if (!m || m === 8) continue;
    const q = [0, 0, 0]; let n = 0;
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) { if (a & b) continue; const e = a | b; if ((v[a] < 0) === (v[e] < 0)) continue;
      const t = v[a] / (v[a] - v[e]); n++; for (let x = 0; x < 3; x++) { const A = a >> x & 1, E = e >> x & 1; q[x] += A + (E - A) * t; } }
    let p = [lo[0] + (i + q[0] / n) * cell, lo[1] + (j + q[1] / n) * cell, lo[2] + (k + q[2] / n) * cell];
    for (let r = 0; r < 3; r++) { const g = grad(S, p, cell * 0.1), d = Math.max(-cell * 0.4, Math.min(cell * 0.4, field(S, p))); p = p.map((c, x) => c - g[x] * d); }
    const nr = grad(S, p, cell * 0.25); let c = shade(S, p, cell * 0.8); if (paint) c = paint(p, nr, c) || c;
    pt.set(at(i, j, k), { p, n: nr, c });
  }
  const quad = (a, b, c, d) => { if (!a || !b || !c || !d) return; const near = len(sub(a.p, c.p)) <= len(sub(b.p, d.p)); if (near) T.push([a, b, c], [a, c, d]); else T.push([a, b, d], [b, c, d]); };
  for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) {
    const s = V[at(i, j, k)] < 0, P = (x, y, z) => pt.get(at(i - x, j - y, k - z));
    if (s !== V[at(i + 1, j, k)] < 0) quad(P(0, 1, 1), P(0, 0, 1), P(0, 0, 0), P(0, 1, 0));
    if (s !== V[at(i, j + 1, k)] < 0) quad(P(1, 0, 1), P(0, 0, 1), P(0, 0, 0), P(1, 0, 0));
    if (s !== V[at(i, j, k + 1)] < 0) quad(P(1, 1, 0), P(0, 1, 0), P(0, 0, 0), P(1, 0, 0));
  }
}
function addTube(s, T) {
  const P = s.pts, rows = []; let up = [0.3, 0.2, 1];
  for (let i = 0; i < P.length; i++) {
    const d = unit(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])); if (Math.abs(dot(d, unit(up))) > 0.98) up = [1, 0.1, 0.2];
    const u = unit(sub(up, d.map(v => v * dot(up, d)))), w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]; up = u;
    const c = s.tip && i >= P.length - 1 ? s.tip : s.c;
    rows.push(Array.from({ length: s.n }, (_, k) => { const a = k / s.n * 2 * Math.PI, n = u.map((v, x) => v * Math.cos(a) + w[x] * Math.sin(a)); return { p: P[i].map((v, x) => v + n[x] * s.r[i]), n, c }; }));
  }
  for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < s.n; k++) { const a = rows[i][k], b = rows[i][(k + 1) % s.n], c = rows[i + 1][(k + 1) % s.n], d = rows[i + 1][k]; T.push([a, b, c], [a, c, d]); }
  for (const i of [0, rows.length - 1]) { const o = { p: P[i], n: unit(sub(P[i], P[i ? i - 1 : 1])), c: rows[i][0].c }; for (let k = 0; k < s.n; k++) T.push([o, rows[i][k], rows[i][(k + 1) % s.n]]); }
}
function addBall(s, T) {
  const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), ct = Math.cos(s.tip), st = Math.sin(s.tip), cl = Math.cos(s.lean), sl = Math.sin(s.lean), r = typeof s.r === 'number' ? [s.r, s.r, s.r] : s.r;
  const turn = v => { let [x, y, z] = v; [y, z] = [y * ct + z * st, -y * st + z * ct]; [x, y] = [x * cl - y * sl, x * sl + y * cl]; [x, z] = [x * cy + z * sy, -x * sy + z * cy]; return [x, y, z]; };
  const at = (i, j) => { const a = i / s.m * Math.PI, b = j / s.n * 2 * Math.PI, d = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)], q = turn(d.map((v, x) => v * r[x])); return { p: q.map((v, x) => v + s.p[x]), n: unit(turn(d.map((v, x) => v / r[x]))), c: s.c }; };
  for (let i = 0; i < s.m; i++) for (let j = 0; j < s.n; j++) { const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j + 1), d = at(i + 1, j); if (i) T.push([a, b, c]); if (i < s.m - 1) T.push([a, c, d]); }
}
// keep what is on the inner side of each plane [nx, ny, nz, d] (n.p < d), cutting the triangles that cross it: hems and sashes
function clip(T, planes) {
  const mid = (a, b, t) => ({ p: a.p.map((v, i) => v + (b.p[i] - v) * t), n: unit(a.n.map((v, i) => v + (b.n[i] - v) * t)), c: [0, 1, 2, 3].map(i => (a.c[i] || 0) + ((b.c[i] || 0) - (a.c[i] || 0)) * t) });
  for (const P of planes) {
    const out = [];
    for (const t of T) { const d = t.map(v => dot(v.p, P) - P[3]), q = []; for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (d[i] < 0) q.push(t[i]); if ((d[i] < 0) !== (d[j] < 0)) q.push(d[i] < 0 ? mid(t[i], t[j], d[i] / (d[i] - d[j])) : mid(t[j], t[i], d[j] / (d[j] - d[i]))); } for (let i = 2; i < q.length; i++) out.push([q[0], q[i - 1], q[i]]); }
    T = out;
  }
  return T;
}
// triangles for the packer: { T: [{ p: 3 points, n: 3 normals, c: 3 colours }] }
function body(B) {
  let T = [];
  if (B.skin) { B.skin.bump = B.bump; skin(B.skin, B.cell, B.paint, T); }
  if (B.clip) T = clip(T, B.clip);
  for (const s of B.extra || []) (s.t === 2 ? addTube : addBall)(s, T);
  // every face turned to look outward, the way its normals point
  for (const t of T) { const u = sub(t[1].p, t[0].p), v = sub(t[2].p, t[0].p), f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (dot(f, t[0].n) + dot(f, t[1].n) + dot(f, t[2].n) < 0) [t[1], t[2]] = [t[2], t[1]]; }
  return T.map(t => ({ p: t.map(v => v.p), n: t.map(v => v.n), c: t.map(v => v.c) }));
}
module.exports = { limb, egg, box, both, tube, ball, body, clip, field };
