-- UI.lua: small helpers so the HUD/menu code stays readable and consistent.
local TweenService = game:GetService("TweenService")

local UI = {}

UI.C = {
	bg = Color3.fromRGB(12, 14, 24),
	panel = Color3.fromRGB(22, 26, 42),
	panel2 = Color3.fromRGB(32, 38, 60),
	accent = Color3.fromRGB(0, 214, 255),
	gold = Color3.fromRGB(255, 196, 46),
	red = Color3.fromRGB(255, 64, 84),
	green = Color3.fromRGB(70, 230, 130),
	text = Color3.fromRGB(240, 244, 255),
	sub = Color3.fromRGB(150, 160, 190),
}

function UI.new(class, props, parent)
	local o = Instance.new(class)
	for k, v in pairs(props or {}) do
		o[k] = v
	end
	if parent then o.Parent = parent end
	return o
end

function UI.corner(parent, r)
	return UI.new("UICorner", { CornerRadius = UDim.new(0, r or 10) }, parent)
end

function UI.stroke(parent, color, thickness, transparency)
	return UI.new("UIStroke", { Color = color or UI.C.accent, Thickness = thickness or 1.5, Transparency = transparency or 0.5, ApplyStrokeMode = Enum.ApplyStrokeMode.Border }, parent)
end

function UI.panel(parent, size, pos, anchor)
	local f = UI.new("Frame", {
		Size = size, Position = pos or UDim2.new(), AnchorPoint = anchor or Vector2.zero,
		BackgroundColor3 = UI.C.panel, BackgroundTransparency = 0.12, BorderSizePixel = 0,
	}, parent)
	UI.corner(f, 12)
	UI.stroke(f, UI.C.accent, 1.5, 0.65)
	return f
end

function UI.label(parent, text, size, color, font, alignX)
	return UI.new("TextLabel", {
		BackgroundTransparency = 1, Text = text, TextSize = size or 18, TextColor3 = color or UI.C.text,
		Font = font or Enum.Font.GothamBold, TextXAlignment = alignX or Enum.TextXAlignment.Left,
		Size = UDim2.new(1, 0, 0, (size or 18) + 6),
	}, parent)
end

function UI.button(parent, text, size, color, onClick)
	local b = UI.new("TextButton", {
		Size = size, BackgroundColor3 = color or UI.C.accent, Text = text, TextColor3 = Color3.fromRGB(8, 10, 18),
		Font = Enum.Font.GothamBlack, TextSize = 16, AutoButtonColor = false, BorderSizePixel = 0,
	}, parent)
	UI.corner(b, 9)
	local base = b.BackgroundColor3
	b.MouseEnter:Connect(function() TweenService:Create(b, TweenInfo.new(0.1), { BackgroundColor3 = base:Lerp(Color3.new(1, 1, 1), 0.2) }):Play() end)
	b.MouseLeave:Connect(function() TweenService:Create(b, TweenInfo.new(0.1), { BackgroundColor3 = b:GetAttribute("Base") or base }):Play() end)
	b.MouseButton1Down:Connect(function() TweenService:Create(b, TweenInfo.new(0.06), { Size = size - UDim2.fromOffset(4, 3) }):Play() end)
	b.MouseButton1Up:Connect(function() TweenService:Create(b, TweenInfo.new(0.08), { Size = size }):Play() end)
	if onClick then b.Activated:Connect(onClick) end
	return b
end

function UI.formatNumber(n)
	n = math.floor(n + 0.5)
	local s = tostring(n)
	local out = s:reverse():gsub("(%d%d%d)", "%1,"):reverse()
	if out:sub(1, 1) == "," then out = out:sub(2) end
	return out
end

function UI.bar(parent, size, pos, fill, bg)
	local back = UI.new("Frame", { Size = size, Position = pos or UDim2.new(), BackgroundColor3 = bg or Color3.fromRGB(10, 12, 20), BorderSizePixel = 0 }, parent)
	UI.corner(back, 6)
	local f = UI.new("Frame", { Size = UDim2.new(0, 0, 1, 0), BackgroundColor3 = fill or UI.C.accent, BorderSizePixel = 0 }, back)
	UI.corner(f, 6)
	return back, f
end

return UI
