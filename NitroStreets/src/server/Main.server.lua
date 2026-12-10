-- Main.server.lua: boots every server system in the right order.
local Players = game:GetService("Players")
local PhysicsService = game:GetService("PhysicsService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Server = script.Parent
local Shared = ReplicatedStorage:WaitForChild("Shared")

-- Collision groups: cars ignore characters, and ground-probe rays ignore cars and characters.
for _, name in ipairs({ "Cars", "Characters", "CarRay" }) do
	pcall(function() PhysicsService:RegisterCollisionGroup(name) end)
end
PhysicsService:CollisionGroupSetCollidable("Cars", "CarRay", false)
PhysicsService:CollisionGroupSetCollidable("Characters", "CarRay", false)
PhysicsService:CollisionGroupSetCollidable("Characters", "Cars", false)
PhysicsService:CollisionGroupSetCollidable("CarRay", "CarRay", false)

local Net = require(Shared:WaitForChild("Net"))
local Config = require(Shared:WaitForChild("Config"))

local Actions = require(Server:WaitForChild("Actions"))
Net.Get("Action").OnServerInvoke = function(player, name, ...)
	return Actions.Handle(player, name, ...)
end

require(Server:WaitForChild("LightingService")).Start()
local world = require(Server:WaitForChild("WorldGen")).Build()

local DataService = require(Server:WaitForChild("DataService"))
DataService.Init()
local Economy = require(Server:WaitForChild("EconomyService"))
local Garage = require(Server:WaitForChild("GarageService"))
local Police = require(Server:WaitForChild("PoliceService"))
local Heat = require(Server:WaitForChild("HeatService"))
local Activity = require(Server:WaitForChild("ActivityService"))
local Monetization = require(Server:WaitForChild("MonetizationService"))
local AntiExploit = require(Server:WaitForChild("AntiExploitService"))

Garage.Init()
Police.Init()
Heat.Init()
Activity.Init()
Monetization.Init()
AntiExploit.Init()

-- Load data BEFORE the character spawns, so the car spawns correctly.
Players.CharacterAutoLoads = false
local function onPlayer(player)
	DataService.Load(player)
	Economy.Sync(player)
	player:LoadCharacter()
end
Players.PlayerAdded:Connect(onPlayer)
for _, p in ipairs(Players:GetPlayers()) do
	task.spawn(onPlayer, p)
end

-- Respawn after death
Players.PlayerAdded:Connect(function(player)
	player.CharacterAdded:Connect(function(char)
		local hum = char:WaitForChild("Humanoid")
		hum.Died:Connect(function()
			task.wait(2.5)
			if player.Parent then player:LoadCharacter() end
		end)
	end)
end)

print(("[%s] server ready. Persistent data: %s"):format(Config.GameName, tostring(DataService.Persistent)))
