-- Menu.lua: Dealer / Garage / Upgrades / Shop / Legend.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Net = require(Shared:WaitForChild("Net"))
local UI = require(script.Parent:WaitForChild("UI"))

local player = Players.LocalPlayer
local C = UI.C
local Action = Net.Get("Action")

local Menu = {}
local gui, root, content, tabBar, msgLbl
local current = "Dealer"
local state

local function call(name, ...)
	local ok, res = pcall(function(...) return Action:InvokeServer(name, ...) end, ...)
	return ok and res or { ok = false, err = "Connection problem" }
end

local function say(text, good)
	if not msgLbl then return end
	msgLbl.Text = text or ""
	msgLbl.TextColor3 = good and C.green or C.red
end

local function refresh()
	local s = call("GetState")
	if not s or not s.ok then return end
	state = s
	Menu.Render()
end

local function clear()
	for _, c in ipairs(content:GetChildren()) do
		if not c:IsA("UIListLayout") and not c:IsA("UIPadding") then c:Destroy() end
	end
end

local function statBar(parent, label, value, max, y, color)
	UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(60, 12), Position = UDim2.fromOffset(10, y), Text = label, Font = Enum.Font.GothamBold, TextSize = 11, TextColor3 = C.sub, TextXAlignment = Enum.TextXAlignment.Left }, parent)
	local back, fill = UI.bar(parent, UDim2.fromOffset(120, 8), UDim2.fromOffset(72, y + 2), color or C.accent)
	fill.Size = UDim2.new(math.clamp(value / max, 0.04, 1), 0, 1, 0)
end

local CLASS_COLORS = {
	Starter = C.sub, Compact = C.green, Muscle = Color3.fromRGB(255, 120, 40), Sports = C.accent,
	Super = C.gold, Hyper = Color3.fromRGB(255, 80, 200), Exclusive = Color3.fromRGB(170, 90, 255),
}

local function carCard(def, mode, parent)
	local owned = state.cars[def.id]
	local card = UI.new("Frame", { BackgroundColor3 = C.panel2, BorderSizePixel = 0, Size = UDim2.fromOffset(215, 188) }, parent)
	UI.corner(card, 12)
	UI.stroke(card, CLASS_COLORS[def.class] or C.accent, 1.5, 0.45)
	UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.new(1, -20, 0, 24), Position = UDim2.fromOffset(10, 8), Text = def.name, Font = Enum.Font.GothamBlack, TextSize = 20, TextColor3 = C.text, TextXAlignment = Enum.TextXAlignment.Left }, card)
	UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.new(1, -20, 0, 14), Position = UDim2.fromOffset(10, 32), Text = def.class:upper(), Font = Enum.Font.GothamBold, TextSize = 12, TextColor3 = CLASS_COLORS[def.class] or C.accent, TextXAlignment = Enum.TextXAlignment.Left }, card)
	statBar(card, "SPEED", def.top, 380, 56, C.accent)
	statBar(card, "ACCEL", def.accel, 160, 74, C.green)
	statBar(card, "HANDLING", def.turn * def.grip, 28, 92, C.gold)
	statBar(card, "NITRO", def.nitro, 6, 110, Color3.fromRGB(255, 120, 200))
	local equipped = state.equipped == def.id
	if mode == "Dealer" then
		if owned then
			local b = UI.button(card, "OWNED", UDim2.new(1, -20, 0, 34), C.panel)
			b.Position = UDim2.fromOffset(10, 142)
			b.TextColor3 = C.sub
		elseif state.legend < def.legend then
			local b = UI.button(card, "LEGEND " .. def.legend .. " REQUIRED", UDim2.new(1, -20, 0, 34), C.panel)
			b.Position = UDim2.fromOffset(10, 142)
			b.TextColor3 = C.red
			b.TextSize = 13
		else
			local b = UI.button(card, "BUY  $" .. UI.formatNumber(def.price), UDim2.new(1, -20, 0, 34), state.cash >= def.price and C.green or C.panel, function()
				local r = call("Buy", def.id)
				say(r.ok and ("Bought " .. def.name .. "!") or r.err, r.ok)
				refresh()
			end)
			b.Position = UDim2.fromOffset(10, 142)
			if state.cash < def.price then b.TextColor3 = C.sub end
			if def.robuxProduct then
				local rb = UI.button(card, "R$", UDim2.fromOffset(44, 34), C.gold, function()
					local r = call("BuyProduct", def.robuxProduct)
					say(r.ok and (r.test and "Studio test purchase granted" or "Check the Robux prompt") or r.err, r.ok)
					refresh()
				end)
				rb.Position = UDim2.new(1, -54, 0, 142)
				b.Size = UDim2.new(1, -74, 0, 34)
			end
		end
	else
		local b = UI.button(card, equipped and "EQUIPPED" or "DRIVE THIS", UDim2.new(1, -20, 0, 34), equipped and C.panel or C.accent, function()
			if not equipped then
				call("Equip", def.id)
				refresh()
			end
		end)
		b.Position = UDim2.fromOffset(10, 142)
		if equipped then b.TextColor3 = C.green end
	end
end

local function newHolder(count)
	local rows = math.max(1, math.ceil(count / 3))
	local h = UI.new("Frame", { BackgroundTransparency = 1, Size = UDim2.fromOffset(660, rows * 198) }, content)
	UI.new("UIGridLayout", { CellSize = UDim2.fromOffset(215, 188), CellPadding = UDim2.fromOffset(10, 10), SortOrder = Enum.SortOrder.LayoutOrder }, h)
	return h
end

local function renderDealer()
	content.CanvasSize = UDim2.fromOffset(0, math.ceil(#Config.Cars / 3) * 198 + 20)
	local h = newHolder(#Config.Cars)
	for _, def in ipairs(Config.Cars) do
		carCard(def, "Dealer", h)
	end
end

local function renderGarage()
	local n = 0
	for _, def in ipairs(Config.Cars) do
		if state.cars[def.id] then n += 1 end
	end
	local h = newHolder(n)
	for _, def in ipairs(Config.Cars) do
		if state.cars[def.id] then
			carCard(def, "Garage", h)
		end
	end
	-- paint row
	local row = UI.new("Frame", { BackgroundColor3 = C.panel2, BorderSizePixel = 0, Size = UDim2.fromOffset(660, 92) }, content)
	UI.corner(row, 12)
	UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(300, 22), Position = UDim2.fromOffset(12, 6), Text = "PAINT (free)", Font = Enum.Font.GothamBlack, TextSize = 16, TextColor3 = C.text, TextXAlignment = Enum.TextXAlignment.Left }, row)
	for i, p in ipairs(Config.Paints) do
		local locked = p.legend > state.legend
		local sw = UI.new("TextButton", { Size = UDim2.fromOffset(46, 46), Position = UDim2.fromOffset(12 + (i - 1) * 52, 34), BackgroundColor3 = p.color, Text = locked and "🔒" or "", AutoButtonColor = false, TextSize = 20 }, row)
		UI.corner(sw, 10)
		if state.paintIndex == i then UI.stroke(sw, C.text, 3, 0) end
		sw.Activated:Connect(function()
			local r = call("Paint", i)
			say(r.ok and ("Painted " .. p.name) or r.err, r.ok)
			refresh()
		end)
	end
	content.CanvasSize = UDim2.fromOffset(0, math.ceil(n / 3) * 198 + 120)
end

local function renderUpgrades()
	local def = Config.CarById[state.equipped]
	local ups = state.upgrades[def.id] or {}
	content.CanvasSize = UDim2.fromOffset(0, 400)
	local head = UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(660, 30), Text = "Upgrading: " .. def.name, Font = Enum.Font.GothamBlack, TextSize = 24, TextColor3 = C.text, TextXAlignment = Enum.TextXAlignment.Left }, content)
	for _, kind in ipairs({ "engine", "tires", "nitro" }) do
		local info = Config.UpgradeKinds[kind]
		local lvl = ups[kind] or 0
		local row = UI.new("Frame", { BackgroundColor3 = C.panel2, BorderSizePixel = 0, Size = UDim2.fromOffset(660, 84) }, content)
		UI.corner(row, 12)
		UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(300, 26), Position = UDim2.fromOffset(14, 8), Text = info.name:upper(), Font = Enum.Font.GothamBlack, TextSize = 20, TextColor3 = C.accent, TextXAlignment = Enum.TextXAlignment.Left }, row)
		UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(380, 18), Position = UDim2.fromOffset(14, 36), Text = info.desc, Font = Enum.Font.Gotham, TextSize = 14, TextColor3 = C.sub, TextXAlignment = Enum.TextXAlignment.Left }, row)
		for i = 1, Config.MaxUpgrade do
			local pip = UI.new("Frame", { Size = UDim2.fromOffset(34, 10), Position = UDim2.fromOffset(14 + (i - 1) * 40, 62), BackgroundColor3 = i <= lvl and C.gold or Color3.fromRGB(10, 12, 20), BorderSizePixel = 0 }, row)
			UI.corner(pip, 4)
		end
		if lvl >= Config.MaxUpgrade then
			local b = UI.button(row, "MAXED", UDim2.fromOffset(190, 44), C.panel)
			b.Position = UDim2.new(1, -204, 0, 20)
			b.TextColor3 = C.gold
		else
			local cost = Config.UpgradeCost(def, kind, lvl)
			local b = UI.button(row, "UPGRADE  $" .. UI.formatNumber(cost), UDim2.fromOffset(190, 44), state.cash >= cost and C.green or C.panel, function()
				local r = call("Upgrade", def.id, kind)
				say(r.ok and (info.name .. " upgraded!") or r.err, r.ok)
				refresh()
			end)
			b.Position = UDim2.new(1, -204, 0, 20)
			if state.cash < cost then b.TextColor3 = C.sub end
		end
	end
end

local function shopCard(key, item, isPass)
	local row = UI.new("Frame", { BackgroundColor3 = C.panel2, BorderSizePixel = 0, Size = UDim2.fromOffset(660, 70) }, content)
	UI.corner(row, 12)
	UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(420, 24), Position = UDim2.fromOffset(14, 8), Text = item.name, Font = Enum.Font.GothamBlack, TextSize = 19, TextColor3 = C.text, TextXAlignment = Enum.TextXAlignment.Left }, row)
	UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(440, 32), Position = UDim2.fromOffset(14, 32), Text = item.desc, Font = Enum.Font.Gotham, TextSize = 13, TextColor3 = C.sub, TextXAlignment = Enum.TextXAlignment.Left, TextWrapped = true, TextYAlignment = Enum.TextYAlignment.Top }, row)
	local owned = isPass and player:GetAttribute("Pass_" .. key)
	local label = owned and "OWNED" or ("R$ " .. item.price .. (item.id == 0 and "  (test)" or ""))
	local b = UI.button(row, label, UDim2.fromOffset(170, 44), owned and C.panel or C.gold, function()
		if owned then return end
		local r = call(isPass and "BuyPass" or "BuyProduct", key)
		if r.ok then
			say(r.test and "Studio test purchase granted." or "Complete the purchase in the Roblox prompt.", true)
		else
			say(r.err or "Unavailable", false)
		end
		task.wait(0.4)
		refresh()
	end)
	b.Position = UDim2.new(1, -184, 0, 13)
	if owned then b.TextColor3 = C.green end
end

local function renderShop()
	content.CanvasSize = UDim2.fromOffset(0, (#Config.PassOrder + #Config.ProductOrder) * 78 + 80)
	UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(660, 26), Text = "PASSES (permanent)", Font = Enum.Font.GothamBlack, TextSize = 18, TextColor3 = C.accent, TextXAlignment = Enum.TextXAlignment.Left }, content)
	for _, key in ipairs(Config.PassOrder) do shopCard(key, Config.Passes[key], true) end
	UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(660, 26), Text = "BOOSTS & PACKS", Font = Enum.Font.GothamBlack, TextSize = 18, TextColor3 = C.accent, TextXAlignment = Enum.TextXAlignment.Left }, content)
	for _, key in ipairs(Config.ProductOrder) do shopCard(key, Config.Products[key], false) end
end

local function renderLegend()
	content.CanvasSize = UDim2.fromOffset(0, 640)
	local lv = state.legend
	local cost = state.legendCost
	local top = UI.new("Frame", { BackgroundColor3 = C.panel2, BorderSizePixel = 0, Size = UDim2.fromOffset(660, 150) }, content)
	UI.corner(top, 12)
	UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(500, 34), Position = UDim2.fromOffset(16, 10), Text = "LEGEND " .. lv, Font = Enum.Font.GothamBlack, TextSize = 30, TextColor3 = C.gold, TextXAlignment = Enum.TextXAlignment.Left }, top)
	UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(620, 60), Position = UDim2.fromOffset(16, 46), Text = "Rebirth for a permanent +" .. math.floor(Config.LegendBonusPerLevel * 100) .. "% cash per Legend level. Resets cash and upgrades. You KEEP every car, paint and record, and unlock new cars and perks.", Font = Enum.Font.Gotham, TextSize = 15, TextColor3 = C.sub, TextXAlignment = Enum.TextXAlignment.Left, TextWrapped = true, TextYAlignment = Enum.TextYAlignment.Top }, top)
	local b = UI.button(top, state.cash >= cost and ("BECOME LEGEND " .. (lv + 1) .. "  ($" .. UI.formatNumber(cost) .. ")") or ("NEED $" .. UI.formatNumber(cost)), UDim2.fromOffset(360, 44), state.cash >= cost and C.gold or C.panel, function()
		local r = call("Legend")
		say(r.ok and "LEGEND UNLOCKED!" or r.err, r.ok)
		refresh()
	end)
	b.Position = UDim2.fromOffset(16, 100)
	if state.cash < cost then b.TextColor3 = C.sub end
	local keys = {}
	for k in pairs(Config.LegendUnlocks) do table.insert(keys, k) end
	table.sort(keys)
	for _, k in ipairs(keys) do
		local reached = lv >= k
		local row = UI.new("TextLabel", { BackgroundColor3 = C.panel2, BorderSizePixel = 0, Size = UDim2.fromOffset(660, 34), Text = ("   Legend %d:  %s"):format(k, Config.LegendUnlocks[k]), Font = Enum.Font.GothamBold, TextSize = 14, TextColor3 = reached and C.green or C.sub, TextXAlignment = Enum.TextXAlignment.Left }, content)
		UI.corner(row, 8)
	end
end

local RENDER = { Dealer = renderDealer, Garage = renderGarage, Upgrades = renderUpgrades, Shop = renderShop, Legend = renderLegend }

function Menu.Render()
	if not root or not state then return end
	clear()
	for _, b in ipairs(tabBar:GetChildren()) do
		if b:IsA("TextButton") then
			b.BackgroundColor3 = (b.Name == current) and C.accent or C.panel2
			b.TextColor3 = (b.Name == current) and Color3.fromRGB(8, 10, 18) or C.text
		end
	end
	RENDER[current]()
end

local function build()
	gui = UI.new("ScreenGui", { Name = "NitroMenu", ResetOnSpawn = false, IgnoreGuiInset = true, ZIndexBehavior = Enum.ZIndexBehavior.Sibling, DisplayOrder = 20, Enabled = false }, player:WaitForChild("PlayerGui"))
	root = UI.panel(gui, UDim2.fromOffset(720, 520), UDim2.fromScale(0.5, 0.5), Vector2.new(0.5, 0.5))
	root.BackgroundTransparency = 0.04
	UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(400, 40), Position = UDim2.fromOffset(18, 8), Text = "NITRO STREETS", Font = Enum.Font.GothamBlack, TextSize = 28, TextColor3 = C.accent, TextXAlignment = Enum.TextXAlignment.Left }, root)
	local cashTop = UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(240, 40), Position = UDim2.new(1, -310, 0, 8), Text = "", Font = Enum.Font.GothamBlack, TextSize = 26, TextColor3 = C.gold, TextXAlignment = Enum.TextXAlignment.Right }, root)
	task.spawn(function()
		while gui.Parent do
			cashTop.Text = "$" .. UI.formatNumber(player:GetAttribute("Cash") or 0)
			task.wait(0.2)
		end
	end)
	UI.button(root, "X", UDim2.fromOffset(40, 36), C.red, function() Menu.Close() end).Position = UDim2.new(1, -52, 0, 10)
	tabBar = UI.new("Frame", { BackgroundTransparency = 1, Size = UDim2.new(1, -36, 0, 40), Position = UDim2.fromOffset(18, 54) }, root)
	UI.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 8) }, tabBar)
	for _, name in ipairs({ "Dealer", "Garage", "Upgrades", "Shop", "Legend" }) do
		local b = UI.button(tabBar, name:upper(), UDim2.fromOffset(128, 38), C.panel2, function()
			current = name
			say("")
			refresh()
		end)
		b.Name = name
		b.TextSize = 15
	end
	content = UI.new("ScrollingFrame", { Size = UDim2.new(1, -36, 1, -150), Position = UDim2.fromOffset(18, 102), BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 6, CanvasSize = UDim2.fromOffset(0, 0), AutomaticCanvasSize = Enum.AutomaticSize.Y }, root)
	UI.new("UIListLayout", { Padding = UDim.new(0, 10), SortOrder = Enum.SortOrder.LayoutOrder }, content)
	UI.new("UIPadding", { PaddingLeft = UDim.new(0, 2), PaddingTop = UDim.new(0, 2) }, content)
	msgLbl = UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.new(1, -36, 0, 24), Position = UDim2.new(0, 18, 1, -34), Text = "", Font = Enum.Font.GothamBold, TextSize = 16, TextColor3 = C.green, TextXAlignment = Enum.TextXAlignment.Left }, root)
end

function Menu.Open()
	if not gui then build() end
	gui.Enabled = true
	refresh()
end
function Menu.Close()
	if gui then gui.Enabled = false end
end
function Menu.Toggle()
	if gui and gui.Enabled then Menu.Close() else Menu.Open() end
end

Net.Get("StateChanged").OnClientEvent:Connect(function()
	if gui and gui.Enabled then refresh() end
end)

return Menu
