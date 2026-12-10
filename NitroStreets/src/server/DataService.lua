-- DataService.lua: profile load/save with autosave. Falls back to memory if DataStores are unavailable
-- (e.g. Studio with "Enable Studio Access to API Services" turned off).
local Players = game:GetService("Players")
local DataStoreService = game:GetService("DataStoreService")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))

local DataService = {}
local cache = {}
local store
DataService.Persistent = false

local function defaults()
	return {
		version = 1,
		cash = Config.StartCash,
		cars = { commuter = true, hauler = true },
		equipped = "commuter",
		upgrades = {},
		paintIndex = 1,
		legend = 0,
		boostUntil = 0,
		receipts = {},
		purchasedPasses = {},
		stats = { escapes = 0, busts = 0, lifetime = 0, playSeconds = 0, jobs = 0, bestAir = 0, bestDrift = 0, topSpeed = 0 },
	}
end

local function merge(dst, src)
	for k, v in pairs(src) do
		if dst[k] == nil then
			dst[k] = v
		elseif type(v) == "table" and type(dst[k]) == "table" and k ~= "cars" and k ~= "receipts" and k ~= "upgrades" and k ~= "purchasedPasses" then
			merge(dst[k], v)
		end
	end
	return dst
end

function DataService.Init()
	local ok, s = pcall(function()
		return DataStoreService:GetDataStore("NitroStreets_v1")
	end)
	if ok then
		store = s
	end
	task.spawn(function()
		while true do
			task.wait(60)
			for _, p in ipairs(Players:GetPlayers()) do
				DataService.Save(p)
			end
		end
	end)
	Players.PlayerRemoving:Connect(function(p)
		DataService.Save(p)
		cache[p] = nil
	end)
	game:BindToClose(function()
		if RunService:IsStudio() then
			task.wait(0.5)
		end
		for _, p in ipairs(Players:GetPlayers()) do
			DataService.Save(p)
		end
	end)
end

function DataService.Load(player)
	local data = defaults()
	if store then
		local ok, result = pcall(function()
			return store:GetAsync("P_" .. player.UserId)
		end)
		if ok then
			DataService.Persistent = true
			if result then
				data = merge(result, defaults())
			end
		else
			warn("[NitroStreets] DataStore load failed (progress will not save this session): " .. tostring(result))
		end
	end
	cache[player] = data
	return data
end

function DataService.Get(player)
	return cache[player]
end

function DataService.Save(player)
	local data = cache[player]
	if not data or not store or not DataService.Persistent then
		return true -- nothing to persist; treat as success so purchases still grant in memory
	end
	local ok, err = pcall(function()
		store:SetAsync("P_" .. player.UserId, data)
	end)
	if not ok then
		warn("[NitroStreets] save failed for " .. player.Name .. ": " .. tostring(err))
	end
	return ok
end

return DataService
