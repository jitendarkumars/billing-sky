# Pilots of Bharat: multiplayer server

The game rules live in one place, `core.js` (with the shared-shot checks and the name filter in `shots.js`). Two thin wrappers run them:

| | Local development | Production (AWS) |
|---|---|---|
| Entry point | `local.js`: Node HTTP server and a small WebSocket, no dependencies | `aws/handler.js`: Lambda behind an API Gateway WebSocket API |
| Storage | `data.json` (git-ignored) | Six on-demand DynamoDB tables: Players, Names, Live, Weeks, Conns, Posts |

## Run locally

```bash
node server/local.js
```

Then open http://localhost:8124. The game connects to `/ws` on the same server. To test with two players, open http://127.0.0.1:8124 in another tab. It is a different address, so the browser keeps a separate identity for it.

Run the server tests:

```bash
node tools/test-server.js
```

## Install to phone and play offline

`node tools/build.js` writes four things next to `index.html`: `manifest.webmanifest`, `sw.js` (the service worker), and `icons/` (192 and 512 px app icons, a maskable icon for Android, and the 180 px iPhone home-screen icon). Host them all together, at the same address as the page.

- Browsers install the game and keep it offline only from an https address, or from `localhost` while you develop. Opened as a file, the game still runs, but without install or offline.
- The service worker keeps the page. When there is a network, each open fetches a fresh page; with no network, or after 4 s on a slow one, the kept copy opens instead. Every build names its cache after a hash of the page, so a new build replaces the old copy.
- The multiplayer WebSocket never goes through the service worker. Offline, the game flies as normal, and Pilots of Bharat, shared shots and the XC League wait for a connection.

## Protocol

The game uses JSON over a WebSocket, in a pull model: the client sends its position once a second, and the server replies with a snapshot of everyone else's position.

**Client to server**
- `hello`: id, a secret token, name and home. The home arrives already rounded to 0.1° (about 10 km) by the client, and the server rounds it again.
- `pos`: world, x, y, z, heading, roll, mode, and room (optional: a 4-character room code to fly together).
- `sig`: k, one of 8 fixed radio signals (0–7), sent to your room mates. One every 1.5 s. There is no free-text chat.
- `khel`: a game with your room (source/khel.js). `op: 'start'` with g (game 0–3), p (place number) and s (seed), or `op: 'score'` with those plus a and b (two counts) and d (0 stopped, 1 finished). Sent to room mates only, one every 0.8 s, numbers only.
- `club`: c, a club index from the fixed list in core.js (CLUBS), or -1 to leave.
- `xc`: day, ms, and run (optional, only when the pilot ticks "Share my goal runs"): the packed task track used for ghost races. `xcGhost`: day, id, to fetch a shared run to race. `xcRunForget` deletes yours.
- `wxBir`: today's real sky over Bir, if the pilot picked Settings › Bir sky › Real. Works before `hello`.
- `stat`: total km, places and scans. Totals can only grow, and only by a believable amount per report.
- `greet`: to, kind.
- `yatra`: week, ms.
- `shotsJoin` (adult: true), `shot` (r, lid), `shots` (tab: new, top, week or mine; before), `react` (id, k), `report` (id, why), `unshot` (id), `shotsForget`: shared shots, below.
- `bye`.

**Server to client**
- `welcome`: you, nameNo, shots, inbox, homes, board, week, weekTop, photoPrize (a place in last week's photo challenge, or null).
- `snap` (room mates come first and carry `mate: 1`; nobody's room code is ever sent), `board` (states, pilots, clubs), `gift`, `sent`, `weekTop`, `error`.
- `sig` (id, name, k), `sigSent` (k, n), `sigNo` (error), `club` (c, board), `xcTop` (rows with `g: 1` have a shared run), `xcGhost` (name, ms, run, or none), `xcRunForgot`, `wxBir` (wx) or `wxBirFail`, `khel` (id, name and the numbers above), `khelSent` (op, n), `khelNo` (error).
- `shotsJoined`, `shotOk` (id, lid, ch: the week's theme if the shot was entered, else null), `shotNo` (error), `shots` (tab, list; the week tab adds week, theme, ends, last), `reacted` (id, n, my), `reported`, `unshot`, `shotsForgot` (n).

## The real Bir sky (Settings › Bir sky › Real)

`weather.js` fetches today's hourly forecast for one fixed point, the Bir landing field (32.04 N, 76.71 E), from [Open-Meteo](https://open-meteo.com/). It caches it for 30 minutes for every pilot and keeps the last good forecast if a fetch fails. Pilots' devices never contact the weather service, and no pilot's home or position is ever sent to it. The data is [CC BY 4.0](https://open-meteo.com/en/license), and the game credits it in the briefing and in the title screen's credits.

**Before a commercial launch:** Open-Meteo's free API is for non-commercial use only (see their [terms](https://open-meteo.com/en/terms)). A paid or commercial game needs their paid API plan (then put the key in `WX_URL`), or another source. With no server, or offline, the game uses its own forecast.

## Shared shots (🌍 Everyone in the phone's Yatra feed)

A shared shot is a **recipe**, not a picture: where the camera was and where it looked, the zoom, the time of day, the weather, the season, the filter and frame, the wing, the pilot's pose, and up to six tags from the game's fixed list. Every other pilot's game draws the shot itself. Nothing typed is ever shared: reactions are four fixed emoji and reports pick one of three reasons.

- **Opt-in:** a pilot must say they are 18 or older (`shotsJoin`) before sharing or seeing others' shots. `shotsForget` deletes all their shots and withdraws the opt-in.
- **Privacy:** shots from the home ground (the real land round the pilot's home) are refused by the game and again by the server (`shots.js` keeps its own copy of the world grid; `tools/test.js` checks it matches the game's).
- **Checks:** every field is checked on the server and only a clean copy is stored. 20 shots a pilot a day, the same shot only once.
- **Weekly photo challenge:** one theme a week (`shots.js` PHOTO_THEMES, a step of five round twelve themes), each a test of the clean recipe (the time of day, the weather, the season, the world, the camera height, the pilot in frame, a filter or frame), so the server decides what is entered. A shot that fits when it is shared is entered (`wk`, `ch` on the post). The `week` tab ranks this week's entries by reactions (ties to the earlier shot). When the week ends an entry's reactions are final. The top three pilots (one place each, at least one reaction) are told once at their next `hello` in the following week (`photoPrize`); the game pays the coins (300 / 200 / 100). A closed week's places are cached for ten minutes per store.
- **Reports:** one per pilot per shot, 30 a day. The reporter stops seeing the shot at once; 3 different reporters hide it for everyone but its author.
- **Names:** `nameOk` refuses slurs and abuse (English and romanised Hindi) and names posing as the game or its staff, in `hello` and `register`.
- **Expiry:** posts are deleted 90 days after posting (DynamoDB TTL on AWS; hourly on the local server).

### Moderation

`tools/mod.js` lists posts and reports, hides, shows or deletes a post, stops a pilot sharing, and renames a pilot:

```bash
node tools/mod.js reported
```

```bash
node tools/mod.js hide <postId>
```

It works on `server/data.json` by default (stop the local server first: it rewrites the file every few seconds), on another file with `--data <file>`, or on AWS with `--aws` (needs `aws login`, and the Posts and Players table names in the `POSTS` and `PLAYERS` environment variables). Run `node tools/mod.js` for the full list.

## Deploy to AWS

**Live (2026-12-15):** everything is in the project's Region, **ap-southeast-2** (other Regions are blocked by the project's rules).
- Room server: stack `billing-sky-mp`, at `wss://vavn47k5wg.execute-api.ap-southeast-2.amazonaws.com/prod` (in `MP_AWS_URL`, `source/mp.js`).
- Game page: stack `billing-sky-site` (`aws/site.yaml`: a private S3 bucket behind CloudFront), at https://depycfgeydzm3.cloudfront.net/
- Server code uploads go to the private bucket `billing-sky-deploy-<account>-apse2`, which deletes them after 30 days.

To put a new version online, run the one command below. It builds, runs all three test suites, uploads only the game's own files (the page stored gzipped, because CloudFront compresses only files under 10 MB), and refreshes CloudFront. Add `--server` to redeploy the room server too, or `--quick` to skip the long game tests.

```bash
sh tools/deploy.sh
```

The manual steps below are what `--server` does.

`aws/template.yaml` is an AWS SAM template. If you don't have the SAM CLI, `aws cloudformation package` plus `deploy` handles the same template. Deploy in your project's Region.

```bash
sh server/aws/package.sh
```

```bash
aws cloudformation package --template-file server/aws/template.yaml --s3-bucket <a bucket in your Region> --output-template-file /tmp/bs-packaged.yaml
```

```bash
aws cloudformation deploy --template-file /tmp/bs-packaged.yaml --stack-name billing-sky-mp --capabilities CAPABILITY_IAM
```

Copy the stack's `WebSocketUrl` output into `MP_AWS_URL` in `source/mp.js`, then run `node tools/build.js`.

### Cost and safety guards already in the template
- The account allows 10 Lambda copies at once (a new account's limit), so the function cannot run more than that.
- The API stage is throttled to 50 requests per second, with bursts of up to 100.
- Logs are kept for 14 days.
- DynamoDB tables bill on demand and are encrypted at rest. The Players, Names and Posts tables have point-in-time recovery.
- Old live positions, connections and weekly times are removed automatically when they expire.

### When to change the design
`allPlayers` and `allLive` scan whole tables, which is fine for up to a few hundred pilots. Beyond that:
- keep live positions in a cache that expires entries (ElastiCache or a DynamoDB GSI keyed by world);
- keep leaderboards as running totals that are updated on each `stat`, instead of scanning;
- the Posts table's `byTime` index puts every post under one key (`g = 'all'`), which is fine for a few thousand posts a day. Beyond that, split it by day (`g = '2026-11-30'`). A post keeps who reacted inside it, so a shot with tens of thousands of reactions would need its reactions moved to a table of their own.
