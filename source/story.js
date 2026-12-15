// ---- the story: "Wings over Bir", ten chapters from a first glide to the Billing Open ----
// Tara teaches you, Dorje drives your retrieve jeep, and Vikram, the valley's show-off, would like to see you fail.
// Each chapter is a short scene (a few radio lines), one goal checked from the game itself, and a reward.
// Start or continue it from the phone's Story app. DOM-free: storyStep runs every frame, storyEvent hears the
// game's events ('enc:rival', 'wt:ok', 'crew:retrieve', 'xc:goal', 'photo:<tags>' ...), storyLines feeds the HUD.
const STORY_WHO = { tara: ['👩‍✈️', 'Tara'], dorje: ['🚙', 'Dorje'], vikram: ['😏', 'Vikram'] };
const STORY = [
  { id: 'first', title: 'First flight', kind: 'dist', n: 2000, coins: 20, goal: 'Fly 2 km',
    intro: [['tara', 'Namaste! I am Tara. Half of Bir learned to fly with me, and today it is your turn.'], ['tara', 'An easy start: fly two kilometres. A and D turn you, W is the speed bar.']],
    outro: ['tara', 'Shabash! You fly as if you were born up here.'] },
  { id: 'lift', title: 'Find the lift', kind: 'gain', n: 250, coins: 30, goal: 'Climb 250 m',
    intro: [['tara', 'The air here is never still. Where the sun warms the ground, the air rises: thermals, updrafts off the ridges.'], ['tara', 'Climb 250 m from your lowest point. Fly through the updraft rings, follow circling birds, and hold S while you have energy.']],
    outro: ['tara', 'See? The mountains give you height for free, if you know where to look.'] },
  { id: 'crew', title: 'Call the crew', kind: 'ev', ev: 'crew:retrieve', coins: 30, goal: 'Land, and get picked up by the crew',
    intro: [['dorje', 'Dorje here, your retrieve driver. Wherever you land, I come with the jeep and a cup of chai.'], ['dorje', 'Land anywhere you like and wait for me. Or press Tab and drive the jeep yourself.']],
    outro: ['dorje', 'Hop in! Next time land a little nearer the road, haan?'] },
  { id: 'siv', title: 'Rough air', kind: 'ev', ev: 'wt:ok', setup: 'siv', coins: 40, goal: 'Recover from a collapse',
    intro: [['tara', 'Today we practise what every pilot fears: a collapse. Better here, with me on the radio, than alone in a storm.'], ['tara', 'Climb above 300 m and I will fold your wing. Lean away from the fold and pump it out with S. If it spirals, Z throws the reserve.']],
    outro: ['tara', 'Calm hands, calm head. That is active flying.'] },
  { id: 'rival', title: 'Vikram', kind: 'ev', ev: 'enc:rival', setup: 'rival', coins: 50, goal: 'Beat Vikram in a race',
    intro: [['vikram', 'So you are the new pilot everyone keeps talking about. I am Vikram. Best in Bir, ask anyone.'], ['vikram', 'Race me. First to the landmark buys the chai.']],
    outro: ['vikram', 'Hmph. Beginner\'s luck. We will see.'] },
  { id: 'rescue', title: 'Someone needs help', kind: 'ev', ev: 'enc:trekker', setup: 'trekker', coins: 50, goal: 'Rescue the stranded trekker',
    intro: [['dorje', 'Emergency! A trekker is stuck up on a ridge with a twisted ankle.'], ['dorje', 'Find their orange flare from the air. I will drive as close as the road goes, then you walk up to them.']],
    outro: ['dorje', 'You found them! The whole valley will hear about this.'] },
  { id: 'xc', title: 'Cross-country', kind: 'xc', n: 4000, coins: 60, goal: 'Fly 4 km along the XC task',
    intro: [['tara', 'Real pilots fly far. Every day the league sets a task: a start, three turnpoints, goal at Bir.'], ['tara', 'No arcade wing for this, a real paraglider. Use the thermals and make at least 4 km of the course. Phone, XC League.']],
    outro: ['tara', 'Now you are a cross-country pilot. Welcome to the club.'] },
  { id: 'gold', title: 'Golden hour', kind: 'ev', ev: 'photo:gold', coins: 40, goal: 'Take a photo at golden hour',
    intro: [['vikram', 'My sunset photo from the ridge got two thousand likes on the Yatra feed.'], ['vikram', 'Bet you cannot beat it. Around sunrise or sunset, press P. (N moves the clock on.)']],
    outro: ['vikram', 'Okay, okay. That one is... not bad.'] },
  { id: 'yatra', title: 'The long road', kind: 'world', coins: 50, goal: 'Fly somewhere else in India',
    intro: [['tara', 'Bharat is bigger than one valley. People fly over Kashi, over the temples of the south, along the sea.'], ['tara', 'Travel somewhere new. Y opens the map of India.']],
    outro: ['tara', 'The sky is the same everywhere, but every place flies differently.'] },
  { id: 'final', title: 'The Billing Open', kind: 'ev', ev: 'xc:goal', coins: 150, goal: 'Make goal on the XC task',
    intro: [['vikram', 'The Billing Open. Today\'s task, all the way to goal. Make goal and I will admit you are good.'], ['tara', 'Fly smart: take every good climb and do not rush the last glide. Phone, XC League.']],
    outro: ['vikram', 'You made goal. Fine. You are good. Rematch next season?'] },
];
const story = { on: false, ch: 0, phase: '', lineI: 0, lineT: 0, line: null, x0: 0, z0: 0, d: 0, w0: 0, setupDone: false, retryT: 0, madeWt: false, out: [], hint: '' };

function storyOf(L) { if (!L.story) L.story = { ch: 0, done: {} }; return L.story; }
// start (or carry on with) the chapter the logbook is up to
function storyBegin(L, gp) {
  const S = storyOf(L); if (S.ch >= STORY.length) return null;
  const C = STORY[S.ch];
  Object.assign(story, { on: true, ch: S.ch, phase: 'intro', lineI: -1, lineT: 0, line: null, x0: gp.px, z0: gp.pz, d: 0, w0: worldOf(gp.px, gp.pz), setupDone: false, retryT: 0, hint: '' });
  return C;
}
function storyStop() { story.on = false; story.phase = ''; story.line = null; story.hint = ''; }
function storySay(who, text) { story.line = [who, text]; story.lineT = Math.max(4.5, text.length * 0.06); }
// the game's events: a chapter whose goal is that event is done
function storyEvent(ev) {
  if (!story.on || story.phase !== 'goal') return;
  const C = STORY[story.ch];
  if (C.kind === 'ev' && (ev === C.ev || (C.ev === 'photo:gold' && /^photo:/.test(ev) && ev.slice(6).split(',').includes('gold')))) story.phase = 'won';
  if (C.kind === 'xc' && (ev === 'xc:goal' || (ev === 'xc:out' && typeof xc !== 'undefined' && xc.result && xc.result.made >= C.n))) story.phase = 'won';
}
// every frame (flying or not); r is the run (for points and coins); L is the logbook
function storyStep(gp, r, dt, L) {
  if (!story.on) return;
  const C = STORY[story.ch];
  if (story.lineT > 0) story.lineT -= dt;
  if (story.phase === 'intro') {   // the scene: one line after another
    if (story.lineT <= 0) {
      story.lineI++;
      if (story.lineI < C.intro.length) storySay(C.intro[story.lineI][0], C.intro[story.lineI][1]);
      else { story.phase = 'goal'; story.x0 = gp.px; story.z0 = gp.pz; story.d = 0; story.lo = Infinity; story.w0 = worldOf(gp.px, gp.pz); }
    }
  } else if (story.phase === 'goal') {
    if (gp.state === 'flying') { story.d += Math.hypot(gp.px - story.x0, gp.pz - story.z0); }
    story.x0 = gp.px; story.z0 = gp.pz;
    if (C.kind === 'dist' && story.d >= C.n) story.phase = 'won';
    if (C.kind === 'gain' && gp.state === 'flying') { story.lo = Math.min(story.lo, gp.py); if (gp.py - story.lo >= C.n) story.phase = 'won'; }
    if (C.kind === 'world' && worldOf(gp.px, gp.pz) !== 0 && gp.state !== 'vehicle') story.phase = 'won';
    storySetup(gp, C, dt);
  }
  if (story.phase === 'won') {
    const S = storyOf(L); S.done[C.id] = Date.now(); S.ch = Math.max(S.ch, story.ch + 1);
    if (r) { r.coins += C.coins; if (typeof award === 'function') { award(r, 500 + story.ch * 250, '📖 Chapter ' + (story.ch + 1) + ' done · ' + C.title); r.ev |= EV.PLACE; } }
    storySay(C.outro[0], C.outro[1]);
    story.out.push('story:' + C.id);
    story.phase = 'outro';
  } else if (story.phase === 'outro' && story.lineT <= 0) {
    if (story.madeWt && L.wingTrouble === false && !wtBusy(gp)) gp.wt = null;   // back to how you had it
    story.madeWt = false;
    storyStop();   // the next chapter waits for you in the phone
  }
  story.hint = story.phase === 'goal' ? '📖 Ch ' + (story.ch + 1) + ' · ' + C.title + ': ' + C.goal + storyProgress(gp, C) : '';
}
function storyProgress(gp, C) {
  if (C.kind === 'dist') return ' · ' + (story.d / 1000).toFixed(1) + ' / ' + (C.n / 1000) + ' km';
  if (C.kind === 'gain') return ' · ' + (story.lo < Infinity ? Math.max(0, Math.round(gp.py - story.lo)) : 0) + ' / ' + C.n + ' m';
  if (C.kind === 'xc') return typeof xc !== 'undefined' && xc.on ? ' · ' + (xc.made / 1000).toFixed(1) + ' / ' + (C.n / 1000) + ' km' : ' · open the phone, XC League';
  if (C.id === 'final') return typeof xc !== 'undefined' && xc.on ? '' : ' · open the phone, XC League';
  return '';
}
// chapters that stage something: Tara's collapse drill, Vikram's race, the trekker. If it goes wrong (the race is
// lost, the trekker is found by others, you threw the reserve instead), it is staged again a little later.
function storySetup(gp, C, dt) {
  if (!C.setup) return;
  if (story.setupDone) {
    const over = C.setup === 'siv' ? !wtBusy(gp) && !(gp.wt && gp.wt.res) : !enc.cur || enc.cur.kind !== C.setup;
    if (over) { story.retryT = (story.retryT || 0) + dt; if (story.retryT > 12) { story.setupDone = false; story.retryT = 0; storySay(C.setup === 'rival' ? 'vikram' : C.setup === 'siv' ? 'tara' : 'dorje', C.setup === 'rival' ? 'Again? Fine. Rematch, right now.' : C.setup === 'siv' ? 'Not quite. Get some height back and we will try it again.' : 'Another call on the radio: someone else is stuck up there.'); } }
    else story.retryT = 0;
    return;
  }
  if (gp.state !== 'flying') return;
  if (C.setup === 'siv') {
    if (!gp.wt && typeof troubleNew === 'function') { gp.wt = troubleNew(); story.madeWt = true; }   // the drill works even with wing trouble off
    if (gp.wt && !wtBusy(gp) && !gp.wt.res && gp.wt.packed && gp.py - terrainHeight(gp.px, gp.pz) > 300) {
      storySay('tara', 'Folding your left side now. Lean right, and pump!');
      troubleCollapse(gp, 'asym', 1, 0.55); story.setupDone = true;
    }
  } else if (typeof enc !== 'undefined' && !enc.cur && typeof encStart === 'function') {
    if (encStart(gp, C.setup)) story.setupDone = true;
  }
}
