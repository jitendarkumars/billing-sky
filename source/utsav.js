// ---- utsav: the great festivals of the temples, each at its own temple. Q near the place joins in (a kind of fun.js activity).
// You take part the way people do: hands on the rope of the chariot, walking with the procession, lighting lamps, serving food,
// a bow at the end. Nothing is won or lost against anyone; each step says in a line why people do it. Shoes come off first.
// They can be joined on any day; the real season (and the day in 2027, where the calendars agree) is always shown.
// Checked against: Odisha Review (Rath Yatra: the chariots, the sweeping by the Gajapati king), tamilnadutourism.tn.gov.in and
// Wikipedia (Chithirai), tirumala.org (Brahmotsavam, Garuda Seva), belurmath.org (Durga Puja of 1901), Deccan Herald (Jamboo
// Savari), The Tribune (Guru Nanak Gurpurab, Amritsar), bodhgayatemple.com (the butter lamps), utsav.gov.in (Janmashtami at
// Dwarka), incredibleindia.gov.in (Dev Deepawali), kulludussehra.hp.gov.in, roots.gov.sg and BiblioAsia (Thaipusam, Idumban),
// Outlook Traveller (Phoolon ki Holi). DOM-free logic; drawing is writeUtsav() ----

// steps: [kind, icon, what you do, why, options]
//  walk  go along with the procession from one end of the way to the other
//  pull  haul the chariot on the beat (n beats) · beat  keep the beat where you stand (say: what the beat is)
//  give  go to n people or lamps and press E (item: what is in their hands or on the ground, do: the words on E)
//  bow   before the deity, E (pose: a row of PS in aadar.js)
const UTS = {
  rathyatra: { icon: '🎡', name: 'Rath Yatra', at: 'Puri', verb: 'join the Rath Yatra', when: 'Ashadha (June–July)', day: { 2027: ['07-05', '07-05'] }, hour: 11, scene: 'rath', len: 70, half: 6, why: 'Once a year Jagannath, Balabhadra and Subhadra leave their temple and come out to everyone, whoever they are.',
    steps: [['bow', '🧹', 'Stand with folded hands while the king sweeps the chariot', 'The Gajapati king of Puri sweeps the chariots himself, with a golden broom. Before Jagannath a king is a servant like anyone else.', { pose: 'join', secs: 5, king: 1, do: 'stand with folded hands' }],
      ['pull', '🪢', 'Take the rope and pull the chariot', 'Anyone may lay a hand on the rope. It moves only because thousands pull together.', { n: 12 }],
      ['bow', '🙏', 'Bow to Jagannath on his chariot', 'On this day the Lord comes out to his people, instead of the people going in to him.', { do: 'bow' }]],
    fact: 'There are three chariots: Nandighosa of Jagannath with 16 wheels, Taladhwaja of Balabhadra with 14 and Darpadalana of Subhadra with 12. They are pulled down the Grand Road to the Gundicha temple.' },
  chithirai: { icon: '💐', name: 'Chithirai festival', at: 'Meenakshi Temple', verb: 'join the celestial wedding', when: 'Chithirai (April–May)', hour: 10.5, scene: 'wedding', len: 40, half: 5, why: 'All Madurai comes to the wedding of its own goddess, Meenakshi, and Sundareswarar, who is Shiva.',
    steps: [['give', '🌼', 'Give flowers to the wedding guests', 'In Madurai this is a family wedding: the whole city is invited.', { n: 5, item: 'basket', do: 'give flowers' }],
      ['beat', '🥁', 'Shower petals with the wedding drums', 'Petals are thrown to bless the couple, as at any wedding.', { n: 8, say: 'Throw petals', petals: 1 }],
      ['bow', '🙏', 'Bow to Meenakshi and Sundareswarar', 'The wedding is called the Thirukalyanam. People ask the couple for a happy home.', { do: 'bow' }]],
    fact: 'After the wedding comes Kallalagar, a form of Vishnu. He travels from Alagar Kovil and steps into the river Vaigai, with crowds waiting on both banks.' },
  brahmotsavam: { icon: '🦅', name: 'Srivari Brahmotsavam', at: 'Tirumala Temple', verb: 'join the Garuda Seva', when: 'September–October, nine days', hour: 18.9, scene: 'garuda', len: 60, half: 5, why: 'For nine days the Lord is carried round the Mada streets on a different vahana each time, so that everyone can see him.',
    steps: [['walk', '🦅', 'Walk with the Lord on his golden Garuda', 'Garuda carries Vishnu wherever he is needed. His evening is the most important of the nine days.', {}],
      ['give', '💧', 'Give water to the pilgrims', 'Volunteers called Srivari Sevaks look after the crowds. Serving the pilgrims is also worship.', { n: 5, item: 'pot', do: 'give water' }],
      ['bow', '🙏', 'Bow as the Lord passes', 'You fold your hands and say "Govinda".', { do: 'bow' }]],
    fact: 'It begins with the Dhwajarohanam: a flag with Garuda on it is raised, to invite the gods to the festival.' },
  durga: { icon: '🌺', name: 'Durga Puja', at: 'Belur Math', verb: 'join the Durga Puja', when: 'Ashwin (September–October)', day: { 2027: ['10-04', '10-09'] }, hour: 11, scene: 'durga', len: 34, half: 5, why: 'Durga comes home to Bengal like a daughter visiting her parents, and the whole neighbourhood gathers.',
    steps: [['give', '🌺', 'Bring flowers for the pushpanjali', 'Everyone holds flowers for the offering, so nobody is only a visitor.', { n: 5, item: 'basket', do: 'share the flowers' }],
      ['beat', '🥁', 'Keep the beat of the dhak', 'The big dhak drums tell the whole neighbourhood that the Mother is here.', { n: 8, say: 'Beat the dhak' }],
      ['bow', '🙏', 'Offer your flowers to Ma Durga', 'This is pushpanjali: flowers from folded hands, with a prayer.', { pose: 'pushp', do: 'offer your flowers' }]],
    fact: 'Swami Vivekananda held the first Durga Puja at Belur Math in 1901. The Kumari Puja he began there, honouring the Mother in young girls, is still held every year.' },
  dasara: { icon: '🐘', name: 'Mysuru Dasara', at: 'Mysuru Palace', verb: 'join the Jamboo Savari', when: 'Vijayadashami (September–October)', day: { 2027: ['10-09', '10-09'] }, hour: 16.3, scene: 'howdah', len: 70, half: 6, shod: 1, why: 'The goddess Chamundeshwari rides through the city on the day that marks the victory of good over evil.',
    steps: [['bow', '🙏', 'Greet Chamundeshwari in the golden howdah', 'Kings once rode in this seat. Today it is the goddess who rides.', { pose: 'hands', do: 'fold your hands' }],
      ['walk', '🐘', 'Walk with the elephants', 'The lead elephant walks for hours with great care. Give the animals space and quiet.', {}],
      ['give', '🔥', 'Light the torches for the parade', 'The day ends with torches at Bannimantap.', { n: 5, item: 'torch', do: 'light the torch' }]],
    fact: 'The golden howdah weighs about 750 kg. The procession goes about 5 km from the palace to Bannimantap.' },
  gurpurab: { icon: '🪯', name: 'Guru Nanak Gurpurab', at: 'Golden Temple', verb: 'join the nagar kirtan', when: 'the full moon of Kartik (November)', hour: 10, scene: 'palki', len: 60, half: 4, why: 'Sikhs everywhere remember the birth of Guru Nanak, who taught that there is one God and that all people are equal.',
    steps: [['walk', '🎶', 'Walk with the nagar kirtan and sing', 'The Guru Granth Sahib goes through the streets in a palanquin, led by the Panj Pyare, with hymns all the way.', {}],
      ['give', '🍛', 'Serve langar', 'Everyone sits in one row and eats the same food, whoever they are. Serving it is seva.', { n: 6, item: 'plate', do: 'serve' }],
      ['bow', '🙏', 'Bow before the Guru Granth Sahib', 'You bow to the Guru\'s word, not to a person or a picture.', { do: 'bow' }]],
    fact: 'Before the day, the whole Guru Granth Sahib is read aloud without a break. It takes about 48 hours and is called the Akhand Path.' },
  purnima: { icon: '🪷', name: 'Buddha Purnima', at: 'Bodh Gaya', verb: 'join Buddha Purnima', when: 'the full moon of Vaishakha (April–May)', hour: 18.6, scene: 'bodhi', len: 50, half: 4, why: 'It marks the Buddha\'s birth, his enlightenment here under the Bodhi tree, and his passing.',
    steps: [['walk', '🪷', 'Walk with the monks to the shrine', 'You walk slowly and quietly. Each step is part of the practice.', {}],
      ['give', '🪔', 'Light the butter lamps', 'One lamp lights another and loses nothing. The light stands for wisdom.', { n: 7, item: 'diya', do: 'light the lamp' }],
      ['bow', '🧘', 'Sit in silence', 'He found his answer here by sitting still.', { pose: 'sit', secs: 7, do: 'sit in silence' }]],
    fact: 'In 2025 the Mahabodhi temple lit 2,569 butter lamps on this evening.' },
  janmashtami: { icon: '🦚', name: 'Krishna Janmashtami', at: 'Dwarkadhish Temple', verb: 'join Janmashtami', when: 'the eighth night of Bhadrapada or Shravan (August–September)', day: { 2027: ['08-25', '08-25'] }, hour: 23.4, scene: 'cradle', len: 30, half: 5, why: 'Krishna was born at midnight, so the whole temple stays awake for him.',
    steps: [['give', '🧈', 'Share makhan and mishri with the children', 'Butter and sugar crystals: little Krishna\'s favourite, offered first to him.', { n: 5, item: 'pot', kids: 1, do: 'share it' }],
      ['beat', '🎶', 'Rock the cradle gently', 'In homes and temples people swing the newborn Krishna and sing him to sleep.', { n: 8, say: 'Rock the cradle', rock: 1 }],
      ['bow', '🪔', 'Join the midnight aarti', 'At midnight the bells ring out: he is born.', { do: 'bow', midnight: 1 }]],
    fact: 'At Dwarka, the city of Krishna\'s kingdom, he is bathed and dressed in new clothes just before the midnight aarti.' },
  devdeep: { icon: '🪔', name: 'Dev Deepawali', at: 'Dashashwamedh Ghat', verb: 'light lamps for Dev Deepawali', when: 'the full moon of Kartik (November), fifteen days after Diwali', hour: 18.7, scene: 'ghat', river: 1, len: 44, half: 4, why: 'It is the Diwali of the gods: people say they come down to bathe in the Ganga on this night.',
    steps: [['give', '🪔', 'Light the diyas on the ghat', 'Every family lights a few, and together the lamps line the whole river.', { n: 9, item: 'diya', do: 'light the diya' }],
      ['beat', '🔔', 'Ring the bell with the Ganga aarti', 'The river is thanked as a mother, for the water and the life she gives.', { n: 8, say: 'Ring the bell' }],
      ['bow', '🙏', 'Bow to Ma Ganga', 'You leave the river as clean as you found it.', { pose: 'hands', do: 'fold your hands' }]],
    fact: 'The night remembers Shiva\'s victory over the demon Tripurasura. Lakhs of small clay lamps are lit on the ghats of Varanasi.' },
  kullu: { icon: '⛰', name: 'Kullu Dussehra', at: 'Hadimba Devi Temple', verb: 'set out for Kullu Dussehra', when: 'from Vijayadashami, seven days (October)', day: { 2027: ['10-09', '10-15'] }, hour: 11, scene: 'hillpalki', len: 50, half: 4, why: 'The gods of the whole valley travel to Kullu to meet Raghunath, who is Rama.',
    steps: [['beat', '🥁', 'Keep the beat for the hill band', 'Every deity of the valley travels with its own band.', { n: 8, say: 'Beat the drum' }],
      ['walk', '⛰', 'Walk with Hadimba\'s palanquin', 'The bearers feel they are led by the goddess: she decides the way.', {}],
      ['bow', '🙏', 'Bow to Hadimba Devi', 'She is like a grandmother to the kings of Kullu. Nothing begins until she arrives.', { do: 'bow' }]],
    fact: 'Raja Jagat Singh gave his kingdom to Raghunath in the 17th century and ruled as his servant. The festival begins when everyone else\'s finishes, on Vijayadashami.' },
  thaipusam: { icon: '🦚', name: 'Thaipusam', at: 'Palani Murugan Temple', verb: 'join Thaipusam', when: 'the full moon of Thai (January–February)', hour: 10, scene: 'vel', len: 50, half: 4, why: 'People walk to Murugan, many of them for days, to thank him or to keep a promise.',
    steps: [['walk', '🥛', 'Carry a pot of milk with the kavadi bearers', 'The simplest kavadi is a pot of milk carried with care, without spilling your patience.', { pot: 1 }],
      ['give', '💧', 'Give water to the walkers', 'People along the road look after the pilgrims as their own guests.', { n: 5, item: 'pot', do: 'give water' }],
      ['bow', '🙏', 'Offer the milk to Murugan', 'The milk is poured over Murugan\'s vel, the spear that stands for clear wisdom.', { pose: 'pushp', do: 'offer the milk' }]],
    fact: 'The kavadi remembers Idumban, who carried two hills on a yoke across his shoulders. He set them down at Palani, met Murugan there and became his devotee.' },
  phoolholi: { icon: '🌸', name: 'Phoolon ki Holi', at: 'Prem Mandir Vrindavan', verb: 'join the Holi of flowers', when: 'Phalgun, a few days before Holi (February–March)', hour: 16, scene: 'radhakrishna', len: 34, half: 5, why: 'Krishna is believed to have played Holi with flowers, so in Vrindavan petals fly before the colours do.',
    steps: [['give', '🌸', 'Hand out marigold and rose petals', 'Everyone gets a handful: children, grandparents and strangers.', { n: 5, item: 'basket', do: 'share the petals' }],
      ['beat', '🌸', 'Throw petals with the songs', 'You throw them up and over everyone, gently. Nobody is pushed or chased.', { n: 10, say: 'Throw petals', petals: 1 }],
      ['bow', '🙏', 'Bow to Radha and Krishna', 'The whole of Holi in Braj is about their love.', { do: 'bow' }]],
    fact: 'In the Braj country, Holi begins at Vasant Panchami and goes on for about forty days. The flower Holi is best known from the Banke Bihari temple.' },
};
const UTS_AT = {};
function utsAdd(T) { for (const k in T) { UTS[k] = T[k]; UTS_AT[T[k].at] = k; FUN[k] = { icon: T[k].icon, name: T[k].name, verb: T[k].verb, engine: 'utsav' }; } }   // the festivals of other faiths are added by utsav2.js
utsAdd(UTS); UTS.gurpurab.veil = UTS.gurpurab.scarf = 1; UTS.gurpurab.faith = 'Sikh'; UTS.purnima.faith = 'Buddhist';
const UTS_V = 1.5, UTS_NEAR = 15, UTS_BEAT = 1.5;
const uts = { lane: null, laneP: null, laneN: -1, bare: false, hid: null, drum: 0, flor: 0 };
const utsOn = () => typeof fun !== 'undefined' && fun.on && fun.on.F.engine === 'utsav' ? fun.on : null;
const utsDone = () => Object.keys(UTS).filter(k => funBook()[UTS[k].at + '|' + k]);
const utsNow = () => typeof bh.date === 'function' ? bh.date() : new Date();
// its real day, if the calendars agree on one: is it today, and how to say it
const utsDays = (U, y) => (U.day || {})[y] || U.every || null;
function utsToday(id, d) { const R = utsDays(UTS[id], d.getFullYear()), m = festMD(d); return !!R && m >= R[0] && m <= R[1]; }
function utsWhen(id, d) {
  const U = UTS[id], y = d.getFullYear(), a = utsDays(U, y), b = utsDays(U, y + 1), R = a && festMD(d) <= a[1] ? [y, a] : b ? [y + 1, b] : null, M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], say = q => +q.slice(3) + ' ' + M[+q.slice(0, 2) - 1];
  return U.when + (!R ? '' : utsToday(id, d) ? ' · today!' : U.every ? '' : ' · ' + say(R[1][0]) + (R[1][1] !== R[1][0] ? ' to ' + say(R[1][1]) : '') + ' ' + R[0]);
}

// ---- the way: a straight, open, fairly level strip near the place, off every roof and out of the water ----
const utsFloor = (x, z) => { const y = drawnHeight(x, z), t = solidAt(x, z, y + 0.6); return Math.max(y, t); };
function utsStrip(x, z, h, len, half, tilt) {   // true if all of it can be walked
  const s = Math.sin(h), c = Math.cos(h); let last = null;
  for (let d = 0; d <= len; d += 4) for (const q of [0, -half, half, -half / 2, half / 2]) {
    const a = x + s * d + c * q, b = z + c * d - s * q, y = drawnHeight(a, b); if (waterAt(a, b) || groundSlope(a, b) > tilt) return false;
    const t = solidAt(a, b, y + 0.6); if (SOL.block >= 0 || t > y + 0.6 || solidPeak(a, b) > y + 0.6) return false;
    if (!q) { const f = Math.max(y, t); if (last !== null && Math.abs(f - last) > 4 * tilt + 0.3) return false; last = f; }
  }
  for (let d = 0; d <= len; d += 0.7) for (const q of [0, -half, half, -half / 2, half / 2]) { const a = x + s * d + c * q, b = z + c * d - s * q; if (solidPeak(a, b) > drawnHeight(a, b) + 0.9) return false; }   // thin walls
  for (let i = Math.floor((Math.min(x, x + s * len) - 20) / MDL_CELL); i <= Math.floor((Math.max(x, x + s * len) + 20) / MDL_CELL); i++) for (let j = Math.floor((Math.min(z, z + c * len) - 20) / MDL_CELL); j <= Math.floor((Math.max(z, z + c * len) + 20) / MDL_CELL); j++) {   // nor a tree, a cow or a cart
    const a = MDL.grid.get(i + ',' + j); if (a) for (const e of a) { const dx = e[1] - x, dz = e[3] - z, d = dx * s + dz * c, q = dx * c - dz * s; if (d > -2 && d < len + 3 && Math.abs(q) < half + Math.min(3, e[11] * 0.5)) return false; }
  }
  return true;
}
function utsLane(P, U) {
  if (uts.laneP === P && uts.laneN === SOL.n && uts.lane) return uts.lane;
  let best = null;
  if (P.name === 'Puri') { const x = P.x + RATH_X[2], len = 62; best = { x, z: P.z, h: Math.PI / 2, len, half: U.half }; }   // down the Grand Road, from where his chariot stands
  else search: for (const wet of U.river ? [1, 0] : [0]) for (const [len, half, tilt] of [[U.len, U.half, 0.2], [U.len, U.half, 0.35], [U.len * 0.7, 3.5, 0.35], [30, 3, 0.5], [22, 2.5, 0.7]]) for (let R = U.far || 56; R <= 230; R += 12) for (let j = 0; j < 16; j++) {
    const a = Math.PI + (j & 1 ? 1 : -1) * Math.ceil(j / 2) * Math.PI / 8, cx = P.x + Math.sin(a) * R, cz = P.z + Math.cos(a) * R; if (!rzFree(cx, cz, 2)) continue;
    for (let k = 0; k < 8; k++) { if (U.face !== undefined && k > 2) break; const h = U.face !== undefined ? U.face + [0, 0.08, -0.08][k] : a + Math.PI / 2 + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8, x = cx - Math.sin(h) * len / 2, z = cz - Math.cos(h) * len / 2; if (wet && ![14, 22, 30].some(o => waterAt(x + Math.sin(h) * (len + o), z + Math.cos(h) * (len + o)))) continue; if (utsStrip(x, z, h, len, half, tilt)) { best = { x, z, h, len, half }; break search; } }
  }
  if (best) { uts.lane = best; uts.laneP = P; uts.laneN = SOL.n; }
  return best;
}
// d metres along the way, q to its right: [x, z, height]
function utsAt(L, d, q) { const s = Math.sin(L.h), c = Math.cos(L.h), x = L.x + s * d + c * (q || 0), z = L.z + c * d - s * (q || 0); return [x, z, utsFloor(x, z)]; }

// is this point on the procession's way?
function utsRoad(A, x, z) { const L = A.L, s = Math.sin(L.h), c = Math.cos(L.h), dx = x - L.x, dz = z - L.z, d = dx * s + dz * c; return d > -12 && d < L.len + 24 && Math.abs(dx * c - dz * s) < L.half + 5; }

// ---- joining, the steps, leaving ----
const UTS_MOVES = { rath: 1, garuda: 1, howdah: 1, palki: 1, hillpalki: 1, vel: 1 };   // these go along the way; the others stand at its far end
const UTS_GAP = { rath: 12.4, garuda: 5.5, howdah: 9, palki: 4.2, hillpalki: 4.2, vel: 4, bodhi: 3.4, cradle: 2.8, ghat: 2.5 };   // where you stand before the deity
function utsStart(g, r, P, id) {
  const U = UTS[id], L = utsLane(P, U);
  if (!L) { if (r) award(r, 0, U.icon + ' No open ground for the festival here just now'); fun.want = false; fun.act = false; return false; }
  const p = utsAt(L, UTS_MOVES[U.scene] ? 14 : 3, UTS_MOVES[U.scene] ? L.half - 0.8 : 0), A = fun.on = { id, F: FUN[id], P, U, L, T: null, t: 0, n: 0, of: 0, free: true, back: { x: p[0], z: p[1] }, w: worldOf(P.x, P.z), step: 0, d: 0, vd: 0, st: 0, spots: [], msg: '', msgT: 0, dayOn: utsToday(id, utsNow()), it: [] };
  for (const S of U.steps) A.of += S[4].n || 1;
  fun.act = false; fun.want = false;
  funTake(g, p[0], p[2] + 1.2, p[1], UTS_MOVES[U.scene] ? L.h + Math.PI : L.h); A.x = g.px; A.z = g.pz;
  if (r) { r.grounded = true; r.combo = 0; r.interact = false; flashFx(r, 0.5, 1, 0.9, 0.6); if (r.ralive) r.ralive.fill(0); r.ev |= EV.GATE; award(r, 0, U.icon + ' ' + U.name + ' · ' + P.name); }
  if (typeof env !== 'undefined') { env.hour = U.hour; env.w = env.wNext = 0; env.wBlend = 1; env.wTimer = Math.max(env.wTimer || 0, 240); env.rain = 0; }   // a clear day for it
  if (!U.shod) { JOOTA.P = null; JOOTA.out = 0; JOOTA.at = jootaStand(g); JOOTA.bare = true; uts.bare = true; JOOTA.scarf = !!U.scarf; }
  if (U.scene === 'rath') utsHide(P, true);
  if (typeof game !== 'undefined' && game.snapCamera && typeof document !== 'undefined') game.snapCamera();
  utsStep0(g); return true;
}
// the chariot that stands on the Grand Road all year goes out of the way while its double is pulled
function utsHide(P, on) {
  if (uts.hid) { const [e, a, b, c] = uts.hid; e[4] = a; e[5] = b; e[6] = c; uts.hid = null; MDL.nx = 1e9; }
  if (!on) return; const x = P.x + RATH_X[2], e = MDL.list.find(q => q && q[0] === MDL_ID.rath && Math.hypot(q[1] - x, q[3] - P.z) < 2); if (e) { uts.hid = [e, e[4], e[5], e[6]]; e[4] = e[5] = e[6] = 1e-4; MDL.nx = 1e9; }
}
function utsClean() { if (uts.bare) { uts.bare = false; JOOTA.bare = false; JOOTA.at = null; JOOTA.scarf = false; } if (uts.hid) utsHide(null, false); if (uts.posed) { uts.posed = false; poseOff(); } }
const utsStepNow = A => A.U.steps[A.step];
function utsStep0(g) {   // the step from its beginning
  const A = fun.on, S = utsStepNow(A), L = A.L, k = S[0], O = S[4]; A.st = 0; A.spots = []; A.phase = 0; A.hit = -1; A.beatI = -1; A.on = false; A.lit = 0;
  if (k === 'give') for (let i = 0; i < O.n; i++) { const p = utsAt(L, 5 + (L.len - 10) * (i + 0.5) / O.n, (i % 2 ? 1 : -1) * (L.half - 0.7)); A.spots.push({ x: p[0], z: p[1], y: p[2], got: false, side: i % 2 ? 1 : -1 }); }
  if (k === 'walk') A.d = 0;
  if (O.bare && !uts.bare) { JOOTA.P = null; JOOTA.out = 0; JOOTA.at = jootaStand(g); JOOTA.bare = true; uts.bare = true; }   // shoes off only before the shrine
  A.free = true;
}
const utsFront = A => utsStepNow(A)[0] === 'pull' ? A.d + 23 : (UTS_MOVES[A.U.scene] ? A.d : A.L.len - 2) + (UTS_MOVES[A.U.scene] ? 1 : -1) * (utsStepNow(A)[4].gap || UTS_GAP[A.U.scene] || 3.6);   // how far along the way you stand to face the deity
function utsNext(g, r) {
  const A = fun.on; if (typeof sfx === 'function') sfx('bell');
  if (r) { r.coins += 3; r.ev |= EV.SHRINE; }
  if (++A.step < A.U.steps.length) { utsStep0(g); return; }
  const U = A.U, id = A.id, day = A.dayOn; A.free = true; utsClean(); funEnd(g, r, true);
  if (r && day) { r.coins += 25; award(r, 500, '🎊 On the very day · ' + U.name); }
  bh.out.push('fest:' + id); if (typeof lrnSay === 'function') lrnSay(U.icon + ' ' + U.name, U.why + ' ' + U.fact);
}
function utsStep(g, r, dt, press) {   // from funStep: true while you stand in a step (the run skips the rest)
  const A = fun.on, U = A.U, L = A.L, S = utsStepNow(A), k = S[0], O = S[4], head = U.icon + ' ' + U.name + ' · ', tail = ' · Q to leave', why = A.st < 9 ? '\n💡 ' + S[3] : '';
  A.st += dt; A.vd = 0; const E = !!(r && r.interact); if (r) r.interact = false;   // the E belongs to the festival
  uts.drum -= dt; const music = k === 'walk' || k === 'give'; if (music && uts.drum <= 0 && typeof sfx === 'function' && U.scene !== 'bodhi' && !U.quiet) { uts.flor = (uts.flor + 1) % 8; uts.drum = 0.42; if (uts.flor !== 3 && uts.flor !== 6) sfx('tune', uts.flor % 4 ? 5 : -2, 1); }
  if (k === 'walk') {
    const p = utsAt(L, A.d, 0), d = Math.hypot(p[0] - g.px, p[1] - g.pz), near = d < UTS_NEAR && g.state === 'walking';
    if (near) { A.d = Math.min(L.len, A.d + UTS_V * dt); A.vd = UTS_V; }
    fun.hint = head + S[1] + ' ' + (near ? S[2] + ' · ' + Math.round(A.d / L.len * 100) + '%' : 'Come back to the procession · ' + Math.round(d) + ' m') + tail + why;
    if (A.d >= L.len) { A.n++; utsNext(g, r); }
  } else if (k === 'give') {
    let b = null, bd = 1e9; for (const s of A.spots) if (!s.got) { const d = Math.hypot(s.x - g.px, s.z - g.pz); if (d < bd) { bd = d; b = s; } }
    const got = A.spots.filter(s => s.got).length;
    fun.hint = head + (bd < 2.6 ? S[1] + ' E to ' + O.do : S[1] + ' ' + S[2] + ' · ' + Math.round(bd) + ' m') + ' · ' + got + ' of ' + O.n + tail + why;
    if (b && bd < 2.6 && E && g.state === 'walking') { b.got = true; b.t = A.t; funScore(r, A, 60); g.heading = Math.atan2(b.x - g.px, b.z - g.pz); if (typeof sfx === 'function') sfx('ok'); if (got + 1 >= O.n) utsNext(g, r); }
  } else {   // where you stand: before the deity, or at the rope
    const pull = k === 'pull', mv = UTS_MOVES[U.scene], at = utsAt(L, utsFront(A), pull ? 1.26 : 0);
    if (!A.on) {
      const d = Math.hypot(at[0] - g.px, at[1] - g.pz);
      fun.hint = head + S[1] + ' ' + (d < 4 ? 'E to ' + (pull ? 'take the rope' : k === 'beat' ? 'begin' : O.do) : S[2] + ' · ' + Math.round(d) + ' m') + tail + why;
      if (d < 4 && E && g.state === 'walking') { A.on = true; A.free = false; A.bt = 0; A.hit = -1; funTake(g, at[0], at[2] + 1.2, at[1], pull ? L.h : mv ? L.h + Math.PI : L.h); if (O.midnight && typeof env !== 'undefined') env.hour = 0.02; if (k === 'bow') { poseSet(PS[O.pose || 'pranam']); uts.posed = true; if (typeof sfx === 'function') sfx('bell'); } }
    } else {
      A.bt += dt; g.walkV = 0; g.air = 0;
      if (k === 'bow') {
        const T = O.secs || 5.6, seq = PS[O.pose || 'pranam']; fun.hint = head + S[1] + ' ' + S[2] + tail + why;
        if (A.bt > Math.min(T, Math.max(2, seq[seq.length - 1][0]))) { poseOff(); uts.posed = false; A.n++; A.free = true; A.on = false; utsNext(g, r); utsCam(g); return !!fun.on && !fun.on.free; }
      } else {
        const t = A.bt - 2, n = Math.floor(t / UTS_BEAT + 0.5), off = t - n * UTS_BEAT; A.phase = t < 0 ? (A.bt / 2) : ((t / UTS_BEAT) % 1 + 1) % 1;
        if (press && n >= 0 && n < O.n && A.hit !== n) {
          if (Math.abs(off) < 0.34) { A.hit = n; A.lit++; funScore(r, A, 60); A.msg = pull ? 'Together!' : 'Lovely!'; A.good = 1; if (O.petals && r) for (const c of [[1, 0.6, 0.05], [0.9, 0.12, 0.2], [1, 0.85, 0.2]]) spray(r, 8, g.px + Math.sin(g.heading) * 1.6, g.py + 1.6, g.pz + Math.cos(g.heading) * 1.6, 2.4, 2.6, c[0], c[1], c[2], 0.2, 5); } else A.msg = off < 0 ? 'A little early' : 'A little late';
          A.msgT = 1.2;
        }
        if (n !== A.beatI) { A.beatI = n; if (n >= 0 && n < O.n && typeof sfx === 'function') { if (O.say && /bell/.test(O.say)) sfx('bell'); else sfx('tune', n % 2 ? 4 : -3, 1); } }
        if (pull) { const go = t > -0.2 && t < (O.n - 0.5) * UTS_BEAT ? (L.len - 22) / (O.n * UTS_BEAT) * (1 + Math.cos((t / UTS_BEAT) * 6.283)) : 0; A.vd = go; A.d += go * dt; const q = utsAt(L, utsFront(A), 1.26); g.px = q[0]; g.pz = q[1]; g.py = q[2] + 1.2; if (!uts.posed) { poseSet(PS.haul); uts.posed = true; POSE.dx = -0.26; } POSE.step = go > 0.3 ? A.d * 2.2 : 0; }
        fun.hint = head + S[1] + ' ' + (A.msgT > 0 ? A.msg : (pull ? 'Heave' : O.say) + ': Space as the lamps close in on you') + ' · ' + A.lit + ' of ' + O.n + ' · Q to stop' + why;
        if (t > O.n * UTS_BEAT) { if (pull) { poseOff(); uts.posed = false; POSE.step = 0; } A.free = true; A.on = false; utsNext(g, r); utsCam(g); return !!fun.on && !fun.on.free; }
      }
    }
  }
  if (!fun.on) return false;
  A.x = g.px; A.z = g.pz; A.back.x = g.px; A.back.z = g.pz; utsCam(g);
  return !A.free;
}
function utsCam(g) {   // while you stand in a step: both you and the deity in the picture
  const A = fun.on; if (!A || A.free) return; const C = fun.cam, L = A.L, s = Math.sin(L.h), c = Math.cos(L.h), k = utsStepNow(A)[0], big = A.U.scene === 'rath' || A.U.scene === 'howdah';
  if (k === 'pull') { C[0] = g.px + s * 8 + c * 3.6; C[1] = g.py + 1.1; C[2] = g.pz + c * 8 - s * 3.6; C[3] = g.px - s * 7 - c; C[4] = g.py + 2.6; C[5] = g.pz - c * 7 + s; }
  else { const f = Math.sin(g.heading), e = Math.cos(g.heading), b = big ? 7 : 4.6, q = big ? 3.4 : 2.3; C[0] = g.px - f * b + e * q; C[1] = g.py + (big ? 1.2 : 0.9); C[2] = g.pz - e * b - f * q; C[3] = g.px + f * 3; C[4] = g.py + (big ? 3 : 0.4); C[5] = g.pz + e * 3; }
  C[1] = Math.max(C[1], drawnHeight(C[0], C[2]) + 0.5);
}

// ---- drawing ----
const UTS_GOLD = [0.96, 0.74, 0.22], UTS_RED = [0.78, 0.08, 0.1], UTS_MARI = [1, 0.55, 0.05];
const UTS_DRESS = [[0.92, 0.3, 0.1], [0.95, 0.75, 0.1], [0.85, 0.12, 0.35], [0.15, 0.5, 0.35], [0.95, 0.93, 0.86], [0.2, 0.35, 0.7], [0.6, 0.2, 0.55], [0.95, 0.55, 0.15]];
// someone in festival clothes, i: which. Everyone's turban, sari and shawl differ
function utsWho(i, U) {
  if (U.who) return U.who(i);
  const c = UTS_DRESS[i % 8], lo = UTS_DRESS[(i * 3 + 2) % 8];
  if (U === UTS.gurpurab) return i % 3 === 1 ? { head: 'headw', skirt: 'skirt', top: c, low: lo, shawl: c } : { head: 'heads', cap: i % 2 ? [0.95, 0.55, 0.08] : [0.1, 0.22, 0.55], top: [0.95, 0.94, 0.9], low: [0.94, 0.93, 0.9] };
  if (U === UTS.purnima) return i % 3 ? { head: 'headm' in MDL_ID ? 'headm' : 'head', skirt: 'robe', top: [0.8, 0.36, 0.06], low: [0.72, 0.28, 0.05], shawl: [0.85, 0.42, 0.06] } : { head: 'head', top: [0.95, 0.94, 0.9], low: [0.93, 0.92, 0.88] };
  return i % 2 ? { head: 'headw', skirt: 'skirt', top: c, low: lo, shawl: i % 4 === 1 ? lo : c } : { head: 'head', top: i % 3 ? [0.95, 0.93, 0.87] : c, low: [0.94, 0.92, 0.86], shawl: i % 5 ? null : [0.95, 0.5, 0.08] };
}
function writeUtsav(g, k, time) {
  const A = utsOn(); if (!A || (typeof MD !== 'undefined' && MD.in)) return k;
  const U = A.U, L = A.L, S = utsStepNow(A) || U.steps[2], sc = U.scene, mv = UTS_MOVES[sc], H = L.h, s = Math.sin(H), c = Math.cos(H), ph = A.d * 2.2, go = A.vd > 0.2 ? 0.34 : 0, beatOn = S[0] === 'beat' && A.on || S[0] === 'pull' && A.on;
  const box = (x, y, z, h, w, t, d, col) => mdlDyn('plate', x, y + t, z, h, 0, 0, col, [w, t / 0.6, d]);   // y: its underside
  const rod = (a, b, r, col, gl) => putSolid(a[0], a[1], a[2], b[0], b[1], b[2], r, r, 8, 1, 0, col[0], col[1], col[2], gl || 0.3, 0);
  const man = (i, d, q, h, gait, arms, size, P) => { const p = utsAt(L, d, q); P = P || utsWho(i, U); person(P, p[0], p[2], p[1], h, gait ? ph + i : 0, gait || 0, size || 1, 0, time, arms); if (U.veil && P.head === 'headw') utsVeil(p[0], p[2], p[1], h, size || 1, P.shawl); return p; };
  const garland = (x0, y0, z0, x1, y1, z1, n, dip) => { for (let i = 0; i <= n; i++) { const u = i / n; orbAt(k++, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - dip * 4 * u * (1 - u), z0 + (z1 - z0) * u, 0.075, 4, i % 2 ? [1, 0.55, 0.05] : [1, 0.82, 0.1], 0.4); } };
  // ---- what is carried, or where it stands ----
  const D = mv ? A.d : L.len - 2, o = utsAt(L, D, 0), X = o[0], Z = o[1], Y = o[2], rel = (a, d) => [X + c * a + s * d, Z - s * a + c * d], face = mv ? H : H + Math.PI;
  const canopy = (w, d, y0, h, col) => { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(e => rel(e[0] * w, e[1] * d)); q.forEach(p => rod([p[0], Y + y0, p[1]], [p[0], Y + y0 + h, p[1]], 0.05, UTS_GOLD, 0.8)); box(X, Y + y0 + h, Z, H, w * 2 + 0.3, 0.08, d * 2 + 0.3, col); putSolid(X, Y + y0 + h + 0.08, Z, X, Y + y0 + h + 0.75 * Math.min(1, w), Z, w * 0.85, 0.05, 4, 1, 0.785 + H, UTS_GOLD[0], UTS_GOLD[1], UTS_GOLD[2], 0.8, 0.04); q.forEach((p, i) => { const e = q[(i + 1) % 4]; garland(p[0], Y + y0 + h - 0.05, p[1], e[0], Y + y0 + h - 0.05, e[1], 8, 0.2); }); };
  const bearers = (w, d, top, n) => { for (const e of [-1, 1]) { const a = rel(e * w, -d), b = rel(e * w, d); rod([a[0], Y + top, a[1]], [b[0], Y + top, b[1]], 0.06, [0.45, 0.28, 0.14]); for (let i = 0; i < n; i++) man(i * 2 + (e > 0 ? 10 : 20), D + (i < n / 2 ? -1 : 1) * (d - 0.25 - (i % (n / 2)) * 0.75), e * (w + 0.12), H, go, [2.9, 2.9], 1, sc === 'palki' ? { head: 'heads', cap: [0.95, 0.5, 0.08], top: [0.96, 0.95, 0.92], low: [0.95, 0.94, 0.9] } : { head: 'head', top: sc === 'hillpalki' ? [0.6, 0.55, 0.48] : [0.75, 0.52, 0.36], low: [0.95, 0.93, 0.87] }); } };
  const bob = go ? Math.abs(Math.sin(ph)) * 0.04 : 0;
  const C = { A, U, L, S, g, time, X, Y, Z, H, rel, box, rod, man, garland, canopy, go, bob, K: { get k() { return k; }, set k(v) { k = v; } } };
  if (U.draw) U.draw(C);   // utsav2.js
  else if (sc === 'rath') {
    mdlDyn('rath', X, Y, Z, H, 0, 0, [0.98, 0.78, 0.12], 1);
    // the model brings its four horses and ropes as far as z 24; the ropes run on through the crowd's hands
    const bows = S[0] === 'bow', pose = [0.9 + Math.sin(time * 3) * 0.06, 0.9];
    if (!bows) for (const e of [-3, -1, 1, 3]) { const a = rel(e, 24), b = rel(e, 36); rod([a[0], Y + 0.9, a[1]], [b[0], utsFloor(b[0], b[1]) + 0.92, b[1]], 0.05, [0.72, 0.58, 0.36]); for (let i = 0; i < 8; i++) { const z = 20.5 + i * 2 + (e & 2 ? 0.7 : 0), me = Math.abs(z - 23); if (e === 1 && me < 1.3 || e === 3 && z < 30) continue; man(i * 3 + e + 4, D + z, e + Math.sign(e) * 0.26, H, A.on && go ? 0.42 : 0, pose); } }
    else for (let i = 0; i < 14; i++) { const e = i % 2 ? 1 : -1; man(i, D + 12 + (i >> 1) * 1.5, e * (4 + (i % 3) * 0.3), H + Math.PI + e * 0.5, 0, i % 3 ? [1.25, 1.25] : [2.5, 2.5]); }
    if (S[4].king) { const a = Math.sin(time * 2.2) * 0.5, p = rel(2.9, 11), y = utsFloor(p[0], p[1]); person({ head: 'headcap', cap: [0.95, 0.94, 0.9], top: [0.97, 0.96, 0.93], low: [0.96, 0.95, 0.9], skirt: 'robe', shawl: [0.9, 0.7, 0.2] }, p[0], y, p[1], H + Math.PI + a * 0.5, 0, 0, 1, 0, time, [0.9 + a * 0.3, 1.1 - a * 0.3]); const h = H + Math.PI + a, t = [p[0] + Math.sin(h) * 1.1, y + 0.12, p[1] + Math.cos(h) * 1.1]; rod([p[0] + Math.sin(h) * 0.35, y + 1.15, p[1] + Math.cos(h) * 0.35], t, 0.025, UTS_GOLD, 0.9); putSolid(t[0], t[1] + 0.2, t[2], t[0] + Math.sin(h) * 0.1, t[1] - 0.1, t[2] + Math.cos(h) * 0.1, 0.04, 0.15, 8, 1, 0, 0.98, 0.8, 0.3, 0.9, 0.05); }
  } else if (sc === 'garuda') {
    bearers(0.95, 3.2, 1.5, 6); box(X, Y + 1.52 + bob, Z, H, 1.9, 0.14, 2.8, UTS_GOLD);
    const y = Y + 1.66 + bob, at = (a, b, d) => { const p = rel(a, d); return [p[0], y + b, p[1]]; }, G = [0.98, 0.76, 0.24], lim = (p, q, r0, r1, col) => putSolid(p[0], p[1], p[2], q[0], q[1], q[2], r0, r1, 2.4, 1, 0, ...(col || G), 0.9, 0.04);
    // Garuda kneels: a man of gold with an eagle's beak and wings, both palms held out for the Lord's feet
    lim(at(0, 0.12, 0.3), at(0, 0.5, 0.3), 0.26, 0.22); lim(at(0, 0.45, 0.3), at(0, 0.95, 0.33), 0.22, 0.31); lim(at(0, 1.0, 0.33), at(0, 1.14, 0.35), 0.1, 0.1); { const h = at(0, 1.3, 0.38); solidBall(h[0], h[1], h[2], 0.16, 0.19, 0.16, ...G, 0.9, 0.04); } lim(at(0, 1.3, 0.5), at(0, 1.2, 0.68), 0.07, 0.015, [0.92, 0.36, 0.1]); lim(at(0, 1.42, 0.36), at(0, 1.78, 0.34), 0.17, 0.04, [0.9, 0.3, 0.16]);
    for (const e of [-1, 1]) { lim(at(e * 0.17, 0.16, 0.3), at(e * 0.3, 0.2, 0.82), 0.15, 0.11); lim(at(e * 0.3, 0.2, 0.82), at(e * 0.3, 0.08, 0.4), 0.1, 0.07); lim(at(e * 0.33, 0.9, 0.33), at(e * 0.46, 0.6, 0.46), 0.095, 0.075); lim(at(e * 0.46, 0.6, 0.46), at(e * 0.34, 0.72, 0.84), 0.075, 0.05); { const h = at(e * 0.06, 1.34, 0.53); solidBall(h[0], h[1], h[2], 0.025, 0.025, 0.02, 0.05, 0.04, 0.04, 0.5, 0); }
      for (let i = 0; i < 5; i++) { const a = at(e * 0.22, 0.85, 0.08), w = at(e * (0.95 + i * 0.1), 1.65 - i * 0.3, -0.05); putSolid(a[0], a[1], a[2], w[0], w[1], w[2], 0.16, 0.12, 2.4, 0.22, Math.PI / 2, 0.98, 0.8 - i * 0.07, 0.28 - i * 0.02, 0.9, 0.04); } }
    const q = rel(0, -0.55); box(q[0], y, q[1], H, 0.7, 0.9, 0.6, UTS_GOLD); mdlDyn('venkata', q[0], y + 0.9, q[1], H, 0, 0, MF_BLACK, 0.95);
    const u = rel(0, -0.95); rod([u[0], y, u[1]], [u[0], y + 2.95, u[1]], 0.035, UTS_GOLD, 0.8); putSolid(u[0], y + 2.75, u[1], u[0], y + 3.15, u[1], 1.0, 0.06, 10, 1, 0, 0.97, 0.96, 0.93, 0.3, 0.02);
  } else if (sc === 'howdah') {
    const E = (d, q, sz, lead) => { const p = utsAt(L, d, q), tl = 0; beast('eleph', p[0], p[2], p[1], H, A.d * 1.15 + d, go ? 0.22 : 0, 0, [0.42, 0.4, 0.39], sz, time, tl); const b = p[2] + 2.75 * sz; mdlDyn('plate', p[0], b, p[1], H, 0, 0, lead ? UTS_RED : [0.1, 0.35, 0.3], [1.5 * sz, 1.5, 1.7 * sz]);
      if (lead) { box(p[0], b, p[1], H, 1.35, 0.35, 1.5, UTS_GOLD); for (const e of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = p[0] + c * e[0] * 0.58 + s * e[1] * 0.62, z = p[1] - s * e[0] * 0.58 + c * e[1] * 0.62; rod([x, b, z], [x, b + 1.95, z], 0.05, UTS_GOLD, 0.95); } mdlDyn('durga', p[0], b + 0.35, p[1], H, 0, 0, [0.95, 0.72, 0.28], 0.86); box(p[0], b + 1.95, p[1], H, 1.5, 0.1, 1.6, UTS_GOLD); putSolid(p[0], b + 2.05, p[1], p[0], b + 2.75, p[1], 0.72, 0.05, 8, 0.9, 0, 0.98, 0.78, 0.26, 0.95, 0.05); }
      const on = (a, d) => [p[0] + c * a * sz + s * d * sz, p[1] - s * a * sz + c * d * sz], lo = Math.abs(Math.sin(A.d * 1.15 + d)) * (go ? 0.013 : 0) * sz;
      for (const [a, b0, d0, w] of [[0, 2.78, 2.02, 0.15], [-0.2, 2.8, 2.0, 0.12], [0.2, 2.8, 2.0, 0.12], [0, 2.55, 2.16, 0.17], [-0.19, 2.52, 2.12, 0.12], [0.19, 2.52, 2.12, 0.12], [0, 2.3, 2.25, 0.15], [0, 2.08, 2.3, 0.1]]) { const q = on(a, d0); solidBall(q[0], p[2] + (b0 + lo) * sz, q[1], w * sz, w * sz, 0.08 * sz, 0.98, 0.76, 0.2, 0.9, 0.03); }   // the gold nettipattam
      for (const e of [-1, 1]) { const q = on(e * 0.9, -0.15); mdlDyn('plate', q[0], p[2] + 2.5 * sz, q[1], H, 0, 0, lead ? UTS_RED : [0.1, 0.35, 0.3], [0.07, 1.5 * sz, 1.5 * sz]); const g0 = on(e * 0.95, -0.9), g1 = on(e * 0.95, 0.6); rod([g0[0], p[2] + 1.62 * sz, g0[1]], [g1[0], p[2] + 1.62 * sz, g1[1]], 0.05, UTS_GOLD, 0.9); } };
    E(D, 0, 1.35, true); E(D - 5.5, -2.4, 1.2); E(D - 5.5, 2.4, 1.2);
    for (const q of [-2.6, 2.6]) man(30, D + 1.5, q, H, go, null, 1, { head: 'headcap', cap: [0.85, 0.1, 0.1], top: [0.95, 0.94, 0.9], low: [0.95, 0.93, 0.88] });
  } else if (sc === 'palki' || sc === 'hillpalki') {
    const gp = sc === 'palki'; bearers(0.62, 1.9, 1.45, 4); box(X, Y + 1.45 + bob, Z, H, 1.15, 0.12, 1.7, UTS_GOLD);
    if (gp) { canopy(0.52, 0.75, 1.57, 1.1, [0.1, 0.22, 0.55]); box(X, Y + 1.57 + bob, Z, H, 0.8, 0.2, 1.1, [0.95, 0.95, 0.92]); box(X, Y + 1.77 + bob, Z, H, 0.62, 0.16, 0.8, [0.95, 0.5, 0.08]); box(X, Y + 1.93 + bob, Z, H, 0.66, 0.03, 0.5, [0.1, 0.2, 0.6]); }   // the Guru Granth Sahib under its rumala
    else { box(X, Y + 1.57 + bob, Z, H, 0.95, 0.45, 0.9, UTS_RED); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.14, p = rel(a, 0.47), y = Y + 2.15 + bob + (0.42 - Math.abs(a)) * 0.75; solidBall(p[0], y - 0.12, p[1], 0.085, 0.11, 0.06, 0.98, 0.8, 0.32, 0.95, 0.05); } const p = rel(0, 0.1); putSolid(p[0], Y + 2.02 + bob, p[1], p[0], Y + 2.95 + bob, p[1], 0.4, 0.12, 8, 0.5, H, 0.85, 0.1, 0.15, 0.3, 0); garland(...[rel(-0.55, 0.5)].flatMap(q => [q[0], Y + 2.0, q[1]]), ...[rel(0.55, 0.5)].flatMap(q => [q[0], Y + 2.0, q[1]]), 10, 0.16); solidBall(X, Y + 3.0 + bob, Z, 0.12, 0.2, 0.12, 0.98, 0.8, 0.3, 0.95, 0.05); }   // the faces (mohras) of the goddess, in gold
    if (gp) for (let i = 0; i < 5; i++) { const bw = S[0] === 'bow', p = man(i, D + (bw ? 1.2 + (i >> 1) * 1.3 : 5.4), bw ? (i % 2 ? 2.7 : -2.7) : (i - 2) * 1.05, bw ? H + Math.PI * (i % 2 ? -0.5 : 0.5) : H, go, [0.5, 0.6], 1, { head: 'heads', cap: [0.95, 0.5, 0.06], top: [0.95, 0.55, 0.1], low: [0.95, 0.55, 0.1], skirt: 'robe', shawl: [0.1, 0.2, 0.55] }), x = p[0] + c * 0.3 + s * 0.3, z = p[1] - s * 0.3 + c * 0.3; rod([x, p[2] + 0.6, z], [x, p[2] + 2.7, z], 0.022, [0.75, 0.75, 0.78], 0.8); putSolid(x, p[2] + 2.42, z, x + c * 0.75, p[2] + 2.42 + Math.sin(time * 3 + i) * 0.04, z - s * 0.75, 0.26, 0.02, 2.2, 0.08, Math.PI / 2, 0.98, 0.55, 0.06, 0.4, 0); }   // the Panj Pyare with the Nishan Sahib
    else for (let i = 0; i < 4; i++) { const q = (i % 2 ? 1 : -1) * (S[0] === 'walk' ? 1.6 : 3.3), p = utsAt(L, D + 3.6 + (i >> 1) * 1.4, q); man(i + 5, D + 3.6 + (i >> 1) * 1.4, q, H, go, i < 2 ? [2.0, 2.0] : [1.3 + Math.sin(time * 9 + i) * 0.3, 1.3 - Math.sin(time * 9 + i) * 0.3], 1, { head: 'headcap', cap: [0.75, 0.12, 0.2], top: [0.62, 0.58, 0.52], low: [0.6, 0.56, 0.5] });
      if (i < 2) { let a = [p[0] + s * 0.3, p[2] + 1.6, p[1] + c * 0.3]; for (let j = 0; j < 5; j++) { const b = [a[0] + s * (j < 3 ? 0.3 : 0.1), a[1] + (j < 2 ? 0.2 : 0.32), a[2] + c * (j < 3 ? 0.3 : 0.1)]; putSolid(a[0], a[1], a[2], b[0], b[1], b[2], 0.02 + j * 0.016, 0.036 + j * 0.016, 8, 1, 0, 0.88, 0.86, 0.8, 0.95, 0.02); a = b; } } else utsDrum(p[0] + s * 0.4, p[2] + 1.0, p[1] + c * 0.4, H, 0.2, 0.5); }   // the long curved horns (ransingha) and drums of the hills
  } else if (sc === 'vel') {
    const y = Y + 0.02; bearers(0.5, 1.4, 1.4, 2); box(X, Y + 1.4 + bob, Z, H, 0.9, 0.16, 1.0, UTS_GOLD); mdlDyn('murugan', X, Y + 1.56 + bob, Z, H, 0, 0, [0.3, 0.29, 0.28], 0.75); { const p = rel(-0.45, 0); for (const e of [-1, 1]) void e; solidBall(p[0], Y + 3.35, p[1], 0.1, 0.24, 0.05, 0.98, 0.82, 0.35, 0.95, 0.06); rod([p[0], Y + 1.5, p[1]], [p[0], Y + 3.2, p[1]], 0.025, UTS_GOLD, 0.95); } void y;
    for (let i = 0; i < 6; i++) { const q = (i % 2 ? 1 : -1) * (1.7 + (i % 3) * 0.35), dd = D - 3.2 - i * 1.1, sw = go ? Math.sin(ph * 0.5 + i) * 0.12 : 0, p = man(i * 2, dd, q, H + sw, go, [2.7, 2.7], 1, { head: 'head', top: [0.72, 0.5, 0.34], low: [0.95, 0.62, 0.1] }), y0 = p[2] + 1.5, hx = Math.cos(H + sw), hz = -Math.sin(H + sw); let a = null;
      for (let j = 0; j <= 8; j++) { const an = j / 8 * Math.PI, b = [p[0] - hx * Math.cos(an) * 0.62, y0 + Math.sin(an) * 0.85, p[1] - hz * Math.cos(an) * 0.62]; if (a) rod(a, b, 0.03, j % 2 ? [0.95, 0.35, 0.1] : [0.98, 0.78, 0.2], 0.4); if (j && j < 8) solidBall(b[0], b[1] + 0.13, b[2], 0.055, 0.13, 0.03, 0.05, 0.45, 0.35, 0.8, 0.02); a = b; } rod([p[0] - hx * 0.62, y0, p[1] - hz * 0.62], [p[0] + hx * 0.62, y0, p[1] + hz * 0.62], 0.035, [0.5, 0.32, 0.16]); for (const e of [-1, 1]) solidBall(p[0] + hx * 0.62 * e, y0 - 0.18, p[1] + hz * 0.62 * e, 0.1, 0.11, 0.1, 0.8, 0.8, 0.82, 0.9, 0); }
  } else if (sc === 'ghat') {   // the lamp stands of the aarti, five priests, and rows of lit lamps
    for (let i = 0; i < 5; i++) { const q = (i - 2) * 1.7, p = man(i, L.len, q, H + Math.PI, 0, [2.2 + Math.sin(time * 2 + i * 0.2) * 0.3, 0.5], 1, { head: 'head', top: [0.95, 0.75, 0.2], low: [0.95, 0.93, 0.87], shawl: [0.85, 0.12, 0.15] }), a = time * 2, x = p[0] - c * 0.35 - s * 0.5 + c * Math.cos(a) * 0.2, z = p[1] + s * 0.35 - c * 0.5 - s * Math.cos(a) * 0.2, y = p[2] + 1.75 + Math.sin(a) * 0.2; putSolid(x, y - 0.1, z, x, y + 0.25, z, 0.12, 0.03, 8, 1, 0, 0.9, 0.65, 0.25, 0.9, 0.05); for (let j = 0; j < 3; j++) sprite(k++, x + Math.sin(j * 2.1) * 0.1, y + 0.1 + j * 0.1, z + Math.cos(j * 2.1) * 0.1, 0.07, 1, 0.65, 0.2, 2.4); }
  } else {   // a pavilion at the end of the way
    const W = sc === 'radhakrishna' || sc === 'wedding' ? 1.5 : 1.25; box(X, Y, Z, H, W * 2 + 0.8, 0.35, 2.4, [0.6, 0.12, 0.1]); canopy(W, 0.95, 0.35, 2.75, sc === 'bodhi' ? [0.9, 0.6, 0.12] : [0.85, 0.14, 0.12]);
    const put = (m, a, sz, col) => { const p = rel(a, 0.25); box(p[0], Y + 0.35, p[1], H, 0.85, 0.3, 0.8, UTS_GOLD); mdlDyn(m, p[0], Y + 0.65, p[1], face, 0, 0, col, sz); };
    if (sc === 'wedding') { put('meena', -0.62, 1.12, [0.12, 0.42, 0.26]); put('murugan' in MDL_ID && 'shiva' in MDL_ID ? 'shiva' : 'vishnu', 0.62, 1.12, [0.3, 0.29, 0.28]); }
    else if (sc === 'radhakrishna') { put('krishna', 0.55, 1.15, MF_MARBLE); put('radha', -0.55, 1.1, MF_MARBLE); }
    else if (sc === 'durga') { put('durga', 0, 1.3, [0.95, 0.72, 0.28]); }
    else if (sc === 'bodhi') { put('buddha', 0, 1.5, [0.95, 0.72, 0.28]); const p = rel(0, 3.6), y = utsFloor(p[0], p[1]); putSolid(p[0], y, p[1], p[0], y + 4.2, p[1], 0.5, 0.35, 7, 1, 0, 0.42, 0.34, 0.26, 0.1, 0); for (const [a, d, u, w] of [[0, 3.8, 5.4, 2.6], [-2.1, 3.2, 4.8, 1.7], [2.1, 3.4, 4.9, 1.8], [0.4, 5, 6.4, 1.8]]) { const q = rel(a, d); solidBall(q[0], Y + u, q[1], w, w * 0.7, w, 0.16, 0.36, 0.14, 0.1, 0); } }
    else { const sw = S[0] === 'beat' && A.on ? Math.sin((A.bt - 2) / UTS_BEAT * Math.PI) * 0.22 : Math.sin(time * 0.9) * 0.05, p = rel(0, -0.1), q = [p[0] + c * Math.sin(sw) * 1.5, Y + 0.95 + (1 - Math.cos(sw)) * 1.5, p[1] - s * Math.sin(sw) * 1.5]; for (const e of [-0.5, 0.5]) { const a = rel(e, -0.1); rod([a[0], Y + 3.0, a[1]], [q[0] + c * e, q[1], q[2] - s * e], 0.02, UTS_GOLD, 0.9); } box(q[0], q[1] - 0.1, q[2], H, 1.15, 0.12, 0.7, UTS_GOLD); box(q[0], q[1] + 0.02, q[2], H, 1.0, 0.1, 0.55, [0.95, 0.75, 0.1]); mdlDyn('krishna', q[0], q[1] + 0.12, q[2], face, 0, 0, MF_BLACK, 0.5); }
    for (let i = 0; i < 6; i++) { const p = rel((i - 2.5) * 0.5, -1.35); sprite(k++, p[0], Y + 0.45, p[1], 0.06, 1, 0.62, 0.18, 2); }
  }
  // ---- the people: along both sides, behind the procession, and the drummers ----
  const n = Math.floor(L.len / 4.4), moved = S[0] === 'walk' || S[0] === 'pull';
  for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const d = 3 + i * 4.4 + (e > 0 ? 1.6 : 0), q = e * (L.half + 0.5 + (i * 7 % 3) * 0.35), p = utsAt(L, d, q); if (Math.hypot(p[0] - g.px, p[1] - g.pz) < 1.1 || (sc === 'rath' && d < D + 6 && Math.abs(q) < 6.4)) continue; if (solidPeak(p[0], p[1]) > p[2] + 1 || waterAt(p[0], p[1])) continue;
    const near = Math.abs(d - (mv ? D : L.len)) < 14, cl = near && (i + (e > 0)) % 3; man(i * 2 + (e > 0 ? 1 : 0), d, q, cl ? Math.atan2(X - p[0], Z - p[1]) : H - e * Math.PI / 2, 0, cl === 1 ? [2.4 + Math.sin(time * 3 + i) * 0.15, 2.4 - Math.sin(time * 3 + i) * 0.15] : cl ? [1.25, 1.25] : null, i % 5 === 4 ? 0.68 : 1); if (U.lit && U.lit(A, i)) utsCandle(C.K, p, cl ? Math.atan2(X - p[0], Z - p[1]) : H - e * Math.PI / 2, i % 5 === 4 ? 0.68 : 1, true, time); }
  if (mv && sc !== 'rath' && sc !== 'howdah') for (let i = 0; i < 8; i++) { const d = D - (sc === 'vel' ? 11 : 6) - (i >> 1) * 1.5, q = i % 2 ? 0.9 : -0.9; if (d < -8) continue; const p = utsAt(L, d, q); if (Math.hypot(p[0] - g.px, p[1] - g.pz) < 1 || solidPeak(p[0], p[1]) > p[2] + 1) continue; man(i + 3, d, q, H, go, i % 3 && !(U.lit && U.lit(A, i)) ? null : [1.2, 1.2]); if (U.lit && U.lit(A, i)) utsCandle(C.K, p, H, 1, true, time); }
  if (sc !== 'bodhi' && sc !== 'hillpalki' && sc !== 'ghat' && !U.quiet && !U.band) for (let i = 0; i < 2; i++) { const q = (i ? 1 : -1) * (L.half - 1.3), d = mv ? D + (sc === 'rath' ? 8.5 : 7) : L.len - 2.8, p = utsAt(L, d, q), hit = Math.sin(time * (beatOn ? 4.2 : 7) + i * 1.6) * 0.35; man(i * 2 + 40, d, q, mv ? H : H + Math.PI * 0.75 * (i ? -1 : 1), moved ? go : 0, [1.1 + hit, 1.1 - hit], 1, { head: 'headcap', cap: [0.9, 0.2, 0.1], top: [0.97, 0.95, 0.9], low: [0.96, 0.94, 0.88] }); const h = mv ? H : H + Math.PI * 0.75 * (i ? -1 : 1); utsDrum(p[0] + Math.sin(h) * 0.36, p[2] + 0.95, p[1] + Math.cos(h) * 0.36, h, 0.22, 0.6); }
  // ---- the step's own things ----
  if (S[0] === 'give') for (const q of A.spots) {
    const it = S[4].item, h = Math.atan2(g.px - q.x, g.pz - q.z), i = A.spots.indexOf(q), x = q.x, z = q.z, y = q.y, up = U.plus ? utsItem2(C, q, it, i, h) : 0;
    if (up) { if (!q.got) orbAt(k++, x, y + up + Math.sin(time * 3 + i) * 0.1, z, 0.18, 4, [1, 0.6, 0.1], 1.4); continue; }
    if (it === 'diya') {   // five clay lamps on a low bench, clear of the grass
      box(x, y - 0.1, z, H, 0.4, 0.6, 2.5, [0.62, 0.5, 0.38]);
      for (let j = -2; j <= 2; j++) { const a = x + s * j * 0.52, b = z + c * j * 0.52; putSolid(a, y + 0.5, b, a, y + 0.58, b, 0.07, 0.12, 8, 1, 0, 0.72, 0.36, 0.18, 0.2, 0); if (q.got) sprite(k++, a, y + 0.67 + Math.sin(time * 9 + j * 2 + i) * 0.008, b, 0.065, 1, 0.6, 0.15, 2); }
    } else if (it === 'torch') {
      rod([x, y, z], [x, y + 1.35, z], 0.04, [0.45, 0.3, 0.16]); putSolid(x, y + 1.35, z, x, y + 1.47, z, 0.1, 0.17, 8, 1, 0, 0.72, 0.36, 0.18, 0.2, 0); if (q.got) sprite(k++, x, y + 1.63, z, 0.22, 1, 0.6, 0.15, 3);
    } else if (it === 'plate') {   // one row, all alike, on the ground
      const fh = H - q.side * Math.PI / 2; for (const o of [-1.05, 0, 1.05]) { const px = x + s * o, pz = z + c * o, P = utsWho(i * 3 + Math.round(o) + 1, U), py = utsFloor(px, pz), a = px + Math.sin(fh) * 0.62, b = pz + Math.cos(fh) * 0.62, full = q.got || o && i < 2; utsSit(P, px, py, pz, fh, P.head === 'headw');
        putSolid(a, py + 0.26, b, a, py + 0.29, b, 0.19, 0.2, 10, 1, 0, 0.82, 0.82, 0.85, 0.9, 0); putSolid(a, py, b, a, py + 0.26, b, 0.17, 0.17, 10, 1, 0, 0.5, 0.36, 0.2, 0.1, 0); if (full) { solidBall(a - 0.07, py + 0.31, b, 0.065, 0.03, 0.065, 0.9, 0.65, 0.2, 0.2, 0); solidBall(a + 0.07, py + 0.31, b + 0.03, 0.055, 0.03, 0.055, 0.45, 0.6, 0.2, 0.2, 0); solidBall(a, py + 0.3, b - 0.08, 0.075, 0.015, 0.06, 0.88, 0.72, 0.48, 0.1, 0); } }
    } else {
      const kid = S[4].kids, sz = kid ? 0.66 : 1; person(utsWho(i * 2 + 1 + (i % 2), U), x, y, z, h, 0, 0, sz, 0, time, q.got ? [1.5, 1.5] : [1.1, 1.1]); const a = x + Math.sin(h) * 0.5 * sz, b = z + Math.cos(h) * 0.5 * sz, v = y + 1.02 * sz;
      if (it === 'pot') { putSolid(a, v, b, a, v + 0.15, b, 0.07, 0.085, 8, 1, 0, 0.8, 0.5, 0.25, 0.8, 0); if (q.got) putSolid(a, v + 0.14, b, a, v + 0.155, b, 0.075, 0.075, 8, 1, 0, kid ? 0.98 : 0.7, kid ? 0.96 : 0.85, kid ? 0.85 : 0.95, 0.5, 0); }
      else { putSolid(a, v, b, a, v + 0.1, b, 0.12, 0.18, 10, 1, 0, 0.7, 0.5, 0.25, 0.1, 0); if (q.got) for (let j = 0; j < 5; j++) orbAt(k++, a + Math.sin(j * 1.26) * 0.09, v + 0.13, b + Math.cos(j * 1.26) * 0.09, 0.07, 4, j % 2 ? [1, 0.55, 0.05] : [0.95, 0.2, 0.25], 0.4); }
    }
    if (!q.got) orbAt(k++, x, y + (it === 'diya' ? 1.1 : it === 'plate' ? 1.5 : S[4].kids ? 1.75 : 2.3) + Math.sin(time * 3 + i) * 0.1, z, 0.18, 4, [1, 0.6, 0.1], 1.4);
  }
  if ((S[0] === 'bow' || S[0] === 'beat' || S[0] === 'pull') && !A.on) { const p = utsAt(L, utsFront(A), S[0] === 'pull' ? 1.26 : 0); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + time * 0.4; orbAt(k++, p[0] + Math.sin(a) * 0.9, p[2] + 0.08, p[1] + Math.cos(a) * 0.9, 0.08, 4, i % 2 ? [1, 0.55, 0.05] : [1, 0.82, 0.1], 0.9); } }
  if (beatOn) { const R = 0.9 + 3.6 * (1 - A.phase); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832 + time * 0.3; sprite(k++, g.px + Math.cos(a) * R, g.py - 1.0, g.pz + Math.sin(a) * R, 0.1, 1, 0.6, 0.15, 1.8); } for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832; sprite(k++, g.px + Math.cos(a) * 0.9, g.py - 1.1, g.pz + Math.sin(a) * 0.9, 0.06, 1, 0.85, 0.35, 1); } }
  if (S[4].pot && g.state === 'walking' && !(typeof eye !== 'undefined' && eye.now) && typeof headAt === 'function') { const a = headAt(g, 0, 0.29, -0.01), b = headAt(g, 0, 0.47, -0.01); putSolid(a[0], a[1], a[2], b[0], b[1], b[2], 0.09, 0.11, 3, 0.8, 0, 0.85, 0.85, 0.88, 0.9, 0); }   // your pot of milk
  if (env.night > 0.2 && sc !== 'paschal') for (let i = 0; i < Math.floor(L.len / 3); i++) for (const e of [-1, 1]) { const p = utsAt(L, 2 + i * 3, e * (L.half + 0.1)); sprite(k++, p[0], p[2] + 0.3, p[1], 0.07, 1, 0.6, 0.15, 2.2); }
  return k;
}
// everyone's head is covered at a gurdwara: a chunni over the hair
function utsVeil(x, y, z, h, s, c) { const f = Math.sin(h) * s, e = Math.cos(h) * s; solidBall(x - f * 0.03, y + 1.715 * s, z - e * 0.03, 0.125 * s, 0.115 * s, 0.125 * s, c[0], c[1], c[2], 0.1, 0); putSolid(x - f * 0.07, y + 1.68 * s, z - e * 0.07, x - f * 0.12, y + 1.3 * s, z - e * 0.12, 0.115 * s, 0.15 * s, 2.6, 0.6, 0, c[0], c[1], c[2], 0.1, 0); }
// sitting cross-legged on the ground, hands in the lap
function utsSit(P, x, y, z, h, veil) {
  const f = Math.sin(h), e = Math.cos(h), b = y - 0.8, at = (n, a, u, d, pitch, roll, c) => mdlDyn(n, x + e * a + f * d, b + u, z - f * a + e * d, h, pitch, roll, c, 1);
  at('torso', 0, 0, 0, 0, 0, P.top); at(P.head, 0, 1.5, 0.01, 0, 0, P.cap || P.top); if (P.shawl) at('shawl', 0, 0, 0, 0, 0, P.shawl);
  for (const l of [-1, 1]) { at('arm', l * 0.215, 1.385, 0, 0.75, l * 0.1, P.top); putSolid(x + e * l * 0.1, y + 0.13, z - f * l * 0.1, x + e * l * 0.4 + f * 0.3, y + 0.12, z - f * l * 0.4 + e * 0.3, 0.12, 0.09, 2.4, 1, 0, P.low[0], P.low[1], P.low[2], 0.1, 0); }
  if (veil) utsVeil(x, b, z, h, 1, P.shawl || P.top);
}
// a barrel drum slung across the body, h: which way the drummer faces
function utsDrum(x, y, z, h, r, w) { const a = Math.cos(h) * w / 2, b = -Math.sin(h) * w / 2; putSolid(x - a, y, z - b, x + a, y, z + b, r, r, 8, 1, 0, 0.55, 0.26, 0.12, 0.3, 0); for (const e of [-1, 1]) putSolid(x + a * e, y, z + b * e, x + a * e * 1.06, y, z + b * e * 1.06, r * 0.98, r * 0.96, 8, 1, 0, 0.94, 0.9, 0.8, 0.2, 0); }
