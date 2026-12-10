-- CarBuilder.lua
-- Builds a drivable car Model from parts (no external assets needed).
-- Forward is -Z. Chassis is the PrimaryPart. Wheels hang on Welds so clients can spin/steer them.

local CollectionService = game:GetService("CollectionService")

local CarBuilder = {}

local GLASS = Color3.fromRGB(70, 95, 120)
local BLACK = Color3.fromRGB(14, 14, 18)

local function newPart(model, chassis, name, size, localCF, color, material)
	local p = Instance.new("Part")
	p.Name = name
	p.Size = size
	p.Color = color
	p.Material = material or Enum.Material.SmoothPlastic
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.Massless = true
	p.CFrame = chassis.CFrame * localCF
	p.Parent = model
	local w = Instance.new("WeldConstraint")
	w.Part0 = chassis
	w.Part1 = p
	w.Parent = p
	return p
end

local function glow(p, color, range, brightness)
	local l = Instance.new("PointLight")
	l.Color = color
	l.Range = range
	l.Brightness = brightness
	l.Shadows = false
	l.Parent = p
	return l
end

local function addWheel(model, chassis, name, offset, radius, thick, front)
	local wheel = Instance.new("Part")
	wheel.Name = name
	wheel.Shape = Enum.PartType.Cylinder
	wheel.Size = Vector3.new(thick, radius * 2, radius * 2) -- cylinder axis = X
	wheel.Color = BLACK
	wheel.Material = Enum.Material.SmoothPlastic
	wheel.CanCollide = false
	wheel.CanQuery = false
	wheel.CanTouch = false
	wheel.Massless = true
	wheel.CFrame = chassis.CFrame * CFrame.new(offset)
	wheel.Parent = model

	local weld = Instance.new("Weld")
	weld.Name = "WheelWeld_" .. name
	weld.Part0 = chassis
	weld.Part1 = wheel
	weld.C0 = CFrame.new(offset)
	weld:SetAttribute("Offset", offset)
	weld:SetAttribute("Front", front)
	weld:SetAttribute("Radius", radius)
	weld.Parent = wheel

	local rim = Instance.new("Part")
	rim.Name = name .. "Rim"
	rim.Shape = Enum.PartType.Cylinder
	rim.Size = Vector3.new(thick + 0.08, radius * 1.25, radius * 1.25)
	rim.Color = Color3.fromRGB(190, 195, 205)
	rim.Material = Enum.Material.Metal
	rim.Reflectance = 0.2
	rim.CanCollide = false
	rim.CanQuery = false
	rim.CanTouch = false
	rim.Massless = true
	rim.CFrame = wheel.CFrame
	rim.Parent = model
	local rw = Instance.new("WeldConstraint")
	rw.Part0 = wheel
	rw.Part1 = rim
	rw.Parent = rim

	-- tire smoke for rear wheels
	if not front then
		local a = Instance.new("Attachment")
		a.Position = Vector3.new(0, -radius * 0.7, 0)
		a.Parent = wheel
		local pe = Instance.new("ParticleEmitter")
		pe.Name = "Smoke"
		pe.Texture = "rbxasset://textures/particles/smoke_main.dds"
		pe.Color = ColorSequence.new(Color3.fromRGB(220, 220, 225))
		pe.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.55), NumberSequenceKeypoint.new(1, 1) })
		pe.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 2.5), NumberSequenceKeypoint.new(1, 8) })
		pe.Lifetime = NumberRange.new(0.5, 1.1)
		pe.Speed = NumberRange.new(2, 6)
		pe.Rate = 0
		pe.Enabled = false
		pe.Rotation = NumberRange.new(0, 360)
		pe.Parent = a
	end
	return wheel
end

-- opts: color (Color3), stats (table), ownerId (number), police (bool)
function CarBuilder.Build(def, opts)
	opts = opts or {}
	local b = def.body
	local paint = opts.color or def.color
	local model = Instance.new("Model")
	model.Name = "Car"

	local chassis = Instance.new("Part")
	chassis.Name = "Chassis"
	chassis.Size = Vector3.new(b.wid, b.h, b.len)
	chassis.Color = paint
	chassis.Material = Enum.Material.SmoothPlastic
	chassis.Reflectance = 0.12
	chassis.TopSurface = Enum.SurfaceType.Smooth
	chassis.BottomSurface = Enum.SurfaceType.Smooth
	chassis.CFrame = CFrame.new(0, 0, 0)
	chassis.CustomPhysicalProperties = PhysicalProperties.new(0.6, 0, 0, 100, 100)
	chassis.CanCollide = true
	chassis.Parent = model
	model.PrimaryPart = chassis

	local hh = b.h / 2
	local cabY = hh + b.cabH / 2

	-- Cabin (glass) + roof + sloped front/rear panes
	if b.type == "truck" then
		-- cab at the front, open bed at the back
		newPart(model, chassis, "Cabin", Vector3.new(b.wid * 0.9, b.cabH, b.cabLen), CFrame.new(0, cabY, b.cabZ), GLASS, Enum.Material.Glass).Transparency = 0.45
		newPart(model, chassis, "Roof", Vector3.new(b.wid * 0.94, 0.3, b.cabLen + 0.6), CFrame.new(0, hh + b.cabH + 0.1, b.cabZ), paint)
		local bedZ = b.cabZ + b.cabLen / 2 + 0.5 + (b.len / 2 - (b.cabZ + b.cabLen / 2 + 0.5)) / 2
		local bedLen = b.len / 2 - (b.cabZ + b.cabLen / 2 + 0.5)
		newPart(model, chassis, "BedFloor", Vector3.new(b.wid * 0.96, 0.3, bedLen), CFrame.new(0, hh + 0.15, bedZ), paint)
		newPart(model, chassis, "BedL", Vector3.new(0.35, 1.8, bedLen), CFrame.new(-b.wid * 0.48, hh + 1.0, bedZ), paint)
		newPart(model, chassis, "BedR", Vector3.new(0.35, 1.8, bedLen), CFrame.new(b.wid * 0.48, hh + 1.0, bedZ), paint)
		newPart(model, chassis, "Tailgate", Vector3.new(b.wid * 0.96, 1.8, 0.35), CFrame.new(0, hh + 1.0, b.len / 2 - 0.2), paint)
		newPart(model, chassis, "BedFront", Vector3.new(b.wid * 0.96, 2.2, 0.35), CFrame.new(0, hh + 1.2, b.cabZ + b.cabLen / 2 + 0.6), paint)
		-- windshield
		local lp = b.cabH * 2
		local p1 = newPart(model, chassis, "Windshield", Vector3.new(b.wid * 0.86, 0.2, lp * 0.9), CFrame.new(0, cabY, b.cabZ - b.cabLen / 2 - 0.866 * b.cabH * 0.9) * CFrame.Angles(math.rad(-30), 0, 0), GLASS, Enum.Material.Glass)
		p1.Transparency = 0.4
	else
		local cabinCF = CFrame.new(0, cabY, b.cabZ)
		local cab = newPart(model, chassis, "Cabin", Vector3.new(b.wid * 0.88, b.cabH, b.cabLen), cabinCF, GLASS, Enum.Material.Glass)
		cab.Transparency = 0.42
		newPart(model, chassis, "Roof", Vector3.new(b.wid * 0.92, 0.3, b.cabLen + 0.4), CFrame.new(0, hh + b.cabH + 0.1, b.cabZ), paint)
		local lp = b.cabH * 2
		local front = newPart(model, chassis, "Windshield", Vector3.new(b.wid * 0.86, 0.2, lp), CFrame.new(0, cabY, b.cabZ - b.cabLen / 2 - 0.866 * b.cabH) * CFrame.Angles(math.rad(-30), 0, 0), GLASS, Enum.Material.Glass)
		front.Transparency = 0.4
		local rear = newPart(model, chassis, "RearGlass", Vector3.new(b.wid * 0.86, 0.2, lp), CFrame.new(0, cabY, b.cabZ + b.cabLen / 2 + 0.866 * b.cabH) * CFrame.Angles(math.rad(30), 0, 0), GLASS, Enum.Material.Glass)
		rear.Transparency = 0.4
		-- hood scoop / trunk detail
		newPart(model, chassis, "Hood", Vector3.new(b.wid * 0.9, 0.18, b.len * 0.28), CFrame.new(0, hh + 0.1, -b.len * 0.32), paint)
	end

	-- Side skirts (give the body some depth)
	newPart(model, chassis, "SkirtL", Vector3.new(0.3, 0.5, b.len * 0.55), CFrame.new(-b.wid / 2 - 0.1, -hh + 0.3, 0), BLACK)
	newPart(model, chassis, "SkirtR", Vector3.new(0.3, 0.5, b.len * 0.55), CFrame.new(b.wid / 2 + 0.1, -hh + 0.3, 0), BLACK)
	-- bumpers
	newPart(model, chassis, "BumperF", Vector3.new(b.wid + 0.2, 0.7, 0.6), CFrame.new(0, -hh + 0.5, -b.len / 2 - 0.2), BLACK)
	newPart(model, chassis, "BumperR", Vector3.new(b.wid + 0.2, 0.7, 0.6), CFrame.new(0, -hh + 0.5, b.len / 2 + 0.2), BLACK)

	-- Racing stripe
	if b.stripe then
		newPart(model, chassis, "Stripe", Vector3.new(1.3, 0.12, b.len * 0.98), CFrame.new(0, hh + 0.12, 0), Color3.fromRGB(245, 245, 250))
	end

	-- Spoiler
	if b.spoiler then
		local sy = hh + 1.5
		newPart(model, chassis, "SpoilerPostL", Vector3.new(0.35, 1.5, 0.5), CFrame.new(-b.wid * 0.3, hh + 0.75, b.len / 2 - 0.6), BLACK)
		newPart(model, chassis, "SpoilerPostR", Vector3.new(0.35, 1.5, 0.5), CFrame.new(b.wid * 0.3, hh + 0.75, b.len / 2 - 0.6), BLACK)
		newPart(model, chassis, "Wing", Vector3.new(b.wid * 0.98, 0.3, 2.2), CFrame.new(0, sy, b.len / 2 - 0.6), BLACK)
	end

	-- Neon trim / underglow
	if b.neon then
		local n1 = newPart(model, chassis, "TrimL", Vector3.new(0.18, 0.18, b.len * 0.9), CFrame.new(-b.wid / 2 - 0.15, 0, 0), b.neon, Enum.Material.Neon)
		local n2 = newPart(model, chassis, "TrimR", Vector3.new(0.18, 0.18, b.len * 0.9), CFrame.new(b.wid / 2 + 0.15, 0, 0), b.neon, Enum.Material.Neon)
		n1.CanQuery, n2.CanQuery = false, false
		if b.underglow then
			local ug = newPart(model, chassis, "Underglow", Vector3.new(b.wid * 0.8, 0.1, b.len * 0.8), CFrame.new(0, -hh - 0.2, 0), b.neon, Enum.Material.Neon)
			ug.Transparency = 0.3
			glow(ug, b.neon, 22, 2.5)
		end
	end

	-- Head & tail lights
	for _, sx in ipairs({ -1, 1 }) do
		local hl = newPart(model, chassis, "Headlight", Vector3.new(1.5, 0.7, 0.3), CFrame.new(sx * b.wid * 0.3, hh * 0.2, -b.len / 2 - 0.1), Color3.fromRGB(255, 244, 214), Enum.Material.Neon)
		local sp = Instance.new("SpotLight")
		sp.Face = Enum.NormalId.Front
		sp.Range = 70
		sp.Angle = 75
		sp.Brightness = 2.4
		sp.Shadows = false
		sp.Color = Color3.fromRGB(255, 244, 220)
		sp.Parent = hl
		local tl = newPart(model, chassis, "Taillight", Vector3.new(1.5, 0.5, 0.3), CFrame.new(sx * b.wid * 0.32, hh * 0.25, b.len / 2 + 0.1), Color3.fromRGB(255, 30, 40), Enum.Material.Neon)
		glow(tl, Color3.fromRGB(255, 30, 40), 9, 1)
	end

	-- Police livery
	if b.police or opts.police then
		model:SetAttribute("Police", true)
		newPart(model, chassis, "DoorStripeL", Vector3.new(0.12, 0.9, b.len * 0.38), CFrame.new(-b.wid / 2 - 0.02, 0.15, 0.6), Color3.fromRGB(240, 240, 245))
		newPart(model, chassis, "DoorStripeR", Vector3.new(0.12, 0.9, b.len * 0.38), CFrame.new(b.wid / 2 + 0.02, 0.15, 0.6), Color3.fromRGB(240, 240, 245))
		local barY = hh + b.cabH + 0.55
		local red = newPart(model, chassis, "SirenRed", Vector3.new(b.wid * 0.38, 0.5, 0.9), CFrame.new(-b.wid * 0.22, barY, b.cabZ), Color3.fromRGB(255, 20, 30), Enum.Material.Neon)
		local blue = newPart(model, chassis, "SirenBlue", Vector3.new(b.wid * 0.38, 0.5, 0.9), CFrame.new(b.wid * 0.22, barY, b.cabZ), Color3.fromRGB(20, 80, 255), Enum.Material.Neon)
		local rl = glow(red, Color3.fromRGB(255, 20, 30), 50, 4)
		local bl = glow(blue, Color3.fromRGB(20, 80, 255), 50, 4)
		rl.Name, bl.Name = "SirenLight", "SirenLight"
		red:SetAttribute("Siren", true)
		blue:SetAttribute("Siren", true)
	end

	-- Wheels
	local wr = b.wr
	local thick = math.max(0.9, wr * 0.75)
	local wx = b.wid / 2 + thick / 2 - 0.45
	local wy = -0.15 * b.h
	local wz = b.wb / 2
	addWheel(model, chassis, "FL", Vector3.new(-wx, wy, -wz), wr, thick, true)
	addWheel(model, chassis, "FR", Vector3.new(wx, wy, -wz), wr, thick, true)
	addWheel(model, chassis, "RL", Vector3.new(-wx, wy, wz), wr, thick, false)
	addWheel(model, chassis, "RR", Vector3.new(wx, wy, wz), wr, thick, false)

	-- Nitro flame emitters (exhaust)
	for _, sx in ipairs({ -1, 1 }) do
		local a = Instance.new("Attachment")
		a.Name = "Exhaust"
		a.CFrame = CFrame.new(sx * b.wid * 0.25, -hh + 0.5, b.len / 2 + 0.5) * CFrame.Angles(0, math.rad(0), 0)
		a.Parent = chassis
		local fire = Instance.new("ParticleEmitter")
		fire.Name = "NitroFlame"
		fire.Texture = "rbxasset://textures/particles/fire_main.dds"
		fire.LightEmission = 1
		fire.Color = ColorSequence.new(Color3.fromRGB(120, 200, 255), Color3.fromRGB(255, 120, 40))
		fire.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 2.4), NumberSequenceKeypoint.new(1, 0) })
		fire.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0), NumberSequenceKeypoint.new(1, 1) })
		fire.Lifetime = NumberRange.new(0.25, 0.45)
		fire.Speed = NumberRange.new(18, 28)
		fire.EmissionDirection = Enum.NormalId.Back
		fire.Rate = 0
		fire.Enabled = false
		fire.Parent = a
	end

	-- Driver seat
	local seat = Instance.new("VehicleSeat")
	seat.Name = "DriverSeat"
	seat.Size = Vector3.new(2.2, 0.8, 2.2)
	seat.Transparency = 1
	seat.CanCollide = false
	seat.CanQuery = false
	seat.CanTouch = false
	seat.Massless = true
	seat.MaxSpeed = 0
	seat.Torque = 0
	seat.TurnSpeed = 0
	seat.CFrame = chassis.CFrame * CFrame.new(0, hh - 0.9, b.cabZ)
	seat.Parent = model
	local sw = Instance.new("WeldConstraint")
	sw.Part0 = chassis
	sw.Part1 = seat
	sw.Parent = seat

	-- Orientation aligner (driven by CarPhysics)
	local att = Instance.new("Attachment")
	att.Name = "AlignAtt"
	att.Parent = chassis
	local align = Instance.new("AlignOrientation")
	align.Name = "Align"
	align.Mode = Enum.OrientationAlignmentMode.OneAttachment
	align.Attachment0 = att
	align.RigidityEnabled = false
	align.MaxTorque = math.huge
	align.MaxAngularVelocity = math.huge
	align.Responsiveness = 28
	align.CFrame = CFrame.new()
	align.Parent = chassis

	-- Engine sound (optional)
	local Config = require(game:GetService("ReplicatedStorage"):WaitForChild("Shared"):WaitForChild("Config"))
	if Config.EngineSoundId ~= "" then
		local snd = Instance.new("Sound")
		snd.Name = "Engine"
		snd.SoundId = Config.EngineSoundId
		snd.Looped = true
		snd.Volume = 0.5
		snd.RollOffMaxDistance = 220
		snd.Parent = chassis
		snd:Play()
	end

	-- Attributes the client reads
	local stats = opts.stats
	model:SetAttribute("CarId", def.id)
	model:SetAttribute("Hover", wr + 0.15 * b.h)
	model:SetAttribute("HalfW", b.wid / 2 * 0.9)
	model:SetAttribute("HalfL", b.len / 2 * 0.8)
	model:SetAttribute("WheelR", wr)
	if stats then
		model:SetAttribute("Top", stats.top)
		model:SetAttribute("Accel", stats.accel)
		model:SetAttribute("Brake", stats.brake)
		model:SetAttribute("Turn", stats.turn)
		model:SetAttribute("Grip", stats.grip)
		model:SetAttribute("NitroMax", stats.nitro)
	end
	if opts.ownerId then
		model:SetAttribute("OwnerUserId", opts.ownerId)
	end
	CollectionService:AddTag(model, "Car")

	for _, d in ipairs(model:GetDescendants()) do
		if d:IsA("BasePart") then
			d.CollisionGroup = "Cars"
		end
	end
	return model
end

return CarBuilder
