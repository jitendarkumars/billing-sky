// ---- computer pilots: a busy sky over Bir ----
// Ten pilots fly the Bir valley the way pilots there do: they launch off Billing, glide to a thermal, circle up in it
// and glide on to the next, and land in the field at Bir when the lift runs out, then take the jeep back up. They find
// lift as real pilots do, by going where it is known to be and where others are already climbing, and they keep the
// rule of the air for thermals: the first glider in a thermal sets the direction of turn and everyone after turns the
// same way. On an XC task day half of them fly the task, so you can follow a gaggle round the course. They are marked
// as computer pilots wherever they are named, they keep clear of you, and they stay down in rain, storms, fog and at
// night. Settings can turn them off. DOM-free (runs in node for tests).
const AI_N = 10;
const AI_NAMES = ['Anil', 'Bhavna', 'Chetan', 'Deepa', 'Gaurav', 'Hema', 'Jatin', 'Kiran', 'Lobsang', 'Mohan', 'Nisha', 'Pema', 'Ravi', 'Shalini',
  'Tashi', 'Uday', 'Varun', 'Yangchen', 'Dolma', 'Sunil'];
const AI_COLS = [[0.95, 0.35, 0.2], [0.2, 0.55, 0.95], [0.98, 0.8, 0.2], [0.3, 0.75, 0.4], [0.85, 0.3, 0.7], [0.95, 0.55, 0.15], [0.3, 0.8, 0.85], [0.9, 0.9, 0.92], [0.55, 0.35, 0.85], [0.8, 0.2, 0.3]];
const AI_V = 10.5, AI_SINK = 1.1, AI_GLIDE = 8;   // trim speed, still-air sink, the glide they plan with (a margin under the wing's 9.5)
const ai = { on: true, list: [], rng: null, t: 0, seeded: false };

function aiSet(on) { ai.on = !!on; if (!ai.on) { ai.list.length = 0; ai.seeded = false; } }   // Settings · computer pilots
function aiReset(seed) {
  ai.rng = makeRng(seed || 4242); ai.list.length = 0; ai.t = 0; ai.seeded = true;
  const R = ai.rng, names = AI_NAMES.slice();
  for (let i = 0; i < AI_N; i++) {
    const name = names.splice((R() * names.length) | 0, 1)[0];
    const p = { i, name, col: AI_COLS[i % AI_COLS.length], x: LAUNCH.x, y: 0, z: LAUNCH.z, h: 0, roll: 0, state: 'wait', waitT: 5 + i * 25 + R() * 20,
      th: -1, last: -1, dir: 1, a: 0, R: 28 + R() * 14, weakT: 0, skill: 0.75 + R() * 0.25, task: i % 2 === 0, tp: 1, tx: 0, tz: 0, downT: 0 };
    if (i < 6) aiPlace(p, i);   // most are already up when you arrive: the sky is busy from the start
    ai.list.push(p);
  }
}
// a pilot already flying, partway up one of the valley thermals
function aiPlace(p, i) {
  const t = THERMALS[i % 9], R = ai.rng;
  p.th = i % 9; p.state = 'climb'; p.a = R() * Math.PI * 2;
  p.dir = aiDirIn(p.th, p) || (R() < 0.5 ? 1 : -1);
  p.x = t.x + Math.sin(p.a) * p.R; p.z = t.z + Math.cos(p.a) * p.R;
  p.y = Math.min(t.top - 150, terrainHeight(p.x, p.z) + 500 + R() * 700);
}
// the turn already set in a thermal by whoever is in it: another computer pilot, or you (+1 clockwise from above)
function aiDirIn(th, me, gp) {
  for (const q of ai.list) if (q !== me && q.state === 'climb' && q.th === th) return q.dir;
  if (gp && gp.state === 'flying' && Math.abs(gp.roll) > 10 * DEG) { const t = THERMALS[th]; if (Math.hypot(gp.px - t.x, gp.pz - t.z) < t.r * 1.5) return gp.roll > 0 ? -1 : 1; }
  return 0;
}
// can they fly at all right now? Not in rain, storms, fog or the dark
function aiFlyable(w) { return w.night < 0.45 && w.rain < 0.3 && w.fog < 0.6 && w.storm < 2; }
// the next thermal: within a safe glide, not the one just left, better if strong, near, on the way, or already working
function aiPick(p, gp) {
  let best = -1, bs = -1e9;
  const hx = p.task && xc.on && xc.task ? xc.task.pts[Math.min(p.tp, xc.task.pts.length - 1)] : null;
  for (let i = 0; i < THERMALS.length; i++) {
    const t = THERMALS[i]; if (i === p.last || t.route || worldOf(t.x, t.z) !== 0) continue;   // not the hike route's thermals up the valley: they fly Bir
    const d = Math.hypot(t.x - p.x, t.z - p.z), arrive = p.y - d / AI_GLIDE, ground = terrainHeight(t.x, t.z);
    if (arrive < ground + 180 || arrive > t.top - 120) continue;
    let sc = t.str * 1.6 - d / 900;
    for (const q of ai.list) if (q.state === 'climb' && q.th === i) sc += 0.8;   // a gaggle marks the lift
    if (hx) { const dn = Math.hypot(hx.x - t.x, hx.z - t.z), dc = Math.hypot(hx.x - p.x, hx.z - p.z); sc += (dc - dn) / 700; }
    sc += (ai.rng() - 0.5) * 0.6;
    if (sc > bs) { bs = sc; best = i; }
  }
  return best;
}
// every frame while you are in the Bir valley. w: { night, rain, fog, storm (warning level) }
function aiStep(gp, dt, w) {
  if (!ai.on) return;
  if (!ai.seeded) aiReset();
  ai.t += dt;
  const ok = aiFlyable(w);
  for (const p of ai.list) {
    if (p.state === 'wait') {   // at launch, laying out the wing
      p.x = LAUNCH.x + (p.i - 4.5) * 9; p.z = LAUNCH.z - 25 - (p.i % 3) * 6; p.y = terrainHeight(p.x, p.z) + 1.2; p.h = 0; p.roll = 0;
      p.waitT -= dt;
      if (p.waitT <= 0 && ok && !ai.list.some(q => q !== p && q.state === 'glide' && Math.hypot(q.x - LAUNCH.x, q.z - LAUNCH.z) < 120)) {
        p.x = LAUNCH.x + (ai.rng() - 0.5) * 40; p.z = LAUNCH.z + 60; p.y = Math.max(terrainHeight(LAUNCH.x, LAUNCH.z), terrainHeight(p.x, p.z)) + 40;
        p.h = (ai.rng() - 0.5) * 0.5; p.state = 'glide'; p.th = aiPick(p, gp); p.last = -1; p.tp = 1;
      }
      continue;
    }
    if (p.state === 'down') {   // landed: packing up, then the jeep back to launch
      p.roll = 0; p.downT -= dt;
      if (p.downT <= 0) { p.state = 'wait'; p.waitT = 30 + ai.rng() * 60; }
      continue;
    }
    // ---- in the air ----
    const ground = drawnHeight(p.x, p.z), agl = p.y - ground;
    let lift = thermalLift(p.x, p.y, p.z);
    if (typeof stormLift === 'function' && storm.cells.length) lift += stormLift(p.x, p.y, p.z);
    if (!ok && p.state !== 'land') { p.state = 'land'; p.th = -1; }   // the weather is turning: everyone heads for the field
    if (p.state === 'climb') {
      const t = THERMALS[p.th], om = AI_V / p.R;
      p.a += p.dir * om * dt;
      // stay spread round the circle from anyone at about the same height
      for (const q of ai.list) if (q !== p && q.state === 'climb' && q.th === p.th && Math.abs(q.y - p.y) < 40) { let da = q.a - p.a; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < 1.2) p.a -= Math.sign(da || 1) * 0.4 * dt; }
      p.x = t.x + Math.sin(p.a) * p.R; p.z = t.z + Math.cos(p.a) * p.R;
      p.h = p.a + p.dir * Math.PI / 2; p.roll = -p.dir * Math.atan(AI_V * AI_V / (9.81 * p.R));
      const vy = lift - AI_SINK / Math.cos(p.roll);
      p.y += vy * dt;
      p.weakT = vy < 0.25 ? p.weakT + dt : 0;
      if (p.y > t.top - 60 * p.skill || p.weakT > 18) { p.last = p.th; p.state = 'glide'; p.th = aiPick(p, gp); p.weakT = 0; }
    } else {
      // gliding: to a thermal, the next turnpoint on a task day, or the field
      let tx, tz;
      const T = p.task && xc.on && xc.task ? xc.task : null;
      if (p.state === 'land') { tx = FIELD.x + (p.i - 4.5) * 25; tz = FIELD.z + ((p.i % 3) - 1) * 40; }
      else if (T && p.tp < T.pts.length && (p.th < 0 || p.y - ground > 700)) { const P = T.pts[p.tp]; tx = P.x; tz = P.z; if (Math.hypot(P.x - p.x, P.z - p.z) < P.r) { p.tp++; if (p.tp >= T.pts.length) p.state = 'land'; } }
      else if (p.th >= 0) { tx = THERMALS[p.th].x; tz = THERMALS[p.th].z; }
      else { tx = FIELD.x; tz = FIELD.z; p.state = 'land'; }
      let want = Math.atan2(tx - p.x, tz - p.z), dh = want - p.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      // keep clear of you: turn away when you are close
      if (gp && gp.state === 'flying') { const dx = gp.px - p.x, dz = gp.pz - p.z, dd = Math.hypot(dx, dz); if (dd < 60 && Math.abs(gp.py - p.y) < 30) { const side = Math.atan2(dx, dz) - p.h; dh -= Math.sign(Math.sin(side) || 1) * 1.2; } }
      const turn = Math.max(-0.45, Math.min(0.45, dh * 1.2));
      p.h += turn * dt; p.roll += (-turn * 1.1 - p.roll) * Math.min(1, dt * 3);
      const fast = p.state === 'glide' && T && p.y - ground > 800, v = fast ? 13 : AI_V;
      let sink = (fast ? 1.6 : AI_SINK) + (w.rain || 0) * 0.6;   // a wet wing sinks more, as yours does
      if (p.state === 'land') {   // coming down: big ears and bar while well above the glide to the field, a spiral over it
        const df = Math.hypot(tx - p.x, tz - p.z), over = p.y - (terrainHeight(tx, tz) + 60 + df / AI_GLIDE);
        if (df < 300 && agl > 90) { sink += 5; p.roll = -p.dir * 0.85; p.h += p.dir * 0.9 * dt; }
        else if (over > 120) sink += 2;
        lift *= 0.2;   // and they stay out of the thermals
      }
      p.x += Math.sin(p.h) * v * dt + WIND.x * dt; p.z += Math.cos(p.h) * v * dt + WIND.z * dt;
      p.y += (lift - sink) * dt;
      // in a thermal worth having: start circling, the way the first pilot there set it
      if (p.state === 'glide' && p.th >= 0) {
        const t = THERMALS[p.th], d = Math.hypot(t.x - p.x, t.z - p.z);
        if (d < p.R + 6) { p.state = 'climb'; p.dir = aiDirIn(p.th, p, gp) || (ai.rng() < 0.5 ? 1 : -1); p.a = Math.atan2(p.x - t.x, p.z - t.z); }
        else if (p.y - d / AI_GLIDE < terrainHeight(t.x, t.z) + 120) p.th = aiPick(p, gp);   // it is out of reach after all
        if (p.th < 0) p.state = 'land';
      }
      if (p.state === 'glide' && agl < 220 && p.th < 0) p.state = 'land';
    }
    // the valley's walls, as for you (physics.js), and the ground
    if (!inWorld(0, p.x, p.z)) { p.h += Math.PI * dt * 2; p.x = Math.max(-5900, Math.min(5900, p.x)); }
    const gy = drawnHeight(p.x, p.z);
    if (p.y < gy + 1.2) { p.y = gy + 1.2; p.state = 'down'; p.th = -1; p.roll = 0; p.downT = 40 + ai.rng() * 40; }
  }
}
// draw them: canopies in the air, a figure and a bundled wing on the ground (only near the camera)
function writeAI(gp, k) {
  if (!ai.on || !ai.seeded || worldOf(camX, camZ) !== 0) return k;
  for (const p of ai.list) {
    if (Math.hypot(p.x - camX, p.z - camZ) > 6000) continue;
    if (p.state === 'wait' || p.state === 'down') {
      const gy = p.y - 1.2, c = p.col;
      person({ head: 'headcap', top: c, low: PILOT_LOW, cap: c }, p.x, gy, p.z, p.h, 0, 0, 1, 0, 0);
      solidBall(p.x + 1.2, gy + 0.35, p.z, 0.7, 0.35, 0.45, c[0], c[1], c[2], 0.3, 0);   // the wing in its bag
    } else k = flyerDraw(k, p.x, p.y, p.z, p.h, p.roll, p.col[0], p.col[1], p.col[2], 0.35);
  }
  return k;
}
// their name tags, marked as computer pilots, only when near enough to matter
function aiTags(gp, put) {
  if (!ai.on || !ai.seeded || worldOf(gp.px, gp.pz) !== 0) return;
  for (const p of ai.list) {
    const d = Math.hypot(p.x - gp.px, p.z - gp.pz); if (d > 1800) continue;
    put(p.x, p.y + (p.state === 'wait' || p.state === 'down' ? 1.6 : 9), p.z, p.name + ' · computer pilot' + (p.state === 'climb' ? ' ↻' : ''), 'ai');
  }
}
// how many are circling in the thermal nearest a point (for the radio and the lessons): "the gaggle is working"
function aiGaggleNear(x, z, r) { let n = 0; for (const p of ai.list) if (p.state === 'climb' && Math.hypot(p.x - x, p.z - z) < r) n++; return n; }
