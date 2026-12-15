// ---- wing + pilot geometry. All buffers preallocated at init. ----
// Canopy: 28 cells => 29 spanwise sections, arc anhued, cells billow with load.
const CELLS = 28;
const SECT = CELLS * 2 + 1;        // spanwise sections: a rib and a mid-cell line per cell, so cells can billow
const CHORD = 16;                  // chordwise points per surface (0..1), packed toward the nose and tail
const WING_SPAN = 11.8;            // m
const WING_CHORD = 2.5;
const WING_ARC_DEG = 22;           // total arc (tips higher than center in pilot frame)

function wingArcY(s) { // s in [-1,1]
  // symmetric anhedral arc: centre highest, both tips hang down toward the pilot
  return (Math.cos(s * Math.PI / 2) - 1) * WING_ARC_DEG * DEG * WING_SPAN * 0.5;
}
function wingArcZ(s) { // sweep back at tips
  return (1 - Math.cos(s * Math.PI / 2)) * 0.55;
}

// airfoil thickness distribution over chord t in [0,1]: simple NACA-ish
function airfoil(t, thick) {
  // returns {y} for upper surface, camber line + thickness
  const camber = 0.06 * Math.sin(Math.PI * Math.pow(t, 0.8));
  const th = thick * (0.30 * (Math.sqrt(t) - t) + 0.02 * (1 - t));
  return { camber, th };
}

// static arrays: positions/normals per surface vertex; index buffer once
const wingVCount = SECT * CHORD * 2;
const wingPos = new Float32Array(wingVCount * 3);
const wingNrm = new Float32Array(wingVCount * 3);
const wingIdx = new Uint32Array((SECT - 1) * (CHORD - 1) * 6 * 2);

// control state used for deformation
const wingDef = { billow: 0, brakeL: 0, brakeR: 0, aoa: 0, roll: 0, pitch: 0, ears: 0, time: 0 };

function buildWingIndices() {
  let k = 0;
  for (let s = 0; s < SECT - 1; s++) {
    for (let c = 0; c < CHORD - 1; c++) {
      for (let surf = 0; surf < 2; surf++) {
        const o = surf * SECT * CHORD;
        const a = o + s * CHORD + c, b = a + 1;
        const d = o + (s + 1) * CHORD + c, e = d + 1;
        if (surf === 0) { wingIdx[k++] = a; wingIdx[k++] = d; wingIdx[k++] = b; wingIdx[k++] = b; wingIdx[k++] = d; wingIdx[k++] = e; }
        else { wingIdx[k++] = a; wingIdx[k++] = b; wingIdx[k++] = d; wingIdx[k++] = b; wingIdx[k++] = e; wingIdx[k++] = d; }
      }
    }
  }
}

// deform canopy into wingPos/wingNrm from current state (per frame, preallocated)
function deformWing(g, t) {
  const spanHalf = WING_SPAN / 2;
  const rollC = Math.cos(g.roll), rollS = Math.sin(g.roll);
  const pitchC = Math.cos(g.pitch), pitchS = Math.sin(g.pitch);
  const airspeedN = Math.min(1, Math.max(0, (g.airspeed - 6) / 8));
  // wing trouble (trouble.js): a folded side, a tucked leading edge, a stalled or dead wing under the reserve
  const W = g.wt, col = W && W.col, asym = col && col.type === 'asym' ? col : null;
  const front = col && col.type === 'front' ? Math.min(1, col.amt) : 0;
  const slump = W ? (W.res ? 1 : W.stall ? 0.7 : 0) : 0;
  const foldB = asym ? 1 - 2 * Math.max(0, asym.amt) : 2;   // the fold runs from the tip in to here (span units, -1..1)
  for (let s = 0; s < SECT; s++) {
    const sn = (s / (SECT - 1)) * 2 - 1;
    const side = sn >= 0 ? 1 : -1;
    // in a turn the inner half is braked: its trailing edge pulls down, its tip drops and trails back while the outer tip leads
    const turn = Math.max(-1, Math.min(1, (g.roll || 0) / (30 * DEG)));
    const inner = Math.max(0, -turn * side) * Math.abs(sn);
    const brake = Math.min(1, g.brakePos + inner * 0.9);
    const tipFade = 1 - Math.abs(sn) * 0.25;
    for (let c = 0; c < CHORD; c++) {
      const cn = 0.5 - 0.5 * Math.cos(Math.PI * c / (CHORD - 1));
      const af = airfoil(cn, 0.14);
      const tipClose = Math.min(1, (1 - Math.abs(sn)) * 14);           // surfaces meet at the tips: no open ends
      af.th *= Math.sqrt(tipClose);
      for (let surf = 0; surf < 2; surf++) {
        const vi = (surf * SECT * CHORD + s * CHORD + c) * 3;
        // local coordinates in wing frame: x = span, y = up, z = chord (forward +)
        let lx = sn * spanHalf;
        let ly = wingArcY(sn);
        let lz = wingArcZ(sn) + (0.5 - cn) * WING_CHORD * (1 - Math.abs(sn) * 0.12);
        // camber/billow: cells billow more at high load (low speed / brake), LE closes in dives
        const cellBillow = (s % 2) * Math.sin(Math.PI * Math.min(1, cn * 1.15)) * 0.014 * tipClose;   // inflated between ribs
        const billow = cellBillow * (0.8 + (1 - airspeedN) * 0.6 + brake * 0.5);
        let thickness = surf === 0 ? af.th : -af.th;
        if (surf === 0) thickness += af.camber + billow * tipFade;
        else thickness += af.camber * 0.4 - billow * 0.2 * tipFade;
        // trailing edge bends down with brake
        const teBend = brake * 0.5 * cn * cn * cn;
        thickness -= teBend * tipFade;
        // big ears: outer 25% folds
        const earK = Math.max(0, Math.abs(sn) - 0.75) / 0.25;
        if (earK > 0 && g.ears > 0) {
          const fold = g.ears * earK;
          thickness *= (1 - fold * 0.8);
          ly -= fold * 1.6;
          lx *= 1 - fold * 0.12;
        }
        // collapses: the folded part tucks under and back and flutters; a frontal tuck rolls the nose under
        if (asym || front || slump) {
          const u = asym ? (asym.side > 0 ? -sn : sn) : 0;
          const k = asym ? Math.min(1, Math.max(0, (u - foldB + 0.05) / 0.2)) : 0;
          if (k > 0) {
            // the folded part swings down about a chordwise hinge at the fold line, bunches up, and ends tucked
            // under the inflated half (about 130 degrees round), trailing back and fluttering, as in a real
            // asymmetric collapse, rather than hanging straight down past the pilot
            const hs = asym.side > 0 ? -foldB : foldB, xb = hs * spanHalf, yb = wingArcY(hs);
            const a = Math.abs(lx - xb) * 0.55, o = lx >= xb ? 1 : -1;
            // the flutter runs along the fold in long, low waves (a phase step of ~0.2 rad per section): short
            // waves read as a sawtooth edge rather than as cloth flapping
            const th = 2.25 + 0.08 * Math.sin(t * 6 + s * 0.15);
            lx += (xb + o * a * Math.cos(th) - lx) * k;
            ly += (yb - a * Math.sin(th) + 0.1 * Math.sin(t * 17 - s * 0.25) * Math.min(1, a) - ly) * k;
            lz -= k * 0.9; thickness *= 1 - 0.85 * k;
          }
          if (front) {
            const f = front * Math.max(0, Math.min(1, (0.55 - cn) / 0.45));
            ly -= f * 1.1 + f * 0.12 * Math.sin(t * 19 + s); lz -= f * 0.9; thickness *= 1 - 0.7 * front;
          }
          if (slump) {
            ly -= slump * (1.2 + Math.abs(sn) * 1.5) - slump * 0.2 * Math.sin(t * 9 + s * 0.6 + cn * 3);
            lz -= slump * 1.6; thickness *= 1 - 0.6 * slump;
          }
        }
        ly += thickness * WING_CHORD;
        lz += turn * sn * 0.9 * Math.abs(sn);             // the wing yaws into the turn
        ly -= inner * 0.7;                                 // inner tip hangs lower
        // slight LE closure in fast flight
        ly -= (1 - airspeedN) * 0; // kept simple
        // wing frame -> glider frame: pitch about x, roll applied by game transform
        const py = ly * pitchC - lz * pitchS;
        const pz = ly * pitchS + lz * pitchC;
        // store (roll applied on GPU via uniform rotation around forward axis)
        wingPos[vi] = lx;
        wingPos[vi + 1] = py + 6.8;   // wing above pilot
        wingPos[vi + 2] = pz;
        // normal: approximate from thickness gradient (cheap, recomputed below)
        wingNrm[vi] = 0;
        wingNrm[vi + 1] = surf === 0 ? 1 : -1;
        wingNrm[vi + 2] = 0;
      }
    }
  }
  // normals: cross of chord/span tangents (finite differences), preallocated
  for (let surf = 0; surf < 2; surf++) {
    for (let s = 0; s < SECT; s++) {
      for (let c = 0; c < CHORD; c++) {
        const vi = (surf * SECT * CHORD + s * CHORD + c) * 3;
        const sR = Math.min(SECT - 1, s + 1), sL = Math.max(0, s - 1);
        const cR = Math.min(CHORD - 1, c + 1), cL = Math.max(0, c - 1);
        const iR = (surf * SECT * CHORD + sR * CHORD + c) * 3;
        const iL = (surf * SECT * CHORD + sL * CHORD + c) * 3;
        const iU = (surf * SECT * CHORD + s * CHORD + cR) * 3;
        const iD = (surf * SECT * CHORD + s * CHORD + cL) * 3;
        const ax = wingPos[iR] - wingPos[iL], ay = wingPos[iR + 1] - wingPos[iL + 1], az = wingPos[iR + 2] - wingPos[iL + 2];
        const bx = wingPos[iU] - wingPos[iD], by = wingPos[iU + 1] - wingPos[iD + 1], bz = wingPos[iU + 2] - wingPos[iD + 2];
        let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
        if (surf === 1) { nx = -nx; ny = -ny; nz = -nz; }
        const nl = Math.hypot(nx, ny, nz) || 1;
        wingNrm[vi] = nx / nl; wingNrm[vi + 1] = ny / nl; wingNrm[vi + 2] = nz / nl;
      }
    }
  }
}

// ---- pilot in pod harness: built once, static local mesh ----
function makePod() {
  // lumpy capsule-ish pod: box segments deformed; simple lathe
  const segs = 12, rings = 8;
  const pos = [], idx = [];
  for (let r = 0; r <= rings; r++) {
    const v = r / rings;
    const ang = v * Math.PI;
    const rad = 0.42 * Math.sin(ang) + 0.02;
    const yy = 0.85 - v * 1.15;
    for (let s = 0; s <= segs; s++) {
      const a = s / segs * Math.PI * 2;
      let x = Math.cos(a) * rad, z = Math.sin(a) * rad * 1.35;
      // back tapered, front open (leg cavity)
      if (z < 0) z *= 0.8;
      pos.push(x, yy, z);
    }
  }
  for (let r = 0; r < rings; r++) for (let s = 0; s < segs; s++) {
    const a = r * (segs + 1) + s, b = a + 1, c = a + segs + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}

// small helmet+shoulders blob above pod rim
function makePilot() {
  const pos = [], idx = [];
  const push = (x, y, z) => pos.push(x, y, z);
  // helmet (sphere-ish)
  const segs = 10, rings = 6;
  for (let r = 0; r <= rings; r++) {
    const v = r / rings, ang = v * Math.PI;
    const rad = 0.16 * Math.sin(ang);
    for (let s = 0; s <= segs; s++) {
      const a = s / segs * Math.PI * 2;
      push(Math.cos(a) * rad, 0.18 + Math.cos(ang) * 0.16, Math.sin(a) * rad * 1.1);
    }
  }
  for (let r = 0; r < rings; r++) for (let s = 0; s < segs; s++) {
    const a = r * (segs + 1) + s, b = a + 1, c = a + segs + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}

// ---- lines: A/B/C + brakes, catenary sag, into a preallocated dynamic buffer ----
const LINE_SETS = ['A', 'B', 'C', 'brake'];
const LINES_PER_SIDE = 4;          // per set per side
const LINES_TOTAL = LINES_PER_SIDE * 2 * 4;                  // 32 lines
const LINE_SEGS = 3, LINE_VERTS = LINES_TOTAL * LINE_SEGS * 2; // 192 verts
// interleaved pos(3)+normal(3) for the GPU; normals zeroed once
const lineGPU = new Float32Array(LINE_VERTS * 6);

// mW: wing model matrix (heading+roll, pitch baked into wingPos); mP: pilot matrix (with pitch).
function xf(m, x, y, z, out, o) {
  out[o] = m[0] * x + m[4] * y + m[8] * z + m[12];
  out[o + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
  out[o + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
}
const _lnA = new Float32Array(3), _lnB = new Float32Array(3);
function writeLines(g, mW, mP, low) {   // low: how far the risers come down when the pilot stands
  let k = 0; // float cursor into lineGPU (stride 6)
  for (let side = -1; side <= 1; side += 2) {
    for (let li = 0; li < LINES_PER_SIDE; li++) {
      const isBrake = li === 3;
      // canopy attachment on the lower surface: A/B/C rows along the chord, brakes on the trailing edge
      const sn = side * (0.16 + li * 0.25);
      const sIdx = Math.round((sn * 0.5 + 0.5) * CELLS) * 2;   // lines attach on the ribs
      const cIdx = isBrake ? CHORD - 1 : [3, 6, 8][li];
      const vi = (SECT * CHORD + sIdx * CHORD + cIdx) * 3;
      xf(mW, wingPos[vi], wingPos[vi + 1], wingPos[vi + 2], _lnA, 0);
      // riser end: top of the riser, or the brake toggle in the pilot's hand (matches character.js)
      const rcx = side * (isBrake ? 0.27 : 0.25);
      const rwy = isBrake ? 0.98 - g.brakePos * 0.78 : 1.10;
      const rwz = isBrake ? -0.04 + g.brakePos * 0.22 : -0.06;
      xf(mP, rcx, rwy - (low || 0), rwz, _lnB, 0);
      // catenary sag: 3-segment polyline
      const sag = isBrake ? 0.10 : 0.06;
      for (let sgi = 0; sgi < 3; sgi++) {
        for (let e = 0; e < 2; e++) {
          const tt = (sgi + e) / 3;
          lineGPU[k] = _lnB[0] + (_lnA[0] - _lnB[0]) * tt;
          lineGPU[k + 1] = _lnB[1] + (_lnA[1] - _lnB[1]) * tt - Math.sin(tt * Math.PI) * sag;
          lineGPU[k + 2] = _lnB[2] + (_lnA[2] - _lnB[2]) * tt;
          k += 6;
        }
      }
    }
  }
  return k / 6; // vertex count written
}
