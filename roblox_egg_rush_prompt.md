# MASTER PROMPT: Build "Egg Rush: Hatch & Run" for Roblox

> Paste everything below into your AI coding assistant (or give it to your dev team). It targets Roblox Studio with Luau and is detailed so nothing has to be guessed.

---

## 0. ROLE AND GOAL

You are a senior Roblox developer, systems designer and monetization designer who has shipped front-page games. Build **"Egg Rush: Hatch & Run"**.

**This is NOT a steal-from-bases game and NOT a conveyor-belt shop.** It must be clearly different from "Steal a Brainrot"-style games in core loop, naming, art and UI. The viral ingredients we keep from the genre are only the *principles*: instant comprehension, constant visible number growth, rebirth progression, paid power-ups people can see, and emotional moments that make people record clips. The mechanics are our own:

1. **Train** on treadmills to build Speed.
2. **Hatch** eggs into pets that multiply Speed and grant abilities.
3. **Race** up a hazard-filled mountain in a shared 12-player round to grab the **Golden Egg** and hold it while everyone hunts you.
4. **Evolve (rebirth)** to unlock better treadmills, new mountains, new pet tiers and new hazards.

The target: a game whose pitch fits in one TikTok: *"Run on a treadmill, hatch pets, then fight up a mountain to hold the Golden Egg."*

Design for: instant comprehension, constant clip moments, a deep long-term loop, fair-feeling but strongly monetized economy, server-authoritative security, and smooth play on low-end phones.

Research context: Roblox's biggest hits in this space grew through social virality (short clips of funny/painful moments), pet collection, and prestige/rebirth loops that reset progress for permanent bonuses and gate new content. Top-earning games lean on repeatable developer products (boosts, currency, luck) with a few high-priced passes as anchors, and spending is concentrated in a small share of players. Roblox's own docs say you must store purchase data yourself and must not use false scarcity. Design accordingly.

---

## 1. ONE-PARAGRAPH PITCH

You spawn in the **Training Yard**, jump on a **treadmill** and start gaining **Speed**. Speed pays for **Eggs**; eggs hatch into **pets** that multiply your speed, jump, grip and abilities. Every 4 minutes a **Mountain Run** begins: up to 12 players race up a giant obstacle mountain full of spinning hammers, rolling boulders, reverse conveyors, ice slides and lava. At the summit sits the **Golden Egg**. Grab it and you become the **Egg Carrier**: slowed, glowing, and hunted. Hold it for 30 seconds (or until you reach the Nest) to win a huge reward; anyone can knock you off the cliff and take it. Between runs you train, hatch, upgrade treadmills, and **Evolve** (rebirth) into a new world with better gear.

---

## 2. DESIGN PILLARS

1. **Clip-first.** Every system makes a moment: a boulder dodge, a last-second cliff shove, a mythic hatch, a golden egg changing hands five times in ten seconds. Add big feedback: slow-mo on shoves, a replay-style cinematic when the Golden Egg changes hands, and server banners for rare events.
2. **Understood in 3 seconds.** Run on a treadmill, number goes up, hatch pet, race. Tutorial under 60 seconds.
3. **Number go up.** Speed counter, per-second gain popups, pet multiplier pop-outs, rebirth progress bar always visible.
4. **Skill AND stats.** Stats get you far, but dodging, timing and positioning decide who wins the Golden Egg. Low-stat players must be able to win through skill sometimes (this keeps free players engaged and creates underdog clips).
5. **Pay for power, speed-ups and style, not to access the fun.** Free players can reach every Evolve tier; paying makes it faster and prestigious.
6. **Server authority.** Clients send intent; server validates training, hatching, hits, egg ownership, rewards.
7. **Mobile first.** Large buttons, simple controls, low part count, StreamingEnabled.

---

## 3. WHAT MAKES THIS DIFFERENT (DO NOT DRIFT BACK)

- No personal base theft, no conveyor belt shop, no "brainrot"-style characters.
- Eggs are bought from **Hatch Pedestals** (stationary stands in each world) and from rewards, not from a moving belt.
- Pets do not earn passive cash on a base; they **multiply your stats** and grant **abilities in the arena**.
- The social conflict is **shared and live**: everyone fights for ONE Golden Egg in a visible arena, not secretly robbing offline bases.
- All names, models, sounds and UI are original.

---

## 4. TECH STACK AND STRUCTURE

Use **Luau with `--!strict`** and a Rojo-compatible layout.

```
src/
  ReplicatedStorage/
    Shared/
      Config/
        Treadmills.lua
        Stats.lua
        Eggs.lua
        Pets.lua
        Rarities.lua
        Worlds.lua
        Hazards.lua
        Evolutions.lua
        Abilities.lua
        Products.lua       -- gamepass + dev product ids and effects
        Events.lua
        Rewards.lua
      Util/ (Signal, Maid, NumberFormat, Rng, Net wrapper)
  ServerScriptService/
    Services/
      DataService         -- profile load/save, session lock, autosave, migrations
      TrainingService     -- treadmill sessions, speed gain
      EggService          -- purchase, hatch rolls, pet inventory
      PetService          -- equip, multipliers, abilities
      RunService_         -- round state machine (Lobby, Countdown, Run, Hold, Results)
      HazardService       -- spawns/animates hazards, damage/knockback
      EggCarrierService   -- Golden Egg ownership, hold timer, steals
      CombatService       -- bump/shove, grip, shield, cooldowns
      EvolveService       -- rebirth reset + unlocks
      EventService        -- timed world events
      MonetizationService -- passes, products, receipts, boosts
      LeaderboardService
      AntiExploitService
      AnalyticsService
  StarterPlayerScripts/Controllers/ (UI, HatchCinematic, TreadmillFX, RunHUD, Audio, Tutorial, CameraFX)
```

Rules:
- One **DataService** with session locking, 60-second autosave, save on leave, `BindToClose` handling and a `migrate()` function for every data version.
- All numbers live in Config modules so designers can tune without touching logic.
- Single server tick for training gains and timers (no per-player heartbeat loops).
- Hazards are simulated on the **server** with simple CFrame/tween paths; clients render smoothly and only receive state attributes.
- Use attributes and CollectionService tags for pets, hazards and spawn points.

---

## 5. THE TRAINING YARD AND TREADMILLS (YOUR PAID "BETTER TREADMILLS" LADDER)

### 5.1 How training works
- A treadmill is a station. Stand on it and **hold** (PC: hold E or click; mobile: hold the big RUN button). While running, the character plays a run animation in place and the treadmill belt animates.
- Speed gain per second = `treadmill.baseGain * (1 + petSpeedMult) * rebirthMult * boostMult * passMult`.
- Gain popups float up each second; every 100 gains play a satisfying tick; milestone numbers trigger bigger effects.
- A **stamina meter** drains while training and refills when you stop or use a rest bench. Stamina upgrades increase session length. This creates a natural reason to hatch pets, buy upgrades, or race between sessions, and it is a monetization surface (Auto-Rest, Infinite Stamina pass).
- **Offline training:** a small passive gain while away (free: up to 1 hour, pass: 8 hours), shown on return with a "Collect x2 with Robux" button.

### 5.2 Treadmill tiers (aspirational paid ladder)
Every tier has: gain multiplier, stamina capacity, visuals (belt color, sparks, music), unique sound, and an unlock requirement (Evolve level and/or Robux). Players can use **any treadmill they own**, with higher tiers placed in a visible VIP-looking deck so non-owners can see what they are missing.

| Tier | Name | Unlock | Gain x | Stamina | Feature |
|---|---|---|---|---|---|
| 1 | Rusty Treadmill | Start | 1 | 60s | None |
| 2 | Steel Treadmill | Evolve 1 or 199 Robux | 3 | 90s | Faster sparks |
| 3 | Turbo Treadmill | Evolve 3 | 8 | 120s | Auto-rest 10% |
| 4 | Magnetic Treadmill | Evolve 6 or 499 Robux | 20 | 150s | Pulls cash orbs |
| 5 | Plasma Treadmill | Evolve 10 | 50 | 200s | +5% luck while running |
| 6 | Quantum Treadmill | Evolve 15 or 999 Robux | 120 | 260s | Double gain bursts |
| 7 | Gravity Treadmill | Evolve 22 | 300 | 340s | Passive speed trickle |
| 8 | Cosmic Treadmill | Evolve 30 or 2,499 Robux | 800 | 450s | Aura trail visible to all |
| 9 | Divine Treadmill | Evolve 40 | 2,000 | 600s | Hatch-while-running |
| 10 | Infinity Treadmill | Evolve 50 | 5,000 | Unlimited | Exclusive crown FX |

Also sell:
- **Treadmill Trial** (dev product, 30 minutes of the next tier) so free players feel it, then see an upsell for the permanent version.
- **Dual Treadmill** pass: train two characters' worth of gain (visible duplicate clone running beside you).
- **Treadmill skins:** neon belts, flame belts, rainbow belts (cosmetic only).

### 5.3 Other stats
Training is not just Speed. Add three more trainables at their own stations:
- **Jump Pads** (Jump height, needed to skip hazards).
- **Grip Rack** (Grip: resistance to knockback and Golden Egg steals).
- **Power Bag** (Power: shove strength).

Stats feed combat in the Mountain Run (section 7). Costs scale per stat and the UI shows a radar chart of the build, so players can specialize (runner, brawler, tank).

---

## 6. EGGS, PETS AND ABILITIES

### 6.1 Hatch Pedestals
Each world has 6-8 **Hatch Pedestals**. Walk up, see the egg model, price, odds table, and a "Hatch x1 / x3 / x10" button (x3 and x10 sold via passes or unlocked by Evolve). Price is paid in **Speed Cash** (a soft currency earned from training and race rewards). No conveyor, no stealing; just a clean, fast hatch loop with big visual payoff.

### 6.2 Rarities
Common, Uncommon, Rare, Epic, Legendary, Mythic, Divine, Celestial, Secret. Each has a color, shape icon (colorblind-friendly), hatch sound, and rule for server announcements (Mythic+ gets a server chat line; Divine+ gets a full-screen banner and a "watch" button).

### 6.3 Pets (120 at launch, 300 in three months)
Each pet has: id, name, rarity, **Speed multiplier**, **Jump/Grip/Power bonuses**, size, model, idle animation, sound, description, and one **Ability** (see below). Equip slots: start 3, up to 12 through Evolve and passes.

Multiplier guideline (Speed): Common 1.1x, Uncommon 1.3x, Rare 1.8x, Epic 3x, Legendary 6x, Mythic 15x, Divine 50x, Celestial 200x, Secret 1,000x. Multiple pets multiply additively inside a tier, then combine with other sources in one documented formula.

### 6.4 Pet abilities (used in Mountain Runs)
Each pet has one ability on a cooldown, triggered with an on-screen button:
- **Dash** (short burst forward)
- **Shield Bubble** (blocks one knockback)
- **Glide** (slow fall; skip pits)
- **Magnet** (pulls nearby coin orbs)
- **Decoy** (a fake golden egg appears for 3s)
- **Rocket Hop** (high jump)
- **Freeze Ray** (slows nearby players 2s)
- **Grapple** (hooks a ledge)
- **Egg Sense** (shows the Golden Egg direction)
- **Revive** (once per run, respawn instantly)

Rarer pets have stronger or double-effect abilities. Keep cooldowns 8-30 seconds so fights are readable.

### 6.5 Mutations and evolutions of pets
- Pets can hatch with mutations: Shiny (x1.5), Golden (x2), Rainbow (x3), Neon (x4), Shadow (x5), Cosmic (x8). Base chance 3%, boosted by Luck.
- **Fusion Machine:** combine 5 identical pets to attempt a higher tier of the same pet (a cash sink and a gambling-free progression route).
- **Pet Index:** discovered pets and mutations are recorded permanently. Completing categories grants permanent bonuses (+speed, +luck) and titles.

---

## 7. THE MOUNTAIN RUN (CORE PVP/CLIP ENGINE)

### 7.1 Round state machine (server)
1. **Lobby (60s):** players at the gate; countdown visible; pets equipped; ready button.
2. **Countdown (5s):** gates open at 0, loud horn.
3. **Run (up to 3 min):** race up the mountain. Hazards active. Checkpoints every ~25% (a respawn point).
4. **Summit:** first player to touch the **Golden Egg** becomes the **Egg Carrier**.
5. **Hold (30s timer):** carrier must survive. If knocked off the carrier ring/platform or hit hard enough, the egg drops and bounces; any player can pick it up (a 1-second pickup cooldown for the previous carrier to avoid instant re-grabs).
6. **Results:** the player holding at timer end wins the **Golden Chest**; also give rewards for distance reached, assists (shoves that dropped the carrier), and survival. Everyone gets something.

Rounds run on a loop; if the server has fewer than 4 players, add **bots** so rounds still feel alive. Bots must behave plausibly and be flagged so they never take rare rewards.

### 7.2 Mountain layouts
Each world has its own mountain with distinct hazards:
- **Meadow Hill:** swinging logs, rolling boulders, mud slows.
- **Dune Peak:** sandstorm (reduced vision), quicksand pits, cactus bumpers.
- **Frost Summit:** ice slides (low friction), avalanche waves, snowball cannons.
- **Volcano Crown:** lava geysers, collapsing bridges, fire jets on timers.
- **Sky Islands:** wind gusts, moving platforms, lightning strikes.
- **Neon Core (cyber):** laser grids, reverse treadmill conveyors (your own treadmill theme turned against you), teleport pads.
- **Candy Peak:** gummy bounce pads, syrup rivers, giant rolling lollipops.
- **Void Spire:** gravity flips, vanishing platforms, shadow clones.

Each mountain has 2-3 **shortcut routes** that require a stat (high Jump, high Grip, or a pet ability) so builds matter.

### 7.3 Combat (simple and readable)
- **Bump/Shove:** one button, short cooldown (1.5s). Knockback force = attacker Power vs defender Grip, modified by shield, pet abilities and ground friction. Tuned so a much lower-stat player cannot be fully locked down (cap the effect difference at 3x).
- **Carrier rules:** the Egg Carrier moves 25% slower, glows, and shows a **big crown marker visible across the map**. Carriers gain a short **Grace Shield** (2s) after pickup so they can start moving.
- **Falls:** falling off the mountain respawns you at the last checkpoint with a short cooldown, never at the start, so skill errors are not too punishing.
- **Anti-camp:** if no one has the egg for 15s it teleports to a random exposed ledge with a spark effect.
- **Beginner protection:** new players (first 10 minutes) have a Protected Lane and cannot be shoved off by high-stat players in the first third.

### 7.4 Rewards
- **Golden Chest** (winner): large Speed Cash, a guaranteed egg of at least Epic rarity, a chance at an exclusive pet, and progress toward a **Champion Trophy** shown over the player's head.
- **Participation:** Speed Cash scaled by distance and survival time; XP for the season pass; mutation fragments.
- **Assist/Clutch bonuses:** extra rewards for causing a drop and for being the last non-winner standing.

### 7.5 Clip tools
- Auto slow-motion and zoom when the carrier is knocked off a cliff.
- A server-wide toast "X stole the Golden Egg from Y!".
- A short **instant replay** after each round on the results screen, showing the Golden Egg timeline (path of ownership), which is perfect for screen recording.

---

## 8. EVOLVE (REBIRTH) SYSTEM

**Evolve** resets Speed, Speed Cash and equipped treadmill upgrades in exchange for permanent power and a **new unlock every single time**.

### 8.1 Requirements
Speed required rises exponentially (for example `required = 1e6 * 3.5^evolves`). The UI shows a progress bar and an "Evolve Preview" panel listing exactly what the next Evolve unlocks, so players always see the carrot.

### 8.2 You KEEP
- All pets, the Pet Index, mutations and cosmetics.
- Permanent **Evolve multiplier** (+30% Speed gain per Evolve).
- Gamepasses, titles, Champion Trophies.
- One **Legacy Stat**: keep 5% of your best stat per Evolve (stacks, capped).

### 8.3 Unlock table (extend to 50)

| Evolve | Unlock |
|---|---|
| 1 | Steel Treadmill, +1 pet slot, Evolve title |
| 2 | Dune world + Dune Peak mountain, Grip Rack |
| 3 | Turbo Treadmill, Hatch x3 |
| 4 | Frost world, Shield Bubble ability tier 2 |
| 5 | Pet Index bonus tier, trail cosmetics |
| 6 | Magnetic Treadmill, +1 pet slot |
| 8 | Volcano world, Fusion Machine |
| 10 | Plasma Treadmill, Hatch x10, Mutation chance +1% |
| 12 | Auto-Rest (stamina refill automatic) |
| 15 | Quantum Treadmill, Sky Islands world |
| 18 | Ability slot #2 (equip two abilities) |
| 20 | Divine egg line, +1 pet slot |
| 25 | Cosmic aura cosmetic set |
| 30 | Cosmic Treadmill, Neon Core world |
| 35 | Candy Peak world |
| 40 | Divine Treadmill, Secret egg access |
| 45 | Void Spire world |
| 50 | Infinity Treadmill, crown FX, "Egg Legend" title |

Each unlock has an icon, one-line benefit and a "NEW" badge. Each Evolve plays a cinematic with the character evolving into a more elaborate outfit.

### 8.4 Ascension (post-50, design the data now, ship later)
Reset Evolves for Ascension Stars that unlock a second tree (permanent stat bonuses, exclusive pets, new Mountain modifiers).

---

## 9. ECONOMY

Currencies: **Speed** (the stat itself, never spent), **Speed Cash** (soft currency), **Gems** (hard currency, earned slowly and sold), **Fragments** (fusion/mutation material), **Tickets** (event currency).

- Single module for **SpeedGain** and **CashGain** formulas with unit tests.
- Sinks: egg prices (escalating per world), fusion, treadmill upgrades, stamina upgrades, cosmetics, event shop. Without sinks the economy inflates.
- Build an **offline economy simulator** that models a free player, light spender and heavy spender, outputs time-to-Evolve, and verifies spenders are 2-4x faster, not 50x.
- Targets: first Evolve about 20-30 minutes for a free player; each next Evolve takes longer but multipliers keep it feeling fast.

---

## 10. MONETIZATION

### 10.0 Rules (research-backed)
- Developer products usually earn most revenue; passes work as anchors. Offer 3-5 passes across price points (about 49 / 149 / 499 / 999 Robux), plus one 1,000+ Robux anchor.
- Spending is concentrated: build high-ceiling repeatable items (boost stacks, scaled packs), not only cheap one-offs.
- **Store purchases yourself.** Roblox does not keep purchase history for you; record receipts in your own DataStore profile.
- **No false scarcity.** Only show real countdowns. Players downvote manipulative monetization.
- Check Roblox's current rules on paid random items and odds disclosure before shipping paid hatches; always show odds.

### 10.1 Gamepasses
| Pass | Effect | Robux |
|---|---|---|
| 2x Speed | Permanent x2 training gain | 399 |
| 2x Cash | x2 Speed Cash | 299 |
| 2x Luck | Better hatch odds | 349 |
| Auto-Run | Trains without holding (still needs stamina) | 249 |
| Infinite Stamina | No stamina drain | 599 |
| Fast Hatch | Skip hatch animation | 199 |
| Triple Hatch | Hatch x3 | 249 |
| Octo Hatch | Hatch x10 | 599 |
| +3 Pet Slots | Equip more pets | 399 |
| Second Ability | Equip two abilities early | 499 |
| VIP | Chat tag, 1.25x gain, VIP treadmill deck, VIP skin | 599 |
| Rocket Boots | Dash in runs | 349 |
| Iron Grip | Extra grip | 449 |
| Heavy Hitter | Extra power | 449 |
| Treadmill Bundle | Instantly unlock Magnetic + Plasma | 999 |
| Cosmic Treadmill | Instantly unlock Cosmic | 2,499 |
| Mega Offline | 8-hour offline training | 249 |

Keep Iron Grip and Heavy Hitter near parity and cap their combined effect so the arena stays fair.

### 10.2 Developer Products (repeatable)
- Speed Cash packs scaled to current income (stay relevant late game).
- Speed boosts: 2x for 15 / 30 / 60 minutes (stackable to a cap).
- Luck potions: 15 / 30 / 60 minutes.
- **Treadmill Trial** (next tier for 30 min).
- Stamina refills.
- **Run Revive:** respawn instantly during a Mountain Run.
- **Shield Charges:** blocks one knockback per charge, pack of 3 / 10.
- **Egg Magnet:** shows Golden Egg path for one run.
- Evolve Skip (sell sparingly).
- Fusion Fragments and mutation catalysts.
- Gem packs.

### 10.3 Offers and live monetization
- **Starter Pack** (after first Evolve, real 24h timer): Steel Treadmill, 2x Speed 1 hour, Luck 30 min, exclusive pet skin, about 199-299 Robux.
- **Season Pass** (30-45 days): free and premium tracks with boosts, cosmetics, exclusive pets, trails and a premium-only mountain aura.
- **Event shops:** limited pets purchasable during events with odds shown.
- Weekend bundles on treadmills and boosts.

### 10.4 Cosmetics and status
Trails, footstep FX, hatch animations, treadmill skins, victory dances, name colors, crowns for Champions. Cosmetics are visible to others in every Mountain Run, which is what makes them worth buying.

### 10.5 Shop UX
Persistent Shop button with a dot when new items exist. Tabs: Treadmills, Boosts, Passes, Pets, Cosmetics, Bundles. Prompts appear contextually: after a loss by a small margin (Shield Charges), when the next treadmill is nearly affordable (Trial), when stamina hits zero (Refill). Cap frequency. Use `PromptGamePassPurchase` / `PromptProductPurchase`, and make `ProcessReceipt` idempotent with stored PurchaseIds, returning `PurchaseGranted` only after a successful profile save.

---

## 11. WORLD EVENTS AND LIVE-OPS

Rotating server events (every 15-30 minutes):
- **Double Speed Hour:** all training gain x2.
- **Golden Egg Rain:** several mini golden eggs spawn across the mountain.
- **Storm Run:** extra hazards, bigger rewards.
- **Lucky Hatch:** boosted luck at pedestals.
- **Giant Boss Egg:** the server hits a giant egg together for a shared reward.
- **Reverse Day:** all treadmill conveyors in the mountain run backwards.
- **Developer Boost:** scheduled global boosts announced in a banner.

Add an **Event Scheduler** config for non-programmers and a **Live Config** system (MessagingService or remote config) to tweak odds and prices without restarts. Ship content every 1-2 weeks: a new pet set, hazard, or mountain variant.

---

## 12. UI/UX

- Top bar: Speed, Speed Cash, Gems, Evolve progress, boost timers.
- Left: Shop, Pets, Index, Evolve, Stats. Right: Daily reward, Events, Leaderboards.
- Run HUD: round timer, minimap with the Golden Egg crown marker, ability buttons with cooldown rings, shove button, checkpoint indicators.
- Hatch screen: egg shake with escalating intensity, camera push, flash, reveal card with rarity color, multipliers and ability.
- Tutorial (60 seconds): train for 10 seconds, buy and hatch a free egg, equip, join a bot-filled practice run, learn shove and carry. Reward: free Rare egg.
- Accessibility: shape + color rarity icons, reduce-flashing option, UIScale for phone/tablet layouts, large touch targets.
- Audio: distinct hatch stingers per rarity, dramatic Golden Egg pickup theme, hazard warning sounds. Use only original or licensed audio.

---

## 13. SOCIAL FEATURES

- **Friends bonus:** +10% Speed gain per friend in server, up to +50%.
- **Team Run:** invite friends to run as a squad; squad members cannot shove each other and share a portion of rewards.
- **Join a friend** from the main menu.
- **Codes:** server-validated, single-use per player, expiring.
- **Group perk:** a small permanent boost for joining the group.
- **Leaderboards:** top Speed, top Evolves, Golden Egg wins, longest hold; global (OrderedDataStore) and per-server.
- **Spectator mode:** eliminated players can watch the Golden Egg with a free camera, keeping them engaged.
- **Trading (phase 3, optional):** high scam/dupe risk; follow section 15 strictly.

---

## 14. DATA MODEL

```lua
type PlayerData = {
  version: number,
  speed: number,
  speedCash: number,
  gems: number,
  stats: { jump: number, grip: number, power: number, stamina: number },
  evolves: number,
  ascension: number,
  treadmillsOwned: { [string]: boolean },
  equippedTreadmill: string,
  pets: { [string]: PetInstance },        -- guid keyed
  equippedPets: { string },
  index: { [string]: { discovered: boolean, mutations: { [string]: boolean } } },
  fragments: { [string]: number },
  boosts: { [string]: number },           -- name -> expiry timestamp
  passesGranted: { [string]: boolean },
  receiptsProcessed: { [string]: boolean },
  championWins: number,
  seasonProgress: { xp: number, claimed: { number } },
  settings: { [string]: any },
  lastSave: number,
  lastSeen: number,
}
```

`migrate(data)` must handle every version change so updates never wipe players.

---

## 15. SECURITY AND SAFETY

- **Remotes:** one validated gateway per feature; type checks, range checks, per-player rate limits, server state checks. Never trust client-sent speeds, prices, pet ids or hit results.
- **Training:** the server counts running time; the client only requests start/stop. Reject gains faster than the treadmill's maximum.
- **Hatch rolls:** server RNG; client only animates.
- **Combat:** validate distance, facing, cooldown and carrier state on the server. The Golden Egg has one owner at a time, tracked by a state machine (Ground, Carried(player), Delivered).
- **Movement:** server checks for speed/teleport/fly beyond the player's allowed stats plus tolerance; log first, escalate to kick.
- **Receipts:** idempotent, stored, granted only after a successful save.
- **Duping:** pet transfers (fusion, trades) are single transactions; a pet exists in exactly one place.
- **Child safety:** keep default chat filtering, no off-platform links, no manipulative prompts, follow current Roblox rules for paid random items and marketing.
- **Originality:** original names, assets, UI and sound. Do not copy another game's characters or layouts.

---

## 16. PERFORMANCE

- 60 FPS on mid phones, stable 30 on the lowest supported devices.
- 12-player servers max; hazards limited by distance streaming; pool all particles and billboard UIs.
- Pets are lightweight models (no Humanoid) with tweened parts; render only nearby players' pets at full detail.
- One server tick for timers and gains; hazards driven by a few shared timelines rather than per-part scripts.
- Profile with MicroProfiler and document the top costs after each phase.

---

## 17. ANALYTICS AND TUNING

Use Roblox `AnalyticsService` custom events: funnel steps (first train, first hatch, first run, first Golden Egg grab, first Evolve), economy flows (source/sink) and purchases. Track D1/D7/D30, session length, runs per session, conversion and ARPPU. Build a permission-gated **admin panel** to trigger events, adjust odds and ban/unban.

Targets: D1 above 30%, average session above 20 minutes, first purchase within 2 sessions, first-Evolve completion above 60% of players who hatch an egg.

---

## 18. BUILD PLAN

- **Phase 1 (weeks 1-2): Core.** DataService, training yard, treadmills 1-3, speed and cash, one world, 8 eggs and 40 pets, hatching, equip, basic UI, tutorial.
- **Phase 2 (weeks 3-4): The Run.** Round state machine, Meadow Hill mountain, 5 hazards, shove combat, Golden Egg carrier system, rewards, bots, anti-exploit.
- **Phase 3 (weeks 5-6): Progression.** Evolve with 15 unlocks, treadmills 4-6, stats stations, abilities, pet mutations, Index.
- **Phase 4 (weeks 7-8): Monetization.** All passes, products, receipts, shop UI, starter pack, offline training, analytics.
- **Phase 5 (weeks 9-10): Live-ops.** EventService with 5 events, codes, daily rewards, season pass, 2 more mountains, polish, audio, performance pass.
- **Phase 6: Soft launch** with 50-100 players, tune with real data, then creator seeding and short-form video pushes.

---

## 18b. RETENTION HOOKS, SAMPLE CONTENT AND LAUNCH MARKETING

### First-session script (minute by minute)
- **0:00-0:15:** spawn on a glowing treadmill with an arrow; the first 10 seconds of running already show huge gain numbers (fake-fast start, balanced later).
- **0:15-1:00:** free egg at the nearest pedestal; the first hatch is guaranteed Rare so the reveal feels special. Equip prompt, then a visible Speed jump.
- **1:00-3:00:** guided practice run on a short Meadow slice with bots; the player is allowed to win the Golden Egg once. Reward chest opens with fanfare.
- **3:00-10:00:** push to the first Evolve with the progress bar visible; first treadmill upsell (Trial) appears only after the player has felt the Evolve preview.
- **Session end:** show "Come back in 4 hours for your Daily Egg" with a real timer.

### Daily and weekly loops
- **Daily reward calendar** (7 days, day 7 gives a guaranteed Epic egg); missed days pause rather than reset.
- **Daily quests (3):** train X minutes, hatch Y eggs, finish Z runs. Reward Gems and fragments.
- **Weekly challenge:** win the Golden Egg 3 times; reward an exclusive trail.
- **Login streak shield:** one free streak save per week; extra saves sold as a product.

### Sample pets (so the config has real examples)
| Pet | Rarity | Speed x | Ability |
|---|---|---|---|
| Pebble Chick | Common | 1.1 | Dash |
| Sprout Bunny | Common | 1.1 | Glide |
| Mud Piglet | Uncommon | 1.3 | Magnet |
| Dune Fennec | Rare | 1.8 | Rocket Hop |
| Frost Penguin | Rare | 1.8 | Freeze Ray |
| Ember Fox | Epic | 3 | Dash (long) |
| Storm Falcon | Legendary | 6 | Glide + Grapple |
| Lava Golem | Legendary | 6 | Shield Bubble |
| Neon Lynx | Mythic | 15 | Decoy |
| Void Drake | Divine | 50 | Revive |
| Star Phoenix | Celestial | 200 | Egg Sense + Revive |
| The First Egg | Secret | 1,000 | Unique: summons a mini Golden Egg |

### Launch marketing (build these into the game)
- **Clip button:** a hotkey that triggers a short cinematic camera on the next Golden Egg change, to make clips look good.
- **Creator codes:** give small YouTubers and TikTokers their own code that grants players a boost and credits the creator.
- **Update drumbeat:** announce every update 48 hours ahead with an in-game banner and a social teaser.
- **Rare-hatch spotlights:** the server banner for Divine+ hatches doubles as free content; players love sharing them.
- **Seasonal themes:** Halloween, winter and summer mountains, each with a limited pet set; plan these 6 weeks ahead.

### Balance guardrails for fairness
- Cap how much any paid combat item can add (for example total bonus grip from passes limited to +40%).
- Matchmaking-lite: where server population allows, bucket players by Evolve range so beginners do not face max-stat players every round.
- Reward consolation: every finisher gets progress, so losing still feels like gaining.
- Monitor win rate by spend tier; if payers win more than about 1.5x the expected share, retune.

---

## 19. DELIVERABLES REQUIRED FROM YOU

For each phase:
1. The folder/file tree changes.
2. Complete Luau code for every service and controller touched (strict typing, commented where non-obvious).
3. Fully populated Config modules with real values (no placeholders): rarities, 24 eggs, 120 pets with multipliers and abilities, 10 treadmill tiers, 8 worlds, hazards, the Evolve table to 50, products with `TODO_ID` placeholders for Roblox IDs.
4. A Studio checklist: models to build, UI frame names, attributes/tags, lighting and audio setup.
5. Tests for the economy formulas, the Golden Egg state machine and receipt handling.
6. A short risk list (exploits, balance, performance) with mitigations.

If unsure about a Roblox API or policy detail, say so and propose the safest option instead of guessing. Do not give vague outlines. **Start with Phase 1 now:** the file tree, then DataService, TrainingService, EggService, PetService and the Config modules in full.
