# MASTER PROMPT: Build "Steal an Egg: Mythic Hatchery" for Roblox

> Paste everything below into your AI coding assistant (or hand it to your dev team). It is written to be implemented in Roblox Studio with Luau, and it is deliberately detailed so the assistant does not have to guess.

---

## 0. YOUR ROLE AND THE GOAL

You are a senior Roblox game developer, systems designer, and monetization designer. You have shipped front-page Roblox games. You will design and build **"Steal an Egg: Mythic Hatchery"**, a short-session, highly social, highly clippable "steal and collect" game in the same family as the viral hits in this genre (a tycoon/simulator/PvP-raid hybrid where players buy items from a moving conveyor, those items earn passive income at a personal base, and other players can sneak in and steal them).

The goal is not "a decent game." The goal is a game that:

1. Is understood in **under 10 seconds** by watching a clip.
2. Produces **clips people want to post** (heists, last-second saves, ridiculous mythic hatches, rage moments).
3. Has a **deep progression loop** (rebirths, collections, unlocks) that keeps players for months.
4. Has a **fair-feeling but strongly monetized** economy where paying players feel powerful and free players still progress.
5. Is **technically safe**: server-authoritative, exploit-resistant, performant on low-end mobile, and data-safe.

Research context you must respect: the genre's breakout hit grew mainly through social virality (clips of players getting robbed spread on TikTok and YouTube), not through a brand-new mechanic. The core loop is old (tycoon + conveyor + passive income); the **steal interaction and its emotional reactions** are what made it spread. Design every system to amplify short, shareable, emotional moments. Monetization in this genre leans on Robux purchases of boosts, multipliers, speed/luck upgrades, and rebirth-linked items that encourage repeat spending. Public revenue numbers for these games are third-party estimates, so do not rely on any specific figure; design for strong conversion by making paid items obviously useful in the core loop.

Deliver working code, a clear file structure, and data tables. When something requires Studio-only work (building models, UI layout, audio), give exact specs and a checklist so a human can do it in minutes.

---

## 1. ONE-PARAGRAPH PITCH

You run a Mythic Hatchery. A **conveyor belt (the Egg Belt)** carries eggs past your base. You buy eggs with cash. Eggs sit in **incubators** on your plot and **hatch into creatures**. Every creature **earns cash per second** while it sits on your base. Rarer creatures earn far more. Other players can **sneak into your base, grab a creature (or an egg), and run it back to their own base**. You defend with a **base lock**, traps, guard pets, and timing. You **rebirth** to reset your cash and base but keep permanent multipliers and unlock better belts, better incubators, new zones, new egg types, and new defenses. Limited-time **world events** (mutations, golden hours, meteor rain) make every server session different and create FOMO.

---

## 2. DESIGN PILLARS (NEVER VIOLATE THESE)

1. **Clip-first.** Every major system must create a moment worth recording. Add loud feedback: screen shake, slow-motion on mythic hatches, a global server announcement when something huge happens, "ALARM" sounds when a base is being robbed.
2. **Read in 3 seconds.** A new player must understand: buy egg, hatch, earn, steal, defend. Use a short guided first minute with arrows and big text.
3. **Number go up, constantly.** Visible income per second, floating cash numbers above every creature, a persistent top-bar cash counter that animates.
4. **Risk and reward.** Stealing must feel dangerous (a visible carry penalty, alarms, defenders) and defending must feel clever (lock timers, traps), so both sides get clips.
5. **Pay for convenience, power, and style, never to gate the core fun.** Free players must be able to reach every rebirth tier; paying speeds it and adds prestige.
6. **Server authority.** The client only sends intent. The server validates everything: purchases, hatching rolls, steals, income, rebirths.
7. **Mobile first.** More than half of this audience plays on phones. Buttons large, minimal text, low-poly assets, streaming enabled.

---

## 3. TECH STACK AND PROJECT STRUCTURE

Use **Luau with strict typing** (`--!strict`) and a **Rojo**-compatible folder layout so it can live in Git.

```
src/
  ReplicatedStorage/
    Shared/
      Config/
        Rarities.lua
        Creatures.lua
        Eggs.lua
        Belts.lua
        Incubators.lua
        Rebirths.lua
        Mutations.lua
        Events.lua
        Products.lua   -- gamepass + dev product IDs and effects
        Defenses.lua
      Util/ (Signal, Maid, Format (1.5K / 2.3M / 4.1B...), Remote wrappers, Rng)
    Remotes/ (created at runtime by a Net module)
  ServerScriptService/
    Services/
      DataService      -- profile load/save, session locking, autosave, migrations
      PlotService      -- assigns plots, spawns bases, owner mapping
      BeltService      -- spawns eggs on belts, price scaling, restocks
      EggService       -- purchase, incubation timers, hatching rolls
      CreatureService  -- placement, income tick, mutations on creatures
      StealService     -- grab, carry, drop, deliver, cooldowns, alarms
      DefenseService   -- base lock, traps, guard pets
      RebirthService   -- reset logic, permanent unlocks
      EventService     -- timed world events, global announcements
      MonetizationService -- gamepasses, dev products, receipts, boosts
      LeaderboardService -- global and per-server boards
      TradeService (phase 3)
      AntiExploitService
      AnalyticsService
  StarterPlayerScripts/
    Controllers/ (UI, Hatch cinematic, Belt visuals, Steal prompts, Audio, Tutorial)
  StarterGui/ (UI built in code from templates, not 100 hand-placed frames)
```

Rules:
- All persistent data goes through one **DataService** using a ProfileStore/ProfileService-style pattern: session locking, autosave every 60 seconds, save on leave, and `BindToClose` handling.
- All config lives in ModuleScripts under `Config/` so designers can tune numbers without touching logic.
- Use **StreamingEnabled**, `Workspace.StreamingEnabled = true`, and keep per-plot part count low.
- Use attributes and CollectionService tags for creatures, eggs, and prompts to keep code decoupled.
- Write a short README per service describing its remotes and data it owns.

---

## 4. CORE GAME LOOP (SECOND BY SECOND)

1. Spawn into a **personal plot** (8 plots per server, 12 on large servers if performance allows) with a lit pathway to the **Egg Belt**.
2. Belt carries eggs. Each egg shows: name, rarity color, price, and "income range" hint. The player taps/walks up and buys.
3. The egg appears at a free **incubator slot** on their plot with a timer (first egg: 10 seconds so the first hatch is instant gratification).
4. Egg hatches in a short cinematic (skippable via a paid "Quick Hatch" pass, see monetization). A creature appears with its rarity, mutation, and cash-per-second.
5. Creature auto-places in the next free **creature pad**. It begins producing cash and floating numbers.
6. Cash is used to buy more eggs, upgrade pads, upgrade belts, buy defenses, and unlock more incubator slots.
7. Other players see your base. If it is unlocked, they can enter, grab a creature, and carry it back to their base to **keep it**.
8. Players **lock their base** for a limited duration (cooldown after use) to protect during vulnerable moments.
9. When a player has enough cash and a full early collection, they **rebirth** for permanent power and new unlocks.
10. World events and daily rewards keep them returning.

---

## 5. THE EGG BELT (YOUR "TREADMILL" SYSTEM; MAKE THIS GREAT AND PAID)

The belt is the heart of the shop and the biggest monetization surface, so treat belt upgrades as **tiered, visible, aspirational** items.

### 5.1 Belt behavior
- A long belt loops past all plots (or each plot has its own lane; pick one and justify it. Recommended: **one shared central belt per server with per-player restock visibility**, so players crowd and compete, which creates social moments).
- Eggs spawn at the start at a weighted-random rarity table that depends on the **belt tier**.
- **Price scaling:** each time a player buys an egg of a type, the price for that type rises by a configurable percentage for that player (decays over time). This creates a natural economy sink.
- Belts have a **restock cycle** (default every 5 minutes, with a countdown visible on the belt). On restock, a loud sound plays and a gold sparkle plays on any rare egg, creating "rush to the belt" moments.

### 5.2 Belt tiers (the paid treadmill ladder)
Create at least **8 belt tiers** unlocked by rebirth level and/or Robux. Each tier has: belt speed, egg spawn rate, rarity weights, number of eggs on belt, and a visual upgrade (color, particles, sound).

| Tier | Name | Unlock | Speed | Egg density | Rarity bias |
|---|---|---|---|---|---|
| 1 | Wooden Belt | Start | 1.0x | Low | Common heavy |
| 2 | Iron Belt | Rebirth 1 or 249 Robux | 1.25x | Low+ | Slightly better |
| 3 | Copper Belt | Rebirth 3 | 1.5x | Medium | Uncommon boost |
| 4 | Silver Belt | Rebirth 6 | 1.8x | Medium | Rare boost |
| 5 | Gold Belt | Rebirth 10 or 999 Robux | 2.2x | High | Epic boost |
| 6 | Crystal Belt | Rebirth 15 | 2.6x | High | Legendary boost |
| 7 | Cosmic Belt | Rebirth 22 or 2,499 Robux | 3.0x | Very high | Mythic boost |
| 8 | Divine Belt | Rebirth 30 | 3.5x | Max | Divine eggs appear |

Implementation notes:
- "Speed" here means **how quickly new eggs arrive** and how quickly the belt refills, not just visual speed. A faster belt = more chances to buy valuable eggs. Make the effect obvious in the UI ("+25% rarer eggs").
- A paid **Belt Skip** developer product jumps one tier for 24 hours so free players can sample the tier and be tempted to buy it permanently.
- A paid **Luck Belt** boost (dev product, 15/30/60 minute stacks) raises rare weights without changing the tier.
- Show a **belt shop UI** with a preview animation of each tier and exactly what you get. Locked tiers show requirements and a Robux price.
- Do not make the belt a hard gate: free players reach tiers through rebirths. Paying shortcuts the wait.

### 5.3 Treadmill/Running upgrade (movement)
Add a **Speed Treadmill** station at spawn for movement upgrades because carry-and-run heists depend on speed:
- Walk speed tiers (Basic, Sprint, Turbo, Rocket, Teleport Dash).
- Stealing slows the carrier by a percentage (the "weight" of the creature). Higher-tier creatures slow you more, which creates tension. Speed upgrades reduce this penalty.
- Paid gamepass **Fast Runner** (+20% base speed) and a high-tier **Rocket Boots** pass that adds a short dash with cooldown.

---

## 6. EGGS, HATCHING, AND CREATURES

### 6.1 Rarity ladder
Define in `Rarities.lua`: Common, Uncommon, Rare, Epic, Legendary, Mythic, Divine, Celestial, Secret. Each has a color, glow, hatch sound, announcement rule, and income multiplier range.

- Mythic and above: server-wide chat announcement ("PlayerName hatched a MYTHIC Frost Dragon!").
- Divine and above: full-screen cinematic and a global banner that players can click to teleport near the hatcher (huge clip generator and a stealing magnet, since everyone wants to rob them).
- Secret: extremely rare, 1 in 1,000,000 base, tied to events only for some creatures.

### 6.2 Egg types
At least **24 egg types** across themed zones: Farm Egg, Forest Egg, Desert Egg, Ice Egg, Volcano Egg, Ocean Egg, Space Egg, Haunted Egg, Candy Egg, Cyber Egg, Dragon Egg, Cosmic Egg, Divine Egg, plus event eggs. Each egg has: price, hatch time, creature drop table with exact percentages, and a unique 3D look (use free-to-build simple meshes with distinct colors and patterns).

Make the **drop tables transparent** in the UI (required for player trust and increasingly for platform policy compliance regarding randomized purchases; check current Roblox policy on paid random items and display odds clearly).

### 6.3 Creatures (target 120 at launch, 300 within 3 months)
Each creature entry: id, name, rarity, base cash/sec, size, model, idle animation, sound, description, collection category, and whether it can mutate.

Income scaling guideline (cash/sec): Common 1-5, Uncommon 8-20, Rare 40-120, Epic 200-600, Legendary 1.5K-5K, Mythic 10K-40K, Divine 100K-500K, Celestial 1M-5M, Secret 50M+. Tune so a free player's first rebirth takes about 25-35 minutes and each later rebirth takes proportionally more, with multipliers absorbing the extra time.

### 6.4 Mutations (the dopamine multiplier)
Creatures can hatch or be transformed with mutations that multiply income and change visuals:
Golden (x2), Diamond (x3), Rainbow (x5), Neon (x4), Shadow (x6), Cosmic (x10), Glitched (x15, event only).
- Base mutation chance 3%, boosted by Luck items and events.
- Mutations are **visible from across the map** (aura, particles) so steal targets are obvious and clips are exciting.
- A **Mutation Machine** (late game) lets players spend cash and duplicate creatures to try a mutation, a major sink.

### 6.5 Collection (Pet Index)
A permanent **Index** tracks every creature and mutation discovered. Completing categories grants permanent bonuses (for example +5% cash per completed category) and exclusive titles. This drives collection behavior and gives free players long-term goals.

---

## 7. THE STEAL SYSTEM (THE VIRAL ENGINE)

This must feel great and be bulletproof server-side.

### 7.1 Rules
- Any creature or egg on a base whose owner has **not** locked it can be stolen.
- Stealing flow: approach, hold the interact prompt for a duration (longer for rarer creatures, 1.5-5 seconds), the creature attaches to the thief and a **carry state** begins. The thief is slowed, a **glowing trail** and an **alarm** appear for the owner and for nearby players, and the owner gets a screen alert with the thief's name.
- The thief must **deliver** it to their own base pad to keep it. If they die, get hit by a trap, get tackled/bonked by a defender, or leave the server mid-carry, the creature **returns to the original owner automatically** (server-validated, never trust the client).
- **Protection:** a freshly stolen creature cannot be stolen back for 10 seconds, to avoid infinite loops, but the original owner gets a one-time "Recall" chance (a paid convenience, see monetization).
- **Anti-grief limits:** a player can only be robbed of a maximum number of creatures per lock window, and new players (first 15 minutes) have a **beginner shield** with clear UI.
- Server hop protection: if a player leaves with a stolen creature in hand, it returns to the owner. Log it.

### 7.2 Defense and base lock
- **Base Lock:** a button that seals the base with a force-field door for a duration (default 60 seconds, cooldown 3 minutes). Upgrades extend duration and reduce cooldown. A "Fortress" paid pass keeps the lock 50% longer.
- **Traps:** purchasable with cash or Robux: Bonk Hammer, Glue Puddle (slows), Bear Trap (immobilize 2 seconds), Laser Gate, Confetti Cannon (reveals thief), Rocket Launcher (late game, knocks the thief back).
- **Guard Pets:** a creature slot you assign as a guard that chases thieves. Guard strength comes from the creature's rarity. This uses collected creatures in a new way (income vs defense), a meaningful choice.
- **Alarm system:** loud siren, flashing red UI border, and an arrow pointing to the thief. This is both functional and extremely clip-friendly.
- **Camera Scoreboard / Wanted board:** top thieves of the server are listed, so players can hunt them. A bounty system lets players spend cash to put a bounty on a thief.

### 7.3 Server-side anti-cheat for steals
- Validate distance, line of sight, prompt hold duration, and cooldowns on the server.
- Teleport and speed checks during carry. If speed exceeds the allowed value plus tolerance, the steal fails and the event is logged.
- Rate limit all remotes. Reject out-of-range and malformed payloads.
- Never let the client decide who owns a creature.

---

## 8. REBIRTH SYSTEM (DEEP, UNLOCK-HEAVY, THE RETENTION BACKBONE)

Rebirth resets cash, eggs, creatures on pads (except locked-in favorites; see below), and base upgrades, in exchange for **permanent progression**. Make each rebirth feel like a real milestone with a big cinematic and a **new unlock every single time**.

### 8.1 Requirements
Rebirth cost grows roughly exponentially (for example `cost = 1e6 * 4^(rebirths)` with soft caps); tune after playtests. Display a **progress bar to next rebirth** at all times.

### 8.2 What you KEEP
- Permanent cash multiplier: +25% per rebirth (additive then compounding by tier; document the formula).
- Index progress and all mutation discoveries.
- Gamepasses, cosmetics, titles, and badges.
- **Legacy Slot:** each rebirth tier lets the player keep 1 favorite creature through rebirth (up to a cap), which softens the reset and keeps emotional attachment.

### 8.3 Unlock table (examples, extend to 50 rebirths)

| Rebirth | Unlock |
|---|---|
| 1 | Iron Belt, +1 incubator slot, Rebirth title |
| 2 | Forest and Desert zones, first trap slot |
| 3 | Copper Belt, Mutation chance +1% |
| 4 | Guard Pet slot, Ice zone eggs |
| 5 | Pet Index bonus tier, base paint colors |
| 6 | Silver Belt, Lock duration +15s |
| 8 | Volcano zone, Rocket Launcher trap |
| 10 | Gold Belt, Mutation Machine, second Legacy Slot |
| 12 | Auto-Collect (cash auto-claims) |
| 15 | Crystal Belt, Ocean and Space zones |
| 20 | Divine Egg line, third Legacy Slot |
| 25 | Cosmic cosmetic aura set |
| 30 | Divine Belt, Celestial eggs |
| 40 | Secret egg access |
| 50 | Prestige crown, custom base skin, "Hatchery Legend" title |

Every unlock must have: an icon, a name, a one-line benefit, and a "NEW!" badge in the UI the first time it appears.

### 8.4 Super Rebirth / Prestige layer (late game)
After Rebirth 50, add **Ascension**: reset rebirths for Ascension Stars that unlock a second tree (stat bonuses, exclusive eggs, unique auras). This adds months of endgame. Do not launch it first, but design data structures to allow it.

---

## 9. ECONOMY AND BALANCING

- Define a single **CashPerSecond** formula: `sum(creature.base * mutationMult) * rebirthMult * boostMult * eventMult * passMult`. Keep all multipliers in one module with unit tests.
- Use **big-number safe** formatting and storage (use doubles; for beyond 1e308 plan an exponent/mantissa representation, or cap economy design earlier).
- Provide an **Economy Simulator** script (offline) that simulates a free player, a light spender, and a heavy spender, and outputs time-to-rebirth. Tune so free players still progress at reasonable pace and spenders are 2-4x faster, never 50x.
- Include sinks: egg price scaling, mutation machine, trap purchases, pad upgrades, rebirth cost, cosmetics. Without sinks the economy collapses into infinite inflation.
- **Offline earnings:** allow limited offline income (up to 2 hours free, 8 hours with a pass) shown on return with a "Collect x2 with Robux" button.

---

## 10. MONETIZATION (WHAT PEOPLE ACTUALLY PAY FOR)

Principles: make paid items **obviously useful**, **visible to others** (status), **time-saving**, and **bundled** with a clear best-value option. Every offer needs: a clear icon, a one-line benefit, a price, and a display where players are already looking (belt, hatching screen, rebirth screen). Respect Roblox policies on randomized paid items (show odds, avoid targeting under-13 with manipulative flows) and keep prompts non-intrusive.

### 10.0 Research-backed rules (apply these)
- **Developer products drive most revenue in top games; passes are the anchor.** Offer 3-5 passes across price points (roughly 49 / 149 / 499 / 999 Robux) and put one 1,000+ Robux "anchor" pass (Cosmic Belt) next to the mid-tier ones so they look reasonable.
- **Spending is concentrated.** A small share of players spend most of the money, so build high-ceiling repeatable items (boost stacks, scaled cash packs, belt skips), not only cheap one-offs.
- **Store every purchase yourself.** Roblox does not keep your purchase history for you, so persist receipts and grants in your own DataStore profile.
- **No false scarcity.** Never show fake "almost sold out" timers. Roblox warns that players downvote manipulative monetization. Only use countdowns that are real.
- **Rebirth pattern that works in this genre:** reset cash and placed creatures, keep permanent multipliers, luck and unlocks, and gate new content (zones, bosses, belts) behind rebirth. That is why section 8 has an unlock on every rebirth and a Legacy Slot.
- **Randomized paid items:** check Roblox's current rules on paid random rewards and odds disclosure in the Creator Docs before shipping paid egg rerolls.

### 10.1 Gamepasses (permanent)
| Pass | Effect | Suggested Robux |
|---|---|---|
| 2x Cash | Permanent x2 cash multiplier | 399 |
| 2x Luck | Better rarity odds | 299 |
| Fast Hatch | Skip hatch animation and timers shorter | 199 |
| Auto-Hatch | Hatches queued eggs automatically | 249 |
| Auto-Collect | No need to tap cash pads | 149 |
| Extra Incubators (+4) | More slots | 399 |
| VIP | Chat tag, 1.25x cash, VIP-only lounge and skin | 599 |
| Fast Runner | +20% speed | 199 |
| Rocket Boots | Dash ability | 349 |
| Fortress | Longer base lock, shorter cooldown | 449 |
| Thief Kit | Faster steal hold, slightly less carry slow | 449 |
| Mutation Master | +50% mutation chance | 799 |
| Mega Offline | 8-hour offline cap | 249 |
| Premium Belt Pack | Instantly unlock Gold Belt | 999 |
| Cosmic Belt | Instantly unlock Cosmic Belt | 2,499 |

Note on balance: "Thief Kit" and "Fortress" are both power items. Keep them near parity so neither side is pay-to-win in a way that feels unfair, and cap the maximum effect.

### 10.2 Developer Products (repeatable)
- Cash packs (small/medium/large/huge) scaled to the player's **current income** (not a fixed number) so purchases stay relevant late-game.
- Luck potions: 15 / 30 / 60 minutes, stackable up to a cap.
- Cash boosts: 2x for 15 / 30 / 60 minutes.
- **Instant Rebirth Skip** (use sparingly; makes progress feel purchased, but sells well).
- Egg rerolls and **Belt Restock** (instantly refresh the belt).
- Trap packs and Guard Pet slot unlocks.
- **Recall Token:** instantly returns a stolen creature to your base (a perfect "I just got robbed, fix it" impulse buy, strongly tied to the genre's emotional peak).
- Lock Refresh: instantly resets base lock cooldown.
- Revive token if a thief is carrying and gets bonked (keeps their loot for a shorter window).

### 10.3 Time-limited offers
- **Starter Pack** (shown after first rebirth, expires in 24h): Iron Belt, 2x cash 1 hour, Luck 30 minutes, exclusive pet skin. Price around 199-299 Robux.
- **Weekend Bundle:** discounted belts and boosts.
- **Event Pass / Battle Pass (season, 30-45 days):** free and premium tracks with cosmetics, boosts, exclusive creatures, and a premium-only mutation aura. This is a major retention and revenue pillar.
- **Limited eggs:** events where specific eggs appear only during the event and can be purchased with Robux in a transparent, odds-visible way.

### 10.4 Cosmetics and status
Pet auras, base skins, trails for thieves, victory emotes, hatching animations, name colors, titles. Sell directly (not random) as well as through events. Status items are visible to others, which is what makes them worth paying for.

### 10.5 Shop UX
- A persistent **Shop button** with a notification dot when a new offer is available.
- Shop tabs: Boosts, Passes, Belts, Cosmetics, Bundles, Limited.
- A "**Best Value**" tag, and an "**Equip/Active**" tag on owned items.
- Prompts triggered contextually: after being robbed (Recall Token), at rebirth screen (Skip), when the belt shows a rare egg the player cannot afford (Cash Pack). Cap prompt frequency so it never spams.
- Use `MarketplaceService:PromptGamePassPurchase` and `PromptProductPurchase`; handle `ProcessReceipt` idempotently with the purchase ID stored in the player profile to prevent double-granting and to survive server crashes.

---

## 11. WORLD EVENTS AND LIVE-OPS

Build `EventService` with a timeline of server-wide events that rotate every 15-30 minutes:
- **Golden Hour:** all hatches have a boosted mutation chance.
- **Meteor Rain:** meteors drop free cash and rare egg shards across the map; players fight for them.
- **Blood Moon / Night Raid:** steals are faster and creatures glow, high risk and reward.
- **Lucky Belt:** belt rarity tables shift upward for 5 minutes.
- **Admin Abuse (scheduled by developer):** large global boost event, announced in a banner (this event type has been a major driver of return visits in similar games).
- **Boss Egg:** a giant egg spawns in the center, the whole server hits it together, and the top damage dealer wins a rare reward.

Add a developer-friendly **Event Scheduler** config so non-programmers can add events, and a **Live Config** system (via `MessagingService` or a remote config store) so you can tweak odds and prices without a server restart.

Seasonal updates: ship a content update every 1-2 weeks (new eggs, a new zone, a new creature set). Update cadence correlates strongly with retention in this genre.

---

## 12. UI/UX SPEC

Top bar: Cash (animated), Rebirth progress, Luck and boost timers.
Left: Shop, Index, Rebirth, Defense, Settings. Right: Daily reward, Events, Leaderboards.
Hatching screen: cinematic camera zoom, egg shake with escalating intensity, flash, reveal card with rarity color and income. Add "slot machine" tension, a brief pause before reveal for rare outcomes.
Steal prompt: big circular hold button with a progress ring and a danger color.
Alarm: red vignette, siren, thief name and distance arrow.
Tutorial: a 60-second guided flow (buy egg, wait 10 seconds, hatch, collect, see a bot steal something and learn to lock). Reward completion with a free Rare egg.
Accessibility: colorblind-friendly rarity icons (shape + color), a "reduce flashing" option, and scalable UI for mobile. Use `UIScale`, anchor points, and tested layouts for 16:9, 20:9, and tablets.

Sound: distinct stinger per rarity, bass-heavy drop for mythic+, satisfying coin sounds, ambient loop. Budget audio carefully and use only licensed or self-made audio (Roblox audio privacy rules apply).

---

## 13. SOCIAL AND SHARE FEATURES

- **Friends bonus:** +10% cash per friend in the server (up to +50%). Gives a reason to invite.
- **Join a friend** button on the main menu.
- **Server announcements** for big hatches with a click-to-teleport.
- **In-game clip moments:** a "Highlights" toast ("You stole a Divine creature!") and a hotkey that triggers a cinematic replay-friendly camera for a few seconds.
- **Group perk:** joining the Roblox group gives a small permanent boost (builds the player base for update announcements).
- **Codes:** redeemable codes for small boosts (distribute through social media for marketing). Server-validated, single-use per player, with expiry.
- **Leaderboards:** richest, most rebirths, top thieves, top hatchers; global (OrderedDataStore) and per-server.
- **Trading (phase 3):** if added, build it carefully (see section 15) because it is the highest-risk system for scams and duping.

---

## 14. DATA MODEL

```lua
type PlayerData = {
  version: number,
  cash: number,
  rebirths: number,
  ascension: number,
  creatures: { [string]: CreatureInstance },   -- guid-keyed
  incubators: { IncubatorState },
  index: { [string]: { discovered: boolean, mutations: { [string]: boolean } } },
  belt: { tier: number, lastRestock: number },
  upgrades: { [string]: number },
  legacySlots: { string },
  boosts: { [string]: number },               -- name -> expiry timestamp
  passesGranted: { [string]: boolean },
  receiptsProcessed: { [string]: boolean },
  stats: { stolen: number, robbed: number, hatched: number, playtime: number },
  settings: { [string]: any },
  lastSave: number,
  lastSeen: number,
}
```

Add a `migrate(data)` function that handles every version change so updates never wipe players. Use GUIDs per creature so ownership transfers during steals are atomic and auditable.

---

## 15. SECURITY, ANTI-EXPLOIT, AND SAFETY

- **Remotes:** one validated gateway per feature, with type checks, range checks, per-player rate limits, and server-side state checks. Never trust client-sent prices, rarities, or IDs of creatures the player does not own.
- **Hatch rolls:** performed on the server with a server-seeded RNG; the client only plays the animation.
- **Receipts:** idempotent `ProcessReceipt`, store `PurchaseId`, return `PurchaseGranted` only after a successful profile save.
- **Duping prevention:** all creature transfers are single transactions; a creature is in exactly one place (owner pad, carry state, or in transit) tracked by a state machine.
- **Teleport/speed/fly checks:** server-side sanity checks with soft kicks and logging first, escalating.
- **Trading (if built):** two-step confirmation, a 5-second final lock, value warnings when trade values differ greatly, logs for every trade, and account-age gating.
- **Child safety:** keep chat default Roblox filtering, no off-platform links, no manipulative countdowns directed at young players, follow Roblox's rules for paid randomized items and for marketing.
- **IP/legal:** make every name, model, and sound **original**. The genre's leading game has reportedly faced disputes over similar mechanics, so avoid copying its characters, names, art, or UI, and consult current Roblox policy.

---

## 16. PERFORMANCE TARGETS

- 60 FPS on mid-range phones, stable 30 on the lowest supported devices.
- Max 8-12 players per server; keep the part count under budget per plot and use instance streaming.
- Do NOT run a heartbeat loop per creature. Use a single server tick (once per second) that processes all income and a single client loop for floating numbers (pooled).
- Pool all particle and billboard UIs. Use `Humanoid`-less models for creatures where possible (animated with `AnimationController` or tweened parts).
- Replicate only what is needed; use attributes for state that clients display.
- Profile with MicroProfiler and document the worst offenders.

---

## 17. ANALYTICS AND TUNING

Use `AnalyticsService` (Roblox) custom events: funnel steps (first buy, first hatch, first steal, first rebirth), economy events (source/sink), and purchase events. Track D1/D7/D30 retention, average session length, steals per session, conversion rate, ARPPU, and time to first rebirth. Build an internal **/admin** panel (permission-gated) that can adjust odds, trigger events, and ban/unban players.

Targets to aim for: D1 retention above 30%, average session above 20 minutes, first purchase within the first 2 sessions, and a first-rebirth completion rate above 60% of players who reach the belt.

---

## 18. BUILD PLAN (IN ORDER)

**Phase 1 (week 1-2): Playable core.** DataService, plots, belt (tier 1-2), 8 egg types, 40 creatures, hatching, income, basic UI, tutorial, base lock.
**Phase 2 (week 3-4): The steal.** StealService, carry state, alarm, traps (3), guard pets, anti-exploit pass, leaderboards.
**Phase 3 (week 5-6): Progression.** Rebirth with 15 unlocks, belt tiers 3-5, Pet Index, mutations, mutation machine.
**Phase 4 (week 7-8): Monetization.** All gamepasses, dev products, receipts, shop UI, starter pack, offline earnings, analytics.
**Phase 5 (week 9-10): Live-ops.** EventService with 5 events, codes, daily rewards, season pass, polish, audio, performance pass.
**Phase 6: Soft launch.** 50-100 players, tune the economy with simulator + real data, then marketing pushes (short-form video, creator seeding, in-game codes).

---

## 19. DELIVERABLES I WANT FROM YOU

For each phase deliver:
1. The exact folder/file tree changes.
2. Complete Luau code for every service and controller touched (strict typing, commented where logic is non-obvious).
3. All Config modules fully populated with real values (not placeholders): rarities, 24 eggs, 120 creatures with income, belts, rebirth table to 50, products with placeholder IDs clearly marked `TODO_ID`.
4. A Studio checklist: models to build, UI frames and names, attributes/tags to set, lighting/audio setup.
5. Test scripts (TestEZ or plain assertions) for the economy formulas, steal state machine, and receipt handling.
6. A short **risk list** at the end of each phase (exploit vectors, balance risks, performance risks) with mitigations.

When you are unsure about a Roblox API or policy detail, say so explicitly and propose the safest option instead of guessing. Do not produce vague outlines. Start with Phase 1 now: give the file tree, then DataService, PlotService, BeltService, EggService, and CreatureService in full.
