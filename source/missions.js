// ---- missions: start conditions, goals, scoring. DOM-free (runs in node for tests). ----
// Each mission sets wind + start, then missionStep() tracks stats until it ends,
// and missionScore() turns the result into stars, points and debrief lines.

function strongestThermal() {
  let best = THERMALS[0];
  for (let i = 1; i < THERMALS.length; i++) {
    const t = THERMALS[i];
    if (t.top > 2500 && t.str > best.str) best = t;
  }
  return best;
}

const MISSIONS = [
  {
    id: 'first-hop',
    title: 'First Hop',
    tag: 'Level 1 · Sled ride',
    brief: 'Inflate on the Billing meadow, run, and glide down to the landing field at Bir (the orange windsock, straight north). ' +
      'Hold W to inflate and launch. Steer with A / D. Over the field, hold S and W together to flare just before touchdown.',
    goals: ['Land inside the field', 'Touch down softer than 2.5 m/s', 'Stop within 60 m of the field centre'],
    timeLimit: 600,
    wind: { x: 0, z: -1.2 },
    start: { air: false },
  },
  {
    id: 'spot-landing',
    title: 'Spot Landing',
    tag: 'Level 2 · Accuracy',
    brief: 'You start on final, 250 m above the field — far too high to glide straight in. Lose the extra height with S-turns and brakes, ' +
      'then put the pod down on the bullseye. The wind changes every attempt: watch the windsock and land into it.',
    goals: ['Land inside the field', 'Within 25 m of the bullseye', 'Within 8 m and softer than 2 m/s'],
    timeLimit: 300,
    windVariants: [{ x: 0, z: -1.2 }, { x: 1.4, z: -0.6 }, { x: -1.1, z: -1.6 }, { x: 0.5, z: -2.6 }],
    start: { air: true, x: FIELD.x, dz: -1250, agl: 250, heading: 0 },
  },
  {
    id: 'read-the-sky',
    title: 'Read the Sky',
    tag: 'Level 3 · Thermalling',
    brief: 'No vario will help you here. Find the rising air by what the valley shows you: vultures circling, dust lifting off the fields, ' +
      'smoke from the flares bending into a column. Fly to it, turn tight circles in the core, and climb.',
    goals: ['Climb 300 m above your start', 'Climb 450 m', 'Climb 600 m'],
    timeLimit: 360,
    wind: { x: 0, z: -1.2 },
    start: { air: true, thermal: true, dz: -650, minAgl: 380, y: 1900, heading: 0 },
  },
  {
    id: 'accuracy-league',
    title: 'Accuracy League',
    tag: 'Level 4 · Five rounds',
    brief: 'A season of five rounds at the Bir field against seven club pilots. Each round you start 200 m up on final: put the first point ' +
      'of contact on the dead centre. Scored like real accuracy, in centimetres from the 2 cm disc, lowest total wins. ' +
      'A fall (down faster than 2.5 m/s, or over 25 km/h across the grass) or a landing outside the 10 m circle scores 1000 cm.',
    goals: ['Land within the 10 m circle', 'Within 3 m (300 cm)', 'Within 50 cm, on your feet'],
    timeLimit: 300,
    windVariants: [{ x: 0, z: -1.6 }, { x: 0.9, z: -1.2 }, { x: -0.6, z: -2.4 }, { x: 0.3, z: -0.8 }, { x: -1.2, z: -1.4 }],
    start: { air: true, x: FIELD.x, dz: -900, agl: 200, heading: 0 },
  },
  {
    id: 'style',
    title: 'Style Programme',
    tag: 'Level 5 · Acro over the field',
    brief: 'A style wing and 650 m of air over the field. Fly a programme the judges will enjoy: wingovers (swing hard A, D, A, D), ' +
      'full 360s, a spiral dive (bank past 45° and hold it round) and big ears (Space) for 5 s. Then land on the target. ' +
      'Marked out of 100: technical 40, choreography 30 (variety, no long gaps), landing 30.',
    goals: ['40 points', '60 points', '80 points'],
    timeLimit: 300,
    wind: { x: 0, z: -1.2 },
    start: { air: true, x: FIELD.x, dz: -350, agl: 650, heading: 0, acro: true },
  },
];

const missionState = { t: 0, startY: 0, maxY: 0, done: false, reason: '', attempt: 0 };

function missionStart(m, g, ms, attempt) {
  ms.attempt = attempt || 0;
  if (m.windVariants) {
    const w = m.windVariants[ms.attempt % m.windVariants.length];
    WIND.x = w.x; WIND.z = w.z;
  } else { WIND.x = m.wind.x; WIND.z = m.wind.z; }
  gliderReset(g);
  const s = m.start;
  if (s.air) {
    let x = s.x, z;
    if (s.thermal) { const t = strongestThermal(); x = t.x; z = t.z + s.dz; }
    else z = FIELD.z + s.dz;
    const ground = terrainHeight(x, z);
    let y = s.agl !== undefined ? terrainHeight(FIELD.x, FIELD.z) + s.agl : s.y;
    if (s.minAgl && y < ground + s.minAgl) y = ground + s.minAgl;
    g.px = x; g.pz = z; g.py = y;
    g.heading = s.heading; g.state = 'flying'; g.inflation = 1;
    g.airspeed = 10.5; g.message = '';
    g.acro = !!s.acro;
  }
  ms.style = m.id === 'style' ? styleNew() : null; ms.acc = null;
  ms.t = 0; ms.startY = g.py; ms.maxY = g.py; ms.done = false; ms.reason = '';
}

// returns true once the mission has ended (landed, crashed, out of time)
function missionStep(m, g, ms, dt) {
  if (ms.done) return true;
  if (g.state === 'flying' || g.state === 'inflating') ms.t += dt;
  if (g.py > ms.maxY) ms.maxY = g.py;
  if (ms.style) styleTrack(g, ms.style, dt);
  if (g.state === 'landed' || g.state === 'crashed') { ms.done = true; ms.reason = g.state; }
  else if (ms.t >= m.timeLimit) { ms.done = true; ms.reason = 'time'; }
  return ms.done;
}

// live one-line objective for the HUD (string building only on demand)
function missionHint(m, g, ms) {
  const left = Math.max(0, m.timeLimit - ms.t);
  const clock = Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0');
  if (m.id === 'style' && ms.style) { const c = styleScore(g, ms.style).counts; return 'Wingovers ' + c.wingover + ' · 360s ' + c['360'] + ' · spirals ' + c.spiral + ' · ears ' + c.ears + '      ' + clock; }
  if (m.id === 'accuracy-league') { const d = Math.hypot(g.px - FIELD.x, g.pz - FIELD.z); return 'Dead centre ' + (d > 1000 ? (d / 1000).toFixed(1) + ' km' : d.toFixed(d < 20 ? 1 : 0) + ' m') + '      ' + clock; }
  if (m.id === 'read-the-sky') return 'Climb  +' + Math.max(0, ms.maxY - ms.startY).toFixed(0) + ' m  /  300 · 450 · 600      ' + clock;
  const d = Math.hypot(g.px - FIELD.x, g.pz - FIELD.z);
  return 'Field ' + (d > 1000 ? (d / 1000).toFixed(1) + ' km' : d.toFixed(0) + ' m') + '      ' + clock;
}

function missionScore(m, g, ms) {
  const dist = Math.hypot(g.px - FIELD.x, g.pz - FIELD.z);
  const landed = g.state === 'landed';
  const inField = landed && dist < FIELD_R;
  const vs = g.landVS || 0;
  const lines = [];
  let stars = 0, points = 0;
  if (g.treeDown) lines.push(ms.reason === 'crashed' ? 'Came down in a pine, and hurt: slow right down and brace (S) if a tree landing cannot be avoided.' : 'Came down in a pine. You waited for the rope: the right call.');
  if (ms.reason === 'crashed') lines.push('Crashed at ' + vs.toFixed(1) + ' m/s — anything over 5 m/s ends the flight.');
  if (m.id === 'first-hop') {
    if (inField) { stars = 1; if (vs < 2.5) stars = 2; if (vs < 2.5 && dist < 60) stars = 3; }
    if (landed) points = Math.round((inField ? 500 : 100) + Math.max(0, 300 - dist) + Math.max(0, 5 - vs) * 40);
    if (landed) lines.push((inField ? 'Landed in the field' : 'Landed outside the field') + ', ' + dist.toFixed(0) + ' m from centre.');
    if (landed) lines.push('Touchdown ' + vs.toFixed(2) + ' m/s.');
    if (ms.reason === 'time') lines.push('Out of time.');
  } else if (m.id === 'spot-landing') {
    if (inField) { stars = 1; if (dist < 25) stars = 2; if (dist < 8 && vs < 2) stars = 3; }
    if (landed) points = Math.round((inField ? 300 : 0) + Math.max(0, 100 - dist) * 6 + Math.max(0, 5 - vs) * 30);
    if (landed) lines.push(dist.toFixed(1) + ' m from the bullseye, touchdown ' + vs.toFixed(2) + ' m/s.');
    lines.push('Wind: ' + Math.hypot(WIND.x, WIND.z).toFixed(1) + ' m/s from the ' + windFrom() + '.');
    if (ms.reason === 'time') lines.push('Out of time.');
  } else if (m.id === 'accuracy-league') {
    const cm = accCm(g);
    stars = cm < ACC.cap ? 1 : 0; if (cm <= 300) stars = 2; if (cm <= 50) stars = 3;
    points = Math.round((ACC.cap - cm) * 1.5);
    lines.push(cm === 0 ? 'DEAD CENTRE! 0 cm.' : cm >= ACC.cap ? (landed && (vs > 2.5 || (g.landGS || 0) > ACC_RUN) ? 'A fall: ' + ACC.cap + ' cm. Flare to a stop on your feet.' : ACC.cap + ' cm: outside the 10 m circle.') : cm + ' cm from the dead centre.');
    if (!ms.acc && typeof logbook !== 'undefined' && logbook) ms.acc = accRound(logbook, cm);
    if (ms.acc) {
      const A = ms.acc;
      lines.push((A.final ? 'Season ' + A.season + ' final: ' : 'Round ' + A.round + ' of ' + ACC.rounds + ': ') + 'you are ' + ordinal(A.place) + ' of ' + A.table.length + '.');
      lines.push(A.table.slice(0, 4).map((p, k) => (k + 1) + '. ' + p.name + ' ' + p.cm).join(' · ') + ' (cm)');
    }
    lines.push('Wind: ' + Math.hypot(WIND.x, WIND.z).toFixed(1) + ' m/s from the ' + windFrom() + '.');
    if (ms.reason === 'time') lines.push('Out of time.');
  } else if (m.id === 'style') {
    const S = styleScore(g, ms.style || styleNew());
    stars = S.total >= 80 ? 3 : S.total >= 60 ? 2 : S.total >= 40 ? 1 : 0;
    points = S.total * 10;
    lines.push('Technical ' + S.tech + '/40 · choreography ' + S.chor + '/30 · landing ' + S.land + '/30 = ' + S.total);
    const pl = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
    lines.push(pl(S.counts.wingover, 'wingover') + ' · ' + pl(S.counts['360'], '360') + ' · ' + pl(S.counts.spiral, 'spiral') + ' · ' + (S.counts.ears ? 'big ears' : 'no big ears'));
    if (landed) lines.push(S.d.toFixed(1) + ' m from the target, touchdown ' + vs.toFixed(2) + ' m/s.');
    if (ms.reason === 'time') lines.push('Out of time.');
  } else if (m.id === 'read-the-sky') {
    const gain = ms.maxY - ms.startY;
    stars = gain >= 600 ? 3 : gain >= 450 ? 2 : gain >= 300 ? 1 : 0;
    if (ms.reason === 'crashed') stars = Math.min(stars, 1);
    points = Math.round(Math.max(0, gain) * 2 + (ms.reason !== 'crashed' ? 200 : 0));
    lines.push('Best climb: +' + gain.toFixed(0) + ' m in ' + ms.t.toFixed(0) + ' s.');
  }
  return { stars, points, lines };
}

function ordinal(n) { return n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'); }
function windFrom() {
  // wind vector points where the air goes; report where it comes from
  const a = Math.atan2(-WIND.x, -WIND.z) / DEG; // 0 = from north (+z)
  const names = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  return names[((Math.round(a / 45) % 8) + 8) % 8];
}
