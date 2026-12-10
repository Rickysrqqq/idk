-- MonetizationService.lua: game passes + developer products + idempotent receipts.
-- Items with id = 0 are "not set up yet": Studio can test them for free, live servers refuse.
local Players = game:GetService("Players")
local MarketplaceService = game:GetService("MarketplaceService")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Net = require(Shared:WaitForChild("Net"))

local DataService = require(script.Parent:WaitForChild("DataService"))
local Economy = require(script.Parent:WaitForChild("EconomyService"))
local Actions = require(script.Parent:WaitForChild("Actions"))

local Notify = Net.Get("Notify")
local Monetization = {}

local function garage() return require(script.Parent:WaitForChild("GarageService")) end
local function heat() return require(script.Parent:WaitForChild("HeatService")) end

local function setPass(player, key, on)
	player:SetAttribute("Pass_" .. key, on and true or nil)
	if key == "NitroMaster" then
		garage().RefreshStats(player)
	end
end

local function grantProduct(player, key, product)
	local d = DataService.Get(player)
	if not d then return false end
	if product.kind == "cash" then
		local ipm = Economy.IncomePerMinute(player)
		local amount = math.max(product.floor, math.floor(ipm * product.minutes))
		Economy.Pay(player, amount, product.name, true)
	elseif product.kind == "boost" then
		local base = math.max(os.time(), d.boostUntil)
		d.boostUntil = base + product.minutes * 60
		Economy.Sync(player)
		Notify:FireClient(player, "banner", "2x CASH BOOST", product.minutes .. " minutes")
	elseif product.kind == "heat" then
		heat().Clear(player)
		Notify:FireClient(player, "banner", "COPS LOST", "Heat cleared")
	elseif product.kind == "car" then
		d.cars[product.carId] = true
		d.equipped = product.carId
		Economy.Sync(player)
		garage().SpawnCar(player, garage().CarPosition(player), garage().CarDir(player), true)
		Notify:FireClient(player, "banner", "NEW CAR", Config.CarById[product.carId].name)
	end
	return true
end

function Monetization.Init()
	Players.PlayerAdded:Connect(function(player)
		for key, pass in pairs(Config.Passes) do
			if pass.id ~= 0 then
				task.spawn(function()
					local ok, owns = pcall(function()
						return MarketplaceService:UserOwnsGamePassAsync(player.UserId, pass.id)
					end)
					if ok and owns then setPass(player, key, true) end
				end)
			end
		end
	end)

	MarketplaceService.PromptGamePassPurchaseFinished:Connect(function(player, passId, purchased)
		if not purchased then return end
		for key, pass in pairs(Config.Passes) do
			if pass.id == passId then
				setPass(player, key, true)
				Notify:FireClient(player, "banner", "THANK YOU!", pass.name .. " unlocked")
			end
		end
	end)

	MarketplaceService.ProcessReceipt = function(info)
		local player = Players:GetPlayerByUserId(info.PlayerId)
		if not player then return Enum.ProductPurchaseDecision.NotProcessedYet end
		local d = DataService.Get(player)
		if not d then return Enum.ProductPurchaseDecision.NotProcessedYet end
		local rid = tostring(info.PurchaseId)
		if d.receipts[rid] then return Enum.ProductPurchaseDecision.PurchaseGranted end
		local productKey, product
		for k, p in pairs(Config.Products) do
			if p.id ~= 0 and p.id == info.ProductId then productKey, product = k, p break end
		end
		if not product then return Enum.ProductPurchaseDecision.NotProcessedYet end
		if not grantProduct(player, productKey, product) then return Enum.ProductPurchaseDecision.NotProcessedYet end
		d.receipts[rid] = os.time()
		if not DataService.Save(player) then return Enum.ProductPurchaseDecision.NotProcessedYet end
		return Enum.ProductPurchaseDecision.PurchaseGranted
	end

	Actions.Register("BuyPass", function(player, key)
		local pass = Config.Passes[key]
		if not pass then return { ok = false } end
		if pass.id == 0 then
			if RunService:IsStudio() and Config.TestPurchasesInStudio then
				setPass(player, key, true)
				return { ok = true, test = true }
			end
			return { ok = false, err = "Not available yet" }
		end
		MarketplaceService:PromptGamePassPurchase(player, pass.id)
		return { ok = true }
	end)

	Actions.Register("BuyProduct", function(player, key)
		local product = Config.Products[key]
		if not product then return { ok = false } end
		if product.id == 0 then
			if RunService:IsStudio() and Config.TestPurchasesInStudio then
				grantProduct(player, key, product)
				return { ok = true, test = true }
			end
			return { ok = false, err = "Not available yet" }
		end
		MarketplaceService:PromptProductPurchase(player, product.id)
		return { ok = true }
	end)
end

return Monetization
