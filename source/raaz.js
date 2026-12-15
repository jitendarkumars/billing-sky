// ---- multi-step missions, in three stories: "The Lost Notebook" (here), "The Late Letters" (raaz2.js) and "The Lost Sounds" (raaz3.js). Each has six missions, each a chain of steps that links several real places:
// meet someone, look at a sight inside, catch a runner, follow an auto-rickshaw without being seen, beat a clock, look from
// the air, find scraps, answer. One step fails at a time: you get that step again, never the whole mission.
// The people and the notebook are made up; what the pages say about the monuments is real (andar.js, places.js and the
// sources named there). Start from the phone's Missions app, or from Professor Meera or Dorje waiting near the first place.
// DOM-free: raazStep runs from runStep, before the doors and the villagers take the E; raazEvent hears what you looked at. ----
const RAAZ_WHO = { meera: ['👩‍🏫', 'Professor Meera'], dorje: ['🚙', 'Dorje'], billu: ['🧢', 'Billu'], lobh: ['🎩', 'Seth Lobhraj', 'Lobhraj'] };   // icon, name, what the chase calls them
const RAAZ_LOOK = {
  meera: { head: 'headw', top: [0.1, 0.45, 0.48], low: [0.1, 0.45, 0.48], cap: [0.14, 0.1, 0.08], skirt: 'robe', shawl: [0.95, 0.62, 0.15] },
  dorje: { head: 'headcap', top: [0.25, 0.42, 0.28], low: [0.25, 0.27, 0.32], cap: [0.5, 0.2, 0.12] },
  billu: { head: 'headcap', top: [0.8, 0.16, 0.14], low: [0.2, 0.24, 0.42], cap: [1, 0.82, 0.08] },
  lobh: { head: 'headcap', top: [0.94, 0.92, 0.86], low: [0.94, 0.92, 0.86], cap: [0.5, 0.08, 0.16], skirt: 'robe', shawl: [0.5, 0.08, 0.16] },
};
// a step: [kind, place, words for the HUD, options]. Options: see (the sight), who, n (how many), h (metres up), len (path, m),
// what; after: lines when it is done; talk: what they say as you walk along; q: [question, right answer, three wrong ones, fact]
// kinds: meet, see, do (in a temple), find, chase, tail, race, air, ask, choice; photo (face it and press P), sky (letters to
// catch in the air), land (on the mark), lead (walk with someone while they talk);
// hark (find a sound by ear, stand still to record it; snd: what it is, rec: seconds), tune (hear notes or drum words, play them back;
// names: the four answers, deg: their pitch, notes: the rounds, hit: a drum)
const RAAZ_BOOKS = [{ icon: '📓', title: 'The Lost Notebook', page: 'Page', pages: 'pages', end: 'the notebook is whole', done: 'The notebook is whole. Shabash!',
  about: 'Six pages were torn from a traveller\'s notebook. Follow the clues from place to place and bring them home.' }];   // a mission's b: its story, 0 when left out
const RAAZ = [
  { id: 'agra', w: 13, icon: '🕌', title: 'The Stolen Page', place: 'Agra', coins: 60, about: 'A thief in a yellow cap runs off with a page at the Taj Mahal.',
    page: ['The Baby Taj', 'Nur Jahan built the tomb of Itimad-ud-Daulah for her parents in about 1622-28: among the first Mughal tombs in white marble inlaid with coloured stone. The Taj Mahal came after it.'],
    steps: [
      ['meet', 'Taj Mahal', 'Meet Professor Meera near the Taj Mahal', { who: 'meera', after: [['meera', 'There you are! My grandfather Hari walked all over India and drew its monuments in one notebook.'], ['meera', 'Six pages were torn out and sold. Each page leads to the next. Will you help me bring them home?'], ['meera', 'His first clue: "All is in perfect balance here, but for one thing." Look at the tombs inside the Taj.']] }],
      ['see', 'Taj Mahal', 'Go inside and look at the two cenotaphs', { see: 'cen', after: [['meera', 'Shah Jahan\'s tomb, off to one side of Mumtaz Mahal\'s! That is the one thing out of balance.'], ['meera', 'Wait. Outside, the man in the yellow cap. He has our page!']] }],
      ['chase', 'Taj Mahal', 'Catch the man in the yellow cap', { who: 'billu', len: 330, after: [['billu', 'Aaah, enough, enough! I am Billu. A rich man pays me for old papers. I only run, I do not ask.'], ['billu', 'I dropped half of it at the fort, by the window that looks at the Taj. Sorry, haan?']] }],
      ['see', 'Agra Fort', 'Look out of the window in Agra Fort', { see: 'window', after: [['meera', 'Shah Jahan was kept in this fort by his own son, and looked out at the Taj until he died.'], ['meera', 'Hari wrote on the back: "Now see the jewel box across the river." That is the tomb of Itimad-ud-Daulah.']] }],
      ['find', 'Itimad-ud-Daulah', 'Find the torn scraps', { n: 4, what: 'scrap', after: [['meera', 'All four scraps! Now check his drawing against the walls inside.']] }],
      ['see', 'Itimad-ud-Daulah', 'Look at the inlaid walls inside', { see: 'inlay' }],
      ['ask', '', 'Answer Meera\'s question', { who: 'meera', q: ['The last line of the page is smudged: "Built by ..., for ...". Who built this tomb, and for whom?', 'Nur Jahan, for her parents', ['Shah Jahan, for Mumtaz Mahal', 'Akbar, for himself', 'Aurangzeb, for his wife'], 'Nur Jahan built it for her father Itimad-ud-Daulah and her mother.'] }],
      ['meet', 'Itimad-ud-Daulah', 'Take the page to Professor Meera', { who: 'meera', after: [['meera', 'The first page, home again. Shabash!'], ['meera', 'The rich man has a name: Seth Lobhraj. He buys what is not for sale. Next stop, Delhi.']] }],
    ] },
  { id: 'delhi', w: 14, icon: '🛺', title: 'Follow That Auto', place: 'Delhi', coins: 70, about: 'Tail an auto-rickshaw through Delhi, and read a line that only shows from the air.',
    page: ['The First Garden Tomb', 'Humayun\'s Tomb, finished in 1570, was commissioned by his widow Bega Begum. It was the first garden tomb in the subcontinent, with a dome inside a dome, as the Taj has too.'],
    steps: [
      ['meet', 'Red Fort', 'Meet Dorje near the Red Fort', { who: 'dorje', after: [['dorje', 'Surprised? I drove down from Bir. Two days, eleven cups of chai.'], ['dorje', 'Lobhraj\'s man comes here every day to copy one line of poetry from the fort. Go and see which one.']] }],
      ['see', 'Red Fort', 'Find the famous verse in the Red Fort', { see: 'inscr', after: [['meera', '"If there is a paradise on earth, it is this." It is the password! Lobhraj\'s driver gave it to someone just now.'], ['dorje', 'He is in a green and yellow auto. Follow him, but not too close!']] }],
      ['tail', 'Red Fort', 'Follow the auto-rickshaw without being seen', { veh: 'auto', len: 400, after: [['dorje', 'He has thrown a bag out near the old fort, Purana Qila. Look around it.']] }],
      ['find', 'Purana Qila', 'Find the torn scraps', { n: 4, what: 'scrap', after: [['meera', 'It is a tomb, with a dome inside a dome. That can only be Humayun\'s.']] }],
      ['see', 'Humayun\'s Tomb', 'Look up at the double dome', { see: 'dome', after: [['meera', 'Hari drew a long straight line here, with an arch at one end and a dome at the other. I cannot see it from the ground.'], ['meera', 'You can fly. Look from above India Gate.']] }],
      ['air', 'India Gate', 'Fly high over India Gate', { h: 250, after: [['meera', 'There it is: Kartavya Path, straight from India Gate to Rashtrapati Bhavan!'], ['meera', 'Page two must be where the line ends. Look for the oldest thing in the hall.']] }],
      ['see', 'Rashtrapati Bhavan', 'Look at the Buddha in the great hall', { see: 'buddha' }],
      ['ask', '', 'Answer Meera\'s question', { who: 'meera', q: ['"Two tombs share a secret up above." What do Humayun\'s Tomb and the Taj Mahal both have?', 'A dome within a dome', ['A hall of mirrors', 'A stepped well', 'A glass ceiling'], 'Both have a double dome: an inner one you see from the floor, and a taller shell outside.'] }],
      ['meet', 'Rashtrapati Bhavan', 'Take the page to Professor Meera', { who: 'meera', after: [['meera', 'Two pages! And a ticket was folded inside it: Jaipur.'], ['dorje', 'Jaipur? Then I need a twelfth cup of chai.']] }],
    ] },
  { id: 'raj', w: 15, icon: '🪞', title: 'One Flame', place: 'Rajasthan', coins: 80, about: 'A dark hall, one candle, and a race across Rajasthan before the buyer leaves.',
    page: ['The Hall of Mirrors', 'The Sheesh Mahal of Amber Fort is set with thousands of small pieces of mirror in its walls and ceiling. One flame is enough to make it glitter like a sky full of stars.'],
    steps: [
      ['meet', 'Hawa Mahal', 'Meet Professor Meera near the Hawa Mahal', { who: 'meera', after: [['meera', 'Page three is a riddle: "Go down where the water hides, then up where one flame makes a thousand."'], ['meera', 'Water that hides is a step-well. Chand Baori is the place to begin.']] }],
      ['see', 'Chand Baori', 'Look at the steps of Chand Baori', { see: 'steps', after: [['meera', 'About 3,500 steps, in 13 storeys! Hari hid his keys somewhere near the well.']] }],
      ['find', 'Chand Baori', 'Find the old brass keys', { n: 4, what: 'key', after: [['dorje', 'Keys in the bag? Good. Now the flame. That is Amber Fort, up on the hill.']] }],
      ['see', 'Amber Fort', 'Light one candle in the hall of mirrors', { see: 'candle', after: [['meera', 'A sky full of stars! And look, words on the wall, in the light: "Where three peacocks dance."'], ['dorje', 'Bad news. Lobhraj\'s buyer is already at the City Palace in Udaipur. Go, go, go!']] }],
      ['race', 'City Palace Udaipur', 'Reach the City Palace before the buyer leaves', { slack: 45, after: [['dorje', 'You made it! The buyer is still at lunch.']] }],
      ['see', 'City Palace Udaipur', 'Look at the three peacocks', { see: 'pea', after: [['meera', 'Three peacocks of glass, and behind one an empty frame. Somebody was quicker than us.'], ['billu', 'Psst... this page is heavier than it looks. Oh no. You again!']] }],
      ['chase', 'City Palace Udaipur', 'Catch Billu', { who: 'billu', len: 340, after: [['billu', 'Take it, take it! The Seth has not paid me since Diwali anyway.'], ['billu', 'Next he wants something from a cave. "Carved from the top down", he said. What does that even mean?']] }],
      ['ask', '', 'Answer Meera\'s question', { who: 'meera', q: ['A note on the edge of the page: "Why dig so deep?" Why were step-wells like Chand Baori built?', 'To store water through the dry months', ['To hide the royal treasure', 'To keep elephants cool', 'To watch the stars'], 'Step-wells kept water through the dry months, and it is cooler at the bottom.'] }],
      ['meet', 'City Palace Udaipur', 'Take the page to Professor Meera', { who: 'meera', after: [['meera', 'Half the notebook! Did you notice? Billu gave it to you. He did not even try to keep it.']] }],
    ] },
  { id: 'deccan', w: 12, icon: '⛰', title: 'From the Top Down', place: 'Ellora and Aurangabad', coins: 90, about: 'A temple carved downwards out of one rock, and a builder\'s famous father.',
    page: ['Carved From the Top Down', 'The Kailasa Temple, cave 16 at Ellora, was not built up but cut down: a whole temple carved downwards out of one rock. Ellora\'s 34 caves are Buddhist, Hindu and Jain, side by side.'],
    steps: [
      ['meet', 'Ellora Caves', 'Meet Dorje near the Ellora Caves', { who: 'dorje', after: [['dorje', 'Page four is here somewhere. Thirty-four caves! I counted the steps and then I stopped.'], ['meera', 'Hari\'s hint: "A roof of wood that is all stone." That is the carpenter\'s cave.']] }],
      ['see', 'Ellora Caves', 'Look at the stone ribs of the roof', { see: 'ribs', after: [['meera', 'Ribs like old wooden halls, cut from the rock. Next he wrote: "Now greet the mountain\'s owner."'], ['meera', 'Kailasa is Shiva\'s mountain. Go into the Kailasa Temple and take darshan.']] }],
      ['do', 'Kailasa Temple', 'Take darshan in the Kailasa Temple', { see: 'darshan', after: [['meera', 'Now see it as its carvers first did: from above.']] }],
      ['air', 'Kailasa Temple', 'Fly over the Kailasa Temple', { h: 120, after: [['meera', 'They began at the top and cut downwards. One rock, one temple!'], ['dorje', 'Eyes open! Lobhraj\'s taxi is leaving the caves. Stay behind it.']] }],
      ['tail', 'Kailasa Temple', 'Follow Lobhraj\'s taxi without being seen', { veh: 'taxi', len: 420, after: [['dorje', 'It has stopped. He told the driver: "Tomorrow, the Taj." But the Taj is in Agra!'], ['meera', 'Not that one. The Taj of the Deccan: Bibi ka Maqbara.']] }],
      ['see', 'Bibi ka Maqbara', 'Find out who the builder was', { see: 'arch' }],
      ['ask', '', 'Answer Meera\'s question', { who: 'meera', q: ['"The son built this. The father built ..." What did Ata-ullah\'s father design?', 'The Taj Mahal', ['The Qutub Minar', 'The Hawa Mahal', 'The Charminar'], 'Ata-ullah was the son of Ustad Ahmad Lahauri, the chief architect of the Taj Mahal.'] }],
      ['find', 'Bibi ka Maqbara', 'Find the torn scraps in the garden', { n: 5, what: 'scrap', after: [['meera', 'That is all of page four. Bring it to me, I am just outside.']] }],
      ['meet', 'Bibi ka Maqbara', 'Take the page to Professor Meera', { who: 'meera', after: [['meera', 'Four! Only two left, and one of them is on an island.']] }],
    ] },
  { id: 'mumbai', w: 17, icon: '⛴', title: 'The Island in the Harbour', place: 'Mumbai', coins: 100, about: 'Beat Lobhraj to Elephanta, and stop his man at the Gateway of India.',
    page: ['Three Faces', 'In the rock-cut caves of Elephanta, an island about 10 km out in Mumbai harbour, is Sadashiva: Shiva with three faces, about 6 m tall, carved out of the back wall.'],
    steps: [
      ['meet', 'Gateway of India', 'Meet Professor Meera near the Gateway of India', { who: 'meera', after: [['meera', 'Lobhraj\'s boat left for Elephanta a minute ago. A boat is slow. A wing is not!']] }],
      ['race', 'Elephanta Caves', 'Reach Elephanta before Lobhraj\'s boat', { slack: 40, after: [['meera', 'You are first! Now: "Three faces, one stone."']] }],
      ['see', 'Elephanta Caves', 'Look at the Trimurti', { see: 'tri', after: [['meera', 'Six metres tall! On the back Hari wrote: "And the river in his hair."']] }],
      ['see', 'Elephanta Caves', 'Look at Gangadhara', { see: 'ganga', after: [['meera', 'Shiva brings the Ganga down to earth in his hair. The page was cut up and hidden outside. Quick!']] }],
      ['find', 'Elephanta Caves', 'Find the scraps before Lobhraj does', { n: 5, what: 'scrap', after: [['dorje', 'One corner is missing, and Billu was seen at the Gateway. Come back over the bay.'], ['meera', 'On the way, look at Marine Drive from the air. Hari drew a necklace there.']] }],
      ['air', 'Marine Drive', 'Fly high over Marine Drive', { h: 250, after: [['meera', 'The Queen\'s Necklace! When the lamps are lit, the whole curve shines.']] }],
      ['chase', 'Gateway of India', 'Catch Billu at the Gateway', { who: 'billu', len: 340, after: [['billu', 'I was bringing it to you! I only ran because you ran. It is a habit.'], ['billu', 'The Seth has the last page. He is going to Mysuru, to sell it at the palace.']] }],
      ['ask', '', 'Answer Meera\'s question', { who: 'meera', q: ['The corner says: "... metres, from one rock." How tall is the three-faced Shiva of Elephanta?', 'About 6 metres', ['About 60 metres', 'About 1 metre', 'About 25 metres'], 'It is about 6 m tall, cut from the rock of the back wall.'] }],
      ['meet', 'Gateway of India', 'Take the page to Professor Meera', { who: 'meera', after: [['meera', 'Five of six. Pack your wing. We are going to Mysuru.']] }],
    ] },
  { id: 'mysuru', w: 55, icon: '👑', title: 'The Last Page', place: 'Mysuru', coins: 150, about: 'Face Seth Lobhraj at the palace, and decide what happens to Billu.',
    page: ['The Peacock Ceiling', 'The Kalyana Mantapa, the marriage hall of Mysuru Palace, is roofed with stained glass in a peacock pattern. Its iron frame was made in Glasgow. The Dasara procession sets out from this palace.'],
    steps: [
      ['meet', 'Mysuru Palace', 'Meet Dorje near Mysuru Palace', { who: 'dorje', after: [['dorje', 'Lobhraj is inside, with the last page and a very big suitcase.'], ['dorje', 'He meets his buyer "under the peacocks". Find the place, quietly.']] }],
      ['see', 'Mysuru Palace', 'Look at the peacock glass ceiling', { see: 'glass', after: [['meera', 'Peacocks in coloured glass. They met right here! What was he looking at?']] }],
      ['see', 'Mysuru Palace', 'Look at the paintings of the procession', { see: 'paint', after: [['billu', 'Psst! It is me, Billu. The Seth\'s auto is waiting outside. I never said anything.']] }],
      ['tail', 'Mysuru Palace', 'Follow Lobhraj\'s auto without being seen', { veh: 'auto', len: 420, after: [['dorje', 'To the market! He is tearing up the list of his buyers. Pick up the pieces!']] }],
      ['find', 'Devaraja Market', 'Find the pieces of the list', { n: 5, what: 'piece', after: [['meera', 'Names, dates, prices. That is all the proof we need. Now for the last page!'], ['lobh', 'You! You and that silly parachute! You will never catch Lobhraj!']] }],
      ['race', 'Mysuru Palace', 'Get back to the palace before he escapes', { slack: 45 }],
      ['chase', 'Mysuru Palace', 'Catch Seth Lobhraj', { who: 'lobh', len: 360, after: [['lobh', 'Huff... puff... take the page. Take it! Forty years, and no one ever ran after me.'], ['meera', 'Nobody owns what Hari drew, Sethji. It belongs to everyone.']] }],
      ['choice', '', 'Decide about Billu', { who: 'billu', q: ['Billu stands there with his cap in his hands. "I know every lane in India," he says. "And I am sorry." What will you do?', ['Give him a job: he can find lost things', 'Let the police hear him first']],
        say: [[['billu', 'A job? Me? With a chair? I will find you every lost page in India!'], ['meera', 'A thief who finds things. Hari would have laughed.']], [['billu', 'Fair is fair. I will tell them everything, and the Seth\'s secrets too.'], ['meera', 'He told the truth, all of it. They let him go home by evening.']]] }],
      ['ask', '', 'Answer Meera\'s question', { who: 'meera', q: ['The very last words of the notebook: "Come back for the great procession." Which festival is it?', 'Dasara', ['Holi', 'Onam', 'Baisakhi'], 'The Mysuru Dasara ends with the Jamboo Savari procession from the palace.'] }],
      ['meet', 'Mysuru Palace', 'Give the last page to Professor Meera', { who: 'meera', after: [['meera', 'Six pages. The notebook is whole again, and it goes to a museum, where everyone can read it.'], ['meera', 'On the cover Hari wrote: "For whoever walks this land next." I think that is you.']] }],
    ] },
];
const RZ = { NEAR: 3.4, BOLT: 28, CATCH: 2.6, RUN: 11.4, AUTO: 6.5, CLOSE: 13, FAR: 95, GOT: 3.2, AIR_R: 320, RACE_V: 45, LAND: 60, SHOT: 260, SKY_R: 230, SKY_GOT: 26, WITH: 15, STROLL: 3.2, HARK: 6, HEAR: 125, REC: 4 };   // metres and metres a second
const raaz = { on: false, m: 0, s: 0, miss: 0, phase: 0, t: 0, cool: 0, hint: '', line: null, lineT: 0, q: [], out: [], x: 0, z: 0, h: 0, ph: 0, path: null, d: 0, v: 0, sus: 0, lost: 0, left: 0, items: [], asked: false, why: '', stand: null, give: null, giveT: 0, giveW: -1, ti: 0, tn: 0, ox: 0, oz: 0, near: 0, mem: {} };

function raazBook() { const L = typeof logbook !== 'undefined' && logbook ? logbook : raaz.mem; return L.raaz || (L.raaz = { done: {}, cur: null, pick: -1 }); }
const raazB = i => RAAZ[i].b || 0, raazNo = i => RAAZ.slice(0, i + 1).filter(M => (M.b || 0) === raazB(i)).length;   // its story, and its number there
const raazHave = (L, b) => raazOf(b).map(i => ((L.raaz || {}).done || {})[RAAZ[i].id] || 0).filter(v => v > 0);   // the stars won in a story, from a logbook
const raazOf = b => RAAZ.map((M, i) => i).filter(i => raazB(i) === b);
function raazNext(b) { const B = raazBook(); return RAAZ.findIndex(M => (M.b || 0) === (b || 0) && !B.done[M.id]); }   // the next mission of a story, -1 when all are done
function raazOpen(i) { const n = raazNext(raazB(i)); return n < 0 || i <= n; }
const raazIcon = () => RAAZ_BOOKS[raazB(raaz.m)].icon, raazShort = who => RAAZ_WHO[who][2] || RAAZ_WHO[who][1];
function raazStars(miss) { return miss < 1 ? 3 : miss < 3 ? 2 : 1; }
function raazStepNow() { return raaz.on ? RAAZ[raaz.m].steps[raaz.s] : null; }
function raazPlace(name, w) { return PLACES.find(p => p.name === name && !p.home && worldOf(p.x, p.z) === w); }
function raazSay(lines) { for (const l of lines || []) raaz.q.push(l); if (!raaz.line) raazLineNext(); }
function raazLineNext() {
  const l = raaz.q.shift(); if (!l) { raaz.line = null; raaz.lineT = 0; return; }
  const W = RAAZ_WHO[l[0]]; raaz.line = [W[0] + ' ' + W[1], l[1], 'raaz ' + l[0]]; raaz.lineT = Math.max(3.8, l[1].length * 0.058);
}

// ---- where things stand and how they get about: dry, level, open ground ----
function rzFree(x, z, c) {   // c: clear space round the point, m
  if (waterAt(x, z) || groundSlope(x, z) > 0.5) return false;
  const h = drawnHeight(x, z);
  for (let i = 0; i < 5; i++) {
    const a = x + (i === 1 ? c : i === 2 ? -c : 0), b = z + (i === 3 ? c : i === 4 ? -c : 0), y = i ? drawnHeight(a, b) : h, top = solidAt(a, b, y);
    if (SOL.block >= 0 || top > y + 0.25) return false;
  }
  return true;
}
// nothing thin stands between two points
function rzClear(ax, az, bx, bz, c) {
  const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 1.5); if (n < 2) return true; const ux = (bx - ax) / L * c, uz = (bz - az) / L * c;
  for (let k = 1; k < n; k++) {   // the middle and both shoulders
    const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, y = drawnHeight(x, z); if (waterAt(x, z) || groundSlope(x, z) > 0.5) return false;
    for (let s = -1; s <= 1; s++) if (solidAt(x + uz * s, z - ux * s, y) > y + 0.25 || SOL.block >= 0) return false;
  }
  return true;
}
// the nearest free spot to r metres from (cx, cz) in the direction a; outwards, then round
function rzSpot(cx, cz, r, a, c, max) {
  for (let k = 0; k <= 12; k++) for (let j = 0; j < 24; j++) {
    const R = r + k * 6, b = a + (j & 1 ? 1 : -1) * Math.ceil(j / 2) * Math.PI / 12; if (max && R > max) break;
    const x = cx + Math.sin(b) * R, z = cz + Math.cos(b) * R; if (rzFree(x, z, c || 1.2)) return [x, z];
  }
  return null;
}
// a walkable way from A to B on a 6 m grid (A*), with the corners pulled straight; null if there is none
const RZ_CELL = 6;
const rzRun = G => { let v; while (!(v = G.next()).done); return v.value; };   // a search from start to end in one go
const rzPath = (x0, z0, x1, z1, c, most) => rzRun(rzPathG(x0, z0, x1, z1, c, most));
function* rzPathG(x0, z0, x1, z1, c, most) {   // a little at a time: it pauses every few squares, so no frame waits for it
  const C = RZ_CELL, N = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / C) + 14, free = new Map(), key = (i, j) => (i + 512) * 1024 + j + 512;
  const ok = (i, j) => { const k = key(i, j); let v = free.get(k); if (v === undefined) free.set(k, v = rzFree(x0 + i * C, z0 + j * C, c)); return v; };
  const gi = Math.round((x1 - x0) / C), gj = Math.round((z1 - z0) / C), heap = [], best = new Map(), from = new Map();
  const push = (f, i, j, d) => { let k = heap.length; heap.push([f, i, j, d]); while (k && heap[(k - 1) >> 1][0] > f) { const p = (k - 1) >> 1;[heap[k], heap[p]] = [heap[p], heap[k]]; k = p; } };
  const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let k = 0; for (;;) { let m = 2 * k + 1; if (m >= heap.length) break; if (m + 1 < heap.length && heap[m + 1][0] < heap[m][0]) m++; if (heap[m][0] >= heap[k][0]) break;[heap[k], heap[m]] = [heap[m], heap[k]]; k = m; } } return top; };
  if (!ok(gi, gj)) return null;
  push(Math.hypot(gi, gj), 0, 0, 0); best.set(key(0, 0), 0); let seen = 0, found = false;
  while (heap.length && seen++ < (most || 5000)) {
    if (!(seen & 15)) yield; const [, i, j, d] = pop(); if (d > best.get(key(i, j)) + 1e-9) continue;
    if (i === gi && j === gj) { found = true; break; }
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!a && !b) continue; const u = i + a, v = j + b; if (Math.abs(u) > N || Math.abs(v) > N || !ok(u, v)) continue;
      const e = d + Math.hypot(a, b), k = key(u, v); if (e < (best.has(k) ? best.get(k) : 1e9) && rzClear(x0 + i * C, z0 + j * C, x0 + u * C, z0 + v * C, c)) { best.set(k, e); from.set(k, [i, j]); push(e + Math.hypot(u - gi, v - gj), u, v, e); }
    }
  }
  if (!found) return null;
  const P = [[gi, gj]]; while (P[0][0] || P[0][1]) P.unshift(from.get(key(P[0][0], P[0][1])));
  const W = P.map(p => [x0 + p[0] * C, z0 + p[1] * C]), out = [W[0]];
  const clear = (a, b) => rzClear(a[0], a[1], b[0], b[1], c);
  for (let i = 0; i < W.length - 1;) { let j = Math.min(W.length - 1, i + 14); while (j > i + 1 && !clear(W[i], W[j])) j--; out.push(W[j]); i = j; }
  return out;
}
const rzLen = P => P.reduce((s, p, i) => i ? s + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0, 0);
// the way someone takes from (x, z): about len metres, setting off in direction a if it can, else as near to it as there is a way
const rzRoute = (x, z, a, len, c, from) => rzRun(rzRouteG(x, z, a, len, c, from));
function* rzRouteG(x, z, a, len, c, from) {   // from: you, whom the way should not come back past
  let spare = null;
  for (const L of [len, len * 0.75, len * 0.5]) for (let j = 0; j < 16; j++) {
    const b = a + (j & 1 ? 1 : -1) * Math.ceil(j / 2) * Math.PI / 8, e = rzSpot(x + Math.sin(b) * L, z + Math.cos(b) * L, 0, b, c, 30); if (!e) continue;
    const P = yield* rzPathG(x, z, e[0], e[1], c, 3000); if (!P || rzLen(P) > L * 1.5) continue;
    let d = 1e9; if (from) for (let m = 0, q = [0, 0, 0]; m < 120; m += 4) { rzAlong(P, m, q); d = Math.min(d, Math.hypot(q[0] - from.px, q[1] - from.pz)); }
    if (!from || d > 0.75 * Math.hypot(x - from.px, z - from.pz)) return P; spare = spare || P;
  }
  return spare;
}
// the point d metres along a path, and the heading there (into out: x, z, heading)
function rzAlong(P, d, out) {
  for (let i = 1; i < P.length; i++) { const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], L = Math.hypot(dx, dz); if (d <= L || i === P.length - 1) { const f = L ? Math.min(1, d / L) : 0; out[0] = P[i - 1][0] + dx * f; out[1] = P[i - 1][1] + dz * f; out[2] = Math.atan2(dx, dz); return d > L; } d -= L; }
  return true;
}
// where the person, runner, car or scraps of a step are: the same every time, well clear of the door (its E reaches 48 m)
const rzAng = (m, s) => (m * 2.1 + s * 1.3 + 2.6) % (2 * Math.PI);
// the open ground round a place that can be walked to from outside (not shut in behind a garden wall): flooded on a 6 m grid
// from the arrival side out to 130 m. [[x, z], ...], kept for the last place asked for
const rzOpen = { P: null, n: -1, L: [] };
function rzField(P) {
  if (rzOpen.P === P && rzOpen.n === SOL.n) return rzOpen.L;
  const C = RZ_CELL, N = 21, seen = new Uint8Array((2 * N + 1) ** 2), id = (i, j) => (i + N) * (2 * N + 1) + j + N; let best = [];
  for (const a of [4, 2, 6, 0, 3, 5, 1, 7].map(q => q * Math.PI / 4)) {   // the biggest open piece that reaches the rim
    const s = rzSpot(P.x, P.z, 118, a, 1.4, 130); if (!s) continue;
    const i0 = Math.round((s[0] - P.x) / C), j0 = Math.round((s[1] - P.z) / C); if (seen[id(i0, j0)] || !rzFree(P.x + i0 * C, P.z + j0 * C, 1.4)) continue;
    const L = [], Q = [[i0, j0]]; seen[id(i0, j0)] = 1;
    while (Q.length) { const [i, j] = Q.pop(), x = P.x + i * C, z = P.z + j * C; L.push([x, z]); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (u * u + v * v <= N * N && !seen[id(u, v)] && rzFree(P.x + u * C, P.z + v * C, 1.4) && rzClear(x, z, P.x + u * C, P.z + v * C, 1.2)) { seen[id(u, v)] = 1; Q.push([u, v]); } } }
    if (L.length > best.length) best = L;
  }
  rzOpen.P = P; rzOpen.n = SOL.n; return rzOpen.L = best;
}
// the open spot nearest to (x, z), at least lo m from the place, with c metres clear
function rzPick(P, x, z, lo, c, taken) {
  let b = null, bd = 1e18; for (const q of rzField(P)) { const d = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (d < bd && Math.hypot(q[0] - P.x, q[1] - P.z) >= lo && (!c || rzFree(q[0], q[1], c)) && !(taken && taken.some(t => Math.hypot(t.x - q[0], t.z - q[1]) < 10))) { bd = d; b = q; } }
  return b && b.slice();
}
// a mark to land on: a clear circle 18 m round, outside the walls, as near as can be to the side the lift brings you in from
function rzMark(P) {
  const open = (x, z) => { for (const r of [0, 9, 18]) for (let j = 0; j < (r ? 8 : 1); j++) if (!rzFree(x + Math.sin(j * Math.PI / 4) * r, z + Math.cos(j * Math.PI / 4) * r, 1)) return false; return true; };
  for (const far of [150, 190, 230]) for (let j = 0; j < 16; j++) for (let R = far; R < far + 40; R += 10) { const b = Math.PI + (j & 1 ? 1 : -1) * Math.ceil(j / 2) * Math.PI / 12, x = P.x + Math.sin(b) * R, z = P.z + Math.cos(b) * R; if (open(x, z)) return [x, z]; }
  return null;
}
function rzStand(M, si) {
  const S = M.steps[si], P = raazPlace(S[1], M.w), m = RAAZ.indexOf(M), k = S[0]; if (!P) return null;
  if (k === 'lead' && si && M.steps[si - 1][0] === 'meet' && M.steps[si - 1][1] === S[1] && M.steps[si - 1][3].who === S[3].who) return rzStand(M, si - 1);   // from where you met them
  const a = rzAng(m, si), R = k === 'tail' ? 80 : 64;
  if (k === 'land') { const p = rzMark(P); if (p) return p; }
  return rzPick(P, P.x + Math.sin(a) * R, P.z + Math.cos(a) * R, 54, k === 'tail' ? 2.2 : k === 'land' ? 3 : 0) || [P.x + 70, P.z];
}
// where a hidden sound is: round the far side of the place from where the lift sets you down
function rzHark(M, si) {
  const P = raazPlace(M.steps[si][1], M.w), L = rzPick(P, P.x, P.z, 52) || [P.x, P.z - 52], a = Math.atan2(P.x - L[0], P.z - L[1]) + (RAAZ.indexOf(M) % 3 - 1) * 0.6;
  return rzPick(P, P.x + Math.sin(a) * 95, P.z + Math.cos(a) * 95, 60) || [P.x + 70, P.z];
}
function rzItems(M, si) {
  const S = M.steps[si], P = raazPlace(S[1], M.w), n = S[3].n, a0 = rzAng(RAAZ.indexOf(M), si), L = [];
  for (let i = 0; i < n; i++) { const a = a0 + i * 2 * Math.PI / n, R = 60 + (i * 23) % 47, p = rzPick(P, P.x + Math.sin(a) * R, P.z + Math.cos(a) * R, 52, 0, L); if (p) L.push({ x: p[0], z: p[1], got: false }); }
  return L;
}

// letters on the wind: a wide ring in the air round a place, well over its roofs
function rzSky(M, si) {
  const S = M.steps[si], P = raazPlace(S[1], M.w), n = S[3].n, a0 = rzAng(RAAZ.indexOf(M), si), L = [];
  for (let i = 0; i < n; i++) { const a = a0 + i * 2 * Math.PI / n, x = P.x + Math.sin(a) * RZ.SKY_R, z = P.z + Math.cos(a) * RZ.SKY_R, y = Math.max(drawnHeight(x, z), solidAt(x, z, 1e6)); L.push({ x, z, y: y + 80 + (i * 17) % 40, lo: y + 40, got: false }); }
  return L;
}

// ---- starting, stopping, going on ----
function raazBegin(i, r) {   // a mission from the story (or again): true, or why not
  if (!RAAZ[i]) return 'none'; if (!raazOpen(i)) return 'locked';
  const B = raazBook(), C = B.cur && B.cur.id === RAAZ[i].id ? B.cur : null;
  if (typeof storyStop === 'function') storyStop();
  if (typeof khojStop === 'function' && khoj.on) khojStop();
  if (typeof navClear === 'function') navClear();
  Object.assign(raaz, { on: true, m: i, s: C ? Math.min(C.s, RAAZ[i].steps.length - 1) : 0, miss: C ? C.miss || 0 : 0, line: null, lineT: 0, q: [], stand: null, give: null });
  raazSet(); raazSave(); return true;
}
function raazPause() { raaz.on = false; raaz.hint = ''; raaz.line = null; raaz.q = []; raaz.items = []; raaz.path = null; raaz.stand = null; raaz.giveW = -1; if (typeof lrn !== 'undefined' && lrn.q && lrn.q.kind === 'raaz') lrn.q = null; }   // the step you are on is kept
function raazDrop() { raazPause(); raazBook().cur = null; raaz.out.push('raaz:save'); }
function raazSave() { raazBook().cur = { id: RAAZ[raaz.m].id, s: raaz.s, miss: raaz.miss }; raaz.out.push('raaz:save'); }
function raazSet() {   // the step from its beginning (also after a miss)
  const M = RAAZ[raaz.m], S = M.steps[raaz.s], k = S[0];
  Object.assign(raaz, { phase: 0, t: 0, cool: 0, path: null, plan: null, d: 0, sus: 0, lost: 0, left: 0, items: [], asked: false, ph: 0, v: 0, ti: 0, tn: 0, near: 0 });
  if (k === 'hark') { const p = rzHark(M, raaz.s); raaz.x = p[0]; raaz.z = p[1]; }
  if (k === 'meet' || k === 'chase' || k === 'tail' || k === 'land' || k === 'lead') { const p = rzStand(M, raaz.s), P = raazPlace(S[1], M.w); raaz.x = p[0]; raaz.z = p[1]; raaz.h = k === 'meet' || k === 'lead' ? Math.atan2(P.x - p[0], P.z - p[1]) : Math.atan2(p[0] - P.x, p[1] - P.z); }
  if (k === 'find') raaz.items = rzItems(M, raaz.s);
  if (k === 'sky') raaz.items = rzSky(M, raaz.s);
  if (k === 'race') raaz.t = -1;   // the clock starts with the first frame, from where you are
}
function raazMiss(why) { raaz.miss++; raaz.why = why; raaz.cool = 3; raaz.phase = 9; raazSave(); if (typeof sfx === 'function') sfx('bell'); }
function raazDone(g, r) {   // a step is done: what they say, a little reward, the next one
  const M = RAAZ[raaz.m], S = M.steps[raaz.s], O = S[3], k = S[0];
  if (k === 'chase') raaz.stand = { who: O.who, x: raaz.x, z: raaz.z, h: Math.atan2(g.px - raaz.x, g.pz - raaz.z), t: 14 };   // they stop and talk
  if (k === 'meet' || k === 'lead') raaz.stand = { who: O.who, x: raaz.x, z: raaz.z, h: raaz.h, t: 6 * (O.after || []).length + 3, calm: true };   // they stay while they talk
  if (k === 'tail') raaz.stand = { veh: O.veh, x: raaz.x, z: raaz.z, h: raaz.h, t: 12 };
  raazSay(O.after); if (typeof sfx === 'function') sfx('ok');
  if (raaz.s + 1 >= M.steps.length) { raazWin(g, r); return; }
  if (r) { award(r, 150, raazIcon() + ' ' + S[2] + ' ✓'); r.coins += 3; }
  raaz.s++; raazSet(); raazSave(); const X = raazStepNow(), A = raaz.stand;
  if (X[0] === 'lead' && A && A.who === X[3].who) raaz.stand = null;   // the same person, now walking with you
}
function raazWin(g, r) {
  const M = RAAZ[raaz.m], B = raazBook(), n = raazStars(raaz.miss), first = !B.done[M.id], c = first ? M.coins + n * 10 : 15;
  B.done[M.id] = Math.max(B.done[M.id] || 0, n); B.cur = null;
  if (r) { r.coins += c; award(r, first ? 2500 : 500, raazIcon() + ' ' + M.title + ' ' + '★'.repeat(n) + ' · ◉ ' + c); if (typeof EV !== 'undefined') r.ev |= EV.PLACE; if (g && typeof spray === 'function') spray(r, 40, g.px, g.py + 1, g.pz, 6, 5, 1, 0.75, 0.2, 0.4, 0.8); if (typeof flashFx === 'function') flashFx(r, 1, 0.8, 0.35, 0.5); }
  const q = raaz.q, l = raaz.line, t = raaz.lineT, st = raaz.stand; raazPause(); raaz.stand = st; raaz.q = q; raaz.line = l; raaz.lineT = t;   // the last words are still said
  raaz.out.push('raaz:done:' + raaz.m + ':' + n + ':' + c);
}

// ---- where to head now: the blue beam, the marigold trail, the minimap and the compass follow it (hubs.js navTarget) ----
function raazGoal(g) {   // [x, z, what] of this step, or null when there is nowhere to go
  const M = RAAZ[raaz.m], S = M.steps[raaz.s], k = S[0];
  if (k === 'meet' || k === 'chase' || k === 'tail' || k === 'land' || k === 'lead') return [raaz.x, raaz.z];
  if (k === 'find' || k === 'sky') { let b = null, d = 1e18; for (const i of raaz.items) if (!i.got) { const e = (i.x - g.px) ** 2 + (i.z - g.pz) ** 2; if (e < d) { d = e; b = i; } } return b && [b.x, b.z]; }
  if (S[1]) { const P = raazPlace(S[1], M.w); return P && (k !== 'hark' || Math.hypot(P.x - g.px, P.z - g.pz) > RZ.HEAR) ? [P.x, P.z] : null; }   // a sound: only as far as you can hear it, then by ear
  return null;
}
const _rzT = { raaz: true, w: 0, go: [0, 0], name: '' };
function raazTarget() {
  if (!raaz.on || typeof g === 'undefined' || (typeof MD !== 'undefined' && MD.in)) return null;
  const T = raazGoal(g); if (!T) return null;
  _rzT.w = RAAZ[raaz.m].w; _rzT.go[0] = T[0]; _rzT.go[1] = T[1]; _rzT.name = raazStepNow()[2]; return _rzT;
}
// a level floor or ground in reach of a place's door (its E works within 48 m), from the side you arrive on: [x, z, height]
function rzDoor(P) {
  for (let R = 46; R >= 22; R -= 4) for (let j = 0; j < 24; j++) {
    const b = Math.PI + (j & 1 ? 1 : -1) * Math.ceil(j / 2) * Math.PI / 12, x = P.x + Math.sin(b) * R, z = P.z + Math.cos(b) * R, at = (a, c) => Math.max(drawnHeight(a, c), solidAt(a, c, 1e6)), y = at(x, z);
    if (y - drawnHeight(x, z) < 14 && sacredTop(x, z, y) < y - 0.5 && (y > drawnHeight(x, z) + 0.3 || !waterAt(x, z)) && [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].every(d => Math.abs(at(x + d[0], z + d[1]) - y) < 0.6)) return [x, z, y];
  }
  return null;
}
// Dorje's lift: on foot beside where this step happens. Not while something is running. True, or why not
function raazLift(g, r) {
  if (!raaz.on) return 'none'; const M = RAAZ[raaz.m], S = M.steps[raaz.s], k = S[0];
  if (k === 'land' || k === 'lead') raazSet();   // these two start again from their beginning
  if (k === 'race' && raaz.t > 0 || raaz.phase > 0) return 'now';
  const P = raazPlace(S[1], M.w); if (!P) return 'here';
  if (k === 'air' || k === 'sky' || k === 'land') { travelTo(g, r, P.x, P.z - 900); return true; }
  const door = k === 'see' || k === 'do', T = door || k === 'hark' ? [P.x, P.z] : raazGoal(g), p = door && rzDoor(P) || k === 'hark' && rzPick(P, P.x, P.z, 52) || k === 'photo' && rzPick(P, P.x + Math.sin(rzAng(raaz.m, raaz.s)) * 100, P.z + Math.cos(rzAng(raaz.m, raaz.s)) * 100, 80) || rzPick(P, T[0] + (T[0] - P.x) * 0.45, T[1] + (T[1] - P.z) * 0.45, 52) || [T[0], T[1] - 40];
  travelTo(g, r, p[0], p[1]);
  Object.assign(g, { state: 'walking', veh: 0, walkV: 0, walkS: 0, air: 0, jv: 0, roll: 0, pitch: 0, airspeed: 0, boost: 0, dive: 0, vx: 0, vy: 0, vz: 0, heading: Math.atan2(T[0] - p[0], T[1] - p[1]), py: (p[2] || drawnHeight(p[0], p[1])) + 1.2 });
  if (typeof crew !== 'undefined') crew.arrived = true;   // you were driven here: no landing for the crew to come to
  return true;
}

// ---- every frame ----
const _rzP = [0, 0, 0];
function raazStep(g, r, dt) {
  if (raaz.lineT > 0) { raaz.lineT -= dt; if (raaz.lineT <= 0) raazLineNext(); }
  if (raaz.stand && (raaz.stand.t -= dt) <= 0) raaz.stand = null;
  raaz.hint = ''; const inside = typeof MD !== 'undefined' && MD.in, w = worldOf(g.px, g.pz);
  if (!raaz.on) { if (!inside) raazGiver(g, r, dt, w); return; }
  const M = RAAZ[raaz.m], S = M.steps[raaz.s], k = S[0], O = S[3], head = raazIcon() + ' ' + (raaz.s + 1) + '/' + M.steps.length + ' · ';
  if (w !== M.w) { raaz.hint = raazIcon() + ' ' + M.title + ' waits in ' + M.place + ' · phone (I) → Missions to go there'; return; }
  if (raaz.phase === 9) { raaz.cool -= dt; raaz.hint = raazIcon() + ' ' + raaz.why + ' · again in ' + Math.max(1, Math.ceil(raaz.cool)); if (raaz.cool <= 0) raazSet(); return; }
  const T = inside ? null : raazGoal(g), d = T ? Math.hypot(T[0] - g.px, T[1] - g.pz) : 0, far = T ? ' · ' + fmtD(d) : '', foot = g.state === 'walking', air = g.state === 'flying' || g.state === 'vehicle' && g.veh === VEH.HELI || g.state === 'vehicle' && g.veh === VEH.PLANE;
  raaz.hint = head + S[2] + far;
  if (k === 'meet') {
    if (inside) return;
    raaz.h = d < 30 ? Math.atan2(g.px - raaz.x, g.pz - raaz.z) : raaz.h;
    if (d < 60 && !foot) raaz.hint = head + (air ? 'Land near ' : 'Get off (F) near ') + RAAZ_WHO[O.who][1] + far;
    if (d < RZ.NEAR && foot) { raaz.hint = head + RAAZ_WHO[O.who][1] + ' · E to talk'; if (r.interact) { r.interact = false; raazDone(g, r); } }
  } else if (k === 'find') {
    if (inside) return;
    for (const i of raaz.items) if (!i.got && !air && Math.hypot(i.x - g.px, i.z - g.pz) < RZ.GOT && Math.abs(g.py - 1.2 - drawnHeight(i.x, i.z)) < 4) { i.got = true; if (typeof sfx === 'function') sfx('orb'); spray(r, 10, i.x, g.py, i.z, 3, 3, 1, 0.85, 0.3, 0.2, 0.5); }
    const n = raaz.items.filter(i => i.got).length; raaz.hint = head + S[2] + ' (' + n + ' of ' + raaz.items.length + ')' + far + (air && d < 80 ? ' · land to pick it up' : '');
    if (n >= raaz.items.length) raazDone(g, r);
  } else if (k === 'sky') {
    if (inside) return;
    for (const i of raaz.items) if (!i.got) {   // they flutter up or down toward your height as you come, so no climb is needed
      const e = Math.hypot(i.x - g.px, i.z - g.pz); if (air && e < 900) i.y = Math.max(i.lo, Math.min(i.lo + 200, i.y + Math.max(-6, Math.min(6, g.py - i.y)) * dt));
      if (air && e < RZ.SKY_GOT && Math.abs(g.py - i.y) < 24) { i.got = true; if (typeof sfx === 'function') sfx('orb'); spray(r, 14, i.x, i.y, i.z, 6, 5, 1, 0.95, 0.8, 0.3, 0.8); }
    }
    const n = raaz.items.filter(i => i.got).length, N = raazGoal(g), up = N && raaz.items.find(i => i.x === N[0] && i.z === N[1]).y - g.py;
    raaz.hint = head + S[2] + ' (' + n + ' of ' + raaz.items.length + ')' + far + (!air ? ' · L to fly' : Math.abs(up || 0) > 20 ? up > 0 ? ' · higher' : ' · lower' : '');
    if (n >= raaz.items.length) raazDone(g, r);
  } else if (k === 'land') {
    const up = g.py - drawnHeight(g.px, g.pz); if (inside) return; raaz.hint = head + S[2] + far;
    if (raaz.phase === 0) { if (g.state !== 'flying') raaz.hint += ' · L to fly'; else if (up > 50) raaz.phase = 1; }
    else if (g.state === 'flying') raaz.hint = head + S[2] + far + (d < 1200 ? ' · height ' + Math.max(0, Math.round(up)) + ' m' : '');
    else if (foot) { if (d <= RZ.LAND) raazDone(g, r); else if (d < 700) raazMiss('You landed ' + Math.round(d) + ' m from the mark'); else raaz.phase = 0; }
    else if (g.state === 'vehicle') raaz.phase = 0;   // (just touched down: wait until you stand)
  } else if (k === 'photo') {
    if (inside) return; const R = O.d || RZ.SHOT;
    raaz.hint = head + S[2] + far + (d > R ? ' · go closer' : rzFacing(g, T) ? ' · press P' : ' · turn to face it');
  } else if (k === 'lead') raazLead(g, r, dt, d, foot, air, head, S, inside);
  else if (k === 'air') {
    const up = g.py - drawnHeight(g.px, g.pz); if (inside) return;
    raaz.hint = head + S[2] + far + (d < 1500 ? ' · height ' + Math.max(0, Math.round(up)) + ' of ' + O.h + ' m' : '');
    if (!air) raaz.hint += ' · L to fly'; else if (d < RZ.AIR_R && up >= O.h) raazDone(g, r);
  } else if (k === 'race') {
    if (raaz.t < 0) { const P = raazGoal(g); raaz.left = Math.ceil(Math.max(0, Math.hypot(P[0] - g.px, P[1] - g.pz) - 60) / RZ.RACE_V + O.slack * (1 + 0.25 * Math.min(4, raaz.miss))); raaz.t = 0.001; }
    raaz.t += dt; const L = Math.max(0, raaz.left - raaz.t); raaz.hint = head + S[2] + far + ' · ⏱ ' + Math.floor(L / 60) + ':' + String(Math.floor(L % 60)).padStart(2, '0') + (foot && !inside ? ' · L to fly' : '');
    if (d < 75 && !inside) raazDone(g, r); else if (L <= 0) raazMiss('Too late');
  } else if (k === 'chase') raazChase(g, r, dt, d, foot, air, head, S, inside);
  else if (k === 'tail') raazTail(g, r, dt, d, air, head, S, inside);
  else if (k === 'hark') raazHark(g, r, dt, foot, air, head, S, inside, far);
  else if (k === 'tune') { if (foot && !inside) raazCome(g, O.who); raazTune(dt, head, S); }
  else if (k === 'ask' || k === 'choice') {
    if (k === 'choice' && foot && !inside) raazCome(g, O.who);
    if (raaz.q.length || raaz.lineT > 1) return;   // let them finish talking
    if (!(lrn.q && lrn.q.kind === 'raaz') && !lrn.res && !lrn.q) lrnAsk(raazQuestion(raaz.m, raaz.s));
  } else if (inside && MD.P && MD.P.name !== S[1]) raaz.hint = head + S[2] + ' · ' + S[1];
  else if (d < 45 && !inside) raaz.hint = head + S[2] + ' · E to go inside';
  else if (!inside) raaz.hint = head + S[2] + ' · ' + S[1] + far;
}
const rzFacing = (g, T) => { const a = Math.atan2(T[0] - g.px, T[1] - g.pz) - g.heading; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.75; };
// P was pressed (bharat.js): the picture a mission asks for, taken from near enough and facing it
function raazPhoto(g, r) {
  const S = raazStepNow(); if (!S || S[0] !== 'photo' || worldOf(g.px, g.pz) !== RAAZ[raaz.m].w || typeof MD !== 'undefined' && MD.in) return false;
  const T = raazGoal(g); if (!T || Math.hypot(T[0] - g.px, T[1] - g.pz) > (S[3].d || RZ.SHOT) || !rzFacing(g, T)) return false;
  raazDone(g, r); return true;
}
// a walk together: they go while you are beside them, wait when you are not, and tell you things on the way. It cannot fail
function raazLead(g, r, dt, d, foot, air, head, S, inside) {
  const O = S[3], N = raazShort(O.who); if (inside) return;
  if (raaz.phase === 0) {
    raaz.h = d < 30 ? Math.atan2(g.px - raaz.x, g.pz - raaz.z) : raaz.h; raazPlan(g, d, 8, 1.0);
    if (d < 60 && !foot) raaz.hint = head + (air ? 'Land near ' : 'Get off (F) near ') + N + ' · ' + fmtD(d);
    if (d < 8 && foot) { if (raaz.path.length < 2) { for (const l of O.talk || []) raazSay([l]); raazDone(g, r); return; } raaz.phase = 1; raaz.d = 0; raaz.left = rzLen(raaz.path); }
    return;
  }
  const go = foot && d < RZ.WITH; raaz.v += ((go ? RZ.STROLL : 0) - raaz.v) * Math.min(1, dt * 4); raaz.d += raaz.v * dt; raaz.ph += raaz.v * dt * 2.4;
  const end = rzAlong(raaz.path, raaz.d, _rzP); raaz.x = _rzP[0]; raaz.z = _rzP[1];
  const want = go ? _rzP[2] : Math.atan2(g.px - raaz.x, g.pz - raaz.z); raaz.h += Math.atan2(Math.sin(want - raaz.h), Math.cos(want - raaz.h)) * Math.min(1, dt * 5);
  const n = (O.talk || []).length, at = raaz.d / raaz.left; if (raaz.ti < n && at >= raaz.ti / n && !raaz.line) raazSay([O.talk[raaz.ti++]]);
  raaz.hint = head + (go ? '🚶 Walk with ' + N + ' · ' + Math.round(Math.min(1, at) * 100) + '%' : N + ' is waiting for you · ' + fmtD(d));
  if (end && raaz.ti >= n && !raaz.line) raazDone(g, r);
}
// the way out is looked for while you come closer, a few milliseconds a frame; ready (or finished in one go) when it is needed
function raazPlan(g, d, at, c) {
  const now = d < at, t = typeof performance !== 'undefined' ? performance.now() : 0; if (d > at + 110 || raaz.path) return now;
  if (!raaz.plan) raaz.plan = rzRouteG(raaz.x, raaz.z, Math.atan2(raaz.x - g.px, raaz.z - g.pz), raazStepNow()[3].len, c, { px: g.px, pz: g.pz });
  do { const v = raaz.plan.next(); if (v.done) { raaz.path = v.value || []; raaz.plan = null; break; } } while (now || performance.now() - t < 4);
  return now;
}
// the runner: waits with the page, bolts when you come close, tires, and gives up when you are on top of him
function raazChase(g, r, dt, d, foot, air, head, S, inside) {
  const O = S[3], N = raazShort(O.who);
  if (raaz.phase === 0) {
    if (inside) return;
    raazPlan(g, d, RZ.BOLT, 1.0);
    if (d < RZ.BOLT + 30 && air) { raaz.hint = head + 'Land first: you catch ' + N + ' on the ground · ' + fmtD(d); return; }
    if (d < RZ.BOLT && Math.abs(g.py - drawnHeight(raaz.x, raaz.z)) < 25) {
      if (raaz.path.length < 2) { raazDone(g, r); return; }   // nowhere to run
      raaz.phase = 1; raaz.t = 0; raaz.d = 0; if (typeof sfx === 'function') sfx('gate');
    }
    return;
  }
  raaz.t += dt; const tired = 1 - 0.2 * Math.min(1, Math.max(0, raaz.t - 14) / 10), ease = Math.max(0.7, 1 - 0.07 * raaz.miss);   // easier each time you miss
  raaz.v += (RZ.RUN * tired * ease - raaz.v) * Math.min(1, dt * 4); raaz.d += raaz.v * dt; raaz.ph += raaz.v * dt * 2.1;
  const end = rzAlong(raaz.path, raaz.d, _rzP); raaz.x = _rzP[0]; raaz.z = _rzP[1]; raaz.h += Math.atan2(Math.sin(_rzP[2] - raaz.h), Math.cos(_rzP[2] - raaz.h)) * Math.min(1, dt * 9);
  const e = Math.hypot(raaz.x - g.px, raaz.z - g.pz); raaz.hint = head + '🏃 Catch ' + N + '! ' + (typeof document !== 'undefined' && document.body && document.body.classList.contains('tphone') ? 'Push the stick all the way' : 'Hold Shift to run') + ' · ' + fmtD(e);
  if (!inside && e < RZ.CATCH && !air && Math.abs(g.py - 1.2 - drawnHeight(raaz.x, raaz.z)) < 4) { raazDone(g, r); return; }
  if (end || e > 110 || inside) raazMiss(N[0].toUpperCase() + N.slice(1) + ' got away');
}
// the follow: not too close (they notice), not too far (you lose them), until they stop
function raazTail(g, r, dt, d, air, head, S, inside) {
  const O = S[3], V = O.veh === 'taxi' ? 'taxi' : 'auto';
  if (raaz.phase === 0) {
    if (inside) return;
    raazPlan(g, d, 42, 2.0);
    if (d < 70 && air) { raaz.hint = head + 'Land first, then follow on foot or on a bike · ' + fmtD(d); return; }
    if (d < 42) { if (raaz.path.length < 2) { raazDone(g, r); return; } raaz.phase = 1; raaz.t = 0; raaz.left = rzLen(raaz.path); if (typeof sfx === 'function') sfx('horn'); }
    return;
  }
  raaz.t += dt; raaz.v += (RZ.AUTO * (1 + 0.25 * Math.sin(raaz.t * 0.35)) - raaz.v) * Math.min(1, dt); raaz.d += raaz.v * dt;
  const end = rzAlong(raaz.path, raaz.d, _rzP); raaz.x = _rzP[0]; raaz.z = _rzP[1]; raaz.h += Math.atan2(Math.sin(_rzP[2] - raaz.h), Math.cos(_rzP[2] - raaz.h)) * Math.min(1, dt * 4);
  const e = Math.hypot(raaz.x - g.px, raaz.z - g.pz);
  raaz.sus = Math.max(0, Math.min(1, raaz.sus + dt * (e < RZ.CLOSE && raaz.t > 3 ? 0.4 : -0.25))); raaz.lost = e > RZ.FAR || inside ? raaz.lost + dt : 0;
  const pct = Math.round(Math.min(1, raaz.d / raaz.left) * 100);
  raaz.hint = head + (e < RZ.CLOSE ? '👀 Too close! Drop back' : raaz.lost > 0 ? '❗ Losing the ' + V + '! Catch up' : '🛺 Follow the ' + V + ', not too close') + ' · ' + fmtD(e) + ' · ' + pct + '%';
  if (raaz.sus >= 1) raazMiss('The driver saw you'); else if (raaz.lost > 5) raazMiss('You lost the ' + V); else if (end) raazDone(g, r);
}
// a sound to find by ear: it comes faster and louder the nearer you are (the dots show it too, for a game played with the sound off).
// Beside it, stand still until it is on the tape
function raazHark(g, r, dt, foot, air, head, S, inside, far) {
  const O = S[3], e = Math.hypot(raaz.x - g.px, raaz.z - g.pz), v = dt > 0 ? Math.hypot(g.px - raaz.ox, g.pz - raaz.oz) / dt : 0, was = raaz.near; raaz.ox = g.px; raaz.oz = g.pz; raaz.near = e;
  if (inside) return;
  if (far) { raaz.hint = head + S[2] + far + (air ? ' · land there and listen' : ''); return; }
  if (!foot) { raaz.hint = head + (air ? 'Land to listen' : 'Get off (F) to listen'); return; }
  const L = Math.max(0, Math.min(1, 1 - (e - RZ.HARK) / 150)), n = Math.round(1 + L * 5), rec = O.rec || RZ.REC;
  raaz.cool -= dt; if (raaz.cool <= 0) { raaz.cool = 0.75 + (1 - L) * 1.6; if (typeof sfx === 'function') sfx('hark', L, O.snd); }
  if (was > 0 && dt > 0) raaz.v += (Math.max(-8, Math.min(8, (was - e) / dt)) - raaz.v) * Math.min(1, dt * 3);   // are you coming closer?
  if (e < RZ.HARK) {
    if (v < 0.5) { raaz.t += dt; raaz.hint = head + '🔴 Recording, keep still · ' + Math.min(100, Math.round(raaz.t / rec * 100)) + '%'; if (raaz.t >= rec) raazDone(g, r); }
    else { raaz.t = Math.max(0, raaz.t - dt * 2); raaz.hint = head + '🎙 Right here! Stand still to record it'; }
    return;
  }
  raaz.t = 0; raaz.hint = head + S[2] + ' · 👂 ' + '●'.repeat(n) + '○'.repeat(6 - n) + (raaz.v > 0.5 ? ' louder' : raaz.v < -0.5 ? ' fainter' : '');
}
function raazCome(g, who) {   // they come and stand by you
  const A = raaz.stand; if (A && A.who === who) { A.t = Math.max(A.t, 2); return; }
  const p = rzSpot(g.px, g.pz, 3.2, g.heading, 0.6, 12); if (p) raaz.stand = { who, x: p[0], z: p[1], h: 0, t: 20, calm: true };
}
// a tune to play back: it is played (and written on the hint line), then the panel asks for it, one note at a time. A wrong note: that round again
function raazTune(dt, head, S) {
  const O = S[3], N = O.notes[raaz.ti];
  if (raaz.q.length || raaz.lineT > 1 || lrn.res || lrn.q && lrn.q.kind !== 'raaz') return;   // let them finish talking
  if (raaz.phase === 1) { if (!lrn.q) lrnAsk(raazQuestion(raaz.m, raaz.s)); raaz.hint = head + 'Your turn: round ' + (raaz.ti + 1) + ' of ' + O.notes.length; return; }
  raaz.t += dt; while (raaz.tn < N.length && raaz.t >= 1 + raaz.tn * RZ_BEAT) { if (typeof sfx === 'function') sfx('tune', O.deg[N[raaz.tn]], O.hit); raaz.tn++; }
  raaz.hint = head + '👂 ' + (raaz.lost ? 'Once more, listen' : 'Listen') + ' (round ' + (raaz.ti + 1) + ' of ' + O.notes.length + ') ' + N.slice(0, raaz.tn).map(i => O.names[i]).join(' · ');
  if (raaz.t > 1 + N.length * RZ_BEAT + 0.4) { raaz.phase = 1; raaz.d = 0; }
}
const RZ_BEAT = 0.75;
function raazTuneKey(i, ok, g, r) {   // a note was picked on the panel
  const S = raazStepNow(), O = S[3], N = O.notes[raaz.ti], again = lost => Object.assign(raaz, { phase: 0, t: 0, tn: 0, d: 0, lost });
  if (typeof sfx === 'function') sfx(ok ? 'tune' : 'miss', O.deg[i], O.hit);
  if (!ok) { raaz.miss++; raazSave(); again(1); return; }
  if (++raaz.d < N.length) { lrnAsk(raazQuestion(raaz.m, raaz.s)); return; }   // at once, so the panel stays where it is
  if (++raaz.ti >= O.notes.length) raazDone(g, r); else again(0);
}
// the person who gives the next mission waits near its first place
function raazGiver(g, r, dt, w) {
  const busy = typeof xc !== 'undefined' && xc.on || typeof tandem !== 'undefined' && tandem.on || typeof school !== 'undefined' && school.on || typeof hike !== 'undefined' && hike.on || typeof story !== 'undefined' && story.on;
  if (raaz.giveW !== w) { raaz.giveW = w; const j = RAAZ_BOOKS.map((_, b) => raazNext(b)).find(i => i >= 0 && RAAZ[i].w === w); raaz.give = null; if (!raazBook().cur && j !== undefined) { const p = rzStand(RAAZ[j], 0); if (p) raaz.give = { m: j, who: RAAZ[j].steps[0][3].who, x: p[0], z: p[1], h: 0 }; } }
  const G = raaz.give; if (!G || busy) return;
  const d = Math.hypot(G.x - g.px, G.z - g.pz); if (d > 90 || g.state !== 'walking') return;
  G.h = Math.atan2(g.px - G.x, g.pz - G.z); const ic = RAAZ_BOOKS[raazB(G.m)].icon; raaz.hint = ic + ' ' + RAAZ_WHO[G.who][1] + ' is looking for you · ' + fmtD(d);
  if (d < RZ.NEAR) { raaz.hint = ic + ' ' + RAAZ_WHO[G.who][1] + ' has a mission for you · E to talk'; if (r.interact) { r.interact = false; const m = G.m; if (raazBegin(m, r) === true) { raaz.out.push('raaz:start:' + m); raazDone(g, r); } } }
}
// what you did inside a place: 'Taj Mahal', 'cen' (andar.js adSeen) or 'darshan' (mandir.js mdDarshanDone)
function raazEvent(place, what, g, r) {
  const S = raazStepNow(); if (!S || S[0] !== 'see' && S[0] !== 'do' || S[1] !== place || S[3].see !== what) return false;
  raazDone(g, r); return true;
}
// a question or a choice on the panel (learn.js); its answers in an order of its own
function raazQuestion(m, s) {
  const S = RAAZ[m].steps[s], Q = S[3].q, W = RAAZ_WHO[S[3].who];
  if (S[0] === 'tune') { const N = S[3].notes[raaz.ti] || S[3].notes[0], d = Math.min(raaz.d | 0, N.length - 1); return { title: W[0] + ' ' + W[1] + ' · your turn', text: (S[3].hit ? 'Say it back: ' : 'Play it back: ') + (N.slice(0, d).map(i => S[3].names[i]).join(' · ') + ' · ').replace(/^ · /, '') + '?  (' + (d + 1) + ' of ' + N.length + ')', opts: S[3].names.slice(), ans: N[d], kind: 'raaz', book: RAAZ[m].b || 0, choice: true, tune: true, fact: '' }; }
  if (S[0] === 'choice') return { title: W[0] + ' ' + W[1], text: Q[0], opts: Q[1].slice(), ans: -1, kind: 'raaz', book: RAAZ[m].b || 0, choice: true, fact: '' };
  const at = (m * 5 + s * 3 + 1) % 4, opts = Q[2].slice(); opts.splice(at, 0, Q[1]);
  return { title: W[0] + ' ' + W[1] + ' asks', text: Q[0], opts, ans: at, kind: 'raaz', book: RAAZ[m].b || 0, fact: Q[3] };
}
function raazAnswer(i, q, ok, g, r) {   // from lrnPick: a wrong answer is asked again
  const S = raazStepNow(); if (!S) return;
  if (S[0] === 'tune') raazTuneKey(i, ok, g, r);
  else if (S[0] === 'choice') { raazBook()[raazB(raaz.m) ? 'pick' + (raazB(raaz.m) + 1) : 'pick'] = i; raazSay(S[3].say[i]); raazDone(g, r); }
  else if (S[0] === 'ask') { if (ok) raazDone(g, r); else { raaz.miss++; raazSave(); } }
}

// ---- drawing: who you meet, run after or follow, and what you look for ----
// a brass key, or a torn page with Hari's writing on it, turning h round its upright middle; y is its foot
function rzThing(what, x, y, z, h, big) {
  const k = big || 1, c = Math.cos(h), s = Math.sin(h), part = (u, v, w, t, d, col) => mdlDyn('plate', x + u * c * k, y + (v + t) * k, z - u * s * k, h, 0, 0, col, [w * k, t * k / 0.6, d * k]);   // u across, v up, w wide, t tall
  if (what === 'key') { const b = [0.86, 0.6, 0.16]; part(0, 0, 0.07, 0.5, 0.05, b); part(0.1, 0.02, 0.14, 0.07, 0.05, b); part(0.08, 0.15, 0.1, 0.06, 0.05, b); part(-0.11, 0.5, 0.07, 0.24, 0.05, b); part(0.11, 0.5, 0.07, 0.24, 0.05, b); part(0, 0.47, 0.29, 0.07, 0.05, b); part(0, 0.7, 0.29, 0.07, 0.05, b); return; }
  if (what === 'letter') {   // an envelope with its stamp and the address
    part(0, 0.1, 0.66, 0.42, 0.02, [0.93, 0.86, 0.68]); part(0.23, 0.36, 0.12, 0.12, 0.04, [0.8, 0.16, 0.12]); for (let l = 0; l < 3; l++) part(-0.06, 0.18 + l * 0.07, 0.3 - l * 0.04, 0.018, 0.035, [0.2, 0.24, 0.42]); return;
  }
  if (what === 'shell') { const b = [0.98, 0.78, 0.68], e = [0.9, 0.52, 0.44]; part(0, 0, 0.14, 0.08, 0.1, e); for (let l = -2; l <= 2; l++) part(l * 0.08, 0.08, 0.07, 0.36 - Math.abs(l) * 0.07, 0.06 + 0.02 * (l & 1), l & 1 ? e : b); return; }
  part(0, 0.12, 0.5, 0.52, 0.02, [0.95, 0.89, 0.72]); part(-0.1, 0, 0.3, 0.13, 0.02, [0.95, 0.89, 0.72]);   // its lower corner is torn away
  for (let l = 0; l < 4; l++) part(l === 3 ? -0.06 : 0, 0.26 + l * 0.09, l === 3 ? 0.26 : 0.38, 0.018, 0.03, [0.3, 0.2, 0.14]);
}
function writeRaaz(g, k, time) {
  if (typeof MD !== 'undefined' && MD.in) return k;
  const near = (x, z, d) => Math.abs(x - g.px) < d && Math.abs(z - g.pz) < d;
  const man = (who, x, z, h, ph, gait, wave, arms, mark) => {
    if (!near(x, z, 500)) return; const y = drawnHeight(x, z);
    const L = RAAZ_LOOK[who]; if (L.beast) beast(L.beast, x, y, z, h, ph, gait * 0.75, 0, L.c, 1.25, time, tiltAt(x, z, h, 0.4)); else person(L, x, y, z, h, ph, gait, 1, wave, time, arms);
    if (mark) orbAt(k++, x, y + 2.5 + Math.sin(time * 3) * 0.12, z, 0.24, 4, [1, 0.6, 0.1], 1.4);
  };
  const car = (v, x, z, h) => { if (near(x, z, 700)) mdlDyn(v, x, drawnHeight(x, z) + 0.02, z, h, 0, 0, null, 1); };
  if (raaz.stand) { const A = raaz.stand; if (A.who) man(A.who, A.x, A.z, near(A.x, A.z, 30) ? Math.atan2(g.px - A.x, g.pz - A.z) : A.h, 0, 0, 0, A.calm ? [-0.35 + Math.sin(time * 2.2) * 0.25, 0] : [-0.9, -0.9]); else car(A.veh, A.x, A.z, A.h); }
  if (!raaz.on) { const G = raaz.give; if (G && raaz.giveW === worldOf(g.px, g.pz)) { man(G.who, G.x, G.z, G.h, 0, 0, near(G.x, G.z, 25) ? 1 : 0, null, true); if (near(G.x, G.z, 6000) && !near(G.x, G.z, 40)) { const y = terrainHeight(G.x, G.z); putActor(k++, G.x, y, G.z, 4, G.x, y + 120, G.z, 0.9, 1, 0.62, 0.12, 1.2, 0.9, 0); } } return k; }
  if (worldOf(g.px, g.pz) !== RAAZ[raaz.m].w) return k;
  const S = raazStepNow(), O = S[3], run = raaz.phase === 1;
  if (S[0] === 'meet') man(O.who, raaz.x, raaz.z, raaz.h, 0, 0, near(raaz.x, raaz.z, 25) && raaz.line === null ? 1 : 0, null, true);
  else if (S[0] === 'chase') man(O.who, raaz.x, raaz.z, raaz.h, raaz.ph, run ? 1 : 0, 0, null, true);
  else if (S[0] === 'lead') man(O.who, raaz.x, raaz.z, raaz.h, raaz.ph, run ? 0.32 * Math.min(1, raaz.v / 2) : 0, run && raaz.v < 0.4 ? 1 : 0, null, true);
  else if (S[0] === 'land') {   // a ring of orange and white flags on the grass, larger from far off, and a tall light over it
    const y = drawnHeight(raaz.x, raaz.z), d = Math.hypot(raaz.x - g.px, raaz.z - g.pz), q = Math.max(1, Math.min(6, d / 40));
    if (d < 1600) for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, x = raaz.x + Math.sin(a) * 15, z = raaz.z + Math.cos(a) * 15, v = drawnHeight(x, z), h = a + Math.sin(time * 2 + i) * 0.25, c = i & 1 ? [0.97, 0.95, 0.9] : [1, 0.42, 0.05];
      mdlDyn('plate', x, v + 1.4 * q, z, h, 0, 0, [0.35, 0.3, 0.26], [0.1 * q, 2.8 * q / 0.6, 0.1 * q]); mdlDyn('plate', x + Math.cos(h) * 0.75 * q, v + 2.3 * q, z - Math.sin(h) * 0.75 * q, h, 0, 0, c, [1.4 * q, 1.0 * q / 0.6, 0.06 * q]);
    }
    if (d > 40) putActor(k++, raaz.x, y, raaz.z, 4, raaz.x, y + 160, raaz.z, 1.2, 1, 0.55, 0.12, 1.3, 1, 0);
  } else if (S[0] === 'sky') { for (const i of raaz.items) { const d = Math.hypot(i.x - g.px, i.z - g.pz); if (i.got || d > 2500) continue;   // great letters on the wind, their face to you, with a light through each
    const y = i.y + Math.sin(time * 1.3 + i.x) * 1.5, q = Math.max(16, Math.min(60, d / 7)), h = Math.atan2(g.px - i.x, g.pz - i.z) + Math.sin(time * 1.1 + i.z) * 0.4;
    rzThing('letter', i.x, y - 0.31 * q, i.z, h, q); mdlDyn('plate', i.x - Math.sin(h) * 0.03 * q, y, i.z - Math.cos(h) * 0.03 * q, h, 0, 0, [1, 0.36, 0.06], [0.8 * q, 0.56 * q / 0.6, 0.02 * q]); putActor(k++, i.x, y - 45, i.z, 4, i.x, y + 45, i.z, 1.1, 1, 0.5, 0.08, 1.4, 1, 0);
  } }
  else if (S[0] === 'hark') { const d = Math.hypot(raaz.x - g.px, raaz.z - g.pz); if (d < 14) {   // quite near, you see it too: rings of light going out
    const y = drawnHeight(raaz.x, raaz.z); for (let q = 0; q < 3; q++) { const f = (time * 0.6 + q / 3) % 1, R = 0.4 + f * 3; for (let i = 0; i < 28; i++) { const a = i * Math.PI / 14; sprite(k++, raaz.x + Math.sin(a) * R, y + 0.35, raaz.z + Math.cos(a) * R, 0.035, 1, raaz.t > 0 ? 0.3 : 0.8, 0.25, 0.9 * (1 - f)); } }
  } }
  else if (S[0] === 'tail') { car(O.veh, raaz.x, raaz.z, raaz.h); if (near(raaz.x, raaz.z, 500)) orbAt(k++, raaz.x, drawnHeight(raaz.x, raaz.z) + 3 + Math.sin(time * 3) * 0.12, raaz.z, 0.28, 4, [1, 0.6, 0.1], 1.4); }
  else if (S[0] === 'find') for (const i of raaz.items) if (!i.got && near(i.x, i.z, 600)) {
    const y = drawnHeight(i.x, i.z); rzThing(O.what, i.x, y + 1.0 + Math.sin(time * 2 + i.x) * 0.08, i.z, time * 1.4 + i.x);
    if (!near(i.x, i.z, 22)) putActor(k++, i.x, y, i.z, 4, i.x, y + 26, i.z, 0.35, 1, 0.8, 0.3, 1.1, 0.8, 0); else sprite(k++, i.x, y + 1.75, i.z, 0.12, 1, 0.85, 0.4, 0.8);
  }
  return k;
}
