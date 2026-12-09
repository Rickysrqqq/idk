# MASTER PROMPT: Build "Yeet Legends: Launch & Land" for Roblox

> Paste everything below into your AI coding assistant (or give it to your dev team). It targets Roblox Studio with Luau and is detailed so nothing has to be guessed.

---

## 0. ROLE AND GOAL

You are a senior Roblox developer, systems designer and monetization designer who has shipped front-page games. Build **"Yeet Legends: Launch & Land"**.

This is **not** a steal game, **not** an egg/pet-hatching game and **not** a conveyor/tycoon base game. It is an original **launch-and-distance simulator** with ragdoll physics comedy, a shared world, deep paid upgrade ladders, and rebirth progression. Take only the *principles* that make Roblox hits spread (instant comprehension, constant visible number growth, funny/painful clips, rebirths that unlock new content, paid upgrades others can see). Every mechanic, name, model and UI is our own.

**The pitch in one TikTok:** *"Get stronger at the gym, hop in the cannon, and YEET yourself across the planet. Land on the glowing targets for crazy money. Then upgrade and yeet further, all the way to the Moon."*

Design goals:
1. Understood in under 10 seconds from a clip.
2. Every launch is a short, repeatable, funny, shareable moment (ragdoll flight, crazy landings, near-misses).
3. Deep long-term progression: gyms, launchers, worlds, rebirths, collections.
4. Strong, fair-feeling monetization built around obviously useful upgrades.
5. Server-authoritative, exploit-resistant, and smooth on low-end phones.

Research context to respect: Roblox hits in this space spread through short, emotional clips; their progression uses prestige/rebirth resets that trade progress for permanent bonuses and gated content. Top-earning games lean on repeatable developer products (boosts, currency) with a few expensive passes acting as anchors, and spending is concentrated in a small share of players. Roblox's docs say you must store purchase data yourself and must not use false scarcity. Design accordingly.

---

## 1. ONE-PARAGRAPH PITCH

You start at **Strength Park**, doing reps on gym equipment and **treadmills** to build **Power**. Power fuels your **Launcher**: step into the **Cannon**, set your angle and power with a simple timing bar, and fire. You tumble through the sky as a ragdoll, steering slightly with air controls, bouncing off **boost rings**, **bounce pads** and **wind streams**, and finally land on a **Target Zone** worth big **Coins**. Longer launches earn more and unlock further regions: Forest, Desert, Ocean, Arctic, City, Mountains, then the Moon, Mars and the Sun. You upgrade launchers, gear and gym equipment, **Re-Launch (rebirth)** for permanent power, and unlock new regions and gadgets. Friends can join **Co-op Launches**: one aims, one loads, and the pair share the reward.

---

## 2. DESIGN PILLARS

1. **Every launch is a clip.** Slow-motion on big landings, camera cuts, goofy physics, victory poses, a "Distance Record!" cinematic.
2. **Number go up.** Distance meter, Power counter, Coins popping, record markers on a visible Distance Wall.
3. **Short loop, long chase.** One cycle (train, launch, land, collect) takes 30-60 seconds. The chase for the next region or rebirth takes hours.
4. **Skill matters a little.** Timing bar, mid-air steering, hitting boost rings, and picking landing targets reward good play, but stats do most of the work so everyone progresses.
5. **Pay for power, speed and style, never to access the fun.** Free players reach every region; paying is faster and more prestigious.
6. **Server authority.** Clients send intent; the server validates training, launches, landings and rewards.
7. **Mobile first.** One-thumb controls, large buttons, low part counts, StreamingEnabled.

---

## 3. WHAT MAKES THIS ITS OWN GAME

- No bases, no theft, no hatching, no conveyor belts.
- The social layer is **shared leaderboards, a visible Distance Wall, contested Mega Targets, co-op launches, and friendly "Bump Bombs"** (see section 8), not stealing from other players.
- The world is one big, long **launch corridor** split into regions, with different physics and hazards per region.
- All assets and names are original.

---

## 4. TECH STACK AND STRUCTURE

Use **Luau with `--!strict`** and a Rojo-compatible layout.

```
src/
  ReplicatedStorage/
    Shared/
      Config/
        Gyms.lua            -- strength equipment + treadmill tiers
        Launchers.lua       -- cannons/slingshots/rockets
        Gear.lua            -- helmets, gliders, boots, jetpacks
        Regions.lua         -- distance bands, targets, hazards
        Targets.lua
        Boosters.lua        -- rings, pads, wind
        Rebirths.lua
        Pets.lua            -- passenger buddies (phase 3)
        Mutations.lua       -- cosmetic/power launch effects
        Events.lua
        Quests.lua
        Products.lua        -- pass + dev product IDs and effects
      Util/ (Signal, Maid, NumberFormat, Rng, Net wrapper)
  ServerScriptService/
    Services/
      DataService         -- profile load/save, session lock, autosave, migrations
      TrainingService     -- gym/treadmill sessions, Power gain
      LaunchService       -- launch state machine, validation, physics assist
      LandingService      -- landing detection, target scoring, rewards
      RegionService       -- region unlocks, streaming, hazards
      GearService         -- equip, stats, abilities
      RebirthService      -- Re-Launch reset logic and unlocks
      CoopService         -- paired launches
      EventService        -- timed world events
      MonetizationService -- passes, products, receipts, boosts
      LeaderboardService  -- global + per-server boards, Distance Wall
      AntiExploitService
      AnalyticsService
  StarterPlayerScripts/Controllers/ (UI, LaunchHUD, CameraFX, Ragdoll, Audio, Tutorial, Replay)
```

Rules:
- One **DataService** with session locking, 60-second autosave, save on leave, `BindToClose` handling and `migrate()` for every data version.
- All numbers live in Config modules.
- A single server tick for training gains and timers. No per-player heartbeat loops.
- Launch flight is **client-simulated for smoothness** but **server-verified** (see section 6.4).

---

## 5. TRAINING: STRENGTH PARK AND THE TREADMILL LADDER (PAID)

### 5.1 How training works
- Stations: **Treadmills, Bench Press, Squat Racks, Kettlebells, Punching Bags, Rope Climb**. Each trains a stat.
- Hold the action (PC: hold E/click; mobile: hold the big TRAIN button). Reps animate, numbers float up each second, and every milestone plays a bigger effect.
- Gain per second = `station.baseGain * (1 + gearMult) * rebirthMult * boostMult * passMult`.
- **Stamina** drains while training and refills when you stop or use a rest bench. Upgrades extend it. This is both pacing and a monetization surface (Infinite Stamina pass, stamina refills).
- Offline training gives a small passive gain (free up to 1 hour, pass up to 8), with a "Claim x2 with Robux" button on return.

### 5.2 Stats
- **Power** (launch force; the main number).
- **Aim** (accuracy window on the timing bar).
- **Air Control** (steering while in flight).
- **Toughness** (reduces crash penalty and extends ragdoll recovery speed).
- **Luck** (boosts target value and rare drops).

Treadmills mainly train **Power and stamina**; other stations train the other stats, encouraging a visit to every area.

### 5.3 Treadmill / equipment tiers (the paid ladder)
Each tier has: gain multiplier, stamina capacity, a visual upgrade (belt color, sparks, music) and an unlock requirement. Higher tiers sit on a visible VIP-looking deck so non-owners see what they are missing.

| Tier | Name | Unlock | Gain x | Stamina | Feature |
|---|---|---|---|---|---|
| 1 | Rusty Treadmill | Start | 1 | 60s | None |
| 2 | Steel Treadmill | Re-Launch 1 or 199 Robux | 3 | 90s | Sparks FX |
| 3 | Turbo Treadmill | Re-Launch 3 | 8 | 120s | Auto-rest 10% |
| 4 | Magnetic Treadmill | Re-Launch 6 or 499 Robux | 20 | 150s | Pulls coin orbs |
| 5 | Plasma Treadmill | Re-Launch 10 | 50 | 200s | +5% Luck while training |
| 6 | Quantum Treadmill | Re-Launch 15 or 999 Robux | 120 | 260s | Gain bursts |
| 7 | Gravity Treadmill | Re-Launch 22 | 300 | 340s | Passive Power trickle |
| 8 | Cosmic Treadmill | Re-Launch 30 or 2,499 Robux | 800 | 450s | Aura trail visible to all |
| 9 | Divine Treadmill | Re-Launch 40 | 2,000 | 600s | Train while queued |
| 10 | Infinity Treadmill | Re-Launch 50 | 5,000 | Unlimited | Crown FX |

Every other station type (bench, squat, etc.) has its own 5-tier ladder with similar gating, so there are many things to buy.

Also sell:
- **Treadmill Trial** (dev product): next tier for 30 minutes, then an upsell for the permanent unlock.
- **Dual Station** pass: a visible clone trains beside you for extra gain.
- **Station skins:** neon, flame, rainbow, ice (cosmetic).

---

## 6. LAUNCHERS AND THE LAUNCH SYSTEM (CORE LOOP)

### 6.1 Launch flow
1. Walk to the **Launch Pad** and enter your Launcher (a cannon, slingshot, rocket, etc.).
2. **Aim:** drag or tilt to set angle (PC: mouse; mobile: thumb slider) within the launcher's allowed range.
3. **Power Bar:** a bar swings back and forth; tap to lock. The sweet spot width depends on **Aim**. Perfect timing gives +25% force and a visual flash.
4. **Fire:** the server validates the launch (see 6.4) and starts the flight.
5. **Flight:** you ragdoll through the air. Controls: steer left/right with Air Control, tap to **Boost** (limited charges from gear), hold to **Glide** (if a glider is equipped), tap to **Brace** just before landing (reduces crash penalty with good timing).
6. **Landing:** the server determines the final position and scores it (see 6.5).
7. **Result screen:** distance, bonus breakdown, Coins earned, new record marker, and a replay button. Return to the pad with a free teleport.

### 6.2 Launcher tiers (the second paid ladder)

| Tier | Launcher | Unlock | Max Power x | Features |
|---|---|---|---|---|
| 1 | Wooden Cannon | Start | 1 | None |
| 2 | Iron Cannon | Re-Launch 1 or 249 Robux | 3 | Wider sweet spot |
| 3 | Spring Slingshot | Re-Launch 3 | 8 | Extra Boost charge |
| 4 | Jet Cannon | Re-Launch 6 | 20 | Mid-air thrust 1s |
| 5 | Rocket Launcher | Re-Launch 10 or 999 Robux | 50 | Rocket trail FX |
| 6 | Railgun | Re-Launch 15 | 120 | Straight trajectory bonus |
| 7 | Gravity Cannon | Re-Launch 22 or 1,999 Robux | 300 | Lowers gravity for 2s |
| 8 | Solar Cannon | Re-Launch 30 | 800 | Sun region access |
| 9 | Black Hole Cannon | Re-Launch 40 | 2,000 | Pulls coin clusters |
| 10 | Infinity Launcher | Re-Launch 50 or 4,999 Robux | 5,000 | Unique launch cinematic |

Each launcher also has a unique **launch effect** (smoke, sparks, shockwaves, a spooky ghost trail) visible to everyone.

### 6.3 Gear (equip slots: Helmet, Boots, Glider, Jetpack, Backpack)
- **Helmets:** Toughness and crash resistance (survive hard landings).
- **Boots:** bounce multiplier on landing.
- **Gliders:** airtime and steering (Paper Wing, Bat Wing, Hang Glider, Jet Wing).
- **Jetpacks:** extra Boost charges and short thrust.
- **Backpacks:** coin magnet and carry bonuses.
Gear drops from chests, targets, quests, events and the shop. Each piece has a rarity (Common to Mythic) and optional **Mutations** (Golden, Neon, Shadow, Cosmic) that boost stats and look flashy.

### 6.4 Server validation (important)
- The server owns the launch: it knows your Power, angle input window, launcher and gear. It computes the **expected trajectory range** from those inputs.
- The client simulates flight for smooth visuals, with the character on the client's network ownership. At landing the client reports a position; the server **clamps it to the maximum possible distance** for that launch plus a tolerance and verifies the path crossed legal boosters.
- Reject teleports, impossible speed and mismatched launch IDs. Log and escalate violations.
- Launch IDs are single-use and expire after the maximum flight time.

### 6.5 Landing and scoring
- **Distance score:** Coins = `baseRate * distance^1.1 * mults`.
- **Target Zones:** glowing rings placed along each region. Landing inside gives a multiplier (x2 to x50). Smaller, farther targets pay more.
- **Mega Targets (shared):** one giant target per region at a time. The first player to land on it claims it for 60 seconds ("King of the Target") and earns a streaming trickle of bonus Coins while their name floats above it. Others can beat the claim by landing closer to the center. This gives the server a live competition without any stealing.
- **Combo chain:** passing multiple boost rings and landing on a target without touching the ground chains a combo multiplier.
- **Crash penalty:** hard landings ragdoll you longer (2-5 seconds) unless Toughness or Brace timing reduces it; there is no loss of coins, only lost time, which keeps it funny rather than punishing.

### 6.6 Boosters in the world
- **Boost Rings:** pass through for a speed and altitude kick (visible, color-coded by strength).
- **Bounce Pads:** trampoline mushrooms, giant balloons, gummy pads that re-launch you.
- **Wind Streams:** vertical jets that lift you (required for the highest regions).
- **Hazards:** flocks of birds that bump you, storm clouds that scramble steering, anti-gravity zones, bumper UFOs in space regions. Hazards never kill; they alter trajectory, which is the comedy.

---

## 7. REGIONS (WORLD PROGRESSION)

Regions unlock by **distance record** and **Re-Launch level**. Each has its own visuals, music, targets, boosters and hazards.

| Region | Distance band | Gimmick |
|---|---|---|
| Strength Park | 0-500 | Tutorial, soft bounce pads |
| Green Valley | 500-3K | Birds, trampolines |
| Dune Sea | 3K-10K | Dust storms, sand ramps |
| Ocean Strait | 10K-30K | Water landings splash for bonus, whales as bounce pads |
| Frost Peaks | 30K-100K | Ice slides, avalanche zones |
| Neon City | 100K-300K | Skyscraper rooftops as targets, billboard bounce |
| Storm Belt | 300K-1M | Lightning scrambles steering |
| Low Orbit | 1M-5M | Low gravity, satellites as bounce pads |
| Moon | 5M-20M | Craters as targets, low gravity |
| Mars | 20M-100M | Dust devils, rover boosters |
| Sun Edge | 100M-1B | Heat waves boost lift, solar flares |
| Galaxy | 1B+ | Black hole slingshots, cosmic targets |

Use **StreamingEnabled** and region-based loading: regions beyond your current region are low-detail until you get close in flight.

---

## 8. SOCIAL AND COMPETITIVE FEATURES (NO STEALING)

- **Distance Wall:** a huge in-world wall listing top server launches and all-time global records with player avatars. Reaching the wall triggers a banner.
- **Mega Targets:** shared competition, as described in 6.5.
- **Co-op Launch:** two players in one cannon. One sets the angle, the other hits the timing bar. They share Coins and get a +25% duo bonus; they ragdoll together for extra comedy.
- **Bump Bombs (opt-in friendly PvP):** an optional gadget that, when thrown mid-air by another player's own gear, nudges you slightly off course. Disabled by default; both players must have "Air Duels" toggled on, and the only effect is a trajectory change plus bragging rights. Winner of an air duel (the one who lands farther) earns a small bonus.
- **Spectate:** watch other launches from a follow-cam; you can send **emote reactions** (cheers, confetti) that give the launcher a tiny Coin tip.
- **Friends bonus:** +10% Power gain per friend in server (max +50%).
- **Codes:** server-validated, single-use per player, expiring.
- **Group perk:** small permanent boost for joining the group.
- **Leaderboards:** longest launch, total distance, highest Re-Launch, best combo; global (OrderedDataStore) and per-server.

---

## 9. RE-LAUNCH (REBIRTH) SYSTEM

**Re-Launch** resets Power, Coins, launcher and gear equip progress in exchange for permanent power and a **new unlock every single time**.

### 9.1 Requirements
Required Power grows exponentially (for example `required = 1e6 * 3.5^relaunches`). The UI shows a bar and a "Re-Launch Preview" panel listing exactly what the next one unlocks.

### 9.2 You KEEP
- Permanent **Re-Launch multiplier** (+30% Power gain per Re-Launch).
- Distance records, region unlocks, Index entries, cosmetics, titles.
- Gamepasses and paid unlocks.
- A **Legacy Gear** slot: keep your best piece of gear through each reset (more slots at milestones).

### 9.3 Unlock table (extend to 50)

| Re-Launch | Unlock |
|---|---|
| 1 | Steel Treadmill, Iron Cannon, +1 Boost charge |
| 2 | Dune Sea access, Aim Dojo station |
| 3 | Turbo Treadmill, Spring Slingshot |
| 4 | Ocean Strait, Glider slot |
| 5 | Bonus Index tier, trail cosmetics |
| 6 | Magnetic Treadmill, Jet Cannon |
| 8 | Frost Peaks, Gear Fusion Machine |
| 10 | Plasma Treadmill, Rocket Launcher, Legacy Gear slot 2 |
| 12 | Auto-Rest (stamina refills automatically) |
| 15 | Quantum Treadmill, Railgun, Neon City |
| 18 | Co-op multiplier tier 2 |
| 20 | Storm Belt, Mega Target bonus +50% |
| 22 | Gravity Treadmill and Gravity Cannon |
| 25 | Cosmic cosmetic aura set |
| 30 | Cosmic Treadmill, Solar Cannon, Moon access |
| 35 | Mars access |
| 40 | Divine Treadmill, Black Hole Cannon |
| 45 | Sun Edge access |
| 50 | Infinity Treadmill and Launcher, "Yeet Legend" title and crown FX |

Each unlock has an icon, a one-line benefit and a "NEW" badge. Re-Launch plays a cinematic of your character being shot back to the start like a rocket.

### 9.4 Ascension (post-50, design the data now, ship later)
Reset Re-Launches for Ascension Stars that unlock a second tree: permanent stat bonuses, exclusive launchers and gravity modifiers.

---

## 10. ECONOMY

Currencies: **Power** (stat, never spent), **Coins** (soft currency), **Gems** (hard currency, earned slowly and sold), **Parts** (gear fusion/upgrade material), **Tickets** (event currency).

- One module for **PowerGain** and **CoinGain** formulas, with unit tests.
- Sinks: launcher and treadmill upgrades, gear upgrades and fusion, stamina upgrades, cosmetics, event shop, region entry fees at high tiers.
- Build an **offline economy simulator** for a free player, light spender and heavy spender, reporting time-to-Re-Launch and verifying spenders are 2-4x faster, not 50x.
- Targets: first Re-Launch about 20-30 minutes for a free player; later ones take longer while multipliers keep progress feeling fast.

---

## 11. MONETIZATION

### 11.0 Research-backed rules
- Developer products usually earn most revenue; passes are anchors. Offer 3-5 passes across price points (about 49 / 149 / 499 / 999 Robux) plus one 1,000+ Robux anchor.
- Spending is concentrated: build high-ceiling repeatable items (boost stacks, income-scaled packs).
- **Store purchases yourself.** Roblox does not keep purchase history for you; record receipts in your own profile.
- **No false scarcity.** Only show real countdowns.
- Check Roblox's current rules for paid random rewards and odds disclosure before shipping paid chests; always show odds.

### 11.1 Gamepasses
| Pass | Effect | Robux |
|---|---|---|
| 2x Power | Permanent x2 training gain | 399 |
| 2x Coins | x2 launch earnings | 399 |
| 2x Luck | Better targets and drops | 299 |
| Auto-Train | Trains without holding (still uses stamina) | 249 |
| Infinite Stamina | No stamina drain | 599 |
| Auto-Launch | Re-launches automatically after landing | 349 |
| Extra Boost (+2) | Two more boost charges | 249 |
| Super Glider | Exclusive glider with best airtime | 449 |
| Jetpack Pro | Longer thrust | 449 |
| VIP | Chat tag, 1.25x gain, VIP deck, VIP cannon skin | 599 |
| Co-op Plus | Bigger duo bonus, 3-player cannon | 299 |
| Mega Offline | 8-hour offline training | 249 |
| Treadmill Bundle | Instantly unlock Magnetic + Plasma | 999 |
| Cannon Bundle | Instantly unlock Jet + Rocket | 999 |
| Cosmic Treadmill | Instantly unlock Cosmic tier | 2,499 |
| Infinity Launcher | Instantly unlock the top launcher | 4,999 |

Keep gameplay-affecting passes capped so free players can still compete on the leaderboards in their own Re-Launch bracket (see brackets in section 12).

### 11.2 Developer Products (repeatable)
- Coin packs scaled to current income (stay relevant late).
- Power boosts: 2x for 15 / 30 / 60 min (stackable to a cap).
- Luck potions: 15 / 30 / 60 min.
- **Treadmill Trial** and **Launcher Trial** (next tier for 30 minutes).
- Stamina refills.
- **Brace Shield** (cancels a crash penalty), pack of 3 / 10.
- **Extra Launch Boosts** for a single flight.
- **Re-Launch Skip** (use sparingly).
- Gem packs, gear chests (odds shown), part bundles.
- **Streak Saver** for login streaks.

### 11.3 Offers
- **Starter Pack** (after first Re-Launch, real 24h timer): Steel Treadmill, Iron Cannon, 2x Power 1 hour, exclusive helmet; about 199-299 Robux.
- **Season Pass** (30-45 days): free and premium tracks with boosts, gear, trails, an exclusive launcher skin and a premium aura.
- **Event shop:** limited gear sets with odds shown.
- Weekend bundles on treadmills and boosts.

### 11.4 Cosmetics and status
Launch effects, trails, ragdoll poses, landing emotes, cannon skins, name colors, crowns for Distance Wall holders. Cosmetics are visible to all players in the shared world, which is what makes them worth buying.

### 11.5 Shop UX
A persistent Shop button with a notification dot. Tabs: Treadmills, Launchers, Boosts, Gear, Passes, Cosmetics, Bundles. Prompts are contextual: after a near-miss on a big target (Brace Shield / Extra Boost), when the next treadmill is almost affordable (Trial), when stamina hits zero (Refill). Cap frequency. Use `PromptGamePassPurchase` / `PromptProductPurchase`; `ProcessReceipt` must be idempotent with stored PurchaseIds, returning `PurchaseGranted` only after a successful profile save.

---

## 12. FAIRNESS: BRACKETS AND CAPS

- Leaderboards and Mega Targets are **bracketed** by Re-Launch range (for example 0-9, 10-24, 25-49, 50+). Prizes and Distance Wall entries are per bracket plus one global board.
- Cap combined paid bonuses for gameplay stats (for example total pass bonus to Air Control capped at +40%).
- Free players get consolation rewards on every launch so a bad landing still progresses.
- Monitor distance-by-spend-tier; if payers exceed about 1.5x the expected result in the same bracket, retune.

---

## 13. EVENTS AND LIVE-OPS

Rotating server events every 15-30 minutes:
- **Double Power Hour:** all training gain x2.
- **Meteor Shower:** meteors act as extra bounce pads in the sky.
- **Tailwind Day:** wind boosts across all regions.
- **Golden Targets:** all Target Zones pay x3.
- **Low Gravity Day:** flight times extend (great for clips).
- **Giant Balloon Race:** a huge balloon floats across the map; landing on it gives a big bonus.
- **Developer Boost:** scheduled global boosts announced by a banner.

Provide an **Event Scheduler** config for non-programmers and a **Live Config** system (MessagingService or remote config) to tweak values without restarts. Ship content every 1-2 weeks: new gear, a region variant, a hazard, a seasonal event (Halloween graveyard, winter snowball cannons, summer beach).

---

## 14. UI/UX

- Top bar: Power, Coins, Gems, Re-Launch progress, boost timers.
- Left: Shop, Gear, Index, Re-Launch, Stats. Right: Daily reward, Events, Leaderboards.
- Launch HUD: angle indicator, swinging power bar with a clear sweet spot, boost button with charges, glide button, distance counter, altitude meter, next-target arrow.
- Result screen: distance with a count-up animation, bonus breakdown, record badge, one-tap **Launch Again**.
- Tutorial (60 seconds): train for 10 seconds, enter the cannon, perform a guaranteed good launch, land on a target, get a free chest.
- Accessibility: shape + color icons, reduce-flashing option, UIScale, large touch targets, a "simple timing" option that widens the sweet spot.
- Audio: satisfying cannon blast, comedic ragdoll sounds, rising whoosh with altitude, big stinger for records. Use only original or licensed audio.

---

## 15. DATA MODEL

```lua
type PlayerData = {
  version: number,
  power: number,
  coins: number,
  gems: number,
  stats: { aim: number, airControl: number, toughness: number, luck: number, stamina: number },
  relaunches: number,
  ascension: number,
  stationsOwned: { [string]: number },       -- station id -> tier
  launchersOwned: { [string]: boolean },
  equippedLauncher: string,
  gear: { [string]: GearInstance },           -- guid keyed
  equippedGear: { helmet: string?, boots: string?, glider: string?, jetpack: string?, backpack: string? },
  legacyGear: { string },
  regionsUnlocked: { [string]: boolean },
  records: { longest: number, bestCombo: number, bracketBest: { [string]: number } },
  index: { [string]: boolean },
  parts: { [string]: number },
  boosts: { [string]: number },               -- name -> expiry timestamp
  passesGranted: { [string]: boolean },
  receiptsProcessed: { [string]: boolean },
  seasonProgress: { xp: number, claimed: { number } },
  settings: { [string]: any },
  lastSave: number,
  lastSeen: number,
}
```

---

## 16. SECURITY AND SAFETY

- **Remotes:** one validated gateway per feature; type checks, range checks, per-player rate limits and server-state checks. Never trust client-sent Power, prices, distances, or item IDs not owned.
- **Training:** the server counts active time; the client only requests start/stop. Reject gain faster than the station maximum.
- **Launch:** single-use launch IDs, server-computed max range, clamped landing positions, path checks through boosters (section 6.4).
- **Mega Targets:** claims resolved on the server by landing position and timestamp.
- **Receipts:** idempotent, stored, granted only after save.
- **Duping:** gear fusion and transfers are single transactions; an item exists in exactly one place.
- **Movement:** server sanity checks (speed, altitude, teleport) outside of valid launches; log first, escalate to kick.
- **Child safety:** default chat filtering, no off-platform links, no manipulative prompts, follow current Roblox rules on paid random items and marketing.
- **Originality:** original names, assets and UI. Do not copy any other game.

---

## 17. PERFORMANCE

- 60 FPS on mid phones, stable 30 on the lowest supported devices.
- Region streaming with low-detail far regions; LOD for scenery; pooled particles and billboards.
- Ragdolls: use a lightweight custom ragdoll on the client with limited joints, and reset cleanly to avoid physics glitches.
- Single server tick for training; flight is client-side with server verification only at launch and landing.
- Profile with MicroProfiler and document the top costs after each phase.

---

## 18. ANALYTICS, RETENTION AND LAUNCH

### Analytics
Use Roblox `AnalyticsService` custom events: funnel steps (first train, first launch, first target hit, first Re-Launch), economy flows and purchases. Track D1/D7/D30, session length, launches per session, conversion and ARPPU. Build a permission-gated admin panel for events, odds and bans.

Targets: D1 above 30%, average session above 20 minutes, first purchase within 2 sessions, first Re-Launch completion above 60% of players who complete a launch.

### First-session script
- **0:00-0:15:** spawn at a glowing treadmill; early gain numbers feel huge.
- **0:15-1:00:** guided first launch with a guaranteed good result and a big confetti landing.
- **1:00-3:00:** first chest, equip a helmet, second launch is farther and unlocks the next region preview.
- **3:00-10:00:** push to the first Re-Launch with the progress bar and preview visible; show the first treadmill Trial only after the Re-Launch preview.
- **Session end:** "Daily Chest ready in 4 hours" with a real timer.

### Daily loops
Daily reward calendar (day 7 gives a guaranteed Epic gear chest; missed days pause rather than reset), 3 daily quests (train X minutes, launch Y times, land on Z targets), a weekly challenge (reach a distance milestone) with an exclusive trail.

### Marketing built into the game
- **Clip button:** a hotkey that triggers a cinematic follow-cam on your next launch, plus an auto slow-motion at landing.
- **Creator codes:** small creators get their own code granting players a boost and crediting the creator.
- **Update drumbeat:** announce every update 48 hours ahead with an in-game banner.
- **Record banners:** server-wide banners for new Distance Wall entries double as free content.
- **Seasonal themes:** plan 6 weeks ahead.

---

## 19. BUILD PLAN

- **Phase 1 (weeks 1-2): Core.** DataService, Strength Park, treadmills 1-3, Power and Coins, Wooden Cannon, launch state machine, landing scoring, Green Valley, basic UI, tutorial.
- **Phase 2 (weeks 3-4): Depth.** Boosters, targets, Mega Targets, stats stations, gear (helmet, boots), 3 regions, anti-exploit pass, leaderboards.
- **Phase 3 (weeks 5-6): Progression.** Re-Launch with 15 unlocks, treadmill and launcher tiers 4-6, gliders and jetpacks, Gear Index, Co-op Launch.
- **Phase 4 (weeks 7-8): Monetization.** All passes, products, receipts, shop UI, starter pack, offline training, analytics.
- **Phase 5 (weeks 9-10): Live-ops.** EventService with 5 events, codes, daily rewards, season pass, 3 more regions, polish, audio, performance.
- **Phase 6: Soft launch** with 50-100 players, tune with real data, then creator seeding and short-form video pushes.

---

## 20. DELIVERABLES REQUIRED FROM YOU

For each phase:
1. The folder/file tree changes.
2. Complete Luau code for every service and controller touched (strict typing, commented where non-obvious).
3. Fully populated Config modules with real values (no placeholders): 10 treadmill tiers and 5-tier ladders for other stations, 10 launchers, 60 gear pieces, 12 regions with targets and boosters, the Re-Launch table to 50, products with `TODO_ID` placeholders for Roblox IDs.
4. A Studio checklist: models to build, UI frame names, attributes/tags, lighting and audio setup.
5. Tests for the economy formulas, launch validation and receipt handling.
6. A short risk list (exploits, balance, performance) with mitigations.

If unsure about a Roblox API or policy detail, say so and propose the safest option instead of guessing. Do not give vague outlines. **Start with Phase 1 now:** the file tree, then DataService, TrainingService, LaunchService, LandingService and the Config modules in full.
