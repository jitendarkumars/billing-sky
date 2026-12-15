// ---- ground gameplay: a coin trail for walking and every vehicle, train halts and the Baijnath terminus,
// the raft run's finish at Rishikesh under Lakshman Jhula, and a task at each destination ----
const PK_N = 20;
const pk = {
  x: new Float64Array(PK_N), y: new Float64Array(PK_N), z: new Float64Array(PK_N),
  alive: new Uint8Array(PK_N), task: new Uint8Array(PK_N),
};
// halts along the toy-train line (x positions are set in questInit, after the rail is laid)
const HALTS = [{ name: 'Ahju', x: 0 }, { name: 'Paprola', x: 0 }, { name: 'Baijnath Mandir', x: 0, end: true }];
const JHULA_Z = Math.round(valPlace('Laxman Jhula')[1]), GHAT_Z = Math.round(valPlace('Rishikesh')[1]);   // at their true spots on the real Ganga
const quest = {
  task: 0,        // 0 none · 1 ring the Baijnath bells · 2 light the aarti diyas
  left: 0, timer: 0, halts: 0, missed: 0, trainDone: false, raftDone: false, jhula: false,
  hint: '', side: 1, coinCombo: 0, comboT: 0,
};
function questInit() {
  HALTS[0].x = STATION.x + 950; HALTS[1].x = STATION.x + 1900; HALTS[2].x = RAIL_X1 - 40;
}
questInit();
function questReset() {
  quest.task = 0; quest.left = 0; quest.timer = 0; quest.halts = 0; quest.missed = 0;
  quest.trainDone = false; quest.raftDone = false; quest.jhula = false; quest.hint = ''; quest.coinCombo = 0; quest.comboT = 0;
  pk.alive.fill(0); journeyReset();
}

// where the next coin goes, for the way you are travelling now; returns false if no trail in this mode
const _pp = new Float64Array(3);
function trailSpot(g, rnd) {
  const f = (35 + rnd() * 140) * (g.state === 'vehicle' && g.veh === VEH.PLANE ? 5 : 1);
  if (g.state === 'vehicle' && g.veh === VEH.TRAIN) {
    const dir = g.vspd < -0.5 ? -1 : 1, x = Math.max(RAIL_X0, Math.min(RAIL_X1, g.tx + dir * f));
    _pp[0] = x; _pp[2] = railZ(x); _pp[1] = railY(x) + 2.4 + (rnd() < 0.3 ? 2.5 : 0); return true;
  }
  if (g.state === 'vehicle' && g.veh === VEH.RAFT) {
    const z = Math.max(RAFT_Z0 + 60, g.pz - f);
    _pp[2] = z; _pp[0] = raftRiverX(z) + (rnd() * 2 - 1) * (RAFT_HALF - 1.5); _pp[1] = waterY(raftRiverX(z), z) + 1.6; return true;
  }
  const fx = Math.sin(g.heading), fz = Math.cos(g.heading), l = (rnd() - 0.5) * (g.state === 'walking' ? 30 : 24);
  const d = g.state === 'walking' ? f * 0.35 + 8 : f;
  const x = g.px + fx * d + fz * l, z = g.pz + fz * d - fx * l;
  if (g.state === 'vehicle' && g.veh === VEH.SKATE && iceAt(x, z) < 0) return false;
  _pp[0] = x; _pp[2] = z;
  if (g.state === 'vehicle' && g.veh === VEH.BOAT) { if (!waterAt(x, z)) return false; _pp[1] = drawnHeight(x, z) + 1.5; return true; }   // over the water
  _pp[1] = g.state === 'vehicle' && (g.veh === VEH.HELI || g.veh === VEH.JET || g.veh === VEH.PLANE && g.planeAir > 0) ? Math.max(drawnHeight(x, z) + 4, g.py + (rnd() - 0.5) * 24) : drawnHeight(x, z) + 1.3;
  return true;
}
function pickupRadius(g) {
  if (g.state === 'walking') return 2.4;
  if (g.veh === VEH.PLANE) return 26;
  if (g.veh === VEH.HELI) return 9;
  if (g.veh === VEH.TRAIN || g.veh === VEH.JET || g.veh === VEH.BOAT) return 6;
  if (g.veh === VEH.RAFT) return 4.2;
  return 3.8;
}
// spread task items over a patch of ground
function spawnTask(kind, cx, cz, n, spread) {
  pk.alive.fill(0);
  const rnd = run.rng || Math.random;
  for (let i = 0; i < n && i < PK_N; i++) {
    const a = i / n * 6.283 + rnd() * 0.5, d = spread * (0.4 + rnd() * 0.6);
    const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
    pk.x[i] = x; pk.z[i] = z; pk.y[i] = drawnHeight(x, z) + 1.0; pk.alive[i] = 1; pk.task[i] = kind;
  }
  quest.task = kind; quest.left = Math.min(n, PK_N); quest.timer = kind === 1 ? 75 : 100;
}

function questStep(g, r, dt) {
  const onGround = g.state === 'walking' || g.state === 'vehicle';
  const jh = journeyStep(g, r, dt);
  if (!onGround) { if (!quest.task) pk.alive.fill(0); quest.hint = ''; return; }
  const rnd = r.rng || Math.random;
  quest.comboT -= dt; if (quest.comboT <= 0) quest.coinCombo = 0;
  // collect
  const R = pickupRadius(g);
  for (let i = 0; i < PK_N; i++) {
    if (!pk.alive[i]) continue;
    const dx = pk.x[i] - g.px, dy = pk.y[i] - g.py, dz = pk.z[i] - g.pz;
    const d2 = dx * dx + dy * dy * 0.5 + dz * dz;
    if (d2 < R * R) {
      pk.alive[i] = 0;
      if (pk.task[i]) {
        quest.left--;
        award(r, 200, quest.task === 1 ? 'Bell rung · ' + quest.left + ' to go' : 'Diya lit · ' + quest.left + ' to go');
        r.ev |= EV.SHRINE; r.coins += 2;
        spray(r, 14, pk.x[i], pk.y[i], pk.z[i], 5, 4, 1, 0.7, 0.2, 0.35, 3); flashFx(r, 0.3, 1, 0.75, 0.3);
      } else {
        quest.coinCombo = Math.min(quest.coinCombo + 1, 10); quest.comboT = 3;
        award(r, 40 * quest.coinCombo, 'Coin ×' + quest.coinCombo); r.coins++; r.ev |= EV.RING;
        spray(r, 6, pk.x[i], pk.y[i], pk.z[i], 4, 3, 1, 0.85, 0.3, 0.25, 4);
      }
      continue;
    }
    // a coin within reach comes to you
    if (!pk.task[i] && d2 < R * R * 6) { const q = 1 - Math.exp(-dt * 9); pk.x[i] -= dx * q; pk.y[i] -= dy * q; pk.z[i] -= dz * q; continue; }
    // trail coins left far behind are recycled ahead
    const far = g.veh === VEH.PLANE && g.state === 'vehicle' ? 1100 : 260;
    if (!pk.task[i] && dx * dx + dz * dz > far * far) pk.alive[i] = 0;
    else if (!pk.task[i]) { const fx = Math.sin(g.heading), fz = Math.cos(g.heading); if (dx * fx + dz * fz < -40) pk.alive[i] = 0; }
  }
  // task timer
  if (quest.task) {
    quest.timer -= dt;
    if (quest.left <= 0) {
      if (quest.task === 1) { award(r, 1500, 'All bells rung at Baijnath · Har Har Mahadev'); }
      else { award(r, 2000, 'Ganga aarti lit at Rishikesh'); }
      r.ev |= EV.PLACE; r.coins += 20; flashFx(r, 0.6, 1, 0.8, 0.4); quest.task = 0;
    } else if (quest.timer <= 0) {
      award(r, 0, quest.task === 1 ? 'The bells fell silent — out of time' : 'The aarti ended — out of time'); r.ev |= EV.MISS;
      quest.task = 0; pk.alive.fill(0);
    }
    quest.hint = (quest.task === 1 ? '🔔 Ring the temple bells: ' : quest.task === 2 ? '🪔 Light the diyas on the ghat: ' : '') + (quest.task ? quest.left + ' left · ' + Math.ceil(quest.timer) + ' s' : '');
  } else {
    // keep a trail of coins out ahead (fewer on foot)
    const want = g.state === 'walking' ? 8 : 12;
    let n = 0; for (let i = 0; i < PK_N; i++) n += pk.alive[i];
    for (let i = 0; i < PK_N && n < want; i++) if (!pk.alive[i] && trailSpot(g, rnd)) { pk.x[i] = _pp[0]; pk.y[i] = _pp[1]; pk.z[i] = _pp[2]; pk.alive[i] = 1; pk.task[i] = 0; n++; }
    quest.hint = '';
  }
  // the toy train: stop at each halt, run through to Baijnath
  if (g.state === 'vehicle' && g.veh === VEH.TRAIN) {
    let next = -1;
    for (let h = 0; h < HALTS.length; h++) if (!(quest.halts & (1 << h)) && !(quest.missed & (1 << h))) { next = h; break; }
    if (next >= 0) {
      const H = HALTS[next], d = H.x - g.tx;
      if (Math.abs(d) < 14 && Math.abs(g.vspd) < 0.8) {
        quest.halts |= 1 << next;
        if (H.end) {
          award(r, 1000, 'Baijnath Mandir — end of the line'); r.ev |= EV.PLACE; quest.trainDone = true;
          spawnTask(1, H.x, railZ(H.x) - 40, 3, 22);
        } else { award(r, 400, 'Passengers boarded at ' + H.name); r.ev |= EV.GATE; r.coins += 3; }
      } else if (d < -14 && !H.end) { quest.missed |= 1 << next; award(r, 0, 'Overshot ' + H.name + ' — no passengers'); r.ev |= EV.MISS; }
      if (!quest.task) quest.hint = '🚉 Next: ' + H.name + ' ' + Math.max(0, Math.round(d)) + ' m — stop at the platform';
    } else if (!quest.task) quest.hint = quest.trainDone ? 'Step down (F) to ring the bells at the temple' : '';
  }
  // the raft: under Lakshman Jhula, then the ghat at Rishikesh
  if (g.state === 'vehicle' && g.veh === VEH.RAFT) {
    if (!quest.jhula && g.pz < JHULA_Z) { quest.jhula = true; award(r, 300, 'Under Lakshman Jhula'); r.ev |= EV.GATE; }
    if (!quest.raftDone && g.pz < GHAT_Z) {
      quest.raftDone = true; quest.side = g.roff >= 0 ? 1 : -1;
      award(r, 1000, 'Rishikesh — Triveni Ghat'); r.ev |= EV.PLACE;
      spawnTask(2, raftRiverX(GHAT_Z - 60) + quest.side * 40, GHAT_Z - 60, 7, 26);
    }
    if (!quest.task && !quest.raftDone) quest.hint = '🌊 Rishikesh ' + Math.max(0, Math.round((g.pz - GHAT_Z) / 100) / 10) + ' km downstream · collect coins, dodge boulders';
    if (quest.task === 2) quest.hint = 'Step ashore (F) · ' + quest.hint;
  }
  if (jh && !quest.task && (jr.kind === 2 || /land on/.test(jh))) quest.hint = jh;   // a ride to a place is on the map instead (taskMarks)
}

// ---- drawing: coins, task items, halts, the temple, the bridge and the ghat ----
function writeQuests(g, r, k, time) {
  for (let i = 0; i < PK_N; i++) {
    if (!pk.alive[i]) continue;
    const bob = Math.sin(time * 3 + i) * 0.25;
    const x = pk.x[i], y = pk.y[i], z = pk.z[i];
    if (pk.task[i] === 1) {   // a brass temple bell swinging from its post
      const a = Math.sin(time * 2.4 + i) * 0.16, bx = x + 0.5, t = y + 1.5, ex = bx + Math.sin(a) * 0.62, ey = t - Math.cos(a) * 0.62;
      beam(k++, x, y - 1, z, x, y + 1.75, z, 0.12, 0.12, 0.3, 0.2, 0.12); beam(k++, x - 0.1, y + 1.7, z, x + 0.62, y + 1.7, z, 0.1, 0.1, 0.3, 0.2, 0.12);
      putSolid(bx, t + 0.16, z, bx, t, z, 0.02, 0.02, 8, 1, 0, 0.5, 0.36, 0.14, 0.8); putSolid(bx, t + 0.06, z, ex, ey, z, 0.17, 0.42, 5, 1, 0, 0.86, 0.58, 0.2, 0.95, 0.25); putSolid(ex - Math.sin(a) * 0.1, ey + 0.1, z, ex, ey - 0.02, z, 0.36, 0.36, 4, 1, 0, 0.92, 0.64, 0.24, 0.95, 0.25);
      solidBall(ex + Math.sin(a) * 0.06, ey - 0.06, z, 0.07, 0.07, 0.07, 0.4, 0.28, 0.12, 0.8);
    } else if (pk.task[i] === 2) {   // a clay diya with its wick burning
      putSolid(x, y - 0.52, z, x, y - 0.3, z, 0.16, 0.34, 4, 1, 0, 0.62, 0.3, 0.16, 0.15); solidBall(x, y - 0.3, z, 0.24, 0.02, 0.24, 0.75, 0.5, 0.1, 0.9, 0.3);
      for (let p = 0; p < 3; p++) flame(x + Math.sin(time * 9 + i + p) * 0.015, y - 0.2 + p * 0.1, z, 0.12 - p * 0.028, 1.5, 0.62 - p * 0.1, 0.14, 0.95, i + p);
    } else coinAt(k++, x, y + bob * 0.5, z, g.state === 'vehicle' && g.veh === VEH.PLANE ? 5 : g.state === 'vehicle' && (g.veh === VEH.HELI || g.veh === VEH.JET) ? 1.2 : 0.5, time * 2.8 + i * 0.6);
  }
  // railway halts and the Baijnath temple
  if (g.px < 20000 && g.pz < 9000) {
    for (let h = 0; h < HALTS.length; h++) {
      const H = HALTS[h]; if (Math.abs(H.x - g.px) > 900 || Math.abs(railZ(H.x) - g.pz) > 900) continue;
      const sz = railZ(H.x) - 4, sy = railY(H.x), done = quest.halts & (1 << h);
      beam(k++, H.x - 14, sy - 0.2, sz, H.x + 14, sy - 0.2, sz, 3, 0.8, 0.7, 0.68, 0.62);                 // platform
      beam(k++, H.x, sy, sz - 1.2, H.x, sy + 3.2, sz - 1.2, 0.15, 0.15, 0.2, 0.2, 0.2);                   // sign post
      beam(k++, H.x - 1.4, sy + 3.2, sz - 1.2, H.x + 1.4, sy + 3.2, sz - 1.2, 0.1, 0.7, 0.95, 0.85, 0.2);  // name board
      sprite(k++, H.x, sy + 4.3, sz - 1.2, 0.35, done ? 0.3 : 1, done ? 1 : 0.4, 0.2, 3);                 // red until you stop, green after
      if (H.end) { // a small stone shikhara with a saffron flag
        const tx = H.x, tz = railZ(H.x) - 40, ty = drawnHeight(tx, tz);
        for (let s = 0; s < 5; s++) { const w = 9 - s * 1.7; beam(k++, tx, ty + s * 2.6 - 0.5, tz - w / 2, tx, ty + s * 2.6 - 0.5, tz + w / 2, w, 2.8, 0.82 - s * 0.03, 0.74 - s * 0.03, 0.6); }
        beam(k++, tx, ty + 13, tz, tx, ty + 18, tz, 0.1, 0.1, 0.3, 0.3, 0.3);
        beam(k++, tx, ty + 17.2, tz, tx + 2.2, ty + 17.2, tz, 0.05, 1.2, 1, 0.5, 0.1);
      }
    }
  }
  // Rishikesh: Lakshman Jhula across the river and the ghat steps
  if (g.px > 20000 && Math.abs(g.pz - JHULA_Z) < 1500) {
    const cx = raftRiverX(JHULA_Z), wy = waterY(cx, JHULA_Z), deck = wy + 14, half = 46;
    for (let s = -1; s <= 1; s += 2) {
      const tx = cx + s * half, gy = drawnHeight(tx, JHULA_Z);
      beam(k++, tx, gy - 1, JHULA_Z - 2.2, tx, deck + 9, JHULA_Z - 2.2, 1.2, 1.2, 0.85, 0.82, 0.76);   // tower legs
      beam(k++, tx, gy - 1, JHULA_Z + 2.2, tx, deck + 9, JHULA_Z + 2.2, 1.2, 1.2, 0.85, 0.82, 0.76);
      beam(k++, tx, deck + 9, JHULA_Z - 2.8, tx, deck + 9, JHULA_Z + 2.8, 1.6, 1.4, 0.75, 0.45, 0.2);   // tower cap
    }
    beam(k++, cx - half, deck, JHULA_Z, cx + half, deck, JHULA_Z, 3.2, 0.4, 0.55, 0.5, 0.45);              // deck
    for (let s = -1; s <= 1; s += 2) for (let seg = 0; seg < 6; seg++) {                                     // sagging cables
      const a = seg / 6, b = (seg + 1) / 6, xa = cx - half + a * half * 2, xb = cx - half + b * half * 2;
      const ya = deck + 9 - 8 * (1 - (2 * a - 1) * (2 * a - 1)), yb = deck + 9 - 8 * (1 - (2 * b - 1) * (2 * b - 1));
      beam(k++, xa, ya, JHULA_Z + s * 1.6, xb, yb, JHULA_Z + s * 1.6, 0.12, 0.12, 0.35, 0.35, 0.38);
    }
    // ghat: wide stone steps down to the water on both banks
    const gx = raftRiverX(GHAT_Z - 60);
    for (let s = -1; s <= 1; s += 2) for (let st = 0; st < 4; st++) {
      const x = gx + s * (RAFT_HALF + 4 + st * 4), y = waterY(gx, GHAT_Z - 60) - 0.6 + st * 0.9;
      beam(k++, x, y, GHAT_Z - 140, x, y, GHAT_Z + 20, 4, 1.4, 0.86 - st * 0.02, 0.8 - st * 0.02, 0.68);
    }
  }
  return k;
}

// ---- journeys: bike and yak ride to the next place, skis run a slalom downhill, the helicopter flies to a helipad ----
const SL_N = 8;
const jr = {
  kind: 0, x: 0, z: 0, name: '', t: 0, lastVeh: -1, place: -1,
  gx: new Float64Array(SL_N), gz: new Float64Array(SL_N), gdx: new Float64Array(SL_N), gdz: new Float64Array(SL_N),
  gate: 0, gHit: 0, combo: 0,
};
function journeyReset() { jr.kind = 0; jr.lastVeh = -1; jr.place = -1; }
// the nearest worthwhile place 1.2–9 km away, preferring ones not yet seen; helipads only for the helicopter
function pickDestination(g, r, heli) {
  let best = -1, bs = 1e9;
  for (let i = 0; i < PLACES.length; i++) {
    const P = PLACES[i];
    const d = Math.hypot(P.x - g.px, P.z - g.pz); if (d < 1200 || d > (heli ? 30000 : 9000)) continue;
    const s = d * ((r.seenA[i]) ? 2.5 : 1) * (heli && (HELIPADS.indexOf(P.name) >= 0 || P.holy) ? 0.5 : 1);
    if (s < bs) { bs = s; best = i; }
  }
  return best;
}
// lay a slalom down the fall line from (x,z)
function layoutSlalom(g) {
  let x = g.px, z = g.pz;
  for (let i = 0; i < SL_N; i++) {
    const e = 4, hx = drawnHeight(x + e, z) - drawnHeight(x - e, z), hz = drawnHeight(x, z + e) - drawnHeight(x, z - e);
    let dx = -hx, dz = -hz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (l < 0.05) { dx = Math.sin(g.heading); dz = Math.cos(g.heading); }
    x += dx * 38; z += dz * 38;
    const side = i % 2 ? 1 : -1;
    jr.gx[i] = x + dz * side * 5; jr.gz[i] = z - dx * side * 5; jr.gdx[i] = dx; jr.gdz[i] = dz;
  }
  jr.gate = 0; jr.gHit = 0; jr.combo = 0;
}
function journeyStep(g, r, dt) {
  const veh = g.state === 'vehicle' ? g.veh : 0;
  if (veh !== jr.lastVeh) {   // just got on (or off): set up the journey for this vehicle
    jr.lastVeh = veh; jr.kind = 0; jr.t = 0;
    if (veh === VEH.BIKE || veh === VEH.YAK || veh === VEH.HELI) {
      const p = pickDestination(g, r, veh === VEH.HELI);
      if (p >= 0) { jr.kind = veh === VEH.HELI ? 3 : 1; jr.place = p; jr.x = PLACES[p].x; jr.z = PLACES[p].z; jr.name = PLACES[p].name; }
    } else if (veh === VEH.SKI) { jr.kind = 2; layoutSlalom(g); }
  }
  if (!jr.kind) return '';
  jr.t += dt;
  const dx = jr.x - g.px, dz = jr.z - g.pz, d = Math.hypot(dx, dz);
  // which way: a clock bearing relative to where you face
  const rel = Math.atan2(dx, dz) - g.heading, rr = Math.atan2(Math.sin(rel), Math.cos(rel));
  const arrow = Math.abs(rr) < 0.4 ? '⬆' : Math.abs(rr) > 2.6 ? '⬇' : rr > 0 ? '⬅' : '➡';
  const km = d > 999 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m';
  if (jr.kind === 1) {
    if (d < 70) {
      const par = Math.max(60, Math.hypot(jr.x - g.px, jr.z - g.pz) / 8), bonus = Math.max(0, Math.round(1500 * (1 - jr.t / 600)));
      award(r, 1200 + bonus, 'Rode into ' + jr.name + (bonus > 0 ? ' · time bonus +' + bonus : '')); r.ev |= EV.PLACE; r.coins += 10; void par;
      r.seenA[jr.place] = 1;
      const p = pickDestination(g, r, false);
      if (p >= 0) { jr.place = p; jr.x = PLACES[p].x; jr.z = PLACES[p].z; jr.name = PLACES[p].name; jr.t = 0; } else jr.kind = 0;
    }
    return '🏁 ' + arrow + ' ' + jr.name + ' ' + km + ' · ' + Math.floor(jr.t / 60) + ':' + String(Math.floor(jr.t % 60)).padStart(2, '0');
  }
  if (jr.kind === 3) {
    const agl = g.py - drawnHeight(g.px, g.pz), sp = Math.hypot(g.hvx || 0, g.hvz || 0);
    if (d < 22 && agl < 2.6 && sp < 3) {
      award(r, 2000, 'Landed on the pad at ' + jr.name); r.ev |= EV.PLACE; r.coins += 15; r.seenA[jr.place] = 1;
      const p = pickDestination(g, r, true);
      if (p >= 0) { jr.place = p; jr.x = PLACES[p].x; jr.z = PLACES[p].z; jr.name = PLACES[p].name; jr.t = 0; } else jr.kind = 0;
    }
    return '🚁 ' + arrow + ' Helipad ' + jr.name + ' ' + km + (d < 300 ? ' · land on the H, slow and gentle' : '');
  }
  if (jr.kind === 2) {
    // gates are passed in order: crossing the gate line counts, inside 4 m of the pole on the open side is clean
    const i = jr.gate;
    if (i < SL_N) {
      const along = (g.px - jr.gx[i]) * jr.gdx[i] + (g.pz - jr.gz[i]) * jr.gdz[i];
      if (along > 0) {
        const lat = Math.hypot(g.px - jr.gx[i] - jr.gdx[i] * along, g.pz - jr.gz[i] - jr.gdz[i] * along);
        if (lat < 7) { jr.combo++; jr.gHit++; award(r, 150 * jr.combo, 'Gate ' + (i + 1) + ' ×' + jr.combo); r.ev |= EV.RING; }
        else { jr.combo = 0; award(r, -50, 'Missed gate ' + (i + 1)); r.ev |= EV.MISS; }
        jr.gate++;
      } else if (Math.hypot(g.px - jr.gx[i], g.pz - jr.gz[i]) > 160) { layoutSlalom(g); return '⛷ New slalom set below you'; }
      return '⛷ Slalom gate ' + (i + 1) + '/' + SL_N + ' ' + Math.round(Math.hypot(g.px - jr.gx[i], g.pz - jr.gz[i])) + ' m · ' + jr.gHit + ' clean';
    }
    award(r, jr.gHit * 200, 'Slalom done · ' + jr.gHit + '/' + SL_N + ' gates'); r.ev |= EV.PLACE; r.coins += jr.gHit;
    layoutSlalom(g); return '';
  }
  return '';
}
function writeJourney(g, k, time) {
  if (jr.kind === 1 || jr.kind === 3) {
    const y = drawnHeight(jr.x, jr.z), d = Math.hypot(jr.x - g.px, jr.z - g.pz);
    const col = jr.kind === 3 ? [1, 0.55, 0.15] : [0.35, 1, 0.45], pulse = 0.7 + 0.3 * Math.sin(time * 3);
    beam(k++, jr.x, y, jr.z, jr.x, y + 260, jr.z, 3 + d * 0.002, 3 + d * 0.002, col[0], col[1], col[2]);   // beacon column
    putActor(k - 1, jr.x, y, jr.z, 4, jr.x, y + 260, jr.z, 3 + d * 0.002, col[0], col[1], col[2], 2.5 * pulse, 3 + d * 0.002, 0);
    if (jr.kind === 3 && d < 1500) {      // the pad: dark disc with a white H
      beam(k++, jr.x - 10, y + 0.15, jr.z, jr.x + 10, y + 0.15, jr.z, 20, 0.3, 0.12, 0.12, 0.13);
      beam(k++, jr.x - 3, y + 0.35, jr.z - 5, jr.x - 3, y + 0.35, jr.z + 5, 1.2, 0.1, 0.95, 0.95, 0.95);
      beam(k++, jr.x + 3, y + 0.35, jr.z - 5, jr.x + 3, y + 0.35, jr.z + 5, 1.2, 0.1, 0.95, 0.95, 0.95);
      beam(k++, jr.x - 3, y + 0.35, jr.z, jr.x + 3, y + 0.35, jr.z, 1.2, 0.1, 0.95, 0.95, 0.95);
    }
  }
  if (jr.kind === 2) for (let i = jr.gate; i < SL_N; i++) {
    const x = jr.gx[i], z = jr.gz[i], y = drawnHeight(x, z), red = i % 2 ? 1 : 0;
    // pole pair across the fall line, 7 m apart; flag panel between
    const sx = jr.gdz[i] * 3.5, sz = -jr.gdx[i] * 3.5;
    for (let s = -1; s <= 1; s += 2) beam(k++, x + sx * s, y - 0.2, z + sz * s, x + sx * s, y + 2.2, z + sz * s, 0.08, 0.08, red ? 0.9 : 0.15, 0.15, red ? 0.15 : 0.9);
    beam(k++, x - sx, y + 1.9, z - sz, x + sx, y + 1.9, z + sz, 0.05, 0.5, red ? 0.95 : 0.2, 0.2, red ? 0.2 : 0.95);
  }
  return k;
}
