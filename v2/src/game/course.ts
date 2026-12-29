// A course anyone can make by flying it: rings left in the air, a place to land, and a short code that fits in a link.
export type Course = { place: string; name: string; rings: [number, number, number][]; end: [number, number]; time: number };   // time in tenths of a second
export const RING = 22, MOST = 16, LEAST = 2;
const E = new TextEncoder(), D = new TextDecoder(), ID = /^[a-z0-9-]{2,40}$/, clean = (v: string) => v.replace(/[^\p{L}\p{M}\p{N} .,'!?-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24);
export function pack(c: Course): string {
  const b: number[] = [1], i16 = (v: number) => { const q = Math.max(-32768, Math.min(32767, Math.round(v))) & 0xffff; b.push(q >> 8, q & 255); }, str = (s: string) => { const q = E.encode(s); b.push(q.length, ...q); };
  str(c.place); str(clean(c.name)); b.push(c.rings.length); for (const [x, y, z] of c.rings) { i16(x * 2); i16(y * 3); i16(z * 2); } i16(c.end[0] * 2); i16(c.end[1] * 2); i16(Math.min(32767, c.time)); b.push(b.reduce((a, v, i) => (a * 31 + v + i) & 255, 7));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
/** null for anything that is not a whole, sensible course: links come from anywhere */
export function unpack(code: string): Course | null {
  try {
    if (!/^[A-Za-z0-9_-]{8,900}$/.test(code)) return null; const s = atob(code.replace(/-/g, '+').replace(/_/g, '/')), b = Array.from(s, q => q.charCodeAt(0)), sum = b.pop(); if (b[0] !== 1 || sum !== b.reduce((a, v, i) => (a * 31 + v + i) & 255, 7)) return null; let o = 1; const u8 = () => { if (o >= b.length) throw 0; return b[o++]; }, i16 = () => { const q = u8() << 8 | u8(); return q > 32767 ? q - 65536 : q; }, str = () => { const n = u8(), q = b.slice(o, o += n); if (q.length !== n) throw 0; return D.decode(new Uint8Array(q)); };
    const place = str(), name = clean(str()), n = u8(); if (!ID.test(place) || n < LEAST || n > MOST) return null; const rings: Course['rings'] = []; for (let i = 0; i < n; i++) rings.push([i16() / 2, i16() / 3, i16() / 2]); const end: [number, number] = [i16() / 2, i16() / 2], time = i16(); if (o !== b.length || time < 0) return null; return { place, name, rings, end, time };
  } catch { return null; }
}
type Ground = { height(x: number, z: number): number }; type Holy = { x: number; z: number }[];
/** may a ring hang here? Never low over a place of worship */
export const okRing = (L: Ground, holy: Holy, x: number, y: number, z: number) => { const g = y - L.height(x, z); return Math.abs(x) < 9000 && Math.abs(z) < 9000 && g > 12 && g < 3000 && !holy.some(h => Math.hypot(h.x - x, h.z - z) < 300); };
export const fair = (c: Course, L: Ground, holy: Holy) => c.rings.every(r => okRing(L, holy, r[0], r[1], r[2])) && c.rings.every((r, i) => !i || Math.hypot(r[0] - c.rings[i - 1][0], r[1] - c.rings[i - 1][1], r[2] - c.rings[i - 1][2]) > 50) && !holy.some(h => Math.hypot(h.x - c.end[0], h.z - c.end[1]) < 150);
export const far = (c: Course) => c.rings.reduce((a, r, i) => a + (i ? Math.hypot(r[0] - c.rings[i - 1][0], r[1] - c.rings[i - 1][1], r[2] - c.rings[i - 1][2]) : 0), 0) + Math.hypot(c.rings.at(-1)![0] - c.end[0], c.rings.at(-1)![2] - c.end[1]);
/** the clock runs from the first ring to the landing; a second is added for every 10 m from the mark, the first 20 m free */
export class Run {
  readonly c: Course; at = 0; t = 0; private p: [number, number, number] | null = null; constructor(c: Course) { this.c = c; }
  tick(dt: number, x: number, y: number, z: number): boolean {
    if (this.at) this.t += dt; const r = this.c.rings[this.at], a = this.p ?? [x, y, z]; this.p = [x, y, z]; if (!r) return false; const d = [x - a[0], y - a[1], z - a[2]], l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, k = l ? Math.max(0, Math.min(1, ((r[0] - a[0]) * d[0] + (r[1] - a[1]) * d[1] + (r[2] - a[2]) * d[2]) / l)) : 0;
    if (Math.hypot(a[0] + d[0] * k - r[0], a[1] + d[1] * k - r[1], a[2] + d[2] * k - r[2]) > RING + 2) return false; this.at++; return true;
  }
  get left() { return this.c.rings.length - this.at; }
  end(x: number, z: number): { time: number; add: number; off: number } | null { if (this.left) return null; const off = Math.hypot(x - this.c.end[0], z - this.c.end[1]), add = Math.max(0, Math.round((off - 20) / 10)); return { time: Math.round((this.t + add) * 10), add, off: Math.round(off) }; }
}
