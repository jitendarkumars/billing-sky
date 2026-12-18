#!/usr/bin/env node
// Concatenate source/*.js into the single-file index.html (no build deps).
const fs = require('fs');
const path = require('path');
const { PWA_HEAD, SHARE_HEAD, pwaWrite } = require('./pwa.js');
const { BOOT_CSS, BOOT_HTML } = require('./boot.js');

const files = ['math.js', 'noise.js', 'dem-data.js', 'water-data.js', 'valleys-data.js', 'valleys.js', 'dem.js', 'regions.js', 'circuits-data.js', 'circuits.js', 'physics.js', 'solid.js', 'models-data.js', 'deity-data.js', 'garden-data.js', 'kit-models.js', 'models.js', 'bodies.js', 'vehicles.js', 'autopilot.js', 'pilot.js', 'missions.js', 'endless.js', 'quests.js', 'people.js', 'env.js', 'shade.js', 'power.js', 'weather.js', 'storms.js', 'trouble.js', 'wingclass.js', 'landing.js', 'shop.js', 'kashi.js', 'sites.js', 'monuments.js', 'modes.js', 'places.js', 'crew.js', 'encounters.js', 'xc.js', 'comp.js', 'story.js', 'tandem.js', 'school.js', 'hike.js', 'aipilots.js', 'feed.js', 'shots.js', 'flights.js', 'bharat.js', 'seasons.js', 'coast.js', 'learn.js', 'journey.js', 'hubs.js', 'stops.js', 'stops2.js', 'stops3.js', 'stops4.js', 'scatter.js', 'fx.js', 'scan.js', 'binoculars.js', 'explore.js', 'play.js', 'vijay.js', 'chal.js', 'fun.js', 'mandir.js', 'mandir2.js', 'aadar.js', 'utsav.js', 'utsav2.js', 'utsav3.js', 'khel.js', 'andar.js', 'andar2.js', 'raaz.js', 'raaz2.js', 'raaz3.js', 'garden.js', 'traffic.js', 'wing.js', 'hero-data.js', 'character.js', 'world.js', 'world-data.js', 'wgsl.js', 'synth.js', 'space.js', 'audio.js', 'radio.js', 'i18n.js', 'hud-phone.js', 'lite.js', 'webgl.js', 'game.js', 'indiamap-data.js', 'ui.js', 'settings.js', 'photomode.js', 'replay.js', 'mp.js', 'touch.js', 'tilt.js', 'gamepad.js'];
const srcRoot = path.join(__dirname, '..', 'source');

let js = '';
for (const f of files) {
  js += `\n// ==== ${f} ====\n`;
  js += fs.readFileSync(path.join(srcRoot, f), 'utf8');
}
// every file shares one script: two top-level functions with one name do not fail, the later one silently replaces
// the earlier everywhere (that once broke the monsoon waterfalls), so the build refuses any repeated top-level name
{
  const seen = new Map(), dup = []; let file = '';
  for (const line of js.split('\n')) {
    const fm = line.match(/^\/\/ ==== (.+) ====$/); if (fm) { file = fm[1]; continue; }
    const m = line.match(/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)|^(?:const|let|var|class)\s+([A-Za-z_$][\w$]*)/);
    if (!m) continue;
    const name = m[1] || m[2];
    if (seen.has(name)) dup.push(name + ' (' + seen.get(name) + ' and ' + file + ')'); else seen.set(name, file);
  }
  if (dup.length) { console.error('Top-level names declared twice: ' + dup.join(', ')); process.exit(1); }
  // and a function that declares a local with a top-level name, after using that name, reads the local before it is
  // set (a TDZ ReferenceError at run time: the render loop's command encoder once hid the encounters this way)
  const L = js.split('\n'), bad = []; let fn = -1;
  const esc = n => n.replace(/\$/g, '\\$');
  L.forEach((l, i) => {
    if (/^(?:async\s+)?function\s/.test(l) || /^[A-Za-z_$][\w$.]*\s*=\s*(?:async\s*)?(?:\(|function)/.test(l)) fn = i;
    else if (/^[^\s}\/]/.test(l)) fn = -1;
    const m = l.match(/^  (?:const|let)\s+([A-Za-z_$][\w$]*)\s*=/);
    if (!m || fn < 0 || !seen.has(m[1])) return;
    const re = new RegExp('(^|[^.\\w$])' + esc(m[1]) + '\\b');
    for (let j = fn + 1; j < i; j++) if (re.test(L[j].replace(/\/\/.*$/, ''))) { bad.push(m[1] + ' (used on line ' + (j + 1) + ', then declared locally on line ' + (i + 1) + ')'); break; }
  });
  if (bad.length) { console.error('A local hides a top-level name it was already using: ' + bad.join(', ')); process.exit(1); }
}

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Billing Sky</title>
${SHARE_HEAD}
${PWA_HEAD}
<style>
  html, body { margin: 0; height: 100%; overflow: hidden; background: #10141f; }
  canvas { display: block; width: 100vw; height: 100vh; }
  #msg { position: fixed; left: 50%; bottom: 12vh; transform: translateX(-50%);
    color: #fff; font: 600 22px system-ui; text-shadow: 0 1px 8px #000a; pointer-events: none; }
  body.endless #msg { display: none; }
  #ctl { position: fixed; left: 14px; bottom: 16px; display: flex; flex-direction: column; gap: 5px; pointer-events: none;
    transition: opacity .6s, transform .6s; font: 500 13px system-ui; color: #f3ede4; }
  #ctl.off { opacity: 0; transform: translateX(-12px); }
  #ctl div { display: flex; align-items: center; gap: 8px; background: rgba(12,16,26,.55); backdrop-filter: blur(6px);
    border-radius: 8px; padding: 4px 10px 4px 4px; width: max-content; box-shadow: 0 2px 8px #0004; }
  #ctl b { min-width: 22px; text-align: center; padding: 2px 7px; border-radius: 5px; background: linear-gradient(#ffb347, #e8742a);
    color: #1a1008; font: 700 12px ui-monospace, monospace; box-shadow: 0 2px 0 #8a3d10; }
  #ctl .st { background: none; box-shadow: none; padding: 2px 4px; color: #ffd08a; font-weight: 700; }
  #tip { position: fixed; left: 50%; bottom: 10vh; transform: translateX(-50%); max-width: min(560px, 80vw); pointer-events: none;
    display: flex; flex-direction: column; gap: 6px; align-items: center; transition: opacity .5s; }
  #tip div { background: rgba(14,18,28,.68); backdrop-filter: blur(6px); border-left: 3px solid #ff9a2e; border-radius: 10px;
    padding: 7px 14px; color: #fff; font: 600 15px system-ui; text-align: center; box-shadow: 0 4px 14px #0005; }
  @media (max-width: 760px) { body:not(.tphone) #tip { bottom: auto; top: 150px; max-width: 92vw; } }   /* narrow: above the keys and the map, not on them */
  #khelb { position: fixed; left: 50%; top: 76px; transform: translateX(-50%); z-index: 4; display: none; pointer-events: none; width: max-content; max-width: 92vw; padding: 8px 16px; border-radius: 14px; background: rgba(14,18,28,.72); color: #fff; font: 16px/1.5 system-ui, sans-serif; text-align: center; }
  body.tphone #khelb { padding-right: 34px; } #khelb button { display: none; } body.tphone #khelb button { display: block; position: absolute; right: -14px; top: -14px; width: 36px; height: 36px; padding: 0; border-radius: 50%; border: 0; background: #b5321e; color: #fff; font-size: 16px; pointer-events: auto; }
  #khelb.on { display: block; } #khelb small { opacity: .9; color: inherit; text-transform: none; letter-spacing: 0; font-size: 13px; } body.menu #khelb, body.lensing #khelb, body.photo #khelb { display: none; }
  body.tphone:has(#khelb.on) #tip { top: auto !important; bottom: 190px !important; } @media (max-height: 480px) { body.tphone:has(#khelb.on) #tip { bottom: 10px !important; max-width: 42vw; } }   /* the hint under the action, not over the score */
  @media (max-height: 480px) { #khelb { top: 30px; padding-top: 3px; padding-bottom: 3px; font-size: 12px; line-height: 1.3; } #khelb span { font-size: 15px !important; margin: 1px !important; padding: 1px 4px !important; } #khelb span small { display: none !important; } #khelb small { font-size: 11px; } }   /* a phone on its side */
  body.eyes #stats { opacity: 0 !important; } body.eyes #tip div { background: rgba(10,14,34,.5); font-size: 14px; }
  body.menu #ctl, body.menu #tip, body.lensing #ctl, body.lensing #tip { opacity: 0 !important; }
  #stats { position: fixed; left: 12px; top: 10px; color: #ffe9c9;
    font: 13px ui-monospace, monospace; text-shadow: 0 1px 4px #000; white-space: pre; }
  @media (max-width: 760px) { #stats { top: calc(50% - 118px); font-size: 11px; } }   /* narrow screens: above the ALT/LIFT bars, clear of the centred status line */
  #help { position: fixed; right: 12px; top: 10px; color: #fff9;
    font: 12px ui-monospace, monospace; text-align: right; text-shadow: 0 1px 4px #000; }
  #goal { position: fixed; left: 50%; top: 14px; transform: translateX(-50%); color: #fff;
    font: 600 15px system-ui; letter-spacing: .02em; text-shadow: 0 1px 6px #000c; white-space: pre; pointer-events: none; }
  body.menu #stats, body.menu #help, body.menu #goal, body.menu #msg, body.menu #run { display: none; }
  #run { display: none; } #run.on { display: block; }
  body:has(#run.on) #help, body:has(#run.on) #goal { display: none; }
  #rscore { position: fixed; right: 22px; top: 14px; font: 700 34px/1 system-ui, sans-serif; color: #fff; text-shadow: 0 2px 6px #0008; }
  #rcombo { position: fixed; right: 22px; top: 54px; font: 700 18px system-ui, sans-serif; color: #ffb43a; text-shadow: 0 2px 4px #0008; }
  #rcoins { position: fixed; right: 22px; top: 80px; font: 15px system-ui, sans-serif; color: #ffe9a8; text-shadow: 0 1px 3px #000a; }
  #ralt { position: fixed; left: 18px; top: 50%; transform: translateY(-50%); width: 10px; height: 180px; border-radius: 5px; background: #0005; overflow: hidden; }
  #raltbar { position: absolute; bottom: 0; width: 100%; background: linear-gradient(#9fe8ff, #2fa8ff); border-radius: 5px; }
  #raltbar.low { background: #ff5a3a; }
  #ren { position: fixed; left: 34px; top: 50%; transform: translateY(-50%); width: 10px; height: 180px; border-radius: 5px; background: #0005; overflow: hidden; }
  #renbar { position: absolute; bottom: 0; width: 100%; background: linear-gradient(#ffe27a, #ff9a1a); border-radius: 5px; }
  #renbar.on { box-shadow: 0 0 10px #ffb43a; background: #fff2a8; }
  #rlbl { position: fixed; left: 14px; top: calc(50% + 98px); font: 600 9px system-ui; color: #fffc; }
  #rpow { position: fixed; right: 22px; top: 104px; display: flex; flex-direction: column; gap: 4px; align-items: flex-end; }
  #rpow b { font: 700 13px system-ui, sans-serif; color: #fff; padding: 3px 9px; border-radius: 12px; }
  #rboost { position: fixed; left: 12px; top: calc(50% + 114px); font: 700 13px system-ui; white-space: nowrap; color: #ffd75a; opacity: 0; transition: opacity .2s; text-shadow: 0 0 10px #ff9a00; }
  #rarrow { position: fixed; left: 50%; top: 22%; width: 0; height: 0; margin-left: -12px; border: 12px solid transparent; border-bottom: 22px solid #ffb43acc; border-top: 0; transform-origin: 12px 18px; transition: opacity .3s; }
  #lq { position: fixed; right: 2%; top: 22%; width: min(440px, 92vw); color: #fff; z-index: 30; display: none; padding: 16px 16px 12px; border-radius: 18px;
    background: radial-gradient(120% 80% at 0% 0%, #ffb34724, transparent 60%), linear-gradient(160deg, #1d2644f4, #0d1322f4); border: 1px solid #ffd27a55;
    box-shadow: 0 14px 44px #000b, inset 0 1px 0 #ffffff1f; font: 15px system-ui, sans-serif; backdrop-filter: blur(8px); }
  #mdcard { position: fixed; right: 12px; top: 34%; z-index: 14; display: none; pointer-events: none; color: #fff; background: #0b1020c4; border: 1px solid #ffffff2a; border-radius: 14px; padding: 9px 12px 7px; width: min(250px, 46vw); font: 13px/1.35 system-ui, sans-serif; backdrop-filter: blur(6px); }
  #mdcard.on { display: block; } #mdcard .mdh { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 4px; } #mdcard .mdh span { opacity: 0.7; }
  #mdcard ul { list-style: none; margin: 0; padding: 0; } #mdcard li { display: flex; gap: 6px; align-items: baseline; padding: 2px 0; } #mdcard li i { font-style: normal; width: 1.3em; text-align: center; flex: none; }
  #mdcard li.ok { opacity: 0.55; } #mdcard li.ok i { color: #7be08a; } #mdcard kbd { font: 11px system-ui; background: #ffffff22; border-radius: 4px; padding: 0 4px; margin-left: auto; white-space: nowrap; }
  body.photo #mdcard, body.menu #mdcard, body:not(.endless) #mdcard { display: none !important; }
  @media (max-width: 900px), (max-height: 560px) { #mdcard { width: 190px; font-size: 11.5px; top: auto; bottom: 168px; right: 8px; padding: 6px 9px 5px; } }
  #exp { position: fixed; inset: 0; z-index: 26; display: none; pointer-events: none; } #exp.on { display: block; }
  #exp .ecard { position: absolute; left: 2%; top: 12%; width: min(400px, 92vw); max-height: 76vh; overflow-y: auto; pointer-events: auto; color: #fff; padding: 16px 16px 12px; border-radius: 18px;
    background: radial-gradient(120% 80% at 0% 0%, #ffb34724, transparent 60%), linear-gradient(160deg, #1d2644f0, #0d1322f0); border: 1px solid #ffd27a55;
    box-shadow: 0 14px 44px #000b, inset 0 1px 0 #ffffff1f; font: 14.5px system-ui, sans-serif; backdrop-filter: blur(8px); animation: lqIn .35s ease-out; }
  #exp .ek { font: 600 12px system-ui; letter-spacing: .06em; text-transform: uppercase; color: #ffd27a; }
  #exp h2 { margin: 4px 0 8px; font: 800 23px system-ui; background: linear-gradient(90deg, #fff, #ffe2a0); -webkit-background-clip: text; background-clip: text; color: transparent; }
  #exp ul { margin: 0 0 10px; padding-left: 18px; line-height: 1.42; } #exp li { margin: 0 0 6px; color: #eef0f6; }
  #exp .es { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; } #exp .es span { padding: 4px 10px; border-radius: 999px; background: #ffffff14; border: 1px solid #ffffff22; font-size: 13px; }
  #exp .es b { color: #ffd27a; }
  #exp .el { margin: 0 0 8px; color: #ffe2a0; line-height: 1.4; font-style: italic; }
  #exp .enh { font: 600 12px system-ui; color: #ffffffa0; margin-bottom: 5px; }
  #exp button { font: inherit; color: #fff; cursor: pointer; border-radius: 12px; border: 1px solid #ffffff2a; background: #ffffff10; }
  #exp .en button { display: block; width: 100%; text-align: left; padding: 7px 10px; margin-bottom: 5px; } #exp .en button:hover { background: #ffffff22; }
  #exp .en button.pinned { border-color: #ffd27a; background: #ffd27a22; } #exp .en small { color: #ffffffa0; text-transform: none; letter-spacing: 0; font: 12px system-ui; }
  #exp kbd { display: inline-block; min-width: 18px; padding: 0 5px; border-radius: 9px; background: #ffd27a; color: #1d1405; font: 800 12px system-ui; text-align: center; }
  #exp .eb { display: flex; gap: 8px; margin-top: 6px; position: sticky; bottom: -12px; padding: 8px 0 12px; background: linear-gradient(#0000, #14182a 30%); }   /* Done stays in view while the card scrolls */ #exp .eb button { padding: 8px 12px; } #exp .ego { flex: 1; background: linear-gradient(90deg, #ffb347, #ffd27a); color: #1d1405; font-weight: 800; border: 0; }
  #exp .ego kbd { background: #1d1405; color: #ffd27a; }
  #exp .etop { position: absolute; top: 14px; left: 50%; transform: translateX(-50%); width: max-content; max-width: 92vw; font: 13px system-ui; color: #fff; text-shadow: 0 1px 3px #000; padding: 5px 12px; border-radius: 999px; background: #0d132299; }
  body.exp #ctl, body.exp #tip, body.exp #minimap, body.exp #run, body.exp #stats, body.exp #help, body.exp #goal, body.exp #lq, body.exp #banner, body.exp #touchpad { opacity: 0 !important; pointer-events: none !important; }
  @media (max-width: 760px) { #exp .ecard { left: 50%; top: auto; bottom: 2vh; transform: translateX(-50%); max-height: 58vh; animation: none; } #exp h2 { font-size: 20px; } }
  #bino { position: fixed; inset: 0; z-index: 25; display: none; pointer-events: none; } #bino.on { display: block; }
  #bino canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
  #bino .bret { position: absolute; left: 50%; top: 50%; width: 120px; height: 120px; transform: translate(-50%, -50%);
    background: linear-gradient(#ffffffb0, #ffffffb0) center/1px 100% no-repeat, linear-gradient(90deg, #ffffffb0, #ffffffb0) center/100% 1px no-repeat;
    -webkit-mask: radial-gradient(circle, transparent 7px, #000 8px); mask: radial-gradient(circle, transparent 7px, #000 8px); filter: drop-shadow(0 0 2px #000); }
  #bino .btop { position: absolute; top: 14px; left: 50%; transform: translateX(-50%); width: max-content; max-width: 92vw; font: 13px system-ui; color: #ffffffb0; text-align: center; }
  #bino .bread { position: absolute; bottom: 4vh; left: 50%; transform: translateX(-50%); display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; width: max-content; max-width: 94vw; }
  #bino .bread span { padding: 5px 11px; border-radius: 999px; background: #0d1322d0; border: 1px solid #ffffff2a; color: #f2ecdf; font: 600 13.5px system-ui; }
  #bino .bread .bz { color: #1d1405; background: #ffd27a; border-color: #ffd27a; font-weight: 800; } #bino .bread .bp { border-color: #ffd27a; color: #ffe2a0; } #bino .bread .bpin { opacity: .75; }
  body.bino #ctl, body.bino #tip, body.bino #minimap, body.bino #run, body.bino #stats, body.bino #help, body.bino #goal, body.bino #lq, body.bino #banner, body.bino #touchpad { opacity: 0 !important; pointer-events: none !important; }
  #lq.on { display: block; animation: lqIn .35s cubic-bezier(.2,.9,.3,1.2); }
  @keyframes lqIn { from { opacity: 0; transform: translateY(14px) scale(.97); } to { opacity: 1; transform: none; } }
  @media (max-width: 760px) { #lq { right: auto; left: 50%; top: 22%; transform: translateX(-50%); } #lq.on { animation: none; } #lq .lqo { grid-template-columns: 1fr; } }   /* a phone: centred, above the hint lines at the bottom */
  #lq .lqk { font: 700 11px system-ui; letter-spacing: .14em; text-transform: uppercase; color: #ffd27a; opacity: .9; }
  #lq .lqh { font: 400 23px/1.25 Georgia, serif; margin: 4px 0 6px; background: linear-gradient(90deg, #fff, #ffd27a); -webkit-background-clip: text; background-clip: text; color: transparent; }
  #lq .lqq { margin: 0 0 12px; padding: 8px 10px; border-radius: 10px; background: #ffffff0d; border-left: 3px solid #ff9a2e; font: 500 15.5px/1.4 system-ui; color: #f2ecdf; }
  #lq .lqo { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  #lq button { display: flex; align-items: center; gap: 10px; width: 100%; margin: 0; padding: 10px 11px; border-radius: 12px; border: 1px solid #ffffff26; background: #ffffff0f;
    color: #fff; font: 600 14.5px/1.25 system-ui, sans-serif; text-align: left; cursor: pointer; transition: background .15s, border-color .15s, transform .15s; }
  #lq button:hover { background: #ffd27a1f; border-color: #ffd27a; transform: translateY(-1px); }
  #lq kbd { flex: none; display: inline-grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; background: #ffd27a; color: #1d1405; font: 800 13px system-ui; }
  #lq .lqf { margin-top: 10px; text-align: center; font: 12px system-ui; opacity: .6; } #lq.res .lqf { opacity: 1; }
  #lq .lqk { display: flex; align-items: center; justify-content: space-between; }
  #lq .lqv { width: auto; padding: 2px 8px; border-radius: 999px; font-size: 14px; background: #ffffff12; }
  #lq .lqr { display: flex; justify-content: space-between; align-items: center; margin: 0 0 10px; padding: 8px 12px; border-radius: 10px; font: 700 17px system-ui; }
  #lq .lqr.ok { background: #2fa45a33; border: 1px solid #5fd38a; color: #b9f5cd; } #lq .lqr.no { background: #e0563f2e; border: 1px solid #ff8a70; color: #ffd1c6; }
  #lq .lqr small { font: 700 13px system-ui; color: #ffd27a; }
  #lq button.right { background: #2fa45a40; border-color: #5fd38a; } #lq button.right kbd { background: #5fd38a; }
  #lq button.wrong { background: #e0563f33; border-color: #ff8a70; } #lq button.wrong kbd { background: #ff8a70; }
  #lq button.dim { opacity: .45; } #lq button:disabled { cursor: default; transform: none; }
  #lq .lqx { margin: 12px 0 0; border-left-color: #ffd27a; }
  #lq .lqok { display: inline-block; width: auto; padding: 7px 16px; border-radius: 999px; background: #ffd27a; color: #1d1405; border: 0; font: 700 13px system-ui; }
  #lq .lqok:hover { background: #ffe2a0; }
  .gy .stl { font-size: 13px; opacity: .8; }
  .gy .script { font-size: 18px; margin-right: 6px; }
  .gy .clue { margin: 4px 0; padding: 6px 9px; background: #ffffff10; border-radius: 8px; }
  .gy .pin { font: 700 26px ui-monospace, monospace; letter-spacing: 3px; }
  .gy .opt { display: block; width: 100%; margin: 6px 0; padding: 9px 12px; text-align: left; font-size: 15px; border-radius: 10px; }
  .gy .opt kbd { margin-right: 6px; }
  .gy .ok { color: #7f7; } .gy .no { color: #f99; }
  #toast { position: fixed; left: 50%; top: 34%; transform: translate(-50%, 8px); font: 700 26px system-ui, sans-serif; color: #fff; text-shadow: 0 2px 8px #000a; opacity: 0; transition: opacity .2s, transform .2s; pointer-events: none;
    width: max-content; max-width: min(760px, 92vw); text-align: center; text-wrap: balance; }   /* long crew lines wrap instead of running off both sides */
  @media (max-width: 600px) { #toast { font-size: 19px; } }
  #rregion { position: fixed; left: 50%; top: 12px; transform: translateX(-50%); font: 600 14px system-ui; color: #fff; text-shadow: 0 1px 4px #000a; letter-spacing: .04em; }
  #scan { position: fixed; left: 50%; bottom: 72px; transform: translate(-50%, 24px); width: min(860px, calc(100vw - 32px)); color: #fff; font: 15px/1.4 system-ui, sans-serif; opacity: 0; transition: opacity .35s, transform .35s; pointer-events: none; z-index: 30; }
  #scan.on { opacity: 1; transform: translate(-50%, 0); pointer-events: auto; }
  #scan .news-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; background: linear-gradient(90deg, #b3121f, #7a0c16); padding: 6px 10px; border-radius: 8px 8px 0 0; }
  #scan .news-live { font-weight: 800; font-size: 12px; letter-spacing: .08em; background: #fff; color: #b3121f; padding: 2px 6px; border-radius: 4px; }
  #scan .news-bar b { font-size: 16px; }
  #scan .news-bar small { color: #ffd9dc; flex: 1; min-width: 120px; }
  #scan em { font-style: normal; font-size: 11px; font-weight: 800; background: #ffd23f; color: #3a2a00; padding: 2px 6px; border-radius: 4px; }
  #scan .news-count { font-size: 12px; color: #ffd9dc; font-variant-numeric: tabular-nums; }
  #scan button { background: none; border: 0; color: #fff; font-size: 16px; cursor: pointer; padding: 2px 4px; }
  #scan .news-line { background: #0d1620ee; padding: 12px 14px; min-height: 3em; font-size: 19px; font-weight: 600; text-shadow: 0 1px 2px #000; }
  #scan .caret { color: #ff5a66; animation: blink .8s steps(1) infinite; }
  @keyframes blink { 50% { opacity: 0; } }
  #scan .news-tick { background: #ffd23f; color: #2b2000; font-size: 12px; font-weight: 700; padding: 3px 12px; border-radius: 0 0 8px 8px; }
  @media (max-width: 600px) { #scan { bottom: 16px; } #scan .news-line { font-size: 16px; } }
  body.lensing #msg, body.lensing #minimap, body.lensing #banner, body.lensing #stats, body.lensing #run, body.lensing #goal, body.lensing #help { opacity: 0 !important; transition: opacity .3s; }
  #lens { position: fixed; inset: 0; pointer-events: none; opacity: 0; z-index: 25; --R: min(27vw, 43vh); --o: calc(var(--R) * 0.8); --k: 1; --cy: 50%; }
  #lens.mono { --R: min(44vw, 26vh); --o: 0px; --cy: 32%; }
  #lens .lens-mask { position: absolute; inset: 0; background: #02070bf0;
    -webkit-mask: radial-gradient(circle at calc(50% - var(--o)) var(--cy), transparent calc(var(--R) - 1px), #000 var(--R)), radial-gradient(circle at calc(50% + var(--o)) var(--cy), transparent calc(var(--R) - 1px), #000 var(--R));
    -webkit-mask-composite: source-in; mask: radial-gradient(circle at calc(50% - var(--o)) var(--cy), transparent calc(var(--R) - 1px), #000 var(--R)), radial-gradient(circle at calc(50% + var(--o)) var(--cy), transparent calc(var(--R) - 1px), #000 var(--R)); mask-composite: intersect; }
  #lens::before, #lens::after { content: ''; position: absolute; top: var(--cy); width: calc(var(--R) * 2); height: calc(var(--R) * 2); border-radius: 50%; transform: translate(-50%, -50%);
    box-shadow: inset 0 0 calc(var(--R) * 0.25) #000c, inset 0 0 0 3px #59d8ff88, 0 0 18px #59d8ff44;
    background: radial-gradient(circle, transparent 60%, #59d8ff14 100%), repeating-linear-gradient(0deg, #ffffff06 0 2px, transparent 2px 4px); }
  #lens::before { left: calc(50% - var(--o)); }
  #lens::after { left: calc(50% + var(--o)); }
  #lens.mono::after { display: none; }
  #lens .lens-ret { position: absolute; left: 50%; top: var(--cy); width: calc(var(--R) * 0.9); height: calc(var(--R) * 0.9); transform: translate(-50%, -50%); }
  #lens .c { position: absolute; width: 22%; height: 22%; border: 3px solid #59d8ff; transition: border-color .2s; --g: calc(var(--k) * 40%); }
  #lens .tl { left: calc(0% - var(--g)); top: calc(0% - var(--g)); border-right: 0; border-bottom: 0; }
  #lens .tr { right: calc(0% - var(--g)); top: calc(0% - var(--g)); border-left: 0; border-bottom: 0; }
  #lens .bl { left: calc(0% - var(--g)); bottom: calc(0% - var(--g)); border-right: 0; border-top: 0; }
  #lens .br { right: calc(0% - var(--g)); bottom: calc(0% - var(--g)); border-left: 0; border-top: 0; }
  #lens.id .c { border-color: #ffd23f; }
  #lens .ring { position: absolute; inset: 8%; border-radius: 50%; border: 2px dashed #59d8ff66; animation: lensSpin 6s linear infinite; }
  #lens.lock .ring { border-color: #59d8ffcc; animation-duration: 1.2s; }
  #lens.id .ring { border: 2px solid #ffd23faa; animation: none; }
  #lens .sweep { position: absolute; left: 50%; top: 50%; width: 50%; height: 2px; transform-origin: 0 50%; background: linear-gradient(90deg, #59d8ffcc, transparent); animation: lensSpin 1.4s linear infinite; }
  #lens.id .sweep { display: none; }
  #lens .dot { position: absolute; left: 50%; top: 50%; width: 8px; height: 8px; margin: -4px; border-radius: 50%; background: #59d8ff; box-shadow: 0 0 10px #59d8ff; }
  #lens.id .dot { background: #ffd23f; box-shadow: 0 0 12px #ffd23f; }
  @keyframes lensSpin { to { transform: rotate(360deg); } }
  #lens .lens-read { position: absolute; left: 50%; transform: translateX(-50%); color: #9fe8ff; font: 600 13px/1.3 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: .06em; white-space: nowrap; text-shadow: 0 0 6px #000; }
  #lens .top { top: calc(var(--cy) - var(--R) - 30px); }
  #lens .bot { top: calc(var(--cy) + var(--R) + 12px); }
  #lens.id .bot { color: #ffd23f; }
  @media (max-width: 600px) { #lens .lens-read { font-size: 11px; white-space: normal; text-align: center; width: 92vw; } }
  #banner { position: fixed; left: 50%; top: 16%; transform: translateX(-50%); text-align: center; color: #fff; opacity: 0; transition: opacity .8s; pointer-events: none; text-shadow: 0 2px 12px #000c; }
  #banner.on { opacity: 1; } #banner b { display: block; font: 300 52px Georgia, serif; letter-spacing: .06em; }
  /* a left:50% box with no width only gets half the screen and wraps; and a low banner sits above the radio chip (and above
     the story line while one is showing) */
  #banner { width: max-content; max-width: 92vw; } #banner.low { top: auto; bottom: max(18%, calc(10vh + 92px)); }
  body:has(#story.on) #banner.low { bottom: calc(10vh + 190px); }
  @media (max-width: 600px) { #banner b { font-size: 34px; letter-spacing: .03em; } } #banner small { font: 16px system-ui; opacity: .85; } #banner.low small { display: block; max-width: min(860px, 84vw); margin: 4px auto 0; line-height: 1.4; }
  .panel.mapp { width: min(1100px, 96vw); max-width: none; }
  .puz { max-width: 760px; }
  .puz svg.india { display: block; max-height: 58vh; margin: 0 auto; touch-action: none; }
  .puz #pznote { white-space: pre-line; min-height: 2.6em; }
  svg.india text.pzok { fill: #9dffb0; font-size: 17px; font-weight: 700; text-anchor: middle; paint-order: stroke; stroke: #06210e; stroke-width: 3px; pointer-events: none; }
  svg.india .pzglow { fill: #ffd27a; fill-opacity: .18; stroke: #ffd27a; stroke-width: 2px; animation: pzpulse 1s ease-in-out infinite alternate; }
  @keyframes pzpulse { from { fill-opacity: .08; } to { fill-opacity: .35; } }
  .pztray { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin: 10px 0 4px; touch-action: none; }
  .pztag { font: 700 15px system-ui, sans-serif; padding: 10px 14px; border-radius: 22px; border: 2px solid #ffd27a; background: #2a1d07; color: #ffe9b8; cursor: grab; user-select: none; touch-action: none; }
  .pztag.sel { background: #ffd27a; color: #2a1d07; }
  .pztag.ghost { position: fixed; z-index: 99; pointer-events: none; transform: translate(-50%, -50%) scale(1.08); box-shadow: 0 6px 18px #0008; }
  .pl .clue { font-size: 17px; line-height: 1.45; background: #fff3d6; color: #3a2606; padding: 12px 14px; border-radius: 12px; border-left: 5px solid #e0a020; }
  .repbars { display: flex; gap: 6px; align-items: flex-end; height: 100px; margin: 6px 0 12px; }
  .repbars div { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; font-size: 11px; }
  .repbars i { width: 70%; background: #ffb547; border-radius: 4px 4px 0 0; display: block; }
  .rep { list-style: none; padding: 0; margin: 4px 0; }
  .rep li { display: grid; grid-template-columns: 26px 1fr auto; gap: 2px 8px; padding: 6px 4px; border-bottom: 1px solid #ffffff14; }
  .rep li small { grid-column: 2 / 4; opacity: .75; font-size: 12px; text-transform: none; }
  .rep li span { font-weight: 700; }
  .vjt { list-style: none; padding: 0; margin: 4px 0 10px; }
  .vjt li { display: flex; align-items: center; gap: 8px; padding: 5px 8px; border-radius: 8px; }
  .vjt li.me { background: #ffffff1c; font-weight: 700; }
  .vjt li i, .vjclubs i { width: 14px; height: 14px; border-radius: 50%; display: inline-block; flex: none; }
  .vjt li span { margin-left: auto; font-size: 13px; opacity: .85; white-space: nowrap; }
  .vjmap { max-height: 46vh; }
  svg.india .vjf { cursor: pointer; }
  svg.india .vjf circle { stroke-width: 1.5px; vector-effect: non-scaling-stroke; }
  .vjclubs { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 6px; }
  .vjclubs button { display: flex; align-items: center; gap: 8px; text-align: left; font-size: 13px; }
  .vjclubs button.on { outline: 2px solid #ffd27a; }
  .jj { display: grid; grid-template-columns: repeat(auto-fill, minmax(128px, 1fr)); gap: 8px; }
  .jjc { background: #ffffff10; border-radius: 12px; padding: 8px 10px; display: flex; flex-direction: column; gap: 2px; opacity: .75; }
  .jjc.got { background: #2b4a2b; opacity: 1; }
  .jjc i { font-style: normal; font-size: 30px; }
  .phone .jjc small, .jjc small { font-size: 12px; line-height: 1.3; text-transform: none; letter-spacing: normal; font-weight: 500; color: #ece6d6; }
  .phone .jjc .hi { color: #ffd27a; font-weight: 700; }
  .phone .jjc .tip { color: #9fd3ff; }
  .phone .jjc b { font-size: 14px; }
  .bharat svg.india { display: block; max-height: 68vh; margin: 0 auto; } .panel.bharat { width: min(900px, 100%); }
  .map { position: relative; width: 100%; aspect-ratio: 1000 / 257; border-radius: 8px; overflow: hidden; margin: 4px 0 10px; }
  .map.lmap { margin: 4px auto 6px; touch-action: none; cursor: grab; user-select: none; }
  .mapin { position: absolute; inset: 0; transform-origin: 0 0; --ks: 1; } .mapin canvas { pointer-events: auto; }
  .map .mapin .pin { transform: translate(-50%, -50%) scale(var(--ks)); } .map .mapin .me { transform: translate(-50%, -50%) scale(var(--ks)) rotate(var(--rot)) !important; z-index: 3; }
  .mapin .hub { position: absolute; transform: translate(-50%, -50%) scale(var(--ks)); background: #0d2a3acc; border: 1px solid #5ad1ff; border-radius: 9px; color: #fff; font: 600 13px system-ui; padding: 1px 6px; cursor: pointer; display: flex; align-items: center; gap: 3px; z-index: 2; }
  .mapin .hub small { font-size: 9px; opacity: .8; } .mapin .hub:hover { background: #5ad1ff; color: #000; }
  svg.lroute { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1; }
  svg.lroute polyline { fill: none; stroke: #5ad1ff; stroke-width: 3; stroke-dasharray: 8 5; vector-effect: non-scaling-stroke; } svg.lroute circle { fill: #5ad1ff; stroke: #fff; stroke-width: 1.5; vector-effect: non-scaling-stroke; }
  .map .zb { position: absolute; right: 8px; top: 8px; display: flex; flex-direction: column; gap: 4px; z-index: 5; } .map .zb button { width: 34px; height: 34px; padding: 0; font-size: 16px; }
  p.route { font: 600 13px system-ui; color: #bfe9ff; margin: 2px 0 8px; min-height: 1.2em; }
  .map canvas { position: absolute; inset: 0; width: 100%; height: 100%; cursor: crosshair; }
  .map .pin { position: absolute; transform: translate(-50%, -50%); font: 600 11px system-ui; color: #fff; background: #000a; border: 1px solid #ff8a3c; border-radius: 10px; padding: 2px 7px; cursor: pointer; white-space: nowrap; }
  .map .pin.dot { width: 11px; height: 11px; padding: 0; font-size: 0; border-radius: 50%; background: #ff8a3c; } .map .pin.seen { border-color: #ffd75a; background: #ff8a3ccc; } .map .pin:hover { background: #ff8a3c; }
  .map .reg { position: absolute; top: 4px; margin-left: 6px; font: 700 11px system-ui; color: #fffd; text-transform: uppercase; letter-spacing: .1em; text-shadow: 0 1px 3px #000; pointer-events: none; }
  .map .me { position: absolute; color: #fff; font-size: 18px; text-shadow: 0 0 6px #ff8a3c; pointer-events: none; }
  .bgrid { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 18px; }
  @media (max-width: 760px) { .bgrid { grid-template-columns: 1fr; } }
  svg.india { width: 100%; height: auto; background: #0e2333; border-radius: 10px; }
  svg.india .abroad { fill: #071019; fill-opacity: .55; } svg.india .relief { image-rendering: auto; }
  svg.india .nation { fill: none; stroke: #ffd27a; stroke-width: 1.6px; stroke-opacity: .9; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
  svg.india .states { fill: none; stroke: #fff; stroke-opacity: .6; stroke-width: 1px; stroke-dasharray: 5 3.5; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
  svg.india .rivers path { fill: none; stroke: #4fa9e0; stroke-opacity: .85; stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
  svg.india .rivers .r3 { stroke-width: 2.4px; } svg.india .rivers .r4, svg.india .rivers .r5 { stroke-width: 1.9px; } svg.india .rivers .r6 { stroke-width: 1.5px; } svg.india .rivers .r7 { stroke-width: 1.2px; } svg.india .rivers .r8, svg.india .rivers .r9 { stroke-width: .8px; }
  svg.india text.stl { fill: #fff; fill-opacity: .42; stroke-width: 0 !important; font-weight: 700; text-anchor: middle; pointer-events: none; }
  svg.india .city { pointer-events: none; } svg.india .city .lt { fill: url(#imglow); opacity: .55; mix-blend-mode: screen; } svg.india .city .lc { fill: #fff3c4; }
  svg.india .city text { font-weight: 500; fill: #ffe9b8; }
  svg.india.night .relief { filter: brightness(.22) saturate(.5) hue-rotate(10deg); } svg.india.night .abroad { fill-opacity: .7; } svg.india.night .city .lt { opacity: 1; }
  svg.india.night .rivers path { stroke-opacity: .35; } svg.india.night .states { stroke-opacity: .35; }
  svg.india text { font: 600 12px system-ui; fill: #fff; paint-order: stroke; stroke: #000a; stroke-width: 3px; }
  svg.india .lock rect { fill: #ffffff55; } svg.india .lock text { fill: #ffffff88; font-size: 10px; }
  svg.india .jy circle { fill: #3a2a10; stroke: #ffb43a; stroke-width: 1.5; } svg.india .jy.lock circle { stroke: #ffb43a66; }
  svg.india .jy.got circle { fill: #ffb43a; } svg.india text.n { font-size: 8px; text-anchor: middle; stroke-width: 0; }
  svg.india .world { cursor: pointer; } svg.india .world circle { fill: #ff8a3c; stroke: #fff; stroke-width: 2; }
  svg.india .world:hover circle { fill: #ffd75a; } svg.india .world text { font-size: 15px; font-weight: 700; }
  svg.india .world.here circle { fill: #5ad1ff; animation: herePulse 2.4s ease-in-out infinite; transform-box: fill-box; transform-origin: center; } svg.india .world.mon rect { fill: #5ad1ff; stroke: #fff; stroke-width: 1.5; } svg.india .world.mon.got rect { fill: #ffd75a; } svg.india .world.mon text { font-size: 11px; font-weight: 600; } svg.india .world.sm text { font-size: 11px; font-weight: 600; }
  @keyframes herePulse { 50% { transform: scale(1.12); } }
  .legend { font: 12px system-ui; color: #fffa; } .legend span { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin: 0 4px 0 10px; vertical-align: middle; }
  #tags { position: fixed; inset: 0; pointer-events: none; overflow: hidden; } body.menu #tags, body.lensing #tags { display: none; }
  #tags div { position: absolute; left: 0; top: 0; white-space: nowrap; font: 600 12px system-ui; color: #fff; background: rgba(20,24,36,.6);
    border: 1px solid #ffd27a66; border-radius: 10px; padding: 2px 8px; }
  .card.pilotsc { width: 100%; margin: 10px 0 0; border-color: #5ad1ff55; background: linear-gradient(120deg, #12304a, #1d2a1d); }
  .imap { position: relative; } svg.india.zoom { max-height: 66vh; touch-action: none; cursor: grab; user-select: none; } svg.india.zoom:active { cursor: grabbing; }
  .imap .zb { position: absolute; right: 8px; top: 8px; display: flex; flex-direction: column; gap: 4px; } .imap .zb button { width: 34px; height: 34px; padding: 0; font-size: 16px; }
  .imap .zhint { position: absolute; left: 10px; bottom: 8px; font: 600 11px system-ui; color: #fff; background: #0008; padding: 3px 8px; border-radius: 8px; pointer-events: none; }
  svg.india .iroute line { stroke: #5ad1ff; fill: none; } svg.india .iroute text { fill: #bfe9ff; }
  svg.india .pl { cursor: pointer; } svg.india .pl circle { fill: #ffffffcc; stroke: #ff8a3c; } svg.india .pl.seen circle { fill: #ffd75a; } svg.india .pl:hover circle { fill: #ff8a3c; }
  svg.india .pl text { font-weight: 600; } svg.india .world.homew circle { fill: #ffe14d; }
  svg.india.pick { cursor: crosshair; max-height: 52vh; }
  svg.india .homepin circle { fill: #ffe14d; stroke: #fff; stroke-width: 2; } svg.india .homepin .halo { fill: #ffe14d33; stroke: #ffe14d; stroke-width: 1.5; animation: pinPulse 1.6s infinite; transform-origin: center; transform-box: fill-box; }
  svg.india .hp circle { fill: #ff8a3c99; stroke: #ffd27a; stroke-width: 1; } svg.india .sky circle { fill: #5ad1ff; stroke: #fff; stroke-width: 1.5; animation: pinPulse 1.2s infinite; transform-box: fill-box; transform-origin: center; }
  @keyframes pinPulse { 50% { transform: scale(1.35); opacity: .7; } }
  .hmrow { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; justify-content: space-between; margin: 8px 0; color: #fff; font: 14px system-ui; }
  .hmrow input, .hmrow select { margin-left: 6px; padding: 7px 10px; border-radius: 8px; border: 1px solid #ffd27a66; background: #0e1726; color: #fff; font: 14px system-ui; }
  .pill { padding: 6px 12px; border-radius: 999px; border: 1px solid #ffd27a88; background: #ffffff10; color: #ffe9c9; font: 600 13px system-ui; cursor: pointer; }
  .pill:hover { background: #ff9a2e33; }
  .plist { list-style: none; padding: 0; margin: 6px 0; display: grid; gap: 6px; max-height: 40vh; overflow: auto; }
  .plist li { display: flex; gap: 10px; align-items: center; padding: 8px 10px; border-radius: 8px; background: #ffffff0d; color: #fff; }
  .plist .pi { font-size: 22px; width: 28px; text-align: center; } .plist .pt { flex: 1; display: flex; flex-direction: column; min-width: 0; }
  .plist .pt b { font: 700 15px system-ui; } .plist .pt small { color: #fffa; font: 12px system-ui; text-transform: none; letter-spacing: 0; }
  .plist .pa { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
  .panel .pill { width: auto; display: inline-block; white-space: nowrap; margin: 0; }
  table.board { width: 100%; border-collapse: collapse; font: 13px system-ui; color: #fff; margin: 6px 0 12px; }
  table.board th { text-align: left; color: #ffd27a; font-weight: 600; border-bottom: 1px solid #ffffff22; padding: 4px 6px; }
  table.board td { padding: 4px 6px; border-bottom: 1px solid #ffffff0d; } table.board tr.mine td { background: #ff9a2e22; }
  .route span { display: inline-block; padding: 4px 10px; border-radius: 8px; background: #ff9a2e22; border: 1px solid #ff9a2e66; color: #fff; font: 600 14px system-ui; margin: 2px; }
  svg.india .trail { fill: none; stroke: #ffd24a; stroke-width: 2.5; stroke-dasharray: 7 5; stroke-linejoin: round; animation: march 1.2s linear infinite; }
  @keyframes march { to { stroke-dashoffset: -24; } }
  svg.india .tarrow { fill: #ffd24a; } svg.india .tstop circle { fill: #ff8a3c; stroke: #fff; stroke-width: 1.5; } svg.india .tstop.home circle { fill: #ffe14d; }
  .route.trailrow span.h { background: #ffe14d33; border-color: #ffe14d; } .acct { color: #9fe6a0; font: 600 13px system-ui; } .pill.warn { border-color: #ffb347; background: #ff9a2e33; }
  .legend .lh { background: #ff8a3c99; border: 1px solid #ffd27a; } .legend .ls { background: #5ad1ff; }
  .legend .lw { background: #ff8a3c; } .legend .lj { background: #3a2a10; border: 1.5px solid #ffb43a; } .legend .lm { background: #5ad1ff; border-radius: 1px; transform: rotate(45deg); }
  .panel.phone { width: min(440px, 100%); border-radius: 26px; max-height: calc(100dvh - 24px); overflow-y: auto; overscroll-behavior: contain; }
  .phone details.how { margin: 6px 0; } .phone details.how summary { cursor: pointer; font-size: 13px; color: #ffd08a; } .phone .passport { max-height: none; } .phone .feed { display: grid; gap: 12px; max-height: 58vh; overflow: auto; padding-right: 2px; }
  .phone .post { background: #ffffff0b; border: 1px solid #ffffff1c; border-radius: 14px; overflow: hidden; } .phone .post.own { border-color: #ff8a3c88; }
  .phone .post .hd { display: flex; justify-content: space-between; gap: 8px; padding: 8px 12px; font-size: 13px; } .phone .post .hd small { color: #b9b2a6; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .phone .post img, .phone .post .noimg { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; background: #0005; }
  .phone .post .noimg { display: grid; place-items: center; font-size: 42px; } .phone .post .noimg.npc { background: linear-gradient(160deg, hsl(var(--h), 55%, 42%), hsl(calc(var(--h) + 50), 60%, 22%)); }
  .phone .post p { margin: 8px 12px 4px; font-size: 14px; } .phone .post .tg { display: flex; flex-wrap: wrap; gap: 4px; padding: 0 12px; }
  .phone .post .tg span { font-size: 11px; padding: 2px 8px; border-radius: 999px; background: #ffffff14; }
  .phone .post .lk { padding: 6px 12px 0; font-size: 13px; color: #ff8a9a; } .phone .post .cm { list-style: none; margin: 0; padding: 4px 12px 10px; font-size: 12px; color: #d8d1c5; display: grid; gap: 2px; }
  .phone .post .cm b { color: #ffd08a; font-weight: 600; }
  .phone h2 { font-size: 24px !important; margin-bottom: 2px; } .phone .tabs { flex-wrap: nowrap !important; gap: 4px !important; }
  .phone .tabs button { flex: 1 1 0 !important; min-width: 0 !important; width: auto !important; margin: 0 !important; padding: 7px 4px !important; font-size: 13px !important; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  @media (max-width: 440px) { .phone .tabs button span { display: none; } }   /* five tabs: icons only on a phone (each keeps its name as a tooltip) */
  .phone .pbar { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin: -4px 0 8px; font-size: 12px; color: #c9c2b6; }
  .phone .pbar button { margin: 0 !important; padding: 4px 10px !important; font-size: 13px !important; width: auto !important; min-width: 0 !important; }
  .phone .apps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 6px 0 10px; }
  .phone .app { position: relative; display: grid; justify-items: center; gap: 2px; padding: 14px 6px 10px !important; margin: 0 !important; width: auto !important; min-width: 0 !important;
    border-radius: 18px !important; background: #ffffff10 !important; border: 1px solid #ffffff22 !important; color: #f4efe6 !important; text-align: center; }
  .phone .app:hover, .phone .app:focus-visible { background: #ff8a3c33 !important; border-color: #ff8a3c !important; }
  .phone .app i { font-style: normal; font-size: 30px; line-height: 1.1; } .phone .app b { font-size: 13px; } .phone .app small { font-size: 11px; color: #b9b2a6; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
  .phone .app kbd { position: absolute; top: 6px; right: 8px; font: 10px system-ui; color: #8f897f; }
  @media (max-width: 340px) { .phone .apps { grid-template-columns: repeat(2, 1fr); } }
  .phone table.wx { width: 100%; border-collapse: collapse; font-size: 13px; margin: 8px 0; } .phone table.wx th, .phone table.wx td { padding: 3px 4px; text-align: left; border-bottom: 1px solid #ffffff14; white-space: nowrap; }
  .phone table.wx th { color: #c9c2b6; font-weight: 600; } .phone table.wx tr.now td { background: #ffb43a24; } .phone table.wx .tb { color: #ffb43a; letter-spacing: -2px; margin-right: 4px; }
  .phone table.wx .f0 { color: #ff8f7a; } .phone table.wx .f1 { color: #c9c2b6; } .phone table.wx .f2 { color: #ffd27a; } .phone table.wx .f3 { color: #8fe3a0; font-weight: 600; }
  .phone .shop { list-style: none; padding: 0; margin: 6px 0; display: grid; gap: 6px; max-height: 52vh; overflow: auto; }
  .phone .shop li { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 10px; border-radius: 10px; background: #ffffff0b; border: 1px solid #ffffff18; }
  .phone .shop li.own { border-color: #ffb43a; background: #ffb43a1c; } .phone .shop li div { display: grid; gap: 2px; min-width: 0; } .phone .shop li small { font-size: 12px; color: #c9c2b6; }
  .phone .shop li button { flex: none; margin: 0 !important; padding: 6px 12px !important; width: auto !important; min-width: 0 !important; font-size: 13px !important; }
  .phone .shop li button:disabled { opacity: 1; cursor: not-allowed; background: #ffffff0d !important; color: #a9a296 !important; border: 1px solid #ffffff26 !important; box-shadow: none !important; }
  .phone .shop .acts { display: flex; gap: 4px; flex: none; } .phone .shop .acts button { padding: 6px 9px !important; } .phone .shop .acts button.warn { background: #c0392b !important; color: #fff !important; }
  .phone .flights { max-height: 56vh; }
  #photobar.rp #rpseek { width: min(520px, 80vw); accent-color: #ff8a3c; } #photobar .fine i.up { color: #f0a020; font-style: normal; } #photobar .fine i.dn { color: #4aa3e0; font-style: normal; }
  #tags div.ghost { background: rgba(120,160,220,.55); } #tags div.mate { background: rgba(230,140,40,.72); color: #fff; }
  #sigbar { position: fixed; left: 50%; bottom: calc(env(safe-area-inset-bottom, 0px) + 84px); transform: translateX(-50%); z-index: 25; display: none; gap: 4px; padding: 5px;
    border-radius: 14px; background: rgba(12,18,28,.55); backdrop-filter: blur(4px); max-width: calc(100vw - 24px); overflow-x: auto; }
  #sigbar button { all: unset; cursor: pointer; position: relative; font-size: 20px; line-height: 1; padding: 7px 8px; border-radius: 10px; background: rgba(255,255,255,.1); }
  #sigbar button:active { background: #ff9a2e; } #sigbar small { position: absolute; right: 2px; bottom: 1px; font: 600 9px system-ui; color: #fff; opacity: .6; }
  body.menu #sigbar, body.photo #sigbar { display: none !important; }
  .pilots .roomcode { font: 700 18px ui-monospace, monospace; letter-spacing: 3px; color: #ffb070; } .pilots .clubs { display: flex; flex-wrap: wrap; gap: 6px; margin: 4px 0 10px; } .pilots .clubs .pill.on { background: #ff8a3c44; border-color: #ffb070; } #tags div.ai { background: rgba(40,44,52,.5); color: #dfe6ee; font-weight: 500; }
  .ladder { list-style: none; padding: 0; margin: 6px 0 12px; display: grid; gap: 6px; }
  .ladder li { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 10px; border-radius: 10px; background: #ffffff0b; border: 1px solid #ffffff18; }
  .ladder li.own { border-color: #ffb43a; background: #ffb43a1c; } .ladder li div { display: grid; gap: 2px; min-width: 0; }
  .ladder li small { font-size: 12px; color: #c9c2b6; text-transform: none !important; letter-spacing: normal !important; font-weight: 400 !important; line-height: 1.4; }
  .ladder li > small { flex: 0 1 40%; text-align: right; }
  .ladder li button { flex: none; margin: 0 !important; padding: 6px 12px !important; width: auto !important; min-width: 0 !important; font-size: 13px !important; }
  .phone .shop li small, .phone .note, .phone .board small { text-transform: none !important; letter-spacing: normal !important; font-weight: 400 !important; }
  .phone .tag { flex: none; font-size: 12px; color: #ffd08a; white-space: nowrap; } .phone .note { margin: 4px 0; padding: 6px 10px; border-radius: 8px; background: #ff8a3c22; font-size: 13px; }
  .phone .board { margin: 4px 0 8px; padding-left: 22px; display: grid; gap: 3px; font-size: 13px; } .phone .board li span { float: right; font-variant-numeric: tabular-nums; color: #ffd08a; } .phone .board li.me { background: #ff9a2e22; border-radius: 4px; font-weight: 600; }
  .phone .board li small { color: #a9a296; margin-left: 6px; } .phone .board li .pill { float: right; margin: -2px 8px 0 0 !important; padding: 1px 8px !important; font-size: 12px !important; width: auto !important; min-width: 0 !important; } .phone button.mini { margin: 0 6px 0 0 !important; padding: 3px 10px !important; font-size: 12px !important; width: auto !important; min-width: 0 !important; }
  .phone .btns .sub { margin: 0; }
  .phone .post .hd b { white-space: nowrap; } .phone .post .hd small { text-transform: none !important; letter-spacing: normal !important; font-weight: 400 !important; }
  #sos { position: fixed; left: 50%; top: 22vh; transform: translateX(-50%); max-width: min(640px, 92vw); padding: 10px 18px; border-radius: 12px;
    font: 700 17px system-ui; color: #fff; text-align: center; pointer-events: none; opacity: 0; transition: opacity .15s; z-index: 6;
    background: rgba(20,24,36,.72); backdrop-filter: blur(6px); box-shadow: 0 6px 22px #0007; border: 1px solid #ffffff2a; }
  #sos.on { opacity: 1; } #sos.lvl2 { background: rgba(150,70,10,.82); border-color: #ffb347; } #sos.lvl3 { background: rgba(160,16,24,.86); border-color: #ff6b6b; animation: sosPulse .7s ease-in-out infinite alternate; }
  @keyframes sosPulse { from { box-shadow: 0 0 0 0 #ff3b3b66; } to { box-shadow: 0 0 0 10px #ff3b3b00; } }
  @media (pointer: coarse) { *, *::before, *::after { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; } }   /* frosted glass over a moving picture is worked out again every frame: a phone goes without */
  body.menu #sos { opacity: 0 !important; }
  #hypo { position: fixed; inset: 0; pointer-events: none; opacity: 0; z-index: 3; transition: opacity .6s;
    background: radial-gradient(ellipse at center, rgba(0,0,0,0) 38%, rgba(20,10,40,.55) 72%, rgba(5,0,15,.92) 100%); backdrop-filter: blur(1.2px) saturate(.6); }
  body.menu #hypo, body.photo #hypo { display: none; }
  #radio { position: fixed; left: 50%; bottom: calc(10vh + 46px); transform: translateX(-50%); max-width: min(560px, 90vw); padding: 5px 12px; border-radius: 999px;
    background: rgba(10,14,24,.55); color: #cfe3ff; font: 12px/1.35 system-ui, sans-serif; pointer-events: none; opacity: 0; transition: opacity .4s; text-align: center; }
  #radio.on { opacity: .75; } #radio.talk { opacity: 1; border-radius: 12px; font-size: 13px; color: #fff; background: rgba(10,14,24,.72); }
  body.menu #radio, body.photo #radio { display: none; }
  #story { position: fixed; left: 16px; bottom: calc(10vh + 96px); max-width: min(420px, calc(100vw - 32px)); padding: 10px 14px; border-radius: 14px; border-left: 4px solid #ffb35c;
    background: rgba(12,16,28,.82); color: #fff; font: 14px/1.4 system-ui, sans-serif; pointer-events: none; opacity: 0; transform: translateY(8px); transition: opacity .3s, transform .3s; z-index: 6; }
  #story.on { opacity: 1; transform: none; } #story.dorje { border-left-color: #6fd08c; } #story.vikram { border-left-color: #6aa8ff; } #story.tara { border-left-color: #c58cff; } #story.dawa { border-left-color: #e8c36a; } #story.meera { border-left-color: #3fb8b4; } #story.billu { border-left-color: #ffd21f; } #story.lobh { border-left-color: #c2405a; } #story.kamala { border-left-color: #e0483c; } #story.tikkit { border-left-color: #5b8de0; } #story.zubeda { border-left-color: #c46ac0; } #story.karim, #story.mary { border-left-color: #4fb9a6; } #story.harbans, #story.anu { border-left-color: #ffab2e; } .rzbk { margin: 18px 0 2px; text-align: left; } .rzbk + .sub { text-align: left; margin-top: 2px; } .rzbk small { opacity: .7; font-weight: 400; } .rzst { color: #ffc24a; letter-spacing: .08em; } .rzpg { display: block; margin-top: 4px; opacity: .85; }
  body:has(#story.on) #ctl { opacity: 0 !important; }   /* the key list gives way to whoever is talking */
  body.menu #story, body.photo #story { display: none; }
  @media (prefers-reduced-motion: reduce) { #story { transition: none; } }
  /* left:50% chips need a real width, or they only get half the screen and wrap into tall narrow blocks */
  #radio, #tip { width: max-content; }
  /* phones held upright (touch.js puts its thumb buttons in the bottom ~222 px): the bottom chips go above the buttons, the
     radio's "now playing" line only shows while the presenter talks and gives way to a story line, and the achievement
     title and the crew's radio line use the free band under the compass */
  @media (max-width: 600px) {
    body:has(#touchpad) #radio, body:has(#touchpad) #story { bottom: 290px; }
    body:has(#touchpad) #radio.on:not(.talk), body:has(#touchpad):has(#story.on) #radio { opacity: 0; }
    body:has(#touchpad) #banner small { display: block; font-size: 13px; }
    #sigbar button { font-size: 18px; padding: 6px 7px; }
  }
  body.photo #run, body.photo #compass, body.photo #ctl, body.photo #tip, body.photo #tags, body.photo #stats, body.photo #help, body.photo #goal,
  body.photo #banner, body.photo #toast, body.photo #sos, body.photo #minimap, body.photo #touchpad, body.photo #msg { opacity: 0 !important; pointer-events: none !important; }
  #photobar { position: fixed; left: 50%; bottom: 14px; transform: translateX(-50%); display: none; flex-wrap: wrap; justify-content: center; gap: 4px 14px; width: max-content; max-width: min(860px, 94vw); box-sizing: border-box;
    padding: 8px 16px; border-radius: 12px; background: rgba(12,16,26,.72); backdrop-filter: blur(6px); color: #f3ede4; font: 500 13px system-ui; z-index: 7; }
  #photobar.shot { align-items: center; max-width: min(980px, 96vw); } @media (max-width: 600px) { #photobar.shot { gap: 6px 8px; padding: 8px 10px; bottom: 8px; } #photobar.shot .fine { display: none; } } #photobar button { font: 600 13px system-ui; color: #f3ede4; background: #ffffff14; border: 1px solid #ffffff30; border-radius: 999px; padding: 4px 11px; cursor: pointer; }
  #photobar button:hover { background: #ff9a2e33; } #photobar button.on { background: #ff8a3c55; border-color: #ffb070; } #photobar button:disabled { opacity: .55; cursor: default; }
  #photobar .rx, #photobar .nav { display: inline-flex; gap: 6px; align-items: center; flex-wrap: wrap; } #photobar .fine { flex-basis: 100%; text-align: center; font-size: 11.5px; color: #b9b2a6; }
  .phone .shtabs { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0 10px; } .phone .shtabs .pill.on { background: #ff8a3c44; border-color: #ffb070; }
  .phone .shots { display: grid; gap: 10px; max-height: 52vh; overflow: auto; padding-right: 2px; }
  .phone .shotc { display: grid; grid-template-columns: 132px 1fr; gap: 10px; align-items: center; background: #ffffff0b; border: 1px solid #ffffff1c; border-radius: 12px; padding: 8px; }
  .phone .shotc.hid { opacity: .6; border-style: dashed; }
  .phone .chal { padding: 10px 12px; border-radius: 12px; background: #ff8a3c1f; border: 1px solid #ffb07055; margin: 4px 0 10px; } .phone .chal b { display: block; font-size: 1.08em; } .phone .chal small { opacity: .85; } .phone .chal .sub { margin: 6px 0 0; }
  .phone em.rk { font-style: normal; font-weight: 600; color: #ffb35c; }
  .phone .shotc .sv { position: relative; width: 132px; aspect-ratio: 16 / 10; padding: 0; border: 0; border-radius: 8px; overflow: hidden; cursor: pointer; background: #0005; }
  .phone .shotc .sv img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .phone .shotc .sv .ph { display: grid; place-items: center; width: 100%; height: 100%; font-size: 32px; background: linear-gradient(160deg, hsl(var(--h), 50%, 40%), hsl(calc(var(--h) + 50), 55%, 20%)); }
  .phone .shotc .sv i { position: absolute; right: 6px; bottom: 4px; font-style: normal; font-size: 13px; color: #fff; text-shadow: 0 1px 4px #000; }
  .phone .shotc .sm { display: grid; gap: 4px; min-width: 0; justify-items: start; } .phone .shotc .sm small, .phone .shs small, .phone .consent small { color: #b9b2a6; font-size: 12px; text-transform: none !important; letter-spacing: normal !important; font-weight: 400 !important; }
  .panel.phone .shotc .sv { border-radius: 8px !important; } .phone .shs small.ok { color: #a8f0b4 !important; } .phone .shotc .sm small.warn { color: #ffb4a0 !important; }
  .panel .pill:disabled, .phone .pill:disabled { opacity: .45; cursor: default; }
  .phone .shotc .rxs { display: flex; flex-wrap: wrap; gap: 6px; font-size: 12.5px; } .phone .shotc .rxs em { font-style: normal; } .phone .shotc .rxs em.on { color: #ffb070; font-weight: 700; }
  .phone .shs { padding: 0 12px 10px; } .phone .shs small.ok { color: #a8f0b4; } .phone .shs small.no { color: #b9b2a6; }
  .phone .consent ul { margin: 6px 0 10px; padding-left: 4px; list-style: none; display: grid; gap: 5px; font-size: 13px; }
  .phone .chk { display: flex; gap: 8px; align-items: center; margin: 6px 0 10px; font-weight: 600; } .phone .chk input { width: 18px; height: 18px; }
  .phone .warn { color: #ffb4a0; } .phone .fine { font-size: 12px; }
  #photobar.on { display: flex; } #photobar .note { flex-basis: 100%; text-align: center; color: #a8f0b4; font-weight: 700; } #photobar i { font-style: normal; color: #ffd08a; font-weight: 700; }
  #pframe { position: fixed; inset: 0; pointer-events: none; z-index: 5; display: none; }
  #pframe.on { display: block; } #pframe.f1 { box-shadow: inset 0 0 0 3.5vw #fbf6ea; } #pframe.f2 { border: 4vw solid #fff; border-bottom-width: 20vh; box-sizing: border-box; }
  #pframe.f3 { background: linear-gradient(#000 10vh, transparent 10vh, transparent 90vh, #000 90vh); }
  #pflash { position: fixed; inset: 0; background: #fff; opacity: 0; pointer-events: none; z-index: 8; }
  #pflash.on { animation: pflash .35s ease-out; } @keyframes pflash { from { opacity: .85; } to { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { #pflash.on { animation: none; } }
  #tz { display: none; } body.sos #tz { display: flex; }
  /* ---- phones (touch.js, hud-phone.js): a drag stick, one smart button, a menu, and one short message at the top ---- */
  #touchpad { position: fixed; inset: 0; z-index: 20; pointer-events: none; font: 600 14px system-ui, sans-serif; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; }
  #touchpad button { pointer-events: auto; touch-action: none; font: inherit; color: #fff; cursor: pointer; }
  .tzone { position: fixed; left: 0; bottom: 0; width: 56vw; height: 42vh; pointer-events: auto; touch-action: none; }
  .tbase { position: absolute; left: 92px; top: calc(100% - 100px); width: 124px; height: 124px; margin: -62px 0 0 -62px; border-radius: 50%; background: radial-gradient(#ffffff14, #ffffff08 70%); border: 2px solid #ffffff38; opacity: .75; transition: opacity .2s; }
  .tbase.on { opacity: 1; transition: none; } .tbase span { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; font-size: 11px; line-height: 1.3; color: #fff9; }
  .tbase.on span { display: none; }
  .tknob { position: absolute; left: 50%; top: 50%; width: 58px; height: 58px; margin: -29px 0 0 -29px; border-radius: 50%; background: linear-gradient(#ffb347, #e8742a); box-shadow: 0 4px 14px #0008; }
  .tbase:not(.on) .tknob { opacity: .45; }
  .tright { position: fixed; right: 10px; bottom: 18px; width: 172px; display: flex; flex-flow: row-reverse wrap-reverse; gap: 8px; align-items: center; pointer-events: none; }
  .tact { width: 92px; height: 54px; padding: 0 6px; border-radius: 28px; border: 2px solid #fff8; background: linear-gradient(#ffb347, #e8742a); box-shadow: 0 4px 14px #0008; overflow: hidden; white-space: nowrap;
    display: flex; flex-direction: column; align-items: center; justify-content: center; font-weight: 800 !important; font-size: 13px !important; color: #2a1400 !important; }
  .tact b { font-size: 19px; line-height: 1.1; } .tact[hidden] { display: flex; visibility: hidden; } .tact.pop { animation: tpop .35s ease-out; } .tact.dn { transform: scale(.94); filter: brightness(1.1); }
  @keyframes tpop { 0% { transform: scale(.7); } 70% { transform: scale(1.08); } 100% { transform: scale(1); } }
  .tbtn { width: 52px; height: 52px; padding: 0; border-radius: 50%; border: 2px solid #ffffff55; background: #0009; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; }
  .tbtn b { font-size: 19px; line-height: 1; } .tbtn small { font-size: 10px; opacity: .9; white-space: nowrap; } .tbtn.dn { background: #fff5; } .tbtn[hidden] { display: none; } .tbtn:disabled { opacity: .4; } .tbtn.wait { opacity: .6; }
  .tside { position: fixed; top: 296px; display: flex; flex-direction: column; gap: 8px; pointer-events: none; right: 10px; }
  .tres { position: fixed; right: 64px; top: calc(22vh + 130px); width: 84px; height: 84px; background: #b3141c; border-color: #ff8a8a; }
  .ttop { width: 44px; padding: 0; height: 44px; border-radius: 50%; border: 1px solid #fff6; background: #0008; font-size: 18px !important; }
  .tpause, .tmenub { position: fixed; top: 8px; } .tpause { left: 8px; } .tmenub { left: 58px; }
  .tmenu { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(360px, 92vw); max-height: calc(100dvh - 16px); overflow-y: auto; box-sizing: border-box; padding: 12px; border-radius: 20px; background: #12162aee; border: 1px solid #ffffff2a; box-shadow: 0 12px 40px #000a; display: none; pointer-events: auto; z-index: 45; }
  .tmenu.on { display: block; } .tmh { display: flex; justify-content: space-between; align-items: center; font: 800 18px system-ui; color: #ffd08a; padding: 2px 4px 10px; }
  .tmx { width: 40px; height: 40px; border-radius: 50%; border: 0; background: #ffffff1a; }
  .tmg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; } .tmg button { touch-action: manipulation !important; height: 62px; padding: 0 2px; border-radius: 14px; border: 1px solid #ffffff22; background: #ffffff12; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; font-size: 12.5px !important; }
  .tmg button b { font-size: 21px; line-height: 1; } .tmg button:disabled { opacity: .35; } .tmg button:active { background: #ff9a2e55; }
  body.tphone #ctl { display: none !important; }
  body.tphone #exp kbd, body.tphone #lq kbd { display: none; }   /* no key badges on a phone */
  body.tphone #tip { top: 116px; bottom: auto; max-width: 88vw; pointer-events: auto; cursor: pointer; z-index: 21; }
  body.tphone #tip { max-width: 92vw; } body.tphone #tip div { padding: 6px 14px; border-radius: 999px; font-size: 15px; line-height: 1.3; text-align: center; margin: 0; }
  body.tphone #tip i { font-style: normal; font-size: 11px; opacity: .6; margin-left: 4px; }
  body.tphone #tip.open div { border-radius: 12px; font-size: 14px; text-align: left; margin-bottom: 4px; }
  body.tphone canvas { touch-action: none; }
  /* held upright, from the top: pause, menu, status and score · compass · speed, arrow and coins · the message · the map, with titles beside it */
  body.tphone #rregion, body.tphone #goal { left: 108px; right: 92px; top: 11px; transform: none; width: auto; max-width: none; text-align: center; white-space: normal; font-size: 11px; letter-spacing: 0; line-height: 1.4; max-height: 31px; overflow: hidden; }
  body.tphone #rscore { right: 14px; top: 14px; font-size: 26px; } body.tphone #rcombo { right: 14px; top: 40px; font-size: 14px; } body.tphone #compass { top: 56px; width: 84vw; }
  body.tphone #stats { top: 93px; left: 12px; font-size: 10px; letter-spacing: -.03em; } body.tphone #rcoins { top: 90px; right: 14px; font-size: 13px; } body.tphone #rpow { top: 300px; right: 62px; } body.tphone #rarrow { top: 90px; }
  body.tphone #minimap { top: 164px; bottom: auto; right: 10px; width: 100px; height: 100px; }
  body.tphone #mmdist { top: 264px; bottom: auto; right: 10px; width: 100px; font-size: 11px; line-height: 1.2; max-height: 27px; overflow: hidden; }
  body.tphone #banner.low, body.tphone #banner.low.mis { top: 164px; bottom: auto; left: 52px; right: 118px; transform: none; width: auto; max-width: none; } body.tphone #banner.low b { font-size: 21px; letter-spacing: .02em; } body.tphone #banner.low small { font-size: 11px; }
  body.tphone #toast { top: max(43%, 304px); font-size: 17px; width: max-content; max-width: 64vw; text-align: center; }
  body.tphone #sigbar { left: 50%; right: auto; top: auto; bottom: 214px; transform: translateX(-50%); flex-direction: row; overflow-x: auto; }
  body.tphone #tip { top: 120px; }
  /* held sideways: the map and the side buttons go along the top, so both thumbs have the bottom corners to themselves */
  @media (orientation: landscape) and (max-height: 560px) {
    body.tphone #rregion, body.tphone #goal { left: 220px; right: 210px; top: 8px; max-height: 17px; } body.tphone #compass { top: 26px; width: 38vw; } body.tphone #rarrow { top: 60px; }
    body.tphone #stats { top: 58px; left: 14px; } body.tphone #rscore { right: 116px; top: 12px; } body.tphone #rcombo { right: 116px; top: 40px; } body.tphone #rcoins { right: 116px; top: 58px; } body.tphone #rpow { top: 80px; right: 116px; }
    body.tphone #minimap { top: 8px; width: 92px; height: 92px; } body.tphone #mmdist { top: 100px; width: 92px; }
    .tside { top: 8px; left: 108px; right: auto; flex-direction: row; gap: 6px; } .tright { width: 232px; bottom: 12px; } .tzone { width: 46vw; height: 62vh; } .tbase { left: 84px; top: calc(100% - 76px); }
    body.tphone #ralt, body.tphone #ren { top: 78px; height: 74px; transform: none; } body.tphone #rlbl { top: 154px; } body.tphone #rboost { top: auto; bottom: 10px; left: 170px; max-width: calc(100vw - 420px); overflow: hidden; text-overflow: ellipsis; }
    body.tphone #tip { top: 92px; max-width: 46vw; } body.tphone #banner.low, body.tphone #banner.low.mis { top: 128px; left: 160px; right: 160px; } body.tphone #toast { top: 60%; max-width: 46vw; }
    body.tphone #sigbar { bottom: 34px; max-width: calc(100vw - 430px); } .tres { right: 250px; top: auto; bottom: 14px; } .tmenu { width: min(660px, 94vw); } .tmg { grid-template-columns: repeat(6, 1fr); } .tmg button { height: 56px; } .tmh { padding-bottom: 4px; }
  }
  body.tmenu-on #touchpad { z-index: 60; }   /* over every card and question, which would take the taps */
  body.tmenu-on .tzone, body.tmenu-on .tright, body.tmenu-on .tside, body.tmenu-on #banner, body.tmenu-on #tip { visibility: hidden; }
  body.tmenu-on .tright *, body.tmenu-on .tside * { visibility: hidden; }
  @media (prefers-reduced-motion: reduce) { #sos.lvl3 { animation: none; } }
  .gal { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px; max-height: 46vh; overflow: auto; }
  .gal .ph { padding: 0 !important; margin: 0 !important; width: auto !important; height: auto !important; min-width: 0 !important; border: 1px solid #ffffff22 !important; border-radius: 8px !important; overflow: hidden; background: #0004 !important; cursor: pointer; text-align: left; text-transform: none !important; letter-spacing: normal !important; box-shadow: none !important; display: block; }
  .gal .ph img { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; }
  .gal .ph small { display: block; padding: 4px 6px; font-size: 11px; color: #fffc; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .galview { position: fixed; inset: 0; z-index: 10000; background: #000d; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 16px; }
  .galview img { max-width: 100%; max-height: 74vh; border-radius: 10px; box-shadow: 0 10px 40px #0008; }
  .galview p { color: #fff; font: 14px system-ui; margin: 0; text-align: center; }
  .galview .btns { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
  .galview .b, .galview button { font: 600 14px system-ui; padding: 9px 16px; border-radius: 10px; border: 1px solid #ffffff33; background: #ffffff18; color: #fff; text-decoration: none; cursor: pointer; }
  .passport { list-style: none; padding: 0; margin: 6px 0; display: grid; gap: 6px; max-height: 30vh; overflow: auto; }
  .passport li { display: grid; grid-template-columns: 30px 1fr; align-items: center; padding: 6px 10px; border-radius: 8px; background: #ffffff0a; opacity: .5; }
  .passport li.open { opacity: .85; border: 1px solid #ff8a3c55; } .passport li.got { opacity: 1; background: #ffb43a26; border: 1px solid #ffb43a; }
  .passport li i { font-style: normal; font-weight: 700; color: #ffb43a; grid-row: span 2; } .passport li small { color: #b9b2a6; font-size: 12px; }
  .swatch { display: block; height: 14px; border-radius: 7px; margin-bottom: 4px; }
  .journal { list-style: none; padding: 0; margin: 8px 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 8px; max-height: 60vh; overflow: auto; }
  .journal li { padding: 10px 12px; border-radius: 10px; background: #ffffff0d; border: 1px solid #ffffff14; opacity: .55; }
  .journal li.seen { opacity: 1; border-color: #ff8a3c66; } .journal b { display: block; } .journal small { color: #ffb43a; font-size: 11px; } .journal span { display: block; font-size: 13px; margin-top: 4px; color: #ddd; }
  canvas { cursor: crosshair; }
  #fx { position: fixed; inset: 0; opacity: 0; pointer-events: none; }
  #minimap { position: fixed; right: 18px; bottom: 18px; width: 168px; height: 168px; pointer-events: none; }
  #mmdist { position: fixed; right: 18px; bottom: 190px; width: 168px; text-align: center; font: 700 13px system-ui, sans-serif; color: #ffe2b0; text-shadow: 0 1px 4px #000; pointer-events: none; }
  #rarrow.ok { border-bottom-color: #5ad1ffdd; }   /* on course: blue, which every common kind of colour vision tells from the saffron 'off course' (green and orange look alike to many) */
  #toast.on { opacity: 1; transform: translate(-50%, 0); } #toast.bad { color: #ff8a70; }
  #ui { position: fixed; inset: 0; display: none; align-items: center; justify-content: center; padding: 16px;
    background: linear-gradient(180deg, #0000 30%, #0b0d14cc); font: 15px/1.5 system-ui; color: #f4efe6; }
  #ui.on { display: flex; overflow-y: auto; -webkit-overflow-scrolling: touch; }
  #ui > .panel { margin: auto; }
  body:has(#ui.on) #touchpad { display: none; }
  .cards.two { grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); } .cards.three { grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); margin-top: 10px; }
  .card.mini { padding: 10px 14px; } .card.mini b { font-size: 16px; }
  details.more { margin-top: 12px; border: 1px solid #ffffff1f; border-radius: 10px; padding: 8px 14px; }
  details.more summary { cursor: pointer; font-weight: 700; color: #ffd7a8; } details.more[open] summary { margin-bottom: 10px; }
  ul.ctl { margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 4px 14px; color: #d8cfc0; font-size: 14px; }
  .tabs { display: flex; gap: 6px; flex-wrap: wrap; margin: 4px 0 12px; } .tabs button { flex: 1 1 auto; padding: 8px 12px; border-radius: 999px; background: #ffffff12; color: #f4efe6; border: 1px solid #ffffff2a; font: 600 14px system-ui; cursor: pointer; }
  .tabs button.on { background: #ff8a3c; border-color: #ff8a3c; color: #111; }
  .tab { display: none; } .tab.on { display: block; }
  @media (max-width: 600px) { .panel { padding: 18px 16px; } h1 { font-size: 34px; } h2 { font-size: 24px; } .card.hero b { font-size: 20px; } .passport { max-height: none; } }
  .panel { max-width: 760px; width: 100%; background: #12151dd9; border: 1px solid #ffffff1f; border-radius: 14px;
    padding: 26px 28px; box-shadow: 0 20px 60px #0008; backdrop-filter: blur(8px); }
  .panel.title { background: #12151dc4; }
  h1 { margin: 0; font: 800 46px/1.05 system-ui; letter-spacing: -.02em;
    background: linear-gradient(90deg, #ffb057, #ff6a1a); -webkit-background-clip: text; background-clip: text; color: transparent; }
  h2 { margin: 2px 0 10px; font: 750 30px/1.1 system-ui; }
  .sub { margin: 6px 0 18px; color: #d8cfc0; }
  small { color: #ffb057; font-weight: 600; text-transform: uppercase; letter-spacing: .08em; font-size: 12px; }
  .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
  .card { text-align: left; display: flex; flex-direction: column; gap: 4px; padding: 14px 16px; border-radius: 10px;
    border: 1px solid #ffffff26; background: #ffffff0d; color: inherit; font: inherit; cursor: pointer; }
  .card.hero { width: 100%; margin: 6px 0 4px; border-color: #ff8a3c; background: #ff8a3c33; } .card.hero b { font-size: 24px; }
  .card:hover { border-color: #ff8a3c; background: #ff8a3c1f; }
  .card b { font-size: 19px; }
  .card em { font-style: normal; color: #b9b2a6; font-size: 13px; }
  .card.locked { opacity: .45; cursor: default; }
  .stars { color: #ffc14d; letter-spacing: 2px; } .stars i { color: #ffffff30; font-style: normal; }
  .log { margin-top: 16px; color: #d8cfc0; } .log b { color: #fff; margin-right: 6px; }
  .keys, .hint, .cond { color: #a8a196; font-size: 13px; margin: 10px 0 0; }
  .goals, .lines { list-style: none; padding: 0; margin: 12px 0; } .goals li, .lines li { margin: 4px 0; }
  .big { display: flex; align-items: baseline; gap: 16px; margin: 6px 0 4px; } .big .stars { font-size: 34px; }
  .pts { font-size: 20px; font-weight: 700; }
  .btns { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 18px; }
  .btns button { font: 600 15px system-ui; padding: 10px 18px; border-radius: 9px; border: 1px solid #ffffff33;
    background: #ffffff12; color: #fff; cursor: pointer; }
  .btns button.primary { background: #ff6a1a; border-color: #ff6a1a; }
  .btns button:hover { filter: brightness(1.15); }
  .nogpu #stats, .nogpu #help { display: none; }
  /* Settings: text size scales the menus, the phone and the story lines; reduced motion stills the menus */
  #ui, #story { zoom: var(--tz, 1); } #story { box-sizing: border-box; }   /* its max width includes the padding: a gap on the right on phones */
  .slot { display: contents; }
  .sets { display: grid; gap: 8px; margin: 6px 0 4px; }
  .sets h3 { margin: 10px 0 0; font-size: 13px; color: #ffd7a8; letter-spacing: .06em; text-transform: uppercase; }
  .set { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 14px; padding: 10px 12px; border-radius: 12px; background: #ffffff08; border: 1px solid #ffffff14; }
  .set > div:first-child { flex: 1 1 220px; min-width: 0; }
  .set b { display: block; font-size: 15px; } .set em { display: block; font-style: normal; color: #b9b2a6; font-size: 12.5px; line-height: 1.35; } .set em.ok { color: #9be7b0; margin-top: 4px; }
  .seg { display: inline-flex; flex-wrap: wrap; gap: 3px; background: #0004; border-radius: 18px; padding: 3px; max-width: 100%; }
  .panel .seg button { flex: 1 1 auto; padding: 6px 12px; border-radius: 999px; border: 0; background: none; color: #f4efe6; font: 600 13px system-ui; cursor: pointer; min-height: 32px; }
  .panel .seg button.on { background: linear-gradient(90deg, var(--saffron), var(--marigold)); color: #111; }
  .panel .seg button:focus-visible { outline: 2px solid var(--marigold); outline-offset: 1px; }
  body.calm .panel, body.calm .panel::after, body.calm #story { animation: none !important; transition: none !important; }
  body.calm .card:hover, body.calm .btns button:hover { transform: none; }

  /* ===== theme: glass panels in saffron, marigold and indigo, with soft motion ===== */
  :root { --saffron: #ff8a3c; --marigold: #ffc23d; --indigo: #3b4cca; --peacock: #1fb5a8; --ink: #0c0f1a; --cream: #f6efe2; }
  #ui { background: radial-gradient(120% 90% at 50% 110%, #ff8a3c22, #0000 60%), linear-gradient(180deg, #0b0e1a33 0%, #0b0d14cc 100%); font-family: "Segoe UI", system-ui, -apple-system, sans-serif; }
  .panel { position: relative; background: linear-gradient(160deg, #1a1f33e6, #10131fe8 60%, #1b1426e6); border: 1px solid #ffffff22;
    border-radius: 20px; box-shadow: 0 30px 80px #000a, inset 0 1px 0 #ffffff1a; backdrop-filter: blur(14px) saturate(1.3); -webkit-backdrop-filter: blur(14px) saturate(1.3);
    animation: panelIn .38s cubic-bezier(.2,.9,.25,1.15) both; overflow: hidden; }
  .panel::before { content: ''; position: absolute; inset: 0; border-radius: inherit; padding: 1px; pointer-events: none;
    background: linear-gradient(120deg, var(--saffron), #ffffff10 30%, #ffffff08 70%, var(--peacock)); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; opacity: .8; }
  .panel::after { content: ''; position: absolute; right: -80px; top: -80px; width: 260px; height: 260px; pointer-events: none; opacity: .07;
    background: repeating-conic-gradient(from 0deg, var(--marigold) 0 6deg, #0000 6deg 15deg); border-radius: 50%; -webkit-mask: radial-gradient(circle, #0000 28%, #000 30% 64%, #0000 66%); mask: radial-gradient(circle, #0000 28%, #000 30% 64%, #0000 66%); animation: spin 60s linear infinite; }
  @keyframes panelIn { from { opacity: 0; transform: translateY(18px) scale(.97); } to { opacity: 1; transform: none; } }
  @keyframes spin { to { transform: rotate(360deg); } }
  .panel.title { background: linear-gradient(160deg, #1c2038d0, #12151fd8 55%, #2a1720d0); }
  h1 { font-size: 54px; background: linear-gradient(90deg, var(--marigold), var(--saffron) 45%, #ff5f6d); -webkit-background-clip: text; background-clip: text;
    filter: drop-shadow(0 4px 18px #ff8a3c55); }
  .panel.title .sub::after { content: ' ✦'; color: var(--marigold); }
  .card { border-radius: 14px; background: linear-gradient(160deg, #ffffff10, #ffffff05); border: 1px solid #ffffff1f; transition: transform .18s, border-color .18s, background .18s, box-shadow .18s; }
  .card:hover { transform: translateY(-3px); border-color: var(--saffron); background: linear-gradient(160deg, #ff8a3c2a, #ff8a3c0c); box-shadow: 0 10px 28px #ff8a3c33; }
  .card.hero { background: linear-gradient(135deg, #ff8a3c40, #ff5f6d22 60%, #3b4cca22); border-color: #ff8a3caa; box-shadow: inset 0 1px 0 #ffffff22; }
  .card.hero:hover { box-shadow: 0 14px 40px #ff8a3c55; }
  .card.primary b { font-size: 28px; }
  .btns button, .panel button:not(.card):not(.pin):not(.hub):not([data-z]) { border-radius: 999px; transition: transform .15s, box-shadow .15s; }
  .btns button:hover { transform: translateY(-1px); box-shadow: 0 6px 18px #0006; }
  .btns button.primary { background: linear-gradient(90deg, var(--saffron), #ff5f6d); border: 0; color: #fff; }
  .tabs button.on { background: linear-gradient(90deg, var(--saffron), var(--marigold)); }
  #banner b { background: linear-gradient(90deg, #fff, var(--marigold)); -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 2px 10px #000c); }
  #tip div { border-radius: 14px; background: linear-gradient(160deg, #161b2ccc, #0f1220cc); border: 1px solid #ffffff22; box-shadow: 0 8px 24px #0007; }
  #ctl div { border-radius: 10px; }
  /* compass ribbon */
  #compass { position: fixed; left: 50%; top: 34px; transform: translateX(-50%); width: min(520px, 70vw); height: 30px; overflow: hidden; pointer-events: none;
    -webkit-mask: linear-gradient(90deg, #0000, #000 18%, #000 82%, #0000); mask: linear-gradient(90deg, #0000, #000 18%, #000 82%, #0000); opacity: 0; transition: opacity .4s; }
  body.endless #compass { opacity: 1; } body.menu #compass, body.lensing #compass { opacity: 0; }
  #compass .strip { position: absolute; top: 0; height: 30px; white-space: nowrap; }
  #compass span { position: absolute; top: 4px; transform: translateX(-50%); font: 700 12px system-ui; color: #ffffffb0; text-shadow: 0 1px 4px #000; }
  #compass span.c { color: var(--marigold); font-size: 14px; top: 2px; } #compass span.t { color: #ffffff55; top: 8px; }
  #compass span.nav { color: #5ad1ff; font-size: 13px; top: 2px; } #compass span.pl { color: #ffd7a8; font-size: 10px; top: 14px; }
  #compass::after { content: ''; position: absolute; left: 50%; top: 22px; width: 0; height: 0; border: 5px solid #0000; border-bottom-color: var(--marigold); transform: translateX(-50%); }
${BOOT_CSS}</style>
</head>
<body>
${BOOT_HTML}
<canvas id="cv"></canvas>
<div id="stats"></div>
<div id="goal"></div>
<div id="run"><div id="rscore">0</div><div id="rcombo"></div><div id="rcoins"></div><div id="rpow"></div><div id="ralt"><div id="raltbar"></div></div><div id="ren"><div id="renbar"></div></div><div id="rlbl">ALT&nbsp;&nbsp;LIFT</div><div id="rboost">⚡ BOOST</div><div id="rarrow"></div><div id="toast"></div><div id="fx"></div><canvas id="minimap" width="168" height="168"></canvas><div id="mmdist"></div><div id="rregion"></div><div id="banner"></div></div>
<div id="help">W bar · S brakes · A/D shift · Space dive · B 🚀 boost · S+W flare<br>G ⏩ cruise on/off (fast over open country, ring pace on the course, W for full speed, slows near places) · the wing flares itself to land<br>X scan · C camera (chase · first person · orbit) · R restart · Esc menu</div>
<div id="sos"></div><div id="hypo"></div><div id="radio"></div><div id="story"></div><div id="pframe"></div><div id="pflash"></div><div id="photobar"></div>
<div id="ui"></div>
<div id="compass"><div class="strip" id="cstrip"></div></div><div id="msg"></div><div id="lq" aria-live="polite"></div><div id="ctl"></div><div id="tags"></div><div id="tip"></div><div id="khelb"></div>
<script>
${js}
</script>
</body>
</html>
`;

const out = path.join(__dirname, '..', 'index.html');
fs.writeFileSync(out, html);
// install to phone, play offline: the manifest, the icons and the service worker, next to the page
const pwaVer = pwaWrite(path.join(__dirname, '..'), html);
console.log('built', out, (html.length / 1024).toFixed(1) + ' KB', '(offline build ' + pwaVer + ')');
