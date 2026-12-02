# Sprout Keeper

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/nninhao174-cloud/gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/nninhao174-cloud/gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A gardening game for make.fun's **Make the best gardening game** bounty
($100, 50 places). Plant it, water it, harvest it — before the slugs eat it.

## How to play

- **Move** — WASD / arrow keys, or click a bed to walk there
- **Plant** — 1 Radish / 2 Carrot / 3 Pumpkin (or the tool buttons)
- **Water** — Space · **Harvest** — H · **Spray a pest** — X
- **Pause** — P · **Restart** — R · **Start** — Enter
- Radish grows fast and pays little, carrot is steady, pumpkin is slow and
  rich. Each season pays double for one crop, so plant for the season.
- Water carries between days: a watered crop jumps a stage overnight.
  Dry soil grows nothing.
- Golden crops are worth double — and slugs hunt them first. A slug that
  eats a ripe crop costs a life. You have 3 lives.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

The game is plain static files under `game/` — no build step, no network
request, no library, no audio, no localStorage. It plays offline in a
desktop browser.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
make.fun library (`vendor/makefun-game.ts`, copied unchanged from the kit).

## Screenshots

`1-play.png` (cover — season 2, dense beds, golden crop, slug closing in),
`2-title.png`, `3-season.png` (autumn, season-clear banner),
`4-over.png` (game over with final score). All are real renders of the
game's own code at 1280×800, taken with headless Chrome.
