// ---- phones: one short message at a time, and one big button that does whatever makes sense right now ----
// (pure: no page needed, so the tests can check it; touch.js and game.js draw it)

// the keyboard words a phone has no use for: "E to explore", "L for the glider", "press P", "Space to jump"
const PHONE_KEYWORDS = /(^|[\s,(·])(?:Hold )?(?:[EFLPGBXYZQ](?:\/[EFLPGBXYZQ])?|Space|Shift|Esc|Enter)\s+(?:to|for)\s+[^·,)]*/g;
// any line, keys taken out but nothing shortened (pop-ups, the cruise line, the explorer's hint)
function phoneNoKeys(t) {
  return String(t || '')
    .replace(/drag or ← → to fly round · W\/S closer or farther/, 'drag to fly round')
    .replace(/\bW A S D to /g, 'stick to ').replace(/\bA\/D to choose\b/g, 'stick left or right to choose').replace(/\bA\/D to get\b/g, 'stick left or right to get').replace(/\bW serves from anywhere\b/g, 'stick up to serve').replace(/\bS to run home\b/g, 'stick down to run home')   // the games of khel.js
    .replace(/\bB ready\b/g, 'Boost ready').replace(/\bhold W\b/gi, 'push the stick up').replace(/\bhold S\b/gi, 'pull the stick down')
    .replace(/\s+and press [A-Z]\b/g, '')
    .replace(/\b(?:then )?press [A-Z]\b/g, 'tap the big button')
    .replace(PHONE_KEYWORDS, '$1')
    .replace(/\s*·\s*(?:[A-Z]|Space|Esc)\s*$/, '')
    .replace(/(?:\s*·){2,}/g, ' ·').replace(/^(🏏|🤼|🪜|🫖)\s*·\s*/u, '$1 ').replace(/\s*,\s*(?=·|$)/g, '').replace(/\s+/g, ' ').replace(/[\s·,]+$/, '').trim();
}
function phoneTip(t, most) {
  most = most || 64;
  const s = phoneNoKeys(t);
  const segs = s.split(/\s+·\s+/).map(x => x.replace(/[\s,]+$/, '').trim()).filter(Boolean);
  if (!segs.length) return '';
  if (segs.length > 1 && /^\S+ \d+\/\d+$/.test(segs[0])) { segs.splice(0, 2, segs[0] + ' · ' + segs[1]); most += 8; }   // a mission's step number never stands alone (raaz.js)
  let out = segs[0];
  for (let i = 1; i < segs.length && (out + ' · ' + segs[i]).length <= most; i++) out += ' · ' + segs[i];
  if (out.length > most + 14) out = out.slice(0, most + 12).replace(/\s+\S*$/, '') + '…';
  return out;
}

// an icon for what the button will do
const TACT_ICON = [[/explor/i, '🧭'], [/darshan|bell|pray|aarti|temple|offer/i, '🛕'], [/greet|hello|talk|say|chat|namaste/i, '👋'], [/tast|eat|chai|food|thali/i, '🍛'],
  [/board|ride|drive|jeep|bike/i, '🚲'], [/photo|snap|picture/i, '📷'], [/pet|dog|cow/i, '🐾'], [/buy|shop/i, '🛍']];
const tactIcon = w => { for (const [re, ic] of TACT_ICON) if (re.test(w)) return ic; return '👆'; };
const tactWord = w => { const p = String(w).replace(/^[\s—–-]+/, '').replace(/^(?:the|a|an)\s+/i, '').trim().split(/\s+/), v = p[0] + (/^(?:off|on|in|out|up|down)$/i.test(p[1] || '') ? ' ' + p[1] : ''); return v.charAt(0).toUpperCase() + v.slice(1); };   // the verb: Explore, Darshan, Get off

// tips: the hint lines; ctl: the key chips as [key, what]; st: { walking, flying, vehicle }
// returns { key, label } for the one big button, or null when there is nothing to do
function touchAction(tips, ctl, st) {
  st = st || {};
  tips = tips || []; ctl = ctl || [];
  if (st.walking) for (const t of tips) { const m = t.match(/^(?:📓|📮|📻).*\bE to (talk|go inside)/); if (m) return { key: 'KeyE', label: m[1] === 'talk' ? '👋 Talk' : '🚪 Go in' }; }   // a mission comes first (raaz.js)
  if (tips.some(t => /^(?:📓|📮|📻).*\bpress P\b/.test(t))) return { key: 'KeyP', label: '📷 Photo' };
  for (const t of tips) if (/\bQ to leave\b/.test(t)) { const m = st.walking && t.match(/\bE to ([^·,]+)/); return m ? { key: 'KeyE', label: '🙏 ' + m[1].trim().replace(/^./, c => c.toUpperCase()) } : { key: 'KeyQ', label: '✖ Leave' }; }   // a temple festival (utsav.js)
  for (const t of tips) {   // a ride or game at this place (fun.js): its own action while on it, else getting on
    if (/\bQ to (?:get off|stop)/.test(t)) { const k = t.match(/^(🏏|🤼|🪜|🫖) /); if (k || /\bSpace\b/.test(t)) { const s = t.match(/Space to (\w+)/); return { key: 'Space', label: k ? k[1] + ' ' + { '🏏': 'Swing', '🤼': 'Lunge', '🪜': 'Jump' , '🫖': s ? s[1].charAt(0).toUpperCase() + s[1].slice(1) : 'Pour' }[k[1]] : '✨ Now!' }; } return { key: 'KeyQ', label: '✖ Get off' }; }
    const m = (st.walking || st.flying) && t.match(/^(\S+) .*\bQ to (?:\S+) (?:the |a |across the )?([\w-]+)/); if (m) return { key: 'KeyQ', label: m[1] + (/\bQ to (?:join|light|set out)\b/.test(t) ? ' Join' : ' Play') };
  }
  if (!st.vehicle && tips.some(t => /\bpress P\b/.test(t))) return { key: 'KeyP', label: '📷 Photo' };   // (riding, the big button is the way off: the camera has its own button)
  const e = ctl.find(c => c[0] === 'E' && /\w/.test(c[1]));
  if (e && st.walking) { const w = tactWord(e[1]); return { key: 'KeyE', label: tactIcon(e[1]) + ' ' + w }; }
  if (st.walking) for (const t of tips) { const m = t.match(/\bE\s+(?:to|for)\s+([^·,]+)/); if (m) return { key: 'KeyE', label: tactIcon(m[1]) + ' ' + tactWord(m[1]) }; }
  const f = ctl.find(c => c[0] === 'F' && /\w/.test(c[1]));
  if (f && (st.walking || st.vehicle)) return { key: 'KeyF', label: (st.vehicle ? '🚶 ' : '🚲 ') + tactWord(f[1]) };
  if (st.vehicle) return { key: 'KeyF', label: '🚶 Get off' };
  if (st.walking) return st.inside ? null : { key: 'KeyL', label: '🪂 Fly' };   // nobody flies off from inside a temple
  return null;
}

// the thumb stick: x, y in -1..1 (right and down positive), was: the last answer. Steering grows with the push, and a push
// that is mostly up or down steers nothing: a thumb never goes straight up. w and s hold on a little once on, so they do not flicker
function stickRead(x, y, was) {
  const ax = Math.min(1, Math.abs(x)), dz = 0.12 + 0.2 * Math.min(1, Math.abs(y)), v = Math.max(0, (ax - dz) / (1 - dz));
  return { steer: v ? -Math.sign(x) * Math.pow(v, 1.5) : 0, w: y < (was && was.w ? -0.12 : -0.28), s: y > (was && was.s ? 0.2 : 0.42), full: y < -0.7 && Math.hypot(x, y) > 0.96,
    a: x < -0.4, d: x > 0.4 };
}
// the small buttons, by what you are doing: id → [icon, word, key, held while pressed]
const PHONE_BTN = {
  jump: ['⤒', 'Jump', 'Space', 1], hop: ['⤒', 'Hop', 'Space', 1], up: ['▲', 'Up', 'Space', 1], sink: ['▼', 'Down', 'ShiftLeft', 1], dive: ['▼', 'Dive', 'Space', 1], climb: ['▲', 'Climb', 'ArrowDown', 1],
  whistle: ['📯', 'Whistle', 'Space', 1], launch: ['🚀', 'Launch', 'Space', 1], home: ['🌏', 'Home', 'KeyE'], boost: ['🚀', 'Boost', 'KeyB'], gearUp: ['+', 'Gear', 'KeyE'], gearDn: ['−', 'Gear', 'KeyQ'],
  ride: ['🚲', 'Ride', 'KeyF'], go: ['🪂', 'Travel', 'KeyL'], leave: ['✖', 'Leave', 'KeyQ'],
};
// veh numbers: vehicles.js and modes.js (VEH)
function phoneButtons(st, actKey) {
  let L = [];
  if (st.seated) L = ['leave'];
  else if (st.inside) L = [];
  else if (st.walking) L = ['jump', 'ride', 'go'];
  else if (st.flying) L = ['dive', 'climb', 'boost'];
  else if (st.vehicle) {
    const V = VEH, v = st.veh, gears = ['boost', 'gearDn', 'gearUp'];
    L = v === V.HELI ? ['up', 'sink', ...gears] : v === V.JET || v === V.PLANE ? ['up', 'sink', 'boost'] : v === V.ROCKET ? ['launch', 'home'] : v === V.BOAT ? ['boost'] : v === V.TRAIN ? ['whistle', ...gears] : v === V.YAK || v === V.RAFT ? gears : ['hop', ...gears];
  }
  return L.filter(k => PHONE_BTN[k][2] !== actKey);   // never the same thing twice
}
// pushed all the way up: run on foot, the faster pace on wheels, skates and hooves. In the air Shift means down, so never there
const phoneSprint = st => !!(st.walking || st.vehicle && (st.veh === VEH.BIKE || st.veh === VEH.SKATE || st.veh === VEH.YAK));
// the title screen on a phone: no key names on the cards, and the list of controls is the one for thumbs
const PHONE_HELP = [['Left thumb', 'put it down anywhere low on the left and drag: a little turns a little, all the way turns hard. Up goes faster, down brakes or backs up; all the way up runs'],
  ['Orange button', 'does what makes sense where you are: Explore, Talk, Get off, Fly'], ['Round buttons', 'change with what you ride: Jump, Boost, Gear, Up and Down'],
  ['Flying', 'Climb and Dive on the right, Boost for speed'], ['👁', 'changes the view. In orbit view, or through your own eyes, drag on the screen to look round'], ['📷', 'takes a photo, kept in the Gallery'],
  ['☰', 'the maps, ways to travel, weather, time, radio, the phone and full screen'], ['Tilt', 'steer by leaning the phone: Settings › Tilt steering']];
function phoneTitle(html, phone) {
  if (!phone) return html;
  return html.replace('<small>Enter · Y</small>', '<small>Start here</small>').replace(/ · [PJG](?=<\/em>)/g, '').replace('Scroll to zoom in', 'Pinch to zoom in')
    .replace(/<summary>⌨ Controls<\/summary><ul class="ctl">[\s\S]*?<\/ul>/, '<summary>👍 Controls</summary><ul class="ctl">' + PHONE_HELP.map(h => '<li><b>' + h[0] + '</b> ' + h[1] + '</li>').join('') + '</ul>');
}
