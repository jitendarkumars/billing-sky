// ---- the XC league: one cross-country task a day, the same for every pilot, in the Bir valley ----
// It is flown the way a real competition task is: an exit start cylinder round Billing launch (the clock starts as
// you leave it), three turnpoint cylinders to tag in order, then goal at the Bir landing field. And it is flown on
// a real paraglider, not the arcade wing: trim at 38 km/h with about 1 m/s sink, the speed bar for 55 km/h,
// big ears on Space, S for brakes (no climb button, no cruise, no boosts). Thermals do the climbing.
// Land short and the task scores the distance you made along the course; reach goal and it is your time,
// which goes up on the day's board (the pilots server, as for the weekly yatra). DOM-free.
const XC_START_R = 1000, XC_TP_R = 400, XC_GOAL_R = 400, XC_TP_N = 3;
const XC_NAMES = ['Tea garden', 'Monastery', 'White stupa', 'Chai stall', 'Cricket ground', 'Old bridge', 'Water mill', 'Gaddi camp',
  'Deodar spur', 'Village school', 'Pine knoll', 'Prayer flags', 'Rice terraces', 'Shepherd hut', 'Mango orchard', 'Temple tank'];
const XC_DAY_MS = 86400000, XC_IST = 5.5 * 3600000;
const xc = { on: false, task: null, idx: 0, t0: 0, t: 0, phase: '', best: 0, made: 0, msg: '', hint: '', out: [], sent: false };

function xcDay(t) { return Math.floor((t + XC_IST) / XC_DAY_MS); }   // the day turns at midnight in India
// the shortest way round: a point on each cylinder's edge, found by a few passes of "best point between my neighbours"
function xcOptimise(P) {
  const q = P.map(p => ({ x: p.x, z: p.z }));
  for (let pass = 0; pass < 8; pass++) for (let i = 0; i < P.length; i++) {
    if (!P[i].r) continue;
    const a = q[i - 1] || null, b = q[i + 1] || null;
    let best = 1e18, bx = q[i].x, bz = q[i].z;
    for (let s = 0; s < 96; s++) {
      const an = s / 96 * Math.PI * 2, x = P[i].x + Math.cos(an) * P[i].r, z = P[i].z + Math.sin(an) * P[i].r;
      const c = (a ? Math.hypot(x - a.x, z - a.z) : 0) + (b ? Math.hypot(x - b.x, z - b.z) : 0);
      if (c < best) { best = c; bx = x; bz = z; }
    }
    q[i].x = bx; q[i].z = bz;
  }
  let d = 0; for (let i = 1; i < q.length; i++) d += Math.hypot(q[i].x - q[i - 1].x, q[i].z - q[i - 1].z);
  return { d, q };
}
const _xcCache = {};
// today's task: three turnpoints on low, open ground in the valley, a course of 8 to 13 km (still air from launch
// glides about 10 km, so every task needs at least one good climb)
function xcTask(t) { return xcTaskFor(xcDay(t)); }
// the task for a day number (also the Bir Open's tasks, comp.js, from their own numbers)
function xcTaskFor(day) {
  if (_xcCache[day]) return _xcCache[day];
  const rng = makeRng(day * 7919 + 17);
  let best = null;
  for (let tries = 0; tries < 400 && !best; tries++) {
    const tp = [], names = XC_NAMES.slice();
    for (let i = 0; i < XC_TP_N; i++) {
      let p = null;
      for (let j = 0; j < 40 && !p; j++) {
        const x = (rng() - 0.5) * 7000, z = 700 + rng() * 6300, h = terrainHeight(x, z);
        if (h > 2050 || Math.hypot(x - LAUNCH.x, z - LAUNCH.z) < 1800 || Math.hypot(x - FIELD.x, z - FIELD.z) < 1500) continue;
        if (tp.some(q => Math.hypot(q.x - x, q.z - z) < 2000)) continue;
        p = { x, z, r: XC_TP_R, name: names.splice((rng() * names.length) | 0, 1)[0] };
      }
      if (p) tp.push(p);
    }
    if (tp.length < XC_TP_N) continue;
    const P = [{ x: LAUNCH.x, z: LAUNCH.z, r: XC_START_R }].concat(tp, [{ x: FIELD.x, z: FIELD.z, r: XC_GOAL_R, name: 'Goal · Bir landing' }]);
    const o = xcOptimise(P);
    if (o.d < 8000 || o.d > 13000) continue;
    best = { day, pts: P, km: o.d / 1000, opt: o.q, name: tp.map(p => p.name).join(' → ') + ' → Bir' };
  }
  if (!best) {   // never expected (the box is roomy), but never leave a day without a task
    const P = [{ x: LAUNCH.x, z: LAUNCH.z, r: XC_START_R }, { x: -2600, z: 2200, r: XC_TP_R, name: 'Tea garden' }, { x: 2600, z: 3000, r: XC_TP_R, name: 'Monastery' },
      { x: -1500, z: 6200, r: XC_TP_R, name: 'Old bridge' }, { x: FIELD.x, z: FIELD.z, r: XC_GOAL_R, name: 'Goal · Bir landing' }];
    const o = xcOptimise(P); best = { day, pts: P, km: o.d / 1000, opt: o.q, name: 'Tea garden → Monastery → Old bridge → Bir' };
  }
  return (_xcCache[day] = best);
}
// how far along the course a point is (metres of the optimised route done), given the next cylinder to reach
function xcMade(T, idx, x, z) {
  let rest = 0; for (let i = Math.max(idx, 1); i < T.opt.length - 1; i++) rest += Math.hypot(T.opt[i + 1].x - T.opt[i].x, T.opt[i + 1].z - T.opt[i].z);
  const n = T.pts[Math.max(idx, 1)], toNext = Math.max(0, Math.hypot(n.x - x, n.z - z) - n.r);
  return Math.max(0, Math.min(T.km * 1000, T.km * 1000 - rest - toNext));
}
// points, as competitions score them in spirit: goal is worth the most, faster is better, landing short scores distance
function xcScore(T, ms, made) {
  if (ms) { const ref = T.km * 1000 / 7; return Math.round(600 + 400 * Math.min(1, ref / (ms / 1000))); }   // 7 m/s (25 km/h) course speed earns full time points
  return Math.round(600 * made / (T.km * 1000));
}
function xcBegin(gp, t, task, comp) {   // t: the wall clock (Date.now()), which picks the day's task (or a competition task, comp.js); the race clock is xcStep's
  const T = task || xcTask(t);
  Object.assign(xc, { on: true, task: T, idx: 0, t0: 0, t: 0, phase: 'start', made: 0, msg: '', sent: false, comp: comp || null });
  if (typeof guideReset === 'function') guideReset();
  gp.arcade = false; gp.noCruise = true; gp.cruiseV = 0; gp.boost = 0; gp.dive = 0; gp.updraft = 0;
  gp.wc = typeof wingClassNow === 'function' ? wingClassNow() : null;   // your wing class (wingclass.js)
  // an air start just off launch, facing down the valley at trim speed
  // (launch sits on a cliff edge: 60 m out the ground is 650 m lower, so the start height comes from launch itself)
  gp.px = LAUNCH.x; gp.pz = LAUNCH.z + 60; gp.py = Math.max(terrainHeight(LAUNCH.x, LAUNCH.z), terrainHeight(gp.px, gp.pz)) + 40; gp.heading = 0; gp.roll = gp.rollRate = gp.pitch = gp.pitchRate = 0;
  gp.airspeed = 10.5; gp.vy = 0; gp.state = 'flying'; gp.veh = 0;
  return T;
}
function xcStop(gp, why) {
  if (!xc.on) return;
  xc.on = false; xc.phase = why || 'off'; xc.hint = '';
  if (gp) { gp.arcade = true; gp.noCruise = false; }
}
// every frame while the task runs; returns nothing, pushes 'xc:goal' / 'xc:out' for the UI
function xcStep(gp, dt, now) {
  if (!xc.on) return;
  const T = xc.task, P = T.pts;
  if (gp.arcade || gp.state === 'vehicle' || worldOf(gp.px, gp.pz) !== 0) { xc.msg = '🏁 XC task abandoned'; xc.out.push('xc:abandon'); xcStop(gp, 'abandon'); return; }
  if (xc.idx > 0) xc.t = now - xc.t0;
  if (xc.idx === 0) {   // exit start: the clock starts as you leave the start cylinder
    if (Math.hypot(gp.px - P[0].x, gp.pz - P[0].z) > P[0].r && gp.state === 'flying') { xc.idx = 1; xc.t0 = now; xc.t = 0; xc.msg = '🏁 Start! The clock is running · next ' + P[1].name; xc.out.push('xc:start'); }
  } else if (gp.state === 'flying' && Math.hypot(gp.px - P[xc.idx].x, gp.pz - P[xc.idx].z) < P[xc.idx].r) {
    if (xc.idx === P.length - 1) {   // goal
      const ms = Math.round(xc.t), pts = xcScore(T, ms, 0), prev = xc.best;
      xc.best = prev ? Math.min(prev, ms) : ms; xc.made = T.km * 1000; xc.phase = 'goal';
      xc.msg = '🏆 Goal! ' + T.km.toFixed(1) + ' km in ' + xcClock(ms) + ' · ' + pts + ' points' + (prev && ms >= prev ? ' · your best today is ' + xcClock(prev) : '');
      xc.out.push('xc:goal'); xc.on = false; xc.result = { ms, pts, day: T.day, comp: xc.comp };
      return;   // stays on the real wing until you land (see xcAfter)
    }
    xc.msg = '✅ ' + P[xc.idx].name + ' tagged · next ' + P[xc.idx + 1].name; xc.idx++; xc.out.push('xc:tp');
  }
  xc.made = xc.idx ? xcMade(T, xc.idx, gp.px, gp.pz) : 0;
  if (gp.state === 'landed' || gp.state === 'crashed' || gp.state === 'walking') {
    const pts = xcScore(T, 0, xc.made);
    xc.msg = (gp.state === 'crashed' ? '💥 ' : '🪂 ') + 'Landed out · ' + (xc.made / 1000).toFixed(1) + ' of ' + T.km.toFixed(1) + ' km · ' + pts + ' points';
    xc.result = { ms: 0, pts, day: T.day, made: xc.made, comp: xc.comp }; xc.out.push('xc:out'); xcStop(gp, 'out');
    return;
  }
  const n = P[xc.idx], d = Math.max(0, Math.hypot(n.x - gp.px, n.z - gp.pz) - n.r);
  let rel = Math.atan2(n.x - gp.px, n.z - gp.pz) - gp.heading; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
  const arrow = VARIO_ARROWS[((Math.round(rel / (Math.PI / 4)) % 8) + 8) % 8];
  xc.hint = xc.idx === 0 ? '🏁 XC · leave the start cylinder (1 km round launch) to start the clock · then ' + P[1].name
    : '🏁 XC ' + (xc.idx < P.length - 1 ? 'TP ' + xc.idx + '/' + XC_TP_N + ' ' : '') + n.name + ' ' + arrow + ' ' + (d / 1000).toFixed(1) + ' km · ' + xcClock(xc.t) + ' · ' + (xc.made / 1000).toFixed(1) + '/' + T.km.toFixed(1) + ' km';
}
// after goal you are still on the real wing: back to the arcade one once you are down
function xcAfter(gp) { if (!xc.on && xc.phase === 'goal' && gp.state !== 'flying' && !gp.arcade) { gp.arcade = true; gp.noCruise = false; xc.phase = 'done'; } }
function xcClock(ms) { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

// the cylinders: a ring of tall posts round the next one (orange, the goal green), the others faint
function writeXC(gp, k, time) {
  if (!xc.on || !xc.task) return k;
  const P = xc.task.pts;
  for (let i = 0; i < P.length; i++) {
    const next = i === xc.idx, goal = i === P.length - 1;
    if (!next && i < xc.idx) continue;
    if (!next && Math.hypot(P[i].x - camX, P[i].z - camZ) > 9000) continue;
    const N = next ? 20 : 8, cr = goal ? 0.25 : next ? 1 : 0.8, cg = goal ? 0.95 : next ? 0.55 : 0.8, cb = goal ? 0.35 : next ? 0.1 : 0.85;
    const pulse = next ? 1 + 0.15 * Math.sin(time * 3) : 1;
    for (let s = 0; s < N; s++) {
      const a = s / N * Math.PI * 2 + (i === 0 ? time * 0.05 : 0), x = P[i].x + Math.cos(a) * P[i].r, z = P[i].z + Math.sin(a) * P[i].r, y = drawnHeight(x, z);
      beam(k++, x, y, z, x, y + (next ? 260 : 120), z, 2.2 * pulse, 2.2 * pulse, cr, cg, cb);
    }
    if (next) { const y = drawnHeight(P[i].x, P[i].z); sprite(k++, P[i].x, y + 280 + Math.sin(time * 2) * 6, P[i].z, 14, cr, cg, cb, 3); }
  }
  return k;
}
