// ---- the composer. Each raga as short phrases people know it by (semitones from Sa), where a phrase may rest, and its scale.
// A tune is four lines of eight beats, A A' B A: the same opening comes back, B climbs, and the last line comes home to Sa ----
type Raag = { sc: number[]; ph: number[][]; hi: number[][]; rest: number[] }; type Note = [number, number, number]; export type Tune = { name: string; lines: Note[][] };
export const RAAG: Record<string, Raag> = {
  'Bhupali': { sc: [0, 2, 4, 7, 9], ph: [[0, 2, 4], [4, 2, 0, -3, 0], [4, 7, 9, 7], [9, 7, 4, 2], [7, 4, 2, 0]], hi: [[7, 9, 12], [12, 9, 7, 4], [12, 14, 12, 9]], rest: [4, 7, 0] },
  'Yaman': { sc: [0, 2, 4, 6, 7, 9, 11], ph: [[-1, 2, 4], [4, 6, 7], [7, 6, 4, 2], [4, 2, 0], [-1, 2, 0]], hi: [[6, 9, 11, 12], [12, 11, 9, 7], [11, 9, 7, 6, 4]], rest: [4, 7, 0] },
  'Hamsadhwani': { sc: [0, 2, 4, 7, 11], ph: [[0, 2, 4, 7], [4, 2, 0], [7, 4, 2], [-1, 0, 2]], hi: [[7, 11, 12], [12, 11, 7, 4], [11, 14, 12]], rest: [7, 4, 0] },
  'Maand': { sc: [0, 2, 4, 5, 7, 9, 11], ph: [[0, 4, 2, 5], [4, 7, 5, 9], [7, 5, 4], [5, 4, 2, 0]], hi: [[7, 9, 11, 12], [12, 9, 11, 7], [9, 5, 7, 4]], rest: [7, 4, 0] },
  'Desh': { sc: [0, 2, 4, 5, 7, 9, 10, 11], ph: [[2, 5, 7], [9, 5, 4, 2], [4, -1, 0], [2, 4, 0]], hi: [[5, 7, 11, 12], [12, 10, 9, 7], [10, 9, 7]], rest: [2, 7, 0] },
  'Darbari Kanada': { sc: [0, 2, 3, 5, 7, 8, 10], ph: [[0, 2, 3], [3, 5, 2, 0], [-2, -4, -5], [2, 0]], hi: [[5, 7, 8], [8, 10, 7], [10, 7, 5]], rest: [2, 7, 0] },
  'Bhairav': { sc: [0, 1, 4, 5, 7, 8, 11], ph: [[0, 1, 4, 5], [4, 5, 1, 0], [5, 8, 7], [-1, 0, 1, 0]], hi: [[7, 8, 11, 12], [12, 11, 8, 7], [8, 7, 5, 4]], rest: [7, 4, 0] },
  'Bilawal': { sc: [0, 2, 4, 5, 7, 9, 11], ph: [[4, 2, 4, 7], [9, 7, 5, 4], [5, 2, 0], [0, 4, 2]], hi: [[7, 11, 9, 12], [12, 11, 9, 7], [9, 7, 4]], rest: [7, 4, 0] },
  'Brindavani Sarang': { sc: [0, 2, 5, 7, 10, 11], ph: [[-1, 0, 2], [2, 5, 2, 0], [2, 5, 7], [7, 5, 2]], hi: [[5, 7, 11, 12], [12, 10, 7], [10, 7, 5, 2]], rest: [2, 7, 0] },
  'Multani': { sc: [0, 1, 3, 6, 7, 8, 11], ph: [[-1, 0, 3], [3, 6, 7], [6, 3, 1, 0], [7, 6, 3]], hi: [[6, 7, 11, 12], [12, 11, 8, 7], [8, 7, 6, 3]], rest: [7, 3, 0] },
  'Miyan ki Malhar': { sc: [0, 2, 3, 5, 7, 9, 10, 11], ph: [[2, 7], [3, 5, 2, 0], [-2, -1, 0], [5, 3, 5, 2]], hi: [[10, 9, 11, 12], [12, 10, 7], [10, 7, 5]], rest: [7, 2, 0] },
};
// a line of 8 beats from phrases: [[beat, semitone, beats long], ...]; end: the note it must rest on
export function raagLine(R: Raag, rng: () => number, from: number[][], end: number, busy: boolean): Note[] {
  const o: Note[] = []; let b = 0, last = end;
  while (b < 5) {
    const P = from[(rng() * from.length) | 0], d = busy && rng() < 0.5 ? 0.5 : 1;
    for (let i = 0; i < P.length && b < 6; i++) { const L = i === P.length - 1 ? Math.max(1, d) + (rng() < 0.4 ? 0.5 : 0) : d; o.push([b, P[i], L]); b += L; last = P[i]; }
    if (rng() < 0.45) b += 0.5;   // a breath
  }
  // step down or up to the resting note, then hold it
  const S: number[] = []; for (let k = -1; k <= 1; k++) for (const s of R.sc) S.push(s + 12 * k); S.sort((p, q) => p - q);
  let i = S.indexOf(last); const j = S.indexOf(end); b = Math.min(6.5, Math.ceil(b * 2) / 2);
  const e = o[o.length - 1]; e[2] = Math.min(e[2], b - e[0]);   // the held note gives way to it
  if (i >= 0 && Math.abs(j - i) > 1) { i = j + Math.sign(i - j); o.push([b, S[i], 0.5]); b += 0.5; }
  o.push([b, end, 8 - b]);
  return o;
}
export function raagTune(name: string, rng: () => number, busy: boolean): Tune {
  const R = RAAG[name] || RAAG.Bhupali, r0 = R.rest[0], r1 = R.rest[1], A = raagLine(R, rng, R.ph, r0, busy), B = raagLine(R, rng, R.hi, r1, busy);
  const turn = (L: Note[], end: number): Note[] => { const k = L.findIndex(n => n[0] >= 4), H = L.slice(0, k).map((n): Note => [n[0], n[1], Math.min(n[2], 4 - n[0])]), T = raagLine(R, rng, R.ph, end, busy).filter(n => n[0] >= 4); if (T.length && T[0][0] > 4) H.push([4, r0, T[0][0] - 4]); return H.concat(T); };
  return { name, lines: [A, turn(A, r1 === r0 ? 0 : r1), B, turn(A, 0)] };
}
