# Lumen Drift

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/mift2609/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/mift2609/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**Lumen Drift** is an original neon arcade game built for the [make.fun](https://make.fun/bounty/best-arcade-game-20261201-2000) "Make the best arcade game" competition. Pilot a light skiff through a glowing nebula: gather star motes to build your combo, dodge void shards that cost a life, and survive the comets that streak in from wave 3. Every wave gets faster and denser — how long can you keep drifting?

## How to play

- **Steer** with Arrow keys / WASD, or move the mouse — the skiff drifts toward your pointer.
- **Star motes** (gold orbs): +10 points each, multiplied by your combo (up to x8). Collect quickly to keep the combo alive.
- **Void shards** (red crystals): one hit costs a life and resets your combo. You get a short invulnerability blink after a hit.
- **Comets** (from wave 3): fast diagonal streaks — give them room.
- **Star hearts** (rare): +1 life (max 5), or +250 points when you are already full.
- **P** pause · **M** mute · **Enter** start · **R** restart after game over. Click also starts / resumes.

The HUD shows your score at the top centre (with your best below it), lives as hearts in the top-left corner, and the wave number at the top right. The game-over screen shows your final score, your best, and how many motes you gathered.

## Run it

No build step, no network: the game is plain static files.

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` through any static file server. Sound is synthesized live with WebAudio — there are no audio files.

## Screenshots

Deterministic scenes, driven by the real rules with a seeded autopilot:

| File | Scene |
| --- | --- |
| `screenshots/1-start.jpg` | Title screen (`?shot=start&seed=1`) |
| `screenshots/2-play.jpg` | Mid-play action (`?shot=play&seed=1`) |
| `screenshots/3-wave.jpg` | Later wave with comets (`?shot=wave&seed=1`) |
| `screenshots/4-end.jpg` | Game over with final score (`?shot=end&seed=1`) |

## Structure

- `game/` — the playable game: `index.html` plus ES modules under `game/src/` (config, simulation, rendering, WebAudio synth, input, screenshot staging).
- `main.ts` — the Node 22 entrypoint: copies `game/` and `screenshots/` to `MAKEFUN_OUTPUT_DIR` and writes `dossier.json` via `vendor/makefun-game.ts`.
- `vendor/makefun-game.ts` — copied unchanged from the competition kit.
- `serve.ts` — a tiny static server for local play-testing.

## License

MIT — see [LICENSE](LICENSE).
