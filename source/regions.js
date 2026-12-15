// ---- places along the route north: map labels, arrival banners, fast travel. DOM-free. ----
const REGIONS = [
  { name: 'Kangra Valley', z0: -1e9, sub: 'Billing · Bir' },
  { name: 'Kullu – Manali', z0: 11500, sub: 'Beas valley, deodar forests' },
  { name: 'Lahaul', z0: 0, sub: 'Over Rohtang into the Chandra valley' },
  { name: 'Spiti', z0: 0, sub: 'The middle land, a cold desert' },
  { name: 'Ladakh', z0: 0, sub: 'Land of high passes' },
  { name: 'Garhwal', z0: -1e9, sub: 'Where the Ganga leaves the mountains', east: 1 },
  { name: 'Kedar Valley', z0: 0, sub: 'Jyotirlinga beneath the snows', east: 1 },
  { name: 'Badrinath', z0: 0, sub: 'Between Nar and Narayan', east: 1 },
  { name: 'Kailash – Mansarovar', z0: 0, sub: 'The sacred mountain', east: 1 },
  { name: 'Khumbu', z0: 0, sub: 'Sagarmatha, the top of the world', east: 1 },
  { name: 'Kashi · Varanasi', z0: -1e9, sub: 'The city of light on the Ganga', kashi: 1 },
];
// where each region begins up its route: at the real squares (valleys.js); Lahaul over the top of Rohtang
{ const at = id => { const V = VALS.find(q => q.id === id); return V.gz - V.H; }, R = n => REGIONS.find(q => q.name === n);
  R('Lahaul').z0 = Math.round(valPlace('Rohtang La')[1]) + 600; R('Spiti').z0 = at('kaza'); R('Ladakh').z0 = at('leh');
  R('Kedar Valley').z0 = at('kedarnath'); R('Badrinath').z0 = at('badrinath'); R('Kailash – Mansarovar').z0 = at('mansarovar'); R('Khumbu').z0 = at('everest'); }
const KASHI_REGION = REGIONS.length - 1;
const SITE_REG = [['Saurashtra Coast', 'Somnath · where the land meets the Arabian Sea'], ['Nallamala Hills', 'Srisailam above the Krishna gorge'],
  ['Malwa Plateau', 'Ujjain on the Shipra'], ['Narmada Valley', 'Omkareshwar, the Om-shaped island'], ['Sahyadri Forest', 'Bhimashankar in the Western Ghats'],
  ['Nashik Hills', 'Trimbak below Brahmagiri, source of the Godavari'], ['Santhal Pargana', 'Deoghar · Baba Baidyanath Dham'],
  ['Dwarka Coast', 'Nageshwar by the Gulf of Kutch'], ['Pamban Island', 'Rameshwaram, between two seas'], ['Deccan Plateau', 'Ellora and Grishneshwar'],
  ['Agra', 'The Taj Mahal on the Yamuna'], ['Delhi', 'Lal Qila, the Red Fort of Shahjahanabad'], ['Rajasthan', 'Jaipur to Jaisalmer, Udaipur and Mount Abu in one short ride'],
  ['Amritsar', 'Harmandir Sahib in the Pool of Nectar'], ['Mumbai', 'The Gateway of India on the Arabian Sea'], ['Hyderabad', 'Charminar and the old bazaars'],
  ['Hampi', 'Boulder hills and the ruins of Vijayanagara'], ['Odisha Coast', 'Konark, the chariot of the Sun, Puri and Bhubaneswar'], ['Madurai', 'The towers of Meenakshi Amman'],
  ['Thar Desert', 'Jaisalmer, the Golden Fort'], ['Assam', 'Kaziranga, home of the one-horned rhino'], ['Meghalaya', 'Living root bridges in the wettest hills on earth'],
  ['Andaman Sea', 'Radhanagar beach and coral reefs'], ['Ladakh', 'Pangong Tso, the lake that changes colour'], ['Home ground', 'Your own launch hill'],
  ['ISRO · Satish Dhawan Space Centre', 'Sriharikota island, India\'s spaceport on the Bay of Bengal'], ['ISRO · Thumba', 'TERLS, where India\'s first rocket flew in 1963'], ['ISRO · Kulasekarapattinam', 'The new small-satellite spaceport on the Tamil Nadu coast'],
  ['Kutch', 'The white desert of the Great Rann'], ['Alappuzha', 'Houseboats on the Kerala backwaters'], ['Sundarbans', 'Mangrove creeks of the Ganga delta'], ['Goa Ghats', 'Dudhsagar, the sea of milk'], ['Varkala', 'Red laterite cliffs over the Arabian Sea'],
  ['Darjeeling', 'Tea gardens, the toy train and the eastern Himalaya'], ['Spiti', 'A cold desert valley under the darkest skies in India'],
  ['Shimla Hills', 'The old summer capital on its ridge'], ['Dhauladhar', 'McLeod Ganj · little Lhasa above Dharamshala'], ['Parvati Valley', 'Kasol · pine woods on the Parvati river'],
  ['Chamba Hills', 'Khajjiar · a meadow and a lake in the deodars'], ['Kumaon', 'Nainital · the town round its lake'], ['Garhwal Hills', 'Mussoorie · the queen of the hills'],
  ['Chamoli', 'Auli · ski slopes facing Nanda Devi'], ['Haridwar', 'Har Ki Pauri · where the Ganga leaves the hills'], ['Gulmarg', 'The meadow of flowers under Apharwat'],
  ['Srinagar', 'Dal Lake · houseboats and shikaras'], ['Lidder Valley', 'Pahalgam · the valley of shepherds'], ['Trikuta Hills', 'Vaishno Devi · the holy cave on Trikuta'],
  ['Nubra', 'Diskit and the dunes of the Shyok valley'], ['Changthang', 'Tso Moriri · the high lake of Korzok'], ['Prayagraj', 'Triveni Sangam · where the Ganga meets the Yamuna'],
  ['Munnar', 'Tea hills of the Western Ghats'], ['Nilgiris', 'Udhagamandalam · the blue hills'], ['Mysuru', 'The palace city of the Wodeyars'],
  ['Kanyakumari', 'The tip of India, where three seas meet'], ['Mamallapuram', 'The Pallava port on the Bay of Bengal'], ['Mewar', 'Udaipur · the city of lakes'],
  ['Maval', 'Kamshet · the paragliding ridges of the Sahyadri'], ['Aravalli', 'Mount Abu · the one hill station of Rajasthan'], ['Ajanta', 'Painted caves in a horseshoe gorge'],
  ['Bundelkhand', 'Khajuraho · the Chandela temples'], ['Satpura', 'Pachmarhi · the queen of the Satpuras'], ['Puri', 'Jagannath Puri on the Bay of Bengal'],
  ['Magadh', 'Bodh Gaya · where the Buddha was enlightened'], ['Sikkim', 'Gangtok on its ridge facing Kangchenjunga'], ['Monyul', 'Tawang · the great monastery of Arunachal'],
  ['Cyberabad', 'HITEC City · Hyderabad\'s glass towers'], ['Gurugram', 'Cyber City · Delhi\'s millennium city'], ['Bengaluru', 'Electronic City · India\'s Silicon Valley'],
  ['Chennai', 'Marina Beach on the Bay of Bengal'], ['Sahyadri', 'Lonavala · the Ghats in the monsoon'], ['Kodagu', 'Coorg · coffee hills of the Kodavas'],
  ['Palani Hills', 'Kodaikanal · the princess of hill stations'], ['Satara Hills', 'Mahabaleshwar · strawberries and the five rivers'], ['Konkan Coast', 'Goa · palms, sand and old forts'],
  ['Malnad', 'Jog Falls · the Sharavathi leaps 253 m'],
  ['Mewar Hills', 'Chittorgarh · the great fort of Mewar'], ['Kumbhalgarh', 'Kumbhalgarh · the great wall of the Aravallis'], ['Ranthambore', 'Ranthambore · tigers under the old fort'],
  ['Malwa', 'Sanchi · Ashoka\'s great stupa'], ['Narmada', 'The Statue of Unity, 182 m tall'], ['Khadir Bet', 'Dholavira · a Harappan city in the Rann'],
  ['Coromandel', 'Puducherry · French streets by the Bay'], ['Chilika', 'Chilika · Asia\'s largest brackish lagoon'], ['Uttara Kannada', 'Gokarna · Om Beach and the Atmalinga'],
  ['Majuli', 'Majuli · the island of satras in the Brahmaputra'], ['Loktak', 'Loktak · the lake of floating islands'], ['Apatani Plateau', 'Ziro · the rice valley of the Apatanis'],
  ['Corbett', 'Jim Corbett · India\'s first national park'],
  ['Bhangarh', 'Bhangarh · the fort of legends'], ['Connaught Place', 'Agrasen ki Baoli · Delhi\'s stepwell of stories'], ['Surat Coast', 'Dumas · the black-sand beach of Surat'],
  ['Bidadi', 'Wonderla · rides and slides near Bengaluru'], ['Khopoli', 'Imagicaa · a theme park below the Sahyadris'], ['Gorai', 'EsselWorld · rides by the sea at Gorai'],
  ['Muchintal', 'The Statue of Equality · Ramanuja, 216 ft'], ['Velliangiri', 'Adiyogi · the 112-ft face of Shiva'], ['Nathdwara', 'Vishwas Swaroopam · Shiva, 369 ft'],
  ['Kolkata', 'Kolkata · Howrah Bridge over the Hooghly'], ['Sewri', 'Atal Setu · India\'s longest sea bridge'], ['Dibrugarh', 'Bogibeel · the long bridge over the Brahmaputra'],
  ['Chandigarh', 'Rock Garden · Nek Chand\'s kingdom of broken things'], ['Vijayapura', 'Gol Gumbaz · the whispering dome'], ['Lepakshi', 'Lepakshi · the hanging pillar and the great Nandi']];
const SITE_REGION0 = REGIONS.length;
SITE_REG.forEach((r, i) => REGIONS.push({ name: r[0], sub: r[1], z0: -1e9, site: 1, si: i }));
// the twelve Jyotirlingas in the order of the Dwadasha Jyotirlinga stotram: name, place, lat, lon, open in game
const JYOTIR = [
  ['Somnath', 'Prabhas Patan, Gujarat', 20.89, 70.40, 1], ['Mallikarjuna', 'Srisailam, Andhra Pradesh', 16.07, 78.87, 1],
  ['Mahakaleshwar', 'Ujjain, Madhya Pradesh', 23.18, 75.77, 1], ['Omkareshwar', 'Narmada island, Madhya Pradesh', 22.25, 76.15, 1],
  ['Kedarnath', 'Garhwal Himalaya, Uttarakhand', 30.73, 79.07, 1], ['Bhimashankar', 'Sahyadri hills, Maharashtra', 19.07, 73.54, 1],
  ['Kashi Vishwanath', 'Varanasi, Uttar Pradesh', 25.31, 83.01, 1], ['Trimbakeshwar', 'Nashik, Maharashtra', 19.93, 73.53, 1],
  ['Vaidyanath', 'Deoghar, Jharkhand', 24.49, 86.70, 1], ['Nageshwar', 'Dwarka, Gujarat', 22.34, 69.08, 1],
  ['Rameshwaram', 'Pamban island, Tamil Nadu', 9.29, 79.32, 1], ['Grishneshwar', 'Ellora, Maharashtra', 20.02, 75.17, 1],
];
const MONUMENTS = [
  ['Taj Mahal', 27.17, 78.04], ['Red Fort', 28.66, 77.24], ['Hawa Mahal', 26.92, 75.83], ['Golden Temple', 31.62, 74.88],
  ['Gateway of India', 18.92, 72.83], ['Charminar', 17.36, 78.47], ['Hampi', 15.33, 76.46], ['Konark Sun Temple', 19.89, 86.09], ['Meenakshi Temple', 9.92, 78.12],
  ['Jaisalmer Fort', 26.91, 70.91], ['Kaziranga', 26.58, 93.17], ['Living Root Bridges', 25.25, 91.67], ['Andaman Islands', 11.98, 92.99], ['Pangong Tso', 33.76, 78.66],
  ['Rann of Kutch', 23.85, 69.70], ['Kerala Backwaters', 9.51, 76.36], ['Sundarbans', 22.12, 88.83], ['Dudhsagar Falls', 15.32, 74.31], ['Varkala Cliff', 8.73, 76.71],
  ['Darjeeling Hills', 27.04, 88.26], ['Spiti Valley', 32.2877, 78.0140],
  // the popular North India places (each centre is the real spot, nudged onto dry, fairly level ground)
  ['Shimla', 31.1046, 77.1736], ['McLeod Ganj', 32.2426, 76.3213], ['Kasol', 32.0098, 77.3148], ['Khajjiar', 32.5480, 76.0590], ['Nainital', 29.3912, 79.4554],
  ['Mussoorie', 30.4570, 78.0790], ['Auli', 30.5284, 79.5645], ['Haridwar', 29.9565, 78.1700], ['Gulmarg', 34.0480, 74.3800], ['Dal Lake', 34.0916, 74.8579],
  ['Pahalgam', 34.0160, 75.3180], ['Vaishno Devi', 33.0328, 74.9466], ['Nubra Valley', 34.5500, 77.5620], ['Tso Moriri', 32.9688, 78.2648], ['Prayagraj Sangam', 25.4290, 81.8835],
  // 15 places across India: the South, the West, the Centre, the East and the Northeast
  ['Munnar', 10.0886, 77.0604], ['Ooty', 11.4102, 76.6950], ['Mysuru Palace', 12.3052, 76.6552], ['Kanyakumari', 8.0830, 77.5450], ['Mahabalipuram', 12.6163, 80.1993],
  ['Udaipur', 24.5764, 73.6835], ['Kamshet', 18.7600, 73.5500], ['Mount Abu', 24.5925, 72.7081], ['Ajanta Caves', 20.5513, 75.7040], ['Khajuraho', 24.8523, 79.9199],
  ['Pachmarhi', 22.4674, 78.4346], ['Puri', 19.8048, 85.8180], ['Bodh Gaya', 24.6959, 84.9913], ['Gangtok', 27.3295, 88.6160], ['Tawang', 27.5885, 91.8586],
  ['HITEC City', 17.4504, 78.3810], ['Cyber City Gurugram', 28.4950, 77.0890], ['Electronic City', 12.8452, 77.6602], ['Marina Beach', 13.0500, 80.2824],
  ['Lonavala', 18.7546, 73.4062], ['Coorg', 12.4209, 75.7397], ['Kodaikanal', 10.2327, 77.4866], ['Mahabaleshwar', 17.9237, 73.6586], ['Goa Beaches', 15.5439, 73.7553],
  ['Jog Falls', 14.2232, 74.8124],
  // 13 more: Rajasthan's forts and tigers, heritage wonders, the coast and its lakes, the North-east and the forests
  ['Chittorgarh', 24.8870, 74.6470], ['Kumbhalgarh', 25.1486, 73.5856], ['Ranthambore Fort', 26.0200, 76.4560], ['Sanchi', 23.4793, 77.7398], ['Statue of Unity', 21.8380, 73.7191],
  ['Dholavira Citadel', 23.8873, 70.2135], ['Puducherry', 11.9330, 79.8350], ['Chilika', 19.6660, 85.4410], ['Gokarna', 14.5479, 74.3188], ['Majuli', 26.9500, 94.1700],
  ['Loktak Lake', 24.5050, 93.7750], ['Ziro', 27.5449, 93.8197], ['Jim Corbett', 29.5400, 78.8530],
  // 15 more: legends, rides, statues, bridges and wonders (the bridges' centres sit on a dry bank, the bridge itself is in places.js SITE_BRIDGES)
  ['Bhangarh Fort', 27.0965, 76.2896], ['Agrasen ki Baoli', 28.6262, 77.2247], ['Dumas Beach', 21.0773, 72.7128], ['Wonderla', 12.8342, 77.4007], ['Imagicaa', 18.7790, 73.2983],
  ['EsselWorld', 19.2330, 72.8040], ['Statue of Equality', 17.1675, 78.2606], ['Adiyogi', 10.9726, 76.7380], ['Statue of Belief', 24.9459, 73.8221], ['Howrah Bridge', 22.5851, 88.3556],
  ['Atal Setu', 18.9985, 72.8478], ['Bogibeel Bridge', 27.3852, 94.7784], ['Rock Garden', 30.7525, 76.8078], ['Gol Gumbaz', 16.8300, 75.7360], ['Lepakshi', 13.8048, 77.6090],
];
// ISRO launch sites: name, lat, lon (the pad sits at the centre of each site)
const ISRO = [['Sriharikota', 13.7334, 80.2350], ['Thumba', 8.5370, 76.8740], ['Kulasekarapattinam', 8.3900, 78.0500]];
// worlds you can travel to now: name, lat, lon, spawn x, z
const WORLDS = [
  { name: 'Himachal', sub: 'Billing · Bir · Manali → Ladakh', lat: 32.05, lon: 76.72, place: 'Billing' },
  { name: 'Uttarakhand', sub: 'Rishikesh → Kedarnath → Kailash', lat: 30.09, lon: 78.27, place: 'Rishikesh' },
  { name: 'Kashi', sub: 'Varanasi · the ghats of the Ganga', lat: 25.31, lon: 83.01, kashi: 1 },
];
SITES.forEach(S => { const L = S.home ? [22.0, 79.0] : S.isro ? [ISRO[S.isro - 1][1], ISRO[S.isro - 1][2]] : S.j ? [JYOTIR[S.j - 1][2], JYOTIR[S.j - 1][3]] : [MONUMENTS[S.m][1], MONUMENTS[S.m][2]]; WORLDS.push({ name: S.name, sub: SITE_REG[S.i][1], lat: L[0], lon: L[1], site: S, home: S.home ? 1 : 0 }); });
const HOME_W = WORLDS.findIndex(w => w.home);
function worldSpawn(w) {
  if (w.kashi) return [kashiGX(-5200) - 120, -5200];
  if (w.site && w.site.coast) return [w.site.cx + 350, w.site.cz - 2600];   // on the cliff top: the sea is to the west
  if (w.site) return [w.site.cx - 150, w.site.cz - 2600];
  const p = PLACES.find(q => q.name === w.place); return [p.x, p.z - (w.place === 'Billing' ? 0 : 600)];
}
function worldOf(x, z) { return x < -80000 ? 3 + siteIdx(x, z || 0) : x < -25000 ? 2 : x > 20000 ? 1 : 0; }
function kmBetween(a, b) {   // great-circle distance in km between two {lat, lon}
  const R = 6371, D = Math.PI / 180, dl = (b.lat - a.lat) * D, dn = (b.lon - a.lon) * D;
  const h = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * D) * Math.cos(b.lat * D) * Math.sin(dn / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
// the ghats of Kashi from south to north (z along the river); the ghat yatra visits them in order
const GHATS = [['Assi', -3900], ['Tulsi', -3300], ['Harishchandra', -1900], ['Kedar', -1300], ['Dashashwamedh', 0], ['Manikarnika', 650], ['Panchganga', 1500], ['Raj Ghat', 3700]];
const ghatTop = z => kashiGX(z) - KASHI.hw - 85;   // x of the top step on the city side
// dx: offset from the route centre line
const PLACES = [
  { name: 'Billing', x: 0, z: 40, dx: null },
  { name: 'Bir', x: 150, z: 4500, dx: null },
  // the Himalayan places stand at their true spots on the real ground (valleys.js): pushed below, from VALS
  { name: 'Kashi Vishwanath', z: 450, dx: null, kashi: 1, holy: 1, jyotir: 7, kx: -440 },
  { name: 'Dashashwamedh Ghat', z: 0, dx: null, kashi: 1, kx: -360 },
  { name: 'Assi Ghat', z: -3900, dx: null, kashi: 1, kx: -360 },
  { name: 'Sarnath', z: 8200, dx: null, kashi: 1, kx: -2600 },
  { name: 'Ramnagar Fort', z: -3000, dx: null, kashi: 1, kx: 340 },
];
for (const p of PLACES) if (p.kashi) p.x = kashiGX(p.z) + p.kx;
{ const HOLY = { 'Hadimba Devi Temple': 1, 'Vashisht': 1, 'Rishikesh': 1, 'Ram Jhula': 1, 'Laxman Jhula': 1, 'Devprayag': 1, 'Kedarnath': 1, 'Badrinath': 1, 'Hemkund Sahib': 1, 'Mansarovar': 1 };
  const OWN = { 'Kibber': 1, 'Shanti Stupa': 1 };   // these two are already places on the Spiti and Ladakh circuits (circuits-data.js)
  let at = 2; for (const V of VALS) for (const q of V.places) if (!OWN[q.name]) PLACES.splice(at++, 0, { name: q.name, x: V.gx + q.x, z: V.gz + q.z, dx: null, east: V.e || undefined, holy: HOLY[q.name] || undefined, real: 1 }); }
SITES.forEach(S => PLACES.push({ name: S.name, x: S.cx + (S.m === 3 ? -125 : 0), z: S.cz, dx: null, site: 1, si: S.i, main: 1, holy: S.j || S.m === 3 || S.m === 8 ? 1 : 0, jyotir: S.j, mon: S.m, home: S.home, isro: S.isro }));
PLACES.push({ name: 'Ellora Caves', x: SITES[9].cx - 960, z: SITES[9].cz + 200, dx: null, site: 1, si: 9 });
// the neighbourhood around your home ground: places to walk to, each with its own E action
const HOME_SPOTS = [
  ['Mohalla Mandir', 430, 300, 'ring the bell at ', 'Rang the bell at the mohalla mandir', 1],
  ['Sabzi Mandi', -360, 380, 'buy fresh sabzi at ', 'Bought tomatoes, bhindi and dhaniya for home', 0],
  ['Cricket Maidan', 120, -620, 'hit a six at ', 'Six! Over the boundary at the maidan', 0],
  ['Chai Tapri', -520, -260, 'have cutting chai at ', 'Cutting chai and a samosa at the tapri', 0],
  ['Old Banyan', 800, -180, 'sit under ', 'Rested in the shade of the old banyan', 0],
];
{ const S = SITES.find(s => s.home); HOME_SPOTS.forEach(h => PLACES.push({ name: h[0], x: S.cx + h[1], z: S.cz + h[2], dx: null, site: 1, si: S.i, holy: h[5], act: h[3], done: h[4] })); }
// your city's own landmarks around the home ground (added once your home is known): [name, dx, dz, kind, E verb, award]
const CITY_MARKS = {
  Hyderabad: [
    ['Charminar · Old City', -1300, 900, 'charminar', 'walk under the arches of ', 'Irani chai and Osmania biscuits under the Charminar'],
    ['Golconda Fort', 1500, -1200, 'fort', 'clap at the gate of ', 'Your clap echoed up to the Bala Hisar'],
    ['Birla Mandir', -1100, -1300, 'birla', 'take darshan at ', 'Darshan at the white marble Birla Mandir'],
    ['Hussain Sagar Buddha', 150, 1750, 'buddha', 'greet the Buddha at ', 'The monolithic Buddha watches over Hussain Sagar'],
    ['Cyber Towers', 1300, 1400, 'cyber', 'visit ', 'HITEC City: where the IT boom of Hyderabad began'],
  ],
};
CITY_MARKS.Secunderabad = CITY_MARKS.Hyderabad;
let homeCityKey = '';
function homeCityPlaces(city) {   // add your city's landmarks as places near the home ground (once)
  const key = Object.keys(CITY_MARKS).find(k => new RegExp(k, 'i').test(city || ''));
  if (!key || homeCityKey) return; homeCityKey = key;
  const S = SITES.find(s => s.home);
  CITY_MARKS[key].forEach(h => PLACES.push({ name: h[0], x: S.cx + h[1], z: S.cz + h[2], dx: null, site: 1, si: S.i, holy: h[3] === 'birla' ? 1 : 0, act: h[4], done: h[5], city: h[3] }));
}
PLACES.find(p => p.name === 'Kedarnath').jyotir = 5;
for (const p of PLACES) if (p.dx !== null) p.x = (p.east ? eastX(p.z) : routeX(p.z)) + p.dx;
function regionAt(z, x) {
  if (x < -80000) return SITE_REGION0 + siteIdx(x, z);
  if (x < -25000) return KASHI_REGION;
  const e = x > 20000 ? 1 : 0;
  let best = -1;
  for (let i = 0; i < REGIONS.length; i++) if (!REGIONS[i].kashi && !REGIONS[i].site && (REGIONS[i].east || 0) === e && z >= REGIONS[i].z0) best = i;
  return best;
}
function placeNear(x, z, rad) {
  let best = -1, bd = rad;   // the nearest; the places of a circuit stand close together, so each counts only from 450 m
  for (let i = 0; i < PLACES.length; i++) { const p = PLACES[i], d = Math.hypot(p.x - x, p.z - z); if (d < bd && (!p.stop || d < 450)) { bd = d; best = i; } }
  return best;
}

// journal lines, one per place (written for the game; heights are the in-game ones)
const PLACE_NOTES = {
  'Sriharikota': 'India\'s spaceport: the Satish Dhawan Space Centre on a sandy island between Pulicat Lake and the Bay of Bengal. PSLV, GSLV and LVM3 launch from its two pads.',
  'Thumba': 'Where India\'s space programme began: a Nike-Apache sounding rocket rose from this fishing village near Thiruvananthapuram on 21 November 1963.',
  'Kulasekarapattinam': 'ISRO\'s new spaceport on the Tamil Nadu coast, built for small rockets (SSLV) that fly south over the sea.',
  'Charminar · Old City': 'The four-minaret gateway of 1591 at the heart of old Hyderabad, ringed by the bangle bazaar of Laad Bazaar.',
  'Golconda Fort': 'The Qutb Shahi fortress on a granite hill, famous for its acoustics and once for the diamonds of Golconda.',
  'Birla Mandir': 'A white marble Venkateswara temple on Naubath Pahad, looking over the city and Hussain Sagar.',
  'Hussain Sagar Buddha': 'A monolithic granite Buddha, 18 m tall, standing on the Rock of Gibraltar in the middle of Hussain Sagar lake.',
  'Cyber Towers': 'The curving glass tower of HITEC City, opened in 1998, where Hyderabad\'s IT boom began.',
  'Mohalla Mandir': 'The little temple at the end of your lane, with a brass bell everyone rings on the way to work.',
  'Sabzi Mandi': 'The vegetable market: heaps of tomatoes, bhindi and coriander, and vendors calling out the prices.',
  'Cricket Maidan': 'The dusty ground where the whole mohalla plays cricket every evening and Sunday morning.',
  'Chai Tapri': 'A roadside tea stall with cutting chai, samosas and the day\'s gossip.',
  'Old Banyan': 'A huge old banyan tree with hanging roots, the coolest shade in the neighbourhood.',
  'Home ground': 'Your own launch hill near home: the house with the tiled roof, a windsock on the ridge, and every yatra starts here.',
  'Billing': 'The take-off meadow high above the Kangra valley, one of the great paragliding sites of the world.',
  'Bir': 'Tea gardens, Tibetan monasteries and the landing field where every Billing flight ends.',
  'Manali': 'Apple orchards and deodar forest where the Beas river comes down from the snows.',
  'Solang Valley': 'A side valley 14 km up from Manali, its meadows climbing from about 2,500 m towards the Beas Kund glaciers: gliders in summer, skiers and the ropeway in winter.',
  'Hadimba Devi Temple': 'A wooden pagoda temple of 1553 in the deodar forest above Manali, raised over a rock where the goddess Hidimba is said to have meditated.',
  'Vashisht': 'A stone-and-timber village across the Beas from Manali, with hot sulphur springs and the temple of the sage Vashistha.',
  'Kunzum La': 'The pass between Lahaul and Spiti at about 4,550 m, its top marked by a white stupa and prayer flags.',
  'Leh Palace': 'Nine storeys of stone, timber and mud brick raised by King Sengge Namgyal in the 17th century above the old town.',
  'Ram Jhula': 'The long iron footbridge across the Ganga between Swargashram and Sivananda Nagar.',
  'Laxman Jhula': 'The iron suspension bridge of 1929, hung where Lakshmana is said to have crossed the Ganga on a rope of jute.',
  'Shivpuri': 'The start of the rafting run: about 16 km of white water down the Ganga to Rishikesh.',
  'Gaurikund': 'The end of the road below Kedarnath, with its hot spring and the temple of Gauri; the trek up starts here.',
  'Mana': 'The last village on the road before Tibet, a few km above Badrinath, near Vyas Gufa and the stone bridge of Bhim Pul.',
  'Valley of Flowers': 'A high glacial valley that fills with flowers in July and August; a national park and, with Nanda Devi, a World Heritage Site.',
  'Hemkund Sahib': 'The gurdwara of Guru Gobind Singh by a glacial lake ringed with peaks, open only in summer.',
  'Kala Patthar': 'A dark rocky hump above Gorak Shep at about 5,600 m: the classic place to see the summit of Everest.',
  'Rohtang La': 'The high pass between the green Kullu side and the dry valleys of Lahaul.',
  'Chandra Taal': 'The Moon Lake: a crescent of clear water in a high meadow.',
  'Kaza': 'The main town of Spiti, in a valley of eroded cliffs and wide gravel riverbeds.',
  'Key Monastery': 'A thousand-year-old gompa stacked on a hill like a fortress above the Spiti river.',
  'Leh': 'The old capital of Ladakh, its palace and stupas overlooking the Indus valley.',
  'Pangong Tso': 'A long lake that changes from turquoise to deep blue as the light moves.',
  'Rishikesh': 'Where the Ganga leaves the hills: ghats, temples, ashrams and swaying bridges.',
  'Devprayag': 'The meeting of the Alaknanda and Bhagirathi; from here the river is called Ganga.',
  'Kedarnath': 'The stone temple of Shiva at the head of the Mandakini, one of the twelve Jyotirlingas.',
  'Badrinath': 'The bright temple of Vishnu between the Nar and Narayan peaks.',
  'Mansarovar': 'The sacred lake below Kailash, holy to Hindus, Buddhists, Jains and Bon.',
  'Mount Kailash': 'Abode of Lord Shiva. Pilgrims walk around it; no one climbs it.',
  'Everest Base Camp': 'Tents, prayer flags and the Khumbu icefall: the start of the climb.',
  'Mount Everest': 'Sagarmatha, Chomolungma: the highest point on Earth.',
  'Kashi Vishwanath': 'The golden-spired temple of Shiva, Lord of the Universe: the seventh Jyotirlinga, now opened to the Ganga by a wide stone corridor.',
  'Dashashwamedh Ghat': 'The busiest ghat in Kashi, where priests offer the Ganga aarti with great brass lamps every evening.',
  'Assi Ghat': 'The southern end of the ghats, where the Assi stream meets the Ganga; morning ragas and yoga at sunrise.',
  'Sarnath': 'The deer park where the Buddha gave his first sermon; the great Dhamek Stupa still stands here.',
  'Somnath': 'The first Jyotirlinga, on the shore of the Arabian Sea: destroyed and rebuilt many times, raised again in 1951 in the Chalukya style.',
  'Mallikarjuna': 'Shiva and Parvati together on the Srisailam hill, in a fortified Dravidian court above the Krishna gorge.',
  'Mahakaleshwar': 'Mahakal of Ujjain, the only south-facing Jyotirlinga, famous for the Bhasma aarti before dawn.',
  'Omkareshwar': 'On an island in the Narmada said to be shaped like the sacred syllable Om.',
  'Bhimashankar': 'Deep in the Sahyadri forest, home of the Malabar giant squirrel, where the Bhima river is born.',
  'Trimbakeshwar': 'A black stone temple below Brahmagiri hill, where the Godavari begins; its linga has three faces.',
  'Vaidyanath': 'Baba Dham at Deoghar, crowned with five tridents; pilgrims carry Ganga water here on foot in the month of Shravan.',
  'Nageshwar': 'Near Dwarka on the Gulf of Kutch, where a great seated Shiva watches over the temple.',
  'Rameshwaram': 'On Pamban island between two seas: the longest temple corridors in India and twenty-two holy wells.',
  'Grishneshwar': 'The last of the twelve, in red basalt beside the rock-cut caves of Ellora.',
  'Taj Mahal': 'The white marble tomb Shah Jahan raised for Mumtaz Mahal on the Yamuna at Agra, finished around 1653.',
  'Red Fort': 'Lal Qila, the red sandstone palace-fort of Shahjahanabad, where the national flag is raised every Independence Day.',
  'Hawa Mahal': 'The Palace of Winds: a pink honeycomb of 953 latticed windows built so the royal women could watch the street unseen.',
  'Golden Temple': 'Harmandir Sahib, its gilded sanctum in the Amrit Sarovar; the langar here feeds tens of thousands every day.',
  'Gateway of India': 'The basalt arch on the Apollo Bunder waterfront, facing the Arabian Sea; ferries leave here for Elephanta.',
  'Charminar': 'The four-minaret gateway of 1591 at the heart of old Hyderabad, ringed by the bangle stalls of Laad Bazaar.',
  'Hampi': 'Vijayanagara, a capital of temples and markets among giant granite boulders on the Tungabhadra.',
  'Konark Sun Temple': 'The Sun god\'s chariot in stone on the Odisha coast: twenty-four carved wheels that also tell the time, and seven horses.',
  'Meenakshi Temple': 'The temple of Meenakshi and Sundareswarar at Madurai, its fourteen gopurams covered in thousands of painted figures.',
  'Jaisalmer Fort': 'The Golden Fort, a living city of yellow sandstone rising from the Thar desert.',
  'Kaziranga': 'Tall elephant grass on the Brahmaputra floodplain, where two-thirds of the world\'s one-horned rhinos live.',
  'Living Root Bridges': 'Khasi villagers guide the roots of rubber fig trees across the streams, growing bridges that last centuries.',
  'Andaman Islands': 'Radhanagar beach on Havelock, white sand and turquoise water edged by tall rainforest.',
  'Pangong Tso': 'A long high lake at 4,250 m in Ladakh, blue to green to grey as the light changes.',
  'Rann of Kutch': 'The Great Rann, a salt marsh so wide and white it glows under the full moon; bhunga huts and the Rann Utsav tents at Dhordo.',
  'Kerala Backwaters': 'Punnamada lake at Alappuzha: palm-lined canals, paddy fields below the water level and kettuvallam houseboats.',
  'Sundarbans': 'The largest mangrove forest on earth, where the Ganga meets the sea and tigers swim between the islands.',
  'Varkala Cliff': 'Red laterite cliffs straight over the Arabian Sea, cafés along the top and Papanasam beach below; in winter pilots soar the face on the afternoon sea breeze.',
  'Darjeeling Hills': 'A hill town on a ridge at about 2,050 m, tea gardens falling away on every side and the toy train spiralling round the Batasia Loop.',
  'Spiti Valley': 'A high cold desert in Himachal at about 3,800 m: bare brown mountains, barley fields and Key monastery on its hill; at night, the Milky Way.',
  'Shimla': 'The summer capital of British India, strung along a ridge at about 2,200 m: Christ Church on the Ridge, the Mall below it, Jakhoo hill above.',
  'McLeod Ganj': 'Little Lhasa above Dharamshala: the Dalai Lama\'s temple, prayer wheels and momos, with the Dhauladhar snows right behind.',
  'Kasol': 'A village of cafés and pine woods on the Parvati river, the start of treks to Kheerganga and Malana.',
  'Khajjiar': 'A green saucer of meadow round a small lake, ringed by deodars near Dalhousie: the mini Switzerland of India.',
  'Nainital': 'The lake town of Kumaon: the Mall along Naini lake, sailing boats on the water, the Naina Devi temple on the shore.',
  'Mussoorie': 'The queen of the hills on its ridge over the Doon valley, with Landour above and the snows to the north.',
  'Auli': 'Ski slopes and meadows above Joshimath, with Nanda Devi across the valley and a long ropeway up from the town.',
  'Haridwar': 'Where the Ganga leaves the mountains: Har Ki Pauri, the evening aarti, and lamps floating down the river.',
  'Gulmarg': 'The meadow of flowers: a golf course in summer, India\'s best-known ski slopes in winter, and the gondola up Apharwat.',
  'Dal Lake': 'Srinagar\'s lake of houseboats and shikaras, floating gardens and Mughal terraces, under the Zabarwan hills.',
  'Pahalgam': 'The valley of shepherds on the Lidder river, among pines and meadows, the base of the Amarnath Yatra.',
  'Vaishno Devi': 'The holy cave of the Mother on the Trikuta hills, at the top of the long yatra path from Katra.',
  'Nubra Valley': 'A wide high valley over Khardung La: Diskit\'s great Buddha, sand dunes and two-humped camels by the Shyok.',
  'Tso Moriri': 'A long, still lake at about 4,522 m in the Changthang, with Korzok and its monastery on the shore and geese on the water.',
  'Prayagraj Sangam': 'The Triveni Sangam, where the muddy Ganga meets the green Yamuna: boats, bathers and the tents of the Kumbh.',
  'Munnar': 'Tea gardens roll over every hill where three mountain streams meet; Anamudi, the highest peak in South India, rises to the north.',
  'Ooty': 'The blue Nilgiri hills round a lake, the Botanical Garden, and the little blue train that climbs up on its rack from Mettupalayam.',
  'Mysuru Palace': 'The Wodeyars\' palace of grey granite and pink domes, lit by tens of thousands of bulbs on Sunday nights and through Dasara.',
  'Kanyakumari': 'The very tip of India: the sun rises and sets over the sea, and the Vivekananda memorial stands on its rock offshore.',
  'Mahabalipuram': 'The Pallava port: the Shore Temple facing the Bay of Bengal, the five rathas and a whole hillside carved with gods and elephants.',
  'Udaipur': 'Palaces on the water: the City Palace along Lake Pichola, the Lake Palace on its island, the Aravallis all round.',
  'Kamshet': 'Grassy ridges over the Pawna and Indrayani valleys, where India learns to paraglide from October to May.',
  'Mount Abu': 'A green plateau high over the desert, with Nakki Lake in the middle and the marble Dilwara temples among the trees.',
  'Ajanta Caves': 'Thirty caves cut into the cliff of a horseshoe bend of the Waghur, their walls painted with the life of the Buddha.',
  'Khajuraho': 'Sandstone temples carved from plinth to spire, their towers rising one behind another like the peaks of a range.',
  'Pachmarhi': 'A plateau of sal forest, waterfalls and sandstone gorges high in the Satpuras, with painted rock shelters in its cliffs.',
  'Puri': 'The great white spire of Jagannath over the town, the wide Bada Danda for the chariots, and the long beach of the Bay of Bengal.',
  'Bodh Gaya': 'The Mahabodhi temple and the Bodhi tree, with monasteries of every Buddhist country of Asia around them.',
  'Gangtok': 'Sikkim\'s capital stacked along its ridge, prayer flags everywhere and Kangchenjunga white across the valleys on a clear morning.',
  'Tawang': 'The largest monastery in India on its spur at 3,000 m, high in the eastern Himalaya near Bhutan and Tibet.',
  'HITEC City': 'Hyderabad\'s tech city in Madhapur: the curved Cyber Towers, glass offices all round, and the cable bridge over Durgam Cheruvu to the south.',
  'Cyber City Gurugram': 'A cluster of glass towers on the edge of Delhi, the Rapid Metro looping between them on its elevated track.',
  'Electronic City': 'One of India\'s first electronics parks, on the Hosur Road south of Bengaluru, with the long elevated expressway running in from the city.',
  'Marina Beach': 'Chennai\'s great beach on the Bay of Bengal: a wide strip of sand, the lighthouse, food stalls and fishing boats on the shore.',
  'Lonavala': 'A Sahyadri hill town between Mumbai and Pune, green and full of waterfalls in the monsoon, famous for its chikki.',
  'Coorg': 'Kodagu\'s misty hills round Madikeri: coffee under tall shade trees, pepper vines and the view from Raja\'s Seat.',
  'Kodaikanal': 'A hill station of the Palani Hills at about 2,100 m, round a star-shaped lake among eucalyptus and pine.',
  'Mahabaleshwar': 'A laterite plateau high in the Sahyadri where five rivers rise, with strawberry fields and cliffs falling to the Konkan.',
  'Goa Beaches': 'The sands of Calangute in North Goa: palm-fringed beach shacks, fishing canoes and old Portuguese forts along the coast.',
  'Jog Falls': 'The Sharavathi drops about 253 m into its gorge in four streams, Raja, Rani, Roarer and Rocket, fullest in the monsoon.',
  'Chittorgarh': 'The vast fort of Mewar along a hill 180 m over the plain, with the nine-storey Tower of Victory, palaces, tanks and temples inside its walls.',
  'Kumbhalgarh': 'Rana Kumbha\'s fort high in the Aravallis, its wall running for about 36 km over the hills; Maharana Pratap was born here.',
  'Ranthambore Fort': 'A thousand-year-old fort on a rock in the middle of Ranthambore\'s forest, where tigers walk past ruined pavilions by the lakes.',
  'Sanchi': 'The Great Stupa on its hilltop, begun by the emperor Ashoka, with four stone gateways carved with stories of the Buddha.',
  'Statue of Unity': 'Sardar Vallabhbhai Patel, 182 m tall, the tallest statue in the world, on an island in the Narmada below the Sardar Sarovar dam.',
  'Dholavira Citadel': 'A city of the Harappans on an island in the Rann of Kutch, with stone reservoirs and a castle, about 4,500 years old.',
  'Puducherry': 'The old French town by the Bay of Bengal: yellow houses with white shutters, bougainvillea, and the long Promenade on the sea.',
  'Chilika': 'Satapada, where Chilika, Asia\'s largest brackish lagoon, opens toward the sea, and boats go out to watch the Irrawaddy dolphins.',
  'Gokarna': 'A temple town on the Karnataka coast with the Atmalinga of Shiva, and beaches below the cliffs, Om Beach the best known.',
  'Majuli': 'A great island in the Brahmaputra, home of the satras where monks keep alive Sankardeva\'s dance, music and mask making.',
  'Loktak Lake': 'Manipur\'s great lake, covered with phumdis, floating islands of plants, on which stands the only floating national park in the world.',
  'Ziro': 'A wide valley of rice fields and pine groves, home of the Apatani people, who raise fish in their flooded paddies.',
  'Jim Corbett': 'India\'s first national park, founded in 1936: sal forest and grassland along the Ramganga, with tigers and wild elephants.',
  'Bhangarh Fort': 'A town of the 1570s in the Aravalli hills, left in ruins: bazaars, temples and a palace climbing the slope. Its legends of a curse made it India\'s most famous "haunted" fort.',
  'Agrasen ki Baoli': 'A stepwell about 60 m long in the heart of New Delhi, with over a hundred steps down between walls of arches to the water at the bottom.',
  'Dumas Beach': 'Surat\'s beach on the Arabian Sea, with dark sand, casuarina trees, and stalls frying tomato bhajiya; its ghost stories make it famous too.',
  'Wonderla': 'An amusement park near Bengaluru with roller coasters, a giant wheel, water slides and a wave pool.',
  'Imagicaa': 'A theme park at Khopoli, below the cliffs of the Sahyadris on the Mumbai-Pune road, with a castle gate, coasters and water rides.',
  'EsselWorld': 'One of India\'s oldest big amusement parks, opened in 1989 at Gorai, across the creek from Mumbai, next to the golden Vipassana Pagoda.',
  'Statue of Equality': 'The saint Ramanuja, seated, 216 ft with his base, at Muchintal near Hyderabad, ringed by 108 little shrines.',
  'Adiyogi': 'The black steel face of Shiva as Adiyogi, the first yogi, 112 ft tall, at the foot of the Velliangiri hills near Coimbatore.',
  'Statue of Belief': 'Shiva, 369 ft tall, on Ganesh Tekri above the temple town of Nathdwara, visible from far across the Aravalli hills.',
  'Howrah Bridge': 'The great steel cantilever over the Hooghly, opened in 1943, joining Howrah to Kolkata; one of the busiest bridges in the world.',
  'Atal Setu': 'India\'s longest sea bridge, 21.8 km from Sewri across Mumbai harbour to Chirle, opened in January 2024.',
  'Bogibeel Bridge': 'India\'s longest rail-and-road bridge, 4.94 km across the Brahmaputra near Dibrugarh, with trains below and cars on top.',
  'Rock Garden': 'A garden of thousands of figures and walls made from broken pots, tiles, bangles and waste by Nek Chand, a road inspector, in Chandigarh.',
  'Gol Gumbaz': 'The tomb of the sultan Mohammed Adil Shah in Vijayapura, finished in 1656, under one of the largest domes in the world.',
  'Lepakshi': 'A Vijayanagara temple of the 1530s with painted ceilings and a pillar that hangs without touching the floor, near a giant stone Nandi.',
  'Dudhsagar Falls': 'The Mandovi pours over the Western Ghats in four white tiers, and the railway crosses right in front of it.',
  'Ellora Caves': 'Thirty-four caves cut into the cliff by Buddhists, Hindus and Jains; Kailasa is carved from a single rock.',
  'Ramnagar Fort': 'The sandstone fort of the Maharajas of Banaras on the quiet east bank of the river.',
};
