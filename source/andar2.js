// ---- more famous places you can go inside (the first ones, the tour and the guide are in andar.js): two churches and a
// church that became a rocket museum, a museum with a singing clock, a railway booking hall under painted stars, two halls
// of silence, the gallery behind the windows of Hawa Mahal, the first floor of Charminar, the chest of the Statue of Unity,
// a palace of giant pillars, a cave of singing stones, the painted rocks of Bhimbetka, the post office of Hikkim and the
// great Maitreya of Thiksey. New things to do: wait for the clock to strike, launch a model rocket, stamp a postcard, turn
// the prayer wheels, tap the stones, stand in the wind, sit in silence.
// Facts were checked on the web (src of each); where sources differ (the age of the Bhimbetka paintings, the height of the
// Nayakkar pillars and of the gallery in the Statue of Unity) the words say only what they agree on. ----
Object.assign(ANDAR, {
  'Basilica of Bom Jesus': { f: 'place', k: 'church', v: 'bom', s: 'bom', icon: '⛪', enter: '⛪ You take off your hat · the church is cool and quiet',
    see: [['altar', 'the golden altar screen', 'Behind the altar a huge carved and gilded screen, the reredos, fills the wall from the floor to the ceiling. The church was finished in 1605.'],
      ['tomb', 'the tomb of St Francis Xavier', 'The marble tomb was a gift of Cosimo III de\' Medici, Grand Duke of Tuscany, made by the Florentine sculptor Giovanni Battista Foggini.'],
      ['casket', 'the silver casket', 'High on the tomb lies a silver casket made by Goan silversmiths in the 1630s. Its panels tell the story of the saint\'s life.']],
    find: 'a lost rosary bead', q: ['What does Bom Jesus mean?', ['Good (or infant) Jesus', 'Holy bread', 'House of silver', 'Old harbour'], 'It is Portuguese: the church is named for the good, or infant, Jesus.'], src: 'goa.gov.in, Google Arts & Culture, Wikipedia' },
  'St Philomena\'s Church': { f: 'place', k: 'church', v: 'phil', s: 'phil', icon: '⛪', enter: '⛪ You step in under the twin spires',
    see: [['glass', 'the stained glass', 'The windows show the birth of Jesus, the Last Supper, the Crucifixion, the Resurrection and the Ascension.'],
      ['nave', 'the great nave', 'The nave can seat about 800 people. The church was designed by a Frenchman named Daly, after the cathedral of Cologne in Germany.'],
      ['crypt', 'the crypt', 'Steps go down under the main altar to a crypt, with a statue of St Philomena and a relic of the saint.']],
    find: 'a lost candle stub', q: ['Which cathedral was the model for this church?', ['Cologne, in Germany', 'Notre-Dame, in Paris', 'St Paul\'s, in London', 'St Peter\'s, in Rome'], 'It is a Neo-Gothic church with twin spires about 53 m high, like Cologne\'s.'], src: 'Wikipedia, The Tribune' },
  'Space Museum Thumba': { f: 'place', k: 'church', v: 'thumba', s: 'phil', icon: '🚀', enter: '🚀 An old church by the sea, full of rockets',
    see: [['cycle', 'the rocket on a bicycle', 'In the early days there was no good road here: parts of the rockets came to the launch site by bicycle and bullock cart.'],
      ['launch', 'the model rocket', 'On 21 November 1963 a Nike-Apache, a sounding rocket from the USA, flew from Thumba: the first rocket launched from India.', 'rocket'],
      ['office', 'the first office', 'The church of St Mary Magdalene was the first office of the rocket station. A. P. J. Abdul Kalam wrote that its prayer room was his first laboratory.'],
      ['slv', 'the SLV-3', 'SLV-3 was India\'s first rocket to put a satellite into orbit, in 1980. Kalam led the project.']],
    find: 'a lost rivet from a rocket', q: ['Why was Thumba chosen for launching rockets?', ['It is close to the magnetic equator', 'It is the highest place in Kerala', 'It never rains there', 'It is far from the sea'], 'Near the magnetic equator, sounding rockets can study a special flow of electric current high in the air.'], src: 'ISRO, The Better India, Onmanorama' },
  'Salar Jung Museum': { f: 'place', k: 'salar', v: 'salar', s: 'palace', icon: '🕰',
    see: [['clock', 'the musical clock', 'Every hour people gather at this old English clock: a little figure comes out of a door and strikes the bell.', 'chime'],
      ['veil', 'the Veiled Rebecca', 'A bride carved by the Italian sculptor Giovanni Maria Benzoni. The veil over her face looks thin enough to see through, yet all of it is solid marble. Salar Jung I got it in Rome in 1876.'],
      ['cases', 'one man\'s collection', 'Most of it was gathered by Mir Yousuf Ali Khan, Salar Jung III. It opened to the public in 1951, two years after his death.']],
    find: 'a lost watch key', q: ['What is the veil of the Veiled Rebecca made of?', ['Marble', 'Silk', 'Glass', 'Silver thread'], 'The bride and her veil are cut from one kind of stone: marble.'], src: 'salarjungmuseum.in, Google Arts & Culture, Time Out' },
  'Chhatrapati Shivaji Terminus': { f: 'place', k: 'station', v: 'csmt', s: 'csmt', icon: '🚉', enter: '🚉 Platform ticket in hand · you walk into the booking hall',
    see: [['stars', 'the starry ceiling', 'The booking hall is called the Star Chamber: its vaulted ceiling was painted blue and red with gold stars.'],
      ['tickets', 'the ticket windows', 'This is not a museum: people still buy their train tickets here, and it is one of the busiest stations in India.'],
      ['stair', 'the great staircase', 'Under the dome the stone steps are held only by the wall on one side. The architect, Frederick William Stevens, even designed the iron railing.']],
    find: 'a lost train ticket', q: ['What was this station called when it opened?', ['Victoria Terminus', 'Churchgate', 'Bombay Castle', 'Howrah'], 'It was named after Queen Victoria in 1887, and renamed after Chhatrapati Shivaji Maharaj in 1996. It became a World Heritage Site in 2004.'], src: 'UNESCO, Google Arts & Culture, Victorian Web' },
  'Lotus Temple': { f: 'place', bare: 1, k: 'quiet', v: 'lotus', s: 'white', nophoto: '📵 No photos in the prayer hall, as at the real Lotus Temple', icon: '🪷', enter: '🤫 Shoes off · inside, no one speaks',
    see: [['petals', 'the petals of the roof', 'From below you look up into the flower. There are 27 petals, in three rings of nine, covered in white marble from Greece.'],
      ['doors', 'the nine doors', 'Nine doors open onto one hall with no altar, no pulpit and no pictures. People of every religion may come in.'],
      ['hush', 'the silence', 'There are no sermons and no music played here: only prayers and holy books of different religions, read or sung.', 'quiet']],
    find: 'a fallen flower petal', q: ['How many sides does the Lotus Temple have?', ['Nine', 'Four', 'Twelve', 'One hundred and eight'], 'Every Bahá\'í House of Worship has nine sides. This one, by Fariborz Sahba, opened in 1986.'], src: 'Incredible India, Wikipedia, ICE' },
  'Matrimandir': { f: 'place', bare: 1, k: 'quiet', v: 'matri', s: 'white', nophoto: '📵 No photos in the inner chamber, as at the real Matrimandir', icon: '🔮', enter: '🧦 White socks on · a curving ramp has brought you up to the inner chamber',
    see: [['globe', 'the crystal globe', 'In the middle of the white chamber is a globe of glass about 70 cm across.'],
      ['ray', 'the ray of sun', 'On the roof a mirror turns to follow the sun, and sends one ray straight down onto the globe.'],
      ['hush', 'the silence', 'White marble walls, white carpet, twelve white columns, and no flowers, no incense, no religion: people come to concentrate.', 'quiet']],
    find: 'a lost white button', q: ['Near which city is the Matrimandir?', ['Puducherry', 'Mumbai', 'Kolkata', 'Jaipur'], 'It stands in the middle of Auroville, close to Puducherry.'], src: 'Wikipedia, Hinduism Today, World Architecture' },
  'Hawa Mahal': { f: 'place', k: 'hawa', v: 'hawa', s: 'pink', icon: '🏰',
    see: [['windows', 'the little windows', 'There are about 953 small windows. Air blows in through them and keeps the palace cool.'],
      ['street', 'the street below', 'Behind the lattice the women of the court could watch the bazaar and the processions without being seen.'],
      ['ramp', 'the ramp', 'You go up by ramps, not stairs, so that bearers could carry the ladies up in palanquins.'],
      ['breeze', 'the wind', 'The top floor is called Hawa Mandir, the hall of the wind. The whole palace takes its name from it.', 'wind']],
    find: 'a lost glass bangle', q: ['What does hawa mean?', ['Wind', 'Honey', 'Window', 'Pink'], 'Hawa Mahal is the Palace of the Winds. It is shaped like the crown of Krishna.'], src: 'Incredible India, Rajasthan travel guides' },
  'Charminar': { f: 'place', k: 'charm', v: 'charm', s: 'charm', icon: '🕌', enter: '🌀 Up the winding steps, round and round · you come out on the first floor',
    see: [['stairs', 'the winding stairs', 'Narrow stairs wind up inside the minarets: 149 steps to the top.'],
      ['bazaar', 'the bazaar below', 'Muhammad Quli Qutb Shah built Charminar in 1591, when he moved his capital here from Golconda. Four roads meet under it.'],
      ['mosque', 'the mosque upstairs', 'On the top floor, above your head, is a mosque with 45 marked places for prayer. Visitors do not go up there.'],
      ['clock', 'the clock', 'A clock looks out over each of the four arches.']],
    find: 'a lost lac bangle', q: ['What does Charminar mean?', ['Four minarets', 'Four gates', 'Old market', 'High tower'], 'Char is four, minar is a tower: one at each corner.'], src: 'Wikipedia, Telangana Today, Siasat' },
  'Statue of Unity': { f: 'place', k: 'unity', v: 'unity', s: 'steel', icon: '🗿', enter: '🛗 Just over 30 seconds in the lift · you step out in the chest of the statue',
    see: [['dam', 'the view', 'From the gallery you see the Narmada river, the Sardar Sarovar dam about 3 km away, and the hills.'],
      ['lift', 'the lifts', 'The legs of the statue hold the lift towers. Each lift goes up at 4 metres a second.'],
      ['sardar', 'Sardar Patel', 'Vallabhbhai Patel, the first home minister of free India, brought more than 560 princely states together into one country. That is the unity in the name.']],
    find: 'a lost visitor badge', q: ['How tall is the Statue of Unity?', ['182 m', '93 m', '46 m', '300 m'], 'It is 182 m tall, about twice the height of the Statue of Liberty with its base. About 200 people fit in this gallery.'], src: 'Incredible India, Otis, Business Standard' },
  'Thirumalai Nayakkar Palace': { f: 'place', k: 'nayak', v: 'nayak', s: 'nayak', icon: '👑',
    see: [['pillars', 'the giant pillars', 'Round, white and as thick as old trees: it would take several people holding hands to circle one.'],
      ['dome', 'the octagon and the dome', 'This part is called Svarga Vilasam, the heavenly pavilion. Eight arches carry a dome about 20 m high, and the king sat under it.'],
      ['stucco', 'the stucco', 'The figures and leaves round the arches are stucco: fine plaster, shaped by hand while it was wet.'],
      ['dance', 'the dancing hall', 'The palace also had a Natakasala, a hall where the court watched dancing.']],
    find: 'a lost ankle bell', q: ['Which king built this palace?', ['Tirumala Nayaka', 'Krishnadevaraya', 'Raja Raja Chola', 'Tipu Sultan'], 'Tirumala Nayaka of Madurai finished it in 1636.'], src: 'Tamil Nadu Tourism, Live History India, Wikipedia' },
  'Belum Caves': { f: 'place', k: 'belum', v: 'belum', s: 'belum', icon: '🦇', dim: 1, enter: '🔦 Down the steps and into the dark · it is warm and damp in here',
    see: [['notes', 'the singing stones', 'In Saptasvarala Guha, the cave of seven notes, the hanging stones ring when you knock on them with your knuckles.', 'notes'],
      ['halls', 'the halls cut by water', 'An underground river cut these passages long ago. They go on for more than 3 km.'],
      ['monks', 'the old monks', 'Buddhist and Jain monks used the caves long ago; things they left were found here.'],
      ['river', 'the hidden stream', 'This is Patalaganga, the Ganga of the world below: a small stream that runs on into the earth.', 'water']],
    find: 'a lost torch battery', q: ['What hangs down from the roof of a cave?', ['A stalactite', 'A stalagmite', 'A stupa', 'A fossil'], 'StalaCtites hang from the Ceiling; stalaGmites grow from the Ground.'], src: 'Wikipedia, showcaves.com' },
  'Bhimbetka': { f: 'place', k: 'bhim', v: 'bhim', s: 'bhim', icon: '🎨', enter: '🪨 You duck under the great rock',
    see: [['zoo', 'Zoo Rock', 'One wall is crowded with animals, painted by many people over a very long time, one over another.'],
      ['boar', 'Boar Rock', 'A huge horned beast chases a small man. No one is sure which animal the painter meant.'],
      ['train', 'how it was found', 'In 1957 V. S. Wakankar saw these rocks from a train. They looked like the painted caves he had seen in France, so he came back to look.']],
    find: 'a chip of red ochre', q: ['Who found the painted caves of Bhimbetka in 1957?', ['V. S. Wakankar', 'John Smith', 'James Prinsep', 'Alexander Cunningham'], 'The archaeologist Vishnu Shridhar Wakankar. It has been a World Heritage Site since 2003.'], src: 'UNESCO, indiaculture.gov.in, Wikipedia' },
  'Hikkim Post Office': { f: 'place', k: 'post', v: 'post', s: 'post', icon: '📮', enter: '📮 The door bell rings · "Come in, come in, close the door, it is cold!"',
    see: [['stamp', 'your postcard', 'Letters are stamped here by hand, with a postmark that says it is the highest post office in the world.', 'stamp'],
      ['route', 'the way of a letter', 'From here the mail goes down on foot to Kaza, and then by bus along the mountain roads.'],
      ['snow', 'the winter', 'The post office opened in 1983, at about 4,400 m. When the snow is deep it has to close for the winter.']],
    find: 'a stamp that fell off', q: ['In which valley is the Hikkim post office?', ['Spiti', 'Kashmir', 'Kangra', 'Nubra'], 'Hikkim is a village in the Spiti valley of Himachal Pradesh, above Kaza.'], src: 'Guinness World Records, Postcrossing, Wikipedia' },
  'Thiksey Monastery': { f: 'place', bare: 1, k: 'gompa', v: 'thiksey', s: 'gompa', icon: '☸', enter: '👟 Shoes off · you come in on the upper floor, level with his face',
    see: [['face', 'the face of Maitreya', 'Maitreya is the Buddha who is still to come. You stand level with his crowned head, because the statue fills two floors.'],
      ['down', 'the whole statue', 'It is about 15 m tall and took four years to make. The temple was built to mark a visit of the Dalai Lama in 1970.'],
      ['wheel', 'the prayer wheels', 'A prayer is written inside each wheel. Turn them clockwise as you walk past.', 'wheel'],
      ['potala', 'the monastery on the hill', 'White houses climb the hill up to the temples on top, so like the Potala Palace of Lhasa that people call it the little Potala.']],
    find: 'a lost butter lamp', q: ['Who is Maitreya?', ['The Buddha still to come', 'The first king of Ladakh', 'The mother of the Buddha', 'A river goddess'], 'Maitreya is the Buddha of the future; his name comes from the word for loving kindness.'], src: 'Ladakh Tourism, rural.tourism.gov.in, Wikipedia' },
});
Object.assign(AD_STYLE, {
  bom: { wall: [0.82, 0.74, 0.62], floor: [0.74, 0.7, 0.64], pil: [0.78, 0.68, 0.54], ceil: [0.5, 0.36, 0.24], trim: [0.86, 0.62, 0.24], dark: [0.4, 0.28, 0.2] },
  phil: { wall: [0.9, 0.88, 0.82], floor: [0.7, 0.66, 0.6], pil: [0.82, 0.8, 0.74], ceil: [0.86, 0.85, 0.8], trim: [0.62, 0.6, 0.55], dark: [0.42, 0.3, 0.2] },
  csmt: { wall: [0.82, 0.72, 0.54], floor: [0.62, 0.55, 0.46], pil: [0.7, 0.52, 0.4], ceil: [0.1, 0.18, 0.42], trim: [0.9, 0.7, 0.3], dark: [0.42, 0.26, 0.15] },
  white: { wall: [0.95, 0.95, 0.94], floor: [0.9, 0.9, 0.89], pil: [0.96, 0.96, 0.95], ceil: [0.95, 0.95, 0.94], trim: [0.8, 0.8, 0.78], dark: [0.72, 0.72, 0.7] },
  pink: { wall: [0.86, 0.5, 0.4], floor: [0.74, 0.6, 0.5], pil: [0.9, 0.56, 0.45], ceil: [0.88, 0.62, 0.52], trim: [0.97, 0.93, 0.87], dark: [0.6, 0.3, 0.24] },
  charm: { wall: [0.88, 0.82, 0.7], floor: [0.64, 0.6, 0.54], pil: [0.9, 0.85, 0.74], ceil: [0.88, 0.83, 0.73], trim: [0.96, 0.93, 0.85], dark: [0.5, 0.44, 0.36] },
  steel: { wall: [0.6, 0.6, 0.6], floor: [0.5, 0.5, 0.52], pil: [0.5, 0.38, 0.28], ceil: [0.7, 0.7, 0.72], trim: [0.56, 0.42, 0.3], dark: [0.3, 0.3, 0.32] },
  nayak: { wall: [0.93, 0.87, 0.74], floor: [0.7, 0.45, 0.36], pil: [0.95, 0.92, 0.85], ceil: [0.92, 0.86, 0.74], trim: [0.76, 0.36, 0.28], dark: [0.62, 0.5, 0.4] },
  belum: { wall: [0.46, 0.35, 0.25], floor: [0.5, 0.4, 0.3], pil: [0.62, 0.5, 0.37], ceil: [0.4, 0.3, 0.22], trim: [0.7, 0.58, 0.42], dark: [0.2, 0.15, 0.1] },
  bhim: { wall: [0.6, 0.46, 0.36], floor: [0.62, 0.5, 0.36], pil: [0.64, 0.5, 0.4], ceil: [0.5, 0.39, 0.31], trim: [0.52, 0.4, 0.3], dark: [0.4, 0.3, 0.24] },
  post: { wall: [0.9, 0.87, 0.8], floor: [0.5, 0.36, 0.24], pil: [0.55, 0.38, 0.24], ceil: [0.62, 0.46, 0.3], trim: [0.75, 0.14, 0.1], dark: [0.36, 0.24, 0.15] },
  gompa: { wall: [0.8, 0.56, 0.3], floor: [0.5, 0.34, 0.22], pil: [0.7, 0.16, 0.12], ceil: [0.5, 0.24, 0.15], trim: [0.16, 0.42, 0.5], dark: [0.34, 0.2, 0.14] },
});
Object.assign(AD_DO, { chime: '🕰 E to wait for the hour at ', rocket: '🚀 E to launch ', quiet: '🤫 E to sit down in ', wind: '🌬 E to stand in ', notes: '🎵 E to knock on ', stamp: '📮 E to stamp ', wheel: '☸ E to turn ' });

// ---- what the new actions do. AD.act runs for AD.actT seconds; AD.n counts its beats ----
const AD_ACT = {   // [seconds the camera stays, seconds between beats, beats, what a beat does, the first words]
  chime: [6.4, 0.8, 7, i => { adSfx('ring', 4); mdSay('🕰 ' + 'Ting! '.repeat(i + 1).trim()); }, '🕰 The little door opens…'],
  rocket: [6.4, 1, 4, i => { adSfx(i < 3 ? 'coin' : 'wind', i); mdSay(i < 3 ? '🚀 ' + (3 - i) + '…' : '🚀 Lift-off! The model climbs its wire to the roof'); }, '🚀 Stand back…'],
  quiet: [6.4, 9, 0, null, '🤫 You sit down. No one speaks. You can hear yourself breathe.'],
  wind: [6, 1.6, 3, () => adSfx('wind'), '🌬 Cool air comes through hundreds of little windows'],
  notes: [6, 0.5, 7, i => { adSfx('ring', i); mdSay('🎵 ' + ['Sa', 'Re', 'Ga', 'Ma', 'Pa', 'Dha', 'Ni'].slice(0, i + 1).join(' · ')); }, '🎵 You knock softly…'],
  stamp: [5, 1.2, 2, i => { adSfx(i ? 'ok' : 'gate'); mdSay(i ? '📮 Your postcard is in the bag for Kaza' : '📮 Thup! Stamped by hand'); }, '📮 The postmaster lifts the stamp…'],
  wheel: [6, 0.7, 6, i => adSfx('coin', i), '☸ The wheels turn, one after another'],
};
const adSfx = (n, k) => { if (typeof sfx === 'function') sfx(n, k); };
function adActGo(a) { const A = AD_ACT[a]; if (!A) return false; AD.act = a; AD.actT = 0; AD.n = 0; MD.view = A[0]; mdSay(A[4]); return true; }
function adActStep(dt) {
  if (!AD.act) return;
  const A = AD_ACT[AD.act]; AD.actT += dt;
  while (AD.n < A[2] && AD.actT >= (AD.n + 1) * A[1]) { A[3](AD.n); AD.n++; }
  if (AD.actT > A[0] + 2) AD.act = '';
}
const adOn = a => AD.act === a ? AD.actT : -1;   // seconds since the action began, or -1

// ---- parts shared by the rooms ----
// a thin panel on a wall: side -1 or 1 a side wall (u along z), 0 the back wall (u along x)
const adPanel = (K, W, Z1) => (side, u, y, w, h, c, d) => side ? K.box(side * (W - (d || 0.04)), y, u, 0.05, h, w, side > 0 ? adLee(c) : c) : K.box(u, y, Z1 - (d || 0.04), w, h, 0.05, c);
// the passage in to a round hall whose near wall is at z = front
function adPass(K, front) {
  const { R, C, box } = K, L = front + 3, m = (front - 3) / 2;
  for (const s of [-1, 1]) box(s * 1.25, 0, m, 0.5, 3.4, L, C.wall);
  box(0, 3.4, m, 3, 0.5, L, C.wall); box(0, 0, -3.3, 3, 3.4, 0.6, C.wall);
  R.sol.push(['glow', 0, 1.6, -3.0, 0.95, 1.6]); R.spot.door = [0, -1.6]; R.spot.guide = [1.9, front + 1.6, -0.4];
}
// a round wall of n flat pieces with the way in left open, and a floor
function adRound(K, cz, rad, H, n, c) {
  const { R, C, box } = K, w = 2 * (rad + 0.3) * Math.tan(Math.PI / n) + 0.1;
  box(0, -0.6, cz - 1, 2 * rad + 2, 0.6, 2 * rad + 6, C.floor);
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.sin(a) * (rad + 0.3), z = cz - Math.cos(a) * (rad + 0.3);
    if (i === 0) { for (const s of [-1, 1]) box(s * (w / 4 + 0.55), 0, z, w / 2 - 1.1, H, 0.6, c || C.wall); box(0, 3.2, z, 2.2, H - 3.2, 0.6, c || C.wall); } else box(x, 0, z, w, H, 0.6, c || C.wall, -a); }
  R.inside = (x, z) => Math.hypot(x, z - cz) < rad - 0.5 && !R.block.some(b => x > b[0] - 0.3 && x < b[2] + 0.3 && z > b[1] - 0.3 && z < b[3] + 0.3) || Math.abs(x) < 0.95 && z > -2.2 && z < cz - rad + 1.2;
}
function adDome(K, cz, rad, WH, DH, n, c) {
  const { R, C, box, mul } = K; c = c || C.ceil;
  for (let k = 0; k < 8; k++) { const r = (rad + 0.6) * Math.cos(k / 8.6 * Math.PI / 2), y = WH + Math.sin(k / 8 * Math.PI / 2) * DH, h = (Math.sin((k + 1) / 8 * Math.PI / 2) - Math.sin(k / 8 * Math.PI / 2)) * DH; for (let i = 0; i < n; i++) { const a = (i + 0.5 * k) / n * Math.PI * 2; box(Math.sin(a) * r, y, cz - Math.cos(a) * r, r * 6.9 / n, h + 0.05, Math.max(1.3, rad * 0.22), mul(c, 0.95 + k * 0.01), -a); } }
  R.sol.push(['vault', cz, rad - 0.2, WH - 0.1, DH * 0.94, 5, 12, c, 0.26]);
  R.ceil.push([0, WH + DH * 0.94, cz - rad * 0.45, cz + rad * 0.45, rad * 0.45, 0.02, c[0], c[1], c[2], 0.4]);
}
// a pointed window of coloured glass: side as for a panel
const adGlass = (R, W, Z1) => (side, u, y, w, h, i) => R.sol.push(['stain', side ? side * (W - 0.06) : u, y, side ? u : Z1 - 0.06, side, w, h, i]);

const AD_ROOM = {
  // ---- the churches: a nave with benches, an altar; at Thumba, rockets where the benches were
  church(D, K) {
    const { R, C, box, blk, mul } = K, v = D.v, S = R.spot, V = R.view;
    const W = v === 'phil' ? 7.5 : 6.5, Z1 = v === 'phil' ? 30 : v === 'bom' ? 27 : 20, H = v === 'phil' ? 13 : v === 'bom' ? 10 : 8;
    adShell(K, W, Z1, H); const pan = adPanel(K, W, Z1), glass = adGlass(R, W, Z1), gold = C.trim;
    const bench = (z0, z1) => { for (let z = z0; z < z1; z += 1.5) for (const s of [-1, 1]) { box(s * 2.9, 0.42, z, 3.2, 0.06, 0.4, C.dark); box(s * 2.9, 0.42, z + 0.22, 3.2, 0.55, 0.05, C.dark); for (const e of [-1, 1]) box(s * 2.9 + e * 1.5, 0, z, 0.08, 0.42, 0.4, C.dark); }
      for (const s of [-1, 1]) blk(s * 1.25, z0 - 0.4, s * 4.55, z1 - 0.9); };
    if (v === 'bom') {
      bench(4, 18); box(0, 0, 9, 1.4, 0.015, 24, [0.55, 0.1, 0.1]);
      for (const s of [-1, 1]) for (let z = 1; z < 24; z += 4) { pan(s, z, 0, 0.7, H, C.pil); pan(s, z + 2, 5.6, 1.5, 2.2, [0.95, 0.94, 0.86], 0.03); R.sol.push(['pane', s * (W - 0.06), 6.7, z + 2, 0.6, 0.95, 0, [1, 0.96, 0.85], 1.1]); }
      for (let x = -5; x <= 5; x += 2.5) R.sol.push(['rafter', x, H - 0.12, -2.8, x, Z1]); for (let z = -2; z < Z1; z += 3) R.sol.push(['rafter', -W, H - 0.16, z, W, z]);
      // the altar: two steps, a table, and the gilded screen behind it up to the ceiling
      box(0, 0, 24.4, 9, 0.25, 5.2, [0.7, 0.66, 0.6]); box(0, 0.25, 25.0, 7.4, 0.25, 4.0, [0.78, 0.74, 0.68]); blk(-4.5, 21.8, 4.5, Z1);
      box(0, 0.5, 24.6, 3.0, 1.0, 1.0, [0.95, 0.94, 0.9]); box(0, 1.5, 24.6, 3.2, 0.06, 1.1, gold);
      box(0, 0.5, Z1 - 0.3, 9.4, H - 0.8, 0.5, mul(gold, 0.62)); R.sol.push(['reredos', 0, 0.5, Z1 - 0.8, H - 0.9]);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) K.lamp(s * (0.5 + i * 0.4), 1.75, 24.5, 0.8);
      // the tomb in its own bay: steps of marble and jasper, the silver casket on top
      box(5.0, 0, 20, 2.7, 1.1, 3.6, [0.9, 0.88, 0.84]); box(5.1, 1.1, 20, 2.2, 1.0, 3.0, [0.56, 0.3, 0.25]); box(5.2, 2.1, 20, 1.8, 0.5, 2.6, [0.9, 0.88, 0.84]); blk(3.65, 18.2, W, 21.8);
      R.sol.push(['casket', 5.2, 2.6, 20]); pan(1, 20, 4.2, 4.4, 0.3, gold); for (const s of [-1, 1]) pan(1, 20 + s * 2.1, 0, 0.35, 4.2, gold);
      S.altar = [0, 20.6]; V.altar = [0.8, 2.6, 15.5, 0, 4.6, Z1]; S.tomb = [2.9, 20.2]; V.tomb = [1.2, 2.0, 17.4, 5.0, 1.7, 20]; S.casket = [2.9, 18.2]; V.casket = [3.0, 4.0, 18.0, 5.2, 2.9, 20.1];
      S.find = [-5.6, 0.05, 20.8]; R.people.push([-2.0, 0, 20.4, 0, 11], [0.4, 0, 14.0, 0, 9]);
    } else if (v === 'phil') {
      bench(5, 19); for (let z = 2; z < 27; z += 4.2) for (const s of [-1, 1]) { R.sol.push(['pier', s * 5.3, z, 8]); blk(s * 5.3 - 0.4, z - 0.4, s * 5.3 + 0.4, z + 0.4); }
      for (let z = 2; z < 27; z += 4.2) R.sol.push(['gothic', z, 5.3, 8, 12.4]);
      let i = 0; for (let z = 4.1; z < 26; z += 4.2) for (const s of [-1, 1]) glass(s, z, 2.6, 1.7, 4.6, i++);
      glass(0, 0, 4.4, 3.0, 6.2, 5); glass(0, -4.2, 4.0, 1.7, 5.0, 6); glass(0, 4.2, 4.0, 1.7, 5.0, 7);
      box(0, 0, 26.4, 9, 0.3, 6.8, [0.8, 0.77, 0.7]); box(0, 0.3, 27.2, 3.0, 1.1, 1.2, [0.94, 0.93, 0.9]); R.sol.push(['cross', 0, 1.4, 28.6, 1.6]); blk(-2.6, 23.2, 4.5, Z1); blk(-4.5, 25.2, -2.6, Z1);
      for (const s of [-1, 1]) for (let j = 0; j < 3; j++) K.lamp(s * (0.6 + j * 0.3), 1.6, 27.2, 0.8);
      // the stair to the crypt: a rail round the opening, steps going down, and the little vault below that the camera looks into
      box(-3.6, 0.01, 24.0, 1.7, 0.02, 2.2, [0.06, 0.05, 0.05]); for (let j = 0; j < 5; j++) box(-3.6, 0.03, 23.2 + j * 0.42, 1.6, 0.02, 0.2, mul([0.6, 0.56, 0.5], 1 - j * 0.16));
      for (const s of [-1, 1]) box(-3.6 + s * 0.95, 0, 24.1, 0.08, 0.95, 2.3, gold); blk(-4.6, 22.9, -2.6, 25.3);
      const y = -6; box(0, y - 0.3, 25, 6, 0.3, 7, [0.46, 0.38, 0.3]); for (const s of [-1, 1]) box(s * 3.1, y, 25, 0.3, 3, 7, [0.56, 0.44, 0.34]); box(0, y, 28.4, 6, 3, 0.3, [0.52, 0.4, 0.3]); R.sol.push(['cross', 0, y + 1.75, 28.2, 0.9]); box(0, y + 3, 25, 6.4, 0.3, 7, [0.6, 0.56, 0.5]);
      R.ceil.push([0, y + 2.95, 21.6, 28.2, 3, 0.01, 0.7, 0.5, 0.32, 0.3]);
      box(0, y, 27.2, 2.4, 0.9, 1.3, [0.92, 0.91, 0.88]); R.sol.push(['lying', 0, y + 0.9, 27.2]); for (const s of [-1, 1]) for (let j = 0; j < 4; j++) K.lamp(s * (1.5 + j * 0.25), y + 0.1, 26.6 - j * 0.1, 0.9);
      S.glass = [5.9, 14.6]; V.glass = [0.6, 2.2, 16.0, W, 4.6, 16.7]; S.nave = [0, 2.4]; V.nave = [0.4, 1.9, -1.8, 0, 6.0, 24]; S.crypt = [-5.1, 23.9]; V.crypt = [1.1, y + 2.1, 24.4, 0, y + 1.1, 27.3];
      S.find = [6.6, 0.05, 27.6]; R.people.push([0.5, 0, 20.6, 0, 11], [-0.6, 0, 9.5, 0, 9]);
    } else {   // Thumba
      let i = 0; for (let z = 3; z < 18; z += 3.4) for (const s of [-1, 1]) { glass(s, z, 2.4, 1.3, 3.0, i++); } for (let z = 1.3; z < 19; z += 3.4) R.sol.push(['gothic', z, W - 0.3, 5.0, 7.7]);
      const plinth = (x, z, w, d) => { box(x, 0, z, w, 0.45, d, [0.25, 0.3, 0.4]); blk(x - w / 2, z - d / 2, x + w / 2, z + d / 2); };
      plinth(-4.4, 4.2, 2.2, 3.4); R.sol.push(['cycle', -4.4, 0.45, 4.2]);
      plinth(0, 9.4, 1.6, 1.6); R.sol.push(['rocket', 0, 0.45, 9.4, 3.0, 0.2, 1]); R.sol.push(['wire', 0, 0.45, 9.4, H]);
      for (const [x, z, h, r] of [[4.6, 4.0, 3.6, 0.22], [4.6, 7.2, 4.4, 0.28], [-4.6, 9.6, 3.2, 0.2], [-4.6, 12.6, 4.8, 0.3]]) { plinth(x, z, 1.3, 1.3); R.sol.push(['rocket', x, 0.45, z, h, r, 0]); }
      plinth(0, 17.6, 3.0, 2.4); R.sol.push(['rocket', 0, 0.45, 17.6, 6.4, 0.42, 2]); R.sol.push(['sat', 3.4, 4.4, 13.5], ['sat', -2.8, 4.8, 15.5]);
      box(4.6, 0.7, 13.4, 1.6, 0.08, 2.2, C.dark); for (const a of [-1, 1]) for (const b of [-1, 1]) box(4.6 + a * 0.7, 0, 13.4 + b * 1.0, 0.08, 0.7, 0.08, C.dark); box(4.6, 0.78, 13.1, 0.6, 0.02, 0.8, [0.95, 0.94, 0.88]); box(4.7, 0.78, 14.0, 0.35, 0.25, 0.35, [0.3, 0.32, 0.36]); blk(3.8, 12.3, 5.4, 14.5);   // the desk of the first office
      S.cycle = [-2.6, 3.6]; V.cycle = [-1.8, 1.8, 1.8, -4.4, 1.2, 4.4]; S.launch = [0, 7.6]; V.launch = [1.8, 1.7, 4.4, 0, 3.2, 9.4]; S.office = [3.2, 11.6]; V.office = [2.6, 1.9, 11.2, 4.7, 0.9, 13.5]; S.slv = [0, 15.2]; V.slv = [1.4, 1.7, 11.6, 0, 3.6, 17.6];
      S.find = [-5.8, 0.05, 18.4]; R.people.push([-2.0, 0, 13.0, 0.5, 9], [2.6, 0, 6.0, 1.0, 11]);
    }
  },
  // ---- Salar Jung Museum: the clock hall, the veiled bride, cases of jade, swords and clocks
  salar(D, K) {
    const { R, C, box, blk } = K, S = R.spot, V = R.view, W = 8, Z1 = 19, H = 6.2; adShell(K, W, Z1, H); const pan = adPanel(K, W, Z1), wood = [0.4, 0.24, 0.13];
    for (const s of [-1, 1]) for (let z = 0; z < 18; z += 4.5) { pan(s, z, 0, 0.6, H, C.pil); R.sol.push(['chand', s * 3.6, H - 1.7, z + 2, 0.7]); }
    box(0, 0, 8, 2.6, 0.02, 20, [0.5, 0.1, 0.12]);
    // the clock, tall, in carved wood, on the back wall, with rows of seats before it
    box(0, 0, Z1 - 0.8, 2.6, 1.3, 1.2, wood); box(0, 1.3, Z1 - 0.7, 2.2, 2.6, 0.9, [0.46, 0.28, 0.15]); box(0, 3.9, Z1 - 0.7, 2.5, 0.25, 1.1, wood); R.sol.push(['mclock', 0, 1.3, Z1 - 1.34]); blk(-1.4, Z1 - 1.6, 1.4, Z1);
    for (let z = 12.6; z < 15; z += 1.2) for (const s of [-1, 1]) { box(s * 2.6, 0.4, z, 2.4, 0.07, 0.42, wood); for (const e of [-1, 1]) box(s * 2.6 + e, 0, z, 0.07, 0.4, 0.4, wood); blk(s * 1.3, z - 0.3, s * 3.9, z + 0.3); }
    box(-4.8, 0, 6.4, 1.5, 0.7, 1.5, [0.3, 0.3, 0.32]); R.sol.push(['veil', -4.8, 0.7, 6.4]); blk(-5.6, 5.6, -4.0, 7.2);
    let i = 0; for (const [x, z] of [[4.9, 3.4], [4.9, 7.4], [4.9, 11.2], [-5.4, 11.0], [-5.6, 2.0]]) { box(x, 0, z, 1.2, 0.85, 2.4, wood); R.sol.push(['case', x, 0.85, z, i++]); blk(x - 0.65, z - 1.25, x + 0.65, z + 1.25); }
    for (const s of [-1, 1]) for (let z = 2.2; z < 17; z += 4.5) R.sol.push(['pic', s, W, 2.0, z, 1.7, 1.2, i++]);
    S.clock = [0, 15.6]; V.clock = [0.7, 2.2, 13.6, 0, 2.7, Z1 - 1]; S.veil = [-3.4, 5.4]; V.veil = [-2.9, 1.9, 4.2, -4.8, 1.75, 6.4]; S.cases = [3.6, 7.4]; V.cases = [2.9, 2.0, 5.6, 5.0, 1.0, 7.6];
    S.find = [7.2, 0.05, 17.6]; R.people.push([-2.6, 0, 11.6, 0, 9], [2.4, 0, 11.4, 0, 11], [0.4, 0, 9.4, 0.1, 9]);
  },
  // ---- CSMT: the Star Chamber, the ticket windows, and the staircase under the dome beyond it
  station(D, K) {
    const { R, C, box, blk, mul } = K, S = R.spot, V = R.view, W = 9, Z1 = 24, H = 9.5; adShell(K, W, Z1, H); const pan = adPanel(K, W, Z1), wood = C.dark;
    R.ceil[0] = [0, H - 0.04, -3.5, Z1 + 0.5, W + 0.5, 0.02 / W, 0.12, 0.22, 0.52, 0.45];
    for (let z = 0.5; z < 15; z += 4.6) for (const s of [-1, 1]) { R.sol.push(['pier', s * 4.6, z, 6.4]); blk(s * 4.6 - 0.42, z - 0.42, s * 4.6 + 0.42, z + 0.42); box(s * 4.6, 6.3, z, 1.1, 0.35, 1.1, C.trim); }
    for (let z = 0.5; z < 15; z += 4.6) { R.sol.push(['gothic', z, 4.6, 6.5, 9.2]); for (const s of [-1, 1]) R.sol.push(['side', s * 6.8, 6.5, z, 2.2, 2.4]); }
    let h = 3.1; const rnd = () => (h = (h * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 130; i++) R.tiles.push([-W + 0.4 + rnd() * (2 * W - 0.8), H - 0.1, -2.4 + rnd() * 17.5]);
    let i = 0; const glass = adGlass(R, W, Z1); for (let z = 2.8; z < 14; z += 4.6) glass(-1, z, 2.6, 1.8, 3.6, i++);
    // the ticket windows: a long counter of dark wood with a lit window for every clerk, and the queue
    box(W - 0.9, 0, 7.4, 1.4, 1.15, 13, wood); box(W - 0.5, 1.15, 7.4, 0.5, 2.0, 13, mul(wood, 1.25)); blk(W - 1.7, 0.8, W, 14);
    for (let z = 2; z < 14; z += 2.6) { R.sol.push(['pane', W - 0.8, 1.95, z, 0.6, 0.55, 0, [1, 0.88, 0.6], 1.0]); for (let j = -2; j <= 2; j++) box(W - 0.86, 1.4, z + j * 0.25, 0.03, 1.1, 0.03, C.trim); R.sol.push(['pane', W - 0.78, 2.85, z, 0.75, 0.16, 0, [0.95, 0.7, 0.2], 0.7]); }
    // the stairs under the dome: stone steps out of the wall, going up round three sides
    let y = 0; const st = (x, z, w, d) => { y += 0.2; box(x, y - 0.18, z, w, 0.18, d, [0.8, 0.77, 0.7]); R.sol.push(['baluster', x, y, z, w > d]); };
    for (let j = 0; j < 12; j++) st(-W + 1.0, 17 + j * 0.45, 2.0, 0.5); for (let j = 0; j < 26; j++) st(-W + 2.2 + j * 0.55, Z1 - 1.0, 0.6, 2.0); blk(-W, 16.4, -W + 2.2, Z1); blk(-W, Z1 - 2.2, W, Z1);
    glass(0, 0, 3.0, 3.4, 5.6, 5); glass(0, 5.4, 4.2, 1.8, 4.4, 6); glass(0, -5.4, 4.2, 1.8, 4.4, 7); box(0, 0.005, 19, 7, 0.01, 7, [0.72, 0.66, 0.58]); box(0, 0.01, 19, 3.4, 0.01, 3.4, [0.5, 0.3, 0.24], Math.PI / 4);
    S.stars = [0, 7.4]; V.stars = [0.6, 1.5, 2.4, 0, H, 9.0]; S.tickets = [6.2, 5.2]; V.tickets = [5.5, 1.75, 2.0, W - 1, 1.75, 5.4]; S.stair = [-3.6, 18.6]; V.stair = [3.6, 2.0, 14.4, -6.0, 3.4, Z1 - 1];
    S.find = [-8.2, 0.05, 11.0]; R.people.push([6.9, 0, 7.2, 1.57, 9], [6.1, 0, 7.2, 1.57, 11], [5.4, 0, 7.3, 1.57, 9], [6.9, 0, 9.8, 1.57, 11], [6.2, 0, 9.8, 1.57, 9], [-2.6, 0, 11.4, 2.6, 9], [1.6, 0, 16.0, -0.6, 11]);
  },
  // ---- the halls of silence: the Lotus Temple under its petals, the Matrimandir round its globe
  quiet(D, K) {
    const { R, C, box, blk } = K, S = R.spot, V = R.view;
    if (D.v === 'lotus') {
      const rad = 13, cz = 14, WH = 6.5, DH = 13; R.H = WH + DH; adRound(K, cz, rad, WH, 9); adPass(K, cz - rad);
      R.sol.push(['vault', cz, rad + 0.35, WH - 0.1, DH, 5, 9, [0.96, 0.95, 0.93], 0.34, 0.9], ['petals', cz, rad, WH, DH]);   // the shell of petals folding in to the bud of light at the top
      for (let k = 0; k < 5; k++) { const r = rad * (1 - k * 0.2) + 0.4, y = WH + DH * Math.sin(k / 5 * Math.PI / 2); for (let i = 0; i < 27; i++) { const a = (i + 0.5) / 27 * Math.PI * 2; box(Math.sin(a) * (r + 2.4), y, cz - Math.cos(a) * (r + 2.4), (r + 2.4) * 0.25, DH * 0.34 * (1 - k * 0.13), 1.6, K.mul(C.ceil, 0.97 - (i % 3) * 0.025), -a); } }
      for (let i = 1; i < 9; i++) { const a = i / 9 * Math.PI * 2, x = Math.sin(a) * (rad - 0.06), z = cz - Math.cos(a) * (rad - 0.06); R.sol.push(['pane2', x, 1.7, z, a, 1.3, 1.65, [0.86, 0.94, 1], 1.2]); R.sol.push(['pane2', x, 4.6, z, a, 2.2, 0.8, [0.86, 0.94, 1], 0.9]); }
      // rows of white marble benches facing the plain desk where the prayers are read
      for (let z = 9; z < 18; z += 1.6) for (const s of [-1, 1]) { const w = 4.4; box(s * 3.9, 0, z, w, 0.42, 0.5, C.pil); box(s * 3.9, 0.42, z + 0.25, w, 0.5, 0.08, C.dark.map(v => v * 1.1)); blk(s * 1.7, z - 0.3, s * 6.1, z + 0.35); }
      box(0, 0, 22.4, 3.2, 0.25, 2.0, C.pil); box(0, 0.25, 22.4, 0.7, 1.0, 0.45, C.pil); blk(-1.6, 21.4, 1.6, 23.4);
      S.petals = [0, 13.4]; V.petals = [0.5, 1.2, 9.0, 0, WH + DH * 0.9, cz + 1.5]; S.doors = [7.8, 14.6]; V.doors = [3.0, 2.2, 8.0, 11.5, 2.0, 16.5]; S.hush = [0, 19.4]; V.hush = [0.6, 1.5, 19.6, 0, 7.0, 27];
      S.find = [-8.6, 0.05, 20.2]; R.people.push([-3.2, -0.5, 12.1, 0, 8], [2.6, -0.5, 13.7, 0, 6], [4.6, -0.5, 10.5, 0, 8], [-4.8, -0.5, 15.3, 0, 6]);
    } else {
      const rad = 9.5, cz = 10.5, H = 9; R.H = H; adRound(K, cz, rad, H, 24); adPass(K, cz - rad); box(0, H, cz, 2 * rad + 1, 0.4, 2 * rad + 1, C.ceil);
      R.ceil.push([0, H - 0.05, cz - rad, cz + rad, rad, 0.004, 0.96, 0.96, 0.95, 0.42]);
      for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2, x = Math.sin(a) * 6.2, z = cz - Math.cos(a) * 6.2; R.sol.push(['pole', x, z, 7.9, 0.2]); blk(x - 0.22, z - 0.22, x + 0.22, z + 0.22); }
      R.sol.push(['globe', 0, 0, cz, H]); blk(-0.9, cz - 0.9, 0.9, cz + 0.9);
      for (let i = 0; i < 20; i++) { const a = (i + 0.5) / 20 * Math.PI * 2; if (Math.cos(a) > 0.9) continue; box(Math.sin(a) * 4.2, 0, cz - Math.cos(a) * 4.2, 0.6, 0.09, 0.6, [0.99, 0.99, 0.98], -a); }   // white cushions
      S.globe = [0, 8.0]; V.globe = [0.9, 1.6, 6.4, 0, 0.9, cz]; S.ray = [2.4, 11.6]; V.ray = [3.4, 1.4, 6.6, 0, 5.0, cz]; S.hush = [-3.6, 12.4]; V.hush = [-3.6, 1.1, 14.2, 1.5, 2.2, 8.0];
      S.find = [7.4, 0.05, 14.6]; R.people.push([-2.6, -0.72, 13.8, 2.5, 8], [3.8, -0.72, 12.4, -1.9, 8], [2.2, -0.72, 14.1, -2.6, 8]);
    }
  },
  // ---- Hawa Mahal: the gallery behind the honeycomb of windows, with the ramp up it
  hawa(D, K) {
    const { R, C, box, blk, mul } = K, S = R.spot, V = R.view, W = 4.2, Z1 = 22, H = 7.4, up = 2.2, z0 = 7, z1 = 14; adShell(K, W, Z1, H); const pan = adPanel(K, W, Z1);
    R.floor = (x, z) => Math.max(0, Math.min(1, (z - z0) / (z1 - z0))) * up;
    for (let i = 0; i < 28; i++) { const z = z0 + (i + 0.5) * (z1 - z0) / 28; box(0, -0.2, z, 2 * W, 0.2 + R.floor(0, z), (z1 - z0) / 28 + 0.01, mul(C.floor, i % 4 ? 1 : 0.94)); } box(0, -0.2, (z1 + Z1) / 2, 2 * W, up + 0.2, Z1 - z1, C.floor);
    // the street side: windows in rows, some of coloured glass; little arched tops; white borders
    const col = [[1, 0.93, 0.75], [1, 0.93, 0.75], [0.9, 0.35, 0.25], [1, 0.93, 0.75], [0.3, 0.7, 0.5], [1, 0.93, 0.75], [0.95, 0.7, 0.25]]; let i = 0;
    for (let z = -1.6; z < Z1 - 0.5; z += 1.35) { const f = R.floor(0, z); for (let r = 0; r < 4; r++) { const y = f + 1.05 + r * 1.35; if (y > H - 0.7) continue; if (z > 17 && z < 20.6 && r < 2) continue; R.sol.push(['hwin', W - 0.05, y, z, col[i++ % 7]]); } pan(1, z + 0.67, f, 0.12, H - f, C.trim); }
    for (let z = -1.6; z < Z1 - 0.5; z += 2.7) { const f = R.floor(0, z); pan(-1, z + 0.6, f + 0.3, 1.5, 2.4, mul(C.wall, 0.88)); for (const e of [-1, 1]) pan(-1, z + 0.6 + e * 0.8, f + 0.3, 0.1, 2.5, C.trim, 0.06); pan(-1, z + 0.6, f + 2.75, 1.7, 0.12, C.trim, 0.06); }
    for (const z of [1, 4.6, 16, 20]) for (const s of [-1]) { const f = R.floor(0, z); box(s * 2.6, f, z, 0.4, H - f, 0.4, C.pil); box(s * 2.6, f, z, 0.6, 0.35, 0.6, C.trim); blk(s * 2.6 - 0.3, z - 0.3, s * 2.6 + 0.3, z + 0.3); }
    R.sol.push(['street', W - 0.03, up + 1.9, 18.8]); R.sol.push(['curtain', -W + 0.5, up, 18.4], ['palanquin', -2.6, 0, 9.6]); blk(-3.5, 8.2, -1.7, 11.2);
    box(0, H - 0.2, 9, 2 * W, 0.2, 0.3, C.trim); box(0, H - 0.2, 16, 2 * W, 0.2, 0.3, C.trim);
    S.windows = [2.6, 4.6]; V.windows = [-0.6, 1.7, 1.6, W, 2.5, 5.6]; S.street = [2.6, 18.8]; V.street = [1.6, 1.7, 17.6, W, 1.8, 18.9]; S.ramp = [0.6, 7.4]; V.ramp = [1.6, 1.9, 4.4, -1.0, 1.0, 11.5]; S.breeze = [0, 20.2]; V.breeze = [-2.0, 1.6, 20.6, W, 2.6, 16.2];
    S.find = [-3.5, up + 0.05, 21.2]; R.people.push([-1.0, 0, 3.0, 0.3, 11], [0.6, 0, 16.0, 0.9, 9]);
  },
  // ---- Charminar: the first floor, open to the city through four great arches
  charm(D, K) {
    const { R, C, box, blk, mul } = K, S = R.spot, V = R.view, W = 8, H = 7, cz = 6.5; R.H = H; const Z0 = cz - W, Z1 = cz + W;
    R.walk.push([-W + 0.5, Z0 + 0.5, W - 0.5, Z1 - 0.5]); box(0, -0.6, cz, 2 * W + 1.4, 0.6, 2 * W + 1.4, C.floor); box(0, H, cz, 2 * W + 1.4, 0.5, 2 * W + 1.4, C.ceil);
    R.ceil.push([0, H - 0.04, Z0, Z1, W, 0.002, C.ceil[0], C.ceil[1], C.ceil[2], 0.3], [0, 30, cz - 45, cz + 45, 45, 0.02, ...AD_SKY, 1.2]);
    // each side: two solid corners, a parapet, an arch stepping in at its shoulders, the sky and the city beyond
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), at = (u, d) => [u * c + d * s, cz - d * c + u * s], bx = (u, y, d, w, h, t, col) => { const [x, z] = at(u, d); box(x, y, z, w, h, t, col, -a); };
      for (const e of [-1, 1]) { bx(e * 6.2, 0, W, 4.2, H, 0.8, C.wall); bx(e * 4.15, 0, W, 0.3, H - 1, 1.0, C.trim); }
      for (let j = 0; j < 14; j++) { const u = (j + 0.5) / 14, d = 0.22 + 2.5 * u ** 2.4; for (const e of [-1, 1]) bx(e * u * 4.1, H - d, W, 4.1 / 14 + 0.01, d, 0.8, C.wall); }   // the arch: a smooth curve to a point
      if (i) { bx(0, 0, W, 8.2, 0.95, 0.35, C.trim); for (let j = -4; j <= 4; j++) bx(j * 0.95, 0.1, W - 0.2, 0.5, 0.65, 0.05, C.dark); }
      const [x, z] = at(0, 34); R.sol.push(['pane2', x, 6, z, a, 36, 18, [0.7, 0.83, 0.96], 0.8]);
      for (let j = 0; j < 13; j++) { const u = (j - 6) * 3.6, h = 3 + (j * 7 + i * 5) % 5, d = 17 + (j * 5 + i * 3) % 7; if (Math.abs(u) < 5) continue; bx(u, -14, d, 3.2, 9.5 + h, 3.2, [[0.86, 0.76, 0.6], [0.8, 0.58, 0.46], [0.74, 0.78, 0.76], [0.9, 0.85, 0.75]][(j + i) % 4]); for (let q = 0; q < 2; q++) bx(u, -14 + 7 + h - q * 2.2, d - 1.65, 1.6, 1.1, 0.1, [0.3, 0.3, 0.34]); }
      bx(0, -14, 24, 11.4, 0.1, 30, [0.62, 0.58, 0.54]);
      // the bazaar along each road: stalls under bright awnings, bangles and cloth laid out, an auto or two
      const COL = [[0.95, 0.32, 0.22], [0.2, 0.66, 0.74], [1, 0.8, 0.22], [0.86, 0.25, 0.55], [0.95, 0.93, 0.88], [0.35, 0.7, 0.35]];
      for (let j = 0; j < 8; j++) for (const e of [-1, 1]) { const d = 13 + j * 2.5, q = (j * 2 + i + (e > 0 ? 3 : 0)) % 6; bx(e * 4.3, -13.9, d, 1.5, 0.8, 1.7, [0.6, 0.42, 0.26]); bx(e * 4.3, -13.1, d, 1.3, 0.12, 1.5, COL[(q + 2) % 6]); bx(e * 4.5, -11.8, d, 2.1, 0.1, 2.1, COL[q]); bx(e * 4.5, -11.69, d, 2.1, 0.02, 0.5, [0.96, 0.95, 0.9]); for (const f of [-0.9, 0.9]) bx(e * 3.6, -13.9, d + f, 0.06, 2.1, 0.06, [0.4, 0.3, 0.2]); }
      for (const [u, d] of [[-1.2, 17.5], [1.3, 25]]) { bx(u, -13.6, d, 1.2, 0.75, 2.3, [0.95, 0.75, 0.12]); bx(u, -12.85, d + 0.2, 1.15, 0.6, 1.5, [0.1, 0.1, 0.1]); bx(u, -12.3, d + 0.2, 1.25, 0.1, 1.7, [0.95, 0.75, 0.12]); } }
    for (let j = 0; j < 22; j++) { const u = ((j * 37) % 61) / 61 * 5.4 - 2.7, d = 12.5 + ((j * 23) % 53) / 53 * 18; R.sol.push(['shopper', d, -13.88, cz + u, j]); }
    // the way up: the mouth of the stair in this corner; you came in by it
    box(0, 0, Z0 + 0.2, 2.6, 3.6, 0.5, C.wall); box(0, 0, Z0 + 0.5, 1.5, 2.5, 0.1, [0.1, 0.08, 0.07]); for (let j = 0; j < 4; j++) box(0, j * 0.22, Z0 + 0.95 - j * 0.1, 1.4, 0.22, 0.3, mul(C.floor, 1 - j * 0.14)); blk(-1.3, Z0, 1.3, Z0 + 1.1);
    for (const e of [-1, 1]) for (const f of [-1, 1]) { R.sol.push(['curl', e * 6.0, cz + f * 6.0, H]); blk(e * 6 - 1.1, cz + f * 6 - 1.1, e * 6 + 1.1, cz + f * 6 + 1.1); }
    R.sol.push(['cface', 0, H - 1.0, Z1 - 0.45], ['star8', 0, H - 0.08, cz]);
    S.door = [0, Z0 + 1.9]; S.guide = [3.6, Z0 + 4.6, -0.9];
    S.stairs = [-4.2, 2.2]; V.stairs = [-2.6, 1.8, 3.6, -6.2, 1.9, 0.4]; S.bazaar = [6.6, cz]; V.bazaar = [7.7, 2.6, cz - 0.8, 20.5, -11.5, cz + 0.4]; S.mosque = [-2.6, cz]; V.mosque = [-1.8, 1.3, cz - 2.6, 0.4, H, cz + 0.8]; S.clock = [0, 11.6]; V.clock = [1.0, 2.1, 8.0, 0, H - 1.3, Z1];
    S.find = [-6.9, 0.05, 8.4]; R.people.push([5.6, 0, 8.4, 1.5, 11], [-5.8, 0, 5.0, -1.5, 9], [1.8, 0, 12.6, 0.1, 9]);
  },
  // ---- the Statue of Unity: the gallery in the chest, a long window on the river, the dam and the hills
  unity(D, K) {
    const { R, C, box, blk } = K, S = R.spot, V = R.view, W = 8, Z1 = 10, H = 4.6; adShell(K, W, Z1, H); const pan = adPanel(K, W, Z1), bz = C.trim;
    R.sol.push(['damview', 0, 2.2, Z1 - 0.1, 7.4, 1.5]); for (let x = -7.5; x <= 7.5; x += 1.5) box(x, 0.65, Z1 - 0.3, 0.12, 3.2, 0.2, bz); box(0, 0.6, Z1 - 0.3, 15.2, 0.12, 0.3, bz); box(0, 3.75, Z1 - 0.3, 15.2, 0.12, 0.3, bz); box(0, 0.95, Z1 - 1.0, 15, 0.06, 0.06, [0.8, 0.8, 0.82]); for (let x = -7; x <= 7; x += 2) box(x, 0, Z1 - 1.0, 0.06, 0.95, 0.06, [0.8, 0.8, 0.82]); blk(-W, Z1 - 1.15, W, Z1);
    for (const s of [-1, 1]) { for (let z = -1.5; z < 9; z += 2.2) pan(s, z, 0, 0.3, H, C.pil); }
    for (const z of [2.0, 5.2]) { pan(-1, z, 0, 1.9, 2.5, [0.78, 0.79, 0.82], 0.1); pan(-1, z, 0, 0.04, 2.5, [0.2, 0.2, 0.22], 0.14); R.sol.push(['pane', -W + 0.12, 2.8, z, 0.3, 0.12, 0, [1, 0.5, 0.15], 1.6]); }
    box(W - 1.3, 0, 4.4, 1.2, 1.0, 1.2, C.dark); R.sol.push(['sardar', W - 1.3, 1.0, 4.4]); blk(W - 2, 3.7, W - 0.6, 5.1); pan(1, 6.9, 1.2, 1.9, 1.4, [0.94, 0.93, 0.9]); for (let j = 0; j < 5; j++) pan(1, 6.9, 1.4 + j * 0.22, 1.5 - (j % 2) * 0.3, 0.05, [0.3, 0.3, 0.34], 0.08);
    for (let z = 0; z < 9; z += 2.6) box(0, H - 0.12, z, 12, 0.1, 0.2, [0.98, 0.97, 0.92]); R.sol.push(['scope', 3.2, 0, Z1 - 1.5]); blk(2.9, Z1 - 1.8, 3.5, Z1 - 1.2);
    S.dam = [-0.6, 8.2]; V.dam = [0.4, 1.9, 6.0, 0, 2.1, Z1]; S.lift = [-6.4, 3.6]; V.lift = [-3.6, 1.8, 2.0, -W, 1.5, 4.2]; S.sardar = [5.2, 4.4]; V.sardar = [4.0, 1.9, 3.2, W - 1.3, 1.75, 4.5];
    S.find = [-7.2, 0.05, 7.8]; R.people.push([-3.4, 0, 8.0, 0.1, 9], [-4.4, 0, 8.1, 0, 11], [5.2, 0, 8.0, 0.1, 9], [1.4, 0, 3.0, -2.2, 11]);
  },
  // ---- the Nayakkar palace: giant round pillars, an open court, the octagon of the throne under its dome
  nayak(D, K) {
    const { R, C, box, blk, mul } = K, S = R.spot, V = R.view, W = 11, Z1 = 27, H = 11, cz = 19.5; adShell(K, W, Z1, H, true); const red = C.trim;
    const big = (x, z) => { R.sol.push(['bigp', x, z, 7.6]); blk(x - 0.95, z - 0.95, x + 0.95, z + 0.95); };
    const round = (x0, z0, x1, z1) => R.sol.push(['cusp', x0, z0, x1, z1, 8.2]);
    for (const s of [-1, 1]) { for (const z of [2, 7, 12]) big(s * 8, z); for (const [a, b] of [[2, 7], [7, 12]]) round(s * 8, a, s * 8, b); box(s * 8, 8.2, 7, 1.7, 2.4, 13, C.wall); box(s * 8, 10.6, 7, 2.1, 0.4, 13.4, red); box(s * 9.6, H - 0.4, 4.5, 3.2, 0.4, 16, C.ceil); }
    // the pavilion: eight pillars in a ring, arches between them, a dome above, the throne on its steps
    const P8 = []; for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; P8.push([Math.sin(a) * 6.2, cz - Math.cos(a) * 6.2]); } for (let i = 0; i < 8; i++) { const [x, z] = P8[i], [u, w] = P8[(i + 1) % 8]; big(x, z); round(x, z, u, w); const a = (i + 1) * Math.PI / 4; box(Math.sin(a) * 5.73, 8.2, cz - Math.cos(a) * 5.73, 5.2, 1.6, 1.2, C.wall, -a); box(Math.sin(a) * 5.73, 9.8, cz - Math.cos(a) * 5.73, 5.4, 0.3, 1.4, red, -a); }
    adDome(K, cz, 5.4, 10.1, 5.4, 24); for (const s of [-1, 1]) box(s * 9, 10.1, cz, 5, 0.4, 15.4, C.ceil); box(0, 10.1, 13.0, 22, 0.4, 2.0, C.ceil); R.H = 15;
    for (let k = 0; k < 3; k++) box(0, k * 0.2, 21.4, 4.4 - k * 0.6, 0.2, 3.2 - k * 0.5, [0.2, 0.2, 0.22]); R.sol.push(['takht', 0, 0.6, 21.6], ['canopy', 0, 3.3, 21.6, 1.8, 1.2, 'marble']); for (const a of [-1, 1]) for (const b of [-1, 1]) box(a * 1.5, 0.6, 21.6 + b * 0.8, 0.14, 2.7, 0.14, red); blk(-2.2, 19.8, 2.2, 23);
    for (const s of [-1, 1]) for (let z = 0; z < 26; z += 3.2) { box(s * (W - 0.04), 0.4, z, 0.06, 3.4, 1.8, mul(C.wall, 0.86)); box(s * (W - 0.05), 3.8, z, 0.08, 0.2, 2.1, red); }
    for (let x = -8; x <= 8; x += 4) R.sol.push(['lotusm', x, 5.4, Z1 - 0.08]); R.sol.push(['dancer', -8.4, 0, 15.6]);
    S.pillars = [-5.8, 4.6]; V.pillars = [-3.0, 1.6, 0.0, -8, 4.2, 8.0]; S.dome = [0, 17.8]; V.dome = [0.6, 1.3, 14.6, 0, 12.6, cz + 0.6]; S.stucco = [3.4, 12.2]; V.stucco = [2.6, 1.8, 8.6, 0, 8.4, 13.8]; S.dance = [-7.6, 14.2]; V.dance = [-6.0, 1.8, 12.9, -8.6, 1.1, 15.8];
    S.find = [9.9, 0.05, 25.6]; R.people.push([4.2, 0, 6.0, 0.4, 9], [-2.6, 0, 9.0, 0.2, 11], [5.0, 0, 15.2, -0.8, 9]);
  },
  // ---- Belum: a winding passage in the rock, two halls, stones hanging from the roof, a stream at the end
  belum(D, K) {
    const { R, C, box, mul } = K, S = R.spot, V = R.view, end = 30, mid = z => z < 2 ? 0 : Math.sin((z - 2) * 0.28) * 2.2, half = z => 1.75 + 2.6 * Math.exp(-(((z - 10) / 2.6) ** 2)) + 3.2 * Math.exp(-(((z - 22) / 3.4) ** 2)), top = z => 3.4 + (half(z) - 1.75) * 0.75; R.H = 6;
    R.inside = (x, z) => z > -2.2 && z < end - 2.4 && Math.abs(x - mid(z)) < half(z) - 0.55 && !(Math.hypot(x - mid(22) - 2.6, z - 23.2) < 0.9);
    let h = 7.3; const rnd = () => (h = (h * 9301 + 49297) % 233280) / 233280;
    box(0, -0.6, 14, 14, 0.6, 38, C.floor);
    for (let z = -3; z < end; z += 0.95) { const m = mid(z), w = half(z) + 0.95, t = top(z) + 0.5;
      for (const s of [-1, 1]) for (let j = 0; j < 4; j++) box(m + s * (w + 0.45 - Math.sin((j + 0.6) / 4 * Math.PI) * 0.28 + rnd() * 0.3 - (j === 3 ? 0.5 : 0)), j * t / 4 - 0.1, z, 1.3, t / 4 + 0.25, 1.25, mul(C.wall, 0.8 + rnd() * 0.35 + (j % 2) * 0.06), rnd() * 0.5 - 0.25);
      for (let j = -1; j <= 1; j++) box(m + j * w * 0.75, t + rnd() * 0.35 - Math.abs(j) * 0.35, z, w * 0.85 + 0.4, 0.9, 1.25, mul(C.ceil, 0.85 + rnd() * 0.3), rnd() * 0.3 - 0.15); }
    // the rock itself: smooth bands laid one on another, as water left them, closing over your head; the coloured lamps tint them
    const TINT = [[1, 0.66, 0.36], [1, 0.8, 0.5], [0.92, 0.56, 0.32]];
    for (let j = 0; j < 18; j++) { const z0 = -3.6 + j * 1.95, z1 = z0 + 1.95, zm = z0 + 1, q = TINT[0].map((v, n) => { const u = Math.sin(j * 0.5) * 0.5 + 0.5; return v * (1 - u) + TINT[1][n] * u; });
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const f = (i + 0.45) / 5, at = z => [mid(z) + s * (half(z) + 0.75 - 1.0 * f ** 3 - (i % 2) * 0.13 - Math.sin(z * 0.9 + i * 2.1) * 0.12), f * (top(z) + 0.2), z], a = at(z0), b = at(z1), r = 0.92; R.sol.push(['band', a[0], a[1], a[2], b[0], b[1], b[2], r, 1, q.map((v, n) => v * [0.78, 0.7, 0.6][n] * [0.92, 0.72, 1, 0.8, 0.66][i]), 0.05 + 0.04 * (1 - f)]); }
      for (let i = -1; i <= 1; i++) { const at = z => [mid(z) + i * half(z) * 0.6, top(z) + 0.28 - Math.abs(i) * 0.3 + Math.sin(z * 1.3 + i) * 0.08, z], a = at(z0), b = at(z1); R.sol.push(['band', a[0], a[1], a[2], b[0], b[1], b[2], half(zm) * 0.46, 0.45, q.map((v, n) => v * [0.6, 0.5, 0.4][n]), 0.07]); } }
    for (let i = 0; i < 52; i++) { const z = 3 + rnd() * 25, u = (rnd() * 2 - 1) * (half(z) - 0.4), L = 0.35 + rnd() * rnd() * 1.5; if (Math.abs(u) > half(z) * 0.55 || L < 1.0) R.sol.push(['tite', mid(z) + u, top(z) + 0.1, z, -L, 0.08 + L * 0.09]); if (i % 3 === 0 && Math.abs(u) > half(z) - 1.0) R.sol.push(['tite', mid(z) + Math.sign(u) * (half(z) - 0.35), 0, z, 0.3 + rnd() * 0.9, 0.16]); }
    for (let i = 0; i < 7; i++) R.sol.push(['singer', mid(10) - 3.1 + i * 0.42, top(10) - 0.5, 11.2 - Math.abs(i - 3) * 0.12, 1.0 + i * 0.16, i]);
    for (let z = 1.5; z < end - 3; z += 3.2) for (const s of [-1, 1]) R.sol.push(['cavelight', mid(z) + s * (half(z) - 0.55), 0.15, z, [[1, 0.62, 0.25], [1, 0.78, 0.4], [0.95, 0.5, 0.2]][Math.round(z + s) % 3]]);
    box(mid(28), -0.02, 28.8, 5, 0.04, 2.8, [0.1, 0.22, 0.24]); R.sol.push(['stream', mid(28), 0.04, 28.6]); box(mid(29.5), -0.5, end + 1, 8, 5, 0.8, mul(C.wall, 0.7)); box(0, 0, -3.5, 4, 4.6, 0.6, C.wall);
    R.sol.push(['glow', 0, 1.5, -3.1, 0.95, 1.5], ['relic', mid(22) + 2.6, 0, 23.2]); S.door = [0, -1.4]; S.guide = [mid(4) + 0.9, 4.2, -2.6];
    S.notes = [mid(10) - 1.6, 9.6]; V.notes = [mid(10) + 0.8, 1.4, 8.0, mid(10) - 1.9, top(10) - 0.9, 11.2]; S.halls = [mid(18), 18]; V.halls = [mid(16.5), 1.7, 16.5, mid(22) - 0.5, 2.3, 24]; S.monks = [mid(22) + 1.2, 22.2]; V.monks = [mid(22) + 0.2, 1.7, 20.6, mid(22) + 2.6, 0.7, 23.2]; S.river = [mid(27), 26.6]; V.river = [mid(26), 1.6, 25.4, mid(28), 0.1, 28.6];
    S.find = [mid(22) - 3.2, 0.05, 21.4]; R.people.push([mid(14) + 0.6, 0, 14, 0.2, 9], [mid(22) - 1.6, 0, 24.2, 0.4, 11]);
  },
  // ---- Bhimbetka: under the overhang of a great rock, its walls painted in white and red
  bhim(D, K) {
    const { R, C, box, blk, mul } = K, S = R.spot, V = R.view, W = 7, Z1 = 17, H = 7; R.H = H + 4; let h = 5.7; const rnd = () => (h = (h * 9301 + 49297) % 233280) / 233280;
    box(0, -0.6, 7, 2 * W + 8, 0.6, 30, C.floor); R.walk.push([-W + 0.2, -2.6, W - 0.2, Z1 - 0.9]); R.ceil.push([0, 18, -24, 34, 30, 0.02, ...AD_SKY, 1.3]);
    for (let z = -3; z < Z1 + 1; z += 1.6) for (const s of [-1, 1]) for (let j = 0; j < 5; j++) box(s * (W + 1.0 + rnd() * 0.5 - (j > 2 ? (j - 2) * 0.9 : 0)), j * 1.45 - 0.2, z, 2.6, 1.7, 1.9, mul(C.wall, 0.84 + rnd() * 0.3), rnd() * 0.3 - 0.15);
    for (let x = -W; x <= W; x += 1.7) for (let j = 0; j < 5; j++) box(x, j * 1.45 - 0.2, Z1 + 0.7 + rnd() * 0.4 - (j > 2 ? (j - 2) * 1.0 : 0), 2.0, 1.7, 2.4, mul(C.wall, 0.84 + rnd() * 0.3), rnd() * 0.3 - 0.15);
    for (let x = -W; x <= W; x += 2.2) for (let z = 6; z < Z1; z += 2.2) box(x, H - 0.4 + rnd() * 0.5 + (Z1 - z) * 0.08, z, 2.7, 1.3, 2.7, mul(C.ceil, 0.85 + rnd() * 0.3), rnd() * 0.5);   // the great roof of rock over the back
    R.ceil.push([0, H - 0.3, 5, Z1, W, 0.01, C.ceil[0], C.ceil[1], C.ceil[2], 0.14]);
    for (const s of [-1, 1]) box(s * 4.6, -0.2, -3.6, 6.8, 4.6, 1.4, mul(C.wall, 0.95), s * 0.1); box(0, 3.6, -3.7, 4, 1.4, 1.5, mul(C.wall, 1.05)); R.sol.push(['glow', 0, 1.7, -3.3, 1.15, 1.75]);
    // smooth faces for the paintings, then the paintings: [what, which wall, along it, height, size, colour]
    box(-W + 0.35, 0.5, 8.4, 0.5, 4.0, 6.6, mul(C.wall, 1.12)); box(1.5, 0.5, Z1 - 0.75, 7.4, 4.4, 0.5, mul(C.wall, 1.1)); box(W - 0.35, 0.6, 5.0, 0.5, 3.0, 4.4, mul(C.wall, 1.08));
    const white = [0.93, 0.9, 0.82], red = [0.56, 0.15, 0.09], art = (...a) => R.sol.push(['art', ...a]);
    ['deer', 'bison', 'deer', 'boar', 'elephant', 'deer', 'bison', 'horse', 'deer', 'boar', 'deer', 'elephant', 'horse', 'deer'].forEach((a, i) => art(a, -1, 5.9 + (i % 5) * 1.2 + (i % 2) * 0.2, 1.1 + Math.floor(i / 5) * 1.05 + (i % 3) * 0.14, 0.75 + (i % 4) * 0.12, i % 4 === 3 ? red : white, W - 0.6));
    art('boar', 0, 2.0, 1.5, 2.5, red, Z1 - 1.02); art('man', 0, -1.2, 1.7, 0.8, red, Z1 - 1.02); art('man', 0, 4.4, 1.3, 0.6, red, Z1 - 1.02);
    for (let i = 0; i < 7; i++) art(i % 3 === 2 ? 'rider' : 'man', 1, 3.2 + i * 0.6, 1.7 + (i % 2) * 0.7, 0.7, i % 3 === 2 ? white : red, W - 0.6);
    for (const [x, z, s] of [[-5.4, 2.0, 1.0], [5.2, 11.6, 1.3], [5.8, 1.2, 0.8]]) { R.sol.push(['boulder', x, z, s]); blk(x - s * 0.8, z - s * 0.8, x + s * 0.8, z + s * 0.8); }
    S.door = [0, -2.0]; S.guide = [2.6, 1.4, -0.8];
    S.zoo = [-5.0, 8.2]; V.zoo = [-2.2, 1.9, 7.4, -W, 2.2, 8.6]; S.boar = [1.6, 14.6]; V.boar = [1.3, 2.0, 10.2, 1.6, 2.6, Z1]; S.train = [4.9, 5.4]; V.train = [3.0, 1.9, 4.6, W, 2.1, 5.0];
    S.find = [-4.6, 0.05, 15.0]; R.people.push([-2.6, 0, 11.8, -1.2, 9], [3.2, 0, 8.6, 0.5, 11]);
  },
  // ---- the post office of Hikkim: one small warm room, the counter, the postmaster, the letter box
  post(D, K) {
    const { R, C, box, blk } = K, S = R.spot, V = R.view, W = 3.8, Z1 = 5.4, H = 2.9; adShell(K, W, Z1, H); const pan = adPanel(K, W, Z1), wood = C.pil;
    box(-0.2, 0, 3.3, 3.4, 0.95, 0.55, wood); box(-0.2, 0.95, 3.3, 3.6, 0.06, 0.7, [0.66, 0.48, 0.3]); blk(-2.0, 2.95, 1.6, 3.65); blk(-W, 3.6, 1.6, Z1);
    for (let x = -2.4; x < 1.4; x += 0.62) for (let y = 0; y < 4; y++) { pan(0, x, 1.1 + y * 0.4, 0.56, 0.34, C.dark); if ((x * 10 + y) % 3 < 2) pan(0, x - 0.1, 1.12 + y * 0.4, 0.3, 0.2, [[0.95, 0.93, 0.86], [0.85, 0.75, 0.55], [0.7, 0.8, 0.9]][y % 3], 0.08); }   // pigeonholes with letters
    R.sol.push(['postman', -0.5, 0, 4.1], ['stampset', 0.3, 1.01, 3.25], ['postbox', 3.2, 0, 1.0], ['stove', -3.2, 0, 0.9]); blk(2.85, 0.65, 3.6, 1.35); blk(-3.6, 0.45, -2.75, 1.35);
    R.sol.push(['peaks', -W + 0.08, 1.6, 2.9]); R.sol.push(['postmap', W - 0.06, 1.0, 3.4]); pan(1, -1.0, 1.4, 1.2, 0.9, [0.8, 0.14, 0.1]); pan(1, -1.0, 1.75, 0.9, 0.12, [0.98, 0.85, 0.3], 0.08); pan(1, -1.0, 1.55, 0.7, 0.08, [0.98, 0.95, 0.9], 0.08);
    for (let i = 0; i < 7; i++) R.sol.push(['flag', -2.9 + i * 0.95, H - 0.3, 0.4, i]); K.lamp(-1.6, 1.12, 3.3, 0.8);
    S.door = [0, -2.2]; S.guide = [3.1, -0.4, -1.2]; S.stamp = [0.2, 2.2]; V.stamp = [0.35, 1.8, 2.1, -0.08, 1.12, 3.3]; S.route = [3.0, 3.4]; V.route = [1.0, 1.6, 2.2, W, 1.6, 3.4]; S.snow = [-2.9, 2.7]; V.snow = [-1.2, 1.5, 1.6, -W, 1.6, 3.0];
    S.find = [2.2, 0.05, 5.0]; R.people.push([-1.5, 0, -0.8, 2.0, 11]);
  },
  // ---- Thiksey: the upper floor round an open well, and the great Maitreya rising through it
  gompa(D, K) {
    const { R, C, box, blk, mul } = K, S = R.spot, V = R.view, W = 7, Z1 = 15, H = 6.4, dn = 8, hx = 4.0, z0 = 5.6, Zb = Z1 - 0.2; adShell(K, W, Z1, H); const pan = adPanel(K, W, Z1);
    R.box.shift();   // not one flat floor: a gallery round an opening, and the floor far below
    box(0, -0.4, (z0 - 3.6) / 2, 2 * W + 1.2, 0.4, z0 + 3.6, C.floor); for (const s of [-1, 1]) box(s * (hx + W + 0.6) / 2, -0.4, (z0 + Z1) / 2, W + 0.6 - hx, 0.4, Z1 - z0 + 0.6, C.floor);
    box(0, -dn - 0.4, (z0 + Z1) / 2, 2 * hx + 6, 0.4, Z1 - z0 + 8, mul(C.floor, 0.9)); for (const s of [-1, 1]) box(s * (hx + 2.4), -dn, 9, 0.4, dn - 0.4, 18, C.wall); box(0, -dn, Z1 + 0.3, 2 * hx + 6, dn, 0.6, C.wall); box(0, -dn, 0.5, 2 * hx + 6, dn - 0.4, 0.4, C.wall);
    R.ceil.push([0, -0.45, 0, z0, hx + 2, 0.01, 0.6, 0.3, 0.18, 0.2]);
    for (const [x0, za, x1, zb] of [[-hx, z0, hx, z0], [-hx, z0, -hx, Z1], [hx, z0, hx, Z1]]) { const al = x0 !== x1, L = al ? x1 - x0 : zb - za; box((x0 + x1) / 2, 0.85, (za + zb) / 2, al ? L : 0.14, 0.12, al ? 0.14 : L, C.pil); for (let i = 0; i <= L; i += 0.8) box(al ? x0 + i : x0, 0, al ? z0 : za + i, 0.09, 0.85, 0.09, i % 1.6 < 0.1 ? C.trim : C.pil); }
    blk(-hx - 0.1, z0 - 0.1, hx + 0.1, Z1);
    R.sol.push(['maitreya', 0, -dn, Zb - 2.6]);
    for (const s of [-1, 1]) for (const z of [0.6, 4.6, 9, 13]) { box(s * 5.0, 0, z, 0.42, H, 0.42, C.pil); box(s * 5.0, H - 0.75, z, 1.4, 0.4, 0.5, C.trim); box(s * 5.0, H - 0.35, z, 2.0, 0.35, 0.5, [0.85, 0.62, 0.2]); blk(s * 5 - 0.25, z - 0.25, s * 5 + 0.25, z + 0.25); }
    let i = 0; for (const s of [-1, 1]) for (let z = 1.4; z < 14; z += 3.1) if (!(s < 0 && z > 3 && z < 10)) R.sol.push(['thangka', s, W, 1.3, z, i++]);
    for (let j = 0; j < 7; j++) R.sol.push(['pwheel', -W + 0.5, 0.75, 4.4 + j * 0.75, j]); box(-W + 0.5, 0.55, 6.65, 0.5, 0.08, 5.6, [0.55, 0.12, 0.1]); box(-W + 0.5, 1.75, 6.65, 0.5, 0.08, 5.6, [0.55, 0.12, 0.1]); blk(-W, 3.9, -W + 0.8, 9.4);
    box(0, 0, 4.9, 3.0, 0.42, 0.6, C.pil); blk(-1.6, 4.5, 1.6, 5.3); for (let j = 0; j < 9; j++) K.lamp(-1.2 + j * 0.3, 0.54, 4.9, 0.7); R.sol.push(['gompaview', W - 0.07, 1.5, 12.6]);
    S.face = [0, 3.7]; V.face = [0.5, 2.1, 4.4, 0, 1.75, Zb - 2.4]; S.down = [-3.2, 4.7]; V.down = [2.6, 4.2, 3.2, 0, -3.4, Zb - 2.6]; S.wheel = [-5.6, 6.6]; V.wheel = [-4.35, 1.65, 5.5, -W + 0.4, 1.15, 7.3]; S.potala = [5.9, 11.4]; V.potala = [5.2, 1.7, 10.4, W, 1.8, 12.6];
    S.find = [5.8, 0.05, 14.3]; S.guide = [3.2, 0.8, -0.9]; R.people.push([2.4, 0, 3.6, 0, 7], [-2.6, 0, 1.6, 0.3, 9], [5.9, 0, 7.6, -1.4, 11]);
  },
};

// ---- drawing the parts that are not boxes. x, y, z in the room's frame; P a smooth solid; pl a thin plate; every one returns k ----
// animals and people of the rock paintings, as strokes [x, y, wide, tall] for a body 1 long
const AD_ART = {
  deer: [[0, 0.5, 0.8, 0.26], [-0.32, 0.2, 0.06, 0.4], [-0.2, 0.2, 0.06, 0.4], [0.24, 0.2, 0.06, 0.4], [0.35, 0.2, 0.06, 0.4], [0.44, 0.72, 0.1, 0.3], [0.54, 0.88, 0.2, 0.11], [0.46, 1.06, 0.04, 0.3], [0.56, 1.08, 0.04, 0.34], [0.64, 1.16, 0.14, 0.04], [0.38, 1.14, 0.14, 0.04]],
  bison: [[0, 0.54, 0.9, 0.4], [0.22, 0.72, 0.4, 0.2], [-0.36, 0.17, 0.08, 0.34], [-0.2, 0.17, 0.08, 0.34], [0.24, 0.17, 0.08, 0.34], [0.38, 0.17, 0.08, 0.34], [0.55, 0.56, 0.22, 0.24], [0.62, 0.76, 0.05, 0.2], [-0.5, 0.5, 0.04, 0.34]],
  boar: [[0, 0.5, 0.95, 0.42], [0.1, 0.74, 0.6, 0.12], [-0.36, 0.15, 0.08, 0.32], [-0.2, 0.15, 0.08, 0.32], [0.22, 0.15, 0.08, 0.32], [0.38, 0.15, 0.08, 0.32], [0.56, 0.46, 0.3, 0.26], [0.74, 0.4, 0.14, 0.14], [0.6, 0.72, 0.05, 0.28], [0.7, 0.66, 0.05, 0.22], [-0.52, 0.58, 0.14, 0.04]],
  elephant: [[0, 0.62, 0.95, 0.5], [-0.34, 0.2, 0.15, 0.42], [-0.1, 0.2, 0.15, 0.42], [0.16, 0.2, 0.15, 0.42], [0.36, 0.2, 0.15, 0.42], [0.56, 0.74, 0.3, 0.36], [0.74, 0.42, 0.09, 0.5], [0.72, 0.6, 0.22, 0.04], [-0.5, 0.55, 0.04, 0.34]],
  horse: [[0, 0.52, 0.8, 0.24], [-0.32, 0.2, 0.06, 0.42], [-0.22, 0.2, 0.06, 0.42], [0.24, 0.2, 0.06, 0.42], [0.34, 0.2, 0.06, 0.42], [0.42, 0.74, 0.13, 0.36], [0.54, 0.88, 0.24, 0.12], [-0.46, 0.46, 0.05, 0.32]],
  man: [[0, 0.62, 0.11, 0.4], [0, 0.92, 0.15, 0.16], [-0.09, 0.24, 0.06, 0.42], [0.11, 0.24, 0.06, 0.42], [0.2, 0.72, 0.32, 0.05], [-0.16, 0.64, 0.22, 0.05], [0.4, 0.66, 0.03, 0.7]],
};
AD_ART.rider = AD_ART.horse.concat([[-0.02, 0.84, 0.1, 0.36], [-0.02, 1.1, 0.14, 0.14], [0.2, 0.92, 0.36, 0.04], [0.1, 1.0, 0.8, 0.03]]);
const AD_GLASS = [[0.15, 0.3, 0.85], [0.85, 0.15, 0.15], [0.95, 0.75, 0.2], [0.15, 0.6, 0.3], [0.55, 0.2, 0.65], [0.2, 0.65, 0.8]];
function andarSol2(p, ox, oy, oz, time, k) {
  const t = p[0], C = AD_STYLE[MD.D.s], gold = [0.95, 0.75, 0.32], white = [0.95, 0.94, 0.91], x = p[1], PI = Math.PI;
  const P = (ax, ay, az, bx, by, bz, r0, r1, pe, fl, roll, c, gl, em) => putSolid(ox + ax, oy + ay, oz + az, ox + bx, oy + by, oz + bz, r0, r1, pe, fl, roll, c[0], c[1], c[2], gl || 0.3, em || 0);
  const pl = (X, Y, Z, w, h, d, c, turn) => mdlDyn('plate', ox + X, oy + Y + h, oz + Z, turn || 0, 0, 0, c, [w, h / 0.6, d]);   // a plate with its foot at Y
  const ball = (X, Y, Z, a, b, c2, c, gl, em) => solidBall(ox + X, oy + Y, oz + Z, a, b, c2, c[0], c[1], c[2], gl || 0.3, em || 0);
  const line = (ax, ay, az, bx, by, bz, w, c) => beam(k++, ox + ax, oy + ay, oz + az, ox + bx, oy + by, oz + bz, w, w, c[0], c[1], c[2]);
  const dot = (X, Y, Z, r, c, em) => sprite(k++, ox + X, oy + Y, oz + Z, r, c[0], c[1], c[2], em);
  const lit = (X, Y, Z, a, w, h, c, em) => { const u = Math.cos(a) * w, v = Math.sin(a) * w; P(X - u, Y, Z - v, X + u, Y, Z + v, h, h, 8, Math.min(0.05, 0.05 / h), PI / 2, c, 0.1, em); };   // a lit pane, turned a about the upright
  if (t === 'pane') lit(x, p[2], p[3], p[6] ? 0 : PI / 2, p[4], p[5], p[7], p[8]);
  else if (t === 'pane2') lit(x, p[2], p[3], p[4], p[5], p[6], p[7], p[8]);
  else if (t === 'stain') {   // coloured glass in a pointed window: a lit ground, squares of colour, a round of light at the top, stone bars
    const [, , y, z, side, w, h, i] = p, at = (u, d) => side ? [x - side * d, z + u] : [x + u, z - d];
    lit(x, y + h * 0.42, z, side ? PI / 2 : 0, w / 2, h * 0.42, AD_GLASS[(i + 1) % 6].map(v => v * 0.5 + 0.1), 0.6);
    const nu = 3, nv = 5; for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) { const [X, Z] = at((a - 1) * w * 0.3, 0.07); pl(X, y + 0.12 + b * h * 0.155, Z, side ? 0.02 : w * 0.24, h * 0.13, side ? w * 0.24 : 0.02, AD_GLASS[(a * 2 + b + i) % 6].map(v => v * (side > 0 ? 2.2 : 1.35))); }
    { const [X, Z] = at(0, 0.02); const u = side ? [0, w * 0.36] : [w * 0.36, 0]; P(X - u[0], y + h * 0.84, Z - u[1], X + u[0], y + h * 0.84, Z + u[1], w * 0.5, w * 0.5, 2, 0.06, PI / 2, AD_GLASS[(i + 2) % 6], 0.2, 0.7); for (let q = 0; q < 7; q++) { const a = q / 7 * 6.283, [X2, Z2] = at(Math.cos(a) * w * 0.22, 0.1); dot(X2, y + h * 0.84 + Math.sin(a) * w * 0.22, Z2, w * 0.06, AD_GLASS[(q + i) % 6], 1.6); } }
    for (const e of [-1, 1]) { const [X, Z] = at(e * w * 0.54, 0.1); P(X, y, Z, X, y + h * 0.82, Z, 0.09, 0.09, 8, 1, 0, C.trim, 0.2); const [X1, Z1] = at(0, 0.1); P(X, y + h * 0.82, Z, X1, y + h * 1.1, Z1, 0.09, 0.07, 8, 1, 0, C.trim, 0.2); }
  } else if (t === 'pier') {   // a clustered Gothic pillar
    const [, , z, h] = p; P(x, 0, z, x, h, z, 0.3, 0.3, 12, 1, 0, C.pil, 0.2); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; P(x + Math.cos(a) * 0.28, 0, z + Math.sin(a) * 0.28, x + Math.cos(a) * 0.28, h, z + Math.sin(a) * 0.28, 0.11, 0.11, 12, 1, 0, C.pil.map(v => v * 1.04), 0.2); }
    P(x, 0, z, x, 0.45, z, 0.5, 0.42, 8, 1, 0, C.trim, 0.2); P(x, h - 0.5, z, x, h, z, 0.34, 0.56, 8, 1, 0, C.trim, 0.2);
  } else if (t === 'gothic') {   // a pointed arch right across the nave: two arcs meeting at the top
    const [, z, w, y0, y1] = p, n = 5, q = i => { const u = i / n; return [w * (1 - u ** 1.7), y0 + (y1 - y0) * Math.sin(u * PI / 2)]; }; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = q(i), b = q(i + 1); P(s * a[0], a[1], z, s * b[0], b[1], z, 0.17, 0.17, 10, 1, 0, C.pil, 0.2); }
  } else if (t === 'side') { const [, , y, z, w, h] = p; for (const s of [-1, 1]) { P(x + s * w, y, z, x + s * w * 0.6, y + h * 0.65, z, 0.14, 0.14, 10, 1, 0, C.pil, 0.2); P(x + s * w * 0.6, y + h * 0.65, z, x, y + h, z, 0.14, 0.14, 10, 1, 0, C.pil, 0.2); } }
  else if (t === 'reredos') {   // the gilded screen: twisted columns, niches with figures, a sun of rays at the top
    const [, , y, z, h] = p, g2 = [0.9, 0.6, 0.16]; for (const u of [-4.1, -2.9, -1.55, 1.55, 2.9, 4.1]) { P(u, y + 0.5, z, u, y + 5.1, z, 0.15, 0.13, 14, 1, 0, g2, 0.5); for (let j = 0; j < 9; j++) { const a = j * 1.05; ball(u + Math.cos(a) * 0.07, y + 0.8 + j * 0.5, z - 0.05 + Math.sin(a) * 0.05, 0.17, 0.12, 0.17, j % 2 ? g2 : [0.78, 0.48, 0.12], 0.5); } pl(u, y, z, 0.6, 0.6, 0.5, gold); pl(u, y + 5.0, z, 0.62, 0.35, 0.5, gold); }
    pl(0, y + 5.35, z, 9.2, 0.3, 0.55, g2); pl(0, y + 0.0, z + 0.1, 9.2, 0.35, 0.4, g2);
    for (const [u, v, w, hh] of [[0, 1.0, 2.4, 3.9], [-2.2, 1.6, 0.9, 2.6], [2.2, 1.6, 0.9, 2.6], [-3.5, 1.6, 0.8, 2.6], [3.5, 1.6, 0.8, 2.6]]) { pl(u, y + v, z + 0.16, w, hh, 0.06, [0.35, 0.08, 0.07]); pl(u, y + v - 0.02, z - 0.02, w * 0.9, 0.18, 0.4, g2); person({ head: 'headcap', top: gold, low: gold, cap: g2, skirt: 'robe', shawl: u ? [0.75, 0.2, 0.15] : g2 }, ox + u, oy + y + v + 0.15, oz + z - 0.05, PI, 0, 0, u ? 1.1 : 1.75, 0, time, [0.3, u ? 0.3 : 0.9]); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r = i % 2 ? 1.35 : 1.05; P(Math.cos(a) * 0.45, y + 7.1 + Math.sin(a) * 0.45, z, Math.cos(a) * r, y + 7.1 + Math.sin(a) * r, z, 0.1, 0.02, 4, 1, 0, g2, 0.9, 0.2); } ball(0, y + 7.1, z - 0.05, 0.5, 0.5, 0.12, g2, 0.9, 0.5);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = i * 1.3; ball(s * (2 + i * 0.5), y + 6.3 + Math.sin(a) * 0.3 - i * 0.12, z, 0.22, 0.22, 0.12, g2, 0.85, 0.05); }
  } else if (t === 'casket') {   // the silver casket with its panels, a glass front, a little cross
    const [, , y, z] = p, sv = [0.66, 0.69, 0.75], dk = [0.4, 0.43, 0.5]; pl(x, y, z, 1.1, 0.14, 2.3, sv); pl(x, y + 0.14, z, 0.94, 0.62, 2.1, dk); pl(x, y + 0.76, z, 1.08, 0.09, 2.26, sv);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const Z = z - 0.82 + i * 0.41; P(x + s * 0.46, y + 0.36, Z, x + s * 0.5, y + 0.36, Z, 0.15, 0.13, 8, 1, 0, [0.78, 0.8, 0.86], 0.95); ball(x + s * 0.52, y + 0.42, Z, 0.03, 0.05, 0.05, sv, 0.9); ball(x + s * 0.52, y + 0.3, Z, 0.03, 0.07, 0.07, sv, 0.9); P(x + s * 0.5, y + 0.14, Z - 0.2, x + s * 0.5, y + 0.76, Z - 0.2, 0.035, 0.035, 12, 1, 0, sv, 0.95); P(x + s * 0.5, y + 0.6, Z - 0.16, x + s * 0.5, y + 0.6, Z + 0.16, 0.05, 0.05, 3, 1, 0, sv, 0.9); }
    P(x, y + 0.84, z - 1.06, x, y + 0.84, z + 1.06, 0.5, 0.5, 18, 0.72, 0, sv, 0.95); for (let i = 0; i < 6; i++) { const Z = z - 1.0 + i * 0.4; P(x, y + 0.84, Z - 0.03, x, y + 0.84, Z + 0.03, 0.525, 0.525, 18, 0.72, 0, [0.85, 0.87, 0.92], 0.95); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { ball(x + a * 0.5, y + 0.95, z + b * 1.08, 0.07, 0.13, 0.07, sv, 0.95); ball(x + a * 0.48, y - 0.02, z + b * 1.04, 0.1, 0.07, 0.1, sv, 0.9); } pl(x, y + 1.19, z, 0.05, 0.42, 0.05, gold); pl(x, y + 1.42, z, 0.05, 0.05, 0.26, gold);
  } else if (t === 'rafter') { const [, , y, z0, x1, z1] = p; P(x, y, z0, x1, y, z1, 0.16, 0.16, 14, 1, 0, C.ceil.map(v => v * 0.8), 0.2, 0.12); }
  else if (t === 'cross') { const [, , y, z, h] = p; pl(x, y, z, 0.14, h, 0.1, gold); pl(x, y + h * 0.62, z, h * 0.6, 0.14, 0.1, gold); }
  else if (t === 'lying') {   // the saint's statue, lying as if asleep, in white and rose
    const [, , y, z] = p, sk = [0.93, 0.78, 0.68], robe = [0.93, 0.9, 0.84], red = [0.66, 0.14, 0.2]; pl(x, y, z, 2.3, 0.08, 1.0, red); pl(x, y + 0.08, z, 2.1, 0.05, 0.85, gold); P(x + 0.5, y + 0.22, z - 0.3, x + 0.5, y + 0.22, z + 0.3, 0.16, 0.16, 4, 0.6, 0, white, 0.4);
    P(x - 0.95, y + 0.22, z, x - 0.1, y + 0.28, z, 0.13, 0.22, 5, 0.75, 0, robe, 0.35); P(x - 0.2, y + 0.28, z, x + 0.28, y + 0.3, z, 0.22, 0.19, 5, 0.8, 0, robe, 0.35); P(x - 0.75, y + 0.2, z, x - 0.12, y + 0.26, z, 0.2, 0.27, 5, 0.7, 0, red, 0.35); P(x + 0.22, y + 0.33, z, x + 0.42, y + 0.36, z, 0.06, 0.06, 8, 1, 0, sk, 0.3);
    ball(x + 0.52, y + 0.4, z, 0.13, 0.12, 0.1, sk, 0.4); P(x + 0.5, y + 0.36, z - 0.06, x + 0.68, y + 0.34, z, 0.14, 0.13, 3, 0.8, 0, [0.35, 0.2, 0.12], 0.4); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.6; ball(x + 0.56 + Math.cos(a) * 0.1, y + 0.42 + Math.cos(a) * 0.04, z + Math.sin(a) * 0.13, 0.035, 0.035, 0.035, i % 2 ? [0.95, 0.85, 0.9] : [0.85, 0.25, 0.35], 0.4); }
    P(x - 0.02, y + 0.46, z - 0.2, x + 0.02, y + 0.5, z - 0.02, 0.045, 0.035, 5, 1, 0, sk, 0.3); P(x + 0.18, y + 0.36, z - 0.22, x - 0.02, y + 0.46, z - 0.2, 0.06, 0.05, 5, 1, 0, robe, 0.3); for (let i = 0; i < 12; i++) orbAt(k++, ox + x - 1.1 + i * 0.2, oy + y + 0.07, oz + z - 0.56, 0.055, 4, i % 2 ? [0.95, 0.9, 0.85] : [0.9, 0.3, 0.4], 0.3);
  } else if (t === 'rocket') {   // a sounding rocket (0), the model that flies (1), the SLV-3 (2)
    const [, , y0, z, h, r, kind] = p, T = kind === 1 ? adOn('rocket') : -1, up = T > 4 ? Math.min(3.4, (T - 4) ** 2 * 1.1) : 0, y = y0 + up, w = [0.94, 0.94, 0.92], rd = [0.82, 0.2, 0.12], stages = kind === 2 ? [[0, 0.42, 1], [0.42, 0.68, 0.8], [0.68, 0.82, 0.65]] : [[0, 0.4, 1.15], [0.4, 0.8, 0.8]];
    stages.forEach(([a, b, q], i) => { P(x, y + h * a, z, x, y + h * b, z, r * q, r * q, 14, 1, 0, i % 2 ? w.map(v => v * 0.94) : w, 0.6); P(x, y + h * b - 0.1, z, x, y + h * b + 0.02, z, r * q * 1.03, r * q * 1.0, 14, 1, 0, rd, 0.5); });
    const l = stages[stages.length - 1]; P(x, y + h * l[1], z, x, y + h, z, r * l[2], 0.015, 5, 1, 0, kind === 1 ? rd : [0.25, 0.28, 0.34], 0.6);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; mdlDyn('plate', ox + x + Math.cos(a) * r * 1.9, oy + y + h * 0.14, oz + z + Math.sin(a) * r * 1.9, -a, 0, 0, rd, [r * 2, h * 0.12 / 0.6, 0.03]); }
    if (T > 3) for (let i = 0; i < 12; i++) { const u = (time * 2.4 + i / 12) % 1; dot(x + Math.sin(i * 2.4) * u * 0.25, y - u * (0.5 + up * 0.4), z + Math.cos(i * 2.4) * u * 0.25, 0.1 + u * 0.12, [1, 0.75 - u * 0.4, 0.3 - u * 0.2], 3.5 * (1 - u)); }
  } else if (t === 'wire') { const [, , y, z, h] = p; line(x + 0.26, y, z, x + 0.26, h, z, 0.012, [0.5, 0.5, 0.5]); }
  else if (t === 'cycle') {   // a bicycle with a nose cone tied on behind, and the man who pushes it
    const [, , y, z] = p, dk = [0.12, 0.12, 0.14]; for (const d of [-0.55, 0.55]) { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 1) / 12 * 6.283; line(x, y + 0.36 + Math.sin(a) * 0.34, z + d + Math.cos(a) * 0.34, x, y + 0.36 + Math.sin(b) * 0.34, z + d + Math.cos(b) * 0.34, 0.03, dk); } for (let i = 0; i < 4; i++) { const a = i * PI / 4; line(x, y + 0.36 - Math.sin(a) * 0.33, z + d - Math.cos(a) * 0.33, x, y + 0.36 + Math.sin(a) * 0.33, z + d + Math.cos(a) * 0.33, 0.008, [0.6, 0.6, 0.62]); } }
    const gr = [0.12, 0.35, 0.22]; for (const [a, b, c, d] of [[0.36, 0.55, 0.95, 0.42], [0.36, -0.55, 0.85, -0.2], [0.36, -0.55, 0.36, 0], [0.36, 0, 0.85, -0.2], [0.36, 0, 0.88, 0.42], [0.85, -0.2, 0.88, 0.42], [0.95, 0.42, 1.08, 0.4]]) line(x, y + a, z + b, x, y + c, z + d, 0.035, gr); line(x - 0.25, y + 1.08, z + 0.38, x + 0.25, y + 1.08, z + 0.38, 0.03, dk); ball(x, y + 0.92, z - 0.22, 0.09, 0.05, 0.14, dk);
    P(x, y + 0.9, z - 0.35, x, y + 0.98, z - 1.25, 0.2, 0.02, 5, 1, 0, [0.86, 0.87, 0.88], 0.8); P(x, y + 0.9, z - 0.22, x, y + 0.9, z - 0.38, 0.2, 0.2, 14, 1, 0, [0.82, 0.2, 0.12], 0.5);
    person({ head: 'head', top: [0.92, 0.92, 0.88], low: [0.3, 0.3, 0.34] }, ox + x - 0.55, oy + y, oz + z + 0.25, 0, 0, 0, 1, 0, time, [0.2, 0.7]);
  } else if (t === 'sat') { const [, , y, z] = p, r = 0.42; line(x, y + r, z, x, MD.R.H, z, 0.012, [0.5, 0.5, 0.5]); ball(x, y, z, r, r, r, [0.16, 0.26, 0.55], 0.8); for (let i = 0; i < 14; i++) { const a = i * 2.4, v = 1 - (i + 0.5) / 7, q = Math.sqrt(1 - v * v); dot(x + Math.cos(a + time * 0.2) * q * r * 1.02, y + v * r * 1.02, z + Math.sin(a + time * 0.2) * q * r * 1.02, 0.045, gold, 0.9); } for (const s of [-1, 1]) line(x, y, z, x + s * 0.9, y - 0.35, z + 0.2, 0.015, [0.8, 0.8, 0.8]); }
  else if (t === 'mclock') {   // the musical clock: the dial tells the game's own time; when the hour strikes, a figure comes out and beats the bell
    const [, , y, z] = p, T = adOn('chime'), hr = typeof mdHour === 'function' ? mdHour() : 10.1, H2 = T >= 0 ? Math.round(hr) : hr, dark = [0.1, 0.08, 0.07];
    P(x, y + 1.0, z + 0.08, x, y + 1.0, z + 0.2, 0.62, 0.62, 14, 1, 0, [0.98, 0.96, 0.88], 0.1, 0.4); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; orbAt(k++, ox + x + Math.sin(a) * 0.48, oy + y + 1.0 + Math.cos(a) * 0.48, oz + z + 0.06, i % 3 ? 0.025 : 0.045, 4, dark, 0); }
    const hand = (a, L, w) => line(x, y + 1.0, z + 0.05, x + Math.sin(a) * L, y + 1.0 + Math.cos(a) * L, z + 0.05, w, dark); hand(H2 / 12 * 6.283, 0.26, 0.05); hand(H2 % 1 * 6.283, 0.42, 0.03);
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; ball(x + Math.sin(a) * 0.66, y + 1.0 + Math.cos(a) * 0.66, z + 0.12, 0.06, 0.06, 0.04, gold, 0.85); }
    // the little stage above the dial: a workshop, a door, the bell, the smith at his anvil and the one who beats the hour
    pl(x, y + 1.8, z + 0.12, 1.9, 0.78, 0.1, [0.2, 0.12, 0.08]); pl(x, y + 1.76, z - 0.02, 2.0, 0.05, 0.3, gold); pl(x, y + 2.56, z - 0.02, 2.0, 0.07, 0.3, gold); for (const s of [-1, 1]) pl(x + s * 0.97, y + 1.8, z - 0.02, 0.06, 0.8, 0.3, gold);
    P(x + 0.3, y + 2.2, z - 0.05, x + 0.3, y + 2.45, z - 0.05, 0.15, 0.04, 4, 1, 0, gold, 0.9, T >= 0 ? 0.3 : 0); const beat = T >= 0 ? Math.max(0, Math.sin(T / 0.8 * 6.283)) : 0, out = T < 0 ? 0 : Math.min(1, T / 0.7) * (T > 6.2 ? Math.max(0, 1 - (T - 6.2)) : 1);
    const man = (X, c, arm) => { pl(X, y + 1.8, z - 0.02, 0.11, 0.24, 0.08, c); ball(X, y + 2.1, z - 0.02, 0.055, 0.065, 0.055, [0.85, 0.65, 0.5]); line(X, y + 2.0, z - 0.08, X + 0.14, y + 2.02 + arm * 0.14, z - 0.08, 0.03, c); };
    pl(x - 0.15, y + 1.8, z + 0.06, 0.22, 0.45, 0.02, dark); man(x - 0.15 + out * 0.26, [0.15, 0.3, 0.6], beat); man(x - 0.75, [0.5, 0.2, 0.1], Math.sin(time * 4) * 0.8); pl(x - 0.55, y + 1.8, z - 0.05, 0.16, 0.12, 0.1, [0.25, 0.25, 0.28]); if (Math.sin(time * 4) < -0.6) dot(x - 0.55, y + 1.95, z - 0.12, 0.05, [1, 0.7, 0.3], 3); pl(x + 0.72, y + 1.82, z + 0.04, 0.35, 0.4, 0.03, [0.6, 0.25, 0.12]); dot(x + 0.72, y + 1.95, z - 0.03, 0.1 + Math.sin(time * 9) * 0.015, [1, 0.45, 0.1], 2.2);
    pl(x, y - 1.05, z - 0.07, 0.95, 0.9, 0.03, [0.16, 0.09, 0.06]); const sw = Math.sin(time * 3) * 0.2; line(x, y - 0.18, z - 0.11, x + sw, y - 0.72, z - 0.11, 0.025, gold); ball(x + sw, y - 0.76, z - 0.12, 0.12, 0.12, 0.04, gold, 0.9);
  } else if (t === 'veil') {   // the bride under her veil, all marble, turning very slowly as if on a museum stand
    const [, , y, z] = p, a = 0.75 + Math.sin(time * 0.15) * 0.25, m = [0.93, 0.92, 0.89], fold = [0.8, 0.79, 0.76], f = (u, v, d) => [x + Math.cos(a) * u - Math.sin(a) * d, y + v, z + Math.sin(a) * u + Math.cos(a) * d];   // u to the side, v up, d < 0 towards whoever looks
    const C2 = (u0, v0, d0, u1, v1, d1, r0, r1, pe, fl, c) => P(...f(u0, v0, d0), ...f(u1, v1, d1), r0, r1, pe, fl, a, c, 0.55, 0.03), B = (u, v, d, r, h, c) => ball(...f(u, v, d), r, h, r, c, 0.5, 0.03);
    C2(0, 0, 0, 0, 0.95, 0, 0.36, 0.2, 14, 0.85, m); C2(0, 0.9, 0, 0, 1.36, 0, 0.19, 0.22, 6, 0.75, m); C2(0, 1.3, 0, 0, 1.5, 0, 0.07, 0.06, 8, 1, m); B(0, 1.6, 0, 0.115, 0.15, m);
    for (let i = 0; i < 9; i++) { const q = (i - 4) / 4 * 1.5; C2(Math.sin(q) * 0.19, 0.95, -Math.cos(q) * 0.17, Math.sin(q) * 0.36, 0.02, -Math.cos(q) * 0.31, 0.02, 0.035, 8, 1, i % 2 ? m : fold); }
    C2(0, 0.82, 0.05, 0, 1.72, 0.02, 0.33, 0.13, 3, 0.8, m); B(0, 1.63, -0.03, 0.135, 0.17, m);   // the veil: over the head, down past the shoulders
    for (let i = 0; i < 7; i++) { const q = (i - 3) / 3 * 1.35; C2(Math.sin(q) * 0.13, 1.6, -Math.cos(q) * 0.13, Math.sin(q) * 0.33, 0.86 + Math.abs(i - 3) * 0.02, -Math.cos(q) * 0.26, 0.012, 0.022, 8, 1, fold); }
    B(0, 1.6, -0.165, 0.016, 0.035, m); for (const s of [-1, 1]) { B(s * 0.045, 1.635, -0.152, 0.02, 0.008, fold); C2(s * 0.24, 1.22, -0.06, s * 0.05, 1.0, -0.3, 0.06, 0.04, 5, 1, m); } B(0, 1.555, -0.158, 0.024, 0.008, fold); B(0, 0.99, -0.31, 0.06, 0.045, m);   // the face showing through, the hands together
    for (let i = 0; i < 11; i++) { const q = (i - 5) / 5 * 1.7; B(Math.sin(q) * 0.135, 1.735 + (i % 2) * 0.015, -Math.cos(q) * 0.135, 0.032, 0.032, i % 2 ? m : fold); }
  } else if (t === 'case') {   // a glass case: jade cups, swords, watches, or little ivory-white figures
    const [, , y, z, i] = p; for (const a of [-1, 1]) for (const b of [-1, 1]) P(x + a * 0.56, y, z + b * 1.14, x + a * 0.56, y + 0.75, z + b * 1.14, 0.02, 0.02, 6, 1, 0, gold, 0.8); pl(x, y + 0.75, z, 1.2, 0.04, 2.4, [0.75, 0.82, 0.86]); pl(x, y, z, 1.1, 0.03, 2.3, [0.45, 0.1, 0.14]);
    for (let j = 0; j < 5; j++) { const Z = z - 0.9 + j * 0.45; if (i % 4 === 0) { P(x, y + 0.03, Z, x, y + 0.28, Z, 0.05, 0.13, 4, 1, 0, j % 2 ? [0.5, 0.75, 0.55] : [0.85, 0.9, 0.82], 0.9); } else if (i % 4 === 1) { line(x - 0.35, y + 0.1 + j * 0.02, Z, x + 0.3, y + 0.16, Z + 0.1, 0.03, [0.8, 0.82, 0.86]); ball(x - 0.4, y + 0.1, Z, 0.07, 0.05, 0.05, gold, 0.9); } else if (i % 4 === 2) { P(x - 0.02, y + 0.2, Z, x + 0.03, y + 0.2, Z, 0.14, 0.14, 10, 1, 0, gold, 0.9); ball(x - 0.04, y + 0.2, Z, 0.02, 0.1, 0.1, white, 0.4); } else person({ head: 'headcap', top: white, low: white, skirt: 'robe', cap: white }, ox + x, oy + y + 0.03, oz + Z, -PI / 2, 0, 0, 0.26, 0, time, [0.2, 0.4]); }
  } else if (t === 'pic') { const [, s, W, y, z, w, h, i] = p; pl(s * (W - 0.05), y - 0.08, z, 0.05, h + 0.16, w + 0.16, gold); pl(s * (W - 0.08), y, z, 0.05, h, w, [[0.35, 0.45, 0.55], [0.45, 0.35, 0.28], [0.28, 0.4, 0.3], [0.5, 0.32, 0.3]][i % 4]); pl(s * (W - 0.1), y + h * 0.1, z - w * 0.15, 0.05, h * 0.3, w * 0.5, [0.3, 0.3, 0.2]); ball(s * (W - 0.12), y + h * 0.65, z + w * 0.2, 0.02, 0.14, 0.14, [0.9, 0.8, 0.55]); }
  else if (t === 'baluster') { const [, , y, z, al] = p, X = al ? x : x + 0.95, Z = al ? z - 0.95 : z; line(X, y, Z, X, y + 0.85, Z, 0.035, [0.16, 0.16, 0.18]); ball(X, y + 0.88, Z, 0.07, 0.05, 0.07, [0.4, 0.24, 0.14], 0.6); }
  else if (t === 'vault') {   // the inside of a dome: curved panels that glow softly, as marble and plaster do with light thrown up from the floor
    const [, cz, rad, y0, h, nr, n, c, em, pw] = p, q = u => [rad * (pw ? (1 - u * 0.93) ** pw : Math.cos(u * PI / 2 * 0.94)), y0 + h * Math.sin(u * PI / 2)];
    for (let j = 0; j < nr; j++) { const A = q(j / nr), B = q((j + 1) / nr), r = (A[0] + B[0]) / 2, y = (A[1] + B[1]) / 2, hw = A[0] * Math.tan(PI / n) * 1.3, s = Math.hypot(A[0] - B[0], A[1] - B[1]) * 0.72, roll = Math.atan2(B[1] - A[1], B[0] - A[0]);
      for (let i = 0; i < n; i++) { const a = i / n * 6.283, X = Math.sin(a) * r, Z = cz - Math.cos(a) * r, m = (i % 2 ? 1 : 0.95) * (0.9 + j * 0.03); P(X - Math.cos(a) * hw, y, Z - Math.sin(a) * hw, X + Math.cos(a) * hw, y, Z + Math.sin(a) * hw, s, s, 60, 0.12 / s, roll, c.map(v => v * m), 0.15, em * (0.8 + 0.5 * j / nr)); } }
  } else if (t === 'petals') {   // the ribs of the nine big petals folding in to the bud, where the daylight comes in
    const [, cz, rad, y0, h] = p, n = 5, q = u => [rad * (1 - u * 0.93) ** 0.9 * 0.97, y0 + h * Math.sin(u * PI / 2)]; for (let i = 0; i < 9; i++) for (const e of [-0.17, 0.17]) for (let j = 0; j < n; j++) { const a = (i + 0.5) / 9 * 6.283, A = q(j / n), B = q((j + 1) / n), a0 = a + e * (1 - j / n), a1 = a + e * (1 - (j + 1) / n); P(Math.sin(a0) * A[0], A[1], cz - Math.cos(a0) * A[0], Math.sin(a1) * B[0], B[1], cz - Math.cos(a1) * B[0], 0.16, 0.12, 10, 1, 0, [0.99, 0.99, 0.98], 0.4, 0.25); }
    P(0, y0 + h * 0.93, cz - 2.4, 0, y0 + h * 0.93, cz + 2.4, 2.4, 2.4, 2, 0.06, 0, [0.9, 0.96, 1], 0.1, 1.5); for (let i = 0; i < 27; i++) { const a = i / 27 * 6.283; dot(Math.sin(a) * 2.5, y0 + h * 0.91, cz - Math.cos(a) * 2.5, 0.1, [1, 0.95, 0.8], 2); }
  } else if (t === 'pole') { const [, , z, h, r] = p; P(x, 0, z, x, h, z, r, r, 14, 1, 0, [0.97, 0.97, 0.96], 0.5, 0.05); }
  else if (t === 'globe') {   // the crystal globe on its stand, the ray coming down on it and the light it throws
    const [, , y, z, H] = p; for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; P(x + Math.cos(a) * 0.3, y, z + Math.sin(a) * 0.3, x + Math.cos(a) * 0.22, y + 0.5, z + Math.sin(a) * 0.22, 0.04, 0.04, 6, 1, 0, gold, 0.9); }
    ball(x, y + 0.82, z, 0.35, 0.35, 0.35, [0.82, 0.93, 1], 0.98, 0.75); P(x, y + 1.15, z, x, H - 0.1, z, 0.035, 0.035, 14, 1, 0, [1, 0.97, 0.85], 0.1, 2.2); dot(x, y + 1.16, z, 0.16, [1, 0.97, 0.85], 4); dot(x, y + 0.82, z, 0.24 + Math.sin(time * 0.7) * 0.02, [0.85, 0.95, 1], 1.8);
    for (let i = 0; i < 10; i++) { const u = (time * 0.05 + i / 10) % 1; dot(x + Math.sin(i * 2.2) * 0.12, y + 1.2 + u * (H - 1.4), z + Math.cos(i * 2.2) * 0.12, 0.015, [1, 0.97, 0.85], 1.6); } P(x, H - 0.1, z, x, H - 0.02, z, 0.3, 0.3, 14, 1, 0, [1, 0.98, 0.9], 0.2, 1.6);
  } else if (t === 'hwin') {   // a little window of the honeycomb: a lattice, some of coloured glass, an arched top; the light breathes as the wind blows
    const [, , y, z, c] = p, w = adOn('wind') >= 0 ? 0.25 * Math.sin(time * 5 + z) : 0; lit(x, y, z, PI / 2, 0.36, 0.42, c, 0.95 + w); for (let i = -1; i <= 1; i++) { pl(x - 0.04, y - 0.42, z + i * 0.2, 0.02, 0.84, 0.03, C.dark); } pl(x - 0.04, y - 0.05, z, 0.02, 0.03, 0.7, C.dark); P(x - 0.04, y + 0.44, z - 0.42, x - 0.04, y + 0.44, z + 0.42, 0.08, 0.08, 3, 1, 0, C.trim, 0.2);
  } else if (t === 'street') {   // an open window on the street far below: shops, awnings, people, an elephant going by
    const [, , y, z] = p; lit(x, y, z, PI / 2, 1.6, 1.15, [0.66, 0.8, 0.95], 0.8); const X = x - 0.06; pl(X, y - 1.1, z, 0.02, 0.62, 3.0, [0.72, 0.62, 0.5]); for (let i = 0; i < 7; i++) { const h = 0.55 + (i * 5 % 4) * 0.1; pl(X - 0.01, y - 0.5, z - 1.28 + i * 0.43, 0.02, h, 0.4, [[0.88, 0.5, 0.4], [0.84, 0.46, 0.36], [0.92, 0.58, 0.46]][i % 3]); for (let j = 0; j < 2; j++) pl(X - 0.025, y - 0.2 + j * 0.2, z - 1.28 + i * 0.43, 0.01, 0.11, 0.1, [0.4, 0.2, 0.16]); pl(X - 0.03, y - 0.52, z - 1.28 + i * 0.43, 0.02, 0.08, 0.36, [[0.95, 0.8, 0.3], [0.3, 0.55, 0.6], [0.95, 0.95, 0.9]][i % 3]); }
    for (let i = 0; i < 12; i++) { const u = ((time * 0.02 * (i % 2 ? 1 : -1) + i * 0.083) % 1 + 1) % 1; pl(X - 0.04, y - 1.0 + (i % 4) * 0.08, z - 1.35 + u * 2.7, 0.01, 0.11, 0.045, [[0.9, 0.2, 0.3], [0.95, 0.7, 0.2], [0.2, 0.4, 0.7], [0.95, 0.95, 0.9]][i % 4]); }
    { const u = (time * 0.018) % 1, Z = z - 1.2 + u * 2.4; for (const [a, b, w, h] of AD_ART.elephant) pl(X - 0.05, y - 0.95 + (b - h / 2) * 0.34, Z + a * 0.34, 0.01, h * 0.34, w * 0.34, [0.42, 0.4, 0.4]); pl(X - 0.055, y - 0.72, Z, 0.01, 0.1, 0.14, [0.85, 0.2, 0.15]); }
    for (const s of [-1, 1]) pl(x - 0.1, y - 1.2, z + s * 1.66, 0.1, 2.5, 0.12, C.trim); pl(x - 0.1, y - 1.3, z, 0.16, 0.12, 3.5, C.trim); pl(x - 0.1, y + 1.15, z, 0.12, 0.14, 3.5, C.trim);
  } else if (t === 'curtain') { const [, , y, z] = p, w = adOn('wind') >= 0 ? 1 : 0.2; for (let i = 0; i < 6; i++) { const s = Math.sin(time * 2.6 + i * 0.6) * 0.35 * w; P(x, y + 2.7, z - 0.8 + i * 0.3, x + 0.15 * w + s * 0.5, y + 0.3 + Math.abs(s) * 0.4, z - 0.8 + i * 0.3 + s * 0.3, 0.09, 0.16, 8, 0.7, 0, i % 2 ? [0.95, 0.75, 0.3] : [0.85, 0.25, 0.35], 0.3); } line(x, y + 2.75, z - 1, x, y + 2.75, z + 0.9, 0.04, gold); if (w > 0.5) for (let i = 0; i < 16; i++) { const u = (time * 0.6 + i / 16) % 1; dot(x + 7 - u * 7, y + 1 + (i % 5) * 0.4 + Math.sin(u * 6 + i) * 0.15, z - 2 + (i % 7) * 0.6, 0.025, [1, 0.95, 0.85], 1.2 * (1 - u)); } }
  else if (t === 'palanquin') { const [, , y, z] = p, f = MD.R.floor ? MD.R.floor(x, z) : 0; pl(x, y + f + 0.35, z, 1.0, 0.1, 1.6, [0.5, 0.28, 0.14]); pl(x, y + f + 0.45, z, 0.9, 0.12, 1.5, [0.8, 0.15, 0.2]); for (const a of [-1, 1]) for (const b of [-1, 1]) pl(x + a * 0.45, y + f, z + b * 0.72, 0.07, 1.6, 0.07, gold); P(x, y + f + 1.62, z - 0.85, x, y + f + 1.62, z + 0.85, 0.6, 0.6, 5, 0.4, 0, [0.8, 0.15, 0.2], 0.4); line(x, y + f + 1.35, z - 1.5, x, y + f + 1.35, z + 1.5, 0.07, [0.45, 0.25, 0.12]); for (const a of [-1, 1]) for (let i = 0; i < 4; i++) pl(x + a * 0.47, y + f + 0.95, z - 0.55 + i * 0.36, 0.02, 0.6, 0.16, i % 2 ? [0.95, 0.75, 0.3] : [0.85, 0.3, 0.35]); }
  else if (t === 'curl') { const [, , z, h] = p; P(x, 0, z, x, h, z, 1.0, 1.0, 14, 1, 0, C.wall, 0.2); for (let i = x < 0 && z < 6.5 ? 1 : 0; i < 3; i++) P(x, 0.8 + i * 2.2, z, x, 1.0 + i * 2.2, z, 1.1, 1.1, 14, 1, 0, C.trim, 0.2); const sx = -Math.sign(x), sz = z > 6.5 ? -1 : 1; if (sx > 0 && sz > 0) {   // the mouth of the stair: a stone frame, and worn steps winding up out of sight
      const a = PI / 4, q = (u, d) => [x + (d + u) * 0.7071, z + (d - u) * 0.7071], T2 = (u, y, d, w, h, dd, c) => { const [X, Z] = q(u, d); pl(X, y, Z, w, h, dd, c, a); };
      T2(0, 0, 0.98, 1.0, 2.15, 0.1, [0.3, 0.22, 0.15]); for (const e of [-1, 1]) T2(e * 0.58, 0, 0.95, 0.2, 2.3, 0.34, C.trim); T2(0, 2.15, 0.95, 1.36, 0.24, 0.34, C.trim);
      for (let i = 0; i < 8; i++) { const w = 0.96 - i * 0.07; T2(i * 0.035, i * 0.21, 1.045 - i * 0.002, w, 0.2, 0.05, C.floor.map(v => v * (1.15 - i * 0.1))); T2(i * 0.035, i * 0.21 + 0.17, 1.06 - i * 0.002, w, 0.035, 0.07, C.trim.map(v => v * (1.05 - i * 0.1))); } } }
  else if (t === 'shopper') { const [, , y, z, i] = p, v = (i % 2 ? 1 : -1) * (0.35 + (i % 5) * 0.08), X = 12 + (((x - 12 + time * v) % 19) + 19) % 19, TOP = [[0.9, 0.3, 0.3], [0.2, 0.5, 0.75], [0.95, 0.8, 0.3], [0.1, 0.1, 0.12], [0.95, 0.95, 0.92], [0.3, 0.6, 0.4], [0.75, 0.25, 0.55]][i % 7], lady = i % 3 === 0; person({ head: lady ? 'headw' : 'head', top: TOP, low: lady ? TOP : [0.3, 0.3, 0.36], skirt: lady ? 'robe' : undefined }, ox + X, oy + y, oz + z, v > 0 ? PI / 2 : -PI / 2, time * 5 + i, 0.35, 1, 0, time); }
  else if (t === 'cface') { const [, , y, z] = p, hr = typeof mdHour === 'function' ? mdHour() : 10, dk = [0.1, 0.1, 0.12]; P(x, y, z - 0.04, x, y, z + 0.06, 0.64, 0.64, 14, 1, 0, [0.97, 0.96, 0.9], 0.1, 0.45); P(x, y, z + 0.02, x, y, z + 0.12, 0.78, 0.78, 14, 1, 0, gold, 0.8); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; orbAt(k++, ox + x + Math.sin(a) * 0.5, oy + y + Math.cos(a) * 0.5, oz + z - 0.06, 0.035, 4, dk, 0); } for (const [a, L, w] of [[hr / 12 * 6.283, 0.3, 0.06], [hr % 1 * 6.283, 0.46, 0.04]]) line(x, y, z - 0.07, x + Math.sin(a) * L, y + Math.cos(a) * L, z - 0.07, w, dk); }
  else if (t === 'star8') { const [, , y, z] = p; for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) { const a = i * PI / 4 + j * 0.39, r = 1 + j * 1.1, b = a + PI / 4; P(x + Math.cos(a) * r, y, z + Math.sin(a) * r, x + Math.cos(b) * r, y, z + Math.sin(b) * r, 0.07, 0.07, 8, 0.5, 0, C.trim, 0.2, 0.15); } for (let i = 0; i < 8; i++) { const a = i * PI / 4; P(x, y, z, x + Math.cos(a) * 3.2, y, z + Math.sin(a) * 3.2, 0.07, 0.05, 8, 0.5, 0, C.trim, 0.2, 0.15); } }
  else if (t === 'damview') {   // the long window: sky, hills, the dam across the valley, the river coming toward you, its islands and a boat
    const [, , y, z, w, h] = p; lit(x, y, z, 0, w, h, [0.68, 0.82, 0.96], 0.95); const Z = z - 0.08, q = (u, v, a, b, c, d) => pl(x + u, y + v, Z - (d || 0), a, b, 0.02, c);
    for (let i = 0; i < 16; i++) { const u = -w + 0.5 + i * (2 * w - 1) / 15, b = 0.25 + Math.abs(Math.sin(i * 1.7)) * 0.55; q(u, -0.1, 1.15, b, [0.42, 0.52, 0.56]); } for (let i = 0; i < 14; i++) { const u = -w + 0.5 + i * (2 * w - 1) / 13, b = 0.12 + Math.abs(Math.sin(i * 2.3 + 1)) * 0.36; if (Math.abs(u) > 2.0) q(u, -0.14, 1.2, b, [0.3, 0.42, 0.28], 0.02); }
    q(0, -h + 0.06, 2 * w - 0.3, h - 0.18, [0.4, 0.5, 0.3], 0.03); for (let j = 0; j < 8; j++) q(Math.sin(j * 0.7) * 0.5, -h + 0.06 + j * 0.155, 4.6 - j * 0.28, 0.17, [0.2 + j * 0.02, 0.42 + j * 0.02, 0.5 + j * 0.02], 0.05);
    q(0, -0.13, 4.4, 0.34, [0.8, 0.8, 0.78], 0.06); for (let i = 0; i < 15; i++) { q(-2 + i * 0.285, -0.13, 0.05, 0.42, [0.66, 0.66, 0.65], 0.08); const u = (time * 0.7 + i * 0.31) % 1; dot(x - 1.86 + i * 0.285, y + 0.2 - u * 0.32, Z - 0.11, 0.035, [0.95, 0.98, 1], 0.9); } q(0, 0.2, 4.6, 0.05, [0.9, 0.9, 0.88], 0.09);
    for (const [u, v, s] of [[-1.2, -0.75, 0.7], [1.5, -0.5, 0.5]]) q(u, v, s, 0.09, [0.34, 0.5, 0.26], 0.09); const b = Math.sin(time * 0.05) * 1.2; q(b, -0.95, 0.22, 0.06, [0.95, 0.94, 0.9], 0.1); q(b, -0.89, 0.1, 0.06, [0.85, 0.3, 0.2], 0.1);
  } else if (t === 'sardar') {   // a bronze bust of the Sardar, looking into the room (towards -x): bald head, strong brow, a shawl over the shoulders
    const [, , y, z] = p, b = [0.5, 0.35, 0.22], d = [0.36, 0.24, 0.15], l = [0.62, 0.47, 0.31]; pl(x, y, z, 0.5, 0.06, 0.6, d); P(x, y + 0.06, z, x, y + 0.2, z, 0.16, 0.13, 8, 1, 0, d, 0.5);
    ball(x, y + 0.36, z, 0.19, 0.22, 0.31, b, 0.5); P(x + 0.01, y + 0.44, z - 0.38, x + 0.01, y + 0.44, z + 0.38, 0.14, 0.14, 3, 1, 0, b, 0.5); P(x + 0.01, y + 0.5, z, x - 0.01, y + 0.7, z, 0.1, 0.09, 8, 1, 0, b, 0.5);
    ball(x, y + 0.84, z, 0.155, 0.2, 0.14, b, 0.6); ball(x - 0.04, y + 0.75, z, 0.115, 0.1, 0.105, b, 0.55); P(x - 0.145, y + 0.87, z, x - 0.18, y + 0.79, z, 0.018, 0.034, 5, 1, 0, b, 0.6); P(x - 0.125, y + 0.72, z - 0.045, x - 0.125, y + 0.72, z + 0.045, 0.014, 0.014, 4, 1, 0, d, 0.4);
    for (const s of [-1, 1]) { P(x - 0.145, y + 0.905, z + s * 0.025, x - 0.12, y + 0.9, z + s * 0.1, 0.02, 0.016, 4, 1, 0, d, 0.4); ball(x - 0.13, y + 0.865, z + s * 0.058, 0.02, 0.016, 0.026, d, 0.7); ball(x + 0.01, y + 0.83, z + s * 0.145, 0.04, 0.06, 0.022, b, 0.5); P(x - 0.1, y + 0.6, z + s * 0.07, x - 0.16, y + 0.38, z + s * 0.16, 0.06, 0.09, 4, 0.6, 0, l, 0.4); P(x + 0.02, y + 0.58, z + s * 0.08, x + 0.02, y + 0.5, z + s * 0.4, 0.09, 0.1, 3, 0.8, 0, l, 0.4); P(x - 0.03, y + 0.5, z + s * 0.38, x - 0.06, y + 0.22, z + s * 0.28, 0.1, 0.08, 4, 0.7, 0, l, 0.4); }
  }
  else if (t === 'scope') { const [, , y, z] = p, c = [0.2, 0.3, 0.42]; P(x, y, z, x, y + 1.15, z, 0.1, 0.07, 8, 1, 0, c, 0.5); for (const s of [-1, 1]) P(x + s * 0.09, y + 1.28, z - 0.2, x + s * 0.09, y + 1.24, z + 0.28, 0.07, 0.1, 12, 1, 0, c, 0.6); }
  else if (t === 'bigp') {   // a giant round pillar of white plaster, its base and capital in rings
    const [, , z, h] = p; P(x, 0, z, x, h, z, 0.78, 0.72, 20, 1, 0, C.pil, 0.45); P(x, 0, z, x, 0.5, z, 1.0, 0.95, 12, 1, 0, [0.24, 0.23, 0.24], 0.5); P(x, 0.5, z, x, 0.75, z, 0.9, 0.82, 10, 1, 0, C.trim, 0.3); P(x, h - 0.35, z, x, h + 0.1, z, 0.78, 1.0, 8, 1, 0, C.trim, 0.3); P(x, h + 0.1, z, x, h + 0.6, z, 1.05, 1.05, 12, 1, 0, C.pil, 0.3);
  } else if (t === 'cusp') {   // a scalloped arch from pillar to pillar, with stucco flowers along it and a figure at its crown
    const [, , z0, x1, z1, y] = p, L = Math.hypot(x1 - x, z1 - z0), n = 10, ux = (x1 - x) / L, uz = (z1 - z0) / L, turn = -Math.atan2(uz, ux), drop = u => 0.16 + 1.7 * Math.abs(u - 0.5) ** 2.2 * 4.6, at = u => [x + (x1 - x) * u, z0 + (z1 - z0) * u];
    for (let i = 0; i < n; i++) { const [X, Z] = at((i + 0.5) / n), h = drop((i + 0.5) / n), a = at(i / n), b = at((i + 1) / n); pl(X, y - h, Z, L / n + 0.01, h, 0.5, C.pil, turn); P(a[0], y - drop(i / n), a[1], b[0], y - drop((i + 1) / n), b[1], 0.3, 0.3, 10, 0.4, 0, C.trim, 0.3); }
    for (const u of [0.27, 0.5, 0.73]) for (const s of [-1, 1]) { const [X, Z] = at(u), q = u === 0.5 ? 0.3 : 0.17, Y = y + (u === 0.5 ? 0.25 : -0.16); P(X + uz * s * 0.2, Y, Z - ux * s * 0.2, X + uz * s * 0.34, Y, Z - ux * s * 0.34, q, q * 0.8, 5, 1, 0, u === 0.5 ? C.trim : gold, 0.4); }
  } else if (t === 'lotusm') { const [, , y, z] = p; P(x - 0.8, y, z, x + 0.8, y, z, 0.8, 0.8, 2, 0.06, PI / 2, C.trim, 0.2); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; ball(x + Math.cos(a) * 0.5, y + Math.sin(a) * 0.5, z - 0.08, 0.16, 0.16, 0.05, i % 2 ? white : gold, 0.3); } }
  else if (t === 'dancer') { const [, , y, z] = p; pl(x, y, z, 2.4, 0.25, 2.4, [0.45, 0.28, 0.18]); const a = Math.sin(time * 1.6); person({ head: 'headw', top: [0.85, 0.15, 0.3], low: [0.9, 0.65, 0.15], cap: [0.12, 0.09, 0.08], skirt: 'skirt' }, ox + x, oy + y + 0.25, oz + z, 2.4 + a * 0.5, time * 3, 0, 1, 0.5 + a * 0.5, time, [0.6 + a * 0.9, 0.5]); for (let i = 0; i < 5; i++) orbAt(k++, ox + x - 0.12 + i * 0.06, oy + y + 1.88, oz + z, 0.04, 4, [1, 0.95, 0.9], 0.3); }
  else if (t === 'tite') { const [, , y, z, L, r] = p, q = Math.round(Math.abs(x * 7 + z * 3)) % 3; P(x, y + (L < 0 ? 0.25 : -0.1), z, x, y + L, z, r, 0.012, 5, 1, 0, C.pil.map(v => v * (0.86 + q * 0.1)), 0.65); }
  else if (t === 'singer') { const [, , y, z, L, i] = p, T = adOn('notes'), on = T >= 0 ? Math.max(0, 1 - Math.abs(T - (i + 1) * 0.5 - 0.15) * 2.2) : 0, sw = on * Math.sin(time * 40) * 0.012; P(x, y + 0.6, z, x + sw, y - L * 0.75, z, 0.15, 0.03, 5, 1, 0, [0.74, 0.62, 0.46], 0.7, on * 0.8); if (on > 0) dot(x + sw, y - L * 0.5, z - 0.2, 0.06 + on * 0.14, [1, 0.82, 0.45], 3 * on); }
  else if (t === 'cavelight') { const [, , y, z, c] = p; P(x, y - 0.15, z, x, y + 0.05, z, 0.09, 0.13, 8, 1, 0, [0.15, 0.14, 0.13], 0.3); dot(x, y + 0.08, z, 0.1, c, 3); }
  else if (t === 'band') { const [, , y, z, x1, y1, z1, r, fl, c, em] = p, dz = (z1 - z) * 0.07, dx = (x1 - x) * 0.07, dy = (y1 - y) * 0.07; P(x - dx, y - dy, z - dz, x1 + dx, y1 + dy, z1 + dz, r, r, 16, fl, 0, c, 0.35, em); }
  else if (t === 'stream') { const [, , y, z] = p; for (let i = 0; i < 22; i++) { const u = (time * 0.22 + i / 22) % 1; dot(x - 2 + u * 4, y + 0.01, z - 1 + (i * 7 % 10) * 0.2 + Math.sin(u * 8 + i) * 0.08, 0.035, [0.7, 0.9, 0.95], 0.9); } for (let i = 0; i < 4; i++) { const u = (time * 0.9 + i * 0.25) % 1; dot(x + 0.6 + (i % 2) * 0.3, 2.6 - u * 2.5, z, 0.02, [0.8, 0.95, 1], 1.2); } if (AD.splash > 0) P(x, y, z - 0.8, x, y + 0.02, z - 0.8, 0.3 + (1.5 - AD.splash) * 0.8, 0.3 + (1.5 - AD.splash) * 0.8, 14, 1, 0, [0.6, 0.85, 0.9], 0.5, 0.4); }
  else if (t === 'relic') { const [, , y, z] = p, c = [0.6, 0.52, 0.42]; P(x, y, z, x, y + 0.55, z, 0.6, 0.55, 10, 1, 0, c, 0.2); mdlDyn('buddha', ox + x, oy + y + 0.55, oz + z, -2.5, 0, 0, c.map(v => v * 1.15), 0.62); for (let i = 0; i < 3; i++) { const a = -2.3 + i * 0.5; P(x + Math.sin(a) * 0.85, y, z + Math.cos(a) * 0.85, x + Math.sin(a) * 0.85, y + 0.16, z + Math.cos(a) * 0.85, 0.1, 0.13, 4, 1, 0, [0.6, 0.35, 0.22], 0.3); } }
  else if (t === 'art') { const [, what, side, u, y, s, c, d] = p, f = side < 0 ? 1 : -1; for (const [a, b, w, h] of AD_ART[what]) { const Y = y + (b - h / 2) * s, U = u + a * s * f; if (side) pl(side * d, Y, U, 0.02, h * s, w * s, c); else pl(U, Y, d, w * s, h * s, 0.02, c); } }
  else if (t === 'boulder') { const [, , z, s] = p; P(x, -0.3, z, x, s * 0.9, z, s, s * 0.7, 2.6, 0.9, x, C.wall.map(v => v * 0.95), 0.15); }
  else if (t === 'postman') { const [, , y, z] = p, T = adOn('stamp'), hit = T >= 0 && T < 1.4 ? (T < 1.1 ? Math.min(1, T * 1.4) : 1 - (T - 1.1) / 0.1) : 0; person({ head: 'headcap', top: [0.5, 0.2, 0.15], low: [0.28, 0.26, 0.25], cap: [0.72, 0.3, 0.2], shawl: [0.55, 0.5, 0.42] }, ox + x, oy + y, oz + z, PI, 0, 0, 1, Math.max(0, hit) * 0.5, time, [0.5, 0.75]); }
  else if (t === 'stampset') { const [, , y, z] = p, T = adOn('stamp'), up = T < 0 ? 0 : T < 1.1 ? Math.min(1, T * 1.4) * 0.4 : T < 1.25 ? 0.4 * (1 - (T - 1.1) / 0.15) : 0, gone = T > 2.4 ? Math.min(1, (T - 2.4) / 0.8) : 0; pl(x - 0.35 - gone * 0.9, y + gone * 0.1, z, 0.42, 0.012, 0.28, [0.96, 0.94, 0.86]); pl(x - 0.24 - gone * 0.9, y + 0.013 + gone * 0.1, z + 0.06, 0.09, 0.008, 0.1, [0.8, 0.25, 0.2]); if (T > 1.2) { const X = x - 0.4 - gone * 0.9; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; orbAt(k++, ox + X + Math.cos(a) * 0.06, oy + y + 0.03 + gone * 0.1, oz + z + Math.sin(a) * 0.06, 0.012, 4, [0.1, 0.1, 0.14], 0); } } const sx = T >= 0 && T < 2 ? x - 0.4 : x + 0.2; P(sx, y + 0.02 + up, z, sx, y + 0.1 + up, z, 0.06, 0.06, 10, 1, 0, [0.2, 0.2, 0.22], 0.6); P(sx, y + 0.1 + up, z, sx, y + 0.26 + up, z, 0.025, 0.04, 6, 1, 0, [0.5, 0.3, 0.16], 0.5); pl(x + 0.55, y, z, 0.26, 0.05, 0.18, [0.12, 0.12, 0.3]); for (let i = 0; i < 4; i++) pl(x - 1.35, y + i * 0.02, z + 0.02 * i, 0.34, 0.015, 0.24, i % 2 ? [0.9, 0.86, 0.75] : [0.8, 0.86, 0.92], i * 0.1); }
  else if (t === 'postbox') { const [, , y, z] = p, r = [0.82, 0.1, 0.07]; P(x, y, z, x, y + 0.12, z, 0.3, 0.3, 14, 1, 0, [0.1, 0.1, 0.1], 0.5); P(x, y + 0.12, z, x, y + 1.25, z, 0.26, 0.26, 20, 1, 0, r, 0.7); P(x, y + 1.25, z, x, y + 1.45, z, 0.31, 0.12, 4, 1, 0, r, 0.7); pl(x - 0.26, y + 1.0, z, 0.03, 0.05, 0.28, [0.06, 0.05, 0.05]); pl(x - 0.26, y + 0.6, z, 0.03, 0.22, 0.2, white); }
  else if (t === 'stove') { const [, , y, z] = p, c = [0.16, 0.15, 0.15]; P(x, y + 0.2, z, x, y + 0.75, z, 0.32, 0.32, 14, 1, 0, c, 0.5); P(x + 0.05, y + 0.75, z, x + 0.05, y + 2.9, z, 0.07, 0.07, 14, 1, 0, c, 0.5); for (let i = 0; i < 3; i++) { const a = i * 2.09; P(x + Math.cos(a) * 0.22, y, z + Math.sin(a) * 0.22, x + Math.cos(a) * 0.2, y + 0.25, z + Math.sin(a) * 0.2, 0.03, 0.03, 6, 1, 0, c, 0.4); } dot(x + 0.3, y + 0.42, z - 0.1, 0.1 + Math.sin(time * 11) * 0.012, [1, 0.45, 0.1], 2.6); P(x - 0.05, y + 0.75, z + 0.08, x - 0.05, y + 0.97, z + 0.08, 0.13, 0.09, 5, 1, 0, [0.7, 0.7, 0.72], 0.9); for (let i = 0; i < 4; i++) { const u = (time * 0.4 + i / 4) % 1; dot(x - 0.18 + Math.sin(u * 5) * 0.05, y + 1.0 + u * 0.5, z + 0.1, 0.03 + u * 0.04, [0.9, 0.9, 0.9], 0.35 * (1 - u)); } }
  else if (t === 'peaks') {   // the small window: snow peaks and a falling snow
    const [, , y, z] = p; lit(x, y, z, PI / 2, 0.75, 0.5, [0.55, 0.72, 0.95], 0.95); for (let i = 0; i < 9; i++) { const h = [0.2, 0.38, 0.55, 0.42, 0.3, 0.5, 0.68, 0.46, 0.25][i]; pl(x + 0.07, y - 0.48, z - 0.64 + i * 0.16, 0.02, h, 0.17, [0.5, 0.46, 0.45]); pl(x + 0.08, y - 0.48 + h * 0.6, z - 0.64 + i * 0.16, 0.02, h * 0.4, 0.17, [0.96, 0.97, 1]); } for (let i = 0; i < 12; i++) { const u = (time * 0.12 + i * 0.083) % 1; dot(x + 0.11, y + 0.45 - u * 0.9, z - 0.65 + (i * 5 % 12) * 0.115 + Math.sin(u * 9 + i) * 0.03, 0.012, [1, 1, 1], 1.2); }
    for (const s of [-1, 0, 1]) pl(x + 0.1, y - 0.52, z + s * 0.76, 0.06, 1.04, 0.06, C.pil); for (const s of [-1, 1]) pl(x + 0.1, y + s * 0.5 - 0.03, z, 0.06, 0.06, 1.56, C.pil);
  } else if (t === 'postmap') {   // the way of a letter, on the wall: Hikkim high up, a zigzag on foot to Kaza, the road and the bus beyond
    const [, , y, z] = p; pl(x, y, z, 0.04, 1.25, 1.5, [0.93, 0.9, 0.78]); for (let i = 0; i < 6; i++) pl(x - 0.03, y + 0.15 + i * 0.14, z - 0.62 + i * 0.24, 0.01, 0.1 + (i * 3 % 4) * 0.05, 0.26, [0.82, 0.76, 0.6]); const pt = [[-0.5, 1.08], [-0.25, 0.94], [-0.45, 0.82], [-0.15, 0.7], [-0.35, 0.56], [-0.05, 0.46], [0.2, 0.34], [0.45, 0.38], [0.62, 0.2]]; for (let i = 0; i < 8; i++) line(x - 0.05, y + pt[i][1], z + pt[i][0], x - 0.05, y + pt[i + 1][1], z + pt[i + 1][0], i < 5 ? 0.018 : 0.035, i < 5 ? [0.75, 0.15, 0.1] : [0.2, 0.3, 0.55]); for (const i of [0, 5, 8]) orbAt(k++, ox + x - 0.07, oy + y + pt[i][1], oz + z + pt[i][0], 0.045, 4, [0.8, 0.1, 0.08], 0.2); const u = (time * 0.08) % 1 * 7.99, j = Math.floor(u), f = u - j; dot(x - 0.08, y + pt[j][1] * (1 - f) + pt[j + 1][1] * f, z + pt[j][0] * (1 - f) + pt[j + 1][0] * f, 0.035, [1, 0.8, 0.3], 2.4);
  } else if (t === 'flag') { const [, , y, z, i] = p, s = Math.sin(time * 2 + i) * 0.05; pl(x, y - 0.3, z + s, 0.3, 0.28, 0.01, [[0.2, 0.4, 0.8], [0.95, 0.95, 0.95], [0.85, 0.15, 0.12], [0.2, 0.6, 0.3], [0.95, 0.8, 0.2]][i % 5]); line(x - 0.5, y, z, x + 0.5, y, z, 0.01, [0.4, 0.35, 0.3]); }
  else if (t === 'maitreya') {   // the great Maitreya: gold, crowned, seated on a lotus, rising two floors so that his face is level with you
    const [, , y, z] = p, g1 = [0.93, 0.68, 0.22], g2 = [1, 0.8, 0.36], bl = [0.12, 0.35, 0.62], rd = [0.7, 0.12, 0.1], gr = [0.12, 0.45, 0.32];
    pl(x, y, z, 6.4, 0.9, 4.2, rd); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; ball(x + Math.cos(a) * 2.9, y + 1.15, z + Math.sin(a) * 1.8, 0.55, 0.42, 0.4, i % 2 ? [0.9, 0.45, 0.5] : bl, 0.5); }
    P(x - 2.7, y + 1.9, z - 0.5, x + 2.7, y + 1.9, z - 0.5, 0.75, 0.75, 4, 0.85, 0, g1, 0.75, 0.04); for (const s of [-1, 1]) { ball(x + s * 2.3, y + 2.0, z - 0.6, 0.9, 0.7, 0.9, rd, 0.5); P(x + s * 1.9, y + 5.9, z + 0.1, x + s * 2.35, y + 3.7, z - 0.4, 0.52, 0.4, 5, 1, 0, g1, 0.75, 0.04); P(x + s * 2.35, y + 3.7, z - 0.4, x + s * 0.5, y + 4.0 + (s > 0 ? 0.5 : 0), z - 1.5, 0.38, 0.26, 5, 1, 0, g1, 0.75, 0.04); ball(x + s * 0.42, y + 4.1 + (s > 0 ? 0.6 : 0), z - 1.55, 0.28, 0.4, 0.2, g2, 0.8, 0.04); }
    P(x, y + 1.9, z, x, y + 6.2, z, 1.35, 1.75, 5, 0.75, 0, g1, 0.75, 0.04); P(x - 1.5, y + 6.1, z, x + 1.5, y + 6.1, z, 0.65, 0.65, 3, 1, 0, g1, 0.75, 0.04); for (const [yy, r, c] of [[5.9, 1.0, bl], [5.3, 1.25, rd], [4.6, 1.2, gr]]) for (let i = 0; i < 11; i++) { const a = (i - 5) / 5 * 1.1; ball(x + Math.sin(a) * r, y + yy - Math.cos(a) * 0.45, z - 1.15 - Math.cos(a) * 0.25, 0.13, 0.13, 0.1, i % 2 ? g2 : c, 0.8); }
    P(x, y + 6.4, z - 0.05, x, y + 7.2, z - 0.1, 0.55, 0.5, 8, 1, 0, g1, 0.75, 0.04); const hy = y + 8.35, hz = z - 0.25; ball(x, hy, hz, 1.05, 1.32, 1.05, g2, 0.7, 0.1);
    for (const s of [-1, 1]) { P(x + s * 0.62, hy + 0.2, hz - 0.92, x + s * 0.2, hy + 0.13, hz - 1.05, 0.1, 0.07, 3, 0.5, 0, white, 0.6, 0.15); ball(x + s * 0.4, hy + 0.16, hz - 1.06, 0.1, 0.07, 0.05, [0.08, 0.1, 0.2], 0.8); P(x + s * 0.72, hy + 0.42, hz - 0.8, x + s * 0.16, hy + 0.42, hz - 1.04, 0.035, 0.045, 4, 1, 0, [0.15, 0.14, 0.3], 0.3); P(x + s * 1.06, hy + 0.35, hz, x + s * 1.1, hy - 0.85, hz, 0.13, 0.2, 4, 0.8, 0, g1, 0.7); ball(x + s * 1.1, hy - 1.05, hz - 0.1, 0.2, 0.24, 0.12, bl, 0.7); }
    P(x, hy + 0.3, hz - 1.0, x, hy - 0.25, hz - 1.18, 0.07, 0.16, 4, 1, 0, g2, 0.7, 0.1); P(x - 0.3, hy - 0.58, hz - 0.95, x + 0.3, hy - 0.58, hz - 0.95, 0.09, 0.09, 2.2, 0.8, 0, [0.75, 0.15, 0.12], 0.5); ball(x, hy + 0.62, hz - 0.95, 0.09, 0.09, 0.05, white, 0.9, 0.4);
    P(x, hy + 0.85, hz, x, hy + 1.2, hz, 1.12, 1.14, 10, 1, 0, rd, 0.6); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.52, X = x + Math.sin(a) * 1.15, Z = hz - Math.cos(a) * 1.15; P(X, hy + 0.95, Z, X, hy + (i === 2 ? 2.25 : 1.95), Z, 0.36, 0.05, 2.6, 0.5, PI / 2 * 0, g2, 0.85, 0.08); ball(X + Math.sin(a) * 0.17, hy + 1.35, Z - Math.cos(a) * 0.17, 0.17, 0.21, 0.1, [bl, gr, rd, gr, bl][i], 0.9, 0.05); } P(x, hy + 1.1, hz, x, hy + 2.1, hz, 0.62, 0.3, 4, 1, 0, bl, 0.6);
    P(x - 2.0, hy + 0.2, z + 1.5, x + 2.0, hy + 0.2, z + 1.5, 2.3, 2.3, 2.1, 0.05, PI / 2, gr, 0.3, 0.1); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; ball(x + Math.cos(a) * 2.25, hy + 0.2 + Math.sin(a) * 2.45, z + 1.4, 0.2, 0.2, 0.08, i % 2 ? g2 : rd, 0.7); }
  } else if (t === 'thangka') { const [, s, W, y, z, i] = p, X = s * (W - 0.05), c = [[0.15, 0.3, 0.55], [0.6, 0.14, 0.12], [0.14, 0.42, 0.32]][i % 3]; pl(X, y, z, 0.03, 2.6, 1.5, [0.75, 0.55, 0.2]); pl(X - s * 0.03, y + 0.45, z, 0.03, 1.8, 1.05, c); const q = (u, v, w, h, cc, d) => pl(X - s * (0.05 + (d || 0)), y + v, z + u, 0.02, h, w, cc); q(0, 0.85, 0.5, 0.55, [0.9, 0.7, 0.3]); q(0, 0.75, 0.75, 0.18, [0.8, 0.3, 0.35], 0.01); q(0, 1.4, 0.24, 0.26, [0.92, 0.75, 0.5], 0.01); P(X - s * 0.05, y + 1.5, z - 0.3, X - s * 0.05, y + 1.5, z + 0.3, 0.3, 0.3, 2.1, 0.04, PI / 2, [0.9, 0.75, 0.4], 0.3); for (const e of [-1, 1]) { q(e * 0.36, 1.75, 0.2, 0.22, [0.85, 0.5, 0.25]); q(e * 0.36, 0.55, 0.2, 0.22, [0.85, 0.85, 0.75]); } for (const yy of [0, 2.6]) P(X, y + yy, z - 0.85, X, y + yy, z + 0.85, 0.05, 0.05, 8, 1, 0, [0.4, 0.2, 0.12], 0.5); }
  else if (t === 'pwheel') {   // a prayer wheel: a drum of copper with gold letters; they turn clockwise one after another
    const [, , y, z, i] = p, T = adOn('wheel'), a = T >= 0 ? Math.max(0, Math.min(T - i * 0.3, 5)) * 5 * Math.max(0.15, 1 - T / 9) : time * 0.15, c = [[0.78, 0.36, 0.16], [0.7, 0.14, 0.1]][i % 2]; P(x, y - 0.1, z, x, y + 0.95, z, 0.025, 0.025, 8, 1, 0, gold, 0.8); P(x, y + 0.05, z, x, y + 0.8, z, 0.27, 0.27, 16, 1, 0, c, 0.75); for (const yy of [0.05, 0.4, 0.72]) P(x, y + yy, z, x, y + yy + 0.07, z, 0.29, 0.29, 14, 1, 0, gold, 0.85); for (let j = 0; j < 8; j++) { const b = -a + j * PI / 4; if (Math.cos(b) < -0.3) continue; for (const yy of [0.24, 0.58]) orbAt(k++, ox + x + Math.cos(b) * 0.29, oy + y + yy, oz + z + Math.sin(b) * 0.29, 0.05, 4, gold, 0.4); }
  } else if (t === 'gompaview') {   // a window: the white monastery climbing its brown hill, the red temple on top
    const [, , y, z] = p; lit(x, y + 0.4, z, PI / 2, 1.1, 0.95, [0.35, 0.6, 0.95], 0.85); const q = (u, v, w, h, c, d) => pl(x - 0.06 - (d || 0), y + v, z + u, 0.02, h, w, c); for (let i = 0; i < 8; i++) q(0, -0.5 + i * 0.12, 2.0 - i * 0.2, 0.13, [0.6 - i * 0.01, 0.48, 0.36]); for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - j; i++) { const u = (i - (5 - j) / 2) * 0.22; q(u, -0.28 + j * 0.2, 0.17, 0.14, [0.95, 0.94, 0.9], 0.02); q(u, -0.23 + j * 0.2, 0.04, 0.05, [0.2, 0.15, 0.13], 0.035); } q(0, 0.52, 0.62, 0.22, [0.62, 0.16, 0.12], 0.02); q(0, 0.74, 0.7, 0.04, [0.95, 0.75, 0.3], 0.025); for (const s of [-1, 1]) pl(x - 0.08, y - 0.6, z + s * 1.14, 0.1, 2.05, 0.1, [0.5, 0.12, 0.1]); for (const v of [-0.6, 1.36]) pl(x - 0.08, y + v, z, 0.1, 0.1, 2.4, [0.5, 0.12, 0.1]);
  }
  return k;
}
