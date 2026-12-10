-- CarController.client.lua: drives the local player's car with CarPhysics + chase camera.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local ContextActionService = game:GetService("ContextActionService")
local CollectionService = game:GetService("CollectionService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local CarPhysics = require(Shared:WaitForChild("CarPhysics"))
local InputState = require(script.Parent:WaitForChild("InputState"))

local player = Players.LocalPlayer
local camera = workspace.CurrentCamera

local phys, current
local bound = false
local camDir = Vector3.new(0, 0, -1)
local camPos
local fovNow = 70
local shakeT = 0

local function findMyCar()
	for _, m in ipairs(CollectionService:GetTagged("Car")) do
		if m:GetAttribute("OwnerUserId") == player.UserId and m.PrimaryPart and m:IsDescendantOf(workspace) then
			return m
		end
	end
	return nil
end

local function readStats(m)
	return {
		top = m:GetAttribute("Top") or 150,
		accel = m:GetAttribute("Accel") or 50,
		brake = m:GetAttribute("Brake") or 150,
		turn = m:GetAttribute("Turn") or 2.3,
		grip = m:GetAttribute("Grip") or 7,
		nitro = m:GetAttribute("NitroMax") or 3,
		nitroRegen = 0.12,
	}
end

local function bindKeys()
	if bound then return end
	bound = true
	ContextActionService:BindActionAtPriority("NS_Handbrake", function(_, state)
		InputState.handbrakeHeld = (state == Enum.UserInputState.Begin)
		return Enum.ContextActionResult.Sink
	end, false, Enum.ContextActionPriority.High.Value, Enum.KeyCode.Space, Enum.KeyCode.ButtonX)
	ContextActionService:BindActionAtPriority("NS_Nitro", function(_, state)
		InputState.nitroHeld = (state == Enum.UserInputState.Begin)
		return Enum.ContextActionResult.Sink
	end, false, Enum.ContextActionPriority.High.Value, Enum.KeyCode.LeftShift, Enum.KeyCode.ButtonR2)
	-- stop gamepad A from kicking you out of the seat
	ContextActionService:BindActionAtPriority("NS_NoJump", function()
		return Enum.ContextActionResult.Sink
	end, false, Enum.ContextActionPriority.High.Value, Enum.KeyCode.ButtonA)
end

local function unbindKeys()
	if not bound then return end
	bound = false
	ContextActionService:UnbindAction("NS_Handbrake")
	ContextActionService:UnbindAction("NS_Nitro")
	ContextActionService:UnbindAction("NS_NoJump")
	InputState.handbrakeHeld = false
	InputState.nitroHeld = false
end

local camParams = RaycastParams.new()
camParams.FilterType = Enum.RaycastFilterType.Exclude
camParams.CollisionGroup = "CarRay"

local function updateCamera(dt, model)
	local ch = model.PrimaryPart
	local vel = ch.AssemblyLinearVelocity
	local flatV = Vector3.new(vel.X, 0, vel.Z)
	local speed = vel.Magnitude
	local target = phys.heading
	if flatV.Magnitude > 25 then
		target = (target * 0.7 + flatV.Unit * 0.3).Unit
	end
	camDir = camDir:Lerp(target, 1 - math.exp(-dt * 5.5))
	if camDir.Magnitude < 0.01 then camDir = target end
	camDir = camDir.Unit

	local top = InputState.top
	local dist = 17 + math.min(speed, top) * 0.035
	local height = 6.2 + math.min(speed, top) * 0.01
	local desired = ch.Position - camDir * dist + Vector3.new(0, height, 0)
	camPos = camPos and camPos:Lerp(desired, 1 - math.exp(-dt * 10)) or desired

	-- keep camera out of buildings
	local origin = ch.Position + Vector3.new(0, 3, 0)
	local r = workspace:Raycast(origin, camPos - origin, camParams)
	local finalPos = r and (r.Position + r.Normal * 1.2) or camPos

	local shake = Vector3.zero
	if InputState.nitroActive then
		shakeT += dt * 60
		shake = Vector3.new(math.sin(shakeT * 1.7), math.cos(shakeT * 2.1), 0) * 0.18
	end
	local look = ch.Position + camDir * 12 + Vector3.new(0, 2.8, 0)
	camera.CFrame = CFrame.lookAt(finalPos + shake, look)

	local targetFov = 68 + 26 * math.clamp(speed / top, 0, 1.4) + (InputState.nitroActive and 12 or 0)
	fovNow += (targetFov - fovNow) * (1 - math.exp(-dt * 6))
	camera.FieldOfView = fovNow
end

RunService.RenderStepped:Connect(function(dt)
	camera = workspace.CurrentCamera
	local model = findMyCar()
	if model ~= current then
		current = model
		phys = model and CarPhysics.new(model, readStats(model)) or nil
		camPos = nil
		if phys then
			camDir = phys.heading
			camParams.FilterDescendantsInstances = { model }
		end
	end
	if not phys or not current or not current.Parent then
		InputState.driving = false
		return
	end

	local hum = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
	local seat = current:FindFirstChild("DriverSeat")
	local occupied = seat and hum and seat.Occupant == hum
	phys:SetStats(readStats(current))

	local input
	if occupied then
		input = {
			throttle = seat.ThrottleFloat,
			steer = seat.SteerFloat,
			handbrake = InputState.handbrakeHeld,
			nitro = InputState.nitroHeld,
		}
		bindKeys()
	else
		input = { throttle = 0, steer = 0, handbrake = true, nitro = false }
		unbindKeys()
	end
	phys:Step(dt, input)

	if occupied and phys.drifting then
		phys:AddNitro(dt * 0.35) -- drifting refills nitro
	end

	InputState.driving = occupied and true or false
	InputState.speed = phys.speed
	InputState.top = current:GetAttribute("Top") or 150
	InputState.nitro = phys.nitro
	InputState.nitroMax = math.max(0.01, phys.stats.nitro)
	InputState.nitroActive = phys.nitroOn
	InputState.drifting = phys.drifting

	if occupied then
		if camera.CameraType ~= Enum.CameraType.Scriptable then
			camera.CameraType = Enum.CameraType.Scriptable
		end
		updateCamera(dt, current)
	elseif camera.CameraType == Enum.CameraType.Scriptable then
		camera.CameraType = Enum.CameraType.Custom
		camera.FieldOfView = 70
		fovNow = 70
	end
end)
