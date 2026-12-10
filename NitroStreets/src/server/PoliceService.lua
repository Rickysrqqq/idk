-- PoliceService.lua: cop cars driven by the SAME CarPhysics as players, steered by simple AI.
-- Cops never use weapons: they chase, box in, ram, and block. Everything is non-violent.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local CarPhysics = require(Shared:WaitForChild("CarPhysics"))
local CarBuilder = require(script.Parent:WaitForChild("CarBuilder"))
local WorldGen = require(script.Parent:WaitForChild("WorldGen"))

local PoliceService = {}
PoliceService.Cops = {}
PoliceService.OnRam = nil -- set by HeatService: function(player)

local GarageService -- lazy (avoids circular require)
local function garage()
	if not GarageService then
		GarageService = require(script.Parent:WaitForChild("GarageService"))
	end
	return GarageService
end

local MAX_COPS = 26

local function copStats(stars, refTop, refAccel)
	local top = math.clamp((refTop or 170) * 0.9 + stars * 9, 150, 345)
	local accel = math.clamp((refAccel or 60) * 0.92 + stars * 3, 50, 150)
	return {
		top = top,
		accel = accel,
		brake = 170,
		turn = 2.55,
		grip = 7.8,
		nitro = stars >= 3 and 2.5 or 0,
		nitroRegen = 0.2,
	}
end

function PoliceService.Spawn(mode, targetPlayer, pos, dir, stars, refTop, refAccel)
	if #PoliceService.Cops >= MAX_COPS then
		return nil
	end
	local model = CarBuilder.Build(Config.PoliceCar, { police = true, stats = copStats(stars or 1, refTop, refAccel) })
	model.Name = "Cop"
	local hover = model:GetAttribute("Hover")
	local p = Vector3.new(pos.X, hover + 1, pos.Z)
	model:PivotTo(CFrame.lookAt(p, p + Vector3.new(dir.X, 0, dir.Z)))
	model.Parent = workspace:FindFirstChild("Cars") or workspace
	local chassis = model.PrimaryPart
	pcall(function() chassis:SetNetworkOwner(nil) end)

	local stats = copStats(stars or 1, refTop, refAccel)
	local cop = {
		model = model,
		chassis = chassis,
		phys = CarPhysics.new(model, stats),
		mode = mode,
		target = targetPlayer,
		wp = nil,
		stuck = 0,
		reverseT = 0,
		flank = (math.random() < 0.5 and -1 or 1) * math.random(10, 26),
		born = os.clock(),
		lastRam = {},
	}
	chassis.Touched:Connect(function(other)
		local m = other:FindFirstAncestorOfClass("Model")
		if not m or not m:GetAttribute("OwnerUserId") then return end
		local plr = Players:GetPlayerByUserId(m:GetAttribute("OwnerUserId"))
		if not plr then return end
		local now = os.clock()
		if cop.lastRam[plr] and now - cop.lastRam[plr] < 1.2 then return end
		cop.lastRam[plr] = now
		if PoliceService.OnRam then PoliceService.OnRam(plr, cop) end
	end)
	table.insert(PoliceService.Cops, cop)
	return cop
end

function PoliceService.Remove(cop)
	for i, c in ipairs(PoliceService.Cops) do
		if c == cop then
			table.remove(PoliceService.Cops, i)
			break
		end
	end
	if cop.model then
		cop.model:Destroy()
	end
end

function PoliceService.CountChasing(player)
	local n = 0
	for _, c in ipairs(PoliceService.Cops) do
		if c.mode == "chase" and c.target == player then n += 1 end
	end
	return n
end

-- stop chasing a player (cops go back to patrol; far ones vanish quickly)
function PoliceService.Release(player)
	for _, c in ipairs(PoliceService.Cops) do
		if c.target == player then
			c.mode = "roam"
			c.target = nil
			c.wp = nil
		end
	end
end

local function aiInput(cop, dt)
	local chassis = cop.chassis
	local cf = chassis.CFrame
	local goal
	local cap = math.huge
	local dist = 0
	if cop.mode == "chase" and cop.target then
		local car = garage().GetCar(cop.target)
		if not car or not car.PrimaryPart then
			cop.mode = "roam"
			cop.target = nil
		else
			local tc = car.PrimaryPart
			goal = tc.Position + tc.AssemblyLinearVelocity * 0.45
			dist = (goal - cf.Position).Magnitude
			if dist > 70 then
				goal += tc.CFrame.RightVector * cop.flank
			end
		end
	end
	if not goal then
		if not cop.wp or (cop.wp - cf.Position).Magnitude < 35 then
			cop.wp = WorldGen.RandomRoadPoint()
		end
		goal = cop.wp
		cap = 92
		dist = (goal - cf.Position).Magnitude
	end

	local rel = cf:PointToObjectSpace(goal)
	local angle = math.atan2(rel.X, -rel.Z)
	local steer = math.clamp(angle * 2.4, -1, 1)
	local throttle = 1
	local speed = cop.phys.fwd
	if math.abs(angle) > 1.9 and rel.Magnitude < 70 then
		throttle = -1
		steer = -steer
	elseif math.abs(angle) > 1.0 then
		throttle = 0.55
	end

	-- obstacle avoidance
	local params = cop.phys.rayParams
	local ahead = workspace:Raycast(cf.Position, cf.LookVector * 28, params)
	if ahead and ahead.Normal.Y < 0.6 then
		local lr = workspace:Raycast(cf.Position, (cf.LookVector - cf.RightVector * 0.8).Unit * 26, params)
		local rr = workspace:Raycast(cf.Position, (cf.LookVector + cf.RightVector * 0.8).Unit * 26, params)
		local ld = lr and lr.Distance or 26
		local rd = rr and rr.Distance or 26
		steer = (rd >= ld) and 1 or -1
		throttle = math.min(throttle, 0.5)
	end

	if speed > cap then
		throttle = speed > cap * 1.08 and -0.3 or 0
	end

	if math.abs(speed) < 6 and throttle > 0 then
		cop.stuck += dt
	else
		cop.stuck = math.max(0, cop.stuck - dt)
	end
	if cop.stuck > 1.3 then
		cop.reverseT = 1.1
		cop.stuck = 0
	end
	if cop.reverseT > 0 then
		cop.reverseT -= dt
		throttle = -1
		steer = -steer
	end

	return { throttle = throttle, steer = steer, handbrake = false, nitro = cop.mode == "chase" and dist > 130 }
end

function PoliceService.Init()
	local flashT, flashOn = 0, false
	RunService.Heartbeat:Connect(function(dt)
		flashT += dt
		local toggle = false
		if flashT > 0.14 then
			flashT = 0
			flashOn = not flashOn
			toggle = true
		end
		for i = #PoliceService.Cops, 1, -1 do
			local cop = PoliceService.Cops[i]
			if not cop.model or not cop.model.Parent then
				table.remove(PoliceService.Cops, i)
			else
				-- fell off the world / flipped far away
				if cop.chassis.Position.Y < -50 then
					PoliceService.Remove(cop)
				else
					cop.phys:Step(dt, aiInput(cop, dt))
					if toggle then
						local chasing = cop.mode == "chase"
						for _, d in ipairs(cop.model:GetChildren()) do
							if d:GetAttribute("Siren") then
								local isRed = d.Name == "SirenRed"
								local on = chasing and (isRed == flashOn)
								d.Transparency = on and 0 or (chasing and 0.7 or 0.4)
								local l = d:FindFirstChild("SirenLight")
								if l then l.Enabled = on end
							end
						end
					end
				end
			end
		end
	end)

	-- Keep a few patrol cars roaming (they are what "spots" you)
	task.spawn(function()
		while true do
			task.wait(2)
			local players = Players:GetPlayers()
			if #players > 0 then
				local roamCount = 0
				for _, c in ipairs(PoliceService.Cops) do
					if c.mode == "roam" then roamCount += 1 end
				end
				local want = math.min(5, 2 + #players)
				if roamCount < want then
					local pos, dir = WorldGen.RandomRoadPoint()
					local tooClose = false
					for _, p in ipairs(players) do
						local car = garage().GetCar(p)
						if car and (car.PrimaryPart.Position - pos).Magnitude < 150 then
							tooClose = true
						end
					end
					if not tooClose then
						PoliceService.Spawn("roam", nil, pos, dir, 1)
					end
				end
				-- clean up chasers that lost their target far behind
				for i = #PoliceService.Cops, 1, -1 do
					local c = PoliceService.Cops[i]
					if c.mode == "roam" and os.clock() - c.born > 120 then
						local near = false
						for _, p in ipairs(players) do
							local car = garage().GetCar(p)
							if car and (car.PrimaryPart.Position - c.chassis.Position).Magnitude < 500 then
								near = true
							end
						end
						if not near then
							PoliceService.Remove(c)
						end
					end
				end
			end
		end
	end)
end

return PoliceService
