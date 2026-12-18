// ---- Settings: comfort and access, install to phone (play offline), and moving your logbook to another browser ----
// One panel, shown from the title screen (⚙ Settings) and as a phone app in flight. Saved on this device only.
const SET_KEY = 'billing-sky.settings.v1';
const SET_ROWS = [   // [key, label, what it does, [[value, button], ...]]
  ['lang', 'Language', 'Menus in Hindi: headings, buttons and labels (beta: a first translation, help text stays in English)', [['en', 'English'], ['hi', 'हिन्दी']]],
  ['gfx', 'Graphics', 'Auto keeps the device cool and adapts as you play · Smooth uses every frame the screen offers (a phone gets warm) · Sharp holds full detail · Battery saver draws fewer pixels at 30 fps',
    [['auto', 'Auto'], ['smooth', 'Smooth'], ['sharp', 'Sharp'], ['saver', 'Battery saver']]],
  ['text', 'Text size', 'Menus, the phone and the lines people say to you', [[1, 'Normal'], [1.15, 'Large'], [1.3, 'Larger']]],
  ['motion', 'Motion', 'Reduced: no camera shake, and the menus stay still', [['full', 'Full'], ['calm', 'Reduced']]],
  ['eyes', 'Walking view', 'On foot: through your own eyes, the mouse turning your head · or from behind · C changes it as you walk', [[1, 'Eye level'], [0, 'From behind']]],
  ['flash', 'Flashes', 'Soft: lightning and the screen flashes on hits and rings dimmed to a fifth', [['full', 'Full'], ['soft', 'Soft']]],
  ['ai', 'Computer pilots', 'The ten pilots who share the Bir thermals with you (and show you where they are)', [[1, 'On'], [0, 'Off']]],
  ['sound', 'Sound', 'Wind, the vario and the chimes · V in flight', [[1, 'On'], [0, 'Off']]],
  ['music', 'Music', 'Bansuri, sitar or santoor with tabla: the raga follows the place, the hour and the rain · O in flight', [[1, 'Full'], [0.5, 'Soft'], [0, 'Off']]],
  ['nature', 'Nature sounds', 'Birds, rivers, the sea, rain, crickets and bells around you', [[1, 'Full'], [0.5, 'Soft'], [0, 'Off']]],
  ['space', 'Directional sound', 'Hear temples, water, animals and aircraft from where they are. Headphones: all round you, front and back too · Speakers: left and right', [['3d', 'Headphones'], ['lr', 'Speakers'], ['off', 'Off']]],
  ['vario', 'Vario beeps', 'The beeps that tell you how fast you are climbing', [[1, 'Full'], [0.4, 'Soft'], [0, 'Off']]],
  ['sky', 'Bir sky', 'Real: today\'s forecast for Bir from Open-Meteo (CC BY 4.0), fetched by the pilots server for Bir only · needs a connection, else the game\'s own sky', [['game', 'Game'], ['real', 'Real']]],
  ['tilt', 'Tilt steering', 'Phones and tablets: lean the device left and right to turn (iPhone and iPad ask for motion access first) · Flipped if it turns the wrong way', [['off', 'Off'], ['on', 'On'], ['flip', 'Flipped']]],
  ['rumble', 'Rumble', 'A controller (and an Android phone) shakes on a hard landing, a crash, a collapse and close thunder', [[1, 'On'], [0, 'Off']]],
  ['easy', 'Easy mode', 'For young pilots: gentler wind, a longer glide, bigger rings, no wing collapses and no crashes (a bump just sets you down)', [[0, 'Off'], [1, 'On']]],
  ['help', 'Flying help', 'The glider leans gently toward a ring or power-up you are already nearly lined up with · you still do the flying', [[1.6, 'Strong'], [1, 'Gentle'], [0, 'Off']]],
  ['cruise', 'Cruise', 'Fast over open country on long flights · G in flight', [[1, 'On'], [0, 'Off']]],
];
const reducedMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const SET_DEF = { gfx: 'auto', text: 1, motion: reducedMotion() ? 'calm' : 'full', flash: 'full', ai: 1, sound: 1, music: 1, nature: 1, space: '3d', vario: 1, sky: 'game', tilt: 'off', rumble: 1, lang: 'en', help: 1, easy: 0, eyes: 1 };
function settingsLoad() {
  let s = {}; try { s = JSON.parse(localStorage.getItem(SET_KEY)) || {}; } catch (e) { /* private mode */ }
  const out = {};
  for (const k in SET_DEF) { const row = SET_ROWS.find(r => r[0] === k); out[k] = row && row[3].some(o => o[0] === s[k]) ? s[k] : SET_DEF[k]; }
  return out;
}
function settingsSave() { try { localStorage.setItem(SET_KEY, JSON.stringify(settings)); } catch (e) { /* ignore */ } }
const settings = settingsLoad();
const setNow = k => k === 'cruise' ? (cruiseOn ? 1 : 0) : settings[k];   // cruise keeps its own key (physics.js)
function settingsApply() {
  gfxSet(settings.gfx); run.help = settings.help; run.easy = settings.easy; eye.foot = !!settings.eyes;
  if (typeof i18nSet === 'function') i18nSet(settings.lang);
  document.documentElement.style.setProperty('--tz', String(settings.text));
  const calm = settings.motion === 'calm';
  document.body.classList.toggle('calm', calm); comfort.shake = calm ? 0 : 1;
  comfort.flash = settings.flash === 'soft' ? 0.2 : 1;
  aiSet(settings.ai); audioSet(settings.sound); audio.natVol = settings.nature; spaceMode(settings.space); audio.varioVol = settings.vario; musicSet(settings.music);
  if (typeof wxRealSet === 'function' && wxReal.use !== (settings.sky === 'real')) wxRealSet(settings.sky === 'real');
  if (settingsLate) {   // tilt.js and gamepad.js load after this file and read the settings themselves the first time
    if ((tilt.on ? (tilt.flip ? 'flip' : 'on') : 'off') !== settings.tilt) tiltSet(settings.tilt, settingsTap);
    rumble.on = !!settings.rumble;
  }
}
let settingsLate = false;   // set by gamepad.js, the last file: from then on tilt and rumble can be changed here
let settingsTap = false;   // settingsSet runs straight from a tap: tilt may ask for motion access then
function settingsSet(k, v) {
  if (k === 'cruise') { if (setNow('cruise') !== v) cruiseToggle(); }
  else { settings[k] = v; settingsSave(); settingsTap = true; try { settingsApply(); } finally { settingsTap = false; } }
  if (k === 'lang') { settingsRender(); return; }   // the whole panel in the new language
  settingsMark();
}
// V, O and G in flight change the same things: keep the saved copy in step
function settingsSync() { settings.sound = audio.on ? 1 : 0; settings.music = mus.on ? mus.vol : 0; settingsSave(); }
settingsApply();

// ---- install to phone and play offline (tools/pwa.js writes manifest.webmanifest, sw.js and the icons) ----
const pwa = { prompt: null, standalone: false, ios: false, offline: false, secure: false, file: location.protocol === 'file:' };
function pwaInit() {
  try { pwa.standalone = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true; } catch (e) { /* old browser */ }
  // iPadOS asks for the desktop site as a Mac, but with touch; Android never counts, even where it says MacIntel (an emulator)
  pwa.ios = !/Android/i.test(navigator.userAgent) && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  const h = location.hostname;
  pwa.secure = location.protocol === 'https:' || (location.protocol === 'http:' && (h === 'localhost' || h === '127.0.0.1' || h === '[::1]'));
  // Chrome and Edge offer their own install prompt: keep it for our button instead of the browser's mini bar
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); pwa.prompt = e; pwaRefresh(); });
  addEventListener('appinstalled', () => { pwa.prompt = null; toast('📲 Installed', 'Billing Sky is on your home screen and opens with no network'); pwaRefresh(); });
  if (!pwa.secure || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { pwa.offline = true; pwaRefresh(); }).catch(() => { /* no offline copy: the game still runs */ });
  // an installed app may keep its saved games even when the device runs short of space
  if (pwa.standalone && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
// where installing stands, and what to do: [headline, how]
function pwaState() {
  if (pwa.standalone) return ['✓ Installed', 'You are flying the installed app. It opens and flies with no network; Pilots of Bharat, the shared photos and the XC League wait for one.'];
  if (pwa.file) return ['Open it from the web', 'This copy runs from a file on this computer. To install it, open the game from its web address (https).'];
  if (!pwa.secure) return ['Needs https', 'Browsers install games only from a secure (https) address.'];
  if (pwa.prompt) return ['Ready to install', 'Puts Billing Sky on your home screen or desktop. It opens full screen and flies with no network.'];
  if (pwa.ios) return ['Add to Home Screen', 'Tap Share (the square with the arrow), then Add to Home Screen. Chrome, Edge and Firefox on iPhone and iPad have it in their share menu too. On iPhone and iPad the installed app keeps its own logbook: save yours below and load it there.'];
  return ['Install from the browser', 'Chrome or Edge: the install icon at the right of the address bar, or the ⋮ menu › Install. Android: ⋮ › Add to Home screen. Safari on a Mac: File › Add to Dock.'];
}
function pwaInstall() {
  const p = pwa.prompt; if (!p) return false;
  pwa.prompt = null;   // a prompt can be shown once
  Promise.resolve(p.prompt()).catch(() => {});
  Promise.resolve(p.userChoice).then(c => { if (!c || c.outcome !== 'accepted') pwaRefresh(); }).catch(() => {});
  return true;
}
// the title screen's install card, and the settings panel, follow the prompt as it comes and goes
const pwaCard = () => pwa.standalone || !pwa.prompt && !pwa.ios ? '' :
  '<button class="card mini" data-act="install"><b>📲 Install</b><em>' + (pwa.prompt ? 'home screen · plays offline' : 'Add to Home Screen') + '</em></button>';
function pwaRefresh() {
  const slot = document.getElementById('pwaSlot');
  if (slot) {
    slot.innerHTML = pwaCard();
    const b = slot.querySelector('[data-act]'); if (b) b.addEventListener('click', () => { const f = uiKeys.install; if (f) f(); });
  }
  if (document.querySelector('#ui .sets')) settingsRender();
}
function pwaTitleInstall() { if (!pwaInstall()) settingsScreen('app'); }

// ---- the logbook as a file: to another browser, or into the installed app (on iPhone it starts empty) ----
// Your pilot name, secret key and home never go in it: home places lose their coordinates and the city's name.
function backupScrub(o, city) {
  if (Array.isArray(o)) return o.map(x => backupScrub(x, city));
  if (o && typeof o === 'object') {
    const r = {};
    for (const k in o) if (!(o.home && (k === 'lat' || k === 'lon'))) r[k] = backupScrub(o[k], city);
    return r;
  }
  return typeof o === 'string' && city && o.toLowerCase().includes(city.toLowerCase()) ? o.split(new RegExp(city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')).join('Home') : o;
}
function backupData() {
  saveLog(logbook);
  const city = mp.me && mp.me.home && mp.me.home.city && mp.me.home.city.length >= 3 ? mp.me.home.city : '';
  const lb = backupScrub(JSON.parse(JSON.stringify(logbook)), city);
  if (lb.trail) lb.trail = lb.trail.filter(s => !s.home);
  if (lb.lastLand && (SITES[lb.lastLand[5] - 3] || {}).home) delete lb.lastLand;   // where you stood on your home ground stays here
  return { app: 'billing-sky', kind: 'logbook', v: 1, at: new Date().toISOString(), logbook: lb, settings: Object.assign({}, settings) };
}
function backupSave() {
  const data = backupData(), name = 'billing-sky-logbook-' + data.at.slice(0, 10) + '.json';
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  try {   // iPhone and iPad: the share sheet (Save to Files) works in the installed app too
    const f = new File([blob], name, { type: 'application/json' });
    if (pwa.ios && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: 'Billing Sky logbook' }).catch(() => {}); return; }
  } catch (e) { /* no File or share: download it */ }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  toast('💾 Logbook saved', name);
}
// a saved logbook, checked: null if the file is not one
function backupRead(text) {
  let d; try { d = JSON.parse(text); } catch (e) { return null; }
  const L = d && d.logbook;
  if (!d || d.app !== 'billing-sky' || d.kind !== 'logbook' || !L || typeof L !== 'object' || Array.isArray(L) || !L.best || typeof L.best !== 'object') return null;
  for (const k of ['flights', 'landings', 'airtime']) if (typeof L[k] !== 'number' || !(L[k] >= 0)) L[k] = 0;
  return d;
}
function backupLoad(back) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.addEventListener('change', () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    if (f.size > 8e6) { toast('📂 Not a Billing Sky logbook', 'That file is far too big'); return; }
    f.text().then(t => { const d = backupRead(t); if (!d) toast('📂 Not a Billing Sky logbook', 'Pick a file saved from Settings · Save logbook'); else backupAsk(d, back); },
      () => toast('📂 Could not read that file', ''));
  });
  inp.click();
}
function backupAsk(d, back) {
  const L = d.logbook, sum = l => (l.flights || 0) + ' flights · ' + (l.landings || 0) + ' landings · ' + Object.keys(l.places || {}).length + ' places · ◉ ' + ((l.endless && l.endless.coins) || 0);
  const when = new Date(d.at); const day = isNaN(when) ? 'unknown date' : when.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  show('<div class="panel brief"><small>Settings</small><h2>📂 Load this logbook?</h2>' +
    '<ul class="lines"><li><b>From the file</b> (saved ' + esc(day) + '): ' + esc(sum(L)) + '</li><li><b>On this device now</b>: ' + esc(sum(logbook)) + '</li></ul>' +
    '<p class="sub">It replaces the logbook on this device' + (mp.me && mp.me.account ? ', and the one on your pilot account the next time you are online' : '') + '. Photos and flight tracks stay where they were taken. The game restarts.</p>' +
    '<div class="btns"><button class="primary" data-act="yes">Replace my logbook</button><button data-act="back">Keep mine</button></div></div>',
  { yes: () => {
    logbook = L; run.on = false; saveLog(logbook);
    if (d.settings && typeof d.settings === 'object') try { localStorage.setItem(SET_KEY, JSON.stringify(d.settings)); } catch (e) { /* ignore */ }   // checked again as it loads
    location.reload();
  }, back, go: back });
}

// ---- the panel ----
let setView = 'title';   // 'title' (its own screen) or 'phone' (the phone app)
function settingsBody() {
  const [head, how] = pwaState();
  const rows = SET_ROWS.map(([k, label, what, opts]) => '<div class="set"><div><b>' + label + '</b><em>' + esc(what) + '</em></div><div class="seg" role="group" aria-label="' + label + '">' +
    opts.map(([v, t], i) => '<button data-act="set:' + k + ':' + i + '" class="' + (setNow(k) === v ? 'on' : '') + '" aria-pressed="' + (setNow(k) === v) + '">' + t + '</button>').join('') + '</div></div>').join('');
  return '<div class="sets">' + rows +
    '<h3 id="setApp">App</h3>' +
    '<div class="set"><div><b>📲 ' + esc(head) + '</b><em>' + esc(how) + '</em>' +
      (pwa.offline && !pwa.standalone ? '<em class="ok">✓ Ready offline in this browser too: it opens with no network once it has loaded here.</em>' : '') + '</div>' +
      (pwa.prompt && !pwa.standalone ? '<div class="seg"><button data-act="install" class="on">Install</button></div>' : '') + '</div>' +
    '<div class="set"><div><b>💾 Your logbook</b><em>Save it to a file to move to another browser or the installed app, then load it there. It holds your progress, wings and coins; your pilot name, key and home stay here.' +
      (mp.me && mp.me.account ? ' Signed in to a pilot account, your logbook also follows you to any device.' : '') + '</em></div>' +
      '<div class="seg"><button data-act="bsave">Save</button><button data-act="bload">Load</button></div></div>' +
    '</div>';
}
function settingsKeys(back) {
  const k = { install: () => { pwaInstall(); }, bsave: backupSave, bload: () => backupLoad(back) };
  for (const [key, , , opts] of SET_ROWS) opts.forEach(([v], i) => { k['set:' + key + ':' + i] = () => settingsSet(key, v); });
  return k;
}
// after a change: light the chosen buttons without redrawing the panel (it keeps its scroll and focus)
function settingsMark() {
  uiRoot.querySelectorAll('[data-act^="set:"]').forEach(b => {
    const [, key, i] = b.dataset.act.split(':'), row = SET_ROWS.find(r => r[0] === key), on = !!row && setNow(key) === row[3][+i][0];
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
  });
}
function settingsScreen(at) {
  setView = 'title';
  show('<div class="panel brief settings"><small>Billing Sky</small><h2>⚙ Settings</h2>' + settingsBody() +
    '<div class="btns"><button class="primary" data-act="back">Done (Esc)</button></div></div>', Object.assign(settingsKeys(settingsScreen), { back: titleScreen }));   // no Space-for-Done: Space presses the button in focus
  if (at === 'app') { const el = document.getElementById('setApp'); if (el) el.scrollIntoView({ block: 'start' }); }
}
function phoneSettings() {
  setView = 'phone';
  show('<div class="panel brief phone">' + phoneBar() + '<h3>⚙ Settings</h3>' + settingsBody() + phoneFoot() + '</div>', phoneKeys(settingsKeys(() => { phone.app = 'settings'; phoneSettings(); })));
}
function settingsRender() { if (setView === 'phone' && phone.app === 'settings') phoneSettings(); else if (setView === 'title' && document.querySelector('#ui .settings')) settingsScreen(); }
const settingsBadge = () => ({ auto: 'Auto', smooth: 'Smooth', sharp: 'Sharp', saver: 'Saver' }[settings.gfx]) + ' · ' + (settings.sound ? '🔊' : '🔇') + (settings.music ? ' 🎵' : '');
pwaInit();
