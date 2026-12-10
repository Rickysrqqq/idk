# Nitro Streets (Roblox)

Open-world driving game: start in a generic sedan or pickup, earn cash from deliveries, drifts and jumps,
get chased by cops with 5 Heat levels, buy 8 original cars, upgrade them, rebirth ("Legend") for permanent
bonuses. Everything is built from code, so there are **no external assets to import**.

## Get it into Roblox Studio (2 minutes)

1. Open **`NitroStreets.rbxlx`** in Roblox Studio (File > Open from File). It already contains every script
   and has `Lighting.Technology = Future` set.
   - Prefer Rojo? `rojo serve` with `default.project.json`, or rebuild the file with `python3 tools/build_rbxlx.py`.
2. **Home > Game Settings > Security > turn on "Enable Studio Access to API Services"** (needed for saving).
3. Press **Play**. You spawn in a car in the city.

Controls: `W A S D` drive, `Space` handbrake/drift, `Left Shift` nitro, `F` get in/out, `R` reset car,
`G` garage and shop. Gamepad and touch buttons are supported.

## Make it earn Robux

Nothing sells until you create the products and paste their IDs into `src/shared/Config.lua`.

1. In Studio: **Home > Game Settings > Basic Info > Publish to Roblox** (create the experience).
2. On create.roblox.com open your experience > **Monetization**:
   - **Passes** (Config.Passes): 2x Cash 499, VIP 699, Nitro Master 349, Escape Artist 449 Robux.
   - **Developer Products** (Config.Products): Cash Pack S 49, M 149, L 499, 2x Boost 30min 79,
     2x Boost 2hr 199, Lose The Cops 49, Spectre 1499.
3. Copy each numeric ID into the matching `id = 0` field in `Config.lua`, then rebuild/republish.
   - `id = 0` items work as free "test purchases" ONLY inside Studio (`Config.TestPurchasesInStudio`), and are
     refused on live servers, so nothing breaks if you forget one.
4. Purchases are idempotent (`ProcessReceipt` stores every PurchaseId and saves before confirming).

What sells in this game: 2x Cash and boosts (every action pays cash), cash packs scaled to the player's own
income, Spectre skip-the-grind car, and "Lose The Cops" right after a chase starts.

## Tuning

Everything lives in `src/shared/Config.lua`: car stats and prices, upgrade costs, heat/police numbers, escape
rewards, Legend cost and bonuses, job rewards, product list. Driving feel is in `src/shared/CarPhysics.lua`.

## What is in this build

- Procedural city (9x9 intersections), day/night cycle, bloom/color-grade/atmosphere, lit windows, street lights
- 8 original cars built from parts (sedan, truck, compact, muscle, sports, super, hyper, exclusive)
- Arcade driving model: drifting, nitro, ramps and jumps, camera with FOV punch, tire smoke, nitro flames
- Cops: patrol cars spot speeding, 5 heat levels, up to 9 chasers, busted + escape, speed cameras
- Earning: delivery jobs (hot deliveries pay 2.6x and start a chase), drift score, airtime
- Dealer, garage + paint, 3 upgrade lines x 5 levels per car, Legend rebirth with unlocks, shop
- Saving (DataStore), server-side rewards, basic anti-exploit (speed/position checks)

## Known limits (be honest with yourself before launch)

- Not yet playtested inside Studio by the author of this code: expect to tune handling and fix small bugs.
- No custom 3D car models or audio: cars are stylized part-built. Put an engine loop asset id in
  `Config.EngineSoundId`. Upgrade the models later in Blender for a big visual jump.
- No NPC traffic, races, or "play as cop" mode yet (see `../roblox_nitro_streets_prompt.md` for the roadmap).
- No game makes money by itself: you still need players (short chase clips, creator codes, weekly updates).
