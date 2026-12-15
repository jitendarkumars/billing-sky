// ---- the wing ladder: the real wing's certification class. EN 926-2 sorts paragliders into A, B, C and D by how they
// behave in the test manoeuvres (collapses, spiral, stall) and the skill they ask of the pilot; competition two-liners
// (CCC) go past D. Up the ladder a wing glides better and is faster on the bar, but it folds more easily in rough air,
// reacts harder and does less to sort itself out: a D "demands constant attention". The numbers here are game
// multipliers on the real wing's flight model (physics.js) and on wing trouble (trouble.js), B being the plain wing.
// Flown in XC tasks and on hike and fly; lessons use Tara's school wing (A) and tandems the tandem wing.
// DOM-free (runs in node for the tests) ----
const WING_CLASSES = [
  { id: 'A', name: 'EN A · school wing', glide: 0.92, trim: 0.97, bar: 0.8, fold: 0.55, self: 1.5, spiral: 1.4,
    say: 'Forgiving: it reopens by itself and hardly ever spirals. Slow, and it does not glide far.' },
  { id: 'B', name: 'EN B · intermediate', glide: 1, trim: 1, bar: 1, fold: 1, self: 1, spiral: 1,
    say: 'Where most pilots fly for years: good glide and calm manners.' },
  { id: 'C', name: 'EN C · sports XC wing', glide: 1.07, trim: 1.03, bar: 1.15, fold: 1.5, self: 0.7, spiral: 0.8,
    say: 'Faster and flatter on glide, but it folds more often in rough air and needs your hands to reopen.' },
  { id: 'D', name: 'EN D · performance', glide: 1.13, trim: 1.05, bar: 1.3, fold: 2.1, self: 0.45, spiral: 0.65,
    say: 'For seasoned XC pilots: a big glide, and big reactions. Fly it actively, all the time.' },
  { id: 'CCC', name: 'CCC · competition two-liner', glide: 1.2, trim: 1.07, bar: 1.45, fold: 2.7, self: 0.3, spiral: 0.5,
    say: 'A racing wing: the best glide in the sky, and very little patience with mistakes.' },
];
// what each class asks of you, read from the logbook: [done, of, what]
function wingClassNeeds(L, i) {
  const xcGoals = Object.keys((L.xc && L.xc.goal) || {}).length, rec = (L.trouble && L.trouble.recovered) || 0;
  const cert = !!(L.school && L.school.cert), hikes = (L.hike && L.hike.done) || 0;
  return [[],
    [[cert ? 1 : 0, 1, 'Tara\'s school certificate']],
    [[cert ? 1 : 0, 1, 'Tara\'s school certificate'], [Math.min(3, xcGoals), 3, 'XC tasks to goal']],
    [[Math.min(6, xcGoals), 6, 'XC tasks to goal'], [Math.min(8, rec), 8, 'collapses recovered']],
    [[Math.min(12, xcGoals), 12, 'XC tasks to goal'], [Math.min(8, rec), 8, 'collapses recovered'], [Math.min(1, hikes), 1, 'hike and fly to Manali']],
  ][i];
}
function wingClassOpen(L, i) { return i === 0 || (wingClassOpen(L, i - 1) && wingClassNeeds(L, i).every(n => n[0] >= n[1])); }
// the class you fly: the one you picked, if it is still open to you (A otherwise)
function wingClassIdx(L) { const i = (L && L.wingClass) | 0; return i > 0 && i < WING_CLASSES.length && wingClassOpen(L, i) ? i : 0; }
function wingClassNow() { return WING_CLASSES[typeof logbook !== 'undefined' ? wingClassIdx(logbook) : 0]; }
