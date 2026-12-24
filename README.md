# Saltwind Vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/mjj393632-cloud/open-world-game/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/mjj393632-cloud/open-world-game/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open-world courier adventure in the browser: one hand-built island,
six landmarks, a brass scooter, and a storm-darkened chain of beacons to relight.

Built for the make.fun bounty
[best-open-world-game-20261224-0000](https://make.fun/bounty/best-open-world-game-20261224-0000).
Static files only — no build step, no network requests, no external assets.
Every sprite is drawn in code, every sound is synthesised with WebAudio.

## The game

You are Wren, courier of Saltwind Vale. A storm put out the island's beacons.
Mara the postmistress hands you six parcels; carry them from Brinewick Harbour
to Gullspire Lighthouse, Millow Windmill, Ternmarket Town and Pinewatch Camp,
then climb through the pines and over Tern Bridge to ring the sky bell at
Skybell Shrine. Along the way: discover all six places, gather 18 star shards,
chat with villagers, scatter sheep, and watch the day turn gold, then violet.

- **A real island, crossed your way** — coast road, mill road, north road,
  shrine path and pine trail form a road graph; the gold route on the minimap,
  full map and in the world is a shortest-path over that graph, and clicking
  anywhere drops your own route pin instead.
- **On foot or by scooter** — sprint with stamina, mount the brass scooter for
  speed (faster on roads, battery recharges at landmarks), dust on the trail.
- **A living vale** — villagers wander and talk, sheep graze and scatter,
  gulls circle, boats bob, windmill sails turn, the lighthouse beam sweeps,
  clouds drag shadows over the meadows, fireflies rise at dusk.
- **Systems that reward noticing** — quest tracker with bearing and distance,
  compass strip, discovery banners, collectible shards, day cycle, pause,
  restart, procedural wind / birdsong / footsteps / engine / sky bell.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Walk or ride |
| Shift | Sprint |
| E | Talk, deliver, mount / hop off, ring the bell |
| M or Tab | Island map (labelled landmarks, route, progress) |
| Mouse click | Set a route pin (right-click clears) |
| Mouse wheel | Zoom |
| P | Pause · R restart · N mute |

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Screenshot staging (real game state, posed): `?shot=cover`, `?shot=map`,
`?shot=vehicle`, `?shot=quest`, plus `?seed=<n>` for scatter variation.

## Layout

- `game/index.html`, `game/style.css` — page shell
- `game/src/config.js` — constants and palette
- `game/src/rng.js` — seeded randomness and geometry helpers
- `game/src/world-map.js` — coastline, river, roads, landmarks, collision, route graph
- `game/src/terrain-render.js` — pre-rendered island, water sparkle, cloud shadows
- `game/src/sprites.js` — courier, villagers, scooter, buildings, landmarks, wildlife
- `game/src/player.js` — foot/scooter movement, stamina, battery, particles
- `game/src/quests.js` — the six-delivery chain, discovery, star shards
- `game/src/npcs.js` — villagers and the sheep flock
- `game/src/hud.js` — quest card, compass, minimap, island map, banners, screens
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — procedural WebAudio
- `game/src/main.js` — state, frame loop, camera, scene composition
- `main.ts` — hand-in program: copies `game/`, decodes the screenshot
  base64 twins in `screenshots/` back to JPEG, writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `shots.json` — how each screenshot was staged

Hand-in check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

MIT licensed; see `LICENSE`.
