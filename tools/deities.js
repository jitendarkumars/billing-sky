#!/usr/bin/env node
// The forms in the temple sanctums (source/mandir.js), as soft shapes (tools/softbody.js) packed into source/deity-data.js.
// Nothing to install: node tools/deities.js && node tools/build.js && node tools/test.js
// Metres, y up, front +z (the side you see when the deity faces you). A model's own right is +x.
// Colours [r, g, b, 1] take the colour the game places the model with (stone, brass, sindoor or gold), times the first three.
// Kept simple and calm on purpose: these are the forms people really worship, so nothing comic or made up.
'use strict';
const fs = require('fs'), path = require('path');
const { limb, egg, both, tube, ball, box, body } = require('./softbody.js');
const T = (f = 1, g = f, b = f) => [f, g, b, 1];
const GOLD = [0.95, 0.72, 0.25], WHITE = [0.96, 0.95, 0.92], DARK = [0.05, 0.04, 0.04], RED = [0.75, 0.08, 0.06];
const D = {};

// ---- Shiva: the lingam, and the yoni (the round basin it stands in, with its spout to the north, here +x) ----
D.linga = { cell: 0.03, skin: [limb([0, 0, 0], [0, 0.42, 0], 0.16, 0.16, T(), { k: 0.02 }), egg([0, 0.42, 0], [0.16, 0.12, 0.16], T(), { k: 0.04 })] };
// (the yoni, the basin round the lingam, is drawn in the game from smooth solids: mandir.js)
D.kedar = { cell: 0.07, skin: [egg([0, 0.35, -0.45], [0.75, 0.38, 0.5], T()), egg([-0.55, 0.32, 0.35], [0.55, 0.34, 0.5], T(0.95)), egg([0.55, 0.3, 0.35], [0.55, 0.32, 0.5], T(0.97)),
  egg([0.05, 0.85, 0.02], [0.42, 0.42, 0.4], T(), { k: 0.25 }), egg([-0.1, 1.15, -0.05], [0.18, 0.18, 0.18], T(0.92), { k: 0.18 })],
  paint: (p, n, c) => { const v = 0.9 + 0.1 * Math.sin(p[0] * 13 + p[2] * 7) * Math.sin(p[1] * 11); return [c[0] * v, c[1] * v, c[2] * v, c[3]]; } };
// a pindi: a small natural rock knob (Vaishno Devi's three, and the self-made forms of the Devi elsewhere)
D.pindi = { cell: 0.026, skin: [egg([0, 0.16, 0], [0.15, 0.17, 0.14], T()), egg([0.05, 0.06, 0.02], [0.16, 0.08, 0.15], T(0.95), { k: 0.06 })],
  paint: (p, n, c) => { const v = 0.88 + 0.12 * Math.sin(p[0] * 40 + p[1] * 23) * Math.sin(p[2] * 31); return [c[0] * v, c[1] * v, c[2] * v, c[3]]; } };

// ---- Ganesha, seated, about 1 m tall: four arms, the modak bowl in the lower left hand, the crown and the one broken tusk ----
function ganesha(side) {   // side: -1 the trunk turns to his left, +1 to his right (rarer: Siddhivinayak)
  const S = side, sk = T(), cr = GOLD;
  return { cell: 0.03, skin: [
    egg([0, 0.13, 0.08], [0.36, 0.12, 0.26], sk, { k: 0.05 }),                            // folded legs
    egg([0.22, 0.2, 0.22], [0.1, 0.1, 0.12], sk, { k: 0.05 }), egg([-0.2, 0.12, 0.26], [0.11, 0.07, 0.1], sk, { k: 0.05 }),   // knee and foot
    egg([0, 0.38, 0.07], [0.27, 0.25, 0.24], sk, { k: 0.08 }),                            // the round belly
    egg([0, 0.6, 0.0], [0.23, 0.15, 0.15], sk, { k: 0.08 }),                              // chest
    egg([0, 0.84, 0.05], [0.17, 0.18, 0.16], sk, { k: 0.06 }),                            // head
    egg([0, 0.93, 0.13], [0.13, 0.07, 0.07], sk, { k: 0.05 }),                            // brow
    ...both(egg([0.2, 0.84, -0.02], [0.15, 0.17, 0.04], T(0.95), { k: 0.04, tip: 0.1 })),  // the broad ears
    ...both(limb([0.21, 0.64, 0.0], [0.31, 0.5, 0.06], 0.07, 0.055, sk)),                 // the lower arms
    limb([0.31, 0.5, 0.06], [0.24, 0.46, 0.22], 0.05, 0.045, sk),                         // right: the hand raised in blessing
    egg([0.24, 0.5, 0.25], [0.05, 0.08, 0.025], sk, { k: 0.02 }),
    limb([-0.31, 0.5, 0.06], [-0.22, 0.36, 0.22], 0.05, 0.045, sk),                       // left: the hand with the modak bowl
    ...both(limb([0.18, 0.68, -0.06], [0.36, 0.82, -0.02], 0.06, 0.045, sk)),             // the upper arms, raised
  ], extra: [
    tube([[0, 0.83, 0.2], [0, 0.72, 0.27], [0, 0.6, 0.28], [S * 0.05, 0.5, 0.26], [S * 0.12, 0.47, 0.24], [S * 0.16, 0.52, 0.23]], [0.07, 0.06, 0.048, 0.04, 0.032, 0.026], sk),   // the trunk
    tube([[-0.07, 0.8, 0.18], [-0.09, 0.74, 0.25], [-0.07, 0.7, 0.3]], [0.022, 0.018, 0.006], WHITE),   // his left tusk, whole
    tube([[0.07, 0.8, 0.18], [0.085, 0.77, 0.22]], [0.022, 0.018], WHITE),                              // his right tusk, broken
    ...both(ball([0.075, 0.9, 0.19], [0.022, 0.018, 0.012], DARK)),                                      // eyes
    tube([[0, 0.97, 0.02], [0, 1.1, 0.0], [0, 1.22, -0.01]], [0.16, 0.12, 0.02], cr),                    // the crown
    ball([-0.22, 0.36, 0.25], [0.08, 0.035, 0.08], GOLD), ...[[-0.24, 0.39, 0.25], [-0.2, 0.39, 0.24], [-0.22, 0.4, 0.27]].map(p => ball(p, [0.025, 0.025, 0.025], [0.96, 0.9, 0.75])),   // the bowl of modaks
    ball([0.37, 0.84, -0.02], [0.04, 0.05, 0.04], cr), ball([-0.37, 0.84, -0.02], [0.03, 0.06, 0.03], cr),   // the goad and the noose, simply
  ] };
}
D.ganeshl = ganesha(-1);
D.ganeshr = ganesha(1);

// ---- the Buddha at Bodh Gaya: seated, the right hand touching the earth (bhumisparsha), the left in his lap ----
D.buddha = { cell: 0.027, skin: [
  egg([0, 0.1, 0.12], [0.4, 0.1, 0.24], T(), { k: 0.05 }),                                 // crossed legs
  ...both(egg([0.24, 0.12, 0.2], [0.14, 0.08, 0.12], T(), { k: 0.05 })),
  limb([0, 0.2, 0.02], [0, 0.56, 0.0], 0.2, 0.17, T(), { flat: 0.8, k: 0.06 }),           // body
  egg([0, 0.6, 0.0], [0.22, 0.09, 0.12], T(), { k: 0.06 }),                                // shoulders
  limb([0, 0.64, 0.0], [0, 0.7, 0.01], 0.06, 0.055, T()),                                  // neck
  egg([0, 0.81, 0.03], [0.1, 0.13, 0.11], T(), { k: 0.03 }),                               // head
  ...both(egg([0.1, 0.78, 0.0], [0.02, 0.07, 0.03], T(), { k: 0.02 })),                    // the long ear lobes
  ...both(limb([0.2, 0.58, 0.0], [0.24, 0.38, 0.05], 0.055, 0.048, T())),                  // upper arms
  limb([-0.24, 0.38, 0.05], [-0.06, 0.22, 0.2], 0.045, 0.04, T()), egg([-0.04, 0.21, 0.22], [0.07, 0.025, 0.05], T(), { k: 0.02 }),   // left forearm, hand in the lap
  limb([0.24, 0.38, 0.05], [0.29, 0.18, 0.3], 0.045, 0.04, T()), limb([0.29, 0.18, 0.3], [0.3, 0.05, 0.38], 0.035, 0.028, T()),      // right forearm over the knee, fingers to the earth
], extra: [
  ...Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.283; return ball([Math.sin(a) * 0.085, 0.88 + Math.cos(a) * 0.03, 0.02 + Math.cos(a) * 0.08], [0.022, 0.022, 0.022], T(0.85)); }),   // the curls of hair
  ball([0, 0.94, 0.02], [0.05, 0.05, 0.05], T(0.85)),                                     // the ushnisha
  ball([0, 0.83, 0.135], [0.008, 0.008, 0.004], T(0.7)),                                   // the urna
], paint: (p, n, c) => (p[0] < 0.03 && p[1] > 0.25 && p[1] < 0.6 && p[2] > -0.05 && p[0] > -0.22 + (0.6 - p[1]) * 0.1) ? [c[0] * 0.93, c[1] * 0.9, c[2] * 0.85, c[3]] : c };   // the robe over the left shoulder, a shade darker

// ---- Puri: Jagannath and Balabhadra (the same wooden form, the colour and eyes differ), and Subhadra, smaller and without arms ----
D.jagan = { cell: 0.05, skin: [
  box([0, 1.02, 0], [0.44, 0.36, 0.3], 0.16, T()),                                         // the great head
  box([0, 0.42, -0.02], [0.33, 0.42, 0.24], 0.1, T(0.97)),                                 // the body
  ...both(limb([0.36, 0.86, 0.02], [0.44, 0.84, 0.42], 0.09, 0.08, T())),                  // the arms held out in front
] };
D.subha = { cell: 0.042, skin: [box([0, 0.78, 0], [0.31, 0.27, 0.23], 0.13, T()), box([0, 0.3, -0.02], [0.25, 0.3, 0.19], 0.08, T(0.97))] };

// ---- Nandi, Shiva's bull, lying down and looking at the shrine: about 1.2 m high ----
D.nandi = { cell: 0.06, skin: [
  egg([0, 0.42, -0.1], [0.4, 0.36, 0.78], T()), egg([0, 0.78, 0.28], [0.2, 0.18, 0.22], T(), { k: 0.15 }),   // body and hump
  ...both(egg([0.3, 0.14, 0.45], [0.16, 0.12, 0.3], T(0.95), { k: 0.1 }), egg([0.32, 0.14, -0.55], [0.18, 0.13, 0.32], T(0.95), { k: 0.1 })),   // folded legs
  limb([0, 0.62, 0.55], [0, 0.9, 0.82], 0.22, 0.15, T()),                                  // neck
  limb([0, 0.98, 0.82], [0, 0.82, 1.08], 0.15, 0.1, T()),                                  // head, nose down
  egg([0, 0.4, 0.62], [0.14, 0.18, 0.08], T(), { k: 0.08 }),                               // dewlap
], extra: [
  ...both(tube([[0.08, 1.06, 0.8], [0.17, 1.12, 0.78], [0.2, 1.2, 0.8]], [0.04, 0.03, 0.01], T(0.8))),   // horns
  ...both(ball([0.17, 1.0, 0.76], [0.08, 0.03, 0.05], T(0.9), { lean: -0.3 })),                         // ears
  ...both(ball([0.11, 0.95, 0.95], [0.02, 0.02, 0.02], DARK)),
  tube([[-0.25, 0.62, 0.62], [0, 0.52, 0.72], [0.25, 0.62, 0.62]], [0.03, 0.03, 0.03], RED),           // the garland at his neck
  ...Array.from({ length: 7 }, (_, i) => ball([(i - 3) * 0.07, 0.55 - Math.cos((i - 3) / 3) * 0.02, 0.7], [0.03, 0.03, 0.03], [0.98, 0.55, 0.08])),
] };

// ---- the standing forms of the later temples (source/mandir2.js), about 1.55 m to the top of the crown. Real murtis are seen dressed:
// silk, a garland, a crown, and in the hands only what that deity is really shown with. T() is the colour of the stone or metal
const SILK = [0.93, 0.68, 0.16], CRIM = [0.7, 0.07, 0.1], MARI = [0.98, 0.52, 0.06], LEAF = [0.14, 0.42, 0.16], PEARL = [0.95, 0.93, 0.86], WOODY = [0.42, 0.26, 0.13];
const eyes = (y, z, s = 1) => [...both(ball([0.036 * s, y, z], [0.021 * s, 0.011 * s, 0.008], PEARL)), ...both(ball([0.036 * s, y, z + 0.005], [0.009 * s, 0.01 * s, 0.007], DARK))];
const face = (y, z) => [...eyes(y, z + 0.092), ball([0, y - 0.03, z + 0.108], [0.012, 0.022, 0.012], T(0.97)), ball([0, y - 0.066, z + 0.096], [0.024, 0.008, 0.008], T(0.75, 0.5, 0.5))];
const garland = (w, y0, y1, c, n = 13, z = 0.17) => Array.from({ length: n }, (_, i) => { const a = i / (n - 1) * Math.PI; return ball([-Math.cos(a) * w, y0 - Math.sin(a) * (y0 - y1), z * (0.55 + 0.45 * Math.sin(a))], [0.034, 0.034, 0.03], i % 2 ? c : [c[0], Math.min(1, c[1] * 1.45), c[2]]); });
const crownOf = k => k === 'tall' ? [tube([[0, 1.2, 0], [0, 1.28, 0], [0, 1.42, -0.005], [0, 1.54, -0.005], [0, 1.6, -0.005]], [0.108, 0.104, 0.085, 0.05, 0.008], GOLD, { n: 12 }), tube([[0, 1.215, 0], [0, 1.24, 0]], [0.12, 0.12], [1, 0.82, 0.38], { n: 12 }), ball([0, 1.29, 0.1], [0.022, 0.03, 0.012], CRIM)]
  : k === 'low' ? [tube([[0, 1.2, 0], [0, 1.28, 0], [0, 1.36, -0.005]], [0.108, 0.1, 0.01], GOLD, { n: 12 }), tube([[0, 1.215, 0], [0, 1.24, 0]], [0.12, 0.12], [1, 0.82, 0.38], { n: 12 }), ball([0, 1.28, 0.095], [0.02, 0.028, 0.012], CRIM)] : [];
// the body: cloth (legs), top (bare or a blouse), then the arms as [shoulder side, elbow, hand]
function murti(o) {
  const arm = ([e, el, hd], i) => [limb([e * 0.19, 0.97, 0], el, 0.052, 0.042, T()), limb(el, hd, 0.042, 0.033, T(), { k: 0.03 }), egg(hd, [0.034, 0.045, 0.03], T(), { k: 0.025 })];
  return { cell: o.cell || 0.031, skin: [
    ...(o.sari ? [limb([0, 0.2, 0], [0, 0.66, 0], 0.2, 0.145, o.cloth, { k: 0.05 }), egg([0, 0.66, 0], [0.165, 0.1, 0.13], o.cloth, { k: 0.06 })]
      : [...both(limb([0.095, 0.1, 0], [0.085, 0.62, 0], 0.095, 0.11, o.cloth, { k: 0.05 })), egg([0, 0.66, 0], [0.16, 0.09, 0.125], o.cloth, { k: 0.06 }), limb([0, 0.12, 0.09], [0, 0.6, 0.1], 0.045, 0.03, o.cloth, { k: 0.04 })]),
    ...both(egg([0.085, 0.035, 0.05], [0.05, 0.032, 0.1], T(), { k: 0.02 })),
    egg([0, 0.82, 0], [0.135, 0.18, 0.1], o.top || T(), { k: 0.06 }), egg([0, 0.95, 0], [0.2, 0.075, 0.095], o.top || T(), { k: 0.06 }), ...(o.sari ? both(egg([0.065, 0.91, 0.07], [0.06, 0.06, 0.05], o.top || T(), { k: 0.04 })) : []),
    limb([0, 1.0, 0], [0, 1.07, 0.005], 0.05, 0.048, T(), { k: 0.03 }), egg([0, 1.15, 0.01], [0.088, 0.118, 0.096], T(), { k: 0.03 }), ...both(egg([0.09, 1.14, 0], [0.016, 0.04, 0.022], T(), { k: 0.015 })),
    ...o.arms.flatMap(arm), ...(o.skin || []),
  ], extra: [
    ...(o.noface ? [] : face(1.155, 0.01)), ...crownOf(o.crown),
    tube([[0.15, 0.68, 0.02], [0.1, 0.665, 0.12], [0, 0.66, 0.15], [-0.1, 0.665, 0.12], [-0.15, 0.68, 0.02]], [0.018, 0.02, 0.024, 0.02, 0.018], o.belt || GOLD),
    ...(o.plain ? [] : [tube([[0.12, 1.0, 0.04], [0.06, 0.945, 0.1], [0, 0.925, 0.115], [-0.06, 0.945, 0.1], [-0.12, 1.0, 0.04]], [0.014, 0.017, 0.022, 0.017, 0.014], GOLD), ...both(ball([0.098, 1.09, 0.02], [0.016, 0.026, 0.016], GOLD))]),
    ...o.arms.filter(() => !o.plain).map(([e, el, hd]) => ball([hd[0] + (el[0] - hd[0]) * 0.24, hd[1] + (el[1] - hd[1]) * 0.24, hd[2] + (el[2] - hd[2]) * 0.24], [0.043, 0.02, 0.043], GOLD)),
    ...(o.sari ? [tube([[0.17, 0.99, 0.0], [0.08, 0.93, 0.115], [-0.07, 0.8, 0.12], [-0.15, 0.7, 0.06]], [0.03, 0.045, 0.045, 0.03], o.drape || o.cloth)] : []),
    ...(o.sari ? [...[-0.045, 0, 0.045].map(x => tube([[x * 0.6, 0.64, 0.14], [x, 0.4, 0.185], [x * 1.3, 0.14, 0.175]], [0.014, 0.022, 0.028], o.drape && o.drape !== o.cloth ? o.drape : SILK)), tube(Array.from({ length: 17 }, (_, i) => [Math.sin(i / 16 * 6.283) * 0.195, 0.12, Math.cos(i / 16 * 6.283) * 0.195]), Array(17).fill(0.02), SILK)] : []),
    ...(o.hair ? [tube([[0, 1.2, -0.06], [0, 1.05, -0.1], [0, 0.82, -0.12]], [0.08, 0.09, 0.05], DARK)] : []),
    ...(o.gar ? garland(o.gar[0], 1.0, o.gar[1], o.gar[2] || MARI, o.gar[3]) : []), ...(o.extra || []),
  ] };
}
const UPR = [1, [0.31, 0.93, -0.03], [0.32, 1.14, 0.03]], UPL = [-1, [-0.31, 0.93, -0.03], [-0.32, 1.14, 0.03]], BOON = [1, [0.27, 0.76, 0.02], [0.25, 0.7, 0.19]], HIP = [-1, [-0.31, 0.78, 0], [-0.18, 0.66, 0.1]], HANG = [-1, [-0.27, 0.75, 0.01], [-0.27, 0.53, 0.05]];
const CONCH = [ball([-0.32, 1.22, 0.04], [0.035, 0.05, 0.035], PEARL), tube([[-0.32, 1.18, 0.04], [-0.32, 1.135, 0.05]], [0.022, 0.006], PEARL)];
const WHEEL = [tube([[0.32, 1.235, 0.028], [0.32, 1.235, 0.052]], [0.066, 0.066], GOLD, { n: 14 }), ...Array.from({ length: 8 }, (_, i) => ball([0.32 + Math.cos(i * 0.785) * 0.075, 1.235 + Math.sin(i * 0.785) * 0.075, 0.04], [0.016, 0.016, 0.012], [1, 0.85, 0.4]))];
// Vishnu: the wheel and the conch in the upper hands, the lower right open toward his feet, the lower left at his hip
const VISH = { cloth: SILK, crown: 'tall', arms: [UPR, UPL, BOON, HIP], gar: [0.16, 0.44, MARI, 17] };
D.vishnu = murti({ ...VISH, extra: [...CONCH, ...WHEEL, tube([[-0.022, 1.215, 0.094], [-0.012, 1.185, 0.106], [0.012, 1.185, 0.106], [0.022, 1.215, 0.094]], [0.005, 0.006, 0.006, 0.005], PEARL), tube([[0, 1.215, 0.1], [0, 1.188, 0.107]], [0.005, 0.005], CRIM)] });
// Venkateswara: the broad white namam nearly covers the eyes
D.venkata = murti({ ...VISH, extra: [...CONCH, ...WHEEL, ...both(tube([[0.05, 1.235, 0.085], [0.04, 1.17, 0.104], [0.012, 1.135, 0.114]], [0.02, 0.021, 0.015], PEARL)), tube([[0, 1.24, 0.093], [0, 1.16, 0.113]], [0.009, 0.009], CRIM)] });
// the Devi with a lotus in her raised right hand and a parrot on it (Meenakshi), the left arm hanging
const DEVI = { sari: 1, cloth: [0.86, 0.16, 0.2], drape: SILK, top: [0.16, 0.42, 0.2], crown: 'tall', hair: 1, gar: [0.16, 0.52, [0.95, 0.9, 0.82], 15] };
D.meena = murti({ ...DEVI, arms: [[1, [0.27, 0.76, 0.03], [0.23, 0.9, 0.18]], HANG], extra: [tube([[0.23, 0.86, 0.19], [0.235, 0.97, 0.2]], [0.008, 0.008], LEAF), ball([0.235, 1.0, 0.2], [0.035, 0.035, 0.035], [0.95, 0.55, 0.65]),
  ball([0.25, 1.055, 0.2], [0.026, 0.042, 0.028], [0.2, 0.72, 0.2]), ball([0.245, 1.1, 0.212], [0.018, 0.018, 0.02], [0.2, 0.72, 0.2]), ball([0.24, 1.098, 0.236], [0.008, 0.008, 0.012], CRIM), tube([[0.258, 1.03, 0.19], [0.27, 0.96, 0.17]], [0.012, 0.005], [0.16, 0.6, 0.2])] });
// a goddess with a rosary in her right hand (Kanyakumari), her nose ring bright
D.devi = murti({ ...DEVI, cloth: CRIM, top: CRIM, arms: [[1, [0.27, 0.76, 0.03], [0.23, 0.88, 0.18]], HANG], extra: [...Array.from({ length: 12 }, (_, i) => ball([0.23 + Math.sin(i / 12 * 6.283) * 0.03, 0.83 - 0.07 + Math.cos(i / 12 * 6.283) * 0.07, 0.205], [0.009, 0.009, 0.009], WOODY)), ball([0.016, 1.122, 0.124], [0.007, 0.007, 0.007], [1, 1, 1])] });
// Radha, beside Krishna
D.radha = murti({ ...DEVI, cloth: [0.85, 0.3, 0.5], drape: SILK, top: [0.2, 0.3, 0.6], crown: 'low', gar: [0.15, 0.6, PEARL, 13], arms: [[1, [0.27, 0.76, 0.03], [0.2, 0.92, 0.17]], HANG], extra: [ball([0, 1.2, 0.103], [0.008, 0.008, 0.005], CRIM)] });
// Krishna playing the flute, a peacock feather in his crown
const FEATHER = [tube([[0.03, 1.3, 0.05], [0.06, 1.42, 0.03]], [0.006, 0.006], LEAF), ball([0.072, 1.46, 0.03], [0.035, 0.052, 0.01], [0.12, 0.5, 0.35]), ball([0.072, 1.465, 0.037], [0.018, 0.024, 0.008], [0.1, 0.2, 0.65])];
D.krishna = murti({ cloth: SILK, crown: 'low', gar: [0.15, 0.4, [0.95, 0.9, 0.82], 17], arms: [[1, [0.29, 0.83, 0.06], [0.17, 1.07, 0.16]], [-1, [-0.24, 0.8, 0.12], [0.06, 1.06, 0.18]]], extra: [tube([[-0.06, 1.11, 0.15], [0.36, 1.07, 0.16]], [0.011, 0.011], [0.8, 0.6, 0.25]), ...FEATHER] });
// Krishna as the charioteer: a whip in the right hand, a conch in the left
D.sarathi = murti({ cloth: SILK, crown: 'low', gar: [0.15, 0.44, [0.95, 0.9, 0.82], 17], arms: [[1, [0.28, 0.78, 0.03], [0.25, 0.86, 0.19]], [-1, [-0.28, 0.78, 0.03], [-0.22, 0.86, 0.18]]], extra: [tube([[0.25, 0.8, 0.2], [0.25, 1.2, 0.2], [0.3, 1.22, 0.2], [0.34, 1.05, 0.2]], [0.01, 0.008, 0.005, 0.003], WOODY), ball([-0.22, 0.94, 0.2], [0.032, 0.048, 0.032], PEARL), ...FEATHER] });
// Shrinathji: the left arm lifted as it held up Govardhan, the right fist at the waist, a diamond under the lips
D.shrinath = murti({ cloth: CRIM, crown: 'low', gar: [0.16, 0.36, [0.95, 0.75, 0.8], 19], arms: [[1, [0.3, 0.78, 0], [0.17, 0.7, 0.12]], [-1, [-0.28, 1.14, 0], [-0.24, 1.38, 0.02]]], extra: [ball([0, 1.062, 0.1], [0.014, 0.014, 0.01], [1, 1, 1]), ...FEATHER] });
// Murugan with the vel, the shining spear his mother gave him
const VEL = x => [tube([[x, 0.02, 0.2], [x, 1.42, 0.2]], [0.012, 0.012], GOLD), ball([x, 1.52, 0.2], [0.05, 0.12, 0.012], [1, 0.86, 0.42], { tip: 0 })];
D.murugan = murti({ cloth: [0.8, 0.14, 0.16], crown: 'tall', gar: [0.16, 0.46, MARI, 17], arms: [[1, [0.29, 0.8, 0.04], [0.28, 0.92, 0.19]], HIP], extra: VEL(0.28) });
// Palani: Dandayudhapani, who gave up everything: a loincloth, a plain head and a staff
D.palani = murti({ cloth: PEARL, plain: 1, belt: SILK, arms: [[1, [0.28, 0.79, 0.04], [0.26, 0.9, 0.18]], HIP], extra: [tube([[0.26, 0.02, 0.19], [0.26, 1.4, 0.19]], [0.014, 0.014], WOODY), ball([0.26, 1.41, 0.19], [0.022, 0.022, 0.022], WOODY), ...[1.19, 1.205, 1.22].map(y => tube([[-0.05, y, 0.085], [0, y, 0.1], [0.05, y, 0.085]], [0.004, 0.005, 0.004], PEARL)), ...garland(0.14, 1.0, 0.62, MARI, 13)] });
// Chamundeshwari and Durga: eight arms, the trident in front
const fan = [[0.3, 1.02, 0.36, 1.26], [0.34, 0.92, 0.47, 1.08], [0.33, 0.83, 0.48, 0.88]].flatMap(([a, b, c, d]) => [[1, [a, b, -0.03], [c, d, 0.02]], [-1, [-a, b, -0.03], [-c, d, 0.02]]]);
D.durga = murti({ ...DEVI, cell: 0.034, cloth: CRIM, top: CRIM, gar: [0.16, 0.5, MARI, 15], arms: [...fan, BOON, [-1, [-0.27, 0.76, 0.02], [-0.25, 0.7, 0.19]]], extra: [tube([[0.25, 0.2, 0.2], [0.25, 1.36, 0.22]], [0.011, 0.011], GOLD), ...[-1, 0, 1].map(e => tube([[0.25 + e * 0.02, 1.34, 0.22], [0.25 + e * 0.055, 1.42, 0.22], [0.25 + e * 0.04, 1.5 + (e ? 0 : 0.04), 0.22]], [0.011, 0.01, 0.003], GOLD)),
  tube([[0.36, 1.32, 0.028], [0.36, 1.32, 0.048]], [0.05, 0.05], GOLD, { n: 12 }), ball([-0.36, 1.32, 0.03], [0.028, 0.042, 0.028], PEARL), tube([[0.47, 1.1, 0.03], [0.5, 1.34, 0.03]], [0.014, 0.004], [0.82, 0.84, 0.88]), tube([[-0.47, 0.98, 0.04], [-0.53, 1.12, 0.03], [-0.47, 1.28, 0.03]], [0.009, 0.011, 0.009], WOODY), ball([-0.48, 0.95, 0.03], [0.035, 0.035, 0.035], [0.95, 0.55, 0.65]), ball([0, 1.195, 0.105], [0.008, 0.013, 0.005], CRIM)] });
// Bhavatarini, the Kali of Dakshineswar: four arms, the lower right blessing, a garland of red hibiscus
D.kali = murti({ ...DEVI, cloth: [0.72, 0.1, 0.12], drape: [0.72, 0.1, 0.12], top: [0.72, 0.1, 0.12], gar: [0.17, 0.42, [0.86, 0.05, 0.08], 17], arms: [UPR, UPL, [1, [0.27, 0.78, 0.02], [0.25, 0.9, 0.18]], [-1, [-0.27, 0.76, 0.02], [-0.25, 0.7, 0.19]]], extra: [ball([0, 1.07, 0.108], [0.013, 0.02, 0.006], [0.85, 0.12, 0.1]), ball([0, 1.2, 0.103], [0.01, 0.014, 0.005], [0.95, 0.75, 0.2]), tube([[-0.32, 1.17, 0.04], [-0.34, 1.34, 0.05], [-0.27, 1.45, 0.05]], [0.014, 0.022, 0.004], [0.86, 0.87, 0.9])] });
// Hanuman: the mace in his left hand, the right raised in blessing, his tail curling up behind
const MACE = [tube([[-0.28, 0.5, 0.18], [-0.28, 0.98, 0.18]], [0.016, 0.016], GOLD), ball([-0.28, 1.06, 0.18], [0.085, 0.09, 0.085], GOLD), ball([-0.28, 1.16, 0.18], [0.02, 0.03, 0.02], GOLD)];
D.hanuman = murti({ cloth: CRIM, crown: 'low', noface: 1, gar: [0.17, 0.46, MARI, 17], arms: [[1, [0.29, 0.79, 0.03], [0.25, 0.97, 0.17]], [-1, [-0.3, 0.76, 0.03], [-0.28, 0.78, 0.17]]], skin: [egg([0, 1.105, 0.085], [0.062, 0.05, 0.05], T(1.04), { k: 0.035 }), egg([0, 0.83, 0], [0.16, 0.18, 0.115], T(), { k: 0.05 })],
  extra: [...eyes(1.16, 0.096), ball([0, 1.125, 0.135], [0.014, 0.01, 0.01], T(0.7)), tube([[-0.04, 1.088, 0.126], [0, 1.08, 0.138], [0.04, 1.088, 0.126]], [0.005, 0.006, 0.005], T(0.55)), ...MACE, tube(Array.from({ length: 22 }, (_, i) => { const u = i / 21, a = -1.9 + u * 4.1, r = 0.34 - u * 0.06; return [0.12 + Math.cos(a) * r, 0.94 + Math.sin(a) * r * 1.1, -0.14 - 0.05 * Math.sin(u * 3.1)]; }), Array.from({ length: 22 }, (_, i) => 0.034 - i * 0.0007), T(0.96))] });
// ---- seated forms ----
const seat = (o = {}) => ({ cell: 0.028, skin: [egg([0, 0.1, 0.12], [0.4, 0.1, 0.24], T(), { k: 0.05 }), ...both(egg([0.24, 0.12, 0.2], [0.14, 0.08, 0.12], T(), { k: 0.05 })), limb([0, 0.2, 0.02], [0, 0.56, 0], 0.18, 0.165, T(), { flat: 0.85, k: 0.06 }), egg([0, 0.62, 0], [0.25, 0.09, 0.115], T(), { k: 0.06 }),
  limb([0, 0.66, 0], [0, 0.73, 0.01], 0.06, 0.055, T()), egg([0, 0.83, 0.025], [0.1, 0.128, 0.108], T(), { k: 0.03 }), ...both(egg([0.105, 0.79, 0], [0.02, 0.075, 0.028], T(), { k: 0.02 })), ...both(limb([0.225, 0.6, 0], [0.27, 0.36, 0.05], 0.055, 0.048, T()), limb([0.27, 0.36, 0.05], [0.06, 0.22, 0.24], 0.045, 0.038, T())), egg([0, 0.22, 0.25], [0.1, 0.028, 0.06], T(), { k: 0.02 })],
  extra: [...both(ball([0.04, 0.845, 0.118], [0.024, 0.011, 0.008], PEARL)), ...both(ball([0.04, 0.845, 0.124], [0.01, 0.01, 0.006], DARK)), ball([0, 0.81, 0.135], [0.013, 0.025, 0.012], T(0.97)), ball([0, 0.765, 0.122], [0.027, 0.008, 0.008], T(0.75, 0.55, 0.5)), ...(o.extra || [])] });
// a Jain Tirthankara: bare stone, both hands in the lap, the shrivatsa on the chest, the hair in small curls
D.jina = seat({ extra: [...[0, 1, 2, 3].map(i => ball([[0, 0.03, 0, -0.03][i], [0.565, 0.53, 0.495, 0.53][i], 0.135], [0.015, 0.015, 0.008], T(0.82))), ...Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.283; return ball([Math.sin(a) * 0.088, 0.9 + Math.cos(a) * 0.028, 0.02 + Math.cos(a) * 0.08], [0.021, 0.021, 0.021], T(0.86)); }), ball([0, 0.955, 0.01], [0.05, 0.04, 0.05], T(0.86))] });
// Badrinarayan: Vishnu in meditation, crowned and garlanded
D.badri = seat({ extra: [tube([[0, 0.88, 0.01], [0, 0.98, 0], [0, 1.1, 0], [0, 1.19, 0]], [0.12, 0.115, 0.07, 0.008], GOLD, { n: 12 }), tube([[0, 0.89, 0.01], [0, 0.915, 0.01]], [0.132, 0.132], [1, 0.82, 0.38], { n: 12 }), ...garland(0.2, 0.66, 0.2, [0.3, 0.6, 0.25], 17, 0.24), ...garland(0.14, 0.66, 0.36, MARI, 13, 0.21), tube([[0, 0.93, 0.125], [0, 0.885, 0.135]], [0.006, 0.006], SILK)] });
// Sai Baba of Shirdi, as the marble statue sits: the right leg over the left knee, the left hand resting on it, a cloth tied round the head
const ROBE = [0.95, 0.9, 0.78];
D.sai = { cell: 0.032, skin: [box([0, 0.2, -0.08], [0.36, 0.2, 0.24], 0.03, [0.82, 0.8, 0.76]), egg([0, 0.5, -0.04], [0.21, 0.13, 0.17], ROBE, { k: 0.06 }), limb([0, 0.55, -0.05], [0, 0.88, -0.04], 0.17, 0.15, ROBE, { k: 0.06 }), egg([0, 0.95, -0.04], [0.2, 0.08, 0.11], ROBE, { k: 0.05 }),
  limb([-0.1, 0.48, 0.02], [-0.11, 0.46, 0.34], 0.1, 0.085, ROBE, { k: 0.04 }), limb([-0.11, 0.46, 0.34], [-0.11, 0.09, 0.34], 0.085, 0.07, ROBE, { k: 0.04 }), egg([-0.11, 0.04, 0.39], [0.045, 0.035, 0.09], T(), { k: 0.02 }),   // the left leg, its foot on the floor
  limb([0.1, 0.5, 0.02], [0.18, 0.6, 0.32], 0.1, 0.08, ROBE, { k: 0.04 }), limb([0.18, 0.6, 0.32], [-0.12, 0.58, 0.36], 0.075, 0.055, ROBE, { k: 0.04 }), egg([-0.21, 0.565, 0.37], [0.075, 0.035, 0.04], T(), { k: 0.02 }),   // the right leg across the knee
  limb([0.19, 0.93, -0.03], [0.27, 0.72, 0.05], 0.06, 0.05, ROBE), limb([0.27, 0.72, 0.05], [0.2, 0.68, 0.26], 0.048, 0.035, ROBE), egg([0.19, 0.69, 0.3], [0.035, 0.03, 0.05], T(), { k: 0.02 }),
  limb([-0.19, 0.93, -0.03], [-0.27, 0.72, 0.06], 0.06, 0.05, ROBE), limb([-0.27, 0.72, 0.06], [-0.2, 0.64, 0.28], 0.048, 0.035, ROBE), egg([-0.18, 0.62, 0.33], [0.035, 0.03, 0.05], T(), { k: 0.02 }),
  limb([0, 1.0, -0.03], [0, 1.07, -0.02], 0.052, 0.05, T()), egg([0, 1.16, -0.01], [0.088, 0.118, 0.1], T(), { k: 0.03 }), egg([0, 1.085, 0.045], [0.06, 0.055, 0.045], [0.9, 0.88, 0.84], { k: 0.03 }),   // the white beard
  egg([0, 1.2, -0.02], [0.102, 0.1, 0.108], ROBE, { k: 0.015 }), limb([-0.09, 1.16, -0.05], [-0.16, 0.94, 0.02], 0.045, 0.04, ROBE, { k: 0.03 })], extra: [...eyes(1.15, 0.088)] };
// Padmanabha: Vishnu asleep on the coils of Ananta, his head to your left, the right hand hanging over a lingam, a lotus rising from the navel. 1.8 long
D.ananta = { cell: 0.03, skin: [...[0, 1, 2].map(i => limb([-0.78 + i * 0.03, 0.07 + i * 0.1, 0.0], [0.78 - i * 0.03, 0.07 + i * 0.1, 0.0], 0.075, 0.075, [0.2, 0.3, 0.16], { k: 0.015 })),
  egg([-0.52, 0.5, 0.03], [0.095, 0.1, 0.09], T(), { k: 0.03 }), limb([-0.44, 0.46, 0.02], [-0.39, 0.45, 0.02], 0.045, 0.05, T()), limb([-0.34, 0.45, 0.02], [0.0, 0.42, 0.02], 0.115, 0.095, T(), { k: 0.05 }), egg([-0.3, 0.45, 0.02], [0.08, 0.14, 0.11], T(), { k: 0.05 }),
  limb([0.02, 0.42, 0.02], [0.38, 0.42, 0.04], 0.1, 0.075, SILK, { k: 0.05 }), limb([0.38, 0.42, 0.04], [0.72, 0.39, 0.03], 0.072, 0.045, SILK, { k: 0.04 }), egg([0.78, 0.43, 0.03], [0.035, 0.085, 0.045], T(), { k: 0.02 }),
  limb([-0.3, 0.42, 0.11], [-0.28, 0.26, 0.2], 0.04, 0.035, T()), limb([-0.28, 0.26, 0.2], [-0.26, 0.12, 0.22], 0.033, 0.026, T()), limb([-0.3, 0.55, 0.02], [-0.08, 0.54, 0.08], 0.038, 0.034, T()), egg([-0.04, 0.53, 0.09], [0.04, 0.025, 0.03], T(), { k: 0.02 })],
  extra: [tube([[-0.58, 0.53, 0.02], [-0.68, 0.57, 0.01], [-0.8, 0.62, 0]], [0.1, 0.075, 0.01], GOLD, { n: 12 }), ...both(ball([0.028, 0.515, 0.116], [0.016, 0.006, 0.006], DARK)).map(b => ({ ...b, p: [b.p[0] - 0.52, b.p[1], b.p[2]] })),
    ...[-2, -1, 0, 1, 2].flatMap(i => { const x = -0.62 + i * 0.13, y = 0.86 - Math.abs(i) * 0.05; return [tube([[-0.74 + i * 0.02, 0.3, -0.08], [x * 0.6 - 0.28 + i * 0.02, 0.6, -0.12], [x, y, -0.03], [x, y - 0.02, 0.06]], [0.05, 0.045, 0.06, 0.02], [0.24, 0.36, 0.18]), ball([x, y, 0.0], [0.062, 0.075, 0.03], [0.86, 0.66, 0.26])]; }),
    ball([-0.26, 0.05, 0.23], [0.035, 0.07, 0.035], DARK), tube([[-0.02, 0.5, 0.04], [0.02, 0.64, 0.02], [0.0, 0.74, 0.02]], [0.01, 0.009, 0.009], LEAF), ...Array.from({ length: 8 }, (_, i) => ball([Math.cos(i * 0.785) * 0.045, 0.77, 0.02 + Math.sin(i * 0.785) * 0.045], [0.026, 0.028, 0.026], [0.95, 0.6, 0.68])),
    ...Array.from({ length: 15 }, (_, i) => ball([-0.36 + i * 0.07, 0.5 - Math.sin(i / 14 * Math.PI) * 0.05, 0.13], [0.024, 0.024, 0.02], i % 2 ? MARI : [0.98, 0.8, 0.12]))] };

D.ananta.map = v => [-v[0], v[1], v[2]]; D.ananta.flip = true;   // at Thiruvananthapuram he lies with his head to your left
// Hanuman of Prayagraj, lying on his back, his head to your left
D.lethan = { ...D.hanuman, extra: D.hanuman.extra.slice(0, -1), map: v => [v[1], v[2], v[0]] };
// Karni Mata of Deshnoke: a silver crown, garlands and a trident
D.karni = murti({ ...DEVI, cloth: CRIM, top: CRIM, arms: [BOON, HANG], extra: [tube([[0.25, 0.2, 0.2], [0.25, 1.3, 0.21]], [0.011, 0.011], [0.8, 0.81, 0.84]), ...[-1, 0, 1].map(e => tube([[0.25 + e * 0.02, 1.28, 0.21], [0.25 + e * 0.055, 1.36, 0.21], [0.25 + e * 0.04, 1.44 + (e ? 0 : 0.04), 0.21]], [0.011, 0.01, 0.003], [0.8, 0.81, 0.84]))] });

// ---- pack them as tools/models.js packs the animals ----
const packer = require('./pack.js'), out = {}; let tris = 0;
for (const name of Object.keys(D)) {
  const mv = D[name].map, od = D[name].flip ? [0, 2, 1] : [0, 1, 2], tri = mv ? body(D[name]).map(t => ({ ...t, p: od.map(i => mv(t.p[i])), n: od.map(i => mv(t.n[i])), c: od.map(i => t.c[i]) })) : body(D[name]), inPal = step => {
    const pal = [], at = new Map(), num = c => { const e = [0, 1, 2].map(i => Math.min(255, Math.round(c[i] * 255 / step) * step)).concat((c[3] || 0) >= 0.5 ? 1 : 0, 0), k = e.join(); if (!at.has(k)) { at.set(k, pal.length); pal.push(e); } return at.get(k); };
    return [tri.map(t => ({ p: t.p, n: t.n, m: t.c.map(num) })), pal];
  };
  let q = inPal(8); if (q[1].length > 255) q = inPal(16);
  const { tri: n, ...d } = packer.pack(name, ...q); out[name] = d; tris += n;
}
fs.writeFileSync(path.join(__dirname, '..', 'source', 'deity-data.js'), '// made by tools/deities.js: do not edit by hand. The forms in the temple sanctums (mandir.js)\nObject.assign(MODEL_DATA, {\n' +
  Object.entries(out).map(([k, v]) => '  ' + k + ': ' + JSON.stringify(v)).join(',\n') + '\n});\n');
console.log(Object.keys(out).length + ' forms, ' + tris + ' triangles');
