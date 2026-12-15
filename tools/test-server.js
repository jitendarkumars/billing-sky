// multiplayer core tests: node tools/test-server.js
'use strict';
const { handle, memoryStore, weekId, xcDayId } = require('../server/core');
let fails = 0; const check = (n, ok, d) => { console.log((ok ? 'PASS  ' : 'FAIL  ') + n + (d !== undefined ? '  (' + d + ')' : '')); if (!ok) fails++; };
(async () => {
  const st = memoryStore(), A = { id: null }, B = { id: null }, now = 1.8e12;
  const ha = await handle(st, A, { t: 'hello', id: 'aaaaaaaa1111', token: 'x'.repeat(24), name: 'Garud<script>', home: { lat: 28.6139, lon: 77.2090, city: 'Delhi', state: 'Delhi' } }, now);
  check('hello welcomes a new pilot', ha.reply.t === 'welcome' && A.id === 'aaaaaaaa1111');
  check('names are cleaned', ha.reply.you.name === 'Garudscript', ha.reply.you.name);
  check('home is kept to 0.1 degree', ha.reply.you.lat === 28.6 && ha.reply.you.lon === 77.2, ha.reply.you.lat + ',' + ha.reply.you.lon);
  const steal = await handle(st, { id: null }, { t: 'hello', id: 'aaaaaaaa1111', token: 'y'.repeat(24), name: 'Thief' }, now);
  check('another token cannot take over a pilot', steal.reply.t === 'error');
  await handle(st, B, { t: 'hello', id: 'bbbbbbbb2222', token: 'z'.repeat(24), name: 'Cheel', home: { lat: 19.07, lon: 72.87, city: 'Mumbai', state: 'Maharashtra' } }, now);
  await handle(st, A, { t: 'pos', w: 'Himachal', x: 10, y: 1500, z: 20, h: 0.5, m: 1 }, now);
  const sb = await handle(st, B, { t: 'pos', w: 'Himachal', x: 100, y: 1500, z: 200, h: 0, m: 1 }, now + 500);
  check('a position reply carries the other pilots', sb.reply.t === 'snap' && sb.reply.pilots.length === 1 && sb.reply.pilots[0].name === 'Garudscript' && sb.reply.pilots[0].city === 'Delhi');
  const late = await handle(st, B, { t: 'pos', w: 'Himachal', x: 100, y: 1500, z: 200, m: 1 }, now + 60000);
  check('pilots who stop reporting leave the sky', late.reply.pilots.length === 0);
  const gr = await handle(st, A, { t: 'greet', to: 'bbbbbbbb2222' }, now);
  check('a marigold is delivered to the other pilot', gr.push.length === 1 && gr.push[0].to === 'bbbbbbbb2222' && (await st.getPlayer('bbbbbbbb2222')).flowers === 1);
  const s1 = await handle(st, A, { t: 'stat', km: 1e6, places: 3, scans: 2 }, now + 10000);
  check('stats cannot jump impossibly far', (await st.getPlayer('aaaaaaaa1111')).stats.km < 3000, (await st.getPlayer('aaaaaaaa1111')).stats.km);
  check('state leaderboard sums the state', s1.reply.board.states.some(s => s.state === 'Delhi' && s.places === 3));
  const wk = weekId(now);
  await handle(st, A, { t: 'yatra', week: wk, ms: 300000 }, now); await handle(st, A, { t: 'yatra', week: wk, ms: 400000 }, now);
  const wt = await handle(st, B, { t: 'yatra', week: wk, ms: 250000 }, now);
  check('weekly yatra keeps each pilot\'s best and ranks fastest first', wt.reply.weekTop.length === 2 && wt.reply.weekTop[0].name === 'Cheel' && wt.reply.weekTop[1].ms === 300000);
  // the XC league's daily board: best time per pilot, fastest first; only today's (or yesterday's) task counts
  const xd = xcDayId(now);
  await handle(st, A, { t: 'xc', day: xd, ms: 900000 }, now); await handle(st, A, { t: 'xc', day: xd, ms: 1200000 }, now);
  const xt = await handle(st, B, { t: 'xc', day: xd, ms: 800000 }, now);
  check('the XC board keeps each pilot\'s best and ranks fastest first', xt.reply.t === 'xcTop' && xt.reply.top.length === 2 && xt.reply.top[0].name === 'Cheel' && xt.reply.top[1].ms === 900000, JSON.stringify(xt.reply));
  const xOld = await handle(st, A, { t: 'xc', day: xd - 5, ms: 700000 }, now), xFast = await handle(st, A, { t: 'xc', day: xd, ms: 5000 }, now);
  const xTop = await handle(st, A, { t: 'xcTop', day: xd }, now);
  check('old days and impossible times are refused, and the XC board does not touch the weekly one', !xOld.reply && !xFast.reply && xTop.reply.top.length === 2 && (await st.getWeek(wk)).length === 2);
  const yFast = await handle(st, A, { t: 'yatra', week: wk, ms: 1 }, now);
  check('an impossible weekly time is refused, not rounded up', !yFast.reply && (await st.getWeek(wk))[0].ms === 250000);
  const bad = await handle(st, { id: null }, { t: 'pos', x: 1 }, now);
  check('nothing works before hello', bad.reply.t === 'error');
  // accounts: register, log in elsewhere, restore the save
  const rg = await handle(st, A, { t: 'register', name: 'Garud', password: 'hunter22' }, now);
  check('a pilot can register a name and password', rg.reply.ok === true, rg.reply.error);
  const taken = await handle(st, B, { t: 'register', name: 'garud', password: 'another1' }, now);
  check('names are unique, ignoring case', taken.reply.ok === false);
  await handle(st, A, { t: 'save', data: '{"flights":7}', at: now }, now);
  const wrong = await handle(st, {}, { t: 'login', name: 'Garud', password: 'nope', token: 'n'.repeat(24) }, now);
  check('a wrong password is refused', wrong.reply.ok === false);
  const C = { id: null };
  const lg = await handle(st, C, { t: 'login', name: 'GARUD', password: 'hunter22', token: 'n'.repeat(24) }, now);
  check('the right password logs in on another device', lg.reply.ok === true && lg.reply.id === 'aaaaaaaa1111');
  const hc = await handle(st, C, { t: 'hello', id: lg.reply.id, token: 'n'.repeat(24), name: 'x' }, now);
  check('the new device gets the saved logbook and keeps the name', hc.reply.t === 'welcome' && hc.reply.save && hc.reply.save.data === '{"flights":7}' && hc.reply.you.name === 'Garud');
  check('the password is never stored in plain text', !JSON.stringify(st.data).includes('hunter22'));
  for (let i = 0; i < 5; i++) await handle(st, {}, { t: 'login', name: 'Garud', password: 'bad' + i, token: 'm'.repeat(24) }, now);
  const locked = await handle(st, {}, { t: 'login', name: 'Garud', password: 'hunter22', token: 'm'.repeat(24) }, now + 1000);
  check('five wrong tries lock the account for a minute', locked.reply.ok === false && /wait/.test(locked.reply.error));
  // terrain: only rounded points inside India (no network needed to check the refusals)
  const t1 = await handle(st, {}, { t: 'terrain', lat: 17.3612, lon: 78.4747 });
  const t2 = await handle(st, {}, { t: 'terrain', lat: 51.5, lon: -0.1 });
  check('terrain is only baked for a rounded home in India', t1.reply.t === 'error' && t2.reply.t === 'error', t1.reply.t + ' ' + t2.reply.t);

  // ---- shared shots: recipes only, opt-in first, a few a day, reactions from a fixed list, reports hide ----
  {
    const S = memoryStore(), T0 = 1.8e12, day = 86400000;
    const pilot = async (id, name) => { const c = { id: null }; const w = await handle(S, c, { t: 'hello', id, token: id + 'tokentokentoken', name }, T0); return [c, w.reply]; };
    const [P1] = await pilot('pilot0001', 'Garud'), [P2] = await pilot('pilot0002', 'Cheel'), [P3] = await pilot('pilot0003', 'Baaz'), [P4] = await pilot('pilot0004', 'Kshitij');
    const rec = (dx = 0, o = {}) => Object.assign({ v: 1, w: 0, c: [100 + dx, 2600, 200, 0.5, -0.1], f: 60, fl: 1, fr: 0, h: 17.5, wx: 0, s: 2, p: [110 + dx, 2590, 230, 0.4, 0.1, 0, 0.2], wg: 3, tg: ['gold'] }, o);
    const send = (c, m, t = T0) => handle(S, c, m, t).then(o => o.reply);
    check('shots: nothing can be shared before opting in', (await send(P1, { t: 'shot', r: rec(), lid: 1 })).t === 'shotNo');
    check('shots: opting in needs the 18+ answer', (await send(P1, { t: 'shotsJoin' })).t === 'shotNo' && (await send(P1, { t: 'shotsJoin', adult: 'yes' })).t === 'shotNo');
    for (const c of [P1, P2, P3, P4]) await send(c, { t: 'shotsJoin', adult: true });
    const ok = await send(P1, { t: 'shot', r: Object.assign(rec(), { evil: '<script>', note: 'hi' }), lid: 7 });
    const post = ok.id && await S.getPost(ok.id);
    check('shots: a good recipe is shared and its own id comes back', ok.t === 'shotOk' && ok.lid === 7 && /^[\w-]{12}$/.test(ok.id), JSON.stringify(ok));
    check('shots: only a clean copy is kept (unknown fields dropped)', post && !('evil' in post.r) && !('note' in post.r) && JSON.stringify(post.r) === JSON.stringify(rec()));
    check('shots: the same shot twice is refused', (await send(P1, { t: 'shot', r: rec(), lid: 8 })).t === 'shotNo');
    const bad = [
      ['the home ground (by world)', rec(0, { w: 27 })], ['the home ground (by place)', rec(0, { w: 27, c: [-215000, 1500, 45000, 0, 0], p: null })],
      ['a world that does not match the place', rec(0, { w: 1 })], ['a number that is not a number', rec(0, { c: [NaN, 2600, 200, 0.5, -0.1] })],
      ['numbers sent as text', rec(0, { f: '60' })], ['a pilot far from the camera', rec(0, { p: [900, 2590, 230, 0.4, 0.1, 0, 0.2] })],
      ['a tag that is not a feed tag', rec(0, { tg: ['nsfw'] })], ['the trending tag', rec(0, { tg: ['trend'] })], ['from space', rec(0, { c: [100, 40000, 200, 0, 0], p: null })],
      ['a zoom out of range', rec(0, { f: 140 })], ['no recipe at all', null], ['a list instead of a recipe', [1, 2, 3]],
    ];
    const through = []; for (const [n, r] of bad) if ((await send(P2, { t: 'shot', r, lid: 1 })).t !== 'shotNo') through.push(n);
    check('shots: bad or private recipes are refused', !through.length, through.join(', ') || bad.length + ' refused');
    let n20 = 0; for (let i = 1; i <= 20; i++) if ((await send(P2, { t: 'shot', r: rec(i * 3), lid: i })).t === 'shotOk') n20++;
    const over = await send(P2, { t: 'shot', r: rec(99), lid: 21 }), next = await send(P2, { t: 'shot', r: rec(99), lid: 21 }, T0 + day);
    check('shots: 20 a day, and more the next day', n20 === 20 && over.t === 'shotNo' && /20/.test(over.error) && next.t === 'shotOk', n20 + ' ' + over.t + ' ' + next.t);
    const feed = await send(P3, { t: 'shots', tab: 'new' }, T0 + day);
    const one = feed.list.find(x => x.id === ok.id);
    check('shots: the New tab lists them newest first', feed.t === 'shots' && feed.list.length === 22 && feed.list[0].t >= feed.list[21].t, feed.list.length);
    check('shots: others see no pilot id, no who-reacted and no reports', one && !('by' in one) && !('rx' in one) && !('rp' in one) && one.a && one.a !== 'pilot0001' && one.name === 'Garud' && one.mine === false);
    const r1 = await send(P3, { t: 'react', id: ok.id, k: 'fire' }), r2 = await send(P3, { t: 'react', id: ok.id, k: 'love' }), r3 = await send(P4, { t: 'react', id: ok.id, k: 'love' });
    check('shots: one reaction per pilot, and it can change', r1.n.fire === 1 && r2.n.fire === 0 && r2.n.love === 1 && r3.n.love === 2 && r3.my === 'love', JSON.stringify(r3.n));
    const r4 = await send(P3, { t: 'react', id: ok.id, k: null });
    check('shots: a reaction can be taken back', r4.n.love === 1 && r4.my === null);
    check('shots: no reacting to your own, nor with anything but the four', !(await send(P1, { t: 'react', id: ok.id, k: 'fire' })) && !(await send(P3, { t: 'react', id: ok.id, k: 'hate' })));
    // reports: the reporter stops seeing it at once; three different pilots hide it for everyone (but the author)
    const target = feed.list.find(x => x.name === 'Cheel').id;
    await send(P1, { t: 'report', id: target, why: 'spam' }); await send(P1, { t: 'report', id: target, why: 'name' });
    check('shots: a report hides the shot for the pilot who sent it', !(await send(P1, { t: 'shots', tab: 'new' }, T0 + day)).list.some(x => x.id === target));
    check('shots: the same pilot reporting twice counts once', Object.keys((await S.getPost(target)).rp).length === 1 && !(await S.getPost(target)).hide);
    check('shots: you cannot report your own, nor for a made-up reason', !(await send(P2, { t: 'report', id: target, why: 'spam' })) && !(await send(P3, { t: 'report', id: target, why: 'boring' })));
    await send(P3, { t: 'report', id: target, why: 'other' }); await send(P4, { t: 'report', id: target, why: 'name' });
    const mine = await send(P2, { t: 'shots', tab: 'mine' }, T0 + day), tm = mine.list.find(x => x.id === target);
    check('shots: three reports hide it from everyone', (await S.getPost(target)).hide && !(await send(P4, { t: 'shots', tab: 'new' }, T0 + day)).list.some(x => x.id === target));
    check('shots: the author still sees it, marked hidden', tm && tm.hidden === true && tm.mine === true && mine.list.length === 21);
    const top = await send(P4, { t: 'shots', tab: 'top' }, T0 + day);
    check('shots: the Top tab puts the most liked first', top.list[0].id === ok.id, top.list[0].name);
    check('shots: nobody else can delete a shot', (await send(P3, { t: 'unshot', id: ok.id })) && !!(await S.getPost(ok.id)));
    await send(P1, { t: 'unshot', id: ok.id });
    check('shots: the author can', !(await S.getPost(ok.id)));
    const fg = await send(P2, { t: 'shotsForget' });
    check('shots: stopping sharing deletes every shot and the opt-in', fg.n === 21 && !(await S.postsBy('pilot0002')).length && (await send(P2, { t: 'shot', r: rec(500), lid: 1 })).t === 'shotNo');
    await send(P4, { t: 'shot', r: rec(700), lid: 1 });
    check('shots: they are gone after 90 days', (await send(P3, { t: 'shots', tab: 'new' }, T0 + 91 * day)).list.length === 0 && (S.prune(T0 + 91 * day), !(await S.postsBy('pilot0004')).length));
    // names others see
    const [, wb] = await pilot('pilot0009', 'f.u.c.k');
    const rg = await send(P4, { t: 'register', name: 'Sh1tHead', password: 'secret12' });
    check('names: an abusive name is shown as "Pilot", and the game says so', wb.you.name === 'Pilot' && wb.nameNo === true);
    check('names: and cannot be registered', rg.ok === false && /not allowed/.test(rg.error));
    check('names: ordinary names pass (Kshitij, Nazir, Nigam, Scunthorpe)', ['Kshitij', 'Nazir', 'Nigam', 'Scunthorpe', 'Hitesh', 'अर्जुन'].every(require('../server/shots').nameOk));
  }
  // ---- the weekly photo challenge: a theme a week, entries decided from the recipe, ranked by reactions, final when
  // the week ends, one place per pilot, a place told once at the next hello ----
  {
    const SV = require('../server/shots'), { weekStart } = require('../server/core');
    const S = memoryStore(), day = 86400000, wk = weekId(1.8e12), T0 = weekStart(wk) + 2 * day, T1 = weekStart(wk + 1) + day, theme = SV.photoTheme(wk)[0];
    const tok = id => id + 'tokentokentoken';
    const pilot = async (id, name) => { const c = { id: null }; await handle(S, c, { t: 'hello', id, token: tok(id), name }, T0); await handle(S, c, { t: 'shotsJoin', adult: true }, T0); return c; };
    const hello = async (id, t) => (await handle(S, { id: null }, { t: 'hello', id, token: tok(id), name: 'x' }, t)).reply;
    const send = (c, m, t = T0) => handle(S, c, m, t).then(o => o.reply);
    const A = await pilot('photoA0001', 'Garud'), B = await pilot('photoB0002', 'Cheel'), C = await pilot('photoC0003', 'Baaz'), D = await pilot('photoD0004', 'Kshitij');
    const base = (dx, o) => Object.assign({ v: 1, w: 0, c: [100 + dx, 2600, 200, 0.5, -0.1], f: 60, fl: 0, fr: 0, h: 13, wx: 0, s: 1, p: null, wg: 3, tg: [] }, o || {});
    const at = (x, y, z) => ({ w: SV.worldAt(x, z), c: [x, y, z, 0.5, -0.1] });
    const ways = [{ h: 18.5 }, { p: [110, 2590, 230, 0.4, 0.1, 0, 0.2] }, { wx: 4 }, { c: [100, 4500, 200, 0.5, -0.1] }, at(-50000, 700, 0), { h: 21 }, at(-200000, 900, -80000),
      { s: 0 }, { wx: 3 }, at(30000, 900, 1000), { fl: 2 }, { s: 3 }, Object.assign(at(-275000, 1500, 45000), { h: 23 })];   // the last: a night on foot in Spiti
    const fit = dx => base(dx, ways.find(o => SV.photoFits(base(dx, o), wk)));
    check('photo challenge: every theme can be met, and a plain shot meets none', SV.PHOTO_THEMES.every((T, i) => ways.some(o => T[1](base(0, o)))) && SV.PHOTO_THEMES.every(T => !T[1](base(0))));
    check('photo challenge: the theme changes every week and each comes round once in twelve', new Set(Array.from({ length: 12 }, (_, i) => SV.photoTheme(wk + i)[0])).size === 12 && SV.photoTheme(wk)[0] !== SV.photoTheme(wk + 1)[0]);
    const a1 = await send(A, { t: 'shot', r: fit(0), lid: 1 }), a2 = await send(A, { t: 'shot', r: fit(7), lid: 2 }, T0 + 1000), a3 = await send(A, { t: 'shot', r: base(9), lid: 3 }, T0 + 2000);
    const b1 = await send(B, { t: 'shot', r: fit(20), lid: 1 }, T0 + 3000), c1 = await send(C, { t: 'shot', r: fit(30), lid: 1 }, T0 + 4000);
    check('photo challenge: a shared shot that fits the week\'s theme is entered, and the game is told; one that does not, is not', a1.ch === theme && a2.ch === theme && b1.ch === theme && a3.t === 'shotOk' && a3.ch === null, theme + ' · ' + JSON.stringify([a1.ch, a3.ch]));
    for (const [c, id] of [[B, a1.id], [C, a1.id], [D, a1.id], [B, a2.id], [C, a2.id], [C, b1.id], [D, b1.id], [C, a3.id], [D, a3.id], [B, a3.id]]) await send(c, { t: 'react', id, k: 'fire' }, T0 + 5000);
    const wtab = await send(D, { t: 'shots', tab: 'week' }, T0 + 6000);
    check('photo challenge: its tab lists only this week\'s entries, most reactions first, ties to the earlier shot', wtab.t === 'shots' && wtab.tab === 'week' && wtab.list.map(x => x.id).join() === [a1.id, a2.id, b1.id, c1.id].join() && wtab.theme === theme && wtab.week === wk && wtab.ends === weekStart(wk + 1),
      wtab.list.map(x => x.name + ':' + (x.n.fire || 0)).join(' '));
    const late = await send(D, { t: 'react', id: a2.id, k: 'love' }, T1), plain = await send(D, { t: 'react', id: a3.id, k: 'love' }, T1);
    check('photo challenge: when the week is over an entry\'s reactions are final; other shots can still get them', late.t === 'shotNo' && /final/.test(late.error) && plain.t === 'reacted' && plain.n.love === 1);
    const pa = await hello('photoA0001', T1), pb = await hello('photoB0002', T1), pc = await hello('photoC0003', T1), pa2 = await hello('photoA0001', T1 + 1000);
    check('photo challenge: next week each placed pilot is told once (one place each: Garud 1st, Cheel 2nd; no reactions, no place)',
      pa.photoPrize && pa.photoPrize.place === 1 && pa.photoPrize.week === wk && pa.photoPrize.theme === theme && pa.photoPrize.n === 3 && pb.photoPrize && pb.photoPrize.place === 2 && !pc.photoPrize && !pa2.photoPrize,
      JSON.stringify([pa.photoPrize, pb.photoPrize, pc.photoPrize, pa2.photoPrize]));
    const next = await send(D, { t: 'shots', tab: 'week' }, T1);
    check('photo challenge: the new week starts empty with a new theme, and shows last week\'s places without pilot ids', next.list.length === 0 && next.theme !== theme && next.last.week === wk && next.last.theme === theme &&
      next.last.top.map(e => e.name + e.place).join() === 'Garud1,Cheel2' && next.last.top.every(e => !('by' in e) && e.r && e.n > 0));
    await send(B, { t: 'unshot', id: b1.id }, T1);
    const S2 = memoryStore(), Z = { id: null }; await handle(S2, Z, { t: 'hello', id: 'photoZ0009', token: tok('photoZ0009'), name: 'Zed' }, T1);
    check('photo challenge: a pilot who never shared is not looked up', !(await handle(S2, { id: null }, { t: 'hello', id: 'photoZ0009', token: tok('photoZ0009'), name: 'Zed' }, T1 + 1)).reply.photoPrize);
  }
  { // ---- flying together (rooms, radio signals), clubs, and shared runs for ghost races ----
    const C = require('../server/core'), S = memoryStore(), T = 1.81e12, tk = i => 'q'.repeat(20) + i;
    const P = {}; for (const [i, n] of [['roomA0001', 'Asha'], ['roomB0002', 'Bala'], ['roomC0003', 'Chand']].entries()) { P[n[1]] = { id: null }; await handle(S, P[n[1]], { t: 'hello', id: n[0], token: tk(i), name: n[1], home: { lat: 32, lon: 76.7, city: 'Bir', state: 'Himachal Pradesh' } }, T); }
    const pos = (n, room, x, t) => handle(S, P[n], { t: 'pos', w: 'Himachal', x, y: 1500, z: 0, m: 1, room }, t || T);
    await pos('Asha', 'K7QX', 0); await pos('Chand', undefined, 50); await pos('Bala', 'K7QX', 3000, T + 10);
    const sa = (await pos('Asha', 'K7QX', 0, T + 20)).reply;
    check('rooms: a room mate comes first (though further away) and is marked; nobody\'s room code is sent', sa.pilots[0].name === 'Bala' && sa.pilots[0].mate === 1 && !sa.pilots[1].mate && sa.room === 1 && sa.pilots.every(p => !('room' in p) && !('sigT' in p)), JSON.stringify(sa.pilots.map(p => p.name + (p.mate || ''))));
    const sc = (await pos('Chand', 'k7qx', 50, T + 30)).reply;
    check('rooms: a code that is not 4 of the allowed characters is ignored', sc.room === 0 && sc.pilots.every(p => !p.mate));
    const g1 = await handle(S, P.Asha, { t: 'sig', k: 2 }, T + 40);
    check('signals: go to room mates only, as a fixed signal number with the sender', g1.reply.t === 'sigSent' && g1.reply.n === 1 && g1.push.length === 1 && g1.push[0].to === 'roomB0002' && g1.push[0].msg.k === 2 && g1.push[0].msg.name === 'Asha' && Object.keys(g1.push[0].msg).sort().join() === 'id,k,name,t');
    const g2 = await handle(S, P.Asha, { t: 'sig', k: 1 }, T + 500), g3 = await handle(S, P.Asha, { t: 'sig', k: 'hello there' }, T + 3000), g4 = await handle(S, P.Asha, { t: 'sig', k: C.SIG_N }, T + 3000);
    await pos('Asha', 'K7QX', 0, T + 1000);   // a position report must not reset the limit
    const g5 = await handle(S, P.Asha, { t: 'sig', k: 1 }, T + 1200), g6 = await handle(S, P.Asha, { t: 'sig', k: 1 }, T + 1600);
    check('signals: one every 1.5 s, and nothing but a signal number (no text, nothing out of range)', g2.reply.t === 'sigNo' && !g3.reply && !g4.reply && g5.reply.t === 'sigNo' && g6.reply.t === 'sigSent' && !g2.push.length);
    const g7 = await handle(S, P.Chand, { t: 'sig', k: 0 }, T + 5000);
    check('signals: not without a room', g7.reply.t === 'sigNo' && !g7.push.length);
    // the team treasure hunt: the start and each clue found go to room mates only, as numbers
    const h1 = await handle(S, P.Asha, { t: 'hunt', op: 'start', w: 19, list: [10, 20, 30] }, T + 5100);
    const h2 = await handle(S, P.Asha, { t: 'hunt', op: 'found', w: 19, i: 0 }, T + 5300);
    const h3 = await handle(S, P.Asha, { t: 'hunt', op: 'found', w: 19, i: 1 }, T + 6200);
    const bad = [await handle(S, P.Asha, { t: 'hunt', op: 'start', w: 19, list: ['Hampi'] }, T + 9000), await handle(S, P.Asha, { t: 'hunt', op: 'start', w: 19, list: [1, 2, 3, 4, 5, 6] }, T + 9000),
      await handle(S, P.Asha, { t: 'hunt', op: 'chat', w: 19, text: 'hi' }, T + 9000), await handle(S, P.Asha, { t: 'hunt', op: 'found', w: 19, i: 9 }, T + 9000)];
    const h4 = await handle(S, P.Chand, { t: 'hunt', op: 'start', w: 19, list: [1] }, T + 9000);
    check('team hunt: the start and clues reach room mates only; one a moment; numbers only; not without a room',
      h1.reply.t === 'huntSent' && h1.reply.n === 1 && h1.push.length === 1 && h1.push[0].to === 'roomB0002' && h1.push[0].msg.list.join() === '10,20,30' && h1.push[0].msg.name === 'Asha' &&
      h2.reply.t === 'huntNo' && h3.reply.t === 'huntSent' && h3.push[0].msg.i === 1 && bad.every(b => !b.reply) && h4.reply.t === 'huntNo' && !h4.push.length,
      JSON.stringify([h1.reply, h2.reply, h3.reply, h4.reply]));
    // a game with the room (khel.js): a challenge and the scores go to room mates only, as numbers
    const k1 = await handle(S, P.Asha, { t: 'khel', op: 'start', g: 0, p: 120, s: 4242 }, T + 10000), k2 = await handle(S, P.Asha, { t: 'khel', op: 'score', g: 0, p: 120, s: 4242, a: 31, b: 1, d: 1 }, T + 10300);
    const k3 = await handle(S, P.Asha, { t: 'khel', op: 'score', g: 0, p: 120, s: 4242, a: 31, b: 1, d: 1 }, T + 11200);
    const kb = [{ op: 'start', g: 4, p: 1, s: 1 }, { op: 'start', g: 0, p: 1, s: -1 }, { op: 'start', g: 0, p: 'Eden Gardens', s: 1 }, { op: 'score', g: 0, p: 1, s: 1, a: 3, b: 0, d: 2 }, { op: 'score', g: 0, p: 1, s: 1, a: 'lots', b: 0, d: 1 }, { op: 'chat', g: 0, p: 1, s: 1, text: 'hi' }];
    const kbad = []; for (const m of kb) kbad.push(await handle(S, P.Asha, { t: 'khel', ...m }, T + 20000 + kbad.length * 1000));
    const k4 = await handle(S, P.Chand, { t: 'khel', op: 'start', g: 1, p: 1, s: 1 }, T + 30000), snapK = (await pos('Bala', 'K7QX', 0, T + 30500)).reply;
    check('room games: a challenge and scores reach room mates only; one a moment; numbers only; not without a room; nobody sees the timer',
      k1.reply.t === 'khelSent' && k1.push.length === 1 && k1.push[0].to === 'roomB0002' && Object.keys(k1.push[0].msg).sort().join() === 'g,id,name,op,p,s,t' && k1.push[0].msg.name === 'Asha' &&
      k2.reply.t === 'khelNo' && k3.reply.t === 'khelSent' && k3.push[0].msg.a === 31 && k3.push[0].msg.d === 1 && Object.keys(k3.push[0].msg).sort().join() === 'a,b,d,g,id,name,op,p,s,t' &&
      kbad.every(b => !b.reply && !b.push.length) && k4.reply.t === 'khelNo' && !k4.push.length && !JSON.stringify(snapK).includes('khelT'), JSON.stringify([k1.reply, k2.reply, k3.reply, k4.reply]));
    // clubs
    const c1 = await handle(S, P.Asha, { t: 'club', c: 3 }, T), c2 = await handle(S, P.Bala, { t: 'club', c: 3 }, T), c3 = await handle(S, P.Chand, { t: 'club', c: 99 }, T), c4 = await handle(S, P.Chand, { t: 'club', c: 'Rogue Club' }, T);
    check('clubs: join one from the fixed list; a club board sums its pilots; nothing else is accepted', c1.reply.c === 3 && c2.reply.board.clubs.length === 1 && c2.reply.board.clubs[0].pilots === 2 && c2.reply.board.clubs[0].name === C.CLUBS[3] && !c3.reply && !c4.reply);
    await pos('Asha', 'K7QX', 0, T + 5500);
    const sp = (await pos('Chand', undefined, 50, T + 6000)).reply;
    check('clubs: shown on a pilot in the sky (from their next position report)', sp.pilots.find(p => p.name === 'Asha').club === 3 && !('club' in sp.pilots.find(p => p.name === 'Bala')));
    const c5 = await handle(S, P.Asha, { t: 'club', c: -1 }, T);
    check('clubs: leave with -1', c5.reply.board.clubs[0].pilots === 1);
    // shared runs
    const day = xcDayId(T), n = 40, run = { t0: 12.5, track: { x0: 1, y0: 2, z0: 3, t0: 0, n, d: Buffer.alloc(n * 12).toString('base64') } };
    check('runs: a well-formed run is accepted; a bad one is not', !!C.runClean(run) && !C.runClean({ t0: 1, track: { ...run.track, n: n + 1 } }) && !C.runClean({ t0: 1, track: { ...run.track, d: '<script>' } }) && !C.runClean({ t0: 'x', track: run.track }) && !C.runClean({ t0: 1, track: { ...run.track, n: 5000 } }));
    await handle(S, P.Asha, { t: 'xc', day, ms: 1500000, run }, T); await handle(S, P.Bala, { t: 'xc', day, ms: 1400000 }, T);
    const top = (await handle(S, P.Chand, { t: 'xcTop', day }, T)).reply.top;
    check('runs: the board marks who shared a run, and the stored board is not changed', top.find(r => r.name === 'Asha').g === 1 && !top.find(r => r.name === 'Bala').g && !(await S.getWeek(1e6 + day)).some(r => 'g' in r));
    const gh = (await handle(S, P.Chand, { t: 'xcGhost', day, id: 'roomA0001' }, T)).reply, gn = (await handle(S, P.Chand, { t: 'xcGhost', day, id: 'roomB0002' }, T)).reply, gold = (await handle(S, P.Chand, { t: 'xcGhost', day: day - 1, id: 'roomA0001' }, T)).reply;
    check('runs: a shared run is sent to race; none for a pilot who did not share, or another day', gh.name === 'Asha' && gh.ms === 1500000 && gh.run.t0 === 12.5 && gh.run.track.n === n && gn.none && gold.none);
    await handle(S, P.Asha, { t: 'xc', day, ms: 1600000, run: { ...run, t0: 99 } }, T);
    check('runs: a slower run does not replace a faster one', (await handle(S, P.Chand, { t: 'xcGhost', day, id: 'roomA0001' }, T)).reply.run.t0 === 12.5);
    const fg = await handle(S, P.Asha, { t: 'xcRunForget' }, T);
    check('runs: stop sharing deletes it', fg.reply.t === 'xcRunForgot' && (await handle(S, P.Chand, { t: 'xcGhost', day, id: 'roomA0001' }, T)).reply.none);
    // Bharat Vijay: forts and clubs
    { const T2 = T + 3600000, H = 3600000;
      await handle(S, P.Asha, { t: 'club', c: 3 }, T2); await handle(S, P.Bala, { t: 'club', c: 5 }, T2); await handle(S, P.Chand, { t: 'club', c: -1 }, T2);
      await pos('Asha', undefined, 0, T2); await pos('Bala', undefined, 0, T2); await pos('Chand', undefined, 0, T2);
      const f0 = (await handle(S, P.Asha, { t: 'forts' }, T2)).reply;
      const a1 = (await handle(S, P.Asha, { t: 'capture', w: 0, name: 'Himachal' }, T2)).reply;
      const a2 = (await handle(S, P.Asha, { t: 'capture', w: 0, name: 'Himachal' }, T2 + 1000)).reply;   // within the minute
      const n1 = (await handle(S, P.Chand, { t: 'capture', w: 0, name: 'Himachal' }, T2)).reply;          // no club
      const n2 = (await handle(S, P.Bala, { t: 'capture', w: 5, name: 'Somnath' }, T2)).reply;           // not there
      const n3 = (await handle(S, P.Bala, { t: 'capture', w: 'x', name: 'Himachal' }, T2)).reply;
      check('Bharat Vijay: a club pilot in the fort\'s world takes it (+' + C.FORT_PTS + '); not twice a minute, not without a club, not from elsewhere',
        Object.keys(f0.forts).length === 0 && a1.took === 0 && a1.forts[0].c === 3 && a1.forts[0].by === 'Asha' && a1.pts[3] === C.FORT_PTS && a2.error === 'One fort a minute' &&
        n1.error === 'Join a club first' && n2.error === 'Fly to the fort first' && !n3, JSON.stringify([a1, a2, n1, n2]));
      await pos('Bala', undefined, 0, T2 + 5 * H);
      const b1 = (await handle(S, P.Bala, { t: 'capture', w: 0, name: 'Himachal' }, T2 + 5 * H)).reply;
      await pos('Bala', undefined, 0, T2 + 30 * H);
      const v = (await handle(S, P.Chand, { t: 'forts' }, T2 + 30 * H)).reply;
      check('Bharat Vijay: taking a fort banks the hours the other club held it; held hours keep counting; a fort grows harder with time held',
        b1.forts[0].c === 5 && b1.pts[3] === C.FORT_PTS + 5 && v.pts[5] === C.FORT_PTS + 25 && v.forts[0].lv === 2 && C.fortLevel({ t0: 0 }, 100 * H) === 3, JSON.stringify([b1.pts, v.pts, v.forts]));
      const nx = (await handle(S, P.Chand, { t: 'forts' }, T2 + 8 * 24 * H)).reply;
      check('Bharat Vijay: a new week starts with every fort free', Object.keys(nx.forts).length === 0 && nx.week === v.week + 1 || nx.week > v.week && Object.keys(nx.forts).length === 0);
    }
  }
  process.exit(fails ? 1 : 0);
})();
