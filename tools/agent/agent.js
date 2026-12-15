#!/usr/bin/env node
// The AI player: a local vision model (Ollama) looks at the game every few seconds and picks the next action;
// the in-game pilot does the 60 Hz flying. Every run is recorded and logged.
// Usage: node tools/agent/agent.js "<mission in plain words>" [--model qwen2.5vl:7b] [--minutes 20] [--name run1] [--no-record]
const fs = require('fs'), path = require('path');
const { Bridge, OUT } = require('./bridge');

const argv = process.argv.slice(2), opt = n => { const i = argv.indexOf('--' + n); return i < 0 ? null : argv[i + 1] || true; };
const MISSION = argv.find(a => !a.startsWith('--') && argv[argv.indexOf(a) - 1] !== '--model' && argv[argv.indexOf(a) - 1] !== '--minutes' && argv[argv.indexOf(a) - 1] !== '--name')
  || 'Launch from Billing, climb in a thermal, show off some wingovers, then land softly in the field at Bir.';
const MODEL = opt('model') || 'qwen2.5vl:7b', MINUTES = +(opt('minutes') || 25), NAME = opt('name') || 'run-' + Date.now(), RECORD = !opt('no-record');
const VISION = opt('brain') === 'vision';   // default: text only, the game state is the whole picture
const OLLAMA = process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';

const KNOW = `GAME KNOWLEDGE: launch meadow at Billing (2400 m, x=0 z=40). Bir landing field 4.5 km south (x=150 z=4500, about 1400 m). Thermals rise over sunny slopes and fields; the pilot finds them. Glide ratio about 8:1, so from the launch Bir is in easy reach. Wingovers need 180 m above ground. A good video: launch, climb, wingovers high up, glide to Bir, switch to the TV camera on final, soft landing.`;
const TOOLS = `Reply with ONE JSON object only: {"thought": "<short>", "action": "<name>", "args": {...}}.
Actions:
- launch_billing {}                       start on the launch meadow at Billing (2400 m)
- pilot {"goal": "thermal"}               find a thermal and circle up in it
- pilot {"goal": "wingover"}              8 swinging wingovers (needs 180 m above ground)
- pilot {"goal": "glide", "x": X, "z": Z} glide to a point (Bir field is x=150 z=4500)
- pilot {"goal": "heading", "hdgDeg": D}  fly a heading
- pilot {"goal": "land"}                  approach and land at Bir (or {"here": true} for open ground ahead)
- camera {"n": 0|1|2}                     0 chase, 1 pilot's eyes, 2 TV camera at the field
- key {"key": "W|S|A|D|Space|C|R|Y|J|G|P|E|F|L|Tab|Escape", "holdMs": N}
- click {"target": "<text of a menu item>"}
- wait {"ms": N}                          let the current goal run (1000-30000)
- done {"reason": "..."}                  mission complete or impossible`;

// what has been done so far, from the game itself (a small model forgets; the code does not)
const progress = { launched: false, thermal: 0, wingover: false, cams: new Set([0]), landed: false };
function track(st) {
  if (st.state === 'flying') progress.launched = true;
  if (/thermal done|circling/.test(st.pilot)) progress.thermal = Math.max(progress.thermal, +((st.pilot.match(/\+(-?\d+)/) || [0, 0])[1]));
  if (/wingovers done|wingover [4-8]\/8/.test(st.pilot)) progress.wingover = true;
  progress.cams.add(st.cam);
}
function hint(st, history) {
  const h = [];
  if (st.mode !== 'flight') h.push('You are in a menu. To start flying use launch_billing.');
  else if (st.state === 'ground' && !progress.launched) h.push('On the launch meadow. Use pilot {"goal": "thermal"} (it launches by itself) or launch_billing.');
  if (st.state === 'flying') {
    if (st.pilot === 'off' || /holding heading|time up|done|no thermal|too low/.test(st.pilot)) h.push('The pilot has finished its last goal: give it the next one.');
    else h.push('The pilot is busy (' + st.pilot + '): usually "wait" {"ms": 8000}, or change the camera.');
    if (progress.thermal >= 150 && progress.wingover && !/land/.test(st.pilot)) h.push('Thermal and wingovers are done: the mission now needs the landing, pilot {"goal": "land"}.');
    if (st.agl < 200 && !/land/.test(st.pilot)) h.push('Getting low: land now with pilot {"goal": "land"}.');
  }
  const last = history.slice(-3);
  if (last.length === 3 && last.every(x => JSON.stringify([x.a, x.args]) === JSON.stringify([last[0].a, last[0].args])) && last[0].a !== 'wait')
    h.push('You repeated ' + last[0].a + ' 3 times and nothing changed: do something different.');
  const err = history.length && history[history.length - 1].error; if (err) h.push('Last action failed: ' + err);
  return h.join(' ');
}

async function ask(obs, history) {
  const p = progress;
  const prompt = `You are playing Billing Sky, a paragliding game, to make a good gameplay video. You do not see the screen: STATE is the game's own data and is exact.\n${KNOW}
MISSION: ${MISSION}
PROGRESS: launched=${p.launched} thermal_climb_m=${p.thermal} wingovers=${p.wingover} cameras_used=[${[...p.cams]}]
STATE: ${JSON.stringify(obs.state)}
HINT: ${hint(obs.state, history)}
CLICKABLE: ${JSON.stringify(obs.ui.map(e => e.text).slice(0, 15))}
LAST ACTIONS: ${JSON.stringify(history.slice(-5).map(x => [x.a, x.args, x.error || '']))}
Rules: the pilot goal keeps flying by itself while you wait. Do the mission parts in order. Change camera now and then.
${TOOLS}`;
  const r = await fetch(OLLAMA + '/api/chat', {
    signal: AbortSignal.timeout(45000),   // a stuck model must not stall the flight
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODEL, stream: false, format: 'json', keep_alive: '30m', options: { temperature: 0.3, num_ctx: 8192, num_predict: 200 },
      messages: [{ role: 'user', content: prompt, ...(VISION ? { images: [obs.image] } : {}) }] })
  });
  const j = await r.json();
  const txt = (j.message && j.message.content) || '';
  try { return JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1)); } catch { return { thought: 'unparseable: ' + txt.slice(0, 120), action: 'wait', args: { ms: 3000 } }; }
}

let lastState = null;
const ACTIONS = ['launch_billing', 'pilot', 'camera', 'key', 'click', 'wait', 'done'];
async function act(b, a) {
  const x = a.args || {};
  if (a.action === 'click' && ACTIONS.includes(String(x.target))) { a = { ...a, action: x.target }; }
  if (a.action === 'click' && /^(thermal|wingover|land|glide|heading)$/.test(String(x.target))) { a = { ...a, action: 'pilot', args: { goal: x.target } }; return act(b, a); }
  switch (a.action) {
    case 'launch_billing': { const st = await b.state(); if (progress.launched || st.mode === 'flight') return { error: 'already on the launch / flying: do not relaunch, give the pilot a goal' }; return b.launchBilling(); }
    case 'pilot': if (!['glide', 'heading', 'thermal', 'wingover', 'land', 'off'].includes(x.goal)) return { error: 'pilot needs args.goal: thermal | wingover | glide | heading | land | off' }; return b.pilot(x.goal, x);
    case 'camera': if ((x.n | 0) === 2 && lastState && lastState.toField > 1500) return { error: 'the TV camera stands at the Bir field: use it on the final approach (under 1.5 km from the field)' };
      if (history.slice(-3).some(h => h.a === 'camera' && !h.error)) return { error: 'camera changed very recently: let the shot run, use wait' }; return b.camera(Math.max(0, Math.min(2, x.n | 0)));
    case 'key': return b.key(x.key || 'c', Math.min(20000, x.holdMs | 0));
    case 'click': return b.click(x.target || '');
    case 'wait': await b.wait(Math.max(1000, Math.min(30000, x.ms | 0 || 5000))); return b.state();
    case 'done': if (lastState && lastState.state === 'flying') return { error: 'still flying: finish with pilot {"goal": "land"}' }; return { done: true };
    default: return { error: 'unknown action ' + a.action };
  }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const logFile = path.join(OUT, NAME + '.log.jsonl'), log = o => fs.appendFileSync(logFile, JSON.stringify({ t: new Date().toISOString(), ...o }) + '\n');
  const b = new Bridge(); await b.start();
  log({ mission: MISSION, model: MODEL });
  if (!/menu|map|journal|settings|wings|outfit/i.test(MISSION)) await b.launchBilling();
  if (RECORD) await b.recordStart(NAME);
  const history = [], t0 = Date.now();
  let flown = false, nErr = 0;
  let landing = false;
  // the time limit stops new ideas, never a landing in progress (hard cap: twice the limit)
  while (Date.now() - t0 < MINUTES * 60000 || landing && Date.now() - t0 < MINUTES * 120000) {
    const obs = VISION ? await b.observe() : { state: await b.state(), ui: await b.uiList() };
    track(obs.state); lastState = obs.state;
    if (obs.state.state === 'flying') flown = true;
    if (flown && (obs.state.state === 'landed' || obs.state.state === 'crashed')) { log({ end: obs.state.state, landVS: obs.state.landVS, message: obs.state.message }); await b.wait(4000); break; }
    // on final the model is no longer asked, so the shot it wanted happens here: the TV camera once, inside 1.5 km
    if (landing && !progress.cams.has(2) && obs.state.toField < 1500) { await b.camera(2); progress.cams.add(2); log({ camera: 'tv on final' }); }
    if (!landing) await b.hold(true);
    const a = landing ? { thought: 'landing: the pilot flies it in', action: 'wait', args: { ms: 8000 } } : await ask(obs, history).catch(e => ({ thought: 'model timeout: ' + e.message, action: 'wait', args: { ms: 3000 } }));
    await b.hold(false);
    // the fallback: after two failed or empty answers in a row, take the mission's next step from the progress list
    const bad = x => !x || x.error || /^model timeout|^unparseable/.test(x.thought || '');
    if (bad(history[history.length - 1]) && bad(history[history.length - 2]) && !landing) {
      const st = obs.state, idle = st.pilot === 'off' || /holding heading|done|time up|no thermal|too low/.test(st.pilot);
      if (idle) {
        const goal = !progress.launched || progress.thermal < 150 ? 'thermal' : !progress.wingover ? 'wingover' : 'land';
        a.action = 'pilot'; a.args = { goal }; a.thought = 'fallback: the model is not answering well, next mission step: ' + goal;
      }
    }
    const res = await act(b, a).catch(e => ({ error: e.message }));
    history.push({ a: a.action, args: a.args, thought: a.thought, error: res && res.error, now: res && res.pilot });
    log({ state: obs.state, decision: a, result: res && (res.error || res.ok === false ? res : undefined) });
    console.log(`[${((Date.now() - t0) / 1000) | 0}s] ${obs.state.state} alt ${obs.state.alt} agl ${obs.state.agl} | ${a.action} ${JSON.stringify(a.args || {})} — ${a.thought || ''}`);
    if (b.errors.length > nErr) { log({ errors: b.errors.slice(nErr) }); await b.screenshot(NAME + '-error-' + b.errors.length); nErr = b.errors.length; }
    if (res && res.done) break;
    if (a.action !== 'wait') await b.wait(6000);   // let the game fly between decisions (the model's thinking time is paused)
    // the safety net: with a tenth of the time left, land whatever the model thinks (a video needs its ending)
    if (Date.now() - t0 > MINUTES * 54000 && obs.state.state === 'flying' && !/^land/.test(obs.state.pilot)) { await b.pilot('land', {}); log({ forced: 'land' }); console.log('time: landing now'); }
    if (/^land/.test((await b.state()).pilot)) landing = true;
  }
  const file = RECORD ? await b.recordStop() : null;
  const st = await b.state();
  log({ final: st, file, errors: b.errors.length });
  console.log('final', st.state, st.message, 'errors', b.errors.length, file || '');
  await b.stop();
})().catch(e => { console.error(e); process.exit(1); });
