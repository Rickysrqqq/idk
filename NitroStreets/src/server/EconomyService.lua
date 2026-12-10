-- EconomyService.lua: all cash goes through here so multipliers/boosts/passes are applied once.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Net = require(Shared:WaitForChild("Net"))
local DataService = require(script.Parent:WaitForChild("DataService"))

local Economy = {}
local Notify = Net.Get("Notify")

function Economy.Sync(player)
	local d = DataService.Get(player)
	if not d then return end
	player:SetAttribute("Cash", d.cash)
	player:SetAttribute("Legend", d.legend)
	player:SetAttribute("Equipped", d.equipped)
	player:SetAttribute("BoostUntil", d.boostUntil)
	Net.Get("StateChanged"):FireClient(player)
end

function Economy.Multiplier(player)
	local d = DataService.Get(player)
	if not d then return 1 end
	local boost = d.boostUntil > os.time()
	return Config.CashMultiplier(d.legend, player:GetAttribute("Pass_DoubleCash"), player:GetAttribute("Pass_VIP"), boost)
end

-- base amount is multiplied by the player's cash multiplier
function Economy.Pay(player, base, label, noMultiplier)
	local d = DataService.Get(player)
	if not d or base <= 0 then return 0 end
	local amt = math.floor(base * (noMultiplier and 1 or Economy.Multiplier(player)) + 0.5)
	d.cash += amt
	d.stats.lifetime += amt
	Economy.Sync(player)
	Notify:FireClient(player, "cash", label or "", amt)
	return amt
end

function Economy.Spend(player, cost)
	local d = DataService.Get(player)
	if not d or cost < 0 or d.cash < cost then
		return false
	end
	d.cash -= cost
	Economy.Sync(player)
	return true
end

-- Rolling income estimate (cash per minute) used to scale cash packs so they stay relevant.
function Economy.IncomePerMinute(player)
	local d = DataService.Get(player)
	if not d then return 0 end
	local minutes = math.max(10, d.stats.playSeconds / 60)
	return d.stats.lifetime / minutes
end

return Economy
