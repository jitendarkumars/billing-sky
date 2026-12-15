// ---- khel: four games of other kinds, played on a patch of open ground near a place. Q starts them and Q stops them, like the rides of
// fun.js (engine 'khel'), but here you play with all the keys:
//   cricket  a chase in a gully match: read the ball, A/D to its line, Space to swing in time, W held to lift it over the field
//   kabaddi  five raids: cross the line, touch, and get home before your breath runs out or seven pairs of hands close on you
//   sky      a jumping course: a spiral of charpais, thalis, drums and crates up into the sky, with flags to come back to
//   chai     a tea stall of your own: make each glass as it was ordered before the queue gives up; it earns and it grows
// Never at a holy place, at home or on a festival's ground. Checked against: olympics.com and the World Kabaddi Federation's rules (one
// breath, seven a side, the baulk line), Sportskeeda, The Quint and Playo (gully cricket's house rules), The Bridge and The Better India
// (Kila Raipur), Wikipedia, Goya and Al Jazeera (kulhads). DOM-free: khel.board is the score card that game.js shows ----

const KHEL = {
  cricket: { icon: '🏏', name: 'gully cricket', verb: 'play gully cricket', len: 54, half: 8, at: 'Eden Gardens|Gachibowli Stadium|Marina Beach|India Gate|Goa Beaches|Elliot\'s Beach|Mashobra|Vidisha|Company Garden|Connaught Place|Gateway of India', how: 'Chase the target in 12 balls.', fact: 'Every gully has its own rules. A famous one is "one tip, one hand": you are out if a fielder catches the ball with one hand after a single bounce.' },
  kabaddi: { icon: '🤼', name: 'kabaddi', verb: 'play kabaddi', len: 21, half: 6, at: 'Kila Raipur|Manori|Khopoli Town|Bidadi|Shamshabad|Kuttanad|Fardapur|Ekta Nagar|Sawai Madhopur|Naldehra', how: 'Touch them and get home in one breath.', fact: 'A raider keeps saying "kabaddi, kabaddi" to show that the whole raid is done in one breath. Each side has seven players.' },
  sky: { icon: '🪜', name: 'sky steps', verb: 'climb the sky steps', len: 26, half: 12, at: 'Wonderla|Imagicaa|EsselWorld|Rock Garden|Kingdom of Dreams|Shilparamam|Rann of Kutch|Nandan Pahar|Cyber City Gurugram|Electronic City|Water Kingdom|Lonavala', how: 'Jump to the bell at the top.', fact: 'The steps are things from an Indian courtyard made giant: a charpai is a rope cot, a thali is a steel plate and a dhol is a big drum.' },
  chai: { icon: '🫖', name: 'chai stall', verb: 'open your chai stall', len: 13, half: 5, clear: 3, at: 'Howrah Station|Chhatrapati Shivaji Terminus|Darjeeling Hills|College Street|Tea Museum Munnar|Dibrugarh Tea Gardens|Happy Valley Tea Estate|Chandni Chowk|Kalimpong|Shimla|Borivali|Kengeri', how: 'Make every glass the way it was ordered.', fact: 'A kulhad is a cup of unglazed clay. A potter makes it, it is used once, and it goes back to the earth.' },
};
const KHEL_AT = {};   // place: the games there
for (const id in KHEL) { const K = KHEL[id]; FUN[id] = { icon: K.icon, name: K.name, verb: K.verb, engine: 'khel' }; for (const n of K.at.split('|')) (KHEL_AT[n] = KHEL_AT[n] || []).push(id); }
const khel = { board: '', hit: {},   // hit: keys that went down since the last frame, so that a quick tap is never lost
  lanes: {}, posed: false, mem: null, now: null };
const khelOn = () => fun.on && fun.on.F.engine === 'khel' ? fun.on : null;
// what is kept: wins and bests, and the stall
function khelBook() { const L = typeof logbook !== 'undefined' && logbook ? logbook : (khel.mem || (khel.mem = {})), B = L.khel || (L.khel = {}); if (!B.win) B.win = {}; if (!B.best) B.best = {}; if (!B.chai) B.chai = { up: {}, cups: 0, t: 0 }; return B; }
const khelNow = () => khel.now ? khel.now() : Date.now();

// nothing at all standing on it, not even a post
function khelBare(x, z, h, len, half) { const s = Math.sin(h), c = Math.cos(h); for (let d = 0; d <= len; d += 0.8) for (let q = -half; q <= half; q += 0.8) { const a = x + s * d + c * q, b = z + c * d - s * q; if (solidPeak(a, b) > drawnHeight(a, b) + 0.7) return false; } return true; }
// ---- the ground: open, level and dry, as near to the place as there is one (utsStrip in utsav.js looks at every step of it) ----
function khelGround(P, K) {
  const key = P.name + K.len + '|' + SOL.n; if (khel.lanes[key] !== undefined) return khel.lanes[key];
  for (const [len, half, tilt] of [[K.len, K.half, 0.1], [K.len, K.half, 0.2], [K.len, K.half, 0.35]]) for (let R = P.stop && P.stop.kind === 'stadium' ? 0 : 45; R <= 330; R += 15) for (let j = 0; j < 16; j++) {   // in a stadium: on the green in the middle
    const a = Math.PI + (j & 1 ? 1 : -1) * Math.ceil(j / 2) * Math.PI / 8, cx = P.x + Math.sin(a) * R, cz = P.z + Math.cos(a) * R; if (worldOf(cx, cz) !== worldOf(P.x, P.z) || !rzFree(cx, cz, 2)) continue;
    for (let k = 0; k < 4; k++) { const h = a + Math.PI / 2 + k * Math.PI / 4, x = cx - Math.sin(h) * len / 2, z = cz - Math.cos(h) * len / 2; if (utsStrip(x, z, h, len, half, tilt) && khelBare(x, z, h, len, half + (K.clear || 0))) return (khel.lanes[key] = { x, z, h, len, half }); }
  }
  return (khel.lanes[key] = null);
}

// the ground of the game you are in, kept clear of grass (bare: only where feet and wheels have worn it), the garden path and the crew's jeep
function khelIn(x, z, bare) { const A = khelOn(); if (!A) return false; const L = A.L, s = Math.sin(L.h), c = Math.cos(L.h), dx = x - L.x, dz = z - L.z, d = dx * s + dz * c, h = bare ? { cricket: 1.5, kabaddi: 5.9, chai: 4.5 }[A.id] || 0 : L.half + 1; return d > -1 && d < (bare && A.id === 'cricket' ? 30 : L.len) + 1 && Math.abs(dx * c - dz * s) < h; }
// a spot on it; a kabaddi court is a level mat and a cricket pitch a rolled strip, both clear of any paving that lies there
function khAt(L, d, q) { const p = utsAt(L, d, q); if (L.y !== undefined && d > -1 && d < 19.2 && Math.abs(q || 0) < 5.9) p[2] = L.y; else if (L.up && d > 8 && d < 29 && Math.abs(q || 0) < 2.1) p[2] += L.up; return p; }

// ---- starting, every frame, the end ----
function khelStart(g, r, P, id) {
  const K = KHEL[id], L = khelGround(P, K); fun.want = false; fun.act = false;
  if (!L) { if (r) award(r, 0, K.icon + ' No open ground for a game here just now'); fun.turn[P.name] = (fun.turn[P.name] || 0) + 1; return false; }
  const p = utsAt(L, 1, 0), A = fun.on = { id, F: FUN[id], P, K, L, T: null, t: 0, n: 0, of: 0, free: false, back: { x: p[0], z: p[1] }, w: worldOf(P.x, P.z), it: [], msg: '', msgT: 0, rnd: makeRng(Math.floor(khelNow() / 1000) % 1e6 + id.length), lvl: khelBook().win[id] || 0, key: {}, stars: 0, res: '' };
  const M = khelMatchHere(P) === id ? khel.match : null; if (M) { A.match = M; A.rnd = makeRng(M.seed + id.length); A.lvl = 1; }   // a match: the same balls, steps and customers, and the same level, for every player
  funTake(g, p[0], p[2] + 1.2, p[1], L.h); A.x = g.px; A.z = g.pz;
  if (typeof env !== 'undefined') { if (env.hour < 8 || env.hour > 15) env.hour = 15; env.w = env.wNext = 0; env.wBlend = 1; env.wTimer = 200; env.rain = 0; if (typeof wx !== 'undefined') wx.hold = Math.max(wx.hold || 0, 150); }   // games are played by daylight, in clear weather
  if (r) { r.grounded = true; r.combo = 0; r.interact = false; flashFx(r, 0.4, 1, 0.95, 0.8); if (r.ralive) r.ralive.fill(0); r.ev |= EV.GATE; award(r, 0, K.icon + ' ' + K.name + ' · ' + P.name); }
  KHEL_GO[id](g, A); if (M) khelSay(A, '👥 ' + M.who[M.at].name + (M.who.length > 1 ? '\'s turn' : '') + ': ' + (id === 'cricket' ? 'bat all 12 balls. Most runs wins' : K.how), 3.2); return true;
}
const khelSay = (A, t, s) => { A.msg = t; A.msgT = s || 1.6; };
const khelSfx = (a, b, c) => { if (typeof sfx === 'function') sfx(a, b, c); };
// a key pressed this frame (not held from before)
function khelTap(A, k) { const hit = khel.hit[k]; khel.hit[k] = 0; const on = !!fun.in[k], was = A.key[k]; A.key[k] = on; return !!hit || on && !was; }
function khelClean() { khel.board = ''; if (khel.posed) { khel.posed = false; poseOff(); } }
function khelStep(g, r, dt, press) {
  const A = fun.on, C = fun.cam; dt = Math.min(dt, 0.05); A.hint = ''; g.state = 'walking'; g.walkV = 0; g.air = 0; g.pitch = 0; if (typeof env !== 'undefined' && env.hour > 16) env.hour = 16;   // the sun waits for the end of the game
  KHEL_STEP[A.id](g, r, A, dt, press);
  if (fun.on !== A) { khelClean(); return false; }
  A.x = g.px; A.z = g.pz; if (r) r.interact = false; C[1] = Math.max(C[1], drawnHeight(C[0], C[2]) + 0.8);
  fun.hint = A.K.icon + ' ' + (A.msgT > 0 ? A.msg + (A.hint ? ' · ' + A.hint : '') : A.hint) + ' · Q to stop';
  return true;
}
function khelDone(g, r, stars, res, won) {
  const A = fun.on, B = khelBook(); A.stars = stars; A.res = res; A.done = true; if (won && !A.match) B.win[A.id] = (B.win[A.id] || 0) + 1; khelClean(); funEnd(g, r, true);
  if (typeof lrnSay === 'function') lrnSay(A.K.icon + ' ' + A.K.name.charAt(0).toUpperCase() + A.K.name.slice(1), A.K.fact + (A.P.name === 'Kila Raipur' && A.id === 'kabaddi' ? ' Kila Raipur has held its Rural Olympics since 1933.' : '')); khelSfx('place');
}
// the camera, in the ground's own metres: from (d, q, up) looking at (d2, q2, up2)
function khelCam(L, d, q, u, d2, q2, u2, soft) { const a = khAt(L, d, q), b = khAt(L, d2, q2), C = fun.cam, w = [a[0], (L.y === undefined ? drawnHeight(a[0], a[1]) : L.y) + u, a[1], b[0], b[2] + u2, b[1]]; for (let i = 0; i < 6; i++) C[i] = soft && C[6] === L ? C[i] + (w[i] - C[i]) * soft : w[i]; C[6] = L; }
// put the player at (d, q), facing h, running v metres a second
function khelPut(g, L, d, q, h, v, dt) { const p = khAt(L, d, q); g.px = p[0]; g.pz = p[1]; g.py = p[2] + 1.2; g.heading = h; g.walkV = v; g.walkPhase = (g.walkPhase || 0) + v * dt * 2.1; }
const khelBar = (u, c) => '<span style="display:inline-block;vertical-align:middle;width:150px;height:10px;border-radius:5px;background:#fff3;overflow:hidden"><i style="display:block;height:10px;width:' + Math.round(Math.max(0, Math.min(1, u)) * 100) + '%;background:' + c + '"></i></span>';

const KHEL_GO = {}, KHEL_STEP = {}, KHEL_DRAW = {};

// ===== gully cricket =====
const CRK = { bat: 11, bowl: 28, balls: 12, outs: 3, win: 0.24 };   // metres along the ground; how many seconds either side of the ball a swing still counts
const CK_BALLS = [['straight', 1.15, 0], ['slow one', 1.5, 0], ['leg spin', 1.35, 0.55], ['off spin', 1.35, -0.55], ['quick one', 0.95, 0]];
KHEL_GO.cricket = (g, A) => { A.L.up = A.P.stop && A.P.stop.kind === 'stadium' ? 0.42 : 0.2; A.of = A.match ? Infinity : 18 + 3 * Math.min(A.lvl, 8); A.outs = 0; A.ball = 0; A.bq = 0; A.sw = 9; A.over = []; ckNext(A); if (!A.match) khelSay(A, 'They made ' + (A.of - 1) + '. You need ' + A.of, 3); };
function ckNext(A) {   // the next ball: which kind, where it comes, and where the fielders stand
  const R = A.rnd, B = CK_BALLS[A.lvl < 1 && A.ball < 3 ? A.ball % 2 : Math.floor(R() * 5)], q = (R() - 0.5) * 1.9; A.ph = 'run'; A.pt = 0; A.b = { kind: B[0], T: B[1] * (1 - Math.min(0.2, A.lvl * 0.02)), q0: q - B[2], q1: q }; A.swung = false;
  A.men = [-1.0, -0.36, 0.3, 0.92].map(a => ({ a: a + (R() - 0.5) * 0.3, d: 20 + R() * 9 }));
}
// the ball at t seconds after it left the bowler's hand: [along, across, up]
function ckBall(b, t) { const u = t / b.T, d = CRK.bowl - 1 - (CRK.bowl - 1 - CRK.bat) * u, k = 0.62, v = (u - k) / (1 - k), q = u < k ? b.q0 : b.q0 + (b.q1 - b.q0) * Math.min(1.25, v), y = u < k ? 2 * (1 - (u / k) * (u / k)) + 0.06 : 0.06 + 1.1 * Math.sin(Math.min(1, v * 0.42) * Math.PI * 0.95); return [d, q, y]; }
// what a swing does. e: seconds late (+) or early (-); off: metres between bat and ball; lift: over the top; aim -1..1; men: the fielders
function ckShot(e, off, lift, aim, men) {
  const good = (1 - Math.abs(e) / CRK.win) * (1 - 0.5 * Math.min(1, Math.abs(off) / 0.75)); if (Math.abs(e) >= CRK.win || Math.abs(off) > 0.75) return { runs: 0, miss: true };
  const a = Math.max(-1.35, Math.min(1.35, e / CRK.win * 0.75 + aim * 0.55)); let m = null, gap = 9; men.forEach(f => { const v = Math.abs(f.a - a); if (v < gap) { gap = v; m = f; } });
  if (lift) { if (good > 0.66) return { a, runs: 6, far: 48, up: 13 }; if (gap < 0.2) return { a: m.a, runs: 0, out: 'caught', far: m.d, up: 7, m }; return good > 0.42 ? { a, runs: 4, far: 40, up: 6 } : { a, runs: 1, far: 15, up: 4 }; }
  if (gap < 0.15) return { a: m.a, runs: good > 0.45 ? 1 : 0, far: m.d, up: 0, m }; return good > 0.6 ? { a, runs: 4, far: 40, up: 0 } : good > 0.35 ? { a, runs: 2, far: 27, up: 0 } : { a, runs: 1, far: 15, up: 0 };
}
KHEL_STEP.cricket = (g, r, A, dt, press) => {
  const b = A.b, L = A.L, st = (fun.in.d ? 1 : 0) - (fun.in.a ? 1 : 0); A.pt += dt; A.sw += dt; const live = A.ph !== 'hit';
  if (live) A.bq = Math.max(-1.5, Math.min(1.5, A.bq + st * 2.7 * dt));
  khelPut(g, L, CRK.bat, A.bq - 0.5, L.h, live ? st * 0.8 : 0, dt); khelCam(L, CRK.bat - 6.2, 0.9, 3.0, CRK.bat + 12, 0, 0.8);
  if (A.ph === 'run' && A.pt > 1.7) { A.ph = 'ball'; A.pt = 0; }
  else if (A.ph === 'ball') {
    if (press && !A.swung && A.pt > b.T * 0.35) {
      A.swung = true; A.sw = 0; const s = ckShot(A.pt - b.T, A.bq - b.q1, fun.in.w, st, A.men);
      if (s.miss) khelSay(A, Math.abs(A.pt - b.T) < CRK.win ? 'Missed: move to the line of the ball with A/D' : A.pt < b.T ? 'Too early!' : 'Too late!', 2);
      else { A.s = s; A.ph = 'hit'; A.pt = 0; khelSfx('tune', 7, 1); if (s.runs >= 4) { khelSfx('gate'); if (r) { flashFx(r, 0.25, 1, 0.9, 0.5); spray(r, 24, g.px, g.py + 1, g.pz, 8, 5, 1, 0.8, 0.2, 0.4, 3); } } khelSay(A, s.out ? 'Caught!' : s.runs === 6 ? 'SIX! Over the wall!' : s.runs === 4 ? 'FOUR!' : s.runs ? s.runs + (s.runs > 1 ? ' runs' : ' run') : 'Straight to the fielder', 2); ckScore(A, r, s.out ? 'W' : s.runs); }
    }
    if (A.ph === 'ball' && A.pt > b.T * 1.1 + (A.swung ? 0 : 0.1)) { A.ph = 'hit'; A.pt = 0; const bowled = Math.abs(b.q1) < 0.3; A.s = { a: 0, runs: 0, far: 0, up: 0, through: true, out: bowled ? 'bowled' : '' }; if (bowled) { khelSay(A, 'Bowled!', 2); khelSfx('crash'); } else if (!A.swung) khelSay(A, 'No run', 1.4); ckScore(A, r, bowled ? 'W' : 0); }
  } else if (A.ph === 'hit' && A.pt > (A.s.runs >= 4 ? 2.3 : 1.7)) {
    if (A.n >= A.of) return khelDone(g, r, A.outs < 2 ? 3 : 2, A.n + ' runs, won with ' + (CRK.balls - A.ball) + ' balls left', true);
    if (A.outs >= CRK.outs || A.ball >= CRK.balls) return A.match ? khelDone(g, r, A.n >= 24 ? 3 : A.n >= 12 ? 2 : 1, A.n + ' runs, ' + A.outs + ' out', false) : khelDone(g, r, 1, A.n + ' runs, ' + (A.of - A.n) + ' short', false);
    ckNext(A);
  }
  const need = Math.max(0, A.of - A.n); A.hint = A.ph === 'hit' ? 'next ball coming' : 'A/D to get in line · Space to swing as it reaches you · hold W to lift it';
  khel.board = '<b>🏏 ' + A.n + ' / ' + A.outs + '</b> · ' + (A.match ? '' : 'need <b>' + need + '</b> off ') + '<b>' + (CRK.balls - A.ball) + '</b>' + (A.match ? ' balls left' : '') + '<br><small>' + (A.over.slice(-6).join(' ') || 'first ball') + (A.ph !== 'hit' ? ' · ' + A.b.kind : '') + '</small>';
};
function ckScore(A, r, v) { A.ball++; if (v === 'W') A.outs++; else A.n += v; A.over.push(v === 'W' ? '🔴' : v || '•'); if (r && v > 0) { r.coins += 1; award(r, 30 * v, ''); } }

// ===== kabaddi =====
const KB = { mid: 8, baulk: 11.75, end: 18.5, side: 5.2, raids: 5, breath: 24, men: 7 };
KHEL_GO.kabaddi = (g, A) => { if (A.L.y === undefined) { let y = -1e9; for (let d = 0; d <= 19; d += 1.9) for (let q = -5.6; q <= 5.6; q += 1.4) y = Math.max(y, utsAt(A.L, d, q)[2]); A.L.y = y + 0.26; } A.them = 0; A.raid = 0; A.men = KB.men; kbRaid(A); khelSay(A, 'Raid 1 of ' + KB.raids + '. Cross the line!', 2.4); };
function kbRaid(A) {
  A.ph = 'raid'; A.pt = 0; A.d = KB.mid - 3; A.q = 0; A.h = 0; A.br = KB.breath; A.grip = 0; A.tags = 0; A.lu = 0; A.cool = 0; A.dartT = 2.6; A.down = false; A.def = [];
  for (let i = 0; i < A.men; i++) { const u = A.men > 1 ? i / (A.men - 1) * 2 - 1 : 0; A.def.push({ u, d: 14.6 + (1 - u * u) * 1.8, q: u * 4.3, tag: false, held: false, dart: 0, h: 0, v: 0 }); }
}
KHEL_STEP.kabaddi = (g, r, A, dt, press) => {
  const L = A.L, f = (fun.in.w ? 1 : 0) - (fun.in.s ? 1 : 0), s = (fun.in.d ? 1 : 0) - (fun.in.a ? 1 : 0), n = Math.hypot(f, s) || 1, lvl = Math.min(6, A.lvl), in0 = A.d > KB.mid; A.pt += dt;
  let v = 0;
  if (A.ph === 'raid') {
    A.lu = Math.max(0, A.lu - dt); A.cool = Math.max(0, A.cool - dt);
    if (press && A.cool <= 0) { A.lu = 0.28; A.cool = 0.6; A.grip = Math.max(0, A.grip - 0.14); khelSfx('tune', 2, 1); }
    v = (f || s ? 4.5 : 0) * (1 - 0.55 * A.grip) * (A.lu > 0 ? 1.45 : 1); A.d = Math.max(1, Math.min(KB.end, A.d + f / n * v * dt)); A.q = Math.max(-KB.side, Math.min(KB.side, A.q + s / n * v * dt)); if (f || s) { const w = Math.atan2(s, f), e = Math.atan2(Math.sin(w - A.h), Math.cos(w - A.h)); A.h += e * Math.min(1, dt * 12); }
    const deep = A.d > KB.mid, reach = A.lu > 0 ? 1.55 : 0.85, far = o => Math.hypot(o.d - A.d, o.q - A.q); if (deep) A.br -= dt; let hold = 0;
    const live = A.def.filter(o => !o.tag), near = live.slice().sort((a, b) => far(a) - far(b)); A.dartT -= dt;
    if (deep && A.dartT <= 0) { const o = near.find(q => q.dart <= 0); if (o && far(o) < 5.5) o.dart = 1.05; A.dartT = 2.6 - lvl * 0.18 + A.rnd() * 1.2; }
    for (const o of A.def) {
      o.h = Math.atan2(A.q - o.q, A.d - o.d); let td, tq, sp; const rank = near.indexOf(o);
      if (o.tag) { td = KB.end + 1.6; tq = o.q; sp = 2; }   // out: off at the back
      else if (o.dart > 0) { o.dart -= dt; td = o.d; tq = o.q; sp = 0; if (o.dart < 0.6 && deep) { td = A.d; tq = A.q; sp = 4.6 + lvl * 0.12; } }   // first arms up, then in they come
      else if (A.tags && deep && rank < 3) { td = A.d - 0.3; tq = A.q; sp = 3.1 + lvl * 0.12; }   // between you and home
      else { td = Math.max(KB.mid + 2.6, Math.min(KB.end - 0.4, Math.max(A.d + 2.6, 14.6 + (1 - o.u * o.u) * 1.6))); tq = o.u * 4.3 + (deep ? A.q * 0.35 * (1 - Math.abs(o.u)) : 0); sp = 2.7; }
      const e = Math.hypot(td - o.d, tq - o.q), m = Math.min(e, sp * dt); o.v = e > 0.02 ? sp : 0; if (m > 0) { o.d += (td - o.d) / e * m; o.q += (tq - o.q) / e * m; }
      if (o.tag) continue;
      o.d = Math.max(KB.mid + 0.35, o.d); for (const p of live) if (p !== o && !p.tag) { const x = o.d - p.d, z = o.q - p.q, w = Math.hypot(x, z) || 0.01; if (w < 0.75) { o.d += x / w * (0.75 - w) * 0.3; o.q += z / w * (0.75 - w) * 0.3; } }
      if (!deep) continue; const D = far(o);
      if (D < reach) { o.tag = true; A.tags++; if (D < 0.95) A.grip = Math.min(0.95, A.grip + 0.26); khelSfx('coin', Math.min(7, A.tags * 2)); khelSay(A, A.tags > 1 ? A.tags + ' touched! Now home!' : 'Touched! Now run home!', 1.8); if (r) { const p = utsAt(L, o.d, o.q); spray(r, 10, p[0], p[2] + 1.2, p[1], 4, 3, 1, 0.8, 0.2, 0.3, 3); } }   // close up, the one you touch grabs at you
      else if (D < 1.15) hold++;
    }
    A.grip = Math.max(0, Math.min(1, A.grip + (hold ? hold * 1.1 : -0.75) * dt));
    const over = (txt, them, good) => { A.ph = 'res'; A.pt = 0; khelSay(A, txt, 2.2); A.them += them; khelSfx(good ? 'gate' : 'miss'); };
    if (in0 && A.d <= KB.mid && A.tags) { const k = A.tags; A.n += k; A.men -= k; let x = ''; if (A.men <= 0) { A.n += 2; A.men = KB.men; x = ' · all seven out, 2 more!'; } if (r) { r.coins += k; award(r, 100 * k, ''); flashFx(r, 0.25, 0.6, 1, 0.6); } over('Home! ' + k + (k > 1 ? ' points' : ' point') + x, 0, true); }
    else if (A.grip >= 1) { over('Held! One point to them', 1, false); A.down = true; }
    else if (A.pt > 30 && !A.tags) over('30 seconds are up. No point', 0, false);   // a raid lasts 30 seconds
    else if (A.br <= 0) { over('Out of breath! One point to them', 1, false); A.down = true; }
  } else if (A.pt > 2) {   // their raid, told in a line, and then yours again
    if (A.ph === 'res') { const k = A.rnd(), t = k < 0.42 - lvl * 0.04 ? 0 : k < 0.85 - lvl * 0.03 ? 1 : 2; A.them += t; A.men = Math.min(KB.men, A.men + t); A.ph = 'them'; A.pt = 0; A.down = false; if (!t) A.n++; khelSay(A, t ? 'Their raider touched ' + (t > 1 ? 'two' : 'one') + ' of you' : 'You held their raider! One point', 2); }
    else { if (++A.raid >= KB.raids) { const w = A.n - A.them; return khelDone(g, r, w >= 3 ? 3 : w >= 0 ? 2 : 1, A.n + ' – ' + A.them + (w > 0 ? ', you won' : w ? ', they won' : ', a tie'), w > 0); } kbRaid(A); khelSay(A, 'Raid ' + (A.raid + 1) + ' of ' + KB.raids, 1.6); }
  }
  if (A.ph === 'them') { A.d += (KB.mid - 3 - A.d) * Math.min(1, dt * 3); A.q *= 1 - Math.min(1, dt * 3); A.h = 0; }
  khelPut(g, L, A.d, A.q, L.h + A.h, v, dt); khelCam(L, A.d * 0.45 - 3.4, A.q * 0.3, 6.0, 11 + (A.d - KB.mid) * 0.25, A.q * 0.45, 0.4, 0.2);
  A.hint = A.ph !== 'raid' ? 'get ready' : A.grip > 0.25 ? 'run home · Space to break free' : A.tags ? 'S to run home' : A.d <= KB.mid ? 'W A S D to run over the line' : 'get close · Space to lunge and touch';
  khel.board = '<b>🤼 You ' + A.n + ' – ' + A.them + ' Them</b> · raid ' + Math.min(KB.raids, A.raid + 1) + '/' + KB.raids + '<br>breath ' + khelBar(A.br / KB.breath, A.br < 7 ? '#ff5a3c' : '#5ad1ff') + (A.grip > 0.05 ? '<br>held ' + khelBar(A.grip, '#ff9a2e') : '');
};

// ===== sky steps =====
const SK = { n: 26, R: 8.6, g: 19, jump: 8.1, v: 5.6, bounce: 12.6 };
KHEL_GO.sky = (g, A) => {
  const R = A.rnd = makeRng(Math.floor(Math.abs(A.P.x * 3 + A.P.z)) + 11), L = A.L, c = utsAt(L, L.len / 2, 0); let y = -1e9; for (let d = 0; d <= L.len; d += 4) for (let q = -10; q <= 10; q += 5) y = Math.max(y, utsAt(L, d, q)[2]);   // each place has its own course, the same every time
  A.c = [c[0], c[1]]; A.y0 = y + 2.2; A.pl = []; let a = -Math.PI / 2, h = 0, last = 'flag';
  for (let i = 0; i < SK.n; i++) {
    const flag = i % 6 === 0, top = i === SK.n - 1, k = top ? 'top' : flag ? 'flag' : last === 'dhol' ? 'cot' : ['cot', 'thali', 'crate', 'dhol', 'cot', 'thali', 'crate'][Math.floor(R() * 7)], rad = top ? 2.4 : flag ? 1.7 : k === 'crate' ? 1.15 : 1.3;
    if (i) { const p = A.pl[i - 1], up = last === 'dhol' ? 2.6 + R() * 0.5 : 0.45 + R() * 0.5, gap = last === 'dhol' ? 1.5 : 1.5 + R() * 0.7 + Math.min(i, 18) * 0.03; a += (p.r + rad + gap) / SK.R; h += up; }
    const w = SK.R + (R() - 0.5) * 1.4; A.pl.push({ i, k, r: rad, a, x0: c[0] + Math.sin(a) * w, z0: c[1] + Math.cos(a) * w, y: A.y0 + h, x: 0, z: 0, t: 0, off: 0, ph: R() * 6, mv: k === 'thali' ? 0.75 : 0, coin: !flag && !top && i % 2 === 1 }); last = k;
  }
  for (const p of A.pl) { p.x = p.x0; p.z = p.z0; }
  A.of = SK.n - 1; A.cp = 0; A.falls = 0; A.hi = 0; A.buf = 9; A.got = 0; skBack(g, A); khelSay(A, 'Jump up to the bell. Flags save your place', 3);
};
function skBack(g, A) { for (const q of A.pl) { q.t = 0; q.off = 0; } const p = A.pl[A.cp]; A.px = p.x; A.pz = p.z; A.py = p.y; A.vx = A.vz = A.vy = 0; A.on = p; A.up = 0; A.yaw = p.a + Math.PI / 2; }
KHEL_STEP.sky = (g, r, A, dt, press) => {
  for (const p of A.pl) {   // plates slide to and fro; a crate drops away a second after you land on it, and comes back
    if (p.mv) { const s = Math.sin(A.t * 1.1 + p.ph) * p.mv, nx = p.x0 + Math.sin(p.a) * s, nz = p.z0 + Math.cos(p.a) * s; if (A.on === p) { A.px += nx - p.x; A.pz += nz - p.z; } p.x = nx; p.z = nz; }
    if (p.k === 'crate') { if (p.off > 0) { p.off -= dt; if (p.off <= 0) p.t = 0; } else if (p.t > 0) { p.t += dt; if (p.t > 1.25) { p.off = 2.2; if (A.on === p) { A.on = null; A.up = 0; A.vy = 0; } } } }
  }
  const nx = A.pl[Math.min(SK.n - 1, (A.on ? A.on.i : A.hi) + 1)], want = Math.atan2(nx.x - A.px, nx.z - A.pz), dy = Math.atan2(Math.sin(want - A.yaw), Math.cos(want - A.yaw)); if (A.on) A.yaw += dy * Math.min(1, dt * 3.2);   // the view turns to the next step, and holds still in the air
  const f = (fun.in.w ? 1 : 0) - (fun.in.s ? 1 : 0), s = (fun.in.d ? 1 : 0) - (fun.in.a ? 1 : 0), n = Math.hypot(f, s) || 1, si = Math.sin(A.yaw), co = Math.cos(A.yaw), tx = (si * f + co * s) / n * SK.v, tz = (co * f - si * s) / n * SK.v, k = Math.min(1, dt * (A.on ? 14 : 5));
  A.vx += (tx - A.vx) * k; A.vz += (tz - A.vz) * k; A.buf = press ? 0 : A.buf + dt; A.up = A.on ? 0 : A.up + dt;
  if (A.buf < 0.14 && (A.on || A.up < 0.12 && A.vy <= 0)) { A.vy = SK.jump; A.on = null; A.up = 1; A.buf = 9; khelSfx('coin', 1); }
  const y0 = A.py; A.px += A.vx * dt; A.pz += A.vz * dt;
  if (A.on) { const p = A.on; if (Math.hypot(A.px - p.x, A.pz - p.z) > p.r + 0.15) { A.on = null; A.up = 0; A.vy = 0; } else A.py = p.y; }
  if (!A.on) {
    A.vy -= SK.g * dt; A.py += A.vy * dt;
    if (A.vy <= 0) for (const p of A.pl) if (p.off <= 0 && y0 >= p.y - 0.06 && A.py <= p.y && Math.hypot(A.px - p.x, A.pz - p.z) < p.r + 0.2) {
      A.py = p.y; if (p.k === 'dhol') { A.vy = SK.bounce; A.up = 1; khelSfx('tune', -3, 1); khelSay(A, 'Boing!', 0.8); } else { A.vy = 0; A.on = p; if (p.k === 'crate' && !p.t) p.t = 0.01; }
      if (p.i > A.hi) { A.hi = p.i; A.n = p.i; if (r) award(r, 25, ''); }
      if (p.k === 'flag' && p.i > A.cp) { A.cp = p.i; khelSay(A, '🚩 Saved here', 1.6); khelSfx('gate'); }
      if (p.coin) { p.coin = false; A.got++; if (r) r.coins += 1; khelSfx('coin', 4); } break;
    }
  }
  if (A.py < A.pl[A.cp].y - 7) { A.falls++; khelSfx('miss'); skBack(g, A); A.hi = A.cp; khelSay(A, 'Back to the flag. Try again!', 1.6); }
  g.px = A.px; g.pz = A.pz; g.py = A.py + 1.2; const v = Math.hypot(A.vx, A.vz); if (v > 0.6) g.heading = Math.atan2(A.vx, A.vz); g.walkV = A.on ? v : 0; g.walkPhase = (g.walkPhase || 0) + (A.on ? v * dt * 2.1 : 0); g.air = A.on ? 0 : 1;
  const C = fun.cam, w = [A.px - si * 6.4, A.py + 3.9, A.pz - co * 6.4, A.px + si * 2.4, A.py + 1.0, A.pz + co * 2.4]; for (let i = 0; i < 6; i++) C[i] = C[6] === A && Math.abs(C[i] - w[i]) < 12 ? C[i] + (w[i] - C[i]) * Math.min(1, dt * 9) : w[i]; C[6] = A;
  if (A.on === A.pl[SK.n - 1]) { khelSfx('bell'); const T = Math.round(A.t), B = khelBook(), b = B.best.sky || (B.best.sky = {}); if (!(b[A.P.name] <= T)) b[A.P.name] = T; if (r) spray(r, 40, g.px, g.py + 2, g.pz, 9, 7, 1, 0.8, 0.2, 0.5, 3); return khelDone(g, r, A.falls <= 2 && T <= 110 ? 3 : A.falls <= 8 ? 2 : 1, T + ' s, ' + A.falls + (A.falls === 1 ? ' fall' : ' falls'), true); }
  A.hint = (A.on && A.on.k === 'crate' ? 'this one drops! ' : 'W A S D to run · ') + 'Space to jump';
  khel.board = '<b>🪜 Step ' + A.hi + ' / ' + A.of + '</b> · ⏱ ' + Math.floor(A.t) + ' s<br><small>falls ' + A.falls + ' · 🪙 ' + A.got + '</small>';
};

// ===== the chai stall =====
const CH = { shift: 85, max: 3, wait: 27 };
const CH_PUT = [['pour', '🫖', 'pour a glass'], ['g', '🟠', 'ginger'], ['e', '🌿', 'cardamom'], ['s', '🍬', 'sugar'], ['b', '🍪', 'a biscuit'], ['serve', '🙏', 'serve it']];
const CH_WORD = ['pour', 'ginger', 'cardamom', 'sugar', 'biscuit', 'serve'];
const CH_UP = {   // what the stall can have: [icon, name, price, what it does]
  bench: ['🪑', 'A bench', 60, 'people wait longer'], clay: ['🏺', 'Clay kulhads', 90, '1 more coin for every cup, and nothing to throw away'], lights: ['💡', 'A string of lights', 130, 'more people come'], radio: ['📻', 'An old radio', 170, 'bigger tips'], meena: ['👩🏽‍🍳', 'Meena joins you', 260, 'she serves a glass the moment it is right'],
};
const chUp = k => !(fun.on && fun.on.match) && !!khelBook().chai.up[k], chUps = () => Object.keys(khelBook().chai.up).length;
// what it earned while you were away: 2 coins an hour and 2 more for each thing you added, for at most 12 hours
function chAway(now) { const K = khelBook().chai; return K.t ? Math.floor(Math.max(0, Math.min(12, (now - K.t) / 3600000)) * (2 + 2 * chUps())) : 0; }
function chCollect(r, now) { const n = chAway(now), K = khelBook().chai; if (n > 0 || !K.t || K.t > now) K.t = now; if (n && r) r.coins += n; return n; }
function chBuy(L, k, runCoins) { const U = CH_UP[k], K = khelBook().chai; if (!U) return 'No such thing'; if (K.up[k]) return 'You already have it'; const have = shopCoins(L, runCoins); if (have < U[2]) return U[2] + ' coins needed, you have ' + Math.max(0, Math.floor(have)); L.spent = (L.spent || 0) + U[2]; K.up[k] = 1; return ''; }
const chSame = (a, b) => 'gesb'.split('').every(k => !!a[k] === !!b[k]);
const chShow = o => '☕' + (o.g ? '🟠' : '') + (o.e ? '🌿' : '') + (o.s ? '🍬' : '') + (o.b ? '🍪' : '');
KHEL_GO.chai = (g, A) => { khel.hit = {}; A.sel = 0; A.q = -2; A.cup = null; A.who = []; A.next = 0.4; A.lost = 0; A.coins = 0; A.id0 = 0; A.arm = 9; A.away = -1; khelSay(A, 'Your stall is open!', 2); };
function chOrder(A) { const R = A.rnd, o = {}, hard = A.n < 2 ? 0.3 : 0.55; for (const k of 'ges') o[k] = R() < hard; o.b = R() < (A.n >= 3 ? 0.35 : 0); if (!o.g && !o.e && !o.s && !o.b) o[A.id0 % 2 ? 'g' : 's'] = true; return o; }
const chHere = c => !c.ok && !c.cross && c.d < 0.05;
function chServe(g, r, A) {
  if (!A.cup) { khelSay(A, 'Pour a glass first (🫖)', 1.4); return; }
  const c = A.who.filter(w => chHere(w) && chSame(w.o, A.cup)).sort((a, b) => a.wait - b.wait)[0]; if (!c) { khelSay(A, 'Nobody asked for that one. Look at the orders', 1.8); khelSfx('miss'); return; }
  const tip = c.wait > c.W * 0.45 ? (chUp('radio') ? 3 : 1) : 0, pay = 1 + (c.o.b ? 1 : 0) + (chUp('clay') ? 1 : 0) + tip; c.ok = true; c.bye = 0; A.n++; A.cup = null; A.coins += pay; khelBook().chai.cups++; if (r) { r.coins += pay; award(r, 60, ''); } khelSfx('ok'); khelSay(A, (tip ? 'Ahh, perfect! ' : 'Thank you! ') + '+' + pay + (pay > 1 ? ' coins' : ' coin'), 1.5);
}
KHEL_STEP.chai = (g, r, A, dt, press) => {
  if (A.away < 0) { A.away = chCollect(r, khelNow()); if (A.away) khelSay(A, 'The stall earned ' + A.away + ' coins while you were away', 3.5); }
  const L = A.L, open = A.t < CH.shift, a = khelTap(A, 'a'), d = khelTap(A, 'd'), w = khelTap(A, 'w'); A.arm += dt;
  A.rep = fun.in.a || fun.in.d ? (A.rep || 0) + dt : 0; const rep = A.rep > 0.42; if (rep) A.rep -= 0.17;
  if (a || rep && fun.in.a) A.sel = Math.max(0, A.sel - 1); if (d || rep && fun.in.d) A.sel = Math.min(5, A.sel + 1);
  A.q += ((A.sel - 2.5) * 0.8 - A.q) * Math.min(1, dt * 14);
  if (press) { A.arm = 0; const k = CH_PUT[A.sel][0]; if (k === 'pour') { if (A.cup) khelSay(A, 'A fresh glass', 1); A.cup = {}; khelSfx('tune', 4); } else if (k === 'serve') chServe(g, r, A); else if (!A.cup) khelSay(A, 'Pour a glass first (🫖)', 1.4); else { A.cup[k] = !A.cup[k]; khelSfx('coin', A.sel); } }
  if (w || chUp('meena') && A.cup && A.arm > 0.35 && A.who.some(c => chHere(c) && chSame(c.o, A.cup))) chServe(g, r, A);
  A.next -= dt; const row = A.who.filter(c => !c.ok && !c.cross);
  if (open && A.next <= 0 && row.length < CH.max) { const W = CH.wait + (chUp('bench') ? 9 : 0) - Math.min(7, A.n * 0.5), free = [0, 1, 2].find(i => !row.some(c => c.s === i)); A.who.push({ i: A.id0++, s: free, o: chOrder(A), W, wait: W, d: 1, bye: 0, ok: false, cross: false }); A.next = Math.max(3.4, (chUp('lights') ? 6 : 7.6) - A.n * 0.25); }
  for (const c of A.who) { if (c.ok || c.cross) c.bye += dt; else if (c.d > 0) c.d = Math.max(0, c.d - dt * 0.9); else if ((c.wait -= dt) <= 0) { c.cross = true; A.lost++; khelSay(A, 'One could not wait any longer', 1.6); khelSfx('miss'); } } A.who = A.who.filter(c => c.bye < 2.2);
  khelPut(g, L, 3.6, A.q, L.h, 0, dt); khelCam(L, 0.6, A.q * 0.25, 3.1, 6, A.q * 0.2, 0.75);
  const left = A.who.filter(c => !c.ok && !c.cross).sort((x, y) => x.s - y.s);
  if (!open && !left.length) { const B = khelBook(); if (!(B.best.chai >= A.n)) B.best.chai = A.n; B.chai.t = khelNow(); return khelDone(g, r, A.n >= 8 && !A.lost ? 3 : A.n >= 5 ? 2 : 1, A.n + (A.n === 1 ? ' cup, ' : ' cups, ') + A.coins + ' coins', A.n >= 5); }
  A.hint = 'A/D to choose · Space to ' + (A.sel === 5 ? 'serve' : A.sel ? (A.cup && A.cup[CH_PUT[A.sel][0]] ? 'take out ' : 'add ') + CH_PUT[A.sel][2] : 'pour a glass') + ' · W serves from anywhere';
  khel.board = '<b>🫖 ' + A.n + (A.n === 1 ? ' cup' : ' cups') + '</b> · 🪙 ' + A.coins + ' · ' + (open ? '⏱ ' + Math.ceil(CH.shift - A.t) + ' s' : 'last orders') + '<br>' + (left.map(c => '<span style="display:inline-block;margin:3px;padding:3px 9px;border-radius:12px;font-size:20px;background:' + (c.wait < 8 ? '#b5321eaa' : '#fff2') + '">' + chShow(c.o) + '</span>').join('') || '<small>here comes someone…</small>') + '<br><small>your glass: ' + (A.cup ? chShow(A.cup) : 'empty') + '</small><br>' + CH_PUT.map((p, i) => '<span style="display:inline-block;min-width:34px;margin:2px;padding:3px;border-radius:9px;font-size:20px;background:' + (i === A.sel ? '#ff9a2e' : '#fff1') + '">' + p[1] + '<small style="display:block;font-size:10px;line-height:1">' + CH_WORD[i] + '</small></span>').join('');
};

// ===== drawing =====
function writeKhel(g, k, time) {
  const A = khelOn(); if (!A) return k; const L = A.L, H = L.h, s = Math.sin(H), c = Math.cos(H), at = (d, q) => khAt(L, d, q);
  const rod = (a, b, r, col, gl, r1) => putSolid(a[0], a[1], a[2], b[0], b[1], b[2], r, r1 === undefined ? r : r1, 8, 1, 0, col[0], col[1], col[2], gl || 0.2, 0);
  const box = (x, y, z, w, t, d, col) => mdlDyn('plate', x, y + t, z, H, 0, 0, col, [w, t / 0.6, d]);
  const man = (P, d, q, h, v, arms, ph) => { const p = at(d, q); person(P, p[0], p[2], p[1], h, v ? time * 9 + (ph || 0) : 0, v ? Math.min(0.5, v * 0.12) : 0, 1, 0, time, arms); return p; };
  const line = (d0, q0, d1, q1, w, col) => { const n = Math.max(1, Math.ceil(Math.hypot(d1 - d0, q1 - q0) / 3)); for (let i = 0; i < n; i++) { const a = at(d0 + (d1 - d0) * i / n, q0 + (q1 - q0) * i / n), b = at(d0 + (d1 - d0) * (i + 1) / n, q0 + (q1 - q0) * (i + 1) / n); beam(k++, a[0], a[2] + 0.05, a[1], b[0], b[2] + 0.05, b[1], w, 0.05, col[0], col[1], col[2]); } };
  const X = { g, A, L, H, s, c, at, rod, box, man, line, time, get K() { return k; }, set K(v) { k = v; } };
  KHEL_DRAW[A.id](X); return k;
}
const KH_W = [0.95, 0.94, 0.9], KH_SKIN = [[0.2, 0.45, 0.75], [0.9, 0.55, 0.1], [0.25, 0.55, 0.3], [0.75, 0.2, 0.25], [0.55, 0.3, 0.6]];
const khWho = i => i % 3 === 1 ? { head: 'headw', skirt: 'skirt', top: KH_SKIN[i % 5], low: KH_SKIN[(i + 2) % 5], shawl: KH_SKIN[(i + 3) % 5] } : { head: 'head', top: KH_SKIN[i % 5], low: [0.2, 0.22, 0.3] };
KHEL_DRAW.cricket = X => {
  const { A, H, s, c, at, rod, box, man, line, time } = X, b = A.b, back = H + Math.PI;
  for (let i = 0; i < 5; i++) { const q = at(CRK.bat - 0.3 + i * 4.2, 0); box(q[0], q[2] - 0.6, q[1], 4.2, 0.6, 4.25, [0.72, 0.58, 0.4]); } line(CRK.bat + 0.7, -1.3, CRK.bat + 0.7, 1.3, 0.07, KH_W); line(CRK.bowl - 1, -1.3, CRK.bowl - 1, 1.3, 0.07, KH_W);
  const down = A.ph === 'hit' && A.s.out === 'bowled'; { const p = at(CRK.bowl, 0); for (let i = 0; i < 4; i++) box(p[0], p[2] + i * 0.18, p[1], 0.42, 0.16, 0.22, [0.7, 0.32, 0.22]); } { const p = at(CRK.bat - 1.1, 0); for (const e of [-0.14, 0, 0.14]) rod([p[0] + c * e, p[2], p[1] - s * e], [p[0] + c * e * (down ? 3 : 1) - s * (down ? 0.35 : 0), p[2] + (down ? 0.55 : 0.75), p[1] - s * e * (down ? 3 : 1) - c * (down ? 0.35 : 0)], 0.025, [0.9, 0.75, 0.45]); }   // sticks at your end, a pile of bricks at the other
  const run = A.ph === 'run' ? Math.max(0, 1 - A.pt / 1.7) : 0, arm = A.ph === 'run' && A.pt > 1.3 ? [0.4, 2.9] : A.ph === 'ball' && A.pt < 0.25 ? [0.2, 1.2] : null; man({ head: 'headcap', cap: [0.75, 0.15, 0.12], top: KH_W, low: [0.25, 0.28, 0.4] }, CRK.bowl + 0.4 + run * 9, 0.75, back, run > 0 ? 4 : 0, arm);
  A.men.forEach((f, i) => { const go = A.ph === 'hit' && A.s.m === f, d = CRK.bat + Math.cos(f.a) * f.d, q = Math.sin(f.a) * f.d, p = at(d, q); if (solidPeak(p[0], p[1]) > p[2] + 0.8 || waterAt(p[0], p[1])) return; man(khWho(i * 3), d, q, H + Math.PI + f.a, 0, go && A.pt > 0.5 ? [2.6, 2.6] : [0.7, 0.7]); if (A.ph !== 'hit') orbAt(X.K++, p[0], p[2] + 2.2, p[1], 0.12, 4, [1, 0.35, 0.2], 0.9); });
  for (let i = 0; i < 5; i++) man(khWho(i + 4), CRK.bat + 1 + i * 2.2, -7.2 + (i % 2) * 0.5, H + Math.PI / 2, 0, A.ph === 'hit' && A.s.runs >= 4 ? [2.6 + Math.sin(time * 9 + i) * 0.3, 2.6] : null);
  // the bat: held low, and round it comes
  { const p = at(CRK.bat + 0.2, A.bq - 0.35), u = Math.min(1, A.sw / 0.22), a = A.sw < 0.6 ? -1.0 + u * 2.6 : -0.5, y = p[2] + 1.0, q = [p[0] + s * Math.sin(a) * 0.35, y, p[1] + c * Math.sin(a) * 0.35], e = [q[0] + s * Math.sin(a) * 0.5 + c * 0.35 * u, y - 0.75 * Math.cos(a), q[2] + c * Math.sin(a) * 0.5 - s * 0.35 * u]; rod([p[0], y, p[1]], q, 0.03, [0.2, 0.2, 0.25]); putSolid(q[0], q[1], q[2], e[0], e[1], e[2], 0.07, 0.085, 5, 0.45, H, 0.88, 0.72, 0.45, 0.3, 0); }
  // the ball, the spot where it will pitch, and its line
  let w = null; if (A.ph === 'ball') { const v = ckBall(b, A.pt), p = at(v[0], v[1]); w = [p[0], p[2] + v[2], p[1]]; } else if (A.ph === 'hit' && !A.s.through) { const u = Math.min(1, A.pt / (A.s.up ? 1.5 : 1.1)), d = A.s.far * (A.s.up ? u : 1 - (1 - u) * (1 - u)), p = at(CRK.bat + Math.cos(A.s.a) * d, Math.sin(A.s.a) * d), o = at(CRK.bat, 0)[2]; w = [p[0], Math.max(p[2], A.s.up ? o : -1e9) + (A.s.up ? A.s.up * 4 * u * (1 - u) + (A.s.out ? 1.6 * u : 0) : 0.1) + 0.1, p[1]]; }
  if (w) solidBall(w[0], w[1], w[2], 0.13, 0.13, 0.13, 0.8, 0.95, 0.15, 0.4, 0.35);
  if (A.ph !== 'hit') { const p = at(CRK.bat + (CRK.bowl - 1 - CRK.bat) * 0.38, b.q0); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + time; orbAt(X.K++, p[0] + Math.sin(a) * 0.32, p[2] + 0.1, p[1] + Math.cos(a) * 0.32, 0.06, 4, [1, 0.85, 0.2], 1.2); } if (A.lvl < 3) { const q = at(CRK.bat + 0.5, b.q1); beam(X.K++, q[0], q[2] + 0.07, q[1], q[0] + s * 1.6, q[2] + 0.07, q[1] + c * 1.6, 0.16, 0.04, 1, 0.8, 0.2); } }   // early on, a yellow mark shows the line
};
KHEL_DRAW.kabaddi = X => {
  const { A, H, at, man, line, box } = X, q = KB.side + 0.4, e = KB.end + 0.3; for (const [a, b, c] of [[-0.6, KB.mid, [0.66, 0.46, 0.3]], [KB.mid, KB.end + 0.5, [0.74, 0.52, 0.34]]]) { const p = at((a + b) / 2, 0); box(p[0], p[2] - 2, p[1], q * 2 + 0.3, 2, b - a, c); }
  line(-0.4, -q, -0.4, q, 0.1, KH_W); line(e, -q, e, q, 0.1, KH_W); line(-0.4, -q, e, -q, 0.1, KH_W); line(-0.4, q, e, q, 0.1, KH_W); line(KB.mid, -q, KB.mid, q, 0.2, A.tags ? [0.3, 1, 0.4] : KH_W); line(KB.baulk, -q, KB.baulk, q, 0.08, [1, 0.8, 0.3]);
  for (const o of A.def) { const up = o.dart > 0.6 ? [2.3, 2.3] : o.dart > 0 ? [1.5, 1.5] : [1.0, 1.0], p = man({ head: 'head', top: o.tag ? [0.5, 0.5, 0.52] : [0.85, 0.2, 0.15], low: [0.15, 0.15, 0.2] }, o.d, o.q, H + (o.tag ? 0 : o.h), o.v, o.tag ? null : up, o.u * 5); if (o.dart > 0.6) orbAt(X.K++, p[0], p[2] + 2.15, p[1], 0.17, 4, [1, 0.25, 0.1], 1.6); }
  for (let i = 0; i < 6; i++) man({ head: 'head', top: [0.15, 0.4, 0.8], low: [0.15, 0.15, 0.2] }, 1.2 + (i % 2) * 1.2, (i - 2.5) * 1.7, H, 0, A.ph === 'res' && !A.down ? [2.5, 2.5] : [0.4, 0.4]);
  for (let i = 0; i < 8; i++) for (const m of [-1, 1]) man(khWho(i + (m > 0 ? 3 : 0)), 1.5 + i * 2.3, m * (q + 0.9 + (i % 2) * 0.4), H - m * Math.PI / 2, 0, A.ph === 'res' && i % 2 ? [2.5, 2.4] : null);
  if (A.ph === 'raid') { const p = at(A.d, A.q), R = A.lu > 0 ? 1.55 : 0.85; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; orbAt(X.K++, p[0] + Math.sin(a) * R, p[2] + 0.1, p[1] + Math.cos(a) * R, 0.05, 4, A.grip > 0.3 ? [1, 0.3, 0.1] : [0.4, 0.8, 1], 1); } }
};
KHEL_DRAW.sky = X => {
  const { A, rod, time } = X, wood = [0.5, 0.31, 0.16], c0 = [0.78, 0.8, 0.84];
  for (const p of A.pl) {
    if (p.off > 0 || p.i > A.hi + 11 || p.i < A.hi - 12) continue; const sh = p.k === 'crate' && p.t > 0 ? Math.sin(time * 50) * 0.04 : 0, x = p.x + sh, z = p.z, y = p.y, h = p.a, f = Math.sin(h), e = Math.cos(h), r = p.r;
    if (p.k === 'cot') { mdlDyn('plate', x, y, z, h, 0, 0, [0.93, 0.86, 0.68], [r * 1.85, 0.12, r * 1.85]); for (let i = -2; i < 3; i++) mdlDyn('plate', x + e * i * r * 0.37, y + 0.012, z - f * i * r * 0.37, h, 0, 0, i % 2 ? [0.8, 0.25, 0.2] : [0.2, 0.4, 0.6], [r * 0.14, 0.1, r * 1.8]); const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(a => [x + (e * a[0] + f * a[1]) * r * 0.95, z + (-f * a[0] + e * a[1]) * r * 0.95]); q.forEach((a, i) => { const b = q[(i + 1) % 4]; rod([a[0], y - 0.06, a[1]], [b[0], y - 0.06, b[1]], 0.08, wood); rod([a[0], y - 0.6, a[1]], [a[0], y + 0.1, a[1]], 0.09, wood, 0.2, 0.06); }); }
    else if (p.k === 'thali') { putSolid(x, y - 0.12, z, x, y, z, r * 0.85, r * 1.05, 12, 1, 0, ...c0, 0.95, 0); putSolid(x, y - 0.01, z, x, y + 0.015, z, r * 0.8, r * 0.8, 12, 1, 0, 0.9, 0.91, 0.94, 0.95, 0); }
    else if (p.k === 'dhol') { putSolid(x, y - 1.5, z, x, y - 0.75, z, r * 0.75, r, 10, 1, 0, 0.72, 0.2, 0.12, 0.4, 0); putSolid(x, y - 0.75, z, x, y - 0.08, z, r, r * 0.82, 10, 1, 0, 0.72, 0.2, 0.12, 0.4, 0); putSolid(x, y - 0.1, z, x, y, z, r * 0.95, r * 0.93, 10, 1, 0, 0.96, 0.92, 0.8, 0.2, 0.05); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; rod([x + Math.sin(a) * r * 0.85, y - 0.12, z + Math.cos(a) * r * 0.85], [x + Math.sin(a + 0.4) * r * 0.76, y - 1.45, z + Math.cos(a + 0.4) * r * 0.76], 0.035, [0.95, 0.8, 0.4]); } }
    else if (p.k === 'crate') { mdlDyn('plate', x, y, z, h, 0, 0, p.t > 0.5 ? [0.95, 0.4, 0.2] : [0.82, 0.6, 0.34], [r * 1.9, 0.35, r * 1.9]); for (const i of [-0.55, 0, 0.55]) mdlDyn('plate', x + e * i * r * 1.1, y - 0.26, z - f * i * r * 1.1, h, 0, 0, [0.66, 0.45, 0.24], [0.16, 1.0, r * 1.75]); }
    else {
      putSolid(x, y - 0.5, z, x, y, z, r * 0.8, r * 1.04, 10, 1, 0, 0.9, 0.5, 0.12, 0.3, 0); putSolid(x, y - 0.015, z, x, y + 0.012, z, r * 0.9, r * 0.9, 10, 1, 0, 0.98, 0.93, 0.82, 0.2, 0); const u = x + e * r * 0.75, v = z - f * r * 0.75, on = p.i <= A.cp;
      if (p.k === 'flag') { rod([u, y, v], [u, y + 2.3, v], 0.05, [0.85, 0.85, 0.88], 0.7); putSolid(u, y + 2.0, v, u + f * 0.85, y + 1.9 + Math.sin(time * 4) * 0.05, v + e * 0.85, 0.28, 0.05, 3, 0.1, Math.PI / 2, ...(on ? [0.15, 0.75, 0.3] : [0.95, 0.4, 0.1]), 0.2, on ? 0.2 : 0.05); }
      else { for (const m of [-1, 1]) rod([x + e * m * 1.5, y, z - f * m * 1.5], [x + e * m * 1.5, y + 3.2, z - f * m * 1.5], 0.1, [0.75, 0.15, 0.12]); rod([x - e * 1.7, y + 3.2, z + f * 1.7], [x + e * 1.7, y + 3.2, z - f * 1.7], 0.1, [0.75, 0.15, 0.12]); putSolid(x, y + 2.3, z, x, y + 3.05, z, 0.48, 0.2, 9, 1, 0, 0.95, 0.72, 0.25, 0.95, 0.1); solidBall(x, y + 2.25, z, 0.1, 0.1, 0.1, 0.7, 0.5, 0.15, 0.9, 0); }
    }
    if (p.coin) coinAt(X.K++, x, y + 1.0, z, 0.35, time * 3);
    if (p.i === (A.on ? A.on.i : A.hi) + 1) for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + time; orbAt(X.K++, x + Math.sin(a) * r, y + 0.12, z + Math.cos(a) * r, 0.07, 4, [1, 0.85, 0.25], 1.3); }
  }
  if (!A.on) { let t = null; for (const p of A.pl) if (p.off <= 0 && p.y <= A.py + 0.1 && Math.hypot(A.px - p.x, A.pz - p.z) < p.r) t = t && t.y > p.y ? t : p; if (t) putSolid(A.px, t.y + 0.02, A.pz, A.px, t.y + 0.04, A.pz, 0.28, 0.28, 8, 1, 0, 0.08, 0.08, 0.1, 0.1, 0); }   // your shadow shows where you will land
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + time * 0.05, R = 19 + i % 2 * 5; solidBall(A.c[0] + Math.sin(a) * R, A.y0 + 3 + i * 3.4, A.c[1] + Math.cos(a) * R, 2.6, 0.8, 1.6, 0.97, 0.97, 1, 0.05, 0.12); }   // a few small clouds
};
KHEL_DRAW.chai = X => {
  const { A, H, s, c, at, rod, box, man, time } = X, wood = [0.5, 0.32, 0.18], back = H + Math.PI, o = at(4.5, 0), Y = o[2], P = (d, q, y) => { const p = at(d, q); return [p[0], Y + y, p[1]]; };
  box(o[0], Y - 0.1, o[1], 5.4, 0.95, 0.75, [0.16, 0.42, 0.5]); box(o[0], Y + 0.85, o[1], 5.6, 0.07, 0.95, wood); for (let i = 0; i < 6; i++) { const p = P(4.89, (i - 2.5) * 0.86, 0); box(p[0], Y + 0.15, p[2], 0.6, 0.5, 0.04, [[0.95, 0.75, 0.2], [0.9, 0.35, 0.2]][i % 2]); }
  for (const q of [-2.75, 2.75]) for (const d of [2.6, 5.2]) rod(P(d, q, -0.1), P(d, q, d > 4 ? 2.75 : 2.45), 0.05, wood);
  for (let i = 0; i < 8; i++) { const p = P(3.9, (i - 3.5) * 0.72, 0); mdlDyn('plate', p[0], Y + 2.72, p[2], H, -0.11, 0, i % 2 ? [0.95, 0.93, 0.88] : [0.85, 0.25, 0.15], [0.72, 0.08, 3.1]); }
  const T = 0.92, st = i => (i - 2.5) * 0.8, top = (q, y, d) => P(d || 4.45, q, T + (y || 0));
  { const q = st(0), a = top(q), b = top(q, 0.1), e = top(q, 0.42), f = top(q, 0.5); rod(a, b, 0.22, [0.2, 0.2, 0.22], 0.5); sprite(X.K++, a[0], a[1] + 0.1, a[2], 0.12, 0.3, 0.5, 1, 1.4); putSolid(...b, ...e, 0.24, 0.15, 8, 1, 0, 0.82, 0.83, 0.86, 0.9, 0); putSolid(...e, ...f, 0.13, 0.04, 8, 1, 0, 0.75, 0.76, 0.8, 0.9, 0); const m = P(4.8, q, T + 0.42); rod(P(4.6, q, T + 0.2), m, 0.04, [0.82, 0.83, 0.86], 0.9, 0.025); for (let i = 0; i < 3; i++) { const u = (time * 0.5 + i / 3) % 1; solidBall(m[0], m[1] + 0.1 + u * 0.6, m[2], 0.03 + u * 0.05, 0.05 + u * 0.06, 0.03 + u * 0.05, 0.85, 0.85, 0.88, 0.05, 0.06); } }
  [[1, [0.8, 0.62, 0.36], [0.95, 0.6, 0.2]], [2, [0.3, 0.55, 0.25], [0.45, 0.65, 0.3]], [3, [0.95, 0.95, 0.95], [0.98, 0.98, 0.98]], [4, [0.85, 0.3, 0.2], [0.78, 0.52, 0.28]]].forEach(([i, j, h]) => { const q = st(i), a = top(q), b = top(q, 0.26); putSolid(...a, ...b, 0.13, 0.13, 8, 1, 0, ...j, 0.6, 0); for (let n = 0; n < 4; n++) { const p = P(4.45 + Math.sin(n * 1.6) * 0.06, q + Math.cos(n * 1.6) * 0.06, T + 0.3); solidBall(...p, 0.055, 0.04, 0.055, ...h, 0.2, 0); } });
  { const p = top(st(5)); putSolid(p[0], p[1], p[2], p[0], p[1] + 0.03, p[2], 0.26, 0.28, 10, 1, 0, 0.85, 0.86, 0.9, 0.95, 0); }
  const clay = chUp('clay'), cup = (p, o2) => { putSolid(p[0], p[1], p[2], p[0], p[1] + 0.13, p[2], 0.045, 0.065, 8, 1, 0, ...(clay ? [0.74, 0.4, 0.22] : [0.75, 0.6, 0.42]), clay ? 0.1 : 0.9, 0); putSolid(p[0], p[1] + 0.12, p[2], p[0], p[1] + 0.135, p[2], 0.055, 0.055, 8, 1, 0, 0.66, 0.4, 0.2, 0.3, 0); if (o2 && o2.b) solidBall(p[0] + c * 0.12, p[1] + 0.03, p[2] - s * 0.12, 0.06, 0.02, 0.06, 0.82, 0.58, 0.3, 0.1, 0); };
  if (A.cup) cup(P(4.15, A.q + 0.16, T + 0.02), A.cup); { const p = P(4.45, st(A.sel), T + 0.72 + Math.sin(time * 4) * 0.04); orbAt(X.K++, p[0], p[1], p[2], 0.11, 4, [1, 0.65, 0.15], 1.5); }
  for (const w of A.who) { const q0 = (w.s - 1) * 1.7, gone = w.ok || w.cross, off = gone ? w.bye * 1.6 : w.d * 3.2, d = 5.75 + off, p = man(khWho(w.i), d, q0 + (gone ? w.bye * 0.8 : 0), gone ? H : back, off > 0.02 ? 2 : 0, w.ok ? [0.3, 1.2] : w.d <= 0 ? [0.3, 0.9] : null, w.i); if (w.ok) cup([p[0] + s * 0.42 + c * 0.2, p[2] + 1.15, p[1] + c * 0.42 - s * 0.2], w.o); else if (!w.cross && w.d <= 0) { const u = w.wait / w.W, n = Math.ceil(u * 5); for (let i = 0; i < n; i++) orbAt(X.K++, p[0] + c * (i - 2) * 0.13, p[2] + 2.0, p[1] - s * (i - 2) * 0.13, 0.055, 4, u > 0.4 ? [0.4, 1, 0.4] : [1, 0.35, 0.15], 1.1); } }   // the lights over their heads are their patience
  if (chUp('bench')) { const m = P(7.6, 0, 0); box(m[0], Y + 0.4, m[2], 5.2, 0.07, 0.42, wood); for (const q of [-2.3, 0, 2.3]) rod(P(7.6, q, -0.1), P(7.6, q, 0.42), 0.05, wood); man(khWho(7), 7.95, -3.2, back, 0, null); }
  if (chUp('lights')) for (let i = 0; i < 13; i++) { const u = i / 12, p = P(5.35, (u - 0.5) * 5.5, 2.75 - 1.2 * u * (1 - u)); sprite(X.K++, p[0], p[1], p[2], 0.06, ...[[1, 0.7, 0.2], [0.4, 1, 0.5], [1, 0.4, 0.5]][i % 3], 2); }
  if (chUp('radio')) { const p = P(4.3, 2.55, T); box(p[0], p[1], p[2], 0.42, 0.26, 0.2, [0.55, 0.2, 0.12]); box(p[0], p[1] + 0.05, p[2], 0.3, 0.14, 0.22, [0.9, 0.82, 0.6]); rod([p[0], p[1] + 0.26, p[2]], [p[0] + c * 0.25, p[1] + 0.8, p[2] - s * 0.25], 0.012, [0.8, 0.8, 0.85], 0.9); }
  if (chUp('meena')) man({ head: 'headw', skirt: 'skirt', top: [0.1, 0.5, 0.45], low: [0.95, 0.7, 0.2], shawl: [0.95, 0.7, 0.2] }, 3.5, 2.75, H, 0, [0.9, 0.9 + Math.sin(time * 2) * 0.2]);
};

// ===== playing with friends =====
// A match is one game at one place, played in turn: everyone gets the same balls, the same steps and the same customers (one seed), at the
// same level, and a chai stall with no upgrades. On one phone the players are colours, so nobody types a name and nothing about them is kept
// or sent; with a room (mp.js) only numbers go to the server: which game, which place, the seed, and two counts and done/stopped.
const KHEL_IDS = ['cricket', 'kabaddi', 'sky', 'chai'], KHEL_WHO = ['🟠 Orange', '🔵 Blue', '🟢 Green', '🟣 Purple'];
khel.match = null;   // { id, place, pi, seed, who: [{ name, me, far, done, v, res, a, b, d }], at: whose turn on this phone (-1: none), room, from, t, over }
function khelMatchNew(id, pi, n, room, seed, from) {
  const P = PLACES[pi]; if (!KHEL[id] || !P || !KHEL[id].at.split('|').includes(P.name)) return null;
  const who = room ? [{ name: 'You', me: 1 }] : KHEL_WHO.slice(0, Math.max(1, Math.min(4, n))).map(name => ({ name }));
  return (khel.match = { id, place: P.name, pi, seed: Number.isInteger(seed) ? seed : Math.floor(khelNow() / 7) % 999983, who, at: 0, room: !!room, from: from || '', t: khelNow(), over: false });
}
const khelMatchHere = P => { const M = khel.match; return M && !M.over && M.at >= 0 && P && P.name === M.place ? M.id : null; };
// what a turn came to, as two whole numbers and whether it was played to the end: the same on every device, so a room needs nothing else
function khelNums(A) { const d = A.done ? 1 : 0; return A.id === 'cricket' ? [A.n, A.outs, d] : A.id === 'kabaddi' ? [A.n, A.them, d] : A.id === 'sky' ? [d ? Math.round(A.t) : A.hi, A.falls, d] : [A.n, A.coins, d]; }
function khelRes(id, a, b, d) {   // v: higher is better
  const st = d ? '' : ' (stopped)';
  if (id === 'cricket') return { v: a * 10 + (CRK.outs - Math.min(CRK.outs, b)), res: a + (a === 1 ? ' run, ' : ' runs, ') + b + ' out' + st };
  if (id === 'kabaddi') return { v: (a - b) * 100 + a, res: a + '–' + b + st };
  if (id === 'sky') return d ? { v: 100000 - a * 10 - Math.min(9, b), res: a + ' s to the bell, ' + b + (b === 1 ? ' fall' : ' falls') } : { v: a, res: 'reached step ' + a + st };
  return { v: a * 1000 + b, res: a + (a === 1 ? ' cup, ' : ' cups, ') + b + ' coins' + st };
}
function khelTable(M) { const rows = M.who.filter(p => p.done).sort((p, q) => q.v - p.v), med = ['🥇', '🥈', '🥉', '4.']; let k = 0; return rows.map((p, i) => { if (i && p.v < rows[i - 1].v) k = i; return med[Math.min(3, k)] + ' ' + p.name + ' · ' + p.res; }); }
function khelTell(t, s) { if (typeof toast === 'function') toast(t, s); }
// called by funEnd (fun.js) as any turn of a game ends, finished or stopped with Q
function khelTurnEnd(A) {
  const M = A.match; if (!M || khel.match !== M || M.at < 0) return;
  const [a, b, d] = khelNums(A), p = M.who[M.at]; Object.assign(p, khelRes(M.id, a, b, d), { a, b, d, done: true });
  M.at = M.who.findIndex(q => !q.done && !q.far);
  if (M.room && typeof mpSend === 'function') mpSend({ t: 'khel', op: 'score', g: KHEL_IDS.indexOf(M.id), p: M.pi, s: M.seed, a: Math.min(99999, Math.max(0, a)), b: Math.min(99999, Math.max(0, b)), d });
  if (M.at >= 0) return khelTell(A.K.icon + ' ' + p.name + ': ' + p.res, 'now pass the phone to ' + M.who[M.at].name + ', who presses Q here');
  M.over = !M.room; const T = khelTable(M);
  if (typeof lrnSay === 'function') lrnSay('👥 ' + (M.room ? 'Room ' + (typeof mp !== 'undefined' ? mp.room : '') + ' · ' : '') + A.K.name + ' at ' + M.place, T.join(' · ') + (M.room ? ' · more scores come in as your friends play' : ''));
}
// a room mate's score (mp.js); kept with the challenge too, in case it comes before you take it up
function khelFar(id, pi, s, who, name, a, b, d) {
  const M = khel.match, R = khelRes(id, a, b, d), O = typeof mp !== 'undefined' && mp.khelOffer;
  if (O && O.id === id && O.s === s) { O.got = (O.got || []).filter(q => q.who !== who); O.got.push({ who, name, a, b, d }); }
  if (!M || !M.room || M.id !== id || M.pi !== pi || M.seed !== s) return false;
  let p = M.who.find(q => q.who === who); if (!p) M.who.push(p = { who, far: 1 }); Object.assign(p, { name: String(name || 'A pilot').slice(0, 24), a, b, d, done: true }, R);
  khelTell(KHEL[id].icon + ' ' + p.name + ': ' + R.res, khelTable(M)[0] + (M.who[0].done ? '' : ' · your turn is still to come')); return true;
}
// the tip near the match's place: whose turn it is and how it stands
function khelMatchHint(P) {
  const M = khel.match; if (!khelMatchHere(P)) return '';
  const T = khelTable(M), K = KHEL[M.id];
  return '👥 ' + M.who[M.at].name + (M.room ? '' : '\'s turn') + ' · Q to ' + K.verb + (T.length ? ' · ' + T[0] : '') + (M.room ? ' · room ' + (typeof mp !== 'undefined' ? mp.room : '') : '');
}
