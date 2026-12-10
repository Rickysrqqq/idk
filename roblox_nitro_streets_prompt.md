# MASTER PROMPT: Build "Nitro Streets: Cop Chase" for Roblox

> Paste everything below into your AI coding assistant (or give it to your dev team). Targets Roblox Studio + Luau. This version fixes the biggest problem with earlier prompts: **it specifies exactly how the game must LOOK and FEEL, not just what systems exist.**

---

## 0. ROLE, GOAL AND HONEST EXPECTATIONS

You are a senior Roblox developer, technical artist, game designer and monetization designer. Build **"Nitro Streets: Cop Chase"**: an open-world driving game where you start with a **generic sedan and a pickup truck**, earn money, collect **dozens of fast, cool, original cars**, free-roam a city "GTA-style" (driving, on foot, activities, other players), and get chased by **police with escalating Heat levels**. Players can also play **as cops**.

Quality bar: when someone watches a 10-second clip, it must look like a polished game: strong lighting, cinematic color, believable car models, great speed sensation, responsive handling, and a satisfying chase. If a screenshot looks flat, grey, empty or "default Roblox," the work is not done.

Honest note on money: no prompt can guarantee revenue. What this prompt does is stack the factors that drive revenue in top Roblox games: a strong first 5 minutes, a collectible catalog people want, visible status items, repeatable boosts, anchor-priced passes, a chase loop that generates clips, and weekly content. Treat revenue targets as hypotheses to validate with analytics.

Legal and platform rules (non-negotiable):
- **No real car brands, logos, model names, license plates or copyrighted designs.** All cars are original designs with fictional names (a roster is given below). Do not name or imitate GTA or any specific game's assets, UI, characters or map.
- Keep content **Roblox-appropriate**: no firearms, no gore, no killing. Cops use cars, roadblocks, spike strips, helicopters, tow trucks and "busted" arrests. Crashes are cartoonish.
- Paid random items must show odds and follow current Roblox policy; no fake scarcity timers. Store receipts yourself (Roblox does not keep purchase history for you).

---

## 1. ONE-PARAGRAPH PITCH

You spawn in **Harbor City** with a beat-up **Commuter sedan** and a **Hauler pickup**. You earn cash from **street races, delivery runs, drift zones, speed traps and stunt jumps**, but every crime raises your **Heat**. Cops spot you, the sirens start, and a chase begins: patrol cars, interceptors, roadblocks, spike strips, helicopters and finally armored units. Escape or get busted. Cash buys better cars, upgrades and cosmetics, and a **Legend (prestige)** system unlocks tiers of cars and districts. Other players share the city: race them, join their convoy, or **join the Police team** and hunt them.

---

## 2. DESIGN PILLARS

1. **Feel first.** Driving must feel amazing before anything else: grip, drift, weight, nitro kick, camera FOV punch, tire smoke, engine audio that rises with RPM.
2. **Every chase is a clip.** Near-misses, jumps over drawbridges, police pileups, helicopter spotlights, a perfect escape.
3. **Collect and show off.** A visible catalog of cars with rarity, a garage you can walk through, and cosmetics other players notice.
4. **Look expensive.** Strong art direction (section 3) is a hard requirement.
5. **Free players have fun; paying players get faster and flashier.** Every car must be earnable in game; Robux buys speed, exclusives and status.
6. **Server authority where it matters** (money, ownership, rewards), client authority for smooth driving physics, with strict validation.
7. **Mobile first.** Half the audience is on phones: simple controls, performance budgets, clean UI.

---

## 3. ART DIRECTION AND VISUAL QUALITY (THIS FIXES "IT LOOKS BAD")

A coding AI cannot hand-sculpt meshes, so this section defines the look as exact settings and a clear asset pipeline. Follow it literally.

### 3.1 Style
- **Stylized semi-realistic**: chunky, clean silhouettes, strong shape language, bold color, smooth shading, subtle bevels. Not blocky default Roblox parts, not photoreal.
- **Palette:** one signature palette per district (see 5.2). City base: warm sodium-orange street light, teal shadows, magenta/cyan neon accents at night.

### 3.2 Lighting and post-processing (set exactly; script it so it applies on load)
- `Lighting.Technology = Future`, `EnvironmentDiffuseScale = 1`, `EnvironmentSpecularScale = 1`, `GlobalShadows = true`, `ShadowSoftness = 0.2`.
- Time of day cycle: 24 minutes per full day. Golden hour at 17:30-19:00 is the "marketing look"; bias the cycle so players spend more time in golden hour and night.
- **Atmosphere:** density 0.3-0.4, offset 0.25, color warm blue-grey, haze 1.5, glare 0.4.
- **Sky:** custom skybox with clouds; sun rays: `SunRaysEffect` intensity 0.1, spread 0.8.
- **ColorCorrectionEffect:** contrast +0.15, saturation +0.18, tint slightly warm by day, cool-teal at night.
- **BloomEffect:** intensity 0.6, size 28, threshold 1.6 (only bright lights bloom: headlights, neon, flames).
- **DepthOfFieldEffect:** very subtle far blur, stronger in the garage showroom and replay camera.
- **Night:** wet-looking roads. Use `SurfaceAppearance` with high metalness/low roughness on asphalt, plus neon signs with Neon material and `SurfaceLight`/`PointLight`, light cones for headlights, streetlights placed every 40 studs with real light.
- **Weather:** rain (particle + wet roads + windshield droplets), fog, clear. Events can force weather.

### 3.3 Car models (the star of the game)
- Each car is a **modular model**: Body mesh (single MeshPart or 2-3 parts), 4 wheel meshes, glass, headlights, taillights, mirrors, spoiler (swappable), exhaust.
- Budget: 8,000-14,000 triangles for hero cars, 4,000-7,000 for starters/traffic. Use `SurfaceAppearance` (ColorMap, NormalMap, MetalnessMap, RoughnessMap) for paint, carbon, chrome; paint color must be swappable via a mask or a tintable base.
- **Required details:** working headlights/taillights with `SpotLight` + glow, brake light on braking, reverse lights, blinkers for NPC traffic, glass reflections (Glass material with reflectance), visible suspension travel, steering wheels turning, wheel spin with motion blur (swap to a blurred wheel texture at high speed).
- **Damage:** cosmetic dents (deformation via swapping to a damaged mesh variant at 2 levels), hood popping, bumper falling off, sparks and smoke at low health; never unrepairable.
- **Silhouette test:** every car must be recognizable by silhouette alone at 100 studs. Each class has a distinct look (muscle = wide haunches, supercar = low wedge, off-road = tall suspension).
- Asset pipeline: make cars in Blender, export FBX, import via Studio. If AI-generated 3D meshes or Toolbox/Creator Store assets are used, **verify license and originality** and never use real brand shapes/logos. For the first vertical slice, build placeholder cars from kitbashed MeshParts with good materials; they must still pass the screenshot test.

### 3.4 City and environment
- Build with **modular kits** (road tiles, sidewalk, building shells, props) so the world is fast to assemble and consistent. Every block needs life: signage, parked cars, trees, street furniture, steam vents, billboards, trash, graffiti decals, bus stops, crosswalks, rooftop details.
- **Landmarks** every ~300 studs so players always know where they are: a bridge, a stadium, a ferris wheel, a tower, a harbor crane.
- **Roads:** lane markings, manholes, speed bumps, ramps, skid decals, cracks via decals; 2-4 lanes on main streets, highways with guardrails and signs.
- **Props that react:** traffic cones, barrels, fences, street signs break and fly when hit (physics pooling with a hard cap and cleanup).
- **Vegetation:** use meshes and a few plant types, not massive Terrain grass everywhere; keep draw calls low.

### 3.5 VFX list (all must exist for "juice")
Tire smoke and skid marks on drifts; sparks on scrapes; nitro flame with screen-edge speed lines and an FOV kick; speed lines past 120 mph; camera shake on impact; impact dust; police lights bouncing off nearby buildings (red/blue `SurfaceLight` pulses); helicopter spotlight cone; spike-strip pop effect; money/XP popups; **slow-motion** for near-miss and big jumps.

### 3.6 UI kit
- One font family (bold geometric sans for numbers, clean sans for body). One accent color per context (cyan for racing, red for Heat, gold for money).
- Rounded glass panels (UICorner 12, UIStroke 1.5, slight gradient, 10% transparency), consistent 8px grid, every button has hover/press tweens and a click sound.
- Speedometer: large digital speed, gear, nitro bar, mini Heat stars; minimap with road graph, police blips (fuzzy), objectives.
- Garage UI: 3D turntable view with the car lit by studio lights, stat bars (Speed, Accel, Handling, Nitro, Weight), rarity glow, upgrade tabs.

### 3.7 Audio
Engine audio by RPM layers (idle, low, mid, high, redline) with pitch/volume curves per car class; turbo whistle, blow-off valve, exhaust pops on lift-off; tire squeal; police sirens with distance doppler; ambient city; dynamic music that shifts: calm cruising -> tense chase -> triumphant escape. Use only original or licensed audio.

### 3.8 Quality gates (must pass before moving on)
- **Screenshot test:** 5 random screenshots (day, golden hour, night, rain, garage) must each look appealing without editing.
- **Clip test:** a 10-second chase recording must show speed, lights, particles, a near-miss and cop reactions.
- **Phone test:** 30 FPS stable on a low-end phone profile with graphics quality lowered; auto-adjust effects by `UserGameSettings.SavedQualityLevel`.

---

## 4. TECH STACK AND STRUCTURE

Luau with `--!strict`, Rojo-compatible layout.

```
src/
  ReplicatedStorage/
    Shared/
      Config/
        Cars.lua        -- full roster, stats, prices, classes
        Upgrades.lua
        Cosmetics.lua
        Districts.lua
        Heat.lua
        PoliceUnits.lua
        Activities.lua
        Legend.lua      -- prestige table
        Events.lua
        Products.lua    -- pass + dev product IDs and effects
        Quests.lua
      Util/ (Signal, Maid, NumberFormat, Rng, Net wrapper, RoadGraph)
  ServerScriptService/
    Services/
      DataService       -- profile load/save, session lock, autosave, migrations
      GarageService     -- owned cars, equip, spawn/despawn, upgrades, cosmetics
      VehicleService    -- spawn, ownership, seat handling, validation
      HeatService       -- crimes -> heat, decay, escape/busted logic
      PoliceService     -- AI units, spawning, dispatch, roadblocks, helicopters
      TrafficService    -- NPC traffic on the road graph with LOD
      ActivityService   -- races, deliveries, drift zones, speed traps, stunt jumps
      TeamService       -- Racers vs Police, objectives, rewards
      LegendService     -- prestige reset and unlocks
      EconomyService    -- cash, XP, rewards, sinks
      EventService      -- timed world events
      MonetizationService -- passes, products, receipts, boosts
      LeaderboardService
      AntiExploitService
      AnalyticsService
  StarterPlayerScripts/Controllers/ (CarController, CameraController, HUD, GarageUI, Minimap, VFX, Audio, Tutorial)
```

Rules:
- One **DataService** with session locking, 60-second autosave, save on leave, `BindToClose`, and `migrate()`.
- Config modules own all numbers.
- **Road graph:** author a waypoint graph for the whole city (nodes, lanes, speed limits, one-ways). Use it for traffic and cop pathing instead of per-frame `PathfindingService` calls, which are too slow for chases.
- StreamingEnabled with targeted streaming around fast-moving players; preload the next zone ahead of travel direction.

---

## 5. THE WORLD

### 5.1 Scale and structure
A single large map of about 3-4 km of drivable roads, divided into **8 districts** with streaming. Players can reach any district from day one but cops and activities scale in difficulty by district, and some districts' premium activities require a Driver Level.

### 5.2 Districts
| District | Look | Gameplay hook |
|---|---|---|
| Downtown | Neon skyscrapers, dense traffic | Tight chases, rooftop ramps |
| Harbor | Cranes, containers, warehouses | Drift zones, delivery runs, drawbridge jump |
| Old Town | Narrow streets, markets, tram tracks | Shortcut alleys, cop traps |
| Highway Loop | 6-lane ring road, tunnels | Top-speed runs, speed cameras |
| Hillside | Switchbacks, villas | Touge-style drift races |
| Desert Strip | Red rock, dunes, wide roads | Off-road events, cannonball runs |
| Airport | Runways, hangars | Drag races, helicopter chase finale |
| Neon Docks (late) | Night-only party district | Street takeover events, premium cars |

### 5.3 Activities (so the world has things to do)
- **Street Races:** checkpoints, ghost position, rubber banding off by default, optional wagers.
- **Delivery Runs:** carry a package/passenger with a timer; high cash if you avoid damage.
- **Drift Zones:** score by angle and speed; leaderboards.
- **Speed Traps/Cameras:** beat a speed record in a stretch; cops react if you trip too many.
- **Stunt Jumps:** 40 hidden or marked jumps; rewards for completion.
- **Takedown Targets:** hit marked racer NPC cars for cash (cartoonish, no gore).
- **Collectibles:** neon tokens scattered, with a district completion bonus.
- **Garage Heists-lite:** drive a "hot" unmarked car across the map, avoiding Heat 3+ for a big payout.
- **On-foot play:** exit your car and walk, jog, emote, use ATMs and the car dealer, enter shops and the garage. Players can **carjack friendly NPC cars** (comedic, non-violent: the NPC jumps out and runs).

---

## 6. DRIVING MODEL (WHERE MOST GAMES FAIL)

### 6.1 Approach
- Build a **custom arcade vehicle controller** (not the default Roblox VehicleSeat feel) using a `Constraint`-based chassis: 4 `SpringConstraint` suspensions with raycast ground detection, a main body with tuned center of mass, and applied forces for traction, steering and drive.
- Physics runs on the **driver's client** (network ownership set to the driver) for smoothness; the **server validates** speed, position jumps and ownership.
- Other players' cars are interpolated with snapshot smoothing so passing cars look clean.

### 6.2 Handling parameters (per car in `Cars.lua`)
Top speed, acceleration curve, grip (front/rear), drift threshold, steering speed and speed-sensitive steering, brake force, weight, downforce, suspension stiffness/damping, nitro strength/capacity, boost duration, and tire type. Each car also has a **Handling Style**: Grip, Drift, Muscle (oversteer), Off-road, Drag.

### 6.3 Feel details (must implement)
- Speed-sensitive steering that never feels twitchy at high speed.
- Handbrake drifts with controllable slide angle; counter-steer assist (toggle).
- **Nitro:** hold for a strong boost with FOV +15, flame, camera pull-back, whoosh audio; refills by drifting, drafting traffic, near-misses and pickups.
- Suspension and body roll: visible pitch on braking, squat on accel, roll in corners.
- Landing from jumps: spring compression, dust, small screen shake.
- Collision response: bounce off props, scrape walls with sparks, mild speed loss; never hard-stop dead in a way that feels broken.
- **Camera:** chase cam with adaptive distance by speed, look-ahead into corners, drift swing, and a collision-pushout; hood and cockpit cams; mobile auto-camera.
- Reverse/recover button, flip-recover (instant reset upright with a short cooldown).
- Controls: keyboard, gamepad, and mobile (tilt or on-screen wheel, big accelerate/brake, nitro, handbrake, horn).

---

## 7. THE COP CHASE SYSTEM (CORE GTA-STYLE LOOP)

### 7.1 Heat (1 to 5 stars)
- **Crimes add Heat points:** speeding past a limit near cops, running red lights, hitting traffic, wrecking props, ramming police, trespassing in restricted zones, passing speed cameras, stunt jumps near police, losing cops repeatedly.
- Heat decays slowly when out of sight; hiding in a **Hideout zone** (marked parking garages, alleys, tunnels) while out of line of sight for 15-30 seconds drops it fast.
- Heat level determines which units spawn and how aggressive they are.

### 7.2 Police units (all non-lethal)
| Heat | Units |
|---|---|
| 1 | Patrol cars (follow, ram lightly, call in) |
| 2 | Interceptors (faster, PIT maneuvers) |
| 3 | Roadblocks, spike strips, SUVs |
| 4 | Helicopter with spotlight and tracking, tow trucks, boxers that block |
| 5 | Armored units, barricade lines, drone swarms that stick GPS tags |

### 7.3 Police AI
- Use the road graph for pathing; cops predict your route a few seconds ahead and set up roadblocks on likely roads.
- Behaviors: pursue, flank, PIT attempt, box-in, ram, block, call helicopter, retreat to refuel, switch to tracker mode when you vanish.
- Limit active cop cars (for example 6 at Heat 3, 10 at Heat 5) and cull far units with fast despawn and re-dispatch ahead of you for believable infinite police.
- Difficulty scales by district and by your best car's power (so a fast car gets faster cops) so chases stay close and fun.
- **Rubber-band fairness:** cops can catch up when you stop but never exceed your top speed by a lot; skill (nitro timing, shortcuts, jumps) decides escapes.

### 7.4 Busted and escaped
- **Busted:** two or more cops near you with speed under a threshold for 3 seconds (a ring fills on the HUD). Result: fine (a percentage of cash, capped), car impounded for 60 seconds free or pay to release, Heat reset. Never lose a car permanently.
- **Escaped:** break line of sight and stay clear for 20 seconds, or reach a Hideout, or jump a drawbridge gap. Reward: a big **Escape Bonus** scaling with Heat and chase duration, plus XP and a "Clean Getaway" streak multiplier.

### 7.5 Play as police (Racers vs Cops)
- Players can join the **Police team** from the HQ. Cops get police cars (earned by Cop Rank), a ticket-style arrest system (cuff via a short hold when stopped), roadblock deployables and radio ping.
- Balanced rewards: cops earn by arrests and assists; racers earn by escapes and heat survival. Auto-balance teams (about 1 cop per 3 racers) so chases always happen.
- Cop vehicles also have cosmetic and rank-based unlocks (a second revenue lane).

### 7.6 Clip tools
Chase cam hotkey, slow-motion at near-misses, a "Chase Report" results card (time, distance, damage caused, cops wrecked, cash), and a shareable replay camera.

---

## 8. CAR ROSTER (ORIGINAL, FICTIONAL)

All cars are original designs. Launch roster: 40 cars across classes. Starter cars: **Commuter** (generic sedan) and **Hauler** (pickup truck). Both are intentionally slow but charming and fully upgradeable so a free player can stay attached to them.

| Class | Cars (examples) | Price band (cash) | Top speed (mph) |
|---|---|---|---|
| Starter | Commuter (sedan), Hauler (pickup) | Free | 95-110 |
| Compact | Pixie, Gadfly, Moxie Hatch | 8K-25K | 110-125 |
| Sedan Pro | Executive S, Vanguard | 35K-70K | 130-145 |
| Muscle | Bruiser, Stallion GT, Hammerhead | 90K-180K | 145-165 |
| Sports | Falcon RS, Viper-X Ro, Nimbus | 200K-450K | 165-185 |
| Rally/Off-road | Dust Devil, Trailblazer, Mudhawk | 120K-350K | 130-160 |
| Super | Apex Zero, Valkyrie, Phantom R | 600K-1.5M | 190-215 |
| Hyper | Solaris, Eclipse One, Tempest | 2M-6M | 215-250 |
| Drag/Tuner | Slingshot, Rocket Kid | 300K-900K | 150-210 |
| Exotic/Legend | Aurora, Warlord, Spectre | Legend rank + cash | 230-280 |
| Limited | Event-only (Halloween Hearse, Winter Sleigh Racer, Neon Phantom) | Event/Robux | varies |
| Police (cop team) | Patrol, Interceptor, Bear (SUV), Enforcer | Cop Rank | 120-200 |

(Names above are fictional; before final use, check they do not collide with real trademarks.)

Each car has: stats radar (Speed, Acceleration, Handling, Nitro, Durability), a rarity color, a **showroom spin animation**, one unique **signature feature** (for example Falcon RS has a pop-up spoiler; Dust Devil has a roof light bar; Tempest has afterburner flames), unique engine audio and its own horn.

---

## 9. PROGRESSION AND LEGEND (PRESTIGE)

### 9.1 Driver Level and Rep
XP from everything you do. Level gates districts, activities and shop tiers. **Street Rep** and **Cop Rank** are separate tracks.

### 9.2 Upgrades
Per car: Engine, Turbo, Transmission, Tires, Brakes, Suspension, Weight Reduction, Nitro, Armor. Each has 5 tiers with visible stat changes. Upgrade cost scales; **Max Upgrade** unlocks a golden badge on the car.

### 9.3 Cosmetics (money lane)
Paint (solid, metallic, pearl, matte, chameleon), wraps/vinyls with a simple editor, rims (30+), spoilers, bumpers, hoods, underglow, neon, window tint, plates (custom text, filtered), horns, exhaust flames, tire smoke colors, nitro flame colors, drift smoke, engine sounds. Many are visible to other players, which is what makes them valuable.

### 9.4 Legend (rebirth/prestige)
**Legend** resets your cash and Driver Level, but keeps your garage, cosmetics and records; in return you gain a permanent income multiplier and **unlock new content every single time**.

| Legend | Unlock |
|---|---|
| 1 | +2 garage slots, Muscle Tier 2 shop, Legend plate |
| 2 | Hillside drift series, 2x nitro refill |
| 3 | Super Tier shop, Heat decay +10% |
| 4 | Desert Strip off-road series |
| 5 | Exclusive Legend color pack, +2 slots |
| 6 | Hyper Tier shop |
| 8 | Helicopter spotlight camera for your replays |
| 10 | Airport drag series, Legend Garage skin |
| 12 | Neon Docks district |
| 15 | Exotic/Legend cars shop |
| 20 | Custom horn and engine swap system |
| 25 | Private convoy server tools |
| 30 | Cop Commander rank rewards |
| 40 | Mythic car trial slot |
| 50 | "Street Legend" title, golden everything |

Every unlock has an icon, one-line benefit and a "NEW" badge. Cinematic on every Legend.

---

## 10. ECONOMY

- **Cash** (soft), **Gems** (hard; slowly earned, sold), **Parts** (upgrade/crafting), **Rep** (non-spendable progression), **Tickets** (event currency).
- Income sources: races, escapes, deliveries, drifts, stunts, takedowns, daily/weekly quests, events.
- Sinks: cars (the biggest), upgrades, cosmetics, impound fees, repairs, fines, customization, garage slots, event shop.
- **Escape Bonus** is the signature earner: high risk (Heat) = high reward; this makes the chase the core economy loop rather than a side feature.
- Build an offline simulator: free player, light spender, heavy spender. Targets: first non-starter car in 12-18 minutes; a Muscle car in about 1 hour; first Legend in 8-10 hours for a free player.
- Spenders must be 2-4x faster, not 50x. Ensure every car is obtainable with cash.

---

## 11. MONETIZATION (THE MONEY SECTION)

### 11.0 Rules from research
- Developer products usually earn most revenue; passes work as anchors. Use 3-5 passes across price points (about 49 / 149 / 499 / 999 Robux) plus a 1,000+ Robux anchor.
- Spending is concentrated: build **high-ceiling repeatables** (cash packs scaled to current income, boost stacks) and **premium collectibles**.
- Store purchases yourself; use idempotent `ProcessReceipt`.
- No fake scarcity. Show odds for any random item.
- Sell status the community can see (cars, wraps, effects), not just numbers.

### 11.1 Gamepasses
| Pass | Effect | Robux |
|---|---|---|
| 2x Cash | Permanent x2 cash from everything | 499 |
| 2x XP | Permanent x2 XP | 249 |
| VIP | Chat tag, 1.25x cash, VIP lounge, VIP-only wraps | 699 |
| +5 Garage Slots | More cars owned | 299 |
| Nitro Master | +30% nitro capacity and faster refill | 349 |
| Police Radio | See police positions on the map | 249 |
| Tow Truck | Free impound release | 199 |
| Auto-Repair | Cars repair themselves slowly | 199 |
| Paint Studio | All paint finishes unlocked | 399 |
| Livery Pro | Advanced vinyl editor | 299 |
| Engine Swap | Unlock engine swaps early | 599 |
| Street Starter Bundle | Compact + Muscle car + 100K cash | 499 |
| Supercar Bundle | A Super car + paint + wrap | 1,499 |
| Hypercar Pass | Instantly unlock a Hyper car | 2,999 |
| Legend Garage | Exclusive garage skin + 3 exclusive cars | 4,999 (anchor) |

### 11.2 Developer Products (repeatable)
- **Cash packs** scaled to income (small to huge).
- **Boosts:** 2x cash for 15 / 30 / 60 min; 2x XP; nitro refill; stackable to a cap.
- **Heat Reducer** (drops Heat by 2 stars) and **Escape Token** (instant clean escape; limited uses per hour so it never trivializes the loop).
- **Instant Repair**, **Impound Release**.
- **Upgrade Skip** (instant tier), **Part bundles**.
- **Car Trial:** drive any premium car for 30 minutes, then a deep discount to buy; extremely strong conversion lever.
- **Spin/Crate** (odds shown): cosmetics and limited parts only; never gate core cars behind random.
- **Streak Saver**, **Season XP**.

### 11.3 Offers and events
- **Starter Pack** (after first car purchase, real 24h timer): Compact car, 2x cash 1 hour, 50K cash, exclusive wrap, about 199-299 Robux.
- **Season Pass** (30-45 days): free and premium track with cars, wraps, boosts, effects and a premium-only car each season.
- **Limited Seasonal Cars:** purchasable with Robux or by completing the event (so free players can earn them).
- **Weekend Bundles** and **Car of the Week** discounts.

### 11.4 Visible status
Plates, name colors, nitro flame colors, exclusive engine sounds, "Legend" crown over cars, trophy badges on the minimap. Others see them in free roam, which is the marketing.

### 11.5 Shop UX
Persistent Shop button with a notification dot. Tabs: Cars, Upgrades, Cosmetics, Boosts, Passes, Bundles, Season. Contextual prompts: after being busted (Tow Truck / Escape Token), near a car the player can almost afford (Car Trial / Cash Pack), after maxing a car (Cosmetics). Cap frequency. Use `PromptGamePassPurchase` / `PromptProductPurchase`; grant after successful profile save.

---

## 12. EVENTS AND LIVE-OPS

Rotating server events (every 15-30 minutes): **Street Takeover** (drift competition at a plaza), **Double Cash Hour**, **Rain Chase** (reduced grip, wet visuals, bigger payouts), **Convoy Run** (everyone delivers to a point, cops swarm), **Midnight Rally**, **Helicopter Hunt** (cops with extra air support), **Car Meet** (social event with car show voting), **Black Friday Garage Sale** (real discounts, no fake timers).

Weekly: new featured car, new quest set, leaderboard reset with prizes. Every 2 weeks: new content (car pack, district event, activity). Every season: a new premium car, new map section or district polish.

Ship an **Event Scheduler** config and **Live Config** (MessagingService/remote config) for no-restart tweaks.

---

## 13. UI/UX AND FIRST 5 MINUTES

### First session script
- **0:00-0:20:** spawn at sunset in the Commuter with a camera sweep over the skyline; huge on-screen prompt: "Drive!"
- **0:20-1:30:** guided drive to a first race marker; a short, easy race with a confident win and a big cash popup.
- **1:30-3:00:** first mini chase: a single patrol car; forced exciting escape via a ramp jump; Escape Bonus popup and music hit.
- **3:00-6:00:** buy the first upgrade; show the dealership with 3 cars the player can almost afford; one-tap **Car Trial** of a Sports car.
- **6:00-12:00:** reach the first new car purchase; show Legend preview and Season Pass.
- **Session end:** daily reward with a real timer.

### Daily and weekly loops
Daily reward calendar (day 7 = a Rare car crate), 3 daily quests (escape from Heat 2, win a race, hit 5 stunt jumps), weekly challenge with an exclusive wrap.

### Controls and accessibility
Mobile on-screen wheel/tilt option, assist toggles (auto-throttle, steering assist, drift assist), reduce-flashing/shake options, colorblind-friendly Heat indicator (shape + color), adjustable UI scale.

---

## 14. DATA MODEL

```lua
type PlayerData = {
  version: number,
  cash: number,
  gems: number,
  level: number,
  xp: number,
  legend: number,
  rep: { street: number, cop: number },
  cars: { [string]: CarInstance },           -- guid-keyed: carId, upgrades, cosmetics, damage, mileage
  garageSlots: number,
  equippedCar: string?,
  cosmeticsOwned: { [string]: boolean },
  district unlocks: { [string]: boolean },
  records: { topSpeed: number, longestChase: number, bestDrift: number, escapes: number, busts: number },
  collectibles: { [string]: boolean },
  parts: { [string]: number },
  boosts: { [string]: number },              -- name -> expiry timestamp
  passesGranted: { [string]: boolean },
  receiptsProcessed: { [string]: boolean },
  seasonProgress: { xp: number, claimed: { number } },
  settings: { [string]: any },
  lastSave: number,
  lastSeen: number,
}
```

---

## 15. SECURITY AND ANTI-EXPLOIT

- Remotes: one validated gateway per feature, with type, range and rate-limit checks. Never trust client-sent cash, car ids, prices or reward claims.
- **Vehicle exploits:** validate speed against the car's max (plus tolerance for ramps/nitro), teleport distances and altitude; reject fly/noclip patterns; detect position desync; reset or impound violators.
- Rewards (escape, race, delivery) are computed from **server-observed** events (heat state, checkpoints visited in order and time bounds), not client claims.
- Car ownership changes are single transactions; a car exists in exactly one place.
- Trading (phase 3, optional): two-step confirmation, value warning, logs, account-age gating.
- Receipts idempotent and stored; grant only after save.
- Child safety: default chat filtering, filtered plate text and wrap names, no off-platform links, no manipulative prompts.

---

## 16. PERFORMANCE

- Target 60 FPS on mid phones, stable 30 on low-end. 24-32 players per server (test density; reduce if needed).
- **Streaming:** StreamingEnabled with `StreamingTargetRadius` tuned for driving speed; load ahead in travel direction; LOD for buildings.
- **Traffic and cops:** pooled NPC cars, hard caps, simplified physics for NPCs (kinematic path following), disable lights and audio beyond distance.
- **Particles and decals:** pooled, capped; skid marks fade and recycle.
- **Cars:** hero cars at full detail only for nearby players; others use lower LOD meshes and fewer lights.
- Profile with MicroProfiler each phase; document the top costs and fixes.

---

## 17. ANALYTICS AND TARGETS

Use Roblox `AnalyticsService` custom events for funnel steps (first drive, first race win, first chase, first escape, first car purchase, first Legend), economy flows and purchases. Track D1/D7/D30, session length, chases per session, first-purchase time, conversion, ARPPU, and top cars by usage and by purchase. Build a permission-gated admin panel for events, prices and bans.

Targets (hypotheses to test): D1 above 30%, average session above 25 minutes, first chase within 3 minutes, first purchase within 2 sessions, over 60% of players complete the first escape.

---

## 18. BUILD PLAN (VERTICAL SLICE FIRST)

- **Phase 0 (week 1): Vertical slice.** One district, 3 cars (Commuter, Hauler, one Sports), full lighting/post-processing, finished driving feel, 1 cop type, Heat 1-2, 1 race. It must pass the quality gates in 3.8 before anything else is built. If it looks or feels bad here, fix it here.
- **Phase 1 (weeks 2-3): Core loop.** DataService, garage, dealer, upgrades, 8 cars, 3 districts, activities (races, delivery), economy, UI kit, tutorial.
- **Phase 2 (weeks 4-5): The chase.** Full Heat 1-5, all cop units, hideouts, busted/escape, helicopters, roadblocks, Racers vs Cops team mode.
- **Phase 3 (weeks 6-7): Depth.** Legend with 15 unlocks, cosmetics and wrap editor, remaining districts, 25 more cars, drift zones, stunt jumps, collectibles.
- **Phase 4 (weeks 8-9): Monetization.** All passes, products, Car Trial, receipts, shop UI, starter pack, season pass, analytics.
- **Phase 5 (weeks 10-11): Live-ops.** EventService with 6 events, codes, daily rewards, leaderboards, performance and audio pass.
- **Phase 6: Soft launch** with 50-100 players, tune, then creator seeding (short-form clips of chases) and a 2-week update cadence.

---

## 19. DELIVERABLES REQUIRED FROM YOU

For each phase:
1. The folder/file tree changes.
2. Complete Luau code for every service and controller touched (strict typing, commented where non-obvious).
3. Fully populated Config modules with real values (no placeholders): 40 cars with all stats and prices, upgrade tables, cosmetics lists, Heat tables, police unit definitions, the Legend table to 50, products with `TODO_ID` placeholders for Roblox IDs.
4. An **Asset Manifest**: every model, texture, sound and UI asset needed, with triangle budgets, naming and where each is used, plus what the human must build/source (cars, city kits, audio) and exact steps to import and configure them.
5. A **Studio checklist**: lighting values (section 3.2), post-processing, attributes/tags, CollectionService tags, UI frame names, audio mixer groups.
6. Tests for economy formulas, heat/busted logic and receipt handling.
7. A short risk list (exploits, balance, performance, visual quality) with mitigations.

If unsure about a Roblox API or policy detail, say so and propose the safest option instead of guessing. Do not hand back vague outlines or "default Roblox look." **Start with Phase 0 now:** the file tree, the lighting setup script, the vehicle controller, a basic car spawn/garage, one cop AI and the HUD, in full, plus the asset manifest for the vertical slice.
