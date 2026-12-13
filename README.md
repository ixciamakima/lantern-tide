# Lantern Tide — the night-market fishing game

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/ixciamakima/lantern-tide/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/ixciamakima/lantern-tide/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Cast into lantern-lit water from a little wooden boat. A floating night
market drifts beside you, and every dawn it posts **three orders** — a species,
a minimum weight, a buyer, and a payout worth triple the stall price. The
orders are the game: they tell you which spot to sail to, which bait to thread,
which tide to wait for, and when a fish on the line is worth risking your last
good line for.

![Fighting a Lantern Jack at dusk](screenshots/1-fight.jpg)

## How it plays

1. **Aim and cast** — move the mouse over the water, hold to charge the cast,
   release to throw. Shallows are safe; far, deep water hides rarer fish.
2. **Watch the bobber** — nibbles tease, then the bobber plunges and the
   strike window opens. Strike too early and the fish spooks; too late and it
   steals the bait.
3. **Fight the fish** — hold SPACE (or mouse) to reel. Keep the tension needle
   in the green zone to drain the fish's stamina fast; let it run when the
   needle screams red or the line snaps. Every species fights by temperament:
   runners dash, divers sound, jumpers leap clean out of the water, tricksters
   change their minds, brutes simply lean on you.
4. **Count the catch** — every landing gets a catch card: species, weight,
   length, market price, records, and an order-filled stamp when a buyer was
   waiting for exactly that fish.
5. **Sell and upgrade** — the market stall buys your creel, sells five baits,
   and upgrades rods and lines. The angler's log tracks your species
   collection and a day ledger that shows exactly what the day was worth.

Days run dawn to dusk. Weather (golden sun, soft rain, river fog, trade wind)
and the tide change which of the **27 species** are feeding across **four
spots**: Willow Pond, Ember Reef, Misty Mangrove and Starfall Deep, each with
its own palette, fish and a legendary that the market pays a fortune for.

![The floating market: creel, bait, tackle and orders](screenshots/3-market.jpg)

## Controls

- Mouse aim · hold mouse / SPACE to charge a cast, release to throw
- SPACE / click to strike · hold to reel, release to give line
- `1`–`5` choose bait · `B` market · `L` log · `Esc` close panel

## Run it

Static files, no network, no build step:

```sh
node serve.ts        # then open http://localhost:8080
# or simply open game/index.html in a desktop browser
```

Progress (coins, collection, tackle, unlocked spots) saves in your browser.

## Layout

- `game/index.html` — the page; everything it loads lives under `game/`
- `game/src/data.js` — 27 species, 4 spots, baits, tackle, buyers, weather
- `game/src/art.js` — every fish, the boat, the angler and the market stall,
  drawn with canvas paths
- `game/src/ui.js` — HUD, market orders, catch card, log, shop, title
- `game/src/audio.js` — synthesized splashes, reel ticks and market coins
- `game/src/main.js` — the game loop: cast, bite, fight, economy, days
- `main.ts` — hands the game and screenshots in with a dossier
- `vendor/makefun-game.ts` — the make.fun kit library, copied unchanged
- `screenshots/` — real renders of the game (`?shot=fight|catch|market|log`)

Built for the make.fun bounty
[best-fishing-game-20261213-1200](https://make.fun/bounty/best-fishing-game-20261213-1200).
MIT licensed.
