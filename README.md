# Gobble Run — a Thanksgiving turkey escape

[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Sidik9991/makefun-turkey-run/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Sidik9991/makefun-turkey-run/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A top-down 2D escape game for the [make.fun turkey escape game bounty](https://make.fun/bounty/turkey-run-game-01): you are the Thanksgiving turkey, and dinner is coming. Outrun the farmer through three stages of rising danger — farmyard, barn, kitchen — dodge his thrown carving knives and the glowing ovens, hide in the haystacks, grab the corn, and reach the forest gate.

## How it plays

- **Move** with WASD or the arrow keys; **Space** dashes (short cooldown, and dashing is loud — the farmer hears it).
- **The farmer thinks out loud:** PATROL → SUSPICIOUS ? → CHASE! → CORNERING!, with a SEARCH when he loses your trail. Hide in a haystack and he loses you.
- **Hazards:** glowing ovens burn on touch, carving knives fly in on telegraphed red arcs — the warning line shows first, so every dodge is fair.
- **Score:** corn (+10), distance run, stage bonuses (+250), escape bonus (+500). Three hearts; caught three times and it's Thanksgiving dinner.
- **Win:** reach the forest gate after the kitchen for the ESCAPED screen with full stats; **lose:** the CAUGHT screen, with restart on Enter.
- **Sound:** everything is synthesized WebAudio (footsteps, gobbles, alert sting, knife whoosh, caught thud, escape fanfare) — no audio files. All art is drawn in code; no image files, no network requests, no libraries.

## The sheet

- `01-cover.jpg` — mid-dash in the farmyard: farmer in CHASE! right behind, a knife in flight, HUD live.
- `02-title.jpg` — the title screen.
- `03-kitchen.jpg` — the kitchen stage: two farmers cornering, knives flying, ovens glowing.
- `04-escaped.jpg` — the ESCAPED end screen with stats.

## Run it

```sh
node serve.ts   # serves game/ at http://localhost:8080
```

Hand in with `MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22, standard library only).
