// The instruments, worked out as samples when music first plays, so there are no sound files to download. Made for version 1
// of this game: plucked strings with the tanpura's buzz, tabla, dhol, a valley's echo, wind, water and crickets.
export const SYN_SR = 32000;
export function synRng(seed: number) { let s = seed >>> 0 || 1; return (): number => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
// fade the two ends so a sample never starts or stops with a click, and set its peak
function synEnds(d: Float32Array, peak: number, a: number, b: number) {
  let m = 1e-9; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
  const n = d.length, A = Math.max(1, Math.round(a * SYN_SR)), Z = Math.max(1, Math.round(b * SYN_SR));
  for (let i = 0; i < n; i++) d[i] *= peak / m * Math.min(1, i / A, (n - 1 - i) / Z);
  return d;
}
// sum of decaying tones: parts [frequency, loudness, seconds to fall to 1/e, pitch drop at the start (0-1), seconds the drop lasts]
function synModes(dur: number, parts: number[][]) {
  const n = Math.round(dur * SYN_SR), d = new Float32Array(n);
  for (const [f, v, tau, bend, bt] of parts) { let p = 0; for (let i = 0; i < n; i++) { const t = i / SYN_SR; p += 6.28318 * f * (1 + (bend || 0) * Math.exp(-t / (bt || 0.05))) / SYN_SR; d[i] += Math.sin(p) * v * Math.exp(-t / tau); } }
  return d;
}
// a plucked string. jiv: the jivari bridge (tanpura, sitar): the string grazes a flat bridge, so a band of bright harmonics
// is fed as it rings and slides slowly down through it. pos: where along the string it is plucked
type Pluck = { harm: number; pos: number; dark: number; fall: number; fallh: number; jiv?: number; top?: number; soft?: number; stiff?: number };
function synString(f: number, dur: number, o: Pluck) {
  const n = Math.round(dur * SYN_SR), d = new Float32Array(n), H = Math.min(o.harm, Math.floor(SYN_SR * 0.42 / f)), B = 128;
  for (let h = 1; h <= H; h++) {
    const w = 6.28318 * f * h * Math.sqrt(1 + (o.stiff || 0) * h * h) / SYN_SR, c = 2 * Math.cos(w), base = Math.abs(Math.sin(h * Math.PI * o.pos)) / Math.pow(h, o.dark), fall = o.fall + o.fallh * h;
    let y1 = -Math.sin(w), y2 = -Math.sin(2 * w), g0 = 0;   // a sine by recurrence: two multiplies a sample
    const env = (t: number) => { const nc = 2.5 + (o.top || 14) * Math.exp(-t / 1.5), q = (h - nc) / (1.5 + nc * 0.22); return base * Math.exp(-t * fall) + (o.jiv || 0) * Math.exp(-q * q) * Math.exp(-t * o.fall * 1.1) * Math.min(1, t * 9) / Math.sqrt(h); };
    for (let i = 0; i < n; i += B) { const g1 = env((i + B) / SYN_SR), e = Math.min(n, i + B); if (!i) g0 = env(0); for (let j = i; j < e; j++) { const y = c * y1 - y2; y2 = y1; y1 = y; d[j] += y * (g0 + (g1 - g0) * (j - i) / B); } g0 = g1; }
  }
  return synEnds(d, 0.8, o.soft || 0.003, 0.25);
}
function synNoise(dur: number, rng: () => number, cut: number) { const n = Math.round(dur * SYN_SR), d = new Float32Array(n), k = 1 - Math.exp(-6.283 * cut / SYN_SR); let a = 0, b = 0; for (let i = 0; i < n; i++) { a += k * (rng() * 2 - 1 - a); b += k * (a - b); d[i] = b; } return d; }
function synMix(a: Float32Array, b: Float32Array, vb: number, tau: number) { for (let i = 0; i < Math.min(a.length, b.length); i++) a[i] += b[i] * vb * Math.exp(-i / SYN_SR / tau); return a; }
// pink noise as a loop with no seam: its end is blended into its start
function synPink(dur: number, seed: number) {
  const r = synRng(seed), n = Math.round(dur * SYN_SR), x = Math.round(0.8 * SYN_SR), d = new Float32Array(n + x), o = new Float32Array(n); let a = 0, b = 0, c = 0;
  for (let i = 0; i < d.length; i++) { const w = r() * 2 - 1; a = 0.99765 * a + w * 0.099; b = 0.963 * b + w * 0.2965; c = 0.57 * c + w * 1.0527; d[i] = (a + b + c + w * 0.1848) * 0.12; }
  for (let i = 0; i < n; i++) o[i] = i < x ? d[i] * Math.sin(i / x * 1.5708) + d[n + i] * Math.cos(i / x * 1.5708) : d[i];
  return o;
}
export const SA = 62;   // everything is tuned to D: the music, the chimes, the bells
export const synHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
// the tabla's right-hand head carries a disc of black paste that pulls its overtones into line, 1 : 2 : 3 : 4 : 5 (C. V. Raman)
const TAB = synHz(SA), head = (v: number[], tau: number[]) => v.map((q, i) => [TAB * (i + 1), q, tau[i], 0.012, 0.02]);
export const SYN: Record<string, () => Float32Array> = {   // name: [makes left (and right) channel]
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
  cowbell: () => synEnds(synModes(0.5, [[620, 1, 0.09], [934, 0.6, 0.07], [1610, 0.15, 0.04]]), 0.4, 0.002, 0.1),
  cricket: () => { const r = synRng(41), n = 8 * SYN_SR, d = new Float32Array(n); for (let k = 0; k < 4; k++) { const f = 3300 + k * 260, gap = 0.75 + k * 0.13, v = 0.4 - k * 0.07; for (let t = r() * gap; t < 7.6; t += gap * (0.9 + r() * 0.25)) for (let p = 0; p < 3; p++) { const at = Math.round((t + p * 0.045) * SYN_SR), m = Math.round(0.034 * SYN_SR); for (let i = 0; i < m && at + i < n; i++) { const s = Math.sin(i / m * 3.14159); d[at + i] += Math.sin(i * 6.283 * f / SYN_SR) * s * s * v; } } } return synEnds(d, 0.5, 0.01, 0.01); },
};
function synLowMono([L, R]: Float32Array[], hz: number) {
  const k = 1 - Math.exp(-2 * Math.PI * hz / SYN_SR);
  for (const w of [Math.SQRT1_2, 0.5, 0.5]) { let a = 0, b = 0; for (let i = 0; i < L.length; i++) { const m = (L[i] + R[i]) * w; a += k * (m - L[i] - a); b += k * (m - R[i] - b); L[i] += a; R[i] += b; } }   // three passes for a clean cut; the first makes up what the two noises lose when added
  return [L, R];
}
export const SYN2: Record<string, () => Float32Array[]> = {   // in stereo
  pink: () => [synPink(6, 11), synPink(6, 12)],
  // a wide valley's echo: soft at the start, darker as it dies away. Its low notes are the same in both ears, as real ones are
  // (the waves are far wider than a head); two separate noises would put an engine's hum on one side by chance
  hall: () => synLowMono([71, 72].map(seed => { const r = synRng(seed), n = Math.round(2.4 * SYN_SR), d = new Float32Array(n); let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / SYN_SR, k = 0.05 + 0.4 * Math.exp(-t * 1.9); a += k * (r() * 2 - 1 - a); b += k * (a - b); d[i] = b * Math.min(1, t / 0.025) * Math.exp(-t * 1.95) * (n - i) / n; } return d; }), 350),
};
