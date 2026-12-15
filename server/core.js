// ---- Billing Sky multiplayer core: pure game rules shared by the local server and the AWS Lambda ----
// Storage is an injected async adapter, so the same rules run on a JSON file or on DynamoDB.
// store: getPlayer(id), putPlayer(p), allPlayers(), putLive(id, live), allLive(), dropLive(id), getWeek(w), putWeekBest(w, id, ms, name, state),
//        getName(lowercaseName) -> id, claimName(lowercaseName, id) -> true if it was free (or already this id's),
//        shared shots: putPost(post), getPost(id), dropPost(id), postsNew(before, n) (newest first), postsSince(t), postsBy(id),
//        setReaction(id, pid, k or null) -> post, addReport(id, pid, why) -> post, setHidden(id, bool)
'use strict';
const crypto = require('crypto');
const { homeTerrain } = require('./terrain');
const { birWeather } = require('./weather');
const { SHOT_REACTS, SHOT_REPORTS, shotClean, nameOk, photoTheme, photoFits } = require('./shots');

const STATES = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Delhi', 'Jammu and Kashmir',
  'Ladakh', 'Puducherry', 'Chandigarh', 'Outside India'];
// teams: a fixed list of clubs (no names typed by players, so nothing to moderate); the client has the same list (mp.js)
const CLUBS = ['Dhauladhar Ridge Runners', 'Sahyadri Monsoon Wings', 'Deccan Thermal Hunters', 'Malabar Cliff Soarers', 'Ganga Valley Gliders',
  'Thar Desert Dusters', 'Northeast Cloud Chasers', 'Nilgiri Mist Riders', 'Spiti High Flyers', 'Coromandel Sea Breezers'];
// flying together: a room is a 4-character code (no 0/O, 1/I); the only talk is a fixed set of radio signals
const ROOM_RE = /^[A-HJ-NP-Z2-9]{4}$/, SIG_N = 8, SIG_GAP = 1500;
// shared runs for ghost races: a goal run on the day's XC task, packed by the client (flights.js flogPack)
const RUN_MAX_N = 3000, RUN_MAX_D = 6 * 2 * RUN_MAX_N * 4 / 3 + 4;
function runClean(r) {   // { t0: race clock start (s into the track), track: { x0, y0, z0, t0, n, d } } or null
  if (!r || typeof r !== 'object' || !r.track || typeof r.track !== 'object') return null;
  const T = r.track, n = Number(T.n), d = T.d;
  if (!Number.isInteger(n) || n < 10 || n > RUN_MAX_N || typeof d !== 'string' || d.length > RUN_MAX_D || !/^[A-Za-z0-9+/]*={0,2}$/.test(d)) return null;
  if (d.length !== 4 * Math.ceil(n * 12 / 3)) return null;   // n fixes of six 16-bit numbers, in base64
  const f = v => Number.isFinite(Number(v)) && Math.abs(Number(v)) < 1e7;
  if (![T.x0, T.y0, T.z0, T.t0, r.t0].every(f)) return null;
  return { t0: +r.t0, track: { x0: +T.x0, y0: +T.y0, z0: +T.z0, t0: +T.t0, n, d } };
}
const LIVE_TTL = 15000;          // a pilot vanishes from the sky 15 s after their last position
const MAX_SNAP = 40;             // most pilots returned in one snapshot (nearest in the same world first)

const weekId = (t = Date.now()) => Math.floor((t / 86400000 + 3) / 7);   // weeks start on Monday
const xcDayId = (t = Date.now()) => Math.floor((t + 5.5 * 3600000) / 86400000);   // the XC day turns at midnight in India
const XC_KEY = 1e6;   // XC boards share the weekly store: key 1e6 + day can never meet a week number
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>&"'`]/g, '').trim().slice(0, n);
const num = (v, lo, hi, d = 0) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex');
// homes are kept to 0.1 degree (about 10 km): never an exact spot
const coarse = v => Math.round(v * 10) / 10;
// passwords: salted scrypt, compared in constant time; 5 wrong tries lock the account for a minute
const SAVE_MAX = 100000;
function passHash(pw, salt) { salt = salt || crypto.randomBytes(16).toString('hex'); return salt + ':' + crypto.scryptSync(String(pw), salt, 32).toString('hex'); }
function passOk(pw, stored) {
  if (!stored) return false;
  const [salt, h] = stored.split(':'), a = Buffer.from(h, 'hex'), b = crypto.scryptSync(String(pw), salt, 32);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const tokenOk = (p, token) => { const h = hash(token); return p.tokenHash === h || (p.tokens || []).includes(h); };
const NAME_RE = /^[\p{L}\p{N} _.-]{2,18}$/u;
// shared shots: how many a pilot may post a day, how long a post lives, how many reports hide it
const SHOT_DAY = 20, SHOT_REP_DAY = 30, SHOT_HIDE_AT = 3, SHOT_LIFE = 90 * 86400000, SHOT_PAGE = 30, SHOT_TOP_DAYS = 7;
const shotAuthor = id => hash('shot-author:' + id).slice(0, 12);   // the same handle on every post, never the pilot id
function shotView(post, me) {   // what other pilots see: no ids, no who-reacted, no reports
  const n = {}; for (const k of SHOT_REACTS) n[k] = 0;
  for (const k of Object.values(post.rx || {})) if (k in n) n[k]++;
  const v = { id: post.id, a: post.a, name: post.name, r: post.r, t: post.t, n, my: (post.rx || {})[me] || null, mine: post.by === me };
  if (v.mine && post.hide) v.hidden = true;
  return v;
}
// the weekly photo challenge: a shared shot that fits the week's theme is entered; the most reactions by the end of the
// week win (one place per pilot: their best entry). An entry's reactions are final once its week is over.
const PHOTO_TOP = 3;
const weekStart = wk => (wk * 7 - 3) * 86400000;
const shotReacts = post => { let s = 0; for (const k of Object.values(post.rx || {})) s += k ? 1 : 0; return s; };
const photoRank = (a, b) => shotReacts(b) - shotReacts(a) || a.t - b.t;
const photoCache = new WeakMap();   // per store: a closed week's places, for ten minutes
async function photoTop(store, wk, now) {
  const C = photoCache.get(store) || new Map(); photoCache.set(store, C);
  const hit = C.get(wk); if (hit && now - hit.at < 600000 && wk < weekId(now)) return hit.top;
  const seen = new Set(), top = [];
  for (const post of (await store.postsSince(weekStart(wk))).filter(q => q.ch && q.wk === wk && !q.hide && q.t + SHOT_LIFE > now && shotReacts(q) > 0).sort(photoRank)) {
    if (seen.has(post.by)) continue;
    seen.add(post.by); top.push({ place: top.length + 1, by: post.by, id: post.id, a: post.a, name: post.name, r: post.r, n: shotReacts(post) });
    if (top.length >= PHOTO_TOP) break;
  }
  C.set(wk, { at: now, top });
  return top;
}
const photoPublic = top => top.map(({ by, ...rest }) => rest);   // never the pilot id
const shotScore = (post, now) => { let s = 0; for (const k of Object.values(post.rx || {})) s += k ? 1 : 0; return s / Math.pow(1 + (now - post.t) / 86400000, 0.8); };

function publicPlayer(p) {
  return { id: p.id, name: p.name, account: !!p.account, city: p.home && p.home.city, state: p.home && p.home.state,
    lat: p.home && p.home.lat, lon: p.home && p.home.lon, km: p.stats.km, places: p.stats.places, scans: p.stats.scans, flowers: p.flowers || 0,
    club: Number.isInteger(p.club) && p.club >= 0 && p.club < CLUBS.length ? p.club : -1 };
}

function boards(players) {
  const st = {};
  for (const p of players) {
    const s = p.home && p.home.state; if (!s) continue;
    const b = st[s] || (st[s] = { state: s, pilots: 0, km: 0, places: 0, scans: 0 });
    b.pilots++; b.km += p.stats.km; b.places += p.stats.places; b.scans += p.stats.scans;
  }
  const score = b => ({ ...b, km: Math.round(b.km), score: Math.round(b.km + b.places * 50 + b.scans * 10) });
  const rows = Object.values(st).map(score);
  rows.sort((a, b) => b.score - a.score);
  const cl = {};   // the clubs, scored the same way
  for (const p of players) {
    if (!Number.isInteger(p.club) || p.club < 0 || p.club >= CLUBS.length) continue;
    const b = cl[p.club] || (cl[p.club] = { club: p.club, name: CLUBS[p.club], pilots: 0, km: 0, places: 0, scans: 0 });
    b.pilots++; b.km += p.stats.km; b.places += p.stats.places; b.scans += p.stats.scans;
  }
  const clubs = Object.values(cl).map(score).sort((a, b) => b.score - a.score);
  const pilots = players.map(publicPlayer).sort((a, b) => (b.km + b.places * 50) - (a.km + a.places * 50)).slice(0, 20);
  return { states: rows, pilots, clubs };
}

// ---- Bharat Vijay: every world's main place is a fort; clubs capture them, a season a week (Monday to Sunday) ----
// The client flies the fort's flag rings and answers its question; the server takes its word for that (as it does for
// the other stats) but only from a pilot whose live position is in that fort's world, at most one capture a minute.
// A club scores 10 for a capture and 1 for every hour it holds a fort; a fort held longer is harder to take (the
// client lays more rings: 3, then one more for each 12 hours, up to 6).
const FORT_MAX = 400, FORT_GAP = 60000, FORT_PTS = 10, HOUR = 3600000;
const fortLevel = (f, now) => f ? Math.min(3, Math.floor((now - f.t0) / (12 * HOUR))) : 0;
async function fortsView(store, week, now) {
  const F = await store.getForts(week), pts = {};
  for (let c = 0; c < CLUBS.length; c++) pts[c] = F.pts[c] || 0;
  const forts = {};
  for (const w in F.forts) { const f = F.forts[w]; pts[f.c] += Math.floor((now - f.t0) / HOUR); forts[w] = { c: f.c, t0: f.t0, by: f.by, lv: fortLevel(f, now) }; }
  return { t: 'forts', week, forts, pts };
}

// handle one message from a connection. Returns { reply, push: [{to: playerId, msg}] }. ctx.id is the player bound to this connection.
async function handle(store, ctx, msg, now = Date.now()) {
  const out = { reply: null, push: [] };
  if (!msg || typeof msg !== 'object') return out;
  const t = msg.t;
  if (t === 'hello') {
    const id = clean(msg.id, 40), token = String(msg.token || '');
    if (!/^[a-z0-9-]{8,40}$/i.test(id) || token.length < 16) { out.reply = { t: 'error', error: 'bad id' }; return out; }
    let p = await store.getPlayer(id);
    if (p && !tokenOk(p, token)) { out.reply = { t: 'error', error: 'this pilot belongs to another device — log in with your password' }; return out; }
    if (!p) p = { id, tokenHash: hash(token), created: now, stats: { km: 0, places: 0, scans: 0 }, flowers: 0, inbox: [] };
    let nameNo = false;
    if (!p.account) { const nm = clean(msg.name, 18) || 'Pilot'; nameNo = !nameOk(nm); p.name = nameNo ? 'Pilot' : nm; }   // an account keeps the name it registered
    if (msg.home) {
      const lat = num(msg.home.lat, -90, 90, NaN), lon = num(msg.home.lon, -180, 180, NaN);
      const state = STATES.includes(msg.home.state) ? msg.home.state : 'Outside India';
      if (Number.isFinite(lat) && Number.isFinite(lon)) p.home = { lat: coarse(lat), lon: coarse(lon), city: clean(msg.home.city, 32), state };
    }
    p.seen = now;
    const inbox = p.inbox || []; p.inbox = [];
    let photoPrize = null;   // a place in last week's photo challenge, told once
    if (p.shots && p.shots.ok && p.photoPaid !== weekId(now) - 1) {
      const lw = weekId(now) - 1, mine = (await photoTop(store, lw, now)).find(e => e.by === id);
      if (mine) { p.photoPaid = lw; photoPrize = { week: lw, place: mine.place, theme: photoTheme(lw)[0], n: mine.n }; }
    }
    await store.putPlayer(p);
    ctx.id = id;
    const players = await store.allPlayers(), wk = weekId(now);
    out.reply = { t: 'welcome', you: publicPlayer(p), nameNo, shots: !!(p.shots && p.shots.ok), account: p.account || null, save: p.save || null, inbox, homes: players.filter(q => q.home).map(publicPlayer), board: boards(players), week: wk, weekTop: await store.getWeek(wk), photoPrize };
    return out;
  }
  if (t === 'login') {   // another device: name + password -> this device's new token is added to the pilot
    const lc = clean(msg.name, 18).toLowerCase(), token = String(msg.token || '');
    const id = await store.getName(lc), p = id && await store.getPlayer(id);
    if (!p || !p.passHash) { out.reply = { t: 'auth', ok: false, error: 'No pilot with that name' }; return out; }
    if ((p.lockUntil || 0) > now) { out.reply = { t: 'auth', ok: false, error: 'Too many tries — wait a minute' }; return out; }
    if (token.length < 16 || !passOk(msg.password, p.passHash)) {
      p.fails = (p.fails || 0) + 1; if (p.fails >= 5) { p.fails = 0; p.lockUntil = now + 60000; }
      await store.putPlayer(p); out.reply = { t: 'auth', ok: false, error: 'Wrong password' }; return out;
    }
    p.fails = 0; p.tokens = (p.tokens || []).concat(hash(token)).slice(-5); await store.putPlayer(p);
    out.reply = { t: 'auth', ok: true, id: p.id, name: p.name, home: p.home || null };
    return out;
  }
  if (t === 'wxBir') {   // the real sky over Bir (weather.js): the same for everyone, so no pilot is needed
    const w = await birWeather(now);
    out.reply = w ? { t: 'wxBir', wx: w } : { t: 'wxBirFail' };
    return out;
  }
  if (!ctx.id) { out.reply = { t: 'error', error: 'say hello first' }; return out; }
  if (t === 'register') {  // give this pilot a password (and lock in the name) so it can be restored anywhere
    const name = clean(msg.name, 18), lc = name.toLowerCase(), pw = String(msg.password || '');
    if (!NAME_RE.test(name)) { out.reply = { t: 'auth', ok: false, error: 'Name: 2–18 letters, numbers or spaces' }; return out; }
    if (!nameOk(name)) { out.reply = { t: 'auth', ok: false, error: 'That name is not allowed here — please pick another' }; return out; }
    if (pw.length < 6 || pw.length > 128) { out.reply = { t: 'auth', ok: false, error: 'Password: at least 6 characters' }; return out; }
    const p = await store.getPlayer(ctx.id); if (!p) return out;
    if (p.account && p.account.toLowerCase() !== lc) { out.reply = { t: 'auth', ok: false, error: 'This pilot already has an account' }; return out; }
    if (!(await store.claimName(lc, ctx.id))) { out.reply = { t: 'auth', ok: false, error: 'That name is taken — try another' }; return out; }
    p.name = name; p.account = name; p.passHash = passHash(pw); await store.putPlayer(p);
    out.reply = { t: 'auth', ok: true, id: p.id, name, registered: true };
    return out;
  }
  if (t === 'save') {      // the pilot's logbook, kept on the server so another device can restore it
    const data = String(msg.data || '');
    if (data.length > SAVE_MAX) { out.reply = { t: 'error', error: 'save too large' }; return out; }
    const p = await store.getPlayer(ctx.id); if (!p) return out;
    const at = num(msg.at, 0, now + 60000);
    if (!p.save || at >= p.save.at) { p.save = { at, data }; await store.putPlayer(p); }
    out.reply = { t: 'saved', at: p.save.at };
    return out;
  }
  if (t === 'pos') {
    const live = { id: ctx.id, name: '', world: clean(msg.w, 40), x: num(msg.x, -1e6, 1e6), y: num(msg.y, -1e4, 1e5), z: num(msg.z, -1e6, 1e6),
      h: num(msg.h, -10, 10), r: num(msg.r, -2, 2), m: num(msg.m, 0, 9), t: now };
    const room = typeof msg.room === 'string' && ROOM_RE.test(msg.room) ? msg.room : '';
    if (room) live.room = room;
    const p = await store.getPlayer(ctx.id); if (p) { live.name = p.name; live.state = p.home && p.home.state; live.city = p.home && p.home.city; if (Number.isInteger(p.club) && p.club >= 0 && p.club < CLUBS.length) live.club = p.club; }
    const lives = await store.allLive(), old = lives.find(l => l.id === ctx.id);
    if (old && old.sigT) live.sigT = old.sigT;   // the signal rate limit outlives a position report
    await store.putLive(ctx.id, live);
    const all = lives.filter(l => l.id !== ctx.id && now - l.t < LIVE_TTL), mate = l => !!room && l.room === room;
    all.sort((a, b) => (mate(a) ? 0 : 1) - (mate(b) ? 0 : 1) || (a.world === live.world ? 0 : 1) - (b.world === live.world ? 0 : 1) || Math.hypot(a.x - live.x, a.z - live.z) - Math.hypot(b.x - live.x, b.z - live.z));
    // never another pilot's room code: only whether they are in yours
    const view = l => { const { room: rm, sigT, huntT, khelT, exp, ...v } = l; if (room && rm === room) v.mate = 1; return v; };
    out.reply = { t: 'snap', pilots: all.slice(0, MAX_SNAP).map(view), online: all.length + 1, room: room ? all.filter(mate).length : 0 };
    return out;
  }
  if (t === 'stat') {   // totals, only ever allowed to grow, and by a believable amount per report
    const p = await store.getPlayer(ctx.id); if (!p) return out;
    const dt = Math.max(1, (now - (p.statT || p.created || now)) / 1000);
    p.stats.km = Math.max(p.stats.km, Math.min(num(msg.km, 0, 1e7), p.stats.km + dt * 0.5 + 2000));   // ≤ 500 m/s, plus one train journey
    p.stats.places = Math.max(p.stats.places, Math.min(num(msg.places, 0, 5000), p.stats.places + 20));
    p.stats.scans = Math.max(p.stats.scans, Math.min(num(msg.scans, 0, 5000), p.stats.scans + 20));
    p.statT = now; await store.putPlayer(p);
    out.reply = { t: 'board', board: boards(await store.allPlayers()) };
    return out;
  }
  if (t === 'greet') {  // a marigold for another pilot: delivered now if they are online, else waiting in their inbox
    const to = clean(msg.to, 40); if (to === ctx.id) return out;
    const p = await store.getPlayer(ctx.id), q = await store.getPlayer(to); if (!p || !q) return out;
    const gift = { from: p.name, city: p.home && p.home.city, kind: msg.kind === 'namaste' ? 'namaste' : 'marigold', t: now };
    q.flowers = (q.flowers || 0) + 1;
    q.inbox = (q.inbox || []).concat(gift).slice(-20);
    await store.putPlayer(q);
    out.push.push({ to, msg: { t: 'gift', gift } });
    out.reply = { t: 'sent', to: q.name };
    return out;
  }
  if (t === 'yatra') {  // weekly challenge time in ms
    const ms = Number(msg.ms), wk = weekId(now);   // out-of-range times are refused (clamping would record them)
    if (!Number.isFinite(ms) || ms < 20000 || ms > 6 * 3600000 || msg.week !== wk) return out;
    const p = await store.getPlayer(ctx.id); if (!p) return out;
    await store.putWeekBest(wk, ctx.id, Math.round(ms), p.name, p.home && p.home.state);
    out.reply = { t: 'weekTop', week: wk, weekTop: await store.getWeek(wk) };
    return out;
  }
  // the XC league (source/xc.js): one task a day; boards are kept like the weekly ones, under key 1e6 + day
  if (t === 'xc' || t === 'xcTop') {
    const today = xcDayId(now), day = Math.round(num(msg.day, 0, 1e6 - 1, 0));
    if (day !== today && day !== today - 1) return out;   // today's task (or yesterday's, landed after midnight)
    if (t === 'xc') {
      const ms = Number(msg.ms);   // refused, not clamped: an 8 km task cannot be flown in under 5 minutes
      if (!Number.isFinite(ms) || ms < 300000 || ms > 6 * 3600000) return out;
      const p = await store.getPlayer(ctx.id); if (!p) return out;
      await store.putWeekBest(XC_KEY + day, ctx.id, Math.round(ms), p.name, p.home && p.home.state);
      const run = runClean(msg.run);   // shared for ghost races, only if the pilot chose to
      if (run && (!p.xcRun || p.xcRun.day !== day || ms <= p.xcRun.ms)) { p.xcRun = { day, ms: Math.round(ms), run }; await store.putPlayer(p); }
    }
    const top = (await store.getWeek(XC_KEY + day)).map(r => ({ ...r }));
    for (const r of top) { const q = await store.getPlayer(r.id); if (q && q.xcRun && q.xcRun.day === day) r.g = 1; }   // a ghost to race
    out.reply = { t: 'xcTop', day, top };
    return out;
  }
  if (t === 'terrain') {   // the real ground and water around a home: only for rounded (about 10 km) points in India
    const lat = +msg.lat, lon = +msg.lon;
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < 6 || lat > 37.5 || lon < 68 || lon > 98 || coarse(lat) !== lat || coarse(lon) !== lon) { out.reply = { t: 'error', error: 'bad terrain request' }; return out; }
    try { const r = await homeTerrain(lat, lon); out.reply = { t: 'terrain', lat, lon, dem: r.dem, wat: r.wat }; }
    catch (e) { out.reply = { t: 'terrainFail' }; }
    return out;
  }
  // ---- shared shots (source/shots.js): recipes, not pictures. Opting in (18 or older) comes first ----
  if (t === 'shotsJoin') {
    if (msg.adult !== true) { out.reply = { t: 'shotNo', error: 'Sharing is for pilots 18 or older' }; return out; }
    const p = await store.getPlayer(ctx.id); if (!p) return out;
    p.shots = { ok: true, at: now }; await store.putPlayer(p);
    out.reply = { t: 'shotsJoined' };
    return out;
  }
  if (t === 'shot') {   // share one: { r: recipe, lid: the poster's own id for it, sent back so the game can mark it shared }
    const lid = Math.round(num(msg.lid, 0, 1e15, 0)), no = error => { out.reply = { t: 'shotNo', error, lid }; return out; };
    const p = await store.getPlayer(ctx.id); if (!p) return out;
    if (!p.shots || !p.shots.ok) return no('Turn on sharing first');
    if (p.shotsBan) return no('Sharing is switched off for this pilot');
    const r = shotClean(msg.r); if (!r) return no('This shot cannot be shared');
    const day = xcDayId(now), key = hash(JSON.stringify(r)).slice(0, 16);
    if (!p.shotDay || p.shotDay.d !== day) p.shotDay = { d: day, n: 0 };
    if (p.shotDay.n >= SHOT_DAY) return no('That is ' + SHOT_DAY + ' shots today — share more tomorrow');
    if ((p.shotKeys || []).includes(key)) return no('You have shared this shot already');
    const id = crypto.randomBytes(9).toString('base64url'), wk = weekId(now), ch = photoFits(r, wk) ? 1 : 0;   // a shot that fits the week's theme is entered
    await store.putPost({ id, g: 'all', by: ctx.id, a: shotAuthor(ctx.id), name: p.name, r, t: now, exp: Math.floor((now + SHOT_LIFE) / 1000), rx: {}, rp: {}, hide: false, wk, ch });
    p.shotDay.n++; p.shotKeys = (p.shotKeys || []).concat(key).slice(-40); await store.putPlayer(p);
    out.reply = { t: 'shotOk', id, lid, ch: ch ? photoTheme(wk)[0] : null };
    return out;
  }
  if (t === 'shots') {   // a page of the feed: tab 'new' (before a time), 'top' (this week's best liked), 'week' (the photo challenge) or 'mine'
    const tab = ['top', 'mine', 'week'].includes(msg.tab) ? msg.tab : 'new', me = ctx.id, wk = weekId(now);
    const seen = post => post.t + SHOT_LIFE > now && !post.hide && !(post.rp || {})[me];   // a post you reported is gone for you
    let list;
    if (tab === 'mine') list = (await store.postsBy(me)).filter(post => post.t + SHOT_LIFE > now).sort((a, b) => b.t - a.t);
    else if (tab === 'top') list = (await store.postsSince(now - SHOT_TOP_DAYS * 86400000)).filter(seen).sort((a, b) => shotScore(b, now) - shotScore(a, now) || b.t - a.t);
    else if (tab === 'week') list = (await store.postsSince(weekStart(wk))).filter(post => seen(post) && post.ch && post.wk === wk).sort(photoRank);
    else list = (await store.postsNew(num(msg.before, 0, now + 1, now + 1), SHOT_PAGE * 2)).filter(seen);
    out.reply = { t: 'shots', tab, list: list.slice(0, SHOT_PAGE).map(post => shotView(post, me)), more: list.length > SHOT_PAGE };
    if (tab === 'week') Object.assign(out.reply, { week: wk, theme: photoTheme(wk)[0], ends: weekStart(wk + 1), last: { week: wk - 1, theme: photoTheme(wk - 1)[0], top: photoPublic(await photoTop(store, wk - 1, now)) } });
    return out;
  }
  if (t === 'react') {   // one reaction per pilot per shot (k null takes it back); not on your own
    const k = msg.k === null ? null : SHOT_REACTS.includes(msg.k) ? msg.k : undefined, id = clean(msg.id, 16);
    const post = await store.getPost(id);
    if (k === undefined || !post || post.hide || post.by === ctx.id || post.t + SHOT_LIFE <= now) return out;
    if (post.ch && post.wk < weekId(now)) { out.reply = { t: 'shotNo', error: 'That photo challenge is over: its reactions are final' }; return out; }
    const up = await store.setReaction(id, ctx.id, k); if (!up) return out;
    const v = shotView(up, ctx.id); out.reply = { t: 'reacted', id, n: v.n, my: v.my };
    return out;
  }
  if (t === 'report') {   // one report per pilot per shot, a few a day; enough different pilots and the shot is hidden
    const why = SHOT_REPORTS.includes(msg.why) ? msg.why : null, id = clean(msg.id, 16);
    const post = await store.getPost(id), p = await store.getPlayer(ctx.id);
    if (!why || !post || !p || post.by === ctx.id) return out;
    if ((post.rp || {})[ctx.id]) { out.reply = { t: 'reported', id }; return out; }
    const day = xcDayId(now); if (!p.repDay || p.repDay.d !== day) p.repDay = { d: day, n: 0 };
    if (p.repDay.n >= SHOT_REP_DAY) { out.reply = { t: 'shotNo', error: 'That is enough reports for today — thank you' }; return out; }
    p.repDay.n++; await store.putPlayer(p);
    const up = await store.addReport(id, ctx.id, why);
    if (up && !up.hide && Object.keys(up.rp || {}).length >= SHOT_HIDE_AT) await store.setHidden(id, true);
    out.reply = { t: 'reported', id };
    return out;
  }
  if (t === 'unshot') {   // take back one of your own
    const id = clean(msg.id, 16), post = await store.getPost(id);
    if (post && post.by === ctx.id) await store.dropPost(id);
    out.reply = { t: 'unshot', id };
    return out;
  }
  if (t === 'shotsForget') {   // stop sharing: every post of yours is deleted and the opt-in is withdrawn
    const mine = await store.postsBy(ctx.id);
    for (const post of mine) await store.dropPost(post.id);
    const p = await store.getPlayer(ctx.id); if (p) { p.shots = null; p.shotKeys = []; await store.putPlayer(p); }
    out.reply = { t: 'shotsForgot', n: mine.length };
    return out;
  }
  if (t === 'sig') {   // a radio signal to everyone in your room: one of SIG_N fixed signals, never free text
    const k = msg.k; if (!Number.isInteger(k) || k < 0 || k >= SIG_N) return out;
    const lives = await store.allLive(), me = lives.find(l => l.id === ctx.id && now - l.t < LIVE_TTL);
    if (!me || !me.room) { out.reply = { t: 'sigNo', error: 'Join a room first' }; return out; }
    if (now - (me.sigT || 0) < SIG_GAP) { out.reply = { t: 'sigNo', error: 'One signal at a time' }; return out; }
    me.sigT = now; await store.putLive(ctx.id, me);
    const mates = lives.filter(l => l.id !== ctx.id && l.room === me.room && now - l.t < LIVE_TTL);
    for (const l of mates) out.push.push({ to: l.id, msg: { t: 'sig', id: ctx.id, name: me.name, k } });
    out.reply = { t: 'sigSent', k, n: mates.length };
    return out;
  }
  if (t === 'hunt') {   // a shared treasure hunt in your room: the start (world and place numbers) or a clue found; no free text
    const op = msg.op, w = msg.w;
    if ((op !== 'start' && op !== 'found') || !Number.isInteger(w) || w < 0 || w > 999) return out;
    const lives = await store.allLive(), me = lives.find(l => l.id === ctx.id && now - l.t < LIVE_TTL);
    if (!me || !me.room) { out.reply = { t: 'huntNo', error: 'Join a room first' }; return out; }
    if (now - (me.huntT || 0) < 800) { out.reply = { t: 'huntNo', error: 'Too fast' }; return out; }
    let m;
    if (op === 'start') {
      const L = msg.list; if (!Array.isArray(L) || L.length < 1 || L.length > 5 || !L.every(i => Number.isInteger(i) && i >= 0 && i < 100000)) return out;
      m = { t: 'hunt', op, w, list: L.slice() };
    } else { const i = msg.i; if (!Number.isInteger(i) || i < 0 || i > 4) return out; m = { t: 'hunt', op, w, i }; }
    me.huntT = now; await store.putLive(ctx.id, me);
    const mates = lives.filter(l => l.id !== ctx.id && l.room === me.room && now - l.t < LIVE_TTL);
    for (const l of mates) out.push.push({ to: l.id, msg: { ...m, id: ctx.id, name: me.name } });
    out.reply = { t: 'huntSent', op, n: mates.length };
    return out;
  }
  if (t === 'khel') {   // a game with your room (khel.js): a challenge (game, place and seed) or a score (two counts, finished or not); numbers only
    const op = msg.op, I = (v, hi) => Number.isInteger(v) && v >= 0 && v <= hi;
    if ((op !== 'start' && op !== 'score') || !I(msg.g, 3) || !I(msg.p, 99999) || !I(msg.s, 999999)) return out;
    if (op === 'score' && !(I(msg.a, 99999) && I(msg.b, 99999) && (msg.d === 0 || msg.d === 1))) return out;
    const lives = await store.allLive(), me = lives.find(l => l.id === ctx.id && now - l.t < LIVE_TTL);
    if (!me || !me.room) { out.reply = { t: 'khelNo', error: 'Join a room first' }; return out; }
    if (now - (me.khelT || 0) < 800) { out.reply = { t: 'khelNo', error: 'Too fast' }; return out; }
    me.khelT = now; await store.putLive(ctx.id, me);
    const m = op === 'start' ? { t: 'khel', op, g: msg.g, p: msg.p, s: msg.s } : { t: 'khel', op, g: msg.g, p: msg.p, s: msg.s, a: msg.a, b: msg.b, d: msg.d };
    const mates = lives.filter(l => l.id !== ctx.id && l.room === me.room && now - l.t < LIVE_TTL);
    for (const l of mates) out.push.push({ to: l.id, msg: { ...m, id: ctx.id, name: me.name } });
    out.reply = { t: 'khelSent', op, n: mates.length };
    return out;
  }
  if (t === 'club') {   // join a club (an index into CLUBS), or leave with -1
    const c = msg.c; if (!Number.isInteger(c) || c < -1 || c >= CLUBS.length) return out;
    const p = await store.getPlayer(ctx.id); if (!p) return out;
    p.club = c; await store.putPlayer(p);
    out.reply = { t: 'club', c, board: boards(await store.allPlayers()) };
    return out;
  }
  if (t === 'xcGhost') {   // a shared goal run on the day's task, to race against
    const day = Math.round(num(msg.day, 0, 1e6 - 1, 0)), id = clean(msg.id, 40), q = id && await store.getPlayer(id);
    const R = q && q.xcRun && q.xcRun.day === day ? q.xcRun : null;
    out.reply = R ? { t: 'xcGhost', day, id, name: q.name, ms: R.ms, run: R.run } : { t: 'xcGhost', day, id, none: 1 };
    return out;
  }
  if (t === 'xcRunForget') {   // stop sharing: your shared run is deleted
    const p = await store.getPlayer(ctx.id); if (p && p.xcRun) { p.xcRun = null; await store.putPlayer(p); }
    out.reply = { t: 'xcRunForgot' };
    return out;
  }
  if (t === 'forts') { out.reply = await fortsView(store, weekId(now), now); return out; }
  if (t === 'capture') {   // { w: world index, name: that world's name }
    const w = msg.w, name = clean(msg.name, 40), week = weekId(now);
    if (!Number.isInteger(w) || w < 0 || w >= FORT_MAX || !name) return out;
    const p = await store.getPlayer(ctx.id);
    if (!p) { out.reply = { t: 'captureNo', error: 'Say hello first' }; return out; }
    if (!Number.isInteger(p.club) || p.club < 0 || p.club >= CLUBS.length) { out.reply = { t: 'captureNo', error: 'Join a club first' }; return out; }
    if (p.capT && now - p.capT < FORT_GAP) { out.reply = { t: 'captureNo', error: 'One fort a minute' }; return out; }
    const me = (await store.allLive()).find(l => l.id === ctx.id);
    if (!me || now - me.t > 20000 || me.world !== name) { out.reply = { t: 'captureNo', error: 'Fly to the fort first' }; return out; }
    const F = await store.getForts(week), old = F.forts[w];
    if (old && old.c === p.club) { out.reply = await fortsView(store, week, now); return out; }
    if (old) await store.addClubPts(week, old.c, Math.floor((now - old.t0) / HOUR));   // the hours it was held, banked
    await store.putFort(week, w, { c: p.club, t0: now, by: p.name || 'A pilot' });
    await store.addClubPts(week, p.club, FORT_PTS);
    p.capT = now; p.caps = (p.caps || 0) + 1; await store.putPlayer(p);
    out.reply = Object.assign(await fortsView(store, week, now), { took: w });
    return out;
  }
  if (t === 'bye') { await store.dropLive(ctx.id); return out; }
  return out;
}

// in-memory store (local server persists it to a JSON file)
function memoryStore(data = { players: {}, weeks: {} }) {
  const live = {}; data.names = data.names || {}; data.posts = data.posts || {};
  const posts = () => Object.values(data.posts), copy = post => post && JSON.parse(JSON.stringify(post));
  return {
    data,
    async getName(lc) { return data.names[lc] || null; },
    async claimName(lc, id) { if (data.names[lc] && data.names[lc] !== id) return false; data.names[lc] = id; return true; },
    async getPlayer(id) { return data.players[id] || null; },
    async putPlayer(p) { data.players[p.id] = p; },
    async allPlayers() { return Object.values(data.players); },
    async putLive(id, l) { live[id] = l; },
    async allLive() { return Object.values(live); },
    async dropLive(id) { delete live[id]; },
    async getWeek(w) { const rows = Object.values(data.weeks[w] || {}); rows.sort((a, b) => a.ms - b.ms); return rows.slice(0, 20); },
    async putWeekBest(w, id, ms, name, state) { const W = data.weeks[w] || (data.weeks[w] = {}); if (!W[id] || ms < W[id].ms) W[id] = { id, ms, name, state }; else W[id].name = name; },
    async putPost(post) { data.posts[post.id] = copy(post); },
    async getPost(id) { return copy(data.posts[id]) || null; },
    async dropPost(id) { delete data.posts[id]; },
    async postsNew(before, n) { return posts().filter(q => q.t < before).sort((a, b) => b.t - a.t).slice(0, n).map(copy); },
    async postsSince(t) { return posts().filter(q => q.t >= t).map(copy); },
    async postsBy(id) { return posts().filter(q => q.by === id).map(copy); },
    async setReaction(id, pid, k) { const q = data.posts[id]; if (!q) return null; if (k) q.rx[pid] = k; else delete q.rx[pid]; return copy(q); },
    async addReport(id, pid, why) { const q = data.posts[id]; if (!q) return null; q.rp[pid] = why; return copy(q); },
    async setHidden(id, hide) { const q = data.posts[id]; if (q) q.hide = hide; },
    // Bharat Vijay: a week's forts and the clubs' banked points
    async getForts(week) { const W = (data.forts || {})[week] || { forts: {}, pts: {} }; return JSON.parse(JSON.stringify(W)); },
    async putFort(week, w, f) { data.forts = data.forts || {}; const W = data.forts[week] || (data.forts[week] = { forts: {}, pts: {} }); W.forts[w] = f; },
    async addClubPts(week, c, n) { data.forts = data.forts || {}; const W = data.forts[week] || (data.forts[week] = { forts: {}, pts: {} }); W.pts[c] = (W.pts[c] || 0) + n; },
    // expired posts (DynamoDB's TTL does this on AWS)
    prune(now = Date.now()) { for (const q of posts()) if (q.t + SHOT_LIFE <= now) delete data.posts[q.id]; },
  };
}

module.exports = { FORT_PTS, fortLevel, CLUBS, SIG_N, ROOM_RE, runClean, handle, memoryStore, weekId, xcDayId, STATES, boards, coarse, passHash, passOk, shotAuthor, SHOT_DAY, SHOT_HIDE_AT, weekStart, PHOTO_TOP };
