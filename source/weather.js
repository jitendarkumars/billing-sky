// ---- the weather briefing: every game day has a plan, hour by hour, and the sky follows it ----
// Pilots read a forecast before they fly: what kind of day it is (a classic thermal day with cumulus, a blue day, a
// strong day that overdevelops into storms, a stable day with weak lift, a windy day, a foggy morning, a monsoon day),
// when the thermals start and stop, how high they go, how strong the breeze is, and when storms are likely.
// Here a seeded plan for each game day drives the sky (env.js), the thermals (noise.js: thermalK, thermalTopD), the
// valley breeze (WIND) and the chance of a storm cell (storms.js), and the phone's Weather app reads it out like the
// morning briefing at Billing. Thermals follow the sun: none at night, weak in the morning, strongest from late morning
// to late afternoon, gone by sunset. XC tasks fly a fixed task window (11:30, the task day's sky, no new storms), so
// every pilot gets the same air on the same day. DOM-free (runs in node for the tests).
const WX_TYPES = {
  classic: { name: 'Classic thermal day', icon: '⛅', k: 1.0, top: 200, wind: 1.2, storm: 0.15,
    say: 'A classic thermal day: blue in the morning, then cumulus clouds marking the climbs.' },
  blue: { name: 'Blue thermal day', icon: '☀', k: 0.9, top: -100, wind: 1.0, storm: 0.05,
    say: 'A blue day: dry air and no cumulus to mark the thermals, so you find them by the birds, the other pilots and your vario.' },
  strong: { name: 'Strong day, storms later', icon: '⛈', k: 1.15, top: 400, wind: 1.5, storm: 0.3,
    say: 'A strong day: big climbs and high cloud base, but the cumulus will grow into storms in the afternoon. Fly early, land early.' },
  stable: { name: 'Stable day', icon: '🌥', k: 0.55, top: -500, wind: 0.7, storm: 0.04,
    say: 'A stable day under a high haze: weak, low thermals. Smooth air for lessons and tandems, not for going far.' },
  windy: { name: 'Windy day', icon: '🌬', k: 0.8, top: 0, wind: 3.6, storm: 0.1,
    say: 'A windy day: a strong breeze up the valley and broken, rough thermals. The breeze blows onto the Billing face, so there is ridge lift in front of it all day: stay in front of the crest, out of the lee. Experienced pilots only in the afternoon.' },
  fog: { name: 'Foggy morning', icon: '🌫', k: 0.9, top: 0, wind: 0.8, storm: 0.08,
    say: 'Fog in the valley this morning. It burns off by late morning, and then it is a good thermal day.' },
  wet: { name: 'Monsoon day', icon: '🌧', k: 0.5, top: -300, wind: 1.5, storm: 0.55,
    say: 'A monsoon day: low cloud, showers and the odd storm. Fly in the gaps, if at all, and stay close to the landing field.' },
};
// how likely each kind of day is in each season (Vasant, Grishma, Varsha, Shishir)
const WX_SEASON = [
  { classic: 0.35, blue: 0.2, strong: 0.2, stable: 0.1, windy: 0.1, fog: 0.05 },
  { blue: 0.3, strong: 0.3, classic: 0.2, windy: 0.15, stable: 0.05 },
  { wet: 0.55, strong: 0.2, stable: 0.15, fog: 0.1 },
  { stable: 0.35, fog: 0.25, blue: 0.25, classic: 0.15 },
];
// thermal strength under each sky of WEATHERS: clear, cloudy (cumulus, a little shade), windy (broken up), fog, rain, storm
const WX_K = [1, 0.85, 0.75, 0.15, 0, 0];
const WX_FLY = ['No-fly', 'Glide only', 'OK', 'Good'];
const wx = { on: false, salt: 0, cache: {}, hold: 0, task: null };

// how much the sun drives thermals at this hour (0..1): from about 9:00, full from 11:30 to 16:30, gone by 19:00
function wxSun(h) { return Math.max(0, Math.min(smoothstep(8.8, 11.5, h), 1 - smoothstep(16.5, 19, h))); }
function wxSeasonOf(day) { const sh = typeof season !== 'undefined' ? season.shift : 0; return ((((day >> 1) + sh) % 4) + 4) % 4; }
// the plan for a game day: the kind of day, how strong (dk) and how high (top, metres added to the thermal tops) it is,
// and for each hour the sky (an index of WEATHERS), the thermal strength k, the valley breeze (m/s) and the storm risk
function wxPlan(day, si) {
  const key = day + ':' + si + ':' + wx.salt;
  if (wx.cache[key]) return wx.cache[key];
  const R = makeRng((day * 7919 + si * 131 + (wx.salt % 100003)) % 2147483 + 11);
  const W = WX_SEASON[si]; let type = '', u = R(), acc = 0;
  for (const t in W) { acc += W[t]; if (u < acc) { type = t; break; } }
  if (!type) type = Object.keys(W)[0];
  const at = (a, b) => a + R() * (b - a), sky = new Array(24).fill(0);
  const set = (h0, h1, w) => { for (let h = Math.max(0, Math.round(h0)); h < Math.min(24, Math.round(h1)); h++) sky[h] = w; };
  if (type === 'classic') set(at(10.5, 12), at(16, 17.5), 1);
  else if (type === 'strong') { const s0 = Math.round(at(14.5, 16)); set(10, s0, 1); set(s0, s0 + 2, 5); set(s0 + 2, s0 + 3, 4); set(s0 + 3, 21, 1); }
  else if (type === 'stable') { set(0, 24, 1); if (R() < 0.5) set(6, at(7.5, 9.5), 3); }
  else if (type === 'windy') set(at(9.5, 11), at(17, 19), 2);
  else if (type === 'fog') { set(0, at(9.5, 11.5), 3); set(at(12, 13), 17, 1); }
  else if (type === 'wet') { set(0, 24, 1); if (R() < 0.4) set(7, 9, 4); const r0 = Math.round(at(12, 14)); set(r0, r0 + Math.round(at(2, 4)), 4); if (R() < 0.45) set(r0 + 1, r0 + 2, 5); }
  const T = WX_TYPES[type], dk = Math.round(T.k * (0.92 + R() * 0.16) * 100) / 100, top = T.top + Math.round((R() - 0.5) * 200), w0 = T.wind * (0.85 + R() * 0.3);
  const hours = [];
  for (let h = 0; h < 24; h++) {
    const s = sky[h], sun = wxSun(h + 0.5);
    const build = type === 'strong' || type === 'classic' ? 0.4 + 1.2 * smoothstep(12, 15.5, h) : 1;   // cumulus grow through the afternoon
    const risk = Math.min(1, T.storm * build + (s === 5 ? 0.8 : s === 4 ? 0.3 : 0));
    const wind = w0 * (0.55 + 0.45 * sun + (s === 2 ? 0.4 : 0) + (s === 5 ? 0.6 : 0));   // the valley breeze builds with the sun
    hours.push({ h, w: s, k: Math.round(sun * WX_K[s] * dk * 100) / 100, wind: Math.round(wind * 10) / 10, storm: Math.round(risk * 100) / 100 });
  }
  return (wx.cache[key] = { day, si, type, dk, top, hours });
}
function wxDay() { return typeof kashi !== 'undefined' ? kashi.day : 0; }
function wxToday() {
  const d = wxDay(), R = wxReal.use && wxReal.plan;
  if (R) { if (R.day === null) R.day = d; if (R.day === d) return R; }   // the real sky is today's only: the next game day is the game's
  return wxPlan(d, wxSeasonOf(d));
}

// ---- the real sky over Bir (optional, Settings › Bir sky): today's hourly forecast from Open-Meteo, fetched by the
// pilots server for the fixed Bir point only (server/weather.js), turned into the same kind of plan as a game day. Off,
// offline or with no server, the game's own forecast flies. XC tasks keep their task-day air, the same for everyone.
// Weather data by Open-Meteo.com (CC BY 4.0) ----
const WXR_KEY = 'billing-sky.wxbir.v1';
const wxReal = { use: false, plan: null, day: '', at: 0, state: 'off', send: null, due: false };   // send: how to ask the server, set by mp.js; state: off, asking, live, saved, none
// one hour of Open-Meteo ([WMO code, cloud %, wind m/s, rain mm, CAPE J/kg]) as a sky of WEATHERS
function wxRealSky(r) {
  const c = r[0];
  if (c >= 95) return 5;                                                   // thunderstorm
  if ((c >= 51 && c <= 67) || (c >= 71 && c <= 86) || r[3] >= 0.5) return 4;   // drizzle, rain, snow, showers
  if (c === 45 || c === 48) return 3;                                      // fog
  if (r[2] > 7) return 2;                                                  // windy
  return c >= 2 || r[1] >= 40 ? 1 : 0;                                      // cloudy or clear
}
function wxRealPlan(W, si) {
  if (!W || !Array.isArray(W.h) || W.h.length < 24) return null;
  const H = W.h, sky = H.map(wxRealSky), day = [];
  for (let h = 8; h <= 18; h++) day.push(h);
  const cape = Math.max(...day.map(h => H[h][4])), wind = day.reduce((s, h) => s + H[h][2], 0) / day.length;
  const n = w => day.filter(h => sky[h] === w).length, cloud = [11, 12, 13, 14].reduce((s, h) => s + H[h][1], 0) / 4;
  let type = 'classic';
  if (n(5)) type = day.filter(h => sky[h] <= 1).length >= 3 ? 'strong' : 'wet';
  else if (n(4) >= 3) type = 'wet';
  else if ([6, 7, 8, 9, 10].some(h => sky[h] === 3)) type = 'fog';
  else if (wind > 4.5) type = 'windy';
  else if (cape < 150 && cloud > 60) type = 'stable';
  else if (cloud < 25) type = 'blue';
  const dk = Math.round((0.75 + 0.45 * Math.min(1, cape / 1500)) * 100) / 100, top = Math.round(Math.max(-500, Math.min(500, (cape - 600) / 3)));
  const hours = H.map((r, h) => {
    const s = sky[h], risk = Math.min(1, (s === 5 ? 0.8 : s === 4 ? 0.3 : 0) + Math.min(0.5, r[4] / 2500));
    return { h, w: s, k: Math.round(wxSun(h + 0.5) * WX_K[s] * dk * 100) / 100, wind: Math.round(Math.min(6, Math.max(0.3, r[2])) * 10) / 10, storm: Math.round(risk * 100) / 100 };
  });
  return { day: null, si: si === undefined ? wxSeasonOf(wxDay()) : si, type, dk, top, hours, real: W.day };   // day: the game day it is first flown on
}
const wxIst = (t = Date.now()) => new Date(t + 5.5 * 3600000).toISOString().slice(0, 10);   // today's date in India
// the setting changed, or the game opened: use the saved forecast if it is today's, and ask for a fresh one
function wxRealSet(on) {
  wxReal.use = !!on;
  if (!on) { wxReal.plan = null; wxReal.state = 'off'; return; }
  let saved = null; try { saved = JSON.parse(localStorage.getItem(WXR_KEY)); } catch (e) { /* private mode */ }
  if (saved && saved.day === wxIst()) wxRealGot(saved, true);
  if (!saved || saved.day !== wxIst() || Date.now() - (saved.at || 0) > 3 * 3600000) {
    if (wxReal.state !== 'saved') wxReal.state = 'asking';
    if (wxReal.send) wxReal.send(); else wxReal.due = true;   // settings ask for this while the page is still loading: mp.js sends it once it can
  }
}
function wxRealGot(W, fromSave) {
  if (!W || W.day !== wxIst()) { if (!wxReal.plan) wxReal.state = 'none'; return false; }   // not today's (a stale save, or a clock far off)
  const P = wxRealPlan(W); if (!P) { if (!wxReal.plan) wxReal.state = 'none'; return false; }
  wxReal.plan = P; wxReal.day = W.day; wxReal.at = W.at || Date.now(); wxReal.state = fromSave ? 'saved' : 'live';
  if (!fromSave) try { localStorage.setItem(WXR_KEY, JSON.stringify(W)); } catch (e) { /* ignore */ }
  return true;
}
function wxRealFail() { if (!wxReal.plan) wxReal.state = 'none'; }
function wxTomorrow() { const d = wxDay() + 1; return wxPlan(d, wxSeasonOf(d)); }
function wxHour(P, h) { return P.hours[((Math.floor(h) % 24) + 24) % 24]; }
// between this hour's plan and the next one's
function wxLerp(P, h, f) { const a = wxHour(P, h), b = wxHour(P, h + 1), u = h - Math.floor(h); return a[f] + (b[f] - a[f]) * u; }
// a new run: a fresh run of days (the salt), the sky as planned for the hour
function wxStart(salt) { if (wxReal.plan) wxReal.plan.day = null; wx.on = true; wx.salt = salt >>> 0; wx.cache = {}; wx.hold = 0; wx.task = null; const e = wxHour(wxToday(), env.hour); env.w = env.wNext = e.w; env.wBlend = 1; }
function wxStop() { wx.on = false; wx.task = null; thermalK = 1; thermalTopD = 0; sea.k = 0; magic.k = 0; }
// thermal strength now: the sun at this hour, the sky actually overhead (K can change it), and the kind of day
function wxThermalNow() {
  if (wx.task) return wx.task.k;
  const sky = WX_K[env.w] + (WX_K[env.wNext] - WX_K[env.w]) * env.wBlend;
  return Math.round(wxSun(env.hour) * sky * wxToday().dk * 1000) / 1000;
}
function wxWindNow() { return wx.task ? wx.task.wind : wxLerp(wxToday(), env.hour, 'wind'); }
function wxStormNow() { return wx.task ? 0 : wxLerp(wxToday(), env.hour, 'storm'); }
// storms.js multiplies its chance of a new cell by this: the plan's risk (about 1 on an average afternoon), none on a task
function wxStormMul() { return !wx.on ? 1 : wx.task ? 0 : Math.min(2.5, 2.2 * wxStormNow()); }
// envApply calls this: the plan's thermals, thermal tops and valley breeze
function wxApply() {
  if (!wx.on) return;
  thermalK = wxThermalNow(); thermalTopD = wx.task ? wx.task.top : wxToday().top;
  if (windHold.on) { WIND.x = windHold.x; WIND.z = windHold.z; }   // a lesson's own breeze
  else { WIND.x = 0; WIND.z = -wxWindNow(); }   // the breeze blows up the valley, from Bir toward Billing
  const P = wxToday(), fogNow = (env.w === 3 ? 1 - env.wBlend : 0) + (env.wNext === 3 ? env.wBlend : 0);
  const S = wx.task ? null : wxSeaAt(P, env.hour);
  sea.k = S ? S.k * fogNow : 0; sea.top = S ? S.top : 0; sea.burn = S ? S.burn : 0;
  magic.k = wx.task ? 0 : wxMagicAt(P, env.hour) * (env.wNext <= 1 ? 1 : 0);
  env.gust *= 1 - 0.6 * magic.k;   // the evening air goes smooth
}

// ---- the sea of clouds: on a foggy morning the valley fog is a layer of cloud trapped under an inversion, flat on top
// and below Billing's launch (2400 m). You can launch above it at dawn; it sinks and opens up as the sun burns it off by
// mid-morning. Inside it there is no view of the ground. Only the Kangra valley has one ----
const sea = { k: 0, top: 0, burn: 0 };
const SEA_TOP = 2060;
function seaHere(x, z) { return worldOf(x, z) === 0 && z < 12500 && Math.abs(x - 200) < 12000; }
// the morning's fog hours in the plan: [first, last + 1], or null
function wxSeaHours(P) { let a = -1, b = -1; for (let h = 0; h < 12; h++) if (P.hours[h].w === 3) { if (a < 0) a = h; b = h + 1; } return a < 0 ? null : [a, b]; }
function wxSeaAt(P, hour) {
  const H = wxSeaHours(P); if (!H || hour > H[1] + 0.5) return { k: 0, top: 0, burn: 0 };
  const burn = smoothstep(H[1] - 2, H[1] + 0.3, hour);
  const k = (H[0] > 0 ? smoothstep(H[0] - 0.5, H[0] + 0.5, hour) : 1) * (1 - smoothstep(H[1] - 0.6, H[1] + 0.3, hour));
  return { k, top: SEA_TOP + ((P.day * 37) % 9 - 4) * 20 - 260 * burn, burn };
}
// how much fog the camera or the pilot is in: above the sea the air is clear, inside it is white
function seaFogAt(x, y, z, fog) {
  if (sea.k <= 0 || !seaHere(x, z)) return fog;
  const inside = smoothstep(sea.top + 25, sea.top - 35, y);
  return fog * (1 - sea.k) + sea.k * (0.06 + 0.94 * inside);
}
function seaInside(x, y, z) { return sea.k > 0.5 && seaHere(x, z) && y < sea.top - 10; }

// ---- magic air: the evening glass-off ("restitution"). In the last hour or two of sun on a fair day the whole valley
// gives gentle, smooth lift, about the wing's own sink rate: enough to float on and on, best over the slopes still
// facing the low sun. Not on windy or wet days, not with a storm about ----
const magic = { k: 0 };
function wxMagicAt(P, hour) {
  if (P.type === 'windy' || P.type === 'wet') return 0;
  const e = wxHour(P, hour); if (e.w > 1 || e.storm >= 0.35) return 0;
  return smoothstep(16.8, 17.5, hour) * (1 - smoothstep(18.9, 19.4, hour));
}
function magicLift(x, y, z) {
  if (magic.k <= 0 || worldOf(x, z) !== 0) return 0;
  const h0 = terrainHeight(x, z), agl = y - h0; if (agl > 900 || agl < 0) return 0;
  const e = 60, gx = (terrainHeight(x + e, z) - terrainHeight(x - e, z)) / (2 * e), gz = (terrainHeight(x, z + e) - terrainHeight(x, z - e)) / (2 * e);
  const face = Math.max(0, -(gx * SUN[0] + gz * SUN[2]));   // ground tilted toward the sun: still warm
  return magic.k * (0.6 + 1.8 * Math.min(0.5, face)) * (1 - smoothstep(350, 900, agl));
}
// an XC task day: the same window for everyone flying that day's task (seeded by the task's real date)
function wxTaskDay(day) {
  const R = makeRng((day % 100000) * 4241 + 9);
  return { w: R() < 0.6 ? 1 : 0, k: Math.round((0.95 + R() * 0.15) * 100) / 100, top: Math.round((R() - 0.3) * 400), wind: Math.round((0.9 + R() * 0.8) * 10) / 10, hour: 11.5 };
}
function wxTaskBegin(day) {
  const T = wx.task = wxTaskDay(day);
  env.hour = T.hour; env.w = env.wNext = T.w; env.wBlend = 1;
  if (typeof stormReset === 'function') stormReset();
  envApply(0);
  return T;
}
// can you fly this hour? [0 no-fly .. 3 good, why]
function wxFly(e) {
  const h = e.h + 0.5;
  if (h < 6.5 || h > 19.5) return [0, 'dark'];
  if (e.w === 5) return [0, 'storm'];
  if (e.w === 4) return [0, 'rain'];
  if (e.w === 3) return h < 12 ? [1, 'cloud sea below launch'] : [0, 'fog'];
  if (e.storm >= 0.6) return [0, 'storms likely'];
  if (e.wind > 4.2) return [1, 'strong wind'];
  if (e.k >= 0.7) return [3, 'good thermals'];
  if (e.k >= 0.35) return [2, 'weak thermals'];
  return [1, 'no thermals'];
}
const wxClock = h => String(((h % 24) + 24) % 24).padStart(2, '0') + ':00';
const wxKmh = ms => Math.round(ms * 3.6);
// the briefing: Tara's words for the day, from the plan
function wxBrief(P) {
  const T = WX_TYPES[P.type], H = P.hours, lines = [T.say];
  const day = H.filter(e => e.h >= 7 && e.h <= 19);
  const use = day.filter(e => e.k >= 0.4), good = day.filter(e => e.k >= 0.75);
  if (use.length) {
    lines.push('Usable thermals from about ' + wxClock(use[0].h) + ' to ' + wxClock(use[use.length - 1].h + 1) +
      (good.length ? ', best ' + wxClock(good[0].h) + '–' + wxClock(good[good.length - 1].h + 1) : ', all of them weak') +
      ', topping out near ' + (Math.round((3015 + P.top) / 50) * 50).toLocaleString('en-IN') + ' m.');
  } else lines.push('No usable thermals today: glides down from launch only.');
  const fog = day.filter(e => e.w === 3), rain = day.filter(e => e.w === 4 || e.w === 5);
  const SH = wxSeaHours(P);
  if (SH) lines.push('A sea of clouds fills the valley below launch until about ' + wxClock(SH[1]) + ': launch above it at dawn for the view, stay out of it, and land once it has burnt off.');
  else if (fog.length) lines.push('Fog in the valley until about ' + wxClock(fog[fog.length - 1].h + 1) + '.');
  if (wxMagicAt(P, 17.6) > 0.5 && wxMagicAt(P, 18.4) > 0.5) lines.push('Magic air likely from about 17:00: smooth, gentle lift all over the valley in the last hour of sun.');
  if (rain.length) lines.push((rain.some(e => e.w === 5) ? 'Storms' : 'Rain') + ' from about ' + wxClock(rain[0].h) + ' to ' + wxClock(rain[rain.length - 1].h + 1) + ': be on the ground before then.');
  const risk = day.reduce((m, e) => Math.max(m, e.storm), 0), riskH = day.find(e => e.storm >= 0.5);
  if (!rain.length) lines.push(riskH ? 'Storms likely from about ' + wxClock(riskH.h) + ': watch the cumulus grow, and land early.' : risk >= 0.25 ? 'A chance of a storm in the afternoon: keep an eye on the sky.' : 'Storms unlikely.');
  const wmax = day.reduce((m, e) => Math.max(m, e.wind), 0);
  lines.push('Breeze up the valley, up to ' + wxKmh(wmax) + ' km/h' + (wmax > 4.2 ? ': too strong for beginners in the afternoon.' : wmax > 3 ? ': fine for experienced pilots.' : ', easy for everyone.'));
  const best = day.reduce((m, e) => Math.max(m, wxFly(e)[0]), 0);
  const flyableWhen = pred => day.some(e => wxFly(e)[0] >= 2 && pred(e));
  const fits = [];
  if (good.length >= 3 && wmax <= 4.2) fits.push('cross-country');
  if (flyableWhen(e => e.wind <= 3)) fits.push('lessons and tandems');
  lines.push(best === 0 ? 'Not a flying day. A good day for chai.' : fits.length ? 'Good for ' + fits.join(', ') + '.' : 'Short local flights only.');
  return lines;
}
