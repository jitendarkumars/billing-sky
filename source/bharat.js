// ---- Bharat extras: festivals that rotate by in-game day, a wildlife photo safari (P), a thali stall in every
// world (E to taste), outfits and new wings. Anything to keep (album, thali, festivals) is queued in bh.out for the
// UI to save in the logbook, which also checks achievements and the daily challenge. ----

// one dish per world, in WORLDS order: Himachal, Uttarakhand, Kashi, then the 20 sites
const THALI = ['Siddu', 'Aloo ke gutke', 'Banarasi kachori & paan', 'Dhokla', 'Pesarattu', 'Poha jalebi', 'Dal bafla', 'Misal pav',
  'Sabudana khichdi', 'Litti chokha', 'Thepla', 'Idli sambar', 'Naan qalia', 'Agra petha', 'Chole bhature', 'Dal baati churma',
  'Langar dal & roti', 'Vada pav', 'Hyderabadi biryani', 'Bisi bele bath', 'Chhena poda', 'Jigarthanda', 'Ker sangri', 'Masor tenga', 'Jadoh', 'Andaman fish curry', 'Thukpa', 'Ghar ka khana', 'Nellore chepala pulusu', 'Kerala sadya', 'Tuticorin macaroons',
  'Kutchi dabeli', 'Karimeen pollichathu', 'Shorshe ilish', 'Goan fish curry', 'Puttu & kadala curry', 'Momos & Darjeeling tea', 'Tsampa & butter tea',
  'Himachali dham', 'Tingmo & thenthuk', 'Parvati trout', 'Chamba madra', 'Bhatt ki churkani & bal mithai', 'Kafuli & mandua roti', 'Chainsoo & jhangora kheer',
  'Aloo puri & kachori', 'Kahwa & bakarkhani', 'Rogan josh', 'Yakhni & rice', 'Rajma chawal & kalari', 'Skyu', 'Khambir & apricot jam', 'Kachori & jalebi',
  'Appam & stew', 'Nilgiri tea & varkey', 'Mysore pak & masala dosa', 'Meen kuzhambu', 'Prawn fry & filter coffee', 'Gatte ki sabzi', 'Kanda bhaji & chai', 'Ker sangri', 'Thalipeeth', 'Bafauri', 'Mawa bati', 'Dalma & khaja', 'Tilkut', 'Gundruk & sel roti', 'Thukpa & zan',
  'Haleem & Irani chai', 'Bajra roti & kadhi', 'Ragi mudde & saaru', 'Sundal & murukku', 'Lonavala chikki & bhutta', 'Pandi curry & kadambuttu', 'Kodai chocolate & plums', 'Strawberries & cream', 'Prawn balchão & poi', 'Neer dosa & kori gassi',
  'Dal baati churma', 'Laal maas & bajra roti', 'Mirchi bada & kadhi', 'Bhutte ka kees', 'Undhiyu & bajra rotla', 'Kutchi dabeli', 'Croissants & filter coffee', 'Chilika crab & pakhala', 'Goli baje & coconut chutney', 'Masor tenga & pitha', 'Eromba & chak-hao kheer', 'Sticky rice in leaves & bamboo shoot', 'Bhatt ki churkani & bal mithai',
  'Pyaaz kachori & mirchi vada', 'Chole bhature & kulfi', 'Tomato bhajiya & Surti locho', 'Thatte idli & filter coffee', 'Vada pav & Lonavala chikki', 'Bombil fry & sol kadhi', 'Sarva pindi & allam chutney', 'Kongu arisi paruppu sadam', 'Thor & malpua prasad', 'Kathi roll & rosogolla', 'Misal pav & cutting chai', 'Khar & Assam tea', 'Chole kulche & lassi', 'Jolada rotti & ennegai', 'Ragi sangati & gongura pachadi'];

// wildlife: name, world, place it lives near ('' = the world's landing ground), shape, colour
//   shape 0 big cat · 1 elephant · 2 deer · 3 camel · 4 flamingo · 5 peacock
const WILD = [
  ['Asiatic lion', 3, '', 0, [0.78, 0.6, 0.36]],
  ['Bengal tiger', 3 + 30, '', 0, [0.92, 0.5, 0.12]],   // in the Sundarbans
  ['Greater flamingo', 10, '', 4, [0.98, 0.55, 0.62]],
  ['Indian elephant', 19, '', 1, [0.42, 0.4, 0.4]],
  ['Indian peafowl', 15, '', 5, [0.08, 0.3, 0.75]],
  ['Dromedary camel', 22, '', 3, [0.76, 0.6, 0.4]],
  ['Spotted deer', 2, '', 2, [0.72, 0.45, 0.22]],
  ['Snow leopard', 0, 'Key Monastery', 0, [0.82, 0.8, 0.74]],
  ['One-horned rhino', 23, '', 6, [0.42, 0.4, 0.39]],
  ['Indian wild ass', 3 + 28, '', 2, [0.68, 0.58, 0.47]],   // the Rann of Kutch
];
const WN = 3;   // a small herd of each
const FESTS = [
  ['Diwali', '🪔', 'lamps on every roof and fireworks after dark'],
  ['Holi', '🎨', 'fly through the clouds of colour over the town'],
  ['Makar Sankranti', '🪁', 'kites fill the sky: catch them on the wing'],
  ['Durga Puja', '🌺', 'a lit pandal: E on foot for darshan of Ma Durga'],
];
const FEST_N = 10;
// the real calendar: festivals show on the days they really happen, where they are really celebrated.
// [id, name, icon, effect (an index into FESTS: 0 lamps and fireworks, 1 colour clouds, 2 kites, 3 a pandal; -1 none
//  in the game yet, listed to learn), where, does world w celebrate it, dates: [from, to] as 'MM-DD' every year, or per year]
// Lunar dates move every year: the 2026 and 2027 ones are from the published holiday calendars (Drik Panchang and the
// central government list); after 2027 only the fixed-date festivals show until the table gets new years.
const FW = w => WORLDS[w] || { lat: 0, lon: 0 };
const FEST_CAL = [
  ['sankranti', 'Makar Sankranti · Uttarayan', '🪁', 2, 'Gujarat and Rajasthan fill the sky with kites', w => FW(w).lon < 76 && FW(w).lat > 20 && FW(w).lat < 29, ['01-14', '01-15']],
  ['pongal', 'Pongal', '🍚', -1, 'Tamil Nadu: the harvest festival, rice boiled over in new pots', null, ['01-14', '01-17']],
  ['holi', 'Holi', '🎨', 1, 'North India: colours, water and gujiya', w => FW(w).lat > 22 && FW(w).lat < 33.5 && FW(w).lon < 89, { 2026: ['03-03', '03-04'], 2027: ['03-22', '03-23'] }],
  ['baisakhi', 'Baisakhi', '🌾', -1, 'Punjab: the harvest, and the founding of the Khalsa in 1699', null, ['04-13', '04-14']],
  ['bihu', 'Rongali Bihu', '🥁', -1, 'Assam: the new year, with Bihu dance and the pepa horn', null, ['04-14', '04-16']],
  ['azadi', 'Independence Day', '🇮🇳', 2, 'Delhi flies kites over the old city on 15 August', w => Math.abs(FW(w).lat - 28.6) < 0.4 && Math.abs(FW(w).lon - 77.1) < 0.4, ['08-15', '08-15']],
  ['onam', 'Onam', '🌼', -1, 'Kerala: flower carpets (pookalam), the sadya feast and snake-boat races', null, { 2026: ['08-25', '08-26'], 2027: ['09-11', '09-12'] }],
  ['ganesh', 'Ganesh Chaturthi', '🐘', 3, 'Maharashtra, Goa and the Deccan: Ganpati in every pandal for ten days', w => FW(w).lat > 15 && FW(w).lat < 21.5 && FW(w).lon > 72.5 && FW(w).lon < 80, { 2026: ['09-14', '09-24'], 2027: ['09-04', '09-14'] }],
  ['durga', 'Durga Puja', '🌺', 3, 'Bengal, Odisha, Assam and the east: lit pandals of Ma Durga', w => FW(w).lon >= 84.5 && FW(w).lat < 27.5, { 2026: ['10-16', '10-21'], 2027: ['10-04', '10-09'] }],
  ['diwali', 'Diwali', '🪔', 0, 'All India: lamps on every roof and fireworks after dark', w => !WORLDS[w] || !WORLDS[w].home, { 2026: ['11-07', '11-09'], 2027: ['10-28', '10-30'] }],
  ['hornbill', 'Hornbill Festival', '🪶', -1, 'Nagaland: all the Naga tribes at Kisama near Kohima', null, ['12-01', '12-10']],
  ['christmas', 'Christmas', '🎄', 0, 'Goa: midnight mass and fireworks over the beaches', w => FW(w).lat > 15 && FW(w).lat < 15.8 && FW(w).lon > 73.6 && FW(w).lon < 74.4, ['12-24', '12-25']],
];
const festMD = d => String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function festRange(F, y) { const D = F[6]; return Array.isArray(D) ? D : D[y] || null; }
function festOnDay(F, d) { const R = festRange(F, d.getFullYear()), md = festMD(d); return !!R && md >= R[0] && md <= R[1]; }
const festToday = d => FEST_CAL.filter(F => festOnDay(F, d));
// the festival with an effect in world w today, or null
const festAt = (w, d) => FEST_CAL.find(F => F[3] >= 0 && F[5] && F[5](w) && festOnDay(F, d)) || null;
// the next festivals from day d: [F, start date] in order
function festNext(d, n) {
  const out = [];
  for (const F of FEST_CAL) for (const y of [d.getFullYear(), d.getFullYear() + 1]) {
    const R = festRange(F, y); if (!R) continue;
    const a = new Date(y, +R[0].slice(0, 2) - 1, +R[0].slice(3)), b = new Date(y, +R[1].slice(0, 2) - 1, +R[1].slice(3), 23, 59);
    if (b >= d) { out.push([F, a, b]); break; }
  }
  return out.sort((p, q) => p[1] - q[1]).slice(0, n || out.length);
}
const bh = {
  out: [], hint: '', photo: false, flash: 0,
  wx: new Float64Array(WILD.length * WN), wz: new Float64Array(WILD.length * WN), wh: new Float64Array(WILD.length * WN),
  ax: new Float64Array(WILD.length), az: new Float64Array(WILD.length), shot: new Uint8Array(WILD.length),
  sx: new Float64Array(THALI.length), sz: new Float64Array(THALI.length), tasted: new Uint8Array(THALI.length),
  fx: new Float64Array(FEST_N), fy: new Float64Array(FEST_N), fz: new Float64Array(FEST_N), ft: new Float32Array(FEST_N), fc: new Uint8Array(FEST_N),
  fest: -1, festDay: -1, festDone: false, place: -1, ready: false, cur: null, festT: 0, date: null,
  outfit: 0,
};

// nudge a spot onto dry land (out of rivers, the sea and the Ganga)
function bhDry(x, z, out) {
  for (let r = 0; r < 140; r++) for (let a = 0; a < 8; a++) {
    const px = x - Math.cos(a * 0.785) * r * 25, pz = z + Math.sin(a * 0.785) * r * 25;
    if (!inGanga(px, pz) && !inGanga(px + 40, pz) && !inGanga(px - 40, pz)) { out[0] = px; out[1] = pz; return out; }
  }
  out[0] = x; out[1] = z; return out;
}
const DRY = [0, 0];
function bharatInit() {
  if (bh.ready) return; bh.ready = true;
  for (let w = 0; w < WORLDS.length && w < THALI.length; w++) {   // the stall stands beside the landing ground
    const [x, z] = worldSpawn(WORLDS[w]);
    bhDry(x - 22, z + 30, DRY); bh.sx[w] = DRY[0]; bh.sz[w] = DRY[1];
  }
  for (let a = 0; a < WILD.length; a++) {
    const A = WILD[a]; let x, z;
    if (A[2]) { const p = PLACES.find(q => q.name === A[2]); x = p.x + 160; z = p.z + 60; }
    else { [x, z] = worldSpawn(WORLDS[A[1]]); x -= 90; z += 420; }
    bhDry(x, z, DRY); x = DRY[0]; z = DRY[1];
    bh.ax[a] = x; bh.az[a] = z;
    for (let n = 0; n < WN; n++) { const i = a * WN + n; bh.wx[i] = x + (n - 1) * 9; bh.wz[i] = z + n * 6; bh.wh[i] = n * 2.1; }
  }
}
function bharatReset() { bharatInit(); bh.tasted.fill(0); bh.shot.fill(0); bh.festDone = false; bh.ft.fill(0); bh.hint = ''; bh.out.length = 0; }

// the festival is lively around the nearest town or temple within 1.5 km
function festPlace(g) {
  let best = -1, bd = 3200;
  for (let p = 0; p < PLACES.length; p++) { const P = PLACES[p], d = Math.abs(P.x - g.px) + Math.abs(P.z - g.pz); if (d < bd) { bd = d; best = p; } }
  return best;
}
const FEST_COL = [[1, 0.2, 0.5], [1, 0.85, 0.1], [0.2, 0.8, 0.3], [0.3, 0.45, 1], [1, 0.45, 0.05], [0.7, 0.2, 0.9]];

function bharatStep(g, r, dt) {
  bharatInit();
  bh.hint = ''; bh.flash = Math.max(0, bh.flash - dt * 3);
  const w = worldOf(g.px, g.pz), onFoot = g.state === 'walking';
  bh.festT -= dt;
  if (bh.festT <= 0 || bh.festDay !== w) {   // the real date's festival, if this world celebrates one today (checked every 5 s)
    bh.festT = 5; bh.festDay = w;
    const cur = festAt(w, typeof bh.date === 'function' ? bh.date() : new Date());
    if (cur !== bh.cur) { bh.cur = cur; bh.fest = cur ? cur[3] : -1; bh.festDone = false; bh.ft.fill(0); }
  }
  // thali stall
  if (w < THALI.length) {
    const d = Math.hypot(bh.sx[w] - g.px, bh.sz[w] - g.pz);
    if (onFoot && d < 9) {
      if (!bh.tasted[w]) bh.hint = '🍛 ' + THALI[w] + ' · E to taste';
      if (r.interact && !bh.tasted[w]) {
        r.interact = false; bh.tasted[w] = 1; award(r, 400, 'Tasted ' + THALI[w] + ' · वाह!'); r.coins += 5; r.ev |= EV.GATE;
        bh.out.push('thali:' + w); spray(r, 8, g.px, g.py + 1, g.pz, 2, 2, 1, 0.7, 0.3, 0.12, 1);
      }
    } else if (onFoot && d < 120 && !bh.tasted[w]) bh.hint = '🍛 A dhaba serves ' + THALI[w] + ' · ' + Math.round(d) + ' m';
  }
  // wildlife: herds graze and wander around their home
  const tt = r.t;
  for (let a = 0; a < WILD.length; a++) {
    if (Math.abs(bh.ax[a] - g.px) > 2500 || Math.abs(bh.az[a] - g.pz) > 2500) continue;
    for (let n = 0; n < WN; n++) {
      const i = a * WN + n, ph = tt * 0.05 + i * 1.7;
      bh.wh[i] = -ph;   // facing the way they walk round
      bh.wx[i] = bh.ax[a] + Math.cos(ph) * (14 + n * 7); bh.wz[i] = bh.az[a] + Math.sin(ph) * (14 + n * 7);
    }
  }
  if (bh.photo) {     // P: a photo of whatever animal is in frame ahead
    bh.photo = false; flashFx(r, 0.5, 1, 1, 1); r.ev |= EV.GATE;
    const got = wildAhead(g);
    if (got >= 0) {
      if (typeof animalCall === 'function') { const q = got * WN, at = spaceVoice(bh.wx[q], drawnHeight(bh.wx[q], bh.wz[q]) + 1.5, bh.wz[q], 3, { ref: 60, max: 900, rev: 0.5 }); if (at) animalCall(WILD[got][3], at); }
      if (!bh.shot[got]) { bh.shot[got] = 1; award(r, 600, '📷 ' + WILD[got][0] + ' added to your safari album'); r.coins += 6; bh.out.push('album:' + got); }
      else award(r, 0, '📷 Another fine shot of the ' + WILD[got][0]);
    } else if (!(typeof spotPhoto === 'function' && spotPhoto(g, r))) award(r, 0, '📷 Click!');   // or one of a famous place's three spot-it photos (chal.js)
    if (typeof raazPhoto === 'function') raazPhoto(g, r);   // the picture a mission asks for (raaz.js)
    if (typeof jjPhoto === 'function') jjPhoto(g, r);   // a page in the Jungle Journal (play.js), wild or village animal
    bh.out.push('photo:1');
  }
  for (let a = 0; a < WILD.length; a++) if (!bh.shot[a] && Math.hypot(bh.ax[a] - g.px, bh.az[a] - g.pz) < 260) { bh.hint = '📷 ' + WILD[a][0] + ' nearby · face it and press P'; break; }
  // festivals
  const F = bh.fest, p = F >= 0 ? festPlace(g) : -1; bh.place = p;
  if (p < 0) return;
  const P = PLACES[p], night = env.night > 0.3, pw = worldOf(P.x, P.z);
  const fname = pw >= 3 ? WORLDS[pw].name.replace(/^Home · /, '') : P.name;   // at a site or your home: the town, not a ground or a stall in it
  // no line on screen for the festival: the fireworks, colour clouds and kites speak for themselves (fname is kept for the award)
  for (let i = 0; i < FEST_N; i++) {
    if (bh.ft[i] <= 0) {     // spawn a burst / kite / colour cloud around the place
      const a = Math.random() * 6.283, d = 30 + Math.random() * 220, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d;
      bh.fx[i] = x; bh.fz[i] = z; bh.fc[i] = (Math.random() * FEST_COL.length) | 0;
      bh.fy[i] = (F === 1 || F === 2 ? solidPeak(x, z) : drawnHeight(x, z)) + (F === 0 ? 70 + Math.random() * 60 : F === 1 ? 3 + Math.random() * 25 : F === 2 ? 40 + Math.random() * 90 : 0);
      bh.ft[i] = F === 0 ? (night ? 0.01 + Math.random() * 3 : 0) : F === 3 ? 0 : 0.01;
      continue;
    }
    bh.ft[i] += dt;
    if (F === 0 && bh.ft[i] > 3.2) bh.ft[i] = 0;
    if (F === 1 && bh.ft[i] > 9) bh.ft[i] = 0;
    if ((F === 1 || F === 2) && !bh.festDone) {
      const dx = bh.fx[i] - g.px, dy = bh.fy[i] - g.py, dz = bh.fz[i] - g.pz, rr = F === 1 ? 64 : 81;
      if (dx * dx + dy * dy + dz * dz < rr) {
        bh.ft[i] = 0; const c = FEST_COL[bh.fc[i]];
        spray(r, 12, g.px, g.py, g.pz, 5, 3, c[0], c[1], c[2], F === 1 ? 0.9 : 0.35, F === 1 ? 4 : 1);
        award(r, F === 1 ? 300 : 200, F === 1 ? 'Holi hai! · बुरा न मानो होली है' : 'Patang caught · ' + bh.cur[1]); r.ev |= EV.RING; r.coins += 2;
        festComplete(r, F, P);
      }
    }
  }
  if (F === 0 && !bh.festDone && night && Math.hypot(P.x - g.px, P.z - g.pz) < 260) festComplete(r, F, P);
  if (F === 3 && onFoot && !bh.festDone) {
    const d = Math.hypot(P.x + 40 - g.px, P.z - 40 - g.pz);
    const ga = bh.cur[0] === 'ganesh';
    if (d < 25) { bh.hint = ga ? '🐘 The Ganpati pandal · E for darshan' : '🌺 The Durga Puja pandal · E for darshan'; if (r.interact) { r.interact = false; award(r, 600, ga ? 'Ganpati Bappa Morya · pandal darshan' : 'Jai Maa Durga · pandal darshan'); r.ev |= EV.SHRINE; festComplete(r, F, P); } }
  }
}
function festComplete(r, F, P) {
  if (bh.festDone) return;
  const C = bh.cur || [String(F), FESTS[F][0], FESTS[F][1]];
  bh.festDone = true; r.ev |= EV.GATE; award(r, 1000, C[2] + ' ' + C[1] + ' celebrated in ' + (worldOf(P.x, P.z) >= 3 ? WORLDS[worldOf(P.x, P.z)].name.replace(/^Home · /, '') : P.name)); r.coins += 15; flashFx(r, 0.4, 1, 0.8, 0.4);
  bh.out.push('fest:' + C[0]);
}

// a wild animal (bodies.js). shape 0 big cat · 1 elephant · 2 deer or wild ass · 3 camel · 6 rhino; v: its walking speed, 0 standing
function quad(k, x, z, h, sh, c, time, i, v) {
  const kind = sh === 1 ? 'eleph' : sh === 3 ? 'camel' : sh === 6 ? 'rhino' : sh === 2 ? (c[1] < 0.5 ? 'chital' : 'ass') : c[1] < 0.55 ? 'tiger' : c[0] < 0.8 ? 'lion' : 'leo', B = BEASTS[kind], leg = B.hip[0][1], rate = (v || 0) * 1.57 / (0.4 * leg);
  beast(kind, x, standY(x, z), z, h, time * rate + i, v ? 0.4 : 0, v ? 0 : B.graze * (0.5 + 0.5 * Math.sin(time * 0.3 + i * 2)), c, 1, time, tiltAt(x, z, h, B.hip[0][2]));
  return k;
}
function bird(k, x, z, h, sh, c, time, i) {
  const y = standY(x, z), bob = Math.abs(Math.sin(time * 3 + i)) * 0.02;
  if (sh === 4) { mdlDyn('flamingo', x, y + bob, z, h, 0, Math.sin(time * 3 + i) * 0.03, c); return k; }
  mdlDyn('peacock', x, y, z, h, 0, 0, c);   // a peacock: the train trails behind, or stands up in a fan when he displays
  if (Math.sin(time * 0.4 + i) > 0.2) mdlDyn('fan', x - Math.sin(h) * 0.1, y + 0.5, z - Math.cos(h) * 0.1, h + Math.sin(time * 9) * 0.02, 0, 0);
  else mdlDyn('train', x - Math.sin(h) * 0.14, y + 0.48, z - Math.cos(h) * 0.14, h, 0, 0);
  return k;
}

// a food stall: a cloth awning on poles, a counter and a cooking fire
function stall(k, x, z, time) {
  const y = standY(x, z);
  for (let s = 0; s < 4; s++) { const px = x + (s & 1 ? 1.6 : -1.6), pz = z + (s & 2 ? 1.2 : -1.2); beam(k++, px, y, pz, px, y + 2.5, pz, 0.08, 0.08, 0.45, 0.3, 0.18); }
  beam(k++, x - 1.8, y + 2.6, z, x + 1.8, y + 2.6, z, 2.8, 0.12, 0.95, 0.45, 0.08);
  beam(k++, x - 1.8, y + 2.45, z - 1.3, x + 1.8, y + 2.45, z - 1.3, 0.12, 0.35, 0.1, 0.5, 0.2);
  beam(k++, x - 1.5, y + 0.9, z - 1.1, x + 1.5, y + 0.9, z - 1.1, 0.6, 0.9, 0.55, 0.38, 0.22);
  beam(k++, x - 0.7, y + 1.4, z - 1.1, x - 0.1, y + 1.4, z - 1.1, 0.45, 0.1, 0.25, 0.25, 0.27);   // the kadhai
  sprite(k++, x - 0.4, y + 1.25, z - 1.1, 0.18 + 0.04 * Math.sin(time * 9), 1, 0.5, 0.1, 2);
  for (let s = 0; s < 3; s++) { const t = (time * 0.6 + s / 3) % 1; puff(x - 0.4 + Math.sin(t * 7) * 0.2, y + 1.6 + t * 2.5, z - 1.1, 0.22 + t * 0.5, 0.85, 0.85, 0.85, 0.5 * (1 - t), s); }
  person({ head: 'headcap', top: [0.95, 0.75, 0.2], low: [0.3, 0.3, 0.34], cap: [0.95, 0.95, 0.92] }, x - 0.3, y, z - 0.35, Math.PI, 0, 0, 1, 0, time, [0.8, 0.9 + Math.sin(time * 3) * 0.2]);   // the cook, stirring
  return k;
}

function writeBharat(g, k, time) {
  bharatInit();
  const w = worldOf(g.px, g.pz);
  if (w < THALI.length && Math.hypot(bh.sx[w] - g.px, bh.sz[w] - g.pz) < 600) k = stall(k, bh.sx[w], bh.sz[w], time);
  for (let a = 0; a < WILD.length; a++) {
    if (Math.abs(bh.ax[a] - g.px) > 700 || Math.abs(bh.az[a] - g.pz) > 700) continue;
    const A = WILD[a];
    for (let n = 0; n < WN; n++) { const i = a * WN + n; k = A[3] >= 4 ? bird(k, bh.wx[i], bh.wz[i], bh.wh[i], A[3], A[4], time, i) : quad(k, bh.wx[i], bh.wz[i], bh.wh[i], A[3], A[4], time, i, 0.05 * (14 + n * 7)); }
  }
  const p = bh.place; if (p < 0) return k;
  const P = PLACES[p], F = bh.fest, night = env.night;
  if (F === 0 && night > 0.15) {           // Diwali: diyas ring the town, fireworks burst overhead
    for (let j = 0; j < 24; j++) { const a = j * 0.26, rr = 25 + (j % 3) * 22, x = P.x + Math.cos(a) * rr, z = P.z + Math.sin(a) * rr; sprite(k++, x, drawnHeight(x, z) + 0.6, z, 0.25, 1, 0.6, 0.15, 3 * night); }
    for (let i = 0; i < FEST_N; i++) {
      const t = bh.ft[i]; if (t <= 0) continue;
      const c = FEST_COL[bh.fc[i]];
      if (t < 1) sprite(k++, bh.fx[i], bh.fy[i] - (1 - t) * 60, bh.fz[i], 0.3, 1, 0.8, 0.5, 3);
      else { const rr = (t - 1) * 14, fade = Math.max(0, 1 - (t - 1) / 2.2);
        for (let s = 0; s < 10; s++) { const a = s * 0.628 + i, x = bh.fx[i] + Math.cos(a) * rr, y = bh.fy[i] + Math.sin(a) * rr * 0.8 - (t - 1) * (t - 1) * 3, z = bh.fz[i] + Math.sin(a * 1.7) * rr * 0.5; sprite(k++, x, y, z, 0.5 * fade + 0.1, c[0], c[1], c[2], 4 * fade); } }
    }
  } else if (F === 1) {                    // Holi: drifting clouds of gulal
    for (let i = 0; i < FEST_N; i++) {     // thrown up in a burst, then spreading, sinking and thinning out on the wind
      const t = bh.ft[i]; if (t <= 0) continue;
      const c = FEST_COL[bh.fc[i]], o = FEST_COL[(bh.fc[i] + 1 + i % 3) % FEST_COL.length], R = 1.2 + 4.2 * (1 - Math.exp(-t * 0.8)), al = Math.min(1, t * 2.5) * Math.max(0, 1 - t / 9) * 0.62;
      for (let j = 0; j < 9; j++) {
        const a = j * 2.4 + i, d = R * 0.75 * Math.sqrt((j + 0.3) / 9), m = j % 4 === 3 ? 0.75 : 0.12 * (j % 3), w = t * (0.35 + 0.1 * (j % 3));
        puff(bh.fx[i] + Math.cos(a) * d + WIND.x * w * 0.3, bh.fy[i] + Math.sin(j * 1.9 + i) * R * 0.35 + Math.min(t, 1.2) * 1.2 - Math.max(0, t - 2) * 0.25, bh.fz[i] + Math.sin(a) * d + WIND.z * w * 0.3, R * (0.55 + 0.12 * (j % 4)), c[0] + (o[0] - c[0]) * m, c[1] + (o[1] - c[1]) * m, c[2] + (o[2] - c[2]) * m, al, i * 9 + j);
      }
    }
  } else if (F === 2) {                    // Sankranti: kites
    for (let i = 0; i < FEST_N; i++) { if (bh.ft[i] <= 0) continue; const c = FEST_COL[bh.fc[i]], x = bh.fx[i] + Math.sin(time * 1.2 + i) * 1.5, y = bh.fy[i] + Math.sin(time * 2 + i) * 1.2, z = bh.fz[i];
      beam(k++, x, y - 1.2, z, x, y + 1.2, z, 1.6, 0.08, c[0], c[1], c[2]); beam(k++, x - 1.1, y + 0.2, z, x + 1.1, y + 0.2, z, 0.5, 0.08, c[0], c[1], c[2]);
      beam(k++, x, y - 1.2, z, x, drawnHeight(x, z), z, 0.02, 0.02, 0.9, 0.9, 0.9); }
  } else if (F === 3) {                    // Durga Puja: a tall pandal of cloth and lights
    const x = P.x + 40, z = P.z - 40, y = drawnHeight(x, z);
    for (let s = -1; s <= 1; s += 2) beam(k++, x + s * 5, y, z, x + s * 5, y + 9, z, 1.2, 1.2, 0.85, 0.15, 0.2);
    beam(k++, x - 6, y + 9.5, z, x + 6, y + 9.5, z, 3, 1.5, 0.95, 0.75, 0.2);
    beam(k++, x, y + 10.2, z, x, y + 14, z, 3, 3, 0.9, 0.2, 0.25);
    beam(k++, x - 4, y + 7.5, z + 1, x + 4, y + 7.5, z + 1, 0.4, 0.8, 0.95, 0.95, 0.9);
    beam(k++, x, y + 0.5, z - 1, x, y + 3.6, z - 1, 0.9, 0.7, 0.95, 0.5, 0.15);     // Ma Durga
    sprite(k++, x, y + 4, z - 1, 0.45, 0.95, 0.75, 0.4, 0.3);
    for (let s = -3; s <= 3; s++) beam(k++, x, y + 3, z - 1, x + s * 0.45, y + 3 + Math.abs(s) * -0.25 + 0.8, z - 0.9, 0.08, 0.08, 0.95, 0.6, 0.4);   // ten arms
    for (let j = 0; j < 16; j++) sprite(k++, x - 6 + j * 0.8, y + 9.5 + Math.sin(j) * 0.2, z + 0.8, 0.12, 1, 0.8, 0.4, 2 + 2 * night);
  }
  return k;
}

// outfits: suit, pants, helmet (worn as a pagdi/cap) colours; `need` names the unlock
const OUTFITS = [
  { name: 'Pilot', suit: [0.07, 0.15, 0.32], pants: [0.22, 0.2, 0.16], head: [0.92, 0.92, 0.9], need: '' },
  { name: 'Kurta pyjama', suit: [0.95, 0.93, 0.86], pants: [0.92, 0.9, 0.84], head: [0.95, 0.95, 0.92], need: 'kashi', why: 'Reach Kashi' },
  { name: 'Saffron yatri', suit: [0.98, 0.5, 0.08], pants: [0.95, 0.45, 0.06], head: [0.98, 0.55, 0.1], need: 'j3', why: '3 Jyotirlinga stamps' },
  { name: 'Rajasthani', suit: [0.95, 0.92, 0.85], pants: [0.95, 0.92, 0.85], head: [0.95, 0.2, 0.3], need: 'raj', why: 'Visit Hawa Mahal or Jaisalmer' },
  { name: 'Kerala mundu', suit: [0.96, 0.94, 0.86], pants: [0.95, 0.85, 0.5], head: [0.25, 0.18, 0.12], need: 'thali5', why: 'Taste 5 thali dishes' },
  { name: 'Sherwani', suit: [0.55, 0.12, 0.16], pants: [0.95, 0.9, 0.8], head: [0.85, 0.65, 0.2], need: 'm5', why: '5 monument stamps' },
];
const OUTFIT_DEF = OUTFITS[0];
function applyOutfit(i) {
  const o = OUTFITS[i] || OUTFIT_DEF; bh.outfit = i;
  for (let c = 0; c < 3; c++) { CHAR_MATS[2].col[c] = o.suit[c]; CHAR_MATS[8].col[c] = o.pants[c]; CHAR_MATS[3].col[c] = o.head[c]; }
}

// the wild animal in frame ahead of you (within 220 m, roughly where you face), or -1: the safari album and the feed
function wildAhead(g) {
  const fx = Math.sin(g.heading), fz = Math.cos(g.heading);
  for (let a = 0; a < WILD.length; a++) for (let n = 0; n < WN; n++) {
    const i = a * WN + n, dx = bh.wx[i] - g.px, dz = bh.wz[i] - g.pz, d = Math.hypot(dx, dz);
    if (d < 220 && d > 1 && (dx * fx + dz * fz) / d > 0.8) return a;
  }
  return -1;
}
