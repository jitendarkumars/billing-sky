// ---- the loading screen: a paraglider drifting over Himalayan ridges at dawn while the GPU wakes and the world is built.
// Plain HTML and CSS in the page itself, so it is up the moment the page opens. Every animation moves only transform or
// opacity, which the browser runs off the main thread, so it keeps moving while the game is busy building terrain ----

// a ridge line that tiles: sines with whole periods over W, drawn twice so sliding it by W joins up without a seam
function ridge(W, H, base, amps, seed) {
  const pts = [];
  for (let x = 0; x <= 2 * W; x += 10) {
    let y = base;
    amps.forEach(([k, a], i) => { y -= a * Math.sin((2 * Math.PI * k * x) / W + seed * (i + 1)); });
    pts.push(x + ' ' + y.toFixed(1));
  }
  return `M0 ${H} L${pts.join(' L')} L${2 * W} ${H} Z`;
}
const W = 1000, H = 300;
const RIDGES = [
  // far snow peaks, middle blue hills, near pine slope: [fill, amplitudes, base, seconds per loop]
  ['#3b4a7a', [[3, 46], [7, 18], [13, 6]], 150, 140],
  ['#26315a', [[2, 30], [5, 16], [11, 7]], 200, 80],
  ['#141a33', [[4, 18], [9, 9], [17, 4]], 248, 44],
].map(([c, a, b, t], i) => `<svg class="ridge" style="animation-duration:${t}s;z-index:${i + 1}" viewBox="0 0 ${2 * W} ${H}" preserveAspectRatio="none"><path fill="${c}" d="${ridge(W, H, b, a, i + 1.3)}"/></svg>`).join('');

// the wing: a curved canopy in marigold with cells, the lines and the pilot hanging under it
const GLIDER = `<svg class="glider" viewBox="0 0 120 90" aria-hidden="true">
  <path d="M8 30 Q60 -4 112 30 Q60 14 8 30 Z" fill="#ffb627"/>
  <path d="M8 30 Q60 14 112 30" fill="none" stroke="#e8831a" stroke-width="2"/>
  ${[22, 36, 50, 64, 78, 92].map(x => `<path d="M${x} ${30 - 16 * Math.sin(Math.PI * (x - 8) / 104) - 1} L${x} ${30 - 9 * Math.sin(Math.PI * (x - 8) / 104)}" stroke="#e8831a" stroke-width="1.4"/>`).join('')}
  <path d="M12 29 L57 70 M30 22 L58 70 M50 18 L59 70 M70 18 L61 70 M90 22 L62 70 M108 29 L63 70" stroke="#ffffffaa" stroke-width="0.7" fill="none"/>
  <rect x="55" y="68" width="10" height="8" rx="3" fill="#2a6fdb"/><circle cx="60" cy="65" r="4" fill="#f4d3b0"/>
</svg>`;

const BOOT_CSS = `
  #boot { position: fixed; inset: 0; z-index: 20000; overflow: hidden; display: flex; flex-direction: column; align-items: center;
    background: linear-gradient(#0b1030 0%, #2b2f6b 38%, #c5677a 70%, #ffb36b 100%); color: #fff; font-family: system-ui;
    transition: opacity .8s ease; }
  #boot.gone { opacity: 0; pointer-events: none; visibility: hidden; transition: opacity .8s ease, visibility 0s .8s; } #boot.gone * { animation-play-state: paused !important; }
  #boot .sun { position: absolute; left: 50%; bottom: 26vh; width: 22vmin; height: 22vmin; margin-left: -11vmin; border-radius: 50%;
    background: radial-gradient(#fff6d8, #ffd08a 45%, #ffb36b00 70%); animation: bsun 6s ease-in-out infinite alternate; }
  #boot .ridge { position: absolute; left: 0; bottom: 0; width: 200%; height: 46vh; animation: bslide linear infinite; }
  #boot .ridge:nth-of-type(1) { height: 52vh; } #boot .ridge:nth-of-type(3) { height: 30vh; }
  #boot .cloud { position: absolute; height: 9vmin; background: radial-gradient(closest-side, #ffffff2e, #ffffff14 55%, #ffffff00); animation: bcloud linear infinite; }
  #boot .fly { position: absolute; left: 50%; top: 30vh; width: 26vmin; margin-left: -13vmin; z-index: 5; animation: bbob 4.2s ease-in-out infinite; }
  #boot .glider { width: 100%; animation: bbank 7s ease-in-out infinite; transform-origin: 50% 20%; }
  #boot h1 { position: relative; z-index: 6; margin: 9vh 0 0; font: 800 clamp(34px, 7vmin, 72px) system-ui; letter-spacing: .04em;
    text-shadow: 0 3px 24px #0008; }
  #boot .sub { position: relative; z-index: 6; margin-top: 4px; font: 500 clamp(13px, 2vmin, 18px) system-ui; color: #ffe2b8; opacity: .9; }
  #boot .foot { position: absolute; z-index: 6; bottom: 7vh; left: 0; right: 0; display: flex; flex-direction: column; align-items: center; gap: 12px; }
  #boot .bar { width: min(260px, 60vw); height: 4px; border-radius: 4px; background: #ffffff26; overflow: hidden; }
  #boot .bar i { display: block; width: 40%; height: 100%; border-radius: 4px; background: linear-gradient(90deg, #ffb62700, #ffb627, #fff3c4);
    animation: bbar 1.4s ease-in-out infinite; }
  #boot #bootmsg { font: 600 15px system-ui; color: #fff; text-shadow: 0 1px 8px #000a; min-height: 1.2em; text-align: center; max-width: 86vw; }
  #boot.err .bar, #boot.err .fly { display: none; } #boot.err #bootmsg { color: #ffe0d0; font-weight: 500; }
  @keyframes bslide { to { transform: translateX(-50%); } }
  @keyframes bbob { 0%, 100% { transform: translate(-3vmin, 0); } 50% { transform: translate(3vmin, -3vmin); } }
  @keyframes bbank { 0%, 100% { transform: rotate(-6deg); } 50% { transform: rotate(7deg); } }
  @keyframes bsun { to { transform: translateY(-1.5vmin) scale(1.04); } }
  @keyframes bcloud { from { transform: translateX(110vw); } to { transform: translateX(-40vw); } }
  @keyframes bbar { from { transform: translateX(-110%); } to { transform: translateX(260%); } }
  @media (max-aspect-ratio: 1/1) { #boot .ridge { width: 480%; } }
  @media (prefers-reduced-motion: reduce) { #boot * { animation: none !important; } }
`;

const BOOT_HTML = `<div id="boot" role="status" aria-label="Loading">
  <div class="sun"></div>
  <div class="cloud" style="top:18vh;width:16vw;animation-duration:38s;animation-delay:-8s"></div>
  <div class="cloud" style="top:26vh;width:10vw;animation-duration:52s;animation-delay:-30s"></div>
  <div class="cloud" style="top:12vh;width:22vw;animation-duration:64s;animation-delay:-50s"></div>
  ${RIDGES}
  <div class="fly">${GLIDER}</div>
  <h1>Billing Sky</h1><div class="sub">Fly a paraglider across India</div>
  <div class="foot"><div class="bar"><i></i></div><div id="bootmsg">Getting the wing ready…</div></div>
</div>`;

module.exports = { BOOT_CSS, BOOT_HTML };
