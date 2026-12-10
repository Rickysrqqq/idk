-- GarageService.lua: owns each player's car model, buying, equipping, upgrades, paint, Legend (rebirth).
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Net = require(Shared:WaitForChild("Net"))

local DataService = require(script.Parent:WaitForChild("DataService"))
local Economy = require(script.Parent:WaitForChild("EconomyService"))
local CarBuilder = require(script.Parent:WaitForChild("CarBuilder"))
local WorldGen = require(script.Parent:WaitForChild("WorldGen"))
local Actions = require(script.Parent:WaitForChild("Actions"))

local Notify = Net.Get("Notify")

local GarageService = {}
local cars = {} -- [player] = model

function GarageService.GetCar(player)
	local m = cars[player]
	if m and m.Parent then
		return m
	end
	return nil
end

local function paintColor(data)
	local p = Config.Paints[data.paintIndex] or Config.Paints[1]
	return p.color
end

local function statsFor(player, data, def)
	return Config.ComputeStats(def, data.upgrades[def.id], player:GetAttribute("Pass_NitroMaster"))
end

function GarageService.RefreshStats(player)
	local m = GarageService.GetCar(player)
	local data = DataService.Get(player)
	if not m or not data then return end
	local def = Config.CarById[m:GetAttribute("CarId")]
	if not def then return end
	local s = statsFor(player, data, def)
	m:SetAttribute("Top", s.top)
	m:SetAttribute("Accel", s.accel)
	m:SetAttribute("Brake", s.brake)
	m:SetAttribute("Turn", s.turn)
	m:SetAttribute("Grip", s.grip)
	m:SetAttribute("NitroMax", s.nitro)
end

local function getHumanoid(player)
	local ch = player.Character
	return ch and ch:FindFirstChildOfClass("Humanoid"), ch and ch:FindFirstChild("HumanoidRootPart")
end

function GarageService.RemoveCar(player)
	local m = cars[player]
	if m then
		m:Destroy()
	end
	cars[player] = nil
end

-- cf: where to place (position on road); seat: put the player in the car
function GarageService.SpawnCar(player, pos, dir, seat)
	local data = DataService.Get(player)
	if not data then return end
	GarageService.RemoveCar(player)
	local def = Config.CarById[data.equipped] or Config.CarById.commuter
	local model = CarBuilder.Build(def, {
		color = paintColor(data),
		stats = statsFor(player, data, def),
		ownerId = player.UserId,
	})
	model.Name = "Car_" .. player.UserId
	pos = pos or WorldGen.SpawnCFrame.Position
	dir = dir or Vector3.new(0, 0, -1)
	local hover = model:GetAttribute("Hover")
	local p = Vector3.new(pos.X, hover + 1.0, pos.Z)
	model:PivotTo(CFrame.lookAt(p, p + Vector3.new(dir.X, 0, dir.Z)))
	model.Parent = workspace:FindFirstChild("Cars") or workspace
	cars[player] = model
	pcall(function()
		model.PrimaryPart:SetNetworkOwner(player)
	end)
	if seat then
		local hum = getHumanoid(player)
		local seatPart = model:FindFirstChild("DriverSeat")
		if hum and seatPart then
			task.defer(function()
				if seatPart.Parent then
					seatPart:Sit(hum)
				end
			end)
		end
	end
	return model
end

local function state(player)
	local d = DataService.Get(player)
	if not d then return { ok = false } end
	return {
		ok = true,
		cash = d.cash,
		cars = d.cars,
		equipped = d.equipped,
		upgrades = d.upgrades,
		paintIndex = d.paintIndex,
		legend = d.legend,
		legendCost = Config.LegendCost(d.legend),
		boostUntil = d.boostUntil,
		now = os.time(),
		stats = d.stats,
		persistent = DataService.Persistent,
		studio = game:GetService("RunService"):IsStudio(),
		incomePerMinute = Economy.IncomePerMinute(player),
	}
end
GarageService.State = state

function GarageService.Init()
	Actions.Register("GetState", function(player)
		return state(player)
	end)

	Actions.Register("Buy", function(player, carId)
		local d = DataService.Get(player)
		local def = Config.CarById[carId]
		if not d or not def then return { ok = false, err = "Unknown car" } end
		if d.cars[carId] then return { ok = false, err = "Already owned" } end
		if d.legend < def.legend then return { ok = false, err = "Requires Legend " .. def.legend } end
		if not Economy.Spend(player, def.price) then return { ok = false, err = "Not enough cash" } end
		d.cars[carId] = true
		d.equipped = carId
		Economy.Sync(player)
		GarageService.SpawnCar(player, GarageService.CarPosition(player), GarageService.CarDir(player), true)
		Notify:FireClient(player, "banner", "NEW CAR", def.name)
		return { ok = true }
	end)

	Actions.Register("Equip", function(player, carId)
		local d = DataService.Get(player)
		if not d or not d.cars[carId] then return { ok = false, err = "Not owned" } end
		d.equipped = carId
		Economy.Sync(player)
		GarageService.SpawnCar(player, GarageService.CarPosition(player), GarageService.CarDir(player), true)
		return { ok = true }
	end)

	Actions.Register("Upgrade", function(player, carId, kind)
		local d = DataService.Get(player)
		local def = Config.CarById[carId]
		if not d or not def or not d.cars[carId] or not Config.UpgradeKinds[kind] then return { ok = false, err = "Invalid" } end
		d.upgrades[carId] = d.upgrades[carId] or {}
		local lvl = d.upgrades[carId][kind] or 0
		if lvl >= Config.MaxUpgrade then return { ok = false, err = "Maxed" } end
		if not Economy.Spend(player, Config.UpgradeCost(def, kind, lvl)) then return { ok = false, err = "Not enough cash" } end
		d.upgrades[carId][kind] = lvl + 1
		Economy.Sync(player)
		GarageService.RefreshStats(player)
		return { ok = true }
	end)

	Actions.Register("Paint", function(player, idx)
		local d = DataService.Get(player)
		local p = Config.Paints[idx]
		if not d or not p then return { ok = false } end
		if p.legend > d.legend then return { ok = false, err = "Requires Legend " .. p.legend } end
		d.paintIndex = idx
		local m = GarageService.GetCar(player)
		if m then
			for _, n in ipairs({ "Chassis", "Roof", "Hood", "BedFloor", "BedL", "BedR", "Tailgate", "BedFront" }) do
				local part = m:FindFirstChild(n)
				if part then part.Color = p.color end
			end
		end
		return { ok = true }
	end)

	Actions.Register("Legend", function(player)
		local d = DataService.Get(player)
		if not d then return { ok = false } end
		if d.legend >= Config.MaxLegend then return { ok = false, err = "Max Legend" } end
		local cost = Config.LegendCost(d.legend)
		if d.cash < cost then return { ok = false, err = "Need $" .. cost } end
		d.legend += 1
		d.cash = Config.StartCash
		d.upgrades = {}
		Economy.Sync(player)
		GarageService.RefreshStats(player)
		Notify:FireClient(player, "banner", "LEGEND " .. d.legend, Config.LegendUnlocks[d.legend] or "Permanent cash bonus increased!")
		return { ok = true }
	end)

	Actions.Register("ExitCar", function(player)
		local hum = getHumanoid(player)
		if hum and hum.SeatPart then
			hum.Sit = false
			hum.Jump = true
		end
		return { ok = true }
	end)

	Actions.Register("EnterCar", function(player)
		local hum, root = getHumanoid(player)
		local m = GarageService.GetCar(player)
		if not hum or not root or not m then return { ok = false } end
		if (m.PrimaryPart.Position - root.Position).Magnitude > 45 then return { ok = false, err = "Too far from your car" } end
		local seat = m:FindFirstChild("DriverSeat")
		if seat then seat:Sit(hum) end
		return { ok = true }
	end)

	Actions.Register("ResetCar", function(player)
		local m = GarageService.GetCar(player)
		local hum, root = getHumanoid(player)
		local origin = (m and m.PrimaryPart.Position) or (root and root.Position) or Vector3.zero
		local pos, dir = WorldGen.NearestRoadPoint(origin)
		GarageService.SpawnCar(player, pos, dir, true)
		return { ok = true }
	end)

	local function onChar(player, char)
		-- put every character part in the Characters collision group (no body-blocking, ray-transparent)
		local function setGroup(d)
			if d:IsA("BasePart") then d.CollisionGroup = "Characters" end
		end
		for _, d in ipairs(char:GetDescendants()) do setGroup(d) end
		char.DescendantAdded:Connect(setGroup)
		local hum = char:WaitForChild("Humanoid", 10)
		if hum then
			hum.Died:Connect(function() end)
		end
		task.wait(0.6)
		if player.Parent and DataService.Get(player) then
			local pos, dir
			pos, dir = WorldGen.SpawnCFrame.Position, Vector3.new(0, 0, -1)
			GarageService.SpawnCar(player, pos, dir, true)
		end
	end

	Players.PlayerAdded:Connect(function(player)
		player.CharacterAdded:Connect(function(c) onChar(player, c) end)
	end)
	for _, p in ipairs(Players:GetPlayers()) do
		p.CharacterAdded:Connect(function(c) onChar(p, c) end)
	end
	Players.PlayerRemoving:Connect(function(player)
		GarageService.RemoveCar(player)
	end)
end

function GarageService.CarPosition(player)
	local m = GarageService.GetCar(player)
	if m and m.PrimaryPart then
		return m.PrimaryPart.Position
	end
	return WorldGen.SpawnCFrame.Position
end

function GarageService.CarDir(player)
	local m = GarageService.GetCar(player)
	if m and m.PrimaryPart then
		local l = m.PrimaryPart.CFrame.LookVector
		return Vector3.new(l.X, 0, l.Z)
	end
	return Vector3.new(0, 0, -1)
end

return GarageService
