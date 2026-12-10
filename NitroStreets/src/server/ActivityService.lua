-- ActivityService.lua: ways to earn: delivery jobs, drift score, airtime.
-- Rewards are computed on the SERVER from the car's observed physics state.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Net = require(Shared:WaitForChild("Net"))

local DataService = require(script.Parent:WaitForChild("DataService"))
local Economy = require(script.Parent:WaitForChild("EconomyService"))
local WorldGen = require(script.Parent:WaitForChild("WorldGen"))
local HeatService = require(script.Parent:WaitForChild("HeatService"))

local Notify = Net.Get("Notify")
local J = Config.Jobs

local ActivityService = {}
local garage
local function G()
	if not garage then garage = require(script.Parent:WaitForChild("GarageService")) end
	return garage
end

local jobs = {}
local act = {}

local function newJob(player, from)
	local pos
	for _ = 1, 12 do
		local c = WorldGen.RandomIntersection()
		if (c - from).Magnitude > J.MinDistance then pos = c break end
	end
	pos = pos or WorldGen.RandomIntersection()
	local dist = (pos - from).Magnitude
	local hot = math.random() < J.HotChance
	local reward = J.BaseReward + dist * J.PerStud
	if hot then reward *= J.HotMultiplier end
	local time = hot and (dist / 105 + 20) or (dist / 80 + 28)
	jobs[player] = { pos = pos, hot = hot, reward = math.floor(reward), expires = workspace:GetServerTimeNow() + time }
	player:SetAttribute("JobPos", Vector3.new(pos.X, 0, pos.Z))
	player:SetAttribute("JobHot", hot)
	player:SetAttribute("JobReward", math.floor(reward))
	player:SetAttribute("JobExpires", jobs[player].expires)
	if hot then
		HeatService.AddHeat(player, J.HotStartHeat)
		Notify:FireClient(player, "banner", "HOT DELIVERY", "Cops are on you. Pays x" .. J.HotMultiplier)
	end
end

function ActivityService.Init()
	Players.PlayerRemoving:Connect(function(p)
		jobs[p] = nil
		act[p] = nil
	end)

	task.spawn(function()
		while true do
			task.wait(0.25)
			local now = workspace:GetServerTimeNow()
			for _, player in ipairs(Players:GetPlayers()) do
				local d = DataService.Get(player)
				local car = G().GetCar(player)
				if d and car and car.PrimaryPart then
					d.stats.playSeconds += 0.25
					local ch = car.PrimaryPart
					local seat = car:FindFirstChild("DriverSeat")
					local seated = seat and seat.Occupant ~= nil

					-- JOB
					local job = jobs[player]
					if not job then
						if seated then newJob(player, ch.Position) end
					else
						local flat = Vector3.new(ch.Position.X - job.pos.X, 0, ch.Position.Z - job.pos.Z).Magnitude
						if flat < J.CompleteRadius and seated then
							d.stats.jobs += 1
							local amt = Economy.Pay(player, job.reward, job.hot and "HOT DELIVERY" or "DELIVERY")
							jobs[player] = nil
							newJob(player, ch.Position)
						elseif now > job.expires then
							Notify:FireClient(player, "banner", "DELIVERY FAILED", "Time ran out")
							jobs[player] = nil
							newJob(player, ch.Position)
						end
					end

					-- DRIFT + AIR
					local a = act[player]
					if not a then
						a = { drift = 0, driftEnd = 0, air = 0, airT = 0 }
						act[player] = a
					end
					local v = ch.AssemblyLinearVelocity
					local cf = ch.CFrame
					local lat = math.abs(v:Dot(cf.RightVector))
					local speed = v.Magnitude
					local drifting = seated and lat > 22 and speed > 55
					if drifting then
						a.drift += 0.25 * (lat * 0.9 + speed * 0.12) * 0.5
						a.driftEnd = 0
					else
						a.driftEnd += 0.25
						if a.drift > 0 and a.driftEnd >= 0.75 then
							if a.drift >= 25 then
								d.stats.bestDrift = math.max(d.stats.bestDrift, a.drift)
								Economy.Pay(player, a.drift, "DRIFT")
							end
							a.drift = 0
						end
					end
					player:SetAttribute("DriftScore", math.floor(a.drift))

					local res = workspace:Raycast(ch.Position, Vector3.new(0, -9, 0), (function()
						local p = RaycastParams.new()
						p.FilterType = Enum.RaycastFilterType.Exclude
						p.FilterDescendantsInstances = { car }
						p.CollisionGroup = "CarRay"
						return p
					end)())
					if not res and seated then
						a.airT += 0.25
					else
						if a.airT >= 0.8 then
							local bonus = a.airT * 240 + speed * 0.4
							d.stats.bestAir = math.max(d.stats.bestAir, a.airT)
							Economy.Pay(player, bonus, string.format("AIRTIME %.1fs", a.airT))
						end
						a.airT = 0
					end
				end
			end
		end
	end)
end

return ActivityService
