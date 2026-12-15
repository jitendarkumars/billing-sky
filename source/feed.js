// ---- the Yatra feed: a phone in your pocket ----
// Every photo you take (P) is posted to a feed of fellow pilots. They are simulated and live only in this game:
// nothing is uploaded, the pictures stay in the on-device gallery and the posts ride along in the logbook.
// Likes trickle in over the next few minutes, more for a special shot (golden hour, a storm, lightning, wildlife,
// a monument, high up, from space) and double at the places trending today. Weekly photo challenges pay coins
// and followers. DOM-free (runs in node for the tests); the phone screen is phoneScreen() in ui.js.

const FEED_MAX = 60;            // own posts kept; older ones bank their likes and drop off
const FEED_TAU = 6 * 60 * 1000; // likes approach their total with this time constant (real time)
const FEED_NPC_STEP = 25 * 60 * 1000;   // a fellow pilot posts every ~25 minutes
const FEED_HANDLES = ['thermal_tara', 'udaan_kabir', 'ghumakkad_meera', 'skyward_arjun', 'pahadi_pema', 'dhoop_chhaon',
  'wingtip_wasim', 'baadal_bunty', 'yatri_ishaan', 'safar_sana', 'chai_and_clouds', 'ridge_rani', 'glide_gurpreet',
  'rann_rider', 'monsoon_maya', 'kashi_kite', 'tenzin_tailwind', 'desert_dev', 'ghat_gazer', 'himalaya_hira'];
// tag: label, likes multiplier
const FEED_TAGS = {
  gold: ['🌅 Golden hour', 1.6], night: ['🌙 After dark', 1.4], rain: ['🌧 Monsoon mood', 1.2], storm: ['⛈ Storm chaser', 2.0],
  bolt: ['⚡ Lightning', 3.0], wild: ['🐾 Wildlife', 1.8], high: ['🏔 High flyer', 1.5], mon: ['🏛 Heritage', 1.5],
  jeep: ['🚙 Crew life', 1.3], moment: ['✨ Special moment', 2.2], art: ['🎨 Composed', 1.3], space: ['🚀 From space', 3.0], moon: ['🌕 The Moon', 3.5], trend: ['🔥 Trending', 2.0],
};
const FEED_LEVELS = [['New yatri', 0], ['Local guide', 100], ['Explorer', 400], ['Storyteller', 1200], ['Influencer', 3000], ['Legend of Bharat', 8000]];
const FEED_MILES = [10, 50, 100, 250, 500, 1000, 2500, 5000, 10000];
// weekly photo challenges: id, title, how, test(shot, tags)
const FEED_CH = [
  ['storm', '⛈ Chase a storm', 'Photograph a storm from within 1.5 km', (s, t) => t.includes('storm')],
  ['bolt', '⚡ Catch the lightning', 'A photo the moment lightning strikes', (s, t) => t.includes('bolt')],
  ['goldmon', '🌅 Monument at golden hour', 'A monument postcard at sunrise or sunset', (s, t) => s.mon >= 0 && t.includes('gold')],
  ['tiger', '🐅 Tiger at sunset', 'The Bengal tiger at golden hour (Sundarbans)', (s, t) => s.wild === 1 && t.includes('gold')],
  ['high', '🏔 Above 5,000 m', 'A photo from higher than 5,000 m', s => s.alt > 5000 && !s.space],
  ['jeep', '🚙 Crew portrait', 'Photograph your ground-crew jeep', (s, t) => t.includes('jeep')],
  ['wild', '🐾 Wild India', 'Photograph any wild animal', s => s.wild >= 0],
  ['night', '🌙 Night flight', 'A photo after dark', (s, t) => t.includes('night')],
  ['trend', '🔥 Ride the trend', 'Post from a place trending today', (s, t) => t.includes('trend')],
  ['space', '🚀 Blue planet', 'A photo from space or the Moon', (s, t) => t.includes('space') || t.includes('moon')],
  ['rain', '🌧 Monsoon diaries', 'A photo in the rain', (s, t) => t.includes('rain')],
];
const FEED_CH_PTS = 100;        // coins per challenge (paid by ui.js)
const FEED_CH_FOLLOW = 150;     // followers per challenge

function feedHash(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
function feedRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function feedDay(now) { const d = new Date(now); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function feedWeek(now) { const d = new Date(now); return d.getFullYear() + '-w' + Math.floor((Math.floor(now / 86400000) + 3) / 7); }
function feedNew() { return { posts: [], banked: 0, bonus: 0, ch: {}, seq: 0 }; }
function feedOf(l) { if (!l.feed) l.feed = feedNew(); return l.feed; }

// three places trend each day: two monuments and one town or valley
function feedTrending(now) {
  const r = feedRng(feedHash('trend' + feedDay(now))), out = [];
  const mons = typeof MONUMENTS !== 'undefined' ? MONUMENTS.map(m => m[0]) : [];
  const towns = typeof PLACES !== 'undefined' ? PLACES.map(p => p.name).filter(n => !mons.includes(n)) : [];
  while (out.length < 2 && mons.length) { const n = mons[(r() * mons.length) | 0]; if (!out.includes(n)) out.push(n); }
  if (towns.length) out.push(towns[(r() * towns.length) | 0]);
  return out;
}
function feedChallenges(now) {
  const r = feedRng(feedHash('ch' + feedWeek(now))), ids = [];
  while (ids.length < 3) { const i = (r() * FEED_CH.length) | 0; if (!ids.includes(i)) ids.push(i); }
  return ids.map(i => FEED_CH[i]);
}
const feedGold = h => (h > 5.8 && h < 7.4) || (h > 17.9 && h < 19.7);

// shot: { where, place, mon, monName, wild, hour, night, alt, rain, storm, bolt, jeep, space, moon }
function feedTags(s, now) {
  const t = [];
  if (s.moon) t.push('moon'); else if (s.space) t.push('space');
  else {
    if (feedGold(s.hour)) t.push('gold'); else if (s.night) t.push('night');
    if (s.bolt) t.push('bolt');
    if (s.storm >= 2 || (s.storm >= 1 && s.bolt)) t.push('storm');
    if (s.rain > 0.5) t.push('rain');
    if (s.alt > 4000) t.push('high');
  }
  if (s.wild >= 0) t.push('wild');
  if (s.mon >= 0) t.push('mon');
  if (s.jeep) t.push('jeep');
  if (s.moment) t.push('moment');
  if (s.art) t.push('art');
  const tr = feedTrending(now);
  if (tr.includes(s.monName) || tr.includes(s.place)) t.push('trend');
  return t;
}
function feedFollowers(F, now) {
  let l = F.banked || 0;
  for (const p of F.posts) l += feedLikes(p, now);
  return 12 + Math.floor(l / 5) + (F.bonus || 0);
}
function feedLevel(n) { let i = 0; while (i + 1 < FEED_LEVELS.length && n >= FEED_LEVELS[i + 1][1]) i++; return i; }
function feedLikes(p, now) { return Math.round(p.target * (1 - Math.exp(-Math.max(0, now - p.t) / FEED_TAU))); }

// a new post for the photo just taken; returns { post, done: [challenge, ...] }
function feedPost(F, s, now, photoId) {
  const tags = feedTags(s, now), r = feedRng(feedHash(now + ':' + (F.seq || 0)));
  let mul = 1; for (const k of tags) mul *= FEED_TAGS[k][1];
  const reach = Math.min(4, 1 + feedFollowers(F, now) / 400);   // a bigger following sees more of it
  const target = Math.round((14 + r() * 30) * mul * reach);
  const post = { id: photoId === undefined ? null : photoId, n: (F.seq = (F.seq || 0) + 1), t: now, where: s.where || '', tags, target, seed: (r() * 1e9) | 0, ms: 0 };
  F.posts.unshift(post);
  while (F.posts.length > FEED_MAX) { const old = F.posts.pop(); F.banked = (F.banked || 0) + feedLikes(old, now); }
  const wk = feedWeek(now), got = F.ch[wk] || (F.ch[wk] = {}), done = [];
  for (const c of feedChallenges(now)) if (!got[c[0]] && c[3](s, tags)) { got[c[0]] = 1; F.bonus = (F.bonus || 0) + FEED_CH_FOLLOW; F.chDone = (F.chDone || 0) + 1; done.push(c); }
  for (const k in F.ch) if (k !== wk) delete F.ch[k];   // only this week's matter
  return { post, done };
}
// the like counter crossed a milestone since we last said so: one line for the HUD, or ''
function feedNotify(F, now) {
  let best = null;
  for (const p of F.posts) {
    const L = feedLikes(p, now); let m = p.ms || 0;
    for (const x of FEED_MILES) if (L >= x && x > m) m = x;
    if (m > (p.ms || 0)) { p.ms = m; if (!best || m > best[0]) best = [m, p]; }
  }
  if (!best) return '';
  return '📱 ' + best[0].toLocaleString('en-IN') + ' likes on your ' + (best[1].where || 'photo').split(',')[0] + ' post · I to open the feed';
}
// a few comments under a post, picked from its tags; the same post always shows the same ones
const FEED_SAY = {
  any: ['Wah! 😍', 'Bucket list ✅', 'The light!! ✨', 'Saving this for my next trip', 'Kya view hai 🙌', 'Teach me your ways 🪂', 'Wallpaper material'],
  gold: ['That golden glow 🌅', 'Perfect timing'], night: ['Brave, flying after dark 🌙', 'Look at those lights'],
  rain: ['Monsoon magic 🌧', 'Hope you had a raincoat'], storm: ['Bhai, stay safe up there ⛈', 'That cloud is HUGE', 'Respect the cumulonimbus 🙏'],
  bolt: ['HOW did you time that ⚡', 'Goosebumps', 'Shot of the year?'], wild: ['Keep your distance 🙏', 'So majestic', 'National Geographic who?'],
  high: ['Oxygen check? 😅', 'Above the clouds ☁'], mon: ['History + sky = ❤', 'Been there, never seen it from above'],
  jeep: ['Shout-out to the retrieve crew 🚙', 'Best crew in Bharat'], art: ['That framing 👌', 'Frame-worthy', 'The colours!!'], moment: ['Right place, right time ✨', 'Only in India 🇮🇳', 'This made my day'], space: ['Earth is so pretty 🌏', 'Is this real??'],
  moon: ['One small glide… 🌕', 'Moon pilot unlocked'], trend: ['Everyone is posting {p} today!', '{p} is on fire this week 🔥'],
};
function feedComments(p) {
  const r = feedRng(p.seed || 1), pool = [];
  for (const k of p.tags || []) for (const c of FEED_SAY[k] || []) pool.push(c);
  const out = [], n = 2 + ((r() * 2) | 0), place = (p.where || '').split(',')[0];
  while (out.length < n) {
    const src = pool.length && r() < 0.65 ? pool : FEED_SAY.any, c = src[(r() * src.length) | 0].replace('{p}', place);
    if (!out.some(o => o[1] === c)) out.push([FEED_HANDLES[(r() * FEED_HANDLES.length) | 0], c]);
  }
  if ((p.tags || []).includes('jeep')) out.push(['📻 crew', 'Smile! Next time we bring chai 🚙']);
  return out;
}
// fellow pilots' posts: one every FEED_NPC_STEP, each the same for everyone at that time
const FEED_NPC_CAP = ['{t} over {p}', 'Morning thermals at {p}', 'Finally made it to {p} 🙏', 'Landed next to {p}, chai time ☕',
  'Top landing at {p}!', '{p} never disappoints', 'Cloud surfing near {p} ☁', 'Who else is flying {p} this week?', 'Cross-country to {p} ✅'];
function feedNpc(now, n) {
  const k = Math.floor(now / FEED_NPC_STEP), out = [];
  const places = (typeof MONUMENTS !== 'undefined' ? MONUMENTS.map(m => m[0]) : []).concat(typeof PLACES !== 'undefined' ? PLACES.map(p => p.name) : []);
  const tagKeys = ['gold', 'night', 'rain', 'high', 'mon', 'wild', 'storm', 'gold', 'high'];
  const tr = feedTrending(now);
  for (let i = 0; i < n; i++) {
    const r = feedRng(feedHash('npc' + (k - i))), t = (k - i) * FEED_NPC_STEP + ((r() * FEED_NPC_STEP * 0.8) | 0);
    if (t > now) continue;
    const p = r() < 0.35 ? tr[(r() * tr.length) | 0] : places[(r() * places.length) | 0] || 'Billing';
    const tg = [tagKeys[(r() * tagKeys.length) | 0]]; if (tr.includes(p)) tg.push('trend');
    const cap = FEED_NPC_CAP[(r() * FEED_NPC_CAP.length) | 0].replace('{p}', p).replace('{t}', FEED_TAGS[tg[0]][0]);
    out.push({ npc: FEED_HANDLES[(r() * FEED_HANDLES.length) | 0], t, where: p, cap, tags: tg, target: Math.round(40 + Math.pow(r(), 2) * 2400), seed: (r() * 1e9) | 0 });
  }
  return out;
}
function feedAgo(ms) {
  const m = Math.max(0, ms) / 60000;
  return m < 1 ? 'just now' : m < 60 ? Math.floor(m) + ' min ago' : m < 1440 ? Math.floor(m / 60) + ' h ago' : Math.floor(m / 1440) + ' d ago';
}
