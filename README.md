[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/wandy90/nusantara-roam/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/wandy90/nusantara-roam/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

# 🌴 Nusantara Roam — Rimba & Rute 🌋

A bright top-down **open-world** browser game on one hand-built Indonesian
island. Walk or ride a motorbike across a 3400×2600 world: village, spice
market, rice terraces, waterfall, jungle temple, volcano, harbor and
lighthouse — all joined by a road network, a river with wooden bridges, and
a coastline with boats. Bilingual (Bahasa Indonesia / English) HUD throughout.

## How to play

| Key | Action |
| --- | --- |
| **WASD / Arrow keys** | Walk |
| **Shift** | Run (stamina) / boost on the bike |
| **E** | Mount / dismount the motorbike (parked in the village) |
| **M / Tab** | Big island map with named landmarks + dashed route |
| **P** | Mute / unmute sound |
| **R** | Play again (after winning) |
| **Enter / Click** | Start |

The minimap (top-right) always shows terrain, roads, landmark dots, your
arrow, and a red dashed route to the current objective. A light beacon and a
compass arrow point the way in the world.

## The quest chain (5 stages)

1. ⭐ **Ambil paket rempah di Pasar** — pick up the spice parcel at the market
2. ⚓ **Antar paket ke Pelabuhan** — deliver it to the harbor (ride the coast road!)
3. 🌶 **Kumpulkan 6 karung rempah** — collect 6 spice sacks hidden island-wide
4. 📍 **Kunjungi 4 landmark** — temple, waterfall, terraces, lighthouse
5. 🌋 **Naik ke kaki Gunung Api** — reach the volcano foot for the finish,
   star rating and your completion time

Villagers with names wander the village, market and harbor; chickens and
goats roam, birds circle, the waterfall throws a rainbow, the lighthouse
beam sweeps, and the volcano puffs smoke. Trees, houses and water block you;
bridges and the harbor pier don't. All art is procedural canvas drawing and
all sound is WebAudio synthesis — no assets, no fonts, no network.

## Run it

```sh
python3 -m http.server -d game 8080   # then open http://localhost:8080
# screenshot states: ?shot=1 village · ?shot=2 big map · ?shot=3 bike ride · ?shot=4 temple
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # stage + dossier check
```

## Layout

- `game/index.html`, `game/style.css` — page shell
- `game/src/world-data.js` — island layout: landmarks, roads, river, buildings, trees
- `game/src/terrain-render.js` — pre-rendered ground + houses/trees/temple/lighthouse/waterfall painters
- `game/src/entities.js` — villagers, animals, birds, particles, person painter
- `game/src/player.js` — hero + motorbike movement, stamina, collision
- `game/src/quests.js` — the 5-stage quest chain, beacon, spice sacks
- `game/src/hud-map.js` — quest tracker, minimap, big map, compass, overlays
- `game/src/audio.js` — WebAudio sfx + bike engine
- `game/src/input.js` — keyboard state
- `game/src/main.js` — boot, loop, camera, draw order, screenshot states
- `main.ts` + `vendor/makefun-game.ts` — make.fun packaging
- `screenshots/` — 1 village cover · 2 island map · 3 coastal ride · 4 temple
