// ---- the real sky over Bir: today's hourly forecast from Open-Meteo (https://open-meteo.com), for the game's optional
// "Real Bir sky". Only the fixed Bir point is ever asked for (never a pilot's home or position), by this server, so
// pilots' devices never contact the weather service. One fetch serves everyone for 30 minutes.
// Weather data by Open-Meteo.com, CC BY 4.0 (https://open-meteo.com/en/license). The free Open-Meteo API is for
// non-commercial use: a commercial launch needs their paid plan, or another source (see the README). ----
'use strict';
const https = require('https');

const BIR = { lat: 32.04, lon: 76.71 };   // the Bir landing field, rounded
const WX_TTL = 30 * 60000;
const WX_URL = 'https://api.open-meteo.com/v1/forecast?latitude=' + BIR.lat + '&longitude=' + BIR.lon +
  '&hourly=weather_code,cloud_cover,wind_speed_10m,precipitation,cape&wind_speed_unit=ms&timezone=Asia%2FKolkata&forecast_days=1';
let cache = null, pending = null;

function getJson(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { timeout: 10000, headers: { 'User-Agent': 'billing-sky-game-server' } }, res => {
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode)); }
      const parts = []; let n = 0;
      res.on('data', c => { n += c.length; if (n > 200000) req.destroy(new Error('too big')); else parts.push(c); });
      res.on('end', () => { try { resolve(JSON.parse(Buffer.concat(parts).toString('utf8'))); } catch (e) { reject(e); } });
    });
    req.on('timeout', () => req.destroy(new Error('timeout'))); req.on('error', reject);
  });
}
// Open-Meteo's reply, checked and cut down to what the game uses: the date in India and 24 hours of
// [WMO weather code, cloud cover %, wind m/s, precipitation mm, CAPE J/kg]. null if it is not usable.
function wxShape(j) {
  const H = j && j.hourly; if (!H || !Array.isArray(H.time) || H.time.length < 24) return null;
  const f = (a, i, lo, hi) => { const v = Number(a && a[i]); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null; };
  const h = [];
  for (let i = 0; i < 24; i++) {
    const r = [f(H.weather_code, i, 0, 99), f(H.cloud_cover, i, 0, 100), f(H.wind_speed_10m, i, 0, 60), f(H.precipitation, i, 0, 500), f(H.cape, i, 0, 8000)];
    if (r[0] === null || r[2] === null) return null;
    h.push(r.map(v => v === null ? 0 : Math.round(v * 10) / 10));
  }
  const day = String(H.time[0]).slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? { day, h } : null;
}
async function birWeather(now = Date.now(), fetcher = getJson) {
  if (cache && now - cache.at < WX_TTL) return cache.wx;
  if (!pending) pending = fetcher(WX_URL).then(j => { const w = wxShape(j); if (!w) throw new Error('bad reply'); cache = { at: now, wx: { ...w, at: now } }; return cache.wx; })
    .finally(() => { pending = null; });
  try { return await pending; } catch (e) { return cache ? cache.wx : null; }   // a failed fetch keeps the last good one
}
function wxReset() { cache = null; pending = null; }
module.exports = { birWeather, wxShape, wxReset, WX_URL, BIR };
