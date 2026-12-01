# Neon Harvest

[![make.fun competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![make.fun rank](https://make.fun/badge/best-arcade-game-20261201-2000/suweibaotang/neon-harvest/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![make.fun reward](https://make.fun/badge/best-arcade-game-20261201-2000/suweibaotang/neon-harvest/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

A single-screen neon arcade game built for the make.fun bounty **"Make the best arcade game"** ([bounty page](https://make.fun/bounty/best-arcade-game-20261201-2000), [competition page](https://make.fun/c/best-arcade-game-20261201-2000)). You are Pip, a little harvester drone under a neon night sky. Catch the falling star-spores, dodge the meteor shards, and ride the wind — a dropped spore breaks your combo, a well-timed dash shatters a meteor instead of killing you.

![Cover — wave 2, combo x2](screenshots/1-cover.jpg)

## How to play

Open `game/index.html` in a browser, or run `node serve.ts` and play at <http://localhost:8080>. No build step, no network requests — everything is local.

| Input | Action |
|---|---|
| Mouse / WASD / arrows | Fly the drone |
| Space / click | Dash (briefly invulnerable, shatters meteors it touches) |
| P / Esc | Pause |
| M | Mute |
| R / Enter / click | Restart after game over |

## The loop

- **Catch:** star-spores are worth 10 points each. A catch streak builds a combo multiplier (up to x5); letting a spore hit the ground breaks the combo, so every catch matters.
- **Risk pays:** golden spores are worth 50 and spawn near meteors; a meteor that whistles past pays a CLOSE! bonus; dashing through a meteor shatters it for 25 — but a mistimed dash is a death.
- **Waves:** each wave has a harvest quota (8 + 4 per wave). Clearing one pays a wave bonus and the next wave falls faster, with more meteors. From wave 3, wind gusts push everything sideways.
- **Lives:** three drone lives. Hearts rarely fall and restore one. Game over shows the final score, the best score, and the run's stats (wave reached, meteors shattered, close calls).
- **Feel:** particles on every catch, screen shake and a red flash on a hit, a pentatonic pluck loop and synthesized sound effects (catch, gold, shatter, hurt, wave fanfare) — all drawn and synthesized in code, no downloaded assets.

## Files

- `game/` — the game itself: `index.html`, `style.css`, plus `game/src/` split by responsibility (`config.js`, `random.js`, `audio.js`, `input.js`, `entities.js`, `waves.js`, `game.js`, `render.js`, `shots.js`, `main.js`). Vanilla JavaScript, no libraries.
- `screenshots/` — four real renders of the game running: wave-2 cover, early wave, late-wave frenzy with wind, and the game-over screen. Taken with a headless browser; never edited or composited. `shots.json` records the `?shot=` preset behind each one.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` (Node 22, standard library only).
- `serve.ts` — a small static server for local play.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## Originality

All art is drawn in canvas code, all sound is synthesized in WebAudio, all names are invented for this game. No assets, names, or characters are copied from any commercial game.
