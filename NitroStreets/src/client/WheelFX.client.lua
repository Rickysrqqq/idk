-- WheelFX.client.lua: wheel spin/steer, tire smoke, nitro flames and engine pitch for EVERY car.
local RunService = game:GetService("RunService")
local CollectionService = game:GetService("CollectionService")

local cars = {}

local function setup(model)
	if cars[model] then return end
	local entry = { model = model, spin = 0, yaw = 0, welds = {}, smoke = {}, flames = {} }
	for _, d in ipairs(model:GetDescendants()) do
		if d:IsA("Weld") and d:GetAttribute("Offset") then
			table.insert(entry.welds, d)
		elseif d:IsA("ParticleEmitter") then
			if d.Name == "Smoke" then table.insert(entry.smoke, d) end
			if d.Name == "NitroFlame" then table.insert(entry.flames, d) end
		end
	end
	cars[model] = entry
end

for _, m in ipairs(CollectionService:GetTagged("Car")) do task.defer(setup, m) end
CollectionService:GetInstanceAddedSignal("Car"):Connect(function(m) task.delay(0.2, setup, m) end)
CollectionService:GetInstanceRemovedSignal("Car"):Connect(function(m) cars[m] = nil end)

RunService.RenderStepped:Connect(function(dt)
	for model, e in pairs(cars) do
		local ch = model.PrimaryPart
		if not model.Parent or not ch then
			cars[model] = nil
		else
			local v = ch.AssemblyLinearVelocity
			local cf = ch.CFrame
			local fwd = v:Dot(cf.LookVector)
			local lat = math.abs(v:Dot(cf.RightVector))
			local av = ch.AssemblyAngularVelocity.Y
			local radius = model:GetAttribute("WheelR") or 1.2
			e.spin -= fwd / radius * dt
			local targetYaw = math.clamp(av * 0.2, -0.5, 0.5) * (fwd >= 0 and 1 or -1)
			e.yaw += (targetYaw - e.yaw) * math.min(1, dt * 12)
			for _, w in ipairs(e.welds) do
				local off = w:GetAttribute("Offset")
				if w:GetAttribute("Front") then
					w.C0 = CFrame.new(off) * CFrame.Angles(0, e.yaw, 0) * CFrame.Angles(e.spin, 0, 0)
				else
					w.C0 = CFrame.new(off) * CFrame.Angles(e.spin, 0, 0)
				end
			end
			local smokeRate = (lat > 16 and v.Magnitude > 40) and math.clamp((lat - 14) * 2.2, 0, 70) or 0
			for _, s in ipairs(e.smoke) do
				s.Rate = smokeRate
				s.Enabled = smokeRate > 0
			end
			local top = model:GetAttribute("Top") or 150
			local flame = fwd > top * 1.05
			for _, f in ipairs(e.flames) do
				f.Rate = flame and 90 or 0
				f.Enabled = flame
			end
			local engine = ch:FindFirstChild("Engine")
			if engine then
				engine.PlaybackSpeed = 0.55 + math.clamp(v.Magnitude / top, 0, 1.4) * 1.5
			end
		end
	end
end)
