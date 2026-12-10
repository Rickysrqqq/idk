-- HeatService.lua: wanted level, spotting, speed cameras, BUSTED and ESCAPED.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Net = require(Shared:WaitForChild("Net"))

local DataService = require(script.Parent:WaitForChild("DataService"))
local Economy = require(script.Parent:WaitForChild("EconomyService"))
local PoliceService = require(script.Parent:WaitForChild("PoliceService"))
local WorldGen = require(script.Parent:WaitForChild("WorldGen"))
local Actions = require(script.Parent:WaitForChild("Actions"))

local Notify = Net.Get("Notify")
local H = Config.Heat

local HeatService = {}
local st = {} -- per player state
local garage

local function G()
	if not garage then
		garage = require(script.Parent:WaitForChild("GarageService"))
	end
	return garage
end

local function starsFor(points)
	local s = 0
	for i, th in ipairs(H.StarThresholds) do
		if points >= th then s = i end
	end
	return s
end

local function publish(player, s)
	player:SetAttribute("HeatPoints", math.floor(s.points))
	player:SetAttribute("HeatStars", s.stars)
	player:SetAttribute("Unseen", s.unseen)
	player:SetAttribute("Bust", s.bust)
end

local function get(player)
	if not st[player] then
		st[player] = { points = 0, stars = 0, unseen = 0, bust = 0, chaseTime = 0, camCooldown = {} }
	end
	return st[player]
end

function HeatService.AddHeat(player, amount)
	local s = get(player)
	local before = s.stars
	s.points = math.clamp(s.points + amount, 0, 100)
	s.stars = starsFor(s.points)
	s.unseen = 0
	if before == 0 and s.stars > 0 then
		Notify:FireClient(player, "banner", "WANTED", "Cops are after you! Lose them to cash out.")
	end
	publish(player, s)
end

function HeatService.Clear(player)
	local s = get(player)
	s.points, s.stars, s.unseen, s.bust, s.chaseTime = 0, 0, 0, 0, 0
	PoliceService.Release(player)
	publish(player, s)
end

local function escaped(player, s)
	local d = DataService.Get(player)
	if not d then return end
	local stars = math.max(1, s.stars)
	local reward = H.EscapeBase * stars ^ 1.5 * (1 + s.chaseTime / 45)
	if d.legend >= 8 then reward *= 1.25 elseif d.legend >= 2 then reward *= 1.1 end
	if player:GetAttribute("Pass_GarageKing") then reward *= 1.5 end
	d.stats.escapes += 1
	local amt = Economy.Pay(player, reward, "ESCAPED")
	Notify:FireClient(player, "banner", "ESCAPED!", "+$" .. amt)
	HeatService.Clear(player)
end

local function busted(player, s)
	local d = DataService.Get(player)
	if not d then return end
	local fine = math.min(math.floor(d.cash * H.FineMaxFraction), 1500 + 700 * math.max(1, s.stars))
	d.cash = math.max(0, d.cash - fine)
	d.stats.busts += 1
	Economy.Sync(player)
	Notify:FireClient(player, "banner", "BUSTED", "Fined $" .. fine)
	HeatService.Clear(player)
	-- send them back to a safe road spot
	local car = G().GetCar(player)
	local pos, dir = WorldGen.NearestRoadPoint(WorldGen.RandomIntersection())
	G().SpawnCar(player, pos, dir, true)
end

local function hasLOS(cop, target)
	local a = cop.chassis.Position + Vector3.new(0, 2, 0)
	local b = target.Position + Vector3.new(0, 2, 0)
	return workspace:Raycast(a, b - a, cop.phys.rayParams) == nil
end

function HeatService.Init()
	PoliceService.OnRam = function(player, cop)
		local s = get(player)
		if cop.mode == "roam" then
			cop.mode = "chase"
			cop.target = player
		end
		HeatService.AddHeat(player, H.RamGain)
	end

	Actions.Register("HeatReducer", function(player)
		HeatService.Clear(player)
		return { ok = true }
	end)

	Players.PlayerRemoving:Connect(function(p)
		PoliceService.Release(p)
		st[p] = nil
	end)

	local acc = 0
	local spawnTimer = {}
	game:GetService("RunService").Heartbeat:Connect(function(dt)
		acc += dt
		if acc < 0.2 then return end
		local step = acc
		acc = 0
		for _, player in ipairs(Players:GetPlayers()) do
			local d = DataService.Get(player)
			local car = G().GetCar(player)
			if d and car and car.PrimaryPart then
				local s = get(player)
				local ch = car.PrimaryPart
				local vel = ch.AssemblyLinearVelocity
				local speed = vel.Magnitude
				local seated = car:FindFirstChild("DriverSeat") and car.DriverSeat.Occupant ~= nil
				d.stats.topSpeed = math.max(d.stats.topSpeed, speed)

				local seen, speeding = false, speed > H.SpeedingThreshold
				local nearestChaser, nearestDist = nil, math.huge
				if seated then
					for _, cop in ipairs(PoliceService.Cops) do
						local dist = (cop.chassis.Position - ch.Position).Magnitude
						if cop.mode == "chase" and cop.target == player then
							if dist < 140 then seen = true end
							if dist < nearestDist then nearestChaser, nearestDist = cop, dist end
						elseif dist < H.SeeDistance and hasLOS(cop, ch) then
							seen = true
							if speeding and cop.mode == "roam" then
								cop.mode = "chase"
								cop.target = player
								cop.wp = nil
							end
						end
					end

					-- speed cameras
					for i, camPos in ipairs(WorldGen.Cameras or {}) do
						local flat = Vector3.new(ch.Position.X - camPos.X, 0, ch.Position.Z - camPos.Z).Magnitude
						local cd = s.camCooldown[i]
						if flat < 22 and speed > H.SpeedCameraLimit and (not cd or os.clock() - cd > 10) then
							s.camCooldown[i] = os.clock()
							Notify:FireClient(player, "banner", "SPEED CAMERA!", "Flashed at " .. math.floor(speed * 0.625) .. " MPH")
							HeatService.AddHeat(player, H.CameraGain)
						end
					end
				end

				if seen and speeding then
					HeatService.AddHeat(player, H.GainPerSecondSeen * step)
				end

				if s.stars > 0 then
					s.chaseTime += step
					local decay = 1
					if d.legend >= 4 then decay += 0.15 end
					if player:GetAttribute("Pass_GarageKing") then decay += 0.25 end
					if seen then
						s.unseen = 0
					else
						s.unseen += step * decay
						s.points = math.max(0, s.points - 3 * step * decay)
						s.stars = math.max(starsFor(s.points), 1)
					end
					-- keep the right number of chasers alive
					local want = H.MaxCopsByStars[s.stars] or 2
					local have = PoliceService.CountChasing(player)
					spawnTimer[player] = (spawnTimer[player] or 0) + step
					if have < want and spawnTimer[player] > 1.0 then
						spawnTimer[player] = 0
						-- convert a nearby roaming cop first, otherwise spawn one ahead/around the player
						local converted = false
						for _, cop in ipairs(PoliceService.Cops) do
							if cop.mode == "roam" and (cop.chassis.Position - ch.Position).Magnitude < 260 then
								cop.mode, cop.target = "chase", player
								converted = true
								break
							end
						end
						if not converted then
							for _ = 1, 8 do
								local pos, dir = WorldGen.RandomRoadPoint()
								local dd = (pos - ch.Position).Magnitude
								if dd > 130 and dd < 330 then
									local def = Config.CarById[d.equipped]
									PoliceService.Spawn("chase", player, pos, dir, s.stars, def and def.top, def and def.accel)
									break
								end
							end
						end
					end

					-- busted?
					if seated and nearestChaser and nearestDist < H.BustDistance and speed < H.BustSpeed then
						s.bust = math.min(1, s.bust + step / H.BustSeconds)
					else
						s.bust = math.max(0, s.bust - step * 1.5)
					end
					if s.bust >= 1 then
						busted(player, s)
					elseif s.unseen >= H.EscapeSeconds then
						escaped(player, s)
					else
						publish(player, s)
					end
				else
					s.points = math.max(0, s.points - 4 * step)
					publish(player, s)
				end
			end
		end
	end)
end

return HeatService
