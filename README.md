# Ember Harvest

[![best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/kidkid/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/kidkid/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original 2D arcade game for the make.fun bounty
[best-arcade-game-20261201-2000](https://make.fun/bounty/best-arcade-game-20261201-2000).
You pilot a small harvester skiff through a night sky. Golden embers drift
down — catch them. Cyan star-shards charge your dash. Black cinders cost a
life, but grazing one without touching it builds your combo multiplier.

## How to play

- **Move:** Arrow keys / WASD, or steer with the mouse
- **Dash:** Space or click (brief invulnerable burst; costs dash charge,
  1.2 s cooldown; star-shards recharge it)
- **Pause:** P or Esc — **Mute:** M — **Restart:** R (instant, from game over or title)

**Scoring:** ember +10, star-shard +25, graze +5. A graze raises the combo
(x2 … x5), which multiplies ember points; a cinder hit resets it. Every 25
catches the wave advances: faster falls, denser spawns, more cinders. Three
lives; lose them all and the game is over.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network, no libraries: plain static files under `game/`,
all art drawn in code, all sound synthesized with WebAudio.

## Layout

- `game/index.html` — the page (canvas + module script)
- `game/src/config.js` — sizes, speeds, colours, wave table
- `game/src/random.js` — seeded RNG for deterministic staged states
- `game/src/input.js` — keyboard + mouse + dash state
- `game/src/audio.js` — WebAudio synth (catch, graze, hit, wave, game over)
- `game/src/world.js` — entities, spawning, collisions, scoring, waves, lives
- `game/src/render.js` — all canvas drawing: sky, entities, HUD, screens
- `game/src/shots.js` — deterministic `?shot=` staged states (title / play / end)
- `game/src/main.js` — game loop and state-machine wiring
- `game/src/style.css` — page chrome only (the HUD is drawn on canvas)
- `screenshots/` — 4 real renders of the game in a browser
- `shots.json` — the 4 screenshot queries
- `main.ts` — the make.fun entry program (copies `game/` + `screenshots/`,
  writes `dossier.json`)

## License

MIT — see [LICENSE](LICENSE).
