// ---- the sounds themselves, worked out as samples when the sound first starts (no files): plucked strings with the
// tanpura's singing buzz, tabla, dhol, bells, the echo of a valley, wind and water. And the composer, which writes tunes
// from each raga's own phrases. DOM-free: every maker returns a Float32Array, so the tests can check them ----
const SYN_SR = 32000;
function synRng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
// fade the two ends so a sample never starts or stops with a click, and set its peak
function synEnds(d, peak, a, b) {
  let m = 1e-9; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
  const n = d.length, A = Math.max(1, Math.round(a * SYN_SR)), Z = Math.max(1, Math.round(b * SYN_SR));
  for (let i = 0; i < n; i++) d[i] *= peak / m * Math.min(1, i / A, (n - 1 - i) / Z);
  return d;
}
// sum of decaying tones: parts [frequency, loudness, seconds to fall to 1/e, pitch drop at the start (0-1), seconds the drop lasts]
function synModes(dur, parts) {
  const n = Math.round(dur * SYN_SR), d = new Float32Array(n);
  for (const [f, v, tau, bend, bt] of parts) { let p = 0; for (let i = 0; i < n; i++) { const t = i / SYN_SR; p += 6.28318 * f * (1 + (bend || 0) * Math.exp(-t / (bt || 0.05))) / SYN_SR; d[i] += Math.sin(p) * v * Math.exp(-t / tau); } }
  return d;
}
// a plucked string. jiv: the jivari bridge (tanpura, sitar): the string grazes a flat bridge, so a band of bright harmonics
// is fed as it rings and slides slowly down through it. pos: where along the string it is plucked
function synString(f, dur, o) {
  const n = Math.round(dur * SYN_SR), d = new Float32Array(n), H = Math.min(o.harm, Math.floor(SYN_SR * 0.42 / f)), B = 128;
  for (let h = 1; h <= H; h++) {
    const w = 6.28318 * f * h * Math.sqrt(1 + (o.stiff || 0) * h * h) / SYN_SR, c = 2 * Math.cos(w), base = Math.abs(Math.sin(h * Math.PI * o.pos)) / Math.pow(h, o.dark), fall = o.fall + o.fallh * h;
    let y1 = -Math.sin(w), y2 = -Math.sin(2 * w), g0 = 0;   // a sine by recurrence: two multiplies a sample
    const env = t => { const nc = 2.5 + (o.top || 14) * Math.exp(-t / 1.5), q = (h - nc) / (1.5 + nc * 0.22); return base * Math.exp(-t * fall) + (o.jiv || 0) * Math.exp(-q * q) * Math.exp(-t * o.fall * 1.1) * Math.min(1, t * 9) / Math.sqrt(h); };
    for (let i = 0; i < n; i += B) { const g1 = env((i + B) / SYN_SR), e = Math.min(n, i + B); if (!i) g0 = env(0); for (let j = i; j < e; j++) { const y = c * y1 - y2; y2 = y1; y1 = y; d[j] += y * (g0 + (g1 - g0) * (j - i) / B); } g0 = g1; }
  }
  return synEnds(d, 0.8, o.soft || 0.003, 0.25);
}
function synNoise(dur, rng, cut) { const n = Math.round(dur * SYN_SR), d = new Float32Array(n), k = 1 - Math.exp(-6.283 * cut / SYN_SR); let a = 0, b = 0; for (let i = 0; i < n; i++) { a += k * (rng() * 2 - 1 - a); b += k * (a - b); d[i] = b; } return d; }
function synMix(a, b, vb, tau) { for (let i = 0; i < Math.min(a.length, b.length); i++) a[i] += b[i] * vb * Math.exp(-i / SYN_SR / tau); return a; }
// pink noise as a loop with no seam: its end is blended into its start
function synPink(dur, seed) {
  const r = synRng(seed), n = Math.round(dur * SYN_SR), x = Math.round(0.8 * SYN_SR), d = new Float32Array(n + x), o = new Float32Array(n); let a = 0, b = 0, c = 0;
  for (let i = 0; i < d.length; i++) { const w = r() * 2 - 1; a = 0.99765 * a + w * 0.099; b = 0.963 * b + w * 0.2965; c = 0.57 * c + w * 1.0527; d[i] = (a + b + c + w * 0.1848) * 0.12; }
  for (let i = 0; i < n; i++) o[i] = i < x ? d[i] * Math.sin(i / x * 1.5708) + d[n + i] * Math.cos(i / x * 1.5708) : d[i];
  return o;
}
// a loop of repeated strokes, each ringing on over the loop's end into its start
function synLoop(dur, times, one) { const n = Math.round(dur * SYN_SR), d = new Float32Array(n); times.forEach(([t, v], k) => { const s = one(k), at = Math.round(t * SYN_SR); for (let i = 0; i < s.length; i++) d[(at + i) % n] += s[i] * v; }); let m = 1e-9; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) d[i] *= 0.7 / m; return d; }
const SA = 62;   // everything is tuned to D: the music, the chimes, the bells
const synHz = m => 440 * Math.pow(2, (m - 69) / 12);
// the tabla's right-hand head carries a disc of black paste that pulls its overtones into line, 1 : 2 : 3 : 4 : 5 (C. V. Raman)
const TAB = synHz(SA), head = (v, tau) => v.map((q, i) => [TAB * (i + 1), q, tau[i], 0.012, 0.02]);
const SYN = {   // name: [makes left (and right) channel]
  tanpura: () => synString(synHz(SA - 12), 7, { harm: 30, pos: 0.42, dark: 1.1, fall: 0.42, fallh: 0.05, jiv: 0.34, top: 19, soft: 0.012 }),
  sitar1: () => synString(synHz(SA - 5), 3.2, { harm: 26, pos: 0.16, dark: 1.15, fall: 0.95, fallh: 0.12, jiv: 0.2, top: 12 }),
  sitar2: () => synString(synHz(SA + 7), 2.8, { harm: 18, pos: 0.16, dark: 1.25, fall: 1.15, fallh: 0.18, jiv: 0.15, top: 8 }),
  santoor: () => synString(synHz(SA + 5), 3, { harm: 9, pos: 0.27, dark: 1.5, fall: 1.1, fallh: 0.5, stiff: 0.00025 }),
  na: () => synEnds(synMix(synModes(0.7, head([0.15, 0.9, 0.6, 0.28, 0.14], [0.05, 0.16, 0.13, 0.08, 0.05])), synNoise(0.03, synRng(3), 3500), 1.2, 0.006), 0.75, 0.001, 0.15),
  tin: () => synEnds(synMix(synModes(0.9, head([0.8, 0.55, 0.16, 0.06, 0.02], [0.28, 0.2, 0.1, 0.06, 0.04])), synNoise(0.03, synRng(4), 2200), 0.7, 0.006), 0.7, 0.0015, 0.2),
  te: () => synEnds(synMix(synModes(0.16, [[TAB * 1.35, 0.4, 0.018], [TAB * 2.4, 0.2, 0.012]]), synNoise(0.1, synRng(5), 1700), 2.4, 0.016), 0.5, 0.001, 0.05),
  ge: () => synEnds(synMix(synModes(1, [[74, 1, 0.3, 0.35, 0.07], [148, 0.32, 0.16, 0.3, 0.07], [221, 0.1, 0.08, 0.2, 0.05]]), synNoise(0.04, synRng(6), 900), 1, 0.01), 0.85, 0.002, 0.25),
  ke: () => synEnds(synMix(synModes(0.14, [[120, 0.5, 0.02]]), synNoise(0.1, synRng(7), 1000), 2.5, 0.018), 0.45, 0.001, 0.04),
  dhol: () => synEnds(synMix(synModes(0.8, [[62, 1, 0.2, 0.6, 0.035], [124, 0.35, 0.1, 0.4, 0.03]]), synNoise(0.12, synRng(8), 700), 1.2, 0.03), 0.9, 0.002, 0.2),
  tilli: () => synEnds(synMix(synModes(0.2, [[410, 0.6, 0.03, 0.1, 0.02], [655, 0.35, 0.02]]), synNoise(0.08, synRng(9), 4200), 1.4, 0.014), 0.5, 0.001, 0.06),
  bell: () => synEnds(synModes(7, [[synHz(SA - 12), 0.45, 2.6], [synHz(SA), 1, 2.2], [synHz(SA) * 1.004, 0.5, 2.4], [synHz(SA) * 1.5, 0.22, 1.2], [synHz(SA) * 2.01, 0.4, 1.3], [synHz(SA) * 2.74, 0.2, 0.7], [synHz(SA) * 3.76, 0.1, 0.4], [synHz(SA) * 5.1, 0.05, 0.2]]), 0.7, 0.004, 1),
  ghanti: () => synEnds(synModes(1.6, [[1870, 1, 0.45], [1878, 0.5, 0.5], [3930, 0.3, 0.2], [5200, 0.12, 0.1]]), 0.4, 0.002, 0.3),   // the small hand bell of the aarti
  cowbell: () => synEnds(synModes(0.5, [[620, 1, 0.09], [934, 0.6, 0.07], [1610, 0.15, 0.04]]), 0.4, 0.002, 0.1),
  step1: () => synEnds(synMix(synModes(0.12, [[95, 0.5, 0.02]]), synNoise(0.12, synRng(21), 900), 4, 0.03), 0.5, 0.006, 0.04),        // grass and earth
  step2: () => synEnds(synMix(synModes(0.1, [[190, 0.6, 0.014], [420, 0.15, 0.008]]), synNoise(0.1, synRng(22), 1800), 2.4, 0.014), 0.5, 0.002, 0.03),   // stone and wood
  step3: () => { const r = synRng(23), d = synNoise(0.24, r, 2600); for (let i = 0; i < d.length; i++) { const t = i / d.length; d[i] *= Math.sin(t * 3.14) * (0.5 + 0.5 * r()); } return synEnds(d, 0.45, 0.01, 0.06); },   // snow
  thunder: () => { const r = synRng(31), d = synNoise(6, r, 190), e = synNoise(6, r, 60); let a = 0.4, b = 0.4; for (let i = 0; i < d.length; i++) { if (i % 3200 === 0) b = 0.25 + r(); a += (b - a) * 0.0004; const t = i / SYN_SR; d[i] = (d[i] + e[i] * 3) * a * Math.min(1, t * 3) * Math.exp(-t / 1.9); } return synEnds(d, 0.9, 0.05, 1.5); },
  cricket: () => { const r = synRng(41), n = 8 * SYN_SR, d = new Float32Array(n); for (let k = 0; k < 4; k++) { const f = 3300 + k * 260, gap = 0.75 + k * 0.13, v = 0.4 - k * 0.07; for (let t = r() * gap; t < 7.6; t += gap * (0.9 + r() * 0.25)) for (let p = 0; p < 3; p++) { const at = Math.round((t + p * 0.045) * SYN_SR), m = Math.round(0.034 * SYN_SR); for (let i = 0; i < m && at + i < n; i++) { const s = Math.sin(i / m * 3.14159); d[at + i] += Math.sin(i * 6.283 * f / SYN_SR) * s * s * v; } } } return synEnds(d, 0.5, 0.01, 0.01); },
  // engines, each a loop of one second played faster or slower
  heli: () => synLoop(1, Array.from({ length: 12 }, (_, i) => [i / 12, 0.9 + 0.1 * (i % 3)]), k => synEnds(synMix(synModes(0.14, [[46, 1, 0.035, 0.3, 0.02], [92, 0.4, 0.02]]), synNoise(0.12, synRng(50 + k), 420), 3, 0.03), 0.7, 0.012, 0.05)),
  moto: () => synLoop(1, Array.from({ length: 16 }, (_, i) => [i / 16, i % 2 ? 0.75 : 1]), k => synEnds(synMix(synModes(0.11, [[82, 1, 0.026, 0.4, 0.012], [164, 0.4, 0.016], [246, 0.15, 0.01]]), synNoise(0.06, synRng(70 + k), 600), 1.6, 0.014), 0.7, 0.003, 0.03)),
  chuff: () => synLoop(1, [[0, 1], [0.25, 0.75], [0.5, 0.9], [0.75, 0.7]], k => { const d = synNoise(0.22, synRng(90 + k), 750); for (let i = 0; i < d.length; i++) d[i] *= Math.exp(-i / SYN_SR / 0.06); return synEnds(d, 0.7, 0.014, 0.06); }),
};
function synLowMono([L, R], hz) {
  const k = 1 - Math.exp(-2 * Math.PI * hz / SYN_SR);
  for (const w of [Math.SQRT1_2, 0.5, 0.5]) { let a = 0, b = 0; for (let i = 0; i < L.length; i++) { const m = (L[i] + R[i]) * w; a += k * (m - L[i] - a); b += k * (m - R[i] - b); L[i] += a; R[i] += b; } }   // three passes for a clean cut; the first makes up what the two noises lose when added
  return [L, R];
}
const SYN2 = {   // in stereo
  pink: () => [synPink(9, 11), synPink(9, 12)],
  // a wide valley's echo: soft at the start, darker as it dies away. Its low notes are the same in both ears, as real ones are
  // (the waves are far wider than a head); two separate noises would put an engine's hum on one side by chance
  hall: () => synLowMono([71, 72].map(seed => { const r = synRng(seed), n = Math.round(3 * SYN_SR), d = new Float32Array(n); let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / SYN_SR, k = 0.05 + 0.4 * Math.exp(-t * 1.9); a += k * (r() * 2 - 1 - a); b += k * (a - b); d[i] = b * Math.min(1, t / 0.025) * Math.exp(-t * 1.95) * (n - i) / n; } return d; }), 350),
};

// ---- the composer. Each raga as short phrases people know it by (semitones from Sa), where a phrase may rest, and its scale.
// A tune is four lines of eight beats, A A' B A: the same opening comes back, B climbs, and the last line comes home to Sa ----
const RAAG = {
  'Bhupali': { sc: [0, 2, 4, 7, 9], ph: [[0, 2, 4], [4, 2, 0, -3, 0], [4, 7, 9, 7], [9, 7, 4, 2], [7, 4, 2, 0]], hi: [[7, 9, 12], [12, 9, 7, 4], [12, 14, 12, 9]], rest: [4, 7, 0] },
  'Yaman': { sc: [0, 2, 4, 6, 7, 9, 11], ph: [[-1, 2, 4], [4, 6, 7], [7, 6, 4, 2], [4, 2, 0], [-1, 2, 0]], hi: [[6, 9, 11, 12], [12, 11, 9, 7], [11, 9, 7, 6, 4]], rest: [4, 7, 0] },
  'Hamsadhwani': { sc: [0, 2, 4, 7, 11], ph: [[0, 2, 4, 7], [4, 2, 0], [7, 4, 2], [-1, 0, 2]], hi: [[7, 11, 12], [12, 11, 7, 4], [11, 14, 12]], rest: [7, 4, 0] },
  'Maand': { sc: [0, 2, 4, 5, 7, 9, 11], ph: [[0, 4, 2, 5], [4, 7, 5, 9], [7, 5, 4], [5, 4, 2, 0]], hi: [[7, 9, 11, 12], [12, 9, 11, 7], [9, 5, 7, 4]], rest: [7, 4, 0] },
  'Desh': { sc: [0, 2, 4, 5, 7, 9, 10, 11], ph: [[2, 5, 7], [9, 5, 4, 2], [4, -1, 0], [2, 4, 0]], hi: [[5, 7, 11, 12], [12, 10, 9, 7], [10, 9, 7]], rest: [2, 7, 0] },
  'Darbari Kanada': { sc: [0, 2, 3, 5, 7, 8, 10], ph: [[0, 2, 3], [3, 5, 2, 0], [-2, -4, -5], [2, 0]], hi: [[5, 7, 8], [8, 10, 7], [10, 7, 5]], rest: [2, 7, 0] },
  'Bhairav': { sc: [0, 1, 4, 5, 7, 8, 11], ph: [[0, 1, 4, 5], [4, 5, 1, 0], [5, 8, 7], [-1, 0, 1, 0]], hi: [[7, 8, 11, 12], [12, 11, 8, 7], [8, 7, 5, 4]], rest: [7, 4, 0] },
  'Bilawal': { sc: [0, 2, 4, 5, 7, 9, 11], ph: [[4, 2, 4, 7], [9, 7, 5, 4], [5, 2, 0], [0, 4, 2]], hi: [[7, 11, 9, 12], [12, 11, 9, 7], [9, 7, 4]], rest: [7, 4, 0] },
  'Brindavani Sarang': { sc: [0, 2, 5, 7, 10, 11], ph: [[-1, 0, 2], [2, 5, 2, 0], [2, 5, 7], [7, 5, 2]], hi: [[5, 7, 11, 12], [12, 10, 7], [10, 7, 5, 2]], rest: [2, 7, 0] },
  'Multani': { sc: [0, 1, 3, 6, 7, 8, 11], ph: [[-1, 0, 3], [3, 6, 7], [6, 3, 1, 0], [7, 6, 3]], hi: [[6, 7, 11, 12], [12, 11, 8, 7], [8, 7, 6, 3]], rest: [7, 3, 0] },
  'Miyan ki Malhar': { sc: [0, 2, 3, 5, 7, 9, 10, 11], ph: [[2, 7], [3, 5, 2, 0], [-2, -1, 0], [5, 3, 5, 2]], hi: [[10, 9, 11, 12], [12, 10, 7], [10, 7, 5]], rest: [7, 2, 0] },
};
// a line of 8 beats from phrases: [[beat, semitone, beats long], ...]; end: the note it must rest on
function raagLine(R, rng, from, end, busy) {
  const o = []; let b = 0, last = end;
  while (b < 5) {
    const P = from[(rng() * from.length) | 0], d = busy && rng() < 0.5 ? 0.5 : 1;
    for (let i = 0; i < P.length && b < 6; i++) { const L = i === P.length - 1 ? Math.max(1, d) + (rng() < 0.4 ? 0.5 : 0) : d; o.push([b, P[i], L]); b += L; last = P[i]; }
    if (rng() < 0.45) b += 0.5;   // a breath
  }
  // step down or up to the resting note, then hold it
  const S = []; for (let k = -1; k <= 1; k++) for (const s of R.sc) S.push(s + 12 * k); S.sort((p, q) => p - q);
  let i = S.indexOf(last); const j = S.indexOf(end); b = Math.min(6.5, Math.ceil(b * 2) / 2);
  const e = o[o.length - 1]; e[2] = Math.min(e[2], b - e[0]);   // the held note gives way to it
  if (i >= 0 && Math.abs(j - i) > 1) { i = j + Math.sign(i - j); o.push([b, S[i], 0.5]); b += 0.5; }
  o.push([b, end, 8 - b]);
  return o;
}
function raagTune(name, rng, busy) {
  const R = RAAG[name] || RAAG.Bhupali, r0 = R.rest[0], r1 = R.rest[1], A = raagLine(R, rng, R.ph, r0, busy), B = raagLine(R, rng, R.hi, r1, busy);
  const turn = (L, end) => { const k = L.findIndex(n => n[0] >= 4), H = L.slice(0, k).map(n => [n[0], n[1], Math.min(n[2], 4 - n[0])]), T = raagLine(R, rng, R.ph, end, busy).filter(n => n[0] >= 4); if (T.length && T[0][0] > 4) H.push([4, r0, T[0][0] - 4]); return H.concat(T); };
  return { name, lines: [A, turn(A, r1 === r0 ? 0 : r1), B, turn(A, 0)] };
}
