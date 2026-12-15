// ---- Bharat Vijay: club forts. Every world's main place is a fort; your club (one of the ten fixed clubs) takes it by
// flying its saffron flag rings in time and answering its question. A fort held longer is harder to take: three
// rings, one more for every 12 hours held, up to six. A season is a week, Monday to Sunday (the same weeks as the
// server's), and a club scores 10 for a capture and 1 for every hour it holds a fort.
// Online (mp.js connected) the server keeps the map for everyone (server/core.js 'forts' and 'capture'); offline, the
// nine other clubs are run by the computer, about one attack every two hours across India, so it is playable alone.
// DOM-free (runs in node for the tests); the screen is in ui.js (phone › Play › Bharat Vijay). ----
const VJ_HOUR = 3600000, VJ_RING_R = 24, VJ_LAY = 260, VJ_NEAR = 3000, VJ_PTS = 10, VJ_COINS = 40, VJ_AI = 0.5, VJ_CLUB_N = 10;
const VJ_COL = [[0.95, 0.45, 0.1], [0.2, 0.65, 0.3], [0.85, 0.2, 0.25], [0.15, 0.5, 0.9], [0.95, 0.8, 0.15],
  [0.8, 0.55, 0.3], [0.55, 0.3, 0.85], [0.3, 0.8, 0.8], [0.95, 0.95, 0.95], [0.95, 0.4, 0.7]];
const vj = { w: -1, n: 0, rx: new Float64Array(6), ry: new Float64Array(6), rz: new Float64Array(6), got: 0, t: 0, on: false,
  hint: '', show: false, ask: false, cool: 0, net: null, mem: null, forts: null };
const vjClubName = c => (typeof CLUBS !== 'undefined' && CLUBS[c]) || 'Club ' + (c + 1);
const vjWeek = now => Math.floor((now / 86400000 + 3) / 7);   // as server/core.js weekId: weeks start on Monday
const vjWeekStart = wk => (wk * 7 - 3) * 86400000;
const vjLevel = (f, now) => f ? Math.min(3, Math.max(0, Math.floor((now - f.t0) / (12 * VJ_HOUR)))) : 0;
// the fort of each world: its main place, as the India map shows it (never the home ground)
function vjForts() {
  if (vj.forts) return vj.forts;
  vj.forts = [];
  WORLDS.forEach((W, w) => {
    if (W.home) return;
    const P = W.site ? PLACES.find(q => q.main && q.si === W.site.i) : PLACES.find(q => q.name === (W.kashi ? 'Kashi Vishwanath' : W.place));
    if (P && worldOf(P.x, P.z) === w) vj.forts.push({ w, P });
  });
  return vj.forts;
}
const vjFortOf = w => vjForts().find(f => f.w === w) || null;
function vjBook() { const L = typeof logbook !== 'undefined' && logbook ? logbook : (vj.mem || (vj.mem = {})); return L.vijay || (L.vijay = { week: -1, forts: {}, pts: [], sim: 0, club: -1, caps: 0 }); }
// your club: the one you joined online, else the one picked in the game
function vjMyClub() {
  if (typeof mp !== 'undefined' && mp.me && Number.isInteger(mp.me.club) && mp.me.club >= 0) return mp.me.club;
  const c = vjBook().club; return Number.isInteger(c) && c >= 0 ? c : -1;
}
function vjSetClub(c) {
  vjBook().club = c;
  if (typeof mp !== 'undefined' && mp.me && typeof mpSendSoon === 'function') mpSendSoon({ t: 'club', c });
}
function vjRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// offline: the other clubs play on, an hour at a time, from the last time we looked (a new week starts afresh)
function vjSim(V, now, my) {
  const wk = vjWeek(now), F = vjForts(), zero = () => new Array(VJ_CLUB_N).fill(0);
  if (V.week !== wk) {
    if (V.week >= 0 && my >= 0 && V.pts && V.pts.length) {   // last season's place for your club, kept for the screen and the achievement
      vjSim(V, vjWeekStart(V.week + 1) - 1, my);
      const rank = vjTable({ pts: V.pts, forts: V.forts }).findIndex(t => t.c === my) + 1;
      V.last = { week: V.week, rank, pts: V.pts[my] }; if (rank === 1) V.wins = (V.wins || 0) + 1;
    }
    V.week = wk; V.forts = {}; V.pts = zero(); V.sim = vjWeekStart(wk); V.mine = []; V.my = my;
  }
  // a new club (or none before): the week is played again from Monday, so the game's clubs never played as yours;
  // your own captures are put back in at the times you made them
  V.mine = V.mine || [];
  const full = V.my !== my;
  if (full) { V.my = my; V.forts = {}; V.pts = zero(); V.sim = vjWeekStart(wk); }
  const mine = (a, b) => { for (const m of V.mine) if (m.t > a && m.t <= b) { V.forts[m.w] = { c: m.c, t0: m.t, by: 'You' }; V.pts[m.c] += VJ_PTS; } };
  let h0 = Math.floor(V.sim / VJ_HOUR); const h1 = Math.floor(now / VJ_HOUR);
  if (h1 - h0 > 24 * 7) h0 = h1 - 24 * 7;
  for (let h = h0 + 1; h <= h1; h++) {
    if (full) mine((h - 1) * VJ_HOUR, h * VJ_HOUR);
    for (const w in V.forts) V.pts[V.forts[w].c] += 1;
    const rnd = vjRng(wk * 7919 + h * 31);
    if (rnd() >= VJ_AI) continue;
    const f = F[(rnd() * F.length) | 0], old = V.forts[f.w];
    let c = (rnd() * VJ_CLUB_N) | 0; if (c === my) c = (c + 1) % VJ_CLUB_N;
    if (old && old.c === c) continue;
    if (rnd() < 1 / (1 + vjLevel(old, h * VJ_HOUR))) { V.forts[f.w] = { c, t0: h * VJ_HOUR, by: '' }; V.pts[c] += VJ_PTS; }
  }
  if (full) mine(h1 * VJ_HOUR, Infinity);
  V.sim = Math.max(V.sim, h1 * VJ_HOUR);
  return V;
}
// the map as it stands: the server's when online (this week's), else ours
function vjView(now) {
  const wk = vjWeek(now);
  if (vj.net && vj.net.week === wk && typeof mp !== 'undefined' && mp.on) {
    const pts = []; for (let c = 0; c < VJ_CLUB_N; c++) pts[c] = vj.net.pts[c] || 0;
    return { week: wk, forts: vj.net.forts, pts, online: true };
  }
  const V = vjSim(vjBook(), now, vjMyClub());
  const pts = V.pts.slice();
  return { week: wk, forts: V.forts, pts, online: false };
}
// the clubs in order, best first
function vjTable(view) { return view.pts.map((p, c) => ({ c, p, n: Object.values(view.forts).filter(f => f.c === c).length })).sort((a, b) => b.p - a.p || b.n - a.n || a.c - b.c); }
// lay the rings round a fort: n of them on a circle, each a little higher, so you climb as you go round
function vjLay(F, n, seed) {
  const P = F.P, base = drawnHeight(P.x, P.z), a0 = (seed % 628) / 100;
  for (let i = 0; i < n; i++) {
    const a = a0 + i * (6.2832 / n), R = VJ_LAY * (0.8 + 0.1 * (i % 3)), x = P.x + Math.cos(a) * R, z = P.z + Math.sin(a) * R;
    vj.rx[i] = x; vj.rz[i] = z; vj.ry[i] = Math.max(base, drawnHeight(x, z)) + 70 + 18 * i;
  }
  vj.n = n; vj.got = 0; vj.t = 0; vj.on = true; vj.w = F.w;
}
function vjReset() { vj.on = false; vj.got = 0; vj.t = 0; vj.n = 0; vj.w = -1; vj.ask = false; vj.hint = ''; vj.cool = 0; }
const vjLimit = n => 60 + 30 * n;   // seconds from the first ring to the last
function vjStep(g, r, dt) {
  vj.hint = ''; vj.show = false; if (vj.cool > 0) vj.cool -= dt;
  const w = worldOf(g.px, g.pz), F = vjFortOf(w);
  if (!F) { if (vj.on) vjReset(); return; }
  const P = F.P, d = Math.hypot(P.x - g.px, P.z - g.pz);
  if (d > VJ_NEAR) { if (vj.on) vjReset(); return; }
  const now = Date.now(), view = vjView(now), f = view.forts[w], my = vjMyClub(), lv = vjLevel(f, now);
  if (f && my >= 0 && f.c === my) { if (vj.on) vjReset(); return; }   // nothing to do: the flag over it is yours
  if (vj.ask) { vj.hint = '🏰 Answer the fort\'s question to take it'; return; }
  if (!vj.on || vj.w !== w) { if (vj.cool > 0) return; vjLay(F, 3 + lv, (now / 1000) | 0); }
  if (vj.got > 0) { vj.t += dt; if (vj.t > vjLimit(vj.n)) { vj.got = 0; vj.t = 0; if (r) award(r, 0, '🏰 Too slow: the flag rings start again'); } }
  const k = vj.got, dx = vj.rx[k] - g.px, dy = vj.ry[k] - g.py, dz = vj.rz[k] - g.pz;
  if (dx * dx + dy * dy + dz * dz < VJ_RING_R * VJ_RING_R) {
    vj.got++; if (r) { r.ev |= EV.RING; award(r, 150, '🚩 Flag ring ' + vj.got + ' of ' + vj.n); }
    if (vj.got >= vj.n) {
      const card = typeof expCard === 'function' ? expCard(P, g.px, g.pz) : null, Q = card && typeof expQuestion === 'function' ? expQuestion(card, P, (now / 1000) | 0) : null;
      if (Q && typeof lrnAsk === 'function') { Q.title = '🏰 The fort\'s question'; Q.vj = w; if (lrnAsk(Q)) { vj.ask = true; vj.on = false; return; } }
      vjCapture(w, r, now); return;
    }
  }
  // only for someone flying close by, or already part way round: the fort's rings are in the air
  const fly = g.state === 'flying' || (g.state === 'vehicle' && g.veh >= 9);
  if (!fly || (!vj.got && d > 900)) return;
  vj.show = true;
  vj.hint = vj.got ? '🚩 Flag ring ' + (vj.got + 1) + ' of ' + vj.n + ' · ⏱ ' + Math.max(0, Math.ceil(vjLimit(vj.n) - vj.t)) + ' s' : '🚩 Fort game (if you like): fly through the glowing orange rings round ' + P.name + ' to win it for your club';
}
// the answer to the fort's question (learn.js lrnPick calls this)
function vjAnswer(w, ok, r) {
  vj.ask = false;
  if (ok) { vjCapture(w, r, Date.now()); return; }
  vj.on = false; vj.cool = 20;
  if (r) award(r, 0, '🏰 The fort holds! Fly the rings again in 20 s');
}
function vjCapture(w, r, now) {
  vj.on = false; vj.ask = false;
  let my = vjMyClub(), picked = false;
  if (my < 0) { my = (now / 1000 | 0) % VJ_CLUB_N; vjSetClub(my); picked = true; }   // no club yet: one is picked, change it any time
  const V = vjSim(vjBook(), now, my), F = vjFortOf(w);
  V.forts[w] = { c: my, t0: now, by: 'You' }; V.pts[my] += VJ_PTS; V.mine.push({ w, t: now, c: my }); vjBook().caps = (vjBook().caps || 0) + 1;
  if (typeof mp !== 'undefined' && mp.on && typeof mpSend === 'function') mpSend({ t: 'capture', w, name: WORLDS[w].name });
  if (r) { r.coins += VJ_COINS; award(r, 1500, '🏰 ' + (F ? F.P.name : WORLDS[w].name) + ' taken for ' + vjClubName(my) + '!'); if (typeof flashFx === 'function') flashFx(r, 0.5, 1, 0.6, 0.15); }
  bh.out.push('vijay:' + w + (picked ? ',new' : ''));
}
function vjNet(m) { if (m && m.t === 'forts') vj.net = { week: m.week, forts: m.forts || {}, pts: m.pts || {} }; }
// the rings (the next one bright saffron, the rest white and green) and a flag over every fort near you in its club's colour
function writeVijay(g, k, time) {
  const w = worldOf(g.px, g.pz), F = vjFortOf(w); if (!F) return k;
  const P = F.P; if (Math.hypot(P.x - camX, P.z - camZ) > VJ_NEAR * 1.6) return k;
  const view = vj.viewT > time - 2 && vj.view ? vj.view : (vj.view = vjView(Date.now()), vj.viewT = time, vj.view);
  const f = view.forts[w], c = f ? VJ_COL[f.c] : [0.85, 0.85, 0.85], top = drawnHeight(P.x, P.z) + 40;
  for (let i = 0; i < 6; i++) sprite(k++, P.x, top + i * 4, P.z, 1.1, 0.4, 0.3, 0.2, 0);   // the pole
  sprite(k++, P.x + 3, top + 21 + Math.sin(time * 3) * 0.6, P.z, 3.2, c[0], c[1], c[2], 2);   // the flag
  if (!vj.on || vj.w !== w || !vj.show) return k;
  for (let i = vj.got; i < vj.n; i++) {
    const nx = i === vj.got, m = nx ? 12 : 8, cx = vj.rx[i], cy = vj.ry[i], cz = vj.rz[i];
    const ta = Math.atan2(cz - P.z, cx - P.x) + Math.PI / 2, tx = Math.cos(ta), tz = Math.sin(ta);   // the ring faces along the circle
    const ux = -tz, uz = tx;   // across the path, level
    const col = nx ? [1, 0.55, 0.1] : i % 2 ? [0.1, 0.6, 0.2] : [0.95, 0.95, 0.95];
    for (let j = 0; j < m; j++) { const a = j / m * 6.2832 + (nx ? time * 0.8 : 0), s = Math.cos(a) * VJ_RING_R * 0.85, u = Math.sin(a) * VJ_RING_R * 0.85;
      sprite(k++, cx + ux * s, cy + u, cz + uz * s, nx ? 2 + Math.sin(time * 6 + j) * 0.4 : 1.4, col[0], col[1], col[2], nx ? 3 : 1); }
  }
  return k;
}
