// ---- the radio: J (or the phone's Radio app) runs through four stations, all music made up on the spot ----
//  · Akash FM: slow bansuri over a drone, RJ Megha with the weather and flying tips
//  · Raga Radio: sitar and tabla in teental; the raga follows the clock the way Hindustani music does (samay),
//    and in the rain it turns to the monsoon ragas
//  · Monsoon Beats: dhol in a bhangra chaal, a bass line and a tumbi hook, DJ Baarish
//  · Crew channel: no music, just static, Dorje in the jeep, Tara with advice and Vikram's teasing
// A song runs a minute and a half or so, then the presenter talks over a quiet bed. Lines show on screen and, if the
// browser has an on-device voice, are spoken aloud (never a network voice, and never with your name in them).
const RADIO = [
  { id: 'off', name: 'Radio off' },
  { id: 'akash', name: '📻 Akash FM', host: 'RJ Megha', tag: 'slow bansuri for high places' },
  { id: 'raga', name: '🎶 Raga Radio', host: 'Pandit Rao', tag: 'sitar and tabla · the raga follows the clock' },
  { id: 'monsoon', name: '🥁 Monsoon Beats', host: 'DJ Baarish', tag: 'dhol, bass and tumbi' },
  { id: 'crew', name: '📡 Crew channel', host: 'Crew', tag: 'your crew, the weather, who is flying' },
];
// time of day -> raga (prahar), from dawn round to the small hours; [from hour, name, scale (semitones), what it is for]
const RADIO_RAGAS = [
  [0, 'Darbari Kanada', [0, 2, 3, 5, 7, 8, 10], 'the deep of the night'],
  [4.5, 'Bhairav', [0, 1, 4, 5, 7, 8, 11], 'dawn'],
  [8, 'Bilawal', [0, 2, 4, 5, 7, 9, 11], 'the morning'],
  [11, 'Brindavani Sarang', [0, 2, 5, 7, 11], 'the midday heat'],
  [15, 'Multani', [0, 1, 3, 6, 7, 8, 11], 'the late afternoon'],
  [18, 'Yaman', [0, 2, 4, 6, 7, 9, 11], 'dusk, when the lamps are lit'],
  [21, 'Desh', [0, 2, 4, 5, 7, 9, 10, 11], 'the first hours of the night'],
];
const RADIO_MALHAR = [0, 'Miyan ki Malhar', [0, 2, 3, 5, 7, 9, 10, 11], 'the rains: Malhar is sung in the monsoon at any hour'];   // same shape as RADIO_RAGAS
const RADIO_TIPS = [
  'Fly actively: feel the wing through the brakes and keep it right over your head.',
  'If a side folds, lean away from it, keep a little brake on the open side, then pump the folded side out.',
  'Throw the reserve early. It needs about two seconds and a hundred metres to open.',
  'Thermals like sunny slopes, dark fields and the edges of villages. Look for birds turning.',
  'Flat-bottomed cumulus means working thermals. Fly under the darkest part of the base.',
  'Turn the way the wing lifts. If one tip rises, the thermal is on that side.',
  'Land into the wind. Flare all the way at about a metre off the ground.',
  'If the air turns rough, slow down a little and take your feet off the speed bar.',
  'Storm clouds suck you up. Keep well clear of anything tall and dark.',
  'Above five and a half thousand metres the air is thin. Carry oxygen or come down.',
  'Keep a landing field in reach at all times. Height is your only fuel.',
];
const radio = { st: 0, songT: 0, talkT: 0, line: '', lineT: 0, raga: null, rng: makeRng(9091), spoke: 0, n: 0 };

function radioPick(a) { return a[(radio.rng() * a.length) | 0]; }
function radioClock(h) { h = ((h % 24) + 24) % 24; const hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 5) * 5; return (hh % 12 || 12) + ':' + String(mm).padStart(2, '0') + (hh < 5 || hh >= 20 ? ' at night' : hh < 12 ? ' in the morning' : hh < 17 ? ' in the afternoon' : ' in the evening'); }
function radioCompass(x, z) { return ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][((Math.round(Math.atan2(x, z) / (Math.PI / 4)) % 8) + 8) % 8]; }
function radioRaga(hour, rain) {
  if (rain > 0.3) return RADIO_MALHAR;
  let r = RADIO_RAGAS[0]; for (const q of RADIO_RAGAS) if (hour >= q[0]) r = q; return r;
}
function radioSet(i) {
  radio.st = ((i % RADIO.length) + RADIO.length) % RADIO.length;
  radio.songT = 0; radio.talkT = radio.st ? 3 : 0; radio.lineT = 0; radio.line = '';
  if (typeof speechSynthesis !== 'undefined' && speechSynthesis.cancel) speechSynthesis.cancel();
  return RADIO[radio.st];
}
function radioNext() { return radioSet(radio.st + 1); }

// what the presenter says: built from the world as it is now (DOM-free, so the tests can read it)
function radioLine(st, g) {
  const S = RADIO[st], fly = g && g.state === 'flying';
  const wx = typeof env !== 'undefined' ? WEATHERS[env.wNext] : null, h = typeof env !== 'undefined' ? env.hour : 12;
  const wind = typeof WIND !== 'undefined' ? Math.hypot(WIND.x, WIND.z) * 3.6 : 0;
  const facts = [];
  if (wx) facts.push('It is ' + radioClock(h) + ', ' + wx[0].toLowerCase() + ' out there' + (wind > 2 ? ', wind from the ' + radioCompass(-WIND.x, -WIND.z) + ' at ' + Math.round(wind) + ' km/h' : ', hardly any wind') + '.');
  if (h > 10.5 && h < 16.5 && env.rain < 0.2) facts.push('The sun is up high, so the thermals are working. Good climbs over the sunny slopes.');
  if (env.rain > 0.3) facts.push('Rain over the hills. A wet wing sinks faster, so keep your speed up.');
  if (typeof storm !== 'undefined' && storm.cells.length) facts.push(storm.near >= 0 && storm.warnLevel ? 'Storm warning: a cell ' + (storm.nearD / 1000).toFixed(1) + ' km ' + storm.nearDir + ' of you. Stay out from under it.' : 'Storm cells are building somewhere in the valley. Watch the sky.');
  if (typeof feedTrending === 'function') { const tr = feedTrending(Date.now()); if (tr.length) facts.push('Trending on the Yatra feed today: ' + tr[0] + '. Photos from there get double likes.'); }
  if (typeof enc !== 'undefined' && enc.cur) facts.push({ trekker: 'Reports of a trekker stuck on a ridge. Your crew can reach them.', baraat: 'A wedding baraat is on the road below. Fly over low and wish them luck.', kites: 'Cut kites are drifting downwind. Catch them before they land.', vultures: 'Vultures circling nearby. Where they circle, there is a thermal.', rival: 'Vikram is racing today. Show him how it is done.' }[enc.cur.kind] || '');
  if (typeof xcTask === 'function') { const T = xcTask(Date.now()); if (T) facts.push('Today\'s cross-country task: ' + T.name + ', ' + (T.km).toFixed(1) + ' km. Open the phone to enter.'); }
  const tip = radioPick(RADIO_TIPS), hand = typeof FEED_HANDLES !== 'undefined' ? '@' + radioPick(FEED_HANDLES) : 'a listener';
  let s;
  if (S.id === 'akash') s = radioPick(['Akash FM, music for high places. ', 'You are listening to Akash FM. ', 'Megha here on Akash FM. ']) + radioPick(facts.length ? facts : [tip]) + (radio.rng() < 0.5 ? ' ' + tip : '');
  else if (S.id === 'raga') { const R = radio.raga || radioRaga(h, env.rain); s = (radio.n ? 'That was Raag ' + R[1] + ', a raga for ' + R[3] + '. ' : 'Raga Radio, with Pandit Rao. ') + radioPick(facts.length ? facts : [tip]); }
  else if (S.id === 'monsoon') s = radioPick(['Monsoon Beats! DJ Baarish in the house. ', 'Yeh hai Monsoon Beats! ', 'Turn it up, pilots! ']) + radioPick(['This one goes out from ' + hand + ' to everyone in the air today.', 'Shout-out to ' + hand + ', flying high!']) + ' ' + radioPick(facts.length ? facts : [tip]);
  else {   // crew channel: who talks depends on what is going on
    const cd = typeof crew !== 'undefined' && crew.on && g ? Math.hypot(crew.px - g.px, crew.pz - g.pz) : -1;
    const lines = [];
    if (cd >= 0) lines.push('Dorje: ' + (cd < 400 ? 'I can see you from the jeep, looking good!' : 'I am ' + (cd / 1000).toFixed(1) + ' km away on the road. Land wherever you like, I will find you.'));
    lines.push('Tara: ' + tip);
    if (!(typeof enc !== 'undefined' && enc.cur && enc.cur.kind === 'rival')) lines.push('Vikram: ' + radioPick(['Saw you scratching low back there. Need lessons?', 'I topped out at base an hour ago. Where were you?', 'One day you will catch me. Not today.', 'Race you to the next town? Just kidding. Or am I?']));
    if (facts.length) lines.push('Dorje: ' + radioPick(facts));
    s = radioPick(lines);
  }
  void fly;
  return s.trim();
}

// ---- sound: each station's music, called from audioScene in place of the region's music (audio.js) ----
function radioVoice() {
  if (typeof speechSynthesis === 'undefined' || !speechSynthesis.getVoices) return null;
  const vs = speechSynthesis.getVoices().filter(v => v.localService && /^en/i.test(v.lang));   // on-device voices only
  return vs.find(v => /en[-_]IN/i.test(v.lang)) || vs.find(v => /en[-_]GB/i.test(v.lang)) || vs[0] || null;
}
function radioSay(text) {
  radio.line = RADIO[radio.st].name + ' · ' + text; radio.lineT = 9;
  const L = typeof logbook !== 'undefined' ? logbook : null, v = (!L || L.radioVoice !== false) && audio.on ? radioVoice() : null;
  if (v && typeof SpeechSynthesisUtterance !== 'undefined') {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = RADIO[radio.st].id === 'monsoon' ? 1.08 : 0.98; u.volume = 0.9;
    speechSynthesis.speak(u); radio.spoke++;
  }
}
function radioStep(g, dt, t) {
  const S = RADIO[radio.st]; if (!S || S.id === 'off') return;
  radio.lineT = Math.max(0, radio.lineT - dt);
  // talk between songs
  radio.songT -= dt;
  if (radio.songT <= 0) {
    radio.talkT -= dt;
    if (radio.talkT <= 0) {
      radioSay(radioLine(radio.st, g)); radio.n++;
      radio.raga = radioRaga(env.hour, env.rain);
      radio.songT = S.id === 'crew' ? 22 + radio.rng() * 18 : 70 + radio.rng() * 40; radio.talkT = 7;
      if (S.id === 'crew') { noiseHit(t, 0.12, 0.03, 1800, 1200); noiseHit(t + 0.15, 0.08, 0.02, 1600, 1100); }   // the squelch
    }
  }
  if (S.id === 'crew') { if (radio.rng() < dt * 0.15) noiseHit(t, 0.4 + radio.rng() * 0.5, 0.006, 1500, 800); return; }   // a little static between calls
  const R = radio.raga || radioRaga(env.hour, env.rain);
  if (!mus.on) return;
  // the band (audio.js) plays each station's music, quietly under the presenter
  bandRun(t, S.id === 'akash' ? { lead: 'flute', raag: R[1], bpm: 54, tala: '', go: 1 } : S.id === 'raga' ? { lead: 'sitar', raag: R[1], bpm: 88, tala: 'teental', go: 1 } : { lead: 'beats', raag: env.rain > 0.3 ? 'Miyan ki Malhar' : 'Desh', bpm: 96, go: 1 });
}
