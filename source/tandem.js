// ---- tandem joyrides: paying passengers off Billing, the way most visitors first fly in Bir ----
// Pick a passenger on the phone's Tandem app and you start just off Billing launch together, on the tandem wing: a bigger,
// heavier glider with a passenger seat in front, that trims a little faster (about 40 km/h), sinks a little more and
// turns more slowly than a solo wing. Each passenger wants something: a gentle first flight, steep turns, the sights,
// or a long flight. How they feel is worked out from what the flight does to them: the bank (steep turns press you into
// the seat; a long steep spiral makes people sick), rough air, rain, a collapse, climbs, the sights and the landing.
// Land in the Bir field to be paid; a happy passenger tips. DOM-free (runs in node for tests).
const TANDEM_NAMES = ['Aarav', 'Priya', 'Rohan', 'Ananya', 'Kabir', 'Meera', 'Arjun', 'Ishita', 'Vikas', 'Sneha', 'Farhan', 'Zoya', 'Harpreet', 'Lakshmi',
  'Tenzin', 'Neha', 'Rahul', 'Sana', 'Aditya', 'Kavya', 'Imran', 'Pooja', 'Siddharth', 'Divya', 'Joseph', 'Nandini', 'Gurpreet', 'Ayesha'];
const TANDEM_FROM = ['Delhi', 'Mumbai', 'Pune', 'Chandigarh', 'Bengaluru', 'Kolkata', 'Jaipur', 'Lucknow', 'Chennai', 'Hyderabad', 'Ahmedabad', 'Amritsar',
  'Shimla', 'Dehradun', 'Kochi', 'Indore', 'Guwahati', 'Bhopal'];
// comfort: the bank (degrees) they are happy with; sick: how quickly a sustained steep turn gets to them
const PAX = {
  calm:   { icon: '😌', name: 'First flight', want: 'Gentle turns (under 20°) and a soft landing in the field', comfort: 20, sick: 1.6, fare: 70 },
  thrill: { icon: '🤩', name: 'Thrill-seeker', want: 'Three steep turns (over 25° for 3 s) and a 150 m climb', comfort: 34, sick: 0.55, fare: 90 },
  views:  { icon: '📸', name: 'Sightseer', want: 'Fly past two of today\'s sights, and a photo (P) near one', comfort: 25, sick: 1.0, fare: 80 },
  long:   { icon: '⏱', name: 'Long flight', want: 'Twelve minutes in the air: find a thermal and stay up', comfort: 25, sick: 1.0, fare: 110 },
};
const PAX_KEYS = Object.keys(PAX);
const TANDEM_LINES = {
  calm:   { go: 'My heart is racing… but oh, the valley is so beautiful!', steep: 'Not so steep, please!', climb: 'We are going up? Without an engine?', sight: 'Look, there is {s}!', bored: '', soft: 'That was magical. Thank you so much!' },
  thrill: { go: 'Let\'s go! Show me what this wing can do!', steep: 'Woohoo! Again, again!', climb: 'Up, up, up, like an eagle!', sight: 'Nice, {s}. Now turn harder!', bored: 'Is this a bus ride? Turn harder!', soft: 'Best thing I have ever done!' },
  views:  { go: 'Can we see the sights from up here?', steep: 'Steady, I am trying to take pictures!', climb: 'The whole valley is opening up!', sight: 'There, {s}! Take our picture, press P!', bored: 'Where are the sights? Can we fly over one?', soft: 'My phone is full of photos. Wonderful!' },
  long:   { go: 'I booked the long one: keep us up as long as you can!', steep: 'Easy, easy!', climb: 'A thermal! Stay in it!', sight: 'That is {s} down there!', bored: 'Are we going down already?', soft: 'What a long, lovely flight!' },
};
const TANDEM_TIP = [0, 0, 10, 25, 45, 70];   // tip by stars
const TANDEM_MIN_LONG = 720, TANDEM_MIN_CALM = 240;
const tandem = { on: false, pax: null, t: 0, fear: 0, sick: 0, joy: 0, seen: {}, nSeen: 0, steep: 0, steepT: 0, y0: 0, ymax: 0, low: 0, photos: 0, photoNear: 0,
  collapses: 0, sights: [], line: null, lineT: 0, said: {}, quietT: 0, out: [], hint: '', result: null, sickSaid: false };

// today's three passengers on the board at Billing: the same all day, a new three after each flight
function tandemBoard(day, n) {
  const rng = makeRng(day * 7907 + n * 131 + 5), out = [], used = {};
  for (let i = 0; i < 3; i++) {
    let name; do name = TANDEM_NAMES[(rng() * TANDEM_NAMES.length) | 0]; while (used[name]); used[name] = 1;
    const type = PAX_KEYS[(rng() * PAX_KEYS.length) | 0];
    out.push({ name, from: TANDEM_FROM[(rng() * TANDEM_FROM.length) | 0], type, fare: PAX[type].fare, jacket: [0.3 + rng() * 0.6, 0.2 + rng() * 0.6, 0.2 + rng() * 0.7] });
  }
  return out;
}
function tandemSay(text) { if (!text) return; tandem.line = ['🧑 ' + tandem.pax.name, text, 'pax']; tandem.lineT = Math.max(4.5, text.length * 0.065); tandem.quietT = 0; }
function tandemOnce(key, text) { if (tandem.said[key]) return; tandem.said[key] = 1; tandemSay(text); }

// off Billing launch together, on the tandem wing. sights: [{ name, x, z }] (today's XC turnpoints)
function tandemBegin(gp, pax, sights) {
  Object.assign(tandem, { on: true, pax, t: 0, fear: 0, sick: 0, joy: 0, seen: {}, nSeen: 0, steep: 0, steepT: 0, photos: 0, photoNear: 0, collapses: 0, sights: sights || [],
    said: {}, quietT: 0, out: [], hint: '', result: null, sickSaid: false, line: null, lineT: 0 });
  gp.wc = null; gp.arcade = false; gp.noCruise = true; gp.tandem = true; gp.cruiseV = 0; gp.boost = 0; gp.dive = 0; gp.updraft = 0;
  gp.px = LAUNCH.x; gp.pz = LAUNCH.z + 60; gp.py = Math.max(terrainHeight(LAUNCH.x, LAUNCH.z), terrainHeight(gp.px, gp.pz)) + 40; gp.heading = 0;
  gp.roll = gp.rollRate = gp.pitch = gp.pitchRate = 0; gp.airspeed = 11.1; gp.vy = 0; gp.state = 'flying'; gp.veh = 0;
  tandem.y0 = tandem.ymax = tandem.low = gp.py;
  tandemSay(TANDEM_LINES[pax.type].go);
}
function tandemStop(gp) {
  if (!tandem.on) return;
  tandem.on = false; tandem.hint = ''; tandem.line = null;
  if (gp) { gp.tandem = false; gp.arcade = true; gp.noCruise = false; }
}
// every frame of a tandem flight. air: { gust (0..2.4), rain (0..1), turb (wing trouble's rough air) }
function tandemStep(gp, dt, air) {
  if (!tandem.on) return;
  const P = tandem.pax, T = PAX[P.type], L = TANDEM_LINES[P.type];
  if (tandem.lineT > 0) tandem.lineT -= dt;
  if (gp.arcade || gp.state === 'vehicle' || worldOf(gp.px, gp.pz) !== 0) { tandem.out.push('tandem:abandon'); tandemStop(gp); return; }
  if (gp.state === 'landed' || gp.state === 'crashed' || gp.state === 'walking') { tandem.result = tandemScore(gp); tandem.out.push('tandem:done'); tandemStop(gp); return; }
  if (gp.state !== 'flying') return;
  tandem.t += dt; tandem.quietT += dt;
  const bank = Math.abs(gp.roll) / DEG, load = 1 / Math.max(0.35, Math.cos(gp.roll));
  // fear: banking past what they are happy with, rough air, rain, a wing folding; it eases off in smooth air
  const over = Math.max(0, bank - T.comfort);
  tandem.fear += (over * (P.type === 'thrill' ? 0.4 : 1.4) + (air.gust > 1.2 ? (air.gust - 1.2) * 6 : 0) + (air.turb || 0) * 4 + air.rain * 5) * dt;
  if (gp.wt && gp.wt.col && gp.wt.col.t < dt * 1.5) { tandem.fear += P.type === 'thrill' ? 12 : 35; tandem.collapses++; tandemOnce('col' + tandem.collapses, P.type === 'thrill' ? 'Whoa! Is it meant to do that?!' : 'Aaaah! What was that?!'); }
  tandem.fear = Math.max(0, Math.min(100, tandem.fear - (over ? 0 : 3.5 * dt)));
  // sickness: a long steep turn (high load) builds it; it fades only slowly
  tandem.sick = Math.max(0, Math.min(100, tandem.sick + Math.max(0, load - 1.12) * T.sick * 55 * dt + (gp.ears > 0.5 ? 0.6 * dt : 0) - 0.35 * dt));
  if (over > 6 && tandem.fear > 25) tandemOnce('steep' + Math.floor(tandem.t / 40), L.steep);
  if (tandem.sick > 60 && !tandem.sickSaid) { tandem.sickSaid = true; tandemSay('I… I do not feel very well. Can we fly straight?'); }
  if (tandem.sick >= 100) tandemOnce('sick', '🤢 I am going to be sick… please, land now!');
  if (air.rain > 0.4) tandemOnce('rain', 'It is raining on us… should we land?');
  // steep turns, for the thrill-seeker: over 25 degrees for 3 s counts as one
  if (bank > 25) { tandem.steepT += dt; if (tandem.steepT >= 3 && tandem.steepT - dt < 3) { tandem.steep++; tandem.joy += P.type === 'thrill' ? 14 : 0; if (P.type === 'thrill') tandemSay(L.steep); } }
  else tandem.steepT = 0;
  // climbing in a thermal, the sights below
  tandem.low = Math.min(tandem.low, gp.py);
  if (gp.py > tandem.ymax) { tandem.joy += (gp.py - tandem.ymax) * (P.type === 'long' || P.type === 'thrill' ? 0.12 : 0.06); tandem.ymax = gp.py; }
  if (gp.vy > 1.2 && tandem.t > 20) tandemOnce('climb', L.climb);
  for (const s of tandem.sights) if (!tandem.seen[s.name] && Math.hypot(gp.px - s.x, gp.pz - s.z) < 500) {
    tandem.seen[s.name] = 1; tandem.nSeen++; tandem.joy += P.type === 'views' ? 18 : 6; tandemSay(L.sight.replace('{s}', s.name));
  }
  if (tandem.quietT > 75 && L.bored && !tandemGoal(gp)) tandemSay(L.bored);
  tandem.joy = Math.min(100, tandem.joy);
  tandem.hint = tandemHint(gp);
}
// a photo taken in flight: near a sight, the sightseer is delighted
function tandemPhoto(gp) {
  if (!tandem.on || gp.state !== 'flying') return;
  tandem.photos++;
  const near = tandem.sights.some(s => Math.hypot(gp.px - s.x, gp.pz - s.z) < 700);
  if (near) { tandem.photoNear++; if (tandem.pax.type === 'views') { tandem.joy = Math.min(100, tandem.joy + 15); tandemOnce('photo' + tandem.photoNear, 'Perfect! Send me that one!'); } }
}
// has the passenger had what they came for?
function tandemGoal(gp) {
  const P = tandem.pax.type;
  if (P === 'calm') return tandem.t >= TANDEM_MIN_CALM && tandem.fear < 40;
  if (P === 'thrill') return tandem.steep >= 3 && tandem.ymax - tandem.low >= 150;
  if (P === 'views') return tandem.nSeen >= 2 && tandem.photoNear >= 1;
  return tandem.t >= TANDEM_MIN_LONG;
}
function tandemHint(gp) {
  const P = tandem.pax, T = PAX[P.type], d = Math.hypot(FIELD.x - gp.px, FIELD.z - gp.pz);
  const mood = tandem.sick >= 60 ? '🤢' : tandem.fear >= 50 ? '😨' : tandem.joy >= 50 ? '😄' : '🙂';
  const prog = P.type === 'calm' ? Math.floor(tandem.t / 60) + ' / ' + TANDEM_MIN_CALM / 60 + ' min'
    : P.type === 'thrill' ? tandem.steep + ' / 3 steep turns · +' + Math.round(tandem.ymax - tandem.low) + ' / 150 m'
    : P.type === 'views' ? tandem.nSeen + ' / 2 sights · ' + Math.min(1, tandem.photoNear) + ' / 1 photo'
    : Math.floor(tandem.t / 60) + ' / ' + TANDEM_MIN_LONG / 60 + ' min';
  return '👥 ' + T.icon + ' ' + P.name + ' ' + mood + ' · ' + prog + (tandemGoal(gp) ? ' ✓ · land in the Bir field' : '') + ' · field ' + (d / 1000).toFixed(1) + ' km';
}
// the verdict once you are down: stars, the fare and the tip, and a line for each thing that counted
function tandemScore(gp) {
  const P = tandem.pax, inField = Math.hypot(gp.px - FIELD.x, gp.pz - FIELD.z) < FIELD_R, crashed = gp.state === 'crashed', vs = gp.landVS || 0;
  const lines = [];
  if (crashed) { lines.push('💥 A hard landing: ' + vs.toFixed(1) + ' m/s. Your passenger is shaken and will not pay.'); return { stars: 0, fare: 0, tip: 0, lines, goal: false }; }
  let stars = 2;
  const goal = tandemGoal(gp);
  if (goal) { stars++; lines.push('✓ ' + PAX[P.type].want); } else lines.push('✗ Not what they came for: ' + PAX[P.type].want.toLowerCase());
  if (inField && vs < 2.5) { stars++; lines.push('✓ A soft landing in the Bir field (' + vs.toFixed(1) + ' m/s)'); }
  else if (inField) lines.push('A firm landing in the field (' + vs.toFixed(1) + ' m/s)');
  else { stars--; lines.push('✗ Landed outside the field: a long walk with the wing'); }
  if (tandem.joy >= 45) { stars++; lines.push('😄 They loved it'); }
  if (tandem.fear >= 60) { stars--; lines.push('😨 They were scared for much of it'); }
  if (tandem.sick >= 100) { stars = Math.min(stars, 1); lines.push('🤢 They were sick: keep the turns gentle'); }
  else if (tandem.sick >= 60) { stars--; lines.push('😵 They felt queasy in the steep turns'); }
  stars = Math.max(0, Math.min(5, stars));
  const fare = inField ? P.fare : Math.round(P.fare * 0.6), tip = TANDEM_TIP[stars];
  return { stars, fare, tip, lines, goal };
}
// the passenger in the front seat: a pod, a jacket in their colour and a white helmet, just ahead of the pilot
function writeTandem(gp, k) {
  if (!tandem.on || !tandem.pax || gp.state === 'walking' || gp.state === 'vehicle') return k;
  const fx = Math.sin(gp.heading), fz = Math.cos(gp.heading), c = tandem.pax.jacket, x = gp.px + fx * 0.75, z = gp.pz + fz * 0.75, y = gp.py - 0.25;
  putSolid(x - fx * 0.45, y, z - fz * 0.45, x + fx * 0.5, y - 0.12, z + fz * 0.5, 0.28, 0.22, 2.4, 0.9, 0, 0.18, 0.2, 0.24, 0.5, 0);   // seat
  sitter(x, y, z, gp.heading, c, 1);   // in their jacket and a white helmet
  return k;
}
