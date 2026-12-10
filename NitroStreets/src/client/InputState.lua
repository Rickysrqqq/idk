-- InputState.lua: tiny shared table between client scripts (touch buttons, HUD readouts).
return {
	nitroHeld = false,
	handbrakeHeld = false,
	driving = false,
	speed = 0, -- studs/s
	top = 150,
	nitro = 0,
	nitroMax = 1,
	nitroActive = false,
	drifting = false,
	camera = nil,
}
