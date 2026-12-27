# Smoosh

A claymation platformer for the browser. You are one lump of plasticine that can squash itself into three heroes, and each one gets past things the others cannot.

![Title screen](docs/title.png)

| | |
|---|---|
| ![Meadow](docs/meadow.png) | ![Kitchen](docs/kitchen.png) |
| ![Moon](docs/moon.png) | ![Finale](docs/finale.png) |
| ![Jungle](docs/jungle.png) | ![Ruins](docs/ruins.png) |
| ![Snow](docs/snow.png) | ![Ice cave](docs/icecave.png) |
| ![Toy factory](docs/factory.png) | ![Foundry](docs/foundry.png) |

## Heroes

- **Bop** jumps twice and fits through low gaps.
- **Noodle** jumps high, floats, rides steam and slings itself from pink pegs: hold jump to hang, let go to fly along the dots.
- **Thud** smashes cracked clay, slams the floor and is heavy enough for the purple buttons.
- **Tack**, a starfish who joins on the fourth map, sticks to walls and bounces up between two of them.

Fifty levels on five maps: Crumb Valley, Sunbaked Sands, Tangle Jungle, Frostbite Peaks and Cogwheel Works.

![All maps](docs/maps.png)

Some run to the right; others climb a tower, flee a rising flood, go down a cave, send you back with a key or run to the left.
A road joins the levels of each map: finish one and the next padlock bursts open.

![The road](docs/road.png)

## Powers

- **Shield**: a bubble that takes one hit for you.
- **Springs**: everyone jumps three times, for 12 seconds.
- **Pepper**: hold F to spit clay that flattens enemies, for 12 seconds.

They come back a while after you take them.

Eleven bosses, three hidden eyes per level, and hats to buy with the beads you collect.

## Play

Needs Node.js 23.6 or newer. On Windows, double-click `Play.cmd`. Anywhere else:

```
npm install
npm run build
npm run preview
```

| | Keyboard | Gamepad |
|---|---|---|
| Run | A D or arrows | Stick or d-pad |
| Jump (hold to go higher or float) | Space, W, up | A |
| Slam (Thud) | S, down | X |
| Spit (with pepper) | F, J, C | B |
| Change shape | 1 2 3, Q E | LB RB |
| Pause | Esc | Start |

## How it is made

There are no image, model or sound files. Figures are sculpted from distance fields when the game loads, the clay texture and its fingerprints are generated, and the music is synthesised. Figures are redrawn 12 times a second, like stop motion, while movement stays smooth.

- `src/sim/` holds the rules and the levels: a deterministic simulation that knows nothing about drawing.
- `src/render/` holds the clay, the figures, the worlds and the camera.
- `src/audio.ts` holds the sounds and the songs.

## Tests

- `npm test` explores the simulation until it finishes every level. Add `-- --eyes` to collect every hidden eye as well.
- `node scripts/creatures.mjs` checks enemies, dangers and the later bosses one by one.
- `node scripts/human.mjs` checks that a person with imperfect timing can get every hidden eye, and `node scripts/solve.mjs --nokey=1` that a level cannot be finished without its key.
- `node scripts/tack.mjs` checks Tack's rules and that a person with poor timing gets up between two walls.
- `node scripts/jumps.mjs` plays every level at random and reports any sudden leap across the screen.
- `node scripts/beads.mjs` takes every bead of every level, `node scripts/flow.mjs` checks that rows of beads follow a real jump.
- `node scripts/memory.mjs` checks that nothing piles up on the graphics card.
- `node scripts/powers.mjs` checks the rules of the powers.
- `node scripts/pegs.mjs` crosses every stretch of pegs with sloppy timing, `node scripts/chase.mjs` checks the giant pin.
- `node scripts/play.mjs --keys` plays with a real keyboard in Chrome.
- `node scripts/play.mjs --routes` replays the explorer's runs in the built game. Run `npm test` first.
