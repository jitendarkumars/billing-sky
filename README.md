<p align="center"><img src="docs/screenshot.jpg" width="720" alt="A paraglider over the Bir valley in Billing Sky"></p>

<h1 align="center">Billing Sky 🪂</h1>
<p align="center"><b>Fly a paraglider across India, in one HTML file. No download, no game engine.</b></p>
<p align="center"><a href="https://depycfgeydzm3.cloudfront.net/"><b>▶ Play free in your browser</b></a> · any modern browser, phone or computer · installs to your phone and plays offline</p>

## What it is
Launch from Billing at 2,400 m in the Himalaya and glide down to Bir. Find lift the way real pilots do, from circling birds, rising dust and lines of clouds. Then keep flying: 922 places, 89 monuments and all 12 Jyotirlingas.

Land anywhere and there is something to do:
- 🏏 **Gully cricket**, 🤼 **kabaddi**, 🪜 **sky steps** (a jumping course into the sky) and 🫖 **your own chai stall**, which grows while you're away
- **Rides, missions, stories and a treasure hunt** at places across the country
- **Holy places visited with their real customs**: shoes off, head covered where that's the custom, and the reason explained
- **Festivals** of many faiths and tribes, held at their real places

Play with friends: pass one phone round for a match, or join a room and challenge it. Rooms share positions, scores and fixed radio signals only. There is no free-text chat.

## Version 2 (in progress)
A rebuild with three.js and TypeScript lives in [v2/](v2/README.md): towns round the landmarks, more rides, a narrator in English and Hindi, and insides you can walk through. [Try the test version](https://depycfgeydzm3.cloudfront.net/v2/). It has its own credits in [v2/credits.txt](v2/credits.txt); its map files are under the Open Database License, not MIT.

## How it's made
- **One page.** Every mountain, cloud and the cloth of the wing are made by code as you play; sound is synthesised.
- **Raw WebGPU**, no three.js or engine, and no JavaScript allocations per frame. Where a phone or browser has no WebGPU, the same shaders are translated to **WebGL 2** on the spot.
- **Real ground** from open elevation and land-cover data (credits below).
- **A small serverless back end** for rooms, leaderboards and shared photos: API Gateway WebSockets, Lambda and DynamoDB ([server/README.md](server/README.md)).

## Controls
W speed bar · S brakes (hold to flare) · A / D weight-shift · Space big ears · Q rides and games · C camera · R back to launch. On a phone: the on-screen stick and buttons.

## Run it yourself
```bash
node tools/build.js
```
```bash
python3 -m http.server 8123
```
Open http://localhost:8123. For rooms on your own computer, also run `node server/local.js` (it listens on port 8124).

Tests:
```bash
node tools/test.js
```
```bash
node tools/test-server.js
```

Source files are in `source/`; `tools/build.js` joins them into `index.html`. `tools/deploy.sh` puts a new version online.

## Privacy
Your home stays on your device. The server only ever gets it rounded to about 10 km, and it is left out of shared photos, flight tracks and backups.

## Credits and open data
- Elevation: Copernicus GLO-30 DEM, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA
- Rivers, lakes and coasts: ESA WorldCover 10 m 2021 v200, © ESA WorldCover project 2021 / contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium, CC BY 4.0
- India map outline and state borders: [DataMeet India](https://github.com/datameet/maps), CC BY 4.0. Relief, rivers, cities and the Earth from orbit: [Natural Earth](https://www.naturalearthdata.com), public domain
- Real Bir sky (optional): weather data by [Open-Meteo.com](https://open-meteo.com), CC BY 4.0
- Some 3D models made with [Sculta](https://github.com/wrong-nebula/sculta)

## Contribute
New here? Read [CONTRIBUTING.md](CONTRIBUTING.md), then pick a [good first issue](https://github.com/jitendarkumars/billing-sky/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22). Several need no coding. Questions and ideas are welcome in [Discussions](https://github.com/jitendarkumars/billing-sky/discussions). If you enjoyed the game, a ⭐ helps others find it.

Code: [MIT licence](LICENSE). The data above keeps its own licences.
