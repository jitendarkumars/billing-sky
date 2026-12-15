// ---- shared shots: the server's own checks of a shot recipe (source/shots.js), and the pilot-name filter ----
// A recipe is a handful of numbers and words from fixed lists. The server never trusts the game that sent it: every
// field is checked here against its own copy of the rules and the post keeps only a clean copy. tools/test-server.js
// checks these copies against the game's (worldOf, HOME_W, FEED_TAGS, SHOT_REACTS, SHOT_REPORTS).
'use strict';
const SHOT_V = 1;
const SHOT_REACTS = ['pray', 'fire', 'love', 'wing'];
const SHOT_REPORTS = ['name', 'spam', 'other'];
// the feed's tags (source/feed.js FEED_TAGS) a shared shot may carry: not 'trend' (it is about the day it was taken),
// not 'space' or 'moon' (shots from there are not shared)
const SHOT_TAGS = ['gold', 'night', 'rain', 'storm', 'bolt', 'wild', 'high', 'mon', 'jeep', 'moment', 'art'];
// the world grid (source/regions.js worldOf, source/noise.js siteIdx): 3 worlds, then 50 sites, 5 to a row
const SITE_N = 103, HOME_SITE = 24, HOME_WORLD = 3 + HOME_SITE, WORLD_N = 3 + SITE_N;
const siteCell = (x, z) => Math.min(SITE_N - 1, (x < -110000 ? (Math.floor((-110000 - x) / 30000) + 1) * 5 : 0) + Math.max(0, Math.min(4, Math.floor((z + 90000) / 30000))));
const worldAt = (x, z) => x < -80000 ? 3 + siteCell(x, z) : x < -25000 ? 2 : x > 20000 ? 1 : 0;

const fin = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const rnd = (v, k) => Math.round(v * k) / k;

// a clean copy of a recipe, or null if anything about it is wrong. Never anywhere on the home ground: that is the
// real land round the poster's home.
function shotClean(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r) || r.v !== SHOT_V) return null;
  if (!int(r.w, 0, WORLD_N - 1) || r.w === HOME_WORLD) return null;
  const c = r.c;
  if (!Array.isArray(c) || c.length !== 5) return null;
  if (!fin(c[0], -1e6, 1e6) || !fin(c[1], -1e4, 30000) || !fin(c[2], -1e6, 1e6) || !fin(c[3], -3.15, 3.15) || !fin(c[4], -1.58, 1.58)) return null;
  if (worldAt(c[0], c[2]) !== r.w) return null;
  if (!int(r.f, 18, 95) || !int(r.fl, 0, 15) || !int(r.fr, 0, 15) || !fin(r.h, 0, 24)) return null;
  if (!int(r.wx, 0, 15) || !int(r.s, 0, 3) || !int(r.wg, 0, 63)) return null;
  if (!Array.isArray(r.tg) || r.tg.length > 6 || !r.tg.every(k => SHOT_TAGS.includes(k))) return null;
  let p = null;
  if (r.p !== null) {
    const q = r.p;
    if (!Array.isArray(q) || q.length !== 7 || !q.every(v => fin(v, -1e6, 1e6))) return null;
    if (Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) > 250 || worldAt(q[0], q[2]) === HOME_WORLD) return null;
    if (Math.abs(q[3]) > 3.15 || Math.abs(q[4]) > 1.5 || Math.abs(q[5]) > 1 || q[6] < 0 || q[6] > 1) return null;
    p = [rnd(q[0], 10), rnd(q[1], 10), rnd(q[2], 10), rnd(q[3], 1000), rnd(q[4], 1000), rnd(q[5], 1000), rnd(q[6], 100)];
  }
  return { v: SHOT_V, w: r.w, c: [rnd(c[0], 10), rnd(c[1], 10), rnd(c[2], 10), rnd(c[3], 1000), rnd(c[4], 1000)],
    f: r.f, fl: r.fl, fr: r.fr, h: rnd(r.h, 100) % 24, wx: r.wx, s: r.s, p, wg: r.wg, tg: [...new Set(r.tg)] };
}

// ---- the weekly photo challenge: one theme a week for everyone, each one a test of a clean recipe, so the server
// decides what is entered and nobody can claim it. The game keeps the same list with titles (source/shots.js
// PHOTO_THEMES), and tools/test.js checks the two agree on every theme and on random recipes. ----
// the darkest skies (source/shots.js DARK_W): Pangong Tso, Spiti and Tso Moriri (near the Hanle dark-sky reserve)
const DARK_W = [26, 37, 51];
const PHOTO_THEMES = [
  ['gold', r => (r.h > 5.8 && r.h < 7.4) || (r.h > 17.9 && r.h < 19.7)],
  ['wing', r => r.p !== null],
  ['rain', r => r.wx === 4 || r.wx === 5],
  ['high', r => r.c[1] > 4000],
  ['kashi', r => r.w === 2],
  ['night', r => r.h >= 20 || r.h < 5.5],
  ['heritage', r => r.w >= 3],
  ['spring', r => r.s === 0],
  ['fog', r => r.wx === 3],
  ['ganga', r => r.w === 1],
  ['art', r => r.fl > 0 || r.fr > 0],
  ['winter', r => r.s === 3],
  ['milky', r => r.p === null && (r.h >= 21 || r.h < 4.5) && r.wx === 0 && DARK_W.includes(r.w)],
];
// the week's theme: a step of five round the thirteen, so each comes up once in thirteen weeks and neighbours differ
const photoTheme = wk => PHOTO_THEMES[((wk * 5) % PHOTO_THEMES.length + PHOTO_THEMES.length) % PHOTO_THEMES.length];
const photoFits = (r, wk) => !!r && photoTheme(wk)[1](r);

// ---- pilot names others see: no slurs or abuse (English and romanised Hindi), and nobody posing as the game ----
// Long, unambiguous words are matched inside a word ("xfuckx"), short ones only as a whole word, so names like
// Kshitij, Nazir, Nigam or Hitesh are never refused. Digits read as letters (sh1t), repeated letters are squeezed
// (shiiit), and letters spelt out one or two at a time ("f u c k", "f.u.c.k") are joined into one word first.
const NAME_BAD_ANY = ['fuck', 'shithead', 'bullshit', 'dickhead', 'asshole', 'nigger', 'nigga', 'faggot', 'bitch', 'whore', 'slut', 'rapist', 'chutiya', 'chutia', 'madarchod',
  'maderchod', 'behenchod', 'bhenchod', 'bhosdi', 'bhosad', 'lavda', 'lawda', 'gaandu'];
const NAME_BAD_WORD = ['cunt', 'rape', 'nazi', 'hitler', 'shit', 'cock', 'porn', 'sex', 'randi', 'gandu', 'gaand', 'lund', 'lauda', 'harami',
  'kutiya', 'chut', 'bsdk', 'mkc', 'admin', 'moderator', 'staff', 'official', 'support', 'system'];
const NAME_RESERVED = ['billingsky'];   // the game's own name, with or without the space
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i', '|': 'i' };
const squeeze = s => s.replace(/(\p{L})\1+/gu, '$1');
function nameOk(name) {
  const n = String(name || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[0134578@$!|]/g, ch => LEET[ch]);
  if (NAME_RESERVED.some(b => n.replace(/[^\p{L}]/gu, '').includes(b))) return false;
  const words = n.split(/[^\p{L}]+/u).filter(Boolean), parts = words.slice();
  for (let i = 0, run = ''; i <= words.length; i++) {
    if (i < words.length && words[i].length <= 2) run += words[i]; else { if (run.length > 2) parts.push(run); run = ''; }
  }
  return !parts.some(w => NAME_BAD_WORD.includes(w) || NAME_BAD_WORD.includes(squeeze(w)) ||
    NAME_BAD_ANY.some(b => w.includes(b) || (squeeze(b) === b && squeeze(w).includes(b))));
}

module.exports = { DARK_W, SHOT_V, SHOT_REACTS, SHOT_REPORTS, SHOT_TAGS, SITE_N, HOME_SITE, HOME_WORLD, WORLD_N, worldAt, shotClean, nameOk, PHOTO_THEMES, photoTheme, photoFits };
