-- LightingService.lua: cinematic lighting + post-processing + day/night cycle.
-- NOTE: Lighting.Technology = Future must be set in the place file (the build tool does this).
local Lighting = game:GetService("Lighting")
local RunService = game:GetService("RunService")
local CollectionService = game:GetService("CollectionService")

local LightingService = {}

local function ensure(class, name)
	local o = Lighting:FindFirstChild(name)
	if not o then
		o = Instance.new(class)
		o.Name = name
		o.Parent = Lighting
	end
	return o
end

function LightingService.Start()
	Lighting.GlobalShadows = true
	Lighting.ShadowSoftness = 0.2
	Lighting.EnvironmentDiffuseScale = 1
	Lighting.EnvironmentSpecularScale = 1
	Lighting.Brightness = 2.2
	Lighting.ExposureCompensation = 0.1
	Lighting.OutdoorAmbient = Color3.fromRGB(70, 74, 96)
	Lighting.Ambient = Color3.fromRGB(40, 44, 64)
	Lighting.ColorShift_Top = Color3.fromRGB(255, 190, 120)
	Lighting.ClockTime = 17.6

	local atm = ensure("Atmosphere", "NSAtmosphere")
	atm.Density = 0.34
	atm.Offset = 0.25
	atm.Color = Color3.fromRGB(190, 170, 200)
	atm.Decay = Color3.fromRGB(255, 150, 110)
	atm.Glare = 0.45
	atm.Haze = 1.6

	local cc = ensure("ColorCorrectionEffect", "NSColor")
	cc.Contrast = 0.14
	cc.Saturation = 0.2
	cc.TintColor = Color3.fromRGB(255, 244, 236)

	local bloom = ensure("BloomEffect", "NSBloom")
	bloom.Intensity = 0.55
	bloom.Size = 28
	bloom.Threshold = 1.5

	local rays = ensure("SunRaysEffect", "NSRays")
	rays.Intensity = 0.1
	rays.Spread = 0.8

	local dof = ensure("DepthOfFieldEffect", "NSDof")
	dof.FarIntensity = 0.12
	dof.FocusDistance = 90
	dof.InFocusRadius = 120
	dof.NearIntensity = 0

	local sky = ensure("Sky", "NSSky")
	sky.StarCount = 3000
	sky.SunAngularSize = 14

	-- 24 minute day. Street lights are only on at night.
	task.spawn(function()
		local last = 0
		while true do
			local dt = RunService.Heartbeat:Wait()
			Lighting.ClockTime = (Lighting.ClockTime + dt / 60) % 24
			last += dt
			if last > 2 then
				last = 0
				local t = Lighting.ClockTime
				local night = (t > 18.2 or t < 5.8)
				for _, l in ipairs(CollectionService:GetTagged("StreetLight")) do
					l.Enabled = night
				end
				-- stronger bloom/tint at night for neon pop
				cc.TintColor = night and Color3.fromRGB(220, 230, 255) or Color3.fromRGB(255, 244, 236)
			end
		end
	end)
end

return LightingService
