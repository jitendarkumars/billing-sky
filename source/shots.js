// ---- shot recipes: a shared photo is not its pixels but how to take it again ----
// A recipe is the camera, the light, the weather, the season, the filter and the frame, the wing, and where the pilot
// hung in the air. Everyone else's game draws the shot itself (the viewer in photomode.js), so no picture ever leaves a
// device, nothing but numbers and words from fixed lists is uploaded, and a shot from your home ground (the real land
// round your home) cannot be shared at all. DOM-free: the tests run it in node. The server keeps the posts and the
// reactions (server/core.js: shot, shots, react, report, unshot, shotsForget).
const SHOT_V = 1;
const SHOT_REACTS = [['pray', '🙏'], ['fire', '🔥'], ['love', '😍'], ['wing', '🪂']];
const SHOT_REPORTS = [['name', 'An offensive pilot name'], ['spam', 'Spam: the same shot again and again'], ['other', 'Something else is wrong']];
const SHOT_NO = {
  space: 'Shots from space stay on your phone for now',
  home: 'Shots from your home ground stay private: it is the real land round your home',
  world: 'This place cannot be shared',
};
const shotRound = (v, k) => Math.round(v * k) / k;
const shotNum = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const shotInt = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const shotTag = k => typeof k === 'string' && k !== 'trend' && k !== 'space' && k !== 'moon' && Object.prototype.hasOwnProperty.call(FEED_TAGS, k);

// the recipe for what is on screen now. gp: the pilot; cam: { x, y, z, fx, fy, fz, fov } (the camera and its unit
// forward vector); o: { filter, frame, wing, tags }. Returns { r } or { err } (a line to show the player).
function shotRecipe(gp, cam, o) {
  if ((gp.state === 'vehicle' && gp.veh === VEH.ROCKET && (gp.rk >= 2 || gp.moon)) || cam.y > 30000) return { err: SHOT_NO.space };
  const w = worldOf(cam.x, cam.z);
  if (w === HOME_W || worldOf(gp.px, gp.pz) === HOME_W) return { err: SHOT_NO.home };
  if (!WORLDS[w]) return { err: SHOT_NO.world };
  const fly = gp.state === 'flying', head = Math.atan2(Math.sin(gp.heading), Math.cos(gp.heading));
  const fn = Math.hypot(cam.fx, cam.fy, cam.fz) || 1;   // the forward vector need not be unit length
  const r = {
    v: SHOT_V, w,
    c: [shotRound(cam.x, 10), shotRound(cam.y, 10), shotRound(cam.z, 10),
      shotRound(Math.atan2(cam.fx, cam.fz), 1000), shotRound(Math.asin(Math.max(-1, Math.min(1, cam.fy / fn))), 1000)],
    f: Math.max(18, Math.min(95, Math.round(cam.fov))), fl: o.filter | 0, fr: o.frame | 0,
    h: shotRound(((env.hour % 24) + 24) % 24, 100) % 24, wx: env.wBlend >= 0.5 ? env.wNext : env.w, s: season.i,
    // the pilot, only when flying: a shot on foot or from a vehicle is drawn without them
    p: fly ? [shotRound(gp.px, 10), shotRound(gp.py, 10), shotRound(gp.pz, 10), shotRound(head, 1000),
      shotRound(Math.max(-1.5, Math.min(1.5, gp.roll)), 1000), shotRound(Math.max(-1, Math.min(1, gp.pitch)), 1000), shotRound(Math.max(0, Math.min(1, gp.brakePos || 0)), 100)] : null,
    wg: o.wing | 0, tg: [...new Set((o.tags || []).filter(shotTag))].slice(0, 6),
  };
  return { r };
}

// a recipe from someone else: drawn only if every number is where it could really be
function shotValid(r) {
  if (!r || typeof r !== 'object' || r.v !== SHOT_V) return false;
  if (!shotInt(r.w, 0, WORLDS.length - 1) || r.w === HOME_W) return false;
  if (!Array.isArray(r.c) || r.c.length !== 5) return false;
  const [x, y, z, yaw, pitch] = r.c;
  if (!shotNum(x, -1e6, 1e6) || !shotNum(y, -1e4, 30000) || !shotNum(z, -1e6, 1e6) || !shotNum(yaw, -3.15, 3.15) || !shotNum(pitch, -1.58, 1.58)) return false;
  if (worldOf(x, z) !== r.w || y < drawnHeight(x, z) - 3) return false;   // in that world, and not inside a hill
  if (!shotInt(r.f, 18, 95) || !shotInt(r.fl, 0, 15) || !shotInt(r.fr, 0, 15) || !shotNum(r.h, 0, 24)) return false;
  if (!shotInt(r.wx, 0, WEATHERS.length - 1) || !shotInt(r.s, 0, 3) || !shotInt(r.wg, 0, WINGS.length - 1)) return false;
  if (!Array.isArray(r.tg) || r.tg.length > 6 || !r.tg.every(shotTag)) return false;
  if (r.p !== null) {
    if (!Array.isArray(r.p) || r.p.length !== 7 || !r.p.every(v => shotNum(v, -1e6, 1e6))) return false;
    if (Math.hypot(r.p[0] - x, r.p[1] - y, r.p[2] - z) > 250) return false;   // the pilot is in the picture, near the camera
    if (Math.abs(r.p[3]) > 3.15 || Math.abs(r.p[4]) > 1.5 || Math.abs(r.p[5]) > 1 || r.p[6] < 0 || r.p[6] > 1) return false;
  }
  return true;
}

// where it was taken, worked out here from the numbers (the poster never sends a place name)
function shotWhere(r) {
  const x = r.p ? r.p[0] : r.c[0], z = r.p ? r.p[2] : r.c[2];
  let best = '', bd = 2500;
  for (const p of PLACES) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p.name; } }
  const reg = REGIONS[regionAt(z, x)].name;
  return best ? (best === reg ? best : best + ', ' + reg) : reg;
}
// ---- the weekly photo challenge: one theme a week for every pilot, a test of the recipe itself, so the server decides
// what is entered (server/shots.js keeps the same tests; tools/test.js checks they agree). Share a shot that fits and it
// is entered; the most reactions by the end of the week (Monday to Sunday, UTC) win coins, one place per pilot. ----
const PHOTO_THEMES = [
  ['gold', '🌅 Golden hour', 'In the low sun: about 05:50 to 07:20, or 17:55 to 19:40', r => (r.h > 5.8 && r.h < 7.4) || (r.h > 17.9 && r.h < 19.7)],
  ['wing', '🪂 Wing portrait', 'Your own wing in the frame, in flight', r => r.p !== null],
  ['rain', '🌧 Under the rain', 'Rain or a thunderstorm overhead', r => r.wx === 4 || r.wx === 5],
  ['high', '🏔 Thin air', 'The camera higher than 4,000 m', r => r.c[1] > 4000],
  ['kashi', '🪔 The ghats of Kashi', 'Anywhere in Kashi', r => r.w === 2],
  ['night', '🌙 After dark', 'After 20:00 or before 05:30', r => r.h >= 20 || r.h < 5.5],
  ['heritage', '🏛 Heritage sites', 'At one of the heritage sites', r => r.w >= 3],
  ['spring', '🌼 Vasant', 'In spring, when the mustard is out', r => r.s === 0],
  ['fog', '🌫 Into the mist', 'A foggy sky', r => r.wx === 3],
  ['ganga', '🌊 The Ganga and Garhwal', 'Anywhere on the eastern route, Rishikesh to Everest', r => r.w === 1],
  ['art', '🎨 Composed', 'A filter or a frame from photo mode (Shift+P)', r => r.fl > 0 || r.fr > 0],
  ['winter', '❄ Shishir', 'In winter, with snow low on the mountains', r => r.s === 3],
  ['milky', '🌌 The Milky Way', 'On foot on a clear night (21:00 to 04:30) under the darkest skies: Spiti, Pangong Tso or Tso Moriri', r => r.p === null && (r.h >= 21 || r.h < 4.5) && r.wx === 0 && DARK_W.includes(r.w)],
];
// the worlds with the darkest skies: high (real ground above 3.5 km), dry and far from town lights. The sky shader draws
// the Milky Way brightest over the same sites (wgsl.js); server/shots.js keeps the same list
const DARK_W = WORLDS.map((W, i) => W.site && W.site.p[0][2] - W.site.p[0][3] > 3500 ? i : -1).filter(i => i >= 0);
const PHOTO_PRIZE = [300, 200, 100];   // coins for first, second and third
const photoWeek = (t = Date.now()) => Math.floor((t / 86400000 + 3) / 7);   // the server's weekId: weeks start on Monday
const photoTheme = wk => PHOTO_THEMES[((wk * 5) % PHOTO_THEMES.length + PHOTO_THEMES.length) % PHOTO_THEMES.length];
const photoThemeById = id => PHOTO_THEMES.find(T => T[0] === id) || null;
const photoFits = (r, wk) => !!r && photoTheme(wk)[3](r);
function photoLeft(now) { const end = (photoWeek(now) + 1) * 7 - 3, d = end - now / 86400000; return d > 1 ? Math.floor(d) + ' days left' : Math.max(1, Math.ceil(d * 24)) + ' h left'; }
// a place in last week's challenge (the server says so once): its coins go into the logbook, once per week
function photoPrize(L, P) {
  if (!P || !(P.place >= 1 && P.place <= PHOTO_PRIZE.length)) return 0;
  const W = L.photoWins || (L.photoWins = {});
  if (W[P.week]) return 0;
  W[P.week] = P.place;
  return PHOTO_PRIZE[P.place - 1];
}
function shotClock(r) { const h = Math.floor(r.h), m = Math.floor((r.h - h) * 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); }

// the viewer: shotApply puts the shot's light, weather, season, wing and pilot into the (frozen) game, shotRestore
// puts back exactly what was there. Nothing runs the physics in between (flow.mode is 'shot').
const shot = { on: false, r: null, saved: null, cam: { x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 1, fov: 60 } };
const SHOT_ENV = ['hour', 'w', 'wNext', 'wBlend', 'flash'];
const SHOT_SEASON = ['i', 'green', 'snow', 'bloom', 'dry'];
const SHOT_STORM = ['cloud', 'fog', 'rain', 'gust'];
const shotPick = (o, keys) => { const s = {}; for (const k of keys) s[k] = o[k]; return s; };
function shotApply(r, gp) {
  if (!shot.saved) shot.saved = { g: Object.assign({}, gp), env: shotPick(env, SHOT_ENV), season: shotPick(season, SHOT_SEASON),
    storm: typeof storm !== 'undefined' ? shotPick(storm, SHOT_STORM) : null, wing: typeof game !== 'undefined' ? game.wingIdx : 0 };
  shot.on = true; shot.r = r;
  env.hour = r.h; env.w = env.wNext = r.wx; env.wBlend = 1; env.flash = 0;
  if (typeof storm !== 'undefined') for (const k of SHOT_STORM) storm[k] = 0;   // no storm cell of ours in someone else's sky
  const i = r.s;   // the season as it stands once it has fully turned (seasonStep's targets)
  season.i = i; season.green = i === 2 ? 1 : i === 0 ? 0.3 : 0; season.snow = i === 3 ? 1300 : i === 1 ? -300 : 0;
  season.bloom = i === 0 ? 1 : 0; season.dry = i === 1 ? 1 : i === 3 ? 0.35 : 0;
  envApply(0);
  if (typeof game !== 'undefined') game.wingIdx = r.wg;
  const P = r.p || [r.c[0], r.c[1], r.c[2], r.c[3], 0, 0, 0];   // no pilot in the shot: nothing is drawn there (shot.r.p is null)
  gp.px = P[0]; gp.py = P[1]; gp.pz = P[2]; gp.heading = P[3]; gp.roll = P[4]; gp.pitch = P[5]; gp.brakePos = P[6];
  gp.state = 'flying'; gp.veh = 0; gp.wt = null; gp.ears = 0; gp.inflation = 1; gp.airspeed = 11; gp.cruiseV = 0; gp.rollRate = 0; gp.pitchRate = 0;
  const ch = Math.cos(r.c[4]), C = shot.cam;
  C.x = r.c[0]; C.y = r.c[1]; C.z = r.c[2]; C.fx = Math.sin(r.c[3]) * ch; C.fy = Math.sin(r.c[4]); C.fz = Math.cos(r.c[3]) * ch; C.fov = r.f;
}
function shotRestore(gp) {
  const S = shot.saved; shot.on = false; shot.r = null;
  if (!S) return;
  for (const k of Object.keys(gp)) if (!(k in S.g)) delete gp[k];
  Object.assign(gp, S.g); Object.assign(env, S.env); Object.assign(season, S.season);
  if (S.storm) Object.assign(storm, S.storm);
  if (typeof game !== 'undefined') game.wingIdx = S.wing;
  envApply(0);
  shot.saved = null;
}
