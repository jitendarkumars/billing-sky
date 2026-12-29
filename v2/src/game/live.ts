// The real weather at the game's own places, for players who turn it on. Asked straight from Open-Meteo (CC BY 4.0, free for
// non-commercial use) with only the place's rounded position: never where the player is, no cookies, no page address.
import type { Kind, Spot } from './weather.ts';
export type Real = { id: string; at: number; kind: Kind; temp: number; wind: number };   // degrees C, km/h
export type LiveState = 'off' | 'asking' | 'live' | 'none';
export const FRESH = 30 * 60e3, liveUrl = (s: Spot) => `https://api.open-meteo.com/v1/forecast?latitude=${s.lat.toFixed(2)}&longitude=${s.lon.toFixed(2)}&current=weather_code,cloud_cover,precipitation,temperature_2m,wind_speed_10m`;
/** the service's weather number (WMO code), cloud cover and rain as one of the game's skies */
export function realKind(code: number, cloud: number, wet: number): Kind { return code >= 95 ? 'storm' : code >= 71 && code <= 77 || code === 85 || code === 86 ? 'snow' : code >= 51 && code <= 82 || wet >= 0.3 ? 'rain' : code === 45 || code === 48 ? 'mist' : code === 3 || cloud >= 60 ? 'cloudy' : 'clear'; }
const num = (v: unknown, lo: number, hi: number) => typeof v === 'number' && v >= lo && v <= hi ? v : null;
/** the reply, checked; null if anything needed is missing or impossible */
export function readReply(j: any, id: string, at: number): Real | null { const c = j?.current, code = num(c?.weather_code, 0, 99), cloud = num(c?.cloud_cover, 0, 100), wet = num(c?.precipitation, 0, 500), temp = num(c?.temperature_2m, -60, 60), wind = num(c?.wind_speed_10m, 0, 400); return code === null || cloud === null || wet === null || temp === null || wind === null ? null : { id, at, kind: realKind(code, cloud, wet), temp: Math.round(temp), wind: Math.round(wind) }; }

export class Live {
  on = false; state: LiveState = 'off'; real: Real | null = null; onChange: () => void = () => { }; private busy = false; private wait = 0; readonly spot: Spot; private get: typeof fetch;
  constructor(spot: Spot, get: typeof fetch = (...a) => fetch(...a)) { this.spot = spot; this.get = get; }
  set(on: boolean, now = Date.now()) { this.on = on; this.wait = 0; if (!on) { this.state = 'off'; this.real = null; } else void this.look(now); }
  /** call it often: it asks at most every half hour, and after a failure waits two minutes; old weather is dropped after two hours */
  async look(now = Date.now()) {
    if (this.real && now - this.real.at > FRESH * 4) this.real = null; if (!this.on || this.busy || now < this.wait) return; this.busy = true; if (!this.real) { this.state = 'asking'; this.onChange(); }
    let got: Real | null = null; try { const r = await this.get(liveUrl(this.spot), { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) }); if (r.ok) got = readReply(await r.json(), this.spot.id, now); } catch (e) { console.info('no live weather', e); }
    this.busy = false; if (!this.on) return; if (got) this.real = got; this.state = this.real ? 'live' : 'none'; this.wait = now + (got ? FRESH : 120e3); this.onChange();
  }
}
