#!/usr/bin/env node
// The 3D models: tools/models/*.forma (scripts for Sculta, the headless Rust modeller, called Forma up to v0.4.6:
// https://github.com/wrong-nebula/sculta) -> .glb -> one packed file, source/models-data.js, which the normal build
// uses. You only need Sculta when you change a model:
//   SCULTA=/path/to/forma node tools/models.js && node tools/build.js
// Axes: the scripts are z-up with the front at -y; glTF and the game are y-up with the front at +z.
// Material names carry meaning: "tint..." takes the colour given where the model is placed (times its own shade),
// "glow..." lights up at night, and metallic is how much the surface shines.
// Animals, people (tools/models/bodies.js) and the root bridge (bridge.js) are soft shapes instead, made into triangles here by tools/softbody.js.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const dir = path.join(__dirname, 'models'), bin = process.env.SCULTA;
if (!bin) { console.error('Set SCULTA to the sculta (or forma) program: see the top of this file'); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'models-'));
const toS = c => c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;   // glTF stores linear colour

const mul4 = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
function nodeMat(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, t[0], t[1], t[2], 1];
}
// a .glb as triangles: [{ p: 3 points, n: 3 normals, m: material index }], and its materials
function readGlb(buf) {
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('not a glb');
  const jl = buf.readUInt32LE(12), j = JSON.parse(buf.toString('utf8', 20, 20 + jl)), b0 = 20 + jl + 8, T = [];
  const acc = i => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], o = [];
    const [sz, rd] = { 5126: [4, 'readFloatLE'], 5125: [4, 'readUInt32LE'], 5123: [2, 'readUInt16LE'], 5121: [1, 'readUInt8'] }[a.componentType], st = v.byteStride || sz * n, at = b0 + (v.byteOffset || 0) + (a.byteOffset || 0);
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) o.push(buf[rd](at + k * st + c * sz));
    return o;
  };
  const walk = (i, M) => {
    const n = j.nodes[i], W = mul4(M, nodeMat(n));
    if (n.mesh !== undefined) for (const pr of j.meshes[n.mesh].primitives) {
      if (pr.mode !== undefined && pr.mode !== 4) throw new Error('not triangles');
      const P = acc(pr.attributes.POSITION), N = pr.attributes.NORMAL !== undefined ? acc(pr.attributes.NORMAL) : null, I = pr.indices !== undefined ? acc(pr.indices) : P.map((_, k) => k).slice(0, P.length / 3);
      const pt = k => [0, 1, 2].map(r => W[r] * P[k * 3] + W[4 + r] * P[k * 3 + 1] + W[8 + r] * P[k * 3 + 2] + W[12 + r]);
      // normals by the cofactor matrix (right for uneven scales too)
      const c = (a, b, d, e) => a * e - b * d, C = [c(W[5], W[6], W[9], W[10]), -c(W[4], W[6], W[8], W[10]), c(W[4], W[5], W[8], W[9]), -c(W[1], W[2], W[9], W[10]), c(W[0], W[2], W[8], W[10]), -c(W[0], W[1], W[8], W[9]), c(W[1], W[2], W[5], W[6]), -c(W[0], W[2], W[4], W[6]), c(W[0], W[1], W[4], W[5])];
      const nr = k => { const v = [0, 1, 2].map(r => C[r] * N[k * 3] + C[3 + r] * N[k * 3 + 1] + C[6 + r] * N[k * 3 + 2]), l = Math.hypot(...v) || 1; return v.map(q => q / l); };
      for (let t = 0; t < I.length; t += 3) {
        const p = [pt(I[t]), pt(I[t + 1]), pt(I[t + 2])], u = p[1].map((q, r) => q - p[0][r]), v = p[2].map((q, r) => q - p[0][r]);
        const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...f);
        if (l < 1e-12) continue;   // a sliver with no area
        T.push({ p, n: N ? [nr(I[t]), nr(I[t + 1]), nr(I[t + 2])] : [f, f, f].map(q => q.map(r => r / l)), m: pr.material === undefined ? -1 : pr.material });
      }
    }
    for (const c of n.children || []) walk(c, W);
  };
  for (const r of j.scenes[j.scene || 0].nodes) walk(r, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  return { T, mats: j.materials || [] };
}

const out = {}; let total = 0, bytes = 0;
const packer = require('./pack.js'), pack = (name, T, pal) => { const { tri, ...d } = packer.pack(name, T, pal); out[name] = d; total += tri; bytes += d.v.length + d.i.length; };
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.forma')).sort()) {
  const name = f.slice(0, -6), glb = path.join(tmp, name + '.glb');
  execFileSync(bin, ['eval', '--no-fs', '--scene', '--out', glb, path.join(dir, f)], { stdio: ['ignore', 'pipe', 'inherit'] });
  const { T, mats } = readGlb(fs.readFileSync(glb));
  // palette: r, g, b (0-255), tint (0/1), shine (0-100, or -1 for a window that glows at night)
  const pal = [], palOf = mats.map(m => {
    const q = m.pbrMetallicRoughness || {}, c = (q.baseColorFactor || [1, 1, 1, 1]).slice(0, 3).map(v => Math.round(Math.min(1, toS(v)) * 255)), nm = m.name || '';
    const e = [...c, /^tint/.test(nm) ? 1 : 0, /^glow/.test(nm) ? -1 : Math.round((q.metallicFactor === undefined ? 1 : q.metallicFactor) * 100)], k = pal.findIndex(p => p.join() === e.join());
    return k >= 0 ? k : pal.push(e) - 1;
  });
  pack(name, T.map(t => { if (t.m < 0) throw new Error(name + ': a part has no material'); return { p: t.p, n: t.n, m: [0, 1, 2].map(() => palOf[t.m]) }; }), pal);
}
// the animals and people (tools/models/bodies.js): colours rounded to 32 steps, or 16 if that is too many
const bodies = { ...require('./models/bodies.js'), ...require('./models/bridge.js') }, { body } = require('./softbody.js');
for (const name of Object.keys(bodies)) {
  if (out[name]) throw new Error('two models called ' + name);
  const tri = body(bodies[name]).filter(t => !bodies[name].flat || t.n[0][1] + t.n[1][1] + t.n[2][1] > 0), inPal = step => {
    const pal = [], at = new Map(), num = c => { const e = [0, 1, 2].map(i => Math.min(255, Math.round(c[i] * 255 / step) * step)).concat((c[3] || 0) >= 0.5 ? 1 : 0, bodies[name].shine || 0), k = e.join(); if (!at.has(k)) { at.set(k, pal.length); pal.push(e); } return at.get(k); };
    return [tri.map(t => ({ p: t.p, n: bodies[name].flat ? t.n.map(() => [0, 1, 0]) : t.n, m: t.c.map(num) })), pal];
  };
  let q = inPal(8); if (q[1].length > 255) q = inPal(16);
  pack(name, ...q);
}
fs.writeFileSync(path.join(__dirname, '..', 'source', 'models-data.js'), '// made by tools/models.js from tools/models/*.forma: do not edit by hand\nconst MODEL_DATA = {\n' + Object.entries(out).map(([k, v]) => '  ' + k + ': ' + JSON.stringify(v)).join(',\n') + '\n};\n');
fs.rmSync(tmp, { recursive: true });
console.log(Object.keys(out).length + ' models, ' + total + ' triangles, ' + Math.round(bytes / 1024) + ' KB');
