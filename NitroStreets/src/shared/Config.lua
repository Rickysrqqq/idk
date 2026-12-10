-- Config.lua  (ReplicatedStorage.Shared.Config)
-- Every tunable number in the game lives here: cars, upgrades, prices, products.
-- All cars are ORIGINAL fictional designs (no real brands).

local Config = {}

Config.GameName = "Nitro Streets"
Config.StartCash = 3000

-- In Roblox Studio, items with id = 0 can be "bought" for free so you can test the flow.
-- Live servers always require a real id and a real Robux purchase.
Config.TestPurchasesInStudio = true

-- Optional: put a looping engine sound asset here, e.g. "rbxassetid://123456". Empty = silent.
Config.EngineSoundId = ""

---------------------------------------------------------------------
-- Legend (rebirth): resets cash + upgrades, keeps cars + cosmetics, gives permanent bonus.
---------------------------------------------------------------------
Config.MaxLegend = 50
Config.LegendBonusPerLevel = 0.25 -- +25% cash per Legend level
Config.LegendBaseCost = 120000
Config.LegendGrowth = 2.4
function Config.LegendCost(level)
	return math.floor(Config.LegendBaseCost * Config.LegendGrowth ^ level)
end

-- What each Legend level unlocks (shown in the Legend tab and enforced by car.legend)
Config.LegendUnlocks = {
	[1] = "Falcon RS (sports car) in the dealership, +1 nitro tank",
	[2] = "Bonus +25% cash, Escape rewards x1.1",
	[3] = "Apex Zero (supercar) in the dealership",
	[4] = "Heat decays 15% faster",
	[5] = "Exclusive Legend paint colors",
	[6] = "Solaris (hypercar) in the dealership",
	[8] = "Escape rewards x1.25",
	[10] = "Spectre (exclusive) in the dealership",
	[15] = "Neon Legend crown over your car",
	[25] = "Golden everything",
	[50] = "Street Legend title",
}

---------------------------------------------------------------------
-- Paint colors (free) + Legend colors
---------------------------------------------------------------------
Config.Paints = {
	{ name = "Racing Red", color = Color3.fromRGB(214, 40, 52), legend = 0 },
	{ name = "Ocean Blue", color = Color3.fromRGB(32, 110, 230), legend = 0 },
	{ name = "Lime Rush", color = Color3.fromRGB(120, 220, 40), legend = 0 },
	{ name = "Sunset Orange", color = Color3.fromRGB(255, 120, 20), legend = 0 },
	{ name = "Midnight", color = Color3.fromRGB(24, 26, 36), legend = 0 },
	{ name = "Pearl White", color = Color3.fromRGB(235, 238, 245), legend = 0 },
	{ name = "Hot Pink", color = Color3.fromRGB(255, 60, 160), legend = 0 },
	{ name = "Gunmetal", color = Color3.fromRGB(88, 94, 108), legend = 0 },
	{ name = "Gold Rush", color = Color3.fromRGB(255, 196, 46), legend = 5 },
	{ name = "Toxic Purple", color = Color3.fromRGB(150, 70, 255), legend = 5 },
}

---------------------------------------------------------------------
-- Cars. Speeds are in studs/second (HUD shows MPH = studs * 0.625).
---------------------------------------------------------------------
Config.Cars = {
	{
		id = "commuter", name = "Commuter", class = "Starter", price = 0, legend = 0,
		top = 150, accel = 48, brake = 150, turn = 2.3, grip = 7, nitro = 3,
		color = Color3.fromRGB(190, 200, 212),
		body = { type = "sedan", wid = 6.4, h = 1.9, len = 14, wr = 1.2, wb = 8.6, cabLen = 7, cabH = 3.1, cabZ = 1.2 },
	},
	{
		id = "hauler", name = "Hauler", class = "Starter", price = 0, legend = 0,
		top = 135, accel = 42, brake = 140, turn = 2.0, grip = 7, nitro = 3,
		color = Color3.fromRGB(214, 150, 40),
		body = { type = "truck", wid = 7.2, h = 2.3, len = 17, wr = 1.5, wb = 10.5, cabLen = 5.5, cabH = 3.5, cabZ = -3.6 },
	},
	{
		id = "pixie", name = "Pixie", class = "Compact", price = 6500, legend = 0,
		top = 172, accel = 58, brake = 150, turn = 2.5, grip = 7.5, nitro = 3.2,
		color = Color3.fromRGB(255, 120, 190),
		body = { type = "sedan", wid = 5.8, h = 1.8, len = 11.5, wr = 1.1, wb = 7.2, cabLen = 6.4, cabH = 3.1, cabZ = 0.6 },
	},
	{
		id = "bruiser", name = "Bruiser", class = "Muscle", price = 24000, legend = 0,
		top = 215, accel = 72, brake = 160, turn = 2.2, grip = 6, nitro = 3.5,
		color = Color3.fromRGB(230, 70, 30),
		body = { type = "muscle", wid = 7.0, h = 1.9, len = 15.5, wr = 1.25, wb = 9.4, cabLen = 6, cabH = 3.0, cabZ = 2.2, stripe = true },
	},
	{
		id = "falcon", name = "Falcon RS", class = "Sports", price = 62000, legend = 1,
		top = 258, accel = 90, brake = 175, turn = 2.5, grip = 8, nitro = 4,
		color = Color3.fromRGB(30, 130, 240),
		body = { type = "sports", wid = 6.8, h = 1.6, len = 14.5, wr = 1.2, wb = 9, cabLen = 6, cabH = 2.9, cabZ = 1.0, spoiler = true },
	},
	{
		id = "apex", name = "Apex Zero", class = "Super", price = 160000, legend = 3,
		top = 308, accel = 112, brake = 190, turn = 2.6, grip = 8.5, nitro = 4.5,
		color = Color3.fromRGB(250, 200, 20),
		body = { type = "super", wid = 7.2, h = 1.5, len = 15, wr = 1.2, wb = 9.2, cabLen = 5.5, cabH = 2.8, cabZ = 0.8, spoiler = true, neon = Color3.fromRGB(0, 220, 255) },
	},
	{
		id = "solaris", name = "Solaris", class = "Hyper", price = 420000, legend = 6,
		top = 348, accel = 138, brake = 205, turn = 2.7, grip = 9, nitro = 5,
		color = Color3.fromRGB(250, 250, 255),
		body = { type = "super", wid = 7.4, h = 1.4, len = 15.6, wr = 1.2, wb = 9.6, cabLen = 5.2, cabH = 2.8, cabZ = 0.6, spoiler = true, neon = Color3.fromRGB(255, 60, 200) },
	},
	{
		id = "spectre", name = "Spectre", class = "Exclusive", price = 1500000, legend = 10,
		robuxProduct = "Car_Spectre",
		top = 375, accel = 155, brake = 215, turn = 2.8, grip = 9.5, nitro = 6,
		color = Color3.fromRGB(18, 18, 26),
		body = { type = "super", wid = 7.6, h = 1.4, len = 16, wr = 1.25, wb = 10, cabLen = 5.2, cabH = 2.8, cabZ = 0.6, spoiler = true, neon = Color3.fromRGB(150, 70, 255), underglow = true },
	},
}
Config.CarById = {}
for _, c in ipairs(Config.Cars) do
	Config.CarById[c.id] = c
end

-- Police car definition (not purchasable). Stats are scaled by Heat at spawn time.
Config.PoliceCar = {
	id = "police", name = "Patrol", class = "Police", price = 0, legend = 0,
	top = 190, accel = 66, brake = 170, turn = 2.5, grip = 7.5, nitro = 0,
	color = Color3.fromRGB(16, 18, 26),
	body = { type = "sedan", wid = 6.6, h = 1.9, len = 14.5, wr = 1.2, wb = 9, cabLen = 7, cabH = 3.1, cabZ = 1.0, police = true },
}

---------------------------------------------------------------------
-- Upgrades (per car, 5 levels each)
---------------------------------------------------------------------
Config.MaxUpgrade = 5
Config.UpgradeKinds = {
	engine = { name = "Engine", desc = "+7% top speed & acceleration per level" },
	tires = { name = "Tires", desc = "+8% grip, +4% steering per level" },
	nitro = { name = "Nitro Tank", desc = "+20% nitro capacity per level" },
}
function Config.UpgradeCost(car, kind, level)
	local base = math.max(900, car.price * 0.09)
	if kind == "nitro" then
		base = base * 0.8
	end
	return math.floor(base * (level + 1))
end

function Config.ComputeStats(car, up, nitroMasterPass)
	up = up or {}
	local e, t, n = up.engine or 0, up.tires or 0, up.nitro or 0
	return {
		top = car.top * (1 + 0.07 * e),
		accel = car.accel * (1 + 0.07 * e),
		brake = car.brake or 150,
		turn = car.turn * (1 + 0.04 * t),
		grip = car.grip * (1 + 0.08 * t),
		nitro = car.nitro * (1 + 0.2 * n) * (nitroMasterPass and 1.3 or 1),
		nitroRegen = 0.12,
	}
end

---------------------------------------------------------------------
-- Heat / police
---------------------------------------------------------------------
Config.Heat = {
	StarThresholds = { 10, 30, 50, 70, 90 }, -- heat points needed for stars 1..5
	MaxCopsByStars = { 2, 3, 5, 7, 9 },
	SpeedingThreshold = 105,   -- studs/s (about 65 mph)
	SeeDistance = 95,
	GainPerSecondSeen = 13,
	RamGain = 20,
	CameraGain = 32,
	SpeedCameraLimit = 130,
	EscapeSeconds = 14,        -- stay unseen this long to escape
	BustDistance = 18,
	BustSpeed = 32,
	BustSeconds = 2.5,
	EscapeBase = 420,          -- escape reward = base * stars^1.5 * (1 + chaseSeconds/45)
	FineMaxFraction = 0.10,
}

---------------------------------------------------------------------
-- Monetization. Create these in the Creator Dashboard and paste the numeric ids here.
-- id = 0 means "not set up yet" (the shop shows it, Studio can test it, live servers hide it).
---------------------------------------------------------------------
Config.Passes = {
	DoubleCash = { id = 0, name = "2x Cash", price = 499, desc = "Permanent double cash from everything you do." },
	VIP = { id = 0, name = "VIP", price = 699, desc = "x1.25 cash, VIP gold name tag, exclusive paint." },
	NitroMaster = { id = 0, name = "Nitro Master", price = 349, desc = "+30% nitro capacity on every car." },
	GarageKing = { id = 0, name = "Escape Artist", price = 449, desc = "Escape rewards x1.5 and heat decays 25% faster." },
}

Config.Products = {
	Cash15 = { id = 0, name = "Cash Pack S", price = 49, kind = "cash", minutes = 15, floor = 6000, desc = "About 15 minutes of income." },
	Cash60 = { id = 0, name = "Cash Pack M", price = 149, kind = "cash", minutes = 60, floor = 28000, desc = "About 1 hour of income." },
	Cash240 = { id = 0, name = "Cash Pack L", price = 499, kind = "cash", minutes = 240, floor = 120000, desc = "About 4 hours of income." },
	Boost30 = { id = 0, name = "2x Cash Boost (30 min)", price = 79, kind = "boost", minutes = 30, desc = "Double cash for 30 minutes (stacks)." },
	Boost120 = { id = 0, name = "2x Cash Boost (2 hr)", price = 199, kind = "boost", minutes = 120, desc = "Double cash for 2 hours (stacks)." },
	HeatReducer = { id = 0, name = "Lose The Cops", price = 49, kind = "heat", desc = "Instantly clear all heat and cops." },
	Car_Spectre = { id = 0, name = "Spectre (Exclusive)", price = 1499, kind = "car", carId = "spectre", desc = "The ultimate hypercar. Skip the grind." },
}
Config.ProductOrder = { "Cash15", "Cash60", "Cash240", "Boost30", "Boost120", "HeatReducer", "Car_Spectre" }
Config.PassOrder = { "DoubleCash", "VIP", "NitroMaster", "GarageKing" }

function Config.CashMultiplier(legend, hasDouble, hasVip, boostActive)
	local m = 1 + Config.LegendBonusPerLevel * (legend or 0)
	if hasDouble then m = m * 2 end
	if hasVip then m = m * 1.25 end
	if boostActive then m = m * 2 end
	return m
end

---------------------------------------------------------------------
-- Jobs (delivery runs)
---------------------------------------------------------------------
Config.Jobs = {
	MinDistance = 380,
	BaseReward = 160,
	PerStud = 1.15,
	HotMultiplier = 2.6,
	HotChance = 0.35,
	HotStartHeat = 32,
	CompleteRadius = 20,
}

return Config
