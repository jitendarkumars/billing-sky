// ---- phones: one short message at a time, and one big button that does whatever makes sense right now ----
// (pure: no page needed, so the tests can check it; touch.js and game.js draw it)

// the keyboard words a phone has no use for: "E to explore", "L for the glider", "press P", "Space to jump"
const PHONE_KEYWORDS = /(^|[\s,(·])(?:Hold )?(?:[EFLPGBXYZQ](?:\/[EFLPGBXYZQ])?|Space|Shift|Esc|Enter)\s+(?:to|for)\s+[^·,)]*/g;
// any line, keys taken out but nothing shortened (pop-ups, the cruise line, the explorer's hint)
function phoneNoKeys(t) {
  return String(t || '')
    .replace(/drag or ← → to fly round · W\/S closer or farther/, 'drag to fly round')
    .replace(/\bW A S D to /g, 'stick to ').replace(/\bA\/D to choose\b/g, 'stick left or right to choose').replace(/\bA\/D to get\b/g, 'stick left or right to get').replace(/\bW serves from anywhere\b/g, 'stick up to serve').replace(/\bS to run home\b/g, 'stick down to run home')   // the games of khel.js
    .replace(/\bhold W\b/gi, 'push the stick up').replace(/\bhold S\b/gi, 'pull the stick down')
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
  if (tips.some(t => /\bpress P\b/.test(t))) return { key: 'KeyP', label: '📷 Photo' };
  const e = ctl.find(c => c[0] === 'E' && /\w/.test(c[1]));
  if (e && st.walking) { const w = tactWord(e[1]); return { key: 'KeyE', label: tactIcon(e[1]) + ' ' + w }; }
  if (st.walking) for (const t of tips) { const m = t.match(/\bE\s+(?:to|for)\s+([^·,]+)/); if (m) return { key: 'KeyE', label: tactIcon(m[1]) + ' ' + tactWord(m[1]) }; }
  const f = ctl.find(c => c[0] === 'F' && /\w/.test(c[1]));
  if (f && (st.walking || st.vehicle)) return { key: 'KeyF', label: (st.vehicle ? '🚶 ' : '🚲 ') + tactWord(f[1]) };
  if (st.vehicle) return { key: 'KeyF', label: '🚶 Get off' };
  if (st.walking) return st.inside ? null : { key: 'KeyL', label: '🪂 Fly' };   // nobody flies off from inside a temple
  return null;
}
