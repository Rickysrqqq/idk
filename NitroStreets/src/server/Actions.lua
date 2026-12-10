-- Actions.lua: tiny RPC router for the single RemoteFunction "Action".
local Actions = {}
local handlers = {}
local lastCall = {}

function Actions.Register(name, fn)
	handlers[name] = fn
end

function Actions.Handle(player, name, ...)
	if type(name) ~= "string" then
		return nil
	end
	local h = handlers[name]
	if not h then
		return nil
	end
	-- simple per-player rate limit (0.12s per action name)
	if name ~= "GetState" then
		local key = tostring(player.UserId) .. name
		local now = os.clock()
		if lastCall[key] and now - lastCall[key] < 0.12 then
			return { ok = false, err = "Slow down" }
		end
		lastCall[key] = now
	end
	local ok, res = pcall(h, player, ...)
	if not ok then
		warn("[NitroStreets] action " .. name .. " failed: " .. tostring(res))
		return { ok = false, err = "Server error" }
	end
	return res
end

return Actions
