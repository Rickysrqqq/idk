-- CarPhysics.lua
-- Arcade vehicle model. One instance drives one car model.
-- Used by the owning player's client (smooth, no input lag) and by the server for cop AI.
--
-- The chassis hovers over the road on 4 raycasts, is aligned to the road surface, and we
-- directly set its velocity each frame from forward speed / lateral slip / steering.
-- This is far more stable than a wheel-constraint car and gives tunable "arcade" handling.

local CarPhysics = {}
CarPhysics.__index = CarPhysics

function CarPhysics.new(model, stats)
	local self = setmetatable({}, CarPhysics)
	local chassis = model.PrimaryPart
	self.model = model
	self.chassis = chassis
	self.stats = stats
	self.align = chassis:FindFirstChild("Align")
	self.hover = model:GetAttribute("Hover") or 1.6
	self.halfW = model:GetAttribute("HalfW") or 3
	self.halfL = model:GetAttribute("HalfL") or 5.5

	local look = chassis.CFrame.LookVector
	local flat = Vector3.new(look.X, 0, look.Z)
	self.heading = flat.Magnitude > 0.01 and flat.Unit or Vector3.new(0, 0, -1)
	self.steer = 0
	self.nitro = stats.nitro or 0
	self.nitroOn = false
	self.grounded = false
	self.normal = Vector3.yAxis
	self.drifting = false
	self.slip = 0
	self.speed = 0
	self.fwd = 0

	local p = RaycastParams.new()
	p.FilterType = Enum.RaycastFilterType.Exclude
	p.FilterDescendantsInstances = { model }
	p.CollisionGroup = "CarRay"
	self.rayParams = p
	return self
end

function CarPhysics:AddNitro(amount)
	self.nitro = math.min(self.stats.nitro, self.nitro + amount)
end

function CarPhysics:SetStats(stats)
	self.stats = stats
	self.nitro = math.min(self.nitro, stats.nitro or 0)
end

local function flatten(v)
	return Vector3.new(v.X, 0, v.Z)
end

-- input = { throttle = -1..1, steer = -1..1 (right positive), handbrake = bool, nitro = bool }
function CarPhysics:Step(dt, input)
	local chassis = self.chassis
	if not chassis or not chassis.Parent then
		return
	end
	dt = math.min(dt, 1 / 20)
	local s = self.stats
	local cf = chassis.CFrame
	local hover = self.hover

	-- 1. Ground probe: four corner rays straight down
	local hw, hl = self.halfW, self.halfL
	local o = {
		cf:PointToWorldSpace(Vector3.new(-hw, 0, -hl)),
		cf:PointToWorldSpace(Vector3.new(hw, 0, -hl)),
		cf:PointToWorldSpace(Vector3.new(-hw, 0, hl)),
		cf:PointToWorldSpace(Vector3.new(hw, 0, hl)),
	}
	local hitPos, hitCount, distSum = {}, 0, 0
	for i = 1, 4 do
		local r = workspace:Raycast(o[i], Vector3.new(0, -hover * 3, 0), self.rayParams)
		if r then
			hitPos[i] = r.Position
			hitCount += 1
			distSum += (o[i].Y - r.Position.Y)
		end
	end
	local dist = hitCount > 0 and (distSum / hitCount) or math.huge
	local grounded = hitCount >= 3 and dist < hover * 1.75
	if hitCount == 4 then
		local n = (hitPos[2] - hitPos[3]):Cross(hitPos[1] - hitPos[4])
		if n.Magnitude > 0.001 then
			n = n.Unit
			if n.Y < 0 then n = -n end
			self.normal = self.normal:Lerp(n, math.min(1, dt * 14)).Unit
		end
	elseif not grounded then
		self.normal = self.normal:Lerp(Vector3.yAxis, math.min(1, dt * 3)).Unit
	end
	self.grounded = grounded

	-- 2. Frame vectors
	local up = self.normal
	local heading = self.heading
	local fwdVec = (heading - up * heading:Dot(up))
	fwdVec = fwdVec.Magnitude > 0.001 and fwdVec.Unit or heading
	local rightVec = fwdVec:Cross(up)

	local v = chassis.AssemblyLinearVelocity
	local vPlane = v - up * v:Dot(up)
	local f = vPlane:Dot(fwdVec)
	local l = vPlane:Dot(rightVec)
	local speedAbs = math.abs(f)

	-- 3. Nitro
	local t = input.throttle or 0
	local nitroOn = input.nitro and self.nitro > 0 and f > 8 and grounded
	self.nitroOn = nitroOn and true or false
	if nitroOn then
		self.nitro = math.max(0, self.nitro - dt)
	else
		self.nitro = math.min(s.nitro, self.nitro + dt * (s.nitroRegen or 0.1))
	end
	local top = s.top
	local maxSp = top * (nitroOn and 1.38 or 1)

	-- 4. Steering (heading rotation)
	self.steer = self.steer + ((input.steer or 0) - self.steer) * math.min(1, dt * 9)
	local yawRate = self.steer * s.turn * math.clamp(speedAbs / 22, 0, 1) / (1 + (speedAbs / top) * 1.35)
	if f < 0 then yawRate = -yawRate end
	if input.handbrake then yawRate = yawRate * 1.55 end
	if not grounded then yawRate = yawRate * 0.3 end
	self.heading = CFrame.Angles(0, -yawRate * dt, 0):VectorToWorldSpace(heading)

	if grounded then
		-- 5. Longitudinal
		if t > 0.05 then
			if f < -1 then
				f += s.brake * dt * t
			else
				f += s.accel * t * (nitroOn and 2.3 or 1) * math.clamp(1 - f / maxSp, 0.02, 1) * dt
			end
		elseif t < -0.05 then
			if f > 1 then
				f -= s.brake * dt * (-t)
			else
				f -= s.accel * 0.6 * (-t) * math.clamp(1 + f / (top * 0.35), 0.02, 1) * dt
			end
		else
			local d = (7 + speedAbs * 0.16) * dt
			f = f > 0 and math.max(0, f - d) or math.min(0, f + d)
		end
		if input.handbrake then
			local d = s.brake * 0.4 * dt
			f = f > 0 and math.max(0, f - d) or math.min(0, f + d)
		end
		if f > maxSp then
			f -= 80 * dt
		end

		-- 6. Lateral grip (low grip = drift)
		local grip = s.grip
		if input.handbrake then
			grip *= 0.17
		elseif math.abs(self.steer) > 0.55 and speedAbs > top * 0.6 then
			grip *= 0.7
		end
		l *= math.exp(-grip * dt)

		-- 7. Hover spring + apply
		local err = hover - dist
		local vn = math.clamp(err * 16, -55, 42)
		chassis.AssemblyLinearVelocity = fwdVec * f + rightVec * l + up * vn
		if self.align then
			self.align.CFrame = CFrame.fromMatrix(Vector3.zero, rightVec, up, -fwdVec)
		end
	else
		-- Airborne: keep ballistic velocity, face the direction of travel
		local flatV = flatten(v)
		local dir = v.Magnitude > 20 and v.Unit or self.heading
		if flatV.Magnitude < 8 then
			dir = Vector3.new(self.heading.X, math.clamp(dir.Y, -0.5, 0.5), self.heading.Z).Unit
		end
		if self.align then
			self.align.CFrame = CFrame.lookAt(Vector3.zero, dir, Vector3.yAxis)
		end
		-- keep our heading synced with the visual direction so landings feel right
		local fl = flatten(dir)
		if fl.Magnitude > 0.2 then
			self.heading = fl.Unit
		end
	end

	self.fwd = f
	self.speed = v.Magnitude
	self.slip = math.abs(l)
	self.drifting = grounded and math.abs(l) > 20 and speedAbs > 50
end

function CarPhysics:Destroy()
	self.model = nil
	self.chassis = nil
end

return CarPhysics
