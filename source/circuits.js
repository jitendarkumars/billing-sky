// ---- circuits: the real sights round each site, gathered close together. Every place keeps its true compass bearing from
// the site and the order of its distance, but the kilometres are squeezed, so all Rajasthan is a few minutes across and
// the next place is always in sight. The land under each is shaped to suit (a hill for a fort, a lake, dunes, a cliff)
// by writing into the site's relief and water grids (dem.js), which the physics and the shaders both read. Roads join
// them up (circuitRoads). Sites with no measured ground first get the game's own hills written into the grid. DOM-free ----
// what a kind of place needs: pad = level ground (m), rad = all the room it takes, hill = [height, top radius, side run],
// lake = radius, at = where the main thing stands seen from the spot you arrive at (front is +z, toward the site),
// cliff = height behind, isle = out in the water, shore = wants water near; then the E prompt and what it earns
const CK = {
  fort: { pad: 100, rad: 330, hill: [52, 104, 200], act: 'climb the ramparts of ', done: 'Looked out from the ramparts of ' },
  towerfort: { like: 'fort' }, gatefort: { pad: 110, rad: 300, hill: [24, 120, 170], act: 'walk through the great gate of ', done: 'Walked through the great gate of ' },
  flatfort: { pad: 115, rad: 240, act: 'walk the walls of ', done: 'Walked the walls of ' },
  shorefort: { pad: 80, rad: 200, shore: 1, act: 'stand on the sea wall of ', done: 'Stood on the sea wall of ' },
  jail: { pad: 110, rad: 220, act: 'pay respects at ', done: 'Paid respects at ' },
  palace: { pad: 95, rad: 220, act: 'visit the halls of ', done: 'Walked the halls of ' }, shippalace: { pad: 70, rad: 330, lake: 150, at: [0, -190], act: 'visit ', done: 'Stood between the two lakes of ' },
  lakepalace: { pad: 60, rad: 360, lake: 205, at: [0, -245], act: 'take in the view of ', done: 'Watched the light on ' },
  buddhalake: { like: 'lakepalace' }, caperock: { like: 'lakepalace' },
  lake: { pad: 60, rad: 330, lake: 185, at: [0, -225], act: 'sit by the water at ', done: 'Sat by the water at ' },
  wetland: { pad: 55, rad: 340, lake: 190, at: [0, -230], act: 'watch the birds at ', done: 'Watched the birds at ' },
  ghat: { pad: 70, rad: 200, shore: 1, act: 'take a dip at ', done: 'Took a holy dip at ' },
  dam: { pad: 60, rad: 360, lake: 170, at: [-170, -120], act: 'look over ', done: 'Looked over ' },
  haveli: { pad: 120, rad: 230, act: 'admire the carved windows of ', done: 'Admired the carved windows of ' },
  market: { pad: 120, rad: 230, act: 'browse the stalls of ', done: 'Browsed the stalls of ' },
  village: { pad: 110, rad: 220, act: 'have chai with the people of ', done: 'Had chai with the people of ' },
  towers: { pad: 130, rad: 240, act: 'look up at ', done: 'Looked up at the towers of ' },
  temple: { pad: 75, rad: 190, holy: 1 }, jain: { pad: 80, rad: 200, holy: 1 }, keralatemple: { pad: 75, rad: 190, holy: 1 },
  gopuram: { pad: 95, rad: 220, holy: 1 }, rocktemple: { pad: 85, rad: 260, cliff: 44, holy: 1 },
  hilltemple: { pad: 48, rad: 320, hill: [64, 52, 230], holy: 1 },
  dargah: { pad: 80, rad: 200, act: 'offer roses at ', done: 'Offered roses at ' }, shoredargah: { pad: 70, rad: 190, isle: [75, 5], act: 'offer a prayer at ', done: 'Offered a prayer at ' },
  mosque: { pad: 90, rad: 210, act: 'stand in the courtyard of ', done: 'Stood in the courtyard of ' },
  gurudwara: { pad: 110, rad: 220, holy: 1, act: 'bow your head at ', done: 'Bowed your head and had langar at ' },
  church: { pad: 65, rad: 180, act: 'light a candle at ', done: 'Lit a candle at ' },
  tomb: { pad: 95, rad: 220, act: 'walk the garden of ', done: 'Walked the garden of ' }, cenotaphs: { pad: 90, rad: 210, act: 'walk among the domes of ', done: 'Walked among the domes of ' },
  lotus: { pad: 100, rad: 220, act: 'sit in silence at ', done: 'Sat in silence at ' },
  stupa: { pad: 70, rad: 260, hill: [16, 78, 150], act: 'walk clockwise round ', done: 'Walked clockwise round ' },
  gompa: { pad: 60, rad: 320, hill: [58, 62, 220], act: 'spin the prayer wheels of ', done: 'Spun the prayer wheels of ' },
  buddha: { pad: 60, rad: 260, hill: [26, 64, 180], act: 'stand before ', done: 'Stood before ' },
  bird: { pad: 60, rad: 330, hill: [70, 66, 220], act: 'stand under the wing at ', done: 'Stood under the wing at ' },
  rockmemorial: { pad: 80, rad: 260, isle: [95, 8], act: 'stand at the meeting of the seas at ', done: 'Stood at the meeting of the seas at ' },
  observatory: { pad: 80, rad: 190, act: 'read the time from the sun at ', done: 'Read the time from the sun at ' },
  stepwell: { pad: 60, rad: 170, act: 'count the steps of ', done: 'Looked down the steps of ' },
  stables: { pad: 70, rad: 180, act: 'walk the arches of ', done: 'Walked the arches of ' },
  ruins: { pad: 100, rad: 210, act: 'explore the ruins of ', done: 'Explored the ruins of ' },
  caves: { pad: 80, rad: 300, cliff: 46, act: 'step into ', done: 'Stepped into the cool dark of ' },
  falls: { pad: 70, rad: 340, cliff: 88, at: [0, -36], act: 'feel the spray of ', done: 'Felt the spray of ' },
  gate: { pad: 80, rad: 190, act: 'salute at ', done: 'Saluted at ' }, tower: { pad: 80, rad: 190, act: 'look up at ', done: 'Looked up at ' },
  garden: { pad: 85, rad: 190, act: 'rest in the shade of ', done: 'Rested in the shade of ' }, grove: { pad: 70, rad: 220, act: 'walk softly through ', done: 'Walked softly through ' },
  tea: { pad: 45, rad: 330, hill: [30, 60, 280], act: 'taste what grows at ', done: 'Tasted the fresh harvest at ' },
  dunes: { pad: 70, rad: 420, dune: 13, act: 'ride a camel across ', done: 'Rode a camel across ' },
  camp: { pad: 90, rad: 200, shore: 1, act: 'warm your hands at the fire at ', done: 'Warmed your hands at the fire at ' },
  safari: { pad: 80, rad: 260, act: 'look for wildlife from the watchtower at ', done: 'Kept watch for wildlife at ' },
  beach: { pad: 60, rad: 200, shore: 1, act: 'dip your feet at ', done: 'Dipped your feet in the water at ' },
  harbour: { pad: 70, rad: 220, shore: 1, act: 'watch the boats at ', done: 'Watched the boats come in at ' },
  lighthouse: { pad: 60, rad: 190, shore: 1, act: 'climb ', done: 'Climbed the lighthouse · ' },
  seabridge: { pad: 70, rad: 260, shore: 1, act: 'watch the train cross ', done: 'Watched the sea from ' },
  highbridge: { pad: 55, rad: 320, gorge: 64, at: [-150, 0], act: 'walk out on ', done: 'Walked out over the gorge on ' },
  pass: { pad: 60, rad: 300, hill: [60, 62, 240], act: 'tie a prayer flag at ', done: 'Took in the view from ' },
  station: { pad: 90, rad: 200, act: 'look up in ', done: 'Looked up at the domes of ' }, stadium: { pad: 80, rad: 190, act: 'count down at ', done: 'Counted down at ' },
  bay: { pad: 60, rad: 360, lake: 205, at: [0, -250], act: 'dip your feet at ', done: 'Dipped your feet in the water at ' }, bayghat: { like: 'bay' }, bayport: { like: 'bay' },
  filmcity: { pad: 120, rad: 230, act: 'walk onto the sets of ', done: 'Walked onto the sets of ' },
  geysers: { pad: 70, rad: 180, act: 'watch the mud bubble at ', done: 'Watched the mud bubble at ' },
};
for (const k in CK) if (CK[k].like) CK[k] = { ...CK[CK[k].like], kind0: CK[k].like };
CK.bayghat.act = CK.ghat.act; CK.bayghat.done = CK.ghat.done; CK.bayport.act = CK.harbour.act; CK.bayport.done = CK.harbour.done;   // a bay of its own, where the region's sea or river does not come
CK.buddhalake.act = 'greet the Buddha of '; CK.buddhalake.done = 'Greeted the Buddha of ';
CK.caperock.act = CK.rockmemorial.act; CK.caperock.done = CK.rockmemorial.done;   // the sea rocks where the region's own sea is on the wrong side: in a bay of their own
const CIRC_GROUND = '-sdfelkqtu';   // ground codes in the order of CIRC_COL; 0 leaves the site's own
const CIRC_COL = [[0, 0, 0], [0.80, 0.66, 0.45], [0.87, 0.71, 0.46], [0.42, 0.50, 0.22], [0.64, 0.50, 0.36], [0.12, 0.23, 0.07], [0.56, 0.48, 0.41], [0.93, 0.92, 0.88], [0.10, 0.30, 0.08], [0.67, 0.58, 0.47]];
const CIRC_ISLE = { 'Elephanta Caves': [115, 12], 'Bet Dwarka': [95, 6], 'Ross Island': [105, 8], 'Neil Island Lighthouse': [90, 6] };   // real islands: [radius, height above the water]
const CIRC_R = { 'Hawa Mahal': 3900, 'Varkala Cliff': 3600, 'Darjeeling Hills': 3600 };   // how far out the furthest place goes (3,200 m if not named)
const CIRC_WING = { 'Chowmahalla Palace': 14 };   // its wings stand forward on both sides: roads come straight up the middle and do not cut across
const CIRC_KEEP = { 9: [[-960, 200, 520]], 25: [[-1000, -500, 350]], 26: [[-1000, -500, 350]], 27: [[-1000, -500, 350]], 32: [[0, 0, 500], [0, 800, 420], [0, -800, 420], [0, 1300, 320], [0, -1300, 320]] };   // what already stands there, by site
const STOPS = [], SITE_STOPS = SITES.map(() => []);
// local frame of a stop: u across, v toward the front
const stopUV = (q, lx, lz) => { const dx = lx - q.ox, dz = lz - q.oz; return [dx * q.c + dz * q.s, -dx * q.s + dz * q.c]; };
const stopXZ = (q, u, v) => [q.ox + u * q.c - v * q.s, q.oz + u * q.s + v * q.c];
// the game's own river or sea, which the grids cannot move (local coordinates)
function circFixedWet(S, lx, lz, gap) {
  const P = S.p;
  if (P[2][0] > 0 && Math.abs(lz) < 2700 && Math.abs(lx - siteRiverX(S, lz)) < P[2][0] + gap) return true;
  if (P[2][1] < NONE && (P[5][3] < 0 ? -lx : lx) - P[2][1] - Math.sin(lz * 0.0004) * 200 > -gap - (P[5][3] < 0 ? 110 : 60)) return true;
  return P[2][2] > 0 && Math.hypot(lx, lz) < P[2][2] + P[2][0] + gap;
}
const circFoot = k => k.hill ? k.hill[1] + k.hill[2] * 0.95 : k.cliff || k.dune ? k.rad * 0.8 : k.pad;   // how far out its own raised ground comes down
function circFace(q, k) {   // turn a stop to face the site and work out where its main thing stands
  const d = Math.hypot(q.lx, q.lz) || 1; q.f = Math.atan2(q.lx / d, -q.lz / d); q.c = Math.cos(q.f); q.s = Math.sin(q.f);
  const a = k.at || [0, 0]; q.ox = q.lx + a[0] * q.c - a[1] * q.s; q.oz = q.lz + a[0] * q.s + a[1] * q.c;
}
function circLayout(S, txt) {
  const W = WORLDS.find(w => w.site === S), D = Math.PI / 180, P = S.p, flatR = P[2][3] * 2.2, n0 = P[2][3];
  const L = txt.trim().split('\n').map(l => { const a = l.split('|'); return { name: a[0], lat: +a[1], lon: +a[2], kind: a[3], town: a[4], ground: Math.max(0, CIRC_GROUND.indexOf(a[5])), note: a[6], si: S.i }; });
  for (const q of L) { q.e = (q.lon - W.lon) * 111320 * Math.cos(W.lat * D); q.n = (q.lat - W.lat) * 110570; q.km = Math.hypot(q.e, q.n) / 1000; q.a = Math.atan2(q.n, q.e); q.isle = CIRC_ISLE[q.name] || CK[q.kind].isle || null; }
  L.sort((a, b) => a.km - b.km);
  const far = L[L.length - 1].km, R = CIRC_R[S.name] || 3200, r0 = Math.max(820, n0 * 1.35 + 200);
  const keep = [[-150, -2600, 330], [-1300, -2000, 330], [1800, -4200, 560], [450, -2300, 220], ...(CIRC_KEEP[S.i] || [])];
  L.forEach((q, i) => {
    const k = CK[q.kind], t = 0.5 * q.km / far + 0.5 * i / Math.max(1, L.length - 1);
    q.rmin = k.hill || k.lake || k.cliff || k.gorge || k.dune ? Math.max(r0, flatR + k.rad * (k.lake ? 0.35 : 0.75)) : r0;
    const r = Math.max(q.rmin, r0 + (R - r0) * Math.sqrt(t)); q.lx = q.wx = Math.cos(q.a) * r; q.lz = q.wz = Math.sin(q.a) * r;
  });
  const sep = (a, b) => Math.max(760, CK[a.kind].rad + CK[b.kind].rad + 90);
  // push them apart until nothing overlaps, each still pulled toward its true bearing
  for (let it = 0; it < 260; it++) {
    for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) {
      const a = L[i], b = L[j]; let dx = a.lx - b.lx, dz = a.lz - b.lz, d = Math.hypot(dx, dz); const m = sep(a, b);
      if (d >= m) continue; if (d < 1) { dx = i + 1; dz = j - i; d = Math.hypot(dx, dz); }
      const k = (m - d) * 0.5 / d; a.lx += dx * k; a.lz += dz * k; b.lx -= dx * k; b.lz -= dz * k;
    }
    for (const q of L) {
      q.lx += (q.wx - q.lx) * 0.03; q.lz += (q.wz - q.lz) * 0.03;
      let nd = Math.hypot(q.lx, q.lz), nx = 0, nz = 0; for (const b of L) if (b !== q) { const d = Math.hypot(b.lx - q.lx, b.lz - q.lz); if (d < nd) { nd = d; nx = b.lx; nz = b.lz; } }
      if (nd > 1700) { const k = (nd - 1700) * 0.2 / nd; q.lx += (nx - q.lx) * k; q.lz += (nz - q.lz) * k; }   // none left out on its own
      for (const k of keep) { const dx = q.lx - k[0], dz = q.lz - k[1], d = Math.hypot(dx, dz) || 1, m = k[2] + CK[q.kind].rad * 0.7; if (d < m) { q.lx += dx / d * (m - d); q.lz += dz / d * (m - d); } }
      const r = Math.hypot(q.lx, q.lz) || 1, c = Math.max(q.rmin, Math.min(R + 500, r)); q.lx *= c / r; q.lz *= c / r;
      if (!q.isle && circFixedWet(S, q.lx, q.lz, circFoot(CK[q.kind]) + 70)) q.lx += P[2][1] < NONE ? (P[5][3] < 0 ? 70 : -70) : q.lx < siteRiverX(S, q.lz) ? -70 : 70;   // off the game's own sea or river
    }
  }
  // then settle each on the best ground near there: the hardest to please first
  const order = L.slice().sort((a, b) => (b.isle ? 2 : CK[b.kind].shore || 0) * 1000 + CK[b.kind].rad - (a.isle ? 2 : CK[a.kind].shore || 0) * 1000 - CK[a.kind].rad), put = [];
  const wet = (x, z) => siteWater(S.cx + x, S.cz + z);
  for (const q of order) {
    const k = CK[q.kind], t = { c: 1, s: 0 }; let bs = 1e9, bx = q.lx, bz = q.lz;
    for (let r = 0; r <= 2600; r += 110) {
      if (r * r / 90000 > bs) break;
      for (let a = 0, m = r ? 14 : 1; a < m; a++) {
        t.lx = q.lx + Math.cos(a * 6.2832 / m + r) * r; t.lz = q.lz + Math.sin(a * 6.2832 / m + r) * r;
        const d = Math.hypot(t.lx, t.lz); if (d < q.rmin || d > R + 900) continue;
        circFace(t, k);
        let s = r * r / 90000;
        for (const o of keep) if (Math.hypot(t.ox - o[0], t.oz - o[1]) < o[2] + k.rad * 0.7 || Math.hypot(t.lx - o[0], t.lz - o[1]) < o[2] + 60) s += 60;
        for (const o of put) { const m2 = sep(q, o), dd = Math.min(Math.hypot(t.lx - o.lx, t.lz - o.lz) + 60, Math.hypot(t.ox - o.ox, t.oz - o.oz)); if (dd < m2) s += 4 + (m2 - dd) / 12; }
        let nd = d; for (const o of L) if (o !== q) nd = Math.min(nd, Math.hypot(t.lx - o.lx, t.lz - o.lz)); if (nd > 1800) s += (nd - 1800) / 12;
        if (s > bs) continue;
        if (q.isle) {   // open water all round it, and land not far off
          let w = 0, l = 0; const rr = q.isle[0] + 90;
          for (let b = 0; b < 8; b++) { const ca = Math.cos(b * 0.7854), sa = Math.sin(b * 0.7854); if (wet(t.lx + ca * rr, t.lz + sa * rr)) w++; if (!wet(t.lx + ca * (rr + 330), t.lz + sa * (rr + 330))) l++; }
          s += (8 - w) * 5 + (l ? 0 : 25);
        } else {
          let w = wet(t.lx, t.lz) ? 3 : 0, fx = circFixedWet(S, t.lx, t.lz, 60) ? 1 : 0, sh = 0; const rr = Math.max(k.pad, k.lake ? k.lake + 60 : 0, k.hill ? k.hill[1] + 80 : 0), hs = [], foot = circFoot(k);
          for (let b = 0; b < 10; b++) { const ca = Math.cos(b * 0.6283), sa = Math.sin(b * 0.6283), x = t.ox + ca * rr, z = t.oz + sa * rr;
            if (circFixedWet(S, t.ox + ca * foot, t.oz + sa * foot, 10)) fx++;
            if (circFixedWet(S, x, z, 25)) fx++; else if (wet(x, z)) w++;
            if (!(b & 1)) hs.push(siteHeight(S.cx + x, S.cz + z)); if (k.shore && wet(t.lx + ca * (k.pad + 170), t.lz + sa * (k.pad + 170))) sh++; }
          let sea = 0; for (let b = 0; b < 8; b++) if (wet(t.ox + Math.cos(b * 0.7854) * 650, t.oz + Math.sin(b * 0.7854) * 650)) sea++;   // not an island of its own out in the water
          s += Math.max(0, sea - 4) * 12 + w * 3 + fx * 40 + (Math.max(...hs) - Math.min(...hs)) / (k.hill || k.cliff ? 45 : 16) + (k.shore ? (sh >= 2 && sh <= 6 ? 0 : 14) : 0);
        }
        if (s < bs) { bs = s; bx = t.lx; bz = t.lz; }
      }
    }
    q.lx = bx; q.lz = bz; q.fit = bs; circFace(q, k); put.push(q);
  }
  return L;
}
// shape the ground at one stop: the height it wants at local (u, v) over its level H, and how strongly
function stopShape(q, k, u, v) {
  const d = Math.hypot(u, v); let h = 0, r1 = k.pad + 45, r2 = k.rad + 70;
  if (k.hill) { h = k.hill[0] * (1 - smoothstep(k.hill[1], k.hill[1] + k.hill[2], d)); r1 = k.hill[1] + k.hill[2] * 0.8; r2 = r1 + 170; }
  if (k.lake) { r1 = k.lake * 1.15 + 70; r2 = r1 + 150; }
  if (k.cliff) { h = k.cliff * (1 - smoothstep(-105, -30, v)) * (1 - smoothstep(130, 300, Math.abs(u))) * smoothstep(-430, -210, v); r1 = 200; r2 = 400; if (v < 0) { r1 = 300; r2 = 470; } }
  if (k.gorge) { h = -k.gorge * (1 - smoothstep(35, 115, Math.abs(u))) * (1 - smoothstep(170, 330, Math.abs(v))); r1 = 240; r2 = 380; }
  if (k.dune) { const w = Math.sin((u * 0.8 + v * 0.45) / 62 + Math.sin(v / 150) * 1.2); h = k.dune * (0.5 + 0.5 * w) * smoothstep(60, 170, d); r1 = 360; r2 = 560; }
  if (q.kind === 'dam') { h = -36 * smoothstep(5, 92, v) * (1 - smoothstep(60, 150, Math.abs(u))) * (1 - smoothstep(200, 330, v)); r1 = 250; r2 = 400; }
  return [h, 1 - smoothstep(r1, r2, d)];
}
function circBake(S, L) {
  const P = S.p, s = S.i, N = DEM_N, o = DEM_GRID + s * N * N, wo = DEM_WAT + s * N * N, hd = s * DEM_HDR, base = P[0][2], flatR = P[2][3] * 2.2;
  const post = i => -DEM_HALF + i * DEM_CELL;
  if (!S.dem) {   // no measured ground: the game's own hills go into the grid, so this land can be shaped too
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { DEM[o + j * N + i] = (siteProc(S, S.cx + post(i), S.cz + post(j)) - base) * 0.95; DEM[wo + j * N + i] = 500; }
    DEM[hd] = 1; S.dem = 1;
  }
  const lowK = DEM[hd + 2], was = DEM.slice(o, o + N * N);
  for (const q of L) {
    const k = CK[q.kind], far = Math.hypot(q.ox, q.oz);
    if (q.isle) {   // an island: its own shape on top of the sea (siteIsle in noise.js)
      const n = DEM[hd + 4], io = hd + DEM_ISLE + n * 4; if (n >= DEM_ISLES) { q.isle = null; } else { q.H = base - (P[5][3] < 0 ? P[5][1] : 6) + q.isle[1]; DEM[io] = q.lx; DEM[io + 1] = q.lz; DEM[io + 2] = q.isle[0]; DEM[io + 3] = q.H; DEM[hd + 4] = n + 1; continue; }
    }
    // its level: the mean of the ground there, the site's own level inside the landmark's plateau, never at the water
    let m = 0; for (let b = 0; b < 8; b++) m += siteHeight(S.cx + q.ox + Math.cos(b * 0.785) * k.pad, S.cz + q.oz + Math.sin(b * 0.785) * k.pad) / 8;
    const H = q.H = far < flatR + k.pad ? base : lowK > 0 || P[2][1] < NONE ? Math.max(m, base - 1.5) : m;
    const reach = k.rad + 330, i0 = Math.max(0, Math.floor((q.ox - reach + DEM_HALF) / DEM_CELL)), i1 = Math.min(N - 1, Math.ceil((q.ox + reach + DEM_HALF) / DEM_CELL)), j0 = Math.max(0, Math.floor((q.oz - reach + DEM_HALF) / DEM_CELL)), j1 = Math.min(N - 1, Math.ceil((q.oz + reach + DEM_HALF) / DEM_CELL));
    const real = DEM[hd + 3] > 0; if (k.lake && !real) DEM[hd + 3] = 1;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const lx = post(i), lz = post(j), a = j * N + i, [u, v] = stopUV(q, lx, lz), [h, w0] = stopShape(q, k, u, v), dp = Math.hypot(lx - q.lx, lz - q.lz), w = Math.max(w0, 1 - smoothstep(110, 260, dp)), d = Math.hypot(u, v);
      if (w > 0) {
        let r = H + h - base - 0.05 * (siteProc(S, S.cx + lx, S.cz + lz) - base); if (r < 0 && lowK > 0) r = Math.max(-DEM[hd + 1], r / lowK);
        DEM[o + a] = DEM[o + a] * (1 - w) + r * w;
      }
      let wd = DEM[wo + a];
      if (w > (k.hill || k.cliff || k.dune ? 0.02 : 0.35) && !k.shore) wd = Math.max(wd, 60 * w + 18); else if (dp < k.pad + 70) wd = Math.max(wd, k.pad + 78 - dp);   // dry ground under it
      if (k.lake) { const b = Math.atan2(v, u), lr = k.lake * (q.kind === 'shippalace' ? 1 : 1 + 0.12 * Math.sin(2 * b + q.lat * 9) + 0.07 * Math.sin(3 * b + q.lon * 7)) - (q.kind === 'dam' && v > -10 ? 400 : 0); wd = Math.min(wd, Math.max(-60, d - lr + 18)); }
      DEM[wo + a] = wd;
    }
  }
  // water lies level: where the new shape tilts the bed of an old pond or river bank, it dries out
  const dry = []; for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const a = j * N + i, h = DEM[o + a]; if (DEM[wo + a] < 25 && Math.abs(h - was[a]) > 2 && Math.max(Math.abs(DEM[o + a - 1] - h), Math.abs(DEM[o + a + 1] - h), Math.abs(DEM[o + a - N] - h), Math.abs(DEM[o + a + N] - h)) > 14) dry.push(a); }
  for (const a of dry) DEM[wo + a] = 40;
}
// ground colour by post: a code (CIRC_COL) and how strong it is, and after circuitRoads() the roads: which short pieces of
// road run through each 88 m cell. Sent to the shaders after the relief and water grids
const CIRC_N = DEM_N * DEM_N, CIRC_TINT = new Float32Array(SITES.length * CIRC_N), CIRC_CELL = new Float32Array(SITES.length * CIRC_N);
let CIRC_SEG = new Float32Array(4);
const ROADS = SITES.map(() => []);   // per site: lines of [x, z] in world metres
function circTint(S, L) {
  const o = S.i * CIRC_N;
  for (const q of L) { let d = 1300; for (const b of L) if (b !== q) d = Math.min(d, Math.hypot(b.ox - q.ox, b.oz - q.oz)); q.tr = Math.max(CK[q.kind].rad + 160, Math.min(1300, d * 0.85)); }
  for (let j = 0; j < DEM_N; j++) for (let i = 0; i < DEM_N; i++) {
    const x = -DEM_HALF + i * DEM_CELL, z = -DEM_HALF + j * DEM_CELL; let best = 0, w = 0;
    const wob = (vnoise2((S.cx + x) * 0.004, (S.cz + z) * 0.004) - 0.5) * 320;
    for (const q of L) { const dx = x - q.ox, dz = z - q.oz, far = q.tr * 1.15 - wob + 1; if (far < 0 || dx * dx + dz * dz > far * far) continue;   // out of its reach
      const k = 1 - smoothstep(q.tr * 0.6, q.tr * 1.15, Math.hypot(dx, dz) + wob); if (k > w) { w = k; best = q.ground; } }
    const e = smoothstep(S.p[2][3], S.p[2][3] + 350, Math.hypot(x, z)); w *= e;   // the landmark keeps its own ground
    CIRC_TINT[o + j * DEM_N + i] = best && w > 0.02 ? best + Math.min(0.98, w * 0.94) : 0;
  }
}
function circGroundAt(x, z) {   // the code under a spot ('' if the site's own)
  if (x > -80000) return '';
  const S = SITES[siteIdx(x, z)], i = Math.round((x - S.cx + DEM_HALF) / DEM_CELL), j = Math.round((z - S.cz + DEM_HALF) / DEM_CELL);
  if (i < 0 || j < 0 || i >= DEM_N || j >= DEM_N) return '';
  const v = CIRC_TINT[S.i * CIRC_N + j * DEM_N + i]; return v % 1 > 0.4 ? CIRC_GROUND[v | 0] : '';
}
for (const S of SITES) {
  if (!CIRCUIT_TXT[S.name]) continue;
  const L = circLayout(S, CIRCUIT_TXT[S.name]); circBake(S, L); circTint(S, L);
  for (const q of L) {
    const k = CK[q.kind]; q.x = S.cx + q.lx; q.z = S.cz + q.lz; q.i = STOPS.length; STOPS.push(q); SITE_STOPS[S.i].push(q);
    PLACES.push({ name: q.name, x: q.x, z: q.z, dx: null, site: 1, si: S.i, stop: q, holy: k.holy || 0, act: k.act || 'take darshan at ', done: (k.done || 'Took darshan at ') + q.name });
    PLACE_NOTES[q.name] = q.note;
  }
}
function stopNear(x, z, gap) { if (x > -80000) return null; for (const q of SITE_STOPS[siteIdx(x, z)]) if (Math.hypot(x - q.x, z - q.z) < gap + 60 || Math.hypot(x - q.ox - SITES[q.si].cx, z - q.oz - SITES[q.si].cz) < gap + CK[q.kind].rad * 0.75) return q; return null; }

// ---- the roads: every place joined to its nearest neighbours (a spanning tree, then a few links that save a long way
// round), each found by A* over the 88 m grid: round steep ground, off the monuments, over water only where it must ----
const ROAD_W = 3.7, RM = 16;   // half the width of the tarmac; posts left out at the edge of the grid
let roadsDone = false;
// a hill road is cut into the slope: the posts it runs over are raised or lowered until none is steeper than ROAD_MAX to the
// next, and the ground beside it is eased to match. The places, hubs, landmark and water keep the level they have
const ROAD_MAX = 0.19;
const GR_R = Array.from({ length: 49 }, (_, k) => Math.hypot(k % 7 - 3, (k / 7 | 0) - 3));
function circGrade(S, adj, hgt, hubs) {
  const N = DEM_N, o = DEM_GRID + S.i * N * N, wo = DEM_WAT + S.i * N * N, wet = DEM[S.i * DEM_HDR + 3] > 0, pr = S.p[2][3] * 1.45, lowK = DEM[S.i * DEM_HDR + 2], post = i => -DEM_HALF + i * DEM_CELL, fix = new Uint8Array(N * N), keep = CIRC_KEEP[S.i] || [], T = new Float64Array(N * N), has = new Uint8Array(N * N), ids = [];   // T: the new height of each post of ids
  const fixed = v => { if (fix[v]) return fix[v] === 2; const x = post(v % N), z = post(v / N | 0);
    const f = Math.hypot(x, z) < pr || (wet && DEM[wo + v] < 45) || circFixedWet(S, x, z, 130) || keep.some(b => Math.hypot(x - b[0], z - b[1]) < b[2]) || hubs.some(h => Math.abs(x + S.cx - h.x) < 230 && Math.abs(z + S.cz - h.z) < (h.kind === HUB.AIR ? 600 : 320))
      || SITE_STOPS[S.i].some(q => { const k = CK[q.kind], r = q.isle ? q.isle[0] + ISLE_SIDE + 90 : k.lake ? k.lake + 110 : k.hill ? k.hill[1] + 30 : k.gorge || q.kind === 'dam' || (k.cliff && stopUV(q, x, z)[1] < 60) ? k.rad * 0.9 : k.pad + 60; return Math.hypot(x - q.ox, z - q.oz) < r || Math.hypot(x - q.lx, z - q.lz) < 75; });
    fix[v] = f ? 2 : 1; return f; };
  const E = []; for (const [v, l] of adj) { T[v] = hgt[v]; has[v] = 1; ids.push(v); for (const b of l) if (b > v) E.push([v, b, (v % N !== b % N && (v / N | 0) !== (b / N | 0) ? 1.4142 : 1) * DEM_CELL * ROAD_MAX]); }
  for (let it = 0, on = true; it < 4000 && on; it++) { on = false;
    for (const [a, b, m] of E) { const d = T[b] - T[a], x = Math.abs(d) - m; if (x < 0.2) continue; const fa = fixed(a), fb = fixed(b); if (fa && fb) continue; on = true; const c = Math.sign(d) * x * (fa || fb ? 1 : 0.5); if (!fa) T[a] += c; if (!fb) T[b] -= c; } }
  const near = new Map();   // the ground beside: the nearer the road, the more it moves with it
  for (const v of ids) { const t = T[v], d = t - hgt[v]; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const b = v + j * N + i, r = GR_R[(j + 3) * 7 + i + 3]; if (r > 3.2 || b < 0 || b >= N * N || has[b]) continue; const w = 1 / (r * r), w2 = w * w * w; let e = near.get(b); if (!e) near.set(b, e = [0, 0, 9, 0, 0]); e[0] += d * w; e[1] += w; e[2] = Math.min(e[2], r); e[3] += t * w2; e[4] += w2; } }
  for (const [b, e] of near) {   // right beside it, a bench at the road's own level where the hillside was steep
    const h = hgt[b] + e[0] / e[1] * Math.max(0, 1.15 - e[2] * 0.33), lv = e[3] / e[4], k = e[2] < 1.5 ? 0.75 * smoothstep(8, 22, Math.abs(h - lv)) : 0; T[b] = h + (lv - h) * k; ids.push(b);
  }
  for (const v of ids) { const t = T[v], d = t - hgt[v]; if (Math.abs(d) < 0.3 || fixed(v)) continue; const a = o + v, x = S.cx + post(v % N), z = S.cz + post(v / N | 0);
    for (let n = 0; n < 6; n++) { const e = t - siteHeight(x, z); if (Math.abs(e) < 0.3) break; const k = Math.max(0.25, smoothstep(S.p[2][3], S.p[2][3] * 2.2, Math.hypot(x - S.cx, z - S.cz))); let r = DEM[a]; r = (lowK > 0 && r < 0 ? r * lowK : r) + e / k; DEM[a] = lowK > 0 && r < 0 ? Math.max(-DEM[S.i * DEM_HDR + 1], r / lowK) : r; } }
}
function circuitRoads() { runAll(circuitRoadsJob()); }
function* circuitRoadsJob() {
  if (roadsDone) return; roadsDone = true;
  hubsInit();
  const segs = [], N = DEM_N, g = new Float32Array(N * N), from = new Int32Array(N * N), stamp = new Int32Array(N * N), cost = new Float32Array(N * N), hgt = new Float32Array(N * N), used = new Uint8Array(N * N); let run1 = 0;
  const one = S => {
    const L = SITE_STOPS[S.i]; if (!L.length) return;
    const wo = DEM_WAT + S.i * N * N, wet = DEM[S.i * DEM_HDR + 3] > 0, pr = S.p[2][3], w = WORLDS.findIndex(q => q.site === S), hubs = HUBS.filter(h => h.w === w);
    const core = Math.max(150, pr * 0.72), post = i => -DEM_HALF + i * DEM_CELL, cell = v => Math.max(RM, Math.min(N - 1 - RM, Math.round((v + DEM_HALF) / DEM_CELL)));
    used.fill(0);
    for (let j = RM; j < N - RM; j++) for (let i = RM; i < N - RM; i++) {
      const a = j * N + i, x = post(i), z = post(j), d = Math.hypot(x, z);
      hgt[a] = siteHeight(x + S.cx, z + S.cz);
      let c = 1; if ((wet && d > pr * 1.6 && DEM[wo + a] < 30) || circFixedWet(S, x, z, 12)) c = 9;
      if (d < core) c += 14;
      for (const b of CIRC_KEEP[S.i] || []) if (S.i !== 32 && Math.hypot(x - b[0], z - b[1]) < b[2]) c += 20;
      for (const h of hubs) if (Math.abs(x + S.cx - h.x) < 110 && Math.abs(z + S.cz - h.z) < (h.kind === HUB.AIR ? 470 : h.kind === HUB.RAIL ? 190 : 60)) c += 40;
      cost[a] = c;
    }
    for (const q of L) { const k = CK[q.kind], R = k.lake || k.pad + 40; for (let j = cell(q.oz - R); j <= cell(q.oz + R); j++) for (let i = cell(q.ox - R); i <= cell(q.ox + R); i++) { const [u, v] = stopUV(q, post(i), post(j)); if (Math.hypot(u, v) < R && !(Math.abs(u) < (CIRC_WING[q.name] || 50) && v > 0)) cost[j * N + i] += 30; } }
    for (const q of L) { const k = CK[q.kind]; if (!k.cliff) continue; const R = k.rad; for (let j = cell(q.oz - R); j <= cell(q.oz + R); j++) for (let i = cell(q.ox - R); i <= cell(q.ox + R); i++) { const [u, v] = stopUV(q, post(i), post(j)); if (v < -10 && Math.hypot(u, v) < R) cost[j * N + i] += 14; } }   // not over the cliff behind it
    // the ends of the roads: the landmark's front, each place's front, the hubs
    let cn = null; for (let a = 0; a < 16 && !cn; a++) { const b = -Math.PI / 2 + (a & 1 ? 1 : -1) * ((a + 1) >> 1) * 0.39, x = Math.cos(b) * (core + 60), z = Math.sin(b) * (core + 60); if (!siteWater(S.cx + x, S.cz + z)) cn = [x, z]; }
    const nodes = [cn || [0, -core - 60]];
    for (const q of L) nodes.push(q.gate = CK[q.kind].at ? [q.lx, q.lz] : stopXZ(q, 0, CK[q.kind].pad - 6));
    const nL = nodes.length; for (const h of hubs) nodes.push([h.x - S.cx + (h.kind === HUB.AIR ? 95 : h.kind === HUB.RAIL ? 32 : 24), h.z - S.cz]);
    const D = (a, b) => Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]), E = [], inT = new Set([0]);
    const G = nodes.map(() => nodes.map(() => 1e9)); G.forEach((r, i) => { r[i] = 0; });
    const link = (a, b) => { const d = D(a, b); E.push([a, b]); for (let i = 0; i < nodes.length; i++) for (let j = 0; j < nodes.length; j++) { const v = Math.min(G[i][a] + d + G[b][j], G[i][b] + d + G[a][j]); if (v < G[i][j]) G[i][j] = v; } };
    while (inT.size < nodes.length) { let bd = 1e9, ba = 0, bb = 0; for (const a of inT) for (let b = 0; b < nodes.length; b++) if (!inT.has(b)) { const d = D(a, b) * (a >= nL || b >= nL ? 1.35 : 1); if (d < bd) { bd = d; ba = a; bb = b; } } inT.add(bb); link(ba, bb); }
    for (let k = 0; k < 9; k++) { let bs = 1.7, ba = -1, bb = 0; for (let a = 0; a < nL; a++) for (let b = 0; b < a; b++) { const d = D(a, b); if (d > 2600) continue; const t = G[a][b] / d; if (t > bs) { bs = t; ba = a; bb = b; } } if (ba < 0) break; link(ba, bb); }
    const edges = new Set(), adj = new Map(), at = new Map();
    for (const [ea, eb] of E) {
      const A = nodes[ea], B = nodes[eb], s0 = cell(A[1]) * N + cell(A[0]), t0 = cell(B[1]) * N + cell(B[0]), ti = t0 % N, tj = t0 / N | 0; run1++;
      const heap = [], push = (f, v) => { let i = heap.length; heap.push([f, v]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= f) break; heap[i] = heap[p]; i = p; } heap[i] = [f, v]; };
      const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
      g[s0] = 0; stamp[s0] = run1; from[s0] = -1; push(0, s0);
      while (heap.length) {
        const [f, v] = pop(); if (v === t0) break; const i = v % N, j = v / N | 0, gv = g[v]; if (f > gv + Math.hypot(i - ti, j - tj) * 0.8 + 1e-3) continue;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < RM || nj < RM || ni >= N - RM || nj >= N - RM) continue;
          const b = nj * N + ni, len = di && dj ? 1.4142 : 1, sl = Math.abs(hgt[b] - hgt[v]) / (len * DEM_CELL), c = gv + len * (used[b] && used[v] ? 0.6 : (cost[b] + cost[v]) * 0.5 + sl * sl * 30);
          if (stamp[b] !== run1 || c < g[b] - 1e-4) { stamp[b] = run1; g[b] = c; from[b] = v; push(c + Math.hypot(ni - ti, nj - tj) * 0.8, b); }
        }
      }
      for (let v = t0; from[v] >= 0; v = from[v]) { const a = Math.min(v, from[v]), b = Math.max(v, from[v]); used[v] = used[from[v]] = 1; if (!edges.has(a * 1e5 + b)) { edges.add(a * 1e5 + b); for (const [p, q] of [[a, b], [b, a]]) { if (!adj.has(p)) adj.set(p, []); adj.get(p).push(q); } } }
      at.set(s0, A); at.set(t0, B);
    }
    circGrade(S, adj, hgt, hubs);
    // one line from each junction or end to the next, with its corners rounded
    const gone = new Set(), pos = v => at.get(v) || [post(v % N), post(v / N | 0)];
    for (const [v0, l0] of adj) if (l0.length !== 2 || at.has(v0)) for (const n0 of l0) {
      const ids = [v0]; let a = v0, b = n0;
      if (gone.has(v0 * 1e5 + n0)) continue;
      for (;;) { gone.add(a * 1e5 + b); gone.add(b * 1e5 + a); ids.push(b); const l = adj.get(b); if (l.length !== 2 || at.has(b)) break; const c = l[0] === a ? l[1] : l[0]; a = b; b = c; }
      let path = ids.map(pos); const B = path[path.length - 1];
      for (let k = 0; k < 2; k++) { const p = [path[0]]; for (let i = 0; i < path.length - 1; i++) { const c = path[i], d = path[i + 1]; p.push([c[0] * 0.75 + d[0] * 0.25, c[1] * 0.75 + d[1] * 0.25], [c[0] * 0.25 + d[0] * 0.75, c[1] * 0.25 + d[1] * 0.75]); } p.push(B); path = p; }
      const line = [path[0]]; for (const p of path) if (Math.hypot(p[0] - line[line.length - 1][0], p[1] - line[line.length - 1][1]) > 34 && Math.hypot(p[0] - B[0], p[1] - B[1]) > 18) line.push(p); line.push(B);
      ROADS[S.i].push(line.map(p => [S.cx + p[0], S.cz + p[1]]));
    }
    // which pieces pass through each cell, with the verge
    const cells = new Map(), seen = new Set();
    for (const line of ROADS[S.i]) for (let i = 0; i < line.length - 1; i++) {
      const ax = line[i][0] - S.cx, az = line[i][1] - S.cz, bx = line[i + 1][0] - S.cx, bz = line[i + 1][1] - S.cz, key = [ax, az, bx, bz].map(v => v.toFixed(0)).join(); if (seen.has(key)) continue; seen.add(key);
      const M = 12; for (let cj = Math.floor((Math.min(az, bz) - M + DEM_HALF) / DEM_CELL); cj <= Math.floor((Math.max(az, bz) + M + DEM_HALF) / DEM_CELL); cj++) for (let ci = Math.floor((Math.min(ax, bx) - M + DEM_HALF) / DEM_CELL); ci <= Math.floor((Math.max(ax, bx) + M + DEM_HALF) / DEM_CELL); ci++) { if (ci < 0 || cj < 0 || ci >= N || cj >= N) continue; const c = cj * N + ci; if (!cells.has(c)) cells.set(c, []); cells.get(c).push([ax, az, bx, bz]); }
    }
    for (const [c, l] of cells) { const n = Math.min(l.length, 15); CIRC_CELL[S.i * CIRC_N + c] = (segs.length / 4) * 16 + n; for (let i = 0; i < n; i++) segs.push(...l[i]); }
  };
  for (const S of SITES) { one(S); yield; }
  CIRC_SEG = Float32Array.from(segs.length ? segs : [0, 0, 0, 0]);
}
// metres from the middle of the nearest road (99 if none is close)
function roadDist(x, z) {
  if (x > -80000) return 99;
  const S = SITES[siteIdx(x, z)], lx = x - S.cx, lz = z - S.cz, i = Math.floor((lx + DEM_HALF) / DEM_CELL), j = Math.floor((lz + DEM_HALF) / DEM_CELL); if (i < 0 || j < 0 || i >= DEM_N || j >= DEM_N) return 99;
  const v = CIRC_CELL[S.i * CIRC_N + j * DEM_N + i]; if (!v) return 99; let best = 99;
  for (let n = v % 16, k = (v - n) / 4, e = k + n * 4; k < e; k += 4) { const ax = CIRC_SEG[k], az = CIRC_SEG[k + 1], bx = CIRC_SEG[k + 2] - ax, bz = CIRC_SEG[k + 3] - az, t = Math.max(0, Math.min(1, ((lx - ax) * bx + (lz - az) * bz) / (bx * bx + bz * bz + 1e-6))), d = Math.hypot(lx - ax - bx * t, lz - az - bz * t); if (d < best) best = d; }
  return best;
}
// what the shaders read: the ground colours, the colour code and the road pieces of every cell, the pieces
function circTab() { const c = CIRC_COL.flat(), t = new Float32Array(c.length + CIRC_TINT.length + CIRC_CELL.length + CIRC_SEG.length); t.set(c); t.set(CIRC_TINT, c.length); t.set(CIRC_CELL, c.length + CIRC_TINT.length); t.set(CIRC_SEG, c.length + CIRC_TINT.length + CIRC_CELL.length); return t; }
