// ---- screens: title / briefing / pause / debrief, plus the pilot logbook ----
// Plain DOM, rebuilt only on screen changes (never per frame).
const LOG_KEY = 'billing-sky.logbook.v1';
function loadLog() {
  try { const l = JSON.parse(localStorage.getItem(LOG_KEY)); if (l && l.best) return l; } catch (e) { /* private mode */ }
  return { best: {}, flights: 0, airtime: 0, landings: 0 };
}
// closing or hiding the tab keeps your place for Continue
// where you are: while a shared shot is on screen (shots.js) the pilot stands in for it, so the real spot is the one put aside
const gHere = () => shot.on && shot.saved ? shot.saved.g : g;
addEventListener('pagehide', () => { if (run.on) { posKeep(logbook, gHere(), run); } saveLog(logbook); });
document.addEventListener('visibilitychange', () => { if (document.hidden && run.on) { posKeep(logbook, gHere(), run); saveLog(logbook); } });
function saveLog(l) { l.savedAt = Date.now(); try { localStorage.setItem(LOG_KEY, JSON.stringify(l)); } catch (e) { /* ignore */ } }
let logbook = loadLog();
if (logbook.radio) radioSet(logbook.radio);   // the station you last had on (radio.js)

const uiRoot = document.getElementById('ui');
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const starRow = (n, of) => '<span class="stars">' + '★'.repeat(n) + '<i>' + '★'.repeat((of || 3) - n) + '</i></span>';
const unlocked = i => i === 0 || ((logbook.best[MISSIONS[i - 1].id] || {}).stars || 0) >= 1;
let uiKeys = {};
// a screen opened from a flight goes back to it; one already drawn over a paused flight (a redraw, or from another screen) too
const fromFlight = () => flow.mode === 'flight' || (flow.mode === 'pause' && flow.endless && run.on);

function show(html, keys) {
  uiRoot.innerHTML = html;
  if (typeof i18nApply === 'function') i18nApply(uiRoot);   // हिन्दी menus (i18n.js), if chosen
  uiRoot.className = 'on';
  document.body.classList.add('menu');
  uiKeys = keys || {};
  uiRoot.querySelectorAll('[data-act]').forEach(el => el.addEventListener('click', () => {
    const f = uiKeys[el.dataset.act]; if (f) f();
  }));
}
function hide() { uiRoot.className = ''; uiRoot.innerHTML = ''; document.body.classList.remove('menu'); }
window.uiKey = (k, e) => {
  const map = { Enter: 'go', NumpadEnter: 'go', Space: 'go', Escape: 'back', KeyR: 'retry', KeyN: 'next', KeyM: 'map', KeyJ: 'journal', KeyG: 'wings', KeyY: 'yatra', KeyP: 'pilots', KeyI: 'phone' };
  // arrows (keyboard or gamepad) walk the buttons on screen; Enter presses the one in focus
  if (/^Arrow/.test(k)) {
    const els = [...uiRoot.querySelectorAll('[data-act]')].filter(e => e.offsetParent), i = els.indexOf(document.activeElement);
    if (els.length) els[(i < 0 ? 0 : i + (k === 'ArrowDown' || k === 'ArrowRight' ? 1 : els.length - 1)) % els.length].focus();
    return;
  }
  if ((k === 'Enter' || k === 'NumpadEnter') && document.activeElement && document.activeElement.tagName === 'BUTTON' && e && e.isTrusted) return;   // the browser clicks it itself
  if ((k === 'Enter' || k === 'NumpadEnter') && document.activeElement && document.activeElement.dataset && document.activeElement.dataset.act && uiRoot.contains(document.activeElement)) { document.activeElement.click(); return; }
  if (/^Digit[0-9]$/.test(k)) { const f = uiKeys['m' + ((Number(k.slice(5)) + 9) % 10)]; if (f) f(); return; }   // 1-9, then 0 for the tenth
  const f = uiKeys[map[k]]; if (f) f();
};

function titleScreen() {
  flow.mode = 'title'; flow.endless = false; run.on = false;
  document.getElementById('run').className = '';
  WIND.x = 0; WIND.z = -1.2;
  gliderReset(g); g.message = '';
  document.getElementById('msg').textContent = '';
  const keys = {};
  keys.go = () => bharatScreen();
  keys.cont = () => { const o = originNow(); if (logbook.lastPos && o === logbook.lastPos) { ensureRun(o); hide(); flow.mode = 'flight'; } else travelWorld(logbook.world); };
  keys.endless = flyEndless;
  keys.map = () => bharatScreen();
  keys.yatra = () => bharatScreen();
  keys.journal = () => journalScreen();
  keys.pilots = () => pilotsScreen();
  keys.wings = () => wingsScreen();
  keys.settings = () => settingsScreen();
  keys.install = pwaTitleInstall;
  const eb = logbook.endless || { best: 0, coins: 0, km: 0, combo: 0 };
  const hrs = (logbook.airtime / 3600);
  const nJ = Object.keys(logbook.stamps || {}).length, nM = Object.keys(logbook.monuments || {}).length, nA = Object.keys(logbook.ach || {}).length;
  show(phoneTitle(
    '<div class="panel title">' +
    '<h1>Billing Sky</h1><p class="sub">A paraglider\'s yatra across India</p>' +
    '<button class="card primary hero" data-act="yatra"><small>Enter · Y</small><b>🇮🇳 India map</b>' +
    '<em>One map for everything: the Himalaya from Billing to Everest, Kashi, 12 Jyotirlingas, ' + MONUMENTS.length + ' monuments' + (mp.me && mp.me.home ? ', your home in ' + esc(mp.me.home.city) : '') + ' and other pilots. Scroll to zoom in for more places · ' + nJ + '/12 🔱 · ' + nM + '/' + MONUMENTS.length + ' 🏛 · ' + nA + ' 🏆</em></button>' +
    (logbook.world != null && WORLDS[logbook.world] ? '<button class="card hero" data-act="cont"><small>Continue</small><b>🪂 Back to ' + esc(WORLDS[logbook.world].name) + '</b><em>pick up where you left off · best run ' + Math.round(eb.best).toLocaleString('en-IN') + ' · ◉ ' + eb.coins + '</em></button>' : '') +
    '<div class="cards three">' +
    '<button class="card mini" data-act="pilots"><b>🌏 Pilots of Bharat</b><em>' + (mp.me && mp.me.home ? esc(mp.me.name) + ' · leaderboards, marigolds · P' : 'mark your home · P') + '</em></button>' +
    '<button class="card mini" data-act="journal"><b>📖 Journal</b><em>' + Object.keys(logbook.places || {}).length + ' / ' + PLACES.length + ' places · J</em></button>' +
    '<button class="card mini" data-act="wings"><b>🎨 Wings & outfits</b><em>' + esc(WINGS[logbook.wing || 0].name) + ' · G</em></button></div>' +
    '<div class="cards three"><button class="card mini" data-act="settings"><b>⚙ Settings</b><em>' + esc(settingsBadge()) + ' · text, motion, install</em></button><span id="pwaSlot" class="slot">' + pwaCard() + '</span></div>' +
    '<details class="more"><summary>⌨ Controls</summary><ul class="ctl">' +
    '<li><b>Steer</b> point with the mouse, or A / D</li><li><b>Climb</b> point up, or S (uses lift) · <b>Dive</b> point down, or Space</li><li><b>Speed</b> W</li><li><b>Catch</b> ⚡ boost · 🧲 coin magnet · 🛡 shield · 2× coins</li>' +
    '<li><b>On foot</b> E interact · L launch · F vehicle</li><li><b>Photo</b> P (saved to the 🖼 Gallery) · <b>India map</b> Y</li>' +
    '<li><b>Time</b> N · <b>Weather</b> K · <b>Storm nearby</b> Shift+K · <b>Season</b> U</li><li><b>Ground crew</b> Tab switches to the retrieve jeep and back · F beside it to drive</li><li><b>Photo mode</b> Shift+P · free camera, filters 1–6, frames F, P to shoot</li><li><b>Phone</b> I · feed, camera, gear shop, radio, the daily XC League and the Story (1–6 open the apps)</li><li><b>Wing collapse</b> lean away from the fold (A/D) and pump S · don\'t hold S (stall) · <b>Reserve</b> Z</li><li><b>Camera</b> C · <b>Sound</b> V · <b>Music</b> O · <b>Radio</b> J changes station</li><li><b>Menu</b> Esc</li>' +
    '<li><b>🎮 Gamepad</b> left stick steer / speed · A dive · B climb · X interact · Y photo · LB launch · RB vehicle · d-pad down rides &amp; games · Start menu</li></ul></details>' +
    '<details class="more"><summary>📜 Credits & open data</summary><ul class="ctl credits">' +
    '<li><b>Elevation</b> Copernicus GLO-30 DEM · © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA</li>' +
    '<li><b>India map</b> outline and state borders: <a href="https://github.com/datameet/maps" target="_blank" rel="noopener">India boundaries</a> by the DataMeet India community · CC BY 4.0. Relief, rivers and cities: Natural Earth · public domain</li>' +
    '<li><b>Rivers, lakes & coasts</b> ESA WorldCover 10 m 2021 v200 · © ESA WorldCover project 2021 / contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium · CC BY 4.0</li>' +
    '<li><b>The Earth from orbit</b> Natural Earth 1:110m land · public domain · naturalearthdata.com</li>' +
    '<li><b>Real Bir sky</b> (optional, Settings) weather data by Open-Meteo.com · CC BY 4.0</li>' +
    '<li><b>3D models</b> made for this game with Sculta, an open-source modeller in Rust · github.com/wrong-nebula/sculta</li>' +
    '<li><b>Everything else</b> modelled and drawn in code for this game</li></ul></details>' +
    '<div class="log"><b>Logbook</b> ' + logbook.flights + ' flights · ' + logbook.landings + ' landings · ' +
    (hrs >= 1 ? hrs.toFixed(1) + ' h' : Math.round(logbook.airtime / 60) + ' min') + ' airtime</div></div>', document.body.classList.contains('tphone')), keys);
}

function briefScreen(i) {
  const m = MISSIONS[i];
  const attempt = (logbook.attempts && logbook.attempts[m.id]) || 0;
  // preview the start conditions (wind) without starting the clock
  if (m.windVariants) { const w = m.windVariants[attempt % m.windVariants.length]; WIND.x = w.x; WIND.z = w.z; }
  else { WIND.x = m.wind.x; WIND.z = m.wind.z; }
  const goals = m.goals.map((t, k) => '<li>' + starRow(k + 1) + ' ' + esc(t) + '</li>').join('');
  show(
    '<div class="panel brief"><small>' + esc(m.tag) + '</small><h2>' + esc(m.title) + '</h2>' +
    '<p>' + esc(m.brief) + '</p><ul class="goals">' + goals + '</ul>' +
    '<p class="cond">Wind ' + Math.hypot(WIND.x, WIND.z).toFixed(1) + ' m/s from the ' + windFrom() + ' · time limit ' + Math.round(m.timeLimit / 60) + ' min</p>' +
    '<div class="btns"><button data-act="go" class="primary">Fly ⏎</button><button data-act="back">Back</button></div></div>',
    { go: () => fly(i, attempt), back: titleScreen });
}

function fly(i, attempt) {
  hide();
  startMission(i, attempt);
  flow.onEnd = () => debrief(i);
}

// fly again / restart: a fresh run, but from where you were (or where you left off), never back at the Billing launch
function flyEndless() {
  const o = originNow(), K = landNow(); hide(); game.startEndless();
  travelTo(g, run, o[0], o[1]); game.snapCamera(); landStart(g, run, K, o[2]);
}
function endlessDebrief() {
  const eb = logbook.endless || (logbook.endless = { best: 0, coins: 0, km: 0, combo: 0 });
  const isBest = run.score > eb.best;
  eb.best = Math.max(eb.best, run.score); eb.coins += run.coins; eb.km = Math.max(eb.km, run.dist / 1000); eb.combo = Math.max(eb.combo, run.bestCombo);
  if (run.on) posKeep(logbook, g, run);   // the next flight starts here
  logbook.flights++; logbook.airtime += run.t; saveLog(logbook);
  run.on = false; flow.mode = 'debrief';
  document.getElementById('run').className = '';
  show('<div class="panel brief"><small>Endless flight</small><h2>' + (isBest ? 'New best!' : 'Flight over') + '</h2>' +
    '<div class="big"><span class="pts">' + Math.round(run.score).toLocaleString('en-IN') + ' pts</span></div>' +
    '<ul class="lines"><li>' + run.rings + ' rings · best combo ×' + run.bestCombo + '</li><li>' + (run.dist / 1000).toFixed(1) + ' km in ' +
    Math.floor(run.t / 60) + ':' + String(Math.floor(run.t % 60)).padStart(2, '0') + '</li><li>◉ ' + (run.coins + (run.coinsB || 0)) + ' coins (total ' + eb.coins + (logbook.spent ? ' · ' + Math.max(0, shopCoins(logbook, 0)) + ' to spend' : '') + ')</li><li>' + (g.px > -25000 ? 'Furthest north: ' + esc(REGIONS[Math.max(0, run.region)].name) : 'Ended at ' + esc(WORLDS[worldOf(g.px, g.pz)].name)) + '</li></ul>' +
    '<div class="btns"><button data-act="go" class="primary">Fly again ⏎</button><button data-act="back">Menu</button></div></div>',
    { go: flyEndless, retry: flyEndless, back: titleScreen });
}
window.uiPause = () => {
  if (flow.endless) {
    flow.mode = 'pause';
    show('<div class="panel brief"><h2>Paused</h2><p>Endless flight · ' + Math.round(run.score).toLocaleString('en-IN') + ' pts</p>' +
      '<div class="btns"><button data-act="go" class="primary">Resume ⏎</button><button data-act="map">Map (M)</button><button data-act="retry">Restart (R)</button><button data-act="back">End flight</button></div>' +
      '<p class="sub"><button data-act="wt">🪂 Wing trouble: ' + (logbook.wingTrouble === false ? 'off' : 'on') + '</button> collapses in rough air (storms, strong wind, thermal edges). Lean away + pump S to recover; Z throws the reserve.</p></div>',
      { go: () => { hide(); flow.mode = 'flight'; }, map: () => { flow.mode = 'flight'; openMap(); }, retry: flyEndless, back: endlessDebrief,
        wt: () => { logbook.wingTrouble = logbook.wingTrouble === false; saveLog(logbook); if (logbook.wingTrouble === false) g.wt = null; else if (!g.wt) { g.wt = troubleNew(); shopApply(g); } window.uiPause(); } });
    return;
  }
  const i = flow.mission;
  flow.mode = 'pause';
  show('<div class="panel brief"><h2>Paused</h2><p>' + esc(MISSIONS[i].title) + '</p>' +
    '<div class="btns"><button data-act="go" class="primary">Resume ⏎</button><button data-act="retry">Restart (R)</button><button data-act="back">Menu</button></div></div>',
    { go: () => { hide(); flow.mode = 'flight'; }, retry: () => fly(i, missionState.attempt), back: titleScreen });
};

function debrief(i) {
  const m = MISSIONS[i];
  const r = missionScore(m, g, missionState);
  const prev = logbook.best[m.id];
  const isBest = !prev || r.points > prev.points || r.stars > prev.stars;
  if (isBest) logbook.best[m.id] = { stars: Math.max(r.stars, prev ? prev.stars : 0), points: Math.max(r.points, prev ? prev.points : 0) };
  logbook.flights++;
  logbook.airtime += missionState.t;
  if (g.state === 'landed') logbook.landings++;
  logbook.attempts = logbook.attempts || {};
  logbook.attempts[m.id] = (logbook.attempts[m.id] || 0) + 1;
  saveLog(logbook);
  flow.mode = 'debrief';
  const nextOpen = i + 1 < MISSIONS.length && unlocked(i + 1);
  const head = r.stars === 3 ? 'Perfect flight' : r.stars > 0 ? 'Mission complete' : g.state === 'crashed' ? 'Crashed' : 'Not quite';
  const keys = { retry: () => briefScreen(i), back: titleScreen };
  if (nextOpen) keys.next = () => briefScreen(i + 1);
  keys.go = nextOpen ? keys.next : keys.retry;
  show(
    '<div class="panel brief"><small>' + esc(m.title) + '</small><h2>' + head + '</h2>' +
    '<div class="big">' + starRow(r.stars) + '<span class="pts">' + r.points + ' pts' + (isBest && r.points > 0 ? ' · new best' : '') + '</span></div>' +
    '<ul class="lines">' + r.lines.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>' +
    (r.stars === 0 && i + 1 < MISSIONS.length && !nextOpen ? '<p class="cond">Earn one star to unlock ' + esc(MISSIONS[i + 1].title) + '.</p>' : '') +
    '<div class="btns">' + (nextOpen ? '<button data-act="next" class="primary">Next level ⏎</button>' : '') +
    '<button data-act="retry"' + (nextOpen ? '' : ' class="primary"') + '>Retry (R)</button><button data-act="back">Menu</button></div></div>', keys);
}

game.ui = { flyEndless, endlessDebrief, titleScreen, briefScreen, debrief, fly, logbook: () => logbook, saveLog: () => saveLog(logbook) };

// ---- map: both routes (Himachal → Ladakh, Uttarakhand → Kailash → Everest), click anywhere to fly there ----
const MAP = { z0: -3000, z1: Math.max(ROUTE_END, EROUTE_END) + 3000, W: 1000, H: 257, img: [null, null],
  bands: [{ cx: 0, title: 'Himachal → Ladakh' }, { cx: EAST_X, title: 'Uttarakhand → Kailash → Everest' }] };
const MAP_HALF = 9000;
function mapImage(b) {
  if (MAP.img[b]) return MAP.img[b];
  const c = document.createElement('canvas'); c.width = MAP.W; c.height = MAP.H;
  const cx = c.getContext('2d'), id = cx.createImageData(MAP.W, MAP.H), d = id.data;
  const X0 = MAP.bands[b].cx;
  for (let py = 0; py < MAP.H; py += 2) for (let px = 0; px < MAP.W; px += 2) {
    const z = MAP.z0 + (px + 1) / MAP.W * (MAP.z1 - MAP.z0);
    const x = X0 + MAP_HALF - (py + 1) / MAP.H * 2 * MAP_HALF;
    const h = terrainHeight(x, z), hE = terrainHeight(x + 60, z);
    const dry = b ? routeLerp(EROUTE_DRY, z) : routeLerp(ROUTE_DRY, z);
    let lake = 0; for (let i = 0; i < 3; i++) if (LAKES[i][0] === b) lake = Math.max(lake, lakeK(x, z, i));
    const t = Math.min(1, Math.max(0, (h - 300) / 5200));
    let r = 70 + 60 * t, gg = 95 + 40 * t - 30 * t * t, bl = 50 + 40 * t;
    r += dry * 70 * (1 - t); gg += dry * 30 * (1 - t); bl += dry * 20 * (1 - t);
    if (h > 4300 + dry * 1100) { r = gg = 235; bl = 245; }
    const shade = Math.max(0.55, Math.min(1.35, 1 + (h - hE) / 60));
    r *= shade; gg *= shade; bl *= shade;
    if (lake > 0.85) { r = 30; gg = 120; bl = 160; }
    for (let k = 0; k < 4; k++) {
      const o = ((py + (k >> 1)) * MAP.W + px + (k & 1)) * 4;
      d[o] = r; d[o + 1] = gg; d[o + 2] = bl; d[o + 3] = 255;
    }
  }
  cx.putImageData(id, 0, 0);
  return (MAP.img[b] = c);
}
const toMapX = z => (z - MAP.z0) / (MAP.z1 - MAP.z0) * 100;
const toMapY = (x, b) => (MAP.bands[b].cx + MAP_HALF - x) / (2 * MAP_HALF) * 100;
// ---- local map for Kashi, the sites and Home ground: the whole world around you, north up as on any map, with the roads ----
const LMAP = { N: 420, img: {} };
function localMapFrame(w) {
  const W = WORLDS[w];
  if (W.kashi) return { cx: KASHI.x + 400, cz: 0, half: 7000 };
  return { cx: W.site.cx, cz: W.site.cz, half: W.home ? 5200 : 6500 };
}
function localMapImage(w) {
  if (LMAP.img[w]) return LMAP.img[w];
  const F = localMapFrame(w), N = WORLDS[w].home ? 900 : LMAP.N, c = document.createElement('canvas'); c.width = c.height = N;
  const id = c.getContext('2d').createImageData(N, N), d = id.data, kashi = WORLDS[w].kashi, step = 2 * F.half / N;
  let lo = 1e9, hi = -1e9; const H = new Float32Array(N * N);
  for (let py = 0; py < N; py += 2) for (let px = 0; px < N; px += 2) {
    const x = F.cx - F.half + (px + 1) * step, z = F.cz + F.half - (py + 1) * step, h = terrainHeight(x, z);
    H[py * N + px] = h; if (h < lo) lo = h; if (h > hi) hi = h;
  }
  for (let py = 0; py < N; py += 2) for (let px = 0; px < N; px += 2) {
    const x = F.cx - F.half + (px + 1) * step, z = F.cz + F.half - (py + 1) * step, h = H[py * N + px];
    const hE = terrainHeight(x + 40, z), t = Math.min(1, Math.max(0, (h - lo) / Math.max(60, hi - lo)));
    let r = 92 + 90 * t, gg = 120 + 50 * t, bl = 62 + 60 * t;
    const cg = kashi ? '' : circGroundAt(x, z);   // sand, farmland, forest, salt: as the ground is coloured
    if (cg && cg !== '-') { const C = CIRC_COL[CIRC_GROUND.indexOf(cg)]; r = r * 0.4 + C[0] * 135; gg = gg * 0.4 + C[1] * 135; bl = bl * 0.4 + C[2] * 135; }
    const shade = Math.max(0.6, Math.min(1.35, 1 + (h - hE) / 25)); r *= shade; gg *= shade; bl *= shade;
    const wet = kashi ? Math.abs(x - kashiGX(z)) < KASHI.hw : siteWater(x, z);
    if (wet) { r = 34; gg = 112; bl = 150; }
    for (let k = 0; k < 4; k++) { const o = ((py + (k >> 1)) * N + px + (k & 1)) * 4; d[o] = r; d[o + 1] = gg; d[o + 2] = bl; d[o + 3] = 255; }
  }
  const cx2 = c.getContext('2d'); cx2.putImageData(id, 0, 0);
  if (WORLDS[w].home) {   // the mohalla's houses and lanes
    const S = WORLDS[w].site, px = dx => (dx + F.half - (F.cx - S.cx)) / step, py = dz => (F.half - dz + (F.cz - S.cz)) / step;
    cx2.strokeStyle = '#d8c8a066'; cx2.lineWidth = 2; for (const h of HOME_SPOTS) { cx2.beginPath(); cx2.moveTo(px(0), py(0)); cx2.lineTo(px(h[1]), py(h[2])); cx2.stroke(); }
    for (const h of HOME_HOUSES) { cx2.fillStyle = 'rgb(' + HOUSE_COL[h[5]].map(v => v * 230 | 0) + ')'; cx2.fillRect(px(h[0]) - h[2] / step / 2, py(h[1]) - h[3] / step / 2, Math.max(3, h[2] / step), Math.max(3, h[3] / step)); }
    cx2.fillStyle = '#b5332a'; cx2.fillRect(px(0) - 4, py(0) - 4, 8, 8);
  } else if (!kashi && ROADS[WORLDS[w].site.i].length) {   // the roads between the places, drawn finer than the ground
    const M = 1260, b = document.createElement('canvas'), q = b.getContext('2d'), k = M / (2 * F.half); b.width = b.height = M; q.drawImage(c, 0, 0, M, M);
    q.lineJoin = q.lineCap = 'round';
    for (const [lw, st] of [[5.5, '#3a3128'], [3, '#f3dfa8']]) { q.lineWidth = lw; q.strokeStyle = st; q.beginPath(); for (const L of ROADS[WORLDS[w].site.i]) L.forEach((p, i) => { const u = (p[0] - F.cx + F.half) * k, v = (F.cz + F.half - p[1]) * k; i ? q.lineTo(u, v) : q.moveTo(u, v); }); q.stroke(); }
    return (LMAP.img[w] = b);
  }
  return (LMAP.img[w] = c);
}
// the map frame of a world: its picture, its shape and how ground (x, z) maps to (u, v) in 0..1 (the two Himalaya bands run left to right with +z; the rest have north, +z, at the top)
function mapFrame(w) {
  if (w < 2) {
    const b = w;
    return { ar: MAP.W / MAP.H, img: () => mapImage(b), s0: 4,
      uv: (x, z) => [(z - MAP.z0) / (MAP.z1 - MAP.z0), (MAP.bands[b].cx + MAP_HALF - x) / (2 * MAP_HALF)],
      xz: (u, v) => [MAP.bands[b].cx + MAP_HALF - v * 2 * MAP_HALF, MAP.z0 + u * (MAP.z1 - MAP.z0)] };
  }
  const F = localMapFrame(w);
  return { ar: 1, img: () => localMapImage(w), s0: WORLDS[w].home ? 3 : WORLDS[w].site ? 1.7 : 1.5, north: true, km: 2 * F.half / 1000,
    uv: (x, z) => [(x - F.cx + F.half) / (2 * F.half), (F.cz + F.half - z) / (2 * F.half)],
    xz: (u, v) => [F.cx - F.half + u * 2 * F.half, F.cz + F.half - v * 2 * F.half] };
}
const pct = v => (v * 100).toFixed(3) + '%';
function navSummary() {
  if (!nav.on) return 'No route yet. Tap a place for ways to get there, or tap anywhere to head straight for it.';
  const parts = [];
  for (let i = nav.i; i < nav.legs.length; i++) {
    const L = nav.legs[i];
    if (L.go) { const from = i === nav.i && run.on ? [g.px, g.pz] : null; parts.push('🧭 ' + (from ? fmtD(Math.hypot(L.go[0] - from[0], L.go[1] - from[1])) + ' to ' : 'on to ') + L.name); }
    else parts.push(HUB_ICON[L.ride] + ' ' + HUB_WORD[L.ride] + ' to ' + hubName(HUBS[L.b]) + ' (' + RIDE_T + ' s)');
  }
  return parts.join('  →  ');
}
// the map of the world you are in: scroll or pinch to zoom, drag to move; tap a place to plan a route
const LZ = { w: -1, s: 1, tx: 0, ty: 0 };
function openLocalMap(w, wasFlight) {
  hubsInit();
  const F = mapFrame(w), W = WORLDS[w], seen = logbook.places || {};
  const back = () => { hide(); if (wasFlight) flow.mode = 'flight'; };
  const keys = { back, go: back, map: back, bharat: () => bharatScreen(), clear: () => { navClear(); openLocalMap(w, wasFlight); } };
  const again = () => openLocalMap(w, wasFlight);
  const inside = (x, z) => { const [u, v] = F.uv(x, z); return u > -0.01 && u < 1.01 && v > -0.01 && v < 1.01; };
  let pins = '';
  PLACES.forEach((p, i) => { if (worldOf(p.x, p.z) !== w || !inside(p.x, p.z)) return; const [u, v] = F.uv(p.x, p.z);
    keys['p' + i] = () => planScreen(placeDest(i), again);
    pins += '<button class="pin' + (seen[p.name] ? ' seen' : '') + '" data-act="p' + i + '" style="left:' + pct(u) + ';top:' + pct(v) + '">' + esc(p.name) + '</button>'; });
  HUBS.forEach((h, i) => { if (h.w !== w) return; const [u, v] = F.uv(h.x, h.z);
    keys['h' + i] = () => { navSet([{ go: [h.x, h.z], w, name: hubName(h) }], hubName(h)); again(); };
    pins += '<button class="hub" data-act="h' + i + '" title="' + esc(hubName(h)) + '" style="left:' + pct(u) + ';top:' + pct(v) + '">' + HUB_ICON[h.kind] + '<small>' + esc(HUB_KIND[h.kind]) + '</small></button>'; });
  let me = '';
  if (run.on && worldOf(g.px, g.pz) === w) { const [u, v] = F.uv(g.px, g.pz); me = '<i class="me" style="left:' + pct(u) + ';top:' + pct(v) + ';--rot:' + ((F.north ? g.heading / DEG - 90 : -g.heading / DEG)).toFixed(0) + 'deg">➤</i>'; }
  show('<div class="panel mapp"><h2>🗺 ' + esc(W.site && SITE_STOPS[W.site.i].length ? SITE_REG[W.site.i][0] + ' · ' + W.name : W.name) + '</h2><p class="sub">' + esc(W.sub || '') + ' · scroll or pinch to zoom, drag to move · 🚆 stations, ✈ airports and 🚁 helipads take you far, fast. Esc to close.</p>' +
    '<div class="map lmap" id="lmapbox" style="aspect-ratio:' + F.ar.toFixed(4) + ';width:min(100%, calc(60vh * ' + F.ar.toFixed(4) + '))"><div class="mapin" id="lmin"><svg class="lroute" viewBox="0 0 100 100" preserveAspectRatio="none" id="lroute"></svg>' + pins + me + '</div>' +
    '<div class="zb"><button data-z="in">＋</button><button data-z="out">－</button><button data-z="me">📍</button><button data-z="all">⤢</button></div></div>' +
    '<p class="route" id="lrtxt"></p><div class="btns"><button data-act="bharat">🇮🇳 India map (Y)</button>' + (nav.on ? '<button data-act="clear">✖ Clear route</button>' : '') + '<button data-act="back" class="primary">' + (nav.on ? 'Go ▶ (Esc)' : 'Close (Esc)') + '</button></div></div>', keys);
  const box = document.getElementById('lmapbox'), inner = document.getElementById('lmin'), img = F.img();
  inner.insertBefore(img, inner.firstChild);
  const drawRoute = () => {
    const pts = [];
    if (run.on && worldOf(g.px, g.pz) === w) pts.push(F.uv(g.px, g.pz));
    if (nav.on) for (let i = nav.i; i < nav.legs.length; i++) { const L = nav.legs[i];
      if (L.go && L.w === w) pts.push(F.uv(L.go[0], L.go[1]));
      else if (L.ride !== undefined && HUBS[L.b].w === w) pts.push(F.uv(HUBS[L.b].x, HUBS[L.b].z)); }
    document.getElementById('lroute').innerHTML = pts.length > 1 ? '<polyline points="' + pts.map(p => (p[0] * 100).toFixed(2) + ',' + (p[1] * 100).toFixed(2)).join(' ') + '"/>' +
      '<circle cx="' + (pts[pts.length - 1][0] * 100).toFixed(2) + '" cy="' + (pts[pts.length - 1][1] * 100).toFixed(2) + '" r="0.9"/>' : '';
    document.getElementById('lrtxt').textContent = navSummary();
  };
  // labels that would cover one another shrink to a dot until you zoom in
  const tags = [...inner.querySelectorAll('.pin')].map(e => ({ e, u: parseFloat(e.style.left) / 100, v: parseFloat(e.style.top) / 100, w: e.offsetWidth + 3, h: e.offsetHeight + 2 }));
  const declutter = () => { const bw = box.clientWidth * LZ.s, bh = box.clientHeight * LZ.s, on = []; for (const t of tags) { const x = t.u * bw, y = t.v * bh, hit = on.some(o => Math.abs(o[0] - x) < (o[2] + t.w) / 2 && Math.abs(o[1] - y) < (o[3] + t.h) / 2); if (!hit) on.push([x, y, t.w, t.h]); t.e.classList.toggle('dot', hit); t.e.title = t.e.textContent; } };
  // zoom and pan: the inner layer is scaled; pins keep their size
  if (LZ.w !== w) { LZ.w = w; LZ.s = F.s0; LZ.tx = LZ.ty = 0; LZ.center = true; }
  const apply = () => {
    const bw = box.clientWidth, bh = box.clientHeight;
    LZ.s = Math.max(1, Math.min(14, LZ.s));
    LZ.tx = Math.min(0, Math.max(bw - bw * LZ.s, LZ.tx)); LZ.ty = Math.min(0, Math.max(bh - bh * LZ.s, LZ.ty));
    inner.style.transform = 'translate(' + LZ.tx.toFixed(1) + 'px,' + LZ.ty.toFixed(1) + 'px) scale(' + LZ.s.toFixed(4) + ')';
    inner.style.setProperty('--ks', (1 / LZ.s).toFixed(4)); if (LZ.ds !== LZ.s || LZ.dw !== inner) { LZ.ds = LZ.s; LZ.dw = inner; declutter(); }
  };
  const zoomAt = (f, cx, cy) => { const s2 = Math.max(1, Math.min(14, LZ.s * f)), k = s2 / LZ.s; LZ.tx = cx - (cx - LZ.tx) * k; LZ.ty = cy - (cy - LZ.ty) * k; LZ.s = s2; apply(); };
  const centerOn = (u, v) => { LZ.tx = box.clientWidth / 2 - u * box.clientWidth * LZ.s; LZ.ty = box.clientHeight / 2 - v * box.clientHeight * LZ.s; apply(); };
  const meUV = () => run.on && worldOf(g.px, g.pz) === w ? F.uv(g.px, g.pz) : [0.5, 0.5];
  // with a route, frame both you and where you are heading now; otherwise centre on you (first open of this world)
  const tgt = (nav.on || raaz.on) && run.on && worldOf(g.px, g.pz) === w ? navTarget() : null;
  if (tgt && tgt.w === w) {
    const a = meUV(), b = F.uv(tgt.go[0], tgt.go[1]), span = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
    LZ.center = false; LZ.s = Math.max(1, Math.min(F.s0, 0.7 / Math.max(span, 0.01))); centerOn((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  } else if (LZ.center) { LZ.center = false; centerOn(...meUV()); } else apply();
  const local = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  box.addEventListener('wheel', e => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * 0.0022), ...local(e)); }, { passive: false });
  const pts = new Map(); let moved = 0, last = null;
  box.addEventListener('pointerdown', e => { if (e.target.closest('.zb')) return; pts.set(e.pointerId, local(e)); moved = 0; last = null; });
  box.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    const prev = pts.get(e.pointerId), cur = local(e); pts.set(e.pointerId, cur);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d1 = Math.hypot(a[0] - b[0], a[1] - b[1]); if (last) zoomAt(d1 / last, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); last = d1; moved = 99; return; }
    const dx = cur[0] - prev[0], dy = cur[1] - prev[1]; moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 5) { box.setPointerCapture(e.pointerId); LZ.tx += dx; LZ.ty += dy; apply(); }
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) last = null; };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  box.addEventListener('click', e => {
    if (moved > 5) { e.stopPropagation(); e.preventDefault(); moved = 0; return; }
    if (e.target !== img && e.target.tagName !== 'svg' && e.target.tagName !== 'polyline') return;
    if (!run.on || worldOf(g.px, g.pz) !== w) return;
    const r = inner.getBoundingClientRect(), [x, z] = F.xz((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height), T = [0, 0];
    jClamp(w, x, z, T);
    navSet([{ go: [T[0], T[1]], w, name: 'the spot you picked' }], 'the spot you picked'); drawRoute();
    document.querySelector('.mapp .btns .primary').textContent = 'Go ▶ (Esc)';
  }, true);
  box.querySelectorAll('.zb button').forEach(b => b.addEventListener('click', e => { e.stopPropagation();
    const z = b.dataset.z, c = [box.clientWidth / 2, box.clientHeight / 2];
    if (z === 'in') zoomAt(1.8, ...c); else if (z === 'out') zoomAt(1 / 1.8, ...c); else if (z === 'all') { LZ.s = 1; apply(); } else centerOn(...meUV()); }));
  drawRoute();
}
function openMap() {   // M: the map of the world you are in; from the title, the India map
  if (!run.on || flow.mode === 'title') return bharatScreen();
  const wf = flow.mode === 'flight'; if (wf) flow.mode = 'pause';
  openLocalMap(worldOf(g.px, g.pz), wf);
}
// ---- planning a route: every way from where you are to a place, then the route shows on the map ----
function worldDest(i) {
  const W = WORLDS[i];
  const p = W.site ? PLACES.find(q => q.main && q.si === W.site.i) : PLACES.find(q => q.name === (W.kashi ? 'Kashi Vishwanath' : W.place));
  return { x: p.x, z: p.z, w: i, name: W.site ? W.name : p.name };
}
function placeDest(i) { const p = PLACES[i]; return { x: p.x, z: p.z, w: worldOf(p.x, p.z), name: p.name }; }
function originNow() {   // where you are, or where you left off
  if (run.on) return [g.px, g.pz, worldOf(g.px, g.pz)];
  const lp = logbook.lastPos, w = logbook.world == null ? 0 : logbook.world;
  if (lp && lp[2] === w) return lp;
  const s = worldSpawn(WORLDS[w]); return [s[0], s[1], w];
}
const landNow = () => run.on ? landKeep(g, run) : logbook.lastLand;   // the last place on land, now or when you left off
function ensureRun(o) {   // start from where you left off, without any jump: on land if you had been on land
  if (run.on) return;
  const K = landNow(); game.startEndless(); travelTo(g, run, o[0], o[1]); game.snapCamera(); landStart(g, run, K, o[2]);
}
function planScreen(dest, back) {
  hubsInit();
  const o = originNow(), opts = navOptions(o[0], o[1], o[2], dest), here = WORLDS[o[2]].name;
  back = back || bharatScreen;
  const keys = { back, go: back };
  const cards = opts.map((op, i) => {
    keys['o' + i] = () => { ensureRun(o); navSet(op.legs, dest.name); nav.destLL = [WORLDS[dest.w].lat, WORLDS[dest.w].lon]; flow.mode = 'pause'; openLocalMap(o[2], true); };
    if (op.kind < 0) return '<button class="card' + (i === 0 ? ' hero' : '') + '" data-act="o' + i + '"><small>Go yourself · ' + fmtD(op.own) + '</small><b>🪂 Fly, walk or ride</b><em>glider, on foot, or any vehicle (F) · follow the marigolds and the blue beam</em></button>';
    const A = HUBS[op.a], B = HUBS[op.b];
    return '<button class="card" data-act="o' + i + '"><small>' + HUB_ICON[op.kind] + ' By ' + HUB_WORD[op.kind] + ' · ' + Math.round(op.km).toLocaleString('en-IN') + ' km in ' + RIDE_T + ' s</small><b>' + esc(hubName(A)) + ' → ' + esc(hubName(B)) + '</b>' +
      '<em>' + fmtD(Math.hypot(A.x - o[0], A.z - o[1])) + ' to the ' + HUB_KIND[op.kind].toLowerCase() + ', E to board · then ' + fmtD(Math.hypot(B.x - dest.x, B.z - dest.z)) + ' to ' + esc(dest.name) + '</em></button>';
  }).join('');
  show('<div class="panel brief"><h2>' + esc(here) + ' → ' + esc(dest.name) + '</h2><p class="sub">' + (o[2] === dest.w ? 'In this region · ' + fmtD(Math.hypot(dest.x - o[0], dest.z - o[1])) + ' away' : Math.round(kmBetween(WORLDS[o[2]], WORLDS[dest.w])).toLocaleString('en-IN') + ' km away · too far to fly: take a train, a flight or a helicopter from a hub near you') + '. You carry on from where you are.</p>' +
    '<div class="cards">' + (cards || '<p class="sub">No way there from here yet.</p>') + '</div><div class="btns"><button data-act="back">Back (Esc)</button></div></div>', keys);
}
// ---- the departures board at a hub (E): every other hub of the same kind ----
function departures(hi) {
  hubsInit();
  const H = HUBS[hi], wf = flow.mode === 'flight'; if (wf) flow.mode = 'pause';
  const back = () => { hide(); flow.mode = 'flight'; };
  const keys = { back, go: back };
  const rows = HUBS.map((h, j) => ({ h, j, km: h.w === H.w ? Math.hypot(h.x - H.x, h.z - H.z) / 1000 : kmBetween(WORLDS[H.w], WORLDS[h.w]) })).filter(o => o.j !== hi && o.h.kind === H.kind).sort((a, b) => a.km - b.km);
  const li = rows.map(o => { keys['d' + o.j] = () => { hide(); flow.mode = 'flight'; navClear(); rideStart(g, run, hi, o.j); game.snapCamera(); };
    return '<li><span class="pi">' + HUB_ICON[H.kind] + '</span><span class="pt"><b>' + esc(hubName(o.h)) + '</b><small>' + esc(WORLDS[o.h.w].name) + ' · ' + Math.round(o.km).toLocaleString('en-IN') + ' km · ' + RIDE_T + ' s</small></span><span class="pa"><button data-act="d' + o.j + '">Board</button></span></li>'; }).join('');
  show('<div class="panel mapp"><h2>' + HUB_ICON[H.kind] + ' ' + esc(hubName(H)) + ' · departures</h2><p class="sub">Pick where to go. Every ' + HUB_WORD[H.kind] + ' gets there in ' + RIDE_T + ' seconds; then carry on by glider, on foot or by vehicle.</p><ul class="plist">' + li + '</ul><div class="btns"><button data-act="back" class="primary">Stay here (Esc)</button></div></div>', keys);
}
game.ui.departures = departures;
function notePlace(name) { logbook.places = logbook.places || {}; if (!logbook.places[name]) { logbook.places[name] = 1; saveLog(logbook); } }
game.ui.openMap = openMap; game.ui.notePlace = notePlace;

// ---- journal: every place you have reached, with a line about it ----
function journalScreen() {
  const seen = logbook.places || {};
  const items = PLACES.map((p, i) => '<li class="' + (seen[p.name] ? 'seen' : '') + '"><b>' + (seen[p.name] ? esc(p.name) : '???') + '</b>' +
    '<small>' + esc(REGIONS[regionAt(p.z, p.x)].name) + ' · ' + Math.round(terrainHeight(p.x, p.z)).toLocaleString('en-IN') + ' m</small>' +
    (seen[p.name] ? '<span>' + esc(PLACE_NOTES[p.name] || '') + '</span>' : '<span>Not reached yet.</span>') + '</li>').join('');
  show('<div class="panel mapp"><h2>Journal</h2><p class="sub">' + Object.keys(seen).length + ' of ' + PLACES.length + ' places reached</p>' +
    '<ul class="journal">' + items + '</ul><div class="btns"><button data-act="back" class="primary">Back ⏎</button></div></div>', { back: titleScreen, go: titleScreen });
}
// ---- wings: pick a canopy; new designs unlock with coins and places ----
function wingsScreen() {
  const eb = logbook.endless || { coins: 0 };
  const keys = { back: titleScreen, go: titleScreen };
  const cards = WINGS.map((w, i) => {
    const open = wingUnlocked(i, eb.coins, logbook.places, logbook.ach), cur = (logbook.wing || 0) === i;
    if (open) keys['w' + i] = () => { logbook.wing = i; game.wingIdx = i; saveLog(logbook); wingsScreen(); };
    const sw = 'background:linear-gradient(90deg,' + (w.design === 1 ? '#2659d9,#f2f2f2,#d91f1a,#1f8c40,#facc1f' : w.design === 3 ? '#0d5a8c,#1a8c4d,#e6c21a,#0d5a8c' : w.design === 4 ? '#ffffff,#fa8cb3,#e0457a,#fa8cb3,#ffffff' :
      'rgb(' + w.tip.map(c => c * 255 | 0) + ') 0 14%,rgb(' + w.col.map(c => c * 255 | 0) + ') 14% 86%,rgb(' + w.tip.map(c => c * 255 | 0) + ') 86%') + ')';
    return '<button class="card' + (open ? '' : ' locked') + (cur ? ' hero' : '') + '" ' + (open ? 'data-act="w' + i + '"' : 'disabled') + '>' +
      '<i class="swatch" style="' + sw + '"></i><b>' + esc(w.name) + '</b><em>' + (cur ? 'flying this' : open ? 'tap to fly' : w.why ? '🔒 ' + esc(w.why) : w.place ? '🔒 reach ' + esc(w.place) : '🔒 ' + w.coins + ' coins') + '</em></button>';
  }).join('');
  const outs = OUTFITS.map((o, i) => {
    const open = outfitOpen(o), cur = (logbook.outfit || 0) === i;
    if (open) keys['o' + i] = () => { logbook.outfit = i; applyOutfit(i); saveLog(logbook); wingsScreen(); };
    const sw = 'background:linear-gradient(90deg,' + [o.head, o.suit, o.pants].map(c => 'rgb(' + c.map(v => v * 255 | 0) + ')').join(',') + ')';
    return '<button class="card' + (open ? '' : ' locked') + (cur ? ' hero' : '') + '" ' + (open ? 'data-act="o' + i + '"' : 'disabled') + '><i class="swatch" style="' + sw + '"></i><b>' + esc(o.name) + '</b><em>' + (cur ? 'wearing this' : open ? 'tap to wear' : '🔒 ' + esc(o.why)) + '</em></button>';
  }).join('');
  // the wing ladder (wingclass.js): the real wing's class for XC tasks and hike and fly
  const meter = (v, lo, hi) => '▰'.repeat(1 + Math.round((v - lo) / (hi - lo) * 4)) + '▱'.repeat(4 - Math.round((v - lo) / (hi - lo) * 4));
  const ladder = WING_CLASSES.map((c, i) => {
    const open = wingClassOpen(logbook, i), cur = wingClassIdx(logbook) === i;
    if (open) keys['c' + i] = () => { logbook.wingClass = i; saveLog(logbook); wingsScreen(); };
    const need = wingClassNeeds(logbook, i).filter(n => n[0] < n[1]).map(n => n[0] + '/' + n[1] + ' ' + n[2]).join(' · ');
    return '<li class="' + (cur ? 'own' : '') + '"><div><b>' + esc(c.name) + (cur ? ' · flying this' : '') + '</b><small>' + esc(c.say) +
      '<br>Glide ' + meter(c.glide, 0.92, 1.2) + ' · Speed ' + meter(c.bar, 0.8, 1.45) + ' · Forgiving ' + meter(1 / c.fold, 1 / 2.7, 1 / 0.55) + '</small></div>' +
      (cur ? '' : open ? '<button data-act="c' + i + '">Fly it</button>' : '<small>🔒 ' + esc(need || 'open the class before') + '</small>') + '</li>';
  }).join('');
  show('<div class="panel brief"><h2>Wings</h2><p class="sub">◉ ' + eb.coins + ' coins collected</p><div class="cards">' + cards + '</div>' +
    '<h3>Wing class</h3><p class="sub">The real wing you fly in XC tasks and on hike and fly. Higher classes glide further and fly faster, but fold more easily and need you to fly them actively. Lessons use Tara\'s school wing.</p><ul class="ladder">' + ladder + '</ul><h3>Outfits</h3><div class="cards">' + outs + '</div>' +
    '<div class="btns"><button data-act="back" class="primary">Back ⏎</button></div></div>', keys);
}
game.wingIdx = logbook.wing || 0;
applyOutfit(logbook.outfit || 0);
game.ui.journalScreen = journalScreen; game.ui.wingsScreen = wingsScreen;

// ---- Bharat Yatra: the map of India, the worlds you can travel to, the Jyotirlinga passport ----
// the map itself (indiamap-data.js): the real relief, India as the Survey of India draws it, dashed state lines, rivers.
// Drawn once; its lines keep their width on screen at any zoom (non-scaling strokes), so panning only redraws the labels
const imapPath = rings => rings.map(r => 'M' + r.replace(/ /g, 'L') + 'Z').join('');
const imapBaseS = [];
function imapBase(main) {
  if (imapBaseS[+main]) return imapBaseS[+main];
  const R = IMAP.relief, out = imapPath(IMAP.out);
  const rv = IMAP.rivers.map(r => '<path class="r' + Math.min(9, Math.max(3, r[1])) + '" d="M' + r[2].replace(/ /g, 'L') + '"/>').join('');
  return imapBaseS[+main] = (main ? '<defs><radialGradient id="imglow"><stop offset="0" stop-color="#fff8dc"/><stop offset=".22" stop-color="#ffd27a" stop-opacity=".9"/><stop offset="1" stop-color="#ff9a2e" stop-opacity="0"/></radialGradient></defs>' : '') +
    '<image class="relief" href="' + R[4] + '" x="' + R[0] + '" y="' + R[1] + '" width="' + R[2] + '" height="' + R[3] + '" preserveAspectRatio="none"/>' +
    '<g class="rivers">' + rv + '</g><path class="abroad" fill-rule="evenodd" d="M-500,-500H1200V1200H-500Z' + out + '"/>' +
    '<path class="states" d="' + imapPath(IMAP.borders).replace(/Z/g, '') + '"/><path class="nation" d="' + out + '"/>';
}
const mapXY = (lat, lon) => [((lon - 67.5) * 20).toFixed(1), ((37 - lat) * 20).toFixed(1)];
function bharatScreen() {
  const wasFlight = fromFlight();   // from the flight, or from its local map
  if (wasFlight) flow.mode = 'pause';
  const stamps = logbook.stamps || {};
  const keys = { back: () => { if (wasFlight) { hide(); flow.mode = 'flight'; } else titleScreen(); } };
  keys.go = keys.back;
  const here = run.on ? worldOf(g.px, g.pz) : -1;
  const svg = '<div class="imap"><svg viewBox="0 0 620 600" class="india zoom" id="imsvg"></svg><div class="zb"><button data-z="in">＋</button><button data-z="out">－</button><button data-z="me" title="Where I am">📍</button><button data-z="all" title="All of India">🇮🇳</button><button data-z="night" title="Night or day">🌙</button></div><div class="zhint" id="imhint"></div></div>';
  WORLDS.forEach((w, i) => { keys['w' + i] = () => journeyPicker(i); });
  PLACES.forEach((p, i) => { keys['q' + i] = () => goPlace(i); });
  const pass = JYOTIR.map((j, i) => '<li class="' + (stamps[i + 1] ? 'got' : j[4] ? 'open' : '') + '"><i>' + (stamps[i + 1] ? '🔱' : i + 1) + '</i><b>' + esc(j[0]) + '</b><small>' + esc(j[1]) + (stamps[i + 1] ? ' · darshan ' + esc(stamps[i + 1]) + ((logbook.siteTasks || {})[i + 1] ? ' · task ✓' : '') : j[4] ? ' · open now' : ' · coming soon') + '</small></li>').join('');
  const mons = MONUMENTS.map((m, i) => { const got = (logbook.monuments || {})[i]; return '<li class="' + (got ? 'got' : 'open') + '"><i>' + (got ? '🏛' : '◆') + '</i><b>' + esc(m[0]) + '</b><small>' + esc(SITE_REG[SITES.findIndex(S => S.m === i)][0]) + (got ? ' · visited ' + esc(got) + ((logbook.siteTasks || {})['m' + i] ? ' · task ✓' : '') : '') + '</small></li>'; }).join('');
  const TABS = ['🗺 Map', '🔱 Passport', '📷 Collections', '🏆 Achievements', '🖼 Gallery'];
  bharatTab = Math.min(bharatTab, TABS.length - 1);
  TABS.forEach((t, i) => { keys['t' + i] = () => { bharatTab = i; document.querySelectorAll('.bharat .tabs button').forEach((b, k) => b.classList.toggle('on', k === i)); document.querySelectorAll('.bharat .tab').forEach((d, k) => d.classList.toggle('on', k === i)); }; });
  const tab = (i, html) => '<div class="tab' + (i === bharatTab ? ' on' : '') + '">' + html + '</div>';
  show('<div class="panel mapp bharat"><h2>🇮🇳 India map</h2><p class="sub">' + Object.keys(stamps).length + ' / 12 Jyotirlinga · ' + Object.keys(logbook.monuments || {}).length + ' / ' + MONUMENTS.length + ' monuments · ' + Math.round(logbook.miles || 0).toLocaleString('en-IN') + ' km travelled</p>' +
    '<div class="tabs">' + TABS.map((t, i) => '<button data-act="t' + i + '"' + (i === bharatTab ? ' class="on"' : '') + '>' + t + '</button>').join('') + '</div>' +
    tab(0, '<p class="sub">Tap a place to travel there. Scroll or pinch to zoom in for more places; drag to move.</p>' + svg + '<p class="legend"><span class="lw"></span> world you can visit <span class="lj"></span> Jyotirlinga <span class="lm"></span> monument</p>') +
    tab(1, '<h3>Yatra passport · ' + Object.keys(stamps).length + ' / 12 Jyotirlinga</h3><p class="sub">Land, walk into the temple court and press E at the shrine.</p><ul class="passport">' + pass + '</ul>' +
      '<h3>Monument Trail · ' + Object.keys(logbook.monuments || {}).length + ' / ' + MONUMENTS.length + '</h3><ul class="passport">' + mons + '</ul>') +
    tab(2, extrasHTML(false)) + tab(3, extrasHTML(true)) + tab(4, '<h3>🖼 Your photos</h3><div id="gallery"><p class="sub">Loading…</p></div>') +
    '<div class="btns"><button data-act="back">Close (Esc)</button></div></div>', keys);
  imapInit(here);
  galleryFill();
}
// ---- one India map: scroll or pinch to zoom, drag to pan. Big places first; zoom in for every valley, ghat and lane ----
// PLACE_LL (the real lat/lon of the named places) lives in flights.js, which lays flight tracks on the real map too
function placeLL(p) {
  if (PLACE_LL[p.name]) return PLACE_LL[p.name];
  if (p.stop) return [p.stop.lat, p.stop.lon];
  if (p.si === undefined) return null;
  const W = WORLDS[3 + p.si], S = SITES[p.si];   // places inside a site world: offset from its centre (+x east, +z north, as dem.js lays the real ground)
  const k = S.home ? 6 : 1;   // the home mohalla is drawn larger than life so its lanes can be told apart
  return [W.lat + k * (p.z - S.cz) / 111000, W.lon + k * (p.x - S.cx) / (111000 * Math.cos(W.lat * DEG))];
}
const IM = { s: 1, x: 0, y: 0, W: 620, H: 600 };
function imapInit(here) {
  const svg = document.getElementById('imsvg'); if (!svg) return;
  svg.innerHTML = imapBase(true) + '<g id="imtop"></g>'; svg.classList.toggle('night', !!IM.night);
  const clampV = () => { IM.s = Math.max(1, Math.min(400, IM.s)); const w = IM.W / IM.s, h = IM.H / IM.s; IM.x = Math.max(-w * 0.3, Math.min(IM.W - w * 0.7, IM.x)); IM.y = Math.max(-h * 0.3, Math.min(IM.H - h * 0.7, IM.y)); };
  const zoomAt = (f, px, py) => { const w = IM.W / IM.s, h = IM.H / IM.s; IM.s *= f; clampV(); const w2 = IM.W / IM.s, h2 = IM.H / IM.s; IM.x += (px - IM.x) * (1 - w2 / w); IM.y += (py - IM.y) * (1 - h2 / h); clampV(); imapDraw(here); };
  const toV = e => { const r = svg.getBoundingClientRect(); return [IM.x + (e.clientX - r.left) / r.width * IM.W / IM.s, IM.y + (e.clientY - r.top) / r.height * IM.H / IM.s]; };
  const meXY = () => { const w = WORLDS[here >= 0 ? here : logbook.world || 0]; let ll = [w.lat, w.lon];
    if (here >= 0 && run.on) { let bd = 1e9; PLACES.forEach(p => { if (worldOf(p.x, p.z) !== here) return; const d = Math.hypot(p.x - g.px, p.z - g.pz), q = placeLL(p); if (q && d < bd) { bd = d; ll = q; } }); }
    return mapXY(ll[0], ll[1]).map(Number); };
  svg.addEventListener('wheel', e => { e.preventDefault(); const [px, py] = toV(e); zoomAt(Math.exp(-e.deltaY * 0.0022), px, py); }, { passive: false });
  let drag = null, moved = 0; const pts = new Map();
  svg.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); drag = [e.clientX, e.clientY, IM.x, IM.y]; moved = 0; });
  svg.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    const prev = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    const r = svg.getBoundingClientRect();
    if (pts.size === 2) { const [a, b] = [...pts.values()], d1 = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const o = [...pts.entries()].find(([k]) => k !== e.pointerId)[1], d0 = Math.hypot(prev[0] - o[0], prev[1] - o[1]);
      if (d0 > 0) zoomAt(d1 / d0, ...toV({ clientX: (a[0] + b[0]) / 2, clientY: (a[1] + b[1]) / 2 })); moved = 99; return; }
    if (!drag) return; moved += Math.abs(e.movementX) + Math.abs(e.movementY);
    if (moved > 4) { svg.setPointerCapture(e.pointerId); IM.x = drag[2] - (e.clientX - drag[0]) / r.width * IM.W / IM.s; IM.y = drag[3] - (e.clientY - drag[1]) / r.height * IM.H / IM.s; clampV(); imapDraw(here); }
  });
  const up = e => { pts.delete(e.pointerId); if (!pts.size) drag = null; };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  svg.addEventListener('click', e => { if (moved > 4) return; const t = e.target.closest('[data-act]'); if (t && uiKeys[t.dataset.act]) uiKeys[t.dataset.act](); }, true);
  document.querySelectorAll('.imap .zb button').forEach(b => b.addEventListener('click', () => {
    const z = b.dataset.z, c = [IM.x + IM.W / IM.s / 2, IM.y + IM.H / IM.s / 2];
    if (z === 'in') zoomAt(1.8, ...c); else if (z === 'out') zoomAt(1 / 1.8, ...c);
    else if (z === 'night') { IM.night = !IM.night; svg.classList.toggle('night', IM.night); b.textContent = IM.night ? '☀' : '🌙'; }
    else if (z === 'all') { IM.s = 1; IM.x = IM.y = 0; imapDraw(here); }
    else { const m = meXY(); IM.s = WORLDS[here >= 0 ? here : 0] && (here === HOME_W) ? 30 : 14; IM.x = m[0] - IM.W / IM.s / 2; IM.y = m[1] - IM.H / IM.s / 2; clampV(); imapDraw(here); }
  }));
  imapDraw(here);
}
function imapDraw(here) {
  const svg = document.getElementById('imsvg'); if (!svg) return;
  const s = IM.s, k = 1 / s, stamps = logbook.stamps || {}, seen = logbook.places || {}, f = v => (v * k).toFixed(3);
  svg.setAttribute('viewBox', IM.x.toFixed(2) + ' ' + IM.y.toFixed(2) + ' ' + (IM.W / s).toFixed(3) + ' ' + (IM.H / s).toFixed(3));
  const inV = (x, y) => x > IM.x - 40 * k && x < IM.x + IM.W * k + 40 * k && y > IM.y - 40 * k && y < IM.y + IM.H * k + 40 * k;
  let o = '';
  let o2 = '';
  const label = (x, y, t, sz, dx, dy, cls) => (sz *= 1.3, '<text data-px="' + x + '" data-dx="' + dx + '"' + (cls ? ' class="' + cls + '"' : '') + ' x="' + (x + dx * k).toFixed(3) + '" y="' + (y + dy * k).toFixed(3) + '" style="font-size:' + f(sz) + 'px;stroke-width:' + f(3) + 'px">' + esc(t) + '</text>');
  // the states' names, faint, under everything; then the cities as lights (bigger glow = more people), named as you zoom in
  if (s < 9) IMAP.labels.forEach(([n, x, y, t]) => { if (t < (s < 1.6 ? 1 : 0) || !inV(x, y)) return;
    o += '<text class="stl" x="' + x + '" y="' + y + '" style="font-size:' + f(t === 2 ? 10 : t === 1 ? 8.5 : 7.5) + 'px;letter-spacing:' + f(1.5) + 'px">' + esc(n.toUpperCase()) + '</text>'; });
  const lt = IM.night ? 1.5 : 1;
  IMAP.cities.forEach(([n, lat, lon, pop, cap]) => {
    if (pop < (s < 1.5 ? 900 : s < 3 ? 250 : 0)) return;
    const [x, y] = mapXY(lat, lon).map(Number); if (!inV(x, y)) return;
    o += '<g class="city"><circle class="lt" cx="' + x + '" cy="' + y + '" r="' + f(lt * (3 + Math.sqrt(pop) / 11)) + '"/><circle class="lc" cx="' + x + '" cy="' + y + '" r="' + f(1.2 + Math.min(2, pop / 6000)) + '"/>' +
      (s >= 1.8 && (pop >= (s < 3 ? 2500 : s < 5 ? 600 : 0) || cap) ? label(x, y, n, 9.5, 5, 3, 'cn') : '') + '</g>'; });
  // tier 2 and 3: the places inside each world (valleys, ghats, your mohalla) as you zoom in
  if (s >= 2.5) PLACES.forEach((p, i) => {
    if (p.main) return; const ll = placeLL(p); if (!ll) return;
    const deep = p.si !== undefined && SITES[p.si].home; if (deep && s < 20) return;
    const [x, y] = mapXY(ll[0], ll[1]).map(Number); if (!inV(x, y)) return;
    o += '<g class="pl' + (seen[p.name] ? ' seen' : '') + '" data-act="q' + i + '"><circle cx="' + x + '" cy="' + y + '" r="' + f(4.5) + '" style="stroke-width:' + f(1.2) + 'px"/>' + (s >= 4 || deep ? label(x, y, p.name, 11, 7, 4) : '') + '</g>';
  });
  JYOTIR.forEach((j, i) => { const [x, y] = mapXY(j[2], j[3]).map(Number), got = stamps[i + 1];
    o += '<g class="jy' + (got ? ' got' : '') + (j[4] ? '' : ' lock') + '"><circle cx="' + x + '" cy="' + y + '" r="' + f(6) + '" style="stroke-width:' + f(1.5) + 'px"/><text class="n" x="' + x + '" y="' + (y + 3.5 * k) + '" style="font-size:' + f(8) + 'px">' + (i + 1) + '</text></g>'; });
  WORLDS.forEach((w, i) => {
    const [x, y] = mapXY(w.lat, w.lon).map(Number); if (!inV(x, y)) return;
    const sm = !!w.site, cls = (i === here ? ' here' : '') + (w.home ? ' homew' : '');
    if (w.site && w.site.m !== undefined) { const got = (logbook.monuments || {})[w.site.m];
      o += '<g class="world mon' + (got ? ' got' : '') + cls + '" data-act="w' + i + '"><rect x="' + (x - 6 * k) + '" y="' + (y - 6 * k) + '" width="' + f(12) + '" height="' + f(12) + '" style="stroke-width:' + f(1.5) + 'px" transform="rotate(45 ' + x + ' ' + y + ')"/>' + label(x, y, w.name, s > 2 ? 13 : 11, 10, 4) + '</g>'; return; }
    o += '<g class="world' + (sm ? ' sm' : '') + cls + '" data-act="w' + i + '"><circle cx="' + x + '" cy="' + y + '" r="' + f(sm ? 7 : 11) + '" style="stroke-width:' + f(2) + 'px"/>' + label(x, y, w.name + (i === here ? ' · you are here' : ''), sm ? 11 : 15, sm ? 10 : 15, sm ? 4 : -6) + '</g>';
  });
  if (nav.on && nav.destLL) {   // your route across India
    const w0 = WORLDS[here >= 0 ? here : logbook.world || 0], [ax, ay] = mapXY(w0.lat, w0.lon).map(Number), [bx, by] = mapXY(nav.destLL[0], nav.destLL[1]).map(Number);
    const rl = nav.legs.find(L => L.ride !== undefined), ic = rl ? HUB_ICON[rl.ride] : '🪂';
    o2 = '<g class="iroute"><line x1="' + ax + '" y1="' + ay + '" x2="' + bx + '" y2="' + by + '" style="stroke-width:' + f(3) + 'px;stroke-dasharray:' + f(8) + 'px ' + f(5) + 'px"/>' + label((ax + bx) / 2, (ay + by) / 2, ic + ' ' + nav.dest, 12, 6, -6) + '</g>';
    o += o2;
  }
  if (mp.homes && mp.homes.length && s >= 1.5) mp.homes.forEach(h => { const [x, y] = mapXY(h.lat, h.lon).map(Number); if (inV(x, y)) o += '<g class="hp"><circle cx="' + x + '" cy="' + y + '" r="' + f(3.5) + '" style="stroke-width:' + f(1) + 'px"/>' + (s >= 6 ? label(x, y, '🏠 ' + h.name, 10, 6, -5) : '') + '</g>'; });
  (document.getElementById('imtop') || svg).innerHTML = o;
  imapDeclutter(svg, k);
  const hint = document.getElementById('imhint');
  if (hint) hint.textContent = s < 2.5 ? 'Scroll or pinch to zoom in and see more places · drag to move' : s < 20 ? 'Zoom: ' + s.toFixed(0) + '× · every valley, ghat and site · zoom far into your home to see your mohalla' : 'Zoom: ' + s.toFixed(0) + '× · your neighbourhood';
}
// keep map labels readable: big regions, where you are and your route first, then sites, then small places; a label that
// would hit one already shown is hidden (its dot stays; zoom in to read it), and one running off the right edge flips left
function imapDeclutter(svg, k) {
  const vb = svg.viewBox.baseVal, rank = t => { const gp = t.closest('g'), c = gp ? gp.getAttribute('class') || '' : '';
    return /here|iroute/.test(c) ? 0 : /world/.test(c) && !/sm|mon/.test(c) ? 1 : /world/.test(c) ? 2 : /city/.test(c) ? 4 : 3; };
  const texts = [...svg.querySelectorAll('text[data-px]')].sort((a, b) => rank(a) - rank(b));
  const kept = [], pad = 2 * k;
  for (const t of texts) {
    let b; try { b = t.getBBox(); } catch (e) { continue; }
    if (b.x + b.width > vb.x + vb.width - 4 * k) {   // flip to the left of its dot
      t.setAttribute('x', (+t.dataset.px - +t.dataset.dx * k).toFixed(3)); t.setAttribute('text-anchor', 'end');
      try { b = t.getBBox(); } catch (e) { continue; }
    }
    if (kept.some(q => b.x < q.x + q.width + pad && b.x + b.width + pad > q.x && b.y < q.y + q.height && b.y + b.height > q.y)) { t.style.display = 'none'; continue; }
    kept.push(b);
  }
}
function goPlace(i) { planScreen(placeDest(i)); }
let bharatTab = 0;
// how to get there: the express train, fly in, or straight there
function journeyPicker(i) { planScreen(worldDest(i)); }
function journeyGo(i, mode) {
  const from = logbook.world == null ? 0 : logbook.world, w = WORLDS[i], km = kmBetween(WORLDS[from], w);
  logbook.miles = (logbook.miles || 0) + km; logbook.world = i; saveLog(logbook); trailAdd(i);
  if (!run.on) game.startEndless();
  hide(); flow.mode = 'flight';
  yatraStart(g, run, from, i, mode); game.snapCamera();
  toast((mode === JM.TRAIN ? '🚆 ' : '🪂 ') + WORLDS[from].name + ' → ' + w.name, yj.strip);
  checkAch();
}
function travelWorld(i) {
  const w = WORLDS[i], from = WORLDS[logbook.world == null ? 0 : logbook.world];
  const km = i === logbook.world ? 0 : kmBetween(from, w);
  logbook.miles = (logbook.miles || 0) + km; logbook.world = i; saveLog(logbook); trailAdd(i);
  const [x, z] = worldSpawn(w);
  if (!run.on) game.startEndless();
  hide(); flow.mode = 'flight';
  travelTo(g, run, x, z); game.snapCamera();
  const ban = document.getElementById('banner');
  ban.innerHTML = '<b>' + esc(w.name) + '</b><small>' + esc(w.sub) + (km > 0 ? ' · yatra of ' + Math.round(km).toLocaleString('en-IN') + ' km' : '') + '</small>';
  ban.className = 'on'; game.bannerHold && game.bannerHold(5);
  checkAch();
}
function siteTaskDone(i) { if (SITES[i].home) { collect('home:' + logbook.homeTasks); return; } logbook.siteTasks = logbook.siteTasks || {}; logbook.siteTasks[SITES[i].j || 'm' + SITES[i].m] = 1; saveLog(logbook); collect('task:' + i); }
// ---- collections, achievements and the daily challenge ----
const nk = o => Object.keys(o || {}).length;
const hasMon = (l, names) => names.every(n => (l.monuments || {})[MONUMENTS.findIndex(m => m[0] === n)]);
const ACH = [
  ['raaz1', '📓 Page one', 'Finish a mission of The Lost Notebook', l => raazHave(l, 0).length >= 1],
  ['raazall', '📓 The notebook is whole', 'Finish all six missions', l => raazHave(l, 0).length >= 6],
  ['raazstar', '📓 Without a slip', 'Three stars in every mission', l => raazHave(l, 0).filter(v => v >= 3).length >= 6],
  ['dak1', '📮 Late is not never', 'Deliver a letter of The Late Letters', l => raazHave(l, 1).length >= 1],
  ['dakall', '📮 The empty mailbag', 'Deliver all six late letters', l => raazHave(l, 1).length >= 6],
  ['dhwani1', '📻 On the air', 'Bring back a sound of The Lost Sounds', l => raazHave(l, 2).length >= 1],
  ['dhwaniall', '📻 Voice from the sky', 'Bring back all six lost sounds', l => raazHave(l, 2).length >= 6],
  ['dhwanistar', '📻 Golden ears', 'Three stars in every mission of The Lost Sounds', l => raazHave(l, 2).filter(v => v >= 3).length >= 6],
  ['dakstar', '📮 Postman of the sky', 'Three stars in every mission of The Late Letters', l => raazHave(l, 1).filter(v => v >= 3).length >= 6],
  ['scan1', '📡 First scan', 'Scan anything with the Darshak scanner (X)', l => nk(l.scans) >= 1],
  ['scan15', '📡 Curious yatri', '15 scanner entries', l => nk(l.scans) >= 15],
  ['scan40', '📡 Walking encyclopaedia', '40 scanner entries', l => nk(l.scans) >= 40],
  ['first', '🪂 First yatra', 'Travel to another world on the Bharat map', l => (l.miles || 0) > 0],
  ['kashi', '🪔 Kashi Vishwanath', 'Reach Kashi', l => (l.places || {})['Kashi Vishwanath'] || l.world === 2],
  ['j3', '🔱 Teerth yatri', '3 Jyotirlinga stamps', l => nk(l.stamps) >= 3],
  ['j6', '🔱 Shiv bhakt', '6 Jyotirlinga stamps', l => nk(l.stamps) >= 6],
  ['j12', '🕉 Dwadash Jyotirlinga', 'All 12 Jyotirlingas', l => nk(l.stamps) >= 12],
  ['pc1', '📸 First postcard', 'Photograph a monument or wild place (P)', l => nk(l.postcards) >= 1],
  ['pcall', '📸 Postcards from Bharat', 'Every postcard, India from space and the Moon included', l => nk(l.postcards) >= POSTCARDS.length],
  ['m5', '🏛 Heritage walker', '5 monument stamps', l => nk(l.monuments) >= 5],
  ['m10', '🏰 Monument Trail', 'Every monument and wild place (' + MONUMENTS.length + ')', l => nk(l.monuments) >= MONUMENTS.length],
  ['wonders', '🕌 Mughal glory', 'Taj Mahal, Red Fort and Charminar', l => hasMon(l, ['Taj Mahal', 'Red Fort', 'Charminar'])],
  ['raj', '🐪 Rangilo Rajasthan', 'Hawa Mahal or Jaisalmer Fort', l => hasMon(l, ['Hawa Mahal']) || hasMon(l, ['Jaisalmer Fort'])],
  ['south', '🌴 Dakshin darshan', 'Rameshwaram, Meenakshi Temple and Hampi', l => (l.stamps || {})[11] && hasMon(l, ['Meenakshi Temple', 'Hampi'])],
  ['coast', '🌊 Sagar tat', 'Somnath, Nageshwar and the Gateway of India', l => (l.stamps || {})[1] && (l.stamps || {})[10] && hasMon(l, ['Gateway of India'])],
  ['tasks5', '✅ Seva', 'Finish 5 site tasks', l => nk(l.siteTasks) >= 5],
  ['tasks20', '🏅 Karma yogi', 'Finish every site task (' + SITES.length + ')', l => nk(l.siteTasks) >= SITES.length],
  ['safari1', '📷 First click', 'Photograph a wild animal', l => nk(l.album) >= 1],
  ['safari4', '🦚 Jungle safari', 'Photograph 4 animals', l => nk(l.album) >= 4],
  ['safari8', '🐅 Wildlife of India', 'Photograph every wild animal (' + WILD.length + ')', l => nk(l.album) >= WILD.length],
  ['thali5', '🍛 Foodie', 'Taste 5 thali dishes', l => nk(l.thali) >= 5],
  ['thali', '🍽 Bharat thali', 'Taste every dish (' + THALI.length + ')', l => nk(l.thali) >= THALI.length],
  ['utsav1', '🪔 One of the family', 'Take part in a festival at a holy place', l => utsDone().length >= 1],
  ['utsav6', '🥁 Follow the drums', 'Take part in 6 festivals at holy places', l => utsDone().length >= 6],
  ['utsavall', '🛕 A year of festivals', 'Take part in the 12 temple festivals (Rath Yatra to Phoolon ki Holi)', l => utsDone().filter(k => !UTS[k].plus).length >= 12],
  ['utsavfaith', '🤝 One big family', 'Take part in a festival of every faith in the game (7)', l => utsFaiths().size >= 7],
  ['utsavevery', '🇮🇳 Every festival', 'Take part in all 28 festivals', l => utsDone().length >= nk(UTS)],
  ['utsavkin', '🪘 Guest of eight peoples', 'Take part in the 8 tribal festivals (Hornbill to Medaram)', l => utsDone().filter(k => UTS[k].tribe).length >= 8],
  ['khel4', '🏅 Khel khel mein', 'Finish gully cricket, kabaddi, the sky steps and a chai shift', l => ['cricket', 'kabaddi', 'sky', 'chai'].every(id => Object.keys(l.fun || {}).some(k => k.endsWith('|' + id)))],
  ['khelwin', '🏏 Gully champion', 'Win 5 gully cricket chases', l => (((l.khel || {}).win || {}).cricket || 0) >= 5],
  ['khelkab', '🤼 One breath', 'Win 5 kabaddi matches', l => (((l.khel || {}).win || {}).kabaddi || 0) >= 5],
  ['khelsky', '🪜 Head in the clouds', 'Ring the bell on 5 different sky steps', l => nk(((l.khel || {}).best || {}).sky) >= 5],
  ['khelchai', '🫖 Ek cutting!', 'Serve 100 cups of chai', l => (((l.khel || {}).chai || {}).cups || 0) >= 100],
  ['khelstall', '🏮 The best stall in town', 'Get everything for your chai stall', l => nk(((l.khel || {}).chai || {}).up) >= 5],
  ['fest2', '🎉 Utsav', 'Celebrate 2 festivals', l => nk(l.fests) >= 2],
  ['fest4', '🎆 Saal bhar ke tyohar', 'Celebrate 4 festivals', l => nk(l.fests) >= 4],
  ['km5k', '🧭 Bharat bhraman', 'Travel 5,000 km on the map', l => (l.miles || 0) >= 5000],
  ['rail1', '🚆 Rail yatri', 'Arrive somewhere by express train', l => ((l.journeys || {}).train || 0) >= 1],
  ['rail5', '🚂 Bharatiya Rail', 'Five train journeys', l => ((l.journeys || {}).train || 0) >= 5],
  ['fly3', '🦅 Udaan', 'Fly in to three worlds', l => ((l.journeys || {}).flyin || 0) >= 3],
  ['daily3', '📅 Niyam', 'Open 3 Daily 3 chests', l => (l.dailyDone || 0) >= 3],
  ['streak3', '🔥 Teen din', 'A 3-day streak of Daily 3', l => ((l.streak || {}).best || 0) >= 3],
  ['streak7', '🔥 Saptah', 'A 7-day streak of Daily 3', l => ((l.streak || {}).best || 0) >= 7],
  ['khoj1', '🧰 Khazana', 'Open a treasure chest (Khazana Khoj)', l => ((l.khoj || {}).chests || 0) >= 1],
  ['khoj5', '🗺 Khoji', 'Open 5 treasure chests', l => ((l.khoj || {}).chests || 0) >= 5],
  ['jj8', '📔 Naturalist', '8 pages in the Jungle Journal', l => nk(l.jj) >= 8],
  ['jj3s', '🌟 Wildlife photographer', '5 three-star pictures in the Jungle Journal', l => Object.values(l.jj || {}).filter(v => v >= 3).length >= 5],
  ['vijay1', '🏰 Pehli vijay', 'Capture a fort in Bharat Vijay', l => ((l.vijay || {}).caps || 0) >= 1],
  ['vijay10', '⚔️ Senapati', 'Capture 10 forts', l => ((l.vijay || {}).caps || 0) >= 10],
  ['vijayWin', '👑 Samrat', 'Your club tops a week of Bharat Vijay', l => ((l.vijay || {}).wins || 0) >= 1],
  ['puz3', '🧩 Naksha', 'Earn ★★★ in the India puzzle', l => ((l.puz || {}).best || 0) >= 3],
  ['puzall', '🇮🇳 Bharat ka naksha', 'Place every state and UT in the India puzzle', l => nk((l.puz || {}).got) >= IMAP.labels.length],
  ['feed1', '📱 First post', 'Post a photo to the Yatra feed (P, then I)', l => !!(l.feed && (l.feed.seq || 0) >= 1)],
  ['feed500', '📱 Local guide', '500 followers on the Yatra feed', l => !!l.feed && feedFollowers(l.feed, Date.now()) >= 500],
  ['wt3', '🪂 Cool head', 'Recover from 3 wing collapses', l => ((l.trouble || {}).recovered || 0) >= 3],
  ['wtres', '🪂 Silk saves lives', 'Throw your reserve and walk away', l => ((l.trouble || {}).reserves || 0) >= 1],
  ['enc5', '🧭 Things happen', 'Finish 5 random encounters', l => Object.values(l.enc || {}).reduce((a, b) => a + b, 0) >= 5],
  ['year', '🗓 A year in India', 'Every migration, festival and monsoon wonder: geese, falcons, flamingos, Onam, the balloons, Hemis, visarjan, Kumbh, the reverse waterfall', l => YEAR.every(S => (l.year || {})[S.id])],
  ['cliff', '🌊 Sea cliff pilot', 'Soar the Varkala cliff for two minutes on the sea breeze, then land on the beach below', l => !!(l.coast && l.coast.soar && l.coast.beach)],
  ['exped', '🏔 Bir to Leh', 'Finish the expedition: Bir to Leh on foot and under your wing', l => !!(l.exped && l.exped.done)],
  ['tree', '🌲 Stay clipped in', 'Come down in a pine and wait for the rope', l => (l.trees || 0) >= 1],
  ['accpod', '🎯 On the podium', 'Finish an Accuracy League season in the top three', l => !!(l.acc && l.acc.best && l.acc.best <= 3)],
  ['openwin', '🏆 Champion of the Bir Open', 'Win a competition week', l => !!(l.comp && l.comp.best === 1)],
  ['encall', '🌏 Seen it all', 'One of every encounter: trekker, baraat, kites, vultures, Vikram', l => ENC_KINDS.every(k => (l.enc || {})[k])],
  ['xcgoal', '🏁 Goal!', 'Reach goal on an XC League task', l => nk(l.xc && l.xc.goal) >= 1],
  ['xc5', '🏁 League regular', 'Make goal on 5 different days', l => nk(l.xc && l.xc.goal) >= 5],
  ['gear3', '🛒 Kitted out', 'Own 3 pieces of gear from the shop', l => nk(l.gear) >= 3],
  ['story5', '📖 Halfway there', 'Finish 5 chapters of the story', l => nk(l.story && l.story.done) >= 5],
  ['storyall', '📖 Wings over Bir', 'Finish the story: make goal at the Billing Open', l => nk(l.story && l.story.done) >= STORY.length],
  ['lang5', '🗣 Bahubhashi', 'Learn 5 greetings in the Bhasha phrasebook', l => nk(l.learn && l.learn.lang) >= 5],
  ['langall', '🗣 Anekta mein ekta', 'Every language in the phrasebook (' + LANGS.length + ')', l => nk(l.learn && l.learn.lang) >= LANGS.length],
  ['states10', '🪪 Rajya yatri', '10 Rajya stamps', l => nk(l.learn && l.learn.states) >= 10],
  ['statesall', '🪪 Bharat darshan', 'Every state and territory you can fly (' + STATES.length + ')', l => nk(l.learn && l.learn.states) >= STATES.length],
  ['trail1', '🧭 Trailblazer', 'Finish a Gyaan trail', l => nk(l.learn && l.learn.trailDone) >= 1],
  ['trailall', '🧭 Every road in Bharat', 'Finish all ' + TRAILS.length + ' trails', l => nk(l.learn && l.learn.trailDone) >= TRAILS.length],
  ['post5', '✉ Dakiya', 'Deliver 5 letters', l => ((l.learn || {}).posted || 0) >= 5],
  ['crops', '🌾 Kisan', 'Spot every crop (' + CROPS.length + ')', l => nk(l.learn && l.learn.crops) >= CROPS.length],
  ['craft5', '🧵 Kala premi', 'See 5 crafts', l => nk(l.learn && l.learn.crafts) >= 5],
  ['craft12', '🧵 Haath ka hunar', 'See 12 crafts', l => nk(l.learn && l.learn.crafts) >= 12],
  ['stars', '✨ Taaron ki Udaan', 'Name every star group (' + STARS.length + ')', l => nk(l.learn && l.learn.stars) >= STARS.length],
  ['kalam', '📓 Kalam\'s notebook', 'Fill every page (' + KALAM.length + ')', l => nk(l.learn && l.learn.kalam) >= KALAM.length],
  ['peh10', '🧩 Pehchaan', 'Name 10 places right', l => ((l.learn || {}).pehchaan || {}).right >= 10],
  ['ant8', '🎶 Antakshari', 'A chain of 8 in place Antakshari', l => ((l.learn || {}).ant || {}).best >= 8],
  ['ch3', '🎯 Challenge accepted', 'Finish 3 weekly photo challenges', l => !!l.feed && (l.feed.chDone || 0) >= 3],
];
function todayKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function outfitOpen(o) { return !o.need || !!(logbook.ach || {})[o.need]; }
function checkAch() {
  logbook.ach = logbook.ach || {};
  const got = [];
  for (const a of ACH) if (!logbook.ach[a[0]] && a[3](logbook)) { logbook.ach[a[0]] = new Date().toLocaleDateString('en-IN'); got.push(a); }
  if (got.length) { saveLog(logbook); toast('🏆 ' + got.map(a => a[1]).join(' · '), got.map(a => a[2]).join(' · ')); }
}
function toast(title, sub) {
  const ban = document.getElementById('banner'); if (!ban) return;
  ban.innerHTML = '<b>' + esc(title) + '</b><small>' + esc(sub) + '</small>'; ban.className = 'on low'; game.bannerHold && game.bannerHold(5);
}
function collect(ev) {
  if (typeof storyEvent === 'function') storyEvent(ev);   // the story listens to every event (story.js)
  if (ev.startsWith('learnq|')) { repEvent(logbook, 'quiz', /Sahi!/.test(ev)); d3Collect('quiz'); saveLog(logbook); checkAch(); return; }
  if (ev.startsWith('learn|')) { const [, t, l] = ev.split('|'); saveLog(logbook); toast(t, l || ''); checkAch(); return; }   // the Gyaan games (learn.js)
  if (ev.startsWith('raaz:')) {   // the missions (raaz.js)
    const [, what, i, n, c] = ev.split(':'); saveLog(logbook); const M = RAAZ[+i], K = M && RAAZ_BOOKS[raazB(+i)], nx = M ? raazNext(raazB(+i)) : -1;
    if (what === 'start') raazBanner(M.icon + ' ' + M.title, 'Mission ' + raazNo(+i) + ' of ' + raazOf(raazB(+i)).length + ' · ' + K.title);
    if (what === 'done') { raazBanner('Mission complete ' + '★'.repeat(+n) + '☆'.repeat(3 - n), M.title + ' · ◉ ' + c + (nx < 0 ? ' · ' + K.end : ' · next: ' + RAAZ[nx].title + ' (phone, Missions)')); sfx('ok');
      setTimeout(() => toast(K.icon + ' ' + K.page + ' ' + raazNo(+i) + ' · ' + M.page[0], M.page[1]), 5200); setTimeout(checkAch, 11500); }   // one after the other: the stars, the page, the trophies
    return;
  }
  const [type, v] = ev.split(':'), when = new Date().toLocaleDateString('en-IN');
  if (type === 'xc' && xc.result && (v === 'goal' || v === 'out')) {   // the XC league (xc.js): your day's result, and the board
    const X = logbook.xc || (logbook.xc = { goal: {}, best: {}, flown: 0 }), R = xc.result; X.flown++;
    if (R.ms) { if (!X.goal[R.day] || R.ms < X.goal[R.day]) X.goal[R.day] = R.ms; if (!R.comp && typeof mpSendSoon === 'function' && mp.me) mpSendSoon({ t: 'xc', day: R.day, ms: R.ms, run: X.share && typeof flogRun === 'function' ? flogRun() || undefined : undefined }); }   // your run goes too, only if you share runs   // a Bir Open goal counts for the wing ladder, but stays off the day's board
    X.best[R.day] = Math.max(X.best[R.day] || 0, R.pts);
    if (run.on) run.coins += R.ms ? 40 : Math.round(R.pts / 60);
    if (R.comp && !R.compDone) {   // the Bir Open (comp.js): the task goes into your week
      R.compDone = true;
      const S = compRecord(logbook, R.pts), C = compOf(logbook);
      const prize = S.final ? [0, 300, 200, 120][S.place] || 40 : 0;
      if (run.on) run.coins += prize;
      C.last = { task: S.task, final: S.final, place: S.place, pts: R.pts, week: S.week, prize };
      toast('🏆 Bir Open · ' + (S.final ? 'week ' + S.week + ' final: ' : 'task ' + S.task + ': ') + ordinal(S.place) + ' of ' + S.table.length,
        R.pts + ' points' + (prize ? ' · ◉ ' + prize + ' prize' : '') + ' · Phone › XC League for the standings');
    }
  }
  if (type === 'tandem' && v === 'done' && tandem.result) {   // a tandem flight (tandem.js): the fare, the tip, the passenger's verdict
    const T = logbook.tandem || (logbook.tandem = { flights: 0, stars: 0, coins: 0, best: 0, regulars: {}, n: 0 }), R = tandem.result, P = tandem.pax;
    T.flights++; T.n++; T.stars += R.stars; T.coins += R.fare + R.tip; T.best = Math.max(T.best, R.stars);
    if (R.stars >= 4) T.regulars[P.name + ' · ' + P.from] = (T.regulars[P.name + ' · ' + P.from] || 0) + 1;
    T.last = { name: P.name, from: P.from, type: P.type, stars: R.stars, fare: R.fare, tip: R.tip, lines: R.lines };
    if (run.on) run.coins += R.fare + R.tip;
    toast('👥 ' + P.name + ': ' + '★'.repeat(R.stars) + '☆'.repeat(5 - R.stars), R.fare ? '◉ ' + R.fare + ' fare' + (R.tip ? ' + ◉ ' + R.tip + ' tip' : '') + ' · Phone › Tandem for the details' : R.lines[0]);
  }
  if (type === 'school' && school.result && (v === 'pass' || v === 'fail')) {   // a lesson with Tara (school.js): stars, the next lesson, the certificate
    const S = schoolOf(logbook), R = school.result, L = SCHOOL[R.i];
    S.last = { i: R.i, pass: R.pass, stars: R.stars, lines: R.lines, weather: R.weather };
    if (R.pass) {
      const first = !S.best[L.id], cert = !S.cert && SCHOOL.every(q => q.id === L.id || S.best[q.id]);
      S.best[L.id] = Math.max(S.best[L.id] || 0, R.stars); S.passes++;
      const coins = (first ? L.coins : 0) + (cert ? SCHOOL_CERT_COINS : 0);
      if (cert) S.cert = when;
      if (run.on) run.coins += coins;
      toast('🎓 ' + L.title + ' ' + '★'.repeat(R.stars) + '☆'.repeat(3 - R.stars), (coins ? '◉ ' + coins + ' · ' : '') + (cert ? 'Tara\'s school certificate!' : R.i + 1 < SCHOOL.length ? 'Next lesson: ' + SCHOOL[R.i + 1].title : 'All ' + SCHOOL.length + ' lessons passed'));
    } else { if (!R.weather) S.fails++; toast('🎓 Not passed: ' + L.title, R.lines[0]); }
  }
  if (type === 'hike' && hike.result && (v === 'done' || v === 'out') && hike.result.route === 'leh') {   // the expedition to Leh (hike.js)
    const H = expOf(logbook), R = hike.result; H.tries++;
    H.last = { pass: R.pass, stars: R.stars, total: R.total, lines: R.lines, when };
    if (R.pass) {
      const coins = H.done ? EXP_COINS_AGAIN : EXP_COINS;
      H.done++; H.stars = Math.max(H.stars, R.stars); if (!H.best || R.total < H.best) H.best = R.total;
      if (run.on) run.coins += coins;
      toast('🏔 Leh! ' + '★'.repeat(R.stars) + '☆'.repeat(3 - R.stars), '⏱ ' + hikeDur(R.total) + ' · ◉ ' + coins + ' · Phone › Hike & fly for the details');
    } else toast('🏔 The expedition is over', R.lines[0]);
  } else if (type === 'hike' && hike.result && (v === 'done' || v === 'out')) {   // a hike and fly to Manali (hike.js): your time, the stars, the coins
    const H = hikeOf(logbook), R = hike.result; H.tries++;
    H.last = { pass: R.pass, stars: R.stars, total: R.total, lines: R.lines, when };
    if (R.pass) {
      const coins = H.done ? HIKE_COINS_AGAIN : HIKE_COINS;
      H.done++; H.stars = Math.max(H.stars, R.stars); if (!H.best || R.total < H.best) H.best = R.total;
      if (run.on) run.coins += coins;
      toast('🏕 Manali! ' + '★'.repeat(R.stars) + '☆'.repeat(3 - R.stars), '⏱ ' + hikeDur(R.total) + ' · ◉ ' + coins + ' · Phone › Hike & fly for the details');
    } else toast('🏕 The hike is over', R.lines[0]);
  }
  if (type === 'hike' && v === 'pass') toast('🏕 Bhubu Jot ✓', 'Through the gate: Manali is up the valley');
  if (type === 'hike' && (v === 'leg' || v === 'stop') && hike.on) { const L = EXP_LEGS[hike.leg - 1], N = EXP_LEGS[hike.leg]; if (L && N) toast((v === 'stop' ? '🏘 ' : '⛳ ') + L.name + ' ✓', (v === 'stop' ? 'Restocked · ' : 'Through the gate · ') + 'next: ' + N.name); }
  if (type === 'hike' && v === 'abandon') toast('🏕 The hike stopped', 'Another task started. Hike & fly is in the phone');
  if (type === 'school' && v === 'abandon') toast('🎓 The lesson stopped', 'Start it again from the phone: Flight school');
  if (type === 'tandem' && v === 'abandon') toast('👥 The tandem flight was cut short', 'No fare: your passenger was taken back to Billing');
  if (type === 'thali') { logbook.thali = logbook.thali || {}; logbook.thali[v] = logbook.thali[v] || when; }
  if (type === 'album') { logbook.album = logbook.album || {}; logbook.album[v] = logbook.album[v] || when; }
  if (type === 'train' || type === 'flyin') { logbook.journeys = logbook.journeys || {}; logbook.journeys[type] = (logbook.journeys[type] || 0) + 1; }
  if (type === 'arrive') { const [w, km] = v.split(',').map(Number); logbook.miles = (logbook.miles || 0) + km; if (logbook.world !== w) { logbook.world = w; trailAdd(w); } saveLog(logbook); const W = WORLDS[w], ban = document.getElementById('banner'); ban.innerHTML = '<b>' + esc(W.name) + '</b><small>' + esc(W.sub) + '</small>'; ban.className = 'on'; game.bannerHold && game.bannerHold(4); checkAch(); }
  if (type === 'coast') { const C = logbook.coast || (logbook.coast = { beach: 0, soar: 0 }); if (v === 'beach') { C.beach++; if (C.beach === 1) toast('🏖️ Beach landing', 'Down on the sand under the Varkala cliff'); } if (v === 'soar') { C.soar++; if (C.soar === 1) toast('🌊 Cliff soaring', 'Two minutes on the sea breeze at Varkala'); } }
  if (type === 'scan') { logbook.scans = logbook.scans || {}; logbook.scans[v] = logbook.scans[v] || when; }
  if (type === 'card') { logbook.postcards = logbook.postcards || {}; logbook.postcards[v] = logbook.postcards[v] || when; }
  if (type === 'enc') { logbook.enc = logbook.enc || {}; logbook.enc[v] = (logbook.enc[v] || 0) + 1; }
  if (type === 'fest') { logbook.fests = logbook.fests || {}; logbook.fests[v] = logbook.fests[v] || when; }
  if (type === 'year') { logbook.year = logbook.year || {}; const first = !logbook.year[v]; logbook.year[v] = logbook.year[v] || when; const S = YEAR.find(q => q.id === v); if (first && S) toast(S.icon + ' ' + S.name, S.done + ' · ' + nk(logbook.year) + ' / ' + YEAR.length + ' of the year'); }
  if (type === 'khoj') { const K = logbook.khoj || (logbook.khoj = { found: 0, chests: 0 }); if (v === 'found') K.found++; if (v === 'chest') { K.chests++; toast('🧰 Treasure chest! ◉ ' + KHOJ_CHEST, 'Hunt ' + K.chests + ' done · start another from the phone: 🎯 Play'); } }
  if (type === 'vijay') { const [w, nw] = v.split(','), F = vjFortOf(+w), c = vjMyClub(); toast('🏰 ' + (F ? F.P.name : '') + ' is ' + vjClubName(c) + '\'s!', nw ? 'You fly for ' + vjClubName(c) + ' · change club in Play › Bharat Vijay' : '◉ ' + VJ_COINS + ' · hold it: other clubs will try to take it back'); }
  if (type === 'rest') toast('🧃 ' + v + ' minutes of flying', 'Time for a break? Land, stretch and drink some water · set in Play › Parent report');
  repEvent(logbook, type, v);
  d3Collect(type);
  saveLog(logbook); checkAch();
}
// Daily 3 (play.js): count the event; a task done pays coins, all three open the chest and keep the streak
function d3Collect(type) {
  const r = d3Event(logbook, type); if (!r.coins) return;
  const eb = logbook.endless || (logbook.endless = { best: 0, coins: 0, km: 0, combo: 0 }); eb.coins += r.coins;
  if (r.chest) toast('🎁 Daily 3 chest! 🔥 ' + r.streak + (r.streak === 1 ? ' day' : ' days') + ' in a row', '+' + r.coins + ' coins · come back tomorrow for three more');
  else toast('📅 Daily 3 · ' + r.lines.join(' · '), '+' + r.coins + ' coins');
}
// festivals (bharat.js FEST_CAL): today's, the next ones, and those you have joined in
function festHTML(all) {
  const now = new Date(), fe = logbook.fests || {}, today = festToday(now), nx = festNext(now, all ? FEST_CAL.length : 3), dm = d => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const now1 = today.length ? '<p class="sub">🎉 Today in India: ' + today.map(F => F[2] + ' ' + esc(F[1]) + ' · ' + esc(F[4])).join(' · ') + '</p>' : '';
  if (!all) return now1;
  return '<h3>🎉 Festivals · ' + nk(fe) + ' joined in</h3>' + now1 + '<p class="sub">They come on their real days, where they are really kept: be there to join in.</p><ul class="passport">' +
    nx.map(([F, a, b]) => { const got = fe[F[0]]; return '<li class="' + (got ? 'got' : 'open') + '"><i>' + F[2] + '</i><b>' + esc(F[1]) + '</b><small>' + (a <= now ? 'on now' : dm(a)) + (b - a > 86400000 ? ' – ' + dm(b) : '') + ' · ' + esc(F[4]) + (F[3] < 0 ? ' · not in the game yet' : '') + (got ? ' · ✓ ' + esc(got) : '') + '</small></li>'; }).join('') + '</ul>';
}
function d3HTML() {
  const D = d3Of(logbook), n = d3Streak(logbook, new Date()), best = (logbook.streak || {}).best || 0;
  return '<h3>📅 Daily 3 · ' + (D.chest ? 'chest opened ✓' : D.t.filter((ti, k) => D.n[k] >= D3[ti][2]).length + ' / 3') + '</h3><p class="sub">🔥 ' + n + (n === 1 ? ' day' : ' days') + ' in a row' + (best > n ? ' · best ' + best : '') + ' · ◉ ' + D3_COIN + ' a task, a chest for all three</p><ul class="passport d3">' +
    D.t.map((ti, k) => { const T = D3[ti], ok = D.n[k] >= T[2]; return '<li class="' + (ok ? 'got' : 'open') + '"><i>' + (ok ? '✓' : T[3]) + '</i><b>' + esc(T[0]) + '</b><small>' + (ok ? 'done' : Math.min(D.n[k], T[2]) + ' / ' + T[2]) + '</small></li>'; }).join('') + '</ul>';
}
function extrasHTML(achOnly) {
  const al = logbook.album || {}, th = logbook.thali || {}, fe = logbook.fests || {}, ach = logbook.ach || {};
  if (achOnly) return '<h3>🏆 Achievements · ' + nk(ach) + ' / ' + ACH.length + '</h3><ul class="passport">' + ACH.map(a => '<li class="' + (ach[a[0]] ? 'got' : 'open') + '"><i>' + (ach[a[0]] ? '🏆' : '·') + '</i><b>' + esc(a[1]) + '</b><small>' + esc(a[2]) + (ach[a[0]] ? ' · ' + esc(ach[a[0]]) : '') + '</small></li>').join('') + '</ul>';
  return d3HTML() +
    festHTML(false) +
    '<h3>📷 Safari album · ' + nk(al) + ' / ' + WILD.length + '</h3><ul class="passport">' + WILD.map((w, i) => '<li class="' + (al[i] ? 'got' : 'open') + '"><i>' + (al[i] ? '📷' : '?') + '</i><b>' + esc(al[i] ? w[0] : '???') + '</b><small>' + esc(WORLDS[w[1]].name) + (al[i] ? ' · ' + esc(al[i]) : '') + '</small></li>').join('') + '</ul>' +
    '<h3>📸 Postcards · ' + nk(logbook.postcards || {}) + ' / ' + POSTCARDS.length + '</h3><p class="sub">Press P with the place in front of you, within about 3 km.</p><ul class="passport">' + POSTCARDS.map((n, i) => { const v = (logbook.postcards || {})[i]; return '<li class="' + (v ? 'got' : 'open') + '"><i>' + (v ? '📸' : '?') + '</i><b>' + esc(n) + '</b><small>' + (v ? esc(v) : 'not yet') + '</small></li>'; }).join('') + '</ul>' +
    '<h3>📡 Scanner log · ' + nk(logbook.scans || {}) + ' / ' + SCAN_IDS.length + '</h3><p class="sub">' + SCAN_IDS.map(id => (logbook.scans || {})[id] ? '✓ ' + esc(scanTitle(id)) : '· ?').join(' &nbsp; ') + '</p>' +
    '<h3>🍛 Bharat thali · ' + nk(th) + ' / ' + THALI.length + '</h3><p class="sub">' + THALI.map((t, i) => th[i] ? '✓ ' + esc(t) : '· ' + esc(WORLDS[i].name)).join(' &nbsp; ') + '</p>' +
    festHTML(true);
}
function stampMonument(m) { logbook.monuments = logbook.monuments || {}; if (!logbook.monuments[m]) { logbook.monuments[m] = new Date().toLocaleDateString('en-IN'); saveLog(logbook); } collect('mon:' + m); }
function stampJyotir(j) {
  logbook.stamps = logbook.stamps || {};
  if (!logbook.stamps[j]) { logbook.stamps[j] = new Date().toLocaleDateString('en-IN'); saveLog(logbook); }
  collect('stamp:' + j);
}
// ---- the scanner card: title, what it is, facts; X or the close button shuts it, it fades after 25 s
function scanTitle(id) {
  if (id.startsWith('ghat:')) return id.slice(5) + ' Ghat';
  if (id === 'house' || /^(an|wild|pp|tree):/.test(id)) { const t = SCAN[id][1].split('·').pop().trim(); return t.charAt(0).toUpperCase() + t.slice(1); }
  return id;
}
// ---- the scanner reads like a TV news report: a lower-third strip with the headline, and the story typed out word
// by word, one sentence at a time, read aloud (🔊 toggles the voice; remembered in the logbook) ----
const news = { el: null, timer: 0, sent: [], si: 0, wi: 0, spoken: true, typed: true, on: false, gen: 0 };
const voiceOn = () => logbook.scanVoice !== false;
let newsVoice = null;
function pickVoice() {
  if (newsVoice || !window.speechSynthesis) return newsVoice;
  const vs = speechSynthesis.getVoices();
  newsVoice = vs.find(v => /en[-_]IN/i.test(v.lang)) || vs.find(v => /^en[-_]GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
  return newsVoice;
}
if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => { newsVoice = null; pickVoice(); };
function speak(text, gen) {
  news.spoken = true;
  if (!voiceOn() || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(text.replace(/[\u{1F300}-\u{1FAFF}]/gu, ''));
  const v = pickVoice(); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-IN';
  u.rate = 1.0; u.pitch = 1.0;
  news.spoken = false; news.speakEnd = performance.now() + 1500 + text.split(' ').length * 450;   // never wait past this, even if the voice stalls
  u.onend = u.onerror = () => { if (gen === news.gen) news.spoken = true; };
  speechSynthesis.speak(u);
}
function newsTick(gen) {
  if (gen !== news.gen || !news.on) return;
  const line = news.el.querySelector('.news-line'), words = news.sent[news.si].split(' ');
  if (news.wi < words.length) {        // type the next word
    news.wi++;
    line.innerHTML = esc(words.slice(0, news.wi).join(' ')) + '<span class="caret">▍</span>';
    news.timer = setTimeout(() => newsTick(gen), 170 + Math.min(220, words[news.wi - 1].length * 28));
    return;
  }
  if (!news.spoken && performance.now() < news.speakEnd) { news.timer = setTimeout(() => newsTick(gen), 120); return; }   // let the voice finish the sentence
  if (news.si + 1 < news.sent.length) {   // next sentence after a beat
    news.timer = setTimeout(() => {
      if (gen !== news.gen) return;
      news.si++; news.wi = 0; news.el.querySelector('.news-count').textContent = (news.si + 1) + ' / ' + news.sent.length;
      speak(news.sent[news.si], gen); newsTick(gen);
    }, 900);
    return;
  }
  line.innerHTML = esc(news.sent[news.si]);
  news.timer = setTimeout(() => { if (gen === news.gen) scanClose(); }, 6000);
}
function scanShow(id, isNew) {
  const S = SCAN[id]; if (!S) return;
  let el = news.el || document.getElementById('scan');
  if (!el) { el = document.createElement('div'); el.id = 'scan'; document.body.appendChild(el); }
  news.el = el;
  const facts = (PLACE_NOTES[id] ? [PLACE_NOTES[id]] : []).concat(S.slice(2));
  news.sent = [scanTitle(id) + '.'].concat(facts); news.si = 0; news.wi = 0; news.gen++; news.on = true;
  const n = nk(logbook.scans || {}) + (isNew ? 1 : 0);
  el.innerHTML = '<div class="news-bar"><span class="news-live">📡 DARSHAK LIVE</span><b>' + S[0] + ' ' + esc(scanTitle(id)) + '</b><small>' + esc(S[1]) + '</small>' +
    (isNew ? '<em>NEW</em>' : '') + '<span class="news-count">1 / ' + news.sent.length + '</span>' +
    '<button data-v="1" aria-label="Voice">' + (voiceOn() ? '🔊' : '🔇') + '</button><button data-x="1" aria-label="Close">✕</button></div>' +
    '<div class="news-line"></div><div class="news-tick">Scanner log ' + n + ' / ' + SCAN_IDS.length + ' · X to close · 🔊 voice on/off</div>';
  el.querySelector('[data-x]').onclick = scanClose;
  el.querySelector('[data-v]').onclick = e => {
    logbook.scanVoice = !voiceOn(); saveLog(logbook); e.currentTarget.textContent = voiceOn() ? '🔊' : '🔇';
    if (!voiceOn() && window.speechSynthesis) { speechSynthesis.cancel(); news.spoken = true; }
  };
  el.className = 'on';
  clearTimeout(news.timer);
  if (window.speechSynthesis) speechSynthesis.cancel();
  speak(news.sent[0], news.gen); newsTick(news.gen);
}
function scanClose() {
  news.on = false; news.gen++; clearTimeout(news.timer);
  if (window.speechSynthesis) speechSynthesis.cancel();
  if (news.el) news.el.className = '';
}
function scanOpen() { return news.on; }
game.ui.scanTitle = scanTitle; game.ui.scanShow = scanShow; game.ui.scanClose = scanClose; game.ui.scanOpen = scanOpen;
game.ui.bharatScreen = bharatScreen; game.ui.collect = collect; game.ui.siteTaskDone = siteTaskDone; game.ui.stampMonument = stampMonument; game.ui.stampJyotir = stampJyotir;

// ---- Pilots of Bharat: mark your home, see who is flying, states compete, the weekly yatra ----
const MP_STATES = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Delhi', 'Jammu and Kashmir',
  'Ladakh', 'Puducherry', 'Chandigarh', 'Outside India'];
function indiaSVG(extra, cls) {
  return '<svg viewBox="0 0 620 600" class="india ' + (cls || '') + '">' + imapBase(false) + extra + '</svg>';
}
let homeDraft = null, homeName = null;
function homeScreen(after) {
  const me = mp.me || (mp.draftMe = mp.draftMe || { id: mpRand(12), token: mpRand(24), name: '', home: null });
  if (homeName === null) homeName = me.name || '';
  homeDraft = homeDraft || (me.home ? { ...me.home } : null);
  const pin = homeDraft ? (() => { const [x, y] = mapXY(homeDraft.lat, homeDraft.lon); return '<g class="homepin"><circle cx="' + x + '" cy="' + y + '" r="14" class="halo"/><circle cx="' + x + '" cy="' + y + '" r="6"/></g>'; })() : '';
  const keys = {
    back: () => { homeDraft = null; homeName = null; (after || titleScreen)(); },
    locate: () => {
      const st = document.getElementById('hmStatus');
      if (!navigator.geolocation) { st.textContent = 'Location is not available here — tap your home on the map instead.'; return; }
      st.textContent = 'Asking your browser for your location…';
      navigator.geolocation.getCurrentPosition(pos => {
        const lat = Math.round(pos.coords.latitude * 10) / 10, lon = Math.round(pos.coords.longitude * 10) / 10;   // rounded here, on your device
        homeDraft = { lat, lon, ...nearestCity(lat, lon) }; delete homeDraft.km; keep(); homeScreen(after);
      }, () => { st.textContent = 'Location was not shared — tap your home on the map instead.'; }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
    },
    login: () => { homeDraft = null; homeName = null; loginScreen(after); },
    save: () => {
      const st = document.getElementById('hmStatus');
      const nm = (document.getElementById('hmName').value || '').trim().slice(0, 18);
      const pwEl = document.getElementById('hmPass'), pw = pwEl ? pwEl.value : '';
      if (!nm) { st.textContent = 'Choose a pilot name first.'; return; }
      if (!homeDraft) { st.textContent = 'Mark your home on the map, or use your location.'; return; }
      if (pwEl && pw.length < 6) { st.textContent = 'Choose a password of at least 6 characters — it keeps your progress safe.'; return; }
      homeDraft.state = document.getElementById('hmState').value;
      const firstHome = !(mp.me && mp.me.home);
      me.name = nm; me.home = { lat: homeDraft.lat, lon: homeDraft.lon, city: homeDraft.city, state: homeDraft.state };
      mp.me = me; mpSave();
      logbook.homeSet = 1; saveLog(logbook); checkAch(); homeWorldSync();
      if (mp.ws) { mp.ws.onclose = null; mp.ws.close(); mp.ws = null; } mp.nextTry = 0;
      const done = () => { homeDraft = null; homeName = null; if (firstHome) goHome(true); else pilotsScreen(); };
      if (!pwEl) { mpConnect(); done(); return; }
      st.textContent = 'Creating your pilot…';
      if (!mpUrl()) { st.textContent = 'Saved on this device. Accounts need the pilots server — it is not configured here.'; setTimeout(done, 1500); return; }
      mpRegister(nm, pw, r => { if (r.ok) done(); else { const s2 = document.getElementById('hmStatus'); if (s2) s2.textContent = r.error; } });
      setTimeout(() => { const s2 = document.getElementById('hmStatus'); if (s2 && /Creating/.test(s2.textContent)) s2.textContent = 'The pilots server is not answering — your home is saved on this device; set a password later from Pilots of Bharat.'; }, 6000);
    },
  };
  const typed = homeName;
  const keep = () => { const el = document.getElementById('hmName'); if (el) homeName = el.value; };
  show('<div class="panel mapp pilots"><h2>🏠 Mark your home</h2>' +
    '<p class="sub">Other pilots see your <b>city and state</b> only — your home is rounded to about 10 km on this device before anything is sent.</p>' +
    '<div class="hmrow"><label>Pilot name <input id="hmName" maxlength="18" placeholder="e.g. Garud" autocomplete="username" value="' + esc(typed || '') + '"></label>' +
    (me.account ? '<span>🔒 account ' + esc(me.account) + '</span>' : '<label>Password <input id="hmPass" type="password" maxlength="128" placeholder="6+ characters" autocomplete="new-password"></label>') +
    '<button class="pill" data-act="locate">📍 Use my location</button></div>' +
    (me.account ? '' : '<p class="sub">Already a pilot on another device? <button class="pill" data-act="login">🔑 Log in</button></p>') +
    '<p class="sub">…or tap where you live on the map.</p>' + indiaSVG(pin, 'pick') +
    '<div class="hmrow"><span id="hmCity">' + (homeDraft ? '📍 ' + esc(homeDraft.city) : 'No home marked yet') + '</span>' +
    '<label>State <select id="hmState">' + MP_STATES.map(s => '<option' + (homeDraft && homeDraft.state === s ? ' selected' : '') + '>' + esc(s) + '</option>').join('') + '</select></label></div>' +
    '<p class="sub" id="hmStatus"></p>' +
    '<div class="btns"><button class="primary" data-act="save">Save and join the sky</button><button data-act="back">Back (Esc)</button></div></div>', keys);
  const svg = uiRoot.querySelector('svg.pick');
  svg.addEventListener('click', e => {
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(svg.getScreenCTM().inverse());
    const lat = Math.round((37 - q.y / 20) * 10) / 10, lon = Math.round((q.x / 20 + 67.5) * 10) / 10;
    keep(); homeDraft = { lat, lon, ...nearestCity(lat, lon) }; delete homeDraft.km; homeScreen(after);
  });
}
function loginScreen(after) {
  const keys = {
    back: () => homeScreen(after),
    go: () => {
      const n = document.getElementById('lgName').value.trim(), pw = document.getElementById('lgPass').value, st = document.getElementById('lgStatus');
      if (!n || !pw) { st.textContent = 'Enter your pilot name and password.'; return; }
      if (!mpUrl()) { st.textContent = 'The pilots server is not configured here.'; return; }
      st.textContent = 'Logging in…';
      mpLogin(n, pw, r => {
        if (!r.ok) { const s2 = document.getElementById('lgStatus'); if (s2) s2.textContent = r.error; return; }
        homeWorldSync(); toast('🔑 Welcome back, ' + r.name, r.home ? 'of ' + r.home.city : '');
        if (r.home) pilotsScreen(); else homeScreen(after);
      });
      setTimeout(() => { const s2 = document.getElementById('lgStatus'); if (s2 && /Logging/.test(s2.textContent)) s2.textContent = 'The pilots server is not answering.'; }, 6000);
    },
  };
  show('<div class="panel brief pilots"><h2>🔑 Log in</h2><p class="sub">Your logbook, home and places travelled come back on this device.</p>' +
    '<div class="hmrow"><label>Pilot name <input id="lgName" maxlength="18" autocomplete="username"></label><label>Password <input id="lgPass" type="password" maxlength="128" autocomplete="current-password"></label></div>' +
    '<p class="sub" id="lgStatus"></p><div class="btns"><button class="primary" data-act="go">Log in</button><button data-act="back">Back (Esc)</button></div></div>', keys);
  document.getElementById('lgPass').addEventListener('keydown', e => { if (e.key === 'Enter') keys.go(); });
}
function passwordScreen() {   // an existing pilot without an account: protect it with a password
  const keys = {
    back: pilotsScreen,
    go: () => {
      const pw = document.getElementById('pwNew').value, st = document.getElementById('pwStatus');
      if (pw.length < 6) { st.textContent = 'At least 6 characters.'; return; }
      st.textContent = 'Saving…';
      mpRegister(mp.me.name, pw, r => { if (r.ok) { toast('🔒 Progress protected', 'log in as ' + r.name + ' on any device'); pilotsScreen(); } else { const s2 = document.getElementById('pwStatus'); if (s2) s2.textContent = r.error + (/taken/.test(r.error) ? ' (change your name with ✏ edit)' : ''); } });
    },
  };
  show('<div class="panel brief pilots"><h2>🔒 Protect your progress</h2><p class="sub">Set a password for <b>' + esc(mp.me.name) + '</b>. Your logbook is then saved on the server and you can log in on any device.</p>' +
    '<div class="hmrow"><label>Password <input id="pwNew" type="password" maxlength="128" autocomplete="new-password"></label></div><p class="sub" id="pwStatus"></p>' +
    '<div class="btns"><button class="primary" data-act="go">Save password</button><button data-act="back">Back (Esc)</button></div></div>', keys);
}
let pilotsTab = 0, mpScreenRefresh = null;
function pilotsScreen() {
  if (!mp.me || !mp.me.home) {   // no home yet: mark one first. Back from there must leave, not loop through here into it again
    const wasF = fromFlight();
    if (wasF) flow.mode = 'pause';
    return homeScreen(() => mp.me && mp.me.home ? pilotsScreen() : wasF ? (hide(), flow.mode = 'flight') : titleScreen());
  }
  mpConnect();
  const wasFlight = fromFlight();   // a redraw (a tab, a room, a reply from the server) must still go back to the flight
  if (wasFlight) flow.mode = 'pause';
  const keys = { back: () => { mpScreenRefresh = null; if (wasFlight) { hide(); flow.mode = 'flight'; } else titleScreen(); }, home: () => { mpScreenRefresh = null; homeScreen(pilotsScreen); },
    pass: () => { mpScreenRefresh = null; passwordScreen(); }, gohome: () => { mpScreenRefresh = null; goHome(false); } };
  keys.go = keys.back;
  // map: home cities (bigger dot = more pilots), you, and who is in the sky right now
  const byCity = {};
  for (const h of mp.homes) { const key = h.city + '|' + h.lat + '|' + h.lon; (byCity[key] = byCity[key] || { ...h, n: 0, names: [] }).n++; byCity[key].names.push(h.name); }
  let pins = '';
  Object.values(byCity).forEach(c => { const [x, y] = mapXY(c.lat, c.lon); pins += '<g class="hp"><circle cx="' + x + '" cy="' + y + '" r="' + (4 + Math.min(10, c.n * 1.5)) + '"><title>' + esc(c.city + ' · ' + c.names.join(', ')) + '</title></circle></g>'; });
  const mh = mp.me.home, [mx, my] = mapXY(mh.lat, mh.lon);
  pins += '<g class="homepin"><circle cx="' + mx + '" cy="' + my + '" r="13" class="halo"/><circle cx="' + mx + '" cy="' + my + '" r="6"/><text x="' + (mx + 12) + '" y="' + (my - 8) + '">You · ' + esc(mh.city) + '</text></g>';
  const live = mp.pilots;
  WORLDS.forEach((w, i) => { const n = live.filter(p => p.world === w.name).length; if (!n) return; const [x, y] = mapXY(w.lat, w.lon); pins += '<g class="sky"><circle cx="' + x + '" cy="' + y + '" r="9"/><text x="' + (+x + 12) + '" y="' + (+y + 4) + '">🪂 ' + n + ' in ' + esc(w.name) + '</text></g>'; });
  // in the sky now: send a marigold, or go and fly beside them
  live.forEach((p, i) => {
    keys['g' + i] = () => mpSend({ t: 'greet', to: p.id, kind: 'marigold' });
    keys['f' + i] = () => { const wi = WORLDS.findIndex(w => w.name === p.world); mpScreenRefresh = null; if (wi >= 0) { travelWorld(wi); travelTo(g, run, p.x + 40, p.z - 40); game.snapCamera(); } };
  });
  const sky = live.length ? '<ul class="plist">' + live.map((p, i) => '<li><span class="pi">' + (p.m === 1 ? '🪂' : p.m === 2 ? '🏍' : '🚶') + '</span><span class="pt"><b>' + esc(p.name) + '</b><small>' + esc((p.city || '?') + ', ' + (p.state || '')) + ' · now in ' + esc(p.world || '?') + '</small></span>' +
    '<span class="pa"><button class="pill" data-act="g' + i + '">🌼 Marigold</button><button class="pill" data-act="f' + i + '">✈ Fly beside</button></span></li>').join('') + '</ul>'
    : '<p class="sub">' + (mp.on ? 'Nobody else is in the sky right now — invite a friend!' : 'Not connected to the pilots server' + (mp.url ? ' (' + esc(mp.url) + ')' : ' — no server configured') + '. Your home is saved and will appear when you connect.') + '</p>';
  // homes list: fly to the nearest world to a pilot's home city
  const homesList = mp.homes.filter(h => h.id !== (mp.you && mp.you.id)).slice(0, 30);
  homesList.forEach((h, i) => {
    keys['h' + i] = () => { let bi = 0, bd = 1e9; WORLDS.forEach((w, k) => { const d = kmBetween(h, w); if (d < bd) { bd = d; bi = k; } }); mpScreenRefresh = null; journeyPicker(bi); };
    keys['hg' + i] = () => mpSend({ t: 'greet', to: h.id, kind: 'namaste' });
  });
  const homes = homesList.length ? '<h3>Visit a pilot\'s home ground</h3><ul class="plist">' + homesList.map((h, i) => '<li><span class="pi">🏠</span><span class="pt"><b>' + esc(h.name) + '</b><small>' + esc(h.city + ', ' + h.state) + ' · ' + Math.round(h.km).toLocaleString('en-IN') + ' km flown · 🌼 ' + h.flowers + '</small></span>' +
    '<span class="pa"><button class="pill" data-act="hg' + i + '">🙏 Namaste</button><button class="pill" data-act="h' + i + '">🧭 Visit</button></span></li>').join('') + '</ul>' : '';
  const st = mp.board.states.map((s, i) => '<tr' + (s.state === mh.state ? ' class="mine"' : '') + '><td>' + (i + 1) + '</td><td>' + esc(s.state) + '</td><td>' + s.pilots + '</td><td>' + s.km.toLocaleString('en-IN') + '</td><td>' + s.places + '</td><td>' + s.scans + '</td><td><b>' + s.score.toLocaleString('en-IN') + '</b></td></tr>').join('');
  const top = mp.board.pilots.map((p, i) => '<tr' + (mp.you && p.id === mp.you.id ? ' class="mine"' : '') + '><td>' + (i + 1) + '</td><td>' + esc(p.name) + '</td><td>' + esc(p.state || '') + '</td><td>' + Math.round(p.km).toLocaleString('en-IN') + '</td><td>' + p.places + '</td><td>🌼 ' + p.flowers + '</td></tr>').join('');
  const wk = weekNow(), route = yatraRoute(wk) || [], myBest = (logbook.weekly || {})[wk];
  const wtop = (mp.weekTop || []).map((r, i) => '<tr' + (mp.you && r.id === mp.you.id ? ' class="mine"' : '') + '><td>' + (i + 1) + '</td><td>' + esc(r.name) + '</td><td>' + esc(r.state || '') + '</td><td><b>' + fmtMs(r.ms) + '</b></td></tr>').join('');
  keys.wfly = () => { mpScreenRefresh = null; travelWorld(0); if (route[0]) { travelTo(g, run, route[0].x, route[0].z - 1500); game.snapCamera(); } };
  // my yatra: the trail from home, in order, drawn on the map with numbered stops
  const trail = logbook.trail || [];
  let tsvg = '';
  if (trail.length) {
    const pts = trail.map(s => mapXY(s.lat, s.lon));
    tsvg += '<polyline class="trail" points="' + pts.map(p => p.join(',')).join(' ') + '"/>';
    for (let k = 1; k < pts.length; k++) {   // an arrow head halfway along each leg
      const [ax, ay] = pts[k - 1].map(Number), [bx, by] = pts[k].map(Number), mx = (ax + bx) / 2, my2 = (ay + by) / 2, an = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
      if (Math.hypot(bx - ax, by - ay) > 14) tsvg += '<path class="tarrow" d="M6,0 L-5,-5 L-5,5 Z" transform="translate(' + mx.toFixed(1) + ',' + my2.toFixed(1) + ') rotate(' + an.toFixed(0) + ')"/>';
    }
    pts.forEach((p, k) => { tsvg += '<g class="tstop' + (trail[k].home ? ' home' : '') + '"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (trail[k].home ? 7 : 5) + '"/><text x="' + (+p[0] + 8) + '" y="' + (+p[1] - 6) + '">' + (trail[k].home ? '🏠' : k) + '</text></g>'; });
  }
  let tkm = 0; for (let k = 1; k < trail.length; k++) tkm += kmBetween(trail[k - 1], trail[k]);
  const tlist = trail.length ? '<p class="route trailrow">' + trail.map((s, k) => '<span' + (s.home ? ' class="h"' : '') + '>' + (s.home ? '🏠 ' : k + '. ') + esc(s.n) + '</span>').join(' → ') + '</p>' +
    '<p class="sub">' + (trail.length - 1) + ' journeys · ' + Math.round(tkm).toLocaleString('en-IN') + ' km across India' + (trail.length ? ' · since ' + new Date(trail[0].t).toLocaleDateString('en-IN') : '') + '</p>'
    : '<p class="sub">Your trail starts at home. Travel anywhere from the Bharat map (Y) and every journey is drawn here.</p>';
  // fly together: a room code, made here or typed in from a friend; the only talk is the radio signals
  keys.rmake = () => { mpRoomSet(roomMake()); pilotsScreen(); };
  keys.rjoin = () => { const el = document.getElementById('roomIn'), c = roomNorm(el && el.value); if (!c) { const st = document.getElementById('roomSt'); if (st) st.textContent = 'A room code is 4 letters and numbers, like K7QX'; return; } mpRoomSet(c); pilotsScreen(); };
  keys.rleave = () => { mpRoomSet(''); pilotsScreen(); };
  const mates = live.filter(p => p.mate);
  const roomHtml = '<h3>🤝 Fly together</h3>' + (mp.room
    ? '<p class="sub">You are in room <b class="roomcode">' + mp.room + '</b>. Give the code to friends: they type it here. Room mates are marked 🤝 in the sky and listed on your screen, wherever they fly.</p>' +
      (mates.length ? '<ul class="plist">' + mates.map(p => '<li><span class="pi">🤝</span><span class="pt"><b>' + esc(p.name) + '</b><small>now in ' + esc(p.world || '?') + '</small></span></li>').join('') + '</ul>' : '<p class="sub">Nobody else is in the room right now.</p>') +
      '<p class="sub">📻 Radio signals (keys 1–8 in flight, or the strip on screen): ' + SIGNALS.map((S, i) => (i + 1) + ' ' + S[0] + ' ' + S[1]).join(' · ') + '. There is no typed chat.</p>' +
      '<div class="btns"><button data-act="rleave">Leave the room</button></div>'
    : '<p class="sub">Make a room and pass its code to friends, or type a friend\'s code. You see each other first, and talk with radio signals only.</p>' +
      '<div class="hmrow"><button class="primary" data-act="rmake">Make a room</button><label>or join <input id="roomIn" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="K7QX" style="width:6em;text-transform:uppercase"></label><button data-act="rjoin">Join</button></div><p class="sub" id="roomSt"></p>');
  // teams: your club, from a fixed list
  const myClub = mp.you && Number.isInteger(mp.you.club) ? mp.you.club : -1;
  CLUBS.forEach((c, i) => { keys['cl' + i] = () => mpSendSoon({ t: 'club', c: i }); });
  keys.clx = () => mpSendSoon({ t: 'club', c: -1 });
  const cb = ((mp.board && mp.board.clubs) || []).map((c, i) => '<tr' + (c.club === myClub ? ' class="mine"' : '') + '><td>' + (i + 1) + '</td><td>' + esc(c.name) + '</td><td>' + c.pilots + '</td><td>' + c.km.toLocaleString('en-IN') + '</td><td>' + c.places + '</td><td><b>' + c.score.toLocaleString('en-IN') + '</b></td></tr>').join('');
  const clubHtml = '<h3>Clubs</h3><p class="sub">' + (myClub >= 0 ? 'You fly for <b>' + esc(CLUBS[myClub]) + '</b>. <button class="pill" data-act="clx">Leave</button>' : 'Join a club: your km, places and scans count for it too, on top of your state.') + '</p>' +
    '<div class="clubs">' + CLUBS.map((c, i) => '<button class="pill' + (i === myClub ? ' on' : '') + '" data-act="cl' + i + '"' + (i === myClub ? ' disabled' : '') + '>' + esc(c) + '</button>').join(' ') + '</div>' +
    '<table class="board"><tr><th>#</th><th>Club</th><th>Pilots</th><th>km</th><th>Places</th><th>Score</th></tr>' + (cb || '<tr><td colspan="6">No club scores yet</td></tr>') + '</table>';
  const TABS = ['🗺 Map', '🧭 My yatra' + (trail.length > 1 ? ' · ' + (trail.length - 1) : ''), '🪂 In the sky' + (live.length ? ' · ' + live.length : '') + (mp.room ? ' · 🤝 ' + mp.room : ''), '🏆 States & clubs', '🏁 Weekly yatra'];
  TABS.forEach((t, i) => { keys['t' + i] = () => { pilotsTab = i; pilotsScreen(); }; });
  const tab = (i, html) => '<div class="tab' + (i === pilotsTab ? ' on' : '') + '">' + html + '</div>';
  show('<div class="panel mapp bharat pilots"><h2>🌏 Pilots of Bharat</h2><p class="sub">' + (mp.on ? '🟢 ' + Math.max(1, mp.online) + ' online · ' + mp.homes.length + ' pilots from ' + new Set(mp.homes.map(h => h.state)).size + ' states' : '⚪ offline') +
    ' · you are <b>' + esc(mp.me.name) + '</b> of ' + esc(mh.city) + ' <button class="pill" data-act="home">✏ edit</button> ' +
    (mp.me.account ? '<span class="acct">🔒 saved to your account</span>' : '<button class="pill warn" data-act="pass">🔒 Set a password to keep your progress</button>') +
    ' <button class="pill" data-act="gohome">🏠 Fly from home</button></p>' +
    '<div class="tabs">' + TABS.map((t, i) => '<button data-act="t' + i + '"' + (i === pilotsTab ? ' class="on"' : '') + '>' + t + '</button>').join('') + '</div>' +
    tab(0, indiaSVG(pins) + '<p class="legend"><span class="lh"></span> pilots\' home cities (bigger = more pilots) <span class="ls"></span> flying now</p>') +
    tab(1, indiaSVG(tsvg, 'trailmap') + tlist) +
    tab(2, roomHtml + '<h3>In the sky now</h3>' + sky + homes) +
    tab(3, '<h3>States · this season</h3><p class="sub">Score = km flown + 50 per place reached + 10 per scan, summed over every pilot from the state. Fly for ' + esc(mh.state) + '!</p>' +
      '<table class="board"><tr><th>#</th><th>State</th><th>Pilots</th><th>km</th><th>Places</th><th>Scans</th><th>Score</th></tr>' + (st || '<tr><td colspan="7">No scores yet</td></tr>') + '</table>' +
      clubHtml +
      '<h3>Top pilots</h3><table class="board"><tr><th>#</th><th>Pilot</th><th>State</th><th>km</th><th>Places</th><th>Marigolds</th></tr>' + (top || '<tr><td colspan="6">No pilots yet</td></tr>') + '</table>') +
    tab(4, '<h3>This week\'s yatra</h3><p class="sub">The same route for every pilot, new every Monday. Fly over each place in order — the clock starts at the first.</p>' +
      '<p class="route">' + route.map(p => '<span>' + esc(p.name) + '</span>').join(' → ') + '</p>' +
      '<p class="sub">Your best this week: <b>' + (myBest ? fmtMs(myBest) : 'not flown') + '</b> · weekly yatras finished: ' + (logbook.weeklyDone || 0) + '</p>' +
      '<div class="btns"><button class="primary" data-act="wfly">🪂 Take me to the start</button></div>' +
      '<table class="board"><tr><th>#</th><th>Pilot</th><th>State</th><th>Time</th></tr>' + (wtop || '<tr><td colspan="4">Be the first this week</td></tr>') + '</table>') +
    '<div class="btns"><button data-act="back">Close (Esc)</button></div></div>', keys);
  const ri = document.getElementById('roomIn');   // Enter in the code box joins
  if (ri) ri.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); keys.rjoin(); } });
  mpScreenRefresh = () => { if (uiRoot.querySelector('.pilots')) pilotsScreen(); };
}
ACH.push(
  ['home', '🏠 Home ground', 'Mark your home and join the Pilots of Bharat', l => !!l.homeSet],
  ['home3', '🏘 Mohalla hero', 'Finish all three home missions: kites, tiffins and diyas', l => (l.homeTasks || 0) >= 3],
  ['flower1', '🌼 Friendly skies', 'Receive a marigold from another pilot', l => (l.flowers || 0) >= 1],
  ['flower10', '🌼 Garland', 'Receive 10 marigolds', l => (l.flowers || 0) >= 10],
  ['week1', '🏁 Weekly yatri', 'Finish a weekly yatra', l => (l.weeklyDone || 0) >= 1],
  ['week5', '🏁 Regular', 'Finish 5 weekly yatras', l => (l.weeklyDone || 0) >= 5]);
game.ui.pilotsScreen = pilotsScreen;

// ---- photos: P takes a real picture of the view, captioned, kept in a gallery on this device (IndexedDB, never uploaded) ----
let photoReq = false;
const PHOTO_DB = 'billing-sky-photos', PHOTO_MAX = 300;
function photoDB() {
  return new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('no storage'));
    const r = indexedDB.open(PHOTO_DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
function photoTx(mode, fn) {
  return photoDB().then(db => new Promise((res, rej) => {
    const t = db.transaction('photos', mode), st = t.objectStore('photos'), out = fn(st);
    t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error);
  }));
}
const photoList = () => photoTx('readonly', st => st.getAll()).then(a => (a || []).sort((x, y) => y.id - x.id));
const photoDelete = id => photoTx('readwrite', st => st.delete(id));
// where you are, for the caption: the nearest named place in this world, else the region
// postcards: every monument and wild place, India seen whole from space, and the Moon up close
const POSTCARDS = MONUMENTS.map(m => m[0]).concat(['India from space', 'The Moon up close']);
const PC_SPACE = MONUMENTS.length, PC_MOON = MONUMENTS.length + 1;
function photoPostcard() {
  if (g.state === 'vehicle' && g.veh === VEH.ROCKET) {
    if (g.moon) return PC_MOON;
    return g.rk >= 3 && ORBIT_ALT + (g.rkX || 0) > 2.5e6 ? PC_SPACE : -1;   // high enough to see all of India
  }
  const fx = Math.sin(g.heading), fz = Math.cos(g.heading);
  let best = -1, bd = 3000;
  for (const S of SITES) {
    if (S.m === undefined) continue;
    const dx = S.cx - g.px, dz = S.cz - g.pz, d = Math.hypot(dx, dz);
    if (d < bd && (d < 60 || (dx * fx + dz * fz) / d > 0.75)) { bd = d; best = S.m; }
  }
  return best;
}
function photoWhere() {
  let best = '', bd = 2500;
  for (const p of PLACES) { const d = Math.hypot(p.x - g.px, p.z - g.pz); if (d < bd) { bd = d; best = p.name; } }
  const reg = REGIONS[regionAt(g.pz, g.px)].name;
  if (g.state === 'vehicle' && g.veh === VEH.ROCKET && g.moon) return g.rk === 7 ? 'On the Moon' : 'The Moon · ' + Math.round(g.moonH).toLocaleString('en-IN') + ' m up';
  if (g.state === 'vehicle' && g.veh === VEH.ROCKET && g.rk >= 3) return 'Space · ' + Math.round((ORBIT_ALT + (g.rkX || 0)) / 1000).toLocaleString('en-IN') + ' km above India';
  return best ? (best === reg ? best : best + ', ' + reg) : reg;
}
function photoCapture() {
  tandemPhoto(g);   // a passenger likes a picture of the sights (tandem.js)
  try {
    const W = Math.min(960, canvas.width), H = Math.round(W * canvas.height / canvas.width);
    const where = photoWhere(), alt = Math.round(g.py - altOffset(g.px, g.pz)), when = new Date();
    const cap = where + (g.state === 'vehicle' && g.veh === VEH.ROCKET && g.rk >= 3 ? '' : ' · ' + alt.toLocaleString('en-IN') + ' m');
    const brand = 'Billing Sky · ' + when.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    // the picture with its caption strip; in photo mode with the chosen filter and frame (photomode.js)
    const c = photoCompose(canvas, W, H, cap, brand);
    const img = c.toDataURL('image/jpeg', 0.85), pc = photoPostcard(), fresh = pc >= 0 && !(logbook.postcards || {})[pc];
    if (fresh) collect('card:' + pc);
    const fs = feedShot(where, alt, pc);
    // how to take it again (shots.js): the camera as drawn, the filter and frame, the wing. Kept with the post, shared only if you say so
    const rc = shotRecipe(g, { x: camX, y: camY, z: camZ, fx: camFX, fy: camFY, fz: camFZ, fov: camFov }, { filter: photo.on ? photo.filter : 0, frame: photo.on ? photo.frame : 0, wing: game.wingIdx || 0 });
    let posted = null;
    photoTx('readwrite', st => st.add({ img, where, alt, when: when.toISOString() }))
      .then(id => { posted = feedPostShot(fs, id, rc); return photoList(); }).then(a => { for (let i = PHOTO_MAX; i < a.length; i++) photoDelete(a[i].id);
        const tg = posted && posted.post.tags.filter(k => k !== 'trend').map(k => FEED_TAGS[k][0]).slice(0, 2).join(' ');
        hudToast.textContent = fresh ? '📸 New postcard: ' + POSTCARDS[pc] + ' · ' + nk(logbook.postcards) + ' / ' + POSTCARDS.length
          : posted ? '📱 Posted to your Yatra feed' + (tg ? ' · ' + tg : '') + (posted.post.tags.includes('trend') ? ' · 🔥 trending place!' : '') + ' (I opens it)'
          : '📷 Saved to your gallery · ' + Math.min(a.length, PHOTO_MAX) + ' photos (Y → 🖼 Gallery)';
        hudToast.className = 'on'; toastT = 2.6; photoNote(hudToast.textContent);
        if (posted && posted.done.length) toast('🎯 Photo challenge: ' + posted.done.map(c => c[1]).join(' · '), '+' + FEED_CH_PTS * posted.done.length + ' coins · +' + FEED_CH_FOLLOW * posted.done.length + ' followers'); })
      .catch(() => { hudToast.textContent = '📷 Could not save the photo on this device'; hudToast.className = 'on'; toastT = 2; photoNote(hudToast.textContent); });
  } catch (e) { hudToast.textContent = '📷 Could not take the photo'; hudToast.className = 'on'; toastT = 2; photoNote(hudToast.textContent); }
}
// in photo mode the HUD toast is hidden (it would sit in the middle of the picture), so the result goes on the photo bar
function photoNote(msg) { if (typeof photo !== 'undefined' && photo.on && typeof photoBarNote === 'function') photoBarNote(msg); }
// ---- the Yatra feed (feed.js): what was in the picture, posted with its photo id; the phone screen is phoneScreen() ----
function feedShot(where, alt, pc) {
  const rk = g.state === 'vehicle' && g.veh === VEH.ROCKET;
  const s = { where, place: where.split(',')[0], mon: pc >= 0 && pc < MONUMENTS.length ? pc : -1, monName: pc >= 0 && pc < MONUMENTS.length ? MONUMENTS[pc][0] : '',
    wild: typeof wildAhead === 'function' ? wildAhead(g) : -1, hour: env.hour, night: env.night > 0.5, alt, rain: storm.rain || 0,
    storm: storm.near >= 0 ? storm.warnLevel : 0, bolt: (env.flash || 0) > 0.15, jeep: false, space: rk && g.rk >= 3 && !g.moon, moon: rk && !!g.moon };
  s.art = photo.on && (photo.filter > 0 || photo.frame > 0);   // composed in photo mode
  const E = enc.cur;   // an encounter (a baraat, kites, vultures, Vikram) in frame
  if (E && (E.state === 'open' || E.endT < 20)) { const ex = (E.kind === 'rival' ? E.rv.px : E.x) - g.px, ez = (E.kind === 'rival' ? E.rv.pz : E.z) - g.pz, d = Math.hypot(ex, ez); s.moment = d < 600 && (d < 40 || (ex * Math.sin(g.heading) + ez * Math.cos(g.heading)) / d > 0.6); }
  if (crew.on && crew.mode === 'ai' && !g.crewJeep) {   // the crew's jeep in frame, close and ahead
    const dx = crew.px - g.px, dz = crew.pz - g.pz, d = Math.hypot(dx, dz);
    s.jeep = d > 3 && d < 400 && (dx * Math.sin(g.heading) + dz * Math.cos(g.heading)) / d > 0.7;
  }
  return s;
}
function feedPostShot(s, id, rc) {
  const F = feedOf(logbook), r = feedPost(F, s, Date.now(), id);
  if (rc && rc.r) { rc.r.tg = r.post.tags.filter(shotTag).slice(0, 6); r.post.rc = rc.r; } else if (rc) r.post.rcNo = rc.err;
  if (typeof storyEvent === 'function') storyEvent('photo:' + r.post.tags.join(','));   // the golden-hour chapter (story.js)
  if (r.done.length) { const eb = logbook.endless || (logbook.endless = { best: 0, coins: 0, km: 0, combo: 0 }); eb.coins += FEED_CH_PTS * r.done.length; }
  saveLog(logbook); checkAch();
  return r;
}
// ---- the phone: I opens it (left-stick click on a gamepad) on a home screen of apps; 1-6 open one, Esc goes back
// to the home screen, I closes it. The game is paused while it is open. ----
let phoneTab = 0, phoneTick = 0;
const phone = { wasFlight: false, app: '', msg: '' };
const PHONE_APPS = [['play', '🎯', 'Play & learn'], ['feed', '📰', 'Yatra feed'], ['camera', '📷', 'Camera'], ['shop', '🛒', 'Gear shop'], ['radio', '📻', 'Radio'], ['xc', '🏁', 'XC League'], ['story', '📖', 'Story'], ['raaz', '📓', 'Missions'],
  ['flights', '✈', 'Flights'], ['tandem', '👥', 'Tandem rides'], ['school', '🎓', 'Flight school'], ['weather', '🌤', 'Weather'], ['hike', '🏕', 'Hike & fly'], ['gyaan', '📚', 'Gyaan'], ['settings', '⚙', 'Settings']];
function phoneScreen() {   // the entry point (I in flight)
  if (!document.querySelector('#ui .phone')) { phone.wasFlight = flow.mode === 'flight'; if (phone.wasFlight) flow.mode = 'pause'; }
  phoneHome();
}
function phoneClose() { clearInterval(phoneTick); phone.app = ''; phone.msg = ''; if (phone.wasFlight) { hide(); flow.mode = 'flight'; } else titleScreen(); }
function phoneKeys(extra) { return Object.assign({ back: phone.app ? phoneHome : phoneClose, phone: phoneClose, home: phoneHome, close: phoneClose }, extra || {}); }
// the phone is in the game, so it shows the game's clock (the one on the HUD, that the Raga Radio follows)
function phoneBar() {
  const hr = typeof env !== 'undefined' ? env.hour : new Date().getHours(), h = Math.floor(hr), m = Math.floor((hr - h) * 60);
  return '<div class="pbar">' + (phone.app ? '<button data-act="home" aria-label="Back to the apps">‹ Apps</button>' : '<span>📱 Yatra phone</span>') + '<span>' + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ' · ◉ ' + Math.max(0, walletNow()) + '</span></div>';
}
function phoneFoot() { return '<div class="btns">' + (phone.app ? '<button data-act="home">‹ Apps (Esc)</button>' : '') + '<button data-act="close">Close (I)</button></div>'; }
function walletNow() { return shopCoins(logbook, run.on ? run.coins : 0); }
const phoneFlying = () => phone.wasFlight && flow.endless && run.on;
function phoneHome() {
  clearInterval(phoneTick); phone.app = ''; phone.msg = '';
  const now = Date.now(), F = feedOf(logbook), T = xcTask(now), S = storyOf(logbook), X = logbook.xc || {};
  const badge = {
    feed: feedFollowers(F, now).toLocaleString('en-IN') + ' followers',
    camera: phoneFlying() ? 'photo mode' : 'in flight only',
    shop: nk(logbook.gear) + ' / ' + (SHOP.length - 1) + ' owned',
    radio: RADIO[radio.st].id === 'off' ? 'off' : RADIO[radio.st].name.replace(/^\S+ /, ''),
    xc: (X.goal && X.goal[T.day] ? '✓ ' + xcClock(X.goal[T.day]) : T.km.toFixed(1) + ' km today'),
    story: S.ch >= STORY.length ? 'the end ✓' : 'chapter ' + (S.ch + 1) + ' / ' + STORY.length,
    flights: flights.list ? flights.list.length + ' kept' : 'your tracks',
    tandem: tandem.on ? 'flying now' : '3 waiting at Billing',
    weather: wx.on ? (P => WX_TYPES[P.type].icon + ' ' + WX_FLY[wxFly(wxHour(P, env.hour))[0]] + ' now')(wxToday()) : 'the briefing',
    hike: hike.on ? 'day ' + hikeDayN() + ' · on the trail' : (H => H.best ? '⏱ best ' + hikeDur(H.best) : 'Billing → Manali')(hikeOf(logbook)),
    settings: settingsBadge(),
    raaz: raaz.on ? 'step ' + (raaz.s + 1) + ' / ' + RAAZ[raaz.m].steps.length : raazBook().cur ? 'go on' : nk(raazBook().done) + ' / ' + RAAZ.length + ' done',
    play: khoj.on ? '🗝 hunt on · clue ' + (khoj.i + 1) + '/' + khoj.list.length : (D => D.chest ? 'Daily 3 ✓ · 🔥 ' + d3Streak(logbook, new Date()) : 'Daily 3 · ' + D.t.filter((ti, k) => D.n[k] >= D3[ti][2]).length + ' / 3')(d3Of(logbook)),
    gyaan: (L => (lrnCount(L.lang) + lrnCount(L.states) + lrnCount(L.crops) + lrnCount(L.crafts) + lrnCount(L.eras) + lrnCount(L.stars) + lrnCount(L.kalam)) + ' things learnt')(lrnBook()),
    school: school.on ? 'lesson on' : (L => L.cert ? '🎓 certified' : SCHOOL.filter(q => L.best[q.id]).length + ' / ' + SCHOOL.length + ' passed')(schoolOf(logbook)),
  };
  const keys = phoneKeys({ go: phoneClose });
  PHONE_APPS.forEach((a, i) => { keys['m' + i] = keys['a' + i] = () => phoneApp(a[0]); });
  show('<div class="panel brief phone home">' + phoneBar() + '<div class="apps">' +
    PHONE_APPS.map((a, i) => '<button class="app" data-act="a' + i + '"><i>' + a[1] + '</i><b>' + a[2] + '</b><small>' + esc(badge[a[0]]) + '</small>' + (i < 10 ? '<kbd>' + (i + 1) % 10 + '</kbd>' : '') + '</button>').join('') +
    '</div>' + phoneFoot() + '</div>', keys);
}
function phoneApp(id) {
  phone.app = id; phone.msg = '';
  if (id === 'feed') return phoneFeed();
  if (id === 'camera') {
    if (!phoneFlying()) { phone.app = ''; phoneHome(); toast('📷 The camera works in flight', 'Open the phone while you fly, then Camera (or Shift+P)'); return; }
    phoneClose(); photoModeOpen(); return;
  }
  if (id === 'shop') return phoneShop();
  if (id === 'settings') return phoneSettings();
  if (id === 'radio') return phoneRadio();
  if (id === 'xc') { phone.xcAsked = false; return phoneXC(); }
  if (id === 'story') return phoneStory();
  if (id === 'raaz') return phoneRaaz();
  if (id === 'flights') { phone.del = null; return phoneFlights(); }
  if (id === 'tandem') return phoneTandem();
  if (id === 'school') return phoneSchool();
  if (id === 'weather') return phoneWeather();
  if (id === 'hike') return phoneHike();
  if (id === 'gyaan') { gy.v = ''; return phoneGyaan(); }
  if (id === 'play') { playUI.v = ''; return phonePlay(); }
}
// 🛒 the gear shop: spending banks this flight's coins first, so a closed tab can never lose or double them
function phoneShop() {
  const W = walletNow(), keys = phoneKeys();
  SHOP.forEach((it, i) => { keys['b' + i] = () => {
    if (run.on && run.coins) { const eb = logbook.endless || (logbook.endless = { best: 0, coins: 0, km: 0, combo: 0 }); eb.coins += run.coins; run.coinsB = (run.coinsB || 0) + run.coins; run.coins = 0; }
    const r = shopBuy(logbook, it.id, 0, run.on ? g : null); phone.msg = r.msg; saveLog(logbook); checkAch(); if (r.ok) sfx('ok'); phoneShop();
  }; });
  const fix = run.on && g.wt && (g.wt.torn || !g.wt.packed);
  show('<div class="panel brief phone">' + phoneBar() + '<h2>🛒 Gear shop</h2><p class="sub">◉ ' + Math.max(0, W) + ' coins to spend · coins come from rings, places, encounters, the XC league and the story</p>' +
    (phone.msg ? '<p class="note">' + esc(phone.msg) + '</p>' : '') + '<ul class="shop">' +
    SHOP.map((it, i) => { const own = !it.once && shopOwned(logbook, it.id), can = !own && W >= it.price && (it.id !== 'repair' || fix);
      return '<li class="' + (own ? 'own' : '') + '"><div><b>' + it.name + '</b><small>' + esc(it.desc) + '</small></div>' +
        (own ? '<span class="tag">✓ owned</span>' : '<button data-act="b' + i + '"' + (can ? '' : ' disabled') + '>◉ ' + it.price + '</button>') + '</li>'; }).join('') +
    '</ul>' + phoneFoot() + '</div>', keys);
}
// 📻 the radio
function phoneRadio() {
  const keys = phoneKeys(), v = radioVoice();
  RADIO.forEach((S, i) => { keys['r' + i] = () => { radioSet(i); logbook.radio = i; saveLog(logbook); phoneRadio(); }; });
  keys.voice = () => { logbook.radioVoice = logbook.radioVoice === false; saveLog(logbook); if (logbook.radioVoice === false && typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); phoneRadio(); };
  show('<div class="panel brief phone">' + phoneBar() + '<h2>📻 Radio</h2><p class="sub">All the music is made as you listen. J changes station in flight.</p><ul class="shop">' +
    RADIO.map((S, i) => '<li class="' + (i === radio.st ? 'own' : '') + '"><div><b>' + S.name + '</b><small>' + (S.host ? esc(S.host) + ' · ' : '') + esc(S.tag || 'silence, and the wind') + '</small></div>' +
      (i === radio.st ? '<span class="tag">' + (i ? '▶ on air' : '■ off') + '</span>' : '<button data-act="r' + i + '">' + (i ? 'Tune in' : 'Turn off') + '</button>') + '</li>').join('') + '</ul>' +
    (radio.line ? '<p class="note">Last on air: ' + esc(radio.line) + '</p>' : '') +
    '<p class="sub"><button data-act="voice" class="mini">Presenter\'s voice: ' + (logbook.radioVoice === false ? 'off' : 'on') + '</button> ' +
    (v ? 'Spoken by your device (' + esc(v.name) + '); nothing is sent anywhere.' : 'This browser has no on-device voice, so the presenter\'s words show on screen only.') + '</p>' +
    phoneFoot() + '</div>', keys);
}
// 🏁 the XC league
function phoneXC() {
  const now = Date.now(), T = xcTask(now), X = logbook.xc || {}, mine = X.goal && X.goal[T.day], keys = phoneKeys();
  if (mp.me && (!mp.xcTop || mp.xcTop.day !== T.day || !phone.xcAsked)) { phone.xcAsked = true; mpSendSoon({ t: 'xcTop', day: T.day }); }
  keys.fly = () => { phoneClose(); if (game.xcBegin) game.xcBegin(); };
  keys.quit = () => { xcStop(g, 'abandon'); phone.msg = 'Task abandoned: you are back on the arcade wing'; phoneXC(); };
  let legs = '', prev = T.pts[0];
  for (let i = 1; i < T.pts.length; i++) { const p = T.pts[i]; legs += '<li class="open"><i>' + (i === T.pts.length - 1 ? '🎯' : i) + '</i><b>' + esc(p.name) + '</b><small>' + (Math.hypot(p.x - prev.x, p.z - prev.z) / 1000).toFixed(1) + ' km leg · ' + p.r + ' m cylinder</small></li>'; prev = p; }
  const top = mp.xcTop && mp.xcTop.day === T.day ? mp.xcTop.top : null, me = mp.you && mp.you.id;
  // ghost races: fly today's task against a shared run from the board (or your own best, as before)
  keys.share = () => { const XX = logbook.xc || (logbook.xc = { goal: {}, best: {}, flown: 0 }); XX.share = !XX.share; saveLog(logbook); if (!XX.share && mp.me) mpSendSoon({ t: 'xcRunForget' });
    phone.msg = XX.share ? 'Your next goal run today goes up with your time, for others to race' : 'Sharing is off: your shared run is deleted'; phoneXC(); };
  keys.gmine = () => { ghostRace(T.day, null); phone.msg = 'You race your own best run'; phoneXC(); };
  (top || []).slice(0, 10).forEach((r, i) => { keys['gr' + i] = () => { ghostRace(T.day, r.id, r.name); phone.msg = '👻 You race ' + r.name + ' (' + xcClock(r.ms) + ') on today\'s task' + (xc.on ? ' from your next start' : ''); phoneXC(); }; });
  const racing = ghost.want && ghost.want.day === T.day ? ghost.want.name : '';
  const date = new Date(T.day * 86400000).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });   // the task's day in India
  show('<div class="panel brief phone">' + phoneBar() + '<h2>🏁 XC League</h2><p class="sub">' + date + ' · ' + esc(T.name) + ' · <b>' + T.km.toFixed(1) + ' km</b> (shortest way round)</p>' +
    (phone.msg ? '<p class="note">' + esc(phone.msg) + '</p>' : '') +
    '<ul class="passport"><li class="open"><i>🛫</i><b>Start · Billing launch</b><small>exit start: the clock starts as you leave the 1 km cylinder</small></li>' + legs + '</ul>' +
    '<details class="how"><summary>How it works</summary><p class="sub">You fly a real paraglider, not the arcade wing: trim 38 km/h, W speed bar, Space big ears, S brakes. No climb button, no cruise, no boosts: thermals do the climbing, and most of them are over the Bir valley between launch and the landing field. Tag each cylinder in order, then reach goal. Land short and you score the distance you made. A new task every day at midnight (India time).</p></details>' +
    '<p class="sub">' + (mine ? 'Your best today: <b>' + xcClock(mine) + '</b>' : 'No goal yet today') + ' · ' + nk(X.goal) + ' days to goal in all</p>' +
    '<h3>Today\'s board</h3>' + (top && top.length ? '<ol class="board">' + top.slice(0, 10).map((r, i) => '<li' + (r.id === me ? ' class="me"' : '') + '><b>' + esc(r.name) + '</b><small>' + esc(r.state || '') + '</small><span>' + xcClock(r.ms) + '</span>' +
      (r.g && r.id !== me ? '<button class="pill" data-act="gr' + i + '"' + (racing && ghost.want.id === r.id ? ' disabled' : '') + '>👻 ' + (racing && ghost.want.id === r.id ? 'Racing' : 'Race') + '</button>' : '') + '</li>').join('') + '</ol>' +
      '<p class="sub">👻 Ghost: <b>' + (racing ? esc(racing) + '\'s run' : 'your own best') + '</b>' + (racing ? ' <button class="pill" data-act="gmine">Race my own</button>' : '') + '</p>'
      : '<p class="sub">' + (mp.me ? 'Nobody has made goal yet today. Be the first!' : 'Join the pilots online (P on the title screen) to put your time on the board.') + '</p>') +
    (mp.me ? '<p class="sub"><label><input type="checkbox" data-act="share"' + (X.share ? ' checked' : '') + '> Share my goal runs so others can race them</label> · only the task flight from the start, with your pilot name; off deletes it</p>' : '') +
    '<div class="btns">' + (xc.on ? '<button data-act="quit">Abandon the task</button>' : phoneFlying() ? '<button class="go" data-act="fly">Fly today\'s task</button>' : '<span class="sub">Start a flight, then open the phone to fly the task</span>') + '</div>' +
    phoneComp(keys) + phoneFoot() + '</div>', keys);
}
// the Bir Open (comp.js): your week so far, the standings, and the next task
function phoneComp(keys) {
  const C = compOf(logbook), k = compNext(logbook), shown = C.pts.length >= COMP.tasks ? COMP.tasks : C.pts.length;
  const T = compTask(C.week, k), table = shown ? compTable(C, shown) : null;
  keys.comp = () => { phoneClose(); if (game.xcBegin) game.xcBegin({ week: C.week, k }); };
  const me = table ? table.findIndex(p => p.you) : -1;
  return '<h3>🏆 The Bir Open · competition week</h3><p class="sub">Six tasks against ten pilots of the valley, flown one after another whenever you like. ' +
    'Points per task as in the league; the most points after six wins. Griffons show the way to a climb when you are low.</p>' +
    (C.last ? '<p class="note">Last: task ' + C.last.task + ', ' + C.last.pts + ' points · ' + (C.last.final ? 'week ' + C.last.week + ' final ' : '') + ordinal(C.last.place) + (C.last.prize ? ' · ◉ ' + C.last.prize + ' prize' : '') + '</p>' : '') +
    (table ? '<ol class="board">' + table.slice(0, 5).map(p => '<li' + (p.you ? ' class="me"' : '') + '><b>' + esc(p.name) + '</b><span>' + p.pts + '</span></li>').join('') +
      (me >= 5 ? '<li class="me" value="' + (me + 1) + '"><b>You</b><span>' + table[me].pts + '</span></li>' : '') + '</ol>' : '') +
    '<p class="sub">Week ' + (C.pts.length >= COMP.tasks ? C.week - 1 + ' done · next: week ' + C.week : C.week) + (C.best ? ' · best finish ' + ordinal(C.best) : '') + '</p>' +
    '<div class="btns">' + (xc.on ? '' : phoneFlying() ? '<button class="go" data-act="comp">Fly task ' + (k + 1) + ' of ' + COMP.tasks + ' · ' + T.km.toFixed(1) + ' km</button>' : '') + '</div>';
}
game.ui.xcRefresh = () => { if (phone.app === 'xc' && document.querySelector('#ui .phone')) phoneXC(); };
// 📖 the story
function phoneStory() {
  const S = storyOf(logbook), keys = phoneKeys();
  keys.play = () => { phoneClose(); if (game.storyBegin) game.storyBegin(); };
  keys.stop = () => { storyStop(); phoneStory(); };
  keys.again = () => { S.ch = 0; saveLog(logbook); phoneStory(); };
  const cur = story.on ? story.ch : S.ch;
  show('<div class="panel brief phone">' + phoneBar() + '<h2>📖 Wings over Bir</h2><p class="sub">Ten chapters with Tara, your instructor, Dorje on the retrieve, and Vikram, who thinks he is the best pilot in the valley.</p>' +
    '<ul class="passport">' + STORY.map((C, i) => { const done = !!S.done[C.id], now = i === cur && S.ch < STORY.length;
      return '<li class="' + (done ? 'got' : now ? 'open' : '') + '"><i>' + (done ? '✓' : now ? '▶' : i + 1) + '</i><b>' + (i + 1) + ' · ' + esc(C.title) + '</b><small>' + (done || now ? esc(C.goal) + ' · ◉ ' + C.coins : 'locked') + '</small></li>'; }).join('') + '</ul>' +
    '<div class="btns">' + (story.on ? '<span class="sub">Chapter ' + (story.ch + 1) + ' is under way</span><button data-act="stop">Stop the chapter</button>'
      : S.ch >= STORY.length ? '<span class="sub">The end! Thank you for flying.</span><button data-act="again">Play it again</button>'
      : phoneFlying() ? '<button class="go" data-act="play">' + (S.ch ? 'Continue' : 'Begin') + ': chapter ' + (S.ch + 1) + '</button>' : '<span class="sub">Start a flight, then open the phone to play</span>') + '</div>' +
    phoneFoot() + '</div>', keys);
}
// 📓 Missions: the stories (raaz.js, raaz2.js, raaz3.js), their pages and letters, and Dorje's lift to the next step
function phoneRaaz() {
  const B = raazBook(), keys = phoneKeys(), cur = raaz.on ? raaz.m : B.cur ? RAAZ.findIndex(M => M.id === B.cur.id) : -1, fly = phoneFlying();
  const why = { fly: 'Start a flight first', travel: 'Finish this ride first', now: 'Not now: this step is under way', here: 'You are already where you need to be', locked: 'Finish the mission before it first' };
  const go = i => {
    if (raaz.on && raaz.m !== i) raazPause();
    if (B.cur && B.cur.id !== RAAZ[i].id) B.cur = null;
    const w = RAAZ[i].w; phoneClose();
    if (worldOf(g.px, g.pz) !== w) travelWorld(w);
    const ok = game.raazBegin(i); if (ok !== true) { toast(RAAZ[i].icon + ' ' + RAAZ[i].title, why[ok] || ''); return; }
    raazBanner(RAAZ[i].icon + ' ' + RAAZ[i].title, 'Mission ' + raazNo(i) + ' · ' + RAAZ[i].place + ' · ' + RAAZ[i].steps[raaz.s][2]);
  };
  RAAZ.forEach((M, i) => { keys['g' + i] = () => go(i); });
  keys.lift = () => { if (worldOf(g.px, g.pz) !== RAAZ[raaz.m].w) return go(raaz.m); const ok = game.raazLift(); if (ok === true) { phoneClose(); toast('🚙 Dorje drops you off', raazStepNow()[2]); } else { phone.msg = why[ok] || ''; phoneRaaz(); } };
  keys.stop = () => { raazPause(); phoneRaaz(); };
  keys.drop = () => { raazDrop(); saveLog(logbook); phoneRaaz(); };
  const card = i => { const M = RAAZ[i], st = B.done[M.id] || 0, open = raazOpen(i), now = i === cur, s = now ? (raaz.on ? raaz.s : B.cur.s) : 0;
    return '<li class="' + (st && !now ? 'own' : '') + '"><div><b>' + M.icon + ' ' + raazNo(i) + ' · ' + esc(M.title) + (st ? ' <span class="rzst">' + '★'.repeat(st) + '☆'.repeat(3 - st) + '</span>' : '') + '</b><small>' +
      esc(now ? 'Step ' + (s + 1) + ' of ' + M.steps.length + ': ' + M.steps[s][2] : open ? M.place + ' · ' + M.about + ' · ' + M.steps.length + ' steps · ◉ ' + M.coins : 'locked') + '</small>' +
      (st ? '<small class="rzpg"><b>' + esc(M.page[0]) + '</b> ' + esc(M.page[1]) + '</small>' : '') + '</div>' +
      (!open ? '<span class="tag">🔒</span>' : !fly ? '<span class="tag">' + (st ? '✓' : 'in flight') + '</span>' : now && raaz.on ? '<span class="tag">▶ on</span>' : '<button data-act="g' + i + '">' + (now ? 'Go on' : st ? 'Again' : 'Start') + '</button>') + '</li>'; };
  const ctl = (raaz.on && fly ? '<button class="go" data-act="lift">🚙 Lift to the next step</button><button data-act="stop">Pause</button>' : '') + (cur >= 0 ? '<button data-act="drop">Give up this mission</button>' : '');
  const order = RAAZ_BOOKS.map((_, b) => b).sort((a, b) => (cur >= 0 && raazB(cur) === b) - (cur >= 0 && raazB(cur) === a));   // the story you are in comes first
  show('<div class="panel brief phone">' + phoneBar() + '<h2>📓 Missions</h2><p class="sub">Three stories, six missions each. Start with any one, or go back and forth. The people are made up; the facts are real.</p>' +
    (phone.msg ? '<p class="note">' + esc(phone.msg) + '</p>' : '') + (ctl ? '<div class="btns">' + ctl + '</div>' : '') +
    order.map(b => { const K = RAAZ_BOOKS[b], L = raazOf(b), n = raazHave(logbook, b).length; return '<h3 class="rzbk">' + K.icon + ' ' + esc(K.title) + ' <small>' + n + ' / ' + L.length + ' ' + K.pages + '</small></h3><p class="sub">' + esc(raazNext(b) < 0 ? K.done : K.about) + '</p><ul class="shop">' + L.map(card).join('') + '</ul>'; }).join('') +
    (!fly ? '<div class="btns"><span class="sub">Start a flight, then open the phone to play</span></div>' : '') + phoneFoot() + '</div>', keys);
}
function raazBanner(t, s) { const ban = document.getElementById('banner'); ban.innerHTML = '<b>' + esc(t) + '</b><small>' + esc(s) + '</small>'; ban.className = document.body.classList.contains('tphone') ? 'on low mis' : 'on'; game.bannerHold && game.bannerHold(6); }   // on a phone the top belongs to the hint
// ✈ Flights: every flight on the wing, kept on this device; replay one, keep it with ★, or save it as an IGC file
function phoneFlights() {
  const keys = phoneKeys();
  if (!flights.list) {
    show('<div class="panel brief phone">' + phoneBar() + '<h2>✈ Flights</h2><p class="sub">Reading your flights…</p>' + phoneFoot() + '</div>', keys);
    flightList().then(() => { if (phone.app === 'flights' && document.querySelector('#ui .phone')) phoneFlights(); });
    return;
  }
  const L = flights.list, fly = phoneFlying();
  let air = 0, far = 0; for (const r of L) { air += r.meta.dur || 0; far = Math.max(far, r.meta.km || 0); }
  L.forEach((r, i) => {
    keys['rp' + i] = () => { if (!fly) { phone.msg = 'Replays play in the game: start a flight, then open the phone'; return phoneFlights(); }
      if (!replayOpen(r, () => { phone.app = 'flights'; phoneFlights(); })) { phone.msg = 'This flight could not be read'; phoneFlights(); } };
    keys['ig' + i] = () => { phone.msg = flightExport(r) ? '⬇ Saved ' + flogFileName(r.meta) + ' · it is marked as a simulated flight' : 'Flights over your home ground are never exported'; phoneFlights(); };
    keys['st' + i] = () => flightStar(r).then(() => phoneFlights());
    keys['dl' + i] = () => {
      if (phone.del !== r.id) { phone.del = r.id; phone.msg = 'Tap 🗑 again to delete that flight for good'; return phoneFlights(); }
      phone.del = null; flightDelete(r.id).then(() => { phone.msg = 'Flight deleted'; phoneFlights(); });
    };
  });
  const row = (r, i) => {
    const M = r.meta, K = FLOG_KINDS[M.kind] || FLOG_KINDS.free, W = WORLDS[M.w], d = new Date(M.at), home = M.w === HOME_W;
    const end = M.end === 'crashed' ? '💥 crashed' : M.end === 'cut' ? 'cut short' : M.vs ? 'landed ' + M.vs.toFixed(1) + ' m/s' : 'landed';
    return '<li class="' + (r.star ? 'own' : '') + '"><div><b>' + K[0] + ' ' + esc(K[1]) + ' · ' + esc(W ? W.name : '') + (M.pax ? ' · with ' + esc(M.pax) : '') + '</b>' +
      '<small>' + d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) + ' · ' + (M.from ? esc(M.from) + ' · ' : '') + replayClock(M.dur) + ' · ' + (M.km || 0).toFixed(1) + ' km · top ' + (M.top || 0).toLocaleString('en-IN') + ' m · best climb ' + (M.climb || 0).toFixed(1) + ' m/s · ' + end + (M.xcMs ? ' · 🏆 goal ' + xcClock(M.xcMs) : '') + '</small></div>' +
      '<span class="acts"><button data-act="rp' + i + '" aria-label="Replay"' + (fly ? '' : ' disabled') + '>▶</button>' + (home ? '' : '<button data-act="ig' + i + '" aria-label="Save as an IGC file">⬇</button>') +
      '<button data-act="st' + i + '" aria-label="' + (r.star ? 'Unstar' : 'Keep with a star') + '">' + (r.star ? '★' : '☆') + '</button><button data-act="dl' + i + '" aria-label="Delete"' + (phone.del === r.id ? ' class="warn"' : '') + '>🗑</button></span></li>';
  };
  show('<div class="panel brief phone">' + phoneBar() + '<h2>✈ Flights</h2><p class="sub">' + (L.length ? L.length + ' flights · ' + replayClock(air) + ' in the air · longest ' + far.toFixed(1) + ' km' : 'No flights yet') +
    ' · every flight of 30 s or more is kept on this device (the newest ' + FLIGHT_KEEP + ', and any you ★)</p>' +
    (phone.msg ? '<p class="note">' + esc(phone.msg) + '</p>' : '') +
    (L.length ? '<ul class="shop flights">' + L.map(row).join('') + '</ul>' : '<p class="sub">Take off and fly: your track is recorded from the moment you are in the air.</p>') +
    '<details class="how"><summary>About IGC files</summary><p class="sub">⬇ saves a flight in the IGC format that flight-log tools read. The file says it is a simulated flight from a game, and it has no security record, so no league or record body will take it. Flights over your home ground are never exported, and nothing is sent anywhere.</p></details>' +
    phoneFoot() + '</div>', keys);
  phone.msg = '';
}
// 👥 Tandem rides: three passengers wait at Billing; fly one, land in the Bir field, get paid
function phoneTandem() {
  const T = logbook.tandem || { flights: 0, stars: 0, coins: 0, best: 0, regulars: {}, n: 0 }, keys = phoneKeys(), fly = phoneFlying();
  const board = tandemBoard(xcDay(Date.now()), T.n || 0), regs = T.regulars || {};
  board.forEach((p, i) => { keys['t' + i] = () => { phoneClose(); const r = game.tandemBegin(p); if (r !== true) toast('👥 Not now', r === 'dark' ? 'Passengers fly in daylight: N moves the clock on' : 'Start a flight first'); }; });
  keys.quit = () => { tandemStop(g); phone.msg = 'Tandem stopped: your passenger is taken back to Billing'; phoneTandem(); };
  const L = T.last, nReg = Object.keys(regs).length;
  show('<div class="panel brief phone">' + phoneBar() + '<h2>👥 Tandem rides</h2><p class="sub">Fly visitors off Billing on the tandem wing. Land in the Bir field to be paid; a happy passenger tips.</p>' +
    (phone.msg ? '<p class="note">' + esc(phone.msg) + '</p>' : '') +
    (tandem.on ? '<p class="note">Flying with ' + esc(tandem.pax.name) + ' now · ' + esc(PAX[tandem.pax.type].want) + '</p><div class="btns"><button data-act="quit">Stop the tandem</button></div>'
      : '<ul class="shop">' + board.map((p, i) => { const P = PAX[p.type], reg = regs[p.name + ' · ' + p.from];
        return '<li><div><b>' + P.icon + ' ' + esc(p.name) + ' from ' + esc(p.from) + (reg ? ' · back again ★' : '') + '</b><small>' + esc(P.name) + ': ' + esc(P.want) + ' · fare ◉ ' + p.fare + '</small></div>' +
          (fly ? '<button data-act="t' + i + '">Fly</button>' : '') + '</li>'; }).join('') + '</ul>' + (fly ? '' : '<p class="sub">Start a flight, then open the phone to take a passenger up</p>')) +
    (L ? '<h3>Last flight · ' + esc(L.name) + ' ' + '★'.repeat(L.stars) + '☆'.repeat(5 - L.stars) + (L.fare ? ' · ◉ ' + (L.fare + L.tip) : '') + '</h3><ul class="goals">' + L.lines.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
    '<p class="sub">' + T.flights + ' tandem' + (T.flights === 1 ? '' : 's') + (T.flights ? ' · ' + (T.stars / T.flights).toFixed(1) + ' ★ on average' : '') + ' · ◉ ' + T.coins + ' earned' + (nReg ? ' · ' + nReg + ' happy passenger' + (nReg > 1 ? 's' : '') + ' who would fly with you again' : '') + '</p>' +
    '<details class="how"><summary>How it works</summary><p class="sub">The tandem wing is bigger and heavier: it trims at about 40 km/h, sinks a little more and turns more slowly than your solo wing, and there is no arcade climbing, cruise or boost. Passengers feel the bank: a steep turn presses them into the seat, and a long steep spiral makes most people sick. Rough air, rain and a collapse frighten them; climbs and the sights cheer them up. Today\'s sights are the XC League turnpoints. A real tandem at Bir lasts 15 to 30 minutes, from Billing at about 2,400 m down to the landing field at Bir.</p></details>' +
    phoneFoot() + '</div>', keys);
  phone.msg = '';
}
// 🌤 the weather briefing: the day's plan hour by hour, Tara's words for it, what it is like now, and tomorrow's outlook
function phoneWeather() {
  const keys = phoneKeys();
  if (!wx.on) { show('<div class="panel brief phone">' + phoneBar() + '<h2>🌤 Weather</h2><p class="sub">The briefing is for free flight: start a flight, then open the phone.</p>' + phoneFoot() + '</div>', keys); return; }
  const P = wxToday(), N = wxTomorrow(), T = WX_TYPES[P.type], hr = env.hour, now = wxHour(P, hr), f = wxFly(now), k = thermalK;
  const strength = k < 0.1 ? 'none' : k < 0.4 ? 'weak' : k < 0.75 ? 'moderate' : 'strong', climb = 3.2 * k - 1.6;
  const bar = x => '<span class="tb" aria-hidden="true">' + '▮'.repeat(Math.max(0, Math.min(6, Math.round(x * 5)))) + '</span>' + (x < 0.1 ? 'none' : x < 0.4 ? 'weak' : x < 0.75 ? 'fair' : 'strong');
  const rows = P.hours.filter(e => e.h >= 7 && e.h <= 19).map(e => { const q = wxFly(e);
    return '<tr' + (e.h === Math.floor(hr) ? ' class="now"' : '') + '><td>' + wxClock(e.h) + '</td><td>' + WEATHERS[e.w][5] + (e.storm >= 0.5 && e.w < 4 ? '⚡' : '') + '</td><td>' + bar(e.k) + '</td><td>' + wxKmh(e.wind) + '</td><td class="f' + q[0] + '">' + WX_FLY[q[0]] + '</td></tr>'; }).join('');
  const clock = String(Math.floor(hr)).padStart(2, '0') + ':' + String(Math.floor((hr % 1) * 60)).padStart(2, '0');
  show('<div class="panel brief phone">' + phoneBar() + '<h2>🌤 Bir briefing · day ' + (P.day + 1) + '</h2>' +
    '<p class="sub">' + T.icon + ' <b>' + esc(T.name) + '</b> · ' + SEASONS[P.si][1] + ' ' + SEASONS[P.si][0] + '</p>' +
    (wxReal.use ? '<p class="sub">' + (P.real ? '🛰 <b>Real sky over Bir</b>, ' + esc(P.real) + (wxReal.state === 'saved' ? ' (saved forecast, from ' + new Date(wxReal.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) + ')' : '') + ' · weather data by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>), turned into the game\'s sky'
      : '🛰 Real Bir sky: ' + (wxReal.state === 'asking' ? 'asking the pilots server…' : wxReal.plan ? 'today\'s real sky ended with the game day: this is the game\'s forecast' : 'not available (offline, or no pilots server): the game\'s forecast flies')) + '</p>' : '') +
    (wx.task ? '<p class="note">🏁 XC task window: the clock holds at 11:30 and the air is the task day\'s, the same for every pilot.</p>' : '') +
    '<p class="note">Now ' + clock + ' · ' + WEATHERS[env.wNext][5] + ' ' + WEATHERS[env.wNext][0] + ' · thermals ' + strength + (climb > 0.2 ? ' (climbs about +' + climb.toFixed(1) + ' m/s)' : '') +
      ' · breeze ' + wxKmh(-WIND.z) + ' km/h · <b>' + WX_FLY[f[0]] + '</b>' + (f[0] < 3 ? ', ' + f[1] : '') + (env.lock && !wx.task ? ' · the clock is held for your task' : '') + '</p>' +
    '<h3>👩‍✈️ Tara\'s briefing</h3><ul class="goals">' + wxBrief(P).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
    '<table class="wx"><thead><tr><th>Time</th><th>Sky</th><th>Thermals</th><th>km/h</th><th>Flying</th></tr></thead><tbody>' + rows + '</tbody></table>' +
    '<p class="sub">Tomorrow: ' + WX_TYPES[N.type].icon + ' ' + esc(WX_TYPES[N.type].name) + ' · ' + esc(wxBrief(N)[1]) + '</p>' +
    '<details class="how"><summary>How it works</summary><p class="sub">Each game day has a forecast, and the sky follows it. Thermals follow the sun: none at night, weak in the morning, strongest from late morning to late afternoon, and weaker under thick cloud. On strong days the cumulus grow into storms in the afternoon; in the monsoon, showers come through. The breeze blows up the valley toward Billing. N moves the clock on three hours; K changes the sky for a while, then the forecast takes over again. An XC task, a tandem or a lesson holds the clock while you fly it, so the air stays as briefed. ⚡ marks a high chance of storms.</p></details>' +
    phoneFoot() + '</div>', keys);
}
// 🏕 Hike & fly: Billing to Manali on foot and on the wing, through the gate on Bhubu Jot
function hikeOf(L) { if (!L.hike) L.hike = { best: 0, done: 0, tries: 0, stars: 0 }; return L.hike; }
function expOf(L) { if (!L.exped) L.exped = { best: 0, done: 0, tries: 0, stars: 0 }; return L.exped; }
function phoneHike() {
  const H = hikeOf(logbook), keys = phoneKeys(), fly = phoneFlying(), Lt = H.last, star = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  keys.start = () => { phoneClose(); const r = game.hikeBegin('manali'); if (r !== true) toast('🏕 Not now', r === 'travel' ? 'Finish the journey you are on first' : 'Start a flight first'); };
  keys.exped = () => { phoneClose(); const r = game.hikeBegin('leh'); if (r !== true) toast('🏔 Not now', r === 'travel' ? 'Finish the journey you are on first' : 'Start a flight first'); };
  const E = expOf(logbook), Le = E.last;
  keys.camp = () => { const r = game.hikeCamp(); phone.msg = r === true ? '⛺ A night in the tent: up at 08:00' : r === 'air' ? 'Land first: the tent goes up on the ground' : r === 'early' ? 'Camp from 19:00, when flying is over for the day' : ''; phoneHike(); };
  keys.rest = () => { const r = game.hikeRest(); phone.msg = r === true ? '☕ Half an hour\'s rest: the clock runs on' : r === 'air' ? 'Land first' : r === 'late' ? 'Too late to rest: camp for the night' : ''; phoneHike(); };
  keys.quit = () => { game.hikeQuit(); phone.msg = 'Hike stopped: you are back on the arcade wing'; phoneHike(); };
  let cur = '';
  if (hike.on) {
    const N = hikeNext(), d = Math.hypot(N.x - g.px, N.z - g.pz), down = hikeDown(g), h = env.hour, P = wx.on ? wxToday() : null;
    cur = '<p class="note">🏕 Day ' + hikeDayN() + ' · ' + hikeHHMM(h) + ' · ⏱ ' + hikeDur(hikeTotal()) + (hike.pen || hike.late > 0.005 ? ' (penalties ' + hikeDur(hike.pen + 2 * hike.late) + ')' : '') + '<br>' +
      (hike.route === 'leh' ? EXP_LEGS.slice(0, hike.leg).map(q => '✓ ' + q.name).join(' · ') + (hike.leg ? ' · ' : '') + (N.kind === 'goal' ? '🏁 ' : N.kind === 'stop' ? '🏘 ' : '⛳ ') : hike.passed ? '✓ Bhubu Jot · 🏁 ' : '⛳ ') + N.name + ' ' + (d / 1000).toFixed(1) + ' km ' + compass8(Math.atan2(N.x - g.px, N.z - g.pz)) +
      ' · 🥾 ' + (hike.walkM / 1000).toFixed(1) + ' km · 🪂 ' + (hike.flyM / 1000).toFixed(1) + ' km' +
      (hike.route === 'leh' ? '<br>🍲 ' + Math.max(0, hike.food).toFixed(1) + ' days of food · 🫁 ' + Math.round(hike.o2 * 60) + ' min of oxygen' : '') +
      (P ? '<br>' + WX_TYPES[P.type].icon + ' ' + esc(WX_TYPES[P.type].name) + ' today · ' + WX_FLY[wxFly(wxHour(P, h))[0]] + ' now' : '') + '</p>' +
      '<div class="btns">' + (down && h >= HIKE_WAKE && h + 0.5 < HIKE_CAMP ? '<button data-act="rest">☕ Rest 30 min</button>' : '') +
      (down && (h >= HIKE_FLY1 || h < HIKE_WAKE) ? '<button data-act="camp">⛺ Camp for the night</button>' : '') + '<button data-act="quit">Stop the hike</button></div>';
  }
  show('<div class="panel brief phone">' + phoneBar() + '<h2>🏕 Hike & fly</h2><p class="sub">Billing to Manali by your own feet and your own wing, through the gate on Bhubu Jot, or the long way: an expedition over the passes to Leh. The clock never stops: camp at night, fly in flying hours, no rides.</p>' +
    (phone.msg ? '<p class="note">' + esc(phone.msg) + '</p>' : '') + cur +
    (hike.on ? '' : fly ? '<div class="btns"><button data-act="start">To Manali · from Billing at 10:00</button><button data-act="exped">🏔 Expedition to Leh</button></div>' : '<p class="sub">Start a flight, then open the phone to set off</p>') +
    '<ul class="passport"><li class="' + (H.done ? 'got' : 'open') + '"><i>' + (H.done ? '🏁' : '⛳') + '</i><b>' + (H.done ? 'Best ' + hikeDur(H.best) + ' · ' + star(H.stars) : 'Not finished yet') + '</b><small>' +
      H.done + ' finished of ' + H.tries + ' tried · ◉ ' + (H.done ? HIKE_COINS_AGAIN : HIKE_COINS) + ' for the next finish</small></li>' +
      '<li class="' + (E.done ? 'got' : 'open') + '"><i>🏔</i><b>Expedition to Leh · ' + (E.done ? 'best ' + hikeDur(E.best) + ' · ' + star(E.stars) : 'not finished yet') + '</b><small>' +
      E.done + ' finished of ' + E.tries + ' tried · ◉ ' + (E.done ? EXP_COINS_AGAIN : EXP_COINS) + ' for the next finish</small></li></ul>' +
    (Le ? '<h3>Last expedition · ' + (Le.pass ? star(Le.stars) : 'not finished') + ' · ' + esc(Le.when) + '</h3><ul class="goals">' + Le.lines.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
    (Lt ? '<h3>Last hike · ' + (Lt.pass ? star(Lt.stars) : 'not finished') + ' · ' + esc(Lt.when) + '</h3><ul class="goals">' + Lt.lines.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
    '<details class="how"><summary>How it works</summary><p class="sub">You start on Billing\'s launch at 10:00 on the real wing: no arcade climbing, cruise or boost. Go through the gate on Bhubu Jot (any height inside the orange poles), then finish on foot inside the green poles in Manali: land in town or walk in. Dawa, your supporter, follows by road and talks to you on the radio.</p>' +
      '<p class="sub">The rules: fly between 09:00 and 19:00 (every minute in the air outside those hours costs two more); camp from 19:00, and at 21:00 the tent goes up wherever you are, until 08:00; no rides of any kind, so a vehicle, the crew\'s jeep or fast travel ends the hike. A crash costs an hour, and you get up where you fell. Walking follows Tobler\'s hiking function: quickest on a gentle downhill, slower the steeper it gets, and Shift is a trail run, not a sprint. On a hike the day runs eight times slower: a game hour is about five minutes.</p>' +
      '<p class="sub">🏔 The expedition to Leh: the same rules, several days on the trail. Through the gates on Bhubu Jot and Rohtang La, and on foot into Manali and Kaza, the village stops, to restock: you carry four days of food, and run out on the trail and it is over. An oxygen bottle holds an hour above 5,500 m (the shop\'s kit never runs out); Kaza fills it again. Three stars for Leh within 60 hours of setting off (you will have to fly), two within four days.</p>' +
      '<p class="sub">Three stars for Manali on day 1 within flying hours, two by the end of day 2, one after that. Land on a slope that falls away into the breeze to launch again: L lays out the wing, then run down it. The Weather app shows the day\'s thermals and breeze.</p></details>' +
    phoneFoot() + '</div>', keys);
  phone.msg = '';
}
// 🎓 Flight school: Tara's seven lessons in order, each open once the one before is passed; fly any passed one again for more stars
function phoneSchool() {
  const S = schoolOf(logbook), keys = phoneKeys(), fly = phoneFlying(), Lt = S.last, star = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  SCHOOL.forEach((L, i) => { keys['l' + i] = () => {
    phoneClose(); const r = game.schoolBegin(i);
    if (r !== true) toast('🎓 Not now', r === 'dark' ? 'Tara: no lessons in the dark. N moves the clock on to the morning' : r === 'weather' ? 'Tara: not in this weather. Lessons wait for dry, calm air' : r === 'weak' ? 'Tara: the thermals are too weak right now. The Weather app shows when they are best' : 'Start a flight first');
  }; });
  keys.quit = () => { schoolStop(g); phone.msg = 'Lesson stopped: you are back on the arcade wing'; phoneSchool(); };
  const cur = school.on ? SCHOOL[school.i] : null;
  show('<div class="panel brief phone">' + phoneBar() + '<h2>🎓 Flight school</h2><p class="sub">Seven lessons with Tara on the real wing, in the order schools teach them. Pass one for up to three stars and the next one opens.</p>' +
    (phone.msg ? '<p class="note">' + esc(phone.msg) + '</p>' : '') +
    (S.cert ? '<p class="note">🎓 Tara\'s school certificate · ' + esc(S.cert) + '</p>' : '') +
    (cur ? '<p class="note">' + cur.icon + ' ' + esc(cur.title) + ' · ' + (school.phase === 'go' ? 'step ' + (school.si + 1) + ' of ' + cur.steps.length : school.phase === 'pass' ? 'passed ✓, flying on' : 'not passed, land when you like') + '</p><div class="btns"><button data-act="quit">' + (school.phase === 'go' ? 'Stop the lesson' : 'Back to the arcade wing') + '</button></div>' : '') +
    '<ul class="shop">' + SCHOOL.map((L, i) => { const b = S.best[L.id] || 0, open = schoolOpen(S, i);
      return '<li class="' + (b ? 'own' : '') + '"><div><b>' + (i + 1) + '. ' + L.icon + ' ' + esc(L.title) + (b ? ' · ' + star(b) : '') + '</b><small>' + esc(L.learn) + (b ? '' : ' · ◉ ' + L.coins) + '</small></div>' +
        (!open ? '<small>pass ' + (i) + ' first</small>' : fly ? '<button data-act="l' + i + '">' + (b ? 'Again' : 'Fly') + '</button>' : '') + '</li>'; }).join('') + '</ul>' +
    (fly ? '' : '<p class="sub">Start a flight, then open the phone to take a lesson</p>') +
    (Lt ? '<h3>Last lesson · ' + esc(SCHOOL[Lt.i].title) + ' · ' + (Lt.pass ? star(Lt.stars) : 'not passed') + '</h3><ul class="goals">' + Lt.lines.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
    '<details class="how"><summary>How it works</summary><p class="sub">Each lesson starts in the right place: on Billing\'s launch meadow, over the valley, near a thermal, on the downwind side of the Bir field or in front of the Billing face. The ridge lesson brings its own steady breeze. Tara talks you through it one step at a time and the HUD shows what is left. You fly the real wing: no arcade climbing, cruise or boost. The speed bar is W, big ears are Space, the brakes and the flare are S. No lessons in the dark, in rain or with a storm close. The certificate is a game award: real pilots learn with a certified school and an instructor.</p></details>' +
    phoneFoot() + '</div>', keys);
  phone.msg = '';
}
game.ui.flightDone = f => { flightSave(f).then(rec => { if (rec && f.meta.dur >= 60 && flow.mode === 'flight') game.toast('✈ Flight kept · ' + replayClock(f.meta.dur) + ' · ' + f.meta.km.toFixed(1) + ' km · Phone › Flights to replay', 3); }); };
// 📰 the Yatra feed: posts, trending places, this week's challenges, your profile
function phoneFeed() {
  const now = Date.now(), F = feedOf(logbook), me = (mp.me && mp.me.name) || 'you';
  const keys = phoneKeys({ go: phoneHome });
  const TABS = ['📰 Feed', '🔥 Hot', '🎯 Goals', '👤 Me', '🌍 Everyone'];
  TABS.forEach((t, i) => { keys['t' + i] = () => { phoneTab = i; document.querySelectorAll('.phone .tabs button').forEach((b, k) => b.classList.toggle('on', k === i)); document.querySelectorAll('.phone .tab').forEach((d, k) => d.classList.toggle('on', k === i)); if (i === SHOTS_TAB) shotsRefresh(); }; });
  const chip = k => '<span>' + FEED_TAGS[k][0] + '</span>';
  const card = (p, own) => {
    const cm = feedComments(p), L = feedLikes(p, now);
    return '<div class="post' + (own ? ' own' : '') + '"><div class="hd"><b>@' + esc(own ? me : p.npc) + '</b><small>' + esc(p.where.split(',')[0]) + ' · ' + feedAgo(now - p.t) + '</small></div>' +
      (own ? (p.id != null ? '<img data-pid="' + p.id + '" alt="">' : '<div class="noimg">📷</div>') : '<div class="noimg npc" style="--h:' + (p.seed % 360) + '">' + (FEED_TAGS[p.tags[0]] || ['🪂'])[0].split(' ')[0] + '</div>') +
      '<p>' + esc(own ? '📷 ' + p.where : p.cap) + '</p><div class="tg">' + p.tags.map(chip).join('') + '</div>' +
      '<div class="lk">❤ <b' + (own ? ' data-lk="' + p.n + '"' : '') + '>' + L.toLocaleString('en-IN') + '</b> · 💬 ' + cm.length + '</div>' +
      '<ul class="cm">' + cm.slice(0, 3).map(c => '<li><b>' + esc(c[0]) + '</b> ' + esc(c[1]) + '</li>').join('') + '</ul>' +
      (own && (p.rc || p.rcNo) ? '<div class="shs" data-n="' + p.n + '">' + shotShareBtn(p) + '</div>' : '') + '</div>';
  };
  const posts = F.posts.slice(0, 20).map(p => [p.t, card(p, true)]).concat(feedNpc(now, 8).map(p => [p.t, card(p, false)])).sort((a, b) => b[0] - a[0]).map(x => x[1]).join('');
  const tr = feedTrending(now), chs = feedChallenges(now), got = F.ch[feedWeek(now)] || {};
  const fol = feedFollowers(F, now), lv = feedLevel(fol), next = FEED_LEVELS[lv + 1];
  let likes = F.banked || 0; for (const p of F.posts) likes += feedLikes(p, now);
  const best = F.posts.reduce((b, p) => !b || p.target > b.target ? p : b, null);
  const tab = (i, html) => '<div class="tab' + (i === phoneTab ? ' on' : '') + '">' + html + '</div>';
  phoneTab = Math.min(phoneTab, TABS.length - 1);
  show('<div class="panel brief phone">' + phoneBar() + '<h2>📰 Yatra feed</h2><p class="sub">@' + esc(me) + ' · ' + fol.toLocaleString('en-IN') + ' followers · ' + FEED_LEVELS[lv][0] + '</p>' +
    '<div class="tabs">' + TABS.map((t, i) => '<button data-act="t' + i + '" title="' + t.slice(t.indexOf(' ') + 1) + '"' + (i === phoneTab ? ' class="on"' : '') + '>' + t.replace(' ', '<span> ') + '</span></button>').join('') + '</div>' +
    tab(0, (F.posts.length ? '' : '<p class="sub">Press <b>P</b> in flight: every photo is posted here and the likes roll in. Golden hour, storms, lightning, wildlife and monuments do best.</p>') + '<div class="feed">' + posts + '</div>') +
    tab(1, '<h3>🔥 Trending today</h3><p class="sub">Photos taken here get double likes. The list changes every day.</p><ul class="passport">' + tr.map((n, i) => '<li class="open"><i>#' + (i + 1) + '</i><b>' + esc(n) + '</b><small>×2 likes today</small></li>').join('') + '</ul>' +
      '<h3>Bonus shots</h3><ul class="passport">' + Object.keys(FEED_TAGS).filter(k => k !== 'trend').map(k => { const t = FEED_TAGS[k][0], sp = t.indexOf(' '); return '<li class="open"><i>' + t.slice(0, sp) + '</i><b>' + t.slice(sp + 1) + ' · ×' + FEED_TAGS[k][1] + ' likes</b><small>' + esc(FEED_HOW[k]) + '</small></li>'; }).join('') + '</ul>') +
    tab(2, '<h3>🎯 This week\'s photo challenges</h3><p class="sub">Each pays ' + FEED_CH_PTS + ' coins and ' + FEED_CH_FOLLOW + ' followers. New ones every week.</p><ul class="passport">' + chs.map(c => '<li class="' + (got[c[0]] ? 'got' : 'open') + '"><i>' + (got[c[0]] ? '✓' : '◎') + '</i><b>' + esc(c[1]) + '</b><small>' + esc(c[2]) + '</small></li>').join('') + '</ul>' +
      '<p class="sub">' + (F.chDone || 0) + ' challenges done in all</p>' +
      (T => '<h3>🏆 This week with everyone</h3><p class="sub">' + T[1] + ': ' + esc(T[2]) + ' · ' + photoLeft(now) + '. Share a photo that fits from this feed (🌍 Share) and it is entered; the most reactions by Sunday win ◉ ' + PHOTO_PRIZE.join(' / ') + '. See the entries in 🌍 Everyone › 🏆 Challenge.</p>')(photoTheme(photoWeek(now)))) +
    tab(3, '<ul class="passport"><li class="got"><i>👥</i><b>' + fol.toLocaleString('en-IN') + ' followers</b><small>' + FEED_LEVELS[lv][0] + (next ? ' · ' + (next[1] - fol).toLocaleString('en-IN') + ' to ' + next[0] : ' · the top!') + '</small></li>' +
      '<li class="got"><i>❤</i><b>' + likes.toLocaleString('en-IN') + ' likes</b><small>' + (F.seq || 0) + ' posts</small></li>' +
      (best ? '<li class="got"><i>⭐</i><b>Best post</b><small>' + esc(best.where) + ' · ' + feedLikes(best, now).toLocaleString('en-IN') + ' likes</small></li>' : '') + '</ul>' +
      '<p class="sub">The pilots in this feed are part of the game. Your photos never leave this device: in 🌍 Everyone you can share how a shot was taken (never the picture) with real pilots.</p>') +
    tab(SHOTS_TAB, '<div id="shotsBox">' + shotsHtml() + '</div>') +
    phoneFoot() + '</div>', keys);
  shotsBind();
  if (phoneTab === SHOTS_TAB) shotsRefresh();
  photoList().then(a => document.querySelectorAll('.phone img[data-pid]').forEach(im => { const ph = a.find(q => q.id === +im.dataset.pid); if (ph) im.src = ph.img; else im.replaceWith(Object.assign(document.createElement('div'), { className: 'noimg', textContent: '📷' })); })).catch(() => {});
  clearInterval(phoneTick);   // the like counters tick up while you watch
  phoneTick = setInterval(() => {
    if (!document.querySelector('.phone')) { clearInterval(phoneTick); return; }
    const t = Date.now(); for (const p of F.posts) { const el = document.querySelector('.phone [data-lk="' + p.n + '"]'); if (el) el.textContent = feedLikes(p, t).toLocaleString('en-IN'); }
  }, 1500);
}
// ---- 🌍 Everyone: shots shared by real pilots (shots.js, mp.js). Each is drawn by this game from its recipe; only the
// numbers are shared, never a picture. Pilots 18 or older opt in first; reactions are four emoji, never words. ----
const SHOTS_TAB = 4;
function shotShareBtn(p) {
  if (p.rcNo) return '<small class="no">🔒 ' + esc(p.rcNo) + '</small>';
  if (p.sid) return '<small class="ok">🌍 Shared with everyone</small>';
  return '<button class="pill" data-sh="share:' + p.n + '">🌍 Share with everyone</button>' + (p.rc && photoFits(p.rc, photoWeek()) ? ' <small class="ok">🏆 Fits this week\'s challenge</small>' : '');
}
function shotsHtml() {
  const S = mp.shots, now = Date.now();
  if (!mp.me) return '<h3>🌍 Everyone</h3><p class="sub">Real pilots share their shots here. Set up your online pilot first: <b>Pilots of Bharat</b> (P on the title screen).</p>';
  if (!mp.on) return '<h3>🌍 Everyone</h3><p class="sub">' + (mpUrl() ? 'Connecting to the pilots server…' : 'No pilots server is set up for this game.') + '</p>';
  if (!S.ok) return '<div class="consent"><h3>🌍 Everyone: shots from real pilots</h3><p class="sub">Share how you took a photo, and see other pilots\' shots drawn in your own game.</p><ul>' +
    '<li>✅ <b>Shared:</b> where the camera was, the time of day, the weather and the season, your wing, filter and frame, and your pilot name.</li>' +
    '<li>🚫 <b>Never shared:</b> the picture itself, anything you type, and your home ground (shots taken there stay on your phone).</li>' +
    '<li>💬 No comments: other pilots can only react with 🙏 🔥 😍 🪂.</li>' +
    '<li>🗑 Delete your shared shots one by one or all at once, whenever you like; the server deletes them after 90 days anyway.</li>' +
    '<li>⚑ Anything wrong can be reported, and enough reports hide a shot.</li></ul>' +
    '<label class="chk"><input type="checkbox" id="shAdult"> I am 18 or older</label><button class="pill" id="shJoin" data-sh="join" disabled>Turn on 🌍 Everyone</button></div>';
  const tab = S.tab, list = S[tab];
  let h = '<div class="shtabs">' + [['new', '🆕 New'], ['top', '⭐ Top this week'], ['week', '🏆 Challenge'], ['mine', '👤 Mine']].map(([k, l]) => '<button class="pill' + (k === tab ? ' on' : '') + '" data-sh="tab:' + k + '">' + l + '</button>').join('') +
    '<button class="pill" data-sh="reload" title="Refresh">↻</button></div>' + (S.note ? '<p class="sub warn">' + esc(S.note) + '</p>' : '');
  if (tab === 'week') {   // the weekly photo challenge: the theme, the prizes, last week's places
    const I = S.wk, wk = I ? I.week : photoWeek(now), T = photoTheme(wk), L = I && I.last, LT = L && photoThemeById(L.theme);
    h += '<div class="chal"><b>' + T[1] + '</b><small>' + esc(T[2]) + ' · ' + photoLeft(now) + '</small><p class="sub">Share a photo that fits from the 📰 Feed tab and it is entered. Most reactions by Sunday night (UTC) wins: ◉ ' + PHOTO_PRIZE.join(' / ') + ' for the top three, one place per pilot. Reactions to an entry are final when the week ends.</p></div>' +
      (L && L.top && L.top.length ? '<p class="sub">Last week' + (LT ? ' · ' + LT[1] : '') + ': ' + L.top.map(e => ['🥇', '🥈', '🥉'][e.place - 1] + ' @' + esc(e.name) + ' (' + e.n + ')').join(' · ') + '</p>' : '');
  }
  if (!list) return h + '<p class="sub">Loading…</p>';
  const ok = list.filter(P => shotValid(P.r));
  if (!ok.length) h += '<p class="sub">' + (tab === 'week' ? 'No entries yet this week. Take a photo that fits (P in flight, Shift+P for photo mode) and share it from the 📰 Feed tab.' : tab === 'mine' ? 'Nothing shared yet. Take a photo (P in flight, Shift+P for photo mode), then press 🌍 Share on it in the 📰 Feed tab.' : 'No shots here yet. Be the first: share one from the 📰 Feed tab.') + '</p>';
  else h += '<div class="shots">' + ok.map((P, i) => {
    const th = shotV.thumbs.get(P.id), W = WEATHERS[P.r.wx], hue = [...P.id].reduce((a, c) => a + c.charCodeAt(0) * 7, 0) % 360;
    return '<div class="shotc' + (P.hidden ? ' hid' : '') + '"><button class="sv" data-sh="view:' + i + '" title="View this shot">' +
      (th ? '<img src="' + th + '" alt="">' : '<span class="ph" style="--h:' + hue + '">' + W[5] + '</span>') + '<i>▶</i></button>' +
      '<div class="sm"><b>' + (tab === 'week' ? '<em class="rk">#' + (i + 1) + '</em> ' : '') + '@' + esc(P.name) + '</b><small>' + esc(shotWhere(P.r)) + ' · ' + shotClock(P.r) + ' · ' + SEASONS[P.r.s][1] + ' · ' + feedAgo(now - P.t) + '</small>' +
      '<span class="rxs">' + SHOT_REACTS.map(([k, e]) => '<em' + (P.my === k ? ' class="on"' : '') + '>' + e + ' ' + (P.n[k] || 0) + '</em>').join('') + '</span>' +
      (P.mine ? (P.hidden ? '<small class="warn">Hidden from others after reports</small>' : '') + '<button class="pill" data-sh="del:' + esc(P.id) + '">🗑 Delete</button>' : '') + '</div></div>';
  }).join('') + '</div>';
  return h + '<p class="sub fine">' + (S.forget ? 'Delete every shot you shared and turn 🌍 Everyone off? <button class="pill" data-sh="forget2">Yes, delete them</button> <button class="pill" data-sh="forgetx">Cancel</button>'
    : 'Each shot is drawn by your game from the pilot\'s settings. <button class="pill" data-sh="forget">Stop sharing and delete all mine</button>') + '</p>';
}
// the Everyone tab after a reply from the server: only its own box is redrawn (the feed keeps its scroll)
function shotsRefresh() {
  const S = mp.shots;
  if (mp.me && !mp.on && !mp.ws) mpConnect(true);
  if (S.ok && !S[S.tab] && S.wait !== S.tab) { S.wait = S.tab; shotsAsk(S.tab); }
  const box = document.getElementById('shotsBox'); if (box && !shot.on) box.innerHTML = shotsHtml();
  document.querySelectorAll('.phone .shs[data-n]').forEach(el => { const p = (feedOf(logbook).posts || []).find(q => q.n === +el.dataset.n); if (p) el.innerHTML = shotShareBtn(p); });
}
game.ui.photoPrize = P => {   // a place in last week's photo challenge: its coins, once
  const c = photoPrize(logbook, P); if (!c) return;
  const eb = logbook.endless || (logbook.endless = { best: 0, coins: 0, km: 0, combo: 0 }); eb.coins += c; saveLog(logbook);
  const T = photoThemeById(P.theme);
  toast(['🥇', '🥈', '🥉'][P.place - 1] + ' ' + ['First', 'Second', 'Third'][P.place - 1] + ' in last week\'s photo challenge!', (T ? T[1] + ' · ' : '') + P.n + ' reactions · ◉ ' + c);
};
game.ui.shotsRefresh = () => { if (mp.shots.wait && mp.shots[mp.shots.wait]) mp.shots.wait = ''; shotsRefresh(); };
function shotsBind() {
  const root = document.querySelector('#ui .phone'); if (!root) return;
  root.addEventListener('change', e => { if (e.target.id === 'shAdult') { const b = document.getElementById('shJoin'); if (b) b.disabled = !e.target.checked; } });
  root.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-sh]'); if (!el || el.disabled) return;
    const [a, v] = el.dataset.sh.split(':'), S = mp.shots;
    if (a === 'join') { const c = document.getElementById('shAdult'); if (c && c.checked) { el.disabled = true; el.textContent = 'Turning on…'; mpSendSoon({ t: 'shotsJoin', adult: true }); } }
    else if (a === 'share') {
      const p = feedOf(logbook).posts.find(q => q.n === +v); if (!p || !p.rc || p.sid) return;
      if (!mp.me) { toast('🌍 Set up your online pilot first', 'Pilots of Bharat: P on the title screen'); return; }
      if (!S.ok) { uiKeys['t' + SHOTS_TAB](); return; }   // the opt-in comes first
      el.disabled = true; el.textContent = 'Sharing…'; S.note = '';
      mpSendSoon({ t: 'shot', r: p.rc, lid: p.n });
    }
    else if (a === 'tab') { S.tab = v; S.note = ''; S.forget = false; shotsRefresh(); }
    else if (a === 'reload') { S[S.tab] = null; S.wait = ''; S.note = ''; shotsRefresh(); }
    else if (a === 'view') {
      const list = (S[S.tab] || []).filter(P => shotValid(P.r));
      shotOpen(list, +v, () => { phoneTab = SHOTS_TAB; phoneFeed(); });
    }
    else if (a === 'del') { el.disabled = true; mpSendSoon({ t: 'unshot', id: v }); }
    else if (a === 'forget') { S.forget = true; shotsRefresh(); }
    else if (a === 'forgetx') { S.forget = false; shotsRefresh(); }
    else if (a === 'forget2') { S.forget = false; mpSendSoon({ t: 'shotsForget' }); }
  });
}
const FEED_HOW = { gold: 'Around sunrise or sunset', night: 'After dark', rain: 'Out in the rain', storm: 'Within 1.5 km of a storm (Shift+K)', bolt: 'Just as lightning strikes',
  wild: 'A wild animal ahead, close', art: 'Shot in photo mode (Shift+P) with a filter or frame', moment: 'An encounter in the frame: a baraat, kites, vultures, Vikram', high: 'Higher than 4,000 m', mon: 'A monument postcard', jeep: 'Your crew\'s jeep ahead, close', space: 'From the rocket in orbit', moon: 'At the Moon' };
game.ui.phoneScreen = phoneScreen;
// likes come in while you fly: a HUD line when a post passes 50, 100, 250… likes
setInterval(() => {
  if (flow.mode !== 'flight' || !flow.endless || !logbook.feed || toastT > 0) return;
  const m = feedNotify(logbook.feed, Date.now()); if (!m) return;
  saveLog(logbook); hudToast.textContent = m; hudToast.className = 'on'; toastT = 3;
}, 12000);
// the gallery tab: newest first; tap a photo to see it large, save it as a file or delete it
function galleryFill() {
  const box = document.getElementById('gallery'); if (!box) return;
  photoList().then(a => {
    if (!a.length) { box.innerHTML = '<p class="sub">No photos yet. Press <b>P</b> while you fly, ride or walk to take one; each lands here with where you were.</p>'; return; }
    box.innerHTML = '<p class="sub">' + a.length + ' photo' + (a.length > 1 ? 's' : '') + ' on this device · tap one to open it</p><div class="gal">' +
      a.map(p => '<button class="ph" data-id="' + p.id + '"><img src="' + p.img + '" alt=""><small>' + esc(p.where) + '</small></button>').join('') + '</div>';
    box.querySelectorAll('.ph').forEach(b => b.onclick = () => { const p = a.find(q => q.id === +b.dataset.id); if (p) galleryOpen(p); });
  }).catch(() => { box.innerHTML = '<p class="sub">This browser is not letting the game keep photos (private window?).</p>'; });
}
function galleryOpen(p) {
  const d = document.createElement('div'); d.className = 'galview';
  const nm = 'billing-sky-' + p.where.replace(/[^\w]+/g, '-').toLowerCase() + '-' + p.id + '.jpg';
  d.innerHTML = '<img src="' + p.img + '" alt=""><p>' + esc(p.where) + ' · ' + esc(new Date(p.when).toLocaleString('en-IN')) + '</p>' +
    '<div class="btns"><a class="b" download="' + nm + '" href="' + p.img + '">⬇ Save</a><button data-x="del">🗑 Delete</button><button data-x="close">Close</button></div>';
  d.onclick = e => {
    const x = e.target.dataset && e.target.dataset.x;
    if (x === 'del') { photoDelete(p.id).then(() => { d.remove(); galleryFill(); }); }
    else if (x === 'close' || e.target === d) d.remove();
  };
  document.body.appendChild(d);
}

// ---- 📚 Gyaan: the phone app for the learning games (learn.js) ----
const gy = { v: '', p: null, post: '', t: null, a: null, msg: '' };
function gyCoins(n) {
  if (run.on) run.coins += n; else { const eb = logbook.endless || (logbook.endless = { best: 0, coins: 0, km: 0, combo: 0 }); eb.coins += n; }
  saveLog(logbook); checkAch();
}
function gyShow(title, body, keys) {
  keys = phoneKeys(Object.assign({ gyhome: () => { gy.v = ''; phoneGyaan(); } }, keys || {}));
  if (gy.v) keys.back = keys.gyhome;
  show('<div class="panel brief phone gy">' + phoneBar() + '<h2>' + title + '</h2>' + (gy.msg ? '<p class="note">' + esc(gy.msg) + '</p>' : '') + body +
    '<div class="btns">' + (gy.v ? '<button data-act="gyhome">‹ Gyaan</button>' : '') + '</div>' + phoneFoot() + '</div>', keys);
  gy.msg = '';
}
function gyTravel(w) { clearInterval(phoneTick); phone.app = ''; journeyPicker(w); }
function phoneGyaan() {
  const L = lrnBook(), keys = {}, d = todayKey(), Q = dailyQuestion(d), done = L.daily[d];
  keys.peh = () => { gy.v = 'peh'; gy.p = null; gyPeh(); };
  keys.post = () => { gy.v = 'post'; gyPost(); };
  keys.trails = () => { gy.v = 'trails'; gyTrails(); };
  keys.time = () => { gy.v = 'time'; gy.t = null; gyTime(); };
  keys.ant = () => { gy.v = 'ant'; gy.a = null; gyAnt(); };
  keys.book = () => { gy.v = 'book'; gyBook(); };
  Q.opts.forEach((o, i) => { keys['dq' + i] = () => {
    if (L.daily[d]) return;
    const ok = i === Q.ans; L.daily[d] = ok ? 2 : 1; gyCoins(ok ? 15 : 3); d3Collect('quiz'); repEvent(logbook, 'quiz', ok);
    gy.msg = (ok ? '✓ Sahi! ◉ 15 · ' : '✗ Not quite · ') + Q.why; phoneGyaan();
  }; });
  const T = L.trailOn && TRAILS.find(t => t.id === L.trailOn), S = T && trailNext(T, L);
  const tile = (act, icon, name, sub) => '<button class="app" data-act="' + act + '"><i>' + icon + '</i><b>' + name + '</b><small>' + esc(sub) + '</small></button>';
  gyShow('📚 Gyaan', '<p class="sub">Learn India as you fly: everything here is real, and every answer earns coins.</p>' +
    '<h3>❓ Aaj ka Sawaal</h3><p class="clue">' + esc(Q.q) + '</p>' +
    (done ? '<p class="sub">' + (done === 2 ? '✓ answered right today' : 'answered today') + ' · a new question tomorrow</p>'
      : Q.opts.map((o, i) => '<button class="opt" data-act="dq' + i + '">' + esc(o) + '</button>').join('')) +
    (T ? '<p class="note">' + T.icon + ' On the trail: ' + esc(T.name) + ' · next: ' + esc(S ? (S[1] ? S[1] + ', ' : '') + WORLDS[S[0]].name : '—') + '</p>' : '') +
    (L.post ? '<p class="note">✉ A letter in your bag for PIN ' + L.post.pin + '</p>' : '') +
    '<div class="apps">' +
    tile('peh', '🧩', 'Pehchaan', L.pehchaan.right + ' right · where am I?') +
    tile('trails', '🧭', 'Trails', nk(L.trailDone) + ' / ' + TRAILS.length + ' · rivers, freedom, faiths, monsoon') +
    tile('post', '✉', 'Dakiya', L.posted + ' delivered · PIN codes') +
    tile('time', '🕰', 'Itihaas', lrnCount(L.eras) + ' / ' + ERAS.length + ' cards · timeline') +
    tile('ant', '🎶', 'Antakshari', 'best chain ' + L.ant.best) +
    tile('book', '📒', 'My collections', 'phrasebook, stamps, crops, crafts, stars, notebook') +
    '</div>', keys);
}
// 1 · Pehchaan
function gyPeh() {
  const L = lrnBook(), keys = {};
  if (!gy.p) gy.p = Object.assign(pehchaanRound((Date.now() & 0xffffff) ^ (L.pehchaan.n * 7919)), { shown: 1, picked: -1 });
  const P = gy.p, pts = Math.max(1, P.clues.length - P.shown + 1);
  keys.more = () => { if (P.shown < P.clues.length) P.shown++; gyPeh(); };
  keys.next = () => { gy.p = null; gyPeh(); };
  keys.go = () => gyTravel(P.w);
  P.opts.forEach((o, i) => { keys['o' + i] = () => {
    if (P.picked >= 0) return; P.picked = i; L.pehchaan.n++;
    if (i === P.ans) { L.pehchaan.right++; L.pehchaan.streak++; gyCoins(pts * 4); } else { L.pehchaan.streak = 0; saveLog(logbook); }
    gyPeh();
  }; keys['m' + i] = keys['o' + i]; });
  const S = STATES[WORLD_STATE[P.w]];
  gyShow('🧩 Pehchaan · where am I?', '<p class="sub">Read the clues and name the state. Fewer clues, more coins (◉ ' + pts * 4 + ' now). Streak ' + L.pehchaan.streak + ' · ' + L.pehchaan.right + ' / ' + L.pehchaan.n + ' right</p>' +
    P.clues.slice(0, P.picked >= 0 ? P.clues.length : P.shown).map(c => '<p class="clue">' + esc(c) + '</p>').join('') +
    (P.picked < 0 ? (P.shown < P.clues.length ? '<button data-act="more" class="mini">Another clue</button>' : '') +
      P.opts.map((o, i) => '<button class="opt" data-act="o' + i + '"><kbd>' + (i + 1) + '</kbd> ' + esc(o) + '</button>').join('')
      : '<p class="' + (P.picked === P.ans ? 'ok' : 'no') + '"><b>' + (P.picked === P.ans ? '✓ Sahi! ' : '✗ It was ' + esc(S[0]) + '. ') + '</b>' + esc(WORLDS[P.w].name) + ', ' + esc(S[0]) + ' · capital ' + esc(S[1]) + '</p>' +
        '<div class="btns"><button class="go" data-act="next">Next place</button><button data-act="go">Fly there</button></div>'), keys);
}
// 4 · Dakiya
function gyPost() {
  const L = lrnBook(), keys = {};
  keys.take = () => { L.post = dakiyaLetter(Date.now() & 0xffffff); saveLog(logbook); gyPost(); };
  keys.hint = () => { if (L.post) { L.post.hint = true; saveLog(logbook); } gyPost(); };
  keys.drop = () => { L.post = null; saveLog(logbook); gyPost(); };
  keys.go = () => { if (L.post) gyTravel(L.post.w); };
  const zones = PIN_ZONES.map((z, i) => i ? '<li class="open"><i>' + i + '</i><b>' + esc(z) + '</b></li>' : '').join('');
  const P = L.post && PINS.find(p => p[0] === L.post.pin);
  gyShow('✉ Dakiya · the postman', '<p class="sub">Every Indian address has a six-digit PIN (Postal Index Number), in use since 15 August 1972. The first digit is the zone; the last three pick the post office. Read the PIN, work out the town, travel there and walk to deliver. ' + L.posted + ' delivered.</p>' +
    (L.post ? '<p class="clue">To: <b>' + esc(L.post.name) + '</b><br>' + (L.post.hint ? esc(P[1]) : '…') + '<br><span class="pin">' + L.post.pin + '</span></p>' +
      '<p class="sub">Zone ' + L.post.pin[0] + ': ' + esc(PIN_ZONES[+L.post.pin[0]]) + '</p><div class="btns">' + (L.post.hint ? '<button class="go" data-act="go">Travel to ' + esc(P[1]) + '</button>' : '<button data-act="hint">Show the town (◉ 25 → ◉ 10)</button>') + '<button data-act="drop">Return the letter</button></div>'
      : '<div class="btns"><button class="go" data-act="take">Pick up a letter</button></div>') +
    '<h3>The PIN zones</h3><ul class="passport">' + zones + '</ul>', keys);
}
// 2 · 9 · 10 · 11 · the trails
function gyTrails() {
  const L = lrnBook(), keys = {};
  TRAILS.forEach((T, i) => {
    keys['t' + i] = () => { trailStart(T.id); saveLog(logbook); gy.msg = T.icon + ' ' + T.name + ': first stop ' + (T.stops[0][1] ? T.stops[0][1] + ', ' : '') + WORLDS[T.stops[0][0]].name; gyTrails(); };
    keys['g' + i] = () => { const S = trailNext(T, L); if (S) gyTravel(S[0]); };
  });
  keys.stop = () => { L.trailOn = ''; saveLog(logbook); gyTrails(); };
  gyShow('🧭 Trails', '<p class="sub">Choose a trail and fly to each stop in turn: a place (get within 400 m) or a whole world. One trail at a time.</p><ul class="shop">' +
    TRAILS.map((T, i) => { const n = L.trail[T.id] || 0, on = L.trailOn === T.id, S = trailNext(T, L);
      return '<li class="' + (L.trailDone[T.id] ? 'own' : '') + '"><div><b>' + T.icon + ' ' + esc(T.kind) + ': ' + esc(T.name) + '</b><small>' +
        (on ? 'on it · ' + n + ' / ' + T.stops.length + ' · next ' + esc(S ? (S[1] ? S[1] + ', ' : '') + WORLDS[S[0]].name : '') : (L.trailDone[T.id] ? '✓ done · ' : '') + T.stops.length + ' stops: ' + esc(T.stops.map(s => s[1] || WORLDS[s[0]].name).join(' → '))) +
        '</small></div>' + (on ? '<button data-act="g' + i + '">Travel</button>' : '<button data-act="t' + i + '">' + (L.trailDone[T.id] ? 'Again' : 'Start') + '</button>') + '</li>'; }).join('') + '</ul>' +
    (L.trailOn ? '<div class="btns"><button data-act="stop">Leave the trail</button></div>' : ''), keys);
}
// 8 · Itihaas: tap the cards from oldest to newest
function gyTime() {
  const L = lrnBook(), keys = {};
  if (!gy.t) {
    const have = ERAS.map((e, i) => i).filter(i => L.eras[i]), pool = have.length >= 4 ? have : ERAS.map((e, i) => i);
    gy.t = { cards: lrnShuffle(pool.slice(), lrnRng(Date.now() & 0xffffff)).slice(0, 5), got: [], miss: 0 };
  }
  const T = gy.t, left = T.cards.filter(i => !T.got.includes(i)), oldest = left.reduce((a, b) => ERAS[a][1] < ERAS[b][1] ? a : b, left[0]);
  T.cards.forEach(i => { keys['c' + i] = () => {
    if (T.got.includes(i)) return;
    if (i === oldest) { T.got.push(i); if (T.got.length === T.cards.length) { const c = Math.max(2, 15 - T.miss * 4); gyCoins(c); gy.msg = '🕰 In order! ◉ ' + c; } }
    else { T.miss++; gy.msg = '✗ ' + ERAS[i][0] + ' is ' + ERAS[i][2] + ': something here is older'; }
    gyTime();
  }; });
  keys.again = () => { gy.t = null; gyTime(); };
  gyShow('🕰 Itihaas · the timeline', '<p class="sub">Tap the cards from the oldest to the newest. Cards come from the places you visit (' + lrnCount(L.eras) + ' / ' + ERAS.length + ' collected; until you have 4, any card can come up).</p>' +
    (T.got.length ? '<ol class="board">' + T.got.map(i => '<li><b>' + esc(ERAS[i][0]) + '</b><small>' + esc(ERAS[i][3]) + '</small><span>' + esc(ERAS[i][2]) + '</span></li>').join('') + '</ol>' : '') +
    left.map(i => '<button class="opt" data-act="c' + i + '">' + esc(ERAS[i][0]) + '</button>').join('') +
    (left.length ? '' : '<div class="btns"><button class="go" data-act="again">Play again</button></div>'), keys);
}
// 14 · place Antakshari against Dadi
function gyAnt() {
  const L = lrnBook(), keys = {};
  if (!gy.a) { const first = ANT_WORDS[Math.floor(Math.random() * ANT_WORDS.length)]; gy.a = { word: first, used: [first], chain: 0, over: '' }; }
  const A = gy.a, R = A.over ? null : antRound(A.word, A.used, (Date.now() & 0xffff) + A.chain);
  if (!R && !A.over) A.over = 'No place left that starts with "' + antLast(A.word).toUpperCase() + '": you win this one!';
  if (R) R.opts.forEach((o, i) => { keys['o' + i] = () => {
    if (i !== R.ans) { A.over = '✗ ' + o + ' starts with "' + antFirst(o).toUpperCase() + '", not "' + R.need.toUpperCase() + '". ' + R.opts[R.ans] + ' would do.'; }
    else {
      A.chain++; A.used.push(o); if (A.chain > L.ant.best) { L.ant.best = A.chain; } gyCoins(2);
      const d = antDadi(o, A.used, A.chain * 31 + 5);
      if (!d) { A.over = 'Dadi can\'t think of a place starting with "' + antLast(o).toUpperCase() + '". You win! 🎉'; gyCoins(10); }
      else { A.word = d; A.used.push(d); }
    }
    saveLog(logbook); gyAnt();
  }; keys['m' + i] = keys['o' + i]; });
  keys.again = () => { gy.a = null; gyAnt(); };
  gyShow('🎶 Place Antakshari', '<p class="sub">Dadi names a place. Answer with one that starts with its LAST letter. Chain ' + A.chain + ' · best ' + L.ant.best + '</p>' +
    '<p class="clue">👵 Dadi: <b>' + esc(A.word) + '</b></p>' +
    (A.over ? '<p class="note">' + esc(A.over) + '</p><div class="btns"><button class="go" data-act="again">Play again</button></div>'
      : '<p class="sub">Starts with <b>' + R.need.toUpperCase() + '</b>:</p>' + R.opts.map((o, i) => '<button class="opt" data-act="o' + i + '"><kbd>' + (i + 1) + '</kbd> ' + esc(o) + '</button>').join('')), keys);
}
// the collections
function gyBook() {
  const L = lrnBook(), li = (got, icon, title, sub) => '<li class="' + (got ? 'got' : 'open') + '"><i>' + (got ? icon : '?') + '</i><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></li>';
  gyShow('📒 My collections',
    '<h3>🗣 Bhasha phrasebook · ' + lrnCount(L.lang) + ' / ' + LANGS.length + '</h3><p class="sub">Press E beside a villager: they greet you in their own language.</p><ul class="passport">' +
      LANGS.map((g, i) => li(L.lang[i], '🗣', L.lang[i] ? g[0] + (g[7] ? ' ✦' : '') : '? · ' + g[6], L.lang[i] ? (g[1] ? g[1] + ' · ' : '') + g[2] + ' — ' + g[3] + (g[5] ? ' · thanks: ' + g[5] : '') : '')).join('') + '</ul><p class="sub">✦ one of the 22 languages of the Constitution\'s Eighth Schedule</p>' +
    '<h3>🪪 Rajya stamps · ' + lrnCount(L.states) + ' / ' + STATES.length + '</h3><ul class="passport">' +
      STATES.map((S, i) => li(L.states[i], '🪪', S[0], L.states[i] ? 'capital ' + S[1] + ' · ' + S[3] + (S[4] ? ' · ' + S[4] : '') : 'fly to a world here')).join('') + '</ul><p class="sub">Not yet flyable: ' + esc(STATES_LATER.join(', ')) + '</p>' +
    '<h3>🌾 Khet se Thali · ' + lrnCount(L.crops) + ' / ' + CROPS.length + '</h3><ul class="passport">' +
      CROPS.map((C, i) => li(L.crops[i], C[1], C[0], L.crops[i] ? C[3] : WORLDS[C[2]].name + ': fly through the green beacon, below 250 m')).join('') + '</ul>' +
    '<h3>🧵 Haath ka Hunar · ' + lrnCount(L.crafts) + ' / ' + CRAFTS.length + '</h3><p class="sub">Taste the dish at a world\'s dhaba, then press E again. 5 crafts unlock the Madhubani wing, 12 the Pattachitra wing.</p><ul class="passport">' +
      CRAFTS.map((C, i) => li(L.crafts[i], '🧵', C[0], L.crafts[i] ? C[2] : WORLDS[C[1]].name)).join('') + '</ul>' +
    '<h3>✨ Taaron ki Udaan · ' + lrnCount(L.stars) + ' / ' + STARS.length + '</h3><p class="sub">Be at a dark-sky world (Tso Moriri, Spiti, Nubra, Pangong, Jaisalmer, the Rann) after 7:30 pm.</p><ul class="passport">' +
      STARS.map((S, i) => li(L.stars[i], '✨', L.stars[i] ? S[0] + ' = ' + S[1] : '?', L.stars[i] ? S[3].replace('LAT°', 'your latitude in degrees') : '')).join('') + '</ul>' +
    '<h3>📓 Kalam\'s notebook · ' + lrnCount(L.kalam) + ' / ' + KALAM.length + '</h3><ul class="passport">' +
      KALAM.map(K => li(L.kalam[K[0]], '📓', L.kalam[K[0]] ? K[1] : '? a page still blank', L.kalam[K[0]] ? K[2] : '')).join('') + '</ul>' +
    '<h3>🕰 Itihaas cards · ' + lrnCount(L.eras) + ' / ' + ERAS.length + '</h3><ul class="passport">' +
      ERAS.map((E, i) => { const n = ERAS.filter(e => e[4] === E[4]).length, k = ERAS.slice(0, i).filter(e => e[4] === E[4]).length + 1;
      return li(L.eras[i], '🕰', L.eras[i] ? E[0] + ' · ' + E[2] : '?', L.eras[i] ? E[3] : 'visit ' + WORLDS[E[4]].name + (n > 1 ? ' (card ' + k + ' of ' + n + ' there)' : '')); }).join('') + '</ul>');
}

// ---- 🎯 Play & learn (play.js): Daily 3, the treasure hunt, the Jungle Journal and the India puzzle ----
const playUI = { v: '', msg: '' };
function plShow(title, body, keys) {
  keys = phoneKeys(Object.assign({ plhome: () => { playUI.v = ''; phonePlay(); } }, keys || {}));
  if (playUI.v) keys.back = keys.plhome;
  show('<div class="panel brief phone gy pl">' + phoneBar() + '<h2>' + title + '</h2>' + (playUI.msg ? '<p class="note">' + esc(playUI.msg) + '</p>' : '') + body +
    '<div class="btns">' + (playUI.v ? '<button data-act="plhome">‹ Play</button>' : '') + '</div>' + phoneFoot() + '</div>', keys);
  playUI.msg = '';
}
function phonePlay() {
  const keys = { utsav: () => { playUI.v = 'utsav'; plUtsav(); }, fun: () => { playUI.v = 'fun'; plFun(); }, khel: () => { playUI.v = 'khel'; plKhel(); }, rep: () => { playUI.v = 'rep'; plReport(); }, vijay: () => { playUI.v = 'vijay'; plVijay(); }, khoj: () => { playUI.v = 'khoj'; plKhoj(); }, jj: () => { playUI.v = 'jj'; plJournal(); }, puz: () => { phone.app = ''; puzzleOpen(true); } };
  const P = logbook.puz || {}, K = logbook.khoj || {};
  const tile = (act, icon, name, sub) => '<button class="app" data-act="' + act + '"><i>' + icon + '</i><b>' + name + '</b><small>' + esc(sub) + '</small></button>';
  plShow('🎯 Play & learn', d3HTML() + '<div class="apps">' +
    tile('vijay', '🏰', 'Bharat Vijay', (V => { const my = vjMyClub(), T = vjTable(V), i = T.findIndex(t => t.c === my); return my < 0 ? 'capture forts for a club' : '#' + (i + 1) + ' of ' + T.length + ' · ' + T[i].n + ' forts'; })(vjView(Date.now()))) +
    tile('khoj', '🗝', 'Khazana Khoj', khoj.on ? 'clue ' + (khoj.i + 1) + ' of ' + khoj.list.length + ' · ' + khojHeat(khoj.d) : 'a treasure hunt · ' + (K.chests || 0) + ' chests') +
    tile('utsav', '🪔', 'Festivals', (T => T ? 'today: ' + UTS[T].name : utsDone().length + ' / ' + nk(UTS) + ' joined')(Object.keys(UTS).find(k => utsToday(k, utsNow())))) +
    tile('khel', '🏏', 'Sports & stall', 'cricket, kabaddi, sky steps, chai') +
    tile('fun', '🎡', 'Rides & games', 'coasters, ghosts, safaris · ' + nk(logbook.fun) + ' done') +
    tile('jj', '📔', 'Jungle Journal', nk(logbook.jj) + ' / ' + JJ.length + ' animals') +
    tile('puz', '🧩', 'India puzzle', P.best ? '★'.repeat(P.best) + ' best · ' + nk(P.got) + ' / ' + IMAP.labels.length + ' placed' : 'drag the states onto the map') +
    tile('rep', '👪', 'Parent report', (R => R.min + ' min · ' + R.quiz + ' questions this week')(repOf(logbook, Date.now()))) +
    '</div>', keys);
}
// what to ride and play, and where: a button takes you to the place (fun.js: Q starts it there)
const FUN_TOP = ['Wonderla', 'Bhangarh Fort', 'Imagicaa', 'EsselWorld', 'Agrasen ki Baoli', 'Kaziranga', 'Dal Lake', 'Darjeeling Hills', 'Gulmarg', 'Statue of Unity', 'Atal Setu', 'Red Fort', 'Haridwar', 'Jaisalmer Fort', 'Kerala Backwaters', 'Hampi', 'HITEC City', 'Goa Beaches', 'Sriharikota', 'Ranthambore Fort'];
// the festivals, today's first: what each is, when it really is, and a button that takes you there
function plUtsav() {
  const B = funBook(), keys = {}, now = utsNow(), ids = Object.keys(UTS), today = ids.filter(id => utsToday(id, now)), rows = [...today, ...ids.filter(id => !today.includes(id))].map(id => { const U = UTS[id], i = PLACES.findIndex(p => p.name === U.at), b = B[U.at + '|' + id]; if (i < 0) return ''; keys['uts' + i] = () => goPlace(i);
    return '<div style="display:flex;align-items:center;gap:10px;padding:8px 4px;border-bottom:1px solid #fff2;text-align:left"><span style="flex:1"><b>' + U.icon + ' ' + esc(U.name) + (b ? ' ' + '★'.repeat(b) : '') + '</b><br><span class="sub">' + esc(utsWhose(U)) + ' · ' + esc(U.at) + ' · ' + esc(utsWhen(id, now)) + '<br>' + esc(U.why) + (b ? '<br>📖 ' + esc(U.fact) : '') + '</span></span><button data-act="uts' + i + '">Go</button></div>'; });
  plShow('🪔 Festivals · ' + utsDone().length + ' / ' + rows.length, '<p class="sub">Join in the way people do: pull the chariot, walk with the procession, light lamps, serve food. There are festivals of ' + new Set(ids.map(id => utsFaith(UTS[id])).filter(Boolean)).size + ' faiths and ' + ids.filter(id => UTS[id].tribe).length + ' tribal peoples here. You can join on any day here; the real season is written under each name. Go there and press Q (on a phone: the big button).</p>' + rows.join(''), keys);
}
// the games of khel.js: where to play each, how you have done, and what to add to the chai stall
function plKhel() {
  const B = khelBook(), FB = funBook(), keys = {}, w = worldOf(g.px, g.pz);
  const rows = Object.keys(KHEL).map(id => { const K = KHEL[id], at = K.at.split('|').map(n => PLACES.findIndex(p => p.name === n)).filter(i => i >= 0).sort((a, b) => (worldOf(PLACES[b].x, PLACES[b].z) === w) - (worldOf(PLACES[a].x, PLACES[a].z) === w)), star = i => FB[PLACES[i].name + '|' + id] || 0;
    const won = id === 'sky' ? nk(B.best.sky) + ' of ' + at.length + ' climbed' : id === 'chai' ? B.chai.cups + ' cups served' + (B.best.chai ? ' · best shift ' + B.best.chai : '') : (B.win[id] || 0) + ' won';
    return '<h3>' + K.icon + ' ' + esc(K.name.charAt(0).toUpperCase() + K.name.slice(1)) + '</h3><p class="sub">' + esc(K.how) + ' ' + won + '.</p><div class="btns">' + at.slice(0, 5).map(i => { keys[id + i] = () => { const P = PLACES[i]; fun.turn[P.name] = Math.max(0, funAt(P).indexOf(id)); goPlace(i); }; return '<button data-act="' + id + i + '">' + esc(PLACES[i].name) + (star(i) ? ' ' + '★'.repeat(star(i)) : '') + '</button>'; }).join('') + '</div>'; }).join('');
  const away = chAway(khelNow()), shop = Object.keys(CH_UP).map(k => { const U = CH_UP[k], has = chUp(k); keys['ch' + k] = () => { const no = chBuy(logbook, k, run.on ? run.coins : 0); playUI.msg = no || U[1] + ': added to your stall'; if (!no) { sfx('ok'); saveLog(logbook); } plKhel(); };
    return '<div style="display:flex;align-items:center;gap:10px;padding:8px 4px;border-bottom:1px solid #fff2;text-align:left"><span style="flex:1"><b>' + U[0] + ' ' + esc(U[1]) + '</b><br><span class="sub">' + esc(U[3]) + '</span></span>' + (has ? '<b>✓</b>' : '<button data-act="ch' + k + '">◉ ' + U[2] + '</button>') + '</div>'; }).join('');
  plShow('🏏 Sports & stall', '<p class="sub">Go to a place, then press Q there (on a phone: the big button). Each win makes cricket and kabaddi a little harder.</p>' + rows + plKhelFriends(keys) + '<h3>🏮 Your stall</h3><p class="sub">The same stall opens wherever you sell chai. You have ◉ ' + Math.max(0, Math.floor(walletNow())) + '.' + (away ? ' It has earned ◉ ' + away + ' while you were away: open it to collect.' : ' It earns a little while you are away.') + '</p>' + shop, keys);
}
// the nearest place that has a game: in the world you are in if it has one
function khelNear(id) { const w = worldOf(g.px, g.pz); let best = -1, bd = Infinity; for (const n of KHEL[id].at.split('|')) { const i = PLACES.findIndex(p => p.name === n); if (i < 0) continue; const P = PLACES[i], d = Math.hypot(P.x - g.px, P.z - g.pz) + (worldOf(P.x, P.z) === w ? 0 : 1e12); if (d < bd) { bd = d; best = i; } } return best; }
// playing with friends (khel.js): on this phone, turn by turn, or with a room
function plKhelFriends(keys) {
  const M = khel.match, room = typeof mp !== 'undefined' && mp.on && mp.room, O = room && mp.khelOffer && Date.now() - mp.khelOffer.t < 30 * 60000 ? mp.khelOffer : null, n = playUI.n || (playUI.n = 2);
  const go = i => { const P = PLACES[i], id = khel.match.id; fun.turn[P.name] = Math.max(0, funAt(P).indexOf(id)); goPlace(i); };
  for (let k = 2; k <= 4; k++) keys['kn' + k] = () => { playUI.n = k; plKhel(); };
  const btn = (pre, f) => KHEL_IDS.map(id => { keys[pre + id] = () => f(id); return '<button data-act="' + pre + id + '">' + KHEL[id].icon + ' ' + esc(KHEL[id].name) + '</button>'; }).join('');
  let h = '<h3>👥 Play with friends</h3><p class="sub">On one phone: everyone gets the same balls, steps or customers, one after another. Pass the phone when your turn ends. Most runs, most points, the fastest climb or the most cups wins.</p>' +
    '<div class="btns">' + [2, 3, 4].map(k => '<button data-act="kn' + k + '"' + (k === n ? ' style="outline:2px solid #ffb347"' : '') + '>' + k + ' players</button>').join('') + '</div><div class="btns">' + btn('km', id => { const i = khelNear(id); if (i < 0) return; khelMatchNew(id, i, n); go(i); }) + '</div>';
  if (O) { keys.kjoin = () => { const N = khelMatchNew(O.id, O.pi, 1, true, O.s, O.name); if (!N) return; for (const q of O.got || []) khelFar(O.id, O.pi, O.s, q.who, q.name, q.a, q.b, q.d); mp.khelOffer = null; go(O.pi); };
    h += '<p class="clue">' + KHEL[O.id].icon + ' ' + esc(O.name) + ' challenges room ' + mp.room + ': ' + esc(KHEL[O.id].name) + ' at ' + esc(PLACES[O.pi].name) + '</p><div class="btns"><button data-act="kjoin">Take it up</button></div>'; }
  h += room ? '<p class="sub">Friends far away, in room ' + mp.room + ': challenge them. Each of you plays the same game, and the scores come to everyone.</p><div class="btns">' + btn('kr', id => { const i = khelNear(id); if (i < 0) return; const N = khelMatchNew(id, i, 1, true); mpSend({ t: 'khel', op: 'start', g: KHEL_IDS.indexOf(id), p: i, s: N.seed }); go(i); }) + '</div>'
    : '<p class="sub">Friends far away? Make or join a room in Pilots, then challenge it here.</p>';
  if (M) { keys.kend = () => { khel.match = null; playUI.msg = 'Match ended'; plKhel(); }; const K = KHEL[M.id], T = khelTable(M);
    h += '<p class="clue">' + K.icon + ' ' + esc(K.name) + ' at ' + esc(M.place) + (M.room ? ' · room' : '') + ' · ' + (M.over ? 'finished' : M.at >= 0 ? esc(M.who[M.at].name) + (M.room ? ': go there and press Q' : '\'s turn: go there and press Q') : 'waiting for friends\' scores') + '</p>' + (T.length ? '<p class="sub">' + T.map(esc).join('<br>') + '</p>' : '') + '<div class="btns">' + (M.over ? '' : M.at >= 0 ? '<button data-act="kgo">Go to ' + esc(M.place) + '</button>' : '') + '<button data-act="kend">' + (M.over ? 'Clear' : 'End the match') + '</button></div>';
    keys.kgo = () => go(M.pi); }
  return h;
}
function plFun() {
  const B = funBook(), keys = {}, rows = [];
  FUN_TOP.forEach(n => { const i = PLACES.findIndex(p => p.name === n); if (i < 0) return; keys['fun' + i] = () => goPlace(i);
    rows.push('<div style="display:flex;align-items:center;gap:10px;padding:8px 4px;border-bottom:1px solid #fff2;text-align:left"><span style="flex:1"><b>' + esc(n) + '</b><br><span class="sub">' + funAt(PLACES[i]).map(id => FUN[id].icon + ' ' + FUN[id].name + (B[n + '|' + id] ? ' ' + '★'.repeat(B[n + '|' + id]) : '')).join(' · ') + '</span></span><button data-act="fun' + i + '">Go</button></div>'); });
  plShow('🎡 Rides & games', '<p class="sub">Every place has something to do. Get within 400 m of it, walking or flying low, and press Q (on a phone: the big button; on a controller: d-pad down). Q again gets you off.</p>' + rows.join(''), keys);
}
function plKhoj() {
  const keys = {
    start: () => { const why = khojStart(g); if (why) { playUI.msg = why; plKhoj(); return; } sfx('place'); phoneClose(); toast('🗝 Treasure hunt! Clue 1 of ' + khoj.list.length, khoj.clue); },
    team: () => { const why = khojStart(g); if (why) { playUI.msg = why; plKhoj(); return; } khoj.shared = true; mpSend({ t: 'hunt', op: 'start', w: khoj.w, list: khoj.list.slice() }); mp.huntOffer = null; sfx('place'); phoneClose(); toast('🗝 Team hunt in room ' + mp.room + '! Clue 1 of ' + khoj.list.length, khoj.clue); },
    join: () => { const O = mp.huntOffer; if (!O) return; const why = khojAdopt(O.w, O.list, O.name); if (why) { playUI.msg = why; plKhoj(); return; } mp.huntOffer = null; sfx('place');
      if (worldOf(g.px, g.pz) !== O.w) { gyTravel(O.w); toast('🗝 Joined ' + O.name + '\'s hunt', 'travelling to ' + WORLDS[O.w].name); } else { phoneClose(); toast('🗝 Joined ' + O.name + '\'s hunt · clue 1 of ' + khoj.list.length, khoj.clue); } },
    stop: () => { khojStop(); playUI.msg = 'Hunt stopped'; plKhoj(); },
    fly: phoneClose,
  };
  const canStart = run.on && phone.wasFlight, room = typeof mp !== 'undefined' && mp.on && mp.room;
  const offer = room && mp.huntOffer && Date.now() - mp.huntOffer.t < 30 * 60000 && WORLDS[mp.huntOffer.w] ? mp.huntOffer : null;
  if (khoj.on) plShow('🗝 Khazana Khoj' + (khoj.shared ? ' · team' : ''), '<p class="sub">' + (khoj.shared ? '🤝 Team hunt in room ' + mp.room + (khoj.by ? ' · started by ' + esc(khoj.by) : '') + ' · ' : '') + 'Clue ' + (khoj.i + 1) + ' of ' + khoj.list.length + ' · ' + khojHeat(khoj.d) + (khoj.t > 45 || khoj.d < 2500 ? ' · it lies ' + khojDir(khojTarget().x - g.px, khojTarget().z - g.pz) : '') + '</p>' +
    '<p class="clue">📜 ' + esc(khoj.clue) + '</p><p class="sub">Which place is this? Fly or walk there: the meter on screen says how hot you are. Land, or fly low over it, to find the clue. Close by, a gold sparkle marks the spot.</p>' +
    '<div class="btns"><button data-act="fly">Go and look</button><button data-act="stop">Stop the hunt</button></div>', keys);
  else plShow('🗝 Khazana Khoj', '<p class="sub">A treasure hunt where you are. Each clue tells the true story of a place nearby with its name hidden. Find three places to open the chest: ◉ ' + KHOJ_COINS + ' a clue and ◉ ' + KHOJ_CHEST + ' in the chest.</p>' +
    '<p class="sub">Chests opened: ' + ((logbook.khoj || {}).chests || 0) + ' · clues found: ' + ((logbook.khoj || {}).found || 0) + '</p>' +
    (offer ? '<p class="clue">🤝 ' + esc(offer.name) + ' started a team hunt in ' + esc(WORLDS[offer.w].name) + ' (room ' + mp.room + ')</p>' : '') +
    '<div class="btns">' + (offer ? '<button data-act="join">Join ' + esc(offer.name) + '\'s hunt</button>' : '') +
    (canStart ? '<button data-act="start">Start a hunt here</button>' + (room ? '<button data-act="team">Team hunt with room ' + mp.room + '</button>' : '') : '<span class="sub">Start flying, then open the phone to begin a hunt.</span>') + '</div>' +
    (room ? '' : '<p class="sub">Hunt with friends: make or join a room in Pilots, then start a team hunt. Whoever finds a clue moves everyone on, and all share the coins.</p>'), keys);
}
// where in the game to find each animal
function jjWhere(J) {
  const w = typeof WILD !== 'undefined' ? WILD.find(a => 'wild:' + a[0] === J[5]) : null;
  if (w) return w[2] ? w[2] + ', ' + WORLDS[w[1]].name : WORLDS[w[1]].name;
  return J[5] === 'an:yak' ? 'high villages: Ladakh, Spiti' : J[5] === 'an:monkey' ? 'temples and ghats' : 'villages and towns';
}
function plJournal() {
  const B = logbook.jj || {};
  plShow('📔 Jungle Journal · ' + nk(B) + ' / ' + JJ.length, '<p class="sub">Face an animal and press P (or the 📷 button). Closer, and in the middle of the picture, earns more stars.</p><div class="jj">' +
    JJ.map(J => { const s = B[J[0]] || 0, f = SCAN[J[5]];
      return '<div class="jjc' + (s ? ' got' : '') + '"><i>' + (s ? J[1] : '❔') + '</i><b>' + esc(s ? J[0] : '???') + '</b>' + (s ? '<small class="hi">' + esc(J[2]) + ' · ' + '★'.repeat(s) + '☆'.repeat(3 - s) + '</small>' : '') +
        '<small>🌏 ' + esc(J[4]) + '</small>' + (s ? '<small>🛡 ' + esc(J[3]) + '</small><small>💡 ' + esc(f ? f[2] : '') + '</small><small class="tip">' + esc(jjTip(s)) + '</small>' : '<small>🎮 In the game: ' + esc(jjWhere(J)) + '</small>') + '</div>'; }).join('') + '</div>', {});
}
// ---- 🧩 the India puzzle: drag a state's name onto the map (or tap the name, then the map) ----
const pz = { names: [], left: [], t0: 0, miss: 0, sel: '', tries: {}, fromPhone: false, done: false };
function puzzleOpen(fromPhone) {
  const P = logbook.puz || (logbook.puz = { best: 0, rounds: 0, got: {} });
  Object.assign(pz, { names: puzRound(Math.random, P.rounds || 0), t0: performance.now(), miss: 0, sel: '', tries: {}, fromPhone: !!fromPhone, done: false });
  pz.left = pz.names.slice();
  puzzleDraw();
}
function puzzleBack() { if (pz.fromPhone) { phone.app = 'play'; playUI.v = ''; phonePlay(); } else titleScreen(); }
function puzzleDraw(note) {
  const keys = { back: puzzleBack, again: () => puzzleOpen(pz.fromPhone) };
  pz.left.forEach((n, i) => { keys['pz' + i] = () => { pz.sel = pz.sel === n ? '' : n; puzzleTray(); }; });
  const placed = pz.names.filter(n => !pz.left.includes(n)), S = puzStates();
  show('<div class="panel puz"><h2>🧩 India puzzle</h2><p class="sub" id="pznote">' + esc(note || (pz.done ? '' : 'Drag each name to its place on the map (or tap a name, then tap the map).')) + '</p>' +
    '<svg viewBox="0 0 620 600" class="india" id="pzsvg">' + imapBase(false) + '<g id="pzok">' + placed.map(n => { const s = S.find(q => q.name === n); return '<text class="pzok" x="' + s.x + '" y="' + s.y + '">✓ ' + esc(n) + '</text>'; }).join('') + '</g><g id="pzhint"></g></svg>' +
    '<div class="pztray" id="pztray"></div>' +
    '<div class="btns">' + (pz.done ? '<button data-act="again">Play again</button>' : '') + '<button data-act="back">' + (pz.fromPhone ? '‹ Play' : 'Close') + ' (Esc)</button></div></div>', keys);
  puzzleTray(); puzzleWire();
}
function puzzleTray() {
  const t = document.getElementById('pztray'); if (!t) return;
  t.innerHTML = pz.left.map(n => '<button class="pztag' + (pz.sel === n ? ' sel' : '') + '" data-n="' + esc(n) + '">' + esc(n) + '</button>').join('');
}
function puzzleNote(s) { const e = document.getElementById('pznote'); if (e) e.textContent = s; }
// the screen point as map units
function puzzleXY(svg, cx, cy) { const p = svg.createSVGPoint(); p.x = cx; p.y = cy; const m = svg.getScreenCTM(); if (!m) return null; const q = p.matrixTransform(m.inverse()); return [q.x, q.y]; }
function puzzleTry(name, x, y) {
  if (puzDrop(name, x, y)) {
    pz.left = pz.left.filter(n => n !== name); pz.sel = '';
    const P = logbook.puz; P.got[name] = P.got[name] || new Date().toLocaleDateString('en-IN'); repEvent(logbook, 'puz', name);
    d3Collect('puz'); sfx('place');
    const fact = puzFact(name);
    if (!pz.left.length) {
      pz.done = true; const sec = (performance.now() - pz.t0) / 1000, st = puzStars(sec, pz.miss), coins = 10 * st;
      P.rounds = (P.rounds || 0) + 1; P.best = Math.max(P.best || 0, st);
      const eb = logbook.endless || (logbook.endless = { best: 0, coins: 0, km: 0, combo: 0 }); eb.coins += coins;
      saveLog(logbook); checkAch();
      puzzleDraw('✓ ' + name + (fact ? ' · ' + fact : '') + '\n' + '★'.repeat(st) + '☆'.repeat(3 - st) + ' All six in ' + Math.round(sec) + ' s with ' + pz.miss + (pz.miss === 1 ? ' miss' : ' misses') + ' · ◉ ' + coins);
      return;
    }
    saveLog(logbook); checkAch();
    const s = puzStates().find(q => q.name === name), okG = document.getElementById('pzok'), h = document.getElementById('pzhint');   // in place: no redraw, no fade
    if (okG) okG.insertAdjacentHTML('beforeend', '<text class="pzok" x="' + s.x + '" y="' + s.y + '">✓ ' + esc(name) + '</text>');
    if (h) h.innerHTML = '';
    puzzleTray(); puzzleNote('✓ ' + name + (fact ? ' · ' + fact : ''));
    return;
  }
  pz.miss++; pz.tries[name] = (pz.tries[name] || 0) + 1; sfx('miss');
  const s = puzStates().find(q => q.name === name), h = document.getElementById('pzhint');
  if (pz.tries[name] >= 2 && h) h.innerHTML = '<circle class="pzglow" cx="' + s.x + '" cy="' + s.y + '" r="30"/>';
  puzzleNote('Not there. ' + (pz.tries[name] >= 2 ? name + ' is inside the glowing ring.' : 'Try again!'));
}
function puzzleWire() {
  const svg = document.getElementById('pzsvg'), tray = document.getElementById('pztray'); if (!svg || !tray) return;
  let drag = null;
  tray.addEventListener('pointerdown', e => {
    const b = e.target.closest('.pztag'); if (!b) return;
    e.preventDefault();
    const gh = b.cloneNode(true); gh.classList.add('ghost'); document.body.appendChild(gh);
    drag = { n: b.dataset.n, gh, x0: e.clientX, y0: e.clientY, moved: false };
    gh.style.left = e.clientX + 'px'; gh.style.top = e.clientY + 'px';
    try { tray.setPointerCapture(e.pointerId); } catch (_) {}
  });
  tray.addEventListener('pointermove', e => {
    if (!drag) return;
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 8) drag.moved = true;
    drag.gh.style.left = e.clientX + 'px'; drag.gh.style.top = e.clientY + 'px';
  });
  const end = e => {
    if (!drag) return; const d = drag; drag = null; d.gh.remove();
    if (!d.moved) { pz.sel = pz.sel === d.n ? '' : d.n; puzzleTray(); if (pz.sel) puzzleNote('Now tap where ' + pz.sel + ' is on the map'); return; }
    const r = svg.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    const q = puzzleXY(svg, e.clientX, e.clientY); if (q) puzzleTry(d.n, q[0], q[1]);
  };
  tray.addEventListener('pointerup', end); tray.addEventListener('pointercancel', e => { if (drag) { drag.gh.remove(); drag = null; } });
  svg.addEventListener('click', e => { if (!pz.sel) return; const q = puzzleXY(svg, e.clientX, e.clientY); if (q) puzzleTry(pz.sel, q[0], q[1]); });
}

// ---- 🏰 Bharat Vijay (vijay.js): your club, the week's table and the forts on the India map ----
function plVijay() {
  const now = Date.now(), V = vjView(now), my = vjMyClub(), T = vjTable(V), B = vjBook(), keys = {};
  const ends = vjWeekStart(V.week + 1) - now, dh = Math.floor(ends / VJ_HOUR);
  for (let c = 0; c < VJ_CLUB_N; c++) keys['cl' + c] = () => { vjSetClub(c); playUI.msg = 'You fly for ' + vjClubName(c); plVijay(); };
  const F = vjForts();
  F.forEach(f => { keys['fw' + f.w] = () => gyTravel(f.w); });
  const col = c => { const k = VJ_COL[c]; return 'rgb(' + k.map(v => Math.round(v * 255)).join(',') + ')'; };
  const dots = F.map(f => { const W = WORLDS[f.w], [x, y] = mapXY(W.lat, W.lon), h = V.forts[f.w];
    return '<g class="vjf" data-act="fw' + f.w + '"><circle cx="' + x + '" cy="' + y + '" r="' + (h ? 7 : 5) + '" style="fill:' + (h ? col(h.c) : '#ffffff55') + ';stroke:' + (h && h.c === my ? '#fff' : '#0008') + '"/></g>'; }).join('');
  const mine = F.filter(f => V.forts[f.w] && V.forts[f.w].c === my).map(f => f.P.name);
  plShow('🏰 Bharat Vijay', '<p class="sub">Every place is a fort. Fly its saffron flag rings, then answer its question, to take it for your club. The longer a club holds a fort, the more rings it takes. ' +
    (V.online ? 'Playing with pilots everywhere.' : 'Offline: the other clubs are run by the game.') + ' Season ends in ' + (dh >= 24 ? Math.floor(dh / 24) + ' d ' : '') + (dh % 24) + ' h.</p>' +
    (B.last ? '<p class="note">Last week: your club came ' + ordinal(B.last.rank) + ' with ' + B.last.pts + ' points' + (B.last.rank === 1 ? ' 👑' : '') + '</p>' : '') +
    '<h3>Clubs this week</h3><ol class="vjt">' + T.map(t => '<li class="' + (t.c === my ? 'me' : '') + '"><i style="background:' + col(t.c) + '"></i><b>' + esc(vjClubName(t.c)) + '</b><span>' + t.n + ' 🏰 · ' + t.p + ' pts</span></li>').join('') + '</ol>' +
    '<h3>The forts · tap one to travel</h3><svg viewBox="0 0 620 600" class="india vjmap">' + imapBase(false) + dots + '</svg>' +
    (mine.length ? '<p class="sub">Your club holds: ' + esc(mine.join(', ')) + '</p>' : '') +
    '<h3>' + (my < 0 ? 'Pick your club' : 'Your club: ' + esc(vjClubName(my))) + '</h3><div class="vjclubs">' +
    Array.from({ length: VJ_CLUB_N }, (_, c) => '<button data-act="cl' + c + '" class="' + (c === my ? 'on' : '') + '"><i style="background:' + col(c) + '"></i>' + esc(vjClubName(c)) + '</button>').join('') + '</div>', keys);
}

// ---- 👪 Parent report (play.js repOf): what was learnt this week, on this device only ----
function plReport() {
  const now = Date.now(), R = repOf(logbook, now), Lw = logbook.repLast, keys = {};
  KID_LIMITS.forEach(m => { keys['lim' + m] = () => { logbook.kidLimit = m; playClock.told = 0; saveLog(logbook); plReport(); }; });
  const n = o => Object.keys(o || {}).length, list = o => esc(Object.keys(o || {}).slice(0, 12).join(', '));
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], mx = Math.max(10, ...Object.values(R.days || {}));
  const bars = '<div class="repbars">' + [1, 2, 3, 4, 5, 6, 0].map(k => { const m = (R.days || {})[k] || 0; return '<div><i style="height:' + Math.round(4 + 56 * m / mx) + 'px"></i><small>' + days[k] + '</small><b>' + m + '</b></div>'; }).join('') + '</div>';
  const row = (icon, what, num, detail) => '<li><i>' + icon + '</i><b>' + what + '</b><span>' + num + '</span>' + (detail ? '<small>' + detail + '</small>' : '') + '</li>';
  const pct = R.quiz ? Math.round(100 * R.right / R.quiz) : 0;
  const fests = Object.keys(R.fests).map(k => (FEST_CAL.find(F => F[0] === k) || [k, UTS[k] ? UTS[k].name : k])[1]);
  plShow('👪 Parent report', '<p class="sub">What was played and learnt this week (from Monday). It stays on this device: nothing is sent anywhere.</p>' +
    '<h3>⏱ ' + R.min + ' minutes this week' + (Lw ? ' · last week ' + Lw.min : '') + '</h3>' + bars +
    '<h3>📚 Learnt</h3><ul class="rep">' +
    row('❓', 'Questions answered', R.quiz, R.quiz ? R.right + ' right · ' + pct + '%' : '') +
    row('🧭', 'Places explored', n(R.places), list(R.places)) +
    row('🐾', 'Animals photographed', n(R.animals), list(R.animals)) +
    row('🧩', 'States placed on the map', n(R.states), list(R.states)) +
    row('🗝', 'Treasure clues solved', R.clues, '') +
    row('🏰', 'Forts captured', R.forts, '') +
    row('🎉', 'Festivals joined', fests.length, esc(fests.join(', '))) + '</ul>' +
    (Lw ? '<p class="sub">Last week: ' + Lw.quiz + ' questions, ' + n(Lw.places) + ' places, ' + n(Lw.animals) + ' animals, ' + n(Lw.states) + ' states.</p>' : '') +
    '<h3>🧃 Break reminder</h3><p class="sub">After this many minutes of play in one go, the game suggests a break (and again every 10 minutes after).</p><div class="vjclubs">' +
    KID_LIMITS.map(m => '<button data-act="lim' + m + '" class="' + ((logbook.kidLimit || 0) === m ? 'on' : '') + '">' + (m ? m + ' min' : 'Off') + '</button>').join('') + '</div>', keys);
}
