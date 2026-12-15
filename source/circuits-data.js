// ---- the circuits: what really lies around each site, to be gathered close by (circuits.js). One line a place:
// name | lat | lon | what stands there (stops.js) | town colour | ground | journal line
// town colours: p pink, b blue, g golden stone, w white, r red brick, m mixed plaster, h hill slate, t thatch and wood
// ground: - as the site is, s sand, d dunes, f farmland, l lush forest, e dry earth, k bare rock, t tea, q salt, u town dust
const CIRCUIT_TXT = {
  'Hawa Mahal': `
Amber Fort|26.986|75.851|fort|g|e|The hill palace of the Kachwaha kings above Maota Lake, its Sheesh Mahal lined with tiny mirrors.
Jal Mahal|26.954|75.846|lakepalace|p|u|A palace that seems to float in Man Sagar Lake; four of its five storeys stand under water when the lake is full.
Jantar Mantar|26.925|75.824|observatory|p|u|Jai Singh II's stone observatory of the 1730s, with the largest stone sundial in the world.
Ajmer Sharif Dargah|26.456|74.628|dargah|w|e|The shrine of the Sufi saint Moinuddin Chishti, where people of every faith bring roses and chadars.
Pushkar Lake|26.488|74.551|lake|w|s|A sacred lake ringed by 52 ghats, with a rare Brahma temple and the great camel fair every Kartik.
Mehrangarh Fort|26.298|73.018|fort|b|k|Jodhpur's fort stands on a rock high above the blue houses of the old city.
Umaid Bhawan Palace|26.281|73.047|palace|g|e|A golden sandstone palace finished in 1943, among the last great palaces built in India.
Patwon ki Haveli|26.917|70.911|haveli|g|s|Five carved merchants' mansions in Jaisalmer, their yellow stone cut as fine as lace.
Sam Sand Dunes|26.833|70.508|dunes|t|d|The Thar at its sandiest: camel safaris, desert camps and folk songs under the stars.
Karni Mata Temple|27.791|73.341|temple|w|s|The marble temple of Deshnok near Bikaner, home to thousands of holy rats.
Junagarh Fort|28.022|73.318|flatfort|r|s|Bikaner's fort of red sandstone and marble, standing on the plain and not on a hill.
City Palace Udaipur|24.576|73.683|palace|w|f|A long white palace above Lake Pichola, built over nearly 400 years by the rulers of Mewar.
Lake Pichola|24.572|73.679|lakepalace|w|l|Udaipur's lake, with the white Lake Palace on its island and the Aravalli hills behind.
Nakki Lake|24.596|72.704|lake|h|l|The lake in the middle of Mount Abu, Rajasthan's only hill station.
Chittorgarh Fort|24.888|74.645|towerfort|g|e|The vast fort of Mewar, with the nine-storey Vijay Stambh, the Tower of Victory.
Ranthambore|26.017|76.503|safari|t|l|Tigers, lakes and an old fort in the dry forest where the Aravalli and Vindhya hills meet.
Chand Baori|27.007|76.607|stepwell|g|e|The stepwell at Abhaneri: about 3,500 narrow steps down thirteen storeys.`,
  'Jaisalmer Fort': `
Gadisar Lake|26.907|70.922|lake|g|s|The rain-fed lake that once gave Jaisalmer all its water, with shrines and chhatris along the shore.
Nathmal ki Haveli|26.917|70.914|haveli|g|s|A prime minister's mansion carved by two brothers, one half each, so the sides never quite match.
Bada Bagh|26.954|70.888|cenotaphs|g|s|Rows of golden cenotaphs for the rulers of Jaisalmer, on a low hill among wind turbines.
Kuldhara|26.872|70.783|ruins|g|s|A village of the Paliwal Brahmins, deserted in the 1800s; people still argue about why.
Khuri Dunes|26.604|70.718|dunes|t|d|Quiet dunes and thatched mud houses south of the fort.
Lodurva Jain Temple|26.986|70.753|jain|g|s|A carved golden temple at the old Bhati capital, older than Jaisalmer itself.
Tanot Mata Temple|27.795|70.354|temple|w|d|A desert shrine near the border, looked after by soldiers of the Border Security Force.
Desert National Park|26.45|70.65|safari|t|s|Home of the great Indian bustard, one of the rarest birds in the world.`,
  'Taj Mahal': `
Agra Fort|27.179|78.022|flatfort|r|u|The red sandstone fort where Shah Jahan spent his last years, looking across at the Taj.
Itimad-ud-Daulah|27.193|78.031|tomb|w|f|The small marble tomb sometimes called the Baby Taj, covered in inlaid stone.
Mehtab Bagh|27.180|78.042|garden|m|f|The moonlight garden across the Yamuna, lined up with the Taj.
Akbar's Tomb|27.221|77.950|tomb|r|f|The emperor Akbar's tomb at Sikandra, in a garden where deer and blackbuck graze.
Fatehpur Sikri|27.094|77.668|gatefort|r|e|Akbar's red sandstone capital, lived in for about fifteen years; its Buland Darwaza is 54 m high.
Krishna Janmabhoomi|27.505|77.670|temple|m|f|Mathura's temple at the place held to be Krishna's birthplace.
Prem Mandir Vrindavan|27.572|77.672|temple|w|f|A white marble temple to Radha Krishna and Sita Ram, lit in changing colours at night.
Keoladeo Wetland|27.159|77.523|wetland|t|l|The bird sanctuary at Bharatpur, where hundreds of kinds of birds gather in winter.`,
  'Red Fort': `
Jama Masjid|28.651|77.233|mosque|r|u|Shah Jahan's great mosque in Old Delhi, whose courtyard holds about 25,000 people.
Chandni Chowk|28.656|77.230|market|m|u|The old moonlight market: spices, silver, saris and parathas.
India Gate|28.613|77.230|gate|w|f|The arch for soldiers of the First World War, on the great lawns of Kartavya Path.
Rashtrapati Bhavan|28.614|77.200|palace|r|f|The President's house on Raisina Hill: 340 rooms and the Amrit Udyan gardens.
Humayun's Tomb|28.593|77.251|tomb|r|f|The first great Mughal garden tomb, the model the Taj Mahal grew from.
Lotus Temple|28.553|77.259|lotus|m|f|The Bahai house of worship: 27 white marble petals, open to everyone.
Qutub Minar|28.524|77.185|tower|r|f|A fluted tower of red sandstone and marble, 72.5 m high, begun around 1199.
Akshardham|28.613|77.277|temple|g|f|A huge carved temple of pink sandstone and marble on the Yamuna, opened in 2005.
Purana Qila|28.610|77.244|flatfort|r|f|The old fort of Humayun and Sher Shah, with a boating lake in its moat.`,
  'Golden Temple': `
Jallianwala Bagh|31.621|74.880|garden|r|u|The walled garden where troops fired on a peaceful crowd on 13 April 1919; now a memorial.
Durgiana Temple|31.627|74.866|temple|w|u|A Hindu temple in its own pool, with silver doors, built in the style of the Golden Temple.
Gobindgarh Fort|31.628|74.861|flatfort|r|e|The brick fort that guarded Maharaja Ranjit Singh's treasury.
Wagah Border|31.605|74.573|gate|m|f|The evening flag ceremony on the road between Amritsar and Lahore.
Tarn Taran Sahib|31.452|74.924|gurudwara|w|f|A gurdwara with the largest holy pool of them all.
Harike Wetland|31.150|74.970|wetland|t|l|Where the Beas meets the Sutlej: winter ducks, and rare Indus river dolphins.
Kila Raipur|30.765|75.823|village|m|f|The village of Punjab's rural sports: bullock carts, tractors and kabaddi.`,
  'Gateway of India': `
Chhatrapati Shivaji Terminus|18.940|72.835|station|g|u|The grand Victorian Gothic railway station of 1887, still one of the busiest in India.
Marine Drive|18.944|72.823|towers|w|u|The curving sea front of Art Deco houses called the Queen's Necklace when its lamps are lit.
Haji Ali Dargah|18.983|72.809|shoredargah|w|-|A white shrine in the sea; its causeway goes under water at high tide.
Siddhivinayak Temple|19.017|72.830|temple|m|u|Mumbai's best-loved Ganesha temple, busiest on Tuesdays.
Bandra Fort|19.042|72.819|flatfort|g|-|The ruins of a Portuguese watch post, looking out at the Sea Link.
Elephanta Caves|18.963|72.931|caves|t|l|Cave temples on an island in the harbour, with the great three-headed Shiva.
Kanheri Caves|19.206|72.907|caves|t|l|More than a hundred Buddhist caves cut into black basalt, inside a city forest.
Global Vipassana Pagoda|19.228|72.806|stupa|g|l|A golden dome built without a single pillar inside.`,
  'Charminar': `
Chowmahalla Palace|17.358|78.472|palace|w|u|The four palaces of the Nizams, with nineteen great chandeliers.
Golconda · Bala Hisar|17.383|78.401|fort|g|k|The citadel of the Qutb Shahi kings: clap at the gate and they hear it at the top.
Qutb Shahi Tombs|17.395|78.396|tomb|g|f|Domed tombs of the kings of Golconda, standing together in one garden.
Hussain Sagar|17.424|78.474|buddhalake|m|u|The heart-shaped lake between Hyderabad and Secunderabad, with a stone Buddha in the middle.
Salar Jung Museum|17.371|78.480|palace|w|u|One man's huge collection, with the marble Veiled Rebecca and a famous musical clock.
Nehru Zoological Park|17.351|78.451|safari|t|e|A big zoo beside the old Mir Alam tank, with a lion safari.
Ramoji Film City|17.254|78.681|filmcity|m|e|One of the largest film studios in the world, with whole streets that are only fronts.
Bhongir Fort|17.516|78.887|fort|g|k|A fort on one great egg-shaped rock.
Medaram|18.320|80.240|village|t|l|A Koya village in the forest of Mulugu, where millions come every two years for Sammakka and Saralamma.`,
  'Hampi': `
Vittala Temple|15.342|76.475|gopuram|g|k|The temple of the stone chariot, whose slim pillars ring when tapped.
Lotus Mahal|15.320|76.471|tomb|g|f|A cool pavilion in the queens' enclosure with arches like lotus petals.
Elephant Stables|15.321|76.473|stables|g|f|Eleven domed halls in a row, built for the royal elephants.
Matanga Hill|15.333|76.466|hilltemple|g|k|The highest hill in Hampi, climbed in the dark for the sunrise.
Anjanadri Hill|15.354|76.468|hilltemple|w|l|White steps to the Hanuman temple, on the hill many believe was his birthplace.
Tungabhadra Dam|15.263|76.333|dam|m|f|A long dam finished in 1953, with gardens below it.
Badami Caves|15.918|75.684|caves|r|k|Four cave temples cut into red cliffs above a green lake.
Pattadakal|15.949|75.816|temple|g|f|Temples of the north and the south of India side by side, built by the Chalukyas.`,
  'Konark Sun Temple': `
Chandrabhaga Beach|19.860|86.090|bay|t|-|The beach beside Konark, where pilgrims bathe at sunrise in the month of Magha.
Jagannath Temple Puri|19.805|85.818|temple|w|u|The great temple of Jagannath, whose giant chariots roll out at Rath Yatra.
Raghurajpur|19.882|85.834|village|m|f|A village where every house belongs to artists painting pattachitra.
Dhauli Stupa|20.192|85.839|stupa|w|f|The white peace pagoda by the Kalinga battlefield, beside Ashoka's rock edict.
Lingaraj Temple|20.238|85.834|temple|g|u|Bhubaneswar's largest temple, with a tower about 55 m high.
Udayagiri Caves|20.263|85.786|caves|g|l|Caves cut for Jain monks under King Kharavela, over two thousand years ago.
Chilika Lake|19.700|85.320|lake|t|-|India's largest coastal lagoon, with winter flamingos and Irrawaddy dolphins.`,
  'Meenakshi Temple': `
Thirumalai Nayakkar Palace|9.915|78.124|palace|g|u|A seventeenth-century palace of huge white pillars and arches.
Vandiyur Mariamman Teppakulam|9.911|78.148|lake|g|u|A square temple tank with an island shrine, famous for its float festival.
Gandhi Memorial Museum|9.930|78.139|palace|w|f|An old queen's palace that tells the story of India's freedom struggle.
Alagar Kovil|10.074|78.215|gopuram|m|l|A Vishnu temple under forested hills; Lord Alagar rides from here to the Vaigai every spring.
Thiruparankundram|9.881|78.073|rocktemple|m|k|A Murugan temple cut into the foot of a great bare rock.
Samanar Hills|9.935|78.049|caves|t|k|Jain beds and carvings on a long granite hill.
Kodaikanal Lake|10.234|77.487|lake|h|l|The star-shaped lake of the hill station in the Palani hills.
Palani Murugan Temple|10.439|77.520|hilltemple|m|l|One of the six homes of Murugan, up 693 steps or by winch train.`,
  'Kaziranga': `
Kohora Safari Gate|26.583|93.407|safari|t|l|Where jeeps and elephants set out to look for rhinos in the tall grass.
Orchid Park Kaziranga|26.595|93.420|garden|t|l|Hundreds of wild orchids of the Northeast, with a hall for Bihu dance.
Hathikuli Tea Estate|26.577|93.321|tea|t|t|An old tea garden on the edge of the park.
Majuli Island|26.950|94.170|village|t|f|A great river island in the Brahmaputra, home of Vaishnava monasteries and mask makers.
Kamakhya Temple|26.166|91.706|hilltemple|r|l|The temple of the goddess on Nilachal hill at Guwahati.
Rang Ghar|26.967|94.625|stables|r|f|A two-storey royal pavilion at Sivasagar where Ahom kings watched buffalo fights.
Kakochang Waterfall|26.556|93.490|falls|t|l|A waterfall among coffee and rubber plantations near Bokakhat.`,
  'Living Root Bridges': `
Nohkalikai Falls|25.275|91.686|falls|t|l|About 340 m in one leap: the tallest plunge waterfall in India.
Seven Sisters Falls|25.250|91.736|falls|t|l|In the monsoon, seven streams go over one long cliff side by side.
Mawsmai Cave|25.245|91.724|caves|t|l|A lit limestone cave you can walk through near Cherrapunji.
Mawlynnong|25.202|91.916|village|t|l|A Khasi village famous for being spotlessly clean, with cane dustbins and flower gardens.
Dawki River|25.185|92.020|lake|t|l|The Umngot, so clear in winter that the boats seem to hang in the air.
Sacred Grove Mawphlang|25.448|91.744|grove|h|l|A forest the Khasis have protected for centuries; not even a leaf may be taken.
Umiam Lake|25.660|91.890|lake|h|l|A wide blue reservoir among pine hills near Shillong.
Shillong Cathedral|25.568|91.893|church|h|l|The sky-blue cathedral of Mary Help of Christians.
Weiking Ground|25.584|91.878|village|h|f|The dancing ground at Jaiaw in Shillong, where the Khasis have given thanks every spring since 1911.
Asanang|25.572|90.305|village|t|l|A Garo village near Tura where a hundred drums first played as one, in December 1976.`,
  'Andaman Islands': `
Elephant Beach|12.012|92.957|bay|t|l|A quiet beach on Havelock with coral you can see from the surface.
Kalapathar Beach|12.004|93.011|beach|t|l|Black rocks, white sand and turquoise water.
Vijaynagar Jetty|12.029|93.006|harbour|m|-|The pier where ferries come in from Port Blair.
Cellular Jail|11.674|92.748|jail|r|f|The prison of 696 single cells where freedom fighters were shut away.
Ross Island|11.676|92.763|ruins|r|l|The old British headquarters, now held tight by fig roots and full of deer.
Baratang Mud Volcano|12.130|92.795|geysers|t|l|Small cones of bubbling mud in the forest.
Neil Island Lighthouse|11.832|93.050|lighthouse|t|l|Coconut palms and a natural rock bridge on the beach.`,
  'Pangong Tso': `
Lukung|33.994|78.410|camp|t|-|The first village on the lake road, where most people see the blue for the first time.
Spangmik Camp|33.914|78.459|camp|h|-|Tents along the shore, with stars right down to the water.
Merak|33.783|78.600|village|h|-|A small Changpa village of barley fields beside the lake.
Chang La|34.047|77.930|pass|h|k|A pass at about 5,360 m: prayer flags, snow and an army tea stall.
Hemis Monastery|33.912|77.703|gompa|w|k|The largest monastery in Ladakh, famous for its masked dance festival.
Thiksey Monastery|34.057|77.667|gompa|w|k|A twelve-storey white and red gompa that looks like the Potala, with a tall Maitreya Buddha.
Shanti Stupa|34.174|77.575|stupa|w|k|The white stupa above Leh, opened by the Dalai Lama in 1991.
Nubra Dunes|34.577|77.470|dunes|t|d|Cold desert dunes at Hunder, where two-humped Bactrian camels carry visitors.`,
  'Rann of Kutch': `
Kala Dungar|23.932|69.817|hilltemple|w|k|The Black Hill, the highest point in Kutch, where jackals come to be fed at the temple.
Dholavira|23.886|70.213|ruins|g|e|A city of the Indus Valley Civilisation with great stone reservoirs, over 4,000 years old.
Bhuj · Aina Mahal|23.254|69.668|palace|w|u|The eighteenth-century palace of mirrors in the old city of Bhuj.
Banni Grasslands|23.500|69.700|village|t|f|Round bhunga huts, mirror work and herds of Banni buffalo.
Vijaya Vilas Palace|22.820|69.330|palace|r|s|A royal summer palace near Mandvi, with its own quiet beach.
Mandvi Shipyard|22.826|69.345|harbour|m|s|Wooden ships still built by hand, beside the river, as they have been for about 400 years.
Lakhpat Fort|23.826|68.777|flatfort|g|e|Seven kilometres of walls around an almost empty port town.
Flamingo City|24.000|69.900|wetland|t|q|In good rains hundreds of thousands of flamingos nest in the salt marsh.`,
  'Kerala Backwaters': `
Alappuzha Beach|9.493|76.318|beach|t|-|A wide beach with a sea pier well over a century old, and a lighthouse.
Kumarakom|9.617|76.430|wetland|t|l|Bird sanctuary and quiet canals on the shore of Vembanad Lake.
Kuttanad|9.420|76.420|village|t|f|Rice fields below sea level, with canals running higher than the fields.
Fort Kochi Nets|9.968|76.242|harbour|w|-|Great Chinese fishing nets that dip and rise on wooden beams.
Mattancherry Palace|9.958|76.259|palace|w|u|The Dutch Palace, its walls painted with scenes from the Ramayana.
Thattekad Bird Sanctuary|10.130|76.690|safari|t|l|Kerala's first bird sanctuary, on the Periyar river, set up in 1983 after the birdwatcher Salim Ali urged it.
Athirappilly Falls|10.285|76.570|falls|t|l|A wide 24 m waterfall on the Chalakudy river.
Ambalappuzha Temple|9.384|76.370|keralatemple|t|f|The Krishna temple famous for its sweet milk payasam.`,
  'Sundarbans': `
Sajnekhali|22.124|88.830|safari|t|l|A watchtower, a visitor centre and the boats that go looking for tigers.
Sudhanyakhali|22.103|88.802|safari|t|l|A watchtower by a sweet water pond where deer, and sometimes a tiger, come to drink.
Gosaba Bungalow|22.165|88.808|village|t|f|The island village where Rabindranath Tagore stayed in 1932.
Netidhopani Ruins|21.921|88.746|ruins|r|l|An old ruined temple deep in the mangroves.
Bonnie Camp|21.830|88.620|safari|t|l|The tallest watchtower in the Sundarbans.
Bakkhali Beach|21.563|88.259|beach|t|s|A long, firm beach where the delta meets the Bay of Bengal.
Gangasagar|21.635|88.080|temple|w|s|Where the Ganga meets the sea; a vast fair gathers here every Makar Sankranti.`,
  'Dudhsagar Falls': `
Mollem Forest|15.378|74.234|safari|t|l|The forest of the Western Ghats around the falls: gaur, leopards and hornbills.
Tambdi Surla Temple|15.439|74.252|temple|g|l|A small carved basalt temple of the twelfth century, hidden in the jungle.
Spice Farm Ponda|15.410|74.020|tea|t|l|Pepper, cardamom and vanilla growing under areca palms.
Mangeshi Temple|15.445|73.968|temple|w|l|A Shiva temple with a tall white lamp tower.
Basilica of Bom Jesus|15.501|73.912|church|r|l|The old church of 1605 that holds the relics of St Francis Xavier.
Fontainhas|15.497|73.831|market|m|u|Panaji's old Latin quarter: yellow, blue and red houses with oyster-shell windows.
Aguada Fort|15.492|73.774|shorefort|r|-|A Portuguese sea fort of 1612 and its old lighthouse.
Palolem Beach|15.010|74.023|bay|t|l|A perfect half-moon of sand with palms right down to it.`,
  'Varkala Cliff': `
Janardanaswamy Temple|8.733|76.711|keralatemple|t|l|A temple said to be two thousand years old, above Papanasam beach.
Sivagiri Mutt|8.737|76.729|temple|w|l|The resting place of the reformer Sree Narayana Guru: one caste, one religion, one God.
Anjengo Fort|8.657|76.765|shorefort|r|l|An East India Company fort of the 1690s beside a tall striped lighthouse.
Kappil Lake|8.777|76.678|lake|t|l|Where the backwater almost touches the sea.
Jatayu Earth's Center|8.866|76.868|bird|t|k|The largest bird sculpture in the world: Jatayu of the Ramayana, on a great rock.
Padmanabhaswamy Temple|8.483|76.944|gopuram|g|u|Thiruvananthapuram's temple of Vishnu, with a seven-tier gopuram and famous vaults.
Ashtamudi Lake|8.950|76.580|lake|t|l|The eight-armed lake at Kollam, the gateway to the backwaters.`,
  'Darjeeling Hills': `
Tiger Hill|26.994|88.288|pass|h|l|People climb here before dawn to see the first sun on Kangchenjunga.
Batasia Loop|27.017|88.248|garden|h|l|The toy train winds round a garden and a war memorial here.
Ghum Monastery|27.009|88.246|gompa|w|l|The old Yiga Choeling monastery, with a tall Maitreya Buddha.
Happy Valley Tea Estate|27.053|88.258|tea|h|t|One of Darjeeling's oldest gardens, planted in 1854.
Darjeeling Peace Pagoda|27.029|88.258|stupa|w|l|A white pagoda with four golden Buddhas, among the pines.
Padmaja Naidu Zoo|27.058|88.254|safari|h|l|A mountain zoo that breeds red pandas and snow leopards.
Kalimpong|27.060|88.470|village|h|l|A hill town of flower nurseries and old schools across the Teesta.
Mirik Lake|26.887|88.183|lake|h|t|A lake ringed by pines and tea gardens in the hills west of Darjeeling.`,
  'Spiti Valley': `
Kibber|32.332|78.009|village|w|k|A village of white houses at about 4,200 m, where snow leopards are seen in winter.
Chicham Bridge|32.343|77.996|highbridge|w|k|One of the highest bridges in Asia, over a deep gorge.
Langza|32.272|78.083|buddha|w|k|Sea fossils in the ground and a tall Buddha looking out at Chau Chau peak.
Hikkim Post Office|32.241|78.108|village|w|k|One of the highest post offices in the world, at about 4,400 m.
Komic|32.231|78.122|gompa|w|k|A village and monastery at about 4,500 m.
Dhankar|32.091|78.213|gompa|w|k|An old fort monastery on a crumbling cliff above two rivers.
Tabo Monastery|32.094|78.383|gompa|r|k|Mud temples of the year 996, painted inside from floor to roof.
Pin Valley|32.000|77.880|safari|h|k|A national park of ibex and snow leopards.`,
  'Shimla': `
Jakhoo Temple|31.101|77.183|hilltemple|h|l|The Hanuman temple on Shimla's highest hill, with a 33 m Hanuman standing over the town.
Viceregal Lodge|31.104|77.134|palace|h|l|The grey stone lodge of the viceroys, finished in 1888; now the Indian Institute of Advanced Study.
Kufri|31.098|77.267|village|h|l|A little resort east of Shimla with pony rides, yaks and winter snow.
Mashobra|31.131|77.232|village|h|l|Apple orchards and deodar woods on the road north-east of Shimla.
Tara Devi Temple|31.075|77.130|hilltemple|h|l|A hilltop temple of the goddess Tara looking over Shimla from the south-west.
Chadwick Falls|31.100|77.125|falls|h|l|A waterfall in the forest below Summer Hill, at its best in the monsoon.
Naldehra|31.203|77.189|garden|h|l|A meadow ringed by deodars, with a golf course laid out in Lord Curzon's time.
Chail Palace|30.958|77.199|palace|h|l|The Maharaja of Patiala's palace at Chail, near one of the highest cricket grounds in the world.`,
  'McLeod Ganj': `
Bhagsu Waterfall|32.244|76.333|falls|h|l|A waterfall at the head of Bhagsu village, beside an old Shiva temple.
Triund|32.260|76.353|pass|h|k|A grassy ridge under the Dhauladhar snows, the favourite short trek from McLeod Ganj.
St. John in the Wilderness|32.247|76.315|church|h|l|A stone church of 1852 in the deodars, where Lord Elgin, a viceroy, is buried.
Naddi|32.253|76.308|village|h|l|A village viewpoint over the Kangra valley with the Dhauladhar close behind.
Dharamshala War Memorial|32.218|76.323|garden|h|l|A memorial garden among the pines, at the gate of upper Dharamshala.
Norbulingka Institute|32.196|76.318|garden|m|l|Tibetan crafts kept alive in gardens of streams, bridges and maples.
Gyuto Monastery|32.164|76.374|gompa|w|l|The tantric monastery at Sidhbari, under the Dhauladhar.
Kangra Fort|32.079|76.231|fort|h|l|One of the oldest forts in India, on a ridge where two rivers meet below Kangra.`,
  'Kasol': `
Chalal|32.008|77.308|village|h|l|A village across the Parvati from Kasol, reached by a footbridge through the pines.
Rasol|32.022|77.292|village|h|l|A village high above Kasol on the old trail to Malana.
Manikaran Sahib|32.027|77.348|temple|h|k|A gurudwara and a Shiva temple over hot springs, where the langar rice is cooked in the boiling water.
Jari|32.031|77.255|village|h|l|A small town at the mouth of the Malana valley.
Malana|32.063|77.260|village|h|k|An old village with its own council and customs, high on a spur off the Parvati valley.
Pulga|32.006|77.444|grove|h|l|A village with an old deodar wood, often called the fairy forest.
Tosh|32.013|77.456|village|h|k|A high village at the end of the road up the Parvati valley.
Kheerganga|31.997|77.513|pass|h|k|A meadow with a hot spring pool at about 2,900 m, at the end of a day's trek.`,
  'Khajjiar': `
Kalatop|32.559|76.017|safari|h|l|A wildlife sanctuary of deodar and blue pine between Dalhousie and Khajjiar.
Dainkund Peak|32.543|76.006|pass|h|l|The highest point near Dalhousie, with the Pholani Devi temple at its top.
Bakrota Walk|32.535|75.991|garden|h|l|A quiet road round the top of Dalhousie with views of the snow ranges.
St John's Church Dalhousie|32.539|75.971|church|h|l|The oldest church of Dalhousie, built in 1863 above Gandhi Chowk.
Panchpula|32.547|75.985|falls|h|l|Five streams meet under little bridges, by the memorial to Sardar Ajit Singh.
Chamera Lake|32.605|75.980|dam|h|l|A reservoir on the Ravi below Dalhousie, with boating in summer.
Laxmi Narayan Temple Chamba|32.556|76.127|temple|h|f|A group of carved stone temples of the 10th century in Chamba town.`,
  'Nainital': `
Snow View Point|29.396|79.460|pass|h|l|A viewpoint above the lake, reached by cable car, looking across to the Himalayan snows.
Tiffin Top|29.380|79.445|pass|h|l|A rocky top over the town, a favourite picnic walk.
Nainital Zoo|29.387|79.464|safari|h|l|A hill zoo on Sher-ka-Danda with snow leopards and Himalayan bears.
Kainchi Dham|29.425|79.520|temple|h|l|The ashram of Neem Karoli Baba in a river valley north of Bhowali.
Mukteshwar|29.472|79.647|hilltemple|h|l|An old Shiva temple on a ridge at about 2,300 m with wide Himalayan views.
Bhimtal|29.344|79.560|lake|h|l|A bigger lake than Naini, with an island in the middle.
Sattal|29.350|79.531|wetland|h|l|A cluster of connected lakes in oak and pine forest, loved by birdwatchers.
Naukuchiatal|29.326|79.586|lake|h|l|The lake of nine corners, quiet and deep among the hills.`,
  'Mussoorie': `
Gun Hill|30.459|78.075|pass|h|l|Mussoorie's second-highest point, reached by a ropeway from the Mall.
Lal Tibba|30.456|78.095|tower|h|l|The highest point of Landour, with a telescope trained on the snow peaks.
Landour|30.459|78.100|village|h|l|The quiet old cantonment above Mussoorie, of cottages, bakeries and deodars.
Company Garden|30.473|78.060|garden|h|l|A garden of flowers, a little lake and a nursery, laid out in the 1800s.
George Everest's House|30.462|78.030|ruins|h|l|The ruined house of the surveyor George Everest on Park Estate, over the Doon.
Kempty Falls|30.487|78.038|falls|h|l|A waterfall that drops in stages into a pool, about 15 km from Mussoorie.
Dhanaulti|30.427|78.240|grove|h|l|A quiet place of deodar woods east of Mussoorie.
Surkanda Devi|30.410|78.288|hilltemple|h|k|A hilltop temple at about 2,750 m on the road to Chamba.`,
  'Auli': `
Auli Lake|30.524|79.569|lake|h|l|One of the highest artificial lakes in the world, made to feed the snow cannons of the ski slopes.
Gorson Bugyal|30.510|79.585|pass|h|l|A high meadow above Auli, ringed by oak and fir.
Jyotirmath|30.555|79.564|temple|h|l|The monastery of Adi Shankaracharya at Joshimath, the gateway to Badrinath.
Narsingh Temple|30.556|79.565|temple|h|l|The winter seat of Badrinath, with its image of Narasimha.
Vishnuprayag|30.560|79.575|bayghat|h|k|Where the Dhauliganga meets the Alaknanda, one of the five Prayags.
Tapovan|30.496|79.629|geysers|h|k|Hot springs in the Dhauliganga valley, steaming beside the road.
Kalpeshwar|30.577|79.422|temple|h|l|The fifth of the Panch Kedar, a cave shrine of Shiva open all year.`,
  'Haridwar': `
Mansa Devi Temple|29.958|78.164|hilltemple|m|l|The temple of the wish-granting goddess on Bilwa hill, reached by ropeway.
Chandi Devi Temple|29.935|78.179|temple|m|l|The temple of the goddess Chandi on the Neel Parvat, across the Ganga, reached by ropeway.
Daksha Mahadev Temple|29.920|78.143|temple|m|-|The old temple at Kankhal where Sati gave up her life at her father's yagna.
Bharat Mata Mandir|29.970|78.187|temple|m|-|An eight-storey temple to Mother India, each floor for her heroes and saints.
Shantikunj|29.994|78.190|temple|w|-|A large ashram on the Rishikesh road, busy with yagnas every morning.
Neel Dhara Pakshi Vihar|29.945|78.175|wetland|m|-|A bird sanctuary on the Ganga, full of migrating ducks in winter.
Rajaji National Park|29.965|78.220|safari|t|l|Elephant forests of the Shivalik hills along the Ganga.
Piran Kaliyar|29.922|77.938|dargah|w|f|The dargah of the Sufi saint Alauddin Sabir Kaliyari.`,
  'Gulmarg': `
St. Mary's Church Gulmarg|34.051|74.383|church|h|l|A little stone church of the 1900s with a green roof, in the middle of the meadow.
Kongdoori|34.040|74.372|pass|h|l|The first station of the gondola, a bowl of meadow and snow at about 3,080 m.
Apharwat Peak|34.030|74.340|pass|h|k|The peak above Gulmarg; the gondola's second stage climbs toward it.
Alpather Lake|34.017|74.333|lake|h|k|A high lake under Apharwat, frozen until early summer.
Khilanmarg|34.060|74.365|pass|h|l|A meadow above Gulmarg, flowers in summer and snow slopes in winter.
Tangmarg|34.063|74.425|village|h|l|The town at the foot of the road up to Gulmarg.
Drung Waterfall|34.082|74.419|falls|h|l|A waterfall that freezes solid in winter.
Baba Reshi Shrine|34.060|74.406|dargah|h|l|The shrine of the Sufi saint Baba Payam-ud-Din Reshi among the pines.`,
  'Dal Lake': `
Shalimar Bagh|34.143|74.873|garden|m|l|The Mughal garden Jahangir made for Nur Jahan, in terraces of fountains and chinars.
Nishat Bagh|34.125|74.880|garden|m|l|The garden of joy: twelve terraces stepping down to the lake.
Hazratbal Shrine|34.127|74.841|mosque|w|l|A white marble shrine on the lake's north shore, holding a relic of the Prophet.
Tulip Garden|34.095|74.882|garden|m|l|Asia's largest tulip garden, a sea of colour each April under the Zabarwan hills.
Pari Mahal|34.088|74.879|palace|g|l|The palace of fairies: a ruined Mughal garden school on terraces above the lake.
Shankaracharya Temple|34.078|74.867|hilltemple|h|k|An old Shiva temple on a hill over Srinagar, looking down on the whole lake.
Jamia Masjid Srinagar|34.099|74.811|mosque|r|u|The great mosque of old Srinagar, its roof held up by 378 deodar pillars.
Hari Parbat|34.104|74.819|fort|h|k|A Durrani fort on the hill over the old city.`,
  'Pahalgam': `
Mamal Temple|34.011|75.313|temple|h|l|The Mamaleshwara temple: a small stone Shiva shrine of the 12th century by a spring.
Baisaran|34.004|75.327|grove|h|l|A meadow among the pines above Pahalgam, reached on ponies.
Tulian Lake|33.990|75.348|lake|h|k|A high lake above Baisaran, frozen much of the year.
Betaab Valley|34.048|75.363|grove|h|l|A green meadow by the Lidder, named after a film shot here.
Chandanwari|34.075|75.410|camp|h|l|The start of the Amarnath Yatra, by a snow bridge over the stream.
Aru Valley|34.090|75.263|village|h|l|A village of meadows and log houses up the west Lidder.
Kolahoi Glacier|34.200|75.350|pass|h|k|The glacier at the head of the Lidder valley, under Kolahoi peak.`,
  'Vaishno Devi': `
Bhairon Nath Temple|33.033|74.956|hilltemple|w|k|The temple on the ridge above the Bhawan; the yatra is complete only after a visit here.
Sanjhichhat|33.024|74.941|pass|w|k|The helipad and rest point on the ridge, with wide views over the hills.
Ardhkuwari|33.005|74.940|caves|w|l|The half-way cave of Garbh Joon, where the goddess is said to have meditated for nine months.
Banganga|32.999|74.935|ghat|w|l|The stream at the start of the path, where pilgrims wash before the climb.
Katra|32.992|74.932|market|m|u|The base town of the yatra, busy day and night with pilgrims.
Bhimgarh Fort|33.081|74.832|fort|h|l|The fort of Reasi on its hill, of stone and old brick.
Chenab Rail Bridge|33.151|74.883|highbridge|m|k|The highest railway arch bridge in the world, high over the Chenab gorge.
Shiv Khori|33.215|74.840|caves|w|l|A long cave with a natural lingam, sacred to Shiva.`,
  'Nubra Valley': `
Diskit Monastery|34.553|77.553|gompa|w|k|The oldest monastery of Nubra, climbing its hill over the valley.
Hunder|34.580|77.480|village|w|s|A village of apricot trees beside the sand dunes and the camels.
Sumur|34.615|77.628|gompa|w|k|Samstanling monastery at Sumur, among the fields of the Nubra river.
Yarab Tso|34.630|77.605|lake|w|k|A small hidden lake above Sumur, sacred to the villagers.
Panamik|34.784|77.539|geysers|w|k|Hot springs at the last village before the Siachen glacier.
Turtuk|34.847|76.828|village|w|k|A Balti village of apricot orchards, far down the Shyok near the border.
Khardung La|34.278|77.604|pass|w|k|The high road pass from Leh into Nubra, at about 5,359 m.`,
  'Tso Moriri': `
Korzok Monastery|32.966|78.253|gompa|w|k|The monastery of Korzok, about 300 years old, over the shore of Tso Moriri.
Kiagar Tso|33.050|78.320|lake|w|k|A small turquoise lake on the road north of Tso Moriri.
Puga|33.220|78.320|geysers|w|k|A valley of hot springs and sulphur, steaming in the cold desert.
Chumathang|33.355|78.324|village|w|k|Hot springs by the Indus at a little village on the road from Leh.
Tso Kar|33.310|77.990|lake|w|q|A salt lake with white shores, where kiangs graze and black-necked cranes nest.
Polokongka La|33.250|78.030|pass|w|k|A high pass on the way from Tso Kar toward Tso Moriri.
Changthang Sanctuary|32.900|78.400|safari|w|k|A high plateau of kiang, wolves and black-necked cranes.`,
  'Prayagraj Sangam': `
Allahabad Fort|25.431|81.875|flatfort|r|-|Akbar's fort of 1583 at the meeting of the rivers, with the Akshayavat tree inside.
Bade Hanuman Temple|25.433|81.880|temple|m|-|The temple of the reclining Hanuman by the fort, that the floods of the Ganga reach.
Alopi Devi Mandir|25.440|81.866|temple|m|u|A Shakti Peeth where a wooden swing is worshipped instead of an image.
Old Naini Bridge|25.418|81.872|seabridge|m|-|A railway bridge of 1865 over the Yamuna, trains on top and a road below.
Anand Bhavan|25.460|81.859|haveli|m|u|The Nehru family home, now a museum of the freedom struggle.
Chandra Shekhar Azad Park|25.456|81.852|garden|m|u|The park where the freedom fighter Chandra Shekhar Azad fell in 1931.
All Saints Cathedral|25.451|81.835|church|r|u|A Gothic cathedral of 1887, the Patthar Girja.
Khusro Bagh|25.443|81.818|tomb|g|u|A walled garden of Mughal tombs, Prince Khusrau's among them.`,
  'Somnath': `
Triveni Sangam|20.885|70.413|ghat|w|-|Where the Hiran, Kapila and Saraswati meet before they reach the sea.
Bhalka Tirth|20.906|70.383|temple|w|f|The place where a hunter's arrow struck Lord Krishna's foot.
Veraval Harbour|20.905|70.370|harbour|m|-|A busy fishing port crowded with painted wooden trawlers.
Gir National Park|21.136|70.797|safari|t|l|The last wild home of the Asiatic lion.
Girnar|21.494|70.505|hilltemple|w|k|Nearly ten thousand steps climb this holy mountain of Hindu and Jain temples.
Uparkot Fort|21.524|70.470|flatfort|g|e|Junagadh's ancient fort with two deep stepwells.
Mahabat Maqbara|21.527|70.460|tomb|g|u|A tomb with spiral staircases wound round its minarets.
Diu Fort|20.714|70.997|shorefort|g|-|A Portuguese sea fort of 1535 with the waves on three sides.`,
  'Mallikarjuna': `
Srisailam Dam|16.087|78.898|dam|m|k|A great dam across the Krishna in a deep gorge.
Pathala Ganga|16.082|78.876|ghat|t|k|The bathing ghat on the Krishna, far below the temple.
Sikharam|16.060|78.905|hilltemple|w|l|The highest point of the Srisailam hills; one look at the temple tower from here is a blessing.
Akka Mahadevi Caves|16.120|78.790|caves|t|l|Caves where the poet-saint Akka Mahadevi prayed, reached by boat.
Srisailam Tiger Reserve|16.150|78.700|safari|t|l|One of the largest tiger reserves in India.
Ahobilam|15.134|78.718|rocktemple|m|l|Nine shrines of Narasimha in the forest and rocks of the Nallamala hills.
Belum Caves|15.103|78.112|ruins|t|e|The longest caves open to visitors on the Indian plains.`,
  'Mahakaleshwar': `
Harsiddhi Temple|23.183|75.764|temple|w|u|Two tall lamp towers stand here, lit with hundreds of oil lamps at Navratri.
Ram Ghat Ujjain|23.185|75.760|ghat|w|u|The bathing ghat on the Shipra, heart of the Simhastha Kumbh every twelve years.
Kal Bhairav Temple|23.218|75.768|temple|m|f|The guardian of Ujjain, who is offered liquor.
Ujjain Jantar Mantar|23.172|75.768|observatory|w|f|Jai Singh's observatory; Indian astronomers once took their prime meridian through Ujjain.
Rajwada Indore|22.719|75.855|haveli|g|u|The seven-storey palace of the Holkars in the middle of Indore.
Mandu · Jahaz Mahal|22.356|75.394|shippalace|r|l|The Ship Palace, a long hall between two lakes.
Bhojpur Temple|23.100|77.580|temple|g|f|An unfinished giant Shiva temple with one of the tallest lingas in India.
Sanchi Stupa|23.479|77.740|stupa|g|f|Ashoka's great stupa with four carved stone gateways.`,
  'Omkareshwar': `
Mamleshwar Temple|22.244|76.151|temple|g|f|The sister shrine on the south bank of the Narmada.
Siddhanath Temple|22.250|76.155|temple|g|l|A ruined temple on the island with a frieze of elephants.
Maheshwar Fort|22.176|75.588|flatfort|g|f|Queen Ahilyabai Holkar's fort, straight above the Narmada ghats, where fine saris are woven.
Statue of Oneness|22.240|76.140|buddha|w|l|A 108-foot statue of the young Adi Shankaracharya.
Kajal Rani Cave|22.270|76.200|pass|t|l|A viewpoint over rolling forest near the river.
Burhanpur · Shahi Qila|21.307|76.234|flatfort|r|f|A Mughal palace on the Tapti where Mumtaz Mahal died.
Asirgarh Fort|21.472|76.294|fort|g|k|The hill fort once called the key to the Deccan.`,
  'Bhimashankar': `
Nagphani Point|19.065|73.530|pass|t|l|A cliff shaped like a cobra's hood, with the whole Konkan below.
Hanuman Lake|19.075|73.545|lake|t|l|A small forest lake near the temple.
Shivneri Fort|19.199|73.860|fort|g|k|The hill fort where Shivaji was born in 1630.
Lenyadri Caves|19.243|73.886|caves|t|k|Thirty Buddhist caves, one of them now a Ganesha temple up about 300 steps.
Malshej Ghat|19.340|73.775|falls|t|l|A misty pass where waterfalls blow back up the cliffs in the monsoon.
Karla Caves|18.783|73.471|caves|t|l|The largest rock-cut prayer hall in India.
Lohagad Fort|18.710|73.478|fort|g|l|The iron fort, with a long ridge like a scorpion's tail.
Shaniwar Wada|18.519|73.855|flatfort|g|u|The Peshwas' palace in Pune; the fire of 1828 left its great gates.`,
  'Trimbakeshwar': `
Brahmagiri Hill|19.917|73.513|hilltemple|w|k|The Godavari begins on this flat-topped hill.
Anjaneri Hill|19.920|73.570|fort|t|k|A hill fort named for Anjani, mother of Hanuman.
Pandavleni Caves|19.941|73.749|caves|t|k|Twenty-four Buddhist caves cut about two thousand years ago.
Panchavati|20.008|73.795|temple|g|u|Where Rama, Sita and Lakshmana lived in exile: five banyans and the black stone Kalaram temple.
Ramkund Nashik|20.008|73.792|lake|g|u|The bathing tank on the Godavari at the heart of the Kumbh Mela.
Sula Vineyards|20.006|73.688|tea|m|f|Grapes and sunsets in India's wine country.
Harihar Fort|19.905|73.472|fort|g|k|A fort reached by near-vertical rock-cut steps.
Shirdi Sai Baba Temple|19.766|74.477|temple|w|u|The home and resting place of Sai Baba.`,
  'Vaidyanath': `
Naulakha Mandir|24.476|86.708|temple|w|f|A temple 146 feet high that cost nine lakh rupees in the 1940s.
Tapovan Caves|24.456|86.772|caves|t|k|Hills and caves where the sage Balananda Brahmachari prayed.
Trikut Hill|24.491|86.820|hilltemple|w|l|Three peaks with a temple, caves and many monkeys.
Nandan Pahar|24.502|86.685|garden|m|f|A hill park with a small lake and a toy train.
Basukinath Temple|24.386|87.083|temple|w|f|Pilgrims finish the journey from Baba Dham here.
Parasnath Hill|23.963|86.129|hilltemple|w|l|The holiest Jain mountain, where twenty of the twenty-four Tirthankaras reached moksha.
Maluti Temples|24.160|87.670|temple|r|f|A village of small terracotta temples; 72 of 108 still stand.`,
  'Nageshwar': `
Dwarkadhish Temple|22.238|68.968|temple|g|u|Krishna's five-storey temple on 72 pillars; its great flag is changed several times a day.
Gomti Ghat|22.236|68.967|bayghat|w|-|Steps down to the Gomti creek, with Sudama Setu crossing it.
Rukmini Temple|22.262|68.972|temple|g|s|A finely carved temple to Krishna's queen, a little way outside the city.
Dwarka Lighthouse|22.239|68.959|lighthouse|w|-|A tall lighthouse on the western tip of Gujarat.
Bet Dwarka|22.470|69.125|temple|m|-|An island reached by India's longest cable-stayed bridge, held to be Krishna's home.
Shivrajpur Beach|22.331|68.951|beach|t|s|A clean Blue Flag beach with clear water.
Gopi Talav|22.395|69.070|lake|m|f|A pond of soft yellow clay, used for tilak.
Marine National Park|22.480|69.700|wetland|t|-|Corals you can walk among at low tide, near Jamnagar.`,
  'Rameshwaram': `
Pamban Bridge|9.283|79.200|seabridge|m|-|The sea railway: the first bridge opened in 1914, and a new one with a lifting span in 2025.
Dhanushkodi|9.178|79.415|ruins|r|s|A town destroyed by the cyclone of 1964, at the very tip of the island.
Ram Setu Point|9.157|79.445|beach|t|s|Where the road ends: sandbanks run on towards Sri Lanka.
APJ Abdul Kalam Memorial|9.277|79.293|tomb|w|s|The memorial to the missile scientist and President who was born here.
Gandhamadhana Parvatham|9.303|79.318|hilltemple|w|f|The highest point of the island, with Rama's footprints.
Agni Theertham|9.288|79.321|harbour|m|-|The calm sea in front of the temple where pilgrims bathe first.
Kothandaramaswamy Temple|9.233|79.348|gopuram|w|s|The temple where Vibhishana joined Rama; it stood through the great cyclone.`,
  'Grishneshwar': `
Kailasa Temple|20.024|75.179|rocktemple|g|k|Ellora's cave 16: a whole temple carved downwards out of one rock.
Daulatabad Fort|19.943|75.213|fort|g|k|A cone of rock with a dark tunnel for a gate; briefly the capital of the Delhi Sultanate.
Khuldabad|20.010|75.190|dargah|w|f|The valley of saints, with the simple open grave of Aurangzeb.
Bibi ka Maqbara|19.901|75.320|tomb|w|f|The Taj of the Deccan, built by a son of Aurangzeb for his mother.
Panchakki|19.893|75.316|garden|g|u|A seventeenth-century water mill fed by a spring in distant hills.
Pitalkhora Caves|20.318|74.991|caves|t|l|Some of the earliest cave monasteries in India.
Lonar Crater Lake|19.977|76.508|lake|t|l|A round lake in a crater made by a meteorite.`,
  'Sriharikota': `
Pulicat Lake|13.566|80.175|wetland|t|-|A shallow lagoon pink with flamingos in winter.
Nelapattu Bird Sanctuary|13.827|79.977|wetland|t|l|The great nesting place of spot-billed pelicans.
Sullurpeta|13.700|80.018|market|m|u|The last town before the spaceport, crowded on launch days.
Rocket View Gallery|13.680|80.180|stadium|w|s|The stand where the public watches rockets go up.
Tirumala Temple|13.683|79.347|gopuram|w|l|The golden-roofed temple of Venkateswara on the seven hills.
Srikalahasti Temple|13.750|79.698|gopuram|w|f|The temple of the element air: one of its lamps flickers though no wind blows.
Chandragiri Fort|13.583|79.317|flatfort|g|k|The last seat of the Vijayanagara kings.`,
  'Thumba': `
Space Museum Thumba|8.531|76.868|church|w|-|The old St Mary Magdalene church, once the first office of India's space programme.
Veli Lagoon|8.508|76.888|lake|t|l|Boats, a floating bridge and big sculptures between lake and sea.
Shanghumukham Beach|8.478|76.911|beach|t|s|Sunsets and a huge stone mermaid beside the airport.
Napier Museum|8.509|76.955|palace|r|f|A striped red building of 1880 in the zoo gardens.
Kovalam Lighthouse|8.383|76.980|lighthouse|w|l|The red and white lighthouse over Kovalam's crescent beaches.
Vizhinjam Harbour|8.378|76.990|harbour|m|-|Fishing boats, a rock-cut cave shrine and a new deep-sea port.
Ponmudi Hills|8.760|77.117|tea|h|t|The golden peak: cool hills and tea an hour or two from the sea.`,
  'Kulasekarapattinam': `
Tiruchendur Temple|8.496|78.129|gopuram|w|s|A Murugan temple right on the beach, with a nine-tier gopuram.
Manapad|8.376|78.063|church|w|s|A fishing village with three churches on a sand hill over the sea.
Theri Kaadu|8.450|77.950|dunes|r|d|The red desert of Tamil Nadu: moving dunes of red sand.
Mutharamman Temple|8.400|78.052|temple|m|s|Famous for its Dasara, when thousands come dressed as gods.
Thoothukudi Harbour|8.753|78.187|harbour|m|-|The Pearl City, once famous for its divers, with white pans of sea salt.
Adichanallur|8.632|77.878|ruins|r|e|An Iron Age burial site about three thousand years old.
Kayalpattinam|8.570|78.123|mosque|w|s|An old port of Arab traders, with some of the oldest mosques in Tamil Nadu.`,
  'Munnar': `
Eravikulam National Park|10.170|77.060|safari|t|t|The rolling grass hills where the rare Nilgiri tahr grazes, under Anamudi.
Mattupetty Dam|10.106|77.124|dam|m|t|A dam among tea hills, with an Indo-Swiss dairy farm by its lake.
Echo Point|10.120|77.150|lake|m|t|A lakeside where a shout comes back from the hills across the water.
Kundala Lake|10.143|77.197|lake|m|t|A lake with an arched dam, rowboats and cherry trees in spring.
Top Station|10.125|77.245|tea|h|t|The highest point on the Munnar road, looking down over Tamil Nadu.
Attukad Waterfalls|10.068|77.040|falls|m|l|A waterfall tumbling through the forest between Munnar and Pallivasal.
Lakkam Waterfalls|10.235|77.135|falls|m|l|A waterfall on the road to Marayoor, with a pool to wade in.
Tea Museum Munnar|10.096|77.064|tea|m|t|The Kanan Devan tea museum, with the old rollers and a working factory.`,
  'Ooty': `
Government Botanical Garden|11.418|76.711|garden|m|l|Terraced lawns and glasshouses laid out in 1848 on the slope of Doddabetta.
Doddabetta Peak|11.402|76.737|tower|m|t|At 2,637 m the highest point of the Nilgiris, with a telescope house on top.
Ooty Rose Garden|11.403|76.709|garden|m|u|Thousands of kinds of roses in terraces below the town.
Pykara Falls|11.457|76.603|falls|m|l|The Pykara river falls in steps through the sholas west of Ooty.
Avalanche Lake|11.285|76.585|lake|m|l|A still lake in the high grasslands and sholas of the Nilgiris.
Kamaraj Sagar Dam|11.442|76.640|dam|m|l|A reservoir in the pine woods on the road from Ooty to Pykara.
St Stephen's Church Ooty|11.413|76.704|church|m|u|The oldest church in the Nilgiris, built in 1829-30.
Pine Forest Ooty|11.400|76.665|grove|h|l|Tall pines in rows on a slope down to a lake.`,
  'Mysuru Palace': `
Chamundeshwari Temple|12.272|76.672|hilltemple|m|e|The temple of the city's goddess on Chamundi Hill, a thousand steps above Mysuru.
Chamundi Hill Nandi|12.279|76.676|temple|m|e|A huge Nandi carved from a single rock on the way up Chamundi Hill.
Brindavan Gardens|12.421|76.576|garden|m|f|Terraced gardens and musical fountains below the dam on the Kaveri.
Krishna Raja Sagara Dam|12.424|76.572|dam|m|f|The great masonry dam of 1932 across the Kaveri.
St Philomena's Church|12.320|76.659|church|m|u|A neo-Gothic church with twin spires about 53 m high.
Srirangapatna Temple|12.423|76.679|gopuram|m|f|The Ranganathaswamy temple on the island in the Kaveri.
Daria Daulat Bagh|12.420|76.694|palace|m|f|Tipu Sultan's summer palace of teak, its walls painted all over.
Ranganathittu Bird Sanctuary|12.424|76.656|wetland|m|f|Islets in the Kaveri crowded with nesting storks, herons and crocodiles.
Devaraja Market|12.310|76.652|market|m|u|Mysuru's old market: flowers, jasmine, bananas and heaps of kumkum.`,
  'Kanyakumari': `
Vivekananda Rock Memorial|8.078|77.555|caperock|w|-|The memorial on the rock where Vivekananda meditated in 1892; the 133-foot Thiruvalluvar statue stands on the rock beside it.
Kumari Amman Temple|8.078|77.551|temple|m|s|The shore temple of the virgin goddess, whose nose-ring was said to shine out to sea.
Gandhi Mandapam|8.080|77.550|tower|m|s|A memorial where the sun falls through the roof on Gandhi's birthday.
Suchindram Temple|8.155|77.467|gopuram|m|f|A temple of Shiva, Vishnu and Brahma with musical pillars and a tall gopuram.
Padmanabhapuram Palace|8.250|77.326|palace|t|l|The wooden palace of the Travancore kings, with carved teak ceilings.
Vattakottai Fort|8.125|77.565|shorefort|g|s|A small granite fort on the sea, built by the Travancore kings.
Muttom Lighthouse|8.127|77.317|lighthouse|w|k|A lighthouse on the rocks over a fishing beach.
Sothavilai Beach|8.105|77.465|beach|m|s|A long, quiet beach of golden sand west of the cape.`,
  'Mahabalipuram': `
Arjuna's Penance|12.618|80.193|ruins|m|s|A huge relief of gods, elephants and the descent of the Ganga, carved on two boulders.
Pancha Rathas|12.608|80.193|temple|m|s|Five temples, each cut from one rock, with a stone elephant and lion beside them.
Krishna's Butterball|12.618|80.192|ruins|m|e|A giant boulder balanced on a slope, which no one has ever moved.
Mahabalipuram Lighthouse|12.616|80.192|lighthouse|w|k|The lighthouse of 1887, beside an old Pallava shrine used as one long before.
Tiger Cave|12.664|80.214|ruins|m|s|A rock shrine framed by carved tiger heads, by the sea north of town.
Sadras Fort|12.524|80.161|shorefort|r|s|A Dutch fort of the 17th century on the coast, with an old cemetery.
Covelong Beach|12.789|80.252|beach|m|s|A fishing village and surf beach on the road to Chennai.
Crocodile Bank|12.744|80.245|safari|m|s|A reptile park with thousands of crocodiles, gharials and turtles.`,
  'Udaipur': `
Lake Palace|24.575|73.680|lakepalace|w|-|The white marble palace of 1746 that covers Jag Niwas island in Lake Pichola.
Jag Mandir|24.569|73.679|lakepalace|w|-|A palace on an island in the lake, with stone elephants at its jetty.
Fateh Sagar Lake|24.601|73.676|lake|m|u|A lake with an island garden and a solar observatory, north of the city.
Saheliyon ki Bari|24.603|73.686|garden|m|u|The garden of the maidens, with fountains, lotus pools and marble elephants.
Sajjangarh Monsoon Palace|24.594|73.638|fort|w|e|A palace on a hilltop, built to watch the monsoon clouds come in.
Jagdish Temple|24.580|73.684|temple|w|u|A carved temple of 1651 up a long stair from the city's main street.
Bagore ki Haveli|24.580|73.682|haveli|m|u|A haveli on the Gangaur Ghat, with folk dances in its courtyard at night.
Eklingji Temple|24.743|73.721|temple|w|e|The temple of Shiva as the lord of Mewar, served by its kings since the 8th century.`,
  'Kamshet': `
Bedse Caves|18.732|73.537|caves|t|l|Buddhist caves of the first century BCE, with a stupa and bell-capped pillars.
Bhaja Caves|18.729|73.483|caves|t|l|Twenty-two rock-cut caves from the second century BCE, among the oldest in India.
Visapur Fort|18.722|73.488|fort|g|l|A big plateau fort beside Lohagad, with old cannons and wells.
Tikona Fort|18.635|73.511|fort|g|l|The triangle fort on its pointed hill over the Pawna lake.
Tung Fort|18.661|73.459|fort|g|l|A small fort on a steep cone of a hill above the Pawna.
Pawna Lake|18.665|73.490|lake|m|f|A reservoir among the hills where people camp by the water.
Valvan Dam|18.758|73.402|dam|m|l|A dam near Lonavala with a garden below its wall.`,
  'Mount Abu': `
Dilwara Temples|24.609|72.723|jain|w|l|Jain temples of the 11th to 13th centuries, plain outside and carved like marble lace within.
Guru Shikhar|24.650|72.778|hilltemple|w|k|At 1,722 m the highest point of the Aravallis, with a small temple of Dattatreya on top.
Achalgarh Fort|24.623|72.778|fort|g|k|A ruined fort above the Achaleshwar Mahadev temple and its brass Nandi.
Arbuda Devi Temple|24.600|72.716|caves|w|k|A goddess temple in a cave reached by hundreds of steps up the cliff.
Trevor's Tank|24.620|72.738|lake|m|l|A small lake in the woods where crocodiles bask and birds come to drink.
Peace Park Mount Abu|24.640|72.770|garden|m|l|A garden of the Brahma Kumaris in the hills between Guru Shikhar and Achalgarh.
Gaumukh Temple|24.570|72.700|temple|w|l|A temple where water flows from the mouth of a marble cow.`,
  'Ajanta Caves': `
Reclining Buddha Cave 26|20.552|75.701|caves|m|k|A great carved Buddha lying at his passing, seven metres long.
Ajanta Viewpoint|20.555|75.705|tower|m|k|The lookout across the gorge where the caves were first seen in 1819.
Saptakund Falls|20.556|75.708|falls|m|k|Seven pools of the Waghur river at the head of the gorge.
Fardapur|20.565|75.684|village|m|e|The village below the caves, with an old Mughal sarai.
Patnadevi Temple|20.385|74.998|temple|m|l|A goddess temple in the Gautala forest, where an inscription honours the school of the mathematician Bhaskaracharya's family.
Padmalaya Temple|20.966|75.256|temple|m|f|A Ganesh temple with two images of Ganesh, beside a lotus pond near Erandol.
Ghatotkacha Caves|20.440|75.590|caves|m|k|A small Buddhist cave monastery of the 5th century in the hills west of Ajanta, cut for a minister of the Vakataka court.`,
  'Khajuraho': `
Lakshmana Temple|24.852|79.921|temple|g|e|The best kept of the temples, finished in 954, with a frieze of elephants and soldiers.
Chaturbhuj Temple|24.836|79.933|temple|g|e|A temple of Vishnu with a tall four-armed image, facing west toward the sunset.
Parshvanath Temple|24.849|79.935|jain|g|e|The largest of the Jain temples in the Eastern Group.
Duladeo Temple|24.837|79.928|temple|g|e|One of the last temples built here, in the 12th century.
Raneh Falls|24.876|79.972|falls|m|k|The Ken river pours through a red granite canyon.
Panna National Park|24.719|80.012|safari|m|l|Teak forest and gorges of the Ken, where tigers live again.
Pandav Falls|24.735|79.997|falls|m|l|A waterfall into a deep pool, with caves said to have sheltered the Pandavas.
Ajaygarh Fort|24.902|80.258|fort|g|k|A Chandela hill fort with carved gates and ruined temples.`,
  'Pachmarhi': `
Bee Falls|22.473|78.440|falls|m|l|A waterfall in the forest, the main spring that gives Pachmarhi its water.
Pandav Caves|22.465|78.436|caves|m|e|Five rock-cut caves said to have sheltered the Pandavas in exile.
Jata Shankar|22.452|78.430|caves|m|l|A cave shrine to Shiva deep in a ravine, where a stream rises.
Chauragarh Temple|22.420|78.460|hilltemple|w|l|A Shiva temple on a peak, where pilgrims carry tridents up 1,300 steps.
Duchess Falls|22.490|78.450|falls|m|l|A steep fall in three drops through the sal forest.
Satpura Tiger Reserve|22.500|78.300|safari|m|l|The forests of the Satpuras, with tigers, gaur and giant squirrels.
Christ Church Pachmarhi|22.468|78.433|church|r|l|A church of 1875 with stained glass, in the cantonment.
Apsara Vihar|22.461|78.425|falls|m|l|A small fall into a pool where visitors swim.`,
  'Puri': `
Gundicha Temple|19.819|85.838|temple|w|s|The garden temple where the chariots carry the deities each Rath Yatra.
Puri Beach|19.796|85.824|beach|m|s|A long beach where fishermen land their boats and sand artists work.
Pipili|20.115|85.832|market|m|f|A town of bright appliqué cloth, lanterns and parasols.
Lokanath Temple|19.795|85.808|temple|w|s|A Shiva temple whose lingam lies under water all year.
Alarnath Temple|19.788|85.668|temple|w|f|Where the deity is worshipped while Jagannath rests before the Rath Yatra.
Sakshigopal Temple|19.938|85.808|temple|w|f|A Krishna temple that tradition says came here as a witness.
Satapada|19.668|85.443|wetland|m|-|Where the Chilika lagoon opens to the sea, home of the Irrawaddy dolphins.`,
  'Bodh Gaya': `
Great Buddha Statue|24.692|84.983|buddha|m|f|A Buddha 25 m tall, seated in meditation, unveiled by the Dalai Lama in 1989.
Wat Thai Buddhagaya|24.697|84.987|temple|g|f|The Thai monastery with its golden, sweeping roofs.
Royal Bhutan Monastery|24.693|84.989|gompa|w|f|A Bhutanese temple with clay carvings of the Buddha's life.
Sujata Stupa|24.699|85.002|stupa|r|f|The stupa where Sujata is said to have given the fasting Buddha rice and milk.
Dungeshwari Caves|24.749|85.066|caves|m|k|The caves where the Buddha practised hard austerities before Bodh Gaya.
Barabar Caves|25.006|85.063|caves|m|k|Rock-cut caves of the 3rd century BCE, their granite walls polished like glass.
Vishnupad Temple|24.775|85.009|temple|g|u|A temple over a footprint of Vishnu on the bank of the Falgu in Gaya.
Brahmayoni Hill|24.763|84.992|hilltemple|g|k|A hill of steps over Gaya, where the Buddha preached the Fire Sermon.`,
  'Gangtok': `
Enchey Monastery|27.343|88.620|gompa|w|l|A monastery of 1909 on a ridge above Gangtok, known for its masked dances.
Tsomgo Lake|27.375|88.763|lake|h|k|A glacial lake at 3,750 m that freezes in winter, with yaks on its shore.
Nathu La|27.386|88.831|pass|h|k|The pass to Tibet at 4,310 m on the old silk route.
Ban Jhakri Falls|27.355|88.590|falls|m|l|A waterfall and park of the shaman legends of Sikkim.
Do Drul Chorten|27.316|88.603|stupa|w|u|A great white stupa ringed by 108 prayer wheels.
Hanuman Tok|27.348|88.643|hilltemple|w|l|A temple on a hilltop with one of the best views of Kangchenjunga.
Rumtek Monastery|27.289|88.562|gompa|w|l|The great golden-roofed monastery of the Karmapa, across the valley from Gangtok.`,
  'Tawang': `
Sela Pass|27.505|92.103|pass|h|k|The 4,170 m pass on the road to Tawang, with its lake and prayer flags.
Sangetsar Lake|27.759|92.025|lake|h|k|A lake with dead tree trunks standing in the water, made by an earthquake in 1950.
Nuranang Falls|27.517|91.997|falls|h|l|A fall of about 100 m near Jang, on the way up to Tawang.
Pankang Teng Tso|27.633|91.968|lake|h|k|A clear high lake among the snow peaks above Tawang.
Urgelling Monastery|27.574|91.869|gompa|w|l|The birthplace of the sixth Dalai Lama, below the town.
Tawang War Memorial|27.580|91.860|stupa|w|k|A stupa-shaped memorial to the soldiers of the 1962 war.
Bum La|27.715|91.991|pass|h|k|The 4,600 m pass on the border with Tibet.`,
  'HITEC City': `
Durgam Cheruvu|17.430|78.388|lake|m|u|The secret lake below HITEC City, crossed by a cable-stayed bridge lit in colours at night.
Shilparamam|17.453|78.381|market|t|u|A crafts village where weavers, potters and artists from all over India sell their work.
Gachibowli Stadium|17.445|78.347|stadium|m|u|The athletics stadium built for the 2003 Afro-Asian Games.
KBR National Park|17.421|78.425|grove|m|l|A forest of peacocks and scrub right in the middle of the city.
Osman Sagar|17.383|78.300|dam|m|e|The Gandipet reservoir, built after the Musi flood of 1908 to keep the city safe and give it water.
Chilkur Balaji Temple|17.354|78.300|temple|w|e|An old temple of Balaji by Osman Sagar, where devotees walk 108 rounds when a wish comes true.
Botanical Garden Kondapur|17.459|78.357|garden|m|l|A forest garden on the edge of HITEC City, with trails among the native trees.
Mrugavani National Park|17.355|78.336|safari|t|e|A small forest park near Chilkur where spotted deer and peacocks roam.`,
  'Cyber City Gurugram': `
Mehrauli Archaeological Park|28.519|77.185|ruins|r|e|Tombs, step-wells and mosques of seven centuries among the trees next to the Qutub.
Sultanpur National Park|28.459|76.892|wetland|t|f|A lake where migratory birds come every winter, from cranes to flamingos.
Damdama Lake|28.308|77.131|lake|m|e|A lake in the folds of the Aravalli hills south of Gurugram.
Aravalli Biodiversity Park|28.484|77.106|grove|m|e|An old mine on the Aravalli ridge, turned back into a native forest.
Sheetla Mata Mandir|28.481|77.018|temple|w|u|The temple that gave Gurugram its old name, a pilgrimage for many in Haryana.
Kingdom of Dreams|28.468|77.068|palace|p|u|A theatre of musicals in a palace-like hall, with a street of Indian food and crafts.
Farrukhnagar Sheesh Mahal|28.447|76.823|palace|r|e|The mirror palace of the old nawabs of Farrukhnagar, with a great step-well near by.`,
  'Electronic City': `
Bannerghatta National Park|12.800|77.577|safari|t|l|A forest at the edge of Bengaluru, with a lion and tiger safari and a butterfly park.
Lalbagh Botanical Garden|12.951|77.585|garden|m|l|Garden begun by Hyder Ali and Tipu Sultan, with a glass house built in 1890.
Tipu Sultan's Summer Palace|12.959|77.574|palace|g|u|Tipu Sultan's palace of carved and painted teak, finished in 1791.
Bull Temple|12.942|77.568|temple|g|u|The Basavanagudi temple of Nandi, its bull carved from a single granite rock.
Cubbon Park|12.976|77.593|grove|m|l|The green lungs of the city, laid out in 1870 round its old red buildings.
Vidhana Soudha|12.980|77.591|palace|g|u|The huge granite home of Karnataka's legislature, finished in 1956.
Bangalore Palace|12.999|77.592|palace|w|l|The Wadiyars' Tudor-style palace with towers and turrets, inspired by Windsor Castle.
Nandi Hills|13.370|77.684|fort|g|k|A hill fort north of the city, where Tipu Sultan had a summer retreat; the sunrise over the clouds is famous.`,
  'Marina Beach': `
Fort St. George|13.080|80.287|shorefort|w|u|The East India Company's first fort in India, founded in 1644; the Tamil Nadu assembly meets here.
Kapaleeshwarar Temple|13.034|80.270|gopuram|w|u|A Shiva temple in Mylapore with a tall gopuram covered in painted figures.
San Thome Basilica|13.034|80.278|church|w|s|A white Gothic church built over the tomb of St. Thomas the Apostle.
Elliot's Beach|12.999|80.272|beach|m|s|A quieter beach at Besant Nagar, with the Karl Schmidt memorial on the sand.
Government Museum Chennai|13.070|80.257|palace|r|u|One of the oldest museums in India, famous for its Chola bronzes.
Theosophical Society|13.011|80.271|grove|w|l|Gardens by the Adyar river, with a great banyan tree hundreds of years old.
Guindy National Park|13.004|80.237|safari|t|l|One of the few national parks inside a city, home to blackbuck and spotted deer.`,
  'Lonavala': `
Bhushi Dam|18.766|73.392|dam|m|l|A dam whose steps turn into a waterfall in the monsoon, where crowds sit in the water.
Rajmachi Fort|18.829|73.396|fort|g|k|Twin forts on a hill north of Lonavala, reached by a long trek through the forest.
Tungarli Lake|18.757|73.396|lake|m|l|A small lake on the hill above Lonavala, with views down to the town.
Ekvira Devi Temple|18.784|73.470|hilltemple|w|k|The hilltop temple of the Koli fishing people's goddess, beside the Karla caves.
Korigad Fort|18.630|73.383|fort|g|l|A fort on a flat-topped hill above Aamby Valley, with its walls still whole.
Khandala|18.760|73.373|village|h|l|Lonavala's twin hill town at the head of the Bor Ghat, looking down toward Mumbai.
Kaivalyadhama|18.758|73.413|garden|w|l|A yoga institute and ashram founded in 1924 by Swami Kuvalayananda.`,
  'Coorg': `
Abbey Falls|12.457|75.718|falls|t|l|A waterfall among coffee and spice estates just outside Madikeri.
Talakaveri|12.385|75.493|hilltemple|h|l|The spring in the Brahmagiri hills where the river Kaveri rises.
Bhagamandala|12.387|75.532|temple|h|l|A temple where the Kaveri meets the Kannike and the hidden Sujyoti.
Dubare Elephant Camp|12.370|75.922|safari|t|l|Elephants are bathed in the Kaveri here every morning.
Namdroling Monastery|12.430|76.100|gompa|w|f|The Golden Temple of Bylakuppe, a great Tibetan monastery with three tall golden Buddhas.
Nisargadhama|12.414|75.988|grove|t|l|A river island of bamboo groves on the Kaveri, crossed by a hanging bridge.
Harangi Dam|12.493|75.906|dam|m|l|A dam on the Harangi, a tributary of the Kaveri, in the north of Kodagu.
Iruppu Falls|11.960|75.980|falls|t|l|A waterfall in the Brahmagiri hills, close to the Lakshmana Tirtha river.`,
  'Kodaikanal': `
Bryant Park|10.232|77.492|garden|m|l|Gardens by the lake with roses and an old glass house.
Kurinji Andavar Temple|10.243|77.507|hilltemple|w|l|A Murugan temple named after the Kurinji flower that blooms every 12 years.
Bear Shola Falls|10.241|77.479|falls|t|l|A forest waterfall just above the town, at its best after the monsoon rains.
Berijam Lake|10.193|77.412|lake|t|l|A forest lake deep in the Palani Hills, reached by a forest road.
Guna Caves|10.213|77.463|caves|h|k|Deep cracks between huge rocks, once called the Devil's Kitchen.
Solar Observatory|10.232|77.465|observatory|w|l|The Kodaikanal Solar Observatory, watching the sun since 1899.
Pine Forest|10.221|77.468|grove|h|l|Tall pines in straight rows, planted in the early 1900s.
Poombarai|10.242|77.382|village|h|f|A village of terraced fields round a hill temple, west of Kodaikanal.`,
  'Mahabaleshwar': `
Pratapgad Fort|17.936|73.578|fort|g|k|Shivaji's fort, built in 1656, where he met and killed Afzal Khan in 1659.
Venna Lake|17.930|73.664|lake|m|l|A lake for boating and horse rides at the edge of the town.
Panchganga Temple|17.962|73.654|temple|g|l|An old temple where five rivers, the Krishna among them, are said to rise.
Lingmala Falls|17.918|73.683|falls|t|l|A waterfall that drops into the Venna valley, strongest in the monsoon.
Mapro Garden|17.897|73.742|garden|m|f|A strawberry garden between Mahabaleshwar and Panchgani.
Tapola|17.825|73.693|lake|t|l|The long Shivsagar lake behind the Koyna dam, called the Kashmir of Maharashtra.
Kaas Plateau|17.720|73.823|garden|t|k|A UNESCO plateau that turns into a carpet of wild flowers after the monsoon.`,
  'Goa Beaches': `
Fort Aguada|15.492|73.773|shorefort|g|s|A Portuguese fort of 1612 at the mouth of the Mandovi, with its lighthouse of 1864.
Chapora Fort|15.606|73.736|fort|r|s|A ruined laterite fort on a hill over the Chapora river and Vagator beach.
Anjuna Flea Market|15.573|73.741|market|p|s|A weekly market by the sea, selling everything from spices to clothes.
Reis Magos Fort|15.498|73.809|shorefort|r|s|A fort across the Mandovi from Panaji, guarding the river since the 1500s.
Mangueshi Temple|15.444|73.968|temple|w|l|A Shiva temple with a tall lamp tower, one of the largest in Goa.
Salim Ali Bird Sanctuary|15.510|73.870|wetland|t|l|Mangroves on Chorao island, named after the great Indian birdwatcher.
Vagator Beach|15.598|73.739|beach|m|s|A beach of red cliffs and black rocks below Chapora Fort.
Mayem Lake|15.574|73.940|lake|t|l|A quiet lake among hills and cashew groves inland in North Goa.`,
  'Jog Falls': `
Linganamakki Dam|14.175|74.845|dam|m|l|The dam on the Sharavathi upstream of the falls, finished in 1964.
Honnemaradu|14.164|74.873|lake|t|l|An island-filled stretch of the Linganamakki reservoir, loved by campers and kayakers.
Keladi|14.178|75.020|temple|g|l|The temple town of the Keladi Nayakas, who ruled the Malnad in the 1500s and 1600s.
Ikkeri|14.152|75.012|temple|g|l|The Aghoreshwara temple, the Keladi Nayakas' capital of stone.
Gerusoppa|14.230|74.660|ruins|g|l|Jain ruins in the forest, once the capital of the pepper queen Chennabhairadevi.
Murudeshwar|14.094|74.485|gopuram|w|s|A seaside temple with a giant statue of Shiva and a tall gopuram looking out over the Arabian Sea.
Sharavathi Valley Sanctuary|14.100|74.700|safari|t|l|Forests of the Sharavathi valley, home to the lion-tailed macaque.`,
  'Chittorgarh': `
Vijay Stambh|24.886|74.645|tower|g|e|The nine-storey Tower of Victory, raised by Rana Kumbha in the 1440s and carved inside and out with gods.
Kirti Stambh|24.881|74.650|tower|g|e|The Tower of Fame, an older Jain tower of the 1100s dedicated to Adinatha, the first Tirthankara.
Rani Padmini's Palace|24.875|74.646|lakepalace|w|e|A white palace beside a pool, tied to the story of Rani Padmini of Chittor.
Meera Temple|24.885|74.643|temple|g|e|The temple of the poet-saint Mirabai, who sang her songs for Krishna at Chittor in the 1500s.
Gaumukh Reservoir|24.884|74.642|lake|g|k|A deep tank on the cliff edge, fed by a spring that pours from a stone cow's mouth.
Nagari|24.970|74.690|ruins|g|f|The ruins of Madhyamika, one of the oldest towns in Rajasthan, north of Chittor.
Menal|25.088|75.157|falls|g|k|A gorge with a monsoon waterfall and the carved Shiva temples of Mahanaleshwar.
Bassi Sanctuary|24.937|74.880|safari|t|l|Dry forest east of Chittor with leopards, chinkaras and the Bassi lake.`,
  'Kumbhalgarh': `
Badal Mahal|25.150|73.587|palace|w|k|The Palace of Clouds at the top of the fort, with the whole Aravalli range below its windows.
Neelkanth Mahadev Temple|25.147|73.583|temple|g|k|A Shiva temple inside the walls with a pillared hall, still in worship.
Kumbhalgarh Sanctuary|25.200|73.550|safari|t|l|Forest along the Aravalli ridge with wolves, leopards, sloth bears and four-horned antelope.
Ranakpur Jain Temple|25.116|73.473|jain|w|l|A marble temple of the 1400s with over a thousand carved pillars, no two alike.
Parshuram Mahadev|25.150|73.530|caves|g|k|A cave temple of Shiva up in the hills, reached by hundreds of steps.
Haldighati|24.892|73.698|pass|g|e|The narrow pass where Maharana Pratap fought the Mughal army in 1576, its earth yellow as turmeric.
Nathdwara|24.938|73.822|temple|w|u|The temple town of Shrinathji, Krishna as a child, famous for its pichhwai paintings on cloth.`,
  'Ranthambore Fort': `
Trinetra Ganesh Temple|26.021|76.458|temple|g|k|A temple of three-eyed Ganesha inside the fort, where people post their wedding invitations.
Padam Talao|26.008|76.454|lake|t|l|The largest lake of the park, with the red Jogi Mahal on its bank.
Rajbagh Talao|26.005|76.465|lake|t|l|A lake with ruined pavilions on its shore, where tigers come down to drink.
Malik Talao|26.003|76.476|lake|t|l|A small lake loved by crocodiles and water birds.
Sawai Madhopur|26.024|76.346|station|p|u|The railway town at the park's gate, its station walls painted with tigers and birds.
Khandar Fort|25.980|76.620|fort|g|k|A hill fort east of Ranthambore, on a rock with steep sides.
Surwal Lake|26.060|76.340|wetland|t|f|A shallow lake outside the park where flamingos, storks and pelicans come in winter.`,
  'Sanchi': `
Ashokan Pillar|23.480|77.739|tower|g|e|The broken stump of Ashoka's pillar; its lion capital is kept in the museum nearby.
Stupa 2|23.478|77.735|stupa|g|e|A smaller stupa down the slope, its railing carved with lotuses, animals and winged horses.
Stupa 3|23.481|77.740|stupa|g|e|A stupa that once held relics of the Buddha's disciples Sariputta and Moggallana.
Udayagiri Caves of Vidisha|23.536|77.772|caves|g|k|Twenty rock-cut caves of the Gupta age, with a giant Varaha lifting the earth from the sea.
Heliodorus Pillar|23.547|77.796|tower|g|f|A pillar raised about 110 BCE by Heliodorus, a Greek ambassador, in honour of Vasudeva.
Vidisha|23.524|77.810|village|r|f|The old trading town of Besnagar on the Betwa, busy already in Ashoka's day.
Bhimbetka|22.938|77.613|ruins|g|k|Rock shelters with paintings thousands of years old, a UNESCO World Heritage site.`,
  'Statue of Unity': `
Sardar Sarovar Dam|21.830|73.747|dam|m|k|A great concrete dam across the Narmada, about 163 m high, finished in 2017.
Jungle Safari Kevadia|21.860|73.700|safari|t|l|A zoo park of birds and animals from many countries near the statue.
Zarwani Waterfall|21.800|73.760|falls|t|l|A forest waterfall in the Shoolpaneshwar sanctuary.
Shoolpaneshwar Sanctuary|21.750|73.720|safari|t|l|Hilly forest along the Narmada with sloth bears and leopards.
Rajpipla Palace|21.870|73.500|palace|w|f|The Vijay Palace of the old princes of Rajpipla by the Karjan river.
Garudeshwar|21.890|73.660|temple|g|l|A temple town on the Narmada where the saint Vasudevanand Saraswati spent his last days.
Ekta Nagar|21.870|73.700|village|m|f|The town that grew up for the builders of the dam, once called Kevadia.`,
  'Dholavira Citadel': `
Eastern Reservoir|23.888|70.217|stepwell|g|k|A deep stone tank cut into the rock, with steps down, one of many that stored the rain.
Fossil Park|23.900|70.170|ruins|g|q|Tree trunks turned to stone about 150 million years ago, lying near the salt.
Rapar|23.570|70.640|village|g|e|The town at the edge of the Rann on the road to Khadir and Dholavira.
Road to Heaven|23.920|70.050|ruins|g|q|A straight road across the white salt from Khadir to Dhordo, salt on both sides.
Dhordo|23.830|69.660|village|w|q|A village of round bhunga huts at the edge of the White Rann, home of the Rann Utsav.
Kalo Dungar|23.880|69.800|hilltemple|g|k|The Black Hill, the highest point of Kutch, with a temple where jackals are fed.
Wild Ass Sanctuary|23.300|71.100|safari|t|q|The Little Rann of Kutch, the last home of the Indian wild ass.`,
  'Puducherry': `
Sri Aurobindo Ashram|11.936|79.834|temple|w|u|The ashram of Sri Aurobindo and the Mother, founded in 1926.
Matrimandir|12.007|79.810|garden|g|e|A golden sphere for silent concentration in the middle of Auroville, founded in 1968.
Paradise Beach|11.891|79.823|beach|t|s|A sandy spit reached only by boat through the backwaters of Chunnambar.
Basilica of the Sacred Heart|11.927|79.828|church|w|u|A red and white Gothic church of 1908 with stained-glass windows of the life of Christ.
Manakula Vinayagar Temple|11.934|79.835|temple|g|u|A Ganesha temple older than the French town, in the middle of White Town.
Old Lighthouse|11.930|79.836|lighthouse|w|s|The first lighthouse of Pondicherry, lit in 1836, on the Promenade.
Ousteri Lake|11.950|79.750|wetland|t|l|A large lake west of the town where thousands of water birds spend the winter.`,
  'Chilika': `
Kalijai Temple|19.700|85.330|temple|w|-|A goddess temple on a rocky island in the lagoon, reached by boat.
Nalabana Island|19.730|85.250|wetland|t|l|A bird sanctuary island where huge flocks spend the winter.
Mangalajodi|19.870|85.420|wetland|t|l|Marshes where village boatmen, once bird hunters, now guide birdwatchers.
Rajhans Island|19.600|85.480|beach|t|s|The sand bar between the lagoon and the sea, near the lagoon's mouth.
Barkul|19.730|85.170|harbour|m|s|The boat jetty on the western shore of the lagoon.
Breakfast Island|19.520|85.120|ruins|w|l|A small island in Rambha Bay with an old colonial bungalow.
Dolphin Point|19.650|85.470|harbour|t|s|Where the boats wait quietly for the Irrawaddy dolphins to come up for air.`,
  'Gokarna': `
Om Beach|14.519|74.322|beach|t|s|A beach of two curved bays joined by a rock, shaped like the Om symbol.
Kudle Beach|14.529|74.316|beach|t|s|A quiet beach below the cliffs, between the town and Om Beach.
Half Moon Beach|14.512|74.322|beach|t|s|A small crescent beach reached by a cliff path or by boat.
Kotiteertha|14.546|74.320|lake|w|u|The sacred tank in the middle of the temple town, where pilgrims bathe.
Maha Ganapati Temple|14.548|74.318|temple|g|u|The Ganesha temple beside the Mahabaleshwara, where the story says Ganesha tricked Ravana.
Mirjan Fort|14.488|74.418|fort|g|l|A laterite fort with moats and walls, once a stronghold of the pepper trade.
Yana Rocks|14.590|74.570|rocktemple|g|l|Two huge black rocks, Bhairaveshwara and Mohini, rising out of the forest.`,
  'Majuli': `
Garamur Satra|26.957|94.162|temple|t|f|One of the old satras of Majuli, where the Raas Leela is staged in autumn.
Kamalabari Satra|26.930|94.180|temple|t|f|A satra known for its dancers, actors and scholars of Sattriya.
Auniati Satra|26.920|94.200|temple|t|f|A satra founded in 1653, with a museum of old utensils, jewellery and manuscripts.
Samaguri Satra|26.960|94.300|village|t|f|The satra where monks make masks of bamboo, clay and cloth for plays.
Salmora|26.920|94.320|village|t|s|A village of potters who shape clay by hand, without a wheel.
Nimati Ghat|26.880|94.100|bayport|m|s|The ferry ghat on the Jorhat side, where boats cross the Brahmaputra to Majuli.
Molai Forest|26.860|94.230|grove|t|l|A forest planted tree by tree by Jadav Payeng, the Forest Man of India.
Jorhat|26.750|94.210|tea|t|t|The tea town across the river, home of the Tocklai tea research station of 1911.`,
  'Loktak Lake': `
Keibul Lamjao National Park|24.500|93.810|wetland|t|l|The only floating national park in the world, home of the dancing sangai deer.
Thanga Island|24.550|93.810|village|t|l|An island village of fishing families in the lake.
Moirang|24.497|93.773|tower|m|u|Where the Indian National Army first raised the Indian flag on Indian soil, in April 1944.
Ithai Barrage|24.430|93.810|dam|m|l|The barrage that holds the lake's water for the Loktak power project.
Takmu|24.530|93.840|harbour|m|l|A jetty on Loktak's shore for boating and canoeing on the lake.
Ima Keithel|24.807|93.938|market|m|u|The Mothers' Market of Imphal, run only by women for centuries.
Khongjom War Memorial|24.490|93.970|tower|m|l|Remembers the Manipuris who fought the British at Khongjom in 1891.
Kisama Heritage Village|25.616|94.115|village|t|l|A hill village near Kohima with a morung, the young people's house, of every Naga tribe.`,
  'Ziro': `
Talley Valley Sanctuary|27.600|93.950|safari|t|l|Fir and bamboo forests with clouded leopards, above the valley.
Hong Village|27.560|93.850|village|t|f|One of the biggest Apatani villages, its bamboo houses built close together.
Siddheshwar Nath Temple|27.620|93.860|temple|w|l|A temple round a tall natural linga found in the forest at Kardo in 2004.
Dolo Mando|27.530|93.800|pass|t|l|A hill walk with a view over the whole rice valley.
Kile Pakho|27.570|93.790|pass|t|l|A ridge with the valley on one side and the snow peaks on the other.
Midey Pine Grove|27.550|93.840|grove|t|l|Pine groves on the hillocks among the rice fields.
Tarin Fish Farm|27.530|93.830|wetland|t|f|Where fish are raised in the flooded rice fields, the Apatani way.`,
  'Jim Corbett': `
Dhikala Chaur|29.520|78.860|safari|t|l|Wide grasslands where elephants, deer and tigers come out of the forest.
Ramganga Reservoir|29.530|78.750|lake|t|l|The lake behind the Kalagarh dam, where crocodiles and gharials bask.
Corbett Falls|29.370|79.080|falls|t|l|A waterfall in the forest near Kaladhungi.
Garjia Devi Temple|29.480|79.130|temple|w|k|A goddess temple on a rock in the middle of the Kosi river.
Corbett Museum|29.280|79.350|haveli|m|l|Jim Corbett's own house at Kaladhungi, now a museum about his life.
Bijrani|29.450|79.030|safari|t|l|A zone of sal forest and grassland near Ramnagar.
Sitabani|29.420|79.150|temple|g|l|A forest temple linked by an old story to Sita.`,
  'Bhangarh Fort': `
Gopinath Temple|27.0968|76.2878|temple|g|e|A carved stone temple inside Bhangarh's walls whose roof has stood for over 400 years.
Someshwar Temple|27.0960|76.2870|temple|g|k|A Shiva temple at the foot of the palace, beside a pool fed by a spring.
Jauhari Bazaar of Bhangarh|27.0950|76.2920|ruins|g|e|The ruined market street: rows of stone shops with no roofs, leading up to the palace.
Ajabgarh|27.1400|76.2900|fort|g|k|A ruined fort town in the hills just north of Bhangarh.
Sariska Tiger Reserve|27.3200|76.4300|safari|t|l|Dry Aravalli forest where tigers were brought back in 2008 after they had vanished.
Sariska Palace|27.3170|76.4250|palace|w|l|A hunting lodge of the Alwar maharajas at the gate of the forest.
Rajorgarh Temples|27.2300|76.3500|ruins|g|k|The ruins of old temples on a plateau inside Sariska, round the Neelkanth shrine.`,
  'Agrasen ki Baoli': `
Gurudwara Bangla Sahib|28.6264|77.2090|gurudwara|w|u|A Sikh shrine with a golden dome and a holy pool, linked to Guru Har Krishan, who cared for the sick of Delhi in 1664.
Connaught Place|28.6315|77.2167|market|w|u|The white ring of shops under colonnades, built in the 1930s at the heart of New Delhi.
Khooni Darwaza|28.6384|77.2400|gate|r|u|A lonely gate of the 1540s; its name means the Bloody Gate, and many stories are told about it.
Feroz Shah Kotla|28.6355|77.2437|ruins|g|e|The ruined citadel of Firoz Shah Tughlaq, with an Ashokan pillar on top; people leave letters for djinns here.
Hanuman Mandir Connaught Place|28.6285|77.2155|temple|r|u|An old temple of Hanuman near Connaught Place, busy on Tuesdays.
Malcha Mahal|28.5960|77.1730|ruins|g|l|A Tughlaq hunting lodge hidden in the forest of the Delhi Ridge, said to be haunted.
Mandi House|28.6255|77.2340|haveli|m|u|The crossing of Delhi's theatres and art galleries, and the National School of Drama.`,
  'Dumas Beach': `
Dariya Ganesh Temple|21.0800|72.7140|temple|w|s|A Ganesha temple right by the sea at Dumas.
Ubharat Beach|21.0400|72.7100|beach|t|s|A beach of dark sand and casuarina trees, south of Dumas.
Hazira Port|21.1000|72.6400|harbour|m|s|Big ships and steel works at the mouth of the Tapi, across from Dumas.
Surat Castle|21.1950|72.8180|fort|g|u|A fort of 1546 on the Tapi, built to keep raiders away from Surat.
Dutch Garden Surat|21.1970|72.8150|garden|g|u|Old Dutch graves in a riverside garden, from when Surat was India's busiest port.
Gaviyar Lake|21.1200|72.7600|wetland|t|l|A village lake near the airport where flamingos and pelicans come in winter.
Suvali Beach|21.2000|72.6300|beach|t|s|A quiet beach north of the Tapi's mouth.`,
  'Wonderla': `
Bidadi|12.7970|77.3880|village|r|f|A town famous for its thatte idli, idlis as big and flat as a plate.
Big Banyan Tree|12.9100|77.3950|grove|t|l|Dodda Alada Mara, one banyan tree that has spread into a small forest of roots.
Manchanabele Dam|12.8600|77.3300|dam|m|k|A dam on the Arkavathi among rocky hills.
Savandurga|12.9200|77.2900|rocktemple|g|k|One of the largest single rocks in Asia, with temples at its foot.
Ramanagara Hills|12.7300|77.2900|pass|g|k|Granite hills where long-billed vultures nest, and where the film Sholay was shot.
Janapada Loka|12.7000|77.3000|village|r|f|A museum of the folk arts of Karnataka: puppets, masks and instruments.
Kengeri|12.9100|77.4800|station|p|u|The railway station on Bengaluru's western edge.`,
  'Imagicaa': `
Zenith Waterfall|18.7800|73.3300|falls|t|l|A monsoon waterfall in the hills above Khopoli.
Khandala Ghat|18.7600|73.3700|pass|g|k|The old road and railway climbing the Sahyadri cliffs in zigzags.
Mahad Varadvinayak|18.8000|73.3000|temple|w|f|One of the eight Ashtavinayak temples of Ganesha, near Khopoli.
Pali Ballaleshwar|18.5400|73.2200|temple|w|f|The Ashtavinayak temple named after Ganesha's boy devotee Ballal.
Patalganga River|18.8000|73.2500|lake|t|l|The river that flows past Khopoli toward the sea.
Khopoli Town|18.7880|73.3420|village|r|u|The busy town at the foot of the ghat on the old Mumbai-Pune road.
Morbe Dam|18.9000|73.2300|dam|m|l|The reservoir in the hills that gives Navi Mumbai its water.`,
  'EsselWorld': `
Gorai Beach|19.2470|72.7830|beach|t|s|A quiet beach across the creek from Mumbai, reached by ferry.
Manori|19.2100|72.7800|village|t|s|A fishing village with old churches and palm groves.
Water Kingdom|19.2320|72.8020|garden|b|u|A water park beside EsselWorld with wave pools and slides.
Uttan|19.2700|72.7800|harbour|m|s|A fishing village where boats come in at dawn.
Gorai Creek|19.2300|72.8150|wetland|t|l|Mangroves along the creek, crossed by the ferry from Borivali.
Borivali|19.2300|72.8560|station|p|u|The busy suburban station from where people take the ferry to Gorai.
Manori Ferry|19.2150|72.7900|harbour|m|s|The little ferry that carries people and scooters across the creek to Manori.`,
  'Statue of Equality': `
Divya Saketham|17.1690|78.2620|temple|w|e|A temple of Rama and the ashram of Chinna Jeeyar, beside the statue.
Ananthagiri Hills|17.3100|77.8600|pass|t|l|Forested hills to the west where the Musi river begins.
Kanha Shanti Vanam|17.1700|78.2100|garden|g|l|A huge meditation centre with a nursery of forest trees.
Himayat Sagar|17.3200|78.3800|lake|t|l|A reservoir of the 1920s built to save Hyderabad from floods.
Shamshabad|17.2600|78.3900|village|m|u|The town beside Hyderabad's airport.
Rajiv Gandhi International Airport|17.2400|78.4290|station|m|u|Hyderabad's airport, opened in 2008.
Jalpally Lake|17.2900|78.4900|wetland|t|l|A lake on the southern edge of Hyderabad where water birds gather.`,
  'Adiyogi': `
Dhyanalinga|10.9730|76.7400|temple|w|l|A domed hall for silent meditation at the Isha Yoga Centre.
Velliangiri Hills|10.9900|76.6900|hilltemple|g|k|Seven hills climbed by pilgrims to the shrine on top, called the Kailash of the south.
Kovai Kutralam Falls|10.9500|76.6700|falls|t|l|A waterfall in the forest of the Siruvani hills.
Siruvani Dam|10.9800|76.6400|dam|m|l|The reservoir famous for the sweet water it sends to Coimbatore.
Marudamalai Temple|11.0460|76.8570|hilltemple|g|k|A hill temple of Murugan on the edge of Coimbatore.
Perur Pateeswarar Temple|10.9750|76.9130|temple|g|u|An old Shiva temple with carved pillars, on the Noyyal river.
Poondi Velliangiri Temple|10.9800|76.7200|temple|g|l|The temple at the foot of the hills where the pilgrims' climb begins.`,
  'Statue of Belief': `
Shrinathji Haveli|24.9300|73.8200|temple|w|u|The temple of Krishna as a child that made Nathdwara a pilgrim town.
Rajsamand Lake|25.0700|73.8800|lake|t|l|A great lake made in the 1670s by Maharana Raj Singh.
Nauchowki Pavilions|25.0650|73.8850|cenotaphs|w|k|Marble pavilions and steps on the dam of Rajsamand, carved with the history of Mewar.
Dwarkadhish Temple Kankroli|25.0600|73.8800|temple|w|u|A Krishna temple on the bank of Rajsamand lake.
Banas River Ghats|24.9200|73.8000|bayghat|w|l|Bathing steps on the Banas river below the town.
Pichhwai Painters' Lane|24.9320|73.8220|market|w|u|Lanes where artists paint pichhwai, big cloth paintings of Shrinathji.
Charbhuja Temple|25.2300|73.7200|temple|w|k|A temple of four-armed Vishnu in the Aravalli hills.`,
  'Howrah Bridge': `
Victoria Memorial|22.5448|88.3426|palace|w|e|A white marble hall of 1921 with gardens, and a bronze angel of victory on its dome.
Howrah Station|22.5839|88.3426|station|r|u|One of the oldest and busiest railway stations in India, in red brick on the river.
Dakshineswar Kali Temple|22.6550|88.3570|temple|w|u|The temple of Kali where Ramakrishna lived, on the east bank of the Hooghly.
Belur Math|22.6320|88.3560|temple|w|f|The home of the Ramakrishna Mission, founded by Swami Vivekananda.
Prinsep Ghat|22.5660|88.3310|ghat|w|u|A pillared porch of 1843 on the river, under the Vidyasagar Setu.
Kumartuli|22.6000|88.3600|village|m|u|The potters' quarter where the clay figures of Durga are made for the Puja.
Mullick Ghat Flower Market|22.5830|88.3470|market|m|u|A huge flower market beside Howrah Bridge, piled with marigold garlands.
College Street|22.5750|88.3630|market|r|u|A street of bookshops, the biggest second-hand book market in India.
Eden Gardens|22.5646|88.3433|stadium|g|u|One of the biggest cricket grounds in the world, opened in 1864.`,
  'Atal Setu': `
Sewri Fort|19.0003|72.8588|fort|g|k|A small British fort of 1680 on a hill above the Sewri mudflats.
Sewri Mudflats|19.0100|72.8650|wetland|t|l|Mudflats where tens of thousands of flamingos feed in winter.
Jawaharlal Nehru Port|18.9500|72.9500|harbour|m|s|India's busiest container port, at Nhava Sheva, near where the bridge comes ashore.
Uran|18.8800|72.9400|village|t|f|A coastal town of salt pans and fishing villages on the east side of the harbour.
Mazagon Dock|18.9650|72.8450|harbour|m|u|The shipyard where India builds warships and submarines.
Wadala|19.0150|72.8600|station|p|u|A railway junction of Mumbai's harbour line.
Butcher Island|18.9600|72.9000|harbour|m|s|A small island in the harbour, Jawahar Dweep, where oil tankers unload.`,
  'Bogibeel Bridge': `
Dibrugarh Tea Gardens|27.4700|94.9100|tea|t|t|Dibrugarh, called the tea city of India, is ringed by tea gardens.
Dibru-Saikhowa National Park|27.6500|95.3500|safari|t|l|Swamp forest and grassland on Brahmaputra islands, home of wild horses.
Jokai Reserve Forest|27.4300|95.0100|grove|t|l|A forest with a garden of orchids near Dibrugarh.
Dhemaji|27.4800|94.5800|village|t|f|The town on the north bank, at the foot of the Arunachal hills.
Silapathar|27.5900|94.7200|village|t|f|A north-bank town joined to Dibrugarh by the bridge.
Bogibeel Ferry Ghat|27.3950|94.7700|harbour|m|s|Where the slow ferries crossed the river before the bridge was built.
Chabua|27.4800|95.1700|tea|t|t|Its name is said to mean "where tea was planted": some of Assam's first tea gardens.`,
  'Rock Garden': `
Sukhna Lake|30.7420|76.8180|lake|t|l|A lake made in 1958 at the foot of the Shivaliks, where the city walks and rows.
Capitol Complex|30.7590|76.8050|haveli|m|e|Le Corbusier's buildings for the courts and the assembly, a UNESCO World Heritage site.
Open Hand Monument|30.7600|76.8070|tower|m|e|A giant metal hand that turns in the wind, the symbol of Chandigarh.
Zakir Hussain Rose Garden|30.7460|76.7820|garden|g|u|One of Asia's largest rose gardens.
Pinjore Gardens|30.7950|76.9150|garden|g|f|Terraced Mughal gardens of the 1600s.
Chandi Mandir|30.7200|76.8800|temple|w|u|The temple of the goddess Chandi that gave Chandigarh its name.
Sector 17 Plaza|30.7410|76.7820|market|m|u|The city's open shopping square of the 1950s.
Morni Hills|30.6900|77.0800|pass|t|l|The only hill station of Haryana, with two lakes.`,
  'Gol Gumbaz': `
Ibrahim Rauza|16.8290|75.7000|tomb|g|e|A graceful tomb of the 1620s, sometimes called the Taj Mahal of the Deccan.
Jama Masjid Vijayapura|16.8240|75.7250|mosque|g|u|A great mosque of the Adil Shahi sultans, begun in the 1570s.
Malik-e-Maidan|16.8280|75.7090|tower|h|e|One of the largest bronze cannons in the world, on a bastion of the city wall.
Bara Kaman|16.8320|75.7250|ruins|g|e|The unfinished tomb of Ali Adil Shah II, its arches standing alone.
Upli Buruj|16.8300|75.7120|tower|g|e|A tall round watchtower with two old cannons on top.
Taj Bawdi|16.8270|75.7310|lake|g|u|A great tank of the 1600s with a tall arch over its steps.
Almatti Dam|16.3300|75.8900|dam|m|l|A dam across the Krishna, with gardens below it.`,
  'Lepakshi': `
Thimmamma Marrimanu|14.0000|78.1250|grove|t|l|A banyan tree whose canopy is listed by Guinness World Records as the widest in the world.
Veerapuram|14.1400|77.9600|village|t|l|A village where painted storks come to nest in the trees every year.
Penukonda Fort|14.0800|77.6000|fort|g|k|A hill fort that was the second capital of the Vijayanagara kings.
Hindupur|13.8300|77.4900|village|r|u|The busy market town next to Lepakshi.
Prasanthi Nilayam|14.1650|77.8100|temple|w|u|The ashram at Puttaparthi.
Gorantla Madhavaraya Temple|13.9900|77.7700|temple|g|f|A Vijayanagara temple of Vishnu.
Lepakshi Village|13.8030|77.6120|village|r|f|The village round the temple, known for its Lepakshi handicrafts.`,
};
