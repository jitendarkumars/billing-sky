// ---- landings off the menu: the trees of the Bir valley, the accuracy league and the style programme ----
// Trees: fly the real wing low over the forest and a pine can catch you. What instructors teach for a tree landing that
// cannot be avoided: slow right down, aim for the middle of one tree (not its edge, where a line or a cell snags and the
// wing folds), legs together and arms over your face. Then stay clipped in and wait: many tree injuries come from trying
// to climb down alone. So: S at the moment of impact is the brace, and help comes with a rope if you wait for it.
// Only the player's real wing is caught (treePilot); the arcade wing and the computer pilots fly as before.
// DOM-free (runs in node for the tests) ----
const TREE = { data: null, count: 0, grid: null, cell: 32, rescue: 14, climb: 1.6 };
let treePilot = null;   // the glider trees can catch (game.js sets it to the player)
function treesSet(data, count) {
  TREE.data = data; TREE.count = count; TREE.grid = new Map();
  for (let i = 0; i < count; i++) {
    const o = i * 12, k = treeKey(Math.floor(data[o] / TREE.cell), Math.floor(data[o + 2] / TREE.cell));
    const a = TREE.grid.get(k); if (a) a.push(i); else TREE.grid.set(k, [i]);
  }
}
function treeKey(cx, cz) { return (cx + 32768) * 65536 + (cz + 32768); }
// a pine is a cone: radius sx at its foot, nothing at its tip. The pilot hangs ~7 m under the wing, and the wing is
// about 11 m across, so a tree catches either the harness on the cone or the wing on the cone's upper part.
function treeAt(x, y, z) {
  if (!TREE.grid) return -1;
  const D = TREE.data, cx = Math.floor(x / TREE.cell), cz = Math.floor(z / TREE.cell);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const a = TREE.grid.get(treeKey(cx + i, cz + j)); if (!a) continue;
    for (const t of a) {
      const o = t * 12, ht = D[o + 4], R = D[o + 3], up = y - D[o + 1];
      if (up > ht + 7.5 || up < -2) continue;
      const d = Math.hypot(x - D[o], z - D[o + 2]);
      const rP = up < ht ? R * (1 - Math.max(0, up) / ht) : -1, uw = up + 7, rW = uw < ht ? R * (1 - Math.max(0, uw) / ht) : -1;
      if (d < rP + 0.6 || d < rW + 2.5) return t;
    }
  }
  return -1;
}
// a look ahead along the flight path (3 s): is a tree coming?
function treeAhead(g) {
  if (g !== treePilot || g.arcade || !TREE.grid) return false;
  if (g.py - drawnHeight(g.px, g.pz) > 45) return false;
  for (const s of [1, 2, 3]) if (treeAt(g.px + g.vx * s, g.py + Math.min(0, g.vy) * s, g.pz + g.vz * s) >= 0) return true;
  return false;
}
const TREE_WARN = '🌲 Trees ahead: slow down with S and aim for the middle of one. Legs together, arms over your face';
// in flight, after the move: caught? (gliderStep returns at once if so)
function treeCatch(g) {
  if (g !== treePilot || g.arcade || g.state !== 'flying') return false;
  const t = treeAt(g.px, g.py, g.pz);
  if (t < 0) {
    const warn = treeAhead(g);
    if (warn) g.message = TREE_WARN; else if (g.message === TREE_WARN) g.message = '';
    return false;
  }
  const D = TREE.data, o = t * 12, gs = Math.hypot(g.vx, g.vz), braced = g.brakePos > 0.6;
  const ht = D[o + 4], hang = Math.max(3, ht * 0.5), tx = D[o], tz = D[o + 2];
  // into the tree, toward the trunk: the pilot ends up hanging a little out from it, under the wing on the crown
  const d = Math.hypot(g.px - tx, g.pz - tz) || 1, off = Math.min(d, D[o + 3] * 0.45);
  g.px = tx + (g.px - tx) / d * off; g.pz = tz + (g.pz - tz) / d * off; g.py = D[o + 1] + hang;
  g.tree = { i: t, t: 0, hang, braced, gs, hard: gs > 12 || (gs > 8.5 && !braced), climb: 0, base: D[o + 1], done: '' };
  g.state = 'tree'; g.vx = g.vy = g.vz = 0; g.airspeed = 0; g.roll = 0; g.rollRate = 0; g.pitch = 0; g.pitchRate = 0;
  g.landVS = 0; g.landGS = gs; g.cruiseV = 0;
  g.message = treeMsg(g);
  return true;
}
function treeMsg(g) {
  const T = g.tree, left = Math.max(0, Math.ceil(TREE.rescue - T.t));
  return '🌲 In a pine, ' + Math.round(T.hang) + ' m up' + (T.hard ? ' · that hit hard: brace next time (S: slow, legs together)' : T.braced ? ' · braced well' : '') +
    '\nStay clipped in: help is coming with a rope (' + left + ' s). Holding W tries to climb down alone';
}
// hanging in the tree: wait for the rope, or try to climb down (W held) and, from more than 3 m, fall
function treeStep(g, dt, inp) {
  const T = g.tree; if (!T) { g.state = 'flying'; return; }
  T.t += dt;
  T.climb = inp.w ? T.climb + dt : Math.max(0, T.climb - dt * 2);
  const down = (state, vs, msg) => {
    g.state = state; g.landVS = vs; g.landGS = 0; g.py = drawnHeight(g.px, g.pz) + 1.2; g.message = msg; T.done = state;
    g.treeDown = true;
    if (typeof logbook !== 'undefined' && logbook) logbook.trees = (logbook.trees || 0) + 1;
  };
  if (T.climb > TREE.climb) {
    if (T.hang > 3) return down('crashed', Math.sqrt(2 * 9.81 * (T.hang - 1)), 'You fell climbing down alone from ' + Math.round(T.hang) + ' m. Stay clipped in and wait for the rope');
    return down('landed', 1, 'Climbed down from the low branches');
  }
  if (T.t >= TREE.rescue) {
    if (T.hard) return down('crashed', 5.5, 'Lowered down on a rope, bruised: the branches hit hard. Slow down and brace next time');
    return down('landed', 0.5, 'Lowered down on a rope by the villagers. The wing comes out of the pine with a few small tears');
  }
  g.message = treeMsg(g);
}

// ---- the accuracy league: land on the dead centre ----
// Scored as in paragliding accuracy: the distance in centimetres from the first point of contact to the edge of the
// 2 cm dead-centre disc, lowest total wins. Real events cap a landing at 200 cm (an electronic pad, 1, 5 and 10 m
// circles); this league counts out to the 10 m circle (1000 cm), the score for anything outside it, a fall or a crash.
// A fall: touching down faster than 2.5 m/s, or arriving at more than 25 km/h over the ground (no real flare: the
// school's flare standard, school.js), too fast to stay on your feet.
const ACC_RUN = 25 / 3.6;
const ACC = { cap: 1000, dc: 1, rounds: 5,
  field: [['Asha', 0.12], ['Tenzin', 0.18], ['Vikram', 0.26], ['Meera', 0.35], ['Kabir', 0.45], ['Dolma', 0.6], ['Ravi', 0.8]] };
function accCm(g) {
  if (g.state !== 'landed' || g.treeDown) return ACC.cap;
  if ((g.landVS || 0) > 2.5 || (g.landGS || 0) > ACC_RUN) return ACC.cap;
  const d = Math.hypot(g.px - FIELD.x, g.pz - FIELD.z) * 100 - ACC.dc;
  return Math.min(ACC.cap, Math.max(0, Math.round(d)));
}
// the computer pilots' round, the same every time for that season and round
function accRival(skill, season, round, k) {
  const r = makeRng(season * 977 + round * 131 + k * 17 + 0.5);
  r(); const u = r(), miss = r() < skill * 0.25;
  return miss ? ACC.cap : Math.min(ACC.cap, Math.round(u * u * skill * 900));
}
// adds your round to the season (L.acc in the logbook) and returns the standings
function accRound(L, cm) {
  L.acc = L.acc || { season: 1, rounds: [], best: 0, seasons: 0 };
  const A = L.acc;
  if (A.rounds.length >= ACC.rounds) A.rounds = [];
  A.rounds.push(cm);
  const n = A.rounds.length, sum = a => a.reduce((s, v) => s + v, 0);
  const table = [{ name: 'You', you: true, cm: sum(A.rounds) }];
  ACC.field.forEach(([name, skill], k) => {
    let t = 0; for (let r = 0; r < n; r++) t += accRival(skill, A.season, r, k);
    table.push({ name, cm: t });
  });
  table.sort((a, b) => a.cm - b.cm || (a.you ? -1 : 1));
  const place = table.findIndex(p => p.you) + 1, final = n >= ACC.rounds;
  if (final) { A.seasons++; if (!A.best || place < A.best) A.best = place; A.season++; }
  return { round: n, final, place, table, season: final ? A.season - 1 : A.season };
}

// ---- the style programme: wingovers, 360s, a spiral and big ears over the field, then a landing on the target ----
// Judged the way acro events split it: technical (what you flew, 40), choreography (variety and flow, 30) and the
// landing (30). The style wing banks to 55° (g.acro); past 35° of bank the wing dives as a real spiral does.
// the style wing's bank limit: 30° as usual; a quick swing from one side straight to the other carries the energy of
// the last swing into a 50° wingover; Shift (lean in hard) with a turn key winds it down to 55°, into a spiral
function acroBank(g, side, dt, inp) {
  const cur = g.acroSide || 0;
  if (side !== cur) {
    if (cur !== 0) { g.acroPrev = cur; g.acroPrevHold = g.acroHold; g.acroOff = 0; }
    if (side !== 0) g.acroSwing = g.acroPrev === -side && (g.acroOff || 0) < 0.5 && (g.acroPrevHold || 0) < 2.2;
    g.acroSide = side; g.acroHold = 0;
  }
  g.acroHold = (g.acroHold || 0) + dt;
  if (side === 0) { g.acroOff = (g.acroOff || 0) + dt; return 30; }
  if (inp.run) return 55;
  return g.acroSwing && g.acroHold < 1.8 ? 50 : 30;
}
const STYLE = { wingover: 38 * DEG, turn: 20 * DEG, spiral: 45 * DEG };
function styleNew() { return { list: [], peakS: 0, peakA: 0, peakT: -9, lastPeakT: -9, turnAcc: 0, turnDir: 0, turnMaxBank: 0, turnSink: 0, ears: 0, earsDone: false, lastT: 0, gap: 0, t: 0 }; }
function styleTrack(g, S, dt) {
  if (g.state !== 'flying') return;
  S.t += dt;
  const agl = g.py - terrainHeight(g.px, g.pz);
  const add = kind => { S.list.push({ kind, t: S.t }); if (agl > 120) S.gap = Math.max(S.gap, S.t - S.lastT); S.lastT = S.t; };
  // wingovers: swings from one side to the other, each past 38° of bank and within 4 s of the last
  const r = g.roll, s = Math.sign(r);
  if (Math.abs(r) > STYLE.wingover && s !== 0) {
    if (s !== S.peakS) { if (S.peakS !== 0 && S.t - S.peakT < 4) add('wingover'); S.peakS = s; }
    S.peakT = S.t;
  }
  // 360s: heading round a full circle one way, banked past 20°. Banked past 45° and sinking more than 6 m/s: a spiral
  const turning = Math.abs(r) > STYLE.turn;
  const dir = turning ? s : 0;
  if (dir !== 0 && dir === S.turnDir) {
    const dh = g.heading - (S.hPrev === undefined ? g.heading : S.hPrev); S.turnAcc += Math.abs(Math.atan2(Math.sin(dh), Math.cos(dh)));
    S.turnMaxBank = Math.max(S.turnMaxBank, Math.abs(r)); S.turnSink = Math.max(S.turnSink, -g.vy);
    if (S.turnAcc >= Math.PI * 2) {
      add(S.turnMaxBank > STYLE.spiral && S.turnSink > 6 ? 'spiral' : '360');
      S.turnAcc = 0; S.turnMaxBank = 0; S.turnSink = 0;
    }
  } else { S.turnDir = dir; S.turnAcc = 0; S.turnMaxBank = 0; S.turnSink = 0; }
  S.hPrev = g.heading;
  // big ears held for 5 s
  S.ears = g.ears > 0.8 ? S.ears + dt : 0;
  if (S.ears > 5 && !S.earsDone) { S.earsDone = true; add('ears'); }
}
const STYLE_PTS = { wingover: [4, 5], '360': [3, 3], spiral: [8, 2], ears: [4, 1] };   // points each, counted up to n
function styleScore(g, S) {
  const n = k => S.list.filter(m => m.kind === k).length;
  let tech = 0;
  for (const k in STYLE_PTS) tech += STYLE_PTS[k][0] * Math.min(STYLE_PTS[k][1], n(k));
  tech = Math.min(40, Math.round(tech * 40 / 45));
  const kinds = Object.keys(STYLE_PTS).filter(k => n(k) > 0).length;
  const flow = S.list.length < 2 ? 0 : Math.round(12 * Math.max(0, 1 - Math.max(0, S.gap - 15) / 30));
  const chor = Math.min(30, kinds * 4.5 + flow);
  let land = 0;
  const d = Math.hypot(g.px - FIELD.x, g.pz - FIELD.z);
  if (g.state === 'landed' && !g.treeDown) {
    land += Math.round(18 * Math.max(0, 1 - d / 60));
    if ((g.landVS || 0) < 2) land += 6;
    if ((g.landGS || 0) < ACC_RUN) land += 6;
  }
  return { tech, chor: Math.round(chor), land, total: tech + Math.round(chor) + land, d, counts: { wingover: n('wingover'), '360': n('360'), spiral: n('spiral'), ears: n('ears') } };
}
