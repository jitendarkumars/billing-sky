// ---- utsav2: festivals of more faiths, each at its own holy place: two Eid-and-Urs days at a mosque and a dargah, Christmas and
// Easter at two churches, Mahavir's birthday at a Jain temple, Losar at a monastery, Vaisakhi at a gurdwara and Naw-Ruz at the
// Baha'i house of worship. The same steps as utsav.js. Customs are kept as each faith keeps them: visitors stand quietly behind
// the rows at prayer, nobody bows to a grave, hands are opened in dua, no picture stands where a faith uses none, and the cold
// courtyard of Tawang keeps your shoes on until the shrine.
// Checked against: incredibleindia.gov.in, Deccan Herald and Wikipedia (Eid, zakat al-fitr), newsonair.gov.in, Khaleej Times and
// Lokmat Times (the Urs), newsonair.gov.in and Outlook Traveller (Christmas in Goa), Wikipedia and the National Shrine (the paschal
// candle), Wikipedia and Free Press Journal (Mahavir Janma Kalyanak), Smithsonian Folkways, Sahapedia and Arunachal Times (Losar, Aji
// Lhamu), Singapore's National Library (the Nishan Sahib), barusahib.org (shoe seva), Wikipedia (Naw-Ruz). DOM-free ----
PS.dua = [[0, 'rest'], [0.8, 'cup'], [4.8, 'cup'], [5.6, 'rest']];   // open hands
PS.quiet = [[0, 'rest'], [99, 'rest']];

// more than in utsav.js: plus (not one of the first twelve), faith, quiet (no drums), veil (women's heads are covered), scarf (yours is),
// every (the same day each year), face (which way the way should run), who (how people dress), draw (the scene)
const UTS2 = {
  idfitr: { icon: '🌙', name: 'Eid ul-Fitr', at: 'Jama Masjid', faith: 'Muslim', plus: 1, quiet: 1, veil: 1, verb: 'join Eid', when: 'the new moon after Ramadan (about eleven days earlier each year)', hour: 9, scene: 'eid', face: -Math.PI / 2, len: 44, half: 5, why: 'A month of fasting is over. People pray together, remember those who have less, and share sweet food.',
    steps: [['give', '🌾', 'Give food to families before the prayer', 'This gift is called zakat al-fitr. It comes before the prayer, so that everyone can celebrate today.', { n: 4, item: 'sack', do: 'give the food' }],
      ['bow', '🤫', 'Stand quietly behind the rows while people pray', 'Everyone stands shoulder to shoulder, rich and poor alike. Visitors wait at the back and never walk in front of someone praying.', { pose: 'quiet', secs: 9, gap: 15, do: 'stand quietly' }],
      ['give', '🤗', 'Greet people and share the sweets', 'You say "Eid Mubarak", a blessed Eid, and embrace. Old quarrels are meant to end today.', { n: 5, item: 'greet', do: 'say Eid Mubarak' }]],
    fact: 'Shah Jahan built the Jama Masjid in the 17th century. At Eid people gather in its courtyard from about half past six in the morning.' },
  urs: { icon: '🌹', name: 'Urs of Khwaja Garib Nawaz', at: 'Ajmer Sharif Dargah', faith: 'Muslim', plus: 1, veil: 1, scarf: 1, verb: 'join the Urs', when: 'the first six days of Rajab, by the moon', day: { 2026: ['12-11', '12-16'] }, hour: 17, scene: 'chadar', len: 50, half: 4, why: 'People of every faith come to Ajmer to remember Khwaja Moinuddin Chishti, who fed the poor and turned nobody away.',
    steps: [['walk', '🌹', 'Walk with the chadar and the roses', 'A chadar is a cloth of respect. Many hands hold it, so it belongs to everyone who carries it.', {}],
      ['give', '🍚', 'Share the sweet rice from the great pot', 'It is cooked without meat, so that people of every faith can eat together.', { n: 5, item: 'bowl', do: 'share the rice' }],
      ['bow', '🤲', 'Open your hands and ask for peace', 'This is dua, a quiet prayer in your own words. Heads are covered here out of respect.', { pose: 'dua', do: 'open your hands' }]],
    fact: 'Two great cooking pots stand by the Buland Darwaza, gifts of the emperors Akbar and Jahangir. The larger one can cook more than 4,000 kg. The Urs opens with a flag raised by a family from Bhilwara.' },
  natal: { icon: '🌟', name: 'Christmas Eve', at: 'Basilica of Bom Jesus', faith: 'Christian', plus: 1, quiet: 1, shod: 1, verb: 'join Christmas Eve', when: '24 and 25 December', every: ['12-24', '12-25'], hour: 22.6, scene: 'crib', len: 40, half: 4.5, why: 'Christians remember the night Jesus was born, in a stable because there was no room anywhere else.',
    steps: [['give', '🌟', 'Light the star lanterns', 'Goans hang big paper stars outside their homes, like the star that led people to the child.', { n: 6, item: 'star', do: 'light the star' }],
      ['beat', '🎶', 'Sing carols with the choir', 'In the days before Christmas, groups go from house to house and sing for their neighbours.', { n: 8, say: 'Sing' }],
      ['bow', '🕯', 'Stand quietly at the crib at midnight', 'The Midnight Mass is called Missa de Galo. The crib shows that he came to ordinary people first: shepherds and animals.', { pose: 'join', secs: 6, do: 'stand quietly', midnight: 1 }]],
    fact: 'Villages across Goa build their own cribs and hold contests for the best handmade star. The Christmas sweets are called kuswar, and bebinca, a cake of many layers, is one of them.' },
  easter: { icon: '🕯', name: 'Easter Vigil', at: 'San Thome Basilica', faith: 'Christian', plus: 1, quiet: 1, shod: 1, verb: 'join the Easter Vigil', when: 'the night before Easter Sunday (March or April)', day: { 2027: ['03-27', '03-28'] }, hour: 20.5, scene: 'paschal', len: 46, half: 4, why: 'Christians believe Jesus rose from the dead. On this night one flame is carried through the dark, and then everyone shares it.',
    steps: [['walk', '🕯', 'Walk behind the one lit candle', 'This is the paschal candle. All the other lights are out, so that one small flame can be seen by everybody.', {}],
      ['give', '🔥', 'Pass the flame from candle to candle', 'Each person lights the next one. Shared light does not get smaller.', { n: 7, item: 'candle', do: 'pass the flame' }],
      ['bow', '🙏', 'Stand in prayer before the cross', 'The cross stands empty at Easter: for Christians it is a sign of hope.', { pose: 'join', secs: 6, do: 'stand in prayer' }]],
    fact: 'San Thome is named after Saint Thomas, one of the twelve apostles. Tradition says he came to India and was buried here.' },
  mahavir: { icon: '🕊', name: 'Mahavir Janma Kalyanak', at: 'Ranakpur Jain Temple', faith: 'Jain', plus: 1, verb: 'join Mahavir\'s birthday', when: 'the thirteenth bright day of Chaitra (March–April)', day: { 2027: ['04-19', '04-19'] }, hour: 9, scene: 'jinrath', len: 54, half: 4.5, why: 'Jains remember the birth of Mahavir, the 24th Tirthankara, who taught people to harm no living being.',
    steps: [['walk', '🛕', 'Walk with the chariot and the hymns', 'The image goes out to the whole town. The hymns sung on the way are called stavans.', {}],
      ['give', '🍲', 'Give meals to people who need them', 'Giving is the heart of this day. Jain food is made without harming animals.', { n: 5, item: 'bowl', do: 'give a meal' }],
      ['bow', '🙏', 'Bow and wish every living being well', 'The teaching is ahimsa: no harm in what you do, what you say or what you think.', { pose: 'hands', do: 'fold your hands' }]],
    fact: 'He also taught truth and aparigraha, which means not clinging to things. The Ranakpur temple is known for its forest of 1,444 carved marble pillars.' },
  losar: { icon: '🎭', name: 'Losar', at: 'Tawang', faith: 'Buddhist', plus: 1, quiet: 1, shod: 1, verb: 'join Losar', when: 'the Tibetan new year (February–March)', day: { 2027: ['02-07', '02-09'] }, hour: 10.5, scene: 'losar', len: 46, half: 5, why: 'The Monpa people of Tawang welcome the new year with prayers at the monastery, dances and visits to family.',
    steps: [['give', '🎏', 'Tie up new prayer flags', 'The wind horse printed on them carries good wishes to everyone the wind touches.', { n: 5, item: 'flags', do: 'tie the flags' }],
      ['beat', '🎭', 'Keep the beat for the Aji Lhamu dancers', 'Five masked dancers tell an old story. The Monpas dance it at Losar.', { n: 8, say: 'Clap', gap: 12 }],
      ['bow', '🙏', 'Take off your shoes and bow to the Buddha', 'The year starts with a prayer for all beings, not only for yourself.', { pose: 'pranam', do: 'bow', bare: 1 }]],
    fact: 'Losar lasts about fifteen days here and the first three matter most. Families share guthuk, a soup with dumplings.' },
  vaisakhi: { icon: '🪯', name: 'Vaisakhi', at: 'Tarn Taran Sahib', faith: 'Sikh', plus: 1, quiet: 1, veil: 1, scarf: 1, verb: 'join Vaisakhi', when: '13 or 14 April', hour: 8.5, scene: 'nishan', far: 96, len: 44, half: 5, why: 'On Vaisakhi in 1699 Guru Gobind Singh founded the Khalsa, open to people of every caste.',
    steps: [['give', '👞', 'Clean the shoes of the visitors', 'This seva is done at the jora ghar, the shoe room. Caring for a stranger\'s shoes teaches you to be humble.', { n: 5, item: 'jora', do: 'clean the shoes' }],
      ['beat', '🚩', 'Help to raise the new cloth of the Nishan Sahib', 'Once a year the flagpole is washed and dressed in new cloth. The flag tells every traveller: food and shelter are here.', { n: 8, say: 'Pull the cord', gap: 9 }],
      ['bow', '🙏', 'Bow before the Guru Granth Sahib', 'You bow to the Guru\'s word, not to a person or a picture.', { do: 'bow' }]],
    fact: 'The first five Sikhs to join the Khalsa are called the Panj Pyare, the five beloved ones. Vaisakhi is also the harvest festival of Punjab.' },
  nawruz: { icon: '🌼', name: 'Naw-Rúz', at: 'Lotus Temple', faith: 'Baháʼí', plus: 1, quiet: 1, verb: 'join Naw-Rúz', when: 'the spring equinox (about 21 March)', day: { 2027: ['03-21', '03-21'] }, hour: 17, scene: 'lotus9', len: 36, half: 4.5, why: 'It is the Baháʼí new year. It ends a fast of nineteen days and welcomes the spring.',
    steps: [['give', '🌼', 'Welcome the guests with flowers', 'A Baháʼí house of worship is open to everyone, whatever they believe.', { n: 5, item: 'basket', do: 'give flowers' }],
      ['beat', '🎶', 'Sing with the choir', 'People meet on this day for prayer and music.', { n: 8, say: 'Sing' }],
      ['bow', '🤫', 'Sit in silence while prayers are read', 'The readings come from the holy books of many faiths. There is no picture, statue or altar.', { pose: 'sit', secs: 7, do: 'sit in silence' }]],
    fact: 'The Lotus Temple opened in 1986. Baháʼís believe that all religions come from one God and that all people are one family.' },
};
utsAdd(UTS2); Object.assign(UTS_MOVES, { chadar: 1, paschal: 1, jinrath: 1 }); Object.assign(UTS_GAP, { chadar: 4.4, paschal: 3.2, jinrath: 4.6, crib: 4.4, losar: 3.4, nishan: 4, lotus9: 4.6 });
const utsFaith = U => U.faith || (U.tribe ? '' : 'Hindu'), utsWhose = U => U.tribe ? U.tribe + ' people' : utsFaith(U);   // the peoples of utsav3.js go by their own names
const utsFaiths = () => new Set(utsDone().map(k => utsFaith(UTS[k])).filter(Boolean));   // those you have joined a festival of

// ---- how people dress: i is which one ----
{
  const W = [0.96, 0.95, 0.91], any = i => UTS_DRESS[i % 8], lo = i => UTS_DRESS[(i * 3 + 2) % 8], KURTA = [W, [0.75, 0.86, 0.92], W, [0.86, 0.9, 0.78], [0.93, 0.86, 0.74]];
  UTS2.idfitr.who = UTS2.urs.who = i => i % 3 === 1 ? { head: 'headw', skirt: 'skirt', top: any(i), low: lo(i), shawl: any(i + 2) } : { head: 'headcap', cap: i % 4 === 3 ? [0.12, 0.3, 0.2] : W, top: KURTA[i % 5], low: KURTA[i % 5] };
  UTS2.natal.who = UTS2.easter.who = i => i % 2 ? { head: 'headw', skirt: 'skirt', top: i % 4 === 1 ? W : any(i), low: i % 4 === 1 ? lo(i) : any(i) } : { head: 'head', top: [W, [0.3, 0.42, 0.62], [0.82, 0.8, 0.72], [0.5, 0.2, 0.2]][(i >> 1) % 4], low: [0.2, 0.2, 0.24] };
  UTS2.mahavir.who = i => i % 2 ? { head: 'headw', skirt: 'skirt', top: [0.9, 0.5, 0.1], low: i % 4 === 1 ? [0.8, 0.16, 0.14] : [0.92, 0.62, 0.12], shawl: [0.92, 0.55, 0.12] } : { head: 'head', top: W, low: [0.95, 0.93, 0.87], shawl: i % 4 ? null : [0.95, 0.72, 0.15] };
  UTS2.losar.who = i => ({ head: i % 2 ? 'headw' : 'headcap', cap: [0.1, 0.09, 0.09], skirt: 'robe', top: i % 2 ? [0.62, 0.1, 0.16] : [0.38, 0.1, 0.12], low: i % 2 ? [0.55, 0.08, 0.14] : [0.3, 0.09, 0.1], shawl: i % 3 ? null : [0.85, 0.7, 0.3] });
  UTS2.vaisakhi.who = i => i % 3 === 1 ? { head: 'headw', skirt: 'skirt', top: any(i), low: lo(i), shawl: any(i) } : { head: 'heads', cap: [[0.95, 0.6, 0.08], [0.1, 0.22, 0.55], [0.75, 0.1, 0.2]][i % 3], top: W, low: [0.94, 0.93, 0.9] };
  UTS2.nawruz.who = i => i % 2 ? { head: 'headw', skirt: 'skirt', top: any(i), low: lo(i) } : { head: 'head', top: KURTA[i % 5], low: [0.3, 0.32, 0.38] };
}
// does person i in the crowd hold a lit candle?
UTS2.easter.lit = (A, i) => A.step > 1 || A.step === 1 && i % 7 < A.spots.filter(s => s.got).length;
UTS2.natal.lit = (A, i) => A.step > 0 && i % 2 === 0;

// ---- the scenes. C: what writeUtsav passes: A the festival, S the step, X Y Z where the deity (or what is carried) is, H the way's heading,
// rel(a, d) a point a to the right of and d beyond it, and the small drawing helpers ----
UTS2.idfitr.draw = C => {   // rows of people at prayer, all facing the same way; the rows are gone when everyone gets up to greet
  const { A, L, S, H, man, box, U } = C;
  if (A.step === 2) { for (let i = 0; i < 6; i++) { const d = L.len - 3 - i * 5.5, q = (i % 2 ? 1 : -1) * 1.5, p = utsAt(L, d, q); if (Math.hypot(p[0] - C.g.px, p[1] - C.g.pz) < 1.3) continue; const w = [0, 2, 3, 5, 6, 8][i]; man(w, d - 0.21, q, H, 0, [1.45, 1.3], i === 3 ? 0.7 : 1, U.who(w)); man(w + 3, d + 0.21, q + 0.06, H + Math.PI, 0, [1.3, 1.45], i === 3 ? 0.7 : 1, U.who(w + 3)); } return; }
  const pray = S[0] === 'bow' && A.on, sit = !pray || A.bt > 5;   // they stand in prayer, then sit for the sermon
  for (let r = 0; r < 4; r++) { const d = L.len - 3 - r * 2, m = utsAt(L, d, 0); box(m[0], m[2] + 0.02, m[1], H, 8.6, 0.03, 1.2, r % 2 ? [0.5, 0.1, 0.12] : [0.08, 0.32, 0.2]);
    for (let i = 0; i < 9; i++) { const q = (i - 4) * 0.92, who = r * 9 + i, P = r < 3 ? { head: 'headcap', cap: who % 5 === 2 ? [0.12, 0.3, 0.2] : [0.96, 0.95, 0.91], top: U.who([0, 2, 3, 5, 6][who % 5]).top, low: [0.94, 0.93, 0.89] } : U.who(i * 3 + 1);
      if (sit) { const p = utsAt(L, d, q); utsSit(P, p[0], p[2] + 0.05, p[1], H, r === 3); } else man(who, d, q, H, 0, [0.95, 0.95], 1, P); } }
  { const p = utsAt(L, L.len - 0.6, 0); man(0, L.len - 0.6, 0, pray && !sit ? H : H + Math.PI, 0, pray && !sit ? [0.95, 0.95] : [0.5, 0.5], 1, { head: 'headcap', cap: [0.96, 0.95, 0.91], skirt: 'robe', top: [0.95, 0.94, 0.9], low: [0.95, 0.94, 0.9], shawl: [0.1, 0.34, 0.22] }); void p; }
};
UTS2.urs.draw = C => {   // the great green cloth held up at its edges, roses along it, two baskets of roses in front
  const { A, L, S, X, Y, Z, H, rel, box, man, go, bob } = C, y = Y + 1.0 + bob, K = C.K;
  box(X, y, Z, H, 2.2, 0.035, 4.6, [0.03, 0.4, 0.2]); for (const e of [-1, 1]) { const p = rel(e * 1.02, 0); box(p[0], y + 0.037, p[1], H, 0.14, 0.012, 4.6, UTS_GOLD); const q = rel(0, e * 2.2); box(q[0], y + 0.037, q[1], H, 2.2, 0.012, 0.14, UTS_GOLD); box(q[0], y - 0.24, q[1], H, 2.2, 0.24, 0.03, [0.03, 0.36, 0.18]); box(q[0], y - 0.28, q[1], H, 2.2, 0.06, 0.035, UTS_GOLD); box(p[0] + Math.cos(H) * e * 0.08, y - 0.2, p[1] - Math.sin(H) * e * 0.08, H, 0.03, 0.2, 4.6, [0.03, 0.36, 0.18]); }
  for (const [a, d] of [[0, 0], [-0.5, 1.2], [0.5, 1.2], [-0.5, -1.2], [0.5, -1.2]]) { const p = rel(a, d); box(p[0], y + 0.037, p[1], H + Math.PI / 4, 0.42, 0.012, 0.42, UTS_GOLD); }
  for (const e of [-1, 1]) for (let i = 0; i < 12; i++) { const p = rel(e * 1.12, -2.2 + i * 0.4); orbAt(K.k++, p[0], y - 0.06 - (i % 2) * 0.07, p[1], 0.07, 4, i % 3 ? [0.85, 0.05, 0.16] : [0.98, 0.95, 0.92], 0.4); }
  for (let i = 0; i < 8; i++) man(i % 2 ? i * 3 : i * 3 + (i * 3 % 3 === 1 ? 1 : 0), A.d - 1.95 + (i >> 1) * 1.3, i % 2 ? 1.36 : -1.36, H, go, i % 2 ? [1.0, 0.3] : [0.3, 1.0]);
  const still = S[0] !== 'walk';
  for (const e of [-1, 1]) { const q = still ? e * 2.6 : e * 0.9, d = A.d + (still ? 1.6 : 3.4), p = man(e > 0 ? 3 : 9, d, q, still ? H - e * Math.PI / 2 : H, go, [2.9, 2.9]); putSolid(p[0], p[2] + 1.78, p[1], p[0], p[2] + 1.96, p[1], 0.2, 0.3, 10, 1, 0, 0.62, 0.45, 0.24, 0.1, 0); for (let j = 0; j < 7; j++) orbAt(K.k++, p[0] + Math.sin(j * 1.05) * 0.17 * (j > 0), p[2] + 2.0 + (j ? 0 : 0.06), p[1] + Math.cos(j * 1.05) * 0.17 * (j > 0), 0.1, 4, j % 3 === 2 ? [0.98, 0.94, 0.92] : [0.88, 0.05, 0.17], 0.4); }
  if (A.step > 0) { const p = utsAt(L, L.len * 0.5, L.half + 2.9); if (solidPeak(p[0], p[1]) < p[2] + 0.5) {   // the deg, the great cooking pot, up on its brick stove
    const [x, z, g0] = p, pot = [0.62, 0.42, 0.2]; putSolid(x, g0 - 0.3, z, x, g0 + 0.55, z, 1.25, 1.15, 8, 1, 0, 0.6, 0.28, 0.18, 0.1, 0); putSolid(x, g0 + 0.5, z, x, g0 + 1.35, z, 0.95, 1.35, 3, 1, 0, ...pot, 0.8, 0); putSolid(x, g0 + 1.35, z, x, g0 + 1.75, z, 1.35, 1.08, 4, 1, 0, ...pot, 0.8, 0); putSolid(x, g0 + 1.72, z, x, g0 + 1.8, z, 1.15, 1.15, 10, 1, 0, 0.74, 0.5, 0.24, 0.85, 0); putSolid(x, g0 + 1.79, z, x, g0 + 1.83, z, 0.98, 0.96, 10, 1, 0, 0.98, 0.72, 0.2, 0.1, 0);
  } }
};
UTS2.natal.draw = C => {   // the crib: a stable with a straw roof, the family, a shepherd, a cow and sheep, and the star above
  const { A, X, Y, Z, H, rel, rod, box, time } = C, K = C.K, wood = [0.4, 0.26, 0.14], straw = [0.82, 0.66, 0.32], at = H + Math.PI;
  box(X, Y - 0.1, Z, H, 5, 0.2, 3, [0.7, 0.6, 0.38]);
  for (const [a, d, h] of [[-2, -1, 2.3], [2, -1, 2.3], [-2, 1.2, 2.3], [2, 1.2, 2.3], [0, 1.2, 3.1], [0, -1, 3.1]]) { if (!a && d < 0) continue; const p = rel(a, d); rod([p[0], Y, p[1]], [p[0], Y + h, p[1]], 0.08, wood, 0.1); }
  for (const e of [-1, 1]) { for (let j = 0; j < 4; j++) { const d = -1.35 + j * 0.9, p = rel(e * 2.4, d), q = rel(0, d); putSolid(p[0], Y + 2.15, p[1], q[0], Y + 3.15, q[1], 0.5, 0.5, 5, 0.16, 0, ...straw, 0.05, 0); } }
  { const p = rel(0, 1.25); box(p[0], Y + 0.1, p[1], H, 4, 1.9, 0.08, [0.34, 0.22, 0.12]); }
  const folk = (a, d, h, sz, P, arms) => { const p = rel(a, d); person(P, p[0], Y + 0.1, p[1], at + h, 0, 0, sz, 0, time, arms); return p; };
  { const p = folk(-0.75, 0.3, -0.5, 0.82, { head: 'headw', skirt: 'robe', top: [0.92, 0.92, 0.95], low: [0.2, 0.4, 0.75], shawl: [0.2, 0.42, 0.78] }, [1.0, 1.0]); utsVeil(p[0], Y + 0.1, p[1], at - 0.5, 0.82, [0.22, 0.45, 0.8]); }
  folk(0.8, 0.35, 0.5, 0.9, { head: 'head', skirt: 'robe', top: [0.5, 0.36, 0.2], low: [0.45, 0.32, 0.18], shawl: [0.62, 0.48, 0.26] }, [0.9, 0.9]);
  { const p = folk(2.75, -1.4, 0.9, 0.9, { head: 'headcap', cap: [0.75, 0.7, 0.6], skirt: 'robe', top: [0.6, 0.55, 0.45], low: [0.55, 0.5, 0.4] }, [1.2, 0.3]), x = p[0] + Math.sin(at + 0.9) * 0.45, z = p[1] + Math.cos(at + 0.9) * 0.45; rod([x, Y + 0.1, z], [x, Y + 1.75, z], 0.022, wood, 0.1); }
  { const p = rel(0, -0.35); for (const e of [-1, 1]) { const a = rel(-0.42 * e, -0.35 - 0.2), b = rel(0.42 * e, -0.35 + 0.2); rod([a[0], Y + 0.1, a[1]], [b[0], Y + 0.62, b[1]], 0.035, wood, 0.1); } box(p[0], Y + 0.45, p[1], H, 0.95, 0.16, 0.46, wood); box(p[0], Y + 0.6, p[1], H, 0.9, 0.08, 0.42, straw);   // the manger, and the child in white cloth
    const a = rel(-0.24, -0.35), b = rel(0.28, -0.35); putSolid(a[0], Y + 0.74, a[1], b[0], Y + 0.72, b[1], 0.1, 0.07, 3, 0.9, 0, 0.97, 0.96, 0.93, 0.1, 0.14); const h = rel(-0.36, -0.35); solidBall(h[0], Y + 0.77, h[1], 0.085, 0.085, 0.085, 0.72, 0.5, 0.36, 0.2, 0.1); for (const e of [-1, 1]) { const l = rel(e * 1.75, -1.15); rod([l[0], Y + 1.75, l[1]], [l[0], Y + 2.2, l[1]], 0.012, wood, 0.1); putSolid(l[0], Y + 1.45, l[1], l[0], Y + 1.75, l[1], 0.09, 0.07, 8, 1, 0, 1, 0.75, 0.35, 0.3, 1.4); utsFlame(K, l[0], Y + 1.6, l[1], 0.06, time); } }
  { const p = rel(-1.65, 0.65); beast('cow', p[0], Y + 0.1, p[1], at + 0.7, 0, 0, 0, [0.62, 0.42, 0.26], 0.62, time); const q = rel(1.75, -0.5), r = rel(2.5, -0.3); beast('sheep', q[0], Y + 0.1, q[1], at + 0.8, 0, 0, 0, [0.93, 0.91, 0.86], 0.75, time); beast('sheep', r[0], Y, r[1], at + 0.5, 0, 0, 0, [0.9, 0.87, 0.8], 0.6, time); }
  { const p = rel(0, -1.45); utsStar(K, p[0], Y + 3.75, p[1], H, 0.55, true, [1, 0.9, 0.55], time); }
  if (A.step > 0) for (let i = 0; i < 6; i++) { const e = i % 2 ? 1 : -1, d = A.L.len - 4.4 - (i >> 1) * 0.95, q = e * (3.15 + (i >> 1) * 0.28), p = C.man(i * 2 + (i % 3), d, q, H + Math.PI + e * 0.85, 0, [1.15, 1.15], 1, { head: i % 2 ? 'headw' : 'head', skirt: 'robe', top: [0.95, 0.94, 0.92], low: [0.72, 0.1, 0.14] }); void p; }   // the choir
};
UTS2.easter.draw = C => {   // a priest with the tall candle; behind him two servers and the cross
  const { A, H, go, man, rod } = C, K = C.K, gold = [0.94, 0.78, 0.32], alb = [0.96, 0.95, 0.92], f = Math.sin(H), e = Math.cos(H);
  const p = man(0, A.d, 0, H, go, [1.5, 1.5], 1, { head: 'head', skirt: 'robe', top: alb, low: alb, shawl: gold }), x = p[0] + f * 0.48, z = p[1] + e * 0.48, y = p[2];
  rod([x, y + 0.95, z], [x, y + 2.35, z], 0.055, [0.97, 0.95, 0.88], 0.3); for (const h of [1.7, 1.78]) rod([x, y + h, z], [x, y + h + 0.03, z], 0.06, [0.75, 0.12, 0.12], 0.3); utsFlame(K, x, y + 2.41, z, 0.06, C.time); utsFlame(K, x, y + 2.48, z, 0.035, C.time);
  for (const s of [-1, 1]) { const q = man(s + 4, A.d - 1.5, s * 1.1, H, go, [1.3, 1.3], 0.92, { head: 'head', skirt: 'robe', top: alb, low: [0.72, 0.1, 0.12] }); if (A.step > 1) utsCandle(K, q, H, 0.92, true, C.time); }
  const q = utsAt(A.L, A.d - 1.9, 0); rod([q[0], q[2] + 0.7, q[1]], [q[0], q[2] + 4.4, q[1]], 0.05, gold, 0.9); const a = utsAt(A.L, A.d - 1.9, -0.55), b = utsAt(A.L, A.d - 1.9, 0.55); rod([a[0], q[2] + 3.8, a[1]], [b[0], q[2] + 3.8, b[1]], 0.05, gold, 0.9);
  man(8, A.d - 2.2, 0, H, go, [1.4, 1.4], 1, { head: 'head', skirt: 'robe', top: alb, low: alb });
};
UTS2.mahavir.draw = C => {   // a silver chariot with the Tirthankara seated in marble; people draw it
  const { A, S, X, Y, Z, H, rel, box, rod, canopy, man, go, bob } = C, sil = [0.82, 0.83, 0.86], s = Math.sin(H), c = Math.cos(H);
  box(X, Y + 0.75 + bob * 0.4, Z, H, 1.7, 0.2, 2.4, sil); box(X, Y + 0.95 + bob * 0.4, Z, H, 1.4, 0.12, 2.0, UTS_GOLD);
  for (const a of [-0.98, 0.98]) for (const d of [-0.8, 0.8]) { const p = rel(a, d); putSolid(p[0] - c * 0.05, Y + 0.48, p[1] + s * 0.05, p[0] + c * 0.05, Y + 0.48, p[1] - s * 0.05, 0.48, 0.48, 12, 1, 0, 0.6, 0.6, 0.64, 0.7, 0); for (let j = 0; j < 4; j++) { const t = A.d / 0.48 + j * Math.PI / 4, u = Math.sin(t) * 0.42, v = Math.cos(t) * 0.42, e = Math.sign(a) * 0.07; rod([p[0] + c * e + s * u, Y + 0.48 + v, p[1] - s * e + c * u], [p[0] + c * e - s * u, Y + 0.48 - v, p[1] - s * e - c * u], 0.025, UTS_GOLD, 0.8); } }
  canopy(0.72, 0.95, 1.07, 2.1, [0.95, 0.94, 0.9]);
  box(X, Y + 1.07, Z, H, 0.95, 0.35, 0.95, sil); mdlDyn('jina', X, Y + 1.42 + bob * 0.4, Z, H, 0, 0, MF_MARBLE, 0.95);
  if (S[0] === 'walk') for (const e of [-1, 1]) { const a = rel(e * 0.5, 1.2), b = rel(e * 0.75, 6); rod([a[0], Y + 0.95, a[1]], [b[0], utsFloor(b[0], b[1]) + 0.95, b[1]], 0.03, [0.9, 0.86, 0.76]); for (let i = 0; i < 3; i++) man(i * 2 + (e > 0 ? 8 : 12), A.d + 2.6 + i * 1.4, e * 0.98, H, go, [0.8, 0.8]); }
};
UTS2.losar.draw = C => {   // the shrine under a canopy, strings of prayer flags, and the five masked dancers
  const { A, L, S, X, Y, Z, H, rel, box, rod, canopy, time } = C, K = C.K;
  box(X, Y, Z, H, 3.6, 0.35, 2.4, [0.5, 0.1, 0.1]); canopy(1.3, 0.95, 0.35, 2.75, [0.85, 0.6, 0.12]); box(X, Y + 0.35, Z, H, 1.0, 0.35, 0.8, UTS_GOLD); mdlDyn('buddha', X, Y + 0.7, Z, H + Math.PI, 0, 0, [0.95, 0.72, 0.28], 1.35);
  for (let i = 0; i < 6; i++) { const p = rel((i - 2.5) * 0.45, -1.3); utsFlame(K, p[0], Y + 0.47, p[1], 0.06, time + i); }
  for (const e of [-1, 1]) { const a = rel(e * 1.5, 0), b = rel(e * 4.6, -5), yb = utsFloor(b[0], b[1]); rod([b[0], yb, b[1]], [b[0], yb + 3.6, b[1]], 0.05, [0.5, 0.36, 0.22], 0.1); utsFlags(a[0], Y + 3.4, a[1], b[0], yb + 3.5, b[1], 14, 0.12, time); }
  const on = S[0] === 'beat', M = [[0.95, 0.94, 0.9], [0.12, 0.12, 0.14], [0.8, 0.12, 0.12], [0.95, 0.7, 0.12], [0.15, 0.4, 0.3]], m = utsAt(L, L.len - 7.6, 0);
  for (let i = 0; i < 5; i++) {
    const t = time * 0.45 + i * Math.PI * 2 / 5, u = S[0] === 'bow' ? null : [m[0] + Math.sin(t) * 2, m[1] + Math.cos(t) * 2], p = u || utsAt(L, L.len - 6 - i * 1.1, (i % 2 ? 1 : -1) * (L.half - 0.8)), h = u ? t + Math.PI / 2 + Math.sin(time * 1.6 + i) * 0.5 : H + (i % 2 ? -0.5 : 0.5) * Math.PI, y = utsFloor(p[0], p[1]) + (u && on ? Math.abs(Math.sin(time * 3 + i)) * 0.12 : 0), sw = Math.sin(time * 3 + i) * 0.7;
    person({ head: 'head', skirt: 'robe', top: M[(i + 2) % 5], low: [[0.85, 0.65, 0.2], [0.6, 0.1, 0.16], [0.16, 0.36, 0.62]][i % 3], shawl: [0.95, 0.75, 0.2] }, p[0], y, p[1], h, u ? time * 3 + i : 0, u ? 0.25 : 0, 1, 0, time, u ? [1.6 + sw, 1.6 - sw] : [0.5, 0.5]);
    const f = Math.sin(h), e = Math.cos(h); putSolid(p[0] + f * 0.1, y + 1.64, p[1] + e * 0.1, p[0] + f * 0.17, y + 1.64, p[1] + e * 0.17, 0.15, 0.12, 2.6, 1.2, 0, ...M[i], 0.5, 0); for (const q of [-1, 1]) solidBall(p[0] + f * 0.17 + e * q * 0.05, y + 1.69, p[1] + e * 0.17 - f * q * 0.05, 0.022, 0.018, 0.02, ...(i === 1 ? [0.95, 0.9, 0.8] : [0.05, 0.04, 0.04]), 0.4, 0); solidBall(p[0], y + 1.86, p[1], 0.17, 0.09, 0.17, ...[[0.95, 0.75, 0.2], [0.85, 0.15, 0.15]][i % 2], 0.4, 0);   // the mask and the round cap
  }
};
UTS2.vaisakhi.draw = C => {   // the Guru Granth Sahib under its canopy; beside it the tall Nishan Sahib, dressed in new cloth as the cord is pulled
  const { A, S, X, Y, Z, H, rel, box, rod, canopy, man, time } = C, blue = [0.1, 0.2, 0.55], saf = [0.98, 0.55, 0.06];
  box(X, Y, Z, H, 3.4, 0.3, 2.4, [0.93, 0.92, 0.88]); canopy(1.15, 0.95, 0.3, 2.6, blue); box(X, Y + 0.3, Z, H, 1.1, 0.35, 0.9, [0.95, 0.95, 0.92]); box(X, Y + 0.65, Z, H, 0.85, 0.16, 0.65, saf); box(X, Y + 0.81, Z, H, 0.9, 0.04, 0.5, blue);
  { const p = rel(0.0, 0.85); utsSit({ head: 'heads', cap: blue, top: [0.96, 0.95, 0.92], low: [0.95, 0.94, 0.9] }, p[0], Y + 0.3, p[1], H + Math.PI); const q = rel(0.5, 0.75); rod([q[0], Y + 1.1, q[1]], [q[0] - Math.sin(H) * 0.3, Y + 1.45 + Math.sin(time * 2) * 0.1, q[1] - Math.cos(H) * 0.3], 0.02, UTS_GOLD, 0.9); solidBall(q[0] - Math.sin(H) * 0.42, Y + 1.5 + Math.sin(time * 2) * 0.12, q[1] - Math.cos(H) * 0.42, 0.06, 0.14, 0.06, 0.96, 0.95, 0.92, 0.1, 0); }   // the granthi with the chaur
  const u = A.step === 0 ? 0 : A.step > 1 ? 1 : A.on ? Math.max(0, Math.min(1, (A.bt - 2) / (S[4].n * UTS_BEAT))) : 0, p = rel(-2.6, 0.2), y = utsFloor(p[0], p[1]), T = 10, top = y + 0.7 + (T - 1) * u;
  box(p[0], y - 0.2, p[1], H, 1.8, 0.7, 1.8, [0.94, 0.93, 0.9]); rod([p[0], y + 0.4, p[1]], [p[0], y + T, p[1]], 0.07, [0.72, 0.73, 0.76], 0.9); if (u > 0.01) rod([p[0], y + 0.55, p[1]], [p[0], top, p[1]], 0.12, saf, 0.15);
  solidBall(p[0], y + T + 0.18, p[1], 0.14, 0.14, 0.14, ...UTS_GOLD, 0.95, 0.05); putSolid(p[0], y + T + 0.25, p[1], p[0], y + T + 0.95, p[1], 0.1, 0.02, 2, 0.3, H, 0.85, 0.86, 0.9, 0.95, 0.02); for (const e of [-1, 1]) { const a = rel(-2.6 + e * 0.06, 0.2), b = rel(-2.6 + e * 0.24, 0.2); rod([a[0], y + T + 0.2, a[1]], [b[0], y + T + 0.6, b[1]], 0.025, [0.85, 0.86, 0.9], 0.95); }
  if (u > 0.05) { const w = Math.sin(time * 2.4) * 0.1, b = rel(-2.6 - 1.9, 0.2 + w); putSolid(p[0], top - 0.55, p[1], b[0], top - 0.75 + w * 0.5, b[1], 0.55, 0.03, 2.2, 0.05, Math.PI / 2, ...saf, 0.3, 0.02); }   // the flag itself
  if (A.step < 2) for (let i = 0; i < 4; i++) { const q = rel(-2.6 + (i % 2 ? 0.9 : -1.1), -1.7 - (i >> 1) * 1.0), v = utsFloor(q[0], q[1]), h = Math.atan2(p[0] - q[0], p[1] - q[1]), pl = A.step === 1 && A.on ? Math.sin(time * 4.2 + i) * 0.4 : 0; person({ head: 'heads', cap: i % 2 ? saf : blue, top: [0.96, 0.95, 0.92], low: [0.95, 0.94, 0.9] }, q[0], v, q[1], h, 0, 0, 1, 0, time, [2.1 + pl, 2.1 - pl]); rod([q[0] + Math.sin(h) * 0.45, v + 1.75 + pl * 0.2, q[1] + Math.cos(h) * 0.45], [p[0], y + T - 0.2, p[1]], 0.014, [0.9, 0.86, 0.76], 0.1); }
};
UTS2.nawruz.draw = C => {   // a reader at a plain stand, nine pots of flowers, the singers; nothing to bow to
  const { A, L, S, X, Y, Z, H, rel, box, man, time } = C, K = C.K;
  box(X, Y - 0.05, Z, H, 5.4, 0.22, 2.6, [0.95, 0.95, 0.93]); { const p = rel(0, -0.55); box(p[0], Y + 0.15, p[1], H, 0.5, 1.0, 0.36, [0.93, 0.92, 0.88]); box(p[0], Y + 1.15, p[1], H, 0.46, 0.05, 0.34, [0.5, 0.2, 0.12]); box(p[0], Y + 1.2, p[1], H, 0.4, 0.03, 0.28, [0.98, 0.97, 0.93]); }
  { const p = rel(0, 0.1); person({ head: 'headw', skirt: 'skirt', top: [0.95, 0.93, 0.88], low: [0.2, 0.42, 0.5] }, p[0], Y + 0.15, p[1], H + Math.PI, 0, 0, 1, 0, time, [0.8, 0.8]); }
  for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.62, p = rel(a, -1.1 - 0.35 * Math.cos(a * 0.55)), y = utsFloor(p[0], p[1]); putSolid(p[0], Y - 0.05, p[1], p[0], Y + 0.3, p[1], 0.13, 0.18, 8, 1, 0, 0.8, 0.45, 0.3, 0.1, 0); void y; for (let j = 0; j < 4; j++) orbAt(K.k++, p[0] + Math.sin(j * 1.6 + i) * 0.12, Y + 0.45 + (j % 2) * 0.12, p[1] + Math.cos(j * 1.6 + i) * 0.12, 0.11, 4, [[1, 0.82, 0.15], [0.95, 0.4, 0.55], [0.98, 0.97, 0.92]][i % 3], 0.4); }
  for (let i = 0; i < 6; i++) { const e = i % 2 ? 1 : -1, j = i >> 1, p = rel(e * (1.15 + j * 0.6), 0.35 + j * 0.12); person({ ...A.U.who(i + (i >> 1)), top: [0.96, 0.95, 0.93] }, p[0], Y + 0.15, p[1], H + Math.PI - e * 0.0, 0, 0, 1, 0, time, S[0] === 'beat' ? [0.9 + Math.sin(time * 2) * 0.08, 0.9] : null); }
  if (S[0] === 'bow') for (let i = 0; i < 12; i++) { const e = i % 2 ? 1 : -1, j = i >> 1, p = utsAt(L, L.len - 6 - (j % 3) * 1.4, e * (1.5 + (j > 2) * 1.15)); if (Math.hypot(p[0] - C.g.px, p[1] - C.g.pz) > 1) utsSit(A.U.who(i + 3), p[0], p[2], p[1], H); }
};

// ---- small things they share ----
function utsFlame(K, x, y, z, r, t) { sprite(K.k++, x, y + Math.sin(t * 9 + x) * r * 0.12, z, r, 1, 0.66, 0.2, 2.2); }
// a candle in someone's hands. p: where they stand [x, z, floor]
function utsCandle(K, p, h, s, lit, t) { const x = p[0] + Math.sin(h) * 0.5 * s, z = p[1] + Math.cos(h) * 0.5 * s, y = p[2] + 1.05 * s; putSolid(x, y, z, x, y + 0.24, z, 0.018, 0.018, 8, 1, 0, 0.97, 0.95, 0.88, 0.2, 0.02); if (lit) utsFlame(K, x, y + 0.29, z, 0.055, t); }
// a five-pointed paper star, facing along h
function utsStar(K, x, y, z, h, r, lit, c, t) {
  const u = Math.cos(h), v = -Math.sin(h); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; putSolid(x, y, z, x + u * Math.sin(a) * r, y + Math.cos(a) * r, z + v * Math.sin(a) * r, r * 0.36, 0.015, 2.2, 0.45, 0, c[0] * (lit ? 1 : 0.55), c[1] * (lit ? 1 : 0.55), c[2] * (lit ? 1 : 0.55), 0.1, lit ? 0.6 : 0); }
  if (lit) sprite(K.k++, x, y, z, r * 0.16, 1, 0.9, 0.6, 2 + Math.sin(t * 2 + x) * 0.2);
}
// a string of prayer flags in their order: blue sky, white air, red fire, green water, yellow earth
const UTS_LUNG = [[0.1, 0.3, 0.75], [0.96, 0.96, 0.94], [0.85, 0.1, 0.12], [0.1, 0.55, 0.25], [0.98, 0.8, 0.1]];
function utsFlags(x0, y0, z0, x1, y1, z1, n, dip, t) {
  const h = Math.atan2(x1 - x0, z1 - z0), at = u => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - dip * 4 * u * (1 - u), z0 + (z1 - z0) * u], w = Math.hypot(x1 - x0, z1 - z0) / n * 0.8; let a = at(0);
  for (let i = 1; i <= 4; i++) { const b = at(i / 4); putSolid(a[0], a[1], a[2], b[0], b[1], b[2], 0.012, 0.012, 8, 1, 0, 0.85, 0.82, 0.75, 0.1, 0); a = b; }
  for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n); mdlDyn('plate', p[0], p[1], p[2], h, 0, Math.sin(t * 4 + i * 0.8) * 0.25, UTS_LUNG[i % 5], [0.015, 0.34 / 0.6, w]); }
}
// what stands at each spot of a "give" step, for the things only these festivals have. False: utsav.js draws it
const UTS_ITEM = {};   // more of them, by name (utsav3.js)
function utsItem2(C, q, it, i, h) {
  if (UTS_ITEM[it]) return UTS_ITEM[it](C, q, i, h);
  const { A, L, U, g, time, H } = C, K = C.K, x = q.x, z = q.z, y = q.y, f = Math.sin(h), e = Math.cos(h), veil = P => { if (U.veil && P.head === 'headw') utsVeil(x, y, z, h, 1, P.shawl || P.top); };
  if (it === 'star') { const s = Math.sin(H), c = Math.cos(H); putSolid(x, y, z, x, y + 2.75, z, 0.04, 0.035, 8, 1, 0, 0.45, 0.32, 0.2, 0.1, 0); const a = x - c * 0.5 * q.side, b = z + s * 0.5 * q.side; putSolid(x, y + 2.7, z, a, y + 2.7, b, 0.025, 0.025, 8, 1, 0, 0.45, 0.32, 0.2, 0.1, 0); utsStar(K, a, y + 2.15, b, H, 0.48, q.got, [[1, 0.35, 0.25], [1, 0.82, 0.3], [0.45, 0.9, 0.5], [0.5, 0.7, 1]][i % 4], time); return 2.95; }
  if (it === 'flags') { const a = utsAt(L, 5 + (L.len - 10) * (i + 0.5) / A.spots.length + 3, q.side * (L.half - 0.7)); for (const p of [[x, z, y], a]) putSolid(p[0], p[2], p[1], p[0], p[2] + 2.6, p[1], 0.045, 0.035, 8, 1, 0, 0.5, 0.36, 0.22, 0.1, 0); if (q.got) utsFlags(x, y + 2.5, z, a[0], a[2] + 2.5, a[1], 7, 0.12, time); else { putSolid(x, y + 0.02, z - 0.0, x + 0.3, y + 0.1, z + 0.2, 0.12, 0.12, 4, 1, 0, 0.85, 0.15, 0.15, 0.1, 0); } return 2.9; }
  if (it === 'jora') {   // pairs of shoes on a low bench, dusty and then shining; someone already at work behind it
    const s = Math.sin(H), c = Math.cos(H), o = q.side * 0.75, X = x + c * o, Z = z - s * o, P = U.who([0, 2, 1, 3, 5][i % 5]), hh = H - q.side * Math.PI / 2; utsSit(P, X, utsFloor(X, Z), Z, hh, P.head === 'headw'); mdlDyn('plate', x, y + 0.3, z, H, 0, 0, [0.5, 0.34, 0.2], [0.5, 0.5, 1.6]);
    for (let j = -1; j <= 1; j += 2) shoePair(x + s * j * 0.42, y + 0.3, z + c * j * 0.42, hh + Math.PI, q.got ? [[0.5, 0.16, 0.08], [0.08, 0.08, 0.1]][j > 0 ? 1 : 0] : [0.5, 0.45, 0.38], 1.05); if (q.got) for (let j = 0; j < 3; j++) sprite(K.k++, x + Math.sin(time * 2 + j * 2.1) * 0.4, y + 0.6 + j * 0.08, z + Math.cos(time * 2 + j * 2.1) * 0.4, 0.035, 1, 0.95, 0.7, 1); return 1.5; }
  const P = utsWho(i * 2 + 1 + (i % 2), U);
  if (it === 'greet') { const near = q.got && A.t - q.t < 2.5 ? 1 : 0; person(P, x, y, z, h, 0, 0, 1, q.got && !near ? 1 : 0, time, near ? [1.45, 1.45] : q.got ? null : [0.9, 0.9]); veil(P); if (!q.got) { const a = x + f * 0.5, b = z + e * 0.5; putSolid(a, y + 1.0, b, a, y + 1.04, b, 0.2, 0.22, 10, 1, 0, 0.85, 0.86, 0.9, 0.9, 0); for (let j = 0; j < 3; j++) { const u = a + Math.sin(j * 2.1) * 0.1, v = b + Math.cos(j * 2.1) * 0.1; putSolid(u, y + 1.04, v, u, y + 1.11, v, 0.04, 0.055, 8, 1, 0, 0.96, 0.9, 0.75, 0.4, 0); } } return 2.3; }   // a tray with bowls of sweet sevaiyan
  if (it === 'candle') { person(P, x, y, z, h, 0, 0, 1, 0, time, [1.15, 1.15]); utsCandle(K, [x, z, y], h, 1, q.got, time); return 2.3; }
  if (it === 'sack' || it === 'bowl') {
    person(P, x, y, z, h, 0, 0, 1, 0, time, [1.15, 1.15]); veil(P); const a = x + f * 0.5, b = z + e * 0.5, v = y + 1.0;
    if (it === 'sack') { if (q.got) { putSolid(a, v - 0.05, b, a, v + 0.3, b, 0.19, 0.13, 3, 1, 0, 0.86, 0.78, 0.6, 0.05, 0); solidBall(a, v + 0.33, b, 0.06, 0.05, 0.06, 0.75, 0.65, 0.45, 0.05, 0); } }
    else { putSolid(a, v, b, a, v + 0.1, b, 0.09, 0.16, 8, 1, 0, 0.82, 0.82, 0.85, 0.9, 0); if (q.got) solidBall(a, v + 0.1, b, 0.13, 0.06, 0.13, ...(A.id === 'urs' ? [0.98, 0.72, 0.2] : [0.95, 0.9, 0.78]), 0.1, 0); }
    return 2.3; }
  return 0;
}
