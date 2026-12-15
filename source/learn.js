// ---- Gyaan: learning India by playing. Fourteen small games, all DOM-free (the phone's 📚 Gyaan app and the answer
// panel in ui.js / game.js draw them). Progress lives in logbook.learn (lrnBook below); anything worth a toast is
// queued in lrn.out as 'learn|title|line' for the UI to show and save.
//   1 Pehchaan "where am I?" · 2 Nadi Yatra river journeys · 3 Rajya stamps · 4 Dakiya, the postman (PIN codes)
//   5 Bhasha phrasebook (villagers greet you in their language) · 6 Khet se Thali (crops from the air)
//   7 Haath ka Hunar (crafts at the dhaba) · 8 Itihaas cards and the timeline · 9 Azadi ki Udaan, the freedom trail
//   10 Katha trails across faiths · 11 the monsoon chase · 12 Taaron ki Udaan, the night sky · 13 Kalam's notebook
//   14 Place Antakshari and Aaj ka Sawaal, one question a day
// Facts are kept to what standard references agree on (state symbols as the states list them, IMD's normal monsoon
// onset dates, India Post's PIN zones); where a source is unsure the game says "about" or leaves it out. ----

// 5 · languages: [name, phrase in its script, romanised, meaning, thank-you (script), thank-you (romanised), where, scheduled
// (one of the 22 languages in the Eighth Schedule), family group so a quiz never offers two look-alike greetings]
const LANGS = [
  ['Hindi', 'नमस्ते', 'Namaste', 'I bow to you', 'धन्यवाद', 'Dhanyavaad', 'the north and centre: India\'s most spoken language', 1, 'hi'],
  ['Tamil', 'வணக்கம்', 'Vanakkam', 'greetings, I bow to you', 'நன்றி', 'Nandri', 'Tamil Nadu: one of the oldest living classical languages', 1, 'ta'],
  ['Telugu', 'నమస్కారం', 'Namaskaram', 'I bow to you', 'ధన్యవాదాలు', 'Dhanyavaadaalu', 'Andhra Pradesh and Telangana', 1, 'te'],
  ['Kannada', 'ನಮಸ್ಕಾರ', 'Namaskara', 'I bow to you', 'ಧನ್ಯವಾದ', 'Dhanyavaada', 'Karnataka', 1, 'kn'],
  ['Malayalam', 'നമസ്കാരം', 'Namaskaram', 'I bow to you', 'നന്ദി', 'Nanni', 'Kerala', 1, 'ml'],
  ['Marathi', 'नमस्कार', 'Namaskar', 'I bow to you', 'धन्यवाद', 'Dhanyavaad', 'Maharashtra', 1, 'mr'],
  ['Gujarati', 'કેમ છો?', 'Kem chho?', 'how are you?', 'આભાર', 'Aabhaar', 'Gujarat', 1, 'gu'],
  ['Bengali', 'নমস্কার', 'Nomoshkar', 'I bow to you', 'ধন্যবাদ', 'Dhonnobad', 'West Bengal and Tripura', 1, 'bn'],
  ['Odia', 'ନମସ୍କାର', 'Namaskara', 'I bow to you', 'ଧନ୍ୟବାଦ', 'Dhanyabaada', 'Odisha', 1, 'or'],
  ['Punjabi', 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ', 'Sat Sri Akal', 'truth is the timeless Lord', 'ਧੰਨਵਾਦ', 'Dhannvaad', 'Punjab, written in Gurmukhi', 1, 'pa'],
  ['Assamese', 'নমস্কাৰ', 'Nomoskar', 'I bow to you', 'ধন্যবাদ', 'Dhonyobad', 'Assam', 1, 'as'],
  ['Kashmiri', 'السلام علیکم', 'Assalaam-o-alaikum', 'peace be upon you', 'شُکریہ', 'Shukriya', 'the Kashmir valley', 1, 'ks'],
  ['Urdu', 'آداب', 'Aadaab', 'my respects', 'شکریہ', 'Shukriya', 'Hyderabad, Lucknow and old Delhi', 1, 'ur'],
  ['Konkani', 'देव बरें करूं', 'Dev borem korum', 'thank you (God bless you)', '', '', 'Goa and the Konkan coast', 1, 'kok'],
  ['Nepali', 'सन्चै हुनुहुन्छ?', 'Sanchai hunuhuncha?', 'are you well?', 'धन्यवाद', 'Dhanyabad', 'Sikkim and the Darjeeling hills', 1, 'ne'],
  ['Santali', 'ᱡᱚᱦᱟᱨ', 'Johar', 'greetings, with respect', '', '', 'Jharkhand, written in its own Ol Chiki script', 1, 'sat'],
  ['Pahari', 'राम राम', 'Ram Ram', 'hello (in the name of Ram)', '', '', 'the hills of Himachal Pradesh', 0, 'hi'],
  ['Rajasthani', 'खम्मा घणी', 'Khamma Ghani', 'a respectful hello', '', '', 'Rajasthan', 0, 'hi'],
  ['Ladakhi', 'ཇུ་ལེ', 'Julley', 'hello, thank you and goodbye, all in one word', '', '', 'Ladakh', 0, 'bo'],
  ['Bhoti', 'བཀྲ་ཤིས་བདེ་ལེགས', 'Tashi Delek', 'blessings and good luck', 'ཐུགས་རྗེ་ཆེ', 'Thukje che', 'Tibetan-speaking places: Spiti, McLeod Ganj, Tawang', 0, 'bo'],
  ['Khasi', '', 'Khublei', 'thank you, God bless you, and hello', '', '', 'the Khasi hills of Meghalaya', 0, 'kha'],
  ['Kumaoni', 'पैलाग', 'Pailaag', 'I touch your feet: said to elders', '', '', 'Kumaon in Uttarakhand', 0, 'hi'],
  ['Magahi', 'प्रणाम', 'Pranaam', 'my respectful greetings', '', '', 'south Bihar, around Gaya', 0, 'hi'],
  ['Manipuri', 'ꯈꯨꯔꯨꯝꯖꯔꯤ', 'Khurumjari', 'I greet you with respect', '', '', 'Manipur, written in its own Meitei Mayek script', 1, 'mni'],
];
const WORLD_LANG = [16, 0, 0, 6, 2, 0, 0, 5, 5, 15, 6, 1, 5, 0, 0, 17, 9, 5, 12, 3, 8, 1, 17, 10, 20, 0, 18, 2, 2, 4, 1, 6, 4, 7, 13, 4,
  14, 19, 16, 19, 16, 16, 21, 0, 0, 0, 11, 11, 11, 0, 18, 18, 0, 4, 1, 3, 1, 1, 17, 5, 17, 5, 0, 0, 8, 22, 14, 19,
  2, 0, 3, 1, 5, 3, 1, 5, 13, 3,
  17, 17, 17, 0, 6, 6, 1, 8, 3, 10, 23, 0, 21,
  17, 0, 6, 3, 5, 5, 2, 1, 17, 7, 5, 10, 9, 3, 2];

// 3 · states and union territories with a world: [name, capital, main language, state animal, state bird]
const STATES = [
  ['Himachal Pradesh', 'Shimla', 'Hindi, and Pahari in the hills', 'Snow leopard', 'Western tragopan (jujurana)'],
  ['Uttarakhand', 'Dehradun (winter) · Gairsain (summer)', 'Hindi, Garhwali and Kumaoni', 'Alpine musk deer', 'Himalayan monal'],
  ['Uttar Pradesh', 'Lucknow', 'Hindi', 'Swamp deer (barasingha)', 'Sarus crane'],
  ['Gujarat', 'Gandhinagar', 'Gujarati', 'Asiatic lion', 'Greater flamingo'],
  ['Andhra Pradesh', 'Amaravati', 'Telugu', 'Blackbuck', 'Rose-ringed parakeet'],
  ['Madhya Pradesh', 'Bhopal', 'Hindi', 'Barasingha', 'Indian paradise flycatcher'],
  ['Maharashtra', 'Mumbai', 'Marathi', 'Indian giant squirrel', 'Yellow-footed green pigeon'],
  ['Jharkhand', 'Ranchi', 'Hindi, Santali and others', 'Indian elephant', 'Asian koel'],
  ['Tamil Nadu', 'Chennai', 'Tamil', 'Nilgiri tahr', 'Emerald dove'],
  ['Delhi', 'New Delhi', 'Hindi', 'Nilgai', 'House sparrow'],
  ['Rajasthan', 'Jaipur', 'Hindi and Rajasthani', 'Camel', 'Great Indian bustard (godawan)'],
  ['Punjab', 'Chandigarh', 'Punjabi', 'Blackbuck', 'Northern goshawk (baaz)'],
  ['Telangana', 'Hyderabad', 'Telugu and Urdu', 'Chital (spotted deer)', 'Indian roller (palapitta)'],
  ['Karnataka', 'Bengaluru', 'Kannada', 'Indian elephant', 'Indian roller'],
  ['Odisha', 'Bhubaneswar', 'Odia', 'Sambar deer', 'Indian roller'],
  ['Assam', 'Dispur', 'Assamese', 'One-horned rhinoceros', 'White-winged wood duck'],
  ['Meghalaya', 'Shillong', 'Khasi, Garo and English', 'Clouded leopard', 'Hill myna'],
  ['Andaman and Nicobar Islands', 'Sri Vijaya Puram (Port Blair)', 'Hindi and Bengali', 'Dugong', 'Andaman wood pigeon'],
  ['Ladakh', 'Leh', 'Ladakhi', 'Snow leopard', 'Black-necked crane'],
  ['Kerala', 'Thiruvananthapuram', 'Malayalam', 'Indian elephant', 'Great hornbill'],
  ['West Bengal', 'Kolkata', 'Bengali', 'Fishing cat', 'White-throated kingfisher'],
  ['Goa', 'Panaji', 'Konkani', 'Gaur', 'Flame-throated bulbul'],
  ['Jammu and Kashmir', 'Srinagar (summer) · Jammu (winter)', 'Kashmiri, Dogri and Urdu', 'Hangul (Kashmir stag)', ''],
  ['Bihar', 'Patna', 'Hindi, Magahi, Maithili and Bhojpuri', 'Gaur', 'House sparrow'],
  ['Sikkim', 'Gangtok', 'Nepali', 'Red panda', 'Blood pheasant'],
  ['Arunachal Pradesh', 'Itanagar', 'Monpa, Nyishi, Adi and many more', 'Mithun', 'Great hornbill'],
  ['Haryana', 'Chandigarh', 'Haryanvi and Hindi', 'Blackbuck', 'Black francolin'],
  ['Manipur', 'Imphal', 'Meitei (Manipuri)', 'Sangai (brow-antlered deer)', 'Mrs Hume\'s pheasant (nongin)'],
  ['Puducherry', 'Puducherry', 'Tamil, Telugu, Malayalam, French and English', 'Indian palm squirrel', 'Asian koel'],
  ['Chandigarh', 'Chandigarh', 'Hindi, Punjabi and English', 'Indian grey mongoose', 'Indian grey hornbill'],
];
const STATES_LATER = ['Chhattisgarh', 'Mizoram', 'Nagaland', 'Tripura', 'Lakshadweep', 'Dadra and Nagar Haveli and Daman and Diu'];
const WORLD_STATE = [0, 1, 2, 3, 4, 5, 5, 6, 6, 7, 3, 8, 6, 2, 9, 10, 11, 6, 12, 13, 14, 8, 10, 15, 16, 17, 18, 12, 4, 19, 8, 3, 19, 20, 21, 19,
  20, 0, 0, 0, 0, 0, 1, 1, 1, 1, 22, 22, 22, 22, 18, 18, 2, 19, 8, 13, 8, 8, 10, 6, 10, 6, 5, 5, 14, 23, 24, 25,
  12, 26, 13, 8, 6, 13, 8, 6, 21, 13,
  10, 10, 10, 5, 3, 3, 28, 14, 13, 15, 27, 25, 1,
  10, 9, 3, 13, 6, 6, 12, 8, 10, 20, 6, 15, 29, 13, 4];

// 4 · Dakiya: real head-post-office PIN codes of the worlds' towns. The first digit is the zone, the first two the postal
// circle, and the last three the delivery post office (India Post; PIN codes began on 15 August 1972).
const PIN_ZONES = ['', 'Delhi, Haryana, Punjab, Himachal, J&K, Ladakh, Chandigarh', 'Uttar Pradesh, Uttarakhand', 'Rajasthan, Gujarat, Dadra & Nagar Haveli and Daman & Diu',
  'Maharashtra, Goa, Madhya Pradesh, Chhattisgarh', 'Andhra Pradesh, Telangana, Karnataka', 'Tamil Nadu, Kerala, Puducherry, Lakshadweep',
  'West Bengal, Odisha, the North-East, Sikkim, Andaman & Nicobar', 'Bihar, Jharkhand', 'the Army Postal Service'];
const PINS = [['110001', 'New Delhi', 14], ['282001', 'Agra', 13], ['221001', 'Varanasi', 2], ['211001', 'Prayagraj', 52], ['249401', 'Haridwar', 45],
  ['263001', 'Nainital', 42], ['171001', 'Shimla', 38], ['190001', 'Srinagar', 47], ['194101', 'Leh', 26], ['143001', 'Amritsar', 16],
  ['302001', 'Jaipur', 15], ['345001', 'Jaisalmer', 22], ['313001', 'Udaipur', 58], ['362268', 'Somnath', 3], ['400001', 'Mumbai', 17],
  ['500001', 'Hyderabad', 18], ['570001', 'Mysuru', 55], ['625001', 'Madurai', 21], ['629702', 'Kanyakumari', 56], ['643001', 'Ooty', 54],
  ['688001', 'Alappuzha', 32], ['752001', 'Puri', 64], ['737101', 'Gangtok', 66], ['734101', 'Darjeeling', 36], ['744101', 'Sri Vijaya Puram', 25],
  ['824231', 'Bodh Gaya', 65], ['814112', 'Deoghar', 9], ['790104', 'Tawang', 67], ['471606', 'Khajuraho', 62], ['456001', 'Ujjain', 5], ['623526', 'Rameswaram', 11],
  ['600001', 'Chennai', 71], ['122001', 'Gurugram', 69], ['410401', 'Lonavala', 72], ['571201', 'Madikeri', 73], ['624101', 'Kodaikanal', 74], ['412806', 'Mahabaleshwar', 75], ['403516', 'Calangute', 76],
  ['312001', 'Chittorgarh', 78], ['605001', 'Puducherry', 84], ['581326', 'Gokarna', 86], ['795001', 'Imphal', 88], ['791120', 'Ziro', 89],
  ['313301', 'Nathdwara', 99], ['700001', 'Kolkata', 100], ['160001', 'Chandigarh', 103], ['586101', 'Vijayapura', 104]];
const POST_NAMES = ['Lakshmi Amma', 'Ravi Kumar', 'Fatima Begum', 'Gurpreet Kaur', 'Tenzin Norbu', 'Anil Bhai', 'Meera Devi', 'Joseph Thomas', 'Bishnu Sharma', 'Pooja Patel'];

// 6 · crops to spot from the air: [crop, icon, world, fact]
const CROPS = [
  ['Tea', '🍃', 53, 'Munnar\'s tea gardens climb to about 2,000 m. The bushes are pruned waist-high so the top two leaves and a bud can be picked by hand.'],
  ['Assam tea', '🫖', 23, 'Assam grows more tea than any other state. A wild tea plant native to Assam was found here in the 1820s, and gardens followed.'],
  ['Saffron', '🌸', 47, 'Kashmir saffron grows at Pampore near Srinagar. It flowers in late autumn, and each flower gives just three red threads.'],
  ['Apples', '🍎', 38, 'Apples came to Himachal in 1916, when Samuel Evans Stokes planted American trees at Thanedar near Shimla.'],
  ['Wheat', '🌾', 16, 'Punjab, the "granary of India", grows wheat in winter (the rabi season) and rice in the monsoon (kharif).'],
  ['Rice below the sea', '🌱', 32, 'In Kuttanad, farmers grow rice on fields one to two metres below sea level, kept dry by dykes.'],
  ['Bajra', '🌾', 22, 'Bajra (pearl millet) needs very little rain, so it is the grain of the Thar. Rajasthan grows more of it than any other state.'],
  ['Mysore jasmine', '🌼', 55, 'Mysore mallige, the jasmine of Mysuru, has its own Geographical Indication tag, like Darjeeling tea.'],
  ['Groundnut', '🥜', 3, 'Gujarat grows the most groundnut in India, much of it on the black soils of Saurashtra.'],
  ['Mustard', '💛', 15, 'Rajasthan grows the most mustard in India: in winter the fields turn bright yellow.'],
];

// 7 · crafts shown at each world's dhaba once you have tasted the dish: [craft, world, what it is]
const CRAFTS = [
  ['Madhubani painting', 65, 'from Mithila in north Bihar: bright figures and patterns painted with fingers, twigs and nib pens'],
  ['Pattachitra', 64, 'cloth scroll paintings of Jagannath\'s stories, made in the painters\' village of Raghurajpur near Puri'],
  ['Channapatna toys', 55, 'smooth lacquered wooden toys from Channapatna, between Mysuru and Bengaluru'],
  ['Blue pottery', 15, 'Jaipur\'s blue-and-white pottery, made from quartz rather than clay'],
  ['Papier-mâché', 47, 'Kashmiri boxes and baubles of paper pulp, painted with chinar leaves and flowers'],
  ['Banarasi silk', 2, 'silk saris woven in Varanasi with gold and silver zari'],
  ['Chamba rumal', 41, 'embroidered handkerchiefs from Chamba, stitched so both sides look the same'],
  ['Kangra miniature', 0, 'fine paintings from the Kangra valley, often of Radha and Krishna in the hills'],
  ['Lac bangles', 18, 'bangles of lac set with glass stones, sold in Laad Bazaar beside the Charminar'],
  ['Rogan art', 31, 'patterns painted with thick castor-oil paint, kept alive by a family in Nirona, Kutch'],
  ['Pietra dura', 13, 'marble inlaid with coloured stones (parchin kari), the craft that decorates the Taj Mahal'],
  ['Phulkari', 16, 'Punjab\'s "flower work": bright silk embroidery on shawls'],
  ['Kathputli puppets', 22, 'Rajasthan\'s string puppets, made to tell old stories'],
  ['Muga silk', 23, 'the golden silk found only in Assam'],
  ['Thangka', 39, 'Tibetan Buddhist scroll paintings, painted at McLeod Ganj'],
  ['Stone carving', 57, 'Mamallapuram\'s sculptors still carve granite, as their ancestors carved the Shore Temple'],
  ['Sungudi saris', 21, 'Madurai\'s tie-dyed cotton saris, dotted in patterns'],
  ['Warli painting', 17, 'white stick figures of the Warli people, who live north of Mumbai'],
  ['Coir', 32, 'rope and mats made from coconut husk: Alappuzha is the home of India\'s coir'],
  ['Sohrai painting', 9, 'Jharkhand\'s harvest-time wall paintings of animals and plants'],
];

// 8 · Itihaas cards: [name, year used to sort, when (as said), what happened, world]
const ERAS = [
  ['Sanchi Stupa', -250, '3rd century BCE', 'Emperor Ashoka raised the first stupa over relics of the Buddha', 5],
  ['Ajanta Caves', -150, 'from the 2nd century BCE', 'monks began cutting cave halls into the rock; the famous paintings came around the 5th century CE', 61],
  ['Mahabodhi Temple', 500, 'about the 5th–6th century CE', 'the brick temple was built where the Buddha found enlightenment; Ashoka had set up a shrine here centuries before', 65],
  ['Shore Temple', 700, 'about 700 CE', 'the Pallava king Narasimhavarman II (Rajasimha) built it in granite at Mamallapuram', 57],
  ['Khajuraho', 1030, 'about 950–1050', 'the Chandela kings built the temples; the Kandariya Mahadeva is the grandest', 62],
  ['Jaisalmer Fort', 1156, '1156', 'Rawal Jaisal founded the golden fort on Trikuta hill', 22],
  ['Konark Sun Temple', 1250, 'about 1250', 'King Narasimhadeva I built it as the Sun god\'s chariot, with 24 stone wheels', 20],
  ['Hampi', 1336, '1336', 'the Vijayanagara empire was founded; Hampi became its capital', 19],
  ['Golden Temple', 1589, '1580s–1604', 'Guru Arjan Dev built the Harmandir Sahib and installed the Adi Granth in 1604', 16],
  ['Charminar', 1591, '1591', 'Muhammad Quli Qutb Shah built it at the heart of his new city, Hyderabad', 18],
  ['Taj Mahal', 1632, '1632–1653', 'Shah Jahan built it in memory of Mumtaz Mahal', 13],
  ['Red Fort', 1639, '1639–1648', 'Shah Jahan built it for his new capital, Shahjahanabad', 14],
  ['Jantar Mantar', 1734, '1728–1734', 'Maharaja Jai Singh II built Jaipur\'s observatory; its giant sundial reads the time to about two seconds', 15],
  ['Hawa Mahal', 1799, '1799', 'Maharaja Sawai Pratap Singh built the "palace of winds" with 953 little windows', 15],
  ['Cellular Jail', 1906, '1896–1906', 'the British built the jail of "kala pani" for freedom fighters', 25],
  ['Mysuru Palace', 1912, '1897–1912', 'the Wodeyars rebuilt their palace after a fire', 55],
  ['Gateway of India', 1924, '1924', 'the arch was finished; in 1948 the last British troops left India through it', 17],
  ['Thumba', 1963, '1963', 'India\'s first rocket, a small Nike-Apache, rose from a church ground at Thumba on 21 November', 29],
];

// 2, 9, 10, 11 · trails: reach each stop in turn (a place, within 400 m, or a whole world)
const TRAILS = [
  { id: 'ganga', icon: '🌊', kind: 'Nadi Yatra', name: 'Ganga: mountains to the sea', stops: [
    [1, 'Ram Jhula', 'At Rishikesh the Ganga leaves the Himalaya. It begins as the Bhagirathi at Gaumukh, under the Gangotri glacier, and becomes the Ganga at Devprayag, where the Alaknanda joins it.'],
    [45, '', 'Haridwar means "gateway to God". Here the river reaches the plains, and every evening the aarti at Har Ki Pauri floats lamps on the water.'],
    [52, '', 'At Prayagraj the Yamuna joins the Ganga: the Triveni Sangam, where the Kumbh Mela gathers millions.'],
    [2, '', 'At Kashi the Ganga bends and flows north for a while, which is thought auspicious. The ghats line its west bank.'],
    [33, '', 'The Ganga and the Brahmaputra end in the world\'s largest delta. Its mangrove forest, the Sundarbans, is home to tigers that swim. The Ganga runs about 2,500 km in all.']] },
  { id: 'yamuna', icon: '🌊', kind: 'Nadi Yatra', name: 'Yamuna: Delhi to the Sangam', stops: [
    [14, '', 'The Yamuna rises at Yamunotri in the Garhwal Himalaya and flows past Delhi, where the Red Fort was built on its bank.'],
    [13, 'Taj Mahal', 'The Taj Mahal stands on a bend of the Yamuna. Shah Jahan could see it from the Agra Fort upstream.'],
    [52, '', 'The Yamuna ends here, at the Triveni Sangam with the Ganga. It is the Ganga\'s longest tributary, about 1,400 km.']] },
  { id: 'deccan', icon: '🌊', kind: 'Nadi Yatra', name: 'Rivers of the south and the west', stops: [
    [8, '', 'The Godavari, the longest river of peninsular India, begins at Brahmagiri hill by Trimbakeshwar and crosses the whole Deccan to the Bay of Bengal.'],
    [6, '', 'The Narmada flows WEST, into the Arabian Sea, against the way of most big Indian rivers. Omkareshwar is an island in it shaped like ॐ.'],
    [4, '', 'At Srisailam the Krishna cuts a deep gorge through the Nallamala hills; a big dam holds it back.'],
    [19, '', 'Hampi sits on the Tungabhadra, which joins the Krishna. Coracles, round basket-boats, still cross it.'],
    [55, '', 'The Kaveri flows past Srirangapatna near Mysuru. Its water is shared by Karnataka and Tamil Nadu.'],
    [34, '', 'Dudhsagar, the "sea of milk", is the Mandovi river falling about 300 m down the Western Ghats on its short run west to Goa.']] },
  { id: 'himrivers', icon: '🏔', kind: 'Nadi Yatra', name: 'Rivers of the Himalaya', stops: [
    [26, 'Thiksey Monastery', 'The Indus, which gave India its name, flows past Thiksey and Leh. It rises near Mount Kailash in Tibet.'],
    [50, '', 'The Shyok runs through Nubra, wide and braided over the grey sand, to join the Indus.'],
    [47, '', 'The Jhelum flows through Srinagar; the Dal Lake beside it is fed by springs and streams.'],
    [40, '', 'The Parvati river roars past Kasol to join the Beas, one of the five rivers that gave Punjab ("five waters") its name.'],
    [23, '', 'The Brahmaputra, wide as a sea in the monsoon, floods Kaziranga every year: the rhinos\' grasslands live on it.']] },
  { id: 'azadi', icon: '🇮🇳', kind: 'Azadi ki Udaan', name: 'The freedom trail', stops: [
    [25, 'Cellular Jail', 'Built in 1896–1906, the Cellular Jail held freedom fighters far from home, in "kala pani". Each prisoner had a cell of his own, so no one could talk.'],
    [16, 'Jallianwala Bagh', 'On 13 April 1919, Baisakhi day, soldiers under General Dyer fired on an unarmed crowd here. Hundreds died. Rabindranath Tagore gave back his knighthood in protest.'],
    [21, 'Gandhi Memorial Museum', 'In Madurai in September 1921, Gandhi decided to wear only a simple dhoti, like India\'s poorest. His Salt March of 1930 went from Sabarmati to Dandi, about 390 km on foot.'],
    [52, 'Chandra Shekhar Azad Park', 'On 27 February 1931, the revolutionary Chandra Shekhar Azad died in this park, never captured alive, as he had sworn.'],
    [52, 'Anand Bhavan', 'Anand Bhavan, the Nehru family home in Prayagraj, was a meeting place of the freedom movement. It is a museum now.'],
    [17, 'Gateway of India', 'On 8 August 1942, in a Mumbai maidan a few kilometres from here, Gandhi called on the British to Quit India: "Do or die". In 1948 the last British troops left through this arch.'],
    [14, 'Red Fort', 'On 16 August 1947, the day after Independence, Jawaharlal Nehru raised the flag at the Red Fort. Every Prime Minister has spoken here on 15 August since.'],
    [16, 'Wagah Border', 'Freedom came with the Partition of 1947. At Wagah, every evening since 1959, the flags of India and Pakistan come down together.'],
    [56, 'Gandhi Mandapam', 'In 1948 an urn of Gandhi\'s ashes was kept at this spot before they went into the sea. On his birthday, 2 October, sunlight falls on the place through a hole in the roof.'],
    [14, 'India Gate', 'India Gate remembers about 70,000 Indian soldiers who died in the First World War. Since 2022 the eternal flame burns at the National War Memorial beside it.']] },
  { id: 'ramayana', icon: '🏹', kind: 'Katha', name: 'The Ramayana trail', stops: [
    [8, 'Panchavati', 'In the Ramayana, Ram, Sita and Lakshman lived in exile at Panchavati, the "five banyans" on the Godavari. Sita was taken from here.'],
    [19, 'Anjanadri Hill', 'By Hampi\'s tradition this is Kishkindha, kingdom of the monkeys, and Anjanadri hill is where Hanuman was born.'],
    [11, 'Rameshwaram', 'Here Ram is said to have worshipped Shiva before crossing to Lanka; the Ramanathaswamy temple is one of the 12 Jyotirlingas.'],
    [11, 'Ram Setu Point', 'From Dhanushkodi a chain of shoals runs toward Sri Lanka: Ram Setu, the bridge of the story, called Adam\'s Bridge on old maps.']] },
  { id: 'buddha', icon: '☸', kind: 'Katha', name: 'In the steps of the Buddha', stops: [
    [65, 'Sujata Stupa', 'Siddhartha had fasted almost to death when Sujata, a village girl, offered him a bowl of rice and milk. He ate, and chose the middle way.'],
    [65, '', 'Under the Bodhi tree at Bodh Gaya, Siddhartha found enlightenment and became the Buddha, about 2,500 years ago.'],
    [2, 'Sarnath', 'At the deer park of Sarnath the Buddha gave his first sermon. Ashoka\'s lion capital from here is India\'s national emblem.'],
    [20, 'Dhauli Stupa', 'After the bloody Kalinga war, about 261 BCE, Emperor Ashoka turned to the Buddha\'s teaching. His edicts are carved in the rock at Dhauli.'],
    [5, 'Sanchi Stupa', 'Ashoka raised the first stupa at Sanchi. Its four carved gateways tell the Buddha\'s stories without ever showing him in person.'],
    [61, '', 'At Ajanta, monks painted the Buddha\'s lives on cave walls by lamplight, about 1,500 years ago.']] },
  { id: 'sikh', icon: '🪯', kind: 'Katha', name: 'The Gurus\' trail', stops: [
    [16, 'Golden Temple', 'Guru Arjan Dev built the Harmandir Sahib with four doors, open to all. Its langar feeds tens of thousands of people every day, free.'],
    [16, 'Tarn Taran Sahib', 'Guru Arjan Dev also founded Tarn Taran; its sarovar is the largest of any gurdwara.'],
    [40, 'Manikaran Sahib', 'At Manikaran the hot springs are so hot that rice for the langar can be cooked in them.'],
    [1, 'Hemkund Sahib', 'Hemkund Sahib stands by a glacial lake at about 4,600 m, among the highest gurdwaras in the world. It opens only in summer.']] },
  { id: 'ekbharat', icon: '🕊', kind: 'Katha', name: 'Ek Bharat: many faiths', stops: [
    [2, 'Kashi Vishwanath', 'Kashi Vishwanath, on the Ganga, is one of the holiest temples of Shiva, and one of the 12 Jyotirlingas.'],
    [15, 'Ajmer Sharif Dargah', 'The dargah of the Sufi saint Khwaja Moinuddin Chishti draws people of every faith, above all at his Urs.'],
    [17, 'Haji Ali Dargah', 'Haji Ali stands on an islet in the sea, reached by a causeway that the high tide covers.'],
    [47, 'Hazratbal Shrine', 'The white marble Hazratbal, on Dal Lake, keeps a relic of the Prophet Muhammad.'],
    [60, 'Dilwara Temples', 'The Jain temples of Dilwara, built in the 11th–13th centuries, are known for their lace-fine marble carving.'],
    [34, 'Basilica of Bom Jesus', 'Goa\'s Basilica of Bom Jesus keeps the remains of St Francis Xavier; it is part of a UNESCO World Heritage Site.'],
    [24, 'Shillong Cathedral', 'Most people in Meghalaya are Christian; the cathedral of Mary Help of Christians stands over Shillong.'],
    [66, 'Rumtek Monastery', 'Rumtek, near Gangtok, is the seat of the Karma Kagyu school of Tibetan Buddhism.']] },
  { id: 'monsoon', icon: '🌧', kind: 'Monsoon chase', name: 'Race the monsoon', stops: [
    [32, '', 'The south-west monsoon reaches Kerala around 1 June (IMD\'s normal date). The Western Ghats stop the wet sea wind and wring out its rain.'],
    [24, '', 'A branch from the Bay of Bengal reaches the North-East in early June. The Khasi hills squeeze it out: Mawsynram and Cherrapunji are among the wettest places on Earth.'],
    [34, '', 'The monsoon reaches Goa around 7 June, and Dudhsagar wakes up roaring.'],
    [33, '', 'Kolkata and the Sundarbans get the Bay of Bengal branch around 10 June.'],
    [17, '', 'Mumbai\'s monsoon arrives around 11 June. Inland, the Deccan beyond the Ghats gets far less: it is in their rain shadow.'],
    [2, '', 'The monsoon moves up the Gangetic plain and reaches Varanasi around 20 June.'],
    [14, '', 'Delhi gets the monsoon around the end of June, once the two branches meet.'],
    [22, '', 'The monsoon reaches the Thar last of all; by about 8 July it normally covers all of India. Jaisalmer gets less rain in a year than Mawsynram gets in a few days.']] },
];

// 12 · the night sky in Indian names: [Indian name, what the West calls it, the other answers, about it]
const STARS = [
  ['Saptarishi', 'the Big Dipper', ['Orion\'s belt', 'the Pleiades', 'the Southern Cross'], 'The seven sages. Follow the two stars at the front of the "bowl" up to Dhruva, the Pole Star.'],
  ['Dhruva tara', 'the Pole Star (Polaris)', ['Sirius', 'Venus', 'Aldebaran'], 'It barely moves all night, as Dhruva in the story stayed firm. Its height above the horizon is your latitude: about LAT° here.'],
  ['Mriga', 'Orion', ['the Big Dipper', 'Scorpius', 'Cassiopeia'], 'Mriga is the deer. The three stars of Orion\'s belt sit in it, and the nakshatra Mrigashira takes its name from it.'],
  ['Krittika', 'the Pleiades', ['the Big Dipper', 'Orion\'s belt', 'the Milky Way'], 'The six mothers who raised Kartikeya. Count them: most eyes see six or seven.'],
  ['Rohini', 'Aldebaran', ['Sirius', 'Polaris', 'Vega'], 'The red eye of the bull, Taurus. Rohini is one of the 27 nakshatras the Moon passes through each month.'],
  ['Lubdhaka', 'Sirius', ['Polaris', 'Arcturus', 'Mars'], 'The hunter: the brightest star of the night sky, low in the south-east on winter evenings.'],
  ['Arundhati and Vasishtha', 'Alcor and Mizar', ['Castor and Pollux', 'Betelgeuse and Rigel', 'Vega and Altair'], 'A double star in the Saptarishi\'s handle. At many Hindu weddings the couple are shown Arundhati, the faithful wife.'],
  ['Swati', 'Arcturus', ['Spica', 'Sirius', 'Polaris'], 'A bright orange star, and one of the 27 nakshatras.'],
];
const DARK_WORLDS = [51, 37, 50, 26, 22, 31];   // Tso Moriri (Hanle is nearby), Spiti, Nubra, Pangong, the Thar, the Rann
const COAST_WORLDS = [3, 10, 11, 17, 20, 25, 29, 30, 32, 35, 56, 57, 64];

// 13 · Kalam's notebook: a "why?" for something you have just done: [id, title, the answer]
const KALAM = [
  ['glide', 'Why does a paraglider fly?', 'The wing is shaped so air flows faster over the top than under it, and that difference lifts you. It always glides down through the air, about 8 to 10 m forward for each metre down; you go UP only when the air itself rises faster.'],
  ['thermal', 'Why does a thermal lift you?', 'The Sun heats some ground more than other ground. Air over a hot patch warms, gets lighter and rises as a bubble. Circle inside it and you rise with it, as eagles and vultures do.'],
  ['cold', 'Why is it colder up here?', 'Rising air expands and cools. In the lower air, the temperature usually drops about 6.5 °C for every 1,000 m you climb.'],
  ['thin', 'Why is the air thin up here?', 'Air is held to the Earth by gravity, so most of it is near the ground. At 4,000 m each breath has only about 60% of the oxygen it has at the sea.'],
  ['speed', 'Why does going faster get harder?', 'Air pushes back harder the faster you go: double your speed and the drag is about four times as much.'],
  ['sea', 'Why does the breeze come in from the sea after midday?', 'Land heats faster than water. By midday the air over land rises and the cooler sea air blows in under it. And why is the sea blue? Sailing in 1921, C. V. Raman showed that water itself scatters blue light; his work on how light scatters won India\'s first science Nobel, in 1930.'],
  ['thumba', 'Why did India\'s rockets start at Thumba?', 'Thumba lies near the magnetic equator, good for studying the upper air. A young A. P. J. Abdul Kalam worked here; he later led the SLV-3 rocket that put the Rohini satellite in orbit in 1980.'],
  ['shar', 'Why launch from Sriharikota?', 'It is on the east coast, fairly near the equator. Rockets fly east, over the sea and not over towns, and the Earth\'s spin gives them a push for free.'],
];

// 14 · Antakshari words: world and state names, and capitals
const ANT_WORDS = (() => {
  const s = new Set();
  for (let w = 0; w < WORLDS.length; w++) if (w !== 27 && WORLDS[w]) s.add(WORLDS[w].name);
  for (const S of STATES) { s.add(S[0]); s.add(S[1].replace(/ \(.*$/, '').replace(/ ·.*$/, '')); }
  for (const P of PINS) s.add(P[1]);
  return [...s].filter(n => /^[A-Za-z]/.test(n));
})();
const antFirst = n => n.replace(/[^A-Za-z]/g, '').charAt(0).toLowerCase();
const antLast = n => { const t = n.replace(/[^A-Za-z]/g, '').toLowerCase(); return t.charAt(t.length - 1); };

// ---- state ----
const lrn = { out: [], outT: [], clock: 0, res: null, hint: '', q: null, mem: null, prevW: -1, stateT: 0, kt: { thermal: 0, glide: 0, low: 1e9 }, nightAsk: 0, ready: false,
  cropX: new Float64Array(CROPS.length), cropZ: new Float64Array(CROPS.length) };
function lrnBook() {
  const L = typeof logbook !== 'undefined' && logbook ? (logbook.learn || (logbook.learn = {})) : (lrn.mem || (lrn.mem = {}));
  for (const k of ['lang', 'states', 'trail', 'trailDone', 'crops', 'crafts', 'eras', 'stars', 'kalam', 'daily']) L[k] = L[k] || {};
  L.post = L.post || null; L.posted = L.posted || 0; L.pehchaan = L.pehchaan || { n: 0, right: 0, streak: 0 }; L.ant = L.ant || { best: 0 };
  return L;
}
// two languages can share a greeting (Kannada and Odia both say Namaskara): such a pair is never offered side by side
const langAlike = (a, b) => a[8] === b[8] || a[2].toLowerCase().replace(/[^a-z]/g, '') === b[2].toLowerCase().replace(/[^a-z]/g, '');
const lrnCount = o => Object.keys(o || {}).length;
function lrnSay(title, line) { lrn.out.push('learn|' + title + '|' + (line || '')); lrn.outT.push(lrn.clock); }   // the time, so a card that waited too long is not shown somewhere else
function lrnInit() {
  if (lrn.ready) return; lrn.ready = true;
  const D = [0, 0];
  for (let i = 0; i < CROPS.length; i++) {
    const [x, z] = worldSpawn(WORLDS[CROPS[i][2]]);
    if (typeof bhDry === 'function') bhDry(x + 380, z + 640, D); else { D[0] = x + 380; D[1] = z + 640; }
    lrn.cropX[i] = D[0]; lrn.cropZ[i] = D[1];
  }
}
function lrnReset() { lrnInit(); lrn.q = null; lrn.hint = ''; lrn.prevW = -1; lrn.kt.thermal = 0; lrn.kt.glide = 0; lrn.kt.low = 1e9; lrn.nightAsk = 0; lrn.out.length = 0; lrn.outT.length = 0; lrn.res = null; }

// a seeded shuffle, and picking n others from a list for a multiple-choice question
function lrnRng(seed) { let s = (seed >>> 0) || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function lrnShuffle(a, rnd) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function lrnChoices(right, pool, n, rnd) {
  const others = lrnShuffle([...new Set(pool)].filter(p => p !== right), rnd).slice(0, n - 1);   // each wrong answer once (Punjab and Haryana share Chandigarh)
  const opts = lrnShuffle([right, ...others], rnd);
  return { opts, ans: opts.indexOf(right) };
}

// ---- the answer panel: lrn.q = { title, text, opts, ans, kind, data }; 1-4 (or a tap) answers it ----
function lrnAsk(q) { if (lrn.q) return false; lrn.q = Object.assign({ t: 0 }, q); return true; }
function lrnPick(i, r) {
  const q = lrn.q; if (!q || i < 0 || i >= q.opts.length) return null;
  lrn.q = null; const ok = i === q.ans, L = lrnBook();
  let coins = 0, title, line;
  if (q.kind === 'lang') {
    const Lg = LANGS[q.data]; L.lang[q.data] = L.lang[q.data] || lrnDate(); coins = ok ? 5 : 1;
    title = (ok ? '🗣 Sahi! ' : '🗣 ') + Lg[0] + ' · ' + Lg[2];
    line = (ok ? '' : 'It\'s ' + Lg[0] + ', spoken in ' + Lg[6] + '. ') + '"' + Lg[2] + '" means ' + Lg[3] + (Lg[5] ? '. Thank you: ' + Lg[5] + (Lg[4] ? ' (' + Lg[4] + ')' : '') : '') + ' · they pour you a cup of chai ☕';
  } else if (q.kind === 'star') {
    const S = STARS[q.data]; L.stars[q.data] = L.stars[q.data] || lrnDate(); coins = ok ? 8 : 2;
    title = (ok ? '✨ Sahi! ' : '✨ ') + S[0] + ' is ' + S[1]; line = q.fact || S[3];
  } else if (q.kind === 'explore') {
    coins = ok ? 6 : 1; title = (ok ? '🧭 Sahi! ' : '🧭 ') + q.opts[q.ans]; line = q.fact;
  } else if (q.kind === 'andar') {   // the guide's question inside a famous place (andar.js)
    coins = ok ? 10 : 2; title = (ok ? '🧑‍🏫 Sahi! ' : '🧑‍🏫 ') + q.opts[q.ans]; line = q.fact;
    if (typeof andarAnswer === 'function') andarAnswer(q, ok, r);
  } else if (q.kind === 'raaz') {   // a mission's question, or a choice with no wrong answer (raaz.js)
    if (typeof raazAnswer === 'function') raazAnswer(i, q, ok, typeof g !== 'undefined' ? g : null, r);
    if (q.choice) return true;
    coins = ok ? 10 : 1; title = RAAZ_BOOKS[q.book || 0].icon + (ok ? ' Sahi! ' : ' ') + q.opts[q.ans]; line = q.fact;
  } else return ok;
  if (r) { r.coins += coins; award(r, ok ? 150 : 25, (ok ? '✓ ' : '✗ ') + '◉ ' + coins); }
  if (q.vj !== undefined && typeof vjAnswer === 'function') vjAnswer(q.vj, ok, r);   // a fort's question (vijay.js): its result is the line that shows
  // the answer stays on the panel to be read (and heard): your pick, the right one and why, until Enter or 12 s
  lrn.res = { q, pick: i, ok, title, line, coins, t: 12 };
  lrn.out.push('learnq|' + title + '|' + line + ' · ◉ ' + coins); lrn.outT.push(lrn.clock);   // saved quietly: the panel shows it
  return ok;
}
function lrnDate() { return typeof Date !== 'undefined' ? new Date().toLocaleDateString('en-IN') : '1'; }

// 5 · a villager's greeting (people.js calls this on E). Returns the line to show, or '' when a question opened.
function bhashaGreet(w, r, seed) {
  const li = WORLD_LANG[w]; if (li === undefined) return null;
  const L = lrnBook(), Lg = LANGS[li];
  if (L.lang[li]) return Lg[2] + '! (' + Lg[0] + ' · ' + Lg[3] + ')';
  const rnd = lrnRng(seed || 7), pool = LANGS.filter(x => !langAlike(x, Lg)).map(x => x[0]);
  const c = lrnChoices(Lg[0], pool, 3, rnd);
  lrnAsk({ title: '🗣 "' + (Lg[1] ? Lg[1] + ' · ' : '') + Lg[2] + '!"', text: 'The villager greets you. Which language is it?', opts: c.opts, ans: c.ans, kind: 'lang', data: li });
  return '';
}

// 13 · write a note in Kalam's notebook once
function kalamNote(id, r) {
  const L = lrnBook(); if (L.kalam[id]) return false;
  const K = KALAM.find(k => k[0] === id); if (!K) return false;
  L.kalam[id] = lrnDate(); if (r) { r.coins += 5; award(r, 100, '📓 ' + K[1]); }
  lrnSay('📓 Kalam\'s notebook · ' + K[1], K[2]); return true;
}

// trail progress: the next stop, and whether the pilot is at it
function trailNext(T, L) { const n = L.trail[T.id] || 0; return n < T.stops.length ? T.stops[n] : null; }
function stopAt(S, g, w) {
  if (S[1]) { const P = PLACES.find(p => p.name === S[1]); return !!P && Math.abs(P.x - g.px) < 400 && Math.abs(P.z - g.pz) < 400; }
  return w === S[0];
}
function trailStart(id) { const L = lrnBook(); if (!TRAILS.some(T => T.id === id)) return false; L.trailOn = id; if (L.trailDone[id]) L.trail[id] = 0; return true; }

function learnStep(g, r, dt) {
  lrnInit();
  const L = lrnBook(), w = worldOf(g.px, g.pz), onFoot = g.state === 'walking', flying = g.state === 'flying';
  if (lrn.res) { lrn.res.t -= dt; if (lrn.res.t <= 0) lrn.res = null; }   // the last answer, shown a while on the panel
  lrn.clock += dt; lrn.hint = ''; let later = '';   // the trail's "next stop" line gives way to anything closer at hand
  if (lrn.q) { lrn.q.t += dt; if (lrn.q.t > 40) { if (lrn.q.vj !== undefined && typeof vjAnswer === 'function') vjAnswer(lrn.q.vj, false, r); lrn.q = null; } }   // an unanswered question goes away
  // arriving in a world: the state's stamp (3) and the place's history card (8)
  if (w !== lrn.prevW) {
    lrn.prevW = w; lrn.stateT = 0; lrn.kt.glide = 0; lrn.kt.low = 1e9;
  }
  lrn.stateT += dt;
  if (lrn.stateT > 3 && lrn.stateT - dt <= 3 && w >= 0) {
    const si = WORLD_STATE[w];
    if (si !== undefined && !L.states[si]) {
      const S = STATES[si]; L.states[si] = lrnDate(); r.coins += 10;
      award(r, 300, '🪪 Rajya stamp: ' + S[0]);
      lrnSay('🪪 Rajya stamp · ' + S[0], 'Capital ' + S[1] + ' · ' + S[2] + ' · state animal ' + S[3] + (S[4] ? ' · bird ' + S[4] : '') + ' · ' + lrnCount(L.states) + ' / ' + STATES.length);
    }
    ERAS.forEach((E, i) => { if (E[4] === w && !L.eras[i]) { L.eras[i] = lrnDate(); lrnSay('🕰 Itihaas card · ' + E[0] + ' · ' + E[2], E[3] + ' · Phone › Gyaan for the timeline'); } });
    if (w === 29) kalamNote('thumba', r);
    if (w === 28) kalamNote('shar', r);
  }
  // the trail you are on (2, 9, 10, 11)
  const T = L.trailOn && TRAILS.find(t => t.id === L.trailOn);
  if (T) {
    const S = trailNext(T, L);
    if (S && stopAt(S, g, w)) {
      const n = (L.trail[T.id] || 0) + 1; L.trail[T.id] = n; r.coins += 10; award(r, 400, T.icon + ' ' + T.kind + ' · stop ' + n + ' of ' + T.stops.length);
      lrnSay(T.icon + ' ' + T.name + ' · ' + n + ' / ' + T.stops.length + (S[1] ? ' · ' + S[1] : ' · ' + WORLDS[S[0]].name), S[2]);
      if (n >= T.stops.length) { L.trailDone[T.id] = lrnDate(); L.trailOn = ''; r.coins += 50; lrnSay('🏅 ' + T.name + ' · complete!', '◉ 50 · Phone › Gyaan for another trail'); }
    } else if (S && w === S[0] && S[1]) {
      const P = PLACES.find(p => p.name === S[1]);
      if (P) lrn.hint = T.icon + ' ' + T.kind + ': ' + S[1] + ' · ' + (Math.hypot(P.x - g.px, P.z - g.pz) / 1000).toFixed(1) + ' km';
    } else if (S && w !== S[0] && lrn.stateT < 10) later = T.icon + ' Next on ' + T.name + ': ' + (S[1] ? S[1] + ', ' : '') + WORLDS[S[0]].name + ' (travel there on the India map)';
  }
  // 4 · the postman: deliver on foot in the right town
  if (L.post && onFoot) {
    if (w === L.post.w) {
      const P = PINS.find(p => p[0] === L.post.pin), coins = L.post.hint ? 10 : 25;
      r.coins += coins; award(r, 500, '✉ Delivered to ' + L.post.name); L.posted++;
      lrnSay('✉ Letter delivered · ' + L.post.name + ', ' + P[1] + ' ' + P[0], 'Zone ' + P[0][0] + ' is ' + PIN_ZONES[+P[0][0]] + '. The last three digits pick the post office · ◉ ' + coins);
      L.post = null;
    } else if (lrn.stateT > 4 && lrn.stateT < 12) lrn.hint = lrn.hint || '✉ Not this town: the letter is for PIN ' + L.post.pin + ' (zone ' + L.post.pin[0] + ')';
  }
  // 6 · crops: fly low over the field to learn it
  for (let i = 0; i < CROPS.length; i++) {
    if (CROPS[i][2] !== w || L.crops[i]) continue;
    const d = Math.hypot(lrn.cropX[i] - g.px, lrn.cropZ[i] - g.pz), agl = g.py - terrainHeight(g.px, g.pz);
    if (d < (flying ? 250 : 160) && agl < 250 && (flying || onFoot)) {   // a field is a few hundred metres across; at cruise speed a 250 m gate is fair   // "low" for the arcade wing, which a ridge lifts as it passes
      L.crops[i] = lrnDate(); r.coins += 8; award(r, 250, CROPS[i][1] + ' ' + CROPS[i][0]);
      lrnSay('🌾 Khet se Thali · ' + CROPS[i][1] + ' ' + CROPS[i][0], CROPS[i][3] + ' · ' + lrnCount(L.crops) + ' / ' + CROPS.length);
    } else if (d < 1500) lrn.hint = lrn.hint || CROPS[i][1] + ' ' + CROPS[i][0] + ' fields ' + Math.round(d) + ' m · fly through the green beacon, below 250 m' + (flying ? ' (you are ' + Math.round(agl) + ' m up)' : '');
  }
  // 7 · the craft at the dhaba: E again once you have tasted the dish
  if (onFoot && typeof bh !== 'undefined' && w < bh.sx.length && bh.tasted[w]) {
    const ci = CRAFTS.findIndex(c => c[1] === w);
    if (ci >= 0 && !L.crafts[ci] && Math.hypot(bh.sx[w] - g.px, bh.sz[w] - g.pz) < 9) {
      lrn.hint = '🧵 The dhaba family also makes ' + CRAFTS[ci][0] + ' · E to look';
      if (r.interact) {
        r.interact = false; L.crafts[ci] = lrnDate(); r.coins += 8; award(r, 300, '🧵 ' + CRAFTS[ci][0]);
        lrnSay('🧵 Haath ka Hunar · ' + CRAFTS[ci][0], CRAFTS[ci][2] + ' · ' + lrnCount(L.crafts) + ' / ' + CRAFTS.length);
      }
    }
  }
  // 12 · the night sky over a dark-sky world
  const hr = typeof env !== 'undefined' ? env.hour : 12;
  if (DARK_WORLDS.includes(w) && (hr >= 19.5 || hr < 4.5) && !lrn.q) {
    lrn.nightAsk -= dt;
    const next = STARS.findIndex((s, i) => !L.stars[i]);
    if (next >= 0 && lrn.nightAsk <= 0) {
      lrn.nightAsk = 30;
      const S = STARS[next], rnd = lrnRng(next * 97 + w), c = lrnChoices(S[1], [S[1], ...S[2]], 4, rnd);
      const lat = Math.round(typeof worldLat === 'function' ? worldLat(w) : 32);
      lrnAsk({ title: '✨ Taaron ki Udaan · ' + S[0], text: 'Look up: what does the rest of the world call ' + S[0] + '?', opts: c.opts, ans: c.ans, kind: 'star', data: next, fact: S[3].replace('LAT', lat) });
    }
  }
  lrn.hint = lrn.hint || later;
  // 13 · Kalam's notebook: the moments that raise a "why?"
  if (flying) {
    lrn.kt.glide += dt; if (lrn.kt.glide > 25) kalamNote('glide', r);
    lrn.kt.thermal = g.vy > 2.5 ? lrn.kt.thermal + dt : Math.max(0, lrn.kt.thermal - dt * 2); if (lrn.kt.thermal > 4) kalamNote('thermal', r);
    const alt = g.py - altOffset(g.px, g.pz); lrn.kt.low = Math.min(lrn.kt.low, alt);
    // only what you have done: climbed 300 m above your lowest in this world (not a high launch), flown a while up high,
    // pushed for speed yourself, over and above the cruise
    if (alt > 2600 && alt - lrn.kt.low > 300) kalamNote('cold', r);
    if (alt > 4000 && lrn.kt.glide > 20) kalamNote('thin', r);
    if (g.airspeed - (g.cruiseV || 0) > 70) kalamNote('speed', r);   // your own speed (dive, boost) past the 180 km/h base, not what the cruise adds
    if (COAST_WORLDS.includes(w) && hr >= 11.5 && hr < 17) kalamNote('sea', r);
  } else lrn.kt.low = 1e9;
}
// the latitude of the dark-sky worlds, for the Pole Star's height (Tso Moriri, Spiti, Nubra, Pangong, Jaisalmer, the Rann)
// the crop fields you have not spotted yet: a pulsing green beacon over each, seen from a few km (drawn with the actors)
function writeLearn(g, k, time) {
  const w = worldOf(g.px, g.pz), L = lrnBook();
  for (let i = 0; i < CROPS.length; i++) {
    if (CROPS[i][2] !== w || L.crops[i] || Math.hypot(lrn.cropX[i] - g.px, lrn.cropZ[i] - g.pz) > 5000) continue;
    const x = lrn.cropX[i], z = lrn.cropZ[i], y0 = terrainHeight(x, z), p = 0.5 + 0.5 * Math.sin(time * 3 + i);
    for (let j = 0; j < 5; j++) sprite(k++, x, y0 + 10 + j * 30 + ((time * 18) % 30), z, 6 - j * 0.6, 0.35, 1, 0.4, 3 + p * 2);   // a rising column of green lights
    sprite(k++, x, y0 + 170 + p * 6, z, 14 + p * 4, 0.3, 1, 0.35, 5);
  }
  return k;
}
const DARK_LAT = { 51: 32.9, 37: 32.2, 50: 34.6, 26: 33.7, 22: 26.9, 31: 23.9 };
function worldLat(w) { return DARK_LAT[w] || 28; }

// 1 · Pehchaan: clues one by one, then pick the state
function pehchaanRound(seed) {
  const rnd = lrnRng(seed), cand = []; for (let w = 3; w < WORLDS.length; w++) if (w !== 27) cand.push(w);
  const w = cand[Math.floor(rnd() * cand.length)], si = WORLD_STATE[w], Lg = LANGS[WORLD_LANG[w]];
  const reg = typeof SITE_REG !== 'undefined' && SITE_REG[w - 3] ? SITE_REG[w - 3][1] : '';
  const clues = [];
  clues.push('🗣 A villager says "' + Lg[2] + '"');   // the hardest clue first, the land (which may name a town) last
  if (typeof THALI !== 'undefined' && THALI[w]) clues.push('🍛 The dhaba serves ' + THALI[w]);
  const C = CRAFTS.find(c => c[1] === w); if (C) clues.push('🧵 The local craft: ' + C[0]);
  if (reg) clues.push('🏞 The land: ' + reg.replace(new RegExp(WORLDS[w].name, 'gi'), '…'));
  const c = lrnChoices(STATES[si][0], STATES.map(s => s[0]), 4, rnd);
  return { w, clues, opts: c.opts, ans: c.ans };
}
// 4 · a new letter for the postman
function dakiyaLetter(seed) { const rnd = lrnRng(seed), P = PINS[Math.floor(rnd() * PINS.length)]; return { pin: P[0], w: P[2], name: POST_NAMES[Math.floor(rnd() * POST_NAMES.length)], hint: false }; }
// 14 · Antakshari: Dadi names a place, you pick one that starts with its last letter
function antRound(word, used, seed) {
  const rnd = lrnRng(seed), need = antLast(word);
  const good = ANT_WORDS.filter(n => antFirst(n) === need && !used.includes(n));
  if (!good.length) return null;
  const right = good[Math.floor(rnd() * good.length)], bad = ANT_WORDS.filter(n => antFirst(n) !== need);
  const c = lrnChoices(right, [right, ...lrnShuffle(bad.slice(), rnd).slice(0, 3)], 4, rnd);
  return { need, opts: c.opts, ans: c.ans };
}
function antDadi(word, used, seed) {   // Dadi's reply, or '' when she is stumped
  const rnd = lrnRng(seed), need = antLast(word), good = ANT_WORDS.filter(n => antFirst(n) === need && !used.includes(n));
  return good.length ? good[Math.floor(rnd() * good.length)] : '';
}
// 14 · Aaj ka Sawaal: one question a day, the same for everyone that day
function dailyQuestion(dayKey) {
  let h = 0; for (const ch of String(dayKey)) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const rnd = lrnRng(Math.abs(h) + 1), kind = Math.floor(rnd() * 6);
  let q, right, pool, why;
  if (kind === 0) { const S = STATES[Math.floor(rnd() * STATES.length)]; q = 'What is the capital of ' + S[0] + '?'; right = S[1]; pool = STATES.map(s => s[1]); why = S[0] + '\'s capital is ' + S[1] + '.'; }
  else if (kind === 1) { const Lg = LANGS[Math.floor(rnd() * LANGS.length)]; q = '"' + Lg[2] + '" is said in which language?'; right = Lg[0]; pool = LANGS.filter(x => x === Lg || !langAlike(x, Lg)).map(x => x[0]); why = '"' + Lg[2] + '" means ' + Lg[3] + ' in ' + Lg[0] + ', spoken in ' + Lg[6] + '.'; }
  else if (kind === 2) { const P = PINS[Math.floor(rnd() * PINS.length)]; q = 'Which town has the PIN code ' + P[0] + '?'; right = P[1]; pool = PINS.filter(p => p[0][0] !== P[0][0] || p === P).map(p => p[1]); why = 'PIN ' + P[0] + ' is ' + P[1] + '. Zone ' + P[0][0] + ' is ' + PIN_ZONES[+P[0][0]] + '.'; }
  else if (kind === 3) { const S = STATES[Math.floor(rnd() * STATES.length)]; q = 'Which state or territory has the ' + S[3].toLowerCase() + ' as its state animal?'; right = S[0]; pool = STATES.filter(s => s[3] !== S[3] || s === S).map(s => s[0]); why = 'The ' + S[3].toLowerCase() + ' is the state animal of ' + S[0] + '.'; }
  else if (kind === 4) { const C = CROPS[Math.floor(rnd() * CROPS.length)]; q = 'Where would you fly to see ' + C[0].toLowerCase() + ' growing?'; right = WORLDS[C[2]].name; pool = CROPS.map(c => WORLDS[c[2]].name); why = C[3]; }
  else { const a = ERAS[Math.floor(rnd() * ERAS.length)]; let b = a; while (b === a) b = ERAS[Math.floor(rnd() * ERAS.length)]; q = 'Which is older: ' + a[0] + ' or ' + b[0] + '?'; right = a[1] < b[1] ? a[0] : b[0]; pool = [a[0], b[0]]; why = a[0] + ': ' + a[2] + ' · ' + b[0] + ': ' + b[2] + '.'; }
  const c = lrnChoices(right, pool, Math.min(4, new Set(pool).size), rnd);
  return { q, opts: c.opts, ans: c.ans, why };
}
