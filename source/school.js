// ---- flight school: Tara's seven lessons on the real wing, off Billing and over the Bir valley ----
// The order real schools teach in: a forward launch and a straight glide, turns, speed control (the speed bar, big ears,
// and the order to use them in), a first thermal, the landing circuit (downwind, base, final into wind, then the flare),
// collapse recovery high over the valley, and ridge soaring on the Billing face. Tara talks you through each lesson a step at a time on the radio, and
// every step is checked from the flight itself. Pass a lesson for one to three stars and the next one opens; pass all
// seven for Tara's school certificate. It is a game award: real pilots learn with a certified school and instructor.
// No lessons in the dark, in rain or with a storm close. DOM-free (runs in node for the tests).
const SCHOOL_TARA = '👩‍✈️ Tara';
const SCHOOL_CERT_COINS = 100;
const school = { on: false, i: -1, si: 0, phase: '', t: 0, v: null, f: null, th: -1, line: null, lineT: 0, said: {}, hint: '', out: [], result: null, madeWt: false, tr: null, windWas: null };

const schoolAng = a => { a %= 2 * Math.PI; if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a; };
const schoolBearing = (gp, x, z) => Math.atan2(x - gp.px, z - gp.pz);
const schoolVario = gp => (gp.vy >= 0 ? '+' : '−') + Math.abs(gp.vy).toFixed(1) + ' m/s';
const schoolOverField = gp => Math.round(gp.py - 1.2 - terrainHeight(FIELD.x, FIELD.z));
// Bir's circuit is left-hand, on the west side: the fields east of the landing have a thermal that would hold you up on
// the downwind leg. Downwind south past the field, base east, final north into the breeze; turn base once the field
// centre is a little behind your left shoulder
const SCHOOL_DW = FIELD.x - 300, SCHOOL_BASE_Z = FIELD.z - 350;
const schoolBaseNow = gp => schoolAng(schoolBearing(gp, FIELD.x, FIELD.z) - gp.heading) < -135 * DEG;
function schoolSay(text) { if (!text) return; school.line = [SCHOOL_TARA, text, 'tara']; school.lineT = Math.max(5, text.length * 0.065); }
function schoolOnce(key, text) { if (school.said[key]) return; school.said[key] = 1; schoolSay(text); }
// a collapse step of the drill: Tara folds the wing after a few seconds of calm flight, the step ends when it flies again
function schoolCollapse(gp, dt, v, f, type, side, amt) {
  const w = gp.wt; if (!w) return false;
  if (!v.go) {
    if (gp.py - terrainHeight(gp.px, gp.pz) < 250) { schoolEnd(gp, false, 'Too low for the drill now. Land in the field, and we go again from higher up.'); return false; }
    if (v.t > 3.5 && !wtBusy(gp) && !w.res) { troubleCollapse(gp, type, side, amt); v.go = true; }
    return false;
  }
  if (w.col && w.col.spiral) f.spiral = true;
  if (w.stall) f.stall = true;
  return !wtBusy(gp) && !w.res;
}

// ---- lesson 7, ridge soaring: a steady north breeze, held at 5 m/s (18 km/h), blows straight at the Billing face and
// has to go up it (physics.js ridgeAir). The beat runs along the face between two smoke markers, ~300 m out from the
// crest where the lift band is best. The rules are the ones taught everywhere (DHV, USHPA, the Irish HPA): turn away
// from the hill, never toward it; and when two pilots meet on a ridge, the one with the ridge on the right holds the
// line while the other moves out and gives way ----
const SCHOOL_RIDGE = { wind: 5, z: -300, xW: -1700, xE: -700, x0: -1300, up: 30, pema: 9 };
const schoolCrestMemo = {};
function schoolCrest(x) {   // the top of the Billing ridge at this x (it runs east-west, about 600 m south of launch)
  const key = Math.round(x / 50);
  if (schoolCrestMemo[key] === undefined) { let c = -1e9; for (let z = -1000; z <= 0; z += 20) c = Math.max(c, terrainHeight(key * 50, z)); schoolCrestMemo[key] = c; }
  return schoolCrestMemo[key];
}
// heading on the beat: pointed into the wind (north) just enough that the breeze does not carry you onto the slope
const schoolCrab = east => (east ? 1 : -1) * (0.5 * Math.PI - Math.asin(Math.min(0.9, SCHOOL_RIDGE.wind / 10.5)));
// the turn round at the end of a beat: did it swing through north (out over the valley, away from the hill) or through
// south (toward the hill)? Counted from the marker; done once the wing points back along the ridge
function schoolBeatEnd(gp, v, f, east) {
  if (!v.end) { if (east ? gp.px < SCHOOL_RIDGE.xE - 60 : gp.px > SCHOOL_RIDGE.xW + 60) return false; v.end = true; v.cmin = 1; }
  v.cmin = Math.min(v.cmin, Math.cos(gp.heading));
  if (v.cmin < -0.6 && !v.bad) {
    v.bad = true; f.toward = (f.toward || 0) + 1;
    schoolSay('Not toward the hill! Turn away from the slope, out over the valley: the wind would carry you into it.');
  }
  return east ? Math.sin(gp.heading) < -0.6 : Math.sin(gp.heading) > 0.6;
}
// Pema flies the beat the other way, the ridge on the right: holds the line and the height, and flies on after passing
function schoolPemaMove(gp, dt) {
  const T = school.tr; if (!T) return;
  T.x += SCHOOL_RIDGE.pema * dt;
  if (!T.passed) T.y += Math.max(-0.5, Math.min(0.5, gp.py - T.y)) * dt;
  if (T.x - gp.px > 1500) school.tr = null;
}
function schoolPema(gp, dt, v, f) {
  if (!school.tr) { school.tr = { x: gp.px - 480, z: gp.pz, y: gp.py, h: Math.atan2(SCHOOL_RIDGE.pema, SCHOOL_RIDGE.wind), roll: 0, passed: false }; f.sep = 1e9; }
  const T = school.tr, dx = T.x - gp.px, lat = gp.pz - T.z, d = Math.hypot(dx, gp.py - T.y, lat);
  f.sep = Math.min(f.sep, d);
  if (d < 10) { schoolEnd(gp, false, 'You flew into Pema. A mid-air is the worst thing that can happen up there: with the ridge on your left, you move out and give way.'); return false; }
  if (!T.passed && d < 260 && lat < 25) schoolOnce('give', 'Move out! Turn right (D), away from the ridge. Pema has the ridge on the right and holds the line.');
  if (!T.passed && dx > 0) { T.passed = true; f.gaveWay = lat > 25; f.hillSide = lat < -10; }
  return (T.passed && dx > 40) || v.t > 90;
}

// each lesson: where it starts, Tara's steps (what she says, the HUD hint, and the check that ends the step), what she watches
// all lesson long, how it is graded ([ok, said if ok, said if not, weight]: +1 a star if ok; -1 a star off if not) and her last word
const SCHOOL = [
  { id: 'launch', icon: '🛫', title: 'First launch', learn: 'A forward launch off Billing, a straight glide and two gentle turns', coins: 20, start: 'ground',
    outro: 'Shabash! That is how every flight starts: a committed run, a calm glide, and turns you chose to make. Fly on, or land in the Bir field.',
    steps: [
      { say: 'Namaste! I am Tara. Your wing is laid out behind you and the valley is in front. Hold W and run, and keep running until your feet leave the ground.',
        hint: () => 'Hold W and run until you lift off',
        tick: gp => gp.state === 'flying' },
      { say: 'You are flying! Hands up, eyes on the horizon. Fly straight out from the hill and keep the wings level.',
        hint: (gp, v) => 'Straight and level · ' + Math.floor(v.on) + ' / 15 s',
        tick: (gp, dt, v, f) => { const b = Math.abs(gp.roll) / DEG; f.bank = Math.max(f.bank, b); if (b < 10) v.on += dt; return v.on >= 15; } },
      { say: 'A gentle turn to the right now. Look right first, always look before you turn, then lean right with D. A quarter turn, then level out.',
        hint: (gp, v) => 'Look right, lean right (D) · ' + Math.max(0, Math.round(v.turn / DEG)) + ' / 90°, then level',
        tick: (gp, dt, v) => v.turn >= 80 * DEG && Math.abs(gp.roll) < 10 * DEG },
      { say: 'Good. Now look left and lean left with A: a quarter turn back, then level out.',
        hint: (gp, v) => 'Look left, lean left (A) · ' + Math.max(0, Math.round(-v.turn / DEG)) + ' / 90°, then level',
        tick: (gp, dt, v) => v.turn <= -80 * DEG && Math.abs(gp.roll) < 10 * DEG },
    ],
    grade: f => [[!f.aborts, 'A committed launch run', 'You stopped running on a launch: commit to the run'],
      [f.bank < 6, 'A steady straight glide', 'The straight glide wandered (' + Math.round(f.bank) + '° of bank): small, smooth inputs']] },

  { id: 'turns', icon: '↻', title: 'Look, lean, turn', learn: 'A full circle each way, then roll out on a heading', coins: 25, start: 'air', at: [450, 1300, 450],
    outro: 'Bahut accha. Anyone can lean, but rolling out on the heading you chose, that is flying.',
    steps: [
      { say: 'Before every turn, look where you are turning. Look left, then lean left (A) and hold it: one full circle.',
        hint: (gp, v) => 'Full circle left (A) · ' + Math.max(0, Math.round(-v.turn / DEG)) + ' / 360°',
        tick: (gp, dt, v, f) => { if (f.y0 === undefined) f.y0 = gp.py; return v.turn <= -2 * Math.PI; } },
      { say: 'Now the other way: look right, lean right (D), one full circle.',
        hint: (gp, v) => 'Full circle right (D) · ' + Math.max(0, Math.round(v.turn / DEG)) + ' / 360°',
        tick: (gp, dt, v, f) => { if (v.turn < 2 * Math.PI) return false; f.lost = f.y0 - gp.py; return true; } },
      { say: 'Pick a point and fly to it. Roll out, point at the Bir field, and fly straight at it for five seconds.',
        hint: (gp, v) => { const e = schoolAng(schoolBearing(gp, FIELD.x, FIELD.z) - gp.heading) / DEG;
          return 'Point at the Bir field · ' + (Math.abs(e) < 12 ? 'on it, ' + Math.floor(v.on) + ' / 5 s' : (e > 0 ? 'right (D) ' : 'left (A) ') + Math.round(Math.abs(e)) + '°'); },
        tick: (gp, dt, v, f) => {
          const e = schoolAng(schoolBearing(gp, FIELD.x, FIELD.z) - gp.heading);
          v.on = Math.abs(e) < 12 * DEG && Math.abs(gp.roll) < 8 * DEG ? v.on + dt : 0;
          if (v.on < 5) return false; f.rollT = v.t - 5; return true;
        } },
    ],
    grade: f => [[f.lost < 70, 'Two circles for ' + Math.round(f.lost) + ' m of height', 'The circles cost ' + Math.round(f.lost) + ' m: hold one steady bank all the way round'],
      [f.rollT < 15, 'Straight onto your heading', 'Finding the heading took ' + Math.round(f.rollT) + ' s: start the roll-out a little before you get there']] },

  { id: 'speed', icon: '⏬', title: 'Speed bar and big ears', learn: 'The bar for speed, big ears to come down, and the order to use them in', coins: 30, start: 'air', at: [450, 1300, 650],
    outro: 'Remember the order: ears in, then the bar; bar off, then the ears. Your wing manual says the same.',
    steps: [
      { say: 'The speed bar: push it with your feet, hold W. The wing flies faster and sinks faster too. Hold it for eight seconds.',
        hint: (gp, v) => 'Speed bar (W) · ' + Math.round(gp.airspeed * 3.6) + ' km/h · ' + Math.floor(v.on) + ' / 8 s',
        tick: (gp, dt, v) => { if (gp.barPos > 0.8) v.on += dt; return v.on >= 8; } },
      { say: 'Off the bar. Now big ears: hold Space to pull in the outer A-lines and fold the tips. You come down faster, and a little slower. Hold them for eight seconds.',
        hint: (gp, v) => 'Big ears (Space), no bar · ' + schoolVario(gp) + ' · ' + Math.floor(v.on) + ' / 8 s',
        tick: (gp, dt, v) => { if (gp.ears > 0.8 && gp.barPos < 0.3) v.on += dt; return v.on >= 8; } },
      { say: 'Keep the ears in and add the bar now (W): that is the quick way down, and the bar gives back the speed the ears took. Lose 60 metres like that.',
        hint: (gp, v) => 'Ears + bar · ' + schoolVario(gp) + ' · ' + Math.round(v.lost) + ' / 60 m',
        tick: (gp, dt, v) => { if (gp.ears > 0.8 && gp.barPos > 0.8) v.lost += Math.max(0, -gp.vy) * dt; return v.lost >= 60; } },
      { say: 'Coming out: the bar first, let go of W. Then the ears, let go of Space.',
        hint: () => 'Let go of W first, then Space',
        tick: gp => gp.barPos < 0.2 && gp.ears < 0.2 },
    ],
    watch: (gp, dt, f) => {   // ears in before the bar goes on; the bar off before the ears come out
      const e = gp.ears > 0.5, b = gp.barPos > 0.5;
      if (school.si >= 1 && e && !f.earsWas && b) { f.badIn = true; schoolOnce('in', 'Ears first, then the bar! Pulling big ears in on the bar can fold far more of the wing than you meant.'); }
      if (school.si >= 2 && !e && f.earsWas && b) { f.badOut = true; schoolOnce('out', 'Bar off first, then the ears. That is the safe way out.'); }
      f.earsWas = e;
    },
    grade: f => [[!f.badIn, 'Ears in first, then the bar', 'You pulled the ears in on the bar'], [!f.badOut, 'Bar off first, then the ears', 'You let the ears out with the bar still on']] },

  { id: 'thermal', icon: '🌀', title: 'Your first thermal', learn: 'Find the lift, circle in it and climb 150 m', coins: 35, start: 'thermal',
    outro: 'Feel that? Free height from the sun. That is how we stay up for hours and fly across the valley.',
    steps: [
      { say: 'Warm air rises off the sunny ground: a thermal. I have put an orange smoke marker on one just ahead. Fly to it and listen to the vario.',
        hint: gp => { const T = THERMALS[school.th], d = Math.hypot(T.x - gp.px, T.z - gp.pz), e = schoolAng(schoolBearing(gp, T.x, T.z) - gp.heading) / DEG;
          return 'Thermal ' + Math.round(d) + ' m ' + (Math.abs(e) < 15 ? 'ahead' : e > 0 ? 'to the right' : 'to the left') + ' · ' + schoolVario(gp); },
        tick: gp => thermalLift(gp.px, gp.py, gp.pz) > 0.8 },
      { say: 'Lift! Turn into it and keep circling. Where it lifts most, tighten the turn. The breeze drifts you south, out of the core: when the lift fades, straighten up briefly toward the north and circle again. Climb 150 metres.',
        hint: (gp, v) => 'Circle in the lift · ' + schoolVario(gp) + ' · +' + Math.max(0, Math.round(gp.py - v.low)) + ' / 150 m',
        tick: (gp, dt, v, f) => { if (gp.py - v.low < 150) return false; f.climbT = v.t; return true; } },
    ],
    watch: (gp, dt, f) => {   // the first pilot in a thermal sets the way round: join the computer pilots' circle the same way
      if (school.si !== 1 || typeof ai === 'undefined' || Math.abs(gp.roll) < 10 * DEG) return;
      const T = THERMALS[school.th]; if (Math.hypot(gp.px - T.x, gp.pz - T.z) > T.r * 1.5) return;
      const me = gp.roll > 0 ? -1 : 1, other = ai.list.find(p => p.state === 'climb' && p.th === school.th);
      f.wrongT = other && other.dir !== me ? (f.wrongT || 0) + dt : 0;
      if (f.wrongT > 4) { f.wrongDir = true; schoolOnce('dir', 'The others are circling the other way! The first pilot in a thermal sets the direction: turn with them.'); }
    },
    grade: f => [[f.climbT < 150, '150 m in ' + Math.round(f.climbT) + ' s', 'The climb took ' + Math.round(f.climbT) + ' s: stay in the strongest part, tighten the turn there'],
      [!f.wrongDir, ai.on ? 'You circled the same way as the gaggle' : 'Nobody else in the thermal: your circle set the way round', 'You circled against the gaggle: the first pilot in a thermal sets the direction']] },

  { id: 'circuit', icon: '🛬', title: 'The landing circuit', learn: 'Downwind, base and final into the wind, then a flare in the field', coins: 35, start: 'circuit',
    outro: 'Downwind, base, final, flare: the same every time, on every field. That is what makes landings boring, and boring is good.',
    steps: [
      { say: 'The windsock says the breeze is from the north, so we land flying north, into it. First the downwind leg: fly south past the field on its west side, with the wind behind you.',
        hint: gp => 'Downwind: south, west of the field · ' + schoolOverField(gp) + ' m over it · ' + (gp.pz < FIELD.z && schoolBaseNow(gp) ? 'turn base now (A)' : 'turn base when the field is behind your left shoulder'),
        tick: (gp, dt, v) => {
          if (Math.abs(schoolAng(gp.heading - Math.PI)) < 35 * DEG && gp.px < FIELD.x - 100 && gp.px > FIELD.x - 700) v.on += dt;
          return v.on >= 8 && gp.pz < FIELD.z - 150;
        } },
      { say: 'Base leg: turn left (A), across the wind, and fly east. Watch your height against the distance to the field.',
        hint: gp => 'Base: east, across the wind · ' + schoolOverField(gp) + ' m over the field · turn final as you line up with it',
        tick: (gp, dt, v) => { if (Math.abs(schoolAng(gp.heading - 0.5 * Math.PI)) < 35 * DEG) v.on += dt; return v.on >= 3; } },
      { say: 'Final: turn left again (A), into the wind, toward the field. Hands up and wings level: no bar, no ears, and no turns below 30 metres.',
        hint: gp => 'Final: north, into the wind · ' + schoolOverField(gp) + ' m · the middle of the field is ' + Math.round(Math.hypot(FIELD.x - gp.px, FIELD.z - gp.pz)) + ' m away',
        tick: (gp, dt, v) => { if (Math.abs(schoolAng(gp.heading)) < 25 * DEG && Math.abs(gp.px - FIELD.x) < 250) v.on += dt; return v.on >= 3; } },
      { say: 'Straight in. About two metres over the grass, flare: pull both brakes all the way down, hold S, and keep holding it.',
        hint: gp => 'Flare (hold S) at about 2 m · ' + Math.max(0, Math.round(gp.py - 1.2 - drawnHeight(gp.px, gp.pz))) + ' m',
        tick: () => false },   // the lesson ends on touchdown (land, below)
    ],
    watch: (gp, dt, f) => {
      if (gp.state !== 'flying') return;
      const agl = gp.py - 1.2 - drawnHeight(gp.px, gp.pz);
      if (agl < 30 && Math.abs(gp.roll) > 15 * DEG) { f.lowTurn = true; schoolOnce('low', 'Wings level! No turns this close to the ground.'); }
      if (agl < 40 && (gp.ears > 0.5 || gp.barPos > 0.5)) { f.dirty = true; schoolOnce('dirty', 'Off the bar and ears out before you land!'); }
    },
    land: gp => {
      const d = Math.hypot(gp.px - FIELD.x, gp.pz - FIELD.z), f = school.f;
      if (school.si < 3) return schoolEnd(gp, false, 'You landed before flying the whole circuit: downwind, then base, then final.');
      if (d > FIELD_R) return schoolEnd(gp, false, 'You landed outside the field, ' + Math.round(d) + ' m from its middle. Turn base a little earlier or later next time.');
      f.d = d; f.vs = gp.landVS || 0; f.gs = (gp.landGS || 0) * 3.6;
      return schoolEnd(gp, true);
    },
    grade: f => [[f.d < 120, 'Down ' + Math.round(f.d) + ' m from the middle of the field', 'Down ' + Math.round(f.d) + ' m from the middle: aim for the centre'],
      [f.gs < 25 && f.vs < 2.5, 'A proper flare: ' + Math.round(f.gs) + ' km/h over the grass at touchdown', 'No real flare: ' + Math.round(f.gs) + ' km/h over the grass. Hold S through the last two metres'],
      [!f.lowTurn && !f.dirty, 'A clean final', f.lowTurn ? 'You turned close to the ground' : 'You came in on the bar or with big ears', -1]] },

  { id: 'siv', icon: '🪂', title: 'Collapse drill', learn: 'Three collapses at height: stop the turn, pump the wing open', coins: 40, start: 'air', at: [450, 1300, 800], wt: true,
    outro: 'Calm hands, calm head. Real pilots practise this over a lake with a rescue boat below: one day, do an SIV course.',
    steps: [
      { say: 'High over the valley is the place for this. I am folding your LEFT side: the wing turns left. Lean RIGHT (D) to stop the turn, then pump S, tap, tap.',
        hint: gp => gp.wt && gp.wt.msg ? gp.wt.msg : 'Fly straight and wait for it…',
        tick: (gp, dt, v, f) => schoolCollapse(gp, dt, v, f, 'asym', 1, 0.55) },
      { say: 'Good. A frontal next: the leading edge tucks under and the wing drops behind you. A quick stab of S, then hands up.',
        hint: gp => gp.wt && gp.wt.msg ? gp.wt.msg : 'Fly straight and wait for it…',
        tick: (gp, dt, v, f) => schoolCollapse(gp, dt, v, f, 'front', 1, 1) },
      { say: 'Last one, a big one on the RIGHT. Lean LEFT (A) to stop the turn, and pump.',
        hint: gp => gp.wt && gp.wt.msg ? gp.wt.msg : 'Fly straight and wait for it…',
        tick: (gp, dt, v, f) => schoolCollapse(gp, dt, v, f, 'asym', -1, 0.72) },
    ],
    grade: f => [[!f.spiral, 'No spiral: you stopped each turn early', 'A collapse wound up into a spiral: lean away sooner and harder'],
      [!f.stall, 'Light hands: no stall', 'You held the brakes too long and stalled: pump, do not hold']] },

  { id: 'ridge', icon: '⛰', title: 'Ridge soaring', learn: 'Soar the Billing face in an 18 km/h breeze: beat, turn away from the hill, give way', coins: 45, start: 'ridge', wind: [0, -SCHOOL_RIDGE.wind],
    outro: 'That is ridge soaring: hours up with no thermals at all, as long as the wind blows onto the hill. Stay in front of it, turn away from it, and give way with the ridge on your left.',
    steps: [
      { say: 'Ridge soaring. The breeze from the north hits the Billing face and has to go up it: that rising air holds you up while you stay in front of the hill. Fly east along the face, crabbed a little into the wind, to your left, so it does not push you onto the slope. Climb 40 metres.',
        hint: (gp, v) => 'East along the face, crabbed into the wind · ' + schoolVario(gp) + ' · +' + Math.max(0, Math.round(gp.py - v.low)) + ' / 40 m',
        tick: (gp, dt, v) => gp.py - v.low >= 40 || gp.px > SCHOOL_RIDGE.xE - 250 },
      { say: 'Now the beat. Fly on to the orange smoke at the east end, then turn back. The hill is on your right, so turn LEFT (A), away from it, out over the valley. Never turn toward the hill.',
        hint: (gp, v) => v.end ? 'Turn away from the hill: left (A), out over the valley' : 'East marker ' + Math.max(0, Math.round(SCHOOL_RIDGE.xE - gp.px)) + ' m · ' + schoolVario(gp),
        tick: (gp, dt, v, f) => schoolBeatEnd(gp, v, f, true) },
      { say: 'Traffic! Pema is coming the other way along the ridge, at your height. Pema has the ridge on the right and holds the line. You have it on your left, so you give way: move out to the right (D), over the valley, and let Pema pass on your left.',
        hint: gp => { const T = school.tr; if (!T) return 'Traffic ahead'; const lat = gp.pz - T.z;
          return T.passed ? 'Pema is past · back to the beat' : 'Pema ' + Math.round(Math.hypot(T.x - gp.px, T.z - gp.pz)) + ' m ahead · ' + (lat > 25 ? 'clear, on the valley side' : 'move out: right (D)'); },
        tick: schoolPema },
      { say: 'Well flown. On to the west marker now. The hill is on your left this time, so at the end you turn RIGHT (D), away from it.',
        hint: (gp, v) => v.end ? 'Turn away from the hill: right (D), out over the valley' : 'West marker ' + Math.max(0, Math.round(gp.px - SCHOOL_RIDGE.xW)) + ' m · ' + schoolVario(gp),
        tick: (gp, dt, v, f) => schoolBeatEnd(gp, v, f, false) },
    ],
    watch: (gp, dt, f) => {
      schoolPemaMove(gp, dt);
      if (gp.state !== 'flying') return;
      ridgeAir(gp.px, gp.py, gp.pz);
      f.leeT = RIDGE.up < -0.4 ? (f.leeT || 0) + dt : 0;
      if (f.leeT > 2) { f.lee = true; schoolOnce('lee', 'You are going over the back! Behind the crest the air pours down and tumbles: the lee, with sink and rotor. Fly north, out in front of the hill.'); }
      if (gp.py - 1.2 - drawnHeight(gp.px, gp.pz) < 30) schoolOnce('close', 'Too close to the slope! Give yourself room: crab more into the wind, to the north.');
      if (gp.py < schoolCrest(gp.px) - 160) schoolEnd(gp, false, f.lee && gp.pz < -500 ? 'You went over the back and sank in the lee. Stay in front of the crest: the lift is on the side the wind blows onto.'
        : 'You sank out of the ridge lift. It is best a few hundred metres out in front of the face: stay there, crabbed into the wind. Land in the Bir field.');
    },
    land: gp => schoolEnd(gp, false, 'You touched down before the lesson was done. On a ridge give the slope room: crab into the wind, and always turn away from it.'),
    grade: f => [[!f.toward, 'Both turns away from the hill, out over the valley', 'You turned toward the hill: on a ridge always turn away from it'],
      [f.gaveWay && f.sep > 25, 'You moved out and let Pema pass, ' + Math.round(f.sep) + ' m apart', f.hillSide ? 'You squeezed between Pema and the hill: with the ridge on your left, move out, never in' : 'You did not give way: with the ridge on your left, you move out'],
      [!f.lee, 'You stayed in front of the crest', 'You drifted over the back into the lee: sink and rotor', -1]] },
];

function schoolOf(L) { if (!L.school) L.school = { best: {}, passes: 0, fails: 0, cert: '' }; return L.school; }
// a lesson is open once the one before it has been passed (any lesson already passed can be flown again for more stars)
function schoolOpen(S, i) { return i === 0 || !!(S.best[SCHOOL[i - 1].id]); }
function schoolNew(gp) { return { t: 0, on: 0, turn: 0, h: gp.heading, low: gp.py, lost: 0, go: false }; }
function schoolGo(gp, si) { school.si = si; school.v = schoolNew(gp); schoolSay(SCHOOL[school.i].steps[si].say); }
// where a lesson starts: on the launch meadow, over the valley, under the thermal, or on the downwind side of the field
function schoolPlace(gp, L) {
  gp.wc = typeof WING_CLASSES !== 'undefined' ? WING_CLASSES[0] : null;   // Tara's school wing: EN A
  gp.arcade = false; gp.noCruise = true; gp.tandem = false; gp.cruiseV = 0; gp.boost = 0; gp.dive = 0; gp.updraft = 0; gp.veh = 0;
  gp.roll = gp.rollRate = gp.pitch = gp.pitchRate = 0; gp.vx = gp.vy = gp.vz = 0; gp.brakePos = gp.barPos = gp.ears = 0;
  if (L.start === 'ground') {   // ten metres back from the edge of Billing's launch meadow, facing the valley and the breeze
    gp.px = LAUNCH.x; gp.pz = LAUNCH.z - 10; gp.py = terrainHeight(gp.px, gp.pz) + 1.2; gp.heading = 0;
    gp.state = 'inflating'; gp.inflation = 0; gp.airspeed = 0; return;
  }
  let x, z, y, h = 0;
  if (L.start === 'thermal') { const T = THERMALS[school.th]; x = T.x; z = T.z - 380; y = terrainHeight(x, z) + 300; }
  else if (L.start === 'circuit') { x = SCHOOL_DW; z = FIELD.z + 650; y = terrainHeight(FIELD.x, FIELD.z) + 200; h = Math.PI; }
  else if (L.start === 'ridge') { x = SCHOOL_RIDGE.x0; z = SCHOOL_RIDGE.z; y = schoolCrest(x) + SCHOOL_RIDGE.up; h = schoolCrab(true); }
  else { x = L.at[0]; z = L.at[1]; y = terrainHeight(x, z) + L.at[2]; }
  gp.px = x; gp.pz = z; gp.py = y; gp.heading = h; gp.state = 'flying'; gp.airspeed = 10.5; gp.inflation = 1;
}
// the thermal for lesson 4: a strong valley thermal near the middle of the valley
function schoolThermal() {
  let best = 0, bd = 1e9;
  for (let i = 0; i < 9; i++) { const T = THERMALS[i], d = Math.hypot(T.x, T.z - 2000); if (T.str >= 3 && d < bd) { bd = d; best = i; } }
  return best;
}
function schoolBegin(gp, i) {
  const L = SCHOOL[i];
  if (school.on) schoolStop(gp);
  Object.assign(school, { on: true, i, si: 0, phase: 'go', t: 0, f: { bank: 0, aborts: 0 }, said: {}, hint: '', out: [], result: null, madeWt: false, line: null, lineT: 0, tr: null });
  if (L.wind) {   // the lesson's own breeze, held against the weather (weather.js) until the lesson ends
    school.windWas = { x: WIND.x, z: WIND.z };
    windHold.on = true; windHold.x = WIND.x = L.wind[0]; windHold.z = WIND.z = L.wind[1];
  }
  school.th = schoolThermal();
  if (L.wt && !gp.wt && typeof troubleNew === 'function') { gp.wt = troubleNew(); school.madeWt = true; }   // the drill works with wing trouble off
  if (gp.wt) troubleClear(gp);
  schoolPlace(gp, L); schoolGo(gp, 0);
  return L;
}
function schoolStop(gp) {
  if (!school.on) return;
  school.on = false; school.phase = ''; school.hint = ''; school.tr = null;   // Tara's last line stays on the talk strip
  if (school.windWas) { WIND.x = school.windWas.x; WIND.z = school.windWas.z; windHold.on = false; school.windWas = null; }
  if (gp) { gp.arcade = true; gp.noCruise = false; if (school.madeWt) gp.wt = null; }
  school.madeWt = false;
}
// the end of a lesson: passed (stars) or not (why). In the air you keep the real wing until you are down
function schoolEnd(gp, pass, why, weather) {
  if (school.phase !== 'go') return;
  const L = SCHOOL[school.i], lines = [];
  let stars = 0;
  if (pass) {
    stars = 1;
    for (const [ok, good, bad, w] of L.grade(school.f)) { if (ok) { lines.push('✓ ' + good); if ((w || 1) > 0) stars++; } else { lines.push('✗ ' + bad); if (w < 0) stars--; } }
    stars = Math.max(1, Math.min(3, stars));
  } else lines.push(why);
  school.result = { i: school.i, id: L.id, pass, stars, lines, weather: !!weather, t: Math.round(school.t) };
  school.phase = pass ? 'pass' : 'fail';
  schoolSay(pass ? L.outro : why);
  school.out.push(pass ? 'school:pass' : 'school:fail');
  if (gp.state !== 'flying' && gp.state !== 'inflating') schoolStop(gp);
}
// every frame of a lesson. air: { rain (0..1), storm (warn level 0..3) }
function schoolStep(gp, dt, air) {
  if (!school.on) return;
  if (school.lineT > 0) school.lineT -= dt;
  const L = SCHOOL[school.i];
  if (gp.arcade || gp.state === 'vehicle' || worldOf(gp.px, gp.pz) !== 0) { if (school.phase === 'go') school.out.push('school:abandon'); schoolStop(gp); return; }
  const down = gp.state === 'landed' || gp.state === 'crashed' || gp.state === 'walking' || gp.state === 'wreck';
  if (school.phase !== 'go') {   // passed or not: fly on until you land
    if (down) schoolStop(gp);
    else school.hint = school.phase === 'pass' ? '🎓 ' + L.title + ' ✓ passed · fly on and land when you like' : '🎓 Land in the Bir field · field ' + (Math.hypot(FIELD.x - gp.px, FIELD.z - gp.pz) / 1000).toFixed(1) + ' km';
    return;
  }
  school.t += dt;
  const f = school.f;
  if (air && (air.rain > 0.5 || air.storm >= 2)) return schoolEnd(gp, false, (air.storm >= 2 ? 'A storm is close' : 'It is raining') + ': no more lessons today. Land in the Bir field.', true);
  if (gp.state === 'crashed' || gp.state === 'wreck') return schoolEnd(gp, false, 'A hard landing, ' + (gp.landVS || 0).toFixed(1) + ' m/s. Flare with S in the last two metres, and land into the wind.');
  if (gp.wt && gp.wt.res) return schoolEnd(gp, false, 'You threw the reserve. When in doubt that is never wrong: land, and we try again.');
  if (gp.state === 'landed' || gp.state === 'walking') {
    if (L.start === 'ground' && school.si <= 1 && Math.hypot(gp.px - LAUNCH.x, gp.pz - LAUNCH.z) < 80) {   // back on the meadow: an aborted launch
      f.aborts++; schoolPlace(gp, L); schoolGo(gp, 0); schoolSay('You stopped running. Back to the top: hold W and keep running until the wing lifts you.'); return;
    }
    if (L.land) return L.land(gp);
    return schoolEnd(gp, false, 'You landed before the lesson was done. Start it again from the phone.');
  }
  if (gp.state !== 'flying' && gp.state !== 'inflating') return;
  const v = school.v;
  v.t += dt; v.turn += schoolAng(gp.heading - v.h); v.h = gp.heading; v.low = Math.min(v.low, gp.py);
  if (L.watch) L.watch(gp, dt, f);
  if (school.phase !== 'go') return;
  if (L.steps[school.si].tick(gp, dt, v, f)) {
    if (school.phase !== 'go') return;
    if (school.si + 1 < L.steps.length) schoolGo(gp, school.si + 1); else return schoolEnd(gp, true);
  }
  if (school.phase === 'go') school.hint = '🎓 ' + L.title + ' · ' + (school.si + 1) + '/' + L.steps.length + ' · ' + L.steps[school.si].hint(gp, school.v, f);
}
// what Tara has put out for the lesson: an orange smoke column on the thermal, and the circuit's legs over the fields
function writeSchool(gp, k) {
  if (!school.on || school.phase !== 'go') return k;
  const L = SCHOOL[school.i];
  if (L.id === 'thermal' && school.si === 0) {
    const T = THERMALS[school.th], g0 = terrainHeight(T.x, T.z), top = Math.max(gp.py + 120, g0 + 200);
    for (let y = g0, n = 0; y < top && n < 24; y += 40, n++) {
      const sx = T.x + Math.sin(y * 0.013) * 6 + WIND.x * (y - g0) * 0.02, sz = T.z + Math.cos(y * 0.011) * 6 + WIND.z * (y - g0) * 0.02;
      beam(k++, sx, y, sz, sx + WIND.x * 0.4, y + 26, sz + WIND.z * 0.4, 4 + n * 0.4, 4 + n * 0.4, 0.95, 0.55, 0.15);
    }
  }
  if (L.id === 'circuit') {
    const fy = terrainHeight(FIELD.x, FIELD.z) + 1.5, xW = SCHOOL_DW, zB = SCHOOL_BASE_Z;
    const legs = [[xW, FIELD.z + 650, xW, zB], [xW, zB, FIELD.x, zB], [FIELD.x, zB, FIELD.x, FIELD.z]];
    for (let l = 0; l < 3; l++) {
      const [ax, az, bx, bz] = legs[l], on = Math.min(school.si, 2) === l, len = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.round(len / 40));
      for (let s = 0; s < n; s += 2) {
        const t0 = s / n, t1 = (s + 1) / n;
        beam(k++, ax + (bx - ax) * t0, fy, az + (bz - az) * t0, ax + (bx - ax) * t1, fy, az + (bz - az) * t1, on ? 2.2 : 1.4, 0.4, on ? 1 : 0.8, on ? 0.85 : 0.8, on ? 0.2 : 0.75);
      }
    }
  }
  if (L.id === 'ridge') {   // white smoke at each end of the beat (the next one orange), and Pema on the second leg
    const R = SCHOOL_RIDGE, next = school.si <= 1 ? 1 : school.si === 3 ? 0 : -1;
    [R.xW, R.xE].forEach((x, j) => {
      const g0 = terrainHeight(x, R.z), top = schoolCrest(x) + 160, on = j === next;
      for (let y = g0, n = 0; y < top && n < 18; y += 24, n++) {
        const sx = x + Math.sin(y * 0.013 + j) * 5, sz = R.z + WIND.z * (y - g0) * 0.02;
        beam(k++, sx, y, sz, sx + WIND.x * 0.4, y + 22, sz + WIND.z * 0.4, 4 + n * 0.3, 4 + n * 0.3, on ? 0.95 : 0.86, on ? 0.55 : 0.88, on ? 0.15 : 0.92);
      }
    });
    const T = school.tr;
    if (T && typeof flyerDraw === 'function') k = flyerDraw(k, T.x, T.y, T.z, T.h, T.roll, 0.15, 0.72, 0.62, 0.35);   // replay.js
  }
  return k;
}
// Pema's name tag, beside the computer pilots' (replay.js skyTagsUpdate)
function schoolTags(gp, put) { const T = school.tr; if (T && Math.hypot(T.x - gp.px, T.z - gp.pz) < 1800) put(T.x, T.y + 9, T.z, '🪂 Pema · ridge on the right', 'ai'); }
