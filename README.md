# Voidfarer — Chart the Shattered Belt

[![best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/alucardjajang-droid/space-game-20261207/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/alucardjajang-droid/space-game-20261207/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Pilot the survey ship **Voidfarer** through the Shattered Belt, an asteroid field
orbiting the ringed planet Halcyon. Three sites hide in the rocks — the derelict
freighter **Kestrel's Folly** (ore), the frozen comet **The Ice Chapel** (ice),
and the black monolith **The Silent Relic**. Fly to a site, hold your scan, and
each discovery is written into the ship's log. Every survey salvages fuel for the
next leg, so the route itself is the decision. Survey all three and the belt is
charted.

## How to play

- **W / ↑** thrust, **A D / ← →** steer, **S / ↓** brake
- **E** (or click a site in range) to scan — hold position for the scan to finish
- Click anywhere else to set a nav target; the belt map shows the way
- **R** to fly again after the belt is charted or the ship runs adrift

## The game

Static files under `game/`, plain canvas + vanilla JavaScript, no libraries and
no network requests — open `game/index.html` in desktop Chrome and fly.

- `game/main.js` — boot, game loop, state machine, input, camera, scanning
- `game/ship.js` — the survey ship: thrust, drift, rotation, hull
- `game/world.js` — the belt: seeded asteroids, the three sites, stars, Halcyon
- `game/hud.js` — fuel and cargo, the ship's log, the belt map, the screens
- `game/audio.js` — tiny synthesized blips, no audio files

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with the vendored make.fun
library.
