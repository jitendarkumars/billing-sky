// Which way to go: directions in words, and the circle a hidden thing is somewhere inside. No drawing, so tests can use it.
export type Zone = { x: number; z: number; r: number };
export type Way = { x: number; z: number };
/** a place on the map you can ask to be taken to */
export type Item = { id: string; name: string; note: string; x: number; z: number; seen: boolean; kind: 'sight' | 'holy' | 'field' | 'launch'; into?: string };
export const EIGHT: [string, string][] = [['north', 'उत्तर'], ['north-east', 'उत्तर-पूर्व'], ['east', 'पूर्व'], ['south-east', 'दक्षिण-पूर्व'], ['south', 'दक्षिण'], ['south-west', 'दक्षिण-पश्चिम'], ['west', 'पश्चिम'], ['north-west', 'उत्तर-पश्चिम']];
/** 0 north, 2 east; the map's north is -z */
export const eighth = (dx: number, dz: number) => (Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) + 8) % 8;
/** a distance as you would say it */
export const span = (d: number, hi = false) => d < 950 ? Math.max(10, Math.round(d / 10) * 10) + (hi ? '\u00a0मीटर' : '\u00a0m') : (d / 1000).toFixed(1) + (hi ? '\u00a0किमी' : '\u00a0km');
const part = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return [((h >>> 0) % 997) / 997, ((h >>> 10) % 991) / 991]; };
/** how far from the sight a box can be, and a little room */
const SLACK = 140;
/** where to search. Wide until you reach the sight, then a small one round the box. The thing is always inside and never in the middle, and the circle stays where it is */
export function search(g: { x: number; z: number; box: [number, number]; d: number; name: string }, there: boolean): Zone {
  const [u, v] = part(g.name + Math.round(g.x)), a = u * 6.283; if (there) { const o = 12 + v * 18; return { x: g.box[0] + Math.sin(a) * o, z: g.box[1] + Math.cos(a) * o, r: 48 }; }
  const r = Math.max(300, Math.min(650, g.d * 0.35)), o = (r - SLACK) * (0.4 + v * 0.6); return { x: g.x + Math.sin(a) * o, z: g.z + Math.cos(a) * o, r };
}
export const within = (q: Zone, x: number, z: number) => Math.hypot(q.x - x, q.z - z) < q.r;
/** have you got to a place you asked to be taken to? */
export const reached = (d: number, flying: boolean, agl: number) => flying ? d < 400 && agl < 380 : d < 130;
/** turns the map so that the way you look (0 is south) is up */
export const upright = (look: number) => look + Math.PI;
/** where something lies on a round map with you in the middle: x right, y down, and whether it had to be held at the rim */
export function onDial(dx: number, dz: number, look: number, scale: number, rim: number): { x: number; y: number; edge: boolean } { const a = upright(look), c = Math.cos(a), s = Math.sin(a), x = (dx * c - dz * s) * scale, y = (dx * s + dz * c) * scale, l = Math.hypot(x, y), k = l > rim ? rim / l : 1; return { x: x * k, y: y * k, edge: k < 1 }; }
