// ---- more temples you can go into (mandir.js has the rooms, the visit and the first forms). Here: the great temples of Vishnu,
// Krishna, the Devi, Murugan, Hanuman, the Jinas and Sai Baba. The murtis are soft shapes from tools/deities.js, each holding only
// what that deity is really shown with. The facts were checked at the src of each entry; where sources differ the game says
// only what they agree on. bless: the blessing given there (aadar.js). ----
Object.assign(MANDIR, {
  'Meenakshi Temple': { f: 'meena', s: 'dravida', who: 'Meenakshi, the warrior queen of Madurai, with a parrot and a lotus', o: 'Offer jasmine and a lotus', t: ['Her form is of green stone.', 'Every night Sundareswarar, who is Shiva, is carried in a palanquin to Meenakshi\'s chamber.'], src: 'Incredible India, Wikipedia' },
  'Tirumala Temple': { f: 'venkata', s: 'dravida', gold: 1, bless: 'shatari', who: 'Venkateswara, Vishnu on the seven hills', o: 'Offer tulsi and flowers', prasad: 'Receive the Tirupati laddu', t: ['The laddu has been offered here for some 300 years. It is made in the temple kitchen, the Potu, and has its own GI tag.', 'Many people offer their hair: a way of giving up pride.'], src: 'TTD News, Wikipedia' },
  'Padmanabhaswamy Temple': { f: 'ananta', s: 'dravida', wide: 1, bless: 'chandan', who: 'Padmanabha: Vishnu at rest on the serpent Ananta', o: 'Offer tulsi and flowers', t: ['The form is 18 feet long, so you see it through three doors: the head and the hand, the middle with the lotus, and the feet.', 'It is made with 12,008 salagrama stones. Men come in a mundu, without a shirt.'], src: 'Kerala Tourism, Wikipedia' },
  'Dwarkadhish Temple': { f: 'vishnu', s: 'nagara', bless: 'chandan', who: 'Dwarkadhish: Krishna, king of Dwarka, with four arms', o: 'Offer tulsi and flowers', t: ['Also called the Jagat Mandir: five storeys on 72 pillars.', 'The great flag on the spire is changed several times every day, each time with a procession.'], src: 'Gujarat Tourism, Wikipedia' },
  'Prem Mandir Vrindavan': { f: 'radhakrishna', s: 'marble', bless: 'chandan', who: 'Radha and Krishna', o: 'Offer flowers and tulsi', t: ['Built of Italian marble and opened in February 2012; Kripalu Maharaj founded it.', 'Prem Mandir means the temple of love.'], src: 'Wikipedia' },
  'Nathdwara': { f: 'shrinath', s: 'nagara', bless: 'chandan', who: 'Shrinathji: Krishna lifting Govardhan hill with his left hand', o: 'Offer flowers and tulsi', t: ['The temple is called a haveli, a mansion, because Krishna lives here as a child of the house.', 'There are eight darshans a day, from waking him to putting him to bed.'], src: 'Rajasthan Tourism, Wikipedia' },
  'Shrinathji Haveli': { f: 'shrinath', s: 'nagara', bless: 'chandan', who: 'Shrinathji: Krishna lifting Govardhan hill with his left hand', o: 'Offer flowers and tulsi', t: ['The temple is called a haveli, a mansion, because Krishna lives here as a child of the house.', 'There are eight darshans a day, from waking him to putting him to bed.'], src: 'Rajasthan Tourism, Wikipedia' },
  'Badrinath': { f: 'badri', s: 'hill', cold: 1, bless: 'chandan', who: 'Badrinarayan: Vishnu in meditation, in black stone', o: 'Offer tulsi and flowers', t: ['He sits in padmasana, as a yogi sits, under a canopy of gold.', 'Pilgrims bathe in the hot water of the Tapt Kund first. Snow closes the temple in winter; the lamp is left burning.'], src: 'Uttarakhand Tourism, Wikipedia' },
  'Alagar Kovil': { f: 'vishnu', s: 'dravida', bless: 'shatari', who: 'Kallalagar: Vishnu in the hills near Madurai', o: 'Offer tulsi and flowers', t: ['In the Chithirai festival he rides a horse into the river Vaigai, at the time of Meenakshi\'s wedding.'], src: 'Tamil Nadu Tourism, Wikipedia' },
  'Chilkur Balaji Temple': { f: 'venkata', s: 'dravida', bless: 'shatari', who: 'Chilkur Balaji: Venkateswara', o: 'Offer tulsi and flowers', t: ['People walk round 11 times with a wish, and come back to walk round 108 times when it is granted.', 'There is no hundi: the temple takes no money. Many ask for a visa, so it is called Visa Balaji.'], src: 'Telangana Tourism, Wikipedia' },
  'Ambalappuzha Temple': { f: 'sarathi', s: 'dravida', bless: 'chandan', who: 'Krishna as Parthasarathi, Arjuna\'s charioteer, with a whip and a conch', o: 'Offer tulsi and flowers', prasad: 'Receive the sweet milk payasam (palpayasam)', t: ['The story: Krishna won a game of chess against a king and asked for rice, one grain on the first square, twice as many on each next one. There was never enough, so payasam is served here instead.'], src: 'Kerala Tourism, Wikipedia' },
  'Palani Murugan Temple': { f: 'palani', s: 'dravida', bless: 'vibhuti', who: 'Dandayudhapani: Murugan with only a staff and a loincloth', o: 'Offer flowers', prasad: 'Receive panchamirtham', t: ['One of the six abodes of Murugan. The form is said to be of nine substances, made by the sage Bogar.', 'Panchamirtham is banana, jaggery, ghee, honey and cardamom, with no water at all. It has had its own GI tag since 2019.'], src: 'PIB, Tamil Nadu Tourism, Wikipedia' },
  'Tiruchendur Temple': { f: 'murugan', s: 'dravida', bless: 'vibhuti', who: 'Murugan with the vel, his spear', o: 'Offer flowers', t: ['The only one of his six abodes that stands by the sea.', 'The sacred ash is given in a panneer leaf. Near the shore the Nazhi Kinaru well has sweet water.'], src: 'Tamil Nadu Tourism, Wikipedia' },
  'Chamundeshwari Temple': { f: 'durga', s: 'dravida', who: 'Chamundeshwari, the Devi with eight arms, who defeated Mahishasura', o: 'Offer red flowers', t: ['A thousand steps climb the hill, and a great Nandi carved in 1659 waits on the way.', 'Mysuru is said to be named after Mahishasura, whom she defeated here.'], src: 'Karnataka Tourism, Wikipedia' },
  'Kumari Amman Temple': { f: 'devi', s: 'dravida', who: 'Devi Kanya Kumari, the goddess as a young girl', o: 'Offer flowers', t: ['Her diamond nose ring is said to shine so brightly that sailors took it for a lighthouse.', 'The eastern door, toward the sea, is opened only on special days.'], src: 'Incredible India, Tamil Nadu Tourism' },
  'Dakshineswar Kali Temple': { f: 'kali', s: 'nagara', who: 'Bhavatarini, a form of Kali, the mother who carries us across', o: 'Offer red hibiscus', t: ['Rani Rashmoni built the temple with its nine spires; the image was installed on 31 May 1855.', 'Sri Ramakrishna was a priest here.'], src: 'West Bengal Tourism, Wikipedia' },
  'Karni Mata Temple': { f: 'karni', s: 'marble', rats: 1, who: 'Karni Mata, with a trident and a silver crown', o: 'Offer milk and sweets', t: ['Some 20,000 rats live here. They are called kaba and are loved as her children, so shuffle your feet and hurt none.', 'To see a white one is thought very lucky.'], src: 'Incredible India, Wikipedia' },
  'Hadimba Devi Temple': { f: 'hadimba', s: 'hill', who: 'Hadimba Devi', o: 'Offer flowers', t: ['No statue stands here: a great rock, and the footprint of the goddess, are worshipped.', 'Maharaja Bahadur Singh built this wooden temple among the cedars in 1553.'], src: 'Himachal Tourism, Wikipedia' },
  'Jakhoo Temple': { f: 'hanuman', s: 'hill', bless: 'sindoor', who: 'Hanuman', o: 'Offer flowers', t: ['On the highest hill of Shimla, about 2,455 m up, with a 108-foot Hanuman outside.', 'The monkeys here are bold: keep your food and glasses out of sight.'], src: 'Himachal Tourism, Wikipedia' },
  'Bade Hanuman Temple': { f: 'lethan', s: 'nagara', wide: 1, bless: 'sindoor', who: 'Hanuman lying down, about 20 feet long', o: 'Offer flowers', t: ['He lies below the level of the ground, near the meeting of the rivers.', 'In the monsoon the Ganga rises up to him, as if to touch his feet.'], src: 'UP Tourism, Wikipedia' },
  'Kainchi Dham': { f: 'hanuman', s: 'marble', bless: 'sindoor', who: 'Hanuman, in the ashram of Neem Karoli Baba', o: 'Offer flowers', t: ['Every year on 15 June great crowds come for the founding day, and all are fed.'], src: 'Incredible India' },
  'Shirdi Sai Baba Temple': { f: 'sai', s: 'marble', bless: 'udi', who: 'Sai Baba of Shirdi, over his samadhi', o: 'Offer flowers', t: ['The statue is of Italian marble, by the sculptor Balaji Vasant Talim, installed in 1954.', 'People of every faith come here. The fire he lit, the dhuni, has been kept burning.'], src: 'Maharashtra Tourism, Wikipedia' },
  'Tambdi Surla Temple': { f: 'linga', s: 'rock', small: 1, who: 'Shiva at Tambdi Surla', t: ['The oldest temple in Goa, of black basalt, from the 12th to 13th century. Deep in the forest, it survived.'], src: 'Goa Tourism' },
  'Mangeshi Temple': { f: 'linga', s: 'marble', small: 1, who: 'Shiva as Manguesh', t: ['In 1560 devotees carried the lingam here from Kushasthali, now Cortalim, to keep it safe.'], src: 'Goa government, Wikipedia' },
  'Mangueshi Temple': { f: 'linga', s: 'marble', small: 1, who: 'Shiva as Manguesh', t: ['In 1560 devotees carried the lingam here from Kushasthali, now Cortalim, to keep it safe.'], src: 'Goa government, Wikipedia' },
  'Dilwara Temples': { f: 'jina', s: 'marble', who: 'Adinath, the first Tirthankara, in meditation', t: ['The Vimal Vasahi, all of carved white marble, was built in 1031.', 'Nothing made of leather may be brought in, and photos are not allowed.'], src: 'Rajasthan Tourism, Wikipedia' },
  'Ranakpur Jain Temple': { f: 'jina', four: 1, s: 'marble', who: 'Adinath with four faces, one to each direction (Chaumukha)', t: ['It is said to have 1,444 marble pillars, no two carved alike.', 'Dharna Shah built it in the 15th century. Nothing made of leather may be brought in.'], src: 'Rajasthan Tourism, Wikipedia' },
});

// the murtis: m model · s scale · y height of the pedestal · c the stone · cam as in MD_CAM · at: several side by side [model, x, s, c]
const MF_BLACK = [0.1, 0.1, 0.115], MF_MARBLE = [0.95, 0.93, 0.89];
const MD_FORM = {
  meena: { m: 'meena', s: 1.2, y: 0.5, c: [0.12, 0.42, 0.26] }, devi: { m: 'devi', s: 1.15, y: 0.5, c: [0.16, 0.15, 0.17] }, karni: { m: 'karni', s: 0.95, y: 0.6, c: [0.72, 0.45, 0.28] }, durga: { m: 'durga', s: 1.2, y: 0.5, c: [0.95, 0.72, 0.28] }, kali: { m: 'kali', s: 1.0, y: 0.6, c: [0.09, 0.09, 0.115] },
  vishnu: { m: 'vishnu', s: 1.2, y: 0.5, c: MF_BLACK }, venkata: { m: 'venkata', s: 1.4, y: 0.35, c: MF_BLACK }, sarathi: { m: 'sarathi', s: 1.1, y: 0.5, c: MF_BLACK }, shrinath: { m: 'shrinath', s: 1.15, y: 0.45, c: MF_BLACK },
  radhakrishna: { at: [['krishna', -0.5, 1.15, MF_MARBLE], ['radha', 0.5, 1.1, MF_MARBLE]], y: 0.5 },
  palani: { m: 'palani', s: 1.15, y: 0.5, c: [0.3, 0.25, 0.2] }, murugan: { m: 'murugan', s: 1.2, y: 0.5, c: [0.3, 0.29, 0.28] }, hanuman: { m: 'hanuman', s: 1.2, y: 0.5, c: [0.95, 0.42, 0.1] },
  badri: { m: 'badri', s: 0.95, y: 0.95, c: MF_BLACK }, jina: { m: 'jina', s: 1.5, y: 0.7, c: MF_MARBLE }, sai: { m: 'sai', s: 1.15, y: 0.8, c: [0.94, 0.9, 0.84] },
  ananta: { m: 'ananta', s: 1.9, y: 0.45, c: [0.17, 0.17, 0.18], cam: [4.2, 1.85, 1.15] }, lethan: { m: 'lethan', s: 1.9, y: 0.35, c: [0.95, 0.42, 0.1], cam: [3.0, 3.1, 0.6] }, hadimba: { y: 0, cam: [2.2, 1.9, 0.5] },
};
for (const f in MD_FORM) { const F = MD_FORM[f]; MD_CAM[f] = F.cam || [f === 'venkata' ? 3.1 : 2.8, F.y + 1.25, F.y + (f === 'badri' ? 0.5 : f === 'jina' || f === 'sai' ? 0.75 : 0.85)]; }

// the murti on its pedestal, under an arch of metal (prabhavali), with a canopy over it
function mdMurti(D, x, y, z, time, k) {
  const F = MD_FORM[D.f], C = MD_STYLE[D.s] || MD_STYLE.nagara, metal = D.f === 'jina' || D.s === 'marble' ? [0.95, 0.76, 0.34] : C.frame, P = Math.PI;
  const mar = (n, cx, cy, cz, w, dr) => { for (let i = 0; i < n; i++) { const a = i / (n - 1) * P; orbAt(k++, cx - Math.cos(a) * w, cy - Math.sin(a) * dr, cz, 0.06, 4, i % 2 ? [1, 0.55, 0.05] : [1, 0.82, 0.1], 0.35); } };
  const ped = (w, d, h, c) => { mdlDyn('plate', x, y + h, z, 0, 0, 0, c.map(v => v * 0.8), [w, h / 0.6, d]); mdlDyn('plate', x, y + h, z, 0, 0, 0, c, [w + 0.12, 0.1, d + 0.12]); };
  if (D.f === 'hadimba') {   // a great rock, and the footprint on a slab before it
    for (const [a, b, r, h] of [[-0.6, 0.5, 0.95, 1.0], [0.7, 0.6, 1.05, 1.25], [0.1, 0.9, 1.2, 1.5]]) putSolid(x + a, y - 0.2, z + b, x + a, y + h, z + b, r, r * 0.7, 2.3, 0.9, a * 3, 0.34, 0.32, 0.3, 0.2, 0);
    z -= 0.75; ped(0.9, 0.7, 0.3, [0.42, 0.4, 0.38]);
    putSolid(x, y + 0.31, z - 0.16, x, y + 0.31, z + 0.08, 0.06, 0.075, 2.6, 0.12, 0, 0.75, 0.08, 0.08, 0.2, 0); for (let i = 0; i < 5; i++) solidBall(x - 0.06 + i * 0.03, y + 0.31, z + 0.18 - Math.abs(i - 1) * 0.012, 0.014, 0.01, 0.018, 0.75, 0.08, 0.08, 0.2, 0);
    mar(13, x, y + 1.3, z + 0.1, 0.75, 0.45); return k;
  }
  if (D.f === 'ananta') {   // seen through three doors
    ped(3.9, 1.2, F.y, [0.2, 0.19, 0.18]); mdlDyn('ananta', x, y + F.y, z, P, 0, 0, F.c, F.s);
    for (const e of [-2.1, -0.72, 0.72, 2.1]) putSolid(x + e, y, z - 1.15, x + e, y + 2.55, z - 1.15, 0.09, 0.09, 8, 1, 0, metal[0], metal[1], metal[2], 0.8, 0);
    putSolid(x - 2.2, y + 2.55, z - 1.15, x + 2.2, y + 2.55, z - 1.15, 0.14, 0.14, 8, 1, 0, metal[0], metal[1], metal[2], 0.8, 0);
    for (const e of [-1.4, 0, 1.4]) mar(11, x + e, y + 2.42, z - 1.15, 0.6, 0.25); return k;
  }
  if (D.f === 'lethan') {   // lying on his back in the sunken shrine, his head to your left
    ped(3.4, 1.5, F.y, [0.6, 0.5, 0.42]); mdlDyn('lethan', x + 0.72 * F.s, y + F.y + 0.12 * F.s, z, P, 0, 0, F.c, F.s); for (let i = 0; i < 14; i++) orbAt(k++, x - 1.5 + i * 0.23, y + F.y + 0.06, z - 0.82 - (i % 2) * 0.05, 0.06, 4, i % 2 ? [1, 0.55, 0.05] : [0.85, 0.08, 0.06], 0.3); return k;
  }
  const L = F.at || [[F.m, 0, F.s, F.c]], wide = F.at ? 1.15 : 0.75, seat = /^(badri|jina|sai)$/.test(D.f), top = F.y + (seat ? 1.35 : 1.75) * L[0][2];
  ped(wide * 2 - 0.3, 0.95, F.y, D.s === 'marble' ? [0.92, 0.88, 0.8] : metal.map(v => v * 0.75));
  if (!D.four) {   // the arch behind, in metal
    const ry = (top - F.y) / 2 + 0.1; putSolid(x - wide, y + F.y + ry, z + 0.42, x + wide, y + F.y + ry, z + 0.42, ry, ry, 2.6, 0.05, P / 2, metal[0], metal[1], metal[2], 0.85, 0.02);
    for (const e of [-1, 1]) putSolid(x + e * (wide + 0.12), y, z + 0.25, x + e * (wide + 0.12), y + top, z + 0.25, 0.07, 0.06, 8, 1, 0, metal[0], metal[1], metal[2], 0.85, 0);
  }
  for (const [m, dx, s, c] of L) mdlDyn(m, x + dx, y + F.y, z, P, 0, 0, c, s);
  if (D.four) for (const a of [0, P / 2, -P / 2]) mdlDyn('jina', x + Math.sin(a) * 0.62, y + F.y, z + 0.62 + Math.cos(a) * 0.62, a, 0, 0, F.c, F.s * 0.98);   // Chaumukha: the same Jina to every side
  putSolid(x, y + top + 0.15, z + 0.1, x, y + top + 0.5, z + 0.1, wide * 0.62, 0.04, 2.2, 1, 0, metal[0], metal[1], metal[2], 0.9, 0.04);   // the umbrella of honour
  if (D.f !== 'jina') mar(13, x, y + top + 0.1, z - 0.35, wide, 0.22);
  if (D.rats) for (let i = 0; i < 16; i++) {   // the kaba of Deshnoke round their bowl of milk, one of them white
    const O = MD.O, run = i > 9, t = time * 0.5 + i * 2.4, a = i * 0.63, bx = O[0] - 3.2, bz = O[2] + 8;
    const px = run ? O[0] + (i % 2 ? 4.3 : -4.6) + Math.sin(t) * 0.9 : bx + Math.cos(a) * 0.46, pz = run ? O[2] + 4 + i * 0.7 + Math.cos(t * 0.7) * 1.4 : bz + Math.sin(a) * 0.46;
    const h = run ? Math.atan2(Math.cos(t) * 0.9, -Math.sin(t * 0.7) * 0.98) : Math.atan2(bx - px, bz - pz), c = i === 13 ? [0.95, 0.94, 0.92] : [0.36, 0.27, 0.2], sx = Math.sin(h), sz = Math.cos(h), gy = O[1] + 0.05;
    if (!i) { putSolid(bx, O[1], bz, bx, O[1] + 0.07, bz, 0.2, 0.34, 8, 1, 0, 0.8, 0.8, 0.83, 0.8, 0); putSolid(bx, O[1] + 0.06, bz, bx, O[1] + 0.075, bz, 0.3, 0.3, 8, 1, 0, 0.97, 0.96, 0.93, 0.3, 0); }
    putSolid(px - sx * 0.08, gy, pz - sz * 0.08, px + sx * 0.09, gy, pz + sz * 0.09, 0.055, 0.03, 2.4, 0.9, 0, c[0], c[1], c[2], 0.15, 0); putSolid(px - sx * 0.08, gy - 0.02, pz - sz * 0.08, px - sx * 0.26, gy - 0.03, pz - sz * 0.26, 0.01, 0.004, 3, 1, 0, 0.75, 0.55, 0.5, 0.1, 0);
  }
  return k;
}
