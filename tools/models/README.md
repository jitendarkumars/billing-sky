# The game's 3D models

Each `.forma` file here is one model, written as a short script for [Sculta](https://github.com/wrong-nebula/sculta)
(called Forma until December 2026), a headless 3D modeller in Rust. `tools/models.js` runs Sculta on every script and packs
the result into `source/models-data.js`; `source/models.js` draws them.

Animals, people (`bodies.js`) and the living root bridge with its fig tree and stream (`bridge.js`) are soft shapes instead:
rounded parts melted into one skin by `tools/softbody.js`. They are packed into the same file by the same command, and
`source/bodies.js` puts the parts together and moves them.

The game does not need Sculta: the packed data is already in `index.html`. You need it only to change a model.

## Changing a model

Build Sculta v0.4.6 (commit `48d3a9879a6b3662c47b7647edee0e91d1ef3d6c`) somewhere outside this folder with
`cargo build --release`, then, from the project folder:

```bash
SCULTA=/path/to/sculta/target/release/forma node tools/models.js && node tools/build.js && node tools/test.js
```

## Rules

- Sculta is z-up with the front at -y; the packer turns that into the game's y-up, front at +z.
- The game's axes are left-handed, so lettering must be mirrored with `scale(-1,1,1)` (see `truck.forma`).
- Material names: `tint…` takes the colour the game places it with, times its own shade; `glow…` lights up at night;
  `metallic=1` shines.
- The boxes a model replaces are still used for bumping into and standing on, so keep the two the same size.
- Pines, trees and houses go back to simple boxes far away (`mdlLod` in `source/game.js` sets the distance).

## Licence

Sculta is GPL-3.0. It is used only as a tool: none of its code is in the game.

The player's own body is separate: `node tools/hero.js && node tools/build.js && node tools/test.js` (nothing to install).
It sculpts the person, clothes, rucksack and harness into `source/hero-data.js`; `source/character.js` bends them on a skeleton.
