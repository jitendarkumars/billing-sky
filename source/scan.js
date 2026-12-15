// ---- the Darshak scanner: the rider's handheld device. X scans whatever the camera is looking at (a place, a
// monument, an animal, the river, the train, your own glider) and opens a card of facts. Every first scan is kept in
// the scanner log (logbook.scans, via bh.out 'scan:<id>'). ----

// id -> [emoji, kind, facts...]. Places reuse their journal note (PLACE_NOTES) as the first line.
const SCAN = {
  // ---- the Himalaya: Himachal and Ladakh
  'Billing': ['🪂', 'Take-off · Himachal Pradesh', 'Billing sits at about 2,400 m in the Dhauladhar foothills.', 'It hosted the Paragliding World Cup in 2015, the first in India.', 'Pilots fly cross-country along the range for 100 km and more on good days.'],
  'Bir': ['🏞️', 'Village · Kangra', 'Bir has a large Tibetan settlement with several monasteries, including Chokling Gompa.', 'The landing field sits among tea gardens planted in the 19th century.'],
  'Manali': ['🍎', 'Town · Kullu valley', 'Apple growing came to the Kullu valley in the 1870s and is now its main crop.', 'The Hadimba Devi temple, built in 1553, stands in a cedar forest above the old town.'],
  'Solang Valley': ['⛷️', 'Valley · Kullu', 'Solang lies about 14 km from Manali at the foot of the Beas Kund glaciers.', 'It is one of the few places in Himachal with ski slopes and a ropeway.'],
  'Hadimba Devi Temple': ['🛕', 'Temple · Manali', 'Raja Bahadur Singh of Kullu built this four-tiered wooden temple in 1553.', 'It stands in the Dhungri forest of tall deodar cedars.'],
  'Vashisht': ['♨️', 'Village · Manali', 'Hot sulphur springs flow into the bathing tanks of the Vashisht temple.', 'The village is named after the sage Vashistha, guru of Lord Rama.'],
  'Kunzum La': ['🏔️', 'Mountain pass · about 4,550 m', 'Kunzum La joins the Lahaul and Spiti valleys.', 'Drivers circle the stupa of Kunzum Mata at the top for a safe journey.'],
  'Leh Palace': ['🏯', 'Palace · Ladakh', 'Leh Palace has nine storeys and was finished in the 17th century.', 'It was the home of the Namgyal kings until they moved to Stok in the 1830s.'],
  'Ram Jhula': ['🌉', 'Footbridge · Rishikesh', 'Ram Jhula is an iron suspension footbridge over the Ganga, finished in 1986.', 'It links the ashrams of Swargashram with Sivananda Nagar.'],
  'Laxman Jhula': ['🌉', 'Footbridge · Rishikesh', 'The iron Laxman Jhula was built in 1929 where a jute rope bridge once hung.', 'Legend says Lakshmana crossed the Ganga here on ropes of jute.'],
  'Shivpuri': ['🛶', 'Rafting · Ganga', 'Most rafts start at Shivpuri for the run down to Rishikesh.', 'The rapids on this stretch have names like The Wall and Roller Coaster.'],
  'Gaurikund': ['♨️', 'Village · Kedar valley', 'Gaurikund is the last stop on the road; Kedarnath is a walk of about 16 km from here.', 'It is named after Gauri, Parvati, who is said to have meditated here.'],
  'Mana': ['🏘️', 'Village · near Badrinath', 'Mana, at about 3,200 m, is the last village on the road towards Tibet.', 'Bhim Pul, a great rock lying across the Saraswati river, is said to have been placed by Bhima.'],
  'Valley of Flowers': ['🌸', 'National park · Uttarakhand', 'Hundreds of kinds of alpine flowers bloom here in July and August.', 'The climber Frank Smythe brought it to the world\'s notice in 1931.', 'It is a World Heritage Site together with Nanda Devi National Park.'],
  'Hemkund Sahib': ['🙏', 'Gurdwara · Uttarakhand', 'Hemkund Sahib is a Sikh gurdwara beside a glacial lake ringed by seven peaks.', 'Pilgrims walk up from Ghangaria; it is open only from about June to October.'],
  'Kala Patthar': ['⛰️', 'Viewpoint · Khumbu', 'Kala Patthar, "black rock", is about 5,600 m high.', 'From its top you see the summit of Everest, which is hidden from Everest Base Camp.'],
  'Rohtang La': ['🏔️', 'Mountain pass · 3,978 m', 'Rohtang links the Kullu valley with Lahaul and Spiti.', 'Since 2020 the Atal Tunnel runs under the range nearby, open all year.', 'The name is often explained as "pile of corpses", for travellers lost to its storms.'],
  'Chandra Taal': ['🌙', 'Lake · 4,300 m', 'The Chandra river, one of the two sources of the Chenab, rises near here.', 'It is a protected wetland visited by migrating birds in summer.'],
  'Kaza': ['🏘️', 'Town · Spiti', 'Kaza is the main town of Spiti at about 3,650 m.', 'Spiti means "the middle land", between Tibet and India.'],
  'Key Monastery': ['🏯', 'Gompa · Spiti', 'Key Gompa is the largest monastery in Spiti, home to monks of the Gelug school.', 'Its oldest parts are believed to date to the 11th century.'],
  'Leh': ['🏰', 'Old capital · Ladakh', 'Leh Palace, nine storeys high, was built in the 17th century by King Sengge Namgyal.', 'The town lies at about 3,500 m in the valley of the Indus.'],
  'Charminar · Old City': ['🕌', 'Charminar', 'Built in 1591 by Muhammad Quli Qutb Shah, it marks the centre of old Hyderabad.', 'Each of its four minarets is about 56 m tall.'],
  'Golconda Fort': ['🏰', 'Golconda Fort', 'A clap at the Fateh Darwaza can be heard at the top of the fort, almost a kilometre away.', 'The Koh-i-Noor diamond came from mines near Golconda.'],
  'Birla Mandir': ['🛕', 'Birla Mandir', 'Built of 2,000 tonnes of white Rajasthani marble and finished in 1976.', 'It stands on the 85 m high Naubath Pahad hill.'],
  'Hussain Sagar Buddha': ['🗿', 'Buddha statue', 'Carved from one granite rock, it stands in the middle of Hussain Sagar lake.', 'The lake was dug in 1563, during the reign of Ibrahim Quli Qutb Shah.'],
  'Cyber Towers': ['🏢', 'Cyber Towers', 'The first building of HITEC City, Hyderabad\'s technology district.', 'Hyderabad is often called Cyberabad because of its IT industry.'],
  'Mohalla Mandir': ['🛕', 'Neighbourhood temple', 'A small temple in your lane where people stop to ring the bell.', 'Temples like this are found in almost every Indian neighbourhood.'],
  'Sabzi Mandi': ['🥬', 'Vegetable market', 'Fresh vegetables arrive here from nearby farms every morning.', 'Walk up and press E to buy sabzi for home.'],
  'Cricket Maidan': ['🏏', 'Cricket ground', 'The open ground where the neighbourhood plays cricket.', 'Gully cricket has its own rules, like one-tip-one-hand.'],
  'Chai Tapri': ['☕', 'Tea stall', 'A tiny stall that makes strong, sweet cutting chai.', 'A cutting chai is half a glass, cheap and quick.'],
  'Old Banyan': ['🌳', 'Banyan tree', 'The banyan is India\'s national tree; its aerial roots become new trunks.', 'Some banyans spread over hundreds of metres.'],
  'Home ground': ['🏠', 'Your launch hill', 'This is your home ground: a hill near your city where every yatra begins.', 'Fly from here to any place on the Bharat map — your trail is drawn from home on the Pilots map (H).'],
  'Sriharikota': ['🚀', 'Spaceport · Andhra Pradesh', 'Chandrayaan-3 left for the Moon from here in July 2023 on an LVM3.', 'Rockets fly east over the Bay of Bengal, so the Earth\'s spin adds speed.'],
  'Thumba': ['🚀', 'Rocket station · Kerala', 'Thumba sits almost on the magnetic equator, ideal for studying the upper air.', 'The first rocket parts were carried here by bicycle; the church became a space museum.'],
  'Kulasekarapattinam': ['🚀', 'New spaceport · Tamil Nadu', 'From here small rockets can fly due south to polar orbit without passing over Sri Lanka.', 'It is ISRO\'s second spaceport after Sriharikota.'],
  'Pangong Tso': ['💧', 'Lake · 4,250 m', 'Pangong is about 134 km long; roughly a third lies in India and the rest in Tibet.', 'Its water is salty, yet the lake freezes over in winter.'],
  // ---- Uttarakhand to Everest
  'Rishikesh': ['🕉️', 'Holy town · Uttarakhand', 'Rishikesh is called the Yoga Capital of the World.', 'The Lakshman Jhula and Ram Jhula footbridges hang across the Ganga here.', 'Its Ganga Aarti at Triveni Ghat is held every evening.'],
  'Devprayag': ['🌊', 'Sangam · Garhwal', 'Devprayag is the last of the Panch Prayag, the five holy river confluences.', 'The green Bhagirathi and the muddier Alaknanda meet here and become the Ganga.'],
  'Kedarnath': ['🔱', 'Jyotirlinga · 3,583 m', 'One of the twelve Jyotirlingas and one of the Char Dham of Uttarakhand.', 'The temple is said to have been restored by Adi Shankaracharya in the 8th century.', 'It survived the 2013 floods, shielded by a great boulder now worshipped as Bhim Shila.'],
  'Badrinath': ['🛕', 'Char Dham · 3,300 m', 'Badrinath is one of the four Char Dham shrines of India and is dedicated to Vishnu.', 'Hot springs at Tapt Kund lie just below the temple, by the Alaknanda.'],
  'Mansarovar': ['💧', 'Sacred lake · Tibet', 'Manasarovar lies at about 4,590 m, one of the highest freshwater lakes in the world.', 'Its name means "lake of the mind", said to have been made by Brahma.'],
  'Mount Kailash': ['🔱', 'Sacred peak · 6,638 m', 'Kailash is the abode of Shiva in Hindu belief and is holy to Buddhists, Jains and Bon.', 'The kora around it is about 52 km long; climbing it is not allowed.', 'Four great rivers rise near it: the Indus, Sutlej, Brahmaputra and Karnali.'],
  'Everest Base Camp': ['⛺', 'Base camp · Nepal', 'The south base camp sits at about 5,364 m on the Khumbu Glacier.', 'Climbers spend weeks here getting used to the thin air before the summit push.'],
  'Mount Everest': ['🏔️', 'Highest peak · 8,849 m', 'Tenzing Norgay and Edmund Hillary first reached the top on 29 May 1953.', 'It is called Sagarmatha in Nepal and Chomolungma in Tibet.', 'The summit is still rising a few millimetres every year as the Indian plate pushes north.'],
  // ---- Kashi
  'Kashi Vishwanath': ['🔱', 'Jyotirlinga · Varanasi', 'The present temple was built in 1780 by Rani Ahilyabai Holkar of Indore.', 'Its spires were covered in gold given by Maharaja Ranjit Singh.', 'Kashi is one of the oldest continuously lived-in cities in the world.'],
  'Dashashwamedh Ghat': ['🪔', 'Ghat · Varanasi', 'Legend says Brahma performed ten horse sacrifices here, giving the ghat its name.', 'The evening Ganga Aarti here is held with great brass lamps, conch shells and bells.'],
  'Assi Ghat': ['🌅', 'Ghat · Varanasi', 'Assi is the southernmost of the main ghats of Varanasi.', 'Mornings begin here with Subah-e-Banaras: aarti, music and yoga at dawn.'],
  'Sarnath': ['☸️', 'Buddhist site', 'The Buddha gave his first sermon here, setting the Wheel of Dharma in motion.', 'The Lion Capital of Ashoka found here is the national emblem of India.'],
  'Ramnagar Fort': ['🏰', 'Fort · Varanasi', 'Built in 1750 by Raja Balwant Singh across the Ganga from the ghats.', 'Its month-long Ramlila is one of the oldest in India.'],
  'Ellora Caves': ['🗿', 'Rock-cut caves · UNESCO', 'Ellora has 34 caves: Buddhist, Hindu and Jain, cut from the basalt cliff.', 'The Kailasa temple (Cave 16) was carved top-down out of a single rock.'],
  // ---- Jyotirlinga sites
  'Somnath': ['🔱', 'Jyotirlinga · Gujarat', 'Somnath is traditionally the first of the twelve Jyotirlingas.', 'The present temple was rebuilt and opened in 1951.', 'An arrow pillar says there is no land in a straight line from here to the South Pole.'],
  'Mallikarjuna': ['🔱', 'Jyotirlinga · Andhra Pradesh', 'It is both a Jyotirlinga and a Shakti Peetha, with Shiva and Parvati worshipped together.', 'Srisailam lies in the Nallamala forest above the Krishna river.'],
  'Mahakaleshwar': ['🔱', 'Jyotirlinga · Ujjain', 'Mahakal is the only south-facing Jyotirlinga.', 'The Bhasma Aarti before dawn offers sacred ash to the linga.', 'Ujjain is one of the four cities that hosts the Kumbh Mela.'],
  'Omkareshwar': ['🔱', 'Jyotirlinga · Madhya Pradesh', 'The island of Mandhata in the Narmada is said to be shaped like the symbol ॐ.', 'Pilgrims walk a parikrama path all around the island.'],
  'Bhimashankar': ['🔱', 'Jyotirlinga · Maharashtra', 'It stands in a wildlife sanctuary in the Sahyadri hills.', 'The Bhima river rises here; the sanctuary protects the Indian giant squirrel.'],
  'Trimbakeshwar': ['🔱', 'Jyotirlinga · Nashik', 'Its linga has three faces, for Brahma, Vishnu and Shiva.', 'The Godavari, the longest river of peninsular India, rises on Brahmagiri hill above.'],
  'Vaidyanath': ['🔱', 'Jyotirlinga · Jharkhand', 'Baba Baidyanath Dham is also counted among the Shakti Peethas.', 'In Shravan, kanwariyas walk about 105 km carrying Ganga water from Sultanganj.'],
  'Nageshwar': ['🔱', 'Jyotirlinga · Gujarat', 'Nageshwar lies on the road between Dwarka and Bet Dwarka.', 'Its name means "lord of serpents".'],
  'Seated Shiva': ['🧘', 'Statue · Nageshwar', 'A great blue statue of Shiva seated in meditation stands beside the Nageshwar temple.', 'Shiva is often shown blue, his throat darkened by the poison he drank to save the world.', 'The trishul beside him stands for creation, preservation and destruction.'],
  'Rameshwaram': ['🔱', 'Jyotirlinga · Tamil Nadu', 'Its outer corridor is among the longest temple corridors in the world.', 'Pilgrims bathe in 22 holy wells inside the temple.', 'The Pamban bridge, opened in 1914, carries the railway across the sea to the island.'],
  'Grishneshwar': ['🔱', 'Jyotirlinga · Maharashtra', 'Grishneshwar is the twelfth Jyotirlinga, just a kilometre from the Ellora caves.', 'It was rebuilt in the 18th century by Rani Ahilyabai Holkar.'],
  // ---- monuments
  'Taj Mahal': ['🕌', 'Monument · Agra · UNESCO', 'It took about 22 years and some 20,000 workers to build, finishing around 1653.', 'The white Makrana marble is inlaid with semi-precious stones.', 'Its four minarets lean slightly outward, so they would fall away from the tomb.'],
  'Red Fort': ['🏰', 'Fort · Delhi · UNESCO', 'Shah Jahan built Lal Qila when he moved his capital to Delhi; it was finished in 1648.', 'The Prime Minister raises the flag here every Independence Day, 15 August.'],
  'Hawa Mahal': ['🪟', 'Palace · Jaipur', 'Built in 1799 by Maharaja Sawai Pratap Singh.', 'It is five storeys high but in places only one room deep, more screen than palace.', 'The lattice keeps the breeze moving, the "wind" in its name.'],
  'Golden Temple': ['✨', 'Gurdwara · Amritsar', 'Harmandir Sahib is the holiest gurdwara of Sikhism.', 'Its langar, the free community kitchen, serves tens of thousands of meals every day.', 'It has four entrances, open to people from every direction and faith.'],
  'Gateway of India': ['🏛️', 'Monument · Mumbai', 'Built to mark the visit of King George V and Queen Mary in 1911; finished in 1924.', 'The last British troops left India through this arch in 1948.'],
  'Charminar': ['🕌', 'Monument · Hyderabad', 'Built in 1591 by Sultan Muhammad Quli Qutb Shah.', 'Each of its four minarets is about 56 m high.', 'The Laad Bazaar around it is famous for bangles.'],
  'Hampi': ['🗿', 'Ruins · Karnataka · UNESCO', 'Hampi was the capital of the Vijayanagara empire, one of the largest cities in the world around 1500.', 'The stone chariot of the Vittala temple is a symbol of Karnataka.', 'Its granite boulders are among the oldest exposed rocks on Earth.'],
  'Konark Sun Temple': ['☀️', 'Temple · Odisha · UNESCO', 'Built in the 13th century as the chariot of Surya, the Sun god.', 'It has 24 carved stone wheels pulled by seven horses.', 'Sailors called it the Black Pagoda and used it as a landmark.'],
  'Meenakshi Temple': ['🛕', 'Temple · Madurai', 'The temple has 14 gopurams; the tallest, the southern tower, is about 52 m high.', 'Its towers are covered in thousands of painted figures.'],
  'Jaisalmer Fort': ['🏰', 'Fort · Rajasthan · UNESCO', 'Built in 1156 by Rawal Jaisal, it is one of the largest forts in the world.', 'About a quarter of the old city still lives inside the walls: a living fort.', 'Its yellow sandstone turns golden at sunset, giving it the name Sonar Qila.'],
  'Kaziranga': ['🦏', 'National park · Assam · UNESCO', 'Kaziranga is home to about two-thirds of the world\'s one-horned rhinos.', 'It also has one of the highest densities of tigers among protected areas.'],
  'Living Root Bridges': ['🌿', 'Living bridges · Meghalaya', 'The Khasi people guide the roots of rubber fig trees across streams to grow bridges.', 'A bridge takes 10 to 15 years to become usable and can last for centuries.', 'The double-decker bridge at Nongriat has two tiers of roots.'],
  'Rann of Kutch': ['🧂', 'Salt marsh · Gujarat', 'The Great Rann of Kutch is one of the largest salt marshes in the world.', 'After the monsoon the shallow water dries away and leaves a crust of white salt.', 'The Indian wild ass survives in the Little Rann next door, and flamingos breed in the Rann.'],
  'Kerala Backwaters': ['🛶', 'Backwaters · Kerala', 'A chain of lagoons, lakes and canals runs beside the Arabian Sea for hundreds of kilometres.', 'Kettuvallam houseboats were once rice barges, stitched together with coir rope.', 'The Nehru Trophy snake-boat race is rowed on Punnamada lake at Alappuzha every August.'],
  'Sundarbans': ['🐅', 'Mangroves · West Bengal · UNESCO', 'The Sundarbans is the largest mangrove forest in the world, shared with Bangladesh.', 'Its tigers live among tidal creeks and swim between the islands.', 'The mangroves breathe through roots that stick up out of the mud.'],
  'Varkala Cliff': ['🪂', 'Sea cliff · Kerala', 'Varkala is one of the few places on the Kerala coast where cliffs stand right over the sea.', 'The cliff is red laterite over older sediments; springs seep out of its face.', 'Papanasam beach below is where families come to make offerings for their ancestors.'],
  'Darjeeling Hills': ['🫖', 'Hill station · West Bengal', 'Darjeeling tea grows on steep slopes between about 600 and 2,000 m.', 'The Darjeeling Himalayan Railway, the toy train, is a UNESCO World Heritage Site.', 'At the Batasia Loop the line spirals round a full circle to gain height.'],
  'Spiti Valley': ['🌌', 'Cold desert · Himachal Pradesh', 'Spiti lies in the rain shadow of the Himalaya: very little rain, very clear air.', 'Key monastery, on its hill above the river, is about a thousand years old in its beginnings.', 'With thin, dry air and almost no lights, the night sky here shows the Milky Way to the naked eye.'],
  'Shimla': ['🚂', 'Hill station · Himachal Pradesh', 'Shimla was the summer capital of British India.', 'The Kalka–Shimla railway, opened in 1903, is a UNESCO World Heritage Site.', 'Christ Church on the Ridge is the second-oldest church in north India.'],
  'McLeod Ganj': ['☸️', 'Hill town · Himachal Pradesh', 'McLeod Ganj above Dharamshala is home to the Dalai Lama and the Tibetan government-in-exile.', 'The Tsuglagkhang complex holds the Dalai Lama\'s temple.', 'Behind it rise the Dhauladhar peaks; Triund is the favourite day hike.'],
  'Kasol': ['🌲', 'Village · Parvati valley · Himachal', 'Kasol sits on the Parvati river among pine woods at about 1,580 m.', 'Manikaran, a few km up the valley, is known for its hot springs and gurudwara.', 'It is the start of treks such as Kheerganga.'],
  'Khajjiar': ['🏞️', 'Meadow · Chamba · Himachal', 'Khajjiar is a saucer-shaped meadow with a small lake, ringed by deodar forest.', 'It is often called the mini Switzerland of India.', 'The Khajji Nag temple by the meadow has a wooden roof in the hill style.'],
  'Nainital': ['⛵', 'Lake town · Kumaon · Uttarakhand', 'Nainital is built round Naini Lake, a natural lake in the Kumaon hills.', 'The Naina Devi temple stands on the north shore.', 'Sailing and rowing boats have been on the lake since the 1800s.'],
  'Mussoorie': ['🌄', 'Hill station · Garhwal · Uttarakhand', 'Mussoorie, about 2,000 m up, is called the Queen of the Hills.', 'From its ridge you see the Doon valley on one side and the snows on the other.', 'Kempty Falls and Gun Hill are its best-known sights.'],
  'Auli': ['⛷️', 'Ski slopes · Chamoli · Uttarakhand', 'Auli is one of India\'s main ski areas, on meadows above Joshimath.', 'A ropeway about 4 km long climbs from Joshimath to Auli.', 'Nanda Devi, among the highest peaks in India, faces the slopes.'],
  'Haridwar': ['🪔', 'Holy city · Uttarakhand', 'At Haridwar the Ganga leaves the hills and enters the plains.', 'Har Ki Pauri is the main ghat, where the Ganga aarti is held every evening.', 'Haridwar is one of the four places where the Kumbh Mela is held.'],
  'Gulmarg': ['🚡', 'Ski resort · Kashmir', 'Gulmarg means meadow of flowers.', 'The Gulmarg Gondola climbs from about 2,600 m toward Apharwat Peak, one of the highest cable cars in the world.', 'In winter it is India\'s best-known ski resort.'],
  'Dal Lake': ['🛶', 'Lake · Srinagar · Kashmir', 'Dal Lake in Srinagar is known for its houseboats and shikaras.', 'Floating gardens and a floating vegetable market lie on the lake.', 'Mughal gardens such as Shalimar Bagh and Nishat Bagh line its shores.'],
  'Pahalgam': ['🐎', 'Valley town · Kashmir', 'Pahalgam lies on the Lidder river among pine forests.', 'It is the base for the Amarnath Yatra each summer.', 'Betaab Valley and Aru Valley are close by.'],
  'Vaishno Devi': ['🛕', 'Holy shrine · Jammu', 'The Vaishno Devi shrine is a cave temple on the Trikuta hills, about 1,585 m up.', 'Pilgrims walk about 12 km up from Katra, or ride ponies.', 'It is among the most visited pilgrimage sites in India.'],
  'Nubra Valley': ['🐫', 'High valley · Ladakh', 'Nubra lies where the Shyok and Nubra rivers meet, north of Leh over Khardung La.', 'Diskit monastery has a giant statue of Maitreya Buddha looking down the valley.', 'Two-humped Bactrian camels live by the sand dunes near Hunder.'],
  'Tso Moriri': ['🦢', 'High lake · Changthang · Ladakh', 'Tso Moriri lies at about 4,522 m.', 'It is a protected wetland (a Ramsar site) where bar-headed geese breed.', 'Korzok village and its monastery stand on the north-west shore.'],
  'Prayagraj Sangam': ['🌊', 'Holy confluence · Uttar Pradesh', 'At the Triveni Sangam the Ganga meets the Yamuna; tradition adds the hidden Saraswati.', 'The Kumbh Mela here is among the largest gatherings of people on earth.', 'Boats take pilgrims out to bathe at the meeting point.'],
  'Munnar': ['🍃', 'Hill station · Kerala', 'Munnar stands where three streams, the Muthirapuzha, Nallathanni and Kundala, meet.', 'Its slopes have been covered in tea since the 1880s.', 'Every twelve years the hills turn blue with Neelakurinji flowers.'],
  'Ooty': ['🚂', 'Hill station · Tamil Nadu', 'Udhagamandalam lies about 2,240 m up in the Nilgiri hills.', 'The Nilgiri Mountain Railway, part of a UNESCO World Heritage site, climbs up from Mettupalayam on a rack.', 'Its Government Botanical Garden was laid out in 1848.'],
  'Mysuru Palace': ['🏰', 'Royal palace · Karnataka', 'The palace of today was finished in 1912, after fire burned the old wooden palace in 1897.', 'It is lit by nearly 100,000 bulbs on Sunday evenings and festival nights.', 'At Dasara an elephant carries the goddess Chamundeshwari in a golden howdah from the palace.'],
  'Kanyakumari': ['🌅', 'Land\'s end · Tamil Nadu', 'Kanyakumari is the southern tip of mainland India.', 'The Arabian Sea, the Indian Ocean and the Bay of Bengal meet here.', 'Swami Vivekananda meditated on the rock offshore in 1892; the memorial on it was opened in 1970.'],
  'Mahabalipuram': ['🛕', 'Pallava temples · Tamil Nadu', 'The Shore Temple was built in the early 8th century under the Pallava king Narasimhavarman II.', 'The Group of Monuments at Mahabalipuram is a UNESCO World Heritage site.', 'Arjuna\'s Penance is one of the largest open-air rock reliefs in the world.'],
  'Udaipur': ['🏯', 'City of lakes · Rajasthan', 'Udaipur was founded by Maharana Udai Singh II in 1559.', 'The City Palace runs for about 240 m along the east shore of Lake Pichola.', 'The Lake Palace stands on Jag Niwas island in the lake.'],
  'Kamshet': ['🪂', 'Paragliding hills · Maharashtra', 'Kamshet, between Mumbai and Pune, is one of India\'s best-known paragliding sites.', 'Pilots launch from the ridges over the Pawna and Indrayani valleys.', 'The flying season runs from October to May, before the monsoon.'],
  'Mount Abu': ['⛰️', 'Hill station · Rajasthan', 'Mount Abu is the only hill station in Rajasthan, on a plateau of the Aravallis.', 'The Dilwara temples, carved in white marble between the 11th and 13th centuries, are famous for their detail.', 'Guru Shikhar, at 1,722 m, is the highest point of the Aravallis.'],
  'Ajanta Caves': ['🪷', 'Rock-cut caves · Maharashtra', 'The 30 caves at Ajanta were cut between about the 2nd century BCE and the 5th century CE.', 'Their wall paintings are among the finest surviving from ancient India.', 'A British officer, John Smith, came upon them while hunting a tiger in 1819.'],
  'Khajuraho': ['🛕', 'Temple town · Madhya Pradesh', 'The Chandela kings built about 85 temples here between about 950 and 1050; around 25 survive.', 'The Kandariya Mahadeva temple\'s spire rises about 31 m.', 'The Khajuraho Group of Monuments is a UNESCO World Heritage site.'],
  'Pachmarhi': ['🌳', 'Hill station · Madhya Pradesh', 'Pachmarhi stands about 1,067 m up in the Satpura range.', 'Captain James Forsyth came upon the plateau in 1857.', 'Rock shelters in the hills round it hold paintings thousands of years old.'],
  'Puri': ['🛕', 'Char Dham · Odisha', 'The Jagannath temple was built in the 12th century under King Anantavarman Chodaganga Deva.', 'Each summer the Rath Yatra pulls the deities through the town on huge wooden chariots.', 'Puri is one of the four Char Dham of Hindu pilgrimage.'],
  'Bodh Gaya': ['☸️', 'Buddhist pilgrimage · Bihar', 'Under the Bodhi tree here, Siddhartha Gautama became the Buddha.', 'The Mahabodhi temple, about 55 m tall, is a UNESCO World Heritage site.', 'Monasteries built by Thailand, Japan, Bhutan, Tibet and others stand round it.'],
  'Gangtok': ['🏔️', 'Hill capital · Sikkim', 'Gangtok is the capital of Sikkim, about 1,650 m up.', 'On clear mornings Kangchenjunga, the third-highest mountain on earth, can be seen from the town.', 'Its MG Marg is a pedestrian street kept free of litter and smoking.'],
  'Tawang': ['☸️', 'Monastery town · Arunachal Pradesh', 'Tawang monastery, founded in 1680-81, is the largest monastery in India.', 'The sixth Dalai Lama, Tsangyang Gyatso, was born near Tawang in 1683.', 'It stands about 3,000 m up, near the borders of Bhutan and Tibet.'],
  'HITEC City': ['🏙️', 'Tech city · Telangana', 'HITEC stands for Hyderabad Information Technology and Engineering Consultancy City.', 'Its first building, the curved Cyber Towers in Madhapur, opened in 1998.', 'The cable-stayed bridge over Durgam Cheruvu near by opened in 2020.'],
  'Cyber City Gurugram': ['🏢', 'Business district · Haryana', 'DLF Cyber City is one of the largest business districts near Delhi.', 'The Rapid Metro, opened in 2013, was among India\'s first privately built metro lines.', 'Gurugram was officially renamed from Gurgaon in 2016.'],
  'Electronic City': ['💻', 'Tech park · Karnataka', 'Electronic City was set up in 1978 by Keonics, the Karnataka state electronics company.', 'The elevated expressway on Hosur Road, about 10 km long, opened in 2010.', 'Bengaluru is often called the Silicon Valley of India.'],
  'Marina Beach': ['🏖️', 'City beach · Tamil Nadu', 'Marina Beach runs about 6 km along the Bay of Bengal, from near Fort St. George south to Foreshore Estate.', 'It is one of the longest urban beaches in the world.', 'Chennai\'s lighthouse on the Marina is open to visitors and has a lift to the top.'],
  'Lonavala': ['⛰️', 'Hill station · Maharashtra', 'Lonavala lies in the Sahyadri, the Western Ghats, about 622 m up.', 'Its chikki, a brittle of jaggery and nuts, is sold all over the town.', 'The Buddhist rock-cut caves of Karla and Bhaja are a short way to the east.'],
  'Coorg': ['☕', 'Coffee hills · Karnataka', 'Kodagu, or Coorg, grows more coffee than any other district in India.', 'The river Kaveri rises at Talakaveri in the Brahmagiri hills of Kodagu.', 'Madikeri, its main town, stands about 1,170 m up.'],
  'Kodaikanal': ['🌲', 'Hill station · Tamil Nadu', 'Kodaikanal stands about 2,133 m up in the Palani Hills.', 'Its star-shaped lake was made in 1863.', 'The Kurinji flower that colours these hills blue blooms only once every 12 years.'],
  'Mahabaleshwar': ['🍓', 'Hill station · Maharashtra', 'Mahabaleshwar is about 1,353 m up on a plateau of the Sahyadri.', 'Five rivers, the Krishna among them, are said to rise at the Panchganga temple here.', 'Most of India\'s strawberries are grown round Mahabaleshwar and Panchgani.'],
  'Goa Beaches': ['🌴', 'Beaches · Goa', 'Goa is India\'s smallest state by area.', 'It was ruled by Portugal from 1510 until 1961.', 'Fort Aguada\'s lighthouse, built in 1864, is one of the oldest in Asia.'],
  'Jog Falls': ['💧', 'Waterfall · Karnataka', 'The Sharavathi falls about 253 m here, one of the highest plunge falls in India.', 'It falls in four streams named Raja, Rani, Roarer and Rocket.', 'The Linganamakki dam upstream holds the water back, so the falls are fullest in the monsoon.'],
  'Chittorgarh': ['🏰', 'Hill fort · Rajasthan', 'Chittorgarh is one of the largest forts in India, on a hill about 180 m above the plain.', 'Its Vijay Stambh, the Tower of Victory, is nine storeys and about 37 m tall; Rana Kumbha raised it in the 1440s.', 'It is one of the six Hill Forts of Rajasthan on the UNESCO World Heritage list (2013).'],
  'Kumbhalgarh': ['🧱', 'Hill fort · Rajasthan', 'Rana Kumbha built Kumbhalgarh in the 1400s, high on the Aravalli range.', 'Its wall runs for about 36 km, one of the longest walls in the world.', 'Maharana Pratap, who fought the Mughals at Haldighati, was born here in 1540.'],
  'Ranthambore Fort': ['🐅', 'Fort and tiger reserve · Rajasthan', 'The fort was begun in the 900s and later held by the Chauhan king Hammir Dev.', 'The forest round it became a tiger reserve under Project Tiger in 1973.', 'The fort is one of the six Hill Forts of Rajasthan on the UNESCO World Heritage list.'],
  'Sanchi': ['☸️', 'Buddhist stupa · Madhya Pradesh', 'The emperor Ashoka began the Great Stupa in the 3rd century BCE.', 'Its four carved gateways (toranas) were added in the 1st century BCE.', 'The Buddhist monuments at Sanchi have been a UNESCO World Heritage site since 1989.'],
  'Statue of Unity': ['🗿', 'Statue · Gujarat', 'At 182 m, the statue of Sardar Vallabhbhai Patel is the tallest statue in the world.', 'It was unveiled on 31 October 2018, Patel\'s birthday, which is National Unity Day.', 'It stands on an island in the Narmada, facing the Sardar Sarovar dam.'],
  'Dholavira Citadel': ['🏺', 'Harappan city · Gujarat', 'Dholavira was a city of the Indus valley civilisation, lived in for well over a thousand years from about 3000 BCE.', 'Its people cut great stone reservoirs to keep every drop of rain.', 'It became a UNESCO World Heritage site in 2021.'],
  'Puducherry': ['🥐', 'Old French town · Puducherry', 'Puducherry was the capital of French India until it joined India in 1954.', 'Its White Town has straight streets of French villas along the sea.', 'Sri Aurobindo\'s ashram is here, and Auroville, founded in 1968, is just north.'],
  'Chilika': ['🐬', 'Lagoon · Odisha', 'Chilika is the largest brackish-water lagoon in Asia.', 'In 1981 it became India\'s first wetland of international importance under the Ramsar Convention.', 'Irrawaddy dolphins live in the lagoon, and huge flocks of birds come for the winter.'],
  'Gokarna': ['🕉️', 'Temple town · Karnataka', 'The Mahabaleshwara temple is said to hold the Atmalinga that Ravana carried from Kailash.', 'Om Beach has two curved bays that together look like the Om symbol.', 'Gokarna lies on the Arabian Sea coast of Uttara Kannada.'],
  'Majuli': ['🛶', 'River island · Assam', 'Majuli is one of the largest river islands in the world, in the Brahmaputra.', 'In 2016 it became India\'s first island district.', 'Its satras, monasteries of Vaishnavism started by Srimanta Sankardeva, keep alive dance, plays and mask making.'],
  'Loktak Lake': ['🏝️', 'Lake · Manipur', 'Loktak is the largest freshwater lake in North-east India.', 'Its phumdis are floating islands of plants, soil and roots.', 'Keibul Lamjao, the only floating national park in the world, is the last home of the sangai deer.'],
  'Ziro': ['🌾', 'Valley · Arunachal Pradesh', 'Ziro is the home of the Apatani people, about 1,500 m up.', 'The Apatanis grow rice and raise fish in the same flooded fields.', 'Their valley is on UNESCO\'s tentative list for World Heritage.'],
  'Jim Corbett': ['🐘', 'National park · Uttarakhand', 'Founded in 1936 as Hailey National Park, it was India\'s first national park.', 'It was renamed in 1956 after Jim Corbett, the hunter who became a protector of tigers.', 'Project Tiger was launched here in 1973.'],
  'Bhangarh Fort': ['🏚️', 'Ruined fort town · Rajasthan', 'Raja Bhagwant Das of Amber built Bhangarh in 1573 for his son Madho Singh.', 'The Archaeological Survey\'s board forbids entering between sunset and sunrise, which keeps its ghost stories alive.', 'The legend says a sorcerer cursed it; historians think the town simply emptied as water and trade failed.'],
  'Agrasen ki Baoli': ['🦇', 'Stepwell · Delhi', 'The baoli is about 60 m long and 15 m wide, with over a hundred steps down to the water.', 'Legend says King Agrasen built it; the stone we see is mostly from the 1300s.', 'Bats and pigeons live in its arches, and people tell stories of the "black water" at the bottom.'],
  'Dumas Beach': ['🌑', 'Beach · Gujarat', 'Dumas has dark sand, made black by minerals and the silt of the rivers flowing into the Gulf of Khambhat.', 'It lies about 20 km from the centre of Surat, where the Tapi meets the Arabian Sea.', 'Stories call it haunted; really it is busy with families eating bhajiya at sunset.'],
  'Wonderla': ['🎢', 'Amusement park · Karnataka', 'Wonderla opened near Bengaluru in 2005, on the Mysuru road at Bidadi.', 'It has dry rides, water rides and a wave pool, over 50 rides in all.', 'The park recycles water from its rides and pools for its gardens.'],
  'Imagicaa': ['🏰', 'Theme park · Maharashtra', 'Imagicaa opened in 2013 at Khopoli, between Mumbai and Pune.', 'It has a theme park, a water park and a snow park.', 'The Sahyadri cliffs of the Khandala ghat rise right behind it.'],
  'EsselWorld': ['🎡', 'Amusement park · Maharashtra', 'EsselWorld opened in 1989 at Gorai, one of the first big amusement parks in India.', 'Next to it is Water Kingdom, one of Asia\'s largest water parks.', 'The golden dome of the Global Vipassana Pagoda, opened in 2009, stands beside it.'],
  'Statue of Equality': ['🙏', 'Statue · Telangana', 'The statue of the saint Ramanuja is 216 ft tall with its base, one of the tallest seated metal statues in the world.', 'It is made of panchaloha, five metals: gold, silver, copper, brass and zinc, and it was inaugurated on 5 February 2022.', 'It sits on the 54-ft Bhadra Vedi; Ramanuja taught that everyone is equal before God, 1,000 years ago.'],
  'Adiyogi': ['🔱', 'Statue · Tamil Nadu', 'Adiyogi is 112 ft tall, for the 112 ways to inner well-being that Shiva as the first yogi is said to have taught.', 'Guinness World Records lists it as the largest bust sculpture in the world.', 'It is made of steel and was unveiled on 24 February 2017, at the Isha Yoga Centre near Coimbatore.'],
  'Statue of Belief': ['🕉️', 'Statue · Rajasthan', 'Vishwas Swaroopam, the Statue of Belief, is a Shiva 369 ft tall, the tallest statue of Shiva in the world.', 'It opened on 29 October 2022 on Ganesh Tekri hill at Nathdwara.', 'It was first planned at 251 ft; the stream of the Ganga in Shiva\'s hair made it taller.'],
  'Howrah Bridge': ['🌉', 'Bridge · West Bengal', 'Howrah Bridge opened in 1943; its main span is 457 m, held by two cantilevers.', 'It was built by riveting the steel together, with no nuts and bolts.', 'It was renamed Rabindra Setu in 1965 after Rabindranath Tagore, but everyone still calls it Howrah Bridge.'],
  'Atal Setu': ['🌊', 'Sea bridge · Maharashtra', 'Atal Setu, the Mumbai Trans Harbour Link, is 21.8 km long, about 16.5 km of it over the sea.', 'It was opened on 12 January 2024 and joins Sewri in Mumbai to Chirle near Nhava Sheva.', 'Flamingos feed on the Sewri mudflats right beside where it leaves the shore.'],
  'Bogibeel Bridge': ['🚆', 'Bridge · Assam', 'Bogibeel is 4.94 km long, India\'s longest bridge that carries both rail and road.', 'It opened on 25 December 2018, with a railway on the lower deck and a road on top.', 'It joins Dibrugarh on the south bank of the Brahmaputra to Dhemaji on the north bank.'],
  'Rock Garden': ['🧩', 'Sculpture garden · Chandigarh', 'Nek Chand, a road inspector, began building it in secret in 1957 from broken things the new city threw away.', 'It was found by officials in 1975; instead of pulling it down, the city made it a public garden.', 'Thousands of figures are made from bangles, tiles, pots, plugs and even bicycle frames.'],
  'Gol Gumbaz': ['🔊', 'Tomb · Karnataka', 'Gol Gumbaz is the tomb of Sultan Mohammed Adil Shah of Bijapur, finished in 1656.', 'Its dome is about 44 m across, one of the largest in the world.', 'In its whispering gallery a whisper can be heard across the dome, and a clap echoes again and again.'],
  'Lepakshi': ['🐂', 'Temple · Andhra Pradesh', 'The Veerabhadra temple was built in the 1530s by the brothers Virupanna and Viranna under the Vijayanagara kings.', 'One of its pillars hangs from the roof: a cloth can be passed under it.', 'Its Nandi, about 4.5 m high and 8 m long, is carved from a single rock.'],
  'Dudhsagar Falls': ['🌊', 'Waterfall · Goa · Western Ghats', 'Dudhsagar means "sea of milk".', 'The Mandovi falls about 310 m in four tiers on the Goa–Karnataka border.', 'The railway crosses the falls on a bridge partway up, so trains pass right through the spray.'],
  'Andaman Islands': ['🏝️', 'Islands · Bay of Bengal', 'The Andaman and Nicobar islands number over 500.', 'Radhanagar beach on Havelock (Swaraj Dweep) is among the best known in Asia.', 'The reefs are home to sea turtles, manta rays and dugongs.'],
  // ---- ghats
  'ghat:Assi': ['🌅', 'Ghat · Varanasi', 'The southernmost of the main ghats, where the Assi stream meets the Ganga.'],
  'ghat:Tulsi': ['📜', 'Ghat · Varanasi', 'Named after the poet Tulsidas, who is said to have written part of the Ramcharitmanas here.'],
  'ghat:Harishchandra': ['🔥', 'Ghat · Varanasi', 'One of the two cremation ghats, named after the truthful king Harishchandra.'],
  'ghat:Kedar': ['🔱', 'Ghat · Varanasi', 'Its temple of Kedareshwar, with red and white striped steps, is linked to Kedarnath.'],
  'ghat:Dashashwamedh': ['🪔', 'Ghat · Varanasi', 'The main ghat, where the grand evening Ganga Aarti is held every day.'],
  'ghat:Manikarnika': ['🔥', 'Ghat · Varanasi', 'The great cremation ghat; its fires are said never to go out.', 'Dying in Kashi is believed to bring moksha, release from rebirth.'],
  'ghat:Panchganga': ['🌊', 'Ghat · Varanasi', 'Said to be the meeting point of five rivers, four of them hidden.'],
  'ghat:Raj Ghat': ['🚉', 'Ghat · Varanasi', 'The northern end of the ghats, near the Malviya bridge over the Ganga.'],
  // ---- rivers, transport and you
  'Ganga': ['🌊', 'River', 'The Ganga is about 2,525 km long, rising at the Gangotri glacier as the Bhagirathi.', 'It is worshipped as the goddess Ganga, who came down from heaven through Shiva\'s hair.', 'Its basin is home to over 400 million people.'],
  'Toy train': ['🚂', 'Kangra Valley Railway', 'A narrow-gauge line from Pathankot to Joginder Nagar, opened in 1929.', 'Its track is only 762 mm (2 ft 6 in) wide.', 'Baijnath, near Bir, has one of the oldest Shiva temples on the route.'],
  'Express train': ['🚆', 'Indian Railways', 'Indian Railways runs over 13,000 passenger trains every day.', 'It is one of the largest employers in the world.'],
  'veh:trail bike': ['🏍️', 'Ride · trail bike', 'Light dirt bikes are how many people get around steep Himalayan tracks.', 'Riding to Ladakh over the high passes is a famous Indian road trip.'],
  'veh:skis': ['🎿', 'Ride · skis', 'Gulmarg in Kashmir and Solang and Auli in the Himalaya are India\'s best-known ski slopes.', 'Auli\'s slopes look out at Nanda Devi, one of India\'s highest peaks.'],
  'veh:helicopter': ['🚁', 'Ride · helicopter', 'Helicopters fly pilgrims up to Kedarnath in the yatra season.', 'Thin, cold air at altitude gives the rotor less lift, so high landings need care.'],
  'veh:raft': ['🛶', 'Ride · river raft', 'Rishikesh is India\'s rafting capital, with rapids on the Ganga graded up to class IV.', 'Rapids there have names like Roller Coaster and Golf Course.'],
  'veh:ice skates': ['⛸️', 'Ride · ice skates', 'High lakes in Ladakh freeze hard enough in winter for skating and ice hockey.', 'Ice hockey is one of the most popular winter sports in Ladakh.'],
  'Paraglider': ['🪂', 'Your glider', 'A paraglider has no rigid frame: the air filling its cells gives the wing its shape.', 'Pilots climb in thermals, bubbles of warm air rising off sunlit ground.', 'A good glider covers about 9 m forward for every metre it sinks.'],
  // ---- animals in the villages
  'an:cow': ['🐄', 'Animal · zebu cow', 'Indian cattle are zebu, with a hump over the shoulders and a loose dewlap.', 'The cow is sacred in Hinduism and roams freely through towns and villages.'],
  'an:goat': ['🐐', 'Animal · goat', 'Gaddi shepherds drive their goats and sheep up to the high pastures every summer.', 'Goats can climb rocky slopes too steep for most other livestock.'],
  'an:dog': ['🐕', 'Animal · Indian pariah dog', 'The Indian pariah dog is one of the oldest dog breeds in the world.', 'Village dogs adopt a street or a house and guard it at night.'],
  'an:yak': ['🐂', 'Animal · yak', 'Yaks live from about 3,000 m up to over 5,000 m.', 'Their long hair and thick undercoat keep them warm far below freezing.', 'Ladakhis use yak milk, butter, wool and dung.'],
  'an:sheep': ['🐑', 'Animal · sheep', 'Changthangi sheep and goats of Ladakh give fine wool against the cold.', 'Herds move to new grazing with the seasons.'],
  'an:monkey': ['🐒', 'Animal · rhesus macaque', 'Rhesus macaques gather at temples and ghats, where pilgrims feed them.', 'They are linked to Hanuman and are rarely harmed.', 'Hold on to your snacks!'],
  'an:camel': ['🐪', 'Animal · dromedary camel', 'The one-humped camel is the ship of the Thar desert.', 'Its hump stores fat, not water.', 'The Pushkar camel fair in Rajasthan gathers thousands of camels every autumn.'],
  // ---- people
  'pp:villager': ['🧑', 'People · villager', 'In the hills many men wear the Himachali topi, a round cap with a bright woven band.', 'Most hill families farm terraced fields of rice, maize and wheat, and keep a few animals.', 'Namaste is said with palms pressed together: "I bow to you".'],
  'pp:woman': ['👩', 'People · woman in salwar kurta', 'The salwar kurta, a long tunic over loose trousers, is worn all over north India.', 'Women in the hills often wear a dupatta or headscarf against sun and cold.', 'Bright colours are worn for festivals, weddings and fairs.'],
  'pp:monk': ['🧘', 'People · Buddhist monk', 'Tibetan Buddhist monks wear maroon and saffron robes.', 'Young monks study scripture, debate and chanting in the monastery for many years.', 'Prayer wheels are spun clockwise; each turn is said to send prayers out into the world.'],
  'pp:sadhu': ['🕉️', 'People · sadhu', 'A sadhu is a holy man who has given up home and possessions for a spiritual life.', 'Saffron robes are the colour of renunciation, and of fire.', 'Shaiva sadhus often smear sacred ash on their skin and carry a trident.'],
  'pp:child': ['🧒', 'People · child', 'India has over 400 million people under 18, more than any other country.', 'Cricket is played in every lane, field and courtyard.'],
  // ---- trees and houses
  'tree:deodar': ['🌲', 'Tree · deodar cedar', 'Deodar comes from Sanskrit devadaru, "timber of the gods".', 'It is the state tree of Himachal Pradesh and grows to over 50 m.', 'Its scented, rot-proof wood is used for temples and old Himalayan houses.'],
  'tree:chir': ['🌲', 'Tree · chir pine', 'Chir pine grows on the lower, warmer slopes of the Himalaya, below about 2,200 m.', 'Its long needles grow in bunches of three.', 'Resin tapped from it is made into turpentine.'],
  'house': ['🏠', 'Home · Himalayan village house', 'Old hill houses are built kath-kuni style: layers of stone and deodar timber with no mortar.', 'The timber layers let the walls flex, so they stand up well to earthquakes.', 'Slate roofs shed the heavy snow; families often live upstairs above the animals.'],
  // ---- wildlife
  'wild:Asiatic lion': ['🦁', 'Wildlife · endangered', 'The last wild Asiatic lions live only in and around Gir forest in Gujarat.', 'Their numbers have grown from about 20 a century ago to over 650.'],
  'wild:Bengal tiger': ['🐅', 'Wildlife · national animal', 'The tiger is the national animal of India.', 'India has about three-quarters of the world\'s wild tigers.', 'No two tigers have the same stripe pattern.'],
  'wild:Greater flamingo': ['🦩', 'Wildlife · bird', 'Huge flocks breed in the Rann of Kutch, called Flamingo City.', 'Their pink comes from pigments in the algae and shrimp they eat.'],
  'wild:Indian elephant': ['🐘', 'Wildlife · heritage animal', 'The elephant is India\'s national heritage animal.', 'Herds are led by the oldest female, the matriarch.', 'An elephant can eat about 150 kg of food a day.'],
  'wild:Indian peafowl': ['🦚', 'Wildlife · national bird', 'The peacock is the national bird of India.', 'Only the male has the long train of eye-spotted feathers, which he fans in display.'],
  'wild:Dromedary camel': ['🐪', 'Wildlife · desert', 'Camels can drink about 100 litres of water in ten minutes.', 'They close their nostrils against blowing sand.'],
  'wild:Indian wild ass': ['🫏', 'Wildlife · khur', 'The Indian wild ass, or khur, lives only in the Little Rann of Kutch and the land around it.', 'It can run at about 70 km/h across the flat salt.'],
  'wild:Spotted deer': ['🦌', 'Wildlife · chital', 'Chital keep their white spots all their lives.', 'Their alarm call warns the forest when a tiger is near.'],
  'wild:Snow leopard': ['🐆', 'Wildlife · high Himalaya', 'The snow leopard is called the ghost of the mountains: it is very rarely seen.', 'It uses its long thick tail for balance and as a scarf.', 'Spiti and Ladakh are among the best places to look for it.'],
  'wild:One-horned rhino': ['🦏', 'Wildlife · vulnerable', 'The Indian rhino\'s horn is made of keratin, like your fingernails.', 'Its thick skin falls in folds that look like armour plates.', 'Conservation has brought it back from fewer than 200 to over 4,000.'],
};
// the places of the circuits: what sort of place, then how far it really is from the site it is gathered round
const STOP_ICON = { ghat: '🪔', bay: '🏖️', bayghat: '🪔', bayport: '⚓', fort: '🏰', towerfort: '🏰', gatefort: '🏰', flatfort: '🏰', shorefort: '🏰', palace: '🏛️', shippalace: '🏛️', lakepalace: '🏛️', haveli: '🏘️', market: '🛍️', village: '🛖', towers: '🏙️', lake: '💧', wetland: '🦩', dam: '🌊', buddhalake: '🗿', dargah: '🕌', shoredargah: '🕌', mosque: '🕌', church: '⛪', gurudwara: '🪯', stupa: '☸️', gompa: '☸️', buddha: '🗿', caves: '🗿', falls: '💦', garden: '🌷', grove: '🌳', tea: '🍃', dunes: '🐪', camp: '⛺', safari: '🐅', beach: '🏖️', harbour: '⛵', lighthouse: '🗼', seabridge: '🌉', highbridge: '🌉', pass: '🏔️', station: '🚉', stadium: '🚀', geysers: '🌋' };
const STOP_WORD = { ghat: 'Bathing ghat', towerfort: 'Fort', gatefort: 'Fort', flatfort: 'Fort', shorefort: 'Sea fort', jail: 'Memorial', shippalace: 'Palace', lakepalace: 'Lake palace', buddhalake: 'Lake', haveli: 'Old town', towers: 'City', jain: 'Jain temple', keralatemple: 'Temple', gopuram: 'Temple', rocktemple: 'Temple', hilltemple: 'Hill temple', shoredargah: 'Dargah', cenotaphs: 'Royal memorials', lotus: 'House of worship', gompa: 'Monastery', buddha: 'Statue', bird: 'Sculpture', rockmemorial: 'Sea rock', caperock: 'Sea rock', stables: 'Royal building', tower: 'Minaret', garden: 'Gardens', grove: 'Forest', tea: 'Hill gardens', dunes: 'Dunes', safari: 'Wildlife', seabridge: 'Sea bridge', highbridge: 'High bridge', pass: 'Viewpoint', stadium: 'Space', geysers: 'Mud volcanoes' };
for (const q of STOPS) { const w = STOP_WORD[q.kind] || q.kind[0].toUpperCase() + q.kind.slice(1), dir = ['east', 'north-east', 'north', 'north-west', 'west', 'south-west', 'south', 'south-east'][((Math.round(q.a / (Math.PI / 4)) % 8) + 8) % 8];
  if (!SCAN[q.name]) SCAN[q.name] = [STOP_ICON[q.kind] || (CK[q.kind].holy ? '🛕' : '📍'), w + ' · ' + SITE_REG[q.si][0], 'In the real world it is about ' + (q.km < 10 ? q.km.toFixed(1) : Math.round(q.km)) + ' km ' + dir + ' of ' + SITES[q.si].name + '. Here the road is far shorter.']; }
const SCAN_IDS = Object.keys(SCAN);
let scanPress = false, SCAN_TREES = null, SCAN_HOUSES = null;   // tree and house instances, set when the world is built
const scan = { t: -1, id: '', x: 0, y: 0, z: 0, hint: '' };
// candidate targets: [id, x, y, z, radius]; built when you press X (once per scan, not per frame)
function scanCandidates(g) {
  const L = [], H = (x, z) => drawnHeight(x, z);
  for (const P of PLACES) if (SCAN[P.name]) L.push([P.name, P.x, H(P.x, P.z) + (P.site ? 9 : 20), P.z, P.site ? 160 : 300]);
  for (const S of SITES) if (S.name === 'Nageshwar') { const x = S.cx + NAGESH_STATUE[0], z = S.cz + NAGESH_STATUE[1]; L.push(['Seated Shiva', x, H(x, z) + 14, z, 20]); }
  for (const G of GHATS) { const x = ghatTop(G[1]) + 60, z = G[1]; L.push(['ghat:' + G[0], x, H(x, z) + 4, z, 50]); }
  if (g.px < -25000 && g.px > -80000) { const x = kashiGX(g.pz), z = g.pz + 200; L.push(['Ganga', x, KASHI.wl, z, 200]); }
  if (g.px > 20000 && g.pz < 15000) { const x = raftRiverX(g.pz + 60), z = g.pz + 60; L.push(['Ganga', x, H(x, z), z, 40]); }
  if (Math.hypot(g.px - STATION.x, g.pz - STATION.z) < 3000) L.push(['Toy train', STATION.x, H(STATION.x, STATION.z) + 2, STATION.z, 40]);
  if (yj.on && yj.mode === JM.TRAIN) L.push(['Express train', g.px, g.py, g.pz, 30]);
  for (let i = 0; i < pp.alive.length; i++) if (pp.alive[i]) L.push(['pp:' + ['villager', 'woman', 'monk', 'sadhu', 'child'][pp.kind[i]], pp.x[i], H(pp.x[i], pp.z[i]) + 1, pp.z[i], 1.5]);
  if (SCAN_TREES) for (let i = 0; i < SCAN_TREES.count; i++) { const o = i * 12, x = SCAN_TREES.data[o], z = SCAN_TREES.data[o + 2]; if (Math.abs(x - g.px) < 150 && Math.abs(z - g.pz) < 150) { const y = SCAN_TREES.data[o + 1]; L.push([y - altOffset(x, z) > 2000 ? 'tree:deodar' : 'tree:chir', x, y + SCAN_TREES.data[o + 4] * 0.4, z, SCAN_TREES.data[o + 3] * 0.6]); } }
  if (SCAN_HOUSES) for (let i = 0; i < SCAN_HOUSES.count; i += 2) { const o = i * 12, x = SCAN_HOUSES.data[o], z = SCAN_HOUSES.data[o + 2]; if (Math.abs(x - g.px) < 200 && Math.abs(z - g.pz) < 200) L.push(['house', x, SCAN_HOUSES.data[o + 1] + 2, z, 5]); }
  for (let i = 0; i < an.alive.length; i++) if (an.alive[i]) L.push(['an:' + AN_NAME[an.kind[i]], an.x[i], H(an.x[i], an.z[i]) + 1, an.z[i], 2.5]);
  for (let a = 0; a < WILD.length; a++) for (let n = 0; n < WN; n++) { const i = a * WN + n; if (bh.wx[i] !== undefined) L.push(['wild:' + WILD[a][0], bh.wx[i], H(bh.wx[i], bh.wz[i]) + 1.5, bh.wz[i], 3]); }
  return L;
}
// the target nearest the middle of the view (within reach); falls back to your own glider while flying
function scanPick(g) {
  let best = null, bs = 1e9;
  const agl = Math.max(0, g.py - drawnHeight(g.px, g.pz)), far = 1 + Math.min(6, agl / 120);
  for (const c of scanCandidates(g)) {
    const dx = c[1] - camX, dy = c[2] - camY, dz = c[3] - camZ, d = Math.hypot(dx, dy, dz);
    const reach = c[0].startsWith('an:') || c[0].startsWith('wild:') || c[0].startsWith('pp:') || c[0].startsWith('tree:') || c[0] === 'house' ? 160 : c[0].startsWith('ghat:') ? 900 : c[0] === 'Seated Shiva' ? 1500 : 6000;
    if (d > reach * (reach < 2000 ? far : Math.min(1.5, far)) || d < 0.5) continue;
    const cosA = (dx * camFX + dy * camFY + dz * camFZ) / d, ang = Math.acos(Math.min(1, cosA));
    const allow = Math.max(0.1, Math.atan(c[4] / d) * 1.5);   // a bit wider than the thing itself
    if (ang > allow) continue;
    const s = ang / allow + d * 0.00002;
    if (s < bs) { bs = s; best = c; }
  }
  if (!best) best = scanHere(g);
  if (!best && g.state === 'flying') best = ['Paraglider', g.px, g.py + 4, g.pz, 5];
  if (!best && g.state === 'vehicle') { const id = g.veh === VEH.YAK ? (desertAt(g.px, g.pz) ? 'an:camel' : 'an:yak') : g.veh === VEH.TRAIN ? 'Toy train' : 'veh:' + VEH_NAME[g.veh]; if (SCAN[id]) best = [id, g.px, g.py, g.pz, 3]; }
  return best;
}
// nothing in the sights: tell about where you are (the site world you're in, or the nearest place within 12 km)
function scanHere(g) {
  if (g.px < -80000) { const S = SITES[siteIdx(g.px, g.pz)], P = PLACES.find(p => p.name === S.name); return [S.name, P.x, drawnHeight(P.x, P.z) + 20, P.z, 100]; }
  let bi = -1, bd = 12000;
  for (let i = 0; i < PLACES.length; i++) { const P = PLACES[i], d = Math.hypot(P.x - g.px, P.z - g.pz); if (SCAN[P.name] && d < bd && !P.site) { bd = d; bi = i; } }
  if (bi < 0) return null;
  const P = PLACES[bi]; return [P.name, P.x, drawnHeight(P.x, P.z) + 20, P.z, 100];
}
// ---- the Darshak lens: pressing X raises the scanner to your eyes. The view swings to the target and zooms until it
// fills a binocular frame; a reticle closes in, locks and identifies it, then the report is read while you look.
// Phases (scan.t, s): 0-0.7 raise and zoom · 0.7-1.4 lock on · 1.4 identified, report starts · hold · lower (0.6 s).
const LENS_IN = 0.7, LENS_ID = 1.4, LENS_HOLD = 7.5, LENS_OUT = 0.6;
scan.lens = 0; scan.r = 10; scan.out = -1; scan.sx = 0; scan.sz = 0;
const lensEase = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
function scanStep(g, r, dt, press) {
  scan.hint = '';
  if (press) {
    if (scan.t >= 0 || scan.out >= 0 || (game.ui && game.ui.scanOpen && game.ui.scanOpen())) { scanLower(); if (game.ui && game.ui.scanClose) game.ui.scanClose(); return; }
    const c = scanPick(g);
    if (!c) { scan.t = -2; scan.hintT = 0; return; }
    scan.t = 0; scan.out = -1; scan.id = c[0]; scan.x = c[1]; scan.y = c[2]; scan.z = c[3]; scan.r = c[4]; scan.self = c[1] === g.px && c[3] === g.pz; scan.sx = g.px; scan.sz = g.pz; scan.done = false;
    sfx('orb');
  }
  if (scan.t === -2) { scan.hintT += dt; if (scan.hintT < 2.5) scan.hint = '📡 Nothing in the scanner\'s sights: turn the camera to a place, a building or an animal'; else scan.t = -1; return; }
  if (scan.out >= 0) { scan.out += dt; scan.lens = 1 - lensEase(scan.out / LENS_OUT); if (scan.out >= LENS_OUT) { scan.out = -1; scan.lens = 0; } return; }
  if (scan.t < 0) return;
  if (scan.self) { scan.x = g.px; scan.y = g.py + (g.state === 'flying' ? 4 : 0.5); scan.z = g.pz; }   // your own glider or ride moves with you
  scan.t += dt;
  scan.lens = lensEase(scan.t / LENS_IN);
  if (scan.t >= LENS_ID && !scan.done) {
    scan.done = true;
    const isNew = !(logbook.scans && logbook.scans[scan.id]);
    bh.out.push('scan:' + scan.id);
    if (isNew) { award(r, 300, '📡 New scanner entry'); r.coins += 3; }
    sfx('gate');
    if (game.ui && game.ui.scanShow) game.ui.scanShow(scan.id, isNew);
  }
  // lower the lens after a while, or as soon as you move off
  const onFoot = g.state === 'walking';
  if ((scan.t > LENS_HOLD && (!onFoot || !(game.ui && game.ui.scanOpen && game.ui.scanOpen()))) || scan.t > 45 || (onFoot && scan.done && Math.hypot(g.px - scan.sx, g.pz - scan.sz) > 1.5)) scanLower();
}
function scanLower() { if (scan.t >= 0) { scan.t = -1; scan.out = 0; } }
// camera hooks (game.js): look at the target and narrow the field of view to frame it
function scanLensCam() {
  if (scan.lens <= 0) return;
  const dx = scan.x - camX, dy = scan.y - camY, dz = scan.z - camZ, d = Math.hypot(dx, dy, dz) || 1, l = scan.lens;
  camFX += (dx / d - camFX) * l; camFY += (dy / d - camFY) * l; camFZ += (dz / d - camFZ) * l;
}
function scanLensFov(fov) {
  if (scan.lens <= 0) return fov;
  const d = Math.hypot(scan.x - camX, scan.y - camY, scan.z - camZ) || 1;
  const fit = Math.max(2.5 * DEG, Math.min(55 * DEG, 2 * Math.atan(Math.min(scan.r, 60) * 1.1 / d)));
  return fov + (Math.min(fov, fit) - fov) * scan.lens;
}
// the device: a glowing handset at your eyes while the lens is up, and lock-on markers around the target once locked
function writeScan(g, k, time) {
  if (scan.lens <= 0) return k;
  const sx = Math.sin(g.heading), sz = Math.cos(g.heading), hx = g.px + sx * 0.35, hz = g.pz + sz * 0.35, hy = g.py + 0.55;
  putActor(k++, hx, hy, hz, 5, 0, 0, 0, 0.07, 0.3, 0.95, 1.0, 2.2 * scan.lens, 0, 0);
  if (scan.t >= LENS_IN || scan.t < 0) {
    const d = Math.hypot(scan.x - camX, scan.y - camY, scan.z - camZ), p = 0.5 + 0.5 * Math.sin(time * 6), rad = scan.r * (1.15 + 0.1 * p), sz2 = Math.max(0.12, d * 0.0025);
    for (let a = 0; a < 4; a++) { const t = a / 4 * 6.283 + time * 0.8; putActor(k++, scan.x + Math.cos(t) * rad, scan.y, scan.z + Math.sin(t) * rad, 5, 0, 0, 0, sz2, 0.3, 0.95, 1.0, 1.6 * scan.lens, 0, 0); }
  }
  return k;
}
// the binocular overlay (DOM): two eyepieces (one round magnifier on tall screens), reticle, readouts
let lensEl = null, lensState = '';
function scanHud(g) {
  if (!lensEl) {
    lensEl = document.createElement('div'); lensEl.id = 'lens';
    lensEl.innerHTML = '<div class="lens-mask"></div><div class="lens-ret"><i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i><b class="ring"></b><b class="sweep"></b><b class="dot"></b></div>' +
      '<div class="lens-read top"></div><div class="lens-read bot"></div>';
    document.body.appendChild(lensEl);
  }
  if (scan.lens <= 0) { if (lensState !== 'off') { lensEl.style.opacity = 0; lensEl.className = ''; lensState = 'off'; document.body.classList.remove('lensing'); } return; }
  if (lensState !== 'on') document.body.classList.add('lensing');
  lensState = 'on';
  lensEl.style.opacity = Math.min(1, scan.lens * 1.3).toFixed(2);
  const ph = scan.t < 0 ? 'id' : scan.t < LENS_IN ? 'acq' : scan.t < LENS_ID ? 'lock' : 'id';
  const tall = innerHeight > innerWidth * 1.05;
  const cls = 'on ' + ph + (tall ? ' mono' : '');
  if (lensEl.className !== cls) lensEl.className = cls;
  lensEl.style.setProperty('--k', (1 - lensEase(Math.min(1, Math.max(0, (scan.t - LENS_IN) / (LENS_ID - LENS_IN))))).toFixed(3));
  if (frameN % 6) return;
  const d = Math.hypot(scan.x - g.px, scan.z - g.pz), brg = (Math.atan2(scan.x - g.px, scan.z - g.pz) / DEG + 360) % 360;
  const alt = Math.round(scan.y - 20 * (scan.r > 50 ? 1 : 0) - altOffset(scan.x, scan.z));
  const fov0 = 70 * DEG, zoom = fov0 / scanLensFov(fov0);
  const status = ph === 'acq' ? 'ACQUIRING…' : ph === 'lock' ? 'LOCKING ON · ' + Math.round((scan.t - LENS_IN) / (LENS_ID - LENS_IN) * 100) + '%' : 'IDENTIFIED · ' + (game.ui && game.ui.scanTitle ? game.ui.scanTitle(scan.id) : scan.id);
  lensEl.querySelector('.top').textContent = '📡 DARSHAK  ·  ZOOM ×' + zoom.toFixed(1) + '  ·  ' + (d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km') + '  ·  BRG ' + String(Math.round(brg)).padStart(3, '0') + '°  ·  ALT ' + alt + ' m';
  lensEl.querySelector('.bot').textContent = status + (ph === 'id' ? (g.state === 'walking' ? '   ·   X or walk to lower the lens' : '   ·   X to lower the lens') : '');
}
