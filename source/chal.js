// ---- place challenges (DOM-free, runs in node for the tests) ----
// 🌉 Under the bridge: fly under a great bridge's deck without touching it or the water; passes within 40 s earn stars.
// 🏮 Lantern night: after dark at a "haunted" place, find the lanterns before the owl hoots 12 times; then its legend
//    (told as a legend: what people say, and what is really there).
// 📸 Spot-it: three photos of a famous place, close up, from high above and from one side; each tells one fact of its card.
// The rides (a roller coaster's track, the spiral up a giant statue) are the places' own ring tasks (places.js).

const CH_WIN = 40, CH_LANT_N = 7, CH_LANT_T = 120, CH_LANT_R = 16, CH_NIGHT = 0.35, CH_NEAR = 2500;
const CH_SIDES = ['north', 'east', 'south', 'west'];
const chal = { hint: '', w: -1, br: [], side: {}, pass: 0, passT: 0, passB: '', lant: null, lantCool: 0, mem: null, last: '' };

// the haunted places: [place name, its legend, what is really there]
const HAUNT = [
  ['Bhangarh Fort', 'Legend says a sorcerer who loved princess Ratnavati cursed the town as he died, and it emptied for ever.',
    'Really: a 1600s town of the Kachwaha rulers, left in ruins. The Archaeological Survey\'s board forbids entry between sunset and sunrise, which keeps the stories alive.'],
  ['Agrasen ki Baoli', 'People say the dark water at the bottom of its long flight of steps calls to anyone who looks too long.',
    'Really: a stepwell in the middle of New Delhi, about 60 m long, built to store water and keep people cool in summer. Bats and pigeons live in its arches.'],
  ['Dumas Beach', 'Stories say the black sand is dark because the beach was once a cremation ground, and that the wind whispers at night.',
    'Really: the sand is dark because it is rich in minerals carried down by the rivers into the Gulf of Khambhat.'],
  ['Kuldhara', 'Legend says the Paliwal villagers left in one night and cursed the village so that no one could ever live there again.',
    'Really: nobody knows for sure why they left; drought, heavy taxes and falling water are the likeliest reasons. The empty houses still stand.'],
  ['Shaniwar Wada', 'People say that on full-moon nights a cry of "Kaka, save me!" echoes through the palace, where the young Peshwa Narayanrao was killed in 1773.',
    'Really: the Peshwas\' palace of 1732 in Pune; a fire in 1828 burned it down, leaving the great walls and the Delhi Gate.'],
];

// a famous place's three photos: close, high, and one side (from the place's name, so it is the same for everyone)
const spotSide = name => { let h = 0; for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0; return h % 4; };
const SPOT_SHOTS = n => ['close up (under 120 m away, low or on foot)', 'from high above (200 m up or more)', 'from the ' + CH_SIDES[spotSide(n)] + ' side'];

function chBook() {
  const L = typeof logbook !== 'undefined' && logbook ? logbook : (chal.mem || (chal.mem = {}));
  return L.chal || (L.chal = { under: {}, lant: {}, spot: {} });
}
function chReset() { chal.hint = ''; chal.w = -1; chal.br = []; chal.side = {}; chal.pass = 0; chal.passT = 0; chal.passB = ''; chal.lant = null; chal.lantCool = 0; chal.last = ''; }

// ---- the bridges: [{ name, w, ax, az, bx, bz, bot }] (bot: the underside of the deck) ----
let CH_BRIDGES = null;
function chBridges() {
  if (CH_BRIDGES) return CH_BRIDGES;
  const B = [];
  for (const S of SITES) { const L = typeof siteBridge === 'function' ? siteBridge(S) : null; if (L) B.push({ name: L.name, w: WORLDS.findIndex(w => w.site === S), ...L }); }
  if (typeof STOPS !== 'undefined') for (const q of STOPS) {
    if (q.kind !== 'highbridge' && q.kind !== 'seabridge') continue;
    const S = SITES[q.si], X = S.cx + q.ox, Z = S.cz + q.oz, T = tframe(X, Z, q.f), w = WORLDS.findIndex(x => x.site === S);
    if (q.kind === 'highbridge') { const Y = terrainHeight(q.x, q.z), a = T(-124, 0), b = T(124, 0); B.push({ name: q.name, w, ax: a[0], az: a[1], bx: b[0], bz: b[1], bot: Y - 1.2 }); }
    else {   // the same line as stops.js seabridge: out over the most water
      let a = 0, bw = -1; for (let i = 0; i < 24; i++) { let n = 0; for (let r = 60; r < 620; r += 40) { const p = T(Math.cos(i * 0.2618) * r, Math.sin(i * 0.2618) * r); if (siteWater(p[0], p[1])) n++; } if (n > bw) { bw = n; a = i * 0.2618; } }
      const p0 = T(Math.cos(a) * 30, Math.sin(a) * 30), p1 = T(Math.cos(a) * 552, Math.sin(a) * 552);
      B.push({ name: q.name, w, ax: p0[0], az: p0[1], bx: p1[0], bz: p1[1], bot: terrainHeight(X, Z) + 6.8 });
    }
  }
  return (CH_BRIDGES = B);
}
// which side of the bridge's line, and how far along it (0..1)
function chSide(b, x, z) {
  const ux = b.bx - b.ax, uz = b.bz - b.az, L2 = ux * ux + uz * uz, px = x - b.ax, pz = z - b.az;
  return [Math.sign(ux * pz - uz * px), (px * ux + pz * uz) / L2, Math.abs(ux * pz - uz * px) / Math.sqrt(L2)];
}
function chUnder(g, r, dt, w) {
  if (chal.passT > 0) { chal.passT -= dt; if (chal.passT <= 0) chUnderEnd(r); }
  for (const b of chal.br) {
    const [s, t, off] = chSide(b, g.px, g.pz), was = chal.side[b.name]; chal.side[b.name] = s;
    if (off > CH_NEAR) continue;
    if (!chal.hint) { const n = chBook().under[b.name] || 0; chal.hint = '🌉 ' + b.name + ' · fly under the deck' + (chal.passT > 0 ? ' · again! ' + Math.ceil(chal.passT) + ' s · passes ' + chal.pass : n ? ' · best ' + '★'.repeat(n) : ''); }
    if (!was || !s || was === s || t < 0.03 || t > 0.97 || g.state !== 'flying') continue;
    const gy = drawnHeight(g.px, g.pz);
    if (g.py > b.bot - 1.5 || g.py < gy + 0.8) continue;   // over the top, or in the water: not a pass
    if (chal.passB !== b.name) { chal.pass = 0; chal.passB = b.name; }
    chal.pass++; chal.passT = chal.pass >= 3 ? 0.01 : CH_WIN;
    if (r) { r.coins += 10; award(r, 400, '🌉 Under ' + b.name + '! ' + (chal.pass < 3 ? 'turn back and go again' : '')); }
  }
}
function chUnderEnd(r) {
  const n = Math.min(3, chal.pass), B = chBook(); if (!n || !chal.passB) return;
  const best = B.under[chal.passB] || 0; if (n > best) B.under[chal.passB] = n;
  if (r && n === 3) { r.coins += 30; award(r, 800, '🌉 ★★★ ' + chal.passB + ' · three times under'); }
  bh.out.push('under:' + chal.passB.replace(/[:,]/g, ' ') + ',' + n);
  chal.pass = 0; chal.passB = ''; chal.passT = 0;
}

// ---- lantern nights ----
const chHaunt = () => HAUNT.map(h => ({ h, P: PLACES.find(p => p.name === h[0]) })).filter(o => o.P);
function chLantLay(P, seed) {
  const rnd = makeRng(seed), o = [];
  for (let t = 0; t < 400 && o.length < CH_LANT_N; t++) {
    const a = rnd() * 6.2832, d = 60 + rnd() * 300, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d;
    if (siteWater(x, z) || o.some(q => Math.hypot(q[0] - x, q[2] - z) < 50)) continue;
    o.push([x, drawnHeight(x, z) + 2.5, z]);
  }
  return o;
}
function chLantern(g, r, dt) {
  if (typeof fun !== 'undefined' && fun.on) return;   // busy with a ride or the ghost hunt (fun.js)
  const L = chal.lant, night = typeof env !== 'undefined' ? env.night : 1;
  chal.lantCool = Math.max(0, chal.lantCool - dt);
  if (L) {
    L.t += dt;
    const left = CH_LANT_T - L.t, hoots = Math.min(12, Math.floor(L.t / 10));
    for (let i = 0; i < L.at.length; i++) if (!L.got[i] && Math.hypot(L.at[i][0] - g.px, L.at[i][2] - g.pz) < CH_LANT_R && Math.abs(L.at[i][1] - g.py) < 25) {
      L.got[i] = 1; L.n++; if (r) { r.coins += 3; award(r, 150, '🏮 Lantern ' + L.n + ' of ' + L.at.length); }
    }
    if (L.n >= L.at.length) {
      const stars = left > 60 ? 3 : left > 30 ? 2 : 1, B = chBook(), name = L.h[0];
      if (stars > (B.lant[name] || 0)) B.lant[name] = stars;
      if (r) { r.coins += 40; award(r, 1200, '🏮 ' + '★'.repeat(stars) + ' All the lanterns of ' + name + ' lit'); }
      if (typeof lrnSay === 'function') lrnSay('🦉 The legend of ' + name, L.h[1] + ' ' + L.h[2]);
      bh.out.push('lantern:' + name + ',' + stars); chal.lant = null; chal.lantCool = 30; return;
    }
    if (left <= 0 || Math.hypot(L.P.x - g.px, L.P.z - g.pz) > 1500) {
      if (typeof lrnSay === 'function') lrnSay('🦉 The owl hooted twelve times', 'The lanterns went out. Try again in a moment.');
      chal.lant = null; chal.lantCool = 15; return;
    }
    chal.hint = '🏮 ' + L.h[0] + ' · lanterns ' + L.n + ' / ' + L.at.length + ' · 🦉 ' + hoots + ' of 12 hoots';
    return;
  }
  for (const o of chHaunt()) {
    const d = Math.hypot(o.P.x - g.px, o.P.z - g.pz); if (d > 700 || worldOf(o.P.x, o.P.z) !== worldOf(g.px, g.pz)) continue;
    if (night < CH_NIGHT) { chal.hint = '🏮 ' + o.h[0] + ' · a lantern night after sunset (N moves the clock on 3 hours)'; return; }
    if (chal.lantCool > 0) { chal.hint = '🏮 ' + o.h[0] + ' · the next lantern night in ' + Math.ceil(chal.lantCool) + ' s'; return; }
    chal.lant = { h: o.h, P: o.P, at: chLantLay(o.P, Math.floor(Date.now() / 60000) + o.P.x), got: [], n: 0, t: 0 };
    chal.hint = '🏮 Lantern night at ' + o.h[0] + '! Find ' + chal.lant.at.length + ' lanterns before the owl hoots 12 times';
    if (typeof lrnSay === 'function') lrnSay('🏮 Lantern night at ' + o.h[0], 'Find ' + chal.lant.at.length + ' glowing lanterns around it, flying low or on foot, before the owl hoots twelve times (once every 10 s).');
    return;
  }
}

// ---- spot-it photos (called on P, from bharat.js): returns what happened, for the tests ----
function spotPhoto(g, r) {
  if (typeof SCAN === 'undefined') return '';
  const fx = Math.sin(g.heading), fz = Math.cos(g.heading), w = worldOf(g.px, g.pz);
  let P = null, bd = 1600;
  for (const p of PLACES) {
    const C = SCAN[p.name]; if (!C || C.length < 5 || (p.home) || (typeof khojHome === 'function' && khojHome(p))) continue;
    const dx = p.x - g.px, dz = p.z - g.pz, d = Math.hypot(dx, dz); if (d >= bd) continue;
    if (d > 30 && (dx * fx + dz * fz) / d < 0.88) continue;   // not in the picture
    if (worldOf(p.x, p.z) !== w) continue;
    P = p; bd = d;
  }
  if (!P) return '';
  const agl = g.py - drawnHeight(g.px, g.pz), B = chBook(), m = B.spot[P.name] || 0;
  const side = spotSide(P.name), ang = Math.atan2(g.px - P.x, g.pz - P.z), want = [0, Math.PI / 2, Math.PI, -Math.PI / 2][side];
  const off = Math.abs(Math.atan2(Math.sin(ang - want), Math.cos(ang - want)));
  const ok = [bd < 120 && (agl < 60 || g.state !== 'flying'), agl > 200 && bd > 120, off < Math.PI / 4 && bd > 120 && bd < 900 && agl < 200];
  const k = ok.findIndex((v, i) => v && !(m & (1 << i)));
  if (k < 0) {
    if (m === 7) return 'done';
    const need = SPOT_SHOTS(P.name).filter((s, i) => !(m & (1 << i)));
    if (typeof lrnSay === 'function') lrnSay('📸 Spot-it · ' + P.name, 'Still to take: ' + need.join(' · '));
    return 'need';
  }
  const nm = m | (1 << k), n = (nm & 1) + (nm >> 1 & 1) + (nm >> 2 & 1); B.spot[P.name] = nm;
  if (r) { r.coins += 15; award(r, 500, '📸 Spot-it ' + n + '/3 · ' + P.name); if (n === 3) { r.coins += 50; award(r, 1500, '📸 ★ All three of ' + P.name); } }
  if (typeof lrnSay === 'function') lrnSay('📸 ' + P.name + ' · ' + n + ' of 3', SCAN[P.name][2 + k]);
  bh.out.push('spot:' + P.name.replace(/[:,]/g, ' ') + ',' + n);
  return 'shot' + k;
}

// ---- the step, and what to draw ----
function chStep(g, r, dt) {
  chal.hint = '';
  const w = worldOf(g.px, g.pz);
  if (w !== chal.w) { chal.w = w; chal.br = chBridges().filter(b => b.w === w); chal.side = {}; }
  chLantern(g, r, dt);
  if (chal.br.length) chUnder(g, r, dt, w);
}
// lanterns: a flickering orange glow and a little dark frame
function writeChal(g, k, time) {
  const L = chal.lant; if (!L) return k;
  for (let i = 0; i < L.at.length; i++) {
    if (L.got[i]) continue;
    const [x, y, z] = L.at[i], f = 0.8 + 0.2 * Math.sin(time * 9 + i * 2.1);
    sprite(k++, x, y + Math.sin(time * 1.7 + i) * 0.6, z, 2.2 * f, 1, 0.55, 0.12, 3);
  }
  return k;
}
