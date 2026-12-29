# Billing Sky 2

A fresh build of the game with three.js. The first version, in the folder above, is unchanged.

    npm install
    node tools/bake-places.cjs   # makes the 114 places that come from the first game (about 20 seconds); keeps the true-size ones
    node tools/bake-rites.cjs    # makes the temples and festivals
    node tools/bake-insides.cjs  # makes the forts, palaces and caves you can enter
    npm run dev      # play at the address it prints
    npm test         # land, flight, guided flight, saves, ground games, driving, and a launch and landing at every place
    npm run check    # TypeScript
    npm run build    # makes dist/
    sh tools/deploy.sh   # tests, builds and uploads to the test link (/v2/ on the game's site)

## Controls

| | Keyboard | Touch |
|---|---|---|
| Steer | A D or the left and right arrows | Stick |
| Run and take off | W or the up arrow | Stick up, or Run |
| Climb in the air | W or the up arrow | Stick up, or Up |
| Dive; keep holding to land softly | S or the down arrow | Stick down, or Down |
| Fly faster | Shift | Speed |
| Slow down and flare in the air | Space | |
| Jump on foot, on skis and on skates | Space | Jump, on foot only |
| Run faster on foot | Shift | Run |
| Brake a vehicle | S or Space | Stop |
| Change the view: behind, close, own eyes | C | Settings, Comfort and help |
| Closer or farther | Mouse wheel | Pinch on the right side |
| Back to the launch while flying | R twice | Pause |
| Map, weather, sound, all controls | M, K, O, ? | Pause, Settings |
| Signals to friends | B, or 1 to 8 | Friends button |
| Music on or off, next radio station | N, J | Settings, Sound and radio |

A game controller works everywhere, menus included. Settings, Comfort and help has easy flying, text size, a calm screen, tilt steering (phones) and vibration.

Music, nature sounds and the radio (`src/band/`) are made in code, with no sound files. Music follows the place, weather and hour, and is silent at holy places and memorials. Radio voices use only a voice on the player's own device.

### How the wing flies

The wing (`src/game/flight.ts`) is much quicker than a real one: about 115 km/h hands off and 240 km/h flat out, slower in a turn so that circles still fit in warm air. Up climbs 9 m/s, more after a dive, and Down dives at 23 m/s. Real paragliders cannot climb without rising air, so height from Up or the winch is never counted as height gained, and the flight school uses a real wing's numbers (`real = true`). On flat land the winch only lifts: every control works from the first moment, and Down lets go of the line.

### The map and finding your way

A small round map shows the land around you while you play. What you look at is up, you are in the middle, and a gold arrow points to where you are going. Tap it, or press M, for the map of the whole place with every sight, how far each one is and in which direction, and Guide me there. The small map can be hidden in Settings, in the comfort choices.

In a treasure hunt the map shows a gold circle to search (`search` in `src/game/guide.ts`). The box is always inside it and never in the middle. Near the sight the circle becomes a small one. Asking for the answer still costs half the points. `src/ui/area.ts` draws both maps from the place's own height and road data, so there is nothing more to download.

### Crossing water

Walk into a lake, river or the sea and you swim. The Boat button (or X) shows by any shore and puts you in a rowing boat; Get out steps onto land or a low ledge, such as the walls of Jal Mahal. Road bridges can be walked. Sacred lakes are closed to swimmers and boats and are found from their bank, and crocodile waters allow only a boat. The rules are in `src/game/water.ts`; `tests/water.test.mjs` checks that every sight at every place can be reached. Jal Mahal's roof garden is made by `tools/make-jal-mahal.mjs`; the real palace is closed to visitors, and the game says so.

### Getting out of a walled yard

Nobody is set down inside walls after a visit or with a ride. If you land in a closed yard yourself, the **Way out** button (or L) shows, and one press puts you on open ground outside. The checks are in `src/game/ways.ts`.

### Start as

The first screen has a Start as choice: glider (the usual one), on foot, or any of the rides below. It is remembered on the device. A ground start (`src/game/start.ts`) is open, dry ground near the nearest sight not found yet, at least 150 m from any holy place, or the landing field where no sight can be reached on the level. The pause menu has the same choice as Switch to, for now only: on the ground you change where you stand, from the air you go to the ground start. It is hidden during games, lessons, stories, hunts, adventures and temple visits.

### On the road

Top speeds (`src/game/drive.ts`): motorbike 200 km/h, jeep 170, auto 115 on a road, less off it. The view widens with speed.

## The main character

The young flyer's model is not in this repository. Without it the plain pilot flies, and the man and the woman can still be chosen.

One skin of 14,000 triangles over the pilot's own joints (`src/world/hero.ts`), 360 KB in all, so every pose in the game moves it. If it does not load, the plain pilot flies. It is made from a large one-piece model with Blender:

    blender -b --factory-startup --python tools/bake-hero.py -- <model.glb> <colour picture> public/models

### The realistic man and woman

**Character** on the first screen and in the pause menu offers three people: the young flyer (the usual one), a man and a woman. Only the chosen one is downloaded, and the choice is remembered. The man and the woman are made with [MPFB](https://extensions.blender.org/add-ons/mpfb/), the MakeHuman add-on for Blender, from its body and the CC0 "MakeHuman system assets". The suit, helmet, pack and straps are built by our own script. To make them again:

    blender -b --python tools/make-human.py -- man <assets folder> man.blend preview.png
    blender -b man.blend --python tools/bake-human.py -- man public/models
    node tools/far-human.mjs public/models/man.bin.gz

The assets folder holds these parts of the system assets: the young African, Asian and Caucasian skins (their mix gives the skin tone), `eyes/low-poly`, `eyebrows/eyebrow001` and `eyebrow010`, `eyelashes/eyelashes01`, `hair/short02` and `ponytail01`, and `clothes/shoes02`. The last step adds a version under 5,000 triangles, used when the character is small on the screen.

## Going into temples

106 temples and 37 forts, caves and museums have an inside. Standing at one, T (or the button) goes straight in. Elsewhere the same button says "Temples and forts" and opens the list. Temples added by this version are in `tools/more-temples.json`, with sources; `quiet` marks a protected monument with no daily worship, which has no bell, priest or prasad. Build them with `node tools/bake-rites.cjs`.

### Finding the way in

Stand by a temple, fort or festival and the gold button (or T) takes you in, or lets you join. Where one spot has two, such as a temple with its festival, a second button (or Y) shows. By a place with no way in, the panel names the nearest one that has. The map marks them all. The rules are in `src/game/doors.ts`.

Ten of the insides added last have their own customs, checked facts and narration: Ajmer Sharif, Jama Masjid in Delhi, Haji Ali, Konark, Sanchi, Key Monastery, Mehrangarh, Jaisalmer Fort, Chittorgarh's Vijay Stambh and Akbar's Tomb. `tools/make-rooms.mjs` builds the rooms and `tests/insides.test.mjs` checks them.

## Rides

Press R (or the Ride button) on foot or on any ride and a small strip opens over the game. One tap or a number key changes the ride where you are, without stopping. There is a skateboard, bicycle, electric scooter, motorbike, auto, jeep, electric sports car and hoverbike, and a boat where there is water.

- Space (or the Jump button) jumps on the skateboard, bicycle, scooter and hoverbike. On the skateboard, jump again in the air to flip and steer to spin. A clean landing earns a few points; a bad one costs speed. Nobody jumps beside a holy place.
- The hoverbike is made up. It crosses water, but not sacred lakes.
- Rules are in `src/game/drive.ts`, shapes in `src/world/wheels.ts`. Friends see the right ride: the new ones travel as an older ride plus a small number (`asOld` in `src/game/friends.ts`), so the room server is unchanged.

## Landmarks added by hand

Twelve famous places stand on nine of the maps: Antilia, World One, the Bandra-Worli Sea Link and Rajabai Clock Tower (Mumbai), Signature Bridge (Delhi), Surat Diamond Bourse, T-Hub (Hyderabad), Biswa Bangla Gate (Kolkata), the Giant Metrewave Radio Telescope, Hanle Observatory, Magnetic Hill and Nalanda. They are seen from outside. The maps are smaller than life, so distances between places are not real; the heights of the towers are. Both bridges can be ridden across and sailed under.

`src/core/extras.ts` holds where they stand, one fact each and what is solid. `src/world/landmarks.ts` draws them, and loads only on those maps. A place added there needs no new map file.

## Towns round the landmarks

The famous places stand in a town of their own region: flats, bazaars and towers in Mumbai, pink rows in Jaipur, tiled homes and palms in Goa and Kerala, coloured tin roofs in the hills, white flat roofs in Ladakh. **The landmarks are real; the streets and houses round them are made up**, and are not a map of the real city.

`src/core/city.ts` works the town out from fixed numbers while a place loads, in under a tenth of a second on a laptop, so nothing is downloaded and everyone sees the same streets. `TOWN_OF` picks a style and a size for each place, `STYLE` says how that region builds. The streets join the real ones, so traffic, rides and the map use them, and the houses are solid. Nothing is built near holy places, tombs and memorials, on the landing field, in front of the launch, in water or on steep ground. Kailash, Mansarovar, Everest, Kedarnath, Badrinath, Devprayag and Chandra Taal stay empty. Places built from real map data keep their own houses.

## The narrator

When you go inside a temple, a festival, a fort or a palace, a calm voice tells you where you are, who is worshipped or who built it, and what each act means, in English or Hindi. It stays silent while you pray, listen to kirtan or sit in silence. The speaker button during a visit, or **Sound and radio** in the pause menu, turns it off.

- `src/game/telling.ts` holds the rules for what is said when, and `src/tales/narrate.ts` the openings and closing lines. `src/narrator.ts` plays them.
- `public/voice/en` and `public/voice/hi` hold one small file for each line. A line is fetched when it is needed and kept after that, so nothing is added to the first download. Without a recording, a voice on the device reads the line.
- After changing any words, run `node tools/voice-lines.mjs > lines.json` and `python tools/record-voice.py lines.json`. Only new lines are recorded. `tools/voice-names.json` says how to pronounce names the model gets wrong. A test fails if a line has no recording.

## Flight school

Seven short lessons with Tara at Bir: launch, full circles, speed bar and big ears, climbing in warm air, a landing circuit, opening a folded wing, and ridge flying with another pilot. Each lesson opens the next and gives up to three stars. The rules are in `src/game/school.ts` (no graphics, tested in `tests/school.test.mjs`), the words in `src/tales/lessons.ts`, and the guides on screen in `src/school.ts`. `?lesson=1` to `?lesson=7` opens one directly. It is a game, not flying training: real pilots learn with a certified school.

## Adventures

Nineteen things to do, on the title screen and in the pause menu under Adventures. Each has its rules in `src/game/` (no graphics, tested), its words in `src/tales/` and its page and world in `src/more/`. They load after the game has started. `?more=<name>` opens one, for example `?more=kite`.

| Adventure | In short |
|---|---|
| Fly with the birds | Eight real birds in their own places and seasons. Keep a respectful distance and they let you follow them up. |
| Today's flight | One challenge a day, the same for everyone, using that day's weather at the place when the internet allows. |
| Design your wing | Madhubani, Warli, Kutch, Gond and Phulkari, drawn in code. Friends still see the plain wing. |
| Make your own course | Leave rings as you fly, land for the finish, send a `?course=` link. The course is inside the link; nothing is stored on a server. |
| Himalaya to the sea | Bir to Kanyakumari, a flight a day; camp or stay with a family, then choose the next place by tomorrow's forecast. |
| Mountain rescue | Five made-up rescues: find people, drop medicine, guide a helicopter. |
| Village friends | Six made-up people who remember you, with real greetings, food and words. |
| Street food trail | Six dishes, each cooked with small hand skills. |
| Kite festival | Plain cotton string, no cutting, room for birds. Not offered at holy places. |
| Your flying camp | Points build a camp at Bir. Points used there never lock a wing again. |
| Sky race | Three gates and a goal against four computer pilots who fly the same wing in the same air. Offered at 78 of the 95 places that are not holy places. |
| Flight diary | The last 12 flights, up to 6 starred. Watch one as a film or fly beside it. Kept on this device only. |
| Night sky | Join seven Indian star pictures. The joined stars stand where they really stand over that place at 9 pm; the faint ones around them are decoration. |
| Seeds from the sky | Twelve seed balls on bare slopes at 13 hill places. About four in ten take root and grow over real days. |
| Flying passport | A stamp for each of the 127 places, for landing there; it fills in with a soft landing, the field and all the sights. Shows the nearest new places. |
| Tandem flights | Four made-up guests, each with wishes. Steep turns and fast drops worry them. Not offered at places of worship. |
| Hike and fly | A path up to the launch at Bir and 47 other hill places, found by the game. Look after your breath, pick up litter, fly down. |
| Wildlife journal | Nine animals at nine places, watched from a hide through binoculars. Nobody walks up to an animal. |
| What is this? | Binoculars that name the landmark in the middle and say when a hill hides it. Q on a keyboard, on foot or in the air above 60 m. |

Weather for Today's flight and the journey comes from [Open-Meteo](https://open-meteo.com/) (free for non-commercial use). Only the game place's position is sent.

Sources for the facts in the game:

- Rising air and birds: [FAA glider handbook](https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/glider_handbook/gfh_chapter_10.pdf), [Audubon](https://www.audubon.org/magazine/understand-how-birds-soar-scientist-looks-paragliders), [Cross Country on Bir](https://xcmag.com/travel-guide/guide-to-bir-india), [Mongabay India on vultures](https://india.mongabay.com/2018/02/declining-vulture-population-can-cause-a-health-crisis/), [Bar-headed goose](https://en.wikipedia.org/wiki/Bar-headed_goose), [Khichan cranes](https://www.downtoearth.org.in/wildlife-biodiversity/winter-capital-how-khichan-a-village-in-rajasthan-s-jodhpur-district-came-to-host-demoiselle-cranes-87242), [Amur falcons, CMS](https://www.cms.int/raptors/es/news/villagers-scientists-and-policy-makers-unite-conserve-amur-falcon-nagaland), [Flamingo City, BirdLife](https://datazone.birdlife.org/site/factsheet/flamingo-city-iba-india), [Black kite](https://en.wikipedia.org/wiki/Black_kite), [Brahminy kite](https://birds.iitk.ac.in/wiki/brahminy-kite), [White-bellied sea eagle](https://peregrinefund.org/explore-raptors-species/eagles/white-bellied-sea-eagle)
- Keeping a distance from birds: [Parks Canada](https://www.parks.canada.ca/pn-np/ab/banff/activ/parapente-paragliding), [DHV](https://dhv.de/en/sites-nature/nature-conservation/protection-of-golden-eagles)
- Arts: [Madhubani](https://worldhistory.org/article/1527), [Warli](https://en.wikipedia.org/wiki/Warli_painting), [Kutch embroidery](https://en.wikipedia.org/wiki/Kutch_embroidery), [Gond](https://smarthistory.org/?p=72312), [Phulkari](https://www.wikipedia.com/wiki/Phulkari)
- Rescue signals: [Mountain Rescue Association](https://mra.org/wp-content/uploads/2019/01/Helicopters_Basic.pdf), [Italia Outdoors](https://www.italiaoutdoors.com/index.php/778-outdoors-skills/mountain-rescue/1692-international-mountain-rescue-signals)
- Greetings: [Leverage Edu](https://leverageedu.com/blog/hello-in-different-indian-languages), [Remitly](https://www.remitly.com/blog/lifestyle-culture/how-to-greet-people-in-india/)
- Food: [Mumbai street food](https://www.Wikipedia.com/wiki/Street_food_of_Mumbai), [Dabeli](https://en.wikipedia.org/wiki/Dabeli), [Sundal at Marina Beach](https://www.lonelyplanet.com/articles/what-to-eat-and-drink-chennai), [Siddu](https://www.incredibleindia.gov.in/en/himachal-pradesh/shimla/food-guide-must-try-local-foods), [Skyu](https://traveltriangle.com/blog/food-of-ladakh/)
- Kite string and birds: [The Week, January 2026](https://www.theweek.in/wire-updates/national/2026/01/16/5-439-birds-injured-by-kite-strings-rescued-in-gujarat-during-uttarayan-festivities.html), [DNA on the 2017 ban](https://www.dnaindia.com/india/report-ngt-bans-nylon-synthetic-manjha-across-india-2499391/amp), [Mongabay India](https://india.mongabay.com/2019/01/a-sky-full-of-kites-becomes-a-death-trap-for-birds)
- Races and turning together: [Cross Country on tasks](https://xcmag.com/news/comp-series-understanding-competition-tasks/), [USHPA](https://ushpa.org/page/cooperative-to-the-core.aspx), [DHV right-of-way rules](https://www.dhv.de/media/seiten/08_en/GermanFlyingRules/DHV-Ausweichregeln-A2-engl.pdf)
- Star names: [Saptarshi](https://en.wikipedia.org/wiki/Saptarshi), [the pole star, JAHH](https://narit.or.th/files/JAHH/2019JAHHvol22/2019JAHH...22..294S.pdf), [list of nakshatras](https://wikiwand.com/en/articles/List_of_Nakshatras), [Indian star names, Jena](https://xing.fmi.uni-jena.de/mediawiki/index.php/Indian_Names_(All_Terms)). Vrishchika as Scorpius is general knowledge.
- Dark skies: [Hanle reserve, IIA](https://www.iiap.res.in/outreach/hdsr/about/), [UNDP](https://www.undp.org/india/stories/starry-eyed-snow-leopards-0)
- Seed balls: [Telangana Today](https://telanganatoday.com/copious-rains-set-stage-for-drone-based-afforestation-drive-in-telangana), [Indian Forester](https://indianforester.co.in/index.php/indianforester/article/download/169719/pdf_651/411612). Which tree suits which region is general knowledge, not checked by a forester.
- Wildlife: [Kaziranga rhinos 2022](https://www.deccanherald.com/india/kazirangas-latest-census-pegs-rhino-population-at-2613-up-by-200-from-2018-1095819.html), [swamp deer 2022](https://www.deccanherald.com/india/eastern-swamp-deer-population-decreases-in-kaziranga-due-to-serious-floods-1072438.html), [Indian wild ass](https://en.wikipedia.org/wiki/Indian_wild_ass), [kiang](https://www.cms.int/cami/en/species/equus-kiang), [snow leopard count](https://pib.gov.in/PressReleasePage.aspx?PRID=2000545), [Kibber in winter](https://snowleopard.org/kibber-hotspot-snow-leopard-lovers), [bharal at Kibber](https://snowleopard.org/wild-snow-leopard-prey-recovers-thanks-reserve), [tiger stripes](https://www.worldwildlife.org/stories/how-scientists-count-tigers-in-india), [elephant families](https://www.worldwildlife.org/species/asian-elephant), [elephant trunks](https://www.ifaw.org/journal/elephant-facts-statistics), [alarm calls](https://bigcatsindia.com/wildlife-alarm-calls-spotting-tigers/), [visiting a reserve](https://www.inkl.com/news/comply-with-safari-norms-in-tiger-reserves-ntca)
- Flying as a passenger: [Manawa](https://www.manawa.com/en/articles/the-complete-guide-to-paragliding). Heights and illness: [CDC](https://www.cdc.gov/yellow-book/hcp/environmental-hazards-risks/high-altitude-travel-and-altitude-illness.html), [Better Health Victoria](https://www.betterhealth.vic.gov.au/health/HealthyLiving/altitude-sickness)

## Playing offline

`npm run build` also writes `sw.js`, the helper that keeps the game on the player's device, and `files.json`, the list of files with a fingerprint for each. Visited places are kept by themselves; Settings > Play offline saves the rest. It works only in a built copy, not in `npm run dev`.

Address options: `?gpu=gl` uses WebGL 2, `?q=smooth|balanced|high` sets the graphics, `?lang=hi` uses Hindi, `?place=taj-mahal` opens a place (the names are in `public/places/index.json`), `?fresh` ignores saved progress.

The land is sculpted by `tools/bake-bir.mjs` to match Bir Billing's known heights and layout. It is not survey data.

The other 114 places come from the first game's own world: its land, water, roads, buildings and facts. A player's home ground is never exported. The land and map sources are in `credits.txt`; the game links to them from Settings.

## True-size places

Twelve places are built from open map data at their real size: Jodhpur, Gandikota, Lonar, Chitrakote, Bhedaghat, Dzukou, Agatti, Lamayuru, Valley of Flowers, Panchgani, Neermahal and Reiek. The map of India marks them "True size".

    node tools/fetch-real.mjs <cache folder>            # downloads heights, land types and OpenStreetMap for these twelve only (under 150 MB)
    node tools/bake-real.mjs <cache folder> [names]     # builds all twelve (about 2 minutes), or just the ones named

The facts are in `tools/real-sights.mjs`. Real building outlines are used where OpenStreetMap has them; other houses are filled in along the roads. Landmarks are simple models placed on their real outlines. These place files are under the Open Database License, not the MIT licence of the code.

Credits: [three.js](https://github.com/mrdoob/three.js) (MIT), Baloo 2 and Hind fonts (SIL Open Font License, through Fontsource).
