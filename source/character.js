// ---- the player's own body: a sculpted person (tools/hero.js) on a skeleton. Each frame a pose says where the hips,
// hands and feet are; arms and legs of fixed length reach for them, and the skin and clothes bend smoothly at the joints.
// Frame: x right, y up, z forward, origin at g.py, 1.2 m above the feet when standing.
// materials, in the order of M in tools/hero.js; of/k: another material's colour times k, so outfits colour those too
const CHAR_MATS = [
  { name: 'pod', col: [0.10, 0.115, 0.14], spec: 0.14 },
  { name: 'podAccent', col: [0.95, 0.36, 0.06], spec: 0.1 },
  { name: 'suit', col: [0.07, 0.15, 0.32], spec: 0.05 },
  { name: 'helmet', col: [0.92, 0.92, 0.90], spec: 0.6 },
  { name: 'visor', col: [0.03, 0.04, 0.06], spec: 1.3 },
  { name: 'dark', col: [0.05, 0.05, 0.06], spec: 0.08 },
  { name: 'toggle', col: [0.85, 0.08, 0.06], spec: 0.2 },
  { name: 'skin', col: [0.60, 0.385, 0.265], spec: 0.07, skin: 1 },
  { name: 'pants', col: [0.22, 0.2, 0.16], spec: 0.03 },
  { name: 'hair', col: [0.035, 0.027, 0.023], spec: 0.05 },
  { name: 'yoke', col: [0, 0, 0], spec: 0.05, of: 2, k: 0.5 },
  { name: 'boot', col: [0.23, 0.135, 0.07], spec: 0.1 },
  { name: 'sole', col: [0.06, 0.055, 0.05], spec: 0.04 },
  { name: 'lip', col: [0.50, 0.275, 0.20], spec: 0.08, skin: 1 },
  { name: 'white', col: [0.80, 0.78, 0.75], spec: 0.6 },
  { name: 'hand', col: [0, 0, 0], spec: 0.07, skin: 1, of: 7, k: 1 },   // bare on foot, gloved when the helmet is on
  { name: 'sack', col: [0.13, 0.19, 0.20], spec: 0.05 },
  { name: 'trim', col: [0.58, 0.60, 0.62], spec: 0.35 },
  { name: 'patch', col: [0, 0, 0], spec: 0.03, of: 8, k: 0.62 },
];
const CHAR_GROUPS = 6;                                  // layers: 0 always · 1 helmet · 2 bare head · 3 harness · 4 rucksack · 5 the pod's front
const charShow = new Uint8Array(CHAR_GROUPS).fill(1);

// ---- the skeleton, as sculpted: arms out to the sides. Every joint turns its child bone against its parent
// bones: 0 hips · 1 chest · 2 head · 3,4 upper arms · 5,6 forearms · 7,8 hands · 9,10 thighs · 11,12 shins · 13,14 feet (left, right)
const HB = new Float64Array(15 * 4);                    // how each bone is turned (x, y, z, w)
const HJ_P = [0, 1, 1, 1, 3, 4, 5, 6, 0, 0, 9, 10, 11, 12], HJ_C = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
const HJ_AT = [[0, 1.06, -0.01], [0, 1.48, -0.015], [-0.185, 1.41, -0.012], [0.185, 1.41, -0.012], [-0.475, 1.41, -0.008], [0.475, 1.41, -0.008], [-0.73, 1.41, 0], [0.73, 1.41, 0],
  [-0.095, 0.93, 0], [0.095, 0.93, 0], [-0.097, 0.5, 0.01], [0.097, 0.5, 0.01], [-0.098, 0.085, -0.014], [0.098, 0.085, -0.014]];
const HJ_N = HJ_AT.length, HJ = new Float64Array(HJ_N * 3), HJ_UP = new Float64Array(HJ_N);   // where each joint is now; how far a shoulder is raised
const ARM1 = 0.29, ARM2 = 0.255, LEG1 = 0.43, LEG2 = 0.4157, HIP_Y = 0.93, STEPS = 24;
const HM = new Float32Array((HJ_N * (STEPS + 1) + 2) * 12);   // a ready turn and shift for each joint and share of its bend; the last two are the harness and its risers

const hSmooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// which joint bends a point of the skin, and by what share: joint * 25 + 0..24
function heroWeight(rig, name, x, y, z) {
  const K = STEPS + 1, s = x > 0 ? 1 : 0, ax = Math.abs(x), at = (j, w) => j * K + Math.round(Math.max(0, Math.min(1, w)) * STEPS);
  if (rig === 'pod' || rig === 'riser') return HJ_N * K + (rig === 'pod' ? 0 : 1);
  if (rig === 'hand' || (name === 'hands' && ax > 0.74)) return at(6 + s, 1);
  if (/^(sack|mat)/.test(name)) return at(0, 1);
  if (/^(eyes|hair|helmet|visor)$/.test(name)) return at(1, 1);
  if (y > 1.2 && ax > 0.36) return ax > 0.56 ? at(6 + s, hSmooth(0.585, 0.74, ax)) : at(4 + s, hSmooth(0.41, 0.54, ax));
  if (name === 'head' && y > 1.45) return at(1, hSmooth(1.45, 1.545, y));
  if (y > 1.2) { const u = ax - Math.max(0, 1.375 - y) * 1.1 - (name === 'straps' ? 0.05 : 0); return u > 0.1 ? at(2 + s, hSmooth(0.1, 0.25, u)) : at(1, name === 'jacket' ? hSmooth(1.45, 1.6, y) * 0.5 : 0); }
  if (y > 0.985) return at(0, hSmooth(0.985, 1.2, y));
  if (y > 0.6) return at(8 + s, hSmooth(0.985, 0.8, y) * (y > 0.8 ? hSmooth(0, 0.07 * hSmooth(0.79, 0.86, y) + 0.004, ax) : 1));
  return y > 0.21 ? at(10 + s, hSmooth(0.585, 0.42, y)) : at(12 + s, hSmooth(0.2, 0.09, y));
}

// ---- the points, unpacked once: layer by layer, so a hidden layer is neither moved nor sent to the GPU
let charVCount = 0;
const charGroupV = [], charRanges = [], charRest = [], charRig = [], charIdx = (function () {
  const tri = [];
  for (let g = 0; g < CHAR_GROUPS; g++) {
    const v0 = charVCount, byMat = CHAR_MATS.map(() => []);
    for (const name of Object.keys(HERO_DATA)) {
      const d = HERO_DATA[name]; if (d.g !== g) continue;
      const b = new DataView(mdlBytes(d.v).buffer), n = b.byteLength / 10, I = mdlCorners(d.i);
      for (let i = 0; i < n; i++) {
        const p = [0, 1, 2].map(k => d.lo[k] + b.getUint16(i * 10 + k * 2, true) / 65535 * (d.hi[k] - d.lo[k]));
        charRest.push(p[0], p[1], p[2], b.getInt8(i * 10 + 6) / 127, b.getInt8(i * 10 + 7) / 127, b.getInt8(i * 10 + 8) / 127); charRig.push(heroWeight(d.rig, name, p[0], p[1], p[2]));
      }
      for (let i = 0; i < I.length; i += 3) byMat[b.getUint8(I[i] * 10 + 9)].push(charVCount + I[i], charVCount + I[i + 1], charVCount + I[i + 2]);
      charVCount += n;
    }
    byMat.forEach((l, m) => { if (l.length) { charRanges.push({ m, g, first: tri.length, count: l.length }); for (const v of l) tri.push(v); } });
    charGroupV.push([v0, charVCount]);
  }
  return new Uint32Array(tri);
})();
const charRestA = new Float32Array(charRest), charRigA = new Uint16Array(charRig), charInter = new Float32Array(charVCount * 6);
charRest.length = charRig.length = 0;

// ---- turning things
const _hq = new Float64Array(4), _hv = new Float64Array(3);
// lean forward (pitch), turn right (yaw), tip to the left (roll), in that order, as bone b's turn
function hEuler(b, pitch, yaw, roll) {
  const c1 = Math.cos(pitch / 2), s1 = Math.sin(pitch / 2), c2 = Math.cos(yaw / 2), s2 = Math.sin(yaw / 2), c3 = Math.cos(roll / 2), s3 = Math.sin(roll / 2), o = b * 4;
  const x = c2 * s1, y = s2 * c1, z = -s2 * s1, w = c2 * c1;   // yaw * pitch
  HB[o] = c3 * x - s3 * y; HB[o + 1] = c3 * y + s3 * x; HB[o + 2] = c3 * z + s3 * w; HB[o + 3] = c3 * w - s3 * z;   // roll * that
}
function hTurn(b, x, y, z) {   // a direction of the sculpted body, as bone b carries it -> _hv
  const o = b * 4, a = HB[o], c = HB[o + 1], d = HB[o + 2], w = HB[o + 3], tx = 2 * (c * z - d * y), ty = 2 * (d * x - a * z), tz = 2 * (a * y - c * x);
  _hv[0] = x + w * tx + c * tz - d * ty; _hv[1] = y + w * ty + d * tx - a * tz; _hv[2] = z + w * tz + a * ty - c * tx;
}
// bone b's turn from three directions: the sculpted X, Y and Z axes are carried to these (columns)
function hBasis(b, ax, ay, az, bx, by, bz, cx, cy, cz) {
  const t = ax + by + cz, o = b * 4; let x, y, z, w;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; w = s / 4; x = (bz - cy) / s; y = (cx - az) / s; z = (ay - bx) / s; }
  else if (ax > by && ax > cz) { const s = Math.sqrt(1 + ax - by - cz) * 2; w = (bz - cy) / s; x = s / 4; y = (bx + ay) / s; z = (cx + az) / s; }
  else if (by > cz) { const s = Math.sqrt(1 + by - ax - cz) * 2; w = (cx - az) / s; x = (bx + ay) / s; y = s / 4; z = (cy + bz) / s; }
  else { const s = Math.sqrt(1 + cz - ax - by) * 2; w = (ay - bx) / s; x = (cx + az) / s; y = (cy + bz) / s; z = s / 4; }
  HB[o] = x; HB[o + 1] = y; HB[o + 2] = z; HB[o + 3] = w;
}
// joint j rides on bone b, which starts at the joint from (or at the hips, from -1)
function hJoint(j, b, from) {
  const a = HJ_AT[j], p = from < 0 ? null : HJ_AT[from], k = from * 3;
  hTurn(b, a[0] - (p ? p[0] : 0), a[1] - (p ? p[1] : HIP_Y), a[2] - (p ? p[2] : 0));
  for (let i = 0; i < 3; i++) HJ[j * 3 + i] = _hv[i] + (p ? HJ[k + i] : _hip[i]);
}
const _hip = new Float64Array(3);

// an arm or leg from joint j0 reaching for (x, y, z), its middle joint bending toward (px, py, pz). Bones b1, b2; joints j0, j1, j2
function hReach(j0, j1, j2, b1, b2, L1, L2, x, y, z, px, py, pz, leg, s) {
  const J = HJ, a = j0 * 3; let ux = x - J[a], uy = y - J[a + 1], uz = z - J[a + 2]; const D = Math.hypot(ux, uy, uz) || 1e-6; ux /= D; uy /= D; uz /= D;
  const d = Math.max(Math.abs(L1 - L2) + 0.04, Math.min((L1 + L2) * 0.9985, D)); let q = px * ux + py * uy + pz * uz; px -= ux * q; py -= uy * q; pz -= uz * q;
  q = Math.hypot(px, py, pz); if (q < 1e-4) { px = 0; py = -uz; pz = uy; q = Math.hypot(py, pz) || 1; } px /= q; py /= q; pz /= q;
  const m = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - m * m)), nx = uy * pz - uz * py, ny = uz * px - ux * pz, nz = ux * py - uy * px;   // the hinge
  for (let i = 0; i < 3; i++) { const u = i === 0 ? ux : i === 1 ? uy : uz, p = i === 0 ? px : i === 1 ? py : pz; J[j1 * 3 + i] = J[a + i] + u * m + p * h; J[j2 * 3 + i] = J[a + i] + u * d; }
  for (let k = 0; k < 2; k++) {
    const f = (k ? j1 : j0) * 3, t = (k ? j2 : j1) * 3, L = k ? L2 : L1, ax = (J[t] - J[f]) / L, ay = (J[t + 1] - J[f + 1]) / L, az = (J[t + 2] - J[f + 2]) / L;
    const qx = ny * az - nz * ay, qy = nz * ax - nx * az, qz = nx * ay - ny * ax, b = k ? b2 : b1;   // toward the bend, square to the bone
    const cx = ay * qz - az * qy, cy = az * qx - ax * qz, cz = ax * qy - ay * qx;
    if (leg) hBasis(b, -cx, -cy, -cz, -ax, -ay, -az, qx, qy, qz);                          // sculpted pointing down, the knee to the front
    else hBasis(b, ax * s, ay * s, az * s, cx * s, cy * s, cz * s, -qx, -qy, -qz);         // sculpted out to the side, the elbow behind
  }
}
// the hand on side s (0 left, 1 right) holding a bar at (x, y, z): f the way the hand points, b the way its back faces
function hGrip(s, x, y, z, fx, fy, fz, bx, by, bz, px, py, pz) {
  const e = s ? 1 : -1, l = Math.hypot(fx, fy, fz); fx /= l; fy /= l; fz /= l; const q = fx * bx + fy * by + fz * bz; bx -= fx * q; by -= fy * q; bz -= fz * q; const m = Math.hypot(bx, by, bz); bx /= m; by /= m; bz /= m;
  hBasis(7 + s, fx * e, fy * e, fz * e, bx, by, bz, e * (fy * bz - fz * by), e * (fz * bx - fx * bz), e * (fx * by - fy * bx));
  hReach(2 + s, 4 + s, 6 + s, 3 + s, 5 + s, ARM1, ARM2, x - fx * 0.11 + bx * 0.036, y - fy * 0.11 + by * 0.036, z - fz * 0.11 + bz * 0.036, px, py, pz, false, e);
}
// a free arm: how far it swings forward, how much the elbow bends, how far it is held out from the side
function hArm(s, swing, bend, out) {
  const e = s ? 1 : -1, o = (2 + s) * 3, a = swing + bend, c = Math.cos(out), n = Math.sin(out) * e, t = Math.max(0.01, bend);
  const x = HJ[o] + n * ARM1 + n * ARM2 * Math.cos(t) * 0.6, y = HJ[o + 1] - Math.cos(swing) * c * ARM1 - Math.cos(a) * c * ARM2, z = HJ[o + 2] + Math.sin(swing) * c * ARM1 + Math.sin(a) * c * ARM2;
  hReach(2 + s, 4 + s, 6 + s, 3 + s, 5 + s, ARM1, ARM2, x, y, z, e * 0.25, -Math.sin(swing) * 0.6, -1, false, e);
  for (let i = 0; i < 4; i++) HB[(7 + s) * 4 + i] = HB[(5 + s) * 4 + i];
}
// a leg with its ankle at (x, y, z); tip: toes up (+) or down, out: toes turned outward; the knee goes toward (kx, ky, kz)
function hLeg(s, x, y, z, tip, out, kx, ky, kz, roll) {
  hReach(8 + s, 10 + s, 12 + s, 9 + s, 11 + s, LEG1, LEG2, x, y, z, kx, ky, kz, true, 1);
  hEuler(13 + s, -tip, (s ? 1 : -1) * out, roll || 0);
}
// hips at (x, y, z), then the trunk: lean, turn and tip of the hips, the chest and the head
function hTrunk(x, y, z, hp, hy, hr, cp, cy, cr, np, ny, nr, up) {
  _hip[0] = x; _hip[1] = y; _hip[2] = z; hEuler(0, hp, hy, hr); hEuler(1, cp, cy, cr); hEuler(2, np, ny, nr);
  hJoint(0, 0, -1); hJoint(8, 0, -1); hJoint(9, 0, -1); hJoint(1, 1, 0);
  for (let s = 0; s < 2; s++) { HJ_UP[2 + s] = up || 0; hJoint(2 + s, 1, 0); hTurn(1, 0, up || 0, 0); for (let i = 0; i < 3; i++) HJ[(2 + s) * 3 + i] += _hv[i]; }
}

// ---- how you walk and run. The planted foot moves back exactly as fast as you go forward, so it never slides (strideLen: physics.js)
function heroLegs(phase, v, air, sf, sr, hipZ) {
  const cyc = strideLen(v), mv = Math.min(1, v / 0.9), D = Math.min(0.6 * cyc, 0.7) * mv, duty = Math.min(0.6 * cyc, 0.7) / cyc, run = hSmooth(2, 6, v), J = HJ;
  for (let s = 0; s < 2; s++) {
    let u = (phase / (2 * Math.PI) + s * 0.5) % 1; if (u < 0) u += 1;
    const side = s ? 0.095 - run * 0.03 : -0.095 + run * 0.03; let z, up = 0, tip = 0;
    if (u < duty) { const q = u / duty; z = D * (0.46 - q); const heel = hSmooth(0.55, 1, q); tip = (0.26 * (1 - run) * (1 - hSmooth(0, 0.22, q)) - 0.75 * heel) * mv; up = heel * 0.085 * mv; }
    else { const q = (u - duty) / (1 - duty), e = q * q * (3 - 2 * q); z = D * (-0.54 + e); up = (0.085 * (1 - hSmooth(0, 0.4, q)) + Math.sin(Math.PI * Math.pow(q, 0.8)) * (0.09 + run * 0.3)) * mv; tip = (-0.75 * (1 - hSmooth(0.1, 0.7, q)) + 0.26 * (1 - run) * hSmooth(0.6, 1, q)) * mv; z -= Math.sin(Math.PI * q) * run * 0.1; }
    const st = (1 - mv) * (s ? 0.05 : -0.03);                                          // at rest: one foot a little ahead
    z += st + (hipZ || 0);
    if (air > 0) { const k = Math.min(1, air * 5); z += ((s ? 0.2 : -0.16) - z) * k; up += ((s ? 0.3 : 0.16) - up) * k; tip += ((s ? -0.1 : -0.7) - tip) * k; }
    hLeg(s, side, -1.115 + up + z * sf + side * sr, z, tip + Math.atan(sf) * (air > 0 ? 0 : 1), 0.13 * (1 - run * 0.7), (s ? 1 : -1) * 0.12, 0, 1, Math.atan(sr));
  }
}
function heroStand(phase, v, t, air, sf, sr) {
  const run = hSmooth(2, 6, v), mv = Math.min(1, v / 0.9), idle = 1 - mv, sw = Math.sin(phase + 0.5), breathe = Math.sin(t * 1.7) * 0.012;
  const drop = Math.abs(sf) * 0.12 + Math.abs(sr) * 0.07 + 0.003 + mv * 0.041 + run * 0.035, bob = Math.cos(phase * 2 - 1.1) * (0.016 + run * 0.02) * mv, lean = 0.03 * mv + run * 0.2 + sf * 0.1;
  hTrunk(Math.sin(phase) * -0.014 * mv + idle * 0.012 * Math.sin(t * 0.37), -0.27 - drop + bob - (air > 0 ? 0.02 : 0), 0, lean * 0.5 + 0.02, sw * 0.12 * mv, Math.sin(phase) * 0.03 * mv,
    lean + 0.03 + breathe * 0.5, -sw * (0.15 + run * 0.1) * mv, 0, lean * 0.25 - 0.02, -sw * 0.03 * mv + idle * Math.sin(t * 0.31) * Math.sin(t * 0.13) * 0.4, idle * Math.sin(t * 0.23) * 0.03);
  for (let s = 0; s < 2; s++) {
    const w = (s ? -1 : 1) * -Math.sin(phase + 0.35) * (0.42 + run * 0.35) * mv, k = air > 0 ? Math.min(1, air * 5) : 0;
    hArm(s, w * (1 - k) + 0.02 - run * 0.28 + k * 0.5, 0.2 + mv * 0.16 + run * 1.5 * (1 - k * 0.6) + Math.max(0, w) * 0.35 + breathe, 0.12 + run * 0.05 + k * 0.6);
  }
  heroLegs(phase, v, air, sf, sr);
}

// ---- riding: 1 bike · 2 skis · 3 helicopter · 10 speedboat · 4 raft (8 with one paddle) · 5 train · 6 skates · 7 yak or camel · 9 jetpack
function heroRide(veh, t, phase, v, turn) {
  const R = turn || 0, sway = Math.sin(t * 1.7) * 0.01, two = fn => { fn(0, -1); fn(1, 1); };
  if (veh === 2) {
    hTrunk(0, -0.5, -0.16, 0.5, 0, R * 0.08, 0.62, 0, R * 0.12, 0.1, -R * 0.15, 0); two((s, e) => { hGrip(s, e * 0.425, -0.31, 0.29, 0.02 * e, 0.12, 1, e, 0, 0, e, -0.4, -0.5); hLeg(s, e * 0.13, -1.06, 0.0, 0, 0, e * 0.05, 0, 1); });
  } else if (veh === 3) {
    hTrunk(0, -0.08, 0.22, -0.2, 0, 0, -0.06, 0, 0, 0, -R * 0.2, 0); two((s, e) => { hGrip(s, e * 0.17, 0.08, 0.64, 0, -0.15, 1, e * 0.3, 1, 0.1, e, -0.7, -0.2); hLeg(s, e * 0.13, -0.2, 0.78, 0.3, 0.05, e * 0.15, 1, 0.5); });
  } else if (veh === 10) {   // the speedboat: in the right-hand seat, one hand on the wheel, one on the throttle
    hTrunk(0.42, 0.26, -0.19, -0.05, 0, 0, 0.2 + sway, -0.15, 0, 0.02, -R * 0.2, 0); hGrip(0, 0.15, 0.38, 0.29, -0.5, 0.1, 0.8, -0.2, 0.9, 0, -0.8, -0.7, -0.2); hGrip(1, 0.6, 0.31, 0.3, 0, 0, 1, 0.3, 1, 0, 0.8, -0.7, -0.4);
    two((s, e) => hLeg(s, 0.42 + e * 0.11, -0.035, 0.24, 0, 0.1, e * 0.15, 0.6, 1));
  } else if (veh === 4 || veh === 8) {   // kneeling in the raft, paddling
    const y = veh === 8 ? 0.11 : 0, w = veh === 8 ? Math.sin(phase) : Math.sin(t * 4);
    hTrunk(0, -0.43 + y, -0.04, 0.12, 0, 0, 0.26 + w * 0.06, w * 0.12, 0, 0, -w * 0.1, 0);
    if (veh === 4) two((s, e) => hGrip(s, e * 0.45, 0, 0.35, e * 0.35, 0.1, 0.9, 0, 1, -0.1, e, -0.5, -0.4));
    else { const bz = 0.3 - w * 0.6, k = 0.34; hGrip(0, 0.36, 0.25, 0.3, 0.7, 0.35, 0.6, -0.2, 0.8, 0, -0.6, -0.8, 0.2); hGrip(1, 0.4 + 0.85 * k, 0.25 - 1.2 * k, 0.3 + (bz - 0.3) * k, 0.5, 0.1, 0.85, 0.75, 0.6, 0, 0.6, -0.6, -0.6); }
    two((s, e) => hLeg(s, e * 0.15, -0.82 + y, -0.44, -1.45, 0, e * 0.15, -0.7, 0.8));
  } else if (veh === 5) {   // standing at the controls
    hTrunk(0, -0.3, 0, 0.05, 0, 0, 0.1 + sway, 0, 0, 0, Math.sin(t * 0.4) * 0.3, 0); two((s, e) => { hGrip(s, e * 0.24, 0.0, 0.4, 0, 0, 1, e * 0.3, 1, 0, e, -0.8, -0.4); hLeg(s, e * 0.12, -1.115, s ? 0.06 : -0.04, 0, 0.15, 0, 0, 1); });
  } else if (veh === 6) {   // skates stay under the hips; the body sways and the arms swing over them
    const w = Math.sin(phase), k = Math.min(1, v / 3); hTrunk(w * 0.05 * k, -0.38 - k * 0.05, -0.1 * k, 0.3 * k, 0, -w * 0.06 * k, 0.15 + 0.42 * k, w * 0.22 * k, -w * 0.05 * k, 0.05, -w * 0.1 * k, 0);
    two((s, e) => { hArm(s, -e * w * 0.75 * k + 0.1, 0.45 + 0.3 * k, 0.22 + 0.12 * k); hLeg(s, e * 0.12, -1.08, 0.0, 0, 0, e * 0.05, 0, 1); });
  } else if (veh === 7) {
    hTrunk(0, 0.1, 0, -0.05, 0, Math.sin(phase) * 0.04, 0.06, 0, -Math.sin(phase) * 0.03, 0, Math.sin(t * 0.4) * 0.25, 0); two((s, e) => { hGrip(s, e * 0.1, 0.2, 0.42, -e * 0.25, -0.1, 1, e * 0.6, 0.8, 0, e, -0.8, -0.3); hLeg(s, e * 0.5, -0.5, 0.16, 0.12, 0.3, e * 0.9, 0.5, 0.9); });
  } else if (veh === 9) {
    const k = hSmooth(0.1, 0.8, v); hTrunk(0, -0.28, 0, 0.04, 0, 0, 0.05 + sway, 0, 0, -0.02, 0, 0); two((s, e) => { hGrip(s, e * 0.32, 0.11, 0.32, 0, 0.1, 1, e, 0.15, 0, e * 0.7, -0.8, -0.6); hLeg(s, e * 0.1, -1.115 + k * (0.02 + s * 0.06), -k * (0.16 + s * 0.1) + (1 - k) * (s ? 0.04 : -0.03), -k * 0.75, 0.1, 0, 0, 1); });
  } else {   // the bike: seat at -0.2, bars at 0.05, pegs at -0.7
    hTrunk(0, -0.07, -0.3, 0.22, 0, 0, 0.42 + sway, 0, 0, 0.05, -R * 0.2, 0); two((s, e) => { hGrip(s, e * 0.325, 0.05, 0.42, 0, -0.05, 1, 0, 1, 0.1, e, 0.1, -0.5); hLeg(s, e * 0.18, -0.6, -0.04, 0.02, 0.12, e * 0.35, 0.5, 1); });
  }
}

// ---- in the harness. down: 0 reclined with the legs in the pod .. 1 standing in it, feet on the ground (launching, landing)
function heroFly(brake, shift, t, down, phase, v, ground) {
  const lean = -shift, b = Math.sin(t * 1.7), y = -0.1 - down * 0.17, d = down, mix = (a, c) => a + (c - a) * d, run = Math.min(1, v / 4) * d;
  hTrunk(lean * 0.03, y - run * 0.03, mix(-0.15, -0.14), mix(-0.5, 0.06 + run * 0.15), 0, -lean * 0.06, mix(-0.2, 0.04 + run * 0.25) + b * 0.008, lean * 0.08, -lean * 0.13, mix(0.02, 0.02) + brake * 0.05, lean * 0.4, -lean * 0.05, 0.045 * (1 - brake));
  const hy = 0.98 - brake * 0.78 - d * 0.17, hz = -0.04 + brake * 0.22, k = brake * 1.35 + 0.12;   // where writeLines ends the brake lines (wing.js)
  for (let s = 0; s < 2; s++) {
    const e = s ? 1 : -1; hGrip(s, e * 0.27, hy, hz, 0, Math.cos(k), Math.sin(k), e * 0.15, Math.sin(k), -Math.cos(k), e, -0.25 + brake * 0.2, -0.25 - brake * 0.6);
  }
  if (d > 0.999 && ground) heroLegs(phase, v, 0, 0, 0, -0.14);
  else for (let s = 0; s < 2; s++) { const e = s ? 1 : -1; hLeg(s, e * mix(0.058, 0.1), mix(-0.2, -1.1), mix(0.685, -0.06 + s * 0.1), mix(0.3, 0.05), 0.05, e * 0.12 * d, mix(1, 0.1), mix(0.1, 1)); }
}

// how far the legs are out of the pod: standing for the launch run and after landing, and coming down to land. Eased into h
function hangStep(h, g, dt) {
  const onG = g.state !== 'flying', v = Math.hypot(g.vx || 0, g.vz || 0), low = onG || (g.airspeed < 16 && g.py - 1.2 - floorAt(g.px, g.pz, g.py - 1.2, true) < (h.down > 0.5 ? 9 : 6));
  h.down += Math.max(-dt * 1.6, Math.min(dt * (onG ? 6 : 1.8), (low ? 1 : 0) - h.down)); if (Math.abs(h.down - (low ? 1 : 0)) < 1e-4) h.down = low ? 1 : 0;
  h.ground = onG || g.py - 1.2 - floorAt(g.px, g.pz, g.py - 1.2, true) < 0.12; h.v = h.ground ? Math.min(7.5, v) : 0; h.phase += h.v * dt * strideRate(h.v);
}
// the pilot's shadow: soft and dark where you touch the ground, the floor or a roof, reaching away from the sun by day,
// and a faint one below you when you are up in the air, to judge your height by
function pilotShadow(g) {
  const feet = g.py - 1.2, on = floorAt(g.px, g.pz, feet, true), h = Math.max(0, feet - on); if (h > 60) return;
  const wide = g.state === 'vehicle' ? (g.veh === VEH.HELI ? 2.2 : g.veh === VEH.SKATE || g.veh === VEH.JET || g.veh === VEH.SKI ? 0.5 : 1) : h > 3 && g.state === 'flying' ? 1.6 : 0.42, day = (1 - env.night) * (1 - env.cloud * 0.6);
  const lay = (x, z, r, al) => {
    const y = floorAt(x, z, on, true), gr = drawnHeight(x, z), flat = y > gr + 0.05, sx = flat ? 0 : (drawnHeight(x + r, z) - drawnHeight(x - r, z)) / (2 * r), sz = flat ? 0 : (drawnHeight(x, z + r) - drawnHeight(x, z - r)) / (2 * r);
    if (Math.abs(y - on) < 1.5) PUFFS.push([x, y + 0.035 + h * 0.004, z, r, r, 0, al, 0, 0, 0, sx, sz, 3]);
  };
  const real = sunSh.k * (h < 12 ? 1 : 0);   // the sun's own shadow of you is drawn (shade.js): only a soft touch of dark under the feet is left to add
  const k = (1 - h / 60) * (h > 0.5 ? 0.75 : 1) * (1 - 0.55 * real); lay(g.px, g.pz, wide * 1.25 + h * 0.06, (0.34 + 0.2 * day) * k);
  if (!real && h < 2 && SUN[1] > 0.08 && day > 0.1) { const l = Math.hypot(SUN[0], SUN[2]) || 1, L = Math.min(2.2, 1.5 * l / SUN[1]), dx = -SUN[0] / l, dz = -SUN[2] / l; for (let i = 1; i <= 9; i++) lay(g.px + dx * L * i / 9, g.pz + dz * L * i / 9, wide * (0.95 - i * 0.035), 0.13 * day * k); }
}
// brake 0..1, shift -1..1 (A = +1), t seconds (idle motion); walk: { phase, spd, air, veh, slope, turn } or null in the harness;
// hang: { down, phase, v, ground } how far the legs are out of the pod
function buildCharacter(brake, shift, t, walk, hang) {
  const veh = walk ? walk.veh : 0, down = walk ? 0 : hang ? hang.down : 0;
  const helmet = !walk || veh === 1 || veh === 2 || veh === 3 || veh === 9;
  charShow[1] = helmet ? 1 : 0; charShow[2] = helmet ? 0 : 1; charShow[3] = walk ? 0 : 1; charShow[4] = walk && veh !== 3 && veh !== 4 && veh !== 5 && veh !== 8 && veh !== 9 && veh !== 10 ? 1 : 0; charShow[5] = !walk && down < 0.97 ? 1 : 0;
  const M = CHAR_MATS[15]; M.of = helmet ? 5 : 7; M.k = helmet ? 1.3 : 1; M.skin = helmet ? 0 : 1;
  const bare = !!walk && !veh && typeof bareFoot === 'function' && bareFoot();   // in a temple: barefoot, the bag left with the shoes (aadar.js)
  for (const i of [11, 12]) { const b = CHAR_MATS[i]; b.of = bare ? 7 : undefined; b.k = bare ? (i === 12 ? 0.8 : 1) : undefined; b.skin = bare ? 1 : 0; }
  if (bare) charShow[4] = 0;
  if (!walk) heroFly(brake, shift, t, down, hang ? hang.phase : 0, hang ? hang.v : 0, hang && hang.ground);
  else if (veh) heroRide(veh, t, walk.phase, walk.spd * 2.8, walk.turn);
  else if (walk.air > 0 || typeof poseDraw !== 'function' || !poseDraw(t)) heroStand(walk.phase, walk.spd * 2.8, t, walk.air, walk.slope ? walk.slope[0] : 0, walk.slope ? walk.slope[1] : 0);
  writeCharacter(down);
}
function charColour(i) { const m = CHAR_MATS[i]; if (m.of === undefined) return m.col; const c = CHAR_MATS[m.of].col; _hv[0] = c[0] * m.k; _hv[1] = c[1] * m.k; _hv[2] = c[2] * m.k; return _hv; }

function writeCharacter(down) {
  const K = STEPS + 1, M = HM;
  for (let j = 0; j < HJ_N; j++) {
    const a = HJ_P[j] * 4, b = HJ_C[j] * 4, A = HJ_AT[j], up = HJ_UP[j], sg = HB[a] * HB[b] + HB[a + 1] * HB[b + 1] + HB[a + 2] * HB[b + 2] + HB[a + 3] * HB[b + 3] < 0 ? -1 : 1;
    let ux = 0, uy = 0, uz = 0; if (up) { hTurn(HJ_P[j], 0, up, 0); ux = _hv[0]; uy = _hv[1]; uz = _hv[2]; }
    for (let k = 0; k < K; k++) {
      const w = k / STEPS, q = _hq; let l = 0; for (let i = 0; i < 4; i++) { q[i] = HB[a + i] * (1 - w) + HB[b + i] * w * sg; l += q[i] * q[i]; } l = Math.sqrt(l) || 1;
      const x = q[0] / l, y = q[1] / l, z = q[2] / l, s = q[3] / l, o = (j * K + k) * 12;
      M[o] = 1 - 2 * (y * y + z * z); M[o + 1] = 2 * (x * y - z * s); M[o + 2] = 2 * (x * z + y * s); M[o + 4] = 2 * (x * y + z * s); M[o + 5] = 1 - 2 * (x * x + z * z); M[o + 6] = 2 * (y * z - x * s);
      M[o + 8] = 2 * (x * z - y * s); M[o + 9] = 2 * (y * z + x * s); M[o + 10] = 1 - 2 * (x * x + y * y);
      M[o + 3] = HJ[j * 3] - ux * (1 - w) - M[o] * A[0] - M[o + 1] * A[1] - M[o + 2] * A[2]; M[o + 7] = HJ[j * 3 + 1] - uy * (1 - w) - M[o + 4] * A[0] - M[o + 5] * A[1] - M[o + 6] * A[2]; M[o + 11] = HJ[j * 3 + 2] - uz * (1 - w) - M[o + 8] * A[0] - M[o + 9] * A[1] - M[o + 10] * A[2];
    }
  }
  const h = HJ_N * K * 12; M.fill(0, h, h + 24); for (let i = 0; i < 24; i += 12) { M[h + i] = M[h + i + 5] = M[h + i + 10] = 1; M[h + i + 7] = -0.17 * down; } const q = 1 - 0.3 * down; M[h] = M[h + 5] = M[h + 10] = q; M[h + 7] -= 0.02 * down; M[h + 11] = -0.19 * down;   // standing, the seat hangs folded behind you
  const R = charRestA, W = charRigA, O = charInter;
  for (let g = 0; g < CHAR_GROUPS; g++) {
    if (!charShow[g]) continue;
    const draw = g === 5 ? 1 - down * 0.92 : 1;   // the pod's front draws in toward the seat as the legs come out
    for (let v = charGroupV[g][0], e = charGroupV[g][1], k = v * 6; v < e; v++, k += 6) {
      const o = W[v] * 12, x = R[k], y = R[k + 1], z = R[k + 2] * draw, a = R[k + 3], b = R[k + 4], c = R[k + 5];
      O[k] = M[o] * x + M[o + 1] * y + M[o + 2] * z + M[o + 3]; O[k + 1] = M[o + 4] * x + M[o + 5] * y + M[o + 6] * z + M[o + 7]; O[k + 2] = M[o + 8] * x + M[o + 9] * y + M[o + 10] * z + M[o + 11];
      O[k + 3] = M[o] * a + M[o + 1] * b + M[o + 2] * c; O[k + 4] = M[o + 4] * a + M[o + 5] * b + M[o + 6] * c; O[k + 5] = M[o + 8] * a + M[o + 9] * b + M[o + 10] * c;
    }
  }
}
