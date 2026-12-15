// ---- the gear shop (in the phone): spend coins on kit that changes how you fly ----
// Coins spent are counted apart from coins collected, so wings unlocked by your collected total stay unlocked.
// DOM-free (runs in node for the tests): items live in the logbook's gear, shopApply() puts them on the pilot.
const SHOP = [
  { id: 'vario', name: '📟 Pro vario', price: 150, desc: 'Beeps from +0.1 m/s of climb (the stock one waits for +0.6), a low sink alarm below −3 m/s, a 20-second climb average, and an arrow back to the strongest lift you flew through' },
  { id: 'wingA', name: '🪂 Stable wing (EN-A)', price: 300, desc: 'A forgiving school wing: 40% fewer collapses in rough air' },
  { id: 'steer', name: '🎯 Steerable reserve', price: 250, desc: 'Comes down at 3.7 m/s instead of 4.8, and steers with A/D' },
  { id: 'o2', name: '🫁 Oxygen kit', price: 200, desc: 'Breathe easy above 5,500 m: no hypoxia (dim view, slow hands)' },
  { id: 'rain', name: '🧥 Rain-proof coating', price: 120, desc: 'A wet wing sinks faster; coated, it loses only half as much in rain' },
  { id: 'jeep', name: '🚙 4×4 for the crew', price: 280, desc: 'Your retrieve jeep drives 40% faster' },
  { id: 'repair', name: '🪡 Wing repair', price: 40, once: true, desc: 'Fix a torn wing and repack the reserve where you stand' },
];
const HYPOXIA_ALT = 5500;   // metres above sea level: without oxygen, after a while up here the view dims and the hands slow

function shopCoins(L, runCoins) { const eb = L.endless || {}; return (eb.coins || 0) + (runCoins || 0) - (L.spent || 0); }
function shopOwned(L, id) { return !!(L.gear || {})[id]; }
// buy an item: returns { ok, msg }
function shopBuy(L, id, runCoins, gp) {
  const it = SHOP.find(s => s.id === id);
  if (!it) return { ok: false, msg: 'No such item' };
  if (!it.once && shopOwned(L, id)) return { ok: false, msg: 'You already have the ' + it.name.replace(/^\S+ /, '') };
  if (it.id === 'repair' && !(gp && gp.wt && (gp.wt.torn || !gp.wt.packed))) return { ok: false, msg: 'Your wing and reserve are fine' };
  if (shopCoins(L, runCoins) < it.price) return { ok: false, msg: 'Not enough coins: ' + it.price + ' needed, you have ' + Math.max(0, shopCoins(L, runCoins)) };
  L.spent = (L.spent || 0) + it.price;
  if (it.id === 'repair') { gp.wt.torn = false; gp.wt.packed = true; gp.wt.down = false; return { ok: true, msg: '🪡 Wing stitched and reserve repacked · good to fly' }; }
  L.gear = L.gear || {}; L.gear[id] = Date.now();
  if (gp) shopApply(gp, L);
  return { ok: true, msg: 'Bought: ' + it.name };
}
// put owned kit on the pilot (and the crew)
function shopApply(gp, L) {
  L = L || (typeof logbook !== 'undefined' ? logbook : {});
  if (gp.wt) { gp.wt.gearA = shopOwned(L, 'wingA'); gp.wt.steerRes = shopOwned(L, 'steer'); }
  gp.gearVario = shopOwned(L, 'vario'); gp.gearO2 = shopOwned(L, 'o2'); gp.gearRain = shopOwned(L, 'rain');
  if (typeof crew !== 'undefined') crew.fast = shopOwned(L, 'jeep') ? 1.4 : 1;
}
// hypoxia: builds over ~40 s above HYPOXIA_ALT without oxygen, clears over ~10 s lower down. 0..1
function hypoxiaStep(gp, dt) {
  const alt = gp.py - (typeof altOffset === 'function' ? altOffset(gp.px, gp.pz) : 0);
  const bottle = typeof hike !== 'undefined' && hike.on && hike.route === 'leh' && hike.o2 > 0;   // the expedition's bottle (hike.js)
  const high = gp.state === 'flying' && alt > HYPOXIA_ALT && !gp.gearO2 && !bottle;
  gp.hypoxia = Math.max(0, Math.min(1, (gp.hypoxia || 0) + (high ? dt / 40 : -dt / 10)));
  return gp.hypoxia;
}
// the pro vario: a 20-second climb average and a "thermal assistant" arrow to the strongest lift felt lately
// (real varios remember where the core was, because you keep falling out of it while circling)
const VARIO_ARROWS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
function varioStep(gp, dt) {
  const v = gp.vst || (gp.vst = { avg: 0, best: -99, bx: 0, bz: 0 });
  if (gp.state !== 'flying') { v.avg = 0; v.best = -99; return v; }
  v.avg += (gp.vy - v.avg) * Math.min(1, dt / 20);
  v.best -= dt * 0.03;                   // remembered lift fades (a 3 m/s core is forgotten after ~1.5 min), so a stronger core nearby wins
  if (gp.vy > v.best) { v.best = gp.vy; v.bx = gp.px; v.bz = gp.pz; }
  return v;
}
function varioText(gp) {
  const v = gp.vst; if (!v) return '';
  let s = '  ·  avg ' + (v.avg >= 0 ? '+' : '') + v.avg.toFixed(1);
  const dx = v.bx - gp.px, dz = v.bz - gp.pz, d = Math.hypot(dx, dz);
  if (v.best > 0.5 && d > 30 && d < 800) {
    let rel = Math.atan2(dx, dz) - gp.heading; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    s += '  ·  core ' + VARIO_ARROWS[((Math.round(rel / (Math.PI / 4)) % 8) + 8) % 8] + ' ' + Math.round(d) + ' m';
  }
  return s;
}
