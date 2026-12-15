// Pack triangles into the form the game unpacks (mdlBytes, mdlCorners in source/models.js): 10 bytes a point
// (place 3 x 16 bits between lo and hi, normal 3 x 8 bits, one byte for the palette or material), then the corners.
'use strict';
// pack triangles [{ p: 3 points, n: 3 normals, m: 3 palette numbers }] with their palette
function pack(name, T, pal) {
  if (!T.length) throw new Error(name + ': empty model');
  if (pal.length > 255) throw new Error(name + ': too many colours');
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const t of T) for (const p of t.p) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
  const V = new Map(), vb = [], idx = [];
  for (const t of T) for (let k = 0; k < 3; k++) {
    const q = t.p[k].map((v, r) => Math.round((v - lo[r]) / ((hi[r] - lo[r]) || 1) * 65535)), n = t.n[k].map(v => Math.round(v * 127)), key = q.join() + ';' + n.join() + ';' + t.m[k];
    let i = V.get(key); if (i === undefined) { i = V.size; V.set(key, i); const b = Buffer.alloc(10); q.forEach((v, r) => b.writeUInt16LE(v, r * 2)); n.forEach((v, r) => b.writeInt8(v, 6 + r)); b.writeUInt8(t.m[k], 9); vb.push(b); }
    idx.push(i);
  }
  if (V.size > 65535) throw new Error(name + ': too many points');
  // each corner as how far back it is from the newest point so far (0 = the next new one), 7 bits to a byte: half the size
  const iv = []; let top = 0; for (const v of idx) { let d = top - v; if (!d) top++; while (d > 127) { iv.push(d & 127 | 128); d >>= 7; } iv.push(d); } const ib = Buffer.from(iv);
  const r4 = v => Math.round(v * 1e4) / 1e4;
  console.log(name.padEnd(10), String(idx.length / 3).padStart(5) + ' triangles', String(V.size).padStart(5) + ' points ', lo.map(v => v.toFixed(2)).join(' '), ' to ', hi.map(v => v.toFixed(2)).join(' '));
  return { lo: lo.map(r4), hi: hi.map(r4), pal, v: Buffer.concat(vb).toString('base64'), i: ib.toString('base64'), tri: idx.length / 3 };
}
module.exports = { pack };
