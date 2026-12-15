// ---- Play & learn: four small games for every day, all DOM-free (the phone's 🎯 Play app in ui.js draws them) ----
//  · Khazana Khoj, a treasure hunt: a clue card made from a place's real note (its name blanked out), a hot/cold meter
//    and, once you are close, a golden sparkle over the spot. Three clues make a hunt; the last opens a chest.
//  · Daily 3: three small tasks a day, a coin for each and a chest for all three; a streak of days in a row.
//  · Jungle Journal: a page for each animal you photograph, with up to three stars for the shot (closer and better
//    framed is more), where it really lives in India and how it is doing in the wild (IUCN Red List).
//  · India puzzle: drag each state's name onto the map; a right one shows its capital and state animal.
// Events for the logbook go out through bh.out ('khoj:', 'jj:', 'puz:' and the daily ones) like the other games. ----

// ===== Khazana Khoj =====
const KHOJ_N = 3, KHOJ_FOUND = 140, KHOJ_LOW = 260, KHOJ_COINS = 25, KHOJ_CHEST = 120, KHOJ_FAR = 15000, KHOJ_SPARK = 700;
const khoj = { on: false, list: [], i: 0, t: 0, d: 0, d0: -1, trend: 0, trendT: 0, hint: '', clue: '', w: -1, chest: 0, shared: false, by: '' };
const khojHome = P => !!(P.home || (P.site && typeof SITES !== 'undefined' && SITES[P.si] && SITES[P.si].home));
// places in this world with a written note, not too close and not too far (and never anything of the home ground)
function khojCands(gx, gz, far) {
  const w = worldOf(gx, gz), out = [];
  for (let i = 0; i < PLACES.length; i++) {
    const P = PLACES[i];
    if (!PLACE_NOTES[P.name] || P.city || khojHome(P) || worldOf(P.x, P.z) !== w) continue;
    const d = Math.hypot(P.x - gx, P.z - gz);
    if (d > 250 && d < (far || KHOJ_FAR)) out.push(i);
  }
  return out;
}
// the clue: the note's first sentence or two with the place's own name blanked, so it reads as a riddle
const KHOJ_SKIP = /^(the|and|of|old|new|city|fort|lake|temple|ghat|beach|falls|hill|hills|point|view|valley|river|road|top)$/i;
function khojClue(name, note) {
  const sent = (note.match(/[^.!?]+[.!?]+/g) || [note]);
  let s = sent[0]; if (s.length < 70 && sent[1]) s += sent[1];
  for (const w of name.split(/[\s·,()'’\-/&]+/)) {
    if (w.length < 3 || KHOJ_SKIP.test(w)) continue;
    s = s.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\w*', 'gi'), '…');
  }
  s = s.trim(); if (s.length > 190) s = s.slice(0, 187).replace(/\s+\S*$/, '') + '…';
  return s;
}
// start a hunt where you are: three places, visited nearest first. Returns '' or why not
function khojStart(g, rnd) {
  rnd = rnd || Math.random;
  let c = khojCands(g.px, g.pz);
  if (c.length < KHOJ_N) c = khojCands(g.px, g.pz, KHOJ_FAR * 2.7);   // a big valley: look further (a glider covers 40 km)
  if (!c.length) return 'No treasure here: fly to a bigger place and try again';
  for (let i = c.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0, t = c[i]; c[i] = c[j]; c[j] = t; }
  const pick = c.slice(0, KHOJ_N), list = [];
  let x = g.px, z = g.pz;
  while (pick.length) {   // nearest first, then the nearest to that, so the hunt runs as a route
    let bi = 0, bd = 1e18;
    pick.forEach((p, i) => { const d = Math.hypot(PLACES[p].x - x, PLACES[p].z - z); if (d < bd) { bd = d; bi = i; } });
    const p = pick.splice(bi, 1)[0]; list.push(p); x = PLACES[p].x; z = PLACES[p].z;
  }
  Object.assign(khoj, { on: true, list, i: 0, t: 0, d0: -1, trend: 0, trendT: 0, w: worldOf(g.px, g.pz), chest: 0, shared: false, by: '' });
  khojSetClue();
  return '';
}
function khojStop() { khoj.on = false; khoj.hint = ''; khoj.clue = ''; khoj.list = []; khoj.shared = false; khoj.by = ''; }
// ---- the co-op hunt: room mates share one list of clues; whoever finds a clue moves everyone on ----
// a hunt from a room mate: only real hunt places of that world (never a home place)
function khojAdopt(w, list, by) {
  if (!Number.isInteger(w) || !WORLDS[w] || WORLDS[w].home || !Array.isArray(list)) return 'That hunt is not one we can join';
  const L = list.filter(p => Number.isInteger(p) && PLACES[p] && !khojHome(PLACES[p]) && PLACE_NOTES[PLACES[p].name] && worldOf(PLACES[p].x, PLACES[p].z) === w);
  if (!L.length || L.length !== list.length) return 'That hunt is not one we can join';
  Object.assign(khoj, { on: true, list: L, i: 0, t: 0, d0: -1, trend: 0, trendT: 0, w, chest: 0, shared: true, by: by || '' });
  khojSetClue(); return '';
}
// a room mate found clue i: everyone moves on (and shares the coins); returns what to say, or ''
function khojMate(w, i, name, r) {
  if (!khoj.on || !khoj.shared || w !== khoj.w || i < khoj.i || i >= khoj.list.length) return '';
  const P = PLACES[khoj.list[i]], last = i + 1 >= khoj.list.length;
  if (r) { r.coins += KHOJ_COINS; if (last) r.coins += KHOJ_CHEST; }
  bh.out.push('khoj:found'); if (last) bh.out.push('khoj:chest');
  if (last) { khojStop(); return '🧰 ' + name + ' found ' + P.name + ': the team opened the chest! ◉ ' + (KHOJ_COINS + KHOJ_CHEST); }
  khoj.i = i + 1; khojSetClue();
  return '🗝 ' + name + ' found ' + P.name + ' · clue ' + (khoj.i + 1) + ' of ' + khoj.list.length + ': ' + khoj.clue;
}
const khojShare = m => { if (khoj.shared && typeof mpSend === 'function' && typeof mp !== 'undefined' && mp.on && mp.room) mpSend(m); };
function khojSetClue() { const P = PLACES[khoj.list[khoj.i]]; khoj.clue = khojClue(P.name, PLACE_NOTES[P.name]); khoj.t = 0; khoj.d0 = -1; khoj.trend = 0; }
const khojTarget = () => khoj.on ? PLACES[khoj.list[khoj.i]] : null;
// while a hunt is on, other lines on screen (the site and place hints) must not name the answer
function khojMask(text) {
  const P = khojTarget(); if (!P || !text) return text;
  const name = P.name.split(' · ')[0];
  return name.length < 3 ? text : text.split(name).join('???');
}
function khojHeat(d) { return d < 300 ? '🔥 Very hot!' : d < 1000 ? '♨️ Hot' : d < 2500 ? '☀️ Warm' : d < 6000 ? '🌤 Cool' : '❄️ Cold'; }
const KHOJ_DIRS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
// the way to it as a compass word (+z is north, +x east, as the ground is laid)
function khojDir(dx, dz) { return KHOJ_DIRS[((Math.round(Math.atan2(dx, dz) / (Math.PI / 4)) % 8) + 8) % 8]; }
function khojStep(g, r, dt) {
  if (!khoj.on) { khoj.hint = ''; return; }
  const P = khojTarget(), dx = P.x - g.px, dz = P.z - g.pz, d = Math.hypot(dx, dz);
  khoj.d = d; khoj.t += dt; khoj.trendT += dt;
  if (worldOf(g.px, g.pz) !== khoj.w) { khoj.hint = '🗝 Your treasure hunt is in ' + WORLDS[khoj.w].name + ' · go back there, or stop it in the phone'; return; }
  if (khoj.trendT > 2) { if (khoj.d0 >= 0) khoj.trend = d < khoj.d0 - 12 ? 1 : d > khoj.d0 + 12 ? -1 : 0; khoj.d0 = d; khoj.trendT = 0; }
  const agl = g.py - drawnHeight(g.px, g.pz);
  if (d < KHOJ_FOUND && (g.state !== 'flying' || agl < KHOJ_LOW)) {
    const last = khoj.i + 1 >= khoj.list.length;
    if (r) { r.coins += KHOJ_COINS; award(r, 300, '🗝 Found: ' + P.name); }
    if (typeof flashFx === 'function' && r) flashFx(r, 0.5, 1, 0.85, 0.3);
    bh.out.push('khoj:found'); khojShare({ t: 'hunt', op: 'found', w: khoj.w, i: khoj.i });
    if (typeof lrnSay === 'function') lrnSay('🗝 ' + P.name + ' · clue ' + (khoj.i + 1) + ' of ' + khoj.list.length, PLACE_NOTES[P.name]);
    if (last) {
      if (r) { r.coins += KHOJ_CHEST; award(r, 800, '🧰 Treasure chest! ◉ ' + KHOJ_CHEST); }
      bh.out.push('khoj:chest'); khojStop(); return;
    }
    khoj.i++; khojSetClue();
  }
  const dir = khoj.t > 45 || d < 2500 ? ' · ' + khojDir(dx, dz) : '';
  khoj.hint = '🗝 Clue ' + (khoj.i + 1) + '/' + khoj.list.length + ' · ' + khojHeat(khoj.d) + (khoj.trend > 0 ? ' · getting warmer' : khoj.trend < 0 ? ' · getting colder' : '') + dir +
    (khoj.d < KHOJ_SPARK ? ' · look for the gold sparkle ✨' : '') + '\n📜 ' + khoj.clue;
}
function writeKhoj(k, time) {
  const P = khojTarget(); if (!P || khoj.d > KHOJ_SPARK * 1.4) return k;
  const y = drawnHeight(P.x, P.z) + 18 + Math.sin(time * 2.5) * 3;
  sprite(k++, P.x, y, P.z, 5 + Math.sin(time * 7) * 1.2, 1, 0.82, 0.15, 3);
  return k;
}

// ===== Daily 3 and the streak =====
// [task, event, how many, icon]. The first six can be done anywhere, so each day has two of them and one other
const D3 = [
  ['Take 2 photos (P)', 'photo', 2, '📷'], ['Photograph an animal', 'jj', 1, '🐾'], ['Find a treasure clue', 'khoj', 1, '🗝'],
  ['Answer 2 Gyaan questions', 'quiz', 2, '📚'], ['Explore a place', 'explore', 1, '🧭'], ['Place 6 states in the India puzzle', 'puz', 6, '🧩'],
  ['Taste a dish at a dhaba', 'thali', 1, '🍛'], ['Visit a monument', 'mon', 1, '🏛'], ['Finish a site task', 'task', 1, '✅'],
  ['Take darshan at a Jyotirlinga', 'stamp', 1, '🔱'], ['Join in an encounter', 'enc', 1, '✨'], ['Scan something new (X)', 'scan', 1, '📡'],
];
const D3_EASY = 6, D3_COIN = 30, D3_CHEST = 60, D3_STREAK = 15;
const d3Key = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
function d3Pick(key) {
  let h = 2166136261; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
  const a = (rnd() * D3_EASY) | 0; let b = (rnd() * (D3_EASY - 1)) | 0; if (b >= a) b++;
  let c = (rnd() * D3.length) | 0; while (c === a || c === b) c = (c + 1) % D3.length;
  return [a, b, c];
}
// today's three (made fresh on a new day); L is the logbook
function d3Of(L, now) {
  const key = d3Key(now || new Date());
  if (!L.d3 || L.d3.date !== key) L.d3 = { date: key, t: d3Pick(key), n: [0, 0, 0], chest: 0 };
  L.streak = L.streak || { n: 0, best: 0, last: '' };
  return L.d3;
}
// the streak as it stands today: it lapses once a whole day goes by without the chest
function d3Streak(L, now) {
  const S = L.streak || { n: 0, best: 0, last: '' }, d = now || new Date(), y = new Date(d.getTime()); y.setDate(y.getDate() - 1);
  return S.last === d3Key(d) || S.last === d3Key(y) ? S.n : 0;
}
// an event happened: count it; returns { coins, lines } for the toast
function d3Event(L, type, now) {
  const D = d3Of(L, now), out = { coins: 0, lines: [] };
  D.t.forEach((ti, k) => {
    const T = D3[ti]; if (T[1] !== type || D.n[k] >= T[2]) return;
    D.n[k]++;
    if (D.n[k] >= T[2]) { out.coins += D3_COIN; out.lines.push(T[3] + ' ' + T[0] + ' ✓'); }
  });
  if (!D.chest && D.t.every((ti, k) => D.n[k] >= D3[ti][2])) {
    D.chest = 1;
    const d = now || new Date(), S = L.streak; S.n = d3Streak(L, d) + 1; S.last = d3Key(d); S.best = Math.max(S.best || 0, S.n);
    const bonus = D3_CHEST + D3_STREAK * Math.min(S.n, 7);
    out.coins += bonus; out.chest = bonus; out.streak = S.n;
    L.dailyDone = (L.dailyDone || 0) + 1;
  }
  return out;
}

// ===== Jungle Journal =====
// [name, emoji, Hindi name, how it is doing in the wild, where it lives in India, scanner id]. Statuses are the IUCN
// Red List's; animals that live with people are marked as such. The wild ones are WILD in bharat.js; the others walk the
// villages (people.js AN_NAME)
const JJ = [
  ['Bengal tiger', '🐅', 'baagh', 'Endangered', 'Sundarbans, Corbett, Ranthambore, Kanha and some fifty more tiger reserves', 'wild:Bengal tiger'],
  ['Asiatic lion', '🦁', 'babbar sher', 'Endangered (the Asiatic lions)', 'Only in and around Gir forest, Gujarat', 'wild:Asiatic lion'],
  ['Snow leopard', '🐆', 'him tendua', 'Vulnerable', 'High Himalaya: Ladakh, Spiti, Sikkim, Uttarakhand', 'wild:Snow leopard'],
  ['One-horned rhino', '🦏', 'gainda', 'Vulnerable', 'Kaziranga and other grasslands of Assam, and north Bengal', 'wild:One-horned rhino'],
  ['Indian elephant', '🐘', 'haathi', 'Endangered', 'Forests of the Western Ghats, the north-east and the Himalayan foothills', 'wild:Indian elephant'],
  ['Indian wild ass', '🫏', 'ghudkhar', 'Near Threatened (Asiatic wild ass)', 'Only the Little Rann of Kutch and the land around it, Gujarat', 'wild:Indian wild ass'],
  ['Greater flamingo', '🦩', 'raj hans', 'Least Concern', 'Rann of Kutch to breed; lakes and creeks in winter, even in Mumbai', 'wild:Greater flamingo'],
  ['Indian peafowl', '🦚', 'mor', 'Least Concern', 'All over India, in farmland, forest and villages', 'wild:Indian peafowl'],
  ['Spotted deer', '🦌', 'cheetal', 'Least Concern', 'Forests across India, the tiger\'s main prey', 'wild:Spotted deer'],
  ['Dromedary camel', '🐪', 'oont', 'Lives with people', 'The Thar desert of Rajasthan and Kutch', 'wild:Dromedary camel'],
  ['Rhesus macaque', '🐒', 'bandar', 'Least Concern', 'North and central India, at temples, ghats and towns', 'an:monkey'],
  ['Yak', '🐂', 'yak', 'Lives with people (wild yak: Vulnerable)', 'Ladakh, Spiti, Sikkim and Arunachal, above about 3,000 m', 'an:yak'],
  ['Zebu cow', '🐄', 'gaay', 'Lives with people', 'Every village and town in India', 'an:cow'],
  ['Goat', '🐐', 'bakri', 'Lives with people', 'Everywhere, from desert villages to Himalayan pastures', 'an:goat'],
  ['Sheep', '🐑', 'bhed', 'Lives with people', 'Hills and dry plains; Gaddi and Changpa herders move them with the seasons', 'an:sheep'],
  ['Indian pariah dog', '🐕', 'desi kutta', 'Lives with people', 'Every street and village in India', 'an:dog'],
];
const JJ_OF_AN = ['an:cow', 'an:goat', 'an:dog', 'an:yak', 'an:sheep', 'an:monkey', 'wild:Dromedary camel'];   // AN_NAME order
const jjIndex = id => JJ.findIndex(j => j[5] === id);
const _jj = { i: -1, d: 0, dot: 0 };
// the animal you are facing, nearest first (within 220 m and roughly ahead, as the safari album counts it)
function jjInFrame(g) {
  const fx = Math.sin(g.heading), fz = Math.cos(g.heading);
  _jj.i = -1; _jj.d = 1e9; _jj.dot = 0;
  const look = (id, x, z) => { const dx = x - g.px, dz = z - g.pz, d = Math.hypot(dx, dz); if (d < 1 || d > 220 || d >= _jj.d) return; const dot = (dx * fx + dz * fz) / d; if (dot > 0.8) { _jj.i = jjIndex(id); _jj.d = d; _jj.dot = dot; } };
  if (typeof WILD !== 'undefined') for (let a = 0; a < WILD.length; a++) for (let n = 0; n < WN; n++) { const q = a * WN + n; look('wild:' + WILD[a][0], bh.wx[q], bh.wz[q]); }
  if (typeof an !== 'undefined') for (let q = 0; q < an.alive.length; q++) if (an.alive[q]) look(JJ_OF_AN[an.kind[q]] || '', an.x[q], an.z[q]);
  return _jj;
}
const jjStars = (d, dot) => d < 45 && dot > 0.95 ? 3 : d < 100 ? 2 : 1;
function jjBook() { const L = typeof logbook !== 'undefined' && logbook ? logbook : (khoj.mem || (khoj.mem = {})); return L.jj || (L.jj = {}); }
// P was pressed: a page (or a better picture) in the journal. Returns the line for the HUD, or ''
function jjPhoto(g, r) {
  const c = jjInFrame(g); if (c.i < 0) return '';
  const J = JJ[c.i], s = jjStars(c.d, c.dot), B = jjBook(), had = B[J[0]] || 0;
  bh.out.push('jj:' + c.i + ',' + s);
  if (!had) { if (r) { r.coins += 10; award(r, 400, '📔 New journal page: ' + J[1] + ' ' + J[0] + ' ' + '★'.repeat(s)); } B[J[0]] = s; return 'new'; }
  if (s > had) { if (r) { r.coins += 5; award(r, 200, '📔 Better photo: ' + J[0] + ' ' + '★'.repeat(s)); } B[J[0]] = s; return 'better'; }
  return 'again';
}
// the tip for a better picture: how to earn the next star
const jjTip = s => s >= 3 ? 'A perfect picture' : s === 2 ? 'For ★★★: closer than 45 m, with it in the middle' : 'For ★★: get within 100 m';

// ===== India puzzle =====
// the states and union territories named on the map (IMAP.labels): their label spot is where they go
const PUZ_ALIAS = { 'Andaman & Nicobar': 'Andaman and Nicobar Islands', 'Jammu & Kashmir': 'Jammu and Kashmir' };
const PUZ_CAP = { Chhattisgarh: 'Raipur', Manipur: 'Imphal', Mizoram: 'Aizawl', Nagaland: 'Kohima', Tripura: 'Agartala', Lakshadweep: 'Kavaratti' };
const PUZ_N = 6, PUZ_NEAR = 12, PUZ_FAR = 90;
function puzStates() { return IMAP.labels.map(l => ({ name: l[0], x: l[1], y: l[2], big: l[3] })); }
// what a right answer teaches: the capital, and the state animal and bird where Gyaan has them
function puzFact(name) {
  const full = PUZ_ALIAS[name] || name, S = typeof STATES !== 'undefined' ? STATES.find(s => s[0] === full) : null;
  if (S) return 'Capital: ' + S[1] + (S[3] ? ' · state animal: ' + S[3] : '') + (S[4] ? ' · bird: ' + S[4] : '');
  return PUZ_CAP[name] ? 'Capital: ' + PUZ_CAP[name] : '';
}
// a round: six names. The two first rounds use only the big states, the next two add the middle ones, then any
function puzRound(rnd, played) {
  const all = puzStates(), tier = played < 2 ? 2 : played < 4 ? 1 : 0, pool = all.filter(s => s.big >= tier);
  for (let i = pool.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0, t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
  return pool.slice(0, PUZ_N).map(s => s.name);
}
// a name dropped at (x, y) in map units: right if it lands on its own spot, or nearer its spot than any other state's
// (and not far off in the sea or abroad)
function puzDrop(name, x, y) {
  const all = puzStates(), me = all.find(s => s.name === name); if (!me) return false;
  const dm = Math.hypot(me.x - x, me.y - y);
  if (dm < PUZ_NEAR) return true;
  if (dm > PUZ_FAR) return false;
  return all.every(s => s === me || Math.hypot(s.x - x, s.y - y) > dm);
}
const puzStars = (sec, miss) => miss <= 1 && sec < 60 ? 3 : miss <= 3 && sec < 120 ? 2 : 1;

// ===== the parent report: what was learnt this week (and last), and the minutes played =====
// Kept in the logbook on this device only; nothing here is sent anywhere.
const REP_WEEK = now => Math.floor((now / 86400000 + 3) / 7);
function repNew(week) { return { week, min: 0, quiz: 0, right: 0, places: {}, animals: {}, states: {}, forts: 0, clues: 0, fests: {}, photos: 0, days: {} }; }
function repOf(L, now) {
  const wk = REP_WEEK(now);
  if (!L.rep || L.rep.week !== wk) { if (L.rep && L.rep.week === wk - 1) L.repLast = L.rep; else if (L.rep) L.repLast = null; L.rep = repNew(wk); }
  return L.rep;
}
// one game event (the same strings the logbook's collect() sees)
function repEvent(L, type, v, now) {
  const R = repOf(L, now || Date.now());
  if (type === 'quiz') { R.quiz++; if (v) R.right++; }
  else if (type === 'explore' && v && v !== '1') R.places[v] = 1;
  else if (type === 'jj') { const J = JJ[+String(v).split(',')[0]]; if (J) R.animals[J[0]] = 1; }
  else if (type === 'puz' && v) R.states[v] = 1;
  else if (type === 'vijay') R.forts++;
  else if (type === 'khoj' && v === 'found') R.clues++;
  else if (type === 'fest' && v) R.fests[v] = 1;
  else if (type === 'photo') R.photos++;
  return R;
}
function repMinute(L, now) { const R = repOf(L, now), d = new Date(now); R.min++; const k = d.getDay(); R.days[k] = (R.days[k] || 0) + 1; return R; }
// the play-time reminder: minutes (0 off) and when it last spoke this session
const KID_LIMITS = [0, 20, 30, 45, 60, 90];

// ===== the step, from the run (endless.js) =====
function playReset() { if (typeof mandirReset === 'function') mandirReset(); khojStop(); if (typeof vjReset === 'function') vjReset(); if (typeof chReset === 'function') chReset(); if (typeof funReset === 'function') funReset(); if (typeof gardenReset === 'function') gardenReset(); }
// minutes played (for the parent report) and the gentle play-time reminder; counts only while flying or walking
const playClock = { t: 0, sess: 0, told: 0 };
function playMinute(L, dt, now) {
  playClock.t += dt; if (playClock.t < 60) return '';
  playClock.t -= 60; playClock.sess++; repMinute(L, now);
  const lim = L.kidLimit || 0;
  if (lim && playClock.sess >= lim && playClock.sess - playClock.told >= (playClock.told ? 10 : 0)) { playClock.told = playClock.sess; return playClock.sess + ' minutes of flying today: time for a break? Land, stretch, drink some water.'; }
  return '';
}
function playStep(g, r, dt) { if (typeof logbook !== 'undefined' && logbook) { const m = playMinute(logbook, dt, Date.now()); if (m) bh.out.push('rest:' + playClock.sess); } khojStep(g, r, dt); if (typeof vjStep === 'function' && !(typeof xc !== 'undefined' && xc.on)) vjStep(g, r, dt); if (typeof chStep === 'function') chStep(g, r, dt); }
function writePlay(g, k, time) { k = writeKhoj(k, time); if (typeof writeVijay === 'function') k = writeVijay(g, k, time); if (typeof writeFun === 'function') k = writeFun(g, k, time); if (typeof writeChal === 'function') k = writeChal(g, k, time); return typeof writeGarden === 'function' ? writeGarden(g, k, time) : k; }
