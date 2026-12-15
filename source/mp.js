// ---- Pilots of Bharat: home pins, other players in the sky, marigolds, state leaderboards, the weekly yatra ----
// Talks to server/core.js over a WebSocket (local server in development, API Gateway + Lambda in production).
// Pull model: every second we send our position and the reply is everyone else's. No per-frame allocations in the draw path.
const MP_KEY = 'billing-sky.pilot.v1';
// production endpoint: filled in after the AWS stack is deployed (wss://<api-id>.execute-api.<region>.amazonaws.com/prod)
const MP_AWS_URL = 'wss://vavn47k5wg.execute-api.ap-southeast-2.amazonaws.com/prod';   // stack billing-sky-mp in ap-southeast-2 (server/aws/template.yaml)

// Indian cities for naming a home without sending the location to any geocoding service: name, state, lat, lon
const HOME_CITIES = [
  ['Delhi', 'Delhi', 28.61, 77.21], ['Mumbai', 'Maharashtra', 19.08, 72.88], ['Pune', 'Maharashtra', 18.52, 73.86], ['Nagpur', 'Maharashtra', 21.15, 79.09],
  ['Nashik', 'Maharashtra', 20.0, 73.79], ['Aurangabad', 'Maharashtra', 19.88, 75.34], ['Bengaluru', 'Karnataka', 12.97, 77.59], ['Mysuru', 'Karnataka', 12.3, 76.64],
  ['Mangaluru', 'Karnataka', 12.91, 74.86], ['Hubballi', 'Karnataka', 15.36, 75.12], ['Chennai', 'Tamil Nadu', 13.08, 80.27], ['Coimbatore', 'Tamil Nadu', 11.02, 76.96],
  ['Madurai', 'Tamil Nadu', 9.93, 78.12], ['Tiruchirappalli', 'Tamil Nadu', 10.79, 78.7], ['Hyderabad', 'Telangana', 17.39, 78.49], ['Warangal', 'Telangana', 17.97, 79.59],
  ['Visakhapatnam', 'Andhra Pradesh', 17.69, 83.22], ['Vijayawada', 'Andhra Pradesh', 16.51, 80.65], ['Tirupati', 'Andhra Pradesh', 13.63, 79.42],
  ['Kolkata', 'West Bengal', 22.57, 88.36], ['Siliguri', 'West Bengal', 26.73, 88.4], ['Durgapur', 'West Bengal', 23.52, 87.31],
  ['Ahmedabad', 'Gujarat', 23.02, 72.57], ['Surat', 'Gujarat', 21.17, 72.83], ['Vadodara', 'Gujarat', 22.31, 73.18], ['Rajkot', 'Gujarat', 22.3, 70.8], ['Bhuj', 'Gujarat', 23.24, 69.67],
  ['Jaipur', 'Rajasthan', 26.91, 75.79], ['Jodhpur', 'Rajasthan', 26.24, 73.02], ['Udaipur', 'Rajasthan', 24.59, 73.71], ['Jaisalmer', 'Rajasthan', 26.92, 70.91],
  ['Bikaner', 'Rajasthan', 28.02, 73.31], ['Kota', 'Rajasthan', 25.18, 75.83], ['Lucknow', 'Uttar Pradesh', 26.85, 80.95], ['Kanpur', 'Uttar Pradesh', 26.45, 80.33],
  ['Varanasi', 'Uttar Pradesh', 25.32, 82.97], ['Prayagraj', 'Uttar Pradesh', 25.44, 81.85], ['Agra', 'Uttar Pradesh', 27.18, 78.01], ['Gorakhpur', 'Uttar Pradesh', 26.76, 83.37],
  ['Meerut', 'Uttar Pradesh', 28.98, 77.71], ['Noida', 'Uttar Pradesh', 28.54, 77.39], ['Gurugram', 'Haryana', 28.46, 77.03], ['Hisar', 'Haryana', 29.15, 75.72],
  ['Chandigarh', 'Chandigarh', 30.73, 76.78], ['Ludhiana', 'Punjab', 30.9, 75.86], ['Amritsar', 'Punjab', 31.63, 74.87], ['Jalandhar', 'Punjab', 31.33, 75.58],
  ['Shimla', 'Himachal Pradesh', 31.1, 77.17], ['Dharamshala', 'Himachal Pradesh', 32.22, 76.32], ['Manali', 'Himachal Pradesh', 32.24, 77.19], ['Mandi', 'Himachal Pradesh', 31.71, 76.93],
  ['Dehradun', 'Uttarakhand', 30.32, 78.03], ['Haridwar', 'Uttarakhand', 29.95, 78.16], ['Nainital', 'Uttarakhand', 29.38, 79.46], ['Srinagar', 'Jammu and Kashmir', 34.08, 74.8],
  ['Jammu', 'Jammu and Kashmir', 32.73, 74.86], ['Leh', 'Ladakh', 34.15, 77.58], ['Bhopal', 'Madhya Pradesh', 23.26, 77.41], ['Indore', 'Madhya Pradesh', 22.72, 75.86],
  ['Jabalpur', 'Madhya Pradesh', 23.18, 79.99], ['Gwalior', 'Madhya Pradesh', 26.22, 78.18], ['Ujjain', 'Madhya Pradesh', 23.18, 75.78], ['Raipur', 'Chhattisgarh', 21.25, 81.63],
  ['Bilaspur', 'Chhattisgarh', 22.08, 82.15], ['Patna', 'Bihar', 25.59, 85.14], ['Gaya', 'Bihar', 24.79, 85.0], ['Muzaffarpur', 'Bihar', 26.12, 85.39],
  ['Ranchi', 'Jharkhand', 23.34, 85.31], ['Jamshedpur', 'Jharkhand', 22.8, 86.2], ['Dhanbad', 'Jharkhand', 23.8, 86.43], ['Bhubaneswar', 'Odisha', 20.3, 85.82],
  ['Cuttack', 'Odisha', 20.46, 85.88], ['Puri', 'Odisha', 19.81, 85.83], ['Rourkela', 'Odisha', 22.26, 84.85], ['Guwahati', 'Assam', 26.14, 91.74], ['Dibrugarh', 'Assam', 27.47, 94.91],
  ['Silchar', 'Assam', 24.83, 92.78], ['Shillong', 'Meghalaya', 25.58, 91.89], ['Imphal', 'Manipur', 24.82, 93.94], ['Aizawl', 'Mizoram', 23.73, 92.72],
  ['Kohima', 'Nagaland', 25.67, 94.11], ['Agartala', 'Tripura', 23.83, 91.28], ['Itanagar', 'Arunachal Pradesh', 27.08, 93.61], ['Tawang', 'Arunachal Pradesh', 27.59, 91.86],
  ['Gangtok', 'Sikkim', 27.33, 88.61], ['Panaji', 'Goa', 15.5, 73.83], ['Kochi', 'Kerala', 9.93, 76.27], ['Thiruvananthapuram', 'Kerala', 8.52, 76.94],
  ['Kozhikode', 'Kerala', 11.26, 75.78], ['Thrissur', 'Kerala', 10.53, 76.21], ['Puducherry', 'Puducherry', 11.94, 79.81], ['Port Blair', 'Andaman and Nicobar', 11.62, 92.73],
];
function nearestCity(lat, lon) {
  let best = null, bd = 1e9;
  for (const c of HOME_CITIES) { const d = kmBetween({ lat, lon }, { lat: c[2], lon: c[3] }); if (d < bd) { bd = d; best = c; } }
  const inIndia = lat > 6 && lat < 37.5 && lon > 68 && lon < 98;
  return { city: bd < 120 ? best[0] : 'near ' + best[0], state: inIndia && best[1] !== 'Andaman and Nicobar' ? best[1] : inIndia ? 'Outside India' : 'Outside India', km: bd };
}

// teams: the same fixed list of clubs as the server (server/core.js CLUBS), so no pilot ever types a team name
const CLUBS = ['Dhauladhar Ridge Runners', 'Sahyadri Monsoon Wings', 'Deccan Thermal Hunters', 'Malabar Cliff Soarers', 'Ganga Valley Gliders',
  'Thar Desert Dusters', 'Northeast Cloud Chasers', 'Nilgiri Mist Riders', 'Spiti High Flyers', 'Coromandel Sea Breezers'];
// flying together: the only talk in a room is these radio signals (keys 1-8, or the strip on screen); there is no free text
const SIGNALS = [['👋', 'Hello'], ['🌀', 'Thermal here'], ['➡️', 'Follow me'], ['⏳', 'Wait for me'], ['👍', 'OK'], ['🛬', 'Landing'], ['🏁', 'On glide'], ['🏠', 'Heading home']];
const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no 0/O or 1/I to misread
const mp = {
  ws: null, on: false, url: '', tries: 0, nextTry: 0,
  me: null,              // { id, token, name, home: {lat, lon, city, state} }
  you: null, homes: [], board: { states: [], pilots: [] }, week: 0, weekTop: [], xcTop: null, online: 0,
  pilots: [],            // last snapshot from the server
  sendT: 0, statT: 0, lastX: 0, lastZ: 0, hasLast: false,
  yatra: { route: null, week: -1, idx: 0, t0: 0, best: 0, done: 0 },
  hint: '', room: '', roomN: 0, sigs: {}, sigT: 0, khelOffer: null,
};
function mpLoad() { try { const m = JSON.parse(localStorage.getItem(MP_KEY)); if (m && m.id) return m; } catch (e) { /* private mode */ } return null; }
function mpSave() { try { localStorage.setItem(MP_KEY, JSON.stringify(mp.me)); } catch (e) { /* ignore */ } }
function mpRand(n) { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, b => b.toString(16).padStart(2, '0')).join(''); }
mp.me = mpLoad();
mp.room = (mp.me && typeof mp.me.room === 'string' && /^[A-HJ-NP-Z2-9]{4}$/.test(mp.me.room)) ? mp.me.room : '';
// ---- rooms: make one and pass the code to friends, or join theirs ----
function roomNorm(c) { c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0').replace(/I/g, '1'); return /^[A-HJ-NP-Z2-9]{4}$/.test(c) ? c : ''; }
function roomMake() { const a = new Uint8Array(4); crypto.getRandomValues(a); return Array.from(a, b => ROOM_CHARS[b % ROOM_CHARS.length]).join(''); }
function mpRoomSet(code) {
  mp.room = code ? roomNorm(code) : ''; mp.roomN = 0; mp.sigs = {};
  if (mp.me) { mp.me.room = mp.room; mpSave(); }
  mp.sendT = 0;   // tell the server at once
  sigBarSync();
  return mp.room;
}
function mpSig(k) {
  const now = performance.now();
  if (!mp.room || !SIGNALS[k]) return false;
  if (!mp.on) { toast('📻 Not connected', 'signals reach your room when you are online'); return false; }
  if (now - mp.sigT < 1500) return false;
  mp.sigT = now; mpSend({ t: 'sig', k });
  if (typeof sfx === 'function') sfx('gate');
  return true;
}
// the strip of signal buttons, on screen while you fly in a room (taps work on a phone)
let sigBar = null;
function sigBarSync() {
  const want = !!mp.room && typeof flow !== 'undefined' && flow.mode === 'flight' && typeof run !== 'undefined' && run.on;
  if (!want) { if (sigBar && sigBar.style.display !== 'none') sigBar.style.display = 'none'; return; }
  if (!sigBar) {
    sigBar = document.createElement('div'); sigBar.id = 'sigbar';
    sigBar.innerHTML = SIGNALS.map((S, i) => '<button data-sig="' + i + '" title="' + S[1] + ' (' + (i + 1) + ')" aria-label="' + S[1] + '">' + S[0] + '<small>' + (i + 1) + '</small></button>').join('');
    sigBar.addEventListener('pointerdown', ev => { const b = ev.target.closest('[data-sig]'); if (b) { ev.preventDefault(); ev.stopPropagation(); mpSig(+b.dataset.sig); } });
    document.body.appendChild(sigBar);
  }
  if (sigBar.style.display !== 'flex') sigBar.style.display = 'flex';
}
// where another pilot is from you, as a distance and an arrow
function mpBearing(g, p) {
  const d = Math.hypot(p.dx - g.px, p.dz - g.pz);
  let rel = Math.atan2(p.dx - g.px, p.dz - g.pz) - g.heading; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
  const arrow = typeof VARIO_ARROWS !== 'undefined' ? VARIO_ARROWS[((Math.round(rel / (Math.PI / 4)) % 8) + 8) % 8] : '';
  return (d > 999 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m') + ' ' + arrow;
}

function mpUrl() {
  const h = location.hostname;
  const local = h === 'localhost' || h === '127.0.0.1';
  if (local && location.port && location.port !== '8123') return 'ws://' + location.host + '/ws';   // served by server/local.js
  if (local) return 'ws://' + h + ':8124/ws';
  return MP_AWS_URL;
}
function mpSend(o) { if (mp.ws && mp.ws.readyState === 1) mp.ws.send(JSON.stringify(o)); }
function mpSendSoon(o) { if (mp.ws && mp.ws.readyState === 1) mpSend(o); else { mp.queue.push(o); mpConnect(true); } }
// ---- accounts: a password protects the pilot; the logbook is saved on the server and restored on any device ----
mp.authCb = null; mp.saveAt = 0;
function mpRegister(name, password, cb) { mp.authCb = cb; mpSendSoon({ t: 'register', name, password }); }
function mpLogin(name, password, cb) {
  const token = mpRand(24);
  mp.authCb = r => {
    if (r.ok) {
      mp.me = { id: r.id, token, name: r.name, account: r.name, home: r.home };
      mpSave();
      if (r.home) mpHello(); else { cb(r); return; }
    }
    cb(r);
  };
  if (mp.ws) { mp.ws.onclose = null; mp.ws.close(); mp.ws = null; }
  mp.me = null; mp.queue = [{ t: 'login', name, password, token }]; mpConnect(true);
}
function mpPushSave() {
  if (!mp.on || !(mp.me && mp.me.account)) return;
  const at = logbook.savedAt || Date.now();
  if (at === mp.saveAt) return;
  mp.saveAt = at; mpSend({ t: 'save', at, data: JSON.stringify(logbook) });
}
function mpApplySave(save) {   // the newer logbook wins: the server's from another device, or ours
  if (!save) { mpPushSave(); return; }
  if (save.at > (logbook.savedAt || 0)) {
    try { const l = JSON.parse(save.data); if (l && l.best) { logbook = l; try { localStorage.setItem(LOG_KEY, JSON.stringify(l)); } catch (e) { } mp.saveAt = save.at;
      game.wingIdx = logbook.wing || 0; applyOutfit(logbook.outfit || 0);
      toast('☁ Progress restored', (logbook.flights || 0) + ' flights · ' + Object.keys(logbook.places || {}).length + ' places'); } } catch (e) { }
  } else mpPushSave();
}
// messages that must wait for the socket to open (a login from a new device has no pilot yet)
mp.queue = [];
function mpHello() { if (mp.me && mp.me.home) mpSend({ t: 'hello', id: mp.me.id, token: mp.me.token, name: mp.me.name, home: mp.me.home }); }
function mpConnect(force) {
  if ((!force && (!mp.me || !mp.me.home)) || mp.ws) return;
  mp.url = mpUrl(); if (!mp.url) return;
  let ws; try { ws = new WebSocket(mp.url); } catch (e) { return; }
  mp.ws = ws;
  ws.onopen = () => { mp.tries = 0; mpHello(); for (const q of mp.queue.splice(0)) ws.send(JSON.stringify(q)); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } mpOnMsg(m); };
  ws.onclose = () => { mp.ws = null; mp.on = false; mp.pilots = []; mp.nextTry = performance.now() + Math.min(30000, 2000 * 2 ** mp.tries++); };
  ws.onerror = () => { };
}
function mpOnMsg(m) {
  if (m.t === 'welcome') {
    mp.on = true; mp.you = m.you; mp.homes = m.homes;
    if (m.account && mp.me) { mp.me.account = m.account; mp.me.name = m.account; }
    if (mp.me && !mp.me.home && m.you.lat !== undefined) mp.me.home = { lat: m.you.lat, lon: m.you.lon, city: m.you.city, state: m.you.state };
    mpSave(); mpApplySave(m.save); homeWorldSync(); mp.board = m.board; mp.week = m.week; mp.weekTop = m.weekTop || [];
    for (const gft of m.inbox || []) mpGift(gft, true);
    if (m.inbox && m.inbox.length) toast('🌼 ' + m.inbox.length + ' marigold' + (m.inbox.length > 1 ? 's' : '') + ' while you were away', m.inbox.map(x => x.from + (x.city ? ' of ' + x.city : '')).slice(0, 4).join(' · '));
    mp.shots.ok = !!m.shots; if (game.ui && game.ui.shotsRefresh) game.ui.shotsRefresh();
    if (m.photoPrize && game.ui && game.ui.photoPrize) game.ui.photoPrize(m.photoPrize);   // a place in last week's photo challenge
    if (m.nameNo) toast('🚫 That pilot name is not allowed', 'Others see you as "Pilot" — pick another in Pilots of Bharat (P)');
    if (typeof mpScreenRefresh === 'function') mpScreenRefresh();
  } else if (m.t === 'snap') {
    const now = performance.now();
    for (const p of m.pilots) {   // keep the previous position so ghosts glide smoothly between snapshots
      const old = mp.pilots.find(q => q.id === p.id);
      p.ox = old ? old.dx : p.x; p.oy = old ? old.dy : p.y; p.oz = old ? old.dz : p.z; p.oh = old ? old.dh : p.h;
      p.dx = p.ox; p.dy = p.oy; p.dz = p.oz; p.dh = p.oh; p.rt = now;
    }
    mp.pilots = m.pilots; mp.online = m.online; mp.roomN = m.room || 0;
  }
  else if (m.t === 'sig') {   // a signal from a room mate: shown above them for 8 s, and said once
    const S = SIGNALS[m.k]; if (!S || !mp.room) return;
    mp.sigs[m.id] = { k: m.k, until: performance.now() + 8000 };
    const p = mp.pilots.find(q => q.id === m.id), here = p && typeof g !== 'undefined' && WORLDS[worldOf(g.px, g.pz)];
    toast('📻 ' + m.name + ': ' + S[0] + ' ' + S[1], p ? (here && p.world === here.name ? mpBearing(g, p) : 'in ' + p.world) : 'room ' + mp.room);
    if (typeof sfx === 'function') sfx('orb');
  }
  else if (m.t === 'sigSent') { const S = SIGNALS[m.k]; if (S) toast('📻 Sent: ' + S[0] + ' ' + S[1], m.n ? 'to ' + m.n + ' in room ' + mp.room : 'nobody else is in room ' + mp.room + ' yet'); }
  else if (m.t === 'sigNo') { if (!/one signal/i.test(m.error)) toast('📻 ' + m.error, ''); }
  else if (m.t === 'club') { mp.board = m.board; if (mp.you) mp.you.club = m.c; if (mp.me) { mp.me.club = m.c; mpSave(); } if (typeof mpScreenRefresh === 'function' && mpScreenRefresh) mpScreenRefresh(); }
  else if (m.t === 'xcGhost') { if (typeof ghostGot === 'function') ghostGot(m); }
  else if (m.t === 'wxBir') { if (typeof wxRealGot === 'function') wxRealGot(m.wx, false); }
  else if (m.t === 'wxBirFail') { if (typeof wxRealFail === 'function') wxRealFail(); }
  else if (m.t === 'xcRunForgot') { toast('👻 Your shared run is deleted', 'nobody can race it any more'); } else if (m.t === 'terrain') { mpTerrainGot(m); }
  else if (m.t === 'terrainFail') { mp.terrReq = ''; }
  else if (m.t === 'board') { mp.board = m.board; }
  else if (m.t === 'hunt') {   // a room mate's treasure hunt (play.js): an offer to join, or a clue found for the team
    if (!mp.room) return;
    if (m.op === 'start' && Array.isArray(m.list)) { mp.huntOffer = { w: m.w, list: m.list, name: m.name, t: Date.now() }; toast('🗝 ' + m.name + ' started a treasure hunt in ' + (WORLDS[m.w] ? WORLDS[m.w].name : '?'), 'join it in Play › Khazana Khoj'); }
    else if (m.op === 'found') { const s = khojMate(m.w, m.i, m.name, typeof run !== 'undefined' && run.on ? run : null); if (s) toast(s.split(' · ')[0], s.split(' · ').slice(1).join(' · ')); }
  }
  else if (m.t === 'khel') {   // a room mate's game (khel.js): a challenge to play the same game, or their score in it
    const id = typeof KHEL_IDS !== 'undefined' && KHEL_IDS[m.g], P = PLACES[m.p], n = v => Number.isInteger(v) && v >= 0 && v <= 99999;
    if (!mp.room || !id || !P || !KHEL[id].at.split('|').includes(P.name) || !Number.isInteger(m.s)) return;
    if (m.op === 'start') { mp.khelOffer = { id, pi: m.p, s: m.s, name: String(m.name || 'A pilot').slice(0, 24), t: Date.now(), got: [] }; toast(KHEL[id].icon + ' ' + mp.khelOffer.name + ' challenges room ' + mp.room, KHEL[id].name + ' at ' + P.name + ' · take it up in Sports & stall'); }
    else if (m.op === 'score' && n(m.a) && n(m.b)) khelFar(id, m.p, m.s, String(m.id || ''), m.name, m.a, m.b, m.d ? 1 : 0);
  }
  else if (m.t === 'khelSent' && m.op === 'start') toast('👥 Challenge sent', m.n ? 'to ' + m.n + ' in room ' + mp.room : 'nobody else is in room ' + mp.room + ' yet: they can take it up when they come');
  else if (m.t === 'khelNo') toast('👥 ' + m.error, '');
  else if (m.t === 'huntSent' && m.op === 'start') toast('🗝 Hunt shared', m.n ? 'with ' + m.n + ' in room ' + mp.room : 'nobody else is in room ' + mp.room + ' yet: they can join when they come');
  else if (m.t === 'forts') { if (typeof vjNet === 'function') vjNet(m); }   // Bharat Vijay (vijay.js)
  else if (m.t === 'captureNo') { toast('🏰 ' + m.error, 'the fort is yours on this device; the shared map did not take it'); }
  else if (m.t === 'gift') { mpGift(m.gift, false); }
  else if (m.t === 'sent') { toast('🌼 Marigold sent', 'to ' + m.to); }
  else if (m.t === 'weekTop') { mp.weekTop = m.weekTop; mp.week = m.week; }
  else if (m.t === 'xcTop') { mp.xcTop = { day: m.day, top: m.top || [] }; if (typeof game !== 'undefined' && game.ui && game.ui.xcRefresh) game.ui.xcRefresh(); }   // the XC league's board for the day
  else if (m.t === 'error') { mp.err = m.error; if (/log in/.test(m.error)) toast('🔒 ' + m.error, 'open Pilots of Bharat (P) to log in'); }
  else if (m.t === 'auth') { if (m.ok && m.registered && mp.me) { mp.me.account = m.name; mp.me.name = m.name; mpSave(); mpPushSave(); } const cb = mp.authCb; mp.authCb = null; if (cb) cb(m); }
  else if (/^(shots|shotOk|shotNo|shotsJoined|reacted|reported|unshot|shotsForgot)$/.test(m.t)) shotsMsg(m);
}
// ---- shared shots (shots.js): the server keeps recipes, never pictures; the phone's 🌍 Everyone tab shows them ----
mp.shots = { new: null, top: null, week: null, mine: null, ok: false, tab: 'new', note: '', wk: null };
const SHOTS_TABS = ['new', 'top', 'week', 'mine'];
function shotsAsk(tab) { mp.shots.tab = tab; mpSendSoon({ t: 'shots', tab }); }
function shotsDrop(id) { for (const k of SHOTS_TABS) if (mp.shots[k]) mp.shots[k] = mp.shots[k].filter(P => P.id !== id); }
function shotsLocal(f) {   // the photos in your own feed that were shared
  const F = logbook.feed; if (!F || !F.posts) return; let ch = false;
  for (const p of F.posts) if (p.sid && f(p)) { delete p.sid; ch = true; }
  if (ch) saveLog(logbook);
}
function shotsMsg(m) {
  const S = mp.shots;
  if (m.t === 'shots') { if (SHOTS_TABS.includes(m.tab)) S[m.tab] = m.list || []; if (m.tab === 'week') S.wk = { week: m.week, theme: m.theme, ends: m.ends, last: m.last || null }; }
  else if (m.t === 'shotsJoined') { S.ok = true; S.note = ''; shotsAsk(S.tab); }
  else if (m.t === 'shotOk') {
    const p = ((logbook.feed && logbook.feed.posts) || []).find(q => q.n === m.lid);
    if (p) { p.sid = m.id; saveLog(logbook); }
    S.mine = null; S.week = null;
    const T = m.ch && photoThemeById(m.ch);
    toast(T ? '🏆 Shared, and entered in this week\'s challenge' : '🌍 Shared with everyone', T ? T[1] + ' · the most reactions by Sunday win coins' : 'Other pilots see it drawn in their own game');
  }
  else if (m.t === 'shotNo') { S.note = m.error; toast('🌍 ' + m.error, ''); }
  else if (m.t === 'reacted') { for (const k of SHOTS_TABS) for (const P of S[k] || []) if (P.id === m.id) { P.n = m.n; P.my = m.my; } }
  else if (m.t === 'unshot') { shotsDrop(m.id); shotsLocal(p => p.sid === m.id); }
  else if (m.t === 'shotsForgot') { S.ok = false; S.new = S.top = null; S.mine = []; shotsLocal(() => true); toast('🌍 Sharing is off', m.n + ' shared shot' + (m.n === 1 ? '' : 's') + ' deleted from the server'); }
  if (typeof game !== 'undefined' && game.ui && game.ui.shotsRefresh) game.ui.shotsRefresh();
}
function mpGift(gft, quiet) {
  logbook.flowers = (logbook.flowers || 0) + 1; saveLog(logbook);
  if (!quiet) toast(gft.kind === 'namaste' ? '🙏 Namaste from ' + gft.from : '🌼 A marigold from ' + gft.from, gft.city ? 'flying from ' + gft.city : 'a fellow pilot');
  checkAch();
}

// ---- the weekly yatra: four neighbouring places in the Himalaya, the same for everyone this week ----
function weekNow() { return Math.floor((Date.now() / 86400000 + 3) / 7); }
function yatraRoute(week) {
  const list = PLACES.filter(p => p.x !== undefined && worldOf(p.x, p.z) === 0).sort((a, b) => a.z - b.z);
  if (list.length < 5) return null;
  let h = week * 2654435761 % 4294967296; h = (h ^ (h >>> 13)) >>> 0;
  const s = h % (list.length - 4);
  return list.slice(s, s + 4);
}
function yatraArm() {
  const y = mp.yatra, wk = weekNow();
  if (y.week !== wk) { y.week = wk; y.route = yatraRoute(wk); y.idx = 0; y.t0 = 0; y.best = ((logbook.weekly || {})[wk]) || 0; }
}

// called every frame from the game loop while flying in the endless world
function mpStep(g, dt) {
  const now = performance.now();
  if (!mp.ws && mp.me && mp.me.home && now > mp.nextTry) mpConnect();
  // distance flown for the leaderboards (ignores teleports)
  if (flow.mode === 'flight' && run.on) {
    if (mp.hasLast) { const d = Math.hypot(g.px - mp.lastX, g.pz - mp.lastZ); if (d < 200) logbook.flownKm = (logbook.flownKm || 0) + d / 1000; }
    mp.lastX = g.px; mp.lastZ = g.pz; mp.hasLast = true;
  } else mp.hasLast = false;
  if (mp.on && run.on && flow.mode === 'flight' && now - mp.sendT > 1000) {
    mp.sendT = now;
    const w = WORLDS[worldOf(g.px, g.pz)];
    mpSend({ t: 'pos', w: w ? w.name : '', x: Math.round(g.px * 10) / 10, y: Math.round(g.py * 10) / 10, z: Math.round(g.pz * 10) / 10, h: +g.heading.toFixed(3), r: +(g.roll || 0).toFixed(3), m: g.state === 'flying' ? 1 : g.state === 'vehicle' ? 2 : 0, room: mp.room || undefined });
  }
  if (mp.on && now - (mp.fortT || 0) > 60000) { mp.fortT = now; mpSend({ t: 'forts' }); }   // Bharat Vijay's shared map, once a minute
  if (mp.on && now - mp.statT > 30000) {
    mp.statT = now; saveLog(logbook); mpPushSave();
    const places = Object.keys(logbook.places || {}).length + Object.keys(logbook.stamps || {}).length + Object.keys(logbook.monuments || {}).length;
    mpSend({ t: 'stat', km: Math.round(((logbook.flownKm || 0) + (logbook.miles || 0)) * 10) / 10, places, scans: Object.keys(logbook.scans || {}).length });
  }
  // ghosts glide toward their latest reported position
  for (const p of mp.pilots) { const k = Math.min(1, (now - p.rt) / 1000); p.dx = p.ox + (p.x - p.ox) * k; p.dy = p.oy + (p.y - p.oy) * k; p.dz = p.oz + (p.z - p.oz) * k; p.dh = p.oh + (p.h - p.oh) * k; }
  // weekly yatra progress, and your room mates
  mp.hint = '';
  sigBarSync();
  if (mp.room && run.on && flow.mode === 'flight') {
    const here = WORLDS[worldOf(g.px, g.pz)], wn = here ? here.name : '', mates = mp.pilots.filter(p => p.mate);
    for (const id in mp.sigs) if (mp.sigs[id].until < now) delete mp.sigs[id];
    mp.hint = '🤝 Room ' + mp.room + (mp.on ? '' : ' · offline') + ' · ' + (mates.length ? mates.slice(0, 4).map(p => p.name + ' ' + (p.world === wn ? mpBearing(g, p) : '· ' + p.world)).join(' · ') : 'waiting for friends: share the code') + (document.getElementById('touchpad') ? ' · signals on the right' : ' · signals 1–8');
  }
  if (run.on && flow.mode === 'flight' && worldOf(g.px, g.pz) === 0) {
    yatraArm();
    const y = mp.yatra;
    if (y.route) {
      const tgt = y.route[y.idx], d = Math.hypot(tgt.x - g.px, tgt.z - g.pz);
      if (d < 260) {
        if (y.idx === 0) { y.t0 = now; toast('🏁 Weekly yatra started', y.route.map(p => p.name).join(' → ')); }
        y.idx++;
        if (y.idx >= y.route.length) {
          const ms = now - y.t0; y.idx = 0; y.t0 = 0;
          logbook.weekly = logbook.weekly || {}; const prev = logbook.weekly[y.week];
          if (!prev || ms < prev) logbook.weekly[y.week] = Math.round(ms);
          logbook.weeklyDone = (logbook.weeklyDone || 0) + 1; saveLog(logbook); y.best = logbook.weekly[y.week];
          mpSend({ t: 'yatra', week: y.week, ms: Math.round(ms) });
          toast('🏁 Weekly yatra complete · ' + fmtMs(ms), prev && ms >= prev ? 'your best this week is ' + fmtMs(prev) : 'a new best for this week!');
          checkAch();
        } else if (y.idx > 1) toast('🏁 ' + tgt.name + ' ✓', 'next: ' + y.route[y.idx].name);
      }
      if (y.idx > 0) mp.hint = (mp.hint ? mp.hint + '\n' : '') + '🏁 Weekly yatra · next ' + y.route[y.idx].name + ' · ' + (Math.hypot(y.route[y.idx].x - g.px, y.route[y.idx].z - g.pz) / 1000).toFixed(1) + ' km · ' + fmtMs(now - y.t0);
    }
  }
}
function fmtMs(ms) { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

// ---- drawing other pilots: a canopy and pilot for flyers, a small figure on foot, with a name tag ----
function pilotColor(id) { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return [0.45 + (h & 255) / 512, 0.3 + ((h >> 8) & 255) / 600, 0.25 + ((h >> 16) & 255) / 450]; }
function writeGhosts(g, k, time) {
  if (!mp.on) return k;
  const here = WORLDS[worldOf(g.px, g.pz)], wn = here ? here.name : '';
  let n = 0;
  for (const p of mp.pilots) {
    if (p.world !== wn || n >= 16) continue;
    const dx = p.dx - g.px, dz = p.dz - g.pz; if (dx * dx + dz * dz > 6000 * 6000) continue;
    n++;
    const c = pilotColor(p.id), fx = Math.sin(p.dh), fz = Math.cos(p.dh), rx = fz, rz = -fx;
    if (p.m === 1) {   // flying: an arched canopy 7 m above the pilot, lines down to the harness
      const cy = p.dy + 6.8, roll = p.r || 0, sr = Math.sin(roll), cr = Math.cos(roll);
      for (let s = -1; s <= 1; s += 2) {
        const ox = rx * 3.1 * s * cr, oz = rz * 3.1 * s * cr, oy = -Math.abs(s) * 0.9 + 3.1 * s * sr;
        putSolid(p.dx + ox * 0.05, cy + 0.1, p.dz + oz * 0.05, p.dx + ox * 1.9, cy + oy, p.dz + oz * 1.9, 1.25, 1.0, 3, 0.16, roll, c[0], c[1], c[2], 0.35, 0);
        beam(k++, p.dx, p.dy + 0.9, p.dz, p.dx + ox * 1.6, cy + oy * 0.8 - 0.2, p.dz + oz * 1.6, 0.02, 0.02, 0.2, 0.2, 0.2);
      }
      putSolid(p.dx - fx * 0.6, p.dy, p.dz - fz * 0.6, p.dx + fx * 0.6, p.dy - 0.15, p.dz + fz * 0.6, 0.32, 0.25, 2.4, 0.9, 0, 0.2, 0.22, 0.26, 0.5, 0);   // pod
      sitter(p.dx, p.dy, p.dz, p.dh, c);
    } else {           // on foot or riding: a figure with a coloured jacket
      const gy = p.dy - 1.2, sp = Math.hypot(p.dx - (p.wx === undefined ? p.dx : p.wx), p.dz - (p.wz === undefined ? p.dz : p.wz)); p.wx = p.dx; p.wz = p.dz;
      p.wp = (p.wp || 0) + Math.min(0.3, sp * 5.5); p.wg = (p.wg || 0) + ((sp > 0.003 ? 0.32 : 0) - (p.wg || 0)) * 0.12;   // the legs turn with the distance they cover
      person({ head: 'head', top: c, low: PILOT_LOW }, p.dx, gy, p.dz, p.dh, p.wp, p.wg, 1, 0, time);
    }
  }
  return k;
}
// name tags: a small pool of DOM labels positioned with the view-projection matrix
const mpTags = [];
function mpTagsUpdate(g) {
  const box = document.getElementById('tags'); if (!box) return;
  let n = 0;
  if (mp.on && flow.mode === 'flight' && run.on) {
    const here = WORLDS[worldOf(g.px, g.pz)], wn = here ? here.name : '', W = innerWidth, H = innerHeight, m = vpMat;
    for (const p of mp.pilots) {
      if (p.world !== wn || n >= 16) continue;
      const x = p.dx, y = p.dy + (p.m === 1 ? 9 : 1.2), z = p.dz;
      const cw = m[3] * x + m[7] * y + m[11] * z + m[15]; if (cw < 0.5) continue;
      const sx = (m[0] * x + m[4] * y + m[8] * z + m[12]) / cw, sy = (m[1] * x + m[5] * y + m[9] * z + m[13]) / cw;
      if (Math.abs(sx) > 1.1 || Math.abs(sy) > 1.1) continue;
      const d = Math.hypot(p.dx - g.px, p.dz - g.pz);
      let el = mpTags[n]; if (!el) { el = mpTags[n] = document.createElement('div'); box.appendChild(el); }
      const sg = p.mate && mp.sigs[p.id], cls = p.mate ? 'mate' : '';
      const txt = (sg ? SIGNALS[sg.k][0] + ' ' + SIGNALS[sg.k][1] + ' · ' : p.mate ? '🤝 ' : '') + p.name + (p.city ? ' · ' + p.city : '') + (Number.isInteger(p.club) && CLUBS[p.club] ? ' · ' + CLUBS[p.club] : '') + ' · ' + (d > 999 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m');
      if (el.textContent !== txt) el.textContent = txt;
      if (el.className !== cls) el.className = cls;
      el.style.transform = 'translate(' + ((sx * 0.5 + 0.5) * W).toFixed(0) + 'px,' + ((0.5 - sy * 0.5) * H).toFixed(0) + 'px) translate(-50%,-100%)';
      el.style.display = '';
      n++;
    }
  }
  for (let i = n; i < mpTags.length; i++) if (mpTags[i].style.display !== 'none') mpTags[i].style.display = 'none';
}
addEventListener('beforeunload', () => { mpPushSave(); mpSend({ t: 'bye' }); });

// ---- the home ground world takes the player's city name and map position ----
function homeWorldSync() {
  const w = WORLDS[HOME_W]; if (!w) return;
  const h = mp.me && mp.me.home;
  w.name = h ? 'Home · ' + h.city.replace(/^near /, '') : 'Home ground';
  w.sub = h ? 'Your launch hill near ' + h.city.replace(/^near /, '') + ', ' + h.state : 'Your own launch hill';
  if (h) { w.lat = h.lat; w.lon = h.lon; homeCityPlaces(h.city); }
  mpTerrainCheck();
  const R = REGIONS[SITE_REGION0 + w.site.i]; if (R) { R.name = w.name.replace(' · ', ' '); R.sub = w.sub; }
}
// ---- the real ground around your home: asked once from the pilots server (which already knows your rounded home),
// kept on this device, and used from the next start of the world (houses and hubs are placed on it at load) ----
function mpTerrainCheck() {
  const h = mp.me && mp.me.home;
  if (!h || !mp.on || demHomeSaved()) return;
  const k = h.lat + ',' + h.lon;
  if (mp.terrReq === k) return;
  mp.terrReq = k; mpSend({ t: 'terrain', lat: h.lat, lon: h.lon });
}
function mpTerrainGot(m) {
  const h = mp.me && mp.me.home;
  if (!h || m.lat !== h.lat || m.lon !== h.lon) return;
  try { localStorage.setItem(DEM_HOME_KEY, JSON.stringify({ lat: m.lat, lon: m.lon, dem: m.dem, wat: m.wat })); } catch (e) { return; }
  if (SITES[WORLDS[HOME_W].site.i].dem) return;   // already showing it
  let again = false; try { again = sessionStorage.getItem('bs-home-terrain-reload') === '1'; } catch (e) { }
  if (flow.mode === 'title' && !run.on && !again) {   // nothing in progress: load the world again on the real ground
    try { sessionStorage.setItem('bs-home-terrain-reload', '1'); } catch (e) { }
    toast('⛰ Real ground for your home is ready', 'loading it now…'); setTimeout(() => location.reload(), 1500);
  } else toast('⛰ Real ground for your home is ready', 'you will see it the next time you open the game');
}
homeWorldSync();
wxReal.send = () => mpSendSoon({ t: 'wxBir' }); if (wxReal.due && wxReal.use) wxReal.send();   // Settings › Bir sky › Real, asked before this file loaded
if (mp.me && mp.me.home && !demHomeSaved()) setTimeout(() => mpConnect(), 500);   // fetch the home's real ground while you are still on the title screen
// ---- travel trail: every journey is remembered, starting from home ----
function trailAdd(i) {
  const w = WORLDS[i]; if (!w) return;
  const t = logbook.trail = logbook.trail || [];
  if (!t.length && mp.me && mp.me.home && !w.home) t.push({ n: 'Home · ' + mp.me.home.city, lat: mp.me.home.lat, lon: mp.me.home.lon, home: 1, t: Date.now() });
  const last = t[t.length - 1];
  if (last && last.n === w.name) return;
  t.push({ n: w.home ? 'Home · ' + ((mp.me && mp.me.home && mp.me.home.city) || '') : w.name, lat: w.lat, lon: w.lon, home: w.home ? 1 : 0, t: Date.now() });
  if (t.length > 200) t.splice(1, t.length - 200);
  saveLog(logbook); mpPushSave();
}
function goHome(first) {
  homeWorldSync();
  if (!run.on) game.startEndless();
  travelWorld(HOME_W);
  const S = SITES[WORLDS[HOME_W].site.i];
  if (S.launch) { travelTo(g, run, S.cx - 30, S.cz - 40); game.snapCamera(); }
  if (first) toast('🏠 Welcome to your home ground', 'Your yatra begins here — glide down and land by the house, then L launches from the hill and Y opens the map of India');
}
