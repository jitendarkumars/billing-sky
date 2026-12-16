# Contributing to Billing Sky

Thanks for helping! Bug reports, translations, facts, fixes and new ideas are all welcome. You don't need to know graphics programming: several of the [good first issues](https://github.com/jitendarkumars/billing-sky/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) only change text.

## Set up
You need [Node.js](https://nodejs.org) (tested on version 24) and Python 3 for a small local web server. Nothing to `npm install`.

```bash
git clone https://github.com/jitendarkumars/billing-sky.git
cd billing-sky
node tools/build.js
python3 -m http.server 8123
```

Open http://localhost:8123. After each change, run `node tools/build.js` again and refresh. If an old version shows, refresh once more: the game keeps an offline copy.

## Find your way around
- `source/`: the game. `tools/build.js` joins these files, in a fixed order, into one page.
- `source/game.js` runs the main loop, `physics.js` the flight, `wgsl.js` the WebGPU shaders, and `webgl.js` the WebGL 2 fallback.
- `source/ui.js` draws the menus, `touch.js` and `hud-phone.js` the phone controls.
- `source/i18n.js` holds the Hindi menus, `learn.js` the languages and quizzes, `radio.js` the radio.
- `server/`: rooms and leaderboards. See [server/README.md](server/README.md).
- `tools/test.js`: the tests.

Good to know:
- All the source files share one scope. Names at the top level must be unique, and code that runs at load can't use something from a file that comes later.
- No engine, no libraries, no downloads while playing. Please keep it that way.
- The shaders run on both WebGPU and WebGL 2. To try the fallback, open http://localhost:8123/?gpu=gl.

## Before you open a pull request
```bash
node tools/build.js
node tools/test.js
```
The full tests take a few minutes. If you changed `server/`, also run `node tools/test-server.js`.

- Keep each pull request to one thing, and say how you tried it.
- Leave `index.html` and `sw.js` out of it. They are built files and cause conflicts; they get rebuilt after merging. To put them back: `git checkout -- index.html sw.js`.
- For something big, open an issue first so we can agree on it.

## Holy places, languages and facts
- Temples, gurdwaras, mosques, churches and monasteries are shown with their real customs and the reason for them. Please no party games or jokes there.
- For a fact, include a good source. For a language, say whether you speak it.
- Artwork, sound and data must be your own or under a licence that allows it here. Say where it came from.

## Privacy
Please don't put anyone's home location, email or keys in an issue, a screenshot or code.

By contributing you agree that your work is shared under the [MIT licence](LICENSE). Be kind to each other.
