// ---- hike & fly: Billing to Manali on your own feet and your own wing ----
// The race format pilots call hike & fly: you get from A to B only by walking or by flying, and the clock never stops.
// Here you start on Billing's launch at 10:00, must pass through the gate on Bhubu Jot, the old shepherds' pass into the
// Kullu side, and finish on foot at the flags in Manali. The rules are the ones such races use: flying only in the
// day's flying hours (09:00 to 19:00, a time penalty for every minute outside them), a night's rest (camp by 21:00, on
// your feet again at 08:00), and no rides of any kind: a vehicle, the crew's jeep or fast travel ends the hike. Your
// supporter, Dawa, follows by road and talks you through it on the radio. On a hike the day runs eight times slower, so
// a game hour is a little over five minutes, and walking follows Tobler's hiking function: quickest on a gentle
// downhill, slower the steeper the ground. A tumble costs an hour, and you get up where you fell (no rescue flight).
// DOM-free (runs in node for the tests).
const HIKE_RATE = 1 / 8;          // the clock on a hike: a game hour is 320 s instead of 40 s
const HIKE_START_H = 10;          // set off from Billing at 10:00
const HIKE_FLY0 = 9, HIKE_FLY1 = 19;   // flying hours
const HIKE_CAMP = 21, HIKE_WAKE = 8;   // lights out, and up again
const HIKE_TUMBLE_H = 1;          // the penalty for a crash
const HIKE_COINS = 150, HIKE_COINS_AGAIN = 40;
const HIKE_DAWA = '🎒 Dawa';
// the gate on the pass (a cylinder you must enter, at any height) and the goal (on foot, in town)
const HIKE_PASS = { name: 'Bhubu Jot', x: routeX(10500), z: 10500, r: 1200 };
const HIKE_GOAL = (P => ({ name: 'Manali', x: P.x, z: P.z, r: 400 }))(PLACES.find(p => p.name === 'Manali'));
// ---- the Himalayan traverse: Bir to Leh by the same rules, over the passes, several days on the trail ----
// The legs in order: the gate on Bhubu Jot; Manali, a village stop on foot (food); the gate on Rohtang La; Kaza, the
// last village stop (food, and a fresh oxygen bottle); the finish on foot in Leh. You carry food for four days (the real climbs over Rohtang and Kunzum are long) and
// restock at each village stop: run out on the trail and Dawa has to come up with dal and take you down. You also
// carry a small oxygen bottle (an hour above 5,500 m; the shop's kit does the same without running out) for the high
// climbs over Lahaul and Spiti. A game model of a long hike-and-fly, not a real race route.
const EXP_FOOD = 4, EXP_O2 = 1;       // days of food carried, hours in the bottle
const EXP_COINS = 600, EXP_COINS_AGAIN = 150;
const EXP_LEGS = (() => { const P = n => PLACES.find(p => p.name === n); return [
  { kind: 'gate', name: HIKE_PASS.name, x: HIKE_PASS.x, z: HIKE_PASS.z, r: HIKE_PASS.r },
  { kind: 'stop', name: 'Manali', x: P('Manali').x, z: P('Manali').z, r: 400, say: 'dal, rice and a hot shower, and the pack filled up again' },
  { kind: 'gate', name: 'Rohtang La', x: P('Rohtang La').x, z: P('Rohtang La').z, r: 1500 },
  { kind: 'stop', name: 'Kaza', x: P('Kaza').x, z: P('Kaza').z, r: 400, o2: 1, say: 'momos and butter tea, food for four days and a full oxygen bottle' },
  { kind: 'goal', name: 'Leh', x: P('Leh').x, z: P('Leh').z, r: 400 },
]; })();
const hike = { on: false, route: 'manali', leg: 0, food: 0, o2: 0, stops: 0, phase: '', start: 0, day0: 0, pen: 0, late: 0, tumbles: 0, camps: 0, rests: 0, passed: false, walkM: 0, flyM: 0,
  px: 0, pz: 0, wasAir: false, line: null, lineT: 0, said: {}, hint: '', out: [], result: null };

// the route's thermals: sunny slopes up the valley to the pass and on to Manali, every 700 m or so, alternating sides.
// Weaker than the best ones over Bir (so no mission or lesson picks them), marked by dust or smoke like the valley's,
// and there in free flight too. The computer pilots leave them alone: they fly the Bir valley.
const HIKE_TH0 = THERMALS.length;
(function () {
  const rnd = makeRng(51.7);
  for (let i = 0; i < 14; i++) {
    const z = 5600 + i * 720 + (rnd() - 0.5) * 240, side = i % 2 ? 1 : -1, x = routeX(z) + side * (450 + rnd() * 350);
    THERMALS.push({ x, z, r: 150 + rnd() * 70, str: 2.7 + rnd() * 0.9, top: terrainHeight(x, z) + 1350 + rnd() * 400, marked: i % 3, route: 1 });
  }
})();

// the expedition's thermals: sunny slopes on from Manali over Lahaul and Spiti to Leh, where the valley has none of its own
const EXP_TH0 = THERMALS.length;
(function () {
  const rnd = makeRng(77.3);
  for (let z = 17000, i = 0, zEnd = valPlace('Leh')[1] - 400; z < zEnd; z += 820 + rnd() * 200, i++) {
    if (THERMALS.some(T => Math.abs(T.z - z) < 700 && Math.abs(T.x - routeX(z)) < 2500)) continue;
    const side = i % 2 ? 1 : -1, x = routeX(z) + side * (400 + rnd() * 400);
    THERMALS.push({ x, z, r: 140 + rnd() * 70, str: 2.6 + rnd() * 0.9, top: terrainHeight(x, z) + 1300 + rnd() * 450, marked: i % 3, route: 2 });
  }
})();

// ---- the trail: on foot, the quickest walkable line to the next leg over the real ground (Tobler's hiking function on an
// 80 m grid, nothing steeper than 37°), so the way on is up the valley and over the pass, not straight into a cliff.
// Worked out again for each leg, or when you wander 700 m off it. hikeWay gives the point to head for, about 250 m on. ----
const TRAIL_CELL = 80, TRAIL_PAD = 2500;
const trail = { key: '', pts: null };
function trailFind(x0, z0, x1, z1) {
  const X0 = Math.min(x0, x1) - TRAIL_PAD, Z0 = Math.min(z0, z1) - TRAIL_PAD;
  const nx = Math.ceil((Math.max(x0, x1) + TRAIL_PAD - X0) / TRAIL_CELL) + 1, nz = Math.ceil((Math.max(z0, z1) + TRAIL_PAD - Z0) / TRAIL_CELL) + 1;
  if (nx * nz > 160000) return null;
  const H = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) H[j * nx + i] = terrainHeight(X0 + i * TRAIL_CELL, Z0 + j * TRAIL_CELL);
  const id = (x, z) => Math.max(0, Math.min(nz - 1, Math.round((z - Z0) / TRAIL_CELL))) * nx + Math.max(0, Math.min(nx - 1, Math.round((x - X0) / TRAIL_CELL)));
  const s = id(x0, z0), t = id(x1, z1), dist = new Float64Array(nx * nz).fill(Infinity), prev = new Int32Array(nx * nz).fill(-1), heap = [];
  const push = (i, d) => { heap.push(d, i); let k = heap.length / 2 - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[2 * p] <= heap[2 * k]) break; for (let o = 0; o < 2; o++) { const v = heap[2 * p + o]; heap[2 * p + o] = heap[2 * k + o]; heap[2 * k + o] = v; } k = p; } };
  const pop = () => { const d = heap[0], i = heap[1], ld = heap.pop(), li = heap.pop(); const n = heap.length / 2; if (n) { heap[0] = li; heap[1] = ld; let k = 0;
      for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < n && heap[2 * l] < heap[2 * m]) m = l; if (r < n && heap[2 * r] < heap[2 * m]) m = r; if (m === k) break; for (let o = 0; o < 2; o++) { const v = heap[2 * m + o]; heap[2 * m + o] = heap[2 * k + o]; heap[2 * k + o] = v; } k = m; } }
    return [d, i]; };
  dist[s] = 0; push(s, 0);
  while (heap.length) {
    const [d, i] = pop(); if (d > dist[i]) continue; if (i === t) break;
    const x = i % nx, z = (i - x) / nx;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue; const a = x + dx, b = z + dz; if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
      const j = b * nx + a, len = TRAIL_CELL * (dx && dz ? 1.4142 : 1), sl = (H[j] - H[i]) / len;
      if (Math.abs(sl) > 0.75) continue;
      const c = d + len / Math.exp(-3.5 * Math.abs(sl + 0.05));
      if (c < dist[j]) { dist[j] = c; prev[j] = i; push(j, c); }
    }
  }
  if (!isFinite(dist[t])) return null;
  const pts = []; for (let i = t; i >= 0; i = prev[i]) { pts.push([X0 + (i % nx) * TRAIL_CELL, Z0 + Math.floor(i / nx) * TRAIL_CELL]); if (i === s) break; }
  pts.reverse(); pts.push([x1, z1]);
  return pts;
}
// where to head on foot for the next leg: a point about 250 m along the trail (the leg itself when it is close or there is none)
function hikeWay(gp) {
  const N = hikeNext();
  if (Math.hypot(N.x - gp.px, N.z - gp.pz) < 600) return N;
  const key = hike.route + ':' + hike.leg + ':' + (hike.passed ? 1 : 0);
  let best = -1, bd = 1e9;
  if (trail.key === key && trail.pts) for (let i = 0; i < trail.pts.length; i++) { const d = Math.hypot(trail.pts[i][0] - gp.px, trail.pts[i][1] - gp.pz); if (d < bd) { bd = d; best = i; } }
  if (trail.key !== key || !trail.pts || bd > 700) { trail.key = key; trail.pts = trailFind(gp.px, gp.pz, N.x, N.z); best = 0; if (!trail.pts) return N; }
  let k = best, run = 0; while (k < trail.pts.length - 1 && run < 250) { run += Math.hypot(trail.pts[k + 1][0] - trail.pts[k][0], trail.pts[k + 1][1] - trail.pts[k][1]); k++; }
  const P = trail.pts[k]; return { x: P[0], z: P[1], name: N.name, kind: N.kind, trail: 1 };
}
const hikeDay = () => typeof kashi !== 'undefined' ? kashi.day : 0;
// hours since the start (the clock), and the time that counts (the clock plus penalties)
const hikeClock = () => hikeDay() * 24 + env.hour - hike.start;
const hikeTotal = () => hikeClock() + hike.pen + 2 * hike.late;
function hikeDur(h) { const m = Math.max(0, Math.round(h * 60)); return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min'; }
function hikeHHMM(h) { const m = Math.floor(((h % 24) + 24) % 24 * 60); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
// the day of the hike you are on (1 on the day you set off)
const hikeDayN = () => hikeDay() - hike.day0 + 1;
const hikeFlyOK = h => h >= HIKE_FLY0 && h < HIKE_FLY1;
const hikeDown = gp => gp.state === 'walking' || gp.state === 'landed' || gp.state === 'inflating';
const hikeNext = () => hike.route === 'leh' ? EXP_LEGS[Math.min(hike.leg, EXP_LEGS.length - 1)] : hike.passed ? HIKE_GOAL : HIKE_PASS;
const hikeTo = () => hike.route === 'leh' ? 'Leh' : 'Manali';
function hikeSay(text) { if (!text) return; hike.line = [HIKE_DAWA, text, 'dawa']; hike.lineT = Math.max(5, text.length * 0.065); }
function hikeOnce(key, text) { if (hike.said[key]) return; hike.said[key] = 1; hikeSay(text); }
// a line for the HUD on why a ride is refused (F by a vehicle, Tab, L)
function hikeNoRide() { return hike.on && hike.phase === 'go' ? '🏕 ' + (hike.route === 'leh' ? 'Expedition' : 'Hike & fly') + ': on foot or under your wing only. Stop it in the phone to ride' : ''; }
// food goes by the hour, on the trail and in the tent alike (days)
function hikeEat(hours) { if (hike.route === 'leh') hike.food -= hours / 24; }

// the sky as the day's briefing has it at this hour (weather.js), after the clock jumps (start, rest, camp)
function hikeSky() {
  if (typeof wx !== 'undefined' && wx.on) { const e = wxHour(wxToday(), env.hour); env.w = env.wNext = e.w; env.wBlend = 1; wx.hold = 0; }
  if (typeof stormReset === 'function') stormReset();
  if (typeof envApply === 'function') envApply(0);
}
// gentle open ground near (x, z): where you get up after a tumble
function hikeFlat(x, z) {
  for (let r = 0; r <= 400; r += 20) for (let a = 0, n = r ? 16 : 1; a < n; a++) {
    const px = x + Math.sin(a / n * 2 * Math.PI) * r, pz = z + Math.cos(a / n * 2 * Math.PI) * r;
    if (groundSlope(px, pz) < 0.45 && !(typeof waterAt === 'function' && waterAt(px, pz))) return { x: px, z: pz };
  }
  return { x, z };
}

// the start: Billing's launch at 10:00, today if it is still early, or tomorrow
function hikeBegin(gp, route) {
  let d = hikeDay(); if (env.hour > HIKE_START_H) d++;
  if (typeof kashi !== 'undefined') { kashi.day = d; kashi.lastHour = HIKE_START_H; }
  env.hour = HIKE_START_H; hikeSky();
  Object.assign(hike, { on: true, route: route === 'leh' ? 'leh' : 'manali', leg: 0, food: EXP_FOOD, o2: EXP_O2, stops: 0, phase: 'go', day0: d, start: d * 24 + HIKE_START_H, pen: 0, late: 0, tumbles: 0, camps: 0, rests: 0, passed: false, walkM: 0, flyM: 0,
    wasAir: false, line: null, lineT: 0, said: {}, hint: '', out: [], result: null });
  if (gp.wt) troubleClear(gp);
  gp.wc = typeof wingClassNow === 'function' ? wingClassNow() : null;   // your wing class (wingclass.js)
  gp.arcade = false; gp.noCruise = true; gp.hikePace = true; gp.tandem = false; gp.cruiseV = 0; gp.boost = 0; gp.dive = 0; gp.updraft = 0; gp.veh = 0;
  gp.roll = gp.rollRate = gp.pitch = gp.pitchRate = 0; gp.vx = gp.vy = gp.vz = 0; gp.brakePos = gp.barPos = gp.ears = 0; gp.walkV = 0; gp.air = 0;
  gp.px = LAUNCH.x; gp.pz = LAUNCH.z - 10; gp.py = terrainHeight(gp.px, gp.pz) + 1.2; gp.heading = 0;
  gp.state = 'inflating'; gp.inflation = 0; gp.airspeed = 0;
  hike.px = gp.px; hike.pz = gp.pz;
  if (hike.route === 'leh') hikeSay('Dawa here, with you all the way to Leh. Bhubu Jot, Manali for food, Rohtang La, Kaza for food and oxygen, then Leh. Three days of food in the pack and an hour in the bottle. Fly 09:00 to 19:00, camp by 21:00, no rides. Chalo!');
  else hikeSay('Dawa here, your supporter. Manali by your own feet and wing, through the gate on Bhubu Jot. Fly 09:00 to 19:00, camp by 21:00, and no rides. Hold W and run when you are ready!');
}
// the end: in Manali (pass), or out (why)
function hikeEnd(gp, pass, why) {
  if (!hike.on || hike.phase !== 'go') return;
  const total = hikeTotal(), lines = [];
  let stars = 0;
  if (pass) {
    if (hike.route === 'leh') stars = total <= 60 ? 3 : total <= 4 * 24 ? 2 : 1;   // within 60 hours (it takes wings), four days, or longer
    else stars = total <= HIKE_FLY1 - HIKE_START_H ? 3 : total <= 24 + HIKE_CAMP - HIKE_START_H ? 2 : 1;   // day 1 in flying hours; by the end of day 2; later
    lines.push('⏱ ' + hikeDur(total) + ' · in ' + hikeTo() + ' on day ' + hikeDayN() + ' at ' + hikeHHMM(env.hour));
    if (hike.route === 'leh') lines.push('🏘 ' + hike.stops + ' village stops · 🍲 ' + hike.food.toFixed(1) + ' days of food left · 🫁 ' + Math.round(hike.o2 * 60) + ' min in the bottle');
    if (hike.tumbles) lines.push('🤕 ' + hike.tumbles + (hike.tumbles > 1 ? ' tumbles' : ' tumble') + ': +' + hikeDur(hike.pen));
    if (hike.late > 0.005) lines.push('🌙 ' + hikeDur(hike.late) + ' in the air outside flying hours: +' + hikeDur(2 * hike.late));
    lines.push('🥾 ' + (hike.walkM / 1000).toFixed(1) + ' km on foot · 🪂 ' + (hike.flyM / 1000).toFixed(1) + ' km in the air' + (hike.camps ? ' · ⛺ ' + hike.camps + (hike.camps > 1 ? ' nights' : ' night') : ''));
  } else lines.push(why);
  hike.result = { pass, total, stars, lines, camps: hike.camps, walkKm: hike.walkM / 1000, flyKm: hike.flyM / 1000, route: hike.route };
  hike.phase = pass ? 'done' : 'out';
  hikeSay(pass ? (hike.route === 'leh' ? 'Leh! Bir to Ladakh on your own feet and wing, ' + hikeDur(total) + '. Julley, and shabash!' : 'Manali! ' + hikeDur(total) + ' from Billing. Shabash, that is a real hike and fly!') : why);
  hike.out.push(pass ? 'hike:done' : 'hike:out');
  hikeStop(gp);
}
// tidy up (also when another task starts: why 'stop'). You are back on the arcade wing
function hikeStop(gp, why) {
  if (!hike.on) return;
  if (why === 'stop' && hike.phase === 'go') hike.out.push('hike:abandon');
  hike.on = false; hike.hint = '';
  if (gp) { gp.hikePace = false; gp.noCruise = false; gp.arcade = true; }
}
// the phone's Stop button: it counts as a try
function hikeQuit(gp) { if (hike.on && hike.phase === 'go') hikeEnd(gp, false, 'You stopped the hike on day ' + hikeDayN() + ', ' + hikeDur(hikeTotal()) + ' in.'); }
// camp for the night: on the ground, from 19:00 (and at 21:00 whether you ask or not). Up again at 08:00
function hikeCamp(gp, auto) {
  if (!hike.on || hike.phase !== 'go') return 'off';
  if (!hikeDown(gp)) return 'air';
  const h = env.hour;
  if (!auto && h >= HIKE_WAKE && h < HIKE_FLY1) return 'early';
  if (h >= 12 && typeof kashi !== 'undefined') kashi.day++;
  hikeEat(h >= 12 ? 24 - h + HIKE_WAKE : HIKE_WAKE - h);   // the night's food
  env.hour = HIKE_WAKE; if (typeof kashi !== 'undefined') kashi.lastHour = HIKE_WAKE;
  hike.camps++;
  if (gp.state !== 'walking') { gp.state = 'walking'; gp.airspeed = 0; gp.inflation = 0; }
  gp.walkV = 0;
  hikeSky();
  const next = hikeNext(), d = Math.hypot(next.x - gp.px, next.z - gp.pz);
  hikeSay('Night ' + hike.camps + (auto ? ': lights out at 21:00, tent up where you stand. ' : ': tent up. ') + 'Up at 08:00; flying opens at 09:00 and the thermals get going after ten. ' + next.name + ' is ' + (d / 1000).toFixed(1) + ' km ' + compass8(Math.atan2(next.x - gp.px, next.z - gp.pz)) + '.');
  hike.out.push('hike:camp');
  return true;
}
// rest half an hour on the ground (waiting for the thermals is part of the game: the clock runs on)
function hikeRest(gp) {
  if (!hike.on || hike.phase !== 'go') return 'off';
  if (!hikeDown(gp)) return 'air';
  if (env.hour + 0.5 >= HIKE_CAMP || env.hour < HIKE_WAKE) return 'late';
  env.hour += 0.5; if (typeof kashi !== 'undefined') kashi.lastHour = env.hour; hike.rests++; hikeEat(0.5);
  hikeSky();
  return true;
}
// a crash (endless.js respawn): no rescue flight on a hike. You get up on open ground where you fell, an hour down
function hikeTumble(g) {
  if (!hike.on || hike.phase !== 'go') return false;
  const p = hikeFlat(g.px, g.pz);
  g.px = p.x; g.pz = p.z; g.py = drawnHeight(p.x, p.z) + 1.2;
  g.state = 'walking'; g.walkV = 0; g.air = 0; g.jv = 0; g.vx = g.vy = g.vz = 0; g.airspeed = 0; g.inflation = 0; g.veh = 0;
  g.roll = g.rollRate = g.pitch = g.pitchRate = 0; g.boost = 0; g.dive = 0; g.updraft = 0; g.landVS = 0; g.brakePos = g.barPos = g.ears = 0;
  if (typeof troubleClear === 'function') troubleClear(g);
  hike.pen += HIKE_TUMBLE_H; hike.tumbles++; hike.px = g.px; hike.pz = g.pz; hike.wasAir = false;
  hikeSay('Ouch! A tumble. You check yourself and the wing over: an hour gone. Walk on when you are ready, and land into the breeze next time.');
  return true;
}

// every frame of the hike, before runStep
function hikeStep(gp, dt) {
  if (!hike.on) return;
  if (hike.lineT > 0) hike.lineT -= dt;
  if (gp.state === 'vehicle') return hikeEnd(gp, false, 'You took a ride: a hike and fly goes on foot and under your own wing only.');
  if (gp.arcade) return hikeEnd(gp, false, 'You took a lift: fast travel ends a hike and fly.');
  if (worldOf(gp.px, gp.pz) !== 0) return hikeEnd(gp, false, 'You left the Kangra and Kullu valleys.');
  if (gp.state === 'wreck') return;   // lying still after a crash; the tumble comes next (hikeTumble)
  const h = env.hour, gh = dt * 24 / DAY_SECONDS * HIKE_RATE, air = gp.state === 'flying', day = hikeDayN();
  // what you have covered, on foot and in the air (a jump of more than 200 m in a frame is not travel)
  const dm = Math.hypot(gp.px - hike.px, gp.pz - hike.pz);
  if (dm < 200) { if (air) hike.flyM += dm; else if (gp.state === 'walking') hike.walkM += dm; }
  hike.px = gp.px; hike.pz = gp.pz;
  if (hike.route === 'leh') { if (expStep(gp, gh, air)) return; }
  // the gate on the pass, then the flags in Manali
  else if (!hike.passed && Math.hypot(gp.px - HIKE_PASS.x, gp.pz - HIKE_PASS.z) < HIKE_PASS.r) {
    hike.passed = true; hike.out.push('hike:pass');
    hikeSay('Bhubu Jot! You are through the gate and over into the Kullu side. Manali is ' + (Math.hypot(HIKE_GOAL.x - gp.px, HIKE_GOAL.z - gp.pz) / 1000).toFixed(1) + ' km up the valley.');
  }
  const N = hikeNext(), dn = Math.hypot(N.x - gp.px, N.z - gp.pz);
  if (hike.route !== 'leh') {
    if (hike.passed && dn < HIKE_GOAL.r && (gp.state === 'walking' || gp.state === 'landed')) return hikeEnd(gp, true);
    if (hike.passed && dn < 2000) hikeOnce('near', 'Manali is close! Land in town or walk in: the finish is at the flags.');
    if (!hike.passed && gp.pz > HIKE_PASS.z + 1500) hikeOnce('missed', 'You are past Bhubu Jot without going through its gate! Back south to the flags on the pass.');
  }
  // the day: flying hours, dusk, the night's camp
  if (air) {
    if (!hikeFlyOK(h)) { hike.late += gh; hikeOnce('late' + day + (h < 12 ? 'am' : 'pm'), h < 12 ? 'Flying starts at 09:00! Every minute in the air before then costs you two more. Land now.' : 'Flying hours are over: land now. Every minute in the air after 19:00 costs you two more.'); }
    else if (h >= HIKE_FLY1 - 0.5) hikeOnce('dusk' + day, 'Half an hour of flying left today. Pick your field.');
  } else if (hikeDown(gp)) {
    if (h >= HIKE_CAMP || h < HIKE_WAKE) { hikeCamp(gp, true); return; }
    if (h >= HIKE_CAMP - 0.5) hikeOnce('camp' + day, 'Camp at 21:00. Walk on a little, or put the tent up now from the phone.');
    if (hike.wasAir) hikeOnce('land', 'Down and walking. Head for a slope that falls away into the breeze, then L lays out the wing: run down the slope to launch.');
  }
  hike.wasAir = air;
  hike.hint = '🏕 Day ' + day + ' · ' + hikeHHMM(h) + ' · ⏱ ' + hikeDur(hikeTotal()) + ' · ' + (hike.route === 'leh' ? '🍲 ' + Math.max(0, hike.food).toFixed(1) + ' d · 🫁 ' + Math.round(hike.o2 * 60) + ' min · ' + (N.kind === 'goal' ? '🏁 ' : N.kind === 'stop' ? '🏘 ' : '⛳ ') : hike.passed ? '🏁 ' : '⛳ ') + N.name + ' ' + (dn / 1000).toFixed(1) + ' km ' + compass8(Math.atan2(N.x - gp.px, N.z - gp.pz)) +
    (air ? (hikeFlyOK(h) ? '' : ' · 🌙 outside flying hours: land!') : gp.state === 'walking' ? (hikeFlyOK(h) ? ' · L: lay out the wing on a slope' : h >= HIKE_FLY1 ? ' · flying is over: walk, or camp (phone)' : ' · flying from 09:00') : '');
}
// the expedition's legs, each frame (gh: game hours this frame). True when it has ended
function expStep(gp, gh, air) {
  hikeEat(gh);
  const day = hikeDayN(), L = EXP_LEGS[hike.leg], d = Math.hypot(L.x - gp.px, L.z - gp.pz), down = gp.state === 'walking' || gp.state === 'landed';
  if (hike.food <= 0) { hikeEnd(gp, false, 'Out of food on day ' + day + ', ' + (d / 1000).toFixed(1) + ' km short of ' + L.name + '. Dawa walks up with dal and rotis and takes you down to the road.'); return true; }
  const stopAhead = EXP_LEGS.slice(hike.leg).find(q => q.kind !== 'gate');
  if (hike.food < 1) hikeOnce('food1-' + hike.leg, 'A day of food left in the pack. ' + stopAhead.name + ' is ' + (Math.hypot(stopAhead.x - gp.px, stopAhead.z - gp.pz) / 1000).toFixed(1) + ' km away: keep moving.');
  if (hike.food < 0.4) hikeOnce('food0-' + hike.leg, 'Hardly any food left! Get to ' + stopAhead.name + ' tonight, or the expedition is over.');
  // the bottle: used only up high, and only if the shop's kit is not doing the job already
  const alt = gp.py - (typeof altOffset === 'function' ? altOffset(gp.px, gp.pz) : 0);
  if (air && alt > HYPOXIA_ALT && !gp.gearO2 && hike.o2 > 0) {
    hike.o2 = Math.max(0, hike.o2 - gh);
    hikeOnce('o2on', 'Above 5,500 m: you are breathing from the bottle now. It holds an hour, so do not stay up here longer than you need.');
    if (hike.o2 < 0.25) hikeOnce('o2low' + hike.leg, 'A quarter of an hour of oxygen left. ' + (hike.leg < 3 ? 'Kaza has a fresh bottle; ' : '') + 'come down below 5,500 m before it runs out.');
    if (hike.o2 <= 0) hikeOnce('o2out' + hike.leg, 'The bottle is empty! Thin air from here: your view dims and your hands go slow. Down below 5,500 m, now.');
  }
  if (L.kind === 'gate' && d < L.r) {
    hike.leg++; if (hike.leg === 1) hike.passed = true; hike.out.push('hike:leg');
    const N = EXP_LEGS[hike.leg];
    hikeSay(L.name + '! Through the gate. Next, ' + N.name + ', ' + (Math.hypot(N.x - gp.px, N.z - gp.pz) / 1000).toFixed(1) + ' km ' + compass8(Math.atan2(N.x - gp.px, N.z - gp.pz)) + (N.kind === 'stop' ? ': walk into the village to restock.' : '.'));
  } else if (L.kind !== 'gate' && d < L.r && down) {
    if (L.kind === 'goal') { hikeEnd(gp, true); return true; }
    hike.food = EXP_FOOD; if (L.o2) hike.o2 = EXP_O2; hike.stops++; hike.leg++; hike.out.push('hike:stop');
    const N = EXP_LEGS[hike.leg];
    hikeSay(L.name + ': ' + L.say + '. Next, ' + N.name + ', ' + (Math.hypot(N.x - gp.px, N.z - gp.pz) / 1000).toFixed(1) + ' km.');
  } else if (L.kind !== 'gate' && d < 2000) hikeOnce('near' + hike.leg, L.name + ' is close! ' + (L.kind === 'goal' ? 'The finish is on foot inside the green poles.' : 'Walk into the village, inside the poles, to restock.'));
  if (L.kind === 'gate' && gp.pz > L.z + 1500) hikeOnce('missed' + hike.leg, 'You are past ' + L.name + ' without going through its gate! Back south to the poles on the pass.');
  return false;
}
// the gates and the flags: tall poles round each cylinder, the next one pulsing
function writeHike(gp, k, time) {
  if (!hike.on || hike.phase !== 'go') return k;
  if (hike.route === 'leh') {   // the leg you are on, pulsing, and the one after it
    for (let j = hike.leg; j <= Math.min(hike.leg + 1, EXP_LEGS.length - 1); j++) {
      const P = EXP_LEGS[j], next = j === hike.leg, goal = P.kind !== 'gate';
      if (!next && Math.hypot(P.x - camX, P.z - camZ) > 9000) continue;
      const N = next ? 20 : 10, pulse = next ? 1 + 0.15 * Math.sin(time * 3) : 1, cr = goal ? 0.25 : 1, cg = goal ? 0.95 : 0.55, cb = goal ? 0.35 : 0.1;
      for (let s = 0; s < N; s++) { const a = s / N * Math.PI * 2, x = P.x + Math.cos(a) * P.r, z = P.z + Math.sin(a) * P.r, y = drawnHeight(x, z); beam(k++, x, y, z, x, y + (next ? 260 : 120), z, 2.2 * pulse, 2.2 * pulse, cr, cg, cb); }
      if (next) { const y = drawnHeight(P.x, P.z); sprite(k++, P.x, y + 280 + Math.sin(time * 2) * 6, P.z, 14, cr, cg, cb, 3); }
    }
    return k;
  }
  for (const P of [HIKE_PASS, HIKE_GOAL]) {
    const next = P === hikeNext(), goal = P === HIKE_GOAL;
    if (!next && (goal ? false : hike.passed)) continue;
    if (!next && Math.hypot(P.x - camX, P.z - camZ) > 9000) continue;
    const N = next ? 20 : 10, pulse = next ? 1 + 0.15 * Math.sin(time * 3) : 1, cr = goal ? 0.25 : 1, cg = goal ? 0.95 : 0.55, cb = goal ? 0.35 : 0.1;
    for (let s = 0; s < N; s++) {
      const a = s / N * Math.PI * 2, x = P.x + Math.cos(a) * P.r, z = P.z + Math.sin(a) * P.r, y = drawnHeight(x, z);
      beam(k++, x, y, z, x, y + (next ? 260 : 120), z, 2.2 * pulse, 2.2 * pulse, cr, cg, cb);
    }
    if (next) { const y = drawnHeight(P.x, P.z); sprite(k++, P.x, y + 280 + Math.sin(time * 2) * 6, P.z, 14, cr, cg, cb, 3); }
  }
  return k;
}
