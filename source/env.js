// ---- time of day and weather: a day passes in about 16 minutes; weather drifts between clear, cloudy,
// windy, fog, rain and storm. N skips ahead three hours, K changes the weather. Everything else reads `env`. ----
// direction to the sun (moved here from game.js so the day cycle owns it); the original afternoon light
const SUN = (() => { const d = new Float32Array([-0.78, 0.16, 0.28]); const l = Math.hypot(d[0], d[1], d[2]); d[0] /= l; d[1] /= l; d[2] /= l; return d; })();
const DAY_SECONDS = 960;
const WEATHERS = [
  //  name      cloud fog  rain gust  icon
  ['Clear',     0.05, 0.0, 0.0, 0.25, '☀'],
  ['Cloudy',    0.55, 0.1, 0.0, 0.5, '⛅'],
  ['Windy',     0.35, 0.0, 0.0, 1.6, '🌬'],
  ['Fog',       0.4, 1.0, 0.0, 0.2, '🌫'],
  ['Rain',      0.8, 0.35, 0.7, 0.9, '🌧'],
  ['Storm',     1.0, 0.45, 1.0, 2.4, '⛈'],
];
// comfort and access (settings.js sets these): camera shake on/off, how bright flashes are, a frame cap, the graphics mode
const comfort = { shake: 1, flash: 1, gfx: 'auto' };
const env = {
  hour: 16.2,            // clock, 0..24
  w: 0, wNext: 0, wBlend: 1, wTimer: 200,
  cloud: 0.05, fog: 0, rain: 0, gust: 0.25,
  night: 0, dusk: 0, sunUp: 0.3,
  flash: 0, flashT: 8,
  gustV: 0, gustTurn: 0,
  auto: true,
  rate: 1,              // how fast the day runs (1, or slower on a hike and fly: hike.js)
  grade: new Float32Array([1, 1, 1, 1]),
};
const SUN_AZ = Math.atan2(-0.78, 0.28);   // the original afternoon sun direction
function envReset(hour) { if (typeof wxStop === 'function') wxStop(); env.lock = false; env.rate = 1; env.hour = hour === undefined ? 16.2 : hour; env.w = env.wNext = 0; env.wBlend = 1; env.wTimer = 180 + Math.random() * 120; envApply(0); }
function envSkip(h) { env.hour = (env.hour + h) % 24; }
function envSetWeather(i) { env.wNext = i % WEATHERS.length; env.wBlend = 0; env.wTimer = 200 + Math.random() * 150; }
function envNextWeather() { envSetWeather(env.wNext + 1); if (typeof wx !== 'undefined') wx.hold = 80; }   // K: the briefing's plan takes over again two game hours later
function lerpW(i) { const a = WEATHERS[env.w][i], b = WEATHERS[env.wNext][i]; return a + (b - a) * env.wBlend; }

function envApply(dt) {
  // sun path: rises at 6, highest at 13, sets at 19:30
  const day = (env.hour - 6) / 13.5;                       // 0 sunrise .. 1 sunset
  // the game was tuned under a low afternoon sun: 16:12 gives the original 0.19 elevation, noon 0.38
  const el = 0.62 * Math.sin(Math.PI * Math.max(-0.25, Math.min(1.25, day))) - 0.24;
  env.sunUp = el;
  env.night = Math.min(1, Math.max(0, (0.02 - el) / 0.14));
  env.dusk = Math.max(0, 1 - Math.abs(el - 0.07) / 0.12) * (1 - env.night);
  const az = SUN_AZ + (day - 0.75) * Math.PI;   // sweeps from the south-east in the morning to the north-west at dusk
  // what you see of it stands higher by day (noon 0.76, 16:12 0.31), for clear light and short shadows; the low golden sun is as it was
  let sy = Math.max(0.08, el) + Math.max(0, el - 0.1) * 1.35, sx = Math.sin(az), sz = Math.cos(az);
  if (env.night > 0.5) { sy = 0.45; sx = -sx; sz = -sz; }   // moonlight from the other side
  const l = Math.hypot(sx, sz) || 1, k = Math.sqrt(1 - sy * sy);
  SUN[0] = sx / l * k; SUN[1] = sy; SUN[2] = sz / l * k;
  env.cloud = lerpW(1); env.fog = lerpW(2); env.rain = lerpW(3); env.gust = lerpW(4);
  if (typeof wxApply === 'function') wxApply();   // the day's thermals and valley breeze (weather.js)
  if (typeof storm !== 'undefined') {   // regional weather: a storm cell nearby overrides the sky here (storms.js)
    env.cloud = Math.max(env.cloud, storm.cloud); env.fog = Math.max(env.fog, storm.fog);
    env.rain = Math.max(env.rain, storm.rain); env.gust = Math.max(env.gust, storm.gust);
  }
  // colour grade: warm at dusk, deep blue at night, grey under heavy cloud
  const n = env.night, d = env.dusk, oc = Math.max(0, env.cloud - 0.4) * 0.45;
  let r = 1 + d * 0.12, gg = 1 - d * 0.1, b = 1 - d * 0.28;
  r = r * (1 - n) + 0.30 * n; gg = gg * (1 - n) + 0.39 * n; b = b * (1 - n) + 0.62 * n;   // moonlit blue, still readable
  r *= 1 - oc; gg *= 1 - oc * 0.95; b *= 1 - oc * 0.8;
  const fl = env.flash * comfort.flash;   // soft flashes: lightning lights the scene far less
  env.grade[0] = r + fl * 2; env.grade[1] = gg + fl * 2; env.grade[2] = b + fl * 2.2; env.grade[3] = 1;
}

function envStep(dt, endless) {
  if (!env.lock) env.hour = (env.hour + dt * 24 / DAY_SECONDS * (env.rate || 1)) % 24;   // a task (XC, tandem, lesson) holds the clock: the air stays as briefed
  if (env.wBlend < 1) { env.wBlend = Math.min(1, env.wBlend + dt / 25); if (env.wBlend >= 1) env.w = env.wNext; }
  if (endless && env.auto && typeof wx !== 'undefined' && wx.on) {   // the sky follows the day's plan (weather.js)
    if (wx.hold > 0) wx.hold -= dt;
    else if (!env.lock && env.wBlend >= 1) { const want = wxHour(wxToday(), env.hour).w; if (want !== env.wNext) envSetWeather(want); }
  } else if (endless && env.auto) {
    env.wTimer -= dt;
    if (env.wTimer <= 0) { // drift to a neighbouring weather, more often clear or cloudy
      const r = Math.random(), cur = env.wNext;
      if (season.i === 2) envSetWeather(r < 0.15 ? 1 : r < 0.75 ? 4 : r < 0.9 ? 5 : 3);
      else envSetWeather(r < 0.35 ? 0 : r < 0.6 ? 1 : r < 0.72 ? 2 : r < 0.82 ? 3 : r < 0.94 ? 4 : 5);
      if (env.wNext === cur) env.wTimer = 120;
    }
  }
  // gusts: slow wandering lift/sink and yaw kicks, stronger in wind and storms
  const t = performance.now ? performance.now() * 0.001 : 0;
  env.gustV = (Math.sin(t * 0.9) * 0.6 + Math.sin(t * 2.3 + 1.7) * 0.4) * env.gust * 1.6;
  env.gustTurn = (Math.sin(t * 0.7 + 3.1) * 0.5 + Math.sin(t * 1.9) * 0.5) * env.gust * 0.05;
  // lightning in storms
  env.flash = Math.max(0, env.flash - dt * 3);
  if (env.rain > 0.85 && env.cloud > 0.9) { env.flashT -= dt; if (env.flashT <= 0) { env.flash = 1; env.flashT = 5 + Math.random() * 12; env.thunder = 1.2 + Math.random(); } }
  if (env.thunder > 0) { env.thunder -= dt; if (env.thunder <= 0 && typeof sfx === 'function') sfx('thunder'); }
  if (endless) seasonStep(dt);
  envApply(dt);
}
// ---- seasons: every two in-game days the year turns (Vasant, Grishma, Varsha, Shishir); U skips ahead ----
const SEASONS = [['Vasant', '🌼', 'spring: flowers and mustard in bloom'], ['Grishma', '☀', 'summer: dry and hazy'], ['Varsha', '🌧', 'monsoon: green hills, rain and waterfalls'], ['Shishir', '❄', 'winter: snow low on the mountains']];
const season = { i: 0, shift: 0, green: 0, snow: 0, bloom: 0, dry: 0, last: -1 };
function seasonIdx() { const d = typeof kashi !== 'undefined' ? kashi.day : 0; return (((d >> 1) + season.shift) % 4 + 4) % 4; }
function seasonNext() { season.shift++; return SEASONS[seasonIdx()]; }
function seasonStep(dt) {
  const i = seasonIdx(), k = Math.min(1, dt / 4);
  if (i !== season.i) { season.i = i; if (typeof wx !== 'undefined' && wx.on) {} else if (i === 2) envSetWeather(4); else if (env.wNext >= 4) envSetWeather(1); }   // with a plan, the new season's days bring their own skies
  season.green += ((i === 2 ? 1 : i === 0 ? 0.3 : 0) - season.green) * k;
  season.snow += ((i === 3 ? 1300 : i === 1 ? -300 : 0) - season.snow) * k;
  season.bloom += ((i === 0 ? 1 : 0) - season.bloom) * k;
  season.dry += ((i === 1 ? 1 : i === 3 ? 0.35 : 0) - season.dry) * k;
}
function envLabel() {
  const h = Math.floor(env.hour), m = Math.floor((env.hour - h) * 60);
  const sl = typeof stormLabel === 'function' ? stormLabel() : '';
  if (sl) return sl + ' · ' + (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  const icon = env.night > 0.5 && env.cloud < 0.5 ? '🌙' : WEATHERS[env.wBlend > 0.5 ? env.wNext : env.w][5];
  return icon + ' ' + (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ' ' + WEATHERS[env.wBlend > 0.5 ? env.wNext : env.w][0] + ' · ' + SEASONS[season.i][1] + ' ' + SEASONS[season.i][0];
}

// ---- weather and night effects drawn as actors: rain around the camera, lamps at places, halts and the ghat ----
function envHash(i) { const s = Math.sin(i * 91.37 + 7.1) * 43758.5453; return s - Math.floor(s); }
function writeEnv(g, k, time) {
  if (env.rain > 0.02) {
    const n = Math.floor(env.rain * 240), box = 36, fall = 26, wx = WIND.x * 0.06 + env.gustTurn * 4, wz = WIND.z * 0.06;
    for (let i = 0; i < n; i++) {
      const hx = envHash(i), hz = envHash(i + 500), hy = envHash(i + 1000);
      const x = camX + (hx - 0.5) * box * 2, z = camZ + (hz - 0.5) * box * 2;
      const y = camY + 18 - ((time * fall + hy * 40) % 40);
      if (Math.abs(x - camX) + Math.abs(z - camZ) < 3) continue;   // none right in front of the lens
      putActor(k++, x, y, z, 4, x + wx, y - 1.1, z + wz, 0.015, 0.75, 0.8, 0.9, 0.35, 0.015, 0);
    }
  }
  if (season.snow > 600 && g.px > -25000 && camY > 2400) {   // winter: snow drifting down in the hills
    const n = 160, box = 40;
    for (let i = 0; i < n; i++) {
      const x = camX + (envHash(i + 3000) - 0.5) * box * 2 + Math.sin(time * 0.7 + i) * 1.5, z = camZ + (envHash(i + 3500) - 0.5) * box * 2;
      const y = camY + 20 - ((time * 2.2 + envHash(i + 4000) * 40) % 40);
      sprite(k++, x, y, z, 0.06, 0.95, 0.96, 1, 0.4);
    }
  }
  if (season.green > 0.5) k = writeFalls(g, k, time);
  if (env.night > 0.15) {
    const glow = env.night;
    for (let p = 0; p < PLACES.length; p++) {
      const P = PLACES[p], d = Math.hypot(P.x - g.px, P.z - g.pz); if (d > 2500) continue;
      for (let j = 0; j < 9; j++) {           // lit windows and lamps around the place
        const a = j * 0.7 + p, r = 14 + envHash(p * 13 + j) * 55, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
        sprite(k++, x, drawnHeight(x, z) + 2.5 + envHash(j + p) * 2, z, 0.22, 1, 0.62, 0.25, 1.1 * glow);
      }
    }
    if (g.px < 20000 && g.pz < 9000) for (let h = -1; h < HALTS.length; h++) {
      const x = h < 0 ? STATION.x : HALTS[h].x; if (Math.abs(x - g.px) > 1500) continue;
      sprite(k++, x - 6, railY(x) + 3.5, railZ(x) - 5, 0.4, 1, 0.8, 0.45, 4 * glow);
      sprite(k++, x + 6, railY(x) + 3.5, railZ(x) - 5, 0.4, 1, 0.8, 0.45, 4 * glow);
    }
    if (g.px > 20000 && Math.abs(g.pz - GHAT_Z) < 2500) {   // evening aarti: a row of lamps along both ghats
      const gx = raftRiverX(GHAT_Z - 60), wy = waterY(gx, GHAT_Z - 60);
      for (let s = -1; s <= 1; s += 2) for (let j = 0; j < 14; j++) {
        const z = GHAT_Z - 135 + j * 11, fl = 0.8 + 0.2 * Math.sin(time * 9 + j * 2.1);
        sprite(k++, gx + s * (RAFT_HALF + 5), wy + 0.9, z, 0.32 * fl, 1, 0.6, 0.2, 5 * glow);
      }
    }
  }
  return k;
}

// monsoon waterfalls: on the steepest drops near the pilot, found once per area and kept
const FALL_N = 6, falls = { x: new Float32Array(FALL_N), z: new Float32Array(FALL_N), top: new Float32Array(FALL_N), bot: new Float32Array(FALL_N), n: 0, cx: 1e9, cz: 1e9 };
function findFalls(cx, cz) {
  falls.n = 0; falls.cx = cx; falls.cz = cz;
  for (let a = 0; a < 140 && falls.n < FALL_N; a++) {
    const x = cx + (envHash(a + cx * 0.001) - 0.5) * 3000, z = cz + (envHash(a + 77 + cz * 0.001) - 0.5) * 3000;
    const h0 = drawnHeight(x, z);
    let best = 0, bx = 0, bz = 0;
    for (let d = 0; d < 8; d++) { const ax = x + Math.cos(d * 0.785) * 22, az = z + Math.sin(d * 0.785) * 22, dh = h0 - drawnHeight(ax, az); if (dh > best) { best = dh; bx = ax; bz = az; } }
    if (best > 14 && !(typeof inGanga === 'function' && inGanga(x, z))) { const i = falls.n++; falls.x[i] = x; falls.z[i] = z; falls.top[i] = h0; falls.bot[i] = drawnHeight(bx, bz); }
  }
}
function writeFalls(g, k, time) {
  if (Math.abs(g.px - falls.cx) > 1200 || Math.abs(g.pz - falls.cz) > 1200) findFalls(g.px, g.pz);
  for (let i = 0; i < falls.n; i++) {
    const x = falls.x[i], z = falls.z[i], t = falls.top[i] + 0.5, b = falls.bot[i];
    if (Math.abs(x - camX) + Math.abs(z - camZ) > 1800) continue;
    beam(k++, x, t, z, x, b, z, 3.2, 0.6, 0.86, 0.92, 0.98);
    for (let s = 0; s < 4; s++) { const f = ((time * 0.8 + s * 0.25) % 1); puff(x + Math.sin(s * 2.1) * 1.5, b + 1 + f * 3, z + Math.cos(s * 1.7) * 1.5, 1.8 + f * 2.4, 0.92, 0.95, 1, 0.6 * (1 - f), s + i); }
  }
  return k;
}
