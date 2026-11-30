# Last Light

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/bolo-liam/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/bolo-liam/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

**Last Light** is an original top-down survival game for the [best-survival-game-20261130-2200](https://make.fun/bounty/best-survival-game-20261130-2200) bounty. You are the keeper of the last lantern in a dark valley. Keep it lit, or the dark takes you.

## How to play

Serve `game/` with any static server (or `node serve.ts --port 8203`) and open `game/index.html` in a desktop browser. No network, no build step.

- **Move:** WASD or arrow keys (mouse click near the keeper also gathers).
- **Gather:** stand next to a tree, berry bush or rock and hold **E** (or Space) — wood, berries, stone.
- **Eat:** **F** eats a berry (+28 hunger, +4 health).
- **Feed the lantern:** **G** burns 1 wood for +34 lantern fuel.
- **Build:** **1** campfire (6 wood + 4 stone, near the clearing), **2** lantern post (8 wood + 2 stone), **3** spike trap (4 wood + 3 stone); **C** builds the next useful thing. Lantern upgrades brighten your light.
- **Pause:** **P** or Esc.

## Survive

- **Day:** gather while it lasts. Hunger drains constantly; berries are the only food.
- **Night:** the sun sets, gloom wisps hunt you, and darkness itself drains your health outside any light. Your lantern, campfires and lantern posts are the only safe places. The light slows wisps; spike traps destroy them.
- **Win:** survive to the dawn of **day 6**. **Lose:** your health reaches zero — starved, drained by the dark, or struck down by wisps.

## What is in the game

- A living day/night cycle with dusk, darkness, lantern glow and campfire light
- Health, hunger and lantern-fuel readouts, plus a day clock
- An inventory (wood / berries / stone) and three buildables plus lantern upgrades
- A threat on screen every night: gloom wisps that chase the keeper
- Synthesized Web Audio sounds (no audio files) and a deterministic seed (`?seed=N`)
- Screenshot scenes (`?shot=title|day|night|win&seed=1`) that play the real rules forward

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tuning numbers and palette
- `game/src/random.js` — deterministic random source
- `game/src/input.js` — keyboard and mouse input
- `game/src/world.js` — state, day/night, gathering, crafting, wisps
- `game/src/render.js` — canvas drawing, HUD, day/night light
- `game/src/audio.js` — synthesized sounds
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — boot and the game loop
- `main.ts` — hands `game/` and `screenshots/` to `/output` with a dossier
- `screenshots/` — real renders of the game's own code

## License

MIT — see [LICENSE](LICENSE).
