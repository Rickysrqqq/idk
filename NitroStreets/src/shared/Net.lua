-- Net.lua: creates (server) and fetches (client) all remotes.
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Net = {}

local NAMES = {
	Events = { "Notify", "Banner", "StateChanged" },
	Functions = { "Action" },
}

if RunService:IsServer() then
	local folder = ReplicatedStorage:FindFirstChild("Remotes")
	if not folder then
		folder = Instance.new("Folder")
		folder.Name = "Remotes"
		folder.Parent = ReplicatedStorage
		for _, n in ipairs(NAMES.Events) do
			local e = Instance.new("RemoteEvent")
			e.Name = n
			e.Parent = folder
		end
		for _, n in ipairs(NAMES.Functions) do
			local f = Instance.new("RemoteFunction")
			f.Name = n
			f.Parent = folder
		end
	end
	function Net.Get(name)
		return folder:WaitForChild(name)
	end
else
	function Net.Get(name)
		return ReplicatedStorage:WaitForChild("Remotes"):WaitForChild(name)
	end
end

return Net
