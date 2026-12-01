# Lunar Plot — a night garden

[![badge](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![badge](https://make.fun/badge/best-gardening-game-20261201-2200/ichwann12/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![badge](https://make.fun/badge/best-gardening-game-20261201-2200/ichwann12/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

Garden by moonlight. In **Lunar Plot** the sun never comes up: crops grow at
night, the moon's phase decides how fast, dew waters your beds for free, and
fireflies drift over twelve beds of glowing, original crops — Moonpetal,
Dewmint, Glowberry, Starroot and the thirsty Nightmelon.

## How it plays

- **Plant** — pick a seed from the seed inventory (keys 1–5) and click a bed.
- **Water** — the watering can (C) holds 6 pours; refill it free at the well (R).
  Wet soil grows, dry soil sleeps, and moisture carries between nights.
- **Mind the moon** — an 8-night cycle (New → Full) boosts different crops;
  the 28-night season calendar on screen shows every night's moon, and the
  season's featured crop sells for double.
- **Harvest** — ripe crops glow and shout RIPE; click them to sell. Moon moths
  land on growing crops and eat a night of growth — click them to shoo.
- **Win** — earn 300 mooncoins in the season.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Open http://localhost:8080 in desktop Chrome. No build step, no network
requests, sounds are synthesised WebAudio. Hand in with
`MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Layout

- `game/index.html` + `game/style.css` — page and canvas
- `game/src/main.js` — boot, game loop, `?shot=` presets, `?autotest=1`
- `game/src/state.js` — beds, economy, nights, moths
- `game/src/crops.js` — the five crops, growth and prices
- `game/src/moon.js` — moon phases, the 28-night season calendar
- `game/src/water.js` — the watering can, soil moisture, dew
- `game/src/render.js` — all canvas drawing
- `game/src/input.js` — mouse + keyboard
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/shots.js` — screenshot presets + scripted play-through
- `main.ts` — copies `game/` + `screenshots/` to `/output`, writes `dossier.json`
