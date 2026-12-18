// ---- eyes and garden: seeing a place from your own eyes on foot (a 66-degree lens at 1.65 m, the mouse turning your head,
// a step in your stride, a wider view when you run), and what makes that worth doing: grass and wild flowers round your
// feet, a path of stepping stones to each place that light as you tread on them, stone lamps that kindle as you come
// near, fireflies, and paper lanterns in the night sky ----
const EYE_H = 1.65, EYE_FOV = 66;   // metres above the ground; degrees
const eye = { foot: true, now: false, dx: 0, yaw: 0, tp: 0.02, pitch: 0.02, roll: 0, dip: 0, vy: 0, fov: EYE_FOV, kick: 0, lock: false, told: 0 };
const EYE_SEATS = ['coaster', 'jeep', 'boat', 'speedboat'];   // the rides seen from your seat
const eyeSeat = () => funSeated() && eye.foot && EYE_SEATS.includes(fun.on.id);
// the mouse, a finger or a stick moved by this many pixels
function eyeTurn(dx, dy) { eye.dx += dx * 0.0026; eye.tp = Math.max(-1.3, Math.min(1.3, eye.tp - dy * 0.0026)); }
function eyeReset() { eye.dx = eye.yaw = eye.roll = eye.dip = eye.kick = 0; eye.tp = eye.pitch = 0.02; eye.vy = 0; eye.fov = EYE_FOV; }
// one step of the head: returns [x, y, z, fx, fy, fz]. seat: on a ride (the ride does the turning; you only look about)
const _eyeO = [0, 0, 0, 0, 0, 0];
function eyeStep(g, dt, time, calm, seat, dirp) {
  const k = 1 - Math.exp(-(calm ? 60 : 22) * dt), turn = eye.dx * k; eye.dx -= turn;
  if (seat) eye.yaw = Math.max(-2.6, Math.min(2.6, eye.yaw + turn)); else { g.heading += turn; eye.yaw *= Math.exp(-6 * dt); }
  eye.pitch += (eye.tp - eye.pitch) * k;
  const speed = seat ? 0 : Math.hypot(g.walkV || 0, g.walkS || 0), amp = calm || g.air > 0 ? 0 : Math.min(1, speed / 3);
  if (g.air > 0) eye.vy = g.jv || 0; else if (eye.vy < -1) { eye.dip = Math.min(0.16, -eye.vy * 0.024); eye.vy = 0; }
  eye.dip *= Math.exp(-8 * dt);
  const ph = g.walkPhase || 0, bob = Math.sin(ph * 2) * 0.03 * amp, sway = Math.cos(ph) * 0.016 * amp;
  eye.roll += ((calm || seat ? 0 : -(g.walkS || 0) * 0.006 + sway * 0.25) - eye.roll) * (1 - Math.exp(-8 * dt));
  eye.kick += ((calm ? 0 : 7 * smoothstep(6, 12, speed)) - eye.kick) * (1 - Math.exp(-5 * dt)); eye.fov = EYE_FOV + eye.kick;
  const h = g.heading + eye.yaw, p = Math.max(-1.4, Math.min(1.4, eye.pitch + (dirp || 0))), O = _eyeO;
  O[0] = g.px + Math.cos(g.heading) * sway; O[1] = g.py - 1.2 + EYE_H + bob - eye.dip + (calm || seat ? 0 : Math.sin(time * 1.2) * 0.006); O[2] = g.pz - Math.sin(g.heading) * sway;
  if (seat) { O[1] = g.py + 1; }
  O[3] = Math.sin(h) * Math.cos(p); O[4] = Math.sin(p); O[5] = Math.cos(h) * Math.cos(p);
  return O;
}

// ---- the garden ----
const garden = { t: -1, P: null, pT: 0, path: null, paths: new Map(), lit: 0, sky: 0, x: 0, z: 0 };
function gardenReset() { grassReset();  garden.paths.clear(); garden.P = garden.path = null; garden.pT = 0; garden.t = -1; }
const gdHash = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + (k || 0) * 74.7) * 43758.5453; return s - Math.floor(s); };
// what grows at a spot: [how thick 0-1, the colour it is tinted], or null where nothing does
const GD_LUSH = [0.9, 1.05, 0.62], GD_WOOD = [0.62, 0.9, 0.5], GD_DRY = [1.45, 1.15, 0.62];
function gardenGround(x, z, wide) {   // wide: how far what grows there spreads
  if (waterAt(x, z) || groundSlope(x, z) > 0.6 || roadDist(x, z) < 4.6 + (wide || 0.6)) return null;
  const y = drawnHeight(x, z); if (y - altOffset(x, z) > 4300) return null;
  const top = solidAt(x, z, y + 0.3); if (SOL.block >= 0 || top > y + 0.1) return null;   // on a floor, a step or in a wall
  const c = circGroundAt(x, z);
  if (c === 'q' || c === 'u' || c === 'k') return null;
  if (c === 's' || c === 'd' || scStyle(x, z) === 1) return [0.14, GD_DRY];
  if (c === 'e') return [0.35, GD_DRY];
  return c === 'l' || c === 't' ? [1, GD_WOOD] : [0.95, GD_LUSH];
}
// ---- the grass: three rings of it round the camera, each thinner and coarser than the one inside and all overlapping, so it
// runs on into the distance and only ever thins out. Each ring is a grid of slots that wraps as you move: a slot is worked
// out once, when its spot first comes inside, a few milliseconds' worth a frame, nearest first ----
const GR_VERTS = [26 * 9, 16 * 3, 13 * 3], GR_RIM = [24, 74, 190];   // points in a tuft; how far each ring reaches (m)
const GR_SETS = [0.7, 1.55, 4.1].map((step, q) => {
  const N = Math.ceil(GR_RIM[q] * 2 / step) + 2, o = [], h = N / 2 | 0;
  for (let i = -h; i < h; i++) for (let j = -h; j < h; j++) if (i * i + j * j < h * h) o.push([i, j]);
  o.sort((a, b) => a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1]);
  return { q, step, N, rim: GR_RIM[q], at: o, I: new Int32Array(N * N).fill(1 << 30), J: new Int32Array(N * N), D: new Float64Array(N * N * 9), ci: 1 << 30, cj: 0, scan: 0 };
});
const GR_MAX = 14000, grass = { on: false, n: [0, 0, 0, 0], dirty: false, fresh: false };
function grassReset() { for (const s of GR_SETS) { s.I.fill(1 << 30); s.ci = 1 << 30; } grass.dirty = true; }
// what stands in one slot: x, y, z, turn, size (0 nothing), colour, flowers
function grassSlot(s, k, i, j) {
  const D = s.D, o = k * 9, e = s.q * 17, x = (i + 0.1 + gdHash(i, j, e) * 0.8) * s.step, z = (j + 0.1 + gdHash(i, j, e + 1) * 0.8) * s.step, G = gardenGround(x, z, [0.6, 1.3, 3.3][s.q]);
  s.I[k] = i; s.J[k] = j; D[o + 4] = 0; grass.dirty = true;
  if (!G || gdHash(i, j, e + 2) > G[0] * (0.45 + 1.1 * vnoise2(x * 0.06, z * 0.06))) return;
  if (garden.path && garden.path.stones.some(p => Math.abs(p.x - x) < 0.9 && Math.abs(p.z - z) < 0.9)) return;   // clear of the stepping stones
  // far off it takes on the colour of the ground it stands on, so the last of it melts away
  const f = [0.05, 0.3, 0.55][s.q], S = x < -80000 ? SITES[siteIdx(x, z)].p[3] : [0.42, 0.42, 0.2], v = 0.82 + gdHash(i, j, e + 3) * 0.36, tint = (c, m) => (G[1][c] * (1 - f) + Math.min(1.7, S[c] / m) * f) * v;
  D[o] = x; D[o + 1] = drawnHeight(x, z) - 0.03; D[o + 2] = z; D[o + 3] = gdHash(i, j, e + 4) * 6.283; D[o + 4] = 0.75 + gdHash(i, j, e + 5) * 0.6; D[o + 5] = tint(0, 0.44); D[o + 6] = tint(1, 0.53); D[o + 7] = tint(2, 0.24);
  D[o + 8] = !s.q && G[0] > 0.5 && vnoise2(x * 0.11 + 40, z * 0.11) > 0.56 && gdHash(i, j, e + 6) > 0.4 ? 1 : 0;
}
function grassStep(x, z, agl, ms) {
  grass.on = agl < 70 && flow.mode === 'flight'; if (!grass.on) return;
  const t0 = performance.now(); let n = 0;
  for (const s of GR_SETS) {
    if (agl > s.rim * 0.5) continue;
    const ci = Math.round(x / s.step), cj = Math.round(z / s.step); if (ci !== s.ci || cj !== s.cj) { s.ci = ci; s.cj = cj; s.scan = 0; }
    while (s.scan < s.at.length) {
      const a = s.at[s.scan++], i = ci + a[0], j = cj + a[1], k = ((i % s.N) + s.N) % s.N + s.N * (((j % s.N) + s.N) % s.N);
      if (s.I[k] !== i || s.J[k] !== j) { grassSlot(s, k, i, j); if (!(++n & 7) && performance.now() - t0 > ms) return; }
    }
  }
}
// the tufts in view, ring by ring, 12 floats each (from out[12] on): where it stands from the point they were gathered at x,y,z,
// turn, size, r,g,b, ring, flowers. They are gathered again only when the view has moved 2 m or turned 12°, new grass has grown in
// or half a second has gone by: the graphics card works out each frame how far each one is, how it fades and how it leans away from
// you (GRASS_SHADER), from out[0..11]: the camera from that point, the reach of each ring, and you from that point.
// Returns [near, middle, far, all]; grass.fresh says the tufts themselves are new this frame
const grassAt = { x: 1e9, y: 0, z: 0, fx: 0, fy: 0, fz: 0, t: -1e9, play: false, small: 0 };
function grassFill(out, cx, cy, cz, fx, fy, fz, half) {
  const R = grass.n, A = grassAt, play = typeof khelOn === 'function' && khelOn(); grass.fresh = false;
  if (!grass.on) { R[0] = R[1] = R[2] = R[3] = 0; A.x = 1e9; return R; }
  const small = comfort.gfx === 'saver' || (typeof MDL_TOUCH !== 'undefined' && MDL_TOUCH) ? 0.6 : 1, now = performance.now() / 1000;
  if (Math.hypot(cx - A.x, cy - A.y, cz - A.z) > 2 || fx * A.fx + fy * A.fy + fz * A.fz < 0.978 || now - A.t > 0.5 || grass.dirty && now - A.t > 0.2 || play !== A.play || small !== A.small) {
    A.x = cx; A.y = cy; A.z = cz; A.fx = fx; A.fy = fy; A.fz = fz; A.t = now; A.play = play; A.small = small; grass.dirty = false; grass.fresh = true;
    const hw = Math.min(1.5, half + 0.25), ch = Math.cos(hw), sh = Math.sin(hw); let n = 0;   // a little wider than the view, for the turning and moving in between
    for (const s of GR_SETS) {
      const rim = s.rim * small + 2.5, D = s.D, n0 = n;
      for (const a of s.at) {
        const i = s.ci + a[0], j = s.cj + a[1], k = ((i % s.N) + s.N) % s.N + s.N * (((j % s.N) + s.N) % s.N); if (s.I[k] !== i || s.J[k] !== j) continue;
        const o = k * 9; if (!D[o + 4]) continue; const dx = D[o] - cx, dy = D[o + 1] - cy, dz = D[o + 2] - cz; if (dx * dx + dz * dz > rim * rim) continue;
        const al = dx * fx + dy * fy + dz * fz, sd = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - al * al)); if (sd * ch - al * sh > 4.5) continue;
        if (n >= GR_MAX) break; if (play && khelIn(D[o], D[o + 2], true)) continue;   // a game's ground is bare (khel.js)
        const p = ++n * 12; out[p] = dx; out[p + 1] = dy; out[p + 2] = dz; out[p + 3] = D[o + 3]; out[p + 4] = D[o + 4]; out[p + 5] = D[o + 5]; out[p + 6] = D[o + 6]; out[p + 7] = D[o + 7];
        out[p + 8] = s.q; out[p + 9] = D[o + 8]; out[p + 10] = out[p + 11] = 0;
      }
      R[s.q] = n - n0;
    }
    R[3] = n;
  }
  out[0] = cx - A.x; out[1] = cy - A.y; out[2] = cz - A.z; out[3] = 0;
  out[4] = GR_RIM[0] * small; out[5] = GR_RIM[1] * small; out[6] = GR_RIM[2] * small; out[7] = 0;
  out[8] = g.px - A.x; out[9] = g.pz - A.z; out[10] = out[11] = 0;
  return R;
}
// the stepping-stone path to a place: from about 95 m out to 26 m, wandering a little, on the clearest side of it
function gardenPath(P) {
  let L = garden.paths.get(P.name); if (L !== undefined) return L;
  const was = drawnCam; drawnCam = null;   // the real ground, not the coarse one far things are drawn on
  let best = null, bn = 0; const N = 46;
  const free = (x, z) => { if (waterAt(x, z) || groundSlope(x, z) > 0.5 || roadDist(x, z) < 5) return false; const y = drawnHeight(x, z), top = solidAt(x, z, y + 0.3); return SOL.block < 0 && top <= y + 0.1; };
  for (let a = 0; a < 16 && bn < N * 0.95; a++) {
    const A = -Math.PI / 2 + (a % 2 ? -1 : 1) * Math.ceil(a / 2) * 0.3927, S = [];
    for (let k = 0; k < N; k++) { const r = 95 - k * 1.5, w = Math.sin(k * 0.22 + a) * 3.2, x = P.x + Math.cos(A) * r - Math.sin(A) * w, z = P.z + Math.sin(A) * r + Math.cos(A) * w; if (free(x, z)) S.push([x, drawnHeight(x, z), z, k, Math.cos(A), Math.sin(A)]); }
    if (S.length > bn) { bn = S.length; best = S; }
  }
  L = bn < N * 0.5 ? null : { stones: best.map(s => ({ x: s[0], y: s[1], z: s[2], l: 0, r: gdHash(s[3], 9) })), lamps: [], done: false };
  if (L) best.forEach((s, q) => { if (q % 5 !== 2) return; const e = q % 2 ? 1 : -1, x = s[0] - s[5] * 1.9 * e, z = s[2] + s[4] * 1.9 * e; if (free(x, z)) L.lamps.push({ x, y: drawnHeight(x, z), z, on: false, l: 0 }); });
  drawnCam = was;
  if (garden.paths.size > 60) garden.paths.clear();
  garden.paths.set(P.name, L); return L;
}
// the nearest public place (never anything of the home ground)
function gardenPlace(x, z) { let b = null, bd = 2500; for (const P of PLACES) { const d = Math.hypot(P.x - x, P.z - z); if (d < bd && !khojHome(P)) { bd = d; b = P; } } return b && { P: b, d: bd }; }
function gardenStep(g, r, dt) {
  if ((garden.pT -= dt) <= 0) { garden.pT = 1; garden.P = gardenPlace(g.px, g.pz); garden.path = garden.P && garden.P.d < 260 && !(typeof khojHome === 'function' && khojHome(garden.P.P)) ? gardenPath(garden.P.P) : null; if (garden.path !== garden.was) { garden.was = garden.path; grassReset(); } }
  const L = garden.path; if (!L) return;
  const foot = g.state === 'walking', night = env.night > 0.4;
  for (const s of L.stones) { const d2 = (s.x - g.px) ** 2 + (s.z - g.pz) ** 2; if (foot && d2 < 1.2 && !(g.air > 0)) s.l = 1; else if (s.l > 0) s.l = Math.max(0, s.l - dt * 0.4); }
  let n = 0;
  L.lamps.forEach((o, i) => {
    if (!night) { o.on = false; } else if (!o.on && foot && Math.hypot(o.x - g.px, o.z - g.pz) < 13) { o.on = true; if (typeof sfx === 'function') sfx('coin', i % 8); }
    o.l += ((o.on ? 1 : 0) - o.l) * (1 - Math.exp(-1.6 * dt)); if (o.on) n++;
  });
  if (night && L.lamps.length > 2 && n === L.lamps.length && !L.done) { L.done = true; r.coins += 10; award(r, 200, '🪔 Every lamp on the path is lit'); }
}
// draws it all. k: the next free place in the actor list
function writeGarden(g, k, time) {
  if (Math.hypot(g.px - garden.x, g.pz - garden.z) > 120) { garden.pT = 0; } garden.x = g.px; garden.z = g.pz;   // a jump across the country
  const dt = garden.t < 0 ? 0 : Math.max(0, Math.min(0.1, time - garden.t)); garden.t = time;
  const agl = g.py - 1.2 - drawnHeight(g.px, g.pz), low = (g.state === 'walking' || funSeated()) && agl < 12, night = env.night, dry = env.rain < 0.3;
  if (dt > 0) gardenStep(g, run, dt);
  const L = garden.path;
  if (L) {
    for (const s of L.stones) { if (khelIn(s.x, s.z)) continue; s.y = drawnHeight(s.x, s.z); const e = s.l * s.l * 2.4; mdlDyn('pstone', s.x, s.y, s.z, s.r * 6.283, 0, 0, [0.85 + e * 0.35, 0.85 + e * 0.75, 0.88 + e], 0.95 + s.r * 0.5); }
    for (const o of L.lamps) { if (khelIn(o.x, o.z)) continue; o.y = drawnHeight(o.x, o.z); mdlDyn('deepa', o.x, o.y, o.z, 0.39, 0, 0); if (night > 0.2 && o.l > 0.05) sprite(k++, o.x, o.y + 1.15, o.z, 0.12 * o.l, 1, 0.62, 0.22, night * (1.1 + 0.12 * Math.sin(time * 9 + o.x)) * o.l); }
  }
  if (garden.P && night > 0.35 && dry && !khojHome(garden.P.P)) {   // sky lanterns over the place
    const P = garden.P.P; for (let i = 0; i < 44; i++) {
      const a = gdHash(i, 1) * 6.283, R = 18 + Math.sqrt(gdHash(i, 2)) * 150, u = (time * (0.006 + gdHash(i, 3) * 0.006) + gdHash(i, 4)) % 1, x = P.x + Math.cos(a) * R + Math.sin(time * 0.13 + i) * 3, z = P.z + Math.sin(a) * R + Math.cos(time * 0.11 + i) * 3;
      const s = (2.6 + gdHash(i, 5) * 2) * Math.min(1, u * 12, (1 - u) * 10) * Math.min(1, (night - 0.35) * 3); if (s < 0.05) continue;
      mdlDyn('skylamp', x, drawnHeight(x, z) + 3 + u * 58, z, i + time * 0.05, Math.sin(time * 0.7 + i) * 0.07, Math.cos(time * 0.6 + i) * 0.07, i % 9 === 4 ? [1, 0.6, 0.75] : i % 13 === 6 ? [0.65, 0.85, 1] : [1, 1, 1], s);
    }
  }
  { const e = typeof camX === 'number', x = e ? camX : g.px, z = e ? camZ : g.pz; grassStep(x, z, (e ? camY : g.py) - drawnHeight(x, z), 3); }
  if (typeof writeTraffic === 'function') writeTraffic(g, time, dt);
  if (!low) return k;
  if (night > 0.4 && dry && g.py - altOffset(g.px, g.pz) < 3200) for (let i = 0; i < 70; i++) {   // fireflies: each keeps to its own patch of ground
    const box = 44, ox = gdHash(i, 11) * box, oz = gdHash(i, 12) * box, bx = Math.floor((g.px - ox) / box + 0.5) * box + ox, bz = Math.floor((g.pz - oz) / box + 0.5) * box + oz, f = 0.3 + gdHash(i, 13) * 0.6, q = gdHash(i, 14) * 6.283;
    const x = bx + Math.sin(time * f + q) * 1.3, z = bz + Math.cos(time * f * 0.8 + q) * 1.3; if (waterAt(x, z)) continue;
    const b = Math.max(0, Math.sin(time * 1.4 * f + q * 3)), d = Math.hypot(x - g.px, z - g.pz); if (b < 0.1 || d < 1.2) continue;
    sprite(k++, x, drawnHeight(x, z) + 0.4 + gdHash(i, 15) * 2.2 + Math.sin(time * f * 1.7 + q * 2) * 0.5, z, 0.026 + 0.0009 * d, 0.75, 1, 0.18, b * 0.5 * night);
  }
  return k;
}
