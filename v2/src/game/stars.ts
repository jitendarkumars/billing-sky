// The night sky as it really stands over a place: star positions from their catalogue coordinates, the date and the hour.
export type Star = { ra: number; dec: number; m: number };   // hours, degrees, brightness (smaller is brighter)
const s = (ra: number, dec: number, m: number): Star => ({ ra, dec, m });
export const STARS: Record<string, Star> = {
  dubhe: s(11.062, 61.75, 1.8), merak: s(11.031, 56.38, 2.4), phecda: s(11.897, 53.69, 2.4), megrez: s(12.257, 57.03, 3.3), alioth: s(12.9, 55.96, 1.8), mizar: s(13.399, 54.93, 2.2), alkaid: s(13.792, 49.31, 1.9), polaris: s(2.53, 89.26, 2.0),
  betelgeuse: s(5.919, 7.41, 0.5), bellatrix: s(5.419, 6.35, 1.6), alnitak: s(5.679, -1.94, 1.8), alnilam: s(5.604, -1.2, 1.7), mintaka: s(5.533, -0.3, 2.2), saiph: s(5.796, -9.67, 2.1), rigel: s(5.242, -8.2, 0.2), meissa: s(5.586, 9.93, 3.4),
  antares: s(16.49, -26.43, 1.0), graffias: s(16.091, -19.81, 2.6), dschubba: s(16.005, -22.62, 2.3), pi: s(15.981, -26.11, 2.9), epsilon: s(16.836, -34.29, 2.3), mu: s(16.864, -38.05, 3.0), eta: s(17.203, -43.24, 3.3), sargas: s(17.622, -43.0, 1.9), kappa: s(17.708, -39.03, 2.4), shaula: s(17.56, -37.1, 1.6),
  gienah: s(12.263, -17.54, 2.6), algorab: s(12.498, -16.52, 2.9), kraz: s(12.573, -23.4, 2.7), minkar: s(12.169, -22.62, 3.0), alchiba: s(12.14, -24.73, 4.0),
  aldebaran: s(4.599, 16.51, 0.9), theta: s(4.478, 15.87, 3.4), gamma: s(4.33, 15.63, 3.6), delta: s(4.382, 17.54, 3.8), ain: s(4.477, 19.18, 3.5), altair: s(19.846, 8.87, 0.8), tarazed: s(19.771, 10.61, 2.7), alshain: s(19.922, 6.41, 3.7),
  sirius: s(6.752, -16.72, -1.5), canopus: s(6.399, -52.7, -0.7), arcturus: s(14.261, 19.18, 0), vega: s(18.616, 38.78, 0), capella: s(5.278, 46, 0.1), procyon: s(7.655, 5.22, 0.4), pollux: s(7.755, 28.03, 1.1), castor: s(7.577, 31.89, 1.6), regulus: s(10.139, 11.97, 1.4), denebola: s(11.818, 14.57, 2.1), spica: s(13.42, -11.16, 1.0), deneb: s(20.69, 45.28, 1.3), fomalhaut: s(22.961, -29.62, 1.2), achernar: s(1.629, -57.24, 0.5), hadar: s(14.064, -60.37, 0.6), rigil: s(14.66, -60.83, 0), alphard: s(9.46, -8.66, 2), hamal: s(2.12, 23.46, 2), algol: s(3.136, 40.96, 2.1), mirfak: s(3.405, 49.86, 1.8), schedar: s(0.675, 56.54, 2.2), caph: s(0.153, 59.15, 2.3), navi: s(0.945, 60.72, 2.4), alpheratz: s(0.14, 29.09, 2.1), markab: s(23.079, 15.21, 2.5), scheat: s(23.063, 28.08, 2.4), algenib: s(0.221, 15.18, 2.8), kaus: s(18.403, -34.38, 1.8), nunki: s(18.921, -26.3, 2), elnath: s(5.438, 28.61, 1.7), alhena: s(6.629, 16.4, 1.9), sadr: s(20.37, 40.26, 2.2), rasalhague: s(17.582, 12.56, 2.1), alphecca: s(15.578, 26.71, 2.2), adhara: s(6.977, -28.97, 1.5), wezen: s(7.14, -26.39, 1.8), kochab: s(14.845, 74.16, 2.1),
};
export type Figure = { id: string; join: string[]; also?: [string, string][] };   // join: star after star; also: lines the game adds itself
export const FIGURES: Figure[] = [
  { id: 'saptarishi', join: ['dubhe', 'merak', 'phecda', 'megrez', 'alioth', 'mizar', 'alkaid'], also: [['megrez', 'dubhe']] }, { id: 'dhruva', join: ['merak', 'dubhe', 'polaris'] },
  { id: 'mriga', join: ['meissa', 'betelgeuse', 'alnitak', 'saiph', 'rigel', 'mintaka', 'bellatrix'], also: [['bellatrix', 'meissa'], ['mintaka', 'alnilam'], ['alnilam', 'alnitak']] }, { id: 'rohini', join: ['ain', 'delta', 'gamma', 'theta', 'aldebaran'] },
  { id: 'hasta', join: ['alchiba', 'minkar', 'gienah', 'algorab', 'kraz'], also: [['kraz', 'minkar']] }, { id: 'vrishchika', join: ['graffias', 'dschubba', 'antares', 'epsilon', 'mu', 'eta', 'sargas', 'kappa', 'shaula'], also: [['dschubba', 'pi']] }, { id: 'shravana', join: ['tarazed', 'altair', 'alshain'] },
];
const R = Math.PI / 180;
/** how far the sky has turned: local star time in hours */
export function starTime(at: Date, lon: number) { const d = at.getTime() / 864e5 + 2440587.5 - 2451545; return (((18.697374558 + 24.06570982441908 * d + lon / 15) % 24) + 24) % 24; }
/** where a star stands: height above the horizon, and direction from north through east, in degrees */
export function stand(q: Star, lat: number, lst: number): { alt: number; az: number } {
  const h = (lst - q.ra) * 15 * R, d = q.dec * R, f = lat * R, alt = Math.asin(Math.sin(d) * Math.sin(f) + Math.cos(d) * Math.cos(f) * Math.cos(h)), az = Math.atan2(-Math.cos(d) * Math.sin(h), Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.sin(f) * Math.cos(h)); return { alt: alt / R, az: (az / R + 360) % 360 };
}
/** the game's directions: x is east, z is south */
export function ray(alt: number, az: number): [number, number, number] { const a = alt * R, b = az * R; return [Math.sin(b) * Math.cos(a), Math.sin(a), -Math.cos(b) * Math.cos(a)]; }
/** nine in the evening, India time, in a month (0 to 11) of a year */
export const evening = (year: number, month: number, day = 15) => new Date(Date.UTC(year, month, day, 15, 30));
export const UP = 12;
export const isUp = (f: Figure, lat: number, lst: number) => f.join.every(k => stand(STARS[k], lat, lst).alt >= UP);
/** the middle month of the evenings when a figure is well up from here, or -1 */
export function bestMonth(f: Figure, lat: number, lon: number, year = 2026): number { let b = -1, m = UP; for (let i = 0; i < 12; i++) { const t = starTime(evening(year, i), lon), a = Math.min(...f.join.map(k => stand(STARS[k], lat, t).alt)); if (a > m + 0.5) { m = a; b = i; } } return b; }
/** joining stars by looking: rest your eye on the next one and the line is drawn */
export const NEAR = 2.6, REST = 0.45;
export class Joiner {
  i = 0; rest = 0; near = NEAR; readonly dirs: [number, number, number][]; onStar: (n: number) => void = () => { };
  constructor(f: Figure, lat: number, lst: number) { this.dirs = f.join.map(k => { const q = stand(STARS[k], lat, lst); return ray(q.alt, q.az); }); }
  get done() { return this.i >= this.dirs.length; }
  /** how far, in degrees, the eye is from the next star */
  off(d: readonly [number, number, number]) { const q = this.dirs[Math.min(this.i, this.dirs.length - 1)]; return Math.acos(Math.max(-1, Math.min(1, q[0] * d[0] + q[1] * d[1] + q[2] * d[2]))) / R; }
  tick(dt: number, d: readonly [number, number, number]) { if (this.done) return; if (this.off(d) < this.near) { this.rest += dt; if (this.rest >= REST) { this.i++; this.rest = 0; this.onStar(this.i); } } else this.rest = Math.max(0, this.rest - dt * 2); }
}
