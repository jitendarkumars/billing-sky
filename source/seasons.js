// ---- a year in India: migrations and festivals, each where it really happens (or as close as the game's worlds go) ----
// Migrations (fly with them):
//  · bar-headed geese over Ladakh: tracked geese cross the Himalaya mostly through the valleys, as high as the ground
//    under them makes them (95% of fixes below about 5,500 m), in a long V at about 18 m/s
//  · Amur falcons over Assam: in October and November up to a million roost in Nagaland and the north-east on their way
//    from Siberia and China to southern Africa; at dusk they swirl over the roost in a cloud
//  · greater flamingos over the Rann of Kutch: long pink lines low over the salt
// Festivals:
//  · Onam: the snake boats (chundan vallam, a hundred rowers each) race on Punnamada lake, as in the Nehru Trophy
//  · a camel fair outside the Pink City, as at Pushkar in Kartik: balloons rise over it at dawn
//  · Hemis Tsechu: masked cham dancers in a gompa courtyard near Leh
//  · Ganesh visarjan: idols carried out into the sea on the Mumbai seafront (Girgaon Chowpatty is the biggest)
//  · the Kumbh Mela: a tent city and the holy dip on the Ganga's ghats at Rishikesh, upriver of Haridwar
// The monsoon:
//  · a reverse waterfall on the Western Ghats: in the monsoon (July to September) gusts blowing up the scarp from the
//    Konkan catch a stream as it falls over the edge and throw it back up and over, as at Naneghat; here on the real
//    escarpment at Bhimashankar, the nearest of the game's sites
// The events are always there in the game; each says when it happens in a real year. Finishing one queues
// 'year:<id>' in bh.out for the logbook. DOM-free logic (runs in node); drawing is writeYear() ----
const YEAR = [
  { id: 'geese', icon: '🪿', name: 'Bar-headed geese', w: 'Himachal', at: 'Leh', off: [-1800, -4500], real: 'spring and autumn',
    goal: 'fly with the V for 12 s', done: 'Flew with the bar-headed geese over Ladakh' },
  { id: 'falcons', icon: '🦅', name: 'Amur falcons', w: 'Kaziranga', off: [900, 700], real: 'October and November',
    goal: 'fly through the swirling flock', done: 'Through the cloud of Amur falcons' },
  { id: 'flamingos', icon: '🦩', name: 'Greater flamingos', w: 'Rann of Kutch', off: [600, 900], real: 'the winter months',
    goal: 'fly alongside the pink line for 10 s', done: 'Flew with the flamingos over the Rann' },
  { id: 'onam', icon: '🛶', name: 'Onam snake-boat race', w: 'Kerala Backwaters', off: [0, 0], water: 1, real: 'August–September',
    goal: 'fly low along the racing boats for 8 s', done: 'Raced the chundan vallams · Onam' },
  { id: 'pushkar', icon: '🎈', name: 'Camel fair balloons', w: 'Hawa Mahal', off: [-1400, -900], real: 'Kartik (October–November), as at Pushkar',
    goal: 'touch the tops of 5 balloons', done: 'Danced with the balloons over the camel fair' },
  { id: 'hemis', icon: '🎭', name: 'Hemis Tsechu', w: 'Himachal', at: 'Leh', off: [1100, 600], real: 'June–July, the 10th day of the Tibetan 5th month',
    goal: 'on foot, E in the courtyard to watch the cham', done: 'Watched the masked cham dances' },
  { id: 'ganesh', icon: '🐘', name: 'Ganesh visarjan', w: 'Gateway of India', off: [-500, 900], water: 1, real: 'Anant Chaturdashi (September)',
    goal: 'on foot at the water\'s edge, E for the farewell', done: 'Ganpati Bappa Morya · visarjan on the seafront' },
  { id: 'kumbh', icon: '🔱', name: 'Kumbh Mela', w: 'Uttarakhand', at: 'Rishikesh', off: [0, 300], water: 1, real: 'every 12 years at each of four rivers',
    goal: 'on foot on the ghat, E for the holy dip', done: 'Took the holy dip at the Kumbh' },
  { id: 'reverse', icon: '💨', name: 'Reverse waterfall', w: 'Bhimashankar', off: [0, 0], edge: 1, real: 'the monsoon, July to September, as at Naneghat',
    goal: 'fly through the spray the wind throws back up over the edge for 2 s', done: 'Through the waterfall the monsoon blows back up the Ghats' },
];
const ssn = { ready: false, x: new Float64Array(YEAR.length), z: new Float64Array(YEAR.length), w: new Int16Array(YEAR.length),
  wx: new Float64Array(YEAR.length), wz: new Float64Array(YEAR.length),   // the shore point (water events): crowds stand here
  prog: new Float32Array(YEAR.length), done: new Uint8Array(YEAR.length), got: new Uint8Array(8), near: -1, hint: '', t: 0 };
function yearInit() {
  if (ssn.ready) return; ssn.ready = true;
  const out = [0, 0];
  YEAR.forEach((S, i) => {
    const w = WORLDS.findIndex(W => W.name === S.w); ssn.w[i] = w;
    let x, z;
    const p = S.at ? PLACES.find(q => q.name === S.at) : PLACES.find(q => q.name === S.w);
    if (p) { x = p.x; z = p.z; } else [x, z] = worldSpawn(WORLDS[w]);
    x += S.off[0]; z += S.off[1];
    if (S.water && waterNear(x, z, 2500, out)) {   // on the water, with a dry shore point beside it for the crowd
      x = out[0]; z = out[1];
      if (dryNear(x, z, 300, out)) { ssn.wx[i] = out[0]; ssn.wz[i] = out[1]; } else { ssn.wx[i] = x; ssn.wz[i] = z; }
    } else { ssn.wx[i] = x; ssn.wz[i] = z; }
    ssn.x[i] = x; ssn.z[i] = z;
    if (S.edge) {   // the reverse waterfall: the biggest drop off a top flat enough for a stream, within 3.5 km, facing west (where the monsoon comes from)
      let best = 0;
      for (let gx = -3500; gx <= 3500; gx += 100) for (let gz = -3500; gz <= 3500; gz += 100) {
        const ex = x + gx, ez = z + gz; if (gx * gx + gz * gz > 3500 * 3500 || worldOf(ex, ez) !== w || groundSlope(ex, ez) > 0.45 || stopNear(ex, ez, 80)) continue;
        const h0 = terrainHeight(ex, ez);
        for (let k = 0; k < 8; k++) {
          const a = k * Math.PI / 4, dx = Math.sin(a), dz = Math.cos(a); if (dx > -0.5) continue; const drop = h0 - terrainHeight(ex + dx * 250, ez + dz * 250);
          if (drop > best) { best = drop; ssn.x[i] = ssn.wx[i] = ex; ssn.z[i] = ssn.wz[i] = ez; ssn.ea = a; }
        }
      }
      ssn.eDrop = best;
      // how far out the face is 45 m below the edge: the spray rises in front of it, never inside the rock
      const dx = Math.sin(ssn.ea), dz = Math.cos(ssn.ea), ey = terrainHeight(ssn.x[i], ssn.z[i]);
      let fo = 0; while (fo < 300 && terrainHeight(ssn.x[i] + dx * fo, ssn.z[i] + dz * fo) > ey - 45) fo += 2;
      ssn.fo = fo;
    }
    if (S.id === 'onam') {   // the race course: the longest open stretch (60 m wide) of the lake within 3 km, boats four abreast
      const reach = (cx, cz, dx, dz) => { let n = 0; while (n < 1400 && waterAt(cx + dx * (n + 20), cz + dz * (n + 20)) && waterAt(cx + dx * (n + 20) + dz * 30, cz + dz * (n + 20) - dx * 30) && waterAt(cx + dx * (n + 20) - dz * 30, cz + dz * (n + 20) + dx * 30)) n += 20; return n; };
      let best = 0;
      for (let gx = -3000; gx <= 3000; gx += 250) for (let gz = -3000; gz <= 3000; gz += 250) {
        const cx = x + gx, cz = z + gz;
        if (!waterAt(cx, cz) || !waterAt(cx + 30, cz) || !waterAt(cx - 30, cz) || !waterAt(cx, cz + 30) || !waterAt(cx, cz - 30)) continue;
        for (let k = 0; k < 8; k++) {
          const a = k * Math.PI / 8, dx = Math.sin(a), dz = Math.cos(a), hi = reach(cx, cz, dx, dz), lo = reach(cx, cz, -dx, -dz);
          if (hi + lo > best) { best = hi + lo; ssn.cA = a; ssn.x[i] = cx + dx * (hi - lo) / 2; ssn.z[i] = cz + dz * (hi - lo) / 2; }
        }
      }
      ssn.cL = Math.max(60, best - 60);
      if (dryNear(ssn.x[i], ssn.z[i], 600, out)) { ssn.wx[i] = out[0]; ssn.wz[i] = out[1]; }
    }
  });
}
function yearReset() { yearInit(); ssn.prog.fill(0); ssn.done.fill(0); ssn.got.fill(0); ssn.hint = ''; ssn.near = -1; }
const SS = id => YEAR.findIndex(S => S.id === id);

// ---- where each thing is at time t (shared by the logic and the drawing) ----
const GEESE_N = 13, FALC_N = 46, FLAM_N = 18, BOAT_N = 4, BAL_N = 8, CHAM_N = 8, IDOL_N = 3, POS = [0, 0, 0, 0];
// the geese: a big loop round the valley at 18 m/s, 300 m over the ground; bird j of the V trails the leader
function geeseAt(i, t, j, out) {
  const R = 2600, a = t * 18 / R - (j ? Math.ceil(j / 2) * 14 / R : 0), side = j ? (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 9 : 0;
  const cx = ssn.x[i] + Math.cos(a) * R, cz = ssn.z[i] + Math.sin(a) * R, tx = -Math.sin(a), tz = Math.cos(a);
  out[0] = cx + tz * side * 0.6; out[2] = cz - tx * side * 0.6;
  out[1] = Math.max(terrainHeight(ssn.x[i] + Math.cos(t * 18 / R) * R, ssn.z[i] + Math.sin(t * 18 / R) * R) + 300, terrainHeight(out[0], out[2]) + 120);
  out[3] = Math.atan2(tx, tz); return out;
}
// the falcons: a churning cloud over the roost, low and dense at dusk, thin and high by day
function falconAt(i, t, j, out) {
  const dusk = typeof env !== 'undefined' ? Math.max(0, 1 - Math.abs(env.hour - 17.6) / 1.6) : 1;
  const a = t * (0.35 + (j % 5) * 0.05) + j * 2.4, b = t * 0.21 + j * 1.3, rr = 60 + (j % 7) * 14 + 25 * Math.sin(b);
  out[0] = ssn.x[i] + Math.cos(a) * rr + Math.sin(t * 0.13) * 60; out[2] = ssn.z[i] + Math.sin(a) * rr;
  out[1] = terrainHeight(ssn.x[i], ssn.z[i]) + 140 + (1 - dusk) * 160 + Math.sin(a * 1.7 + j) * 30 + (j % 3) * 12;
  out[3] = a + Math.PI / 2; return out;
}
// the flamingos: a line flying back and forth over the Rann, 25 m up at 14 m/s
function flamAt(i, t, j, out) {
  const L = 3000, s = (t * 14) % (2 * L), dir = s < L ? 1 : -1, u = s < L ? s : 2 * L - s;
  out[0] = ssn.x[i] - L / 2 + u - dir * j * 7; out[2] = ssn.z[i] + j * 2.5 + Math.sin(t * 0.7 + j) * 1.5;
  out[1] = terrainHeight(out[0], out[2]) + 25 + Math.sin(t * 1.1 + j * 0.7) * 1.5; out[3] = dir > 0 ? Math.PI / 2 : -Math.PI / 2; return out;
}
// the snake boats: four abreast down a 1.2 km course on the water, at about 6 m/s, then round again
function boatAt(i, t, j, out) {
  const L = Math.min(1200, ssn.cL || 600), sp = 5.6 + j * 0.25 + Math.sin(t * 0.3 + j) * 0.2, u = ((t * sp) % L) - L / 2;
  const dx = Math.sin(ssn.cA || 0), dz = Math.cos(ssn.cA || 0), side = (j - 1.5) * 12;
  out[0] = ssn.x[i] + dx * u + dz * side; out[2] = ssn.z[i] + dz * u - dx * side;
  out[1] = typeof drawnHeight === 'function' ? drawnHeight(out[0], out[2]) : 0; out[3] = ssn.cA || 0; return out;
}
// the balloons: rising after dawn, drifting slowly downwind, each on its own height
function balloonAt(i, t, j, out) {
  const up = Math.min(1, ((t * 0.02 + j * 0.13) % 1.4));
  out[0] = ssn.x[i] + (j % 4 - 1.5) * 120 + (WIND ? WIND.x : 0) * t * 0.05 % 300; out[2] = ssn.z[i] + (j >> 2) * 160 + Math.sin(t * 0.05 + j) * 40;
  out[1] = terrainHeight(out[0], out[2]) + 15 + up * (180 + j * 30); out[3] = 0; return out;
}

// the reverse waterfall's spray: drop j rises from below the edge, out over the drop, up past the top and is blown back
// in over it; the stream it came from runs to the edge from inland
const SPRAY_N = 36;
function sprayAt(i, t, j, out) {
  const u = (t * 0.3 + j * 0.6180339) % 1, dx = Math.sin(ssn.ea || 0), dz = Math.cos(ssn.ea || 0), side = Math.sin(j * 2.3) * 9, uE = 45 / 115;
  // metres out over the drop (+) or back in over the top (-): up the face, standing off it, then over the edge and inland
  const out1 = u < uE ? 15 + (ssn.fo || 0) * (1 - u / uE) : 15 - 60 * ((u - uE) / (1 - uE)) ** 2;
  out[0] = ssn.x[i] + dx * out1 + dz * side; out[2] = ssn.z[i] + dz * out1 - dx * side;
  out[1] = terrainHeight(ssn.x[i], ssn.z[i]) - 45 + u * 115 + Math.sin(t * 2 + j) * 2; out[3] = u; return out;
}

// every frame in endless mode
function yearStep(g, r, dt) {
  yearInit(); ssn.t += dt; ssn.hint = ''; ssn.near = -1;
  const w = worldOf(g.px, g.pz), t = ssn.t, fly = g.state === 'flying', foot = g.state === 'walking';
  for (let i = 0; i < YEAR.length; i++) {
    if (ssn.w[i] !== w) continue;
    const S = YEAR[i], d = Math.hypot(ssn.x[i] - g.px, ssn.z[i] - g.pz);
    if (d > (S.id === 'geese' ? 6000 : 3000)) continue;
    ssn.near = i;
    if (ssn.done[i]) { if (d < 1200) ssn.hint = S.icon + ' ' + S.name + ' · ' + S.done; continue; }
    let k = 0;
    if (S.id === 'geese' || S.id === 'flamingos') {   // fly with them: within 60 m of a bird
      let best = 1e9; const f = S.id === 'geese' ? geeseAt : flamAt, n = S.id === 'geese' ? GEESE_N : FLAM_N;
      for (let j = 0; j < n; j += 3) { f(i, t, j, POS); best = Math.min(best, Math.hypot(POS[0] - g.px, POS[1] - g.py, POS[2] - g.pz)); }
      if (fly && best < 60) ssn.prog[i] += dt;
      k = S.id === 'geese' ? 12 : 10;
      ssn.hint = S.icon + ' ' + S.name + ' · ' + (best < 60 ? 'flying with them · ' + Math.floor(ssn.prog[i]) + ' / ' + k + ' s' : S.goal + ' · ' + Math.round(best) + ' m') + ' · in a real year: ' + S.real;
      if (ssn.prog[i] >= k) yearDone(g, r, i);
    } else if (S.id === 'falcons') {
      falconAt(i, t, 0, POS);
      const dc = Math.hypot(ssn.x[i] - g.px, POS[1] - g.py, ssn.z[i] - g.pz);
      ssn.hint = S.icon + ' ' + S.name + ' · ' + S.goal + ' (' + Math.round(dc) + ' m) · they gather at dusk · ' + S.real;
      if (fly && dc < 110) yearDone(g, r, i);
    } else if (S.id === 'onam') {
      let best = 1e9; for (let j = 0; j < BOAT_N; j++) { boatAt(i, t, j, POS); best = Math.min(best, Math.hypot(POS[0] - g.px, POS[2] - g.pz)); }
      const agl = g.py - drawnHeight(g.px, g.pz);
      if (fly && best < 60 && agl < 40) ssn.prog[i] += dt;
      ssn.hint = S.icon + ' ' + S.name + ' · ' + (fly && best < 60 && agl < 40 ? 'racing them · ' + Math.floor(ssn.prog[i]) + ' / 8 s' : S.goal + (agl >= 40 && best < 60 ? ' · lower!' : ' · ' + Math.round(best) + ' m')) + ' · ' + S.real;
      if (ssn.prog[i] >= 8) yearDone(g, r, i);
    } else if (S.id === 'reverse') {   // through the column of spray over the edge
      const ey = terrainHeight(ssn.x[i], ssn.z[i]), dh = Math.hypot(ssn.x[i] - g.px, ssn.z[i] - g.pz), inS = fly && dh < 35 && g.py > ey - 30 && g.py < ey + 70;
      if (inS) ssn.prog[i] += dt;
      ssn.hint = S.icon + ' ' + S.name + ' · ' + (inS ? 'in the spray · ' + ssn.prog[i].toFixed(1) + ' / 2 s' : S.goal + ' · ' + Math.round(Math.hypot(dh, g.py - ey - 20)) + ' m') + ' · ' + S.real;
      if (ssn.prog[i] >= 2) yearDone(g, r, i);
    } else if (S.id === 'pushkar') {
      for (let j = 0; j < BAL_N; j++) {
        if (ssn.got[j]) continue;
        balloonAt(i, t, j, POS);
        if (fly && Math.hypot(POS[0] - g.px, POS[1] + 16 - g.py, POS[2] - g.pz) < 14) { ssn.got[j] = 1; ssn.prog[i]++; award(r, 150, '🎈 Balloon ' + ssn.prog[i] + ' / 5'); r.ev |= EV.RING; }
      }
      ssn.hint = S.icon + ' ' + S.name + ' · ' + S.goal + ' · ' + ssn.prog[i] + ' / 5 · ' + S.real;
      if (ssn.prog[i] >= 5) yearDone(g, r, i);
    } else {   // on foot: E at the spot (the courtyard, the water's edge, the ghat)
      const ds = Math.hypot(ssn.wx[i] - g.px, ssn.wz[i] - g.pz);
      ssn.hint = S.icon + ' ' + S.name + ' · ' + (foot && ds < 30 ? S.goal.replace(/^on foot[^,]*, /, '') : S.goal + ' · ' + Math.round(ds) + ' m') + ' · ' + S.real;
      if (foot && ds < 30 && r.interact) { r.interact = false; yearDone(g, r, i); }
    }
  }
}
function yearDone(g, r, i) {
  if (ssn.done[i]) return;
  const S = YEAR[i]; ssn.done[i] = 1;
  award(r, 1200, S.icon + ' ' + S.done); r.coins += 15; r.ev |= EV.GATE;
  if (typeof flashFx === 'function') flashFx(r, 0.35, 1, 0.85, 0.5);
  bh.out.push('year:' + S.id);
}

// ---- drawing (endless.js calls it with the other actors) ----
function flyBird(k, x, y, z, h, span, c, flap) {
  soar(x, y, z, h, span, 0, flap * 0.5, c);
  return k;
}
function yearPerson(x, z, h, c, bob, o) { encPerson(x, z, h, c[0], c[1], c[2], bob, o); }
const SS_COL = [[0.95, 0.4, 0.05], [0.85, 0.1, 0.2], [0.95, 0.8, 0.1], [0.2, 0.5, 0.9], [0.95, 0.95, 0.9], [0.4, 0.7, 0.25]];
function writeYear(g, k, time) {
  if (!ssn.ready) return k;
  const w = worldOf(g.px, g.pz), t = ssn.t;
  for (let i = 0; i < YEAR.length; i++) {
    if (ssn.w[i] !== w) continue;
    const S = YEAR[i], d = Math.hypot(ssn.x[i] - camX, ssn.z[i] - camZ);
    if (d > (S.id === 'geese' ? 7000 : 3500)) continue;
    if (S.id === 'geese') for (let j = 0; j < GEESE_N; j++) {   // pale grey, a black-barred white head
      geeseAt(i, t, j, POS); k = flyBird(k, POS[0], POS[1], POS[2], POS[3], 1.6, [0.78, 0.78, 0.76], Math.sin(time * 4 + j));
      sprite(k++, POS[0] + Math.sin(POS[3]) * 0.6, POS[1] + 0.1, POS[2] + Math.cos(POS[3]) * 0.6, 0.12, 0.95, 0.95, 0.92, 0);
    } else if (S.id === 'falcons') for (let j = 0; j < FALC_N; j++) {   // slate grey, quick wingbeats
      falconAt(i, t, j, POS); k = flyBird(k, POS[0], POS[1], POS[2], POS[3], 0.75, [0.3, 0.3, 0.34], Math.sin(time * 9 + j * 1.7));
    } else if (S.id === 'flamingos') for (let j = 0; j < FLAM_N; j++) {   // pink, neck and legs stretched out, black flight feathers
      flamAt(i, t, j, POS); const fx = Math.sin(POS[3]), fz = Math.cos(POS[3]);
      k = flyBird(k, POS[0], POS[1], POS[2], POS[3], 1.5, [0.98, 0.5, 0.58], Math.sin(time * 3.5 + j));
      beam(k++, POS[0], POS[1], POS[2], POS[0] + fx * 1.1, POS[1] + 0.05, POS[2] + fz * 1.1, 0.06, 0.06, 0.98, 0.55, 0.62);
      beam(k++, POS[0], POS[1], POS[2], POS[0] - fx * 1.0, POS[1] - 0.05, POS[2] - fz * 1.0, 0.04, 0.04, 0.9, 0.45, 0.5);
    } else if (S.id === 'onam') for (let j = 0; j < BOAT_N; j++) {   // a long black hull with a raised stern, a row of oars flashing
      boatAt(i, t, j, POS); const x = POS[0], y = POS[1] + 0.3, z = POS[2], fx = Math.sin(POS[3]), fz = Math.cos(POS[3]);
      mdlDyn('snakeboat', x, y, z, POS[3], 0, Math.sin(time * 6 + j) * 0.012);
      for (let sd = -1; sd <= 1; sd += 2) for (let w = 0; w < 3; w++) { const u = 12 - w * 12, a = 0.8 + w * 0.35; sprite(k++, x + fx * u + fz * sd * a, y, z + fz * u - fx * sd * a, 0.16 + 0.06 * Math.sin(time * 12 + w * 2 + j), 0.9, 0.95, 0.97, 0); }   // splash from the paddles
    } else if (S.id === 'reverse') {   // the stream to the edge, a thin fall down the face, and the spray blown back up
      const dx = Math.sin(ssn.ea || 0), dz = Math.cos(ssn.ea || 0), ex = ssn.x[i], ez = ssn.z[i], ey = terrainHeight(ex, ez);
      for (let s = 0; s < 6; s++) { const a = 30 + s * 30, b = s * 30, ax = ex - dx * a, az = ez - dz * a, bx = ex - dx * b, bz = ez - dz * b;
        beam(k++, ax, drawnHeight(ax, az) + 0.3, az, bx, drawnHeight(bx, bz) + 0.3, bz, 3, 0.3, 0.75, 0.82, 0.85); }
      const fo = ssn.fo || 0;   // the water going over, down along the face (the wind tears most of it away)
      putSolid(ex + dx * 3, ey, ez + dz * 3, ex + dx * (fo + 4), ey - 45, ez + dz * (fo + 4), 2.5, 4, 8, 0.15, 0, 0.9, 0.94, 0.98, 0.9, 0.2);
      for (let j = 0; j < SPRAY_N; j++) {
        sprayAt(i, t, j, POS); const r0 = 1.2 + POS[3] * 3.2;   // clumps of spray, spreading as they rise
        solidBall(POS[0], POS[1], POS[2], r0, r0 * 0.85, r0, 0.9, 0.93, 0.97, 0.2, 0.12 + 0.2 * (1 - POS[3]));
        if (j % 3 === 0) solidBall(POS[0] + 2, POS[1] - 3, POS[2] - 1.5, r0 * 0.6, r0 * 0.5, r0 * 0.6, 0.9, 0.93, 0.97, 0.2, 0.1);
      }
    } else if (S.id === 'pushkar') {
      for (let j = 0; j < BAL_N; j++) {   // striped envelopes, a basket, a burner flare now and then
        balloonAt(i, t, j, POS); const x = POS[0], y = POS[1], z = POS[2], c = SS_COL[j % SS_COL.length], c2 = SS_COL[(j + 2) % SS_COL.length];
        solidBall(x, y + 16, z, 8, 9.5, 8, c[0], c[1], c[2], 0.3, ssn.got[j] ? 0.25 : 0);
        putSolid(x, y + 9, z, x, y + 13, z, 3, 6, 6, 1, 0, c2[0], c2[1], c2[2], 0.3, 0);
        beam(k++, x, y, z, x, y + 1.1, z, 1.3, 1.3, 0.55, 0.38, 0.2);
        if (Math.sin(time * 1.3 + j * 2) > 0.85) sprite(k++, x, y + 3, z, 0.8, 1, 0.6, 0.15, 3);
      }
      for (let c = 0; c < 6; c++) { const x = ssn.x[i] + (c - 3) * 9, z = ssn.z[i] - 80; k = quad(k, x, z, 0.3 * c, 3, [0.76, 0.6, 0.4], time, c, 0); }   // camels at the fair
    } else if (d < 900) {   // on-foot festivals: draw the scene only when close
      const x = ssn.wx[i], z = ssn.wz[i], y = drawnHeight(x, z);
      if (S.id === 'hemis') {   // a stone courtyard, a tall thangka, dancers turning in masks and brocade
        beam(k++, x, y + 0.05, z - 20, x, y + 0.05, z + 20, 40, 0.1, 0.62, 0.58, 0.5);
        beam(k++, x - 8, y + 10, z + 22, x + 8, y + 10, z + 22, 0.3, 14, 0.75, 0.3, 0.15);
        for (let j = 0; j < CHAM_N; j++) { const a = j / CHAM_N * 6.283 + time * 0.25, px = x + Math.cos(a) * 9, pz = z + Math.sin(a) * 9, c = SS_COL[j % 4];
          yearPerson(px, pz, time * 1.2 + j, c, Math.abs(Math.sin(time * 3 + j)) * 0.3, { head: 'headm', skirt: 'robe', shawl: SS_COL[(j + 2) % 4], low: c, arms: [1.2 + Math.sin(time * 3 + j) * 0.6, 1.2 - Math.sin(time * 3 + j) * 0.6] });
          solidBall(px, drawnHeight(px, pz) + 1.95, pz, 0.3, 0.32, 0.3, j % 2 ? 0.9 : 0.95, j % 2 ? 0.75 : 0.2, j % 2 ? 0.2 : 0.1, 0.4, 0.05); }   // the masks
      } else if (S.id === 'ganesh' || S.id === 'kumbh') {
        const n = S.id === 'kumbh' ? 26 : 18;
        for (let j = 0; j < n; j++) { const a = j * 2.39996, rr = 4 + Math.sqrt(j) * 3.4, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr;
          yearPerson(px, pz, Math.atan2(ssn.x[i] - px, ssn.z[i] - pz), S.id === 'kumbh' ? (j % 3 ? [0.95, 0.55, 0.1] : [0.95, 0.95, 0.9]) : SS_COL[j % 6], Math.abs(Math.sin(time * 4 + j)) * 0.12, S.id === 'kumbh' ? { head: j % 3 ? 'heads' : 'head', skirt: 'robe', low: j % 3 ? [0.95, 0.5, 0.08] : [0.95, 0.95, 0.9], shawl: j % 2 ? [0.95, 0.45, 0.05] : null, arms: j % 4 ? null : [2.4, 2.4] } : { ...ENC_WHO[j % 4], arms: j % 3 ? null : [2.6 + Math.sin(time * 4 + j) * 0.2, 2.6 - Math.sin(time * 4 + j) * 0.2] }); }
        if (S.id === 'ganesh') for (let j = 0; j < IDOL_N; j++) {   // the idols on rafts heading out from the shore, and back
          const u = ((t * 0.02 + j / IDOL_N) % 1), sd = Math.hypot(ssn.x[i] - x, ssn.z[i] - z) || 1, ox = (ssn.x[i] - x) / sd, oz = (ssn.z[i] - z) / sd;
          const ix = x + ox * (sd + 8 + u * 80) + oz * (j - 1) * 12, iz = z + oz * (sd + 8 + u * 80) - ox * (j - 1) * 12, iy = drawnHeight(ix, iz) + 0.5;
          beam(k++, ix - 3, iy, iz, ix + 3, iy, iz, 3, 0.4, 0.55, 0.4, 0.25);
          solidBall(ix, iy + 2.2, iz, 1.4, 1.8, 1.2, 0.95, 0.55, 0.12, 0.4, 0.1);   // Ganesha in saffron
          solidBall(ix, iy + 4.3, iz, 0.9, 0.9, 0.9, 0.95, 0.6, 0.15, 0.4, 0.1);
          beam(k++, ix, iy + 4.1, iz + 0.6, ix, iy + 2.9, iz + 1.4, 0.3, 0.3, 0.95, 0.6, 0.15);   // the trunk
          sprite(k++, ix, iy + 5.6, iz, 0.6, 0.95, 0.15, 0.2, 1);   // the crown
        } else for (let j = 0; j < 30; j++) {   // the tent city: rows of white and saffron tents back from the ghat
          const tx = x + (x - ssn.x[i]) * 0.2 + (j % 6 - 2.5) * 9 + 30 * Math.sign(x - ssn.x[i] || 1), tz = z + (Math.floor(j / 6) - 2) * 9, ty = drawnHeight(tx, tz);
          putSolid(tx, ty, tz, tx, ty + 3, tz, 2.6, 0.1, 4, 1, 0.785, j % 4 ? 0.95 : 0.95, j % 4 ? 0.95 : 0.6, j % 4 ? 0.9 : 0.15, 0.2, 0);
        }
        if (S.id === 'kumbh') for (let j = 0; j < 5; j++) sprite(k++, x + Math.sin(j * 1.3) * 6, y + 2.5 + Math.sin(time * 2 + j) * 0.3, z + Math.cos(j * 1.3) * 6, 0.35, 1, 0.65, 0.2, 3);   // aarti lamps
      }
    }
  }
  return k;
}
