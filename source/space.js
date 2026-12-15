// ---- where sounds come from. Every sound in the world has a place: you hear it from that side, quieter and duller the
// further off it is (air soaks up the high notes first), muffled behind a ridge or a wall, and its pitch bends as it flies
// past. The sums are plain (tests run them); audio.js makes the sounds. Ears: at the pilot, facing the way the camera looks.
// Everything is worked out from the ears in f64, so a far site is as steady as Bir ----
const SPACE_MAX = 22, SPACE_LOOPS = 7, SOUND_V = 343;
const space = { mode: '3d', list: [], loops: new Map(), ear: { x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 1 }, callT: 6, cryT: 8, beepT: 0, hootT: 20, srcT: 0, river: null, falls: [] };

// a point as the ears have it: [right, up, ahead] in metres. The same axes as mat4ViewProj, so right is right on the screen
function spaceRel(E, x, y, z, out) {
  const dx = x - E.x, dy = y - E.y, dz = z - E.z, l = Math.hypot(E.fx, E.fz) || 1, rx = E.fz / l, rz = -E.fx / l;
  out[0] = dx * rx + dz * rz; out[1] = dx * rz * E.fy + dy * (rx * E.fz - rz * E.fx) - dz * rx * E.fy; out[2] = dx * E.fx + dy * E.fy + dz * E.fz;
  return out;
}
// what is left of a sound d metres off. ref: full strength up to here, max: silent from here, ahead: 1 in front, -1 behind,
// block: 0 clear, 1 behind a hill. Returns [loudness, low-pass Hz, share for the echo]
function spaceHear(d, ref, max, ahead, block, out) {
  const n = Math.min(1, d / max), v = ref / Math.max(ref, d) * (1 - n * n) * (1 - n * n) * (1 - 0.55 * block);
  let cut = Math.min(16000, 1035 / Math.sqrt(Math.max(1, d) / 1000));   // where the air has taken 6 dB: 5.6 dB a km at 1 kHz, and four times as much an octave up
  if (ahead < 0) cut *= 1 + 0.3 * ahead;                                 // your ears face forward
  cut = cut + (Math.min(cut, 520) - cut) * block;
  out[0] = v; out[1] = Math.max(180, cut); out[2] = Math.pow(v, 0.88);   // far sounds have more echo in them, but never so much that you lose where they are
  return out;
}
// is there a hill or a wall in the way? 0 clear to 1
function spaceBlock(E, x, y, z) {
  const dx = x - E.x, dy = y - E.y, dz = z - E.z, d = Math.hypot(dx, dz); let over = 0;
  const n = Math.min(12, Math.ceil(d / 40));
  for (let i = 1; i < n; i++) { const t = i / n; over = Math.max(over, terrainHeight(E.x + dx * t, E.z + dz * t) - (E.y + dy * t) - 1.5); }
  let b = Math.min(1, over / 14);
  if (d < 150 && d > 12 && b < 0.6) { const t = 1 - 9 / d; if (solidSight(E.x, E.y, E.z, E.x + dx * t, E.y + dy * t, E.z + dz * t) < 1) b = 0.6; }   // walls near the sound itself are its own house
  return Math.max(0, b);
}
// how its pitch bends when the gap between you grows by vr metres a second
function spaceDoppler(vr) { return Math.abs(vr) > 150 ? 1 : Math.max(0.75, Math.min(1.35, SOUND_V / (SOUND_V + vr))); }

// ---- voices: the WebAudio side. A sound is wired into voice.in ----
const _sr = [0, 0, 0], _sh = [0, 0, 0];
function spaceReset() { space.list.length = 0; space.loops.clear(); }
// size: how wide the thing is; close to a river or inside a crowd the sound is all round you
function spaceVoice(x, y, z, dur, o) {
  const c = audio.ctx; if (!c || !audio.on) return null;
  const d = Math.hypot(x - space.ear.x, y - space.ear.y, z - space.ear.z);
  if (d >= o.max || space.list.length >= SPACE_MAX) return null;
  const G = v => { const g = c.createGain(); g.gain.value = v; return g; }, bus = o.bus || 'world';
  const v = { x, y, z, o, d, rate: 1, block: 0, blockT: 0, end: c.currentTime + dur + 0.3, in: G(1), f: c.createBiquadFilter(), g: G(0), side: G(1), wide: G(0), e: G(0), p: c.createPanner() };
  v.f.type = 'lowpass'; v.f.Q.value = 0.3; v.p.rolloffFactor = 0; v.p.distanceModel = 'linear'; v.p.panningModel = space.mode === '3d' ? 'HRTF' : 'equalpower';
  v.in.connect(v.f); v.f.connect(v.g); v.g.connect(v.side); v.side.connect(v.p); v.p.connect(audio.bus[bus]); v.g.connect(v.wide); v.wide.connect(audio.bus[bus]); v.f.connect(v.e); v.e.connect(audio.echo[bus]);
  space.list.push(v); spaceSet(v, c.currentTime, 0, true);
  return v;
}
function spaceSet(v, t, dt, snap) {
  const E = space.ear, o = v.o, r = spaceRel(E, v.x, v.y, v.z, _sr), d = Math.hypot(r[0], r[1], r[2]), set = (p, q, k) => { if (snap) p.setValueAtTime(q, t); else p.setTargetAtTime(q, t, k); };
  if (dt > 0) { const vr = (d - v.d) / dt; if (Math.abs(vr) < 150) v.rate += (spaceDoppler(vr) - v.rate) * Math.min(1, dt * 6); }
  v.d = d; v.blockT -= dt;
  if (v.blockT <= 0) { v.blockT = 0.3 + (space.list.indexOf(v) % 5) * 0.04; v.want = o.open ? 0 : spaceBlock(E, v.x, v.y, v.z); if (snap) v.block = v.want; }
  v.block += (v.want - v.block) * Math.min(1, dt * 4);
  const H = spaceHear(d, o.ref, o.max, d > 1 ? r[2] / d : 1, v.block, _sh), w = space.mode === 'off' ? 1 : Math.max(space.mode === 'lr' ? 0.22 : 0, (o.size || 0) / ((o.size || 0) + d + 0.5));   // from speakers, never one side alone
  set(v.g.gain, H[0], 0.06); set(v.f.frequency, H[1], 0.08); set(v.e.gain, H[2] * (o.rev === undefined ? 0.4 : o.rev), 0.1); set(v.wide.gain, w, 0.08); set(v.side.gain, 1 - w, 0.08);
  const k = 1 / Math.max(1, d), p = v.p;   // only the direction matters to it; the ears look down its -z
  if (p.positionX) { set(p.positionX, r[0] * k, 0.03); set(p.positionY, r[1] * k, 0.03); set(p.positionZ, -r[2] * k, 0.03); } else p.setPosition(r[0] * k, r[1] * k, -r[2] * k);
}
// a sound that goes on: call it every frame you want it. o as for a voice, and vol, rate, shape [filter type, Hz, Q]
function spaceLoop(key, name, x, y, z, o) {
  const c = audio.ctx, t = c.currentTime; let L = space.loops.get(key);
  if (!L) {
    if (space.loops.size >= SPACE_LOOPS) return;
    const v = spaceVoice(x, y, z, 1e9, o); if (!v) return;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = smp(name); s.loop = true; const sh = o.shape || ['lowpass', 5000, 0.3]; f.type = sh[0]; f.frequency.value = sh[1]; f.Q.value = sh[2]; g.gain.value = 0;
    s.connect(f).connect(g).connect(v.in); s.start(0, Math.random() * s.buffer.duration); L = { v, s, f, g }; space.loops.set(key, L);
  }
  L.seen = true; L.v.x = x; L.v.y = y; L.v.z = z;
  L.g.gain.setTargetAtTime(o.vol, t, 0.3); L.s.playbackRate.setTargetAtTime((o.rate || 1) * (o.still ? 1 : L.v.rate), t, 0.06);
}
// once a frame, after the scene has asked for its loops
function spaceStep(dt) {
  const c = audio.ctx, t = c.currentTime;
  for (const [k, L] of space.loops) { if (!L.seen || L.v.d > L.v.o.max * 1.05) { L.g.gain.setTargetAtTime(0, t, 0.25); L.s.stop(t + 1.5); L.v.end = t + 1.6; space.loops.delete(k); } L.seen = false; }
  for (let i = space.list.length - 1; i >= 0; i--) { const v = space.list[i]; if (t > v.end) { for (const n of [v.in, v.f, v.g, v.side, v.p, v.wide, v.e]) n.disconnect(); space.list.splice(i, 1); } else spaceSet(v, t, dt, false); }
}
function spaceMode(m) { space.mode = m; for (const v of space.list) v.p.panningModel = m === '3d' ? 'HRTF' : 'equalpower'; }
// the ears: at the pilot, or at the camera when it is off on its own (photo mode, someone's shot, the rocket)
function spaceEar(px, py, pz, cx, cy, cz, fx, fy, fz) {
  const E = space.ear, far = Math.hypot(cx - px, cy - py, cz - pz) > 60;
  E.x = far ? cx : px; E.y = far ? cy : py + 0.5; E.z = far ? cz : pz; E.fx = fx; E.fy = fy; E.fz = fz;
}

// ---- where things are ----
// the nearest running water: [x, y, z, half its width], or null
function streamAt(px, pz, w) {
  let b = null, bd = 260; const S = w >= 3 ? SITES[w - 3] : null, see = (x, z, hw) => { const d = Math.max(0, Math.hypot(x - px, z - pz) - hw); if (d < bd) { bd = d; b = [x, drawnHeight(x, z) + 0.5, z, hw]; } };
  if (S && S.root) for (const p of S.root.stream) see(p[0], p[2], 3);
  const line = (X, hw, ok) => { for (let s = -240; s <= 240; s += 20) if (!ok || ok(X(pz + s), pz + s)) see(X(pz + s), pz + s, hw); };
  if (w === 0 && pz > 600 && pz < 9000) line(riverX, 12); else if (w <= 1) line(q => routeRiverX(q, w), w ? RAFT_HALF : 10);
  if (S && S.p[2][0] > 0) line(q => S.cx + siteRiverX(S, q - S.cz), S.p[2][0], S.dem ? (x, z) => siteWater(x, z) : null);
  return b;
}
// the waterfalls in earshot, nearest first: the monsoon's own (env.js) and Dudhsagar
function fallsAt(px, pz, w) {
  const L = [], S = w >= 3 ? SITES[w - 3] : null;
  if (season.green > 0.5) for (let i = 0; i < falls.n; i++) L.push([falls.x[i], falls.bot[i] + 2, falls.z[i], 0.2, 900, 45]);
  if (S && S.m === 17) { const bot = fallsLine(S)[1]; L.push([S.cx + bot, terrainHeight(S.cx + bot, S.cz) + 10, S.cz, 0.5, 3500, 110]); }
  return L.map(f => [Math.hypot(f[0] - px, f[2] - pz), f]).filter(q => q[0] < q[1][4]).sort((a, b) => a[0] - b[0]).slice(0, 2).map(q => q[1]);
}
// the temples in earshot: [x, y, z, how far]
function bellsAt(px, pz, kailash) {
  const L = []; for (const p of PLACES) if (p.holy && Math.abs(p.x - px) < 3000 && Math.abs(p.z - pz) < 3000) { const d = Math.hypot(p.x - px, p.z - pz); if (d < 3000) L.push([p.x, terrainHeight(p.x, p.z) + 8, p.z, d]); }
  if (kailash > 0.3 && !L.length) L.push([KAILASH.x, terrainHeight(KAILASH.x, KAILASH.z - 2200) + 10, KAILASH.z - 2200, 2000]);   // below the south face
  return L.sort((a, b) => a[3] - b[3]);
}

// ---- the shuttle helicopter: by day in fair weather one comes in from far off, flies a round of the helipad and goes away
// again, then the sky is quiet for a few minutes ----
const SHUT_R = 800, SHUT_D = 105, SHUT_V = 50, SHUT_RING = 48, SHUT_LEG = 57, SHUT_EVERY = 520;   // ring radius, metres between path points, m/s, points round and on each leg, seconds from one visit to the next
const shuttle = { on: false, hub: -1, px: 0, py: 0, pz: 0, heading: 0, pitch: 0, roll: 0 };
// in on a straight line, once round, and out on the other: [x, height, z] every SHUT_D metres, well clear of the ground with no sharp climbs
function shuttlePath(h) {
  if (h.path) return h.path;
  const P = [], n = SHUT_RING, at = a => [h.x + Math.cos(a) * SHUT_R, h.z + Math.sin(a) * SHUT_R];
  for (let i = SHUT_LEG; i > 0; i--) P.push([h.x + SHUT_R, 0, h.z - i * SHUT_D]);              // heading +z, onto the ring at its +x side
  for (let i = 0; i <= n; i++) { const q = at(i / n * Math.PI * 2); P.push([q[0], 0, q[1]]); }
  for (let i = 1; i <= SHUT_LEG; i++) P.push([h.x + SHUT_R, 0, h.z + i * SHUT_D]);
  const raw = P.map((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = (b[2] - a[2]) / l, nz = -(b[0] - a[0]) / l; let m = -1e9; for (const r of [-90, 0, 90]) for (const s of [0, 0.5]) m = Math.max(m, terrainHeight(q[0] + nx * r + (b[0] - q[0]) * s, q[2] + nz * r + (b[2] - q[2]) * s)); return m + 120; });
  for (let i = 0; i < P.length; i++) { let y = -1e9; for (let j = 0; j < P.length; j++) y = Math.max(y, raw[j] - Math.abs(i - j) * 17); P[i][1] = y; }   // at most 17 m up or down in 105 m
  return h.path = P;
}
function shuttleStep(g, time, fair) {
  const far = i => Math.hypot(HUBS[i].x - g.px, HUBS[i].z - g.pz); let b = shuttle.hub;
  if (b < 0 || far(b) > 4200 || (!shuttle.on && far(b) > 3000)) { b = -1; let bd = 3000; for (let i = 0; i < HUBS.length; i++) if (HUBS[i].kind === HUB.HELI && far(i) < bd) { bd = far(i); b = i; } }   // it stays with its helipad until you are well away
  shuttle.hub = b; shuttle.on = false; if (b < 0 || !fair) return false;
  const P = shuttlePath(HUBS[b]), u = (((time + b * 97 + 60) % SHUT_EVERY) + SHUT_EVERY) % SHUT_EVERY * SHUT_V / SHUT_D, i = Math.floor(u), f = u - i; if (i >= P.length - 1) return false;
  const q = k => P[Math.max(0, Math.min(P.length - 1, i + k))], p0 = q(-1), p1 = q(0), p2 = q(1), p3 = q(2);
  const c = k => p1[k] + 0.5 * f * (p2[k] - p0[k] + f * (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k] + f * (3 * (p1[k] - p2[k]) + p3[k] - p0[k])));   // a smooth curve through the points
  const v = k => 0.5 * (p2[k] - p0[k] + f * (2 * (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) + 3 * f * (3 * (p1[k] - p2[k]) + p3[k] - p0[k])));
  shuttle.on = true; shuttle.px = c(0); shuttle.py = c(1); shuttle.pz = c(2);
  const d = Math.hypot(shuttle.px - g.px, shuttle.pz - g.pz), dy = g.py - shuttle.py;
  if (d < 450) shuttle.py += Math.max(0, dy + 70) * (1 - smoothstep(180, 450, d)) * (1 - smoothstep(60, 220, dy));   // it always passes above you
  shuttle.heading = Math.atan2(v(0), v(2)); shuttle.pitch = -0.06;
  shuttle.roll = 0.28 * smoothstep(SHUT_LEG - 3, SHUT_LEG + 2, u) * (1 - smoothstep(SHUT_LEG + SHUT_RING - 2, SHUT_LEG + SHUT_RING + 3, u));
  if (v(0) * (p3[2] - p1[2]) - v(2) * (p3[0] - p1[0]) < 0) shuttle.roll = -shuttle.roll;   // into the turn
  return true;
}
