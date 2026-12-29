// A light version for when the character is small on the screen: the same points, fewer triangles, added to the end of the file.
//   node tools/far-human.mjs public/models/man.bin.gz
import fs from 'node:fs'; import { gunzipSync, gzipSync } from 'node:zlib'; import { MeshoptSimplifier as M } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
await M.ready; const KEEP = { body: 0.24, shoe: 0.3, cap: 0.24, pack: 0.26, brow: 0.5, tail: 0.6 };
for (const f of process.argv.slice(2)) {
  const b = gunzipSync(fs.readFileSync(f)), n0 = b.readUInt32LE(0), H = JSON.parse(b.toString('utf8', 4, 4 + n0)), n = H.n; if (H.far) { console.log(f, 'has one already'); continue; }
  const P = new Float32Array(n * 3), A = new Float32Array(n * 2); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) P[i * 3 + k] = H.lo[k] + b.readUInt16LE(4 + n0 + i * 8 + k * 2) / 65535 * (H.hi[k] - H.lo[k]); for (let k = 0; k < 2; k++) A[i * 2 + k] = b.readUInt16LE(4 + n0 + n * 12 + i * 4 + k * 2) / 65535; }
  const all = [['body', H.body], ['shoe', H.shoe], ...H.more]; let at = 4 + n0 + n * 24; const far = [], tail = [];
  for (const [k, c] of all) { const ix = Uint32Array.from({ length: c }, (_, i) => b.readUInt16LE(at + i * 2)); at += c * 2; if (!KEEP[k]) continue; const [r, e] = M.simplifyWithAttributes(ix, P, 3, A, 2, [0.5, 0.5], null, Math.round(c * KEEP[k] / 3) * 3, 0.06, []); far.push([k, r.length]); tail.push(Buffer.from(Uint16Array.from(r).buffer)); console.log(f, k, c / 3, '->', r.length / 3, 'off by', e.toFixed(4)); }
  let head = Buffer.from(JSON.stringify({ ...H, far })); head = Buffer.concat([head, Buffer.alloc((4 - head.length % 4) % 4, 32)]); const len = Buffer.alloc(4); len.writeUInt32LE(head.length); fs.writeFileSync(f, gzipSync(Buffer.concat([len, head, b.subarray(4 + n0), ...tail]), { level: 9 }));
}
