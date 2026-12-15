// ---- small things for walking among, made here in code and packed the way models-data.js is: a stepping stone, a stone lamp post (deepa) and a paper sky lantern (akash deep) ----
const KIT = (function () {
  const rnd = makeRng(41.7), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  // faces: [three points, outward direction, colour of each point]; wound so that the front is the side the light is meant for
  function pack(name, faces, pal) {
    const F = faces.map(([P, out, m]) => { const f = cross(sub(P[1], P[0]), sub(P[2], P[0])), n = unit(out); return Math.hypot(...f) < 1e-9 ? null : dot(f, n) >= 0 ? [P, n, m] : [[P[0], P[2], P[1]], n, [m[0], m[2], m[1]]]; }).filter(Boolean);
    const lo = [0, 1, 2].map(a => Math.min(...F.flatMap(f => f[0].map(p => p[a])))), hi = [0, 1, 2].map(a => Math.max(...F.flatMap(f => f[0].map(p => p[a]))));
    const b = new Uint8Array(F.length * 30), V = new DataView(b.buffer); let o = 0;
    for (const [P, n, m] of F) for (let k = 0; k < 3; k++, o += 10) {
      for (let a = 0; a < 3; a++) { V.setUint16(o + a * 2, Math.round((P[k][a] - lo[a]) / (hi[a] - lo[a]) * 65535), true); V.setInt8(o + 6 + a, Math.round(n[a] * 127)); }
      V.setUint8(o + 9, m[k]);
    }
    let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    MODEL_DATA[name] = { lo, hi, pal, v: btoa(s), i: btoa('\0'.repeat(F.length * 3)) };   // no point is shared: every corner is the next new one
  }
  // turned on a lathe: steps of [height, radius, colour of the piece above it] from the bottom up the outside
  function lathe(S, n, wob) {
    const F = [], R = Array.from({ length: n }, () => 1 + (rnd() - 0.5) * (wob || 0)), P = (k, j) => { const a = j / n * 6.2832, r = S[k][1] * R[j % n]; return [Math.cos(a) * r, S[k][0], Math.sin(a) * r]; };
    for (let k = 0; k + 1 < S.length; k++) for (let j = 0; j < n; j++) {
      const dy = S[k + 1][0] - S[k][0], dr = S[k + 1][1] - S[k][1], a = (j + 0.5) / n * 6.2832, out = [Math.cos(a) * dy, -dr, Math.sin(a) * dy], m = [S[k][2], S[k][2], S[k][2]];
      F.push([[P(k, j), P(k, j + 1), P(k + 1, j + 1)], out, m], [[P(k, j), P(k + 1, j + 1), P(k + 1, j)], out, m]);
    }
    return F;
  }
  pack('pstone', lathe([[-0.12, 0.5, 0], [0.05, 0.5, 1], [0.085, 0.4, 1], [0.09, 0, 1]], 11, 0.3), [[120, 116, 124, 1, 0], [176, 172, 182, 1, 0]]);
  pack('deepa', lathe([[0, 0.27, 0], [0.14, 0.27, 0], [0.2, 0.17, 0], [0.28, 0.1, 0], [0.86, 0.08, 0], [0.94, 0.2, 1], [1.02, 0.24, 1], [1.03, 0.14, 2], [1.26, 0.14, 0], [1.27, 0.32, 1], [1.36, 0.2, 0], [1.5, 0.06, 1], [1.62, 0, 1]], 8),
    [[150, 146, 152, 0, 0], [176, 172, 178, 0, 0], [255, 190, 96, 0, -1]]);
  pack('skylamp', lathe([[-0.02, 0, 0], [-0.02, 0.125, 0], [0.01, 0.125, 1], [0.38, 0.18, 0], [0.41, 0.185, 0], [0.41, 0, 0]], 10), [[116, 64, 38, 0, 0], [255, 120, 24, 1, -1]]);
  return { pack };
})();
