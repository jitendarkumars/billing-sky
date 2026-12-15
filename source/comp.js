// ---- the Bir Open: a competition week of six XC tasks, and griffons as guides ----
// Bir Billing hosted India's first Paragliding World Cup in October 2015: weather cut it to five tasks in nine days.
// This is the club version: six tasks set from the same rules as the daily XC league (xc.js), flown whenever you like,
// one after another, against ten pilots of the valley. Each task scores like the league (goal is worth the most,
// faster is better, landing short scores your distance); the week is the sum, highest wins.
// Griffons: pilots in the Himalaya follow the vultures to the thermals, and a griffon that lives on these slopes knows
// where the air is rising. On a task, when you are low and lost, one peels off toward the nearest good climb and starts
// circling in it: follow it. DOM-free (runs in node for the tests); drawing is writeGuide() ----
const COMP = { tasks: 6, seed: 900000,
  field: [['Tenzin', 0.92], ['Asha', 0.86], ['Vikram', 0.8], ['Pema', 0.72], ['Meera', 0.66], ['Kabir', 0.58], ['Rohan', 0.5], ['Dolma', 0.42], ['Arjun', 0.34], ['Ravi', 0.25]] };
function compOf(L) { return L.comp || (L.comp = { week: 1, pts: [], weeks: 0, best: 0 }); }
function compTask(week, k) { return xcTaskFor(COMP.seed + week * 16 + k); }
// the next task to fly (0-based): after the sixth, a new week starts at its first
function compNext(L) { const C = compOf(L); return C.pts.length >= COMP.tasks ? 0 : C.pts.length; }
// a rival's task, the same every time for that week and task: strong pilots make goal more often, and faster
function compRival(skill, week, k, i) {
  const r = makeRng(COMP.seed + week * 131 + k * 17 + i * 7 + 0.25); r();
  const goal = r() < 0.15 + skill * 0.75, q = r();
  return goal ? Math.round(600 + 400 * Math.min(1, 0.35 + 0.65 * skill * (0.7 + 0.3 * q))) : Math.round(600 * (0.25 + 0.7 * q * skill));
}
function compTable(C, n) {
  const sum = a => a.reduce((s, v) => s + v, 0);
  const t = [{ name: 'You', you: true, pts: sum(C.pts.slice(0, n)) }];
  COMP.field.forEach(([name, skill], i) => { let p = 0; for (let k = 0; k < n; k++) p += compRival(skill, C.week, k, i); t.push({ name, pts: p }); });
  t.sort((a, b) => b.pts - a.pts || (a.you ? -1 : 1));
  return t;
}
// your task result goes into the week; returns the standings
function compRecord(L, pts) {
  const C = compOf(L);
  if (C.pts.length >= COMP.tasks) C.pts = [];
  C.pts.push(Math.max(0, Math.round(pts)));
  const n = C.pts.length, table = compTable(C, n), place = table.findIndex(p => p.you) + 1, final = n >= COMP.tasks;
  const week = C.week;
  if (final) { C.weeks++; if (!C.best || place < C.best) C.best = place; C.week++; }
  return { task: n, final, place, table, week };
}

// ---- griffons as guides ----
const guide = { on: false, x: 0, y: 0, z: 0, tx: 0, tz: 0, ti: -1, phase: '', t: 0, cool: 0, look: 0, hint: '', ang: 0 };
function guideReset() { Object.assign(guide, { on: false, ti: -1, phase: '', t: 0, cool: 0, look: 0, hint: '' }); }
// the climb worth showing: a thermal that is working at your height, ahead of you rather than behind, within 3 km
function guidePick(gp) {
  let best = -1, bs = 0;
  for (let i = 0; i < THERMALS.length; i++) {
    const T = THERMALS[i], d = Math.hypot(T.x - gp.px, T.z - gp.pz);
    if (d < 250 || d > 3000) continue;
    const w = thermalLift(T.x, gp.py, T.z); if (w < 1.2) continue;
    const ahead = ((T.x - gp.px) * Math.sin(gp.heading) + (T.z - gp.pz) * Math.cos(gp.heading)) / d;   // -1 behind .. 1 ahead
    const s = w / (0.6 + d / 1000) * (1.2 + 0.4 * ahead);
    if (s > bs) { bs = s; best = i; }
  }
  return best;
}
// every frame on a task (xc.on): low (under 600 m over the ground) and not climbing, a griffon comes to show the way
function guideStep(gp, dt) {
  guide.hint = '';
  if (!xc.on || gp.arcade || gp.state !== 'flying' || worldOf(gp.px, gp.pz) !== 0) { if (guide.on) guide.on = false; return; }
  guide.cool = Math.max(0, guide.cool - dt);
  const agl = gp.py - terrainHeight(gp.px, gp.pz);
  if (!guide.on) {
    guide.look += dt; if (guide.look < 1) return; guide.look = 0;
    if (guide.cool > 0 || agl > 600 || thermalLift(gp.px, gp.py, gp.pz) > 0.8) return;
    const i = guidePick(gp); if (i < 0) return;
    const T = THERMALS[i];
    Object.assign(guide, { on: true, ti: i, tx: T.x, tz: T.z, phase: 'lead', t: 0, withT: 0,
      x: gp.px + Math.sin(gp.heading) * 60, y: gp.py + 25, z: gp.pz + Math.cos(gp.heading) * 60, ang: 0 });
    return;
  }
  guide.t += dt;
  const T = THERMALS[guide.ti], dP = Math.hypot(T.x - gp.px, T.z - gp.pz);
  if (guide.phase === 'lead') {   // a griffon glides at about 13 m/s, a little above you, straight to the climb
    const dx = guide.tx - guide.x, dz = guide.tz - guide.z, d = Math.hypot(dx, dz), v = 13 * dt;
    if (d <= 70) { guide.phase = 'circle'; guide.ang = Math.atan2(guide.z - guide.tz, guide.x - guide.tx); }
    else { guide.x += dx / d * v; guide.z += dz / d * v; }
    guide.y += ((gp.py + 25) - guide.y) * Math.min(1, dt * 0.5);
  } else {   // circling in the core and climbing with it, 70 m round: a turn about every 34 s at a griffon's 13 m/s
    guide.ang += 13 / 70 * dt;
    guide.x = guide.tx + Math.cos(guide.ang) * 70; guide.z = guide.tz + Math.sin(guide.ang) * 70;
    guide.y += Math.max(0.5, thermalLift(guide.tx, guide.y, guide.tz) * 0.8) * dt;
  }
  let rel = Math.atan2(guide.tx - gp.px, guide.tz - gp.pz) - gp.heading; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
  const arrow = VARIO_ARROWS[((Math.round(rel / (Math.PI / 4)) % 8) + 8) % 8];
  if (dP < 220) {   // you are with it: the bird leaves you to the climb, and will not come back for a while
    guide.hint = '🦅 In the griffon\'s thermal: turn with it and climb';
    guide.withT = (guide.withT || 0) + dt;
    if (guide.withT > 6 && thermalLift(gp.px, gp.py, gp.pz) > 0.8) { guide.on = false; guide.cool = 90; guide.hint = ''; }
  } else guide.hint = '🦅 A griffon ' + (guide.phase === 'lead' ? 'glides toward' : 'circles in') + ' a thermal · ' + (dP / 1000).toFixed(1) + ' km ' + arrow + ' · follow it';
  if (guide.t > 150 || agl < 40) { guide.on = false; guide.cool = 30; guide.hint = ''; }   // gave up, or you are landing
}
function writeGuide(gp, k, time) {
  if (!guide.on || Math.hypot(guide.x - camX, guide.z - camZ) > 5000) return k;
  // heading of travel: toward the climb while leading, round the circle once there
  const tx = guide.phase === 'lead' ? (guide.tx - guide.x) : -Math.sin(guide.ang), tz = guide.phase === 'lead' ? (guide.tz - guide.z) : Math.cos(guide.ang);
  const n = Math.hypot(tx, tz) || 1, fx = tx / n, fz = tz / n, flap = Math.sin(time * 1.1) * 0.2;
  const x = guide.x, y = guide.y, z = guide.z;
  soar(x, y, z, Math.atan2(fx, fz), 2.8, guide.phase === 'lead' ? 0 : 0.3, flap * 0.4, [0.52, 0.42, 0.3]);   // a Himalayan griffon: pale buff body, dark wings 2.8 m across
  if (Math.hypot(x - gp.px, z - gp.pz) > 300) sprite(k++, x, y + 3, z, 2.2, 0.95, 0.85, 0.6, 2);   // a glint so you can find it
  return k;
}
