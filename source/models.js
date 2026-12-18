// ---- real 3D models (tools/models/*.forma, packed into models-data.js): temples, domes, houses, trees and vehicles.
// A model stands in for the plain boxes it was built from. The boxes stay in the landmark list, so walls, floors and
// stairs work as before, but they are not drawn: while MDL.tag is set, every box put() is marked with the model it
// belongs to. Trees and houses are many, so they are models only inside MDL.lod metres of the camera; further out the
// prop shader draws their old boxes (kind + 10 marks those). DOM-free except mdlInit and mdlDraw ----
// the body parts again as statues: every colour takes the statue's own metal or stone (the same shapes, so no more to load)
for (const n of ['head', 'headm', 'torso', 'arm', 'robe', 'shawl', 'trouser', 'cow', 'cowh']) MODEL_DATA['st' + n] = { ...MODEL_DATA[n], pal: MODEL_DATA[n].pal.map(p => { const v = Math.round(Math.min(255, 120 + (p[0] + p[1] + p[2]) / 3 * 0.55)); return [v, v, v, 1, 40]; }) };
const MDL = { tag: 0, list: [], grid: new Map(), dyn: [], lod: 650, names: Object.keys(MODEL_DATA), near: [], nx: 1e9, nz: 1e9, nl: 0, nn: -1, drawn: 0, tris: 0 };
const MDL_CELL = 800, MDL_MAX = 6000, MDL_FAR = 9000;
const MDL_ID = {}; MDL.names.forEach((n, i) => { MDL_ID[n] = i; });
// a model's size about its origin: how far any point is from it across the ground, and up
const MDL_R = MDL.names.map(n => { const d = MODEL_DATA[n]; return [Math.max(Math.abs(d.lo[0]), Math.abs(d.hi[0])), Math.max(Math.abs(d.lo[1]), Math.abs(d.hi[1])), Math.max(Math.abs(d.lo[2]), Math.abs(d.hi[2]))]; });
function mdlReset() { MDL.tag = 0; MDL.list.length = 0; MDL.grid.clear(); MDL.nx = 1e9; MDL.nn = -1; }
// one placed model: [model, x, y, z, sx, sy, sz, turn, r, g, b, radius, near only]
function mdlAdd(name, x, y, z, sx, sy, sz, rot, c, lod) {
  const m = MDL_ID[name], R = MDL_R[m];
  if (m === undefined) throw new Error('no model ' + name);
  return MDL.list.push([m, x, y, z, sx, sy, sz, rot, c[0], c[1], c[2], Math.hypot(R[0] * sx, R[1] * sy, R[2] * sz), lod ? 1 : 0]);
}
// which house stands at a spot: homes, and a shop here and there
function houseKind(tall, x, z) { const n = Math.sin(x * 12.9 + z * 78.2) * 43758.5; return (n - Math.floor(n) < 0.36 ? 'shop' : 'house') + (tall ? 2 : 1); }
// draw a model instead of the boxes that boxes() puts. near: the boxes come back beyond MDL.lod (they must all stand on
// the model's own x, z, because that is where both shaders measure the distance from)
function mdlFor(name, x, y, z, sx, sy, sz, rot, c, boxes, near) {
  const id = mdlAdd(name, x, y, z, sx, sy, sz, rot, c, near), was = MDL.tag;
  MDL.tag = near ? -id : id; boxes(); MDL.tag = was;
}
// after solidProcess: a model whose boxes were all cleared away (for a path through a wall, say) goes too
function mdlPrune(boxes, all) {
  const at = new Uint8Array(MDL.list.length + 1);   // by model: 1 it had boxes, 2 some are left
  for (const b of all) { const t = b[11]; if (t) at[t < 0 ? -t : t] = 1; }
  for (const b of boxes) { const t = b[11]; if (t) at[t < 0 ? -t : t] = 2; }
  for (let id = 1; id < at.length; id++) if (at[id] === 1) MDL.list[id - 1] = null;
}
function mdlIndex() { runAll(mdlIndexJob()); }
function* mdlIndexJob() {
  const grid = new Map(), L = MDL.list;
  yield* slices(L.length, 40000, (i, end) => { for (; i < end; i++) { const e = L[i]; if (!e) continue; const k = Math.floor(e[1] / MDL_CELL) + ',' + Math.floor(e[3] / MDL_CELL); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(e); } });
  for (const a of grid.values()) mdlReach(a);
  MDL.grid = grid; MDL.nx = 1e9;
}
// lean a placed model (a parked jeep or lorry) to the ground under it: half its length and width each way
function mdlLean(id, l, w) {
  const e = MDL.list[id - 1], c = Math.cos(e[7]), s = Math.sin(e[7]), h = (a, b) => terrainHeight(e[1] + b * c - a * s, e[3] + b * s + a * c);
  const f = h(l, 0), k = h(-l, 0), r = h(0, w), q = h(0, -w);
  e[2] = (f + k + r + q) / 4; e[14] = Math.atan2(r - q, 2 * w); e[13] = Math.atan((f - k) / (2 * l) * Math.cos(e[14]));   // the roll turns after the pitch
}
// a moving model for this frame only: at a point of a vehicle's frame, with its heading, pitch and roll (and size: a
// number, or one for each way)
const MDL_DYN = 2400;
function mdlDyn(name, x, y, z, heading, pitch, roll, c, s) {
  if (MDL.dyn.length >= MDL_DYN) return;
  const m = MDL_ID[name], R = MDL_R[m], a = s && s.length ? s : 0, sx = a ? a[0] : s || 1, sy = a ? a[1] : s || 1, sz = a ? a[2] : s || 1;
  if (m === undefined) throw new Error('no model ' + name);
  MDL.dyn.push([m, x, y, z, sx, sy, sz, -heading, c ? c[0] : 1, c ? c[1] : 1, c ? c[2] : 1, Math.hypot(R[0] * sx, R[1] * sy, R[2] * sz), 0, pitch || 0, roll || 0]);
}

// the models worth drawing around a camera: far ones drop out when they are under about a pixel and a half
// how far off anything in a cell is still drawn: rf for the models seen from afar (bigger ones further), rn when some are drawn only
// near (out to MDL.lod). A cell all of whose models are out of reach is passed by without looking at them one by one
function mdlReach(a) { let rf = 0, rn = 0; for (const e of a) if (e[12]) rn = 1; else rf = Math.max(rf, Math.min(MDL_FAR, e[11] * 600)); a.rf = rf; a.rn = rn; }
function mdlNear(x, z, lod) {
  const o = [], R = Math.ceil(MDL_FAR / MDL_CELL), cx = Math.floor(x / MDL_CELL), cz = Math.floor(z / MDL_CELL), slack = 45;
  for (let i = cx - R; i <= cx + R; i++) for (let j = cz - R; j <= cz + R; j++) {
    const a = MDL.grid.get(i + ',' + j); if (!a) continue;
    if (a.rf === undefined) mdlReach(a);
    const ex = Math.max(i * MDL_CELL - x, 0, x - (i + 1) * MDL_CELL), ez = Math.max(j * MDL_CELL - z, 0, z - (j + 1) * MDL_CELL);   // to the nearest edge of the cell
    if (Math.hypot(ex, ez) > Math.max(a.rf, a.rn ? lod : 0) + slack) continue;
    for (const e of a) { const d = Math.hypot(e[1] - x, e[3] - z); if (d < (e[12] ? lod : Math.min(MDL_FAR, e[11] * 600)) + slack) o.push(e); }
  }
  return o;
}
// fill the instance buffer, model by model: D (12 floats each, the position from the camera), runs = [first, count] per model. Returns how many
const _mdlCount = new Uint32Array(MDL.names.length), _mdlAt = new Uint32Array(MDL.names.length);
function mdlFill(D, runs, cx, cy, cz, fx, fy, fz, half, lod) {
  if (Math.hypot(cx - MDL.nx, cz - MDL.nz) > 40 || lod !== MDL.nl || !MDL.busy && MDL.nn !== MDL.list.length) { MDL.near = mdlNear(cx, cz, lod); MDL.nx = cx; MDL.nz = cz; MDL.nl = lod; MDL.nn = MDL.list.length; }
  const vis = [], ch = Math.cos(Math.min(3.1, half)), sh = Math.sin(Math.min(3.1, half));
  const see = e => {
    const dx = e[1] - cx, dy = e[2] - cy, dz = e[3] - cz;
    if (e[12] && dx * dx + dz * dz >= lod * lod) return;                      // its boxes are drawn instead
    const along = dx * fx + dy * fy + dz * fz, side = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - along * along));
    if (side * ch - along * sh > e[11]) return;                                // its ball is outside the view cone
    if (vis.length < MDL_MAX) vis.push(e);
  };
  for (const e of MDL.dyn) if (Math.abs(e[1] - cx) + Math.abs(e[3] - cz) < e[11] * 900) see(e);   // a leg or a hat far off is under a pixel
  for (const e of MDL.near) see(e);
  const M = MDL.names.length; _mdlCount.fill(0);
  for (const e of vis) _mdlCount[e[0]]++;
  for (let m = 0, n = 0; m < M; m++) { runs[m * 2] = _mdlAt[m] = n; runs[m * 2 + 1] = _mdlCount[m]; n += _mdlCount[m]; }
  for (const e of vis) { const o = _mdlAt[e[0]]++ * 12; D[o] = e[1] - cx; D[o + 1] = e[2] - cy; D[o + 2] = e[3] - cz; for (let k = 3; k < 10; k++) D[o + k] = e[k + 1]; D[o + 10] = e[13] || 0; D[o + 11] = e[14] || 0; }
  return vis.length;
}

// ---- what is solid about a model (for solid.js), read off the model itself so it is as solid as it looks. Domes, spires,
// towers and boulders are cut into slices; vehicles are one block; [x, y, z, sx, sy, sz] blocks for the rest ----
const MDL_SLICE = { dome: 8, domer: 8, shikhara: 9, stupa: 8, rock: 5, mandapa: 7, gopuram: 9, gopuramp: 9, minaret: 8 };
const MDL_BLOCK = { stall: 1, rath: [[0, 0, 0, 10.2, 5, 10.2], [0, 5, 0, 8, 7, 8]], ratgate: [[-9, 0, 0, 2.6, 11, 2.6], [9, 0, 0, 2.6, 11, 2.6]], bus: 1, taxi: 1, auto: 1, jeep: 1, jeeptop: 1, truck: 1, ecoach: 1, eloco: 1,
  cart: [[0, 0, 0, 2.4, 1.7, 4.2]], cypress: [[0, 0, 0, 0.16, 0.8, 0.16]], figtree: [[0, -1, 0, 1.8, 7, 1.8]], windmill: [[0, -1, 0, 2.4, 61, 2.4]], camel: [[0, 0, 0, 0.9, 2.3, 2]], rhino: [[0, 0, 0, 1.3, 1.8, 3]], yak: [[0, 0, 0, 1, 1.6, 2.2]],
  // the monastery: plinth, prayer hall, upper storey, roofs and the monks' quarters (the last number: 1 a gable roof)
  monastery: [[0, -1, 0, 30, 1.6, 24], [0, 0.6, 0, 24, 8, 18], [0, 8.6, 0, 28, 3.2, 22, 1], [0, 11.4, 0, 12, 2.6, 10], [0, 14, 0, 15, 3, 12, 1], [-19, 0.6, -6, 10, 6, 14], [-19, 6.6, -6, 11.5, 2, 15.5, 1], [19, 0.6, -6, 10, 6, 14], [19, 6.6, -6, 11.5, 2, 15.5, 1]] };
// these take the place of the boxes the model was placed with, which are too rough (or, for a moored boat, turned another way)
const MDL_FIT = { boat: [[0, -0.5, 0, 1.9, 1.1, 8.2]], launch: [[0, -0.55, -0.4, 3.8, 1.7, 13], [0, 1.1, -2, 3, 4, 8.4]], houseboat: [[0, -0.85, 0, 4.6, 1.9, 20], [0, 1, -0.4, 4.8, 2.9, 16]], snakeboat: [[0, -0.4, 0, 1.8, 1.4, 34]],
  airliner: [[0, -0.75, -0.6, 2.7, 2.7, 25], [0, -0.1, -1.4, 25.6, 1.4, 4.2], [4.8, -1.8, 2.6, 1.6, 1.9, 4.2], [-4.8, -1.8, 2.6, 1.6, 1.9, 4.2], [0, 1.9, -11.8, 0.6, 4.6, 4.4], [0, 0.9, -12, 8.6, 0.6, 2.6]],
  taj: [[0, 0, 0, 56, 30, 56], [0, 30, 0, 34, 9, 34], [0, 30, 28, 24, 6.6, 3], [0, 30, -28, 24, 6.6, 3], [28, 30, 0, 3, 6.6, 24], [-28, 30, 0, 3, 6.6, 24]] };
const _mdlCut = {};
// a model's slices: [middle x, base, middle z, size x, height, size z, half x and half z at the top, 1 round], for a model of size 1
function mdlSlices(name) {
  if (_mdlCut[name]) return _mdlCut[name];
  const d = MODEL_DATA[name], v = new DataView(mdlBytes(d.v).buffer), I = mdlCorners(d.i), n = MDL_SLICE[name], P = [], C = [], O = [];
  for (let k = 0; k < v.byteLength / 10; k++) P.push([0, 1, 2].map(a => d.lo[a] + v.getUint16(k * 10 + a * 2, true) / 65535 * (d.hi[a] - d.lo[a])));
  // the outline at height y: where every triangle crosses it
  const at = y => { const q = []; for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const A = P[I[t + e]], B = P[I[t + (e + 1) % 3]]; if ((A[1] - y) * (B[1] - y) < 0) { const u = (y - A[1]) / (B[1] - A[1]); q.push([A[0] + (B[0] - A[0]) * u, A[2] + (B[2] - A[2]) * u]); } } return q; };
  const H = d.hi[1], L = Math.max(0, d.lo[1]);
  for (let k = 0; k <= n; k++) {
    const y = L + (H - L) * Math.min(0.995, Math.max(0.01, k / n)), q = at(y); if (!q.length) { C.push(null); continue; }
    const lo = [1e9, 1e9], hi = [-1e9, -1e9]; for (const p of q) for (const a of [0, 1]) { lo[a] = Math.min(lo[a], p[a]); hi[a] = Math.max(hi[a], p[a]); }
    const m = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2], h = [(hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2];
    let far = 0; for (const p of q) far = Math.max(far, Math.hypot((p[0] - m[0]) / h[0], (p[1] - m[1]) / h[1]));   // 1 for a circle, 1.41 for a square
    C.push([m, h, far < 1.2 ? 1 : 0]);
  }
  for (let k = 0; k < n; k++) {
    const a = C[k], b = C[k + 1] || C[k]; if (!a) continue;
    const lo = [0, 1].map(i => Math.min(a[0][i] - a[1][i], b[0][i] - b[1][i])), hi = [0, 1].map(i => Math.max(a[0][i] + a[1][i], b[0][i] + b[1][i]));
    const hx = (hi[0] - lo[0]) / 2, hz = (hi[1] - lo[1]) / 2, r = a[2] && b[2]; let tx = Math.min(hx, b[1][0]), tz = Math.min(hz, b[1][1]);
    if (r) { const s = Math.max(tx / hx, tz / hz); tx = hx * s; tz = hz * s; }
    O.push([(lo[0] + hi[0]) / 2, L + (H - L) * k / n, (lo[1] + hi[1]) / 2, hx * 2, (H - L) / n, hz * 2, tx, tz, r ? 1 : 0]);
  }
  return _mdlCut[name] = O;
}
// add placed model e to the list N for solidBuild. False if its boxes should do the job. alone: it was placed without any
function mdlSolids(e, N, alone) {
  const name = MDL.names[e[0]], c = Math.cos(e[7]), s = Math.sin(e[7]), [, x, y, z, sx, sy, sz, rot] = e;
  const add = (u, v, w, a, h, b, ta, tb, f) => N.push([x + u * c - w * s, y + v, z + u * s + w * c, a, h, b, rot, ta, tb, f]);
  if (MDL_SLICE[name]) {
    for (const q of mdlSlices(name)) { const a = q[3] * sx, b = q[5] * sz; if (Math.min(a, b) < 0.5) continue; const ta = q[6] * sx, tb = q[7] * sz; add(q[0] * sx, q[1] * sy, q[2] * sz, a, q[4] * sy, b, ta, tb, (q[8] ? 1 : 0) | (ta < a / 2 - 1e-4 || tb < b / 2 - 1e-4 ? 2 : 0)); }
    return true;
  }
  const B = MDL_FIT[name] || alone && MDL_BLOCK[name]; if (!B) return false;
  if (B === 1) { const d = MODEL_DATA[name]; add((d.lo[0] + d.hi[0]) / 2 * sx, d.lo[1] * sy, (d.lo[2] + d.hi[2]) / 2 * sz, (d.hi[0] - d.lo[0]) * sx, (d.hi[1] - d.lo[1]) * sy, (d.hi[2] - d.lo[2]) * sz, (d.hi[0] - d.lo[0]) / 2 * sx, (d.hi[2] - d.lo[2]) / 2 * sz, 0); }
  else for (const q of B) add(q[0] * sx, q[1] * sy, q[2] * sz, q[3] * sx, q[4] * sy, q[5] * sz, q[3] / 2 * sx, q[6] ? 0 : q[5] / 2 * sz, q[6] ? 2 : 0);
  return true;
}

// ---- box props (12 floats each) in 4 km squares, so only the squares in view are sent to be drawn ----
const BOX_CELL = 4000;
// the same boxes sorted by square (in their old order inside each one), and the squares: [first, count, x, y, z, radius of a ball round them all]
function boxCells(L) { return runAll(boxCellsJob(L)); }
function* boxCellsJob(L) {
  const by = new Map(), n = L.length / 12;
  yield* slices(n, 40000, (i, end) => { for (; i < end; i++) { const k = Math.floor(L[i * 12] / BOX_CELL) + ',' + Math.floor(L[i * 12 + 2] / BOX_CELL); let a = by.get(k); if (!a) by.set(k, a = []); a.push(i); } });
  const data = new Float32Array(L.length), cells = []; let at = 0;
  for (const a of by.values()) {
    if ((cells.length & 63) === 63) yield;
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], first = at;
    for (const i of a) {
      const o = i * 12, r = Math.hypot(L[o + 3], L[o + 5]) / 2 + 1, y = [L[o + 1] - 1, L[o + 1] + L[o + 4] + 1];   // 1 m to spare: flags flutter
      for (const c of [0, 2]) { lo[c] = Math.min(lo[c], L[o + c] - r); hi[c] = Math.max(hi[c], L[o + c] + r); }
      lo[1] = Math.min(lo[1], y[0]); hi[1] = Math.max(hi[1], y[1]);
      data.set(L.subarray(o, o + 12), at * 12); at++;
    }
    cells.push([first, a.length, (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2]);
  }
  return { data, cells };
}
// call draw(count, first) for the squares that touch the view cone nearer than the far plane; neighbours in the list go together
function boxDraw(cells, cx, cy, cz, fx, fy, fz, half, far, draw) {
  const sh = Math.sin(half), ch = Math.cos(half); let first = 0, n = 0;
  for (const c of cells) {
    const dx = c[2] - cx, dy = c[3] - cy, dz = c[4] - cz, along = dx * fx + dy * fy + dz * fz, side = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - along * along));
    if (along - c[5] > far || (half < 1.5 && side * ch - along * sh > c[5])) continue;
    if (n && first + n === c[0]) n += c[1]; else { if (n) draw(n, first); first = c[0]; n = c[1]; }
  }
  if (n) draw(n, first);
}

// points as the GPU takes them: position (3 floats), normal and shine (4 signed bytes), colour and tint (4 bytes)
function mdlBytes(s) { const b = atob(s), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; }
// the corners: how far back each is from the newest point so far, 7 bits to a byte (tools/models.js)
function mdlCorners(s) { const b = mdlBytes(s), o = []; let top = 0, d = 0, k = 0; for (const v of b) { d |= (v & 127) << k; if (v > 127) { k += 7; continue; } o.push(top - d); if (!d) top++; d = k = 0; } return new Uint16Array(o); }
function mdlUnpack() {
  let nv = 0, ni = 0; const P = MDL.names.map(n => { const d = MODEL_DATA[n], v = mdlBytes(d.v), r = { d, v: new DataView(v.buffer), n: v.length / 10, i: mdlCorners(d.i), base: nv, first: ni }; nv += r.n; ni += r.i.length; return r; });
  const vb = new ArrayBuffer(nv * 20), V = new DataView(vb), ib = new Uint16Array(ni + (ni & 1));
  for (const r of P) {
    ib.set(r.i, r.first);
    for (let k = 0; k < r.n; k++) {
      const s = k * 10, o = (r.base + k) * 20, pal = r.d.pal[r.v.getUint8(s + 9)];
      for (let a = 0; a < 3; a++) { V.setFloat32(o + a * 4, r.d.lo[a] + r.v.getUint16(s + a * 2, true) / 65535 * (r.d.hi[a] - r.d.lo[a]), true); V.setInt8(o + 12 + a, r.v.getInt8(s + 6 + a)); V.setUint8(o + 16 + a, pal[a]); }
      V.setInt8(o + 15, pal[4] < 0 ? -127 : Math.round(pal[4] * 1.27)); V.setUint8(o + 19, pal[3] ? 255 : 0);
    }
  }
  return { vb, ib, parts: P.map(r => ({ first: r.first, count: r.i.length, base: r.base })) };
}
function mdlInit(dev, layout, group, mod, depth) {
  const u = mdlUnpack(), buf = (data, usage) => { const b = dev.createBuffer({ size: (data.byteLength + 3) & ~3, usage: usage | GPUBufferUsage.COPY_DST }); dev.queue.writeBuffer(b, 0, data); return b; };
  MDL.vbuf = buf(u.vb, GPUBufferUsage.VERTEX); MDL.ibuf = buf(u.ib, GPUBufferUsage.INDEX); MDL.parts = u.parts;
  MDL.data = new Float32Array(MDL_MAX * 12); MDL.runs = new Uint32Array(MDL.names.length * 2);
  MDL.ins = buf(MDL.data, GPUBufferUsage.STORAGE);
  MDL.bg = dev.createBindGroup({ layout: group, entries: [{ binding: 0, resource: { buffer: MDL.ins } }] });
  MDL.pipe = dev.createRenderPipeline({
    layout, vertex: { module: mod, entryPoint: 'vs', buffers: [{ arrayStride: 20, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }, { shaderLocation: 1, offset: 12, format: 'snorm8x4' }, { shaderLocation: 2, offset: 16, format: 'unorm8x4' }] }] },
    fragment: { module: mod, entryPoint: 'fs', targets: [{ format: 'rgba16float' }] }, primitive: { topology: 'triangle-list', cullMode: 'none' }, depthStencil: depth });
}
function mdlDraw(dev, pass, cx, cy, cz, fx, fy, fz, half) {
  const n = mdlFill(MDL.data, MDL.runs, cx, cy, cz, fx, fy, fz, half, MDL.lod);
  MDL.dyn.length = 0; MDL.drawn = n; MDL.tris = 0;
  if (!n) return;
  dev.queue.writeBuffer(MDL.ins, 0, MDL.data, 0, n * 12);
  pass.setPipeline(MDL.pipe); pass.setBindGroup(1, MDL.bg); pass.setVertexBuffer(0, MDL.vbuf); pass.setIndexBuffer(MDL.ibuf, 'uint16');
  for (let m = 0; m < MDL.parts.length; m++) { const c = MDL.runs[m * 2 + 1], p = MDL.parts[m]; if (c) { pass.drawIndexed(p.count, c, p.first, p.base, MDL.runs[m * 2]); MDL.tris += c * p.count / 3; } }
}
