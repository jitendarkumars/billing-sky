// ---- animals and people, put together from their models (tools/models/bodies.js) and made to walk: the body, then each
// leg, arm and head turned about its own joint. Drawn as moving models (mdlDyn in models.js), so DOM-free ----
// neck: the head's joint · hip: where the front and hind legs join (side, height, along) · fat: leg thickness ·
// graze: how far the head goes down to eat
const BEASTS = {
  cow: { head: 'cowh', neck: [1.2, 0.72], legs: ['leg1', 'leg2'], hip: [[0.19, 0.84, 0.54], [0.19, 0.9, -0.68]], fat: 0.95, graze: -1.25 },
  goat: { head: 'goath', neck: [0.72, 0.36], legs: ['leg1', 'leg2'], hip: [[0.09, 0.54, 0.29], [0.09, 0.58, -0.34]], fat: 0.5, graze: -1.5 },
  dog: { head: 'dogh', neck: [0.54, 0.29], legs: ['paw1', 'paw2'], hip: [[0.075, 0.44, 0.22], [0.07, 0.47, -0.25]], fat: 0.4, graze: 0, tail: ['dogt', 0.56, -0.32] },
  yak: { head: 'yakh', neck: [1.12, 0.85], legs: ['leg1', 'leg2'], hip: [[0.2, 0.62, 0.5], [0.18, 0.64, -0.62]], fat: 0.95, graze: -0.75 },
  sheep: { head: 'sheeph', neck: [0.7, 0.4], legs: ['leg1', 'leg2'], hip: [[0.12, 0.46, 0.25], [0.12, 0.48, -0.28]], fat: 0.5, graze: -1.2, legc: [0.22, 0.18, 0.16] },
  monkey: { legs: ['paw1', 'paw2'], hip: [[0.07, 0.4, 0.14], [0.07, 0.41, -0.13]], fat: 0.36 },
  camel: { head: 'camelh', neck: [1.66, 0.8], legs: ['leg1', 'leg2'], hip: [[0.18, 1.4, 0.58], [0.17, 1.5, -0.66]], fat: 0.95, graze: 0 },
  lion: { head: 'lionh', neck: [0.84, 0.64], legs: ['paw1', 'paw2'], hip: [[0.13, 0.68, 0.48], [0.12, 0.74, -0.52]], fat: 0.72, graze: -0.35 },
  tiger: { head: 'tigerh', neck: [0.84, 0.64], legs: ['paw1', 'paw2'], hip: [[0.13, 0.68, 0.48], [0.12, 0.74, -0.52]], fat: 0.72, graze: -0.35 },
  leo: { head: 'leoh', neck: [0.84, 0.64], legs: ['paw1', 'paw2'], hip: [[0.13, 0.68, 0.48], [0.12, 0.74, -0.52]], fat: 0.76, graze: -0.35 },
  eleph: { head: 'elephh', neck: [2.25, 1.3], legs: ['bigleg', 'bigleg'], hip: [[0.46, 1.6, 0.82], [0.44, 1.6, -1.0]], fat: 1.12, graze: 0, ears: 1 },
  rhino: { head: 'rhinoh', neck: [1.18, 1.15], legs: ['bigleg', 'bigleg'], hip: [[0.36, 0.84, 0.75], [0.34, 0.86, -0.92]], fat: 0.86, graze: -0.4 },
  chital: { head: 'deerh', neck: [0.96, 0.42], legs: ['leg1', 'leg2'], hip: [[0.09, 0.8, 0.35], [0.085, 0.84, -0.42]], fat: 0.5, graze: -1.5 },
  ass: { head: 'assh', neck: [1.1, 0.58], legs: ['leg1', 'leg2'], hip: [[0.13, 0.88, 0.46], [0.13, 0.94, -0.52]], fat: 0.7, graze: -1.35 },
};
// one animal standing at x, y, z: ph is where it is in its stride, gait how far its legs swing (0 standing), look the
// head's tilt, c its colour, s its size, tilt the slope it stands on (its body leans with it, its legs stay upright)
function beast(kind, x, y, z, h, ph, gait, look, c, s, time, tilt) {
  const B = BEASTS[kind], fx = Math.sin(h), fz = Math.cos(h), rx = fz, rz = -fx, ct = Math.cos(tilt || 0), st = Math.sin(tilt || 0); s = s || 1;
  const up = y + Math.abs(Math.sin(ph)) * gait * 0.06 * s, at = (name, a, b0, d0, pitch, roll, col, sc, turn) => { const b = b0 * ct + d0 * st, d = d0 * ct - b0 * st; mdlDyn(name, x + (rx * a + fx * d) * s, up + b * s, z + (rz * a + fz * d) * s, h + (turn || 0), pitch, roll, col, sc || s); }, lean = tilt || 0;
  at(kind, 0, 0, 0, lean, 0, c);
  if (kind === 'camel') at('cloth', 0, 0, 0, lean, 0);
  if (B.head) at(B.head, 0, B.neck[0], B.neck[1], look + lean, 0, c);
  for (let l = 0; l < 4; l++) {   // diagonal pairs move together
    const H = B.hip[l < 2 ? 0 : 1], side = l % 2 ? 1 : -1, w = Math.sin(ph + (l === 0 || l === 3 ? 0 : Math.PI)) * gait;
    at(B.legs[l < 2 ? 0 : 1], H[0] * side, H[1], H[2], w, 0, B.legc || c, [B.fat * s, H[1] * s / -MODEL_DATA[B.legs[l < 2 ? 0 : 1]].lo[1], B.fat * s]);
  }
  if (B.ears) { const f = 0.35 + Math.sin(time * 1.7 + ph) * 0.22; for (let e = -1; e <= 1; e += 2) at('ear', e * 0.5, B.neck[0] + 0.28, B.neck[1] + 0.16, lean, 0, c, [e * s, s, s], e * f); }
  if (B.tail) at(B.tail[0], 0, B.tail[1], B.tail[2], lean, 0, c, 0, Math.sin(time * (look > 0.2 ? 22 : 9)) * 0.5);
}

// a person 1.75 m tall times s. P: { head, top, low, cap, skirt: 'skirt' | 'robe' | '', shawl }; ph and gait as above;
// wave 0-1 lifts the right arm, arms: [left, right] swing angles instead of walking ones
function person(P, x, y, z, h, ph, gait, s, wave, time, arms) {
  const fx = Math.sin(h), fz = Math.cos(h), rx = fz, rz = -fx, w = Math.sin(ph) * gait, up = y + (P.skirt ? 0 : Math.abs(Math.cos(ph)) * gait * 0.06 - gait * gait * 0.24) * s;
  const at = (name, a, b, d, pitch, roll, c) => mdlDyn(name, x + (rx * a + fx * d) * s, up + b * s, z + (rz * a + fz * d) * s, h, pitch, roll, c, s);
  at('torso', 0, 0, 0, 0, 0, P.top);
  at(P.head, 0, 1.5, 0.01, 0, 0, P.cap || P.top);
  if (P.skirt) at(P.skirt, 0, 0, 0, 0, 0, P.low);
  if (P.shawl) at('shawl', 0, 0, 0, 0, 0, P.shawl);
  for (let l = -1; l <= 1; l += 2) {
    if (P.skirt) at('foot', l * 0.085, 0.4, w * l * 0.25, w * l * 0.5, 0, P.low); else at('trouser', l * 0.088, 0.925, 0, w * l, 0, P.low);
    const a = arms ? arms[l < 0 ? 0 : 1] : -w * l * 0.8, lift = l > 0 ? wave || 0 : 0;
    at('arm', l * 0.215, 1.385, -0.005, a * (1 - lift), l * 0.1 + lift * (2.55 + Math.sin(time * 9 + x) * 0.22), P.top);
  }
}

// how far a leg swings so its foot stays put on the ground: speed, how fast the stride turns, and how long the leg is
const stride = (v, rate, leg) => Math.min(0.62, v * 1.57 / (rate * leg));
// how the ground slopes along a heading, over an animal's length
const tiltAt = (x, z, h, d) => Math.atan((drawnHeight(x + Math.sin(h) * d, z + Math.cos(h) * d) - drawnHeight(x - Math.sin(h) * d, z - Math.cos(h) * d)) / (2 * d));
// keep what fn draws (animals, people) as still models of the world instead of for one frame
function mdlKeep(fn) { const n = MDL.dyn.length; fn(); for (const e of MDL.dyn.splice(n)) MDL.list.push(e); }

// a big soaring bird: span across the wings in metres, bank into its turn, flap how far the wings are up (radians)
function soar(x, y, z, h, span, bank, flap, c) {
  const s = span / 2.84, w = [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8];
  mdlDyn('vulture', x, y, z, h, 0, bank, c, s);
  for (let e = -1; e <= 1; e += 2) mdlDyn('vwing', x, y + 0.04 * s, z, h, 0, bank + e * (0.1 + flap), w, [e * s, s, s]);
}
// another pilot's body: hanging in the harness (y is the harness, as g.py), hands up at the toggles, legs out in front
function sitter(x, y, z, h, c, low) {   // low: hands on the wheel or the straps, not up
  const fx = Math.sin(h), fz = Math.cos(h), rx = fz, rz = -fx, at = (n, a, b, d, pitch, roll, col) => mdlDyn(n, x + rx * a + fx * d, y - 1 + b, z + rz * a + fz * d, h, pitch, roll, col);
  at('torso', 0, 0, 0, 0, 0, c); at('head', 0, 1.5, 0.01, 0, 0, c);
  for (let l = -1; l <= 1; l += 2) { at('trouser', l * 0.088, 0.925, 0, 1.3, 0, PILOT_LOW); at('arm', l * 0.215, 1.385, 0, low ? 1.1 : 2.75, l * 0.12, c); }
  solidBall(x - fx * 0.025, y + 0.675, z - fz * 0.025, 0.12, 0.115, 0.13, 0.92, 0.92, 0.9, 0.8, 0);   // helmet
}
const PILOT_LOW = [0.2, 0.21, 0.26];
// someone sitting astride an animal: y is where a standing person's feet would be to bring the hips to the saddle
function rider(P, x, y, z, h) {
  const fx = Math.sin(h), fz = Math.cos(h), rx = fz, rz = -fx, at = (n, a, b, d, pitch, roll, col) => mdlDyn(n, x + rx * a + fx * d, y + b, z + rz * a + fz * d, h, pitch, roll, col);
  at('torso', 0, 0, 0, 0, 0, P.top); at(P.head, 0, 1.5, 0.01, 0, 0, P.cap || P.top); if (P.shawl) at('shawl', 0, 0, 0, 0, 0, P.shawl);
  for (let l = -1; l <= 1; l += 2) { at('trouser', l * 0.1, 0.925, 0.03, 0.35, l * 0.55, P.low); at('arm', l * 0.215, 1.385, 0, 0.85, l * 0.05, P.top); }
}
