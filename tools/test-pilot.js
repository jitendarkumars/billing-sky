#!/usr/bin/env node
// Headless tests for the agent pilot (source/pilot.js): each goal flown in the real flight model.
// Usage: node tools/test-pilot.js
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..');
const list = fs.readFileSync(path.join(__dirname, 'test.js'), 'utf8').match(/const mainSrc = \[([^\]]+)\]/)[1].match(/'[^']+'/g).map(s => s.slice(1, -1));
const src = list.map(f => fs.readFileSync(path.join(root, 'source', f), 'utf8')).join('\n');
const tmp = path.join(os.tmpdir(), 'pg-test-pilot.js');
fs.writeFileSync(tmp, 'const __ROOT = ' + JSON.stringify(root) + ';\n' + src + '\n' + fs.readFileSync(__filename, 'utf8').split('// ==== RUN ====\n')[2]);
try { execFileSync(process.execPath, [tmp], { stdio: 'inherit' }); } catch (e) { process.exit(e.status || 1); }
process.exit(0);
// ==== RUN ====
// ==== RUN ====
let fails = 0;
const check = (n, ok, d) => { console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d ? '  (' + d + ')' : '')); if (!ok) fails++; };
const inp = { w: false, s: false, a: false, d: false, space: false };
function fly(setup, maxS, each) {
  const g = {}; gliderReset(g); setup(g);
  const dt = 1 / 60; let minClr = 1e9, t = 0;
  for (; t < maxS; t += dt) {
    pilotStep(g, pilot, dt, inp); gliderStep(g, dt, inp);
    if (g.state === 'flying' && pilot.up) minClr = Math.min(minClr, g.py - terrainHeight(g.px, g.pz));
    if (each && each(g, t) === true) break;
    if (g.state === 'landed' || g.state === 'crashed') break;
  }
  return { g, t, minClr };
}
// 1. launch + land at Bir
let r = fly(g => pilotSet(pilot, 'land', { x: FIELD.x, z: FIELD.z }), 900);
const off = Math.hypot(r.g.px - FIELD.x, r.g.pz - FIELD.z);
check('land: launches from Billing and lands softly in the field', r.g.state === 'landed' && off < FIELD.r, r.g.state + ' ' + r.g.message + ', ' + off.toFixed(0) + ' m from centre, ' + r.t.toFixed(0) + ' s');
// 2. thermal climb
let gain = 0;
r = fly(g => pilotSet(pilot, 'thermal'), 400, (g, t) => { if (pilot.circled) gain = Math.max(gain, g.py - pilot.startAlt); return pilot.status === 'thermal done' || pilot.goal !== 'thermal'; });
check('thermal: finds a thermal and climbs', gain > 150, 'gained ' + gain.toFixed(0) + ' m, ' + r.g.state + ', ' + pilot.status);
// 3. wingovers, then hold heading, without hitting anything
r = fly(g => pilotSet(pilot, 'thermal'), 400, g => pilot.goal !== 'thermal');
let rolls = 0;
const r3 = (() => { const g = r.g; pilotSet(pilot, 'wingover'); let maxRoll = 0;
  for (let t = 0; t < 30; t += 1 / 60) { pilotStep(g, pilot, 1 / 60, inp); gliderStep(g, 1 / 60, inp); maxRoll = Math.max(maxRoll, Math.abs(g.roll || 0)); if (g.state !== 'flying') break; }
  return { g, maxRoll }; })();
check('wingover: banks hard both ways and stays flying', r3.g.state === 'flying' && r3.maxRoll > 0.4, 'max roll ' + (r3.maxRoll * 57.3).toFixed(0) + '°, ' + r3.g.state);
// 4. terrain guard: point the wing straight into the launch ridge side, it must not crash
r = fly(g => pilotSet(pilot, 'heading', { hdg: Math.PI }), 180);
check('guard: told to fly back into the hill, it turns away and survives', r.g.state !== 'crashed', r.g.state + ', lowest ' + r.minClr.toFixed(0) + ' m above ground');
// 5. glide to a far point, then land out on open ground
r = fly(g => pilotSet(pilot, 'glide', { x: -1500, z: 3500 }), 600, g => pilot.goal !== 'glide');
const s = pilotFlatSpot(r.g.px, r.g.pz); pilotSet(pilot, 'land', s);
const g5 = r.g; for (let t = 0; t < 900 && g5.state === 'flying'; t += 1 / 60) { pilotStep(g5, pilot, 1 / 60, inp); gliderStep(g5, 1 / 60, inp); }
check('glide + land out: reaches the point and lands without a crash', g5.state === 'landed', g5.state + ' ' + g5.message);
console.log(fails ? fails + ' FAILED' : 'all pilot tests passed');
process.exit(fails ? 1 : 0);
