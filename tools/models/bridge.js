// The living root bridge: a deck of rubber fig roots grown together, its railings, the fig trees that grow it, and the stream
// below. y up, the deck along z. rootdeck is 40 m between the points where you step on, its walking line at y = 0 at the
// ends and 0.5 m lower in the middle; the game stretches it to its banks (rootBridge in source/monuments.js)
'use strict';
const { egg, tube, ball } = require('../softbody.js');
let seed = 7; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, rr = (a, b) => a + (b - a) * R();
const BARK = [[0.36, 0.28, 0.19], [0.42, 0.34, 0.24], [0.3, 0.24, 0.17], [0.34, 0.33, 0.19], [0.28, 0.32, 0.16]], bark = () => { const c = BARK[Math.floor(R() * 5)], k = rr(0.85, 1.12); return c.map(v => v * k); };
const L = 20, sag = z => -0.5 * Math.max(0, 1 - (z / L) * (z / L));
// past the ends the roots dive into the bank and spread
const run = (x, y, z) => { const o = Math.max(0, Math.abs(z) - L); return [x * (1 + o * 0.28), y + sag(z) - o * o * 0.12 - o * 0.1, z]; };
const deck = [];
const along = (x0, y0, ax, ay, w, p, r, n) => { const P = [], Q = []; for (let i = 0; i <= n; i++) { const z = -24 + 48 * i / n; P.push(run(x0 + Math.sin(z * w + p) * ax + rr(-0.03, 0.03), y0 + Math.cos(z * w + p) * ay, z)); Q.push(r * (1 + 0.5 * Math.pow(Math.abs(z) / 24, 4)) * rr(0.9, 1.12)); } deck.push(tube(P, Q, bark(), { n: 6 })); };
for (let k = 0; k < 11; k++) along(-0.85 + k * 0.17, -0.16, 0.12, 0.05, rr(0.35, 0.7), rr(0, 6), rr(0.075, 0.11), 24);   // the floor, woven
for (const s of [-1, 1]) for (let k = 0; k < 3; k++) along(s * 0.98, -0.3, 0.12, 0.12, 0.55, k * 2.1 + s, 0.15, 24);        // the thick ropes that carry it, twisted in threes
for (const s of [-1, 1]) for (let k = 0; k < 2; k++) along(s * 1.16, 0.95, 0.05, 0.05, 0.8, k * 3.1, 0.055, 26);            // handrails
for (const s of [-1, 1]) along(s * 1.12, 0.45, 0.04, 0.07, 0.5, s, 0.035, 24);
for (let z = -22; z <= 22; z += 0.62) {   // cross roots under the floor
  const a = rr(-0.3, 0.3), c = run(-1.05, -0.2, z), d = run(1.05, -0.2, z + a), m = run(0, -0.3, z + a / 2); deck.push(tube([c, m, d], [0.05, 0.06, 0.05], bark(), { n: 5 }));
}
for (const s of [-1, 1]) for (let z = -21; z <= 21; z += 0.95) {   // the sides: thin roots crossing from the ropes to the rail
  const a = rr(-0.9, 0.9); deck.push(tube([run(s * 1.0, -0.3, z), run(s * 1.14, 0.4, z + a * 0.5), run(s * 1.16, 0.97, z + a)], [0.032, 0.026, 0.03], bark(), { n: 4 }));
}
for (let z = -20; z <= 20; z += 0.72) for (const x of [-0.42, 0.1, 0.5]) if (R() < 0.8) {   // flat stones laid in the floor
  const g = rr(0.36, 0.54), q = run(x + rr(-0.14, 0.14), -0.045, z + rr(-0.2, 0.2)); deck.push(ball(q, [rr(0.2, 0.3), 0.05, rr(0.22, 0.34)], [g, g * 0.98, g * 0.9], { n: 7, m: 4, yaw: rr(0, 3) }));
}
for (let k = 0; k < 34; k++) {   // loose roots hanging below
  const z = rr(-19, 19), x = rr(-1, 1), h = rr(0.4, 1.9); deck.push(tube([run(x, -0.3, z), run(x + rr(-0.1, 0.1), -0.3 - h * 0.6, z + rr(-0.1, 0.1)), run(x + rr(-0.2, 0.2), -0.3 - h, z)], [0.022, 0.015, 0.005], bark(), { n: 4 }));
}
for (let k = 0; k < 26; k++) { const s = R() < 0.5 ? -1 : 1, z = rr(-21, 21); deck.push(ball(run(s * rr(0.95, 1.15), rr(-0.3, 0.1), z), [rr(0.08, 0.16), rr(0.06, 0.1), rr(0.14, 0.35)], [0.2, 0.36, 0.1], { n: 6, m: 4 })); }   // moss

// the rubber fig: a trunk of roots grown together on high buttresses, spreading limbs, curtains of aerial roots
const fig = [], G = [[0.1, 0.27, 0.08], [0.14, 0.34, 0.1], [0.08, 0.22, 0.07], [0.18, 0.38, 0.12]];
for (let k = 0; k < 15; k++) {
  const a = k / 15 * 6.283 + rr(-0.15, 0.15), b = a + rr(0.3, 0.9), s = rr(1.7, 2.9), c = bark();
  fig.push(tube([[Math.cos(a) * s * 1.25, -2, Math.sin(a) * s * 1.25], [Math.cos(a) * s, 0.05, Math.sin(a) * s], [Math.cos(a) * 1.05, 1.1, Math.sin(a) * 1.05], [Math.cos(b) * 0.62, 3.2, Math.sin(b) * 0.62], [Math.cos(b + 0.4) * 0.5, 6, Math.sin(b + 0.4) * 0.5], [Math.cos(b + 0.6) * 0.45, 8.2, Math.sin(b + 0.6) * 0.45]], [0.14, 0.24, 0.36, 0.36, 0.32, 0.26], c, { n: 7 }));
}
const ends = [];
for (let k = 0; k < 8; k++) {
  const a = k / 8 * 6.283 + rr(-0.2, 0.2), r = rr(4.2, 6.8), h = rr(9.4, 12.4), e = [Math.cos(a) * r, h, Math.sin(a) * r]; ends.push(e);
  fig.push(tube([[Math.cos(a) * 0.2, 6.2, Math.sin(a) * 0.2], [Math.cos(a) * r * 0.35, 8.3, Math.sin(a) * r * 0.35], [Math.cos(a + 0.1) * r * 0.7, h - 1, Math.sin(a + 0.1) * r * 0.7], e], [0.4, 0.28, 0.18, 0.09], bark(), { n: 6 }));
  for (let j = 0; j < 4; j++) { const t = rr(0.4, 0.95), x = Math.cos(a) * r * t, z = Math.sin(a) * r * t, y = 8 + (h - 8) * t - 0.4, l = rr(2, 5.5); fig.push(tube([[x, y, z], [x + rr(-0.2, 0.2), y - l * 0.6, z + rr(-0.2, 0.2)], [x + rr(-0.3, 0.3), y - l, z]], [0.035, 0.022, 0.008], bark(), { n: 4 })); }
}
const leaf = []; for (const e of [...ends, [0, 13, 0], [1.5, 14, -1.5], [-2, 13.6, 1.8]]) for (let j = 0; j < 3; j++) leaf.push(egg([e[0] + rr(-1.7, 1.7), e[1] + rr(-0.5, 1.5), e[2] + rr(-1.7, 1.7)], [rr(1.5, 2.4), rr(0.9, 1.5), rr(1.5, 2.4)], G[Math.floor(R() * 4)], { k: 0.35 }));
const lump = p => Math.sin(p[0] * 4.1 + p[1] * 2.3) * Math.sin(p[2] * 3.7 - p[1] * 2.9) * Math.sin(p[0] * 1.3 - p[2] * 1.9);

// a piece of the stream's surface, 1 m across each way (scaled in place). Lit as flat water, so pieces laid over each other read as one
const pool = [ball([0, 0, 0], [0.5, 0.004, 0.5], [0.07, 0.2, 0.17], { n: 24, m: 4 })];
module.exports = {
  rootdeck: { extra: deck },
  figtree: { skin: leaf, cell: 0.62, paint: (p, n, c) => c.map((v, i) => i < 3 ? v * (0.95 + 0.4 * lump(p) + 0.25 * n[1]) : v), extra: fig },
  pool: { extra: pool, shine: 100, flat: 1 },
};
