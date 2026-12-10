-- WorldGen.lua
-- Builds the whole city procedurally: roads, lane markings, blocks, buildings with lit windows,
-- parks, jump plazas, street lights, speed cameras, invisible walls.
-- Deterministic (seeded) so the city is the same every server.

local CollectionService = game:GetService("CollectionService")

local WorldGen = {}

local CELL = 150
local ROAD = 40
local R = 4 -- grid radius: intersections from -R..R
local EXTENT = (R + 0.5) * CELL

WorldGen.CELL = CELL
WorldGen.ROAD = ROAD
WorldGen.R = R
WorldGen.EXTENT = EXTENT

local rng = Random.new(20260101)

local BUILDING_COLORS = {
	Color3.fromRGB(58, 64, 82), Color3.fromRGB(78, 70, 96), Color3.fromRGB(46, 78, 96),
	Color3.fromRGB(96, 70, 70), Color3.fromRGB(70, 86, 70), Color3.fromRGB(104, 100, 112),
	Color3.fromRGB(40, 48, 64), Color3.fromRGB(120, 92, 70),
}
local NEON_COLORS = {
	Color3.fromRGB(0, 220, 255), Color3.fromRGB(255, 60, 200), Color3.fromRGB(255, 190, 40),
	Color3.fromRGB(120, 255, 120), Color3.fromRGB(160, 100, 255),
}

local function mk(parent, name, size, cf, color, material)
	local p = Instance.new("Part")
	p.Name = name
	p.Anchored = true
	p.Size = size
	p.CFrame = cf
	p.Color = color
	p.Material = material or Enum.Material.SmoothPlastic
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = parent
	return p
end

local function building(parent, cx, cz, w, d, h, colorIdx)
	local col = BUILDING_COLORS[colorIdx]
	local neon = NEON_COLORS[rng:NextInteger(1, #NEON_COLORS)]
	local base = 0.4
	local b = mk(parent, "Building", Vector3.new(w, h, d), CFrame.new(cx, base + h / 2, cz), col, Enum.Material.Concrete)
	b.Reflectance = 0.04

	-- roof trim + antenna
	local trim = mk(parent, "Trim", Vector3.new(w + 1, 1, d + 1), CFrame.new(cx, base + h + 0.5, cz), Color3.fromRGB(30, 32, 40), Enum.Material.Metal)
	trim.CanCollide = false
	local band = mk(parent, "NeonBand", Vector3.new(w + 0.3, 0.8, d + 0.3), CFrame.new(cx, base + h - 3, cz), neon, Enum.Material.Neon)
	band.CanCollide = false
	band.CanQuery = false

	-- lit window strips on the four faces
	local floors = math.max(1, math.floor(h / 14))
	local winCol = Color3.fromRGB(255, 226, 150)
	for fl = 1, floors do
		local y = base + fl * (h / (floors + 1))
		if rng:NextNumber() < 0.85 then
			for _, face in ipairs({ { 0, 1 }, { 0, -1 }, { 1, 0 }, { -1, 0 } }) do
				if rng:NextNumber() < 0.7 then
					local fx, fz = face[1], face[2]
					local sz = (fx == 0) and Vector3.new(w * 0.78, 2.2, 0.35) or Vector3.new(0.35, 2.2, d * 0.78)
					local pos = Vector3.new(cx + fx * (w / 2 + 0.1), y, cz + fz * (d / 2 + 0.1))
					local win = mk(parent, "Windows", sz, CFrame.new(pos), winCol, Enum.Material.Neon)
					win.Transparency = 0.2 + rng:NextNumber() * 0.5
					win.CanCollide = false
					win.CanQuery = false
					win.CanTouch = false
				end
			end
		end
	end
end

local function tree(parent, x, z)
	local h = rng:NextNumber(10, 16)
	local trunk = mk(parent, "Trunk", Vector3.new(1.6, h * 0.5, 1.6), CFrame.new(x, 0.4 + h * 0.25, z), Color3.fromRGB(96, 66, 40), Enum.Material.Wood)
	trunk.CanCollide = true
	local crown = Instance.new("Part")
	crown.Name = "Crown"
	crown.Shape = Enum.PartType.Ball
	crown.Anchored = true
	crown.Size = Vector3.new(h * 0.9, h * 0.9, h * 0.9)
	crown.Position = Vector3.new(x, 0.4 + h * 0.6, z)
	crown.Color = Color3.fromRGB(46 + rng:NextInteger(0, 30), 120 + rng:NextInteger(0, 40), 50)
	crown.Material = Enum.Material.Grass
	crown.CanCollide = false
	crown.Parent = parent
end

local function ramp(parent, x, z, yaw, length, width, angleDeg)
	local a = math.rad(angleDeg)
	local thick = 3
	local yc = (length / 2) * math.sin(a) + (thick / 2) * math.cos(a) - 0.5
	local base = CFrame.new(x, 0, z) * CFrame.Angles(0, yaw, 0)
	local p = mk(parent, "Ramp", Vector3.new(width, thick, length), base * CFrame.new(0, yc, 0) * CFrame.Angles(a, 0, 0), Color3.fromRGB(255, 190, 40), Enum.Material.SmoothPlastic)
	-- chevron stripes
	for i = 1, 4 do
		local s = mk(parent, "RampStripe", Vector3.new(width * 0.8, 0.12, 1.6), base * CFrame.new(0, yc + (thick / 2 + 0.07) / math.cos(a), 0) * CFrame.Angles(a, 0, 0) * CFrame.new(0, 0, (i - 2.5) * (length / 5)), Color3.fromRGB(20, 20, 24))
		s.CanCollide = false
	end
	return p
end

function WorldGen.Build()
	local world = Instance.new("Folder")
	world.Name = "World"
	local roads = Instance.new("Folder")
	roads.Name = "Roads"
	roads.Parent = world
	local blocks = Instance.new("Folder")
	blocks.Name = "Blocks"
	blocks.Parent = world
	local props = Instance.new("Folder")
	props.Name = "Props"
	props.Parent = world

	local cars = Instance.new("Folder")
	cars.Name = "Cars"
	cars.Parent = workspace

	-- Ground slab
	local size = EXTENT * 2 + 500
	local ground = mk(world, "Ground", Vector3.new(size, 2, size), CFrame.new(0, -1, 0), Color3.fromRGB(34, 38, 46), Enum.Material.Concrete)
	ground.Name = "Ground"

	local asphalt = Color3.fromRGB(38, 40, 46)
	local len = EXTENT * 2

	-- Roads
	for i = -R, R do
		local c = i * CELL
		mk(roads, "RoadH", Vector3.new(len, 0.2, ROAD), CFrame.new(0, 0.1, c), asphalt, Enum.Material.Asphalt)
		mk(roads, "RoadV", Vector3.new(ROAD, 0.2, len), CFrame.new(c, 0.1, 0), asphalt, Enum.Material.Asphalt)
	end
	-- Lane markings: dashed center + solid edge lines (skip intersections)
	local dashCol = Color3.fromRGB(255, 205, 60)
	local edgeCol = Color3.fromRGB(230, 232, 240)
	for i = -R, R do
		local c = i * CELL
		-- along X (horizontal road at z = c)
		local x = -EXTENT + 10
		while x < EXTENT - 10 do
			local nearInter = math.abs(((x + EXTENT) % CELL) - CELL / 2) < ROAD / 2 + 4
			if not nearInter then
				local d1 = mk(roads, "Dash", Vector3.new(9, 0.06, 0.5), CFrame.new(x, 0.23, c), dashCol)
				d1.CanCollide = false
				d1.CanQuery = false
				local d2 = mk(roads, "Dash", Vector3.new(0.5, 0.06, 9), CFrame.new(c, 0.23, x), dashCol)
				d2.CanCollide = false
				d2.CanQuery = false
			end
			x += 20
		end
		-- edge lines along each road segment between intersections
		for j = -R, R - 1 do
			local mid = (j + 0.5) * CELL
			local segLen = CELL - ROAD - 4
			for _, sgn in ipairs({ -1, 1 }) do
				local e1 = mk(roads, "Edge", Vector3.new(segLen, 0.06, 0.45), CFrame.new(mid, 0.23, c + sgn * (ROAD / 2 - 1.5)), edgeCol)
				e1.CanCollide = false
				e1.CanQuery = false
				local e2 = mk(roads, "Edge", Vector3.new(0.45, 0.06, segLen), CFrame.new(c + sgn * (ROAD / 2 - 1.5), 0.23, mid), edgeCol)
				e2.CanCollide = false
				e2.CanQuery = false
			end
		end
	end

	-- Blocks
	local blockSize = CELL - ROAD
	for i = -R, R - 1 do
		for j = -R, R - 1 do
			local cx, cz = (i + 0.5) * CELL, (j + 0.5) * CELL
			local slab = mk(blocks, "Sidewalk", Vector3.new(blockSize, 0.4, blockSize), CFrame.new(cx, 0.2, cz), Color3.fromRGB(122, 124, 132), Enum.Material.Concrete)
			slab.Name = "Sidewalk"
			local roll = rng:NextNumber()
			local distCenter = math.sqrt(cx * cx + cz * cz) / EXTENT
			if roll < 0.14 then
				-- park
				mk(blocks, "Grass", Vector3.new(blockSize - 8, 0.2, blockSize - 8), CFrame.new(cx, 0.5, cz), Color3.fromRGB(70, 140, 60), Enum.Material.Grass).CanCollide = false
				for _ = 1, 9 do
					tree(blocks, cx + rng:NextNumber(-blockSize / 2 + 8, blockSize / 2 - 8), cz + rng:NextNumber(-blockSize / 2 + 8, blockSize / 2 - 8))
				end
			elseif roll < 0.26 then
				-- jump plaza: two ramps facing each other across a gap
				mk(blocks, "Plaza", Vector3.new(blockSize - 6, 0.2, blockSize - 6), CFrame.new(cx, 0.5, cz), Color3.fromRGB(70, 72, 82), Enum.Material.Slate).CanCollide = false
				ramp(blocks, cx, cz - 30, 0, 36, 24, 16)
				ramp(blocks, cx, cz + 30, math.pi, 36, 24, 16)
			else
				-- 2x2 building lots
				local lot = (blockSize - 12) / 2
				for ix = 0, 1 do
					for iz = 0, 1 do
						if rng:NextNumber() < 0.88 then
							local hx = cx + (ix - 0.5) * (lot + 4)
							local hz = cz + (iz - 0.5) * (lot + 4)
							local h = rng:NextNumber(26, 70) + (1 - distCenter) * rng:NextNumber(20, 150)
							building(blocks, hx, hz, lot - 2, lot - 2, h, rng:NextInteger(1, #BUILDING_COLORS))
						end
					end
				end
			end
		end
	end

	-- Street lights (at corners of every other intersection) + speed cameras
	local cameras = {}
	local lights = {}
	for i = -R, R do
		for j = -R, R do
			local ix, iz = i * CELL, j * CELL
			if (i + j) % 2 == 0 then
				local ox = ROAD / 2 + 3
				local pole = mk(props, "LightPole", Vector3.new(1, 24, 1), CFrame.new(ix + ox, 12, iz + ox), Color3.fromRGB(40, 42, 50), Enum.Material.Metal)
				local head = mk(props, "LightHead", Vector3.new(5, 0.8, 2), CFrame.new(ix + ox - 2, 24.4, iz + ox), Color3.fromRGB(255, 214, 140), Enum.Material.Neon)
				head.CanCollide = false
				local pl = Instance.new("PointLight")
				pl.Color = Color3.fromRGB(255, 200, 130)
				pl.Range = 62
				pl.Brightness = 1.6
				pl.Shadows = false
				pl.Parent = head
				CollectionService:AddTag(pl, "StreetLight")
				lights[#lights + 1] = pl
			end
			-- speed camera at a few intersections
			if (i * 3 + j * 5) % 7 == 0 and math.abs(i) < R and math.abs(j) < R then
				local post = mk(props, "CamPost", Vector3.new(1.2, 16, 1.2), CFrame.new(ix - ROAD / 2 - 2, 8, iz - ROAD / 2 - 2), Color3.fromRGB(70, 74, 86), Enum.Material.Metal)
				local box = mk(props, "CamBox", Vector3.new(4, 2.4, 3), CFrame.new(ix - ROAD / 2 - 2, 16.6, iz - ROAD / 2 + 1), Color3.fromRGB(230, 230, 236), Enum.Material.SmoothPlastic)
				box.CanCollide = false
				local eye = mk(props, "CamEye", Vector3.new(1.4, 1.4, 0.5), CFrame.new(ix - ROAD / 2 - 2, 16.6, iz - ROAD / 2 + 2.6), Color3.fromRGB(255, 40, 40), Enum.Material.Neon)
				eye.CanCollide = false
				cameras[#cameras + 1] = Vector3.new(ix, 0, iz)
			end
		end
	end

	-- Invisible boundary walls
	local wallH, wallT = 200, 10
	local w1 = mk(world, "Wall", Vector3.new(len + 200, wallH, wallT), CFrame.new(0, wallH / 2, -EXTENT - 40), Color3.new(), Enum.Material.SmoothPlastic)
	local w2 = mk(world, "Wall", Vector3.new(len + 200, wallH, wallT), CFrame.new(0, wallH / 2, EXTENT + 40), Color3.new(), Enum.Material.SmoothPlastic)
	local w3 = mk(world, "Wall", Vector3.new(wallT, wallH, len + 200), CFrame.new(-EXTENT - 40, wallH / 2, 0), Color3.new(), Enum.Material.SmoothPlastic)
	local w4 = mk(world, "Wall", Vector3.new(wallT, wallH, len + 200), CFrame.new(EXTENT + 40, wallH / 2, 0), Color3.new(), Enum.Material.SmoothPlastic)
	for _, w in ipairs({ w1, w2, w3, w4 }) do
		w.Transparency = 1
		w.CanQuery = false
	end

	-- Spawn
	local spawn = Instance.new("SpawnLocation")
	spawn.Name = "SpawnLocation"
	spawn.Anchored = true
	spawn.Size = Vector3.new(8, 1, 8)
	spawn.CFrame = CFrame.new(10, 1.2, -10)
	spawn.Transparency = 1
	spawn.CanCollide = false
	spawn.Neutral = true
	spawn.Duration = 0
	spawn.Parent = world

	world.Parent = workspace

	WorldGen.Cameras = cameras
	WorldGen.StreetLights = lights

	-- Where a car spawns when you join (center of the crossing, facing north along the road)
	WorldGen.SpawnCFrame = CFrame.new(-8, 0.3, 40) * CFrame.Angles(0, 0, 0)
	return world
end

-- Random point on the road network, returned with a heading (for AI + jobs)
function WorldGen.RandomRoadPoint()
	local line = rng:NextInteger(-R, R) * CELL
	local along = (math.random() * 2 - 1) * (EXTENT - 40)
	local lane = (math.random() < 0.5 and -1 or 1) * ROAD * 0.22
	if math.random() < 0.5 then
		return Vector3.new(along, 0.3, line + lane), (lane > 0) and Vector3.new(-1, 0, 0) or Vector3.new(1, 0, 0)
	else
		return Vector3.new(line + lane, 0.3, along), (lane > 0) and Vector3.new(0, 0, 1) or Vector3.new(0, 0, -1)
	end
end

-- Snap any world position to the nearest road centerline point + heading
function WorldGen.NearestRoadPoint(pos)
	local best, bestD, bestDir = nil, math.huge, Vector3.new(0, 0, -1)
	for i = -R, R do
		local c = i * CELL
		-- horizontal road at z=c
		local px = math.clamp(pos.X, -EXTENT + 30, EXTENT - 30)
		local d1 = math.abs(pos.Z - c)
		if d1 < bestD then
			bestD = d1
			best = Vector3.new(px, 0.3, c + ROAD * 0.22)
			bestDir = Vector3.new(-1, 0, 0)
		end
		local pz = math.clamp(pos.Z, -EXTENT + 30, EXTENT - 30)
		local d2 = math.abs(pos.X - c)
		if d2 < bestD then
			bestD = d2
			best = Vector3.new(c + ROAD * 0.22, 0.3, pz)
			bestDir = Vector3.new(0, 0, 1)
		end
	end
	return best, bestDir
end

function WorldGen.RandomIntersection()
	return Vector3.new(rng:NextInteger(-R, R) * CELL, 0.3, rng:NextInteger(-R, R) * CELL)
end

return WorldGen
