// ---- random encounters: small things happening in the world as you fly ----
// Every couple of minutes something turns up a few kilometres ahead, marked by a flare and a hint line:
//  · a stranded trekker waving from a ridge: spot them from the air and the crew's jeep drives out to fetch them
//  · a baraat (wedding procession) with its band and the groom on a white horse: swoop low and shower marigolds
//  · cut kites drifting down after a kite fight: catch them in the air before they reach the ground
//  · griffon vultures circling: they mark a strong thermal; climb with them
//  · Vikram, a rival pilot, challenges you to a race to a nearby landmark (no cruise; boosts allowed)
// One at a time, never close to another; each pays points and coins and is counted in the logbook.
// DOM-free (runs in node for the tests); drawing is writeEncounters(), called with the other actors.

const ENC_KINDS = ['trekker', 'baraat', 'kites', 'vultures', 'rival'];
const ENC_NAME = { trekker: '🧗 Stranded trekker', baraat: '🎺 Baraat', kites: '🪁 Cut kites', vultures: '🦅 Vultures circling', rival: '🪂 Vikram\'s race' };
const ENC_GAP = [110, 220];     // seconds between encounters
const RIVAL_V = 46;             // the rival's speed (m/s): a little under your own without cruise; boosts win it
const KITE_N = 6, VULT_N = 7, BARAAT_N = 16;
const enc = { cur: null, nextT: 70, rng: Math.random, hint: '', out: [], last: '' };

function encReset() { if (enc.cur && enc.cur.gp && enc.cur.gp.noCruiseRace) { enc.cur.gp.noCruise = false; enc.cur.gp.noCruiseRace = false; } enc.cur = null; enc.nextT = 70; enc.hint = ''; enc.out.length = 0; if (typeof crew !== 'undefined') crew.task = null; }
function encSay(t) { if (typeof crewSay === 'function') crewSay(t); }
// a spot dMin..dMax ahead (within about 50 degrees of the heading) in this world, on land; score() picks the best of a few
function encSpot(gp, dMin, dMax, maxSlope, score) {
  const w = worldOf(gp.px, gp.pz), R = enc.rng;
  let best = null, bs = -1e9;
  for (let i = 0; i < 18; i++) {
    const a = gp.heading + (R() - 0.5) * 1.75, d = dMin + R() * (dMax - dMin), x = gp.px + Math.sin(a) * d, z = gp.pz + Math.cos(a) * d;
    if (worldOf(x, z) !== w || (typeof waterAt === 'function' && waterAt(x, z)) || groundSlope(x, z) > maxSlope) continue;
    const y = drawnHeight(x, z); if (!Number.isFinite(y)) continue;
    const s = score ? score(x, z, y) : 0;
    if (s > bs) { bs = s; best = { x, z, y }; }
  }
  return best;
}
// the nearest gentle ground (a jeep can drive it) within 500 m of a spot on a ridge
function encDrivable(x, z) {
  if (groundSlope(x, z) < 0.3) return { x, z };
  let best = { x, z }, bd = 1e9;
  for (let r = 40; r <= 500; r += 40) for (let a = 0; a < 12; a++) {
    const px = x + Math.cos(a * 0.5236) * r, pz = z + Math.sin(a * 0.5236) * r;
    if (groundSlope(px, pz) < 0.3 && !(typeof waterAt === 'function' && waterAt(px, pz)) && r < bd) { bd = r; best = { x: px, z: pz }; }
  }
  return best;
}
// a named place 3-7 km ahead in this world: the rival's finish line
function encRaceTarget(gp) {
  const w = worldOf(gp.px, gp.pz), fx = Math.sin(gp.heading), fz = Math.cos(gp.heading);
  let best = null, bd = 1e9;
  for (const p of PLACES) {
    if (p.x === undefined || worldOf(p.x, p.z) !== w) continue;
    const dx = p.x - gp.px, dz = p.z - gp.pz, d = Math.hypot(dx, dz);
    if (d < 3000 || d > 7000 || (dx * fx + dz * fz) / d < 0.5) continue;
    if (Math.abs(d - 4500) < bd) { bd = Math.abs(d - 4500); best = p; }
  }
  return best;
}
function encStart(gp, kind) {
  const R = enc.rng;
  let e = null;
  if (kind === 'trekker') {   // high ground: a ridge or shoulder
    const s = encSpot(gp, 1600, 3200, 1.2, (x, z, y) => y); if (!s) return null;
    e = { kind, x: s.x, z: s.z, y: s.y, life: 330, spotted: false };
    encSay('A trekker has been waving an orange cloth on a ridge ahead. Can you spot them from up there?');
  } else if (kind === 'baraat') {   // gentle ground, the procession walks slowly along it
    const s = encSpot(gp, 1400, 2800, 0.25, (x, z, y) => -groundSlope(x, z)); if (!s) return null;
    const a = R() * 6.283;
    e = { kind, x: s.x, z: s.z, y: s.y, life: 260, dx: Math.sin(a), dz: Math.cos(a), walked: 0, showered: false, dance: 0 };
    encSay('There\'s a baraat on the road ahead · band, dhol and the groom on a white horse. Swoop low and shower them with marigolds!');
  } else if (kind === 'kites') {
    const s = encSpot(gp, 1200, 2400, 2, null); if (!s) return null;
    const ks = [];
    for (let i = 0; i < KITE_N; i++) {
      const a = R() * 6.283, d = 40 + R() * 160;
      ks.push({ x: s.x + Math.cos(a) * d, z: s.z + Math.sin(a) * d, y: s.y + 140 + R() * 90, vx: (R() - 0.5) * 3, vz: (R() - 0.5) * 3, ph: R() * 6.283, c: i % 5, alive: 1 });
    }
    e = { kind, x: s.x, z: s.z, y: s.y, life: 240, ks, got: 0 };
    encSay('Kite fight over the village ahead · ' + KITE_N + ' cut kites are drifting down. Catch them before they land!');
  } else if (kind === 'vultures') {
    const s = encSpot(gp, 1200, 2600, 2, null); if (!s) return null;
    e = { kind, x: s.x, z: s.z, y: s.y, life: 240, gain: 0, top: s.y + 650, ph: R() * 6.283 };
    encSay('Griffon vultures circling ahead · birds like that only circle in a good thermal. Go and climb with them!');
  } else if (kind === 'rival') {
    if ((gp.state !== 'flying') || gp.py - terrainHeight(gp.px, gp.pz) < 150) return null;
    const P = encRaceTarget(gp); if (!P) return null;
    const rx = Math.cos(gp.heading), rz = -Math.sin(gp.heading);
    e = { kind, x: P.x, z: P.z, y: drawnHeight(P.x, P.z), life: 320, goal: P.name, count: 3, racing: false, gp,
      rv: { px: gp.px + rx * 45, py: gp.py, pz: gp.pz + rz * 45, heading: gp.heading, roll: 0, state: 'flying' } };
    encSay('Vikram here, on your right! First to ' + P.name + ' buys the chai. No cruise, boosts allowed. 3… 2… 1…');
  }
  if (!e) return null;
  e.t = 0; e.state = 'open'; enc.cur = e; enc.last = kind;
  return e;
}
function encEnd(e, ok, r, pts, coins, text) {
  e.state = ok ? 'done' : 'fail'; e.endT = 0;
  if (r && pts) { award(r, pts, text); r.coins += coins || 0; r.ev |= EV.GATE; }
  if (ok) enc.out.push('enc:' + e.kind);
  if (e.gp && e.gp.noCruiseRace) { e.gp.noCruise = false; e.gp.noCruiseRace = false; }
  if (typeof crew !== 'undefined' && crew.task && crew.task.e === e) crew.task = null;
}
// extra lift in the vultures' thermal (m/s), added in gliderStep like a storm's
function encLift(x, y, z) {
  const e = enc.cur; if (!e || e.kind !== 'vultures' || e.state === 'fail') return 0;
  const d2 = (x - e.x) * (x - e.x) + (z - e.z) * (z - e.z);
  if (d2 > 430 * 430 || y > e.top) return 0;
  return 8 * (1 - smoothstep(300, 430, Math.sqrt(d2))) * Math.min(1, (e.top - y) / 120);   // a strong, wide column: a glider at speed circles ~440 m across
}

function encStep(gp, r, dt) {
  enc.hint = '';
  const busyTravel = (typeof ride !== 'undefined' && ride.on) || (typeof yj !== 'undefined' && yj.on) || (gp.state === 'vehicle' && gp.veh >= VEH.PLANE);
  let e = enc.cur;
  if (!e) {
    if (busyTravel || gp.state !== 'flying') return;
    enc.nextT -= dt;
    if (enc.nextT > 0) return;
    enc.nextT = ENC_GAP[0] + enc.rng() * (ENC_GAP[1] - ENC_GAP[0]);
    const pool = ENC_KINDS.filter(k => k !== enc.last);
    for (let i = 0; i < 3 && !enc.cur; i++) encStart(gp, pool[(enc.rng() * pool.length) | 0]);
    return;
  }
  e.t += dt;
  if (e.state !== 'open') { e.endT += dt; if (e.endT > (e.kind === 'baraat' ? 25 : 6)) enc.cur = null; return; }
  const dx = e.x - gp.px, dz = e.z - gp.pz, d = Math.hypot(dx, dz);
  if (worldOf(gp.px, gp.pz) !== worldOf(e.x, e.z) || d > 9000 || e.t > e.life) { encEnd(e, false); if (e.t > e.life && e.kind !== 'rival') encSay(e.kind === 'trekker' ? 'Another team found the trekker. Next time!' : ''); return; }
  const where = (d / 1000).toFixed(1) + ' km ' + compass8(Math.atan2(dx, dz));
  if (e.kind === 'trekker') {
    if (!e.spotted) {
      enc.hint = ENC_NAME.trekker + ' · ' + where + ' · fly over them to spot';
      if (d < 320 && gp.py - e.y < 650) {
        e.spotted = true; e.life = e.t + 480;   // time for the jeep to get there
        const crewHere = typeof crew !== 'undefined' && crew.on && crew.mode === 'ai' && crew.world === worldOf(gp.px, gp.pz);
        const dp = encDrivable(e.x, e.z);   // the jeep goes as far as the track allows; the crew walks up the last bit
        if (crewHere) { crew.task = { x: dp.x, z: dp.z, e, done: () => { encEnd(e, true, r, 1500, 15, '🧗 Trekker rescued by your crew'); encSay('Trekker safe in the jeep. They say thank you, and the chai is on them!'); } }; encSay('Got them! Marking it on the map, we\'re driving out now.'); }
        else { encEnd(e, true, r, 800, 8, '🧗 Trekker spotted · rescue team alerted'); }
      }
    } else enc.hint = '🚙 The crew is driving to the trekker · ' + (typeof crew !== 'undefined' ? (Math.hypot(crew.px - e.x, crew.pz - e.z) / 1000).toFixed(1) + ' km to go' : '');
    if (gp.state === 'walking' && d < 14) { encEnd(e, true, r, 1800, 18, '🧗 You walked the trekker down yourself'); encSay('Legend. You walked them down!'); }
  } else if (e.kind === 'baraat') {
    const sp = e.dance > 0 ? 0.4 : 1.3, nx = e.x + e.dx * sp * dt, nz = e.z + e.dz * sp * dt;
    if (groundSlope(nx, nz) < 0.35 && !(typeof waterAt === 'function' && waterAt(nx, nz)) && lifeY(nx, nz) <= standY(e.x, e.z) + 0.9) { e.x = nx; e.z = nz; e.y = standY(nx, nz); } else { e.dx = -e.dx; e.dz = -e.dz; }
    e.dance = Math.max(0, e.dance - dt);
    enc.hint = ENC_NAME.baraat + ' · ' + where + ' · swoop low over it (under 150 m)';
    if (gp.state === 'flying' && d < 80 && gp.py - e.y < 150) {
      e.showered = true; e.dance = 20;
      spray(r, 44, gp.px, gp.py - 2, gp.pz, 6, 0.5, 1, 0.55, 0.05, 0.5, 4);
      encEnd(e, true, r, 900, 10, '🌼 Marigolds for the baraat! The dhol gets louder');
    }
  } else if (e.kind === 'kites') {
    let left = 0;
    for (const k of e.ks) {
      if (!k.alive) continue;
      k.ph += dt;
      k.x += (WIND.x + k.vx + Math.sin(k.ph * 0.9) * 1.5) * dt; k.z += (WIND.z + k.vz + Math.cos(k.ph * 0.7) * 1.5) * dt; k.y -= 1.2 * dt;
      if (k.y < drawnHeight(k.x, k.z) + 1) { k.alive = 0; continue; }
      if (gp.state === 'flying' && Math.hypot(k.x - gp.px, k.y - gp.py, k.z - gp.pz) < 16) { k.alive = 0; e.got++; award(r, 150, '🪁 Caught a kite · ' + e.got + ' / ' + KITE_N); r.coins += 2; r.ev |= EV.RING; continue; }
      left++;
    }
    enc.hint = ENC_NAME.kites + ' · ' + e.got + ' / ' + KITE_N + ' caught · ' + where;
    if (!left) { if (e.got >= 4) encEnd(e, true, r, 500, 5, '🪁 Kite runner! ' + e.got + ' of ' + KITE_N + ' caught'); else { encEnd(e, e.got > 0, r, 0); encSay(e.got ? 'You caught ' + e.got + '. The kids got the rest!' : 'The kids got all the kites. Next time!'); } }
  } else if (e.kind === 'vultures') {
    e.ph += dt * 0.35;
    if (d < 430 && gp.state === 'flying' && gp.vy > 0) e.gain += gp.vy * dt;
    enc.hint = ENC_NAME.vultures + ' · ' + (d < 430 ? 'climbing with them · ' + Math.round(e.gain) + ' / 250 m' : where);
    if (e.gain >= 250) encEnd(e, true, r, 700, 8, '🦅 Shared a thermal with the griffons');
  } else if (e.kind === 'rival') {
    const v = e.rv;
    if (!e.racing) {
      e.count -= dt; enc.hint = '🏁 Race to ' + e.goal + ' in ' + Math.max(1, Math.ceil(e.count));
      v.px += Math.sin(v.heading) * 20 * dt; v.pz += Math.cos(v.heading) * 20 * dt;
      if (e.count <= 0) { e.racing = true; e.t0 = e.t; if (gp.state === 'flying') { gp.noCruise = true; gp.noCruiseRace = true; } }
    } else {
      // the rival flies a straight line to the goal, a steady 120 m over the ground
      const hx = e.x - v.px, hz = e.z - v.pz, h = Math.atan2(hx, hz);
      let dh = h - v.heading; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
      v.heading += Math.max(-0.5, Math.min(0.5, dh)) * dt; v.roll = Math.max(-0.5, Math.min(0.5, -dh));
      v.px += Math.sin(v.heading) * RIVAL_V * dt; v.pz += Math.cos(v.heading) * RIVAL_V * dt;
      v.py += (terrainHeight(v.px, v.pz) + 120 - v.py) * Math.min(1, dt * 0.5);
      const dv = Math.hypot(e.x - v.px, e.z - v.pz), lead = dv - d;
      enc.hint = '🏁 Race to ' + e.goal + ' · ' + (d / 1000).toFixed(1) + ' km · Vikram is ' + Math.abs(lead / 1000).toFixed(1) + ' km ' + (lead > 0 ? 'behind' : 'ahead');
      if (gp.state !== 'flying') { encEnd(e, false, r, 0); encSay('Out of the race? Better luck next time, yaar!'); }
      else if (d < 300) { encEnd(e, true, r, 2000, 25, '🏁 You beat Vikram to ' + e.goal + ' in ' + Math.round(e.t - e.t0) + ' s'); encSay('Arre, you were fast today! Chai is on me.'); }
      else if (dv < 300) { encEnd(e, false, r, 200, 0, '🏁 Vikram got to ' + e.goal + ' first'); encSay('Ha! I win this one. Rematch soon?'); }
    }
  }
}

// ---- drawing ----
const ENC_WHO = [{ head: 'head', low: [0.22, 0.2, 0.18] }, { head: 'headw', skirt: 'skirt', low: [0.7, 0.15, 0.3] }, { head: 'headcap', cap: [0.95, 0.5, 0.1], low: [0.9, 0.88, 0.82] }, { head: 'headw', skirt: 'skirt', low: [0.15, 0.4, 0.55] }];
// a person in a coloured top; o: what else they wear and how they move (bodies.js) (ph, gait, arms)
function encPerson(x, z, h, cr, cg, cb, bob, o) {
  o = o || ENC_WHO[0];
  person({ head: o.head, top: [cr, cg, cb], low: o.low, cap: o.cap, skirt: o.skirt || '', shawl: o.shawl }, x, standY(x, z) + bob, z, h, o.ph || 0, o.gait || 0, 1, 0, 0, o.arms);
}
const ENC_COL = [[0.95, 0.1, 0.35], [1, 0.75, 0.05], [0.1, 0.55, 0.95], [0.2, 0.8, 0.3], [0.95, 0.4, 0.05]];
function writeEncounters(gp, k, time) {
  const e = enc.cur; if (!e) return k;
  const near = Math.hypot(e.x - camX, e.z - camZ) < 4000;
  // the flare: a glowing marker over the spot until it is dealt with
  if (e.state === 'open' && e.kind !== 'rival' && e.kind !== 'kites') {
    const top = e.y + (e.kind === 'vultures' ? 120 : 45);
    sprite(k++, e.x, top + Math.sin(time * 3) * 2, e.z, 4 + Math.sin(time * 6) * 0.8, 1, 0.45, 0.1, 3);
  }
  if (!near && e.kind !== 'rival') return k;
  if (e.kind === 'trekker') {
    const wave = Math.sin(time * 6) * 0.5;
    encPerson(e.x, e.z, 0, 0.2, 0.45, 0.75, 0, { head: 'head', low: [0.35, 0.3, 0.22], arms: [0.1, 2.7 + wave * 0.5] });
    solidBall(e.x + 0.3, drawnHeight(e.x, e.z) + 2.15, e.z - 0.1 - wave * 0.5, 0.3, 0.2, 0.04, 1, 0.45, 0.05, 0.2, 0.6);   // the orange cloth in a raised hand
    solidBall(e.x - 0.6, e.y + 0.4, e.z + 0.3, 0.3, 0.35, 0.25, 0.75, 0.3, 0.12, 0.2, 0);   // rucksack
  } else if (e.kind === 'baraat') {
    const fx = e.dx, fz = e.dz, rx = fz, rz = -fx, night = typeof env !== 'undefined' && env.night > 0.4;
    for (let i = 0; i < BARAAT_N; i++) {   // two rows walking behind the horse; the band in red at the front
      const row = (i % 2) * 2 - 1, back = 4 + Math.floor(i / 2) * 1.6, x = e.x - fx * back + rx * row * 1.1, z = e.z - fz * back + rz * row * 1.1;
      const band = i < 4, bob = Math.abs(Math.sin(time * (e.dance > 0 ? 9 : 4) + i)) * (e.dance > 0 ? 0.35 : 0.08);
      const c = band ? [0.8, 0.1, 0.12] : ENC_COL[i % 5];
      const up = e.dance > 0 && !band, sw = Math.sin(time * 9 + i) * 0.3;
      encPerson(x, z, Math.atan2(fx, fz), c[0], c[1], c[2], bob, { ...(band ? { head: 'headcap', cap: [0.95, 0.75, 0.2], low: [0.95, 0.95, 0.92] } : ENC_WHO[i % 4]), ph: time * 5 + i, gait: e.dance > 0 ? 0.12 : 0.25, arms: up ? [2.5 + sw, 2.5 - sw] : band ? [1.5, 1.5] : null });
      if (night && i % 2 === 0) sprite(k++, x + rx * 0.4, drawnHeight(x, z) + 2.4, z + rz * 0.4, 0.5, 1, 0.85, 0.45, 4);   // light-bearers
    }
    // the white horse and the groom in gold with a red turban
    const hd = Math.atan2(fx, fz), hy = drawnHeight(e.x, e.z);
    beast('ass', e.x, hy, e.z, hd, time * 5, e.dance > 0 ? 0.1 : 0.3, 0, [0.96, 0.95, 0.92], 1.18, time, tiltAt(e.x, e.z, hd, 0.5));
    const gb = { head: 'headcap', top: [0.95, 0.75, 0.25], low: [0.95, 0.92, 0.85], cap: [0.85, 0.1, 0.1], shawl: [0.8, 0.12, 0.15] }, seat = hy + 1.42 - 0.9;
    rider(gb, e.x - fx * 0.05, seat, e.z - fz * 0.05, hd);
  } else if (e.kind === 'kites') {
    for (const kt of e.ks) {
      if (!kt.alive) continue;
      const c = ENC_COL[kt.c], sw = Math.sin(time * 2 + kt.ph) * 0.4;
      solidBall(kt.x, kt.y, kt.z, 0.75, 0.75, 0.06, c[0], c[1], c[2], 0.3, 0.35);
      beam(k++, kt.x, kt.y - 0.7, kt.z, kt.x + sw, kt.y - 2.6, kt.z + sw * 0.5, 0.06, 0.06, c[0], c[1], c[2]);
      if (Math.hypot(kt.x - gp.px, kt.z - gp.pz) > 300) sprite(k++, kt.x, kt.y + 2, kt.z, 1.4, c[0], c[1], c[2], 2);   // a glint so you can find them
    }
  } else if (e.kind === 'vultures') {
    for (let i = 0; i < VULT_N; i++) {
      // each bird circles at a griffon's ~11 m/s, so the wider circles take longer (90 m: under a minute a turn)
      const rr = 90 + (i % 3) * 60, a = e.ph + i * 0.9 + time * 11 / rr, y = e.y + 160 + i * 38 + Math.min(200, e.t * 1.2);
      const x = e.x + Math.cos(a) * rr, z = e.z + Math.sin(a) * rr, tx = -Math.sin(a), tz = Math.cos(a), flap = Math.sin(time * 1.3 + i) * 0.25;
      soar(x, y, z, Math.atan2(tx, tz), 2.8, 0.32, flap * 0.35, [0.42, 0.32, 0.22]);
    }
  } else if (e.kind === 'rival') {
    if (Math.hypot(e.rv.px - camX, e.rv.pz - camZ) < 6000 && e.state === 'open') drawPilot(e.rv, [0.1, 0.45, 0.95]);
    if (e.state === 'open') sprite(k++, e.x, e.y + 60 + Math.sin(time * 3) * 2, e.z, 5, 0.3, 1, 0.45, 3);   // the finish
  }
  return k;
}
