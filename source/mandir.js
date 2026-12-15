// ---- inside the temples: walk up to the door (E), leave your shoes, ring the bell, make an offering, light a diya, take
// darshan of the form that is really worshipped there, walk round the sanctum keeping it on your right, receive prasad,
// and join the aarti at its hour. Gurdwaras: cover your head, wash your feet, bow before the Guru Granth Sahib, listen to
// the kirtan, karah prasad and langar. Buddhist halls: a butter lamp, flowers, a while in silence, the walk round.
// The rooms are drawn only while you are in one, deep under the temple itself (so the map, the compass and the place stay
// right), and the light in there is the warm light of oil lamps whatever the hour outside. DOM-free except the arrival card.
// What each sanctum holds was checked against the temple boards, state tourism and Wikipedia (the src of each entry); where
// sources differ the game says only what they agree on. Never at home: the home ground has no temple to enter. ----

// f: the form in the sanctum · s: the room's style · who: whom you see · t: what is real about it · o: what you offer
// src: where it was checked. Shiva lingams get Nandi in the hall unless nandi: 0
const MANDIR = {
  'Somnath': { f: 'linga', s: 'nagara', who: 'Shiva as Somnath, the first of the twelve Jyotirlingas', t: ['The temple stands on the shore of the Arabian Sea; the present one was rebuilt and opened in 1951.'], src: 'Gujarat Tourism, Wikipedia' },
  'Mallikarjuna': { f: 'linga', s: 'dravida', who: 'Shiva as Mallikarjuna, one of the twelve Jyotirlingas', t: ['Here a Jyotirlinga and a Shakti Peetha, the goddess Bhramaramba, share one temple on the Srisailam hill.'], src: 'Andhra Pradesh Tourism, Wikipedia' },
  'Mahakaleshwar': { f: 'linga', s: 'nagara', bhasma: 1, who: 'Shiva as Mahakal, one of the twelve Jyotirlingas', t: ['The only one of the twelve Jyotirlingas that faces south (dakshinamukhi).', 'The Bhasma Aarti, with sacred ash, is held before dawn, from about 4 to 6 in the morning.'], src: 'MP Tourism, Wikipedia' },
  'Omkareshwar': { f: 'linga', s: 'nagara', small: 1, who: 'Shiva as Omkareshwar, one of the twelve Jyotirlingas', t: ['The temple stands on Mandhata island in the Narmada, an island said to be shaped like the syllable Om.'], src: 'MP Tourism, Wikipedia' },
  'Kedarnath': { f: 'kedar', s: 'hill', nandi: 1, touch: 1, who: 'Shiva as Kedarnath, one of the twelve Jyotirlingas', o: 'Touch the rock and rub it with ghee',
    t: ['Not a round lingam but a rough three-sided rock, said to be the hump of Shiva, who took the form of a bull to hide from the Pandavas.', 'Pilgrims rub it with ghee. Snow closes the temple in winter; it opens again in spring.'], src: 'Wikipedia, Art of Living' },
  'Bhimashankar': { f: 'linga', s: 'nagara', dark: 1, who: 'Shiva as Bhimashankar, one of the twelve Jyotirlingas', t: ['In the forests of the Sahyadri hills, where the Bhima river begins.'], src: 'Maharashtra Tourism, Wikipedia' },
  'Kashi Vishwanath': { f: 'linga', s: 'gold', small: 1, who: 'Shiva as Vishwanath, Lord of the Universe, one of the twelve Jyotirlingas', t: ['The gold on its spire was given by Maharaja Ranjit Singh in 1835.', 'Phones are not allowed inside the real temple.'], src: 'UP Tourism, Wikipedia' },
  'Trimbakeshwar': { f: 'trimbak', s: 'nagara', dark: 1, who: 'Shiva as Trimbakeshwar, one of the twelve Jyotirlingas', t: ['In a hollow in the lingam are three small lingas for Brahma, Vishnu and Shiva: the Three Lords of its name.', 'The Godavari begins on the Brahmagiri hill above.'], src: 'Maharashtra Tourism, Outlook Traveller' },
  'Vaidyanath': { f: 'linga', s: 'nagara', who: 'Shiva as Baba Baidyanath, one of the twelve Jyotirlingas', t: ['In the month of Shravan, kanwariyas carry Ganga water on foot from Sultanganj, about 105 km, to pour on the lingam.'], src: 'Jharkhand Tourism, Wikipedia' },
  'Nageshwar': { f: 'linga', s: 'nagara', who: 'Shiva as Nageshwar, one of the twelve Jyotirlingas', t: ['Near Dwarka on the coast of Gujarat; a tall statue of Shiva sits in the garden outside.'], src: 'Gujarat Tourism, Wikipedia' },
  'Rameshwaram': { f: 'rama', s: 'dravida', who: 'Shiva as Ramanathaswamy, one of the twelve Jyotirlingas', o: 'Offer water and bel leaves to both lingams',
    t: ['Two lingams: the Ramalingam that Sita made of sand, and the Vishwalingam that Hanuman brought from Kailash.', 'Rama asked that Hanuman\'s lingam be worshipped first, and it still is.'], src: 'Tamil Nadu Tourism, Incredible India' },
  'Grishneshwar': { f: 'linga', s: 'nagara', red: 1, touch: 1, who: 'Shiva as Grishneshwar, one of the twelve Jyotirlingas', t: ['Men take off their shirts to enter the sanctum, and here you may touch the lingam with your own hands.'], src: 'Incredible India' },
  'Bhojpur Temple': { f: 'bhojpur', s: 'nagara', big: 1, who: 'Shiva at the Bhojeshwar temple', t: ['The lingam is about 2.3 m tall and 5.4 m round, on a tall stepped platform: one of the largest in India.', 'Begun in the 11th century under King Bhoja and never finished.'], src: 'UNESCO tentative list, Wikipedia' },
  'Lingaraj Temple': { f: 'lingaraj', s: 'kalinga', who: 'Harihara: Shiva and Vishnu as one', o: 'Offer bel leaves (for Shiva) and tulsi (for Vishnu)',
    t: ['An uncarved granite block about 2.5 m across, rising only some 20 cm from the floor, and self-made (swayambhu).', 'It is worshipped as Shiva and Vishnu together, so it gets both bel leaves and tulsi.'], src: 'Incredible India, Wikipedia' },
  'Srikalahasti Temple': { f: 'linga', s: 'dravida', white: 1, flicker: 1, who: 'Shiva as the Vayu linga, the element air', t: ['A lamp beside the lingam is said to flicker day and night, though no breeze reaches the sanctum; the lamps round it stay still.'], src: 'Wikipedia, Times of India' },
  'Kapaleeshwarar Temple': { f: 'linga', s: 'dravida', who: 'Shiva as Kapaleeshwarar', t: ['Mylapore takes its name from the peacock (mayil): Parvati is said to have worshipped Shiva here in that form.'], src: 'Tamil Nadu Tourism, Wikipedia' },
  'Basukinath Temple': { f: 'linga', s: 'nagara', who: 'Shiva as Basukinath', t: ['Pilgrims who go to Baidyanath at Deoghar often come on here as well.'], src: 'Jharkhand Tourism' },
  'Siddhanath Temple': { f: 'linga', s: 'nagara', who: 'Shiva as Siddhanath', t: [], src: 'MP Tourism' },
  'Mamleshwar Temple': { f: 'linga', s: 'nagara', who: 'Shiva as Mamleshwar', t: ['On the south bank of the Narmada facing Omkareshwar; many count the two together as the Jyotirlinga.'], src: 'MP Tourism, Wikipedia' },
  'Daksha Mahadev Temple': { f: 'linga', s: 'nagara', who: 'Shiva as Daksheshwar Mahadev', t: ['At Kankhal, where the story says Sati gave up her life at her father Daksha\'s sacrifice.'], src: 'Uttarakhand Tourism' },
  'Mukteshwar': { f: 'linga', s: 'hill', who: 'Shiva at Mukteshwar', t: [], src: 'Uttarakhand Tourism' },
  'Shankaracharya Temple': { f: 'linga', s: 'hill', who: 'Shiva at the Shankaracharya temple', t: ['On a hill above Dal Lake; Adi Shankaracharya is said to have meditated here.'], src: 'J&K Tourism' },
  'Neelkanth Mahadev Temple': { f: 'linga', s: 'nagara', touch: 1, who: 'Shiva as Neelkanth, the blue-throated', t: [], src: 'Rajasthan Tourism' },
  'Murudeshwar': { f: 'linga', s: 'dravida', who: 'Shiva at Murudeshwar', t: ['A giant seated Shiva, among the tallest in the world, looks out to sea from the hill.'], src: 'Karnataka Tourism' },
  'Pattadakal': { f: 'linga', s: 'rock', who: 'Shiva at the Virupaksha temple', t: ['Built about 745 by Queen Lokamahadevi; it is still a living temple, inside a World Heritage group.'], src: 'UNESCO, ASI' },
  'Kailasa Temple': { f: 'linga', s: 'rock', who: 'The lingam at the heart of the Kailasa', t: ['The whole temple was carved downward out of one basalt cliff in the 8th century, under the Rashtrakuta king Krishna I.'], src: 'UNESCO, ASI' },
  'Dhyanalinga': { f: 'dhyana', s: 'dome', nandi: 0, who: 'The Dhyanalinga, a place for silence', o: '',
    t: ['A black granite linga 13 ft 9 in (about 4.2 m) tall, on a base shaped as a seven-coiled serpent.', 'Water drips onto it from a copper dome above. No rituals here: only silence.'], src: 'Isha Foundation' },
  // the Devi
  'Vaishno Devi': { f: 'pindi3', s: 'cave', who: 'Mata Vaishno Devi, as three natural rock forms (pindis)', o: 'Offer a red chunri and a coconut',
    t: ['Maha Kali (dark, on the right), Maha Lakshmi (in the middle) and Maha Saraswati (whitish, on the left): rock, not carved statues.', 'The way in is a long climb from Katra, and then the cave.'], src: 'Shri Mata Vaishno Devi Shrine Board' },
  'Kamakhya Temple': { f: 'kamakhya', s: 'cave', who: 'Maa Kamakhya', o: 'Offer red hibiscus and a red cloth',
    t: ['No statue: down in the sanctum, below the ground, is a cleft in the rock kept wet by a spring. It is worshipped as the goddess herself.', 'Devotees touch the spring water to their heads.'], src: 'Wikipedia, The Hans India' },
  // Puri
  'Jagannath Temple Puri': { f: 'jagannath', s: 'kalinga', wide: 1, who: 'Jagannath with his brother Balabhadra and sister Subhadra', o: 'Offer tulsi and flowers', prasad: 'Mahaprasad from the temple kitchen',
    t: ['Jagannath (dark), Balabhadra (white) and Subhadra (yellow) sit on the jewelled platform, the Ratna Singhasana, with the Sudarshana pillar.', 'The wooden forms are carved anew in the Nabakalebara; the last was in 2015.', 'Only Hindus may enter the real temple, and phones are not allowed.'], src: 'Odisha government, Wikipedia' },
  'Gundicha Temple': { f: 'gundicha', s: 'kalinga', wide: 1, who: 'The empty jewelled platform of Gundicha', o: 'Offer flowers',
    t: ['The deities come here from Puri in the Rath Yatra and stay about a week; the rest of the year the platform is empty, as you see it.'], src: 'Odisha Tourism' },
  // Ganesha
  'Siddhivinayak Temple': { f: 'ganesh', trunk: 1, s: 'marble', who: 'Shri Siddhivinayak, Ganesha', o: 'Offer durva grass and modaks',
    t: ['Carved from one black stone, about 2.5 ft, with his trunk turned to his right, which is rarer; Riddhi and Siddhi stand on either side.'], src: 'Incredible India' },
  'Pali Ballaleshwar': { f: 'ganesh', s: 'nagara', who: 'Ballaleshwar, one of the eight Ashtavinayak Ganeshas', o: 'Offer durva grass and modaks',
    t: ['He sits facing east with his trunk to his left, diamonds in his eyes and navel; at sunrise the light falls straight on him.'], src: 'Maharashtra Tourism, Incredible India' },
  'Mahad Varadvinayak': { f: 'ganesh', s: 'nagara', nanda: 1, who: 'Varadvinayak, one of the eight Ashtavinayak Ganeshas', o: 'Offer durva grass and modaks',
    t: ['The image is said to have been found in the lake beside the temple in 1690; his trunk turns to his left.', 'An oil lamp, the Nandadeep, is said to have burned here without a break since 1892.'], src: 'Maharashtra Tourism, Wikipedia' },
  'Trinetra Ganesh Temple': { f: 'ganesh', s: 'rock', eye3: 1, who: 'Trinetra Ganesh, Ganesha with three eyes', o: 'Offer durva grass and modaks',
    t: ['Families post him the first invitation to a wedding, addressed simply to Shri Trinetra Ganesh Ji, Ranthambore Fort; the priests read the letters to him.'], src: 'Outlook Traveller, Wikipedia' },
  'Manakula Vinayagar Temple': { f: 'ganesh', s: 'dravida', who: 'Manakula Vinayagar, Ganesha of Puducherry', o: 'Offer durva grass and modaks', t: [], src: 'Puducherry Tourism' },
  // the Buddha
  'Bodh Gaya': { f: 'buddha', s: 'vihara', who: 'The Buddha, touching the earth to witness his awakening', o: 'Offer flowers',
    t: ['A gilded seated Buddha of about the 10th century, the right hand touching the earth (bhumisparsha), the moment he overcame Mara.', 'The Bodhi tree, where he sat, grows just behind the temple.'], src: 'Wikipedia, Lonely Planet, UNESCO' },
  'Wat Thai Buddhagaya': { f: 'buddha', s: 'thai', who: 'The Buddha in a Thai temple', o: 'Offer flowers', t: ['Built by Thailand in the 1950s in the style of its own temples.'], src: 'Bihar Tourism' },
  // the Sikh gurdwaras
  'Golden Temple': { f: 'granth', s: 'gold', night: 1, who: 'The Guru Granth Sahib in the Harmandir Sahib',
    t: ['Each morning the Guru Granth Sahib is carried in a palki from the Akal Takht; late at night it is carried back to rest (Sukhasan).', 'Kirtan is sung all day, and the langar feeds tens of thousands of people every day, free.'], src: 'SGPC, Wikipedia, Lonely Planet' },
  'Tarn Taran Sahib': { f: 'granth', s: 'marble', who: 'The Guru Granth Sahib at Tarn Taran', t: ['Its sarovar, the holy pool, is among the largest of any gurdwara.'], src: 'Punjab Tourism' },
  'Gurudwara Bangla Sahib': { f: 'granth', s: 'marble', who: 'The Guru Granth Sahib at Bangla Sahib', t: ['Guru Har Krishan cared for the sick of Delhi here in an epidemic in 1664; people still take the sarovar\'s water home.'], src: 'Delhi Tourism, Wikipedia' },
  'Manikaran Sahib': { f: 'granth', s: 'marble', who: 'The Guru Granth Sahib at Manikaran', t: ['The rice for the langar is cooked in the hot springs.'], src: 'Himachal Tourism' },
  'Hemkund Sahib': { f: 'granth', s: 'marble', cold: 1, who: 'The Guru Granth Sahib at Hemkund', t: ['At about 4,600 m beside a glacial lake; the path is open only in summer, about June to October.'], src: 'Uttarakhand Tourism' },
};
const MD_GROUP = f => f === 'place' ? 'place' : f === 'granth' ? 'sikh' : f === 'jina' ? 'jain' : f === 'buddha' ? 'buddhist' : f === 'dhyana' ? 'dhyana' : 'hindu';
const MD_SHIVA = { linga: 1, kedar: 1, trimbak: 1, bhojpur: 1, lingaraj: 1, rama: 1, dhyana: 1 };
// the steps of a visit, by bit (saved in the logbook): [key, icon, words]; which a temple has depends on its group and form
const MD_STEP = { bell: 1, offer: 2, diya: 4, darshan: 8, round: 16, prasad: 32, aarti: 64, head: 128, feet: 256, kirtan: 512, langar: 1024,
  see0: 2048, see1: 4096, see2: 8192, see3: 16384, find: 32768, ask: 65536,   // these six: the famous places of andar.js
  shoes: 131072, bow: 262144, bless: 524288 };   // shoes off, the bow and the blessing (aadar.js)
function mdSteps(D) {
  const g = MD_GROUP(D.f);
  if (g === 'place') return D.see.map((s, i) => 'see' + i).concat(['find', 'ask']);
  if (g === 'sikh') return ['shoes', 'head', 'feet', 'darshan', 'bless', 'kirtan', 'prasad', 'langar', 'round'];
  if (g === 'buddhist') return ['shoes', 'diya', 'offer', 'bow', 'darshan', 'round'];
  if (g === 'jain') return ['shoes', 'bell', 'offer', 'diya', 'bow', 'darshan', 'bless', 'round', 'aarti'];
  if (g === 'dhyana') return ['shoes', 'darshan'];
  const L = ['shoes', 'bell', 'offer', 'diya', 'bow', 'darshan', 'bless', 'prasad', 'round', 'aarti'];
  return D.s === 'cave' ? L.filter(k => k !== 'round' && k !== 'diya') : L;
}
function mdWords(D, k) {
  const g = MD_GROUP(D.f), sh = MD_SHIVA[D.f];
  if (g === 'place') { const i = /^see\d$/.test(k) ? +k[3] : -1; return i >= 0 ? ['👁', 'See ' + D.see[i][1]] : k === 'find' ? ['✨', 'Find the hidden treasure'] : ['🧑‍🏫', 'Answer the guide\'s question']; }
  if (k === 'bless') return mdBlessOf(D);
  return ({
    shoes: ['👟', 'Leave your shoes at the door'],
    bow: ['🙇', g === 'buddhist' ? 'Bow three times' : g === 'jain' ? 'Bow to the Jina' : 'Bow down (pranam)'],
    bell: ['🔔', 'Ring the temple bell'],
    offer: ['🌼', D.o || (g === 'buddhist' ? 'Offer flowers' : g === 'jain' ? 'Offer rice' : sh ? 'Offer water and bel leaves' : 'Offer flowers')],
    diya: ['🪔', g === 'buddhist' ? 'Light a butter lamp' : 'Light a diya'],
    darshan: g === 'sikh' ? ['🙏', 'Bow before the Guru Granth Sahib (matha tek)'] : g === 'buddhist' || g === 'dhyana' ? ['🧘', 'Sit a while in silence'] : ['🙏', 'Take darshan'],
    round: ['🔄', g === 'sikh' ? 'Walk round, keeping it on your right' : 'Walk round the sanctum, keeping it on your right'],
    prasad: ['🍬', g === 'sikh' ? 'Receive karah prasad' : D.prasad || 'Receive prasad'],
    aarti: ['🪔', D.bhasma ? 'Join an aarti (the Bhasma Aarti at 4:00, or 6:00 and 18:30)' : 'Join the aarti (at 6:00 and 18:30)'],
    head: ['🧣', 'Cover your head'], feet: ['💧', 'Wash your feet at the door'], kirtan: ['🎶', 'Sit and listen to the kirtan'], langar: ['🍛', 'Eat in the langar'],
  })[k];
}
// the rooms' colours: walls, floor, pillars, ceiling, the sanctum, the door frame (silver, brass or gold)
const MD_STYLE = {
  nagara: { wall: [0.8, 0.7, 0.56], floor: [0.88, 0.86, 0.82], pil: [0.76, 0.64, 0.5], ceil: [0.6, 0.5, 0.4], inner: [0.32, 0.28, 0.25], frame: [0.8, 0.8, 0.82], rug: [0.6, 0.1, 0.08] },
  dravida: { wall: [0.44, 0.42, 0.38], floor: [0.36, 0.34, 0.31], pil: [0.48, 0.45, 0.4], ceil: [0.3, 0.28, 0.25], inner: [0.19, 0.18, 0.17], frame: [0.88, 0.66, 0.3], rug: [0.55, 0.12, 0.1] },
  hill: { wall: [0.56, 0.55, 0.53], floor: [0.5, 0.49, 0.47], pil: [0.42, 0.28, 0.16], ceil: [0.36, 0.24, 0.14], inner: [0.26, 0.25, 0.24], frame: [0.8, 0.8, 0.82], rug: [0.6, 0.1, 0.08] },
  kalinga: { wall: [0.62, 0.47, 0.36], floor: [0.5, 0.41, 0.33], pil: [0.58, 0.44, 0.34], ceil: [0.38, 0.29, 0.23], inner: [0.22, 0.17, 0.14], frame: [0.88, 0.68, 0.3], rug: [0.6, 0.1, 0.08] },
  marble: { wall: [0.94, 0.93, 0.9], floor: [0.95, 0.94, 0.92], pil: [0.92, 0.9, 0.86], ceil: [0.92, 0.86, 0.7], inner: [0.86, 0.8, 0.66], frame: [0.95, 0.75, 0.3], rug: [0.62, 0.12, 0.1] },
  gold: { wall: [0.92, 0.72, 0.32], floor: [0.95, 0.94, 0.92], pil: [0.95, 0.76, 0.34], ceil: [0.9, 0.7, 0.3], inner: [0.85, 0.62, 0.26], frame: [1, 0.8, 0.35], rug: [0.62, 0.12, 0.1] },
  rock: { wall: [0.38, 0.35, 0.32], floor: [0.4, 0.37, 0.33], pil: [0.42, 0.38, 0.34], ceil: [0.33, 0.3, 0.27], inner: [0.24, 0.22, 0.2], frame: [0.85, 0.66, 0.32], rug: [0.6, 0.1, 0.08] },
  cave: { wall: [0.44, 0.4, 0.35], floor: [0.46, 0.43, 0.38], pil: [0.42, 0.38, 0.33], ceil: [0.36, 0.33, 0.29], inner: [0.3, 0.27, 0.24], frame: [0.82, 0.82, 0.85], rug: [0.62, 0.1, 0.08] },
  vihara: { wall: [0.6, 0.55, 0.48], floor: [0.62, 0.58, 0.52], pil: [0.58, 0.52, 0.45], ceil: [0.45, 0.4, 0.34], inner: [0.4, 0.35, 0.3], frame: [0.95, 0.75, 0.3], rug: [0.7, 0.45, 0.1] },
  thai: { wall: [0.94, 0.92, 0.88], floor: [0.62, 0.16, 0.12], pil: [0.72, 0.14, 0.1], ceil: [0.6, 0.12, 0.1], inner: [0.95, 0.75, 0.3], frame: [0.98, 0.78, 0.32], rug: [0.7, 0.15, 0.1] },
  dome: { wall: [0.2, 0.18, 0.17], floor: [0.28, 0.26, 0.24], pil: [0.25, 0.22, 0.2], ceil: [0.24, 0.21, 0.19], inner: [0.2, 0.18, 0.17], frame: [0.75, 0.42, 0.2], rug: [0.3, 0.26, 0.22] },
};
const MD_DEEP = 70, MD_DOOR = 48, MD_BODY = 0.35;

const MD = { in: false, i: -1, P: null, D: null, R: null, O: [0, 0, 0], back: null, t: 0, hint: '', near: '', view: 0, viewK: '', bellT: 0, lit: 0, offered: 0, blessed: false, hold: 0, holdK: '', holdT: 0, holdX: 0, holdZ: 0, holdH: 0, holdSkip: false,
  aarti: { on: false, n: 0, beat: 0, hit: -1, miss: 0 }, round: { a: NaN, sum: 0 }, kirtan: 0, then: [], mem: null, card: null, cardSig: '', el: null, lx: 0, lz: 0, said: '', saidT: 0 };

// the place's own entry, or null: never at home
function mdFor(P) {
  if (!P || P.home || P.city) return null;
  if (P.site && typeof SITES !== 'undefined' && SITES[P.si] && SITES[P.si].home) return null;
  return MANDIR[P.name] || (typeof ANDAR !== 'undefined' && ANDAR[P.name]) || null;
}
function mdBook() { const L = typeof logbook !== 'undefined' && logbook ? logbook : (MD.mem || (MD.mem = {})); return L.mandir || (L.mandir = {}); }
const mdHas = (name, k) => ((mdBook()[name] || 0) & MD_STEP[k]) > 0;
function mdMark(r, k, pts, text, why) {
  const B = mdBook(), N = MD.P.name; if ((B[N] || 0) & MD_STEP[k]) { if (text) mdSay(text); return false; }
  B[N] = (B[N] || 0) | MD_STEP[k];
  if (r) { award(r, pts, text); r.coins += 3; r.ev |= EV.SHRINE; }
  mdSay(text, why || mdWhy(MD_GROUP(MD.D.f), k));   // the first time, also why people do it (aadar.js)
  const all = mdSteps(MD.D).every(s => (B[N] & MD_STEP[s]) > 0);
  const pl = MD_GROUP(MD.D.f) === 'place';
  if (all && r) { award(r, 1500, (pl ? '🏅 Every corner of ' : '🙏 Every step of the visit · ') + N); r.coins += 25; if (typeof bh !== 'undefined') bh.out.push((pl ? 'andar:' : 'mandir:') + N.replace(/[:,]/g, ' ')); }
  if (typeof saveLog === 'function' && typeof logbook !== 'undefined' && logbook) saveLog(logbook);
  return true;
}
function mdSay(t, why) { MD.said = why ? t + '\n💡 ' + why : t; MD.saidT = why ? 8 : 4; }

// ---- the rooms, in the room's own frame: x right as you face the shrine, z toward it, y up from the floor ----
// parts: boxes [x, y bottom, z, sx, sy, sz, r, g, b, turn]; balls/lathes: putSolid arguments; walk: rectangles you can stand
// in; block: rectangles you cannot; spots: where things are
function mdRoom(D) {
  const C = MD_STYLE[D.s] || MD_STYLE.nagara, R = { box: [], sol: [], lamp: [], walk: [], block: [], people: [], spot: {}, H: 6.2, floor: null, inside: null };
  const box = (x, y, z, sx, sy, sz, c, turn) => R.box.push([x, y, z, sx, sy, sz, c[0], c[1], c[2], turn || 0]);
  const blk = (x0, z0, x1, z1) => R.block.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]);
  const solid = (x, y, z, sx, sy, sz, c) => { box(x, y, z, sx, sy, sz, c); if (y < 1.6) blk(x - sx / 2, z - sz / 2, x + sx / 2, z + sz / 2); };
  const lamp = (x, y, z, s) => R.lamp.push([x, y, z, s || 1]);
  const wall = (x, y, z, s) => { lamp(x, y, z, s); box(x, y - 0.12, z, 0.34, 0.07, 0.34, C.frame.map(v => v * 0.75)); };   // a lamp on a little bracket on the wall
  const g = MD_GROUP(D.f);
  if (g === 'place') return adRoom(D);
  if (D.s === 'cave') return mdCave(D, R, C, box, blk, lamp, wall);
  if (D.f === 'dhyana') return mdDome(D, R, C, box, blk, lamp);
  const big = D.f === 'bhojpur', W = big ? 8 : g === 'sikh' ? 8 : D.wide ? 7.6 : g === 'buddhist' ? 5.8 : 6.5, Z0 = -3, Z1 = big ? 17 : g === 'sikh' ? 19 : g === 'buddhist' ? 17 : 24, H = R.H = big ? 13 : g === 'sikh' ? 7 : 6.2;
  // the shell: floor, ceiling, walls, and the door you came in by, bright with the day outside
  box(0, -0.6, (Z0 + Z1) / 2, 2 * W + 1.2, 0.6, Z1 - Z0 + 1.2, C.floor);
  box(0, H, (Z0 + Z1) / 2, 2 * W + 1.2, 0.6, Z1 - Z0 + 1.2, C.ceil);
  R.ceil = [[0, H - 0.04, Z0, Z1, W, 0.02 / W, C.ceil[0] * 1.2, C.ceil[1] * 1.2, C.ceil[2] * 1.2, 0.35]];
  for (const s of [-1, 1]) { box(s * (W + 0.3), 0, (Z0 + Z1) / 2, 0.6, H, Z1 - Z0 + 1.2, C.wall); box(s * (W - 0.05), 1.0, (Z0 + Z1) / 2, 0.12, 0.12, Z1 - Z0, C.frame); }   // walls with a band of metal at sill height
  box(0, 0, Z1 + 0.3, 2 * W + 1.2, H, 0.6, C.wall);
  for (const s of [-1, 1]) box(s * (W + 1.1) / 2, 0, Z0 - 0.3, W - 1.1, H, 0.6, C.wall);
  box(0, 3.3, Z0 - 0.3, 2.2, H - 3.3, 0.6, C.wall);
  for (const s of [-1, 1]) box(s * 1.2, 0, Z0 - 0.05, 0.25, 3.4, 0.3, C.frame); box(0, 3.15, Z0 - 0.05, 2.6, 0.3, 0.3, C.frame);
  R.sol.push(['glow', 0, 1.6, Z0 - 0.25, 1.05, 1.6]);
  R.walk.push([-W, Z0 + 0.4, W, Z1 - 0.05]);
  R.spot.door = [0, Z0 + 0.9]; R.spot.bell = [0, Z0 + 3.4];
  R.sol.push(['bell', 0, Z0 + 3.4, H]);
  // a red runner up the middle to the shrine
  box(0, 0, (Z0 + 2 + (big ? 2 : 13.5)) / 2, 1.6, 0.025, (big ? 2 : 13.5) - Z0 - 2, C.rug);
  const pillars = (zs, x, h) => { for (const z of zs) for (const s of [-1, 1]) { solid(s * x, 0, z, 0.75, h, 0.75, C.pil); box(s * x, 0, z, 1.05, 0.45, 1.05, C.pil.map(v => v * 0.9)); box(s * x, h - 0.55, z, 1.15, 0.55, 1.15, C.pil.map(v => v * 0.9)); for (let b = 1; b < 4; b++) box(s * x, b * h / 4, z, 0.82, 0.12, 0.82, C.frame.map(v => v * 0.7)); } };
  if (g === 'sikh') return mdDarbar(D, R, C, box, blk, solid, wall, W, Z0, Z1, H, pillars);
  if (g === 'buddhist') return mdVihara(D, R, C, box, blk, solid, lamp, W, Z0, Z1, H, pillars, wall);
  if (big) {   // Bhojpur: four great pillars round a stepped platform with the giant lingam on it
    pillars([2.5, 13.5], 5.2, H);
    const tiers = [[7.2, 1.1], [5.8, 1.0], [4.4, 0.9]]; let y = 0;
    for (const [w, h] of tiers) { box(0, y, 8.5, w, h, w, [0.62, 0.54, 0.46]); y += h; }
    blk(-3.6, 4.9, 3.6, 12.1);
    R.spot.deity = [0, y, 8.5]; R.spot.thresh = [0, 3.6]; R.spot.lamp = [-3.3, 3.0]; R.spot.priest = [2.6, 0, 4.6]; R.spot.ring = [0, 8.5];
    R.sol.push(['form', 0, y, 8.5]);
    for (const s of [-1, 1]) { R.sol.push(['stand', s * 4.2, 3.8]); blk(s * 4.2 - 0.35, 3.45, s * 4.2 + 0.35, 4.15); for (let t = 0; t < 4; t++) lamp(s * 4.2 + Math.cos(t * 1.57) * 0.28, 1.15 + t * 0.12, 3.8 + Math.sin(t * 1.57) * 0.28, 0.7); }
    for (let i = 0; i < 6; i++) wall(-W + 0.4, 2.2, -1 + i * 3.2, 0.8), wall(W - 0.4, 2.2, -1 + i * 3.2, 0.8);
    R.spot.lit = [-4.2, 1.56, 3.8];
    R.people.push([-4.6, 0, 1.5, 1.2, 0], [4.8, 0, 6.5, -1.6, 1]);
    return R;
  }
  // a Hindu temple: the mandapa (hall) with its pillars, then the sanctum, with a walk round it
  const SW = D.wide ? 4.6 : D.f === 'lingaraj' ? 4.2 : 3.6, SZ0 = 14, SZ1 = 21, SH = 4.4, DW = D.wide ? 1.4 : 0.95;
  pillars([2.5, 6.2, 9.9], 3.3, H);
  box(-SW + (SW - DW) / 2 - 0.0, 0, SZ0 + 0.3, SW - DW, SH, 0.6, C.inner); box(SW - (SW - DW) / 2, 0, SZ0 + 0.3, SW - DW, SH, 0.6, C.inner);
  blk(-SW, SZ0, -DW, SZ0 + 0.6); blk(DW, SZ0, SW, SZ0 + 0.6);
  box(0, 3.2, SZ0 + 0.3, 2 * DW, SH - 3.2, 0.6, C.inner);
  for (const s of [-1, 1]) { box(s * (SW - 0.3), 0, (SZ0 + SZ1) / 2, 0.6, SH, SZ1 - SZ0, C.inner); blk(s * SW, SZ0, s * (SW - 0.6), SZ1); }
  box(0, 0, SZ1 - 0.3, 2 * SW, SH, 0.6, C.inner); blk(-SW, SZ1 - 0.6, SW, SZ1);
  box(0, SH, (SZ0 + SZ1) / 2, 2 * SW + 0.4, 0.5, SZ1 - SZ0 + 0.4, C.inner.map(v => v * 1.2));
  R.ceil.push([0, SH - 0.04, SZ0 + 0.6, SZ1 - 0.6, SW - 0.6, 0.02 / SW, 0.5, 0.36, 0.22, 0.3]);
  for (let k = 0; k < 3; k++) box(0, SH + 0.5 + k * 0.35, (SZ0 + SZ1) / 2, 2 * SW - k * 1.6, 0.35, SZ1 - SZ0 - k * 1.6, C.wall.map(v => v * (0.85 - k * 0.05)));   // the base of the tower, stepping in
  // the doorway: a metal frame, a step, and a string of marigolds across the top
  for (const s of [-1, 1]) box(s * (DW + 0.12), 0, SZ0 - 0.05, 0.28, 3.3, 0.3, C.frame);
  box(0, 3.05, SZ0 - 0.05, 2 * DW + 0.6, 0.3, 0.3, C.frame);
  box(0, 0, SZ0 + 0.3, 2 * DW, 0.12, 0.66, C.frame.map(v => v * 0.8));
  R.sol.push(['toran', -DW - 0.1, 3.0, SZ0 - 0.25, DW + 0.1]);
  // the barrier before the shrine, unless you may touch it
  const rail = D.touch ? 0 : SZ0 + 2.3, dz = D.f === 'jagannath' || D.f === 'gundicha' ? SZ0 + 4.6 : SZ0 + 4.4;
  if (rail) { box(0, 0.95, rail, 2 * DW + 1.2, 0.08, 0.08, C.frame); for (const s of [-1, 1]) box(s * (DW + 0.6), 0, rail, 0.1, 1.0, 0.1, C.frame); }
  const back = rail ? rail + 0.08 : dz - (D.f === 'kedar' ? 1.45 : 1.0);
  blk(-SW + 0.6, back, SW - 0.6, SZ1 - 0.6); R.block[R.block.length - 1].push(1);   // 1: low, the camera may look over it
  R.spot.deity = [0, 0, dz]; R.spot.thresh = [0, rail ? rail - 0.7 : back - 0.6]; R.spot.lamp = [-2.0, SZ0 - 1.5]; R.spot.priest = [D.wide ? 2.6 : 1.7, 0, dz - 0.6]; R.spot.ring = [0, (SZ0 + SZ1) / 2];
  R.sol.push(['form', 0, 0, dz]);
  // Nandi (Shiva) or the mouse (Ganesha) in the hall, looking at the shrine
  if (MD_SHIVA[D.f] && D.nandi !== 0) { solid(0, 0, 9.2, 1.5, 0.3, 2.7, C.pil.map(v => v * 0.85)); R.sol.push(['nandi', 0, 0.3, 9.2]); }
  if (D.f === 'ganesh') { solid(0, 0, 10.2, 0.9, 0.5, 0.9, C.pil.map(v => v * 0.85)); R.sol.push(['mouse', 0, 0.5, 10.2]); }
  // lamps: tall brass lamp stands at the doorway, small lamps in the walls, and lamps beside the form
  for (const s of [-1, 1]) { R.sol.push(['stand', s * 2.1, SZ0 - 1.0]); blk(s * 2.1 - 0.35, SZ0 - 1.35, s * 2.1 + 0.35, SZ0 - 0.65); for (let t = 0; t < 4; t++) lamp(s * 2.1 + Math.cos(t * 1.57) * 0.28, 1.15 + t * 0.12, SZ0 - 1.0 + Math.sin(t * 1.57) * 0.28, 0.7); }
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) wall(s * (W - 0.35), 1.6, Z0 + 1.5 + i * 3.6, 0.8);
  for (const s of [-1, 1]) { lamp(s * 1.1, 0.55, dz - 0.3, 1); box(s * 1.1, 0, dz - 0.3, 0.16, 0.5, 0.16, C.frame); }
  R.spot.lit = [-2.1, 1.56, SZ0 - 1.0];
  if (D.flicker) R.spot.flicker = [0.7, 0.62, dz - 0.75];
  if (D.nanda) { lamp(-1.35, 0.9, dz - 0.9, 1.3); box(-1.35, 0, dz - 0.9, 0.2, 0.85, 0.2, C.frame); }
  // people at prayer in the hall
  R.people.push([-4.7, 0, 3.5, 1.4, 0], [4.6, 0, 7.5, -1.4, 1], [-1.6, 0, 11.6, 0, 2], [5.2, 0, 17.5, 3.14, 0]);
  return R;
}
// a gurdwara's darbar hall: the palki in the middle with the Guru Granth Sahib, the granthi behind with the chaur, the ragis at one side
function mdDarbar(D, R, C, box, blk, solid, lamp, W, Z0, Z1, H, pillars) {   // lamp: on wall brackets here
  pillars([3, 15], 4.6, H);
  box(0, 0, (Z0 + 1 + Z1) / 2, 2 * W - 1, 0.02, Z1 - Z0 - 2, [0.9, 0.88, 0.84]);                            // white sheets on the floor
  for (let i = 0; i < 6; i++) box(0, 0.021, 1 + i * 1.6, 2 * W - 2, 0.01, 0.12, [0.7, 0.12, 0.1]);         // red stripes of the carpets
  box(0, 0, Z0 + 1.15, 2.6, 0.03, 0.7, [0.3, 0.55, 0.75]);                                               // the water at the door
  R.spot.feet = [0, Z0 + 1.15];
  const pz = 11; box(0, 0, pz, 3.8, 0.45, 3.0, C.frame.map(v => v * 0.9)); blk(-1.9, pz - 1.5, 1.9, pz + 1.5);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(sx * 1.6, 0.45, pz + sz * 1.2, 0.14, 2.6, 0.14, C.frame);
  R.sol.push(['palki', 0, 0.45, pz]);
  R.spot.deity = [0, 0.45, pz]; R.spot.thresh = [0, pz - 2.4]; R.spot.ring = [0, pz]; R.spot.priest = [0, 0.45, pz + 1.0];
  R.spot.ragi = [-5.6, 0, 9.5]; R.spot.prasad = [4.8, 1.6]; R.spot.langar = [-4.8, 1.6];
  for (const s of [-1, 1]) { box(s * 4.8, 0, 1.6, 1.4, 0.8, 0.7, [0.55, 0.36, 0.2]); blk(s * 4.8 - 0.7, 1.25, s * 4.8 + 0.7, 1.95); }   // the prasad and langar counters
  box(-5.6, 0, 9.5, 1.6, 0.35, 2.6, [0.62, 0.12, 0.1]); blk(-6.4, 8.2, -4.8, 10.8);
  for (let i = 0; i < 10; i++) lamp(i % 2 ? W - 0.35 : -W + 0.35, 3.2, 0 + (i >> 1) * 4, 0.9);   // (wall brackets: see below)
  R.people.push([-6.0, -0.72, 9.0, 1.57, 3], [-6.0, -0.72, 10.0, 1.57, 3], [-6.0, -0.72, 11.0, 1.57, 3], [4.8, 0, 2.4, 3.14, 4], [-4.8, 0, 2.4, 3.14, 4],
    [3.2, -0.72, 6, -0.4, 5], [4.2, -0.72, 7.4, -0.6, 6], [-3.0, -0.72, 6.4, 0.4, 6], [2.6, -0.72, 14.5, 3.0, 5], [-3.4, -0.72, 15.0, 2.8, 6]);
  return R;
}
// a Buddhist shrine hall: the Buddha on a throne, a table of flowers and lamps before him, a cushion to sit on
function mdVihara(D, R, C, box, blk, solid, lamp, W, Z0, Z1, H, pillars, wall) {
  pillars([3, 8], 3.6, H);
  const tz = 12.6; box(0, 0, tz, 3.6, 1.0, 2.6, C.inner); blk(-1.8, tz - 1.3, 1.8, tz + 1.3);
  R.sol.push(['form', 0, 1.0, tz]);
  box(0, 0, 9.6, 2.6, 0.75, 0.8, [0.5, 0.3, 0.16]); blk(-1.3, 9.2, 1.3, 10.0);
  for (let i = 0; i < 5; i++) lamp(0.1 + i * 0.275, 0.85, 9.55, 0.6);   // the lamps already burning; yours go on the left of the table
  box(-2.6, 0, 7.0, 1.0, 0.18, 1.0, [0.75, 0.45, 0.1]);
  R.spot.deity = [0, 1.0, tz]; R.spot.thresh = [0, 8.5]; R.spot.lamp = [-2.2, 9.0]; R.spot.sit = [-2.6, 7.0]; R.spot.ring = [0, tz];
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) wall(s * (W - 0.35), 2.0, Z0 + 2 + i * 3.6, 0.7);
  R.spot.lit = [-0.85, 0.82, 9.5];
  R.people.push([2.6, -0.72, 6.2, -0.2, 7], [3.4, -0.72, 7.4, -0.3, 7], [-3.8, -0.72, 4.6, 0.3, 6]);
  return R;
}
// a cave shrine: a narrow passage of rock to a small chamber (Vaishno Devi), or steps down into one (Kamakhya)
function mdCave(D, R, C, box, blk, lamp, wall) {
  const kam = D.f === 'kamakhya';
  R.walk = kam ? [[-1.1, -2.2, 1.1, 8.6], [-3, 8.2, 3, 14]] : [[-1, -2.2, 1, 4.6], [-1, 3.2, 4, 5.0], [2.2, 3.2, 4, 10.2], [-1.4, 8.6, 4, 10.4], [-3, 9.8, 3, 16]];
  const dn = kam ? 2.6 : 0;
  R.floor = (x, z) => kam ? -Math.min(1, Math.max(0, (z - 2) / 6)) * dn : 0;   // a smooth slope to walk; the steps are drawn on it
  R.H = 3.0;
  // a rock floor and a flat ceiling above it all, then boulders along every edge you cannot cross
  box(0.5, -0.6 - dn, 7, 12, 0.6 + dn, 22, C.floor);
  if (kam) for (let k = 0; k < 20; k++) box(0, -(k + 1) * dn / 20, 2 + k * 0.3 + 0.15, 2.3, dn / 20, 0.3, C.floor.map(v => v * (k % 2 ? 0.92 : 1)));   // the stone steps
  box(0.5, 3.4, 7, 12, 0.6, 22, C.ceil);
  R.ceil = [[0.5, 3.36, -4, 18, 6, 0.004, C.ceil[0], C.ceil[1], C.ceil[2], 0.22]];
  const inn = (x, z) => R.walk.some(w => x > w[0] && x < w[2] && z > w[1] && z < w[3]);
  for (const w of R.walk) for (const [x0, z0, x1, z1] of [[w[0], w[1], w[2], w[1]], [w[2], w[1], w[2], w[3]], [w[2], w[3], w[0], w[3]], [w[0], w[3], w[0], w[1]]]) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.1));
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n, nx = z1 - z0, nz = -(x1 - x0), l = Math.hypot(nx, nz) || 1, ox = nx / l * 0.5, oz = nz / l * 0.5;
      if (inn(x + ox * 0.5, z + oz * 0.5) && inn(x - ox * 0.5, z - oz * 0.5)) continue;   // between two parts of the passage
      const y = R.floor(x, z), h = (i * 7 + Math.round(x * 3 + z * 5)) % 5;
      R.sol.push(['rock', x + ox * 0.6, y, z + oz * 0.6, 0.75 + h * 0.08, 1.7 + (h % 3) * 0.25]);
      R.sol.push(['rock', x + ox * 0.35, y + 2.4 + (h % 2) * 0.2, z + oz * 0.35, 0.7 + h * 0.06, 0.55]);
    }
  }
  if (kam) {
    R.spot.deity = [0, -dn, 11.8]; R.spot.thresh = [0, 10.4]; R.spot.priest = [1.6, -dn, 11.6]; R.spot.bell = [0, 1.0]; R.spot.door = [0, -1.5];
    R.sol.push(['form', 0, -dn, 11.8], ['bell', 0, 1.0, 3.2]);
    blk(-1.2, 11.0, 1.2, 12.6);
    for (const s of [-1, 1]) wall(s * 0.9, -dn + 0.25, 11.0, 1.1);
    for (let i = 0; i < 4; i++) wall(i % 2 ? 0.95 : -0.95, R.floor(0, i * 2.2) + 1.5, i * 2.2, 0.8);
    R.people.push([-2.2, -dn, 10.8, 0.8, 1]);
  } else {
    R.spot.deity = [0, 0, 15.0]; R.spot.thresh = [0, 12.9]; R.spot.priest = [1.8, 0, 13.8]; R.spot.bell = [0, 1.0]; R.spot.door = [0, -1.5];
    R.sol.push(['ledge', 0, 0, 15.0], ['form', 0, 0.9, 14.9], ['bell', 0, 1.0, 3.2]);
    blk(-3, 13.9, 3, 16);
    for (const s of [-1, 1]) lamp(s * 1.3, 1.05, 14.3, 1.1);
    for (let i = 0; i < 5; i++) wall(i % 2 ? 0.85 : -0.85, 1.5, i * 2 - 0.5, 0.8);
    wall(3.6, 1.5, 6, 0.8); wall(-2.6, 1.8, 11.4, 0.8);
    R.people.push([-2.0, 0, 12.6, 0.4, 1], [2.4, 0, 12.0, -0.5, 0]);
  }
  R.sol.push(['glow', 0, 1.3, -2.6, 0.95, 1.3]);
  return R;
}
// the Dhyanalinga: a round, dark hall under a dome, the linga in the middle, small meditation cells round the wall
function mdDome(D, R, C, box, blk, lamp) {
  const cz = 9, rad = 9.5; R.H = 8;
  R.inside = (x, z) => { const d = Math.hypot(x, z - cz); return (d < rad - 0.5 || (Math.abs(x) < 1.0 && z < cz - rad + 1 && z > -2.2)) && d > 3.0; };
  box(0, -0.6, cz - 1, 2 * rad + 2, 0.6, 2 * rad + 6, C.floor);
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * Math.PI * 2, x = Math.sin(a) * (rad + 0.3), z = cz - Math.cos(a) * (rad + 0.3);
    if (Math.abs(a - 0) < 0.12 || Math.abs(a - Math.PI * 2) < 0.12) continue;   // the way in
    box(x, 0, z, 2.3, 4.2, 0.6, C.wall, -a);
    if (i % 2) { box(x * 0.97, 0.4, cz + (z - cz) * 0.97, 1.2, 1.6, 0.2, [0.12, 0.1, 0.1], -a); lamp(x * 0.95, 0.5, cz + (z - cz) * 0.95, 0.5); }   // a cell
  }
  for (let k = 0; k < 7; k++) { const r = rad + 0.6 - k * 1.35, y = 4.2 + k * 0.62; for (let i = 0; i < 24; i++) { const a = (i + 0.5 * k) / 24 * Math.PI * 2; box(Math.sin(a) * r, y, cz - Math.cos(a) * r, r * 0.29, 0.62, 1.4, C.ceil.map(v => v * (1 + k * 0.05)), -a); } }
  box(0, 4.2 + 7 * 0.62, cz, 2.4, 0.4, 2.4, C.ceil);
  for (const s of [-1, 1]) box(s * 1.25, 0, cz - rad - 1.4, 0.5, 3.2, 3.2, C.wall);
  box(0, 3.2, cz - rad - 1.4, 3, 1, 3.2, C.wall);
  R.sol.push(['glow', 0, 1.5, -2.6, 0.95, 1.5], ['form', 0, 0, cz]);
  R.spot.deity = [0, 0, cz]; R.spot.thresh = [0, cz - 4.2]; R.spot.door = [0, -1.6]; R.spot.ring = [0, cz];
  R.people.push([-3.6, -0.72, cz - 2.6, 0.9, 8], [3.9, -0.72, cz - 1.5, -1.2, 8], [1.2, -0.72, cz + 5.2, 3.0, 8]);
  return R;
}

// ---- in and out ----
function mdOrigin(P) {
  let lo = 1e9; for (let x = -14; x <= 14; x += 7) for (let z = -6; z <= 30; z += 6) lo = Math.min(lo, terrainHeight(P.x + x, P.z + z));
  return [P.x, lo - MD_DEEP, P.z];
}
// near enough the door: on foot, inside the temple's own place, close to its middle
function mdNearDoor(g, r) {
  if (MD.in || g.state !== 'walking' || !(r.near >= 0)) return null;
  const P = PLACES[r.near], D = mdFor(P);
  if (!D || Math.hypot(g.px - P.x, g.pz - P.z) > MD_DOOR) return null;
  return P;
}
function mandirTry(g, r) {
  const P = mdNearDoor(g, r); if (!P) return false;
  mandirGo(g, r, P); return true;
}
// E at the door: shoes off first, where they come off (aadar.js), then in
function mandirGo(g, r, P) { const D = mdFor(P); if (mdShod(D)) jootaStart(g, r, P, D); else mandirEnter(g, r, P); }
function mandirEnter(g, r, P) {
  const D = mdFor(P); if (!D) return;
  mdShow(null); MD.in = true; MD.P = P; MD.i = PLACES.indexOf(P); MD.D = D; MD.R = mdRoom(D); MD.O = mdOrigin(P); MD.t = 0; MD.view = 0; MD.lit = 0; MD.offered = 0; MD.kirtan = 0;
  MD.back = { x: g.px, y: g.py, z: g.pz, h: g.heading }; MD.then = []; MD.round.a = NaN; MD.round.sum = 0; MD.aarti.on = false; MD.bellT = 0; MD.saidT = 0;
  jootaIn(D); MD.hold = 0; MD.blessed = false;
  const R = MD.R, d = R.spot.door, O = MD.O;
  g.px = O[0] + d[0]; g.pz = O[2] + d[1] + 0.6; g.heading = 0; g.walkV = 0; g.walkS = 0; g.air = 0; g.jv = 0;
  g.room = (x, z) => O[1] + (R.floor ? R.floor(x - O[0], z - O[2]) : 0);
  g.py = g.room(g.px, g.pz) + 1.2; g.gndY = g.py - 1.2; g.onGnd = true;
  MD.lx = g.px - O[0]; MD.lz = g.pz - O[2];
  // the first visit counts as before: the stamp of a Jyotirlinga or a Monument, and the place's own task once you come out
  if (r && MD.i >= 0 && !r.footA[MD.i] && typeof footVisit === 'function') footVisit(g, r, MD.i, f => MD.then.push(f));
  const grp = MD_GROUP(D.f);
  if (grp === 'place') { AD.dark = 0; AD.echo = 0; AD.echoN = 0; AD.act = ''; }
  mdSay(grp === 'place' ? D.enter || '🎟 Ticket checked · welcome to ' + P.name : grp === 'sikh' ? '🧣 You cover your head and leave your shoes at the door' : grp === 'dhyana' ? '🤫 You leave your shoes outside. Silence inside, please' : '👟 You leave your shoes at the door');
  if (grp === 'sikh') mdMark(r, 'head', 100, '🧣 Head covered · you are welcome in the darbar');
  if (grp !== 'place') mdMark(r, 'shoes', 100, grp === 'sikh' ? '🧣 Shoes off, head covered · welcome to the darbar' : '👟 Shoes left at the door · you go in barefoot');
  if (r) r.evText = P.name;   // the banner names the place
  if (r) { flashFx(r, 0.7, 1, 0.85, 0.55); r.ev |= EV.PLACE; }
  if (typeof sfx === 'function') sfx(grp === 'place' ? 'gate' : 'bell');
  if (typeof game !== 'undefined' && game.snapCamera) mdCamSnap();
}
// out again: back where you stood, facing away from the door. go: false when something else has already moved you
function mandirLeave(g, r, go) {
  if (!MD.in) return;
  const was = MD.D; MD.in = false; g.room = null; MD.view = 0; MD.hold = 0; MD.aarti.on = false; mdShow(null);
  if (go !== false && MD.back) {
    g.px = MD.back.x; g.pz = MD.back.z; g.heading = MD.back.h + Math.PI; g.walkV = 0; g.walkS = 0; g.air = 0;
    g.py = Math.max(drawnHeight(g.px, g.pz), typeof solidAt === 'function' ? solidAt(g.px, g.pz, MD.back.y - 1.2) : -1e9) + 1.2;
    if (typeof game !== 'undefined' && game.snapCamera) game.snapCamera();
    if (r) flashFx(r, 0.5, 1, 0.95, 0.8);
  }
  jootaOut(g, was, go !== false && !!MD.back); if (JOOTA.mark) JOOTA.markT = 180;   // shoes on again; the tilak stays a while
  const T = MD.then; MD.then = []; T.forEach(f => f());
}
function mandirReset() { if (MD.in && typeof g !== 'undefined') mandirLeave(g, null, false); MD.in = false; MD.hint = ''; MD.then = []; JOOTA.P = null; JOOTA.at = null; JOOTA.out = 0; JOOTA.bare = false; JOOTA.scarf = false; JOOTA.mark = ''; poseOff(); }

// ---- every frame. True while you are inside (the run skips everything else) ----
const mdLocal = g => [g.px - MD.O[0], g.pz - MD.O[2]];
function mdFree(x, z) {
  const R = MD.R, b = MD_BODY;
  if (R.inside) { if (!R.inside(x, z)) return false; }
  else if (!R.walk.some(w => x > w[0] + b && x < w[2] - b && z > w[1] + b && z < w[3] - b) && !mdJoin(x, z)) return false;
  return !R.block.some(k => x > k[0] - b && x < k[2] + b && z > k[1] - b && z < k[3] + b);
}
// where two rectangles of a passage meet, the body may stand across the join
function mdJoin(x, z) { const W = MD.R.walk; return W.length > 1 && W.some(w => x > w[0] && x < w[2] && z > w[1] && z < w[3]) && [[MD_BODY, 0], [-MD_BODY, 0], [0, MD_BODY], [0, -MD_BODY]].every(([a, c]) => W.some(w => x + a > w[0] && x + a < w[2] && z + c > w[1] && z + c < w[3])); }
function mdCollide(g) {
  const [x, z] = mdLocal(g);
  if (mdFree(x, z)) { MD.lx = x; MD.lz = z; return; }
  if (mdFree(x, MD.lz)) { MD.lx = x; } else if (mdFree(MD.lx, z)) { MD.lz = z; }
  g.px = MD.O[0] + MD.lx; g.pz = MD.O[2] + MD.lz; g.walkV *= 0.5;
}
const mdDist = (x, z, s) => s ? Math.hypot(x - s[0], z - s[1]) : 1e9;
const mdHour = () => typeof env !== 'undefined' ? env.hour : 12;
function mdAartiNow(D) { const h = mdHour(); return (h >= 6 && h < 7) || (h >= 18.5 && h < 19.5) || (D.bhasma && h >= 4 && h < 6); }
function mdBookHere() { return MD.P ? mdBook()[MD.P.name] || 0 : 0; }
function mandirStep(g, r, dt) {
  MD.saidT = Math.max(0, MD.saidT - dt); poseStep(dt);
  if (!MD.in) {
    if (jootaStep(g, r, dt)) { mdCard(g, r); return true; }
    const P = mdNearDoor(g, r);
    const G = P ? MD_GROUP(mdFor(P).f) : '';
    MD.hint = P ? (G === 'place' ? (mdFor(P).icon || '🏰') + ' ' + P.name + ' · E to go inside' : '🛕 ' + P.name + (G === 'sikh' ? ' · E to go inside (cover your head)' : ' · E to go inside for darshan')) : '';
    if (P && r.interact && !(typeof fun !== 'undefined' && fun.on)) { r.interact = false; mandirGo(g, r, P); return true; }   // before anyone nearby takes the E
    mdCard(g, r);
    return false;
  }
  const far = Math.hypot(g.px - MD.O[0], g.pz - MD.O[2] - 8) > 90 || g.py < MD.O[1] - 30;
  if (g.state !== 'walking' || far) { mandirLeave(g, r, !far); return false; }   // moved away by something else (the map, a crash): stay there; anything else: back out of the door
  MD.t += dt; mdCollide(g);
  const D = MD.D, R = MD.R, S = R.spot, [x, z] = mdLocal(g), grp = MD_GROUP(D.f), have = mdSteps(D), done = k => (mdBookHere() & MD_STEP[k]) > 0, want = k => have.includes(k);
  MD.bellT = Math.max(0, MD.bellT - dt);
  if (grp === 'place') return adStep(g, r, dt);
  if (POSE.seq && MD.hold <= 0 && MD.view <= 0 && Math.hypot(g.walkV, g.walkS || 0) > 0.5) poseOff();   // walking off ends a small gesture
  // the bow and the blessing: you are seen doing them, standing where you are. E again goes on, once you know them
  if (MD.hold > 0) {
    MD.hold -= dt; MD.holdT += dt; g.px = MD.holdX; g.pz = MD.holdZ; g.walkV = g.walkS = 0; MD.lx = g.px - MD.O[0]; MD.lz = g.pz - MD.O[2];
    const dh = MD.holdH - g.heading; g.heading += Math.atan2(Math.sin(dh), Math.cos(dh)) * Math.min(1, dt * 8);
    if (MD.holdK === 'bless' && MD.holdT > (POSE.seq === PS.tirtham ? 2.6 : 1.5) && mdBlessOf(D)[5]) JOOTA.mark = mdBlessOf(D)[5];
    if (r.interact && MD.holdSkip && MD.holdT > 0.4) MD.hold = 0;
    r.interact = false;
    if (MD.hold <= 0) mdHoldDone(r);
    MD.hint = MD.holdK === 'bless' ? mdBlessOf(D)[0] + ' ' + mdBlessOf(D)[3] : grp === 'sikh' ? '🙇 Matha tek: your forehead to the floor' : grp === 'buddhist' ? '🙇 Three bows' : grp === 'dhyana' ? '🙏 …' : '🙇 You bow down, your forehead to the floor';
    return true;
  }
  // the darshan moment: the camera on the form, a few seconds, then what it is
  if (MD.view > 0) {
    MD.view -= dt; g.walkV = 0;
    if (MD.view <= 0) { MD.view = 0; poseOff(); mdDarshanDone(r); }
    MD.hint = MD.viewK === 'sit' ? '🧘 …' : '🙏 …'; r.interact = false; return true;
  }
  // the walk round: keep the shrine on your right (clockwise from above), all the way round
  if (want('round') && S.ring) {
    const a = Math.atan2(x - S.ring[0], z - S.ring[1]), d = Math.hypot(x - S.ring[0], z - S.ring[1]);
    if (d > 2 && d < 14 && MD.round.a === MD.round.a) { let da = a - MD.round.a; da = Math.atan2(Math.sin(da), Math.cos(da)); MD.round.sum += da; if (MD.round.sum < -1.2 && !done('round')) { mdSay('🔄 The other way round: keep the shrine on your right'); MD.round.sum = 0; } }
    MD.round.a = d > 2 && d < 14 ? a : NaN;
    if (MD.round.sum > Math.PI * 2 - 0.3 && !done('round')) { mdMark(r, 'round', 400, '🔄 Pradakshina · all the way round · ' + MD.P.name); MD.round.sum = 0; }
  }
  // the gurdwara: feet washed at the door, and the kirtan heard sitting in the hall
  if (want('feet') && !done('feet') && mdDist(x, z, S.feet) < 1.3) mdMark(r, 'feet', 100, '💧 Feet washed at the door');
  if (want('kirtan') && !done('kirtan') && z > 4 && z < 16) { MD.kirtan += dt * (g.walkV ? 0.4 : 1); if (MD.kirtan > 14) mdMark(r, 'kirtan', 300, '🎶 You sat a while with the kirtan'); }
  // the aarti: at its hours the priest waves the lamps before the form and you ring the bell on the beat
  const A = MD.aarti;
  if (want('aarti') && mdAartiNow(D) && !done('aarti') && !A.on && mdDist(x, z, S.thresh) < 3.2) { A.on = true; A.n = 0; A.beat = 0; A.hit = -1; A.miss = 0; mdSay(D.bhasma && mdHour() < 6 ? '🪔 The Bhasma Aarti begins · E on each beat of the bell' : '🪔 The aarti begins · E on each beat of the bell'); if (typeof sfx === 'function') sfx('horn'); }
  if (A.on) {
    A.beat += dt; if (!POSE.seq && !g.walkV) poseSet(PS.join);
    const k = Math.floor(A.beat / 0.9), ph = (A.beat / 0.9) % 1;
    if (r.interact) {
      r.interact = false; const off = ph < 0.5 ? ph : ph - 1, kk = ph < 0.5 ? k : k + 1;
      if (Math.abs(off) < 0.2 && A.hit !== kk) { A.hit = kk; A.n++; MD.bellT = 0.8; if (typeof sfx === 'function') sfx('bell'); mdSay(A.n >= 8 ? '' : Math.abs(off) < 0.09 ? '✨ On the beat · ' + A.n + ' of 8' : 'Good · ' + A.n + ' of 8'); }
      else { A.miss++; mdSay(off < 0 ? 'A little early' : 'A little late'); }
    }
    if (A.n >= 8) { A.on = false; poseOff(); mdMark(r, 'aarti', 800, (D.bhasma && mdHour() < 6 ? '🪔 Bhasma Aarti · ' : '🪔 Aarti · ') + MD.P.name); if (r) spray(r, 16, g.px, g.py + 1.4, g.pz, 3, 3, 1, 0.75, 0.25, 0.14, -0.4); }
    else if (k > 30 || mdDist(x, z, S.thresh) > 6) { A.on = false; mdSay('🪔 The aarti is over · come back at its next hour'); }
    MD.hint = '🪔 Aarti · E on each beat of the bell ' + '●'.repeat(A.n) + '○'.repeat(Math.max(0, 8 - A.n));
    return true;
  }
  // what E would do here: the nearest thing you are close to
  let act = null;
  const near = (s, d) => mdDist(x, z, s) < d;
  if (near(S.door, 1.6)) act = ['out', 'E to go out'];
  else if (S.bell && want('bell') && near(S.bell, 1.8)) act = ['bell', 'E to ring the bell'];
  else if (S.sit && near(S.sit, 1.4)) act = ['sit', 'E to sit and meditate'];
  else if (S.lamp && want('diya') && near(S.lamp, 1.6)) act = ['diya', done('diya') ? 'E to light another' : 'E to light ' + (grp === 'buddhist' ? 'a butter lamp' : 'a diya')];
  else if (grp === 'sikh' && near(S.prasad, 1.8)) act = ['prasad', 'E for karah prasad'];
  else if (grp === 'sikh' && near(S.langar, 1.8)) act = ['langar', 'E for langar'];
  else if (S.thresh && near(S.thresh, grp === 'sikh' ? 1.6 : 1.8)) {
    if (grp === 'dhyana') act = ['sit', 'E to sit in silence'];
    else if (want('offer') && !MD.offered) act = ['offer', 'E to ' + mdWords(D, 'offer')[1].toLowerCase()];
    else if (grp === 'buddhist') act = ['sit', 'E to sit before the Buddha'];
    else if (!done('darshan') || MD.offered === 1) act = ['darshan', grp === 'sikh' ? 'E to bow (matha tek)' : 'E to bow and take darshan'];
    else if (want('bless') && !MD.blessed) act = ['bless', mdBlessOf(D)[2]];
    else if (want('prasad') && !done('prasad') && grp === 'hindu') act = ['prasad', 'E to receive prasad'];
    else act = ['darshan', grp === 'sikh' ? 'E to bow again' : 'E to bow and take darshan again'];
  } else if (grp === 'dhyana' && Math.hypot(x - S.deity[0], z - S.deity[2]) < 8.5) act = ['sit', 'E to sit in silence'];
  if (r.interact) { r.interact = false; if (act) mdDo(g, r, act[0]); }
  // the hint: what E does, or the next step of the visit
  const next = have.find(k => !done(k)), w = next ? mdWords(D, next) : null;
  MD.hint = (MD.saidT > 0 && MD.said ? MD.said + '\n' : '') + (act ? (act[0] === 'bless' ? mdBlessOf(D)[0] : mdIcon(act[0])) + ' ' + act[1] : w ? 'Next: ' + w[0] + ' ' + w[1] + (next === 'aarti' && !mdAartiNow(D) ? ' · N skips 3 hours' : '') : '🙏 You have done every step here · E at the door to go out');
  mdCard(g, r);
  return true;
}
const mdIcon = k => ({ out: '🚪', bell: '🔔', sit: '🧘', diya: '🪔', prasad: '🍬', langar: '🍛', offer: '🌼', darshan: '🙏' })[k] || '🛕';
function mdDo(g, r, k) {
  const D = MD.D, grp = MD_GROUP(D.f), N = MD.P.name;
  if (k === 'out') { mandirLeave(g, r); return; }
  if (k === 'bell') { MD.bellT = 1.2; poseSet(PS.bell); if (typeof sfx === 'function') sfx('bell'); mdMark(r, 'bell', 100, '🔔 You ring the bell to tell the gods you have come'); return; }
  if (k === 'diya') { MD.lit = Math.min(9, MD.lit + 1); poseSet(PS.offer); if (typeof sfx === 'function') sfx('ok'); mdMark(r, 'diya', 200, grp === 'buddhist' ? '🪔 A butter lamp lit before the Buddha' : '🪔 A diya lit · its flame joins the others'); return; }
  if (k === 'offer') { MD.offered = 1; poseSet(PS.offer); if (typeof sfx === 'function') sfx('orb'); if (r) spray(r, 10, g.px, g.py + 0.8, g.pz, 2, 2, 1, 0.7, 0.15, 0.12, 0.6); mdMark(r, 'offer', 250, '🌼 ' + mdWords(D, 'offer')[1].replace(/^Offer/, 'Offered') + ' · ' + N); return; }
  if (k === 'prasad') { poseSet(PS.cup); if (typeof sfx === 'function') sfx('coin', 3); mdMark(r, 'prasad', 200, grp === 'sikh' ? '🍯 Karah prasad, warm, in cupped hands' : '🍬 ' + (D.prasad ? D.prasad.replace(/^Receive (the )?/, '') + ', in your right hand' : 'Prasad from the priest, in your right hand')); return; }
  if (k === 'langar') { mdMark(r, 'langar', 300, '🍛 You sit in a row on the floor: dal, roti and kheer, for everyone alike'); if (typeof raazEvent === 'function') raazEvent(N, 'langar', g, r); return; }
  if (k === 'bless') { const B = mdBlessOf(D); if (typeof sfx === 'function') sfx('bell'); mdHold(g, 'bless', B === MD_BLESS.shatari ? PS.tirtham : B === MD_BLESS.hukam ? PS.listen : B === MD_BLESS.kesar ? PS.mark : PS.bless); return; }
  if (k === 'darshan' || k === 'sit') { MD.viewK = k; if (MD.offered === 1) MD.offered = 2; mdHold(g, 'bow', grp === 'buddhist' ? PS.three : grp === 'dhyana' ? PS.hands : PS.pranam); }
}
// stand still for a bow or a blessing, facing the shrine
function mdHold(g, k, row) {
  const d = MD.R.spot.deity; MD.holdK = k; MD.holdT = 0; MD.holdX = g.px; MD.holdZ = g.pz; MD.holdH = Math.atan2(MD.O[0] + d[0] - g.px, MD.O[2] + d[2] - g.pz); MD.holdSkip = mdHas(MD.P.name, k === 'bless' ? 'bless' : 'darshan');
  poseSet(row); MD.hold = row[row.length - 1][0];
}
function mdHoldDone(r) {
  const D = MD.D; MD.hold = 0;
  if (MD.holdK === 'bless') { const B = mdBlessOf(D); MD.blessed = true; if (B[5]) JOOTA.mark = B[5]; poseOff(); mdMark(r, 'bless', 300, B[0] + ' ' + B[3] + ' · ' + MD.P.name, B[4]); return; }
  if (mdSteps(D).includes('bow')) mdMark(r, 'bow', 300, MD_GROUP(D.f) === 'buddhist' ? '🙇 Three bows before the Buddha' : '🙇 Pranam · ' + MD.P.name);
  MD.view = MD.viewK === 'sit' ? 6 : 4.5; poseSet(MD.viewK === 'sit' ? PS.sit : PS.stay); if (MD.viewK === 'darshan' && typeof sfx === 'function') sfx('bell');
}
function mdDarshanDone(r) {
  const D = MD.D, grp = MD_GROUP(D.f), night = D.night && (mdHour() >= 22 || mdHour() < 5);
  mdMark(r, 'darshan', 600, (grp === 'sikh' ? '🙏 Matha tek · ' : grp === 'hindu' || grp === 'jain' ? '🙏 Darshan · ' : '🧘 A while in silence · ') + MD.P.name);
  if (typeof raazEvent === 'function') raazEvent(MD.P.name, 'darshan', typeof g !== 'undefined' ? g : null, r);   // a mission's step (raaz.js)
  const lines = [D.who + '.'].concat(night ? ['At this hour the Guru Granth Sahib rests at the Akal Takht (Sukhasan); it comes back in the morning in its palki.'] : [], D.t || []);
  if (MD.P.stop && MD.P.stop.note && lines.length < 3) lines.push(MD.P.stop.note);
  if (typeof lrnSay === 'function') lrnSay(mdIcon(grp === 'hindu' || grp === 'sikh' || grp === 'jain' ? 'darshan' : 'sit') + ' ' + MD.P.name, lines.join(' '));
}

// ---- the camera: just behind you inside the room, never through a wall; on the form while you take darshan ----
// the darshan view of each form: [how far before it, camera height, the height looked at], metres over the floor it stands on
const MD_CAM = { kedar: [2.0, 2.3, 0.5], lingaraj: [2.1, 2.3, 0.1], ganesh: [2.7, 1.8, 1.35], jagannath: [5.0, 2.7, 2.2], gundicha: [4.4, 2.3, 1.3], buddha: [3.3, 2.0, 1.5],
  pindi3: [1.8, 1.8, 1.05], kamakhya: [0.9, 2.0, 0.05], granth: [3.4, 2.0, 0.8], bhojpur: [8.0, 3.2, 2.4], dhyana: [5.6, 2.0, 2.6], rama: [2.6, 1.6, 0.8], trimbak: [1.9, 1.5, 0.5] };
function mdCamSnap() { MD.camSnap = true; }
function mdCamOk(x, y, z, strict) {   // strict: not over a wall either (the camera that shows you bowing)
  const R = MD.R, lx = x - MD.O[0], lz = z - MD.O[2], ly = y - MD.O[1] - (R.floor ? R.floor(lx, lz) : 0);
  if (ly > R.H - 0.35 || ly < 0.3) return false;
  if (R.inside) return R.inside(lx, lz) || Math.hypot(lx, lz - 9) < 3.2 && ly > 4.6;
  return R.walk.some(w => lx > w[0] + 0.25 && lx < w[2] - 0.25 && lz > w[1] + 0.25 && lz < w[3] - 0.25) && !R.block.some(k => lx > k[0] - 0.1 && lx < k[2] + 0.1 && lz > k[1] - 0.1 && lz < k[3] + 0.1 && (ly < 1.8 || strict && !k[4]));
}
// you, seen bowing (from behind one shoulder, the shrine beyond) or blessed (from in front, your face to the camera)
function mdHoldCam(g) {
  const fy = g.py - 1.2, bl = MD.holdK === 'bless', hx = g.px, hy = fy + (bl ? 1.55 : 0.9), hz = g.pz; let best = null, bl0 = -1;
  for (const [a, d, h] of bl ? [[0.75, 1.7, 1.85], [-0.75, 1.7, 1.85], [1.3, 1.8, 1.8], [-1.3, 1.8, 1.8], [2.2, 2, 1.8]] : [[2.3, 3.0, 1.7], [-2.3, 3.0, 1.7], [1.8, 2.6, 1.6], [-1.8, 2.6, 1.6], [2.8, 2.8, 1.8]]) {
    const b = MD.holdH + a, x = hx + Math.sin(b) * d, y = fy + h, z = hz + Math.cos(b) * d; let q = 1;
    for (let s = 1; s <= 10; s++) { const k = s / 10; if (!mdCamOk(hx + (x - hx) * k, hy + (y - hy) * k, hz + (z - hz) * k, true)) { q = (s - 1) / 10; break; } }
    if (q > bl0 + 0.15) { bl0 = q; best = [hx + (x - hx) * q, hy + (y - hy) * q, hz + (z - hz) * q]; } if (q === 1) break;
  }
  const sx = Math.sin(MD.holdH), sz = Math.cos(MD.holdH);
  return [best[0], best[1], best[2], hx + sx * (bl ? 0.15 : 0.5), fy + (bl ? 1.45 : 0.75), hz + sz * (bl ? 0.15 : 0.5)];
}
function mandirCam(dt) {
  if (!MD.in || typeof g === 'undefined') return false;
  const O = MD.O, S = MD.R.spot, D = MD.D; let tx, ty, tz, lx, ly, lz;
  const AV = MD.view > 0 && MD.R.view && /^see\d$/.test(MD.viewK) && MD.D.see[+MD.viewK[3]] ? MD.R.view[MD.D.see[+MD.viewK[3]][0]] : null;
  if (AV) [tx, ty, tz, lx, ly, lz] = adCam(AV);   // a sight of a famous place (andar.js)
  else if (MD.hold > 0) [tx, ty, tz, lx, ly, lz] = mdHoldCam(g);
  else if (MD.view > 0 || (MD.aarti.on && MD.aarti.n < 8)) {   // on the form: from just behind your shoulder at the threshold, looking at it
    const d = S.deity, th = S.thresh, fy = O[1] + d[1], hh = D.f === 'bhojpur' ? 2.6 : D.f === 'jagannath' || D.f === 'gundicha' ? 2.0 : D.f === 'buddha' ? 1.8 : D.f === 'dhyana' ? 2.2 : D.f === 'granth' ? 1.0 : 0.9;
    const back = D.f === 'bhojpur' ? 3.5 : D.f === 'dhyana' ? 2.5 : 1.6;
    const near = Math.min(back + 0.6, Math.max(1.3, (d[2] - th[1]) * 0.6));   // in front of you (past the rail), a little to one side, so you see the form and not your own back
    tx = O[0] + d[0] - 0.45; tz = O[2] + d[2] - near - (D.f === 'bhojpur' ? 4 : D.f === 'dhyana' ? 2 : 0); ty = fy + hh + (D.f === 'bhojpur' ? 1.6 : 0.45);
    lx = O[0] + d[0]; ly = fy + hh * 0.75; lz = O[2] + d[2];
    const CF = MD_CAM[D.f]; if (CF) { tz = O[2] + d[2] - CF[0]; ty = fy + CF[1]; ly = fy + CF[2]; tx = O[0] + d[0] - Math.min(0.6, CF[0] * 0.12); }   // each form seen whole, from where you would stand
  } else {
    const fx = Math.sin(g.heading), fz = Math.cos(g.heading);
    tx = g.px - fx * 3.3; tz = g.pz - fz * 3.3; ty = g.py + 0.95;
    lx = g.px + fx * 6; ly = g.py + 0.1; lz = g.pz + fz * 6;
    // not through a wall or a pillar: come in along the line from your head until the camera is free
    const hx = g.px, hy = g.py + 0.5, hz = g.pz; let q = 1;
    for (let s = 1; s <= 12; s++) { const k = s / 12; if (!mdCamOk(hx + (tx - hx) * k, hy + (ty - hy) * k, hz + (tz - hz) * k)) { q = Math.max(0.12, (s - 1) / 12); break; } }
    tx = hx + (tx - hx) * q; ty = hy + (ty - hy) * q; tz = hz + (tz - hz) * q;
  }
  const k = MD.camSnap ? 1 : Math.min(1, dt * (MD.view > 0 || MD.hold > 0 || MD.aarti.on ? 7 : 4)); MD.camSnap = false;
  camX += (tx - camX) * k; camY += (ty - camY) * k; camZ += (tz - camZ) * k;
  camFX = lx - camX; camFY = ly - camY; camFZ = lz - camZ;
  const l = Math.hypot(camFX, camFY, camFZ) || 1; camFX /= l; camFY /= l; camFZ /= l;
  return true;
}
// the light in the room: lamplight from behind you and above, warm, no fog or rain, whatever the sky is doing outside
function mandirUniforms(u) {
  if (!MD.in) return;
  const l = Math.hypot(0.3, 0.75, -0.6); u[36] = 0.3 / l; u[37] = 0.75 / l; u[38] = -0.6 / l;
  u[40] = 0.000004; u[44] = 0; u[45] = 0.85; u[46] = 0; u[47] = 0; u[52] = 0;
}
function mandirPost(p) {
  if (!MD.in) return;
  if (MD_GROUP(MD.D.f) === 'place') { adPost(p); return; }
  const dim = MD.D && (MD.D.s === 'cave' || MD.D.s === 'dome') ? 0.85 : 1;
  p[0] = 1.0; p[1] = 0.62; p[4] = 1.06 * dim; p[5] = 0.93 * dim; p[6] = 0.78 * dim; p[11] = 0; p[12] = 0;
}
// keys while inside: no vehicles, no wing, no rides; the camera rule of the real sanctums for photos
function mandirKey(k) {
  if (!MD.in) return false;
  if (/^Key[FLQB]$/.test(k)) { const pl = MD_GROUP(MD.D.f) === 'place'; mdSay(k === 'KeyL' || k === 'KeyF' ? (pl ? '🚪 Walk out first (E at the door)' : '🛕 Walk out of the temple first (E at the door)') : pl ? '🚪 Not in here' : '🛕 Not inside the temple'); return true; }
  if (k === 'KeyP' && MD_GROUP(MD.D.f) === 'place' && !MD.D.nophoto) return false;   // photos are fine in the forts and palaces, not in the Taj's tomb chamber
  if (k === 'KeyP') { mdSay(MD_GROUP(MD.D.f) === 'place' ? typeof MD.D.nophoto === 'string' ? MD.D.nophoto : '📵 No photos inside the tomb chamber, as at the real Taj' : '📵 No photos inside the sanctum, as at the real temple'); return true; }
  return false;
}

// ---- drawing: the room's boxes as stretched plates, lamps, the form, the priest and the people at prayer ----
function writeMandir(g, k, time) {
  if (!MD.in || typeof mdlDyn !== 'function') return k;
  const O = MD.O, R = MD.R, D = MD.D, S = R.spot, ox = O[0], oy = O[1], oz = O[2];
  // the ceilings: the light falls from above, so a plain ceiling would read as a black night sky. A soft glow of lamplight instead
  if (R.ceil) for (const c of R.ceil) putSolid(ox + c[0], oy + c[1], oz + c[2], ox + c[0], oy + c[1], oz + c[3], c[4], c[4], 24, c[5], 0, c[6], c[7], c[8], 0.2, c[9]);
  // a box over 4.5 m tall and 5 m wide would get a building's windows painted on by the shader: tall walls go in stacked pieces
  for (const b of R.box) { const n = Math.ceil(b[4] / 4.2), h = b[4] / n; for (let i = 0; i < n; i++) mdlDyn('plate', ox + b[0], oy + b[1] + h * (i + 1), oz + b[2], b[9], 0, 0, [b[6], b[7], b[8]], [b[3], h / 0.6, b[5]]); }
  const fl = (x, y, z, s, i, still) => { const f = still ? 1 : 0.85 + 0.15 * Math.sin(time * 13 + i * 2.1) * Math.sin(time * 7.3 + i); sprite(k++, ox + x, oy + y + 0.06 * s, oz + z, 0.075 * s * f, 1, 0.62, 0.22, 4); putSolid(ox + x, oy + y - 0.05, oz + z, ox + x, oy + y + 0.02, oz + z, 0.06 * s, 0.07 * s, 2.5, 1, 0, 0.7, 0.42, 0.2, 0.3, 0); };
  R.lamp.forEach((L, i) => fl(L[0], L[1], L[2], L[3], i, !!D.flicker));
  if (S.flicker) { const [x, y, z] = S.flicker, f = 0.6 + 0.4 * Math.abs(Math.sin(time * 9.7) * Math.sin(time * 3.1 + 1)); sprite(k++, ox + x + Math.sin(time * 6) * 0.02, oy + y + 0.07, oz + z, 0.09 * f, 1, 0.6, 0.2, 4.5); putSolid(ox + x, oy + y - 0.05, oz + z, ox + x, oy + y + 0.02, oz + z, 0.06, 0.07, 2.5, 1, 0, 0.7, 0.42, 0.2, 0.3, 0); }
  const C = MD_STYLE[D.s] || MD_STYLE.nagara, brass = [0.88, 0.66, 0.3];
  for (const p of R.sol) {
    const t = p[0];
    if (t === 'glow') putSolid(ox + p[1] - p[4], oy + p[2], oz + p[3], ox + p[1] + p[4], oy + p[2], oz + p[3], p[5], p[5], 8, 0.05, Math.PI / 2, 1, 0.97, 0.9, 0.1, 1.6);
    else if (t === 'bell') { const sw = Math.sin(time * 9) * MD.bellT * 0.35, bx = ox + p[1], bz = oz + p[2], top = oy + Math.min(p[3] - 0.2, 3.4), y0 = oy + 2.55, ex = Math.sin(sw) * 0.4;
      beam(k++, bx, top, bz, bx + ex * 0.3, y0 + 0.42, bz, 0.02, 0.02, 0.35, 0.3, 0.25);
      putSolid(bx + ex * 0.3, y0 + 0.45, bz, bx + ex, y0, bz, 0.09, 0.26, 3, 1, 0, brass[0], brass[1], brass[2], 0.85, 0); solidBall(bx + ex * 1.1, y0 - 0.05, bz, 0.05, 0.05, 0.05, 0.5, 0.4, 0.25, 0.6, 0); }
    else if (t === 'toran') { for (let i = 0; i <= 14; i++) { const u = i / 14, x = p[1] + u * p[4] * 2, y = p[2] - Math.sin(u * Math.PI) * 0.28; orbAt(k++, ox + x, oy + y, oz + p[3], 0.09, 4, i % 3 ? [1, 0.55, 0.05] : [1, 0.82, 0.1], 0.6); } }
    else if (t === 'stand') { const x = ox + p[1], z = oz + p[2]; putSolid(x, oy, z, x, oy + 1.5, z, 0.16, 0.07, 6, 1, 0, brass[0], brass[1], brass[2], 0.8, 0); for (let i = 0; i < 4; i++) putSolid(x, oy + 1.08 + i * 0.12, z, x, oy + 1.12 + i * 0.12, z, 0.32 - i * 0.04, 0.32 - i * 0.04, 6, 1, 0, brass[0], brass[1], brass[2], 0.8, 0); }
    else if (t === 'nandi') mdlDyn('nandi', ox + p[1], oy + p[2], oz + p[3], 0, 0, 0, D.s === 'gold' ? brass : [0.22, 0.21, 0.2], 1);
    else if (t === 'mouse') { const x = ox + p[1], y = oy + p[2], z = oz + p[3], c = [0.3, 0.28, 0.27]; solidBall(x, y + 0.2, z, 0.16, 0.18, 0.26, c[0], c[1], c[2], 0.4, 0); solidBall(x, y + 0.3, z + 0.26, 0.1, 0.1, 0.13, c[0], c[1], c[2], 0.4, 0); for (const e of [-1, 1]) solidBall(x + e * 0.07, y + 0.4, z + 0.22, 0.05, 0.06, 0.02, c[0], c[1], c[2], 0.4, 0); solidBall(x, y + 0.27, z + 0.42, 0.06, 0.06, 0.06, 0.95, 0.88, 0.7, 0.2, 0); }
    else if (t === 'rock') { const x = ox + p[1], y = oy + p[2], z = oz + p[3]; putSolid(x, y - 0.2, z, x, y + p[5], z, p[4], p[4] * 0.8, 2.2, 0.9, p[1] * 3 + p[3], C.wall[0] * (0.9 + (p[4] * 7 % 0.2)), C.wall[1] * 0.95, C.wall[2] * 0.92, 0.15, 0); }
    else if (t === 'ledge') { const x = ox + p[1], y = oy + p[2], z = oz + p[3]; putSolid(x - 1.6, y + 0.45, z, x + 1.6, y + 0.45, z, 0.75, 0.75, 4, 0.9, 0, 0.4, 0.37, 0.33, 0.15, 0); }
    else if (t === 'palki') mdPalki(ox + p[1], oy + p[2], oz + p[3], time, k);
    else if (t === 'form') k = mdForm(D, ox + p[1], oy + p[2], oz + p[3], time, k);
    else if (typeof andarSol === 'function') k = andarSol(p, ox, oy, oz, time, k);
  }
  if (MD_GROUP(D.f) === 'place' && typeof andarDraw === 'function') k = andarDraw(k, ox, oy, oz, time);
  // offerings left before the form, and the lamps you lit
  if (S.thresh && MD.offered) { const z = oz + S.deity[2] - (D.f === 'bhojpur' ? 3.4 : D.f === 'jagannath' || D.f === 'gundicha' ? 1.0 : 0.75), y = oy + (D.f === 'bhojpur' ? 0 : S.deity[1] || 0) + 0.04; for (let i = 0; i < 9; i++) orbAt(k++, ox + (i - 4) * 0.08, y + (i % 2) * 0.04, oz + (z - oz) - (i % 3) * 0.06, 0.045, 4, D.s === 'cave' ? [0.85, 0.08, 0.06] : [1, 0.55, 0.05], 0.4); }
  if (S.lit && MD.lit) for (let i = 0; i < MD.lit; i++) { const a = i * 0.7 + 0.3, rr = S.lit[1] > 1 ? 0.12 + (i % 3) * 0.04 : 0; fl(S.lit[0] + (rr ? Math.cos(a) * rr : (i % 5) * 0.14), S.lit[1] + (rr ? 0 : 0), S.lit[2] + (rr ? Math.sin(a) * rr : -Math.floor(i / 5) * 0.14), 1, 40 + i); }
  // the priest: at the form, turning to you for prasad, waving the lamp at the aarti
  const pr = S.priest, A = MD.aarti;
  if (pr) {
    const grp = MD_GROUP(D.f), B = MD.hold > 0 && MD.holdK === 'bless' ? mdBlessOf(D) : null, gives = !!B && B !== MD_BLESS.hukam && B !== MD_BLESS.kesar;   // for the blessing the priest comes to you
    const wave = gives ? 0.5 : A.on ? 0.6 + 0.25 * Math.sin(time * 5) : 0, bh = MD.holdH, px = gives ? g.px + Math.sin(bh) * 0.78 - Math.cos(bh) * 0.18 : ox + pr[0], py = gives ? g.py - 1.2 : oy + pr[1], pz = gives ? g.pz + Math.cos(bh) * 0.78 + Math.sin(bh) * 0.18 : oz + pr[2];
    if (gives && B === MD_BLESS.shatari && MD.holdT > 2.2 && MD.holdT < 4.1) { const u = Math.min(1, (MD.holdT - 2.2) / 0.5, (4.1 - MD.holdT) / 0.4), p = headAt(g, 0, 0.24 + (1 - u) * 0.3, 0); solidBall(p[0], p[1] + 0.04, p[2], 0.12, 0.1, 0.12, brass[0], brass[1], brass[2], 0.9, 0.05); solidBall(p[0], p[1] + 0.15, p[2], 0.03, 0.04, 0.03, brass[0], brass[1], brass[2], 0.9, 0.05); }
    const  skin = [0.56, 0.4, 0.29], top = grp === 'sikh' ? [0.95, 0.94, 0.9] : skin, low = grp === 'sikh' ? [0.95, 0.94, 0.9] : [0.95, 0.93, 0.86];
    person({ head: grp === 'sikh' ? 'headcap' : 'head', top, low, cap: grp === 'sikh' ? [0.92, 0.5, 0.1] : skin, skirt: 'robe', shawl: grp === 'sikh' ? null : [0.95, 0.6, 0.15] }, px, py, pz, gives ? bh + Math.PI : grp === 'sikh' ? Math.PI : -Math.PI / 2, 0, 0, 1, wave, time, A.on || gives ? null : [0.3, 0.3]);
    if (A.on) { const a = time * 5, hx = px - 0.35 + Math.cos(a) * 0.3, hy = py + 1.35 + Math.sin(a) * 0.3, hz = pz + 0.1; putSolid(hx, hy - 0.04, hz, hx, hy, hz, 0.16, 0.16, 6, 1, 0, brass[0], brass[1], brass[2], 0.8, 0); for (let i = 0; i < 5; i++) sprite(k++, hx + Math.cos(i * 1.26) * 0.1, hy + 0.06, hz + Math.sin(i * 1.26) * 0.1, 0.07, 1, 0.65, 0.25, 4.5); }
    if (grp === 'sikh') { const a = Math.sin(time * 2.2) * 0.7, cx = px + Math.sin(a) * 0.5, cy = py + 1.8; putSolid(cx, cy, pz - 0.25, cx + Math.sin(a) * 0.3, cy + 0.45, pz - 0.25, 0.12, 0.02, 2, 1, 0, 0.98, 0.97, 0.94, 0.1, 0.1); }   // the chaur sahib
  }
  // the people at prayer: standing with hands together, sitting on the floor, monks, ragis at the harmonium
  for (const p of R.people) {
    const kind = p[4], x = ox + p[0], y = oy + p[1] + (R.floor ? R.floor(p[0], p[2]) : 0), z = oz + p[2], h = p[3];
    const P = kind === 9 ? { head: 'head', top: [[0.2, 0.45, 0.7], [0.85, 0.55, 0.2], [0.3, 0.55, 0.35]][Math.round(Math.abs(p[0] * 7 + p[2] * 3)) % 3], low: [0.22, 0.24, 0.3] }
      : kind === 10 ? { head: 'headcap', top: [0.86, 0.82, 0.68], low: [0.3, 0.28, 0.25], cap: [0.25, 0.25, 0.28] }
      : kind === 11 ? { head: 'headw', top: [0.75, 0.2, 0.45], low: [0.75, 0.2, 0.45], cap: [0.15, 0.1, 0.08], skirt: 'skirt' }
      : kind === 7 ? { head: 'heads', top: [0.55, 0.12, 0.1], low: [0.55, 0.12, 0.1], skirt: 'robe', shawl: [0.85, 0.55, 0.12] }
      : kind === 1 ? { head: 'headw', top: [0.75, 0.15, 0.3], low: [0.85, 0.55, 0.15], skirt: 'skirt' }
      : kind === 3 ? { head: 'headcap', top: [0.95, 0.94, 0.9], low: [0.95, 0.94, 0.9], cap: [0.15, 0.2, 0.5], skirt: 'robe' }
      : kind === 4 ? { head: 'headcap', top: [0.3, 0.4, 0.62], low: [0.3, 0.3, 0.34], cap: [0.95, 0.6, 0.1] }
      : kind === 5 ? { head: 'headcap', top: [0.85, 0.85, 0.82], low: [0.3, 0.3, 0.32], cap: [0.95, 0.55, 0.1] }
      : kind === 6 ? { head: 'headw', top: [0.85, 0.3, 0.45], low: [0.85, 0.3, 0.45], cap: [0.85, 0.3, 0.45], skirt: 'robe', shawl: [0.9, 0.85, 0.7] }
      : kind === 8 ? { head: 'head', top: [0.92, 0.92, 0.9], low: [0.92, 0.92, 0.9], skirt: 'robe' }
      : kind === 2 ? { head: 'head', top: [0.95, 0.65, 0.2], low: [0.95, 0.93, 0.86], skirt: 'robe' }
      : { head: 'head', top: [0.9, 0.88, 0.82], low: [0.92, 0.9, 0.85], skirt: 'robe' };
    person(P, x, y, z, h, 0, 0, 1, 0, time, [0.45, 0.45]);
    if (kind === 3 && p[2] > 9.9 && p[2] < 10.1) putSolid(x + Math.sin(h) * 0.5, y + 0.72, z + Math.cos(h) * 0.5, x + Math.sin(h) * 0.5, y + 0.95, z + Math.cos(h) * 0.5, 0.3, 0.3, 8, 0.6, 0, 0.35, 0.2, 0.1, 0.4, 0);   // the harmonium
  }
  return k;
}
// the palki: a gold canopy on its posts over the Guru Granth Sahib, wrapped in its rumalas (or empty for the night, at the Golden Temple)
function mdPalki(x, y, z, time, k) {
  const gold = [1, 0.8, 0.35], D = MD.D, night = D.night && (mdHour() >= 22 || mdHour() < 5);
  putSolid(x, y + 2.55, z, x, y + 3.4, z, 1.6, 0.15, 2.2, 1, 0, gold[0], gold[1], gold[2], 0.9, 0.05);
  putSolid(x - 1.75, y + 2.6, z, x + 1.75, y + 2.6, z, 0.12, 0.12, 8, 1, 0, gold[0], gold[1], gold[2], 0.9, 0);
  putSolid(x, y + 2.6, z - 1.3, x, y + 2.6, z + 1.3, 0.12, 0.12, 8, 1, 0, gold[0], gold[1], gold[2], 0.9, 0);
  putSolid(x - 0.75, y + 0.45, z + 0.2, x + 0.75, y + 0.45, z + 0.2, 0.42, 0.42, 8, 0.25, 0, 0.95, 0.94, 0.9, 0.2, 0);   // the manji sahib under white
  if (!night) {
    putSolid(x - 0.4, y + 0.6, z + 0.15, x + 0.4, y + 0.6, z + 0.15, 0.34, 0.34, 8, 0.25, 0, 0.85, 0.2, 0.15, 0.3, 0);   // the rumala over the open Guru Granth Sahib
    putSolid(x - 0.36, y + 0.7, z + 0.05, x + 0.36, y + 0.7, z + 0.05, 0.22, 0.22, 8, 0.2, 0.25, 0.95, 0.75, 0.3, 0.4, 0.05);
  }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; orbAt(k + i, x + Math.cos(a) * 1.55, y + 2.45, z + Math.sin(a) * 1.25, 0.06, 4, [1, 0.6, 0.1], 0.4); }
}
// the forms themselves, standing on the floor at (x, y, z) and facing you
function mdForm(D, x, y, z, time, k) {
  const F = Math.PI, black = [0.11, 0.11, 0.12], C = MD_STYLE[D.s] || MD_STYLE.nagara, metal = C.frame, mar = (n, cx, cy, cz, w, c) => { for (let i = 0; i < n; i++) { const a = i / (n - 1) * Math.PI; orbAt(k++, cx - Math.cos(a) * w, cy - Math.sin(a) * w * 0.55, cz, 0.065, 4, c || (i % 2 ? [1, 0.55, 0.05] : [1, 0.82, 0.1]), 0.35); } };
  const drip = (cx, cy, cz, h) => { putSolid(cx, cy + h + 0.25, cz, cx, cy + h, cz, 0.06, 0.18, 2.4, 1, 0, 0.75, 0.45, 0.25, 0.7, 0); beam(k++, cx, cy + h + 0.5, cz, cx, oyTop, cz, 0.01, 0.01, 0.3, 0.28, 0.25); const t = (time * 1.6) % 1; sprite(k++, cx, cy + h - t * (h - 0.62), cz, 0.025, 0.7, 0.85, 1, 1.5); };
  const oyTop = y + MD.R.H;
  // the yoni (the basin the lingam stands in) as smooth solids: a plinth, the round basin, and its spout to one side
  const yoni = (cx, cz, s, c) => {
    putSolid(cx, y, cz, cx, y + 0.2 * s, cz, 0.52 * s, 0.48 * s, 10, 1, 0, c[0] * 0.85, c[1] * 0.85, c[2] * 0.85, 0.5, 0);
    putSolid(cx, y + 0.2 * s, cz, cx, y + 0.42 * s, cz, 0.43 * s, 0.45 * s, 10, 1, 0, c[0], c[1], c[2], 0.7, 0);
    putSolid(cx + 0.3 * s, y + 0.37 * s, cz, cx + 0.78 * s, y + 0.33 * s, cz, 0.12 * s, 0.07 * s, 8, 0.45, 0, c[0], c[1], c[2], 0.7, 0);
  };
  const linga = (cx, cz, s, naga) => {
    yoni(cx, cz, s, metal);
    mdlDyn('linga', cx, y + 0.42 * s, cz, F, 0, 0, D.white ? [0.86, 0.84, 0.8] : black, s);
    // the five-hooded serpent rising behind and arching its hoods over the top, in the temple's metal
    if (naga) { putSolid(cx, y + 0.42 * s, cz + 0.27 * s, cx, y + 1.12 * s, cz + 0.2 * s, 0.06 * s, 0.05 * s, 8, 1, 0, metal[0], metal[1], metal[2], 0.85, 0);
      for (let i = -2; i <= 2; i++) { const a = i * 0.45, hx = cx + Math.sin(a) * 0.19 * s, hz = cz + 0.1 * s - Math.cos(a) * 0.04 * s, hy = y + (1.2 - Math.abs(i) * 0.05) * s;
        putSolid(hx, hy - 0.06 * s, hz + 0.06 * s, hx + Math.sin(a) * 0.04 * s, hy + 0.06 * s, hz - 0.05 * s, 0.09 * s, 0.055 * s, 2, 0.45, a, metal[0], metal[1], metal[2], 0.85, 0); } }
    for (let i = 0; i < 5; i++) orbAt(k++, cx + (i - 2) * 0.06 * s, y + 0.44 * s, cz - 0.3 * s - (i % 2) * 0.04 * s, 0.03 * s, 4, [0.35, 0.6, 0.2], 0.1);   // bel leaves at its foot
  };
  switch (D.f) {
    case 'linga': { const s = D.small ? 0.85 : 1.1; linga(x, z, s, true); drip(x, y, z, 1.25 * s); mar(9, x, y + 0.75 * s, z + 0.2 * s, 0.26 * s); break; }
    case 'rama': { linga(x - 0.75, z, 1.0, true); linga(x + 0.75, z, 1.0, true); drip(x - 0.75, y, z, 1.25); mar(9, x - 0.75, y + 0.72, z + 0.2, 0.24); mar(9, x + 0.75, y + 0.72, z + 0.2, 0.24); break; }
    case 'trimbak': { yoni(x, z, 1.2, metal); for (let i = 0; i < 3; i++) { const a = i * 2.09; mdlDyn('linga', x + Math.sin(a) * 0.1, y + 0.36, z + Math.cos(a) * 0.1, F, 0, 0, black, 0.28); } mar(11, x, y + 0.95, z + 0.1, 0.42); drip(x, y, z, 1.4); break; }
    case 'kedar': { mdlDyn('kedar', x, y, z, F, 0, 0, [0.2, 0.19, 0.18], 1); mar(13, x, y + 1.0, z + 0.55, 0.55); for (let i = 0; i < 6; i++) orbAt(k++, x - 0.6 + i * 0.24, y + 0.32 + (i % 2) * 0.1, z + 0.85, 0.06, 4, [0.95, 0.85, 0.55], 0.1); break; }
    case 'bhojpur': { yoni(x, z, 3.6, [0.55, 0.5, 0.44]); mdlDyn('linga', x, y + 0.42 * 3.6, z, F, 0, 0, [0.3, 0.29, 0.28], [5.2, 4.0, 5.2]); mar(17, x, y + 3.3, z + 0.9, 0.9); break; }
    case 'lingaraj': { putSolid(x - 1.25, y + 0.12, z, x + 1.25, y + 0.12, z, 1.05, 1.05, 2.6, 0.12, 0, 0.16, 0.15, 0.15, 0.35, 0); putSolid(x - 1.45, y + 0.03, z, x + 1.45, y + 0.03, z, 1.4, 1.4, 8, 0.03, 0, metal[0], metal[1], metal[2], 0.6, 0); for (let i = 0; i < 12; i++) orbAt(k++, x - 0.9 + (i % 6) * 0.36, y + 0.3, z - 0.3 + Math.floor(i / 6) * 0.5, 0.05, 4, i % 2 ? [0.35, 0.6, 0.2] : [0.2, 0.45, 0.15], 0.1); break; }
    case 'dhyana': { for (let i = 0; i < 7; i++) { const r = 2.4 - i * 0.2; putSolid(x, y + i * 0.22, z, x, y + i * 0.22 + 0.24, z, r, r, 3, 1, 0, 0.62, 0.6, 0.56, 0.3, 0); }
      mdlDyn('linga', x, y + 1.55 + 0.16 * 5.4, z, F, 0, 0, [0.07, 0.07, 0.08], [5, 5.4, 5]); for (let i = 0; i < 7; i++) putSolid(x, y + 2.0 + i * 0.33, z, x, y + 2.05 + i * 0.33, z, 0.86, 0.86, 6, 1, 0, 0.75, 0.42, 0.2, 0.8, 0);
      putSolid(x, y + 6.5, z, x, y + 5.9, z, 0.7, 0.1, 2.2, 1, 0, 0.85, 0.65, 0.3, 0.9, 0); const t = (time * 0.9) % 1; sprite(k++, x, y + 5.8 - t * 1.6, z, 0.03, 0.7, 0.85, 1, 1.5); break; }
    case 'pindi3': {
      const cols = [[0.88, 0.86, 0.8], [0.85, 0.5, 0.25], [0.12, 0.11, 0.11]];   // from your left: Saraswati, Lakshmi, Kali
      for (let i = 0; i < 3; i++) { const px = x + (i - 1) * 0.45; mdlDyn('pindi', px, y, z, F, 0, 0, cols[i], 1.1); putSolid(px - 0.2, y + 0.05, z + 0.02, px + 0.2, y + 0.05, z + 0.02, 0.2, 0.2, 3, 0.3, 0, 0.8, 0.08, 0.08, 0.3, 0); }   // red chunris round them
      putSolid(x, y + 1.25, z, x, y + 1.6, z, 0.85, 0.05, 2.2, 1, 0, 0.85, 0.85, 0.88, 0.9, 0); mar(11, x, y + 0.6, z + 0.15, 0.6); break; }
    case 'kamakhya': {
      putSolid(x - 0.75, y + 0.05, z, x + 0.75, y + 0.05, z, 0.62, 0.62, 2.8, 0.2, 0, 0.24, 0.2, 0.18, 0.2, 0);
      putSolid(x, y + 0.11, z - 0.3, x, y + 0.11, z + 0.3, 0.09, 0.09, 4, 0.25, 0, 0.25, 0.32, 0.38, 0.95, 0.05);   // the spring in the cleft
      putSolid(x - 0.5, y + 0.16, z - 0.35, x + 0.5, y + 0.16, z - 0.35, 0.22, 0.22, 3, 0.15, 0, 0.72, 0.06, 0.06, 0.25, 0);   // red cloth
      for (let i = 0; i < 10; i++) orbAt(k++, x - 0.45 + i * 0.1, y + 0.2, z + 0.25 + (i % 2) * 0.06, 0.06, 4, [0.85, 0.06, 0.08], 0.3); break; }
    case 'jagannath': case 'gundicha': {
      putSolid(x - 3.0, y + 0.6, z, x + 3.0, y + 0.6, z, 0.6, 0.6, 8, 1.8, 0, 0.2, 0.18, 0.17, 0.3, 0);   // the Ratna Singhasana
      putSolid(x - 3.0, y + 1.22, z, x + 3.0, y + 1.22, z, 1.12, 1.12, 8, 0.03, 0, 0.85, 0.15, 0.1, 0.3, 0);
      if (D.f === 'gundicha') { mar(13, x, y + 1.35, z + 1.05, 1.6); break; }
      const top = y + 1.25, eye = (cx, ey, ez, rx, ry, rim) => { putSolid(cx - rx, ey, ez, cx + rx, ey, ez, ry, ry, 2.2, 0.2, Math.PI / 2, 0.98, 0.97, 0.94, 0.3, 0.05); solidBall(cx, ey, ez + 0.02, Math.min(rx, ry) * 0.48, Math.min(rx, ry) * 0.48, 0.02, 0.03, 0.03, 0.03, 0.5, 0); if (rim) putSolid(cx - rx * 1.12, ey, ez - 0.01, cx + rx * 1.12, ey, ez - 0.01, ry * 1.15, ry * 1.15, 2.2, 0.1, Math.PI / 2, 0.85, 0.12, 0.08, 0.2, 0); };
      // Balabhadra (white) on your left, Subhadra (yellow) in the middle, Jagannath (dark) on your right; the Sudarshana pillar beside him
      for (const [cx, nm, col, sc] of [[x - 1.6, 'jagan', [0.92, 0.9, 0.86], 1.25], [x, 'subha', [0.96, 0.78, 0.22], 1.0], [x + 1.6, 'jagan', [0.06, 0.06, 0.07], 1.18]]) {
        mdlDyn(nm, cx, top, z, F, 0, 0, col, sc);
        const hy = top + (nm === 'jagan' ? 1.06 : 0.8) * sc, fz = z - (nm === 'jagan' ? 0.3 : 0.23) * sc - 0.01;
        for (const e of [-1, 1]) eye(cx + e * 0.19 * sc, hy, fz, (nm === 'subha' ? 0.08 : col[0] > 0.5 ? 0.15 : 0.13) * sc, (nm === 'subha' ? 0.08 : col[0] > 0.5 ? 0.09 : 0.13) * sc, nm === 'jagan');
        putSolid(cx - 0.16 * sc, hy - 0.24 * sc, fz, cx + 0.16 * sc, hy - 0.24 * sc, fz, 0.04 * sc, 0.04 * sc, 2.2, 0.2, Math.PI / 2, 0.85, 0.12, 0.08, 0.3, 0);   // the smile
        mar(13, cx, hy - 0.5 * sc, fz - 0.05, 0.42 * sc);
      }
      putSolid(x + 2.6, top, z + 0.2, x + 2.6, top + 1.9, z + 0.2, 0.09, 0.09, 6, 1, 0, 0.7, 0.12, 0.08, 0.4, 0); break; }
    case 'ganesh': {
      putSolid(x - 1.0, y + 1.6, z + 0.35, x + 1.0, y + 1.6, z + 0.35, 1.25, 1.25, 2.4, 0.06, Math.PI / 2, metal[0], metal[1], metal[2], 0.85, 0.02);   // the arch of metal behind him
      putSolid(x, y, z, x, y + 0.55, z, 0.62, 0.55, 8, 0.8, 0, metal[0] * 0.8, metal[1] * 0.8, metal[2] * 0.8, 0.6, 0);
      mdlDyn(D.trunk ? 'ganeshr' : 'ganeshl', x, y + 0.55, z, F, 0, 0, [0.93, 0.4, 0.1], 1.35);
      if (D.eye3) sprite(k++, x, y + 0.55 + 0.95 * 1.35, z - 0.2 * 1.35, 0.025, 0.1, 0.05, 0.02, 0.2);
      mar(15, x, y + 1.6, z - 0.22, 0.36); break; }
    case 'buddha': {
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; putSolid(x + Math.cos(a) * 0.62, y + 0.05, z + Math.sin(a) * 0.5, x + Math.cos(a) * 0.95, y + 0.18, z + Math.sin(a) * 0.75, 0.16, 0.05, 2.2, 0.5, a, 0.95, 0.72, 0.62, 0.3, 0); }   // the lotus seat
      mdlDyn('buddha', x, y + 0.12, z, F, 0, 0, [0.98, 0.74, 0.28], 2.1);
      putSolid(x - 1.0, y + 2.1, z + 0.45, x + 1.0, y + 2.1, z + 0.45, 1.05, 1.05, 2.2, 0.05, Math.PI / 2, 0.98, 0.78, 0.3, 0.9, 0.04);   // the halo behind
      if (D.s === 'vihara') putSolid(x - 0.75, y + 1.0, z - 0.05, x + 0.75, y + 1.0, z - 0.05, 0.55, 0.55, 2.4, 0.3, Math.PI / 2, 0.92, 0.55, 0.12, 0.3, 0);   // a robe offered over him
      mar(11, x, y + 1.25, z - 0.4, 0.5); break; }
    default: if (MD_FORM[D.f]) k = mdMurti(D, x, y, z, time, k);   // the standing and seated forms of mandir2.js
  }
  return k;
}

// ---- the arrival card: what there is to do at this place, ticked off as you do it (on foot, near a place) ----
function mdTodo(P, r) {
  if (!P || P.home) return null;
  const i = PLACES.indexOf(P), L = [], book = typeof logbook !== 'undefined' && logbook ? logbook : null, D = mdFor(P);
  if (typeof expCan === 'function' && expCan(P)) L.push({ icon: '🧭', text: D ? 'Explore from the air (E, a little away)' : 'Explore from the air', key: D ? '' : 'E', done: !!(r && r.footA && r.footA[i]) });
  if (D) { const S = mdSteps(D), b = mdBook()[P.name] || 0, n = S.filter(k => b & MD_STEP[k]).length; L.push({ icon: MD_GROUP(D.f) === 'place' ? D.icon || '🏰' : '🛕', text: 'Go inside · ' + n + '/' + S.length + ' steps', key: 'E', done: n === S.length }); }
  if (typeof funAt === 'function' && typeof FUN !== 'undefined') for (const id of funAt(P).slice(0, 3)) { const F = FUN[id]; if (!F) continue; const st = funBook()[P.name + '|' + id] || 0; L.push({ icon: F.icon, text: F.verb.charAt(0).toUpperCase() + F.verb.slice(1) + (st ? ' ' + '★'.repeat(st) : ''), key: 'Q', done: st > 0 }); }
  return { name: P.name, items: L, n: L.filter(t => t.done).length };
}
function mdCard(g, r) {
  if (typeof document === 'undefined') return;
  const show = !MD.in && flow && flow.endless && g.state === 'walking' && r.near >= 0 && !(typeof exp !== 'undefined' && exp.on) && !(typeof fun !== 'undefined' && fun.on) && !(typeof photo !== 'undefined' && photo.on);
  const T = show ? mdTodo(PLACES[r.near], r) : null;
  mdShow(T);
}
function mdShow(T) {
  if (typeof document === 'undefined') return;
  const sig = T ? T.name + T.items.map(t => (t.done ? 1 : 0) + t.text).join('|') : '';
  if (sig === MD.cardSig) return; MD.cardSig = sig;
  if (!MD.el) { const d = MD.el = document.createElement('div'); d.id = 'mdcard'; document.body.appendChild(d); }
  if (!T) { MD.el.className = ''; return; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  MD.el.innerHTML = '<div class="mdh"><b>' + esc(T.name) + '</b><span>' + T.n + ' / ' + T.items.length + '</span></div><ul>' +
    T.items.map(t => '<li class="' + (t.done ? 'ok' : '') + '"><i>' + (t.done ? '✓' : t.icon) + '</i>' + esc(t.text) + (t.key && !t.done ? ' <kbd>' + esc(t.key) + '</kbd>' : '') + '</li>').join('') + '</ul>';
  MD.el.className = 'on';
}
