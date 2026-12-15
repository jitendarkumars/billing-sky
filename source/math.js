// ---- minimal math, no allocations in hot paths ----
// Builds a column-major view-projection matrix directly (WebGPU NDC: z in [0,1]).
// where the camera is, as the GPU holds it (f32). Moving things are sent to the GPU as offsets from here, worked out in
// f64, because a far site's coordinates leave an f32 only 1.5 cm steps: thin parts jitter and show through each other
const ORG = { x: 0, y: 0, z: 0 };
function orgSet(x, y, z) { ORG.x = Math.fround(x); ORG.y = Math.fround(y); ORG.z = Math.fround(z); }
function mat4ViewProj(out, camX, camY, camZ,
  fx, fy, fz,             // forward (normalized)
  ux, uy, uz,             // up (normalized)
  fovY, aspect, zn, zf) {
  // right = forward x up
  let rx = uy * fz - uz * fy;
  let ry = uz * fx - ux * fz;
  let rz = ux * fy - uy * fx;
  const rl = Math.hypot(rx, ry, rz) || 1;
  rx /= rl; ry /= rl; rz /= rl;
  // orthonormal up = forward x right (keeps the sky up in a left-handed view basis)
  const ux2 = rz * fy - ry * fz;
  const uy2 = rx * fz - rz * fx;
  const uz2 = ry * fx - rx * fy;
  const tre = -(rx * camX + ry * camY + rz * camZ);
  const tue = -(ux2 * camX + uy2 * camY + uz2 * camZ);
  const tfe = (fx * camX + fy * camY + fz * camZ);
  const f = 1 / Math.tan(fovY / 2);
  const p00 = f / aspect, p11 = f;
  const p22 = zf / (zn - zf), p32 = zf * zn / (zn - zf);
  // column-major out[c*4+r], math rows of P*V
  out[0] = p00 * rx;   out[4] = p00 * ry;   out[8] = p00 * rz;   out[12] = p00 * tre;
  out[1] = p11 * ux2;  out[5] = p11 * uy2;  out[9] = p11 * uz2;  out[13] = p11 * tue;
  out[2] = -p22 * fx;  out[6] = -p22 * fy;  out[10] = -p22 * fz; out[14] = p22 * tfe + p32;
  out[3] = fx;         out[7] = fy;         out[11] = fz;        out[15] = -tfe;
  return out;
}

function mat4Invert(out, m) {
  const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
  const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
  const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
  const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10;
  const b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11;
  const b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30;
  const b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31;
  const b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (!det) { out.fill(0); out[0] = out[5] = out[10] = out[15] = 1; return out; }
  det = 1.0 / det;
  out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
  out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
  out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
  out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
  out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
  out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
  out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
  out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
  out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
  out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
  out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
  out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
  out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
  out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
  out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
  out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
  return out;
}
// ---- long work that can be done a little at a time: a generator that pauses now and then. runAll does the lot at once
// (tests, or when the result is needed now); the game does it in slices behind the menu (worldTick in game.js) ----
function runAll(job) { let r = job.next(); while (!r.done) r = job.next(); return r.value; }
function* slices(n, step, fn) { for (let i = 0; i < n; i += step) { fn(i, Math.min(n, i + step)); yield; } }
