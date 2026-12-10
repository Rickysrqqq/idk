-- HUD.client.lua: speedometer, nitro, cash, wanted stars, delivery arrow, toasts, banners, hotkeys.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local TweenService = game:GetService("TweenService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Net = require(Shared:WaitForChild("Net"))
local UI = require(script.Parent:WaitForChild("UI"))
local InputState = require(script.Parent:WaitForChild("InputState"))

local player = Players.LocalPlayer
local C = UI.C
local Action = Net.Get("Action")

local gui = UI.new("ScreenGui", { Name = "NitroHUD", ResetOnSpawn = false, IgnoreGuiInset = true, ZIndexBehavior = Enum.ZIndexBehavior.Sibling, DisplayOrder = 5 }, player:WaitForChild("PlayerGui"))
local isTouch = UserInputService.TouchEnabled

---------------------------------------------------------------- cash + boost
local cashBox = UI.panel(gui, UDim2.fromOffset(230, 52), UDim2.fromOffset(16, 14))
local cashLbl = UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.new(1, -16, 1, 0), Position = UDim2.fromOffset(12, 0), Text = "$0", Font = Enum.Font.GothamBlack, TextSize = 30, TextColor3 = C.gold, TextXAlignment = Enum.TextXAlignment.Left }, cashBox)
local boostLbl = UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(230, 20), Position = UDim2.fromOffset(18, 70), Text = "", Font = Enum.Font.GothamBold, TextSize = 14, TextColor3 = C.green, TextXAlignment = Enum.TextXAlignment.Left }, gui)
local legendLbl = UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(230, 20), Position = UDim2.fromOffset(18, 88), Text = "", Font = Enum.Font.GothamBold, TextSize = 14, TextColor3 = C.accent, TextXAlignment = Enum.TextXAlignment.Left }, gui)

local shownCash = 0
local function updateCash()
	local target = player:GetAttribute("Cash") or 0
	shownCash += (target - shownCash) * 0.25
	if math.abs(target - shownCash) < 1 then shownCash = target end
	cashLbl.Text = "$" .. UI.formatNumber(shownCash)
end

---------------------------------------------------------------- menu button
local menuBtn = UI.button(gui, "GARAGE & SHOP  [G]", UDim2.fromOffset(190, 38), C.accent, function() end)
menuBtn.Position = UDim2.fromOffset(16, 112)

---------------------------------------------------------------- heat
local heatBox = UI.new("Frame", { BackgroundTransparency = 1, Size = UDim2.fromOffset(300, 90), AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 14) }, gui)
local stars = {}
for i = 1, 5 do
	stars[i] = UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(52, 52), Position = UDim2.fromOffset((i - 1) * 56, 0), Text = "★", Font = Enum.Font.GothamBlack, TextSize = 46, TextColor3 = Color3.fromRGB(70, 74, 92) }, heatBox)
end
local heatText = UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.new(1, 0, 0, 22), Position = UDim2.fromOffset(0, 54), Text = "", Font = Enum.Font.GothamBlack, TextSize = 18, TextColor3 = C.text }, heatBox)
local bustBack, bustFill = UI.bar(heatBox, UDim2.fromOffset(280, 8), UDim2.fromOffset(0, 80), C.red)
bustBack.Visible = false
local flash = false

---------------------------------------------------------------- speedometer
local speedBox = UI.panel(gui, UDim2.fromOffset(300, 118), UDim2.new(0.5, 0, 1, -18), Vector2.new(0.5, 1))
local speedLbl = UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(190, 70), Position = UDim2.fromOffset(10, 4), Text = "0", Font = Enum.Font.GothamBlack, TextSize = 64, TextColor3 = C.text, TextXAlignment = Enum.TextXAlignment.Right }, speedBox)
UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(80, 20), Position = UDim2.fromOffset(206, 38), Text = "MPH", Font = Enum.Font.GothamBold, TextSize = 18, TextColor3 = C.sub, TextXAlignment = Enum.TextXAlignment.Left }, speedBox)
local nitroBack, nitroFill = UI.bar(speedBox, UDim2.new(1, -28, 0, 14), UDim2.fromOffset(14, 78), C.accent)
UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(60, 12), Position = UDim2.fromOffset(16, 96), Text = "NITRO", Font = Enum.Font.GothamBold, TextSize = 11, TextColor3 = C.sub, TextXAlignment = Enum.TextXAlignment.Left }, speedBox)
local driftLbl = UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(240, 36), AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -146), Text = "", Font = Enum.Font.GothamBlack, TextSize = 30, TextColor3 = C.gold }, gui)

---------------------------------------------------------------- job panel + arrow
local jobBox = UI.panel(gui, UDim2.fromOffset(240, 104), UDim2.new(1, -16, 0, 14), Vector2.new(1, 0))
local jobTitle = UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.new(1, -16, 0, 22), Position = UDim2.fromOffset(12, 6), Text = "DELIVERY", Font = Enum.Font.GothamBlack, TextSize = 18, TextColor3 = C.accent, TextXAlignment = Enum.TextXAlignment.Left }, jobBox)
local jobInfo = UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.new(1, -16, 0, 60), Position = UDim2.fromOffset(12, 30), Text = "", Font = Enum.Font.GothamBold, TextSize = 15, TextColor3 = C.text, TextXAlignment = Enum.TextXAlignment.Left, TextYAlignment = Enum.TextYAlignment.Top }, jobBox)
local arrow = UI.new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(60, 60), AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.new(0.5, 0, 0.3, 0), Text = "▲", Font = Enum.Font.GothamBlack, TextSize = 46, TextColor3 = C.gold, Visible = false }, gui)

local beacon
local function setBeacon()
	local pos = player:GetAttribute("JobPos")
	if not pos then
		if beacon then beacon:Destroy() beacon = nil end
		return
	end
	if not beacon then
		beacon = UI.new("Part", { Anchored = true, CanCollide = false, CanQuery = false, CanTouch = false, CastShadow = false, Material = Enum.Material.Neon, Size = Vector3.new(12, 600, 12), Transparency = 0.55 }, workspace)
	end
	beacon.Position = Vector3.new(pos.X, 300, pos.Z)
	beacon.Color = player:GetAttribute("JobHot") and C.red or C.gold
end
player:GetAttributeChangedSignal("JobPos"):Connect(setBeacon)
player:GetAttributeChangedSignal("JobHot"):Connect(setBeacon)

---------------------------------------------------------------- toasts + banners
local toastHolder = UI.new("Frame", { BackgroundTransparency = 1, Size = UDim2.fromOffset(300, 260), Position = UDim2.new(0, 16, 0.5, -90) }, gui)
UI.new("UIListLayout", { VerticalAlignment = Enum.VerticalAlignment.Bottom, Padding = UDim.new(0, 6), SortOrder = Enum.SortOrder.LayoutOrder }, toastHolder)
local toastOrder = 0

local function toast(text, color)
	toastOrder += 1
	local f = UI.new("TextLabel", { Size = UDim2.fromOffset(280, 34), BackgroundColor3 = C.panel, BackgroundTransparency = 0.15, Text = "  " .. text, TextXAlignment = Enum.TextXAlignment.Left, Font = Enum.Font.GothamBlack, TextSize = 18, TextColor3 = color or C.gold, LayoutOrder = toastOrder }, toastHolder)
	UI.corner(f, 8)
	UI.stroke(f, color or C.gold, 1.2, 0.5)
	f.Position = UDim2.fromOffset(-300, 0)
	task.delay(3.4, function()
		TweenService:Create(f, TweenInfo.new(0.4), { BackgroundTransparency = 1, TextTransparency = 1 }):Play()
		task.wait(0.45)
		f:Destroy()
	end)
end

local bannerTitle = UI.new("TextLabel", { BackgroundTransparency = 1, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.new(0.5, 0, 0.32, 0), Size = UDim2.fromOffset(700, 80), Text = "", Font = Enum.Font.GothamBlack, TextSize = 64, TextColor3 = C.gold, TextTransparency = 1 }, gui)
local bannerSub = UI.new("TextLabel", { BackgroundTransparency = 1, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.new(0.5, 0, 0.32, 56), Size = UDim2.fromOffset(700, 36), Text = "", Font = Enum.Font.GothamBold, TextSize = 24, TextColor3 = C.text, TextTransparency = 1 }, gui)
local bannerToken = 0
local function banner(title, sub)
	bannerToken += 1
	local my = bannerToken
	local col = C.gold
	if title == "BUSTED" or title == "WANTED" or title == "SPEED CAMERA!" or title == "HOT DELIVERY" or title == "DELIVERY FAILED" then col = C.red end
	if title == "ESCAPED!" then col = C.green end
	bannerTitle.Text, bannerSub.Text = title, sub or ""
	bannerTitle.TextColor3 = col
	bannerTitle.TextTransparency, bannerSub.TextTransparency = 0, 0
	bannerTitle.TextSize = 90
	TweenService:Create(bannerTitle, TweenInfo.new(0.25, Enum.EasingStyle.Back), { TextSize = 64 }):Play()
	task.delay(2.6, function()
		if my == bannerToken then
			TweenService:Create(bannerTitle, TweenInfo.new(0.5), { TextTransparency = 1 }):Play()
			TweenService:Create(bannerSub, TweenInfo.new(0.5), { TextTransparency = 1 }):Play()
		end
	end)
end

Net.Get("Notify").OnClientEvent:Connect(function(kind, a, b)
	if kind == "cash" then
		toast(("+$%s  %s"):format(UI.formatNumber(b or 0), a or ""), C.gold)
	elseif kind == "banner" then
		banner(a, b)
	end
end)

---------------------------------------------------------------- buttons / hotkeys
local function call(name, ...)
	local ok, res = pcall(function(...) return Action:InvokeServer(name, ...) end, ...)
	return ok and res or { ok = false }
end

local function seated()
	local ch = player.Character
	local hum = ch and ch:FindFirstChildOfClass("Humanoid")
	return hum and hum.SeatPart ~= nil
end

local carBtn = UI.button(gui, "EXIT CAR [F]", UDim2.fromOffset(150, 38), C.panel2, function()
	call(seated() and "ExitCar" or "EnterCar")
end)
carBtn.TextColor3 = C.text
carBtn.Position = UDim2.new(1, -166, 1, -60)
local resetBtn = UI.button(gui, "RESET CAR [R]", UDim2.fromOffset(150, 38), C.panel2, function() call("ResetCar") end)
resetBtn.TextColor3 = C.text
resetBtn.Position = UDim2.new(1, -166, 1, -104)

if isTouch then
	local nitro = UI.button(gui, "NITRO", UDim2.fromOffset(110, 110), C.accent)
	nitro.AnchorPoint = Vector2.new(1, 1)
	nitro.Position = UDim2.new(1, -24, 1, -140)
	UI.corner(nitro, 60)
	nitro.InputBegan:Connect(function(i) if i.UserInputType == Enum.UserInputType.Touch then InputState.nitroHeld = true end end)
	nitro.InputEnded:Connect(function(i) if i.UserInputType == Enum.UserInputType.Touch then InputState.nitroHeld = false end end)
	local brake = UI.button(gui, "DRIFT", UDim2.fromOffset(96, 96), C.gold)
	brake.AnchorPoint = Vector2.new(1, 1)
	brake.Position = UDim2.new(1, -150, 1, -80)
	UI.corner(brake, 50)
	brake.InputBegan:Connect(function(i) if i.UserInputType == Enum.UserInputType.Touch then InputState.handbrakeHeld = true end end)
	brake.InputEnded:Connect(function(i) if i.UserInputType == Enum.UserInputType.Touch then InputState.handbrakeHeld = false end end)
end

local Menu = require(script.Parent:WaitForChild("Menu"))
menuBtn.Activated:Connect(function() Menu.Toggle() end)

UserInputService.InputBegan:Connect(function(input, processed)
	if processed then return end
	if input.KeyCode == Enum.KeyCode.G then
		Menu.Toggle()
	elseif input.KeyCode == Enum.KeyCode.F then
		call(seated() and "ExitCar" or "EnterCar")
	elseif input.KeyCode == Enum.KeyCode.R then
		call("ResetCar")
	end
end)

---------------------------------------------------------------- per-frame
local camera = workspace.CurrentCamera
RunService.RenderStepped:Connect(function(dt)
	camera = workspace.CurrentCamera
	updateCash()

	local legend = player:GetAttribute("Legend") or 0
	legendLbl.Text = legend > 0 and ("LEGEND " .. legend) or ""
	local bu = player:GetAttribute("BoostUntil") or 0
	local left = bu - workspace:GetServerTimeNow()
	boostLbl.Text = left > 0 and ("2x CASH  " .. math.floor(left / 60) .. "m " .. math.floor(left % 60) .. "s") or ""

	-- speed
	local mph = InputState.speed * 0.625
	speedLbl.Text = tostring(math.floor(mph + 0.5))
	speedLbl.TextColor3 = InputState.nitroActive and C.accent or C.text
	nitroFill.Size = UDim2.new(math.clamp(InputState.nitro / InputState.nitroMax, 0, 1), 0, 1, 0)
	nitroFill.BackgroundColor3 = InputState.nitroActive and C.gold or C.accent
	speedBox.Visible = InputState.driving
	carBtn.Text = seated() and "EXIT CAR [F]" or "ENTER CAR [F]"

	local ds = player:GetAttribute("DriftScore") or 0
	driftLbl.Text = ds > 0 and ("DRIFT  " .. ds) or ""

	-- heat
	local sc = player:GetAttribute("HeatStars") or 0
	flash = (math.floor(os.clock() * 4) % 2) == 0
	for i = 1, 5 do
		stars[i].TextColor3 = (i <= sc) and (flash and C.red or Color3.fromRGB(70, 130, 255)) or Color3.fromRGB(70, 74, 92)
	end
	local unseen = player:GetAttribute("Unseen") or 0
	if sc > 0 then
		local remain = math.max(0, 14 - unseen)
		heatText.Text = unseen > 0.5 and ("LOSING THEM...  " .. math.ceil(remain) .. "s") or "COPS IN PURSUIT"
		heatText.TextColor3 = unseen > 0.5 and C.green or C.red
	else
		heatText.Text = ""
	end
	local bust = player:GetAttribute("Bust") or 0
	bustBack.Visible = bust > 0
	bustFill.Size = UDim2.new(bust, 0, 1, 0)
	if bust > 0 then heatText.Text = "BUSTING...  GET MOVING!" heatText.TextColor3 = C.red end

	-- job
	local jp = player:GetAttribute("JobPos")
	local ch = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
	if jp and ch then
		local hot = player:GetAttribute("JobHot")
		jobTitle.Text = hot and "HOT DELIVERY" or "DELIVERY"
		jobTitle.TextColor3 = hot and C.red or C.accent
		local dist = (Vector3.new(jp.X, 0, jp.Z) - Vector3.new(ch.Position.X, 0, ch.Position.Z)).Magnitude
		local t = (player:GetAttribute("JobExpires") or 0) - workspace:GetServerTimeNow()
		jobInfo.Text = ("%d m\nPays $%s\nTime  %ds"):format(math.floor(dist * 0.28), UI.formatNumber(player:GetAttribute("JobReward") or 0), math.max(0, math.floor(t)))
		jobBox.Visible = true
		-- arrow relative to camera
		local dir = Vector3.new(jp.X - ch.Position.X, 0, jp.Z - ch.Position.Z)
		if dir.Magnitude > 1 and InputState.driving then
			local look = camera.CFrame.LookVector
			local ang = math.atan2(dir.X, -dir.Z) - math.atan2(look.X, -look.Z)
			arrow.Rotation = math.deg(ang)
			arrow.TextColor3 = hot and C.red or C.gold
			arrow.Visible = dist > 40
		else
			arrow.Visible = false
		end
	else
		jobBox.Visible = false
		arrow.Visible = false
	end
end)

task.defer(setBeacon)
