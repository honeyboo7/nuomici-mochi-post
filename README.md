# Mochi Post: The Wind Picks Your Route — a 54s gust cycle flips your route mid-flight · 8 working landmarks

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/honeyboo7/nuomici-mochi-post/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/honeyboo7/nuomici-mochi-post/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

GUST IN 4s — ride it (glide 14s, skips gathers) or let it pass and walk (52s, gather +4). After the front the wind flips and the card re-ranks: that glide becomes 90s. Ride or gather?

**3 regions · 8 working landmarks · 18 quests · 27 gathers + gatekeepers who call the wind** — every
landmark has a named keeper who waves and speaks (Sol opens the Sun Gate
only in an east wind, Miri's mist melons pay double stamps, Ash launches
your kite off Kite Roost while your cart waits parked below).

In the fourth screenshot the wind has reversed after delivery and WALK
becomes the ACTIVE route card: the best way across the world inverts with
the wind. A pink mochi courier delivers parcels across a sunset archipelago — but the
wind turns on every leg, so the best route keeps changing. Glide with a
tailwind and you will fly over the water in seconds, skipping every gather
node below. Stay low with the cart or on foot and the road is slower, but
you can gather stamps, ring the bell to open a rope-bridge shortcut, and
turn the wind itself at the windmill.

## The hook: wind changes traversal itself

- **1 GLIDE** — speed is wind-sensitive (a full tailwind more than doubles
  it; a headwind crawls). Crosses open water, but you cannot gather or
  hand over a parcel until you land.
- **2 CART** — fastest on flat roads and bridges, slow off-road, and it
  cannot climb steep ground (Windmill Hill, the falls cliff) or cross water.
- **3 WALK** — slowest, but the only mode that can gather starfruit, wind
  reeds and mist melons for stamps.

Numbered route cards price every option before you commit: seconds, wind
(TAILWIND / CROSSWIND / HEADWIND), and what you skip or gain. The wind is
also visible in the world — streaming ribbons, flags, leaning grass and
drifting petals all point downwind — and the minimap shows both candidate
routes anchored to real world coordinates.

## Gust fronts: the wind flips mid-route

Every 54 seconds of play a **gust front** sweeps downwind across the whole
archipelago — a visible wave band of grass, petals and ripples crossing
islands and water, tracked on the minimap. The HUD warns `GUST IN …s`
first, so each front is a choice:

- **Ride it** — inside the front band the wind surges along the front's
  travel and gliding flies (the card reads `riding the gust!`).
- **Stay low and gather** — walking barely notices the wind and gathering
  still works while the front passes.
- **Behind the front the wind has flipped** most of the way round, so the
  route that was fastest can become the slowest: glide-vs-walk order
  reverses and the cards recompute live. A named keeper waves at every landmark door,
  and keeper Bram's gust hint is relayed on the HUD.

## World (all numbers implemented and tested)

- **3 regions** — Westwind Isles, Lantern Reach and the southern Sunfall
  Reach (Sun Gate, Waterfall Isle, Coral Harbor, Kite Roost), colour-coded
  on the minimap.
- **8 functional landmarks** — Mochi Post Office (pick up parcels),
  Windmill Hill (keeper Bram reads the next gust; turn the wind a quarter
  round), Bell Tower (ring to open the rope-bridge shortcut), Lantern
  Lighthouse (light it to reveal routes), Sun Gate (opens the Sunfall
  shortcut only in an east tailwind or a passing gust), Waterfall Isle
  (mist-melon gather bonus: double stamps in the spray), Coral Harbor
  (barge carries you and the cart to Kite Roost), Kite Roost (kite launch
  into a glide). Every landmark has a named keeper who waves at the door.
- **18 quests from 3 templates** — deliver / gather / light, chained so
  each completion turns the wind for the next leg.
- **3 traversal modes** — glide / cart / walk, switchable anywhere you can
  land.
- **27 gather nodes** scattered along the routes the glide skips.

## Controls

- `WASD` / arrow keys — move (the world is open; roads are a choice, not rails)
- `1` GLIDE · `2` CART · `3` WALK
- `E` — pick up / gather / deliver / use a landmark
- `C` — toggle the big route cards

## Run it

Static ES modules, no build step, no network. Serve the `game/` folder:

```sh
node serve.ts   # then open http://localhost:8080
# or any static file server pointed at game/
```

`?shot=1..4` renders the four deterministic screenshot states (decision
fork with gust incoming → cart through Sunfall Reach → riding the gust
front → delivered),
staged through real engine steps.

## Layout

- `game/index.html` + `game/src/engine.js` (DOM-free rules: wind, modes,
  routes, quests), `render.js` (canvas world + HUD), `main.js` (input,
  camera, shot staging)
- `screenshots/` — the four 1280×720 frames, cover first
- `shots.json`, `serve.ts`, `LICENSE` (MIT)
