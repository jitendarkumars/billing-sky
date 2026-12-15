// ---- inside the famous places: forts, palaces, tombs, caves, step-wells and the Cellular Jail. Walk up (E), show your
// ticket, and the room of that place opens round you (drawn deep under it, as the temples of mandir.js are; that file
// runs the door, the walls, the camera and the light). In every room: a guided tour of three or four sights (E at each:
// the camera goes to it and a card says what is real about it), one hidden treasure that glints when you are close,
// and the guide's question once you have seen it all. Some sights do something: clap under a dome and hear it come
// back, light a candle in a hall of mirrors, touch the water at the bottom of a step-well, step into a cell.
// What each room shows was checked against UNESCO, the ASI, state tourism, the official sites and Wikipedia (src of
// each entry); where sources differ the words say only what they agree on (or "about"). Never at home. ----

// f: 'place' (mandir.js) · k: the kind of room · v: its variant · s: its colours · see: [id, the sight, what is real
// about it, what E does there] · find: the hidden treasure · q: [question, [the right answer first, then three wrong], why]
const ANDAR = {
  // the tombs
  'Taj Mahal': { f: 'place', k: 'tomb', v: 'taj', s: 'marble', nophoto: 1, icon: '🕌', enter: '👟 Shoe covers on · you step into the tomb chamber',
    see: [['cen', 'the two cenotaphs', 'Mumtaz Mahal\'s cenotaph is at the exact centre; Shah Jahan\'s, beside it on the west, is the only thing in the Taj that breaks its symmetry. A slate marks hers, a pen-box his. The real graves are in a plain crypt below.'],
      ['jali', 'the marble screen', 'An eight-sided screen of pierced marble (jali) rings the cenotaphs, inlaid with flowers of coloured stone (pietra dura).'],
      ['callig', 'the calligraphy', 'The black-marble verses round the great arches grow larger the higher they go, so from below they look the same size.'],
      ['echo', 'the echo under the dome', 'Sound lingers for seconds under the high inner dome.', 'echo']],
    find: 'a silver rupee of Shah Jahan', q: ['Who built the Taj Mahal, and for whom?', ['Shah Jahan, for Mumtaz Mahal', 'Akbar, for Jodha Bai', 'Humayun, for Bega Begum', 'Aurangzeb, for Dilras Banu'], 'Shah Jahan began it in about 1632, after Mumtaz Mahal died in 1631.'], src: 'UNESCO, ASI, Wikipedia' },
  'Humayun\'s Tomb': { f: 'place', k: 'tomb', v: 'humayun', s: 'marble', icon: '🕌',
    see: [['cen', 'Humayun\'s cenotaph', 'A plain white-marble cenotaph in the middle of the eight-sided chamber. The tomb was finished in 1570, commissioned by his widow Bega Begum.'],
      ['jali', 'the jali windows', 'Light comes in only through screens of pierced stone high in the walls.'],
      ['dome', 'the double dome', 'The first garden tomb in the subcontinent, with a double dome: the inner one you see, and a taller shell outside.'],
      ['graves', 'the other graves', 'So many of the Mughal family were buried in its side rooms that it is called the dormitory of the Mughals.']],
    find: 'a lost glass bangle', q: ['Whose tomb is the model of a garden tomb that the Taj followed?', ['Humayun\'s', 'Babur\'s', 'Akbar\'s', 'Sher Shah\'s'], 'Humayun\'s Tomb, finished in 1570, was the first great garden tomb of the Mughals.'], src: 'UNESCO, ASI, Wikipedia' },
  'Itimad-ud-Daulah': { f: 'place', k: 'tomb', v: 'itimad', s: 'marble', icon: '🕌',
    see: [['cen', 'the two cenotaphs', 'Nur Jahan built it in about 1622-28 for her parents; their cenotaphs lie side by side in the middle.'],
      ['inlay', 'the inlaid walls', 'Among the first Mughal tombs in white marble inlaid with coloured stone: cypresses, wine cups and flowers. Some call it the Baby Taj.'],
      ['jali', 'the marble screens', 'Every window is a screen of finely pierced marble.']],
    find: 'a peacock feather', q: ['Who built the tomb of Itimad-ud-Daulah?', ['Nur Jahan, for her father', 'Shah Jahan, for his wife', 'Akbar, for his mother', 'Babur, for his son'], 'Itimad-ud-Daulah, Mirza Ghiyas Beg, was the father of the empress Nur Jahan.'], src: 'ASI, Wikipedia' },
  'Bibi ka Maqbara': { f: 'place', k: 'tomb', v: 'bibi', s: 'marble', icon: '🕌',
    see: [['pit', 'the grave below', 'The grave of Dilras Banu Begum, wife of Aurangzeb, lies on a lower level; you look down at it through an eight-sided opening ringed with a marble screen.'],
      ['dome', 'the dome', 'Built about 1660 by her son Azam Shah, it is called the Taj of the Deccan.'],
      ['arch', 'the builder', 'Its architect, Ata-ullah, was the son of Ustad Ahmad Lahauri, the chief architect of the Taj Mahal.']],
    find: 'a lost copper paisa', q: ['Which city is the Bibi ka Maqbara in?', ['Aurangabad', 'Agra', 'Bijapur', 'Hyderabad'], 'It stands in Aurangabad (Chhatrapati Sambhajinagar), Maharashtra.'], src: 'ASI, Wikipedia' },
  'Gol Gumbaz': { f: 'place', k: 'tomb', v: 'gol', s: 'gol', icon: '🕌',
    see: [['graves', 'the graves on the platform', 'Mohammed Adil Shah of Bijapur, who died in 1656, lies here with his family; their real graves are in a crypt below.'],
      ['echo', 'the echo', 'Clap in the hall and the dome sends it back again and again: guides say seven times.', 'echo'],
      ['dome', 'the dome', 'About 44 m across outside, one of the largest domes of its age, held up with no pillars at all.'],
      ['gallery', 'the whispering gallery', 'Up at the foot of the dome runs a gallery where a whisper on one side is heard clearly on the far side.']],
    find: 'a dropped hairpin', q: ['Which sultans built the Gol Gumbaz?', ['The Adil Shahis of Bijapur', 'The Qutb Shahis of Golconda', 'The Mughals of Delhi', 'The Bahmanis of Bidar'], 'Mohammed Adil Shah ruled Bijapur from 1627 to 1656.'], src: 'ASI, Wikipedia, Karnataka Tourism' },
  // the halls of the forts and palaces
  'Red Fort': { f: 'place', k: 'hall', v: 'aam', s: 'sand', icon: '🏰',
    see: [['throne', 'the emperor\'s throne', 'Shah Jahan sat in this marble canopy, high above the hall, to hear his people in the Diwan-i-Aam, the Hall of Public Audience.'],
      ['pd', 'the inlaid panels', 'Behind the throne are panels of coloured stone inlay; one, made in Florence, shows Orpheus playing to the animals.'],
      ['arches', 'the arches', 'The fort was built in 1639-48, when Shah Jahan moved his capital from Agra to Delhi.'],
      ['inscr', 'the famous verse', 'In the Diwan-i-Khas next door is written in Persian: if there is a paradise on earth, it is this, it is this, it is this.']],
    find: 'a peacock feather', q: ['Who carried the Peacock Throne away from Delhi in 1739?', ['Nadir Shah of Persia', 'Ahmad Shah Abdali', 'Timur', 'The East India Company'], 'Nadir Shah sacked Delhi in 1739 and took the throne to Persia.'], src: 'UNESCO, ASI, Wikipedia' },
  'Agra Fort': { f: 'place', k: 'hall', v: 'aam', s: 'plaster', icon: '🏰',
    see: [['throne', 'the throne alcove', 'Shah Jahan heard petitions from this marble alcove in the Diwan-i-Aam.'],
      ['arches', 'the arches', 'Akbar rebuilt the fort in red sandstone from 1565; Shah Jahan added the white marble halls.'],
      ['window', 'the view to the Taj', 'From the Musamman Burj, a marble tower of this fort, Shah Jahan, held here by his son Aurangzeb, looked out at the Taj until he died in 1666.']],
    find: 'a lost gold mohur', q: ['Who kept Shah Jahan in Agra Fort in his last years?', ['Aurangzeb, his son', 'Akbar, his grandfather', 'Nadir Shah', 'The British'], 'Aurangzeb took the throne in 1658 and kept his father in the fort.'], src: 'UNESCO, ASI, Wikipedia' },
  'Fatehpur Sikri': { f: 'place', k: 'hall', v: 'khas', s: 'sand', icon: '🏰',
    see: [['pillar', 'the single pillar', 'One carved pillar stands in the middle of the Diwan-i-Khas, its brackets fanning out to hold a round platform.'],
      ['bridges', 'the four bridges', 'Four stone walkways run from the platform to the corners of the gallery.'],
      ['seat', 'Akbar\'s seat', 'Akbar is said to have sat on the platform; the city was built about 1571-85 and left soon after, perhaps for want of water.']],
    find: 'a lost brass key', q: ['Which emperor built Fatehpur Sikri?', ['Akbar', 'Babur', 'Shah Jahan', 'Aurangzeb'], 'Akbar built it as his capital, near the home of the Sufi saint Salim Chishti.'], src: 'UNESCO, ASI, Wikipedia' },
  'Chowmahalla Palace': { f: 'place', k: 'hall', v: 'durbar', s: 'palace', icon: '👑',
    see: [['chand', 'the chandeliers', 'Nineteen chandeliers of Belgian crystal hang in the Khilwat Mubarak, the durbar hall; they were put back in the restoration.'],
      ['takht', 'the royal seat', 'On the marble platform stood the Takht-e-Nishan, the seat of the Nizam at his durbar.'],
      ['hall', 'the durbar hall', 'The Nizams of Hyderabad held their durbars and ceremonies in this hall.']],
    find: 'a lost pearl', q: ['Whose palace was the Chowmahalla?', ['The Nizams of Hyderabad', 'The Wadiyars of Mysore', 'The Sisodias of Mewar', 'The Scindias of Gwalior'], 'It was the seat of the Asaf Jahi Nizams.'], src: 'Telangana Tourism, Lonely Planet, Wikipedia' },
  'Rashtrapati Bhavan': { f: 'place', k: 'hall', v: 'dome', s: 'palace', icon: '🇮🇳',
    see: [['buddha', 'the Buddha', 'Against the wall, on crimson velvet, stands a 5th-century statue of the Buddha from the Gupta period.'],
      ['chair', 'the President\'s chair', 'The President\'s chair stands before the Buddha, where the Viceroy\'s and Vicereine\'s thrones once stood.'],
      ['dome', 'the dome', 'The hall lies under the great dome of the house designed by Edwin Lutyens, finished in 1929. Since 2024 it is called the Ganatantra Mandap.']],
    find: 'a lost tricolour badge', q: ['What has the Durbar Hall been called since 2024?', ['Ganatantra Mandap', 'Ashok Mandap', 'Bharat Mandapam', 'Samvidhan Sadan'], 'The Durbar Hall became the Ganatantra Mandap and the Ashok Hall the Ashok Mandap.'], src: 'rashtrapatibhavan.gov.in, India TV' },
  'Mysuru Palace': { f: 'place', k: 'hall', v: 'mantapa', s: 'palace', icon: '👑',
    see: [['glass', 'the peacock glass ceiling', 'The Kalyana Mantapa, the eight-sided marriage hall, is roofed with stained glass in a peacock pattern; its iron frame was made in Glasgow.'],
      ['paint', 'the paintings', 'Paintings round the walls show the great Dasara procession of Mysuru.'],
      ['pillars', 'the iron pillars', 'The dome stands on cast-iron pillars in threes, also from Glasgow.']],
    find: 'a lost jasmine garland', q: ['During which festival does Mysuru hold its great procession?', ['Dasara', 'Onam', 'Holi', 'Pongal'], 'The Mysuru Dasara ends with the Jamboo Savari procession from the palace.'], src: 'Star of Mysore, Karnataka Tourism, Wikipedia' },
  'City Palace Udaipur': { f: 'place', k: 'hall', v: 'court', s: 'palace', icon: '👑',
    see: [['pea', 'the three peacocks', 'Mor Chowk, the peacock courtyard: three peacocks in glass mosaic, said to stand for three seasons.'],
      ['mosaic', 'the glass mosaic', 'Each peacock is made of glass pieces, about 5,000 in all, that shine green, gold and blue.'],
      ['jharokha', 'the balconies', 'Carved balconies (jharokhas) look down on the courtyard and its chequered floor.']],
    find: 'a lost silver anklet', q: ['What is Mor Chowk named after?', ['Peacocks', 'Elephants', 'Lotuses', 'Horses'], 'Mor means peacock: the courtyard is named for its glass peacocks.'], src: 'Incredible India, Lonely Planet, Wikipedia' },
  // the halls of mirrors
  'Amber Fort': { f: 'place', k: 'mirror', v: 'amber', s: 'mirror', icon: '🏰',
    see: [['mirrors', 'the mirror work', 'The Sheesh Mahal, the hall of mirrors, is set with thousands of small pieces of mirror in its walls and ceiling.'],
      ['candle', 'one candle', 'Light a single flame and the whole hall glitters like a sky full of stars.', 'candle'],
      ['view', 'the window', 'Through the marble screen you see the gardens and the Maota lake below the fort.']],
    find: 'a lost silver ring', q: ['What is a Sheesh Mahal?', ['A palace of mirrors', 'A hall of water', 'A tower of victory', 'A step-well'], 'Sheesh means glass: the walls are set with mirror.'], src: 'Rajasthan Tourism, Wikipedia' },
  'Bhuj · Aina Mahal': { f: 'place', k: 'mirror', v: 'aina', s: 'mirror', icon: '🏰',
    see: [['mirrors', 'the hall of mirrors', 'An 18th-century palace of Rao Lakhpatji with walls of mirror set in white marble.'],
      ['fount', 'the pleasure hall', 'The ruler sat on a raised platform with fountains playing round him.'],
      ['paint', 'the European paintings', 'Its builder, Ramsinh Malam, is said to have learned his crafts in Europe for 17 years. The palace was badly hurt in the 2001 earthquake; part is restored as a museum.']],
    find: 'a lost Venetian glass bead', q: ['Who designed the Aina Mahal?', ['Ramsinh Malam', 'Edwin Lutyens', 'Henry Irwin', 'Ustad Ahmad Lahauri'], 'Ramsinh Malam built it for Rao Lakhpatji of Kutch.'], src: 'Incredible India, Wikipedia' },
  // the caves
  'Ajanta Caves': { f: 'place', k: 'cave', v: 'vihara', s: 'rock', icon: '🪨', dim: 1,
    see: [['buddha', 'the Buddha in the shrine', 'In Cave 1 the Buddha sits in the shrine at the back, teaching.'],
      ['padma', 'Padmapani', 'Beside the shrine door is the painted Bodhisattva Padmapani with a lotus in his hand, among the most famous paintings of India.'],
      ['cells', 'the monks\' cells', 'Small cells open off the hall where the monks lived. The caves were cut from about the 2nd century BCE to about 480 CE.']],
    find: 'a lost lotus bud', q: ['Who came upon the Ajanta caves in 1819, hunting a tiger?', ['John Smith, a British officer', 'James Prinsep', 'Lord Curzon', 'Alexander Cunningham'], 'Captain John Smith saw the caves from across the ravine in 1819.'], src: 'UNESCO, ASI, Wikipedia' },
  'Ellora Caves': { f: 'place', k: 'cave', v: 'chaitya', s: 'rock', icon: '🪨', dim: 1,
    see: [['buddha', 'the Buddha before the stupa', 'In Cave 10, the Vishvakarma cave, the Buddha sits teaching in front of the stupa.'],
      ['ribs', 'the stone ribs', 'The roof is carved in stone to look like the wooden ribs of older halls: hence its name, the carpenter\'s cave.'],
      ['window', 'the great window', 'Light comes in only through the great window over the door.']],
    find: 'a lost chisel', q: ['The caves of Ellora belong to which faiths?', ['Buddhist, Hindu and Jain', 'Only Buddhist', 'Hindu and Sikh', 'Jain and Christian'], 'Its 34 caves are Buddhist, Hindu and Jain, side by side.'], src: 'UNESCO, ASI, Wikipedia' },
  'Elephanta Caves': { f: 'place', k: 'cave', v: 'trimurti', s: 'rock', icon: '🪨', dim: 1,
    see: [['tri', 'the Trimurti', 'Sadashiva: Shiva with three faces, about 6 m tall, carved out of the rock of the back wall.'],
      ['linga', 'the linga shrine', 'A square shrine with a door on every side, guarded by giant doorkeepers, holds the linga.'],
      ['ganga', 'Gangadhara', 'In another panel Shiva brings the Ganga down to earth in his hair.']],
    find: 'a lost ferry ticket', q: ['How do you reach Elephanta from Mumbai?', ['By boat', 'By train', 'By cable car', 'By a road bridge'], 'Ferries leave from the Gateway of India; the island is about 10 km out in the harbour.'], src: 'UNESCO, ASI, Wikipedia' },
  'Karla Caves': { f: 'place', k: 'cave', v: 'chaitya', s: 'rock', wood: 1, icon: '🪨', dim: 1,
    see: [['stupa', 'the stupa', 'The great chaitya, the largest rock-cut prayer hall in India, about 45 m long, ends in a stupa under a wooden umbrella.'],
      ['ribs', 'the wooden ribs', 'The timber ribs of the roof are original: about 2,000 years old.'],
      ['pillars', 'the pillars', 'The pillars are crowned with kneeling elephants carrying riders.']],
    find: 'a lost prayer bead', q: ['What is a chaitya?', ['A prayer hall with a stupa', 'A royal bath', 'A watchtower', 'A step-well'], 'Monks walked round the stupa at the end of the hall.'], src: 'Wikipedia, Lonely Planet, Incredible India' },
  // the step-wells
  'Chand Baori': { f: 'place', k: 'well', v: 'chand', s: 'well', icon: '🪜',
    see: [['steps', 'the steps', 'About 3,500 narrow steps in 13 storeys, criss-crossing three sides down to the water.'],
      ['gallery', 'the royal gallery', 'The fourth side rises in galleries of pillars, with rooms for the royal family.'],
      ['water', 'the water', 'Down here it is cooler. Rajasthan is dry; step-wells kept water through the dry months.', 'water']],
    find: 'a lost copper lota', q: ['Why were step-wells built?', ['To store water through the dry months', 'To keep elephants', 'As prisons', 'For boat races'], 'Chand Baori, of the 9th century, goes about 20 m down.'], src: 'Incredible India, Wikipedia' },
  'Agrasen ki Baoli': { f: 'place', k: 'well', v: 'agrasen', s: 'well', icon: '🪜',
    see: [['arches', 'the arches', 'About 60 m long and 15 m wide, with three storeys of arched niches along its walls.'],
      ['water', 'the water', 'Over a hundred steps lead down to the water.', 'water'],
      ['well', 'the well', 'At the far end is a round well. Its date is not known; it may have been rebuilt in the 14th century.']],
    find: 'a pigeon feather', q: ['Which city is Agrasen ki Baoli in?', ['New Delhi', 'Jaipur', 'Agra', 'Lucknow'], 'It is near Connaught Place, protected by the Archaeological Survey of India.'], src: 'Delhi Tourism, Incredible India, Wikipedia' },
  // the Cellular Jail
  'Cellular Jail': { f: 'place', k: 'jail', v: 'jail', s: 'jail', icon: '🇮🇳',
    see: [['names', 'the names', 'Marble plaques carry the names of the freedom fighters held here.'],
      ['cell', 'a cell', 'Every prisoner had a cell to himself, so no one could talk to another: the jail was built for solitary confinement.', 'cell'],
      ['tower', 'the watchtower', 'Seven wings ran out from the central tower like the spokes of a wheel, three storeys each; three still stand. Built 1896-1906.'],
      ['sav', 'Savarkar\'s cell', 'V.D. Savarkar was held here from 1911 to 1921.']],
    find: 'a lost guidebook page', q: ['What did prisoners call being sent to the Andamans?', ['Kala Pani', 'Lal Qila', 'Sabarmati', 'Yerwada'], 'Kala Pani, the black water: the sea that cut them off from home. It is a National Memorial since 1979.'], src: 'Incredible India, Lonely Planet, Wikipedia' },
};

const AD_STYLE = {
  marble: { wall: [0.93, 0.92, 0.88], floor: [0.88, 0.87, 0.84], pil: [0.94, 0.93, 0.9], ceil: [0.9, 0.88, 0.84], trim: [0.12, 0.11, 0.11], dark: [0.8, 0.78, 0.74] },
  gol: { wall: [0.8, 0.78, 0.74], floor: [0.62, 0.6, 0.57], pil: [0.72, 0.7, 0.66], ceil: [0.78, 0.76, 0.72], trim: [0.4, 0.38, 0.35], dark: [0.6, 0.58, 0.55] },
  sand: { wall: [0.7, 0.36, 0.25], floor: [0.66, 0.44, 0.34], pil: [0.72, 0.38, 0.27], ceil: [0.66, 0.36, 0.26], trim: [0.94, 0.92, 0.88], dark: [0.48, 0.24, 0.17] },
  plaster: { wall: [0.92, 0.9, 0.85], floor: [0.7, 0.5, 0.4], pil: [0.93, 0.91, 0.86], ceil: [0.9, 0.88, 0.83], trim: [0.75, 0.6, 0.35], dark: [0.8, 0.76, 0.7] },
  palace: { wall: [0.95, 0.93, 0.86], floor: [0.85, 0.82, 0.76], pil: [0.96, 0.9, 0.75], ceil: [0.94, 0.88, 0.72], trim: [0.95, 0.75, 0.32], dark: [0.7, 0.62, 0.45] },
  mirror: { wall: [0.9, 0.9, 0.92], floor: [0.9, 0.88, 0.84], pil: [0.92, 0.9, 0.86], ceil: [0.86, 0.86, 0.9], trim: [0.95, 0.75, 0.32], dark: [0.6, 0.6, 0.64] },
  rock: { wall: [0.46, 0.41, 0.36], floor: [0.44, 0.4, 0.35], pil: [0.5, 0.45, 0.39], ceil: [0.42, 0.38, 0.33], trim: [0.36, 0.32, 0.28], dark: [0.2, 0.18, 0.16] },
  well: { wall: [0.72, 0.62, 0.48], floor: [0.7, 0.6, 0.47], pil: [0.74, 0.64, 0.5], ceil: [0.7, 0.82, 0.95], trim: [0.6, 0.5, 0.38], dark: [0.25, 0.2, 0.15] },
  jail: { wall: [0.78, 0.74, 0.66], floor: [0.55, 0.53, 0.5], pil: [0.72, 0.42, 0.32], ceil: [0.74, 0.7, 0.62], trim: [0.2, 0.2, 0.22], dark: [0.16, 0.15, 0.14] },
};
const AD_DO = { echo: '👏 E to clap: ', candle: '🕯 E to light a candle: ', water: '💧 E to touch ', cell: '🚪 E to step into ' };
const AD = { act: '', actT: 0, n: 0, echo: 0, echoT: 0, echoN: 0, dark: 0, splash: 0 };
const AD_SKY = [0.62, 0.78, 0.96];

// ---- the rooms, in the room's own frame as mandir.js has it: x right as you face in, z inward, y up from the floor ----
// R.view[id]: [camera x, height, z, looked-at x, height, z], the heights over the floor below each
function adRoom(D) {
  const C = AD_STYLE[D.s] || AD_STYLE.marble, R = { box: [], sol: [], lamp: [], walk: [], block: [], people: [], spot: {}, view: {}, tiles: [], H: 7, floor: null, inside: null, ceil: [] };
  const box = (x, y, z, sx, sy, sz, c, turn) => R.box.push([x, y, z, sx, sy, sz, c[0], c[1], c[2], turn || 0]);
  const blk = (x0, z0, x1, z1) => R.block.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]);
  const K = { R, C, box, blk, lamp: (x, y, z, s) => R.lamp.push([x, y, z, s || 1]), mul: (c, k) => c.map(v => v * k) };
  (AD_ROOM[D.k] || { tomb: adTomb, hall: adHall, mirror: adMirror, cave: adCave, well: adWell, jail: adJail }[D.k])(D, K);   // AD_ROOM: the rooms of andar2.js
  if (R.spot.guide) R.people.push([R.spot.guide[0], 0, R.spot.guide[1], R.spot.guide[2] || -0.6, 10]);
  return R;
}
// the light indoors comes from the left, so what faces it from the right gets only cold sky light: a warmer, brighter colour there evens the two walls out
const adLee = c => [c[0] * 1.75, c[1] * 1.62, c[2] * 1.32];
// a plain room: floor, ceiling (or open sky), walls and the door you came in by, bright with the day outside
function adShell(K, W, Z1, H, sky, dw) {   // dw: a doorway this wide in the back wall, to a shrine behind it
  const { R, C, box } = K, Z0 = -3;
  box(0, -0.6, (Z0 + Z1) / 2, 2 * W + 1.2, 0.6, Z1 - Z0 + 1.2, C.floor);
  if (sky) R.ceil.push([0, H + 5, Z0 - 6, Z1 + 6, W + 12, 0.02, AD_SKY[0], AD_SKY[1], AD_SKY[2], 1.3]);
  else { box(0, H, (Z0 + Z1) / 2, 2 * W + 1.2, 0.6, Z1 - Z0 + 1.2, C.ceil); R.ceil.push([0, H - 0.04, Z0 - 0.5, Z1 + 0.5, W + 0.5, 0.02 / W, C.ceil[0] * 1.1, C.ceil[1] * 1.1, C.ceil[2] * 1.1, 0.3]); }
  for (const s of [-1, 1]) box(s * (W + 0.3), 0, (Z0 + Z1) / 2, 0.6, H, Z1 - Z0 + 1.2, s > 0 ? adLee(C.wall) : C.wall);
  if (dw) { const half = W + 0.6, w = half - dw / 2; for (const sd of [-1, 1]) box(sd * (dw / 2 + w / 2), 0, Z1 + 0.3, w, H, 0.6, C.wall); box(0, 2.9, Z1 + 0.3, dw, H - 2.9, 0.6, C.wall); }
  else box(0, 0, Z1 + 0.3, 2 * W + 1.2, H, 0.6, C.wall);
  adDoor(K, W, H);
  R.walk.push([-W, Z0 + 0.4, W, Z1 - 0.05]);
  R.H = H;
}
function adDoor(K, W, H) {
  const { R, C, box } = K, Z0 = -3;
  for (const s of [-1, 1]) box(s * (W + 1.1) / 2, 0, Z0 - 0.3, W - 1.1, H, 0.6, C.wall);
  box(0, 3.3, Z0 - 0.3, 2.2, H - 3.3, 0.6, C.wall);
  for (const s of [-1, 1]) box(s * 1.2, 0, Z0 - 0.05, 0.25, 3.4, 0.3, C.trim); box(0, 3.15, Z0 - 0.05, 2.6, 0.3, 0.3, C.trim);
  R.sol.push(['glow', 0, 1.6, Z0 - 0.25, 1.05, 1.6]);
  R.spot.door = [0, Z0 + 0.9]; R.spot.guide = [3.2, 0.8, -0.9];
}
// a lattice screen of marble between two points: posts, rails and thin bars
function adJali(K, x0, z0, x1, z1, h, c) {
  const L = Math.hypot(x1 - x0, z1 - z0), t = Math.atan2(z1 - z0, x1 - x0), n = Math.max(2, Math.round(L / 0.11)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, turn = -t;
  K.box(cx, 0, cz, L, 0.3, 0.16, c, turn); K.box(cx, h - 0.16, cz, L, 0.16, 0.16, c, turn);
  for (let j = 1; j < 6; j++) K.box(cx, 0.3 + j * (h - 0.46) / 6, cz, L, 0.025, 0.07, c, turn);   // the fine lattice: thin rails across thin bars
  for (let i = 1; i < n; i++) { const u = i / n; K.box(x0 + (x1 - x0) * u, 0.3, z0 + (z1 - z0) * u, 0.02, h - 0.46, 0.06, c, turn); }
  if (h > 1.5) K.R.sol.push(['band', x0, z0, x1, z1, h - 0.08]);
  for (const e of [[x0, z0], [x1, z1]]) K.box(e[0], 0, e[1], 0.2, h + 0.1, 0.2, c);
}

// a tomb: an eight-sided (or square) chamber under a dome, the cenotaph in the middle
function adTomb(D, K) {
  const { R, C, box, blk, mul } = K, v = D.v, sq = v === 'itimad' || v === 'gol', rad = v === 'gol' ? 12 : v === 'itimad' ? 5.5 : 7.5, cz = rad + 1.5;
  const WH = v === 'gol' ? 11 : v === 'itimad' ? 5.2 : 7.5, DH = v === 'gol' ? 12 : v === 'itimad' ? 0 : 7;
  const ring = v === 'taj' ? 3.3 : 0, pit = v === 'bibi' ? 3.2 : 0, plat = v === 'gol' ? 2.8 : 0;
  R.H = WH + DH;
  R.inside = (x, z) => {
    const d = Math.hypot(x, z - cz), room = sq ? Math.abs(x) < rad - 0.45 && Math.abs(z - cz) < rad - 0.45 : d < rad - 0.5, corr = Math.abs(x) < 0.95 && z > -2.2 && z < cz - rad + 1.2;
    if (!room && !corr) return false;
    if (ring && d < ring + 0.45) return false;
    if (pit && d < pit + 0.5) return false;
    if (plat && Math.abs(x) < plat + 0.35 && Math.abs(z - cz) < plat + 0.35) return false;
    return true;
  };
  // the floor, with a hole for the grave below at Bibi ka Maqbara
  const F = 2 * rad + 1.2, h = 2.25;
  if (pit) { for (const s of [-1, 1]) { box(s * (h + (rad + 0.6 - h) / 2), -0.6, cz, rad + 0.6 - h, 0.6, F, C.floor); box(0, -0.6, cz + s * (h + (rad + 0.6 - h) / 2), 2 * h, 0.6, rad + 0.6 - h, C.floor); }
    box(0, -3.6, cz, 2 * h + 0.6, 0.6, 2 * h + 0.6, [0.5, 0.46, 0.4]);
    for (const s of [-1, 1]) { box(s * (h + 0.15), -3.0, cz, 0.3, 3.0, 2 * h, C.wall); box(0, -3.0, cz + s * (h + 0.15), 2 * h, 3.0, 0.3, C.wall); }
    R.sol.push(['ceno', 0, -3.0, cz, 2.0, 0.85, 0.75, 0.94, 0.93, 0.9, 1, 0]);
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4, b = (i + 1.5) * Math.PI / 4; adJali(K, Math.sin(a) * pit, cz - Math.cos(a) * pit, Math.sin(b) * pit, cz - Math.cos(b) * pit, 1.1, C.pil); }
  } else box(0, -0.6, cz, F, 0.6, F, C.floor);
  box(0, -0.6, (-3 + cz - rad) / 2, 2.6, 0.6, cz - rad + 3.6, C.floor);
  // the walls, each with a tall arched recess framed in a band of black-marble verses
  const at = (a, r, s) => [Math.sin(a) * r + Math.cos(a) * s, cz - Math.cos(a) * r + Math.sin(a) * s];
  const faces = sq ? 4 : 8, fw = sq ? 2 * rad + 1.2 : 2 * (rad + 0.3) * Math.tan(Math.PI / 8) + 0.1;
  for (let i = 0; i < faces; i++) {
    const a = i * 2 * Math.PI / faces, [x, z] = at(a, rad + 0.3, 0);
    if (i === 0) { for (const s of [-1, 1]) { const [px, pz] = at(a, rad + 0.3, s * (fw / 4 + 0.55)); box(px, 0, pz, fw / 2 - 1.1, WH, 0.6, C.wall, -a); } const [tx, tz] = at(a, rad + 0.3, 0); box(tx, 3.2, tz, 2.2, WH - 3.2, 0.6, C.wall, -a); continue; }
    box(x, 0, z, fw, WH, 0.6, C.wall, -a);
    const nw = Math.min(3.2, fw * 0.55), nh = WH * 0.72, [nx, nz] = at(a, rad - 0.03, 0);
    box(nx, 0.3, nz, nw, nh, 0.06, C.dark, -a);
    for (const s of [-1, 1]) { const [bx, bz] = at(a, rad - 0.06, s * (nw / 2 + 0.2)); box(bx, 0.3, bz, 0.22, nh + 0.25, 0.05, C.trim, -a); }
    const [ux, uz] = at(a, rad - 0.06, 0); box(ux, 0.3 + nh, uz, nw + 0.62, 0.22, 0.05, C.trim, -a);
    if (v !== 'itimad' && v !== 'gol') { const [wx, wz] = at(a, rad - 0.1, 0); R.sol.push(['win', wx, nh * 0.62 + 0.3, wz, a, nw * 0.32, nh * 0.18]); }
    if (v === 'itimad' || v === 'humayun' && i % 2) R.sol.push(['inlay', ...at(a, rad - 0.08, 0), a, nw, nh]);
  }
  // the passage in from the door
  for (const s of [-1, 1]) box(s * 1.25, 0, (-3 + cz - rad) / 2, 0.5, 3.4, cz - rad + 3, C.wall);
  box(0, 3.4, (-3 + cz - rad) / 2, 3, 0.5, cz - rad + 3, C.wall);
  box(0, 0, -3.3, 3, 3.4, 0.6, C.wall);
  R.sol.push(['glow', 0, 1.6, -3.0, 0.95, 1.6]);
  R.spot.door = [0, -1.6]; R.spot.guide = [1.9, cz - rad + 1.4, -0.4];
  // the ceiling: a dome rising in rings, lamplight soft on it; or a flat painted ceiling
  if (DH) {
    for (let k = 0; k < 8; k++) { const r = (rad + 0.6) * (1 - k / 8.6), y = WH + k * DH / 8, n = 24; for (let i = 0; i < n; i++) { const a = (i + 0.5 * k) / n * Math.PI * 2; box(Math.sin(a) * r, y, cz - Math.cos(a) * r, r * 0.29, DH / 8 + 0.05, 1.3, mul(C.ceil, 0.96 + k * 0.01), -a); } }
    box(0, WH + DH, cz, rad * 0.4, 0.5, rad * 0.4, C.ceil);
    R.ceil.push([0, WH + DH * 0.78, cz - rad * 0.42, cz + rad * 0.42, rad * 0.42, 0.02, C.ceil[0], C.ceil[1], C.ceil[2], 0.32]);
    R.ceil.push([0, WH + 0.3, cz - rad * 0.8, cz + rad * 0.8, rad * 0.8, 0.012, C.ceil[0], C.ceil[1], C.ceil[2], 0.18]);
  } else { box(0, WH, cz, F, 0.6, F, C.ceil); R.ceil.push([0, WH - 0.04, cz - rad, cz + rad, rad, 0.02 / rad, 0.9, 0.78, 0.5, 0.35]); R.H = WH; }
  // what is in the middle
  const S = R.spot, V = R.view;
  if (v === 'taj') {
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4, b = (i + 1.5) * Math.PI / 4; adJali(K, Math.sin(a) * ring, cz - Math.cos(a) * ring, Math.sin(b) * ring, cz - Math.cos(b) * ring, 1.9, C.pil); }
    R.sol.push(['ceno', 0, 0, cz, 2.0, 0.85, 0.85, 0.95, 0.94, 0.9, 1, 1], ['ceno', -1.35, 0, cz, 2.25, 0.95, 1.0, 0.95, 0.94, 0.9, 1, 2], ['hlamp', 0, cz, 5.0, WH + DH]);
    S.cen = [0.9, cz - 4.15]; V.cen = [0.9, 3.3, cz - 6.6, -0.6, 0.5, cz];
    S.jali = [3.3, cz - 2.6]; V.jali = [3.7, 1.5, cz - 3.1, 2.0, 1.0, cz - 1.6];
    S.callig = [-4.0, cz + 2.6]; V.callig = [-3.6, 1.7, cz + 1.4, -7.4, 4.8, cz];
    S.echo = [3.6, cz + 3.2]; V.echo = [2.8, 1.5, cz + 2.4, 0, WH + DH - 1, cz];
    S.find = [-4.9, 0.05, cz - 4.6];
    R.people.push([-3.6, 0, cz - 3.4, 0.7, 9], [4.6, 0, cz + 1.2, -1.5, 11], [-2.4, 0, cz + 4.6, 2.7, 9]);
  } else if (v === 'humayun') {
    box(0, 0, cz, 2.6, 0.35, 3.4, C.dark); blk(-1.35, cz - 1.75, 1.35, cz + 1.75);
    R.sol.push(['ceno', 0, 0.35, cz, 2.2, 0.9, 0.95, 0.96, 0.95, 0.92, 0, 2]);
    R.sol.push(['ceno', 4.3, 0, cz + 4.2, 1.5, 0.6, 0.6, 0.9, 0.88, 0.84, 0, 0], ['ceno', 5.2, 0, cz + 3.0, 1.5, 0.6, 0.6, 0.9, 0.88, 0.84, 0, 0]); blk(3.6, cz + 2.2, 6.0, cz + 5.0);
    S.cen = [0, cz - 3.0]; V.cen = [0.8, 2.0, cz - 3.6, 0, 0.6, cz];
    S.jali = [-3.4, cz + 2.4]; V.jali = [-2.6, 1.6, cz + 1.6, -6.4, 4.9, cz + 2.6];
    S.dome = [-1.6, cz + 1.0]; V.dome = [-1.0, 1.4, cz, 0, WH + DH - 1, cz];
    S.graves = [2.8, cz + 2.6]; V.graves = [2.0, 1.8, cz + 1.6, 4.8, 0.4, cz + 3.6];
    S.find = [-5.0, 0.05, cz - 3.8];
    R.people.push([3.5, 0, cz - 2.8, -0.8, 9], [-4.2, 0, cz + 0.4, 1.2, 11]);
  } else if (v === 'itimad') {
    box(0, 0, cz, 3.4, 0.3, 3.0, mul(C.dark, 1.05)); blk(-1.75, cz - 1.55, 1.75, cz + 1.55);
    R.sol.push(['ceno', -0.75, 0.3, cz, 1.9, 0.8, 0.7, 0.86, 0.72, 0.36, 1, 0], ['ceno', 0.75, 0.3, cz, 2.0, 0.85, 0.75, 0.86, 0.72, 0.36, 1, 2]);
    S.cen = [0, cz - 2.8]; V.cen = [0.8, 2.0, cz - 3.3, 0, 0.5, cz];
    S.inlay = [3.4, cz + 1.0]; V.inlay = [2.8, 1.6, cz + 0.4, 5.4, 2.4, cz + 1.0];
    S.jali = [-3.4, cz + 2.8]; V.jali = [-2.8, 1.6, cz + 2.0, -3.4, 2.2, cz + 5.4];
    S.find = [-4.6, 0.05, cz - 4.5];
    R.people.push([3.6, 0, cz - 3.4, -0.7, 9]);
  } else if (v === 'bibi') {
    S.pit = [0.6, cz - 4.0]; V.pit = [0.3, 3.0, cz - 2.6, 0, -2.9, cz + 0.3];
    S.dome = [-3.8, cz + 2.4]; V.dome = [-3.0, 1.5, cz + 1.6, 0, WH + DH - 1, cz];
    S.arch = [4.0, cz + 2.0]; V.arch = [3.4, 1.6, cz + 1.2, 7.2, 4.0, cz + 1.8];
    S.find = [5.2, 0.05, cz - 3.5];
    R.people.push([-3.4, 0, cz - 3.0, 0.8, 11], [3.8, 0, cz - 2.2, -0.9, 9]);
  } else {   // Gol Gumbaz: the platform of graves, and the gallery ringing the foot of the dome
    box(0, 0, cz, 2 * plat, 0.7, 2 * plat, C.dark);
    for (let i = 0; i < 5; i++) R.sol.push(['ceno', -2.0 + i * 1.0, 0.7, cz + (i === 2 ? 0 : 0.5), 1.6, 0.6, 0.6 + (i === 2 ? 0.15 : 0), 0.62, 0.55, 0.45, 0, i === 2 ? 2 : 0]);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; for (const s of [-1, 1]) { const [x, z] = at(a, rad - 0.6, s * rad * 0.5); box(x, WH - 0.3, z, rad, 0.3, 1.5, C.pil, -a); box(...at(a, rad - 1.3, s * rad * 0.5), WH, rad, 0.9, 0.08, C.trim, -a); } }
    S.graves = [0, cz - 4.6]; V.graves = [1.0, 2.6, cz - 5.2, 0, 0.8, cz];
    S.echo = [-5.0, cz]; V.echo = [-4.2, 1.5, cz - 0.6, 0, WH + DH - 2, cz];
    S.dome = [5.0, cz + 4.0]; V.dome = [4.2, 1.4, cz + 3.2, 0, WH + DH * 0.8, cz];
    S.gallery = [-5.0, cz + 6.0]; V.gallery = [-4.0, 1.6, cz + 5.0, 6, WH + 0.5, cz + 10];
    S.find = [9.6, 0.05, cz + 9.8];
    R.people.push([5.0, 0, cz - 4.0, -0.6, 9], [-6.2, 0, cz - 4.6, 0.8, 11], [-7.0, 0, cz + 2.0, 1.6, 9], [6.6, 0, cz + 6.6, -2.4, 9]);
  }
}

// a hall of a fort or a palace
function adHall(D, K) {
  const { R, C, box, blk, mul } = K, v = D.v, S = R.spot, V = R.view;
  const pil = (x, z, h, w) => { box(x, 0, z, w, h, w, C.pil); box(x, 0, z, w * 1.35, 0.4, w * 1.35, mul(C.pil, 0.92)); box(x, h - 0.45, z, w * 1.35, 0.45, w * 1.35, mul(C.pil, 0.92)); blk(x - w * 0.68, z - w * 0.68, x + w * 0.68, z + w * 0.68); };
  if (v === 'aam') {   // the Diwan-i-Aam: an arcade of pillars and cusped arches, the throne canopy high on the back wall
    const W = 9, Z1 = 18, H = 7.5; adShell(K, W, Z1, H);
    for (const x of [-6.4, -2.8, 2.8, 6.4]) for (const z of [2, 6, 10]) { pil(x, z, H - 1.6, 0.8); }
    // the cusped arches: stone stepping down from the beam into each corner, leaving the arch's outline open in the middle
    const arch = (cx, cz, half, along) => { for (const [u, d] of [[0.92, 1.25], [0.74, 0.72], [0.54, 0.38], [0.32, 0.14]]) for (const s of [-1, 1]) { const w = half * 0.2; box(along ? cx : cx + s * u * half, H - 1.6 - d, along ? cz + s * u * half : cz, along ? 0.8 : w, d, along ? w : 0.8, C.pil); } };
    for (const z of [2, 6, 10]) for (const [a, b] of [[-6.4, -2.8], [-2.8, 2.8], [2.8, 6.4]]) arch((a + b) / 2, z, (b - a) / 2 - 0.4, 0);
    for (const x of [-6.4, -2.8, 2.8, 6.4]) for (const [a, b] of [[2, 6], [6, 10]]) arch(x, (a + b) / 2, (b - a) / 2 - 0.4, 1);
    for (const x of [-6.4, -2.8, 2.8, 6.4]) box(x, H - 1.6, 6, 0.8, 1.6, 8.8, C.pil); for (const z of [2, 6, 10]) box(0, H - 1.6, z, 13.6, 1.6, 0.8, C.pil);
    // the throne: a marble alcove raised on the back wall, its curved roof on four pillars, the inlay behind; the minister's dais before it
    const marble = AD_STYLE.marble.pil; box(0, 0, 17.2, 4.4, 2.3, 1.8, marble); blk(-2.2, 16.3, 2.2, 18);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(sx * 1.6, 2.3, 17.2 + sz * 0.6, 0.18, 2.0, 0.18, marble);
    R.sol.push(['canopy', 0, 4.3, 17.2, 1.9, 1.2, 'marble'], ['pd', 0, 2.5, 17.93, 3.0, 2.0]);
    box(0, 0, 15.4, 2.2, 0.7, 1.0, marble); blk(-1.1, 14.9, 1.1, 15.9);
    S.throne = [0, 12.6]; V.throne = [1.4, 2.4, 10.4, 0, 3.4, 17.4];
    S.pd = [-2.6, 14.8]; V.pd = [-1.6, 2.4, 15.4, 0, 3.6, 17.9];
    S.arches = [-4.6, 3.8]; V.arches = [-0.6, 1.7, -1.6, 0.6, 4.6, 12];
    const has = id => D.see.some(s => s[0] === id);
    if (has('window')) { S.window = [-7.4, 13.6]; V.window = [-6.4, 1.8, 12.8, -9.0, 2.6, 14.4]; R.sol.push(['tajwin', -W + 0.02, 1.3, 14.4]); }
    if (has('inscr')) { S.inscr = [7.4, 13.6]; V.inscr = [6.4, 1.8, 12.8, 9.0, 3.2, 14.4]; R.sol.push(['verse', W - 0.02, 2.6, 14.4]); }
    S.find = [8.2, 0.05, 16.8];
    R.people.push([-5.0, 0, 8.0, 0.4, 9], [4.4, 0, 12.6, -0.3, 11], [6.0, 0, 4.0, -1.8, 9]);
  } else if (v === 'khas') {   // Fatehpur Sikri: one pillar, its fanned brackets holding a round seat joined to the corners by four bridges
    const W = 6, Z1 = 13, H = 9, cz = 5; adShell(K, W, Z1, H);
    box(0, 0, cz, 0.95, 3.0, 0.95, C.pil); box(0, 0, cz, 0.95, 3.0, 0.95, C.pil, Math.PI / 4); box(0, 0, cz, 1.4, 0.5, 1.4, mul(C.pil, 0.9));
    for (let i = 0; i < 6; i++) box(0, 3.0 + i * 0.18, cz, 0.95 + i * 0.42, 0.18, 0.95 + i * 0.42, mul(C.pil, 0.96 - (i % 2) * 0.08), i % 2 ? Math.PI / 4 : 0);
    R.sol.push(['disc', 0, 4.1, cz, 1.8]); blk(-0.75, cz - 0.75, 0.75, cz + 0.75);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x0 = sx * 1.3, z0 = cz + sz * 1.3, x1 = sx * (W - 0.6), z1 = cz + sz * 7.4, L = Math.hypot(x1 - x0, z1 - z0); box((x0 + x1) / 2, 3.95, (z0 + z1) / 2, 1.0, 0.25, L, C.pil, Math.atan2(x1 - x0, z1 - z0)); for (const e of [-1, 1]) box((x0 + x1) / 2 + e * 0.48 * Math.cos(Math.atan2(x1 - x0, z1 - z0)), 4.2, (z0 + z1) / 2 - e * 0.48 * Math.sin(Math.atan2(x1 - x0, z1 - z0)), 0.06, 0.7, L, C.trim, Math.atan2(x1 - x0, z1 - z0)); }
    for (const s of [-1, 1]) { box(s * (W - 0.6), 3.9, (Z1 - 3) / 2, 1.2, 0.3, Z1 + 3, C.pil); box(s * (W - 1.2), 4.2, (Z1 - 3) / 2, 0.08, 0.7, Z1 + 3, C.trim); }
    box(0, 3.9, Z1 - 0.6, 2 * W, 0.3, 1.2, C.pil);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { box(s * (W - 0.05), 0.9, -1 + i * 3.2, 0.1, 2.2, 1.6, C.dark); box(s * (W - 0.05), 5.4, -1 + i * 3.2, 0.1, 2.0, 1.4, C.dark); }
    S.pillar = [1.9, cz - 2.6]; V.pillar = [1.6, 1.7, cz - 5.4, 0, 3.3, cz];
    S.bridges = [-3.6, cz + 3.2]; V.bridges = [-3.8, 1.5, cz + 4.4, 2.6, 4.3, cz - 3.0];
    S.seat = [2.8, cz + 2.8]; V.seat = [3.4, 1.4, cz + 3.6, 0, 4.4, cz];
    S.find = [-5.2, 0.05, 11.8];
    R.people.push([-3.0, 0, 1.0, 0.5, 9], [3.6, 0, 9.4, -2.4, 11]);
  } else if (v === 'durbar') {   // the Khilwat Mubarak: white and gold, nineteen crystal chandeliers, the marble platform of the royal seat
    const W = 7, Z1 = 22, H = 8; adShell(K, W, Z1, H);
    for (const s of [-1, 1]) for (let z = 1.5; z < 19; z += 4) { pil(s * 5.4, z - 0.35, H, 0.45); pil(s * 5.4, z + 0.35, H, 0.45); }
    box(0, 0, 9, 3.2, 0.02, 20, [0.62, 0.14, 0.12]);
    let n = 0; for (let z = 1; z < 20 && n < 19; z += 3) for (const x of [-2.8, 0, 2.8]) { if (n >= 19 || (z > 18 && x)) continue; R.sol.push(['chand', x, H - 1.8, z, 0.85]); n++; }
    box(0, 0, 20.2, 6, 0.6, 3.0, AD_STYLE.marble.pil); blk(-3, 18.7, 3, 22);
    R.sol.push(['takht', 0, 0.6, 20.4]);
    S.chand = [0, 8]; V.chand = [1.6, 1.3, 6.0, 0, H - 1.8, 12.5];
    S.takht = [0, 16.6]; V.takht = [0.9, 1.9, 15.8, 0, 1.0, 20.4];
    S.hall = [-3.6, 3]; V.hall = [-3.4, 1.8, 1.6, 2.6, 4.0, 16];
    S.find = [6.2, 0.05, 20.8];
    R.people.push([3.6, 0, 6.0, -0.4, 9], [-3.4, 0, 13.0, 0.6, 11]);
  } else if (v === 'dome') {   // the Durbar Hall: round, under the dome; the Buddha on crimson against the wall, the President's chair before him
    const rad = 10, cz = 10.5, WH = 8, DH = 8; R.H = WH + DH;
    R.inside = (x, z) => { const d = Math.hypot(x, z - cz); if (!(d < rad - 0.5 || (Math.abs(x) < 0.95 && z > -2.2 && z < cz - rad + 1))) return false; return true; };
    box(0, -0.6, cz - 1, 2 * rad + 2, 0.6, 2 * rad + 6, C.floor);
    for (let i = 0; i < 6; i++) R.sol.push(['ringfl', 0, 0.01, cz, rad - 1 - i * 1.5, i % 2 ? [0.62, 0.5, 0.36] : [0.86, 0.82, 0.74]]);
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, x = Math.sin(a) * (rad + 0.3), z = cz - Math.cos(a) * (rad + 0.3); if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.12) continue; box(x, 0, z, 2.4, WH, 0.6, C.wall, -a); }
    for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * Math.PI * 2, x = Math.sin(a) * (rad - 1.2), z = cz - Math.cos(a) * (rad - 1.2); if (Math.cos(a) > 0.93 || Math.cos(a) < -0.93) continue; box(x, 0, z, 0.55, WH, 0.55, [0.88, 0.8, 0.6]); blk(x - 0.35, z - 0.35, x + 0.35, z + 0.35); }
    for (let k = 0; k < 8; k++) { const r = (rad + 0.6) * (1 - k / 8.6), y = WH + k * DH / 8; for (let i = 0; i < 24; i++) { const a = (i + 0.5 * k) / 24 * Math.PI * 2; box(Math.sin(a) * r, y, cz - Math.cos(a) * r, r * 0.29, DH / 8 + 0.05, 1.3, mul(C.ceil, 0.95 + k * 0.01), -a); } }
    R.ceil.push([0, WH + DH * 0.78, cz - 4, cz + 4, 4, 0.02, C.ceil[0], C.ceil[1], C.ceil[2], 0.35], [0, WH + 0.2, cz - 8, cz + 8, 8, 0.012, C.ceil[0], C.ceil[1], C.ceil[2], 0.2]);
    for (const s of [-1, 1]) box(s * 1.25, 0, (-3 + cz - rad) / 2, 0.5, 3.4, cz - rad + 3, C.wall); box(0, 3.4, (-3 + cz - rad) / 2, 3, 0.5, cz - rad + 3, C.wall); box(0, 0, -3.3, 3, 3.4, 0.6, C.wall);
    R.sol.push(['glow', 0, 1.6, -3.0, 0.95, 1.6]); S.door = [0, -1.6]; S.guide = [1.9, cz - rad + 1.6, -0.4];
    const bz = cz + rad - 1.6; box(0, 0, bz + 0.6, 3.4, 5.0, 0.25, [0.55, 0.06, 0.08]); box(0, 0, bz, 1.7, 1.1, 1.3, AD_STYLE.marble.pil);
    R.sol.push(['statue', 0, 1.1, bz], ['chair', 0, 0, bz - 2.0]); blk(-1.3, bz - 2.7, 1.3, bz + 1.0);
    S.buddha = [0, bz - 4.4]; V.buddha = [0.8, 2.7, bz - 6.0, 0, 2.7, bz];
    S.chair = [2.8, bz - 2.4]; V.chair = [2.9, 1.6, bz - 3.4, 0, 0.8, bz - 2.0];
    S.dome = [-3.0, cz - 2.0]; V.dome = [-2.5, 1.5, cz - 3.0, 0, WH + DH - 1, cz];
    S.find = [-6.2, 0.05, cz + 6.2];
    R.people.push([3.8, 0, cz - 2.6, -0.6, 9], [-4.6, 0, cz + 1.8, 1.4, 11]);
  } else if (v === 'mantapa') {   // the Kalyana Mantapa: eight-sided, iron pillars in threes, the stained-glass peacock dome
    const rad = 8.5, cz = 10, WH = 7; R.H = WH + 2.2;
    R.inside = (x, z) => { const d = Math.hypot(x, z - cz); return d < rad - 0.5 || (Math.abs(x) < 0.95 && z > -2.2 && z < cz - rad + 1); };
    box(0, -0.6, cz - 1, 2 * rad + 2, 0.6, 2 * rad + 6, C.floor);
    R.sol.push(['peafl', 0, 0.012, cz, 4.4]);
    const fw = 2 * (rad + 0.3) * Math.tan(Math.PI / 8) + 0.1;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = Math.sin(a) * (rad + 0.3), z = cz - Math.cos(a) * (rad + 0.3);
      if (i === 0) { for (const s of [-1, 1]) box(s * (fw / 4 + 0.55), 0, z, fw / 2 - 1.1, WH, 0.6, C.wall); box(0, 3.2, z, 2.2, WH - 3.2, 0.6, C.wall); continue; }
      box(x, 0, z, fw, WH, 0.6, C.wall, -a); R.sol.push(['paint', Math.sin(a) * (rad - 0.03), 1.4, cz - Math.cos(a) * (rad - 0.03), a, fw * 0.7, 1.9]); }
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4, x = Math.sin(a) * 4.8, z = cz - Math.cos(a) * 4.8; R.sol.push(['iron', x, z, WH]); blk(x - 0.45, z - 0.45, x + 0.45, z + 0.45); }
    box(0, WH, cz, 2 * rad + 1, 0.4, 2 * rad + 1, mul(C.ceil, 0.8)); R.sol.push(['glass', 0, WH + 0.0, cz, 4.6]);
    R.ceil.push([0, WH - 0.06, cz - rad, cz + rad, rad, 0.01, C.ceil[0], C.ceil[1], C.ceil[2], 0.2]);
    for (const s of [-1, 1]) box(s * 1.25, 0, (-3 + cz - rad) / 2, 0.5, 3.4, cz - rad + 3, C.wall); box(0, 3.4, (-3 + cz - rad) / 2, 3, 0.5, cz - rad + 3, C.wall); box(0, 0, -3.3, 3, 3.4, 0.6, C.wall);
    R.sol.push(['glow', 0, 1.6, -3.0, 0.95, 1.6]); S.door = [0, -1.6]; S.guide = [1.9, cz - rad + 1.6, -0.4];
    S.glass = [0, cz - 1.4]; V.glass = [0.4, 1.4, cz - 3.2, 0, WH + 0.2, cz + 0.5];
    S.paint = [-5.6, cz + 2.4]; V.paint = [-4.6, 1.6, cz + 1.6, -7.6, 2.4, cz + 3.2];
    const na = 1.5 * Math.PI / 4; S.pillars = [2.6, cz - 2.6]; V.pillars = [2.2, 1.4, cz - 3.8, Math.sin(na) * 4.8, 3.6, cz - Math.cos(na) * 4.8];
    S.find = [-5.6, 0.05, cz - 4.4];
    R.people.push([-3.2, 0, cz + 4.6, 2.6, 11], [4.4, 0, cz + 3.2, -2.0, 9]);
  } else {   // Mor Chowk: an open courtyard, chequered floor, three glass peacocks in the back wall, balconies above
    const W = 7, Z1 = 12, H = 9; adShell(K, W, Z1, H, true);
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) box(-W + 1 + i * 2, 0, -1 + j * 2, 2, 0.015, 2, [0.12, 0.12, 0.13]);
    for (const x of [-4.2, 0, 4.2]) { box(x, 0.9, Z1 - 0.05, 2.6, 3.6, 0.12, [0.1, 0.2, 0.45]); R.sol.push(['mor', x, 1.0, Z1 - 0.15]); for (const s of [-1, 1]) box(x + s * 1.4, 0.9, Z1 - 0.1, 0.18, 3.8, 0.2, C.trim); box(x, 4.5, Z1 - 0.1, 3.0, 0.25, 0.25, C.trim); }
    for (const x of [-4.8, -1.6, 1.6, 4.8]) R.sol.push(['jharokha', x, 5.6, Z1 - 0.35, 0]);
    for (const s of [-1, 1]) for (const z of [2, 6]) R.sol.push(['jharokha', s * (W - 0.35), 5.6, z, s]);
    S.pea = [0, 8.2]; V.pea = [0.6, 1.9, 7.2, 0, 2.7, 11.8];
    S.mosaic = [-4.2, 9.8]; V.mosaic = [-3.8, 1.9, 9.6, -4.2, 2.7, 11.8];
    S.jharokha = [4.2, 3.6]; V.jharokha = [3.8, 1.5, 2.6, 6.6, 5.9, 6.4];
    S.find = [6.2, 0.05, -1.8];
    R.people.push([-3.0, 0, 6.0, 0.3, 11], [3.0, 0, 8.6, -0.2, 9]);
  }
}

// a hall of mirrors: every wall and the ceiling set with little mirrors that catch the light
function adMirror(D, K) {
  const { R, C, box, blk } = K, S = R.spot, V = R.view, W = 5.5, Z1 = 13, H = 5.6; adShell(K, W, Z1, H);
  for (const s of [-1, 1]) for (let z = 0; z < 12; z += 2.4) { box(s * (W - 0.05), 0, z + 1.2, 0.1, 0.9, 2.2, [0.95, 0.93, 0.9]); box(s * (W - 0.04), 3.6, z + 1.2, 0.08, 0.2, 2.3, C.trim); }
  // panels of mirror-work in gold borders, two rows on every wall, each with a flower of little convex mirrors; the ceiling strewn with them
  const silver = [0.72, 0.74, 0.78], panel = (x, y, z, side, w, hh) => {   // side: -1/1 a side wall (facing in along x), 0 the back wall
    const nx = side ? -side * 0.04 : 0, nz = side ? 0 : -0.04, sx = side ? 0.04 : w, sz = side ? w : 0.04;
    box(x + nx, y, z + nz, sx, hh, sz, silver);
    for (const e of [-1, 1]) { box(x + nx * 1.6 + (side ? 0 : e * w / 2), y, z + nz * 1.6 + (side ? e * w / 2 : 0), side ? 0.05 : 0.07, hh, side ? 0.07 : 0.05, C.trim); }
    box(x + nx * 1.6, y + hh - 0.04, z + nz * 1.6, side ? 0.05 : w, 0.07, side ? w : 0.05, C.trim); box(x + nx * 1.6, y, z + nz * 1.6, side ? 0.05 : w, 0.07, side ? w : 0.05, C.trim);
    const cy = y + hh / 2, px = x + nx * 2, pz = z + nz * 2;
    R.tiles.push([px, cy, pz]); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, r = Math.min(w, hh) * 0.3, u = Math.cos(a) * r; R.tiles.push([px + (side ? 0 : u), cy + Math.sin(a) * r, pz + (side ? u : 0)]); }
    for (const c of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const u = c[0] * w * 0.38; R.tiles.push([px + (side ? 0 : u), cy + c[1] * hh * 0.38, pz + (side ? u : 0)]); }
  };
  for (const row of [[1.1, 1.5], [2.9, 1.9]]) {
    for (let i = 0; i < 5; i++) for (const s2 of [-1, 1]) panel(s2 * W, row[0], -0.6 + i * 2.6, s2, 2.1, row[1]);
    for (let i = 0; i < 4; i++) panel(-W + 1.4 + i * (2 * W - 2.8) / 3, row[0], Z1, 0, 2.2, row[1]);
  }
  let h = 1.7; const rnd = () => (h = (h * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 110; i++) R.tiles.push([-W + rnd() * 2 * W, H - 0.03, -2.6 + rnd() * (Z1 + 2.5)]);
  R.ceil[0][9] = 0.2;
  if (D.v === 'amber') {
    R.sol.push(['candle', -1.6, 0, 10.6]); blk(-1.9, 10.3, -1.3, 10.9);
    R.sol.push(['jali', W - 0.04, 1.0, 8.4, 2.4, 2.4]);
    S.mirrors = [0, 6]; V.mirrors = [0.8, 1.5, 4.6, 0, 5.0, 10];
    S.candle = [-1.6, 9.4]; V.candle = [-0.4, 1.6, 7.6, 0, 3.8, 12.4];
    S.view = [4.0, 8.4]; V.view = [3.2, 1.7, 7.4, 5.5, 2.2, 8.4];
    S.find = [-4.8, 0.05, 12.2];
  } else {
    box(0, 0, 8, 5.4, 0.04, 5.4, [0.3, 0.55, 0.72]); box(0, 0, 8, 2.4, 0.55, 2.4, AD_STYLE.marble.pil); blk(-2.7, 5.3, 2.7, 10.7);
    R.sol.push(['fount', 0, 0.04, 8, 2.3], ['seat', 0, 0.55, 8.3]);
    for (let i = 0; i < 4; i++) R.sol.push(['frame', -W + 0.04, 2.0, 2.2 + i * 2.6, 1.6, 1.3, i]);
    S.mirrors = [0, 3.4]; V.mirrors = [0.8, 1.5, 2.0, 0, 5.0, 9];
    S.fount = [3.6, 6.4]; V.fount = [3.4, 1.7, 5.4, 0, 0.6, 8];
    S.paint = [-3.6, 5.0]; V.paint = [-2.8, 1.6, 4.0, -5.5, 2.4, 6.2];
    S.find = [4.6, 0.05, 12.0];
  }
  R.people.push([3.4, 0, 2.6, -0.6, 11], [-3.6, 0, 11.4, 2.6, 9]);
}

// a cave cut into the rock: a chaitya (a long vaulted hall with a stupa), a vihara (a square hall of cells), or Elephanta
function adCave(D, K) {
  const { R, C, box, blk, mul } = K, S = R.spot, V = R.view, v = D.v;
  if (v === 'chaitya') {
    const cz = 20, W = 4.4, WH = 5.2, VR = 3.0;
    R.H = WH + VR;
    R.inside = (x, z) => { const d = Math.hypot(x, z - cz); return ((Math.abs(x) < W - 0.4 && z > -2.2 && z < cz) || (d < W - 0.4 && z >= cz)) && d > 2.3; };
    box(0, -0.6, 11, 2 * W + 2, 0.6, 30, C.floor);
    for (const s of [-1, 1]) box(s * (W + 0.3), 0, (cz - 3) / 2, 0.6, WH, cz + 3, C.wall);
    for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + i / 11 * Math.PI; box(Math.sin(a) * (W + 0.3), 0, cz + Math.cos(a) * (W + 0.3), 1.4, WH, 0.6, C.wall, -a + Math.PI); }
    for (const s of [-1, 1]) box(s * (W - 0.6), WH - 0.4, (cz - 3) / 2, 1.2, 0.4, cz + 3, C.ceil);
    // the vault: a half-round roof on the pillar lines, ribbed from the door to the apse
    const rib = D.wood ? [0.4, 0.27, 0.15] : mul(C.ceil, 1.1);
    // each piece of the arc a box spanning its own rise and run, so the roof closes with no gaps
    const arc = (r, j, n) => { const a0 = j / n * Math.PI, a1 = (j + 1) / n * Math.PI, x0 = -Math.cos(a0) * r, x1 = -Math.cos(a1) * r, y0 = Math.sin(a0) * r, y1 = Math.sin(a1) * r; return [(x0 + x1) / 2, WH + Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)]; };
    for (let j = 0; j < 14; j++) { const [x, y, w, hh] = arc(VR + 0.25, j, 14); box(x, y - 0.12, (cz - 3) / 2, w + 0.3, hh + 0.35, cz + 3, C.ceil); }
    for (let j = 2; j < 12; j++) { const [x, y, w] = arc(VR + 0.1, j, 14); R.ceil.push([x, y - 0.02, -2.4, cz, w * 0.55, 0.01, C.ceil[0], C.ceil[1], C.ceil[2], 0.16]); }
    for (let z = -1.5; z < cz; z += 1.25) R.sol.push(['rib', z, WH, VR - 0.08, rib]);
    for (let k = 0; k < 6; k++) { const r = VR * (1 - k / 7), y = WH + k * VR / 6; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i + 0.5) / 10 * Math.PI; box(Math.sin(a) * r, y, cz + Math.cos(a) * r, r * 0.34, VR / 6 + 0.05, 0.9, C.ceil, -a + Math.PI); } }
    R.ceil.push([0, WH + VR - 0.4, -2, cz, 1.6, 0.03, C.ceil[0], C.ceil[1], C.ceil[2], 0.12]);
    // the pillars: two rows down the hall and round the apse behind the stupa
    const P = []; for (let z = 1.2; z < cz; z += 1.9) for (const s of [-1, 1]) P.push([s * VR, z, 1]);
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI; P.push([Math.sin(a) * VR, cz + Math.cos(a) * VR, 0]); }
    for (const [x, z, cap] of P) { box(x, 0, z, 0.5, WH, 0.5, C.pil); box(x, 0, z, 0.5, WH, 0.5, C.pil, Math.PI / 4); blk(x - 0.33, z - 0.33, x + 0.33, z + 0.33); if (cap && D.wood) R.sol.push(['kcap', x, WH - 0.9, z]); }
    // the stupa at the end, under its umbrella; at Ellora the Buddha sits before it
    R.sol.push(['stupa', 0, 0, cz, D.wood ? 1 : 0]);
    if (!D.wood) { box(0, 0, cz - 1.8, 1.8, 1.0, 1.1, C.pil); R.sol.push(['budS', 0, 1.0, cz - 1.75, 1.9]); blk(-0.95, cz - 2.4, 0.95, cz - 1.2); }
    // the front wall with the door, and the great horseshoe window over it
    for (const s of [-1, 1]) box(s * 2.85, 0, -3.3, 3.1, WH + VR, 0.6, C.wall); box(0, 3.3, -3.3, 2.6, 1.2, 0.6, C.wall);
    R.sol.push(['glow', 0, 1.6, -3.0, 0.95, 1.6], ['arcw', 0, WH + 0.6, -3.05, 1.8]);
    S.door = [0, -1.6]; S.guide = [1.5, 2.2, -0.4];
    R.walk = [[-W, -2.6, W, cz + W]];
    if (D.wood) { S.stupa = [0, 15.6]; V.stupa = [0.8, 1.8, 15.0, 0, 3.8, cz]; S.ribs = [0, 7]; V.ribs = [0.3, 1.5, 5.4, 0, WH + 2.6, 12]; S.pillars = [-1.7, 9.2]; V.pillars = [-1.3, 1.5, 7.8, -VR, WH - 0.6, 10.7]; }
    else { S.buddha = [0, 15.2]; V.buddha = [0.6, 1.8, 14.6, 0, 2.4, cz - 1.75]; S.ribs = [0, 7]; V.ribs = [0.3, 1.5, 5.4, 0, WH + 2.6, 12]; S.window = [0, 4.0]; V.window = [0.4, 1.4, 5.6, 0, WH + 0.4, -3]; }
    S.find = [3.8, 0.05, 2.2];
    R.people.push([1.4, 0, 11.0, 0.3, 9], [-3.7, 0, 14.0, 0.6, 11]);
  } else if (v === 'vihara') {   // Ajanta Cave 1: a square hall, a square of pillars, monks' cells round it, the shrine at the back, painted walls
    const W = 8, Z1 = 13, H = 4.4; adShell(K, W, Z1, H, 0, 2.2);
    for (const s of [-1, 1]) for (let z = 1.2; z <= 10.6; z += 1.88) { box(s * 4.6, 0, z, 0.55, H, 0.55, C.pil); R.sol.push(['acap', s * 4.6, H - 0.7, z]); blk(s * 4.6 - 0.35, z - 0.35, s * 4.6 + 0.35, z + 0.35); }
    for (let x = -2.7; x <= 2.7; x += 1.8) { box(x, 0, 10.6, 0.55, H, 0.55, C.pil); R.sol.push(['acap', x, H - 0.7, 10.6]); blk(x - 0.35, 10.25, x + 0.35, 10.95); }
    for (const s of [-1, 1]) for (let z = 1.5; z < 11; z += 3.2) { box(s * (W - 0.03), 0, z, 0.06, 2.0, 1.0, C.dark); R.sol.push(['mural', s * (W - 0.03), 2.4, z + 1.6, s > 0 ? Math.PI / 2 : -Math.PI / 2, 1.8]); }
    // the shrine: a small dark chamber cut behind the door, the seated Buddha inside lit by a lamp
    const sc = mul(C.dark, 1.6); box(0, -0.6, Z1 + 2.6, 5.6, 0.6, 4.4, C.floor); for (const sd of [-1, 1]) box(sd * 2.5, 0, Z1 + 2.6, 0.6, 3.4, 4.4, sc);
    box(0, 0, Z1 + 4.9, 5.6, 3.4, 0.6, sc); box(0, 3.4, Z1 + 2.6, 5.6, 0.6, 4.6, sc); K.lamp(1.3, 0.15, Z1 + 1.0, 0.5); K.lamp(-1.3, 0.15, Z1 + 1.0, 0.5);
    R.sol.push(['budS', 0, 0.9, Z1 + 2.4, 2.0], ['plinth', 0, 0, Z1 + 2.4], ['padma', -2.6, 0.6, Z1 - 0.03], ['padma', 2.6, 0.6, Z1 - 0.03, 1]);
    R.sol.push(['mural', -5.6, 2.2, Z1 - 0.03, Math.PI, 2.6], ['mural', 5.6, 2.2, Z1 - 0.03, Math.PI, 2.6]);
    R.ceil[0] = [0, H - 0.04, -3, Z1, W, 0.02 / W, 0.62, 0.42, 0.26, 0.35];
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) K.lamp(s * 2.4, 0.15, 2 + i * 2.6, 0.5);
    S.buddha = [0, 11.6]; V.buddha = [0.4, 1.6, 11.0, 0, 1.9, Z1 + 2.4];
    S.padma = [-2.6, 11.7]; V.padma = [-1.75, 1.7, 10.2, -2.6, 1.9, Z1];
    S.cells = [6.3, 5.2]; V.cells = [5.6, 1.6, 4.2, W, 1.2, 6.3];
    S.find = [-7.2, 0.05, 11.8];
    R.people.push([-2.0, 0, 6.0, 0.4, 9], [6.2, 0, 9.2, -0.6, 11]);
  } else {   // Elephanta: a pillared hall in the rock, the Trimurti in the back wall, the square linga shrine to one side
    const W = 11, Z1 = 20, H = 6.6; adShell(K, W, Z1, H);
    const cols = [[-7.4, [2.5, 6, 9.5, 13, 16.5]], [-2.8, [2.5, 6, 9.5, 13]], [2.8, [2.5, 6, 9.5, 13]], [7.4, [2.5, 16.5]]];
    for (const [x, zs] of cols) for (const z of zs) { box(x, 0, z, 0.95, 1.8, 0.95, C.pil); box(x, 1.8, z, 0.8, H - 3.2, 0.8, C.pil); R.sol.push(['cush', x, H - 1.4, z]); box(x, H - 0.55, z, 1.3, 0.55, 1.3, C.pil); blk(x - 0.55, z - 0.55, x + 0.55, z + 0.55); }
    box(0, 0, Z1 - 0.35, 7.6, H, 0.7, mul(C.wall, 0.82)); box(0, 0, Z1 - 0.6, 6.4, 0.9, 0.6, C.pil);
    R.sol.push(['tri', 0, 0.9, Z1 - 1.0]);
    for (const s of [-1, 1]) R.sol.push(['stone', s * 4.4, 0, Z1 - 0.9, Math.PI, 2.1, 0]);
    blk(-4.9, Z1 - 1.5, 4.9, Z1);
    // the shrine: a square cella with four doors, the linga inside, doorkeepers either side of each door
    const sx = 7.2, sz = 9.0, hs = 2.2;
    for (const [dx, dz, along] of [[-1, 0, 0], [1, 0, 0], [0, -1, 1], [0, 1, 1]]) for (const s of [-1, 1]) { const cx = sx + dx * hs + (along ? s * 1.35 : 0), czz = sz + dz * hs + (along ? 0 : s * 1.35); box(cx, 0, czz, along ? 1.7 : 0.4, 3.4, along ? 0.4 : 1.7, C.pil); }
    box(sx, 3.4, sz, 2 * hs + 0.4, 0.6, 2 * hs + 0.4, C.pil); blk(sx - hs - 0.3, sz - hs - 0.3, sx + hs + 0.3, sz + hs + 0.3);
    R.sol.push(['lingaS', sx, 0, sz]); for (const s of [-1, 1]) R.sol.push(['stone', sx - hs - 0.6, 0, sz + s * 1.6, -Math.PI / 2, 1.7, 1]);
    blk(sx - hs - 1.0, sz - 2.1, sx - hs, sz - 1.1); blk(sx - hs - 1.0, sz + 1.1, sx - hs, sz + 2.1);
    R.sol.push(['ganga', -6.8, 0.6, Z1 - 0.05]); box(-6.8, 0.4, Z1 - 0.05, 3.6, 4.4, 0.1, mul(C.wall, 0.78));
    for (let i = 0; i < 5; i++) K.lamp(-1.4 + i * 0.7, 0.12, Z1 - 2.0, 0.5);
    S.tri = [0, 14.8]; V.tri = [0.6, 2.2, 11.6, 0, 3.3, Z1 - 1.0];
    S.linga = [3.6, 9.0]; V.linga = [3.6, 1.5, 8.3, sx, 0.9, sz];
    S.ganga = [-5.0, 15.2]; V.ganga = [-4.6, 1.7, 14.6, -6.8, 2.6, Z1];
    S.find = [10.0, 0.05, 1.2];
    R.people.push([-4.6, 0, 8.0, 0.6, 9], [1.6, 0, 6.2, -0.2, 11], [-1.2, 0, 16.4, 0.1, 9]);
  }
}

// a step-well: open to the sky, steps down into a pit to the water
function adWell(D, K) {
  const { R, C, box, blk, mul } = K, S = R.spot, V = R.view;
  if (D.v === 'chand') {
    const dn = 9, z0 = 1, z1 = 16, Zw = 17.4, Ze = 22, HW = 10;
    R.floor = (x, z) => z < z0 ? 0 : z < z1 ? -(z - z0) / (z1 - z0) * dn : -dn;
    R.walk = [[-3.5, -2.6, 3.5, z0 + 0.3], [-1.6, z0 - 0.3, 1.6, z1 + 0.3], [-4.2, z1 - 0.2, 4.2, Zw - 0.05]];
    R.H = 12;
    box(0, -0.6, (-3 + z0) / 2, 2 * HW + 1, 0.6, z0 + 3, C.floor);
    for (let k = 0; k < 30; k++) { const za = z0 + k * (z1 - z0) / 30, y = -(k + 1) * dn / 30; box(0, y - 0.3, za + (z1 - z0) / 60, 3.2, 0.3 + 0.01, (z1 - z0) / 30, mul(C.floor, k % 2 ? 0.92 : 1)); }
    box(0, -dn - 0.6, (z1 + Zw) / 2, 2 * HW, 0.6, Zw - z1, C.floor);
    // the terraces on three sides, each storey a little further in; little flights of steps zig-zag up their faces
    const lv = 15;
    for (let j = 0; j <= lv; j++) {
      const y = -j * dn / lv, hw = 4.6 + (lv - j) * (HW - 4.6) / lv, zf = z0 + j * (z1 - z0) / lv;
      for (const s of [-1, 1]) {
        box(s * (hw + (HW + 0.6 - hw) / 2), y - 0.6, (zf + Ze) / 2, HW + 0.6 - hw, 0.6, Ze - zf, mul(C.wall, j % 2 ? 0.94 : 1));
        box(s * (1.6 + (hw - 1.6) / 2 + 0.0), y - 0.6, (zf - 3) / 2 + 0.0, hw - 1.6, 0.6, zf + 3, mul(C.wall, j % 2 ? 0.94 : 1));
        for (let t = 0; t < 3; t++) { const zz = zf + 1.2 + t * (Ze - zf) / 3.2; box(s * (hw + 0.25), y - 0.6 + 0.3, zz, 0.5, 0.3, 0.6, mul(C.trim, 1.1), s * 0.0); box(s * (hw + 0.25), y - 0.6 + 0.15, zz + 0.6, 0.5, 0.15, 0.6, mul(C.trim, 1.15)); }
      }
    }
    for (const s of [-1, 1]) box(s * (1.6 + 0.12), -dn, (z0 + z1) / 2 - 3, 0.24, dn + 0.9, z1 - z0 + 6, C.trim);
    // the water, and the galleries of the fourth side rising out of it
    box(0, -dn - 1.2, (Zw + Ze) / 2, 2 * HW, 0.95, Ze - Zw + 0.4, [0.22, 0.36, 0.3]); blk(-HW, Zw, HW, Ze + 1);
    box(0, -dn - 0.6, Ze + 0.3, 2 * HW + 1, dn + 3.6, 0.6, C.wall);
    for (let fl = 0; fl < 4; fl++) for (let i = -3; i <= 3; i++) { const y = -dn + 0.6 + fl * 2.9; box(i * 2.4, y, Ze - 0.02, 1.5, 2.0, 0.06, C.dark); box(i * 2.4 + 1.2, y - 0.2, Ze - 0.4, 0.4, 2.6, 0.4, C.pil); }
    for (const s of [-1, 1]) box(s * (HW + 0.9), -0.2, (-3 + Ze) / 2, 0.6, 3.0, Ze + 4, C.wall); box(0, -0.2, -3.6, 2 * HW + 2, 3.0, 0.6, C.wall);
    R.ceil.push([0, 14, -12, 32, 26, 0.02, AD_SKY[0], AD_SKY[1], AD_SKY[2], 1.3]);
    adDoor(K, 3.5, 3.4); S.guide = [2.8, 0.3, -0.9];
    S.steps = [-2.3, 0.7]; V.steps = [1.2, 5.6, -2.0, -4.2, -5.5, 14];
    S.gallery = [-3.0, 16.8]; V.gallery = [-2.4, 1.6, 16.2, 0, 4.4, Ze];
    S.water = [2.6, 17.0]; V.water = [1.8, 1.5, 16.2, 0.4, -0.3, 19.6];
    S.find = [1.1, R.floor(0, 9) + 0.05, 9.0];   // on a step halfway down
    R.people.push([-4.4, 0, 0.6, 0.8, 9], [3.4, -dn, 16.6, 0.2, 11]);
  } else {   // Agrasen ki Baoli: one long flight down between high walls of arched niches, the water and the round well at the end
    const W = 4.6, dn = 8, z0 = 1, z1 = 23, Zw = 25, Ze = 30;
    R.floor = (x, z) => z < z0 ? 0 : z < z1 ? -(z - z0) / (z1 - z0) * dn : -dn;
    R.walk = [[-W + 0.2, -2.6, W - 0.2, Zw - 0.05]];
    R.H = 12;
    box(0, -0.6, (-3 + z0) / 2, 2 * W + 1.2, 0.6, z0 + 3, C.floor);
    for (let k = 0; k < 44; k++) { const za = z0 + k * (z1 - z0) / 44, y = -(k + 1) * dn / 44; box(0, y - 0.6, za + (z1 - z0) / 88, 2 * W, 0.6, (z1 - z0) / 44, mul(C.floor, k % 2 ? 0.93 : 1)); }
    box(0, -dn - 0.6, (z1 + Zw) / 2, 2 * W, 0.6, Zw - z1, C.floor);
    box(0, -dn - 1.2, (Zw + Ze) / 2, 2 * W, 0.95, Ze - Zw, [0.24, 0.32, 0.28]); blk(-W, Zw, W, Ze + 2);
    for (const s of [-1, 1]) { box(s * (W + 0.3), -dn - 0.6, (-3 + Ze) / 2, 0.6, dn + 7.6, Ze + 3.6, C.wall);
      for (let row = 0; row < 4; row++) for (let z = -1; z < Ze; z += 2.4) { const y = -dn + 0.8 + row * 3.0, f = R.floor(0, z); if (y < f + 0.4 && y + 2.0 > f) continue; if (y < f) continue; box(s * (W - 0.02), y, z + 1.2, 0.05, 2.0, 1.4, C.dark); R.sol.push(['archtop', s * (W - 0.03), y + 2.0, z + 1.2, s, 0.7]); } }
    box(0, -dn - 0.6, Ze + 0.3, 2 * W + 1.2, dn + 7.6, 0.6, C.wall);
    R.sol.push(['wellmouth', 0, -dn + 1.8, Ze - 0.02, 1.4]);
    R.ceil.push([0, 14, -12, 40, 22, 0.02, AD_SKY[0], AD_SKY[1], AD_SKY[2], 1.3]);
    adDoor(K, W, 7); S.guide = [3.2, 0.6, -0.9];
    S.arches = [0, 5.0]; V.arches = [-0.5, 1.6, 3.6, -W, 1.0, 12];
    S.water = [1.6, 24.3]; V.water = [1.0, 1.5, 23.4, 0, -0.3, 27];
    S.well = [-1.6, 24.0]; V.well = [-1.2, 1.6, 23.2, 0, 1.9, Ze];
    S.find = [3.6, R.floor(0, 12) + 0.05, 12.0];
    R.people.push([2.6, 0, -0.6, -0.8, 11], [-2.4, R.floor(0, 12), 12, 0.2, 9]);
  }
}

// the Cellular Jail: a corridor of cells along one wing, the verandah open on the courtyard, the watchtower across it
function adJail(D, K) {
  const { R, C, box, blk, mul } = K, S = R.spot, V = R.view, Z1 = 29.4, H = 3.4, n = 10, c0 = 3.0, cw = 2.6, open = 2;
  R.H = H;
  R.walk = [[-1.35, -2.6, 1.35, Z1 - 0.05], [1.2, c0 + open * cw + 0.18, 4.1, c0 + (open + 1) * cw - 0.18]];
  box(0, -0.6, 13, 12, 0.6, 34, C.floor);
  box(-12, -0.7, 15, 21, 0.6, 50, [0.4, 0.55, 0.3]);
  box(1.4, H, 13, 6.4, 0.4, 34, C.ceil); R.ceil.push([1.4, H - 0.04, -3, Z1, 3, 0.01, C.ceil[0], C.ceil[1], C.ceil[2], 0.25]);
  R.ceil.push([-12, 22, -20, 50, 30, 0.02, AD_SKY[0], AD_SKY[1], AD_SKY[2], 1.3]);
  box(4.55, 0, 13, 0.3, H, 34, C.wall); box(0, 0, Z1 + 0.3, 9.4, H, 0.6, C.wall);
  // the verandah: pillars and arches open on the courtyard, a low wall between them
  for (let z = -2; z <= Z1; z += 2.6) { box(-1.75, 0, z, 0.45, H, 0.45, C.pil); }
  box(-1.75, 0, 13, 0.25, 0.9, 34, C.pil); box(-1.75, H - 0.6, 13, 0.45, 0.6, 34, C.pil);
  // the cells: a wall between each, a barred door, a small window high in the back
  box(1.6, 0, c0 / 2 - 1.5, 0.3, H, c0 + 0.1, C.wall);
  for (let i = 0; i <= n; i++) box(3.0, 0, c0 + i * cw, 3.1, H, 0.25, C.wall);
  for (let i = 0; i < n; i++) { const z = c0 + i * cw + cw / 2;
    R.sol.push(['bars', 1.5, z, cw - 0.3, i === open ? 1 : 0]);
    R.sol.push(['cellwin', 4.38, 2.6, z]);
    if (i !== open) blk(1.45, c0 + i * cw, 4.6, c0 + (i + 1) * cw); }
  for (let i = 0; i <= n; i++) blk(1.45, c0 + i * cw - 0.13, 4.6, c0 + i * cw + 0.13);
  R.sol.push(['plaque', 1.44, 1.0, 1.4, 2.4], ['portrait', 1.44, 1.6, c0 + (n - 1) * cw + cw / 2]);
  // across the courtyard: another wing of three storeys and the central tower
  box(-16, 0, 14, 3.4, 10, 34, C.wall); for (let fl = 0; fl < 3; fl++) for (let z = -2; z < 30; z += 1.6) box(-14.28, 1 + fl * 3.2, z, 0.06, 1.4, 0.7, C.dark);
  box(-9, 0, Z1 + 6, 5, 16, 5, C.wall); box(-9, 16, Z1 + 6, 6, 0.6, 6, mul(C.wall, 0.85)); R.sol.push(['tower', -9, 16.6, Z1 + 6]);
  box(0, 0, -3.3, 4, H, 0.6, C.wall); R.sol.push(['glow', 0, 1.6, -3.0, 0.95, 1.6]); S.door = [0, -2.1]; S.guide = [-0.9, 4.6, 1.2];
  S.names = [0.7, 1.4]; V.names = [-0.6, 1.6, 0.6, 1.5, 1.7, 1.6];
  S.cell = [3.0, c0 + open * cw + cw / 2]; V.cell = [0.0, 1.6, c0 + open * cw + 0.2, 4.2, 1.6, c0 + open * cw + cw / 2];
  S.tower = [-0.9, 21.0]; V.tower = [-4.0, 4.0, 12.0, -9.4, 10.5, Z1 + 6];
  S.sav = [0.5, c0 + (n - 1) * cw + cw / 2]; V.sav = [-0.6, 1.6, c0 + (n - 1) * cw, 3.8, 1.5, c0 + (n - 1) * cw + cw / 2];
  S.find = [3.7, 0.05, c0 + open * cw + 0.4];
  R.people.push([-0.6, 0, 9.0, 0.3, 9], [0.4, 0, 17.0, 3.0, 11]);
}

// ---- every frame inside (from mandirStep). True: the run skips everything else ----
function adStep(g, r, dt) {
  const D = MD.D, R = MD.R, S = R.spot, [x, z] = mdLocal(g), done = k => (mdBookHere() & MD_STEP[k]) > 0;
  adActStep(dt); AD.dark = Math.max(0, AD.dark - dt); AD.splash = Math.max(0, AD.splash - dt);
  if (AD.echo > 0) { AD.echoT -= dt; if (AD.echoT <= 0) { AD.echo--; AD.echoN++; AD.echoT = 0.42 + AD.echoN * 0.05; if (typeof sfx === 'function') sfx(AD.echoN === 1 ? 'shutter' : 'orb'); mdSay('👏' + ' …clap'.repeat(Math.min(7, AD.echoN))); } }
  if (MD.view > 0) {
    MD.view -= dt; g.walkV = 0;
    if (MD.view <= 0) { MD.view = 0; adSeen(r); }
    MD.hint = (MD.saidT > 0 && MD.said ? MD.said + '\n' : '') + '👁 …'; r.interact = false; return true;
  }
  let act = null;
  const near = (s, d) => s && mdDist(x, z, s) < d;
  const gl = S.find && !done('find') ? Math.hypot(x - S.find[0], z - S.find[2]) : 1e9;
  if (near(S.door, 1.6)) act = ['out', '🚪 E to go out'];
  else if (gl < 1.4) act = ['find', '✨ E to pick up ' + D.find];
  else if (near(S.guide, 1.9)) act = ['ask', '🧑‍🏫 E to talk to the guide'];
  else { let bi = -1, bd = 1.7; D.see.forEach((s, i) => { const d = S[s[0]] ? mdDist(x, z, S[s[0]]) : 1e9; if (d < bd) { bd = d; bi = i; } }); if (bi >= 0) { const s = D.see[bi]; act = ['see' + bi, (s[3] ? AD_DO[s[3]] : '👁 E to look at ') + s[1]]; } }
  if (r.interact) { r.interact = false; if (act) adDo(g, r, act[0]); }
  const have = mdSteps(D), next = have.find(k => !done(k)), w = next ? mdWords(D, next) : null;
  MD.hint = (MD.saidT > 0 && MD.said ? MD.said + '\n' : '') + (act ? act[1] : gl < 5 ? '✨ Something glints nearby…' : w ? 'Next: ' + w[0] + ' ' + w[1] : '🏅 You have seen it all · E at the door to go out');
  mdCard(g, r);
  return true;
}
function adDo(g, r, k) {
  const D = MD.D, N = MD.P.name;
  if (k === 'out') { mandirLeave(g, r); return; }
  if (k === 'find') { if (typeof sfx === 'function') sfx('coin', 3); const n = adFound() + 1; mdMark(r, 'find', 300, '✨ Found ' + D.find + ' · hidden treasures ' + n + ' of ' + Object.keys(ANDAR).length); if (r) { r.coins += 10; spray(r, 12, g.px, g.py + 0.4, g.pz, 2, 2, 1, 0.85, 0.3, 0.1, 0.4); } return; }
  if (k === 'ask') {
    const seen = D.see.every((s, i) => mdHas(N, 'see' + i));
    if (mdHas(N, 'ask')) { mdSay('🧑‍🏫 "Come again! There is always more to see."'); return; }
    if (!seen) { const left = D.see.filter((s, i) => !mdHas(N, 'see' + i)).length; mdSay('🧑‍🏫 "See ' + (left === 1 ? 'the last sight' : 'the ' + left + ' sights') + ' first, then I have a question for you."'); return; }
    if (typeof lrnAsk === 'function' && !lrnAsk(adQuestion(D, N))) mdSay('🧑‍🏫 "Answer the other question first."');
    return;
  }
  const i = +k.slice(3), s = D.see[i]; if (!s) return;
  MD.view = s[3] === 'candle' ? 6 : s[3] === 'echo' ? 5 : 4.5; MD.viewK = k;
  if (s[3] === 'echo') { AD.echo = D.v === 'gol' ? 7 : 4; AD.echoN = 0; AD.echoT = 0.05; }
  else if (s[3] === 'candle') { AD.dark = 9; if (typeof sfx === 'function') sfx('ok'); }
  else if (s[3] === 'water') { AD.splash = 1.5; if (typeof sfx === 'function') sfx('orb'); if (r) spray(r, 14, g.px, g.py - 0.6, g.pz + 1.2, 2, 2, 1, 0.5, 0.7, 0.9, 0.7); }
  else if (adActGo(s[3])) return;   // the clock, the rocket, the stamp... (andar2.js)
  else if (s[3] === 'cell') { if (typeof sfx === 'function') sfx('gate'); }
  else if (typeof sfx === 'function') sfx('shutter');
}
// how many of the hidden treasures you have found, everywhere
function adFound() { const B = mdBook(); return Object.keys(ANDAR).filter(n => (B[n] || 0) & MD_STEP.find).length; }
function adSeen(r) {
  const D = MD.D, i = +MD.viewK.slice(3), s = D.see[i]; if (!s) return;
  mdMark(r, 'see' + i, 250, (D.icon || '👁') + ' ' + s[1].charAt(0).toUpperCase() + s[1].slice(1) + ' · ' + MD.P.name);
  if (typeof lrnSay === 'function') lrnSay((D.icon || '👁') + ' ' + MD.P.name + ': ' + s[1], s[2]);
  if (typeof raazEvent === 'function') raazEvent(MD.P.name, s[0], typeof g !== 'undefined' ? g : null, r);   // a mission may be waiting for this look (raaz.js)
}
// the guide's question, its answers in an order that is the same for a place every time but differs between places
function adQuestion(D, N) {
  let h = 0; for (const c of N) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const rot = h % 4, opts = D.q[1].map((o, i) => D.q[1][(i + rot) % 4]);
  return { title: '🧑‍🏫 The guide asks', text: D.q[0], opts, ans: (4 - rot) % 4, kind: 'andar', fact: D.q[2], place: N };
}
// the answer (learn.js lrnPick): right or wrong the question counts as asked; right is worth more
function andarAnswer(q, ok, r) {
  const B = mdBook();
  if (MD.in && MD.P && MD.P.name === q.place) { mdMark(r, 'ask', ok ? 600 : 150, ok ? '🧑‍🏫 Sahi! The guide is delighted' : '🧑‍🏫 Not quite, but now you know'); return; }
  if (!((B[q.place] || 0) & MD_STEP.ask)) { B[q.place] = (B[q.place] || 0) | MD_STEP.ask; if (r) award(r, ok ? 600 : 150, '🧑‍🏫 ' + q.place); if (typeof saveLog === 'function' && typeof logbook !== 'undefined' && logbook) saveLog(logbook); }
}

// ---- the camera on a sight; the light of the room ----
function adCam(V) {
  const O = MD.O, R = MD.R, f = (x, z) => R.floor ? R.floor(x, z) : 0;
  return [O[0] + V[0], O[1] + V[1] + f(V[0], V[2]), O[2] + V[2], O[0] + V[3], O[1] + V[4] + f(V[3], V[5]), O[2] + V[5]];
}
function adPost(p) {
  const D = MD.D, k = D.k, open = /^(well|jail|charm|bhim|nayak|quiet|unity)$/.test(k) || D.v === 'court';
  const c = open ? [1.02, 1.0, 0.97] : k === 'cave' || k === 'belum' || k === 'gompa' ? [0.96, 0.86, 0.72] : k === 'tomb' ? [1.0, 0.95, 0.86] : [1.04, 0.97, 0.86];
  const dk = AD.dark > 0 ? 0.14 + 0.86 * Math.max(0, Math.min(1, (AD.dark < 1 ? 1 - AD.dark : 0) + (AD.dark > 8 ? AD.dark - 8 : 0))) : 1;
  p[0] = 1.0; p[1] = 0.62; p[4] = c[0] * dk; p[5] = c[1] * dk; p[6] = c[2] * dk; p[11] = 0; p[12] = 0;
}

// ---- drawing what boxes cannot: from writeMandir, for each of the room's parts it does not know ----
function andarSol(p, ox, oy, oz, time, k) {
  if (AD_ROOM[MD.D.k] && !/^(chand|takht|canopy)$/.test(p[0])) return andarSol2(p, ox, oy, oz, time, k);
  const t = p[0], C = AD_STYLE[MD.D.s] || AD_STYLE.marble, gold = [0.95, 0.75, 0.32], stone = AD_STYLE.rock.pil;
  const P = (ax, ay, az, bx, by, bz, r0, r1, pe, fl, roll, c, gl, em) => putSolid(ox + ax, oy + ay, oz + az, ox + bx, oy + by, oz + bz, r0, r1, pe, fl, roll, c[0], c[1], c[2], gl || 0.3, em || 0);
  if (t === 'ceno') {   // a cenotaph: plinth, body, top; inlaid flowers; a slate (a woman's) or a pen-box (a man's) on top
    const [, x, y, z, L, w, h, cr, cg, cb, inl, top] = p, c = [cr, cg, cb];
    mdlDyn('plate', ox + x, oy + y + h * 0.35, oz + z, 0, 0, 0, c, [w + 0.3, h * 0.35 / 0.6, L + 0.3]);
    mdlDyn('plate', ox + x, oy + y + h * 0.85, oz + z, 0, 0, 0, c, [w, h * 0.5 / 0.6, L]);
    if (top === 1) mdlDyn('plate', ox + x, oy + y + h + 0.03, oz + z, 0, 0, 0, c, [w * 0.5, 0.05, L * 0.8]);
    if (top === 2) P(x, y + h, z - L * 0.4, x, y + h, z + L * 0.4, w * 0.18, w * 0.18, 6, 1, 0, c, 0.4);
    if (inl) for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, zz = z - L * 0.4 + Math.floor(i / 2) * L * 0.2; orbAt(k++, ox + x + s * (w / 2 + 0.005), oy + y + h * 0.62, oz + zz, 0.05, 4, i % 3 ? [0.75, 0.12, 0.1] : [0.2, 0.5, 0.25], 0.15); }
  } else if (t === 'hlamp') {   // the hanging lamp over the cenotaphs, on its long chain from the dome
    const [, x, z, y, top] = p; beam(k++, ox + x, oy + top - 1, oz + z, ox + x, oy + y + 0.6, oz + z, 0.015, 0.015, 0.35, 0.3, 0.2);
    P(x, y + 0.6, z, x, y - 0.2, z, 0.12, 0.42, 8, 1, 0, gold, 0.85); P(x, y - 0.2, z, x, y - 0.45, z, 0.42, 0.05, 8, 1, 0, gold, 0.85); sprite(k++, ox + x, oy + y - 0.05, oz + z, 0.22, 1, 0.7, 0.35, 3);
  } else if (t === 'win') {   // a jali window high in a wall: light through pierced stone
    const [, x, y, z, a, w, h] = p, tx = Math.cos(a) * w, tz = Math.sin(a) * w; P(x - tx, y, z - tz, x + tx, y, z + tz, h, h, 8, 0.05, Math.PI / 2, [1, 0.97, 0.9], 0.1, 1.3);
    for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) sprite(k++, ox + x + Math.cos(a) * i * w * 0.35 - Math.sin(a) * 0.05, oy + y + j * h * 0.55, oz + z + Math.sin(a) * i * w * 0.35 + Math.cos(a) * 0.05, 0.04, 1, 0.95, 0.85, 2);
  } else if (t === 'inlay') {   // panels of inlay on the walls: cypresses, vases, flowers in coloured stone
    const [, x, z, a, w, h] = p, cx = Math.cos(a), cz = Math.sin(a), nx = -Math.sin(a) * 0.05, nz = Math.cos(a) * 0.05;
    for (let i = -1; i <= 1; i += 2) { const px = x + cx * i * w * 0.32 + nx, pz = z + cz * i * w * 0.32 + nz; P(px, 0.5, pz, px, 2.2, pz, 0.16, 0.02, 6, 1, 0, [0.25, 0.4, 0.2], 0.3); }
    for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, px = x + cx * u * w * 0.4 + nx, pz = z + cz * u * w * 0.4 + nz; orbAt(k++, ox + px, oy + h * 0.5 + Math.sin(i * 1.7) * 0.4, oz + pz, 0.07, 4, i % 3 ? [0.8, 0.45, 0.12] : [0.62, 0.15, 0.18], 0.2); }
  } else if (t === 'canopy') {   // a curved roof (a bangla) over a throne or a platform
    const [, x, y, z, w, d, m] = p, c = m === 'wood' ? [0.42, 0.3, 0.2] : AD_STYLE.marble.pil;
    P(x - w, y, z, x + w, y, z, d, d, 8, 0.32, 0, c, 0.5); P(x, y + 0.2, z, x, y + 0.75, z, 0.22, 0.02, 6, 1, 0, gold, 0.8);
  } else if (t === 'pd') {   // pietra dura: birds and flowers of coloured stone set in black marble behind the throne
    const [, x, y, z, w, h] = p; mdlDyn('plate', ox + x, oy + y + h, oz + z, 0, 0, 0, [0.08, 0.08, 0.09], [w, h / 0.6, 0.05]);
    for (let i = 0; i < 18; i++) { const u = (i % 6) / 5 - 0.5, v = Math.floor(i / 6) / 2 - 0.5; orbAt(k++, ox + x + u * w * 0.8, oy + y + h / 2 + v * h * 0.7, oz + z - 0.04, 0.09, 4, [[0.85, 0.2, 0.15], [0.2, 0.55, 0.3], [0.95, 0.75, 0.2], [0.3, 0.45, 0.85]][i % 4], 0.25); }
  } else if (t === 'tajwin') {   // a window on the far bank: the Taj across the river, small and white in the haze
    const [, x, y, z] = p; P(x, y + 1.2, z - 1.1, x, y + 1.2, z + 1.1, 1.1, 1.1, 8, 0.05, Math.PI / 2, [0.36, 0.56, 0.8], 0.1, 0.75);
    const tw = [0.98, 0.97, 0.95], tx = x + 0.07; mdlDyn('taj', ox + tx, oy + y + 0.6, oz + z, Math.PI / 2, 0, 0, tw, [0.016, 0.016, 0.003]);
    mdlDyn('dome', ox + tx, oy + y + 0.6 + 0.6, oz + z, Math.PI / 2, 0, 0, tw, [0.24, 0.34, 0.05]);   // the great dome, a small one each side of it, the four minarets
    for (const sd of [-1, 1]) { mdlDyn('dome', ox + tx, oy + y + 1.2, oz + z + sd * 0.33, Math.PI / 2, 0, 0, tw, [0.085, 0.13, 0.04]);
      for (const m of [0.6, 0.78]) { P(tx, y + 0.5, z + sd * m, tx, y + 1.28, z + sd * m, 0.026, 0.02, 6, 1, 0, tw, 0.2); mdlDyn('dome', ox + tx, oy + y + 1.28, oz + z + sd * m, 0, 0, 0, tw, [0.03, 0.06, 0.03]); } }
    mdlDyn('plate', ox + tx, oy + y + 0.6, oz + z, 0, 0, 0, tw, [0.03, 0.1 / 0.6, 1.75]);   // its marble terrace
  } else if (t === 'verse') {   // the verse on the wall, in gold letters on white
    const [, x, y, z] = p; mdlDyn('plate', ox + x, oy + y + 1.0, oz + z, 0, 0, 0, [0.96, 0.95, 0.9], [0.04, 1.0 / 0.6, 2.6]);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) sprite(k++, ox + x - 0.04, oy + y + 0.2 + i * 0.3, oz + z - 1.0 + j * 0.25, 0.035, 0.95, 0.7, 0.25, 0.6);
  } else if (t === 'disc') { const [, x, y, z, r] = p; P(x, y - 0.15, z, x, y + 0.15, z, r, r, 10, 1, 0, C.pil, 0.3); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; P(x + Math.cos(a) * r * 0.95, y + 0.15, z + Math.sin(a) * r * 0.95, x + Math.cos(a) * r * 0.95, y + 0.65, z + Math.sin(a) * r * 0.95, 0.04, 0.04, 4, 1, 0, C.trim, 0.3); } }
  else if (t === 'chand') {   // a crystal chandelier: tiers of lights round a glass body
    const [, x, y, z, s] = p; beam(k++, ox + x, oy + y + 1.6, oz + z, ox + x, oy + y + 0.6, oz + z, 0.015, 0.015, 0.8, 0.7, 0.4);
    P(x, y + 0.6, z, x, y - 0.5 * s, z, 0.2 * s, 0.05, 6, 1, 0, [0.95, 0.95, 1], 0.95, 0.4);
    for (let tr = 0; tr < 2; tr++) { const rr = (0.55 - tr * 0.22) * s, yy = y + tr * 0.35; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + tr; sprite(k++, ox + x + Math.cos(a) * rr, oy + yy, oz + z + Math.sin(a) * rr, 0.06, 1, 0.92, 0.75, 3); } }
  } else if (t === 'takht') {   // the royal seat: a low gold-edged dais with a cushion and a long round bolster behind
    const [, x, y, z] = p; mdlDyn('plate', ox + x, oy + y + 0.25, oz + z, 0, 0, 0, [0.62, 0.1, 0.1], [2.4, 0.25 / 0.6, 1.6]);
    P(x - 1.1, y + 0.4, z + 0.65, x + 1.1, y + 0.4, z + 0.65, 0.17, 0.17, 8, 1, 0, gold, 0.6); for (const s of [-1, 1]) P(x + s * 1.25, y, z - 0.85, x + s * 1.25, y + 0.9, z - 0.85, 0.06, 0.06, 6, 1, 0, gold, 0.8);
  } else if (t === 'ringfl') { const [, x, y, z, r, c] = p; P(x, y, z - r, x, y, z + r, r, r, 10, 0.004, 0, c, 0.5); }
  else if (t === 'statue') {   // the Buddha of the Durbar Hall, standing, in red sandstone, with a halo behind
    const [, x, y, z] = p, c = [0.66, 0.42, 0.34]; person({ head: 'heads', top: c, low: c, skirt: 'robe', shawl: c, cap: c }, ox + x, oy + y, oz + z, Math.PI, 0, 0, 1.45, 0, time, [0.05, 1.25]);   // the right hand raised, giving protection
    P(x - 0.7, y + 2.45, z + 0.3, x + 0.7, y + 2.45, z + 0.3, 0.7, 0.7, 2.2, 0.05, Math.PI / 2, c, 0.3);
  } else if (t === 'chair') { const [, x, y, z] = p; mdlDyn('plate', ox + x, oy + y + 0.5, oz + z, 0, 0, 0, [0.62, 0.42, 0.18], [0.8, 0.5 / 0.6, 0.7]); mdlDyn('plate', ox + x, oy + y + 1.6, oz + z + 0.32, 0, 0, 0, [0.62, 0.42, 0.18], [0.8, 1.1 / 0.6, 0.08]); mdlDyn('plate', ox + x, oy + y + 0.56, oz + z, 0, 0, 0, [0.6, 0.08, 0.1], [0.7, 0.06 / 0.6, 0.6]); }
  else if (t === 'peafl') {   // the peacock mosaic on the floor: a wheel of coloured tiles
    const [, x, y, z, r] = p; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; P(x + Math.cos(a) * r * 0.3, y, z + Math.sin(a) * r * 0.3, x + Math.cos(a) * r, y, z + Math.sin(a) * r, 0.08, 0.32, 3, 0.05, 0, i % 3 === 0 ? [0.1, 0.35, 0.6] : i % 3 === 1 ? [0.15, 0.5, 0.35] : [0.85, 0.65, 0.2], 0.5); }
  } else if (t === 'paint') {   // a painting of the Dasara procession: a gold frame, the elephants in a line
    const [, x, y, z, a, w, h] = p, cx = Math.cos(a), cz = Math.sin(a), nx = -Math.sin(a) * 0.04, nz = Math.cos(a) * 0.04;
    mdlDyn('plate', ox + x + nx, oy + y + h, oz + z + nz, -a, 0, 0, [0.5, 0.4, 0.28], [w, h / 0.6, 0.04]);
    for (let i = 0; i < 4; i++) { const u = (i - 1.5) / 2, px = x + cx * u * w * 0.55 + nx * 2, pz = z + cz * u * w * 0.55 + nz * 2; solidBall(ox + px, oy + y + h * 0.45, oz + pz, 0.22, 0.2, 0.04, 0.42, 0.4, 0.4, 0.3, 0); if (i === 1) solidBall(ox + px, oy + y + h * 0.72, oz + pz, 0.12, 0.12, 0.03, gold[0], gold[1], gold[2], 0.7, 0); }
  } else if (t === 'iron') {   // three slender cast-iron pillars together, painted, with gold capitals
    const [, x, z, h] = p; for (let i = 0; i < 3; i++) { const a = i * 2.09, px = x + Math.cos(a) * 0.17, pz = z + Math.sin(a) * 0.17; P(px, 0, pz, px, h, pz, 0.075, 0.075, 6, 1, 0, [0.24, 0.5, 0.5], 0.6); }
    P(x, h - 0.6, z, x, h, z, 0.18, 0.4, 6, 1, 0, gold, 0.8);
  } else if (t === 'glass') {   // the stained-glass dome: rings of coloured light, the peacock's eyes round it
    const [, x, y, z, r] = p; P(x, y - 0.1, z - r, x, y - 0.1, z + r, r, r, 12, 0.03, 0, [0.95, 0.85, 0.55], 0.3, 0.9);
    for (let ring = 0; ring < 4; ring++) { const rr = r * (0.25 + ring * 0.24), n = 8 + ring * 6; for (let i = 0; i < n; i++) { const a = i / n * 6.283; sprite(k++, ox + x + Math.cos(a) * rr, oy + y - 0.2, oz + z + Math.sin(a) * rr, 0.13 + ring * 0.02, ...(ring % 2 ? [0.15, 0.55, 0.45] : i % 2 ? [0.2, 0.35, 0.85] : [0.95, 0.7, 0.2]), 2.2); } }
  } else if (t === 'mor') {   // a peacock of glass mosaic in its niche, the tail spread behind
    const [, x, y, z] = p;
    mdlDyn('peacock', ox + x, oy + y, oz + z - 0.15, Math.PI, 0, 0, [0.1, 0.35, 0.75], 2.2);
    for (let i = 0; i < 14; i++) { const a = Math.PI * (0.1 + i / 13 * 0.8); sprite(k++, ox + x + Math.cos(a) * 1.1, oy + y + 0.6 + Math.sin(a) * 1.4, oz + z - 0.06, 0.07, 0.25, 0.6, 1, 1.8 + Math.sin(time * 2 + i) * 0.6); }
  } else if (t === 'jharokha') {   // a balcony on brackets with its little curved roof
    const [, x, y, z, side] = p, rot = side ? Math.PI / 2 : 0, w = 1.6, d = 0.9, dx = side ? -side * d / 2 : 0, dz = side ? 0 : -d / 2;
    mdlDyn('plate', ox + x + dx, oy + y + 0.25, oz + z + dz, rot, 0, 0, C.pil, [w, 0.25 / 0.6, d]); mdlDyn('plate', ox + x + dx, oy + y + 0.9, oz + z + dz, rot, 0, 0, C.trim, [w, 0.65 / 0.6, d * 0.15]);
    P(x + dx - (side ? 0 : w / 2), y + 1.95, z + dz - (side ? w / 2 : 0), x + dx + (side ? 0 : w / 2), y + 1.95, z + dz + (side ? w / 2 : 0), d * 0.6, d * 0.6, 8, 0.4, 0, C.pil, 0.4);
  } else if (t === 'candle') { const [, x, y, z] = p; P(x, y, z, x, y + 1.0, z, 0.12, 0.08, 6, 1, 0, gold, 0.8); if (AD.dark > 0 || MD.lit) { sprite(k++, ox + x, oy + y + 1.12, oz + z, 0.08, 1, 0.65, 0.25, 4.5); } else P(x, y + 1.0, z, x, y + 1.12, z, 0.03, 0.03, 4, 1, 0, [0.95, 0.93, 0.88], 0.2); }
  else if (t === 'jali') { const [, x, y, z, w, h] = p; P(x, y + h / 2, z - w / 2, x, y + h / 2, z + w / 2, h / 2, h / 2, 8, 0.05, Math.PI / 2, [0.9, 1, 0.95], 0.1, 1.3); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) sprite(k++, ox + x - 0.03, oy + y + 0.2 + j * h / 6, oz + z - w / 2 + 0.2 + i * w / 6, 0.05, 0.95, 0.92, 0.85, 0.2); }
  else if (t === 'fount') {   // jets of water round the platform, rising and falling
    const [, x, y, z, r] = p; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; for (let j = 0; j < 4; j++) { const u = ((time * 1.3 + j / 4 + i * 0.13) % 1); sprite(k++, ox + px - Math.cos(a) * u * 0.4, oy + y + Math.sin(u * Math.PI) * 0.8, oz + pz - Math.sin(a) * u * 0.4, 0.04, 0.75, 0.88, 1, 1.4); } }
  } else if (t === 'seat') { const [, x, y, z] = p; mdlDyn('plate', ox + x, oy + y + 0.2, oz + z, 0, 0, 0, [0.62, 0.12, 0.12], [1.4, 0.2 / 0.6, 1.0]); P(x - 0.6, y + 0.35, z + 0.45, x + 0.6, y + 0.35, z + 0.45, 0.13, 0.13, 8, 1, 0, gold, 0.6); }
  else if (t === 'frame') {   // a painting in the European style, in a gilt frame
    const [, x, y, z, w, h, i] = p; mdlDyn('plate', ox + x, oy + y + h + 0.08, oz + z, 0, 0, 0, gold, [0.05, (h + 0.16) / 0.6, w + 0.16]);
    mdlDyn('plate', ox + x + 0.02, oy + y + h, oz + z, 0, 0, 0, [[0.35, 0.45, 0.55], [0.5, 0.4, 0.3], [0.3, 0.42, 0.3], [0.55, 0.45, 0.4]][i % 4], [0.05, h / 0.6, w]);
    solidBall(ox + x + 0.06, oy + y + h * 0.5, oz + z, 0.03, 0.22, 0.14, 0.75, 0.6, 0.5, 0.3, 0);
  } else if (t === 'kcap') {   // Karla: a bell capital, and two kneeling elephants on it with their riders
    const [, x, y, z] = p; P(x, y, z, x, y + 0.45, z, 0.32, 0.5, 8, 1, 0, stone, 0.2); mdlDyn('plate', ox + x, oy + y + 0.62, oz + z, 0, 0, 0, stone, [1.1, 0.17 / 0.6, 0.9]);
    for (const s of [-1, 1]) { solidBall(ox + x + s * 0.28, oy + y + 0.8, oz + z, 0.24, 0.2, 0.32, stone[0], stone[1], stone[2], 0.2, 0); solidBall(ox + x + s * 0.28, oy + y + 1.08, oz + z, 0.09, 0.14, 0.09, stone[0] * 1.05, stone[1] * 1.05, stone[2] * 1.05, 0.2, 0); }
  } else if (t === 'stupa') {   // the stupa: a drum, the dome, the railing box on top and the umbrella
    const [, x, y, z, wood] = p, c = C.pil; P(x, y, z, x, y + 0.9, z, 2.05, 2.05, 14, 1, 0, c, 0.2); P(x, y + 0.9, z, x, y + 1.9, z, 1.85, 1.85, 14, 1, 0, c.map(v => v * 0.96), 0.2);
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; mdlDyn('plate', ox + x + Math.cos(a) * 2.08, oy + y + 0.85, oz + z + Math.sin(a) * 2.08, -a, 0, 0, c.map(v => v * 0.88), [0.1, 0.75 / 0.6, 0.42]); }   // the railing carved round the drum
    solidBall(ox + x, oy + y + 1.9, oz + z, 1.8, 1.75, 1.8, c[0], c[1], c[2], 0.2, 0);   // the dome (anda)
    mdlDyn('plate', ox + x, oy + y + 4.1, oz + z, 0, 0, 0, c, [0.9, 0.5 / 0.6, 0.9]); mdlDyn('plate', ox + x, oy + y + 4.3, oz + z, 0, 0, 0, c, [1.2, 0.2 / 0.6, 1.2]);
    if (!wood) { P(x, y + 4.3, z, x, y + 4.5, z, 0.5, 0.35, 8, 1, 0, c, 0.2); return k; }   // at Ellora the umbrella is stone, and small
    const um = [0.42, 0.27, 0.15]; P(x, y + 4.3, z, x, y + 6.6, z, 0.06, 0.06, 6, 1, 0, um, 0.3); P(x, y + 6.4, z, x, y + 6.7, z, 1.2, 0.2, 10, 1, 0, um, 0.3);   // Karla's wooden umbrella, the original
  } else if (t === 'budS') { const [, x, y, z, s] = p; mdlDyn('buddha', ox + x, oy + y, oz + z, Math.PI, 0, 0, MD.D.v === 'vihara' ? [0.62, 0.55, 0.48] : AD_STYLE.rock.pil, s); P(x - 0.9, y + 1.75 * s / 2, z + 0.45, x + 0.9, y + 1.75 * s / 2, z + 0.45, 0.85, 0.85, 2.2, 0.05, Math.PI / 2, AD_STYLE.rock.pil, 0.2); }
  else if (t === 'plinth') { const [, x, y, z] = p; mdlDyn('plate', ox + x, oy + y + 0.9, oz + z, 0, 0, 0, AD_STYLE.rock.pil, [2.0, 0.9 / 0.6, 1.4]); }
  else if (t === 'acap') { const [, x, y, z] = p; P(x, y, z, x, y + 0.5, z, 0.3, 0.45, 8, 1, 0, [0.62, 0.5, 0.36], 0.2); }
  else if (t === 'mural') {   // a wall painting: figures in ochre, green and red, faded with the centuries (on a side wall, or the back wall)
    const [, x, y, z, a, w] = p, side = Math.abs(Math.sin(a)) > 0.5, n = side ? -Math.sign(x) : 0, tn = side ? Math.PI / 2 : 0;
    const pl = (u, v, d, sw, sh, c) => mdlDyn('plate', ox + (side ? x + n * d : x + u), oy + y + v, oz + (side ? z + u : z - d), tn, 0, 0, c, [sw, sh / 0.6, 0.02]);
    pl(0, 0.75, 0.01, w, 1.5, [0.42, 0.3, 0.2]);   // the plaster ground, darkened with age
    for (let i = 0; i < 5; i++) { const u = (i - 2) / 2 * w * 0.38, c = [[0.66, 0.44, 0.24], [0.36, 0.46, 0.3], [0.62, 0.24, 0.16]][i % 3], h = 0.75 + (i % 2) * 0.2;
      pl(u, h / 2 - 0.4 + Math.sin(i * 2.3) * 0.08, 0.025, 0.2, h, c); pl(u, h / 2 - 0.4 + Math.sin(i * 2.3) * 0.08 + 0.17, 0.03, 0.15, 0.17, [0.7, 0.5, 0.32]); }   // figures: a robe and a head each
  } else if (t === 'padma') {   // Padmapani, painted beside the shrine door: a tall figure in a crown, a lotus in his hand
    const [, x, y, z, mirror] = p, s = mirror ? -1 : 1, pl = (u, v, d, w, h, c) => mdlDyn('plate', ox + x + u, oy + y + v, oz + z - d, 0, 0, 0, c, [w, h / 0.6, 0.02]);
    pl(0, 2.6, 0.01, 1.6, 2.6, [0.4, 0.27, 0.17]);   // the painted ground
    pl(0, 1.9, 0.025, 0.5, 1.4, [0.66, 0.44, 0.27]); pl(0, 0.9, 0.025, 0.62, 0.6, [0.3, 0.4, 0.3]);   // the body, and the green cloth at his waist
    pl(0, 2.25, 0.035, 0.26, 0.3, [0.66, 0.45, 0.28]); pl(0, 2.6, 0.04, 0.3, 0.3, [0.85, 0.66, 0.25]);   // the head, the tall gold crown
    pl(s * 0.33, 1.7, 0.035, 0.1, 0.55, [0.62, 0.42, 0.26]);   // the arm, hand raised with the lotus
    orbAt(k++, ox + x + s * 0.33, oy + y + 1.8, oz + z - 0.08, 0.09, 4, [0.95, 0.55, 0.65], 0.3);
  } else if (t === 'cush') { const [, x, y, z] = p; P(x, y - 0.3, z, x, y + 0.6, z, 0.5, 0.5, 10, 0.75, 0, C.pil, 0.2); }
  else if (t === 'tri') {   // the Trimurti: three faces of Shiva rising out of the rock, crowned with piled hair
    const [, x, y, z] = p, c = AD_STYLE.rock.pil.map(v => v * 1.05), dk = c.map(v => v * 0.55);
    // the bust: broad shoulders and chest set into the rock, a necklace across them
    mdlDyn('plate', ox + x, oy + y + 1.2, oz + z + 0.35, 0, 0, 0, c.map(v => v * 0.94), [4.9, 2.0 / 0.6, 1.3]);
    for (const [h, w] of [[1.45, 5.2], [1.65, 4.9], [1.82, 4.4], [1.96, 3.7]]) mdlDyn('plate', ox + x, oy + y + h, oz + z + 0.3, 0, 0, 0, c, [w, 0.3 / 0.6, 1.25]);   // the shoulders, sloping up to the necks
    for (const sd of [-1, 1]) P(x + sd * 2.35, y + 1.3, z + 0.25, x + sd * 2.3, y - 0.8, z + 0.1, 0.55, 0.42, 10, 1, 0, c, 0.2);   // the upper arms
    for (let i = 0; i < 13; i++) { const u = (i - 6) / 6; orbAt(k++, ox + x + u * 1.5, oy + y + 1.4 - Math.cos(u * 1.4) * 0.5, oz + z - 0.36, 0.09, 4, c.map(v => v * 1.1), 0); }
    for (const [dx, dz, s, side] of [[0, -0.35, 1.15, 0], [-1.4, 0.1, 1.0, -1], [1.4, 0.1, 1.0, 1]]) {
      const hx = x + dx, hy = y + 3.0, hz = z + dz;
      P(hx, y + 1.7, hz + 0.15, hx, hy - 0.4, hz + 0.15, s * 0.38, s * 0.38, 10, 1, 0, c, 0.2);   // the neck
      solidBall(ox + hx, oy + hy, oz + hz, s * 0.62, s * 0.85, s * 0.66, c[0], c[1], c[2], 0.2, 0);   // the face
      // the face itself, turned the way the head looks: forward in the middle, out to each side for the other two
      const fx = side * 0.4, fz = side ? -0.5 : -0.66, at = (u, v, d) => [ox + hx + fx * s * d + u * s * (side ? 0.78 : 1), oy + hy + v * s, oz + hz + fz * s * d + side * u * s * 0.62];
      for (const e of [-0.22, 0.22]) { const q = at(e, 0.15, 0.95); orbAt(k++, q[0], q[1], q[2], 0.07 * s, 4, dk, 0); }   // half-closed eyes
      { const q = at(0, -0.12, 1.02); orbAt(k++, q[0], q[1], q[2], 0.09 * s, 4, c, 0); }   // the nose
      { const q = at(0, -0.42, 0.93); orbAt(k++, q[0], q[1], q[2], 0.08 * s, 4, dk.map(v => v * 1.3), 0); }   // the lips
      // the crown of piled, matted hair: a tall drum in bands, jewels across its front
      for (let b = 0; b < 4; b++) P(hx, hy + s * (0.6 + b * 0.3), hz + 0.05, hx, hy + s * (0.86 + b * 0.3), hz + 0.05, s * (0.62 - b * 0.07), s * (0.58 - b * 0.07), 12, 1, 0, b % 2 ? c : c.map(v => v * 0.92), 0.2);
      for (let i = 0; i < 5; i++) { const q = at((i - 2) * 0.2, 0.72 + (i % 2) * 0.2, 0.92); orbAt(k++, q[0], q[1], q[2], 0.08 * s, 4, c.map(v => v * 1.12), 0); }
    }
  } else if (t === 'stone') {   // a doorkeeper or a figure carved in the rock
    const [, x, y, z, h, s] = p, c = AD_STYLE.rock.pil; person({ head: 'headcap', top: c, low: c, skirt: 'skirt', cap: c }, ox + x, oy + y, oz + z, h, 0, 0, s, 0, time, [0.15, 0.4]);
  } else if (t === 'lingaS') { const [, x, y, z] = p; P(x, y, z, x, y + 0.5, z, 0.6, 0.55, 10, 1, 0, AD_STYLE.rock.pil, 0.4); mdlDyn('linga', ox + x, oy + y + 0.5, oz + z, Math.PI, 0, 0, [0.15, 0.14, 0.14], 1.3); for (let i = 0; i < 7; i++) orbAt(k++, ox + x - 0.3 + i * 0.1, oy + y + 0.55, oz + z - 0.5, 0.06, 4, [1, 0.55, 0.05], 0.4); }
  else if (t === 'ganga') {   // Gangadhara: Shiva tall in the middle, Parvati beside him, the small figure of Ganga coming down above his head
    const [, x, y, z] = p, c = AD_STYLE.rock.pil; person({ head: 'headcap', top: c, low: c, skirt: 'skirt', cap: c }, ox + x, oy + y, oz + z - 0.4, Math.PI, 0, 0, 2.2, 0, time, [0.2, 0.5]);
    person({ head: 'headw', top: c, low: c, skirt: 'skirt', cap: c }, ox + x - 1.0, oy + y, oz + z - 0.35, Math.PI, 0, 0, 1.7, 0, time, [0.1, 0.3]);
    for (let i = -1; i <= 1; i++) solidBall(ox + x + i * 0.3, oy + y + 4.3, oz + z - 0.35, 0.13, 0.15, 0.12, c[0], c[1], c[2], 0.2, 0);
  } else if (t === 'archtop') { const [, x, y, z, s, w] = p; P(x, y, z - w, x, y, z + w, w, w, 8, 0.05, Math.PI / 2, AD_STYLE.well.dark, 0.1); }
  else if (t === 'wellmouth') { const [, x, y, z, r] = p; P(x - r, y, z, x + r, y, z, r, r, 12, 0.04, Math.PI / 2, [0.12, 0.1, 0.08], 0.1); }
  else if (t === 'bars') {   // a cell door of iron bars, shut, or standing open
    const [, x, z, w, open] = p, n = 9; for (let i = 0; i < n; i++) { const u = (i / (n - 1) - 0.5) * w, ex = open ? x + (u + w / 2) * 0.7 : x, ez = open ? z - w / 2 - (u + w / 2) * 0.7 : z + u; beam(k++, ox + ex, oy, oz + ez, ox + ex, oy + 2.2, oz + ez, 0.025, 0.025, 0.12, 0.12, 0.13); }
    for (const hy of [0.15, 1.1, 2.15]) beam(k++, ox + x, oy + hy, oz + (open ? z - w / 2 : z - w / 2), ox + (open ? x + w * 0.7 : x), oy + hy, oz + (open ? z - w / 2 - w * 0.7 : z + w / 2), 0.03, 0.03, 0.12, 0.12, 0.13);
  } else if (t === 'cellwin') { const [, x, y, z] = p; P(x, y, z - 0.25, x, y, z + 0.25, 0.25, 0.25, 4, 0.5, Math.PI / 2, [0.95, 0.97, 1], 0.1, 1.2); }
  else if (t === 'plaque') {   // marble plaques with the names, in rows of small gold letters
    const [, x, y, z, w] = p; mdlDyn('plate', ox + x, oy + y + 1.6, oz + z, 0, 0, 0, [0.9, 0.9, 0.88], [0.05, 1.6 / 0.6, w]);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const z0 = oz + z - w / 2 + 0.2 + j * (w - 0.4) / 4, L = (w - 0.4) / 4 * (0.6 + 0.3 * Math.abs(Math.sin(i * 3.1 + j * 1.7))), yy = oy + y + 0.25 + i * 0.16;
      beam(k++, ox + x - 0.035, yy, z0, ox + x - 0.035, yy, z0 + L, 0.012, 0.035, 0.28, 0.24, 0.16); }   // the names, cut in lines on the face
  } else if (t === 'portrait') { const [, x, y, z] = p; mdlDyn('plate', ox + x, oy + y + 0.6, oz + z, 0, 0, 0, gold, [0.04, 0.6 / 0.6, 0.45]); for (let i = 0; i < 7; i++) orbAt(k++, ox + x + 0.05, oy + y - 0.05 - Math.sin(i / 6 * Math.PI) * 0.15, oz + z - 0.3 + i * 0.1, 0.05, 4, [1, 0.55, 0.05], 0.3); }
  else if (t === 'tower') { const [, x, y, z] = p; mdlDyn('chhatri', ox + x, oy + y, oz + z, 0, 0, 0, AD_STYLE.jail.wall, 2.8); }
  else if (t === 'arcw') { const [, x, y, z, r] = p; P(x - r, y + r * 0.6, z, x + r, y + r * 0.6, z, r * 1.1, r * 1.1, 10, 0.05, Math.PI / 2, [1, 0.95, 0.85], 0.1, 1.5); for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; mdlDyn('plate', ox + x + Math.cos(a) * r, oy + y + r * 0.6 + Math.sin(a) * r * 1.1, oz + z + 0.05, a, 0, 0, [0.42, 0.28, 0.16], [0.12, 0.5, 0.1]); } }
  return k;
}
// the parts of a room that change: the mirrors catching the light, the treasure's glint, the guide's lantern
function andarDraw(k, ox, oy, oz, time) {
  const R = MD.R, S = R.spot, D = MD.D;
  if (R.tiles.length) { const lit = AD.dark > 0 ? 1 : 0; R.tiles.forEach((p, i) => { const tw = 0.5 + 0.5 * Math.sin(time * (1.3 + (i % 7) * 0.4) + i * 2.7); sprite(k++, ox + p[0], oy + p[1], oz + p[2], lit ? 0.035 + tw * 0.03 : 0.022, 1, 0.92 + (i % 3) * 0.03, 0.8 + (i % 5) * 0.04, lit ? 2.5 + tw * 3 : 0.25 + tw * 0.7); }); }
  if (S.find && !((mdBookHere() & MD_STEP.find) > 0)) { const f = S.find, tw = Math.max(0, Math.sin(time * 3.1)) ** 6; sprite(k++, ox + f[0], oy + f[1] + (R.floor ? 0 : 0) + 0.12, oz + f[2], 0.05 + tw * 0.12, 1, 0.9, 0.5, 1 + tw * 4); orbAt(k++, ox + f[0], oy + f[1] + 0.05, oz + f[2], 0.06, 4, [0.95, 0.8, 0.35], 0.3); }
  void D;
  return k;
}
