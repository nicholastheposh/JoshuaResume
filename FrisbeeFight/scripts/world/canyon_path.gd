class_name CanyonPath
extends RefCounted

# A winding, descending canyon described by a centreline path and a cross-section
# profile. Each wall is a staircase of TIERS concave quarter-pipes: a bank that
# curves up to a rounded lip, then a flat ledge, then the next bank. Riding a
# tier at speed feels like carving a half-pipe, and every tier is a new layer of
# curves at a different height.

const STEP := 6.0
const LENGTH := 7200.0
const TIERS := 4
const TIER_RISE := 115.0
const LEDGE := 30.0
const PLATEAU_HEIGHT := TIERS * TIER_RISE
const HALF_SPAN := 620.0
const START_Y := 1000.0

var seed_value := 7
var count := 0
var points := PackedVector3Array()
var forwards := PackedVector3Array()
var rights := PackedVector3Array()
var ups := PackedVector3Array()
var banks := PackedFloat32Array()
var half_widths := PackedFloat32Array()
var radii := PackedFloat32Array()
var curvatures := PackedFloat32Array()
var min_y := 0.0

var _noise := FastNoiseLite.new()
var _columns: Array[float] = []


func _init(p_seed := 7) -> void:
	seed_value = p_seed
	_noise.seed = p_seed
	_noise.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	_noise.frequency = 1.0
	_build_path()
	_build_columns()


func _curvature(s: float) -> float:
	var ramp := smoothstep(300.0, 800.0, s)
	return ramp * (0.0012 * sin(s * 0.0023 + 0.6) + 0.0005 * sin(s * 0.0061 + 2.1))


func _slope(s: float) -> float:
	var ramp := smoothstep(120.0, 500.0, s)
	return -ramp * (0.085 + 0.05 * sin(s * 0.0041 + 1.2) + 0.025 * sin(s * 0.011))


func _build_path() -> void:
	count = int(LENGTH / STEP) + 1
	points.resize(count)
	forwards.resize(count)
	rights.resize(count)
	ups.resize(count)
	banks.resize(count)
	half_widths.resize(count)
	radii.resize(count)
	curvatures.resize(count)
	var heading := 0.0
	var position := Vector3(0.0, START_Y, 0.0)
	min_y = position.y
	for index in count:
		var s := float(index) * STEP
		var curvature := _curvature(s)
		var angle := atan(_slope(s))
		var horizontal := Vector3(sin(heading), 0.0, -cos(heading))
		var forward := Vector3(horizontal.x * cos(angle), sin(angle), horizontal.z * cos(angle)).normalized()
		var right := Vector3(cos(heading), 0.0, sin(heading))
		points[index] = position
		forwards[index] = forward
		rights[index] = right
		ups[index] = right.cross(forward).normalized()
		curvatures[index] = curvature
		banks[index] = clampf(-curvature * 150.0, -0.08, 0.08)
		half_widths[index] = 44.0 + 12.0 * sin(s * 0.0061)
		radii[index] = 68.0 + 14.0 * sin(s * 0.0043 + 2.0)
		position += forward * STEP
		heading += curvature * STEP
		min_y = minf(min_y, position.y)


func _build_columns() -> void:
	var u := -HALF_SPAN
	while u < -80.0:
		_columns.append(u)
		u += 16.0 if absf(u) > 560.0 else 8.0
	u = -80.0
	while u <= 80.0:
		_columns.append(u)
		u += 4.0
	u = 88.0
	while u <= HALF_SPAN:
		_columns.append(u)
		u += 16.0 if u > 560.0 else 8.0


func _smooth_min(a: float, b: float, k: float) -> float:
	var h := maxf(k - absf(a - b), 0.0) / k
	return minf(a, b) - h * h * k * 0.25


func lip_distance(index: int) -> float:
	var big_r := radii[index]
	var knee := big_r * 0.955
	var knee_height := big_r - sqrt(big_r * big_r - knee * knee)
	return knee + maxf(TIER_RISE - knee_height, 0.0) / 2.4


func tier_period(index: int) -> float:
	return lip_distance(index) + LEDGE


func tier_center_offset(index: int, tier: int, side: float) -> float:
	return side * (half_widths[index] + float(tier) * tier_period(index) + lip_distance(index) * 0.5)


func ledge_offset(index: int, tier: int, side: float) -> float:
	return side * (half_widths[index] + float(tier) * tier_period(index) + lip_distance(index) + LEDGE * 0.5)


func profile(u: float, index: int) -> float:
	var s := float(index) * STEP
	var hw := half_widths[index]
	var w := absf(u) - hw
	if w <= 0.0:
		return -2.0 * exp(-pow(u / 14.0, 2.0)) + 1.0 * _noise.get_noise_2d(u * 0.04, s * 0.01)
	var big_r := radii[index]
	var period := tier_period(index)
	var tier := int(floor(w / period))
	if tier >= TIERS:
		return PLATEAU_HEIGHT + 4.0 * _noise.get_noise_2d(u * 0.02, s * 0.02)
	var x := w - float(tier) * period
	var capped := minf(x, big_r * 0.955)
	var curved := big_r - sqrt(big_r * big_r - capped * capped)
	var extra := maxf(x - big_r * 0.955, 0.0) * 2.4
	var rise := TIER_RISE * (1.0 + 0.04 * sin(float(tier) * 2.3 + s * 0.002))
	var h := _smooth_min(curved + extra, rise, 14.0)
	h += 0.6 * sin(u * 0.22) * clampf(x / 30.0, 0.0, 1.0) * (1.0 - smoothstep(rise * 0.75, rise, h))
	if curved + extra > rise:
		h += 1.4 * _noise.get_noise_2d(u * 0.05, s * 0.03) * smoothstep(rise, rise + 12.0, curved + extra)
	return float(tier) * TIER_RISE + h


func point(index: int, u: float, h: float) -> Vector3:
	var bank := banks[index]
	var x := u * cos(bank) - h * sin(bank)
	var y := u * sin(bank) + h * cos(bank)
	return points[index] + rights[index] * x + ups[index] * y


func floor_point(index: int, u: float) -> Vector3:
	return point(index, u, profile(u, index))


func locate(position: Vector3, hint := -1) -> int:
	if hint < 0 or hint >= count:
		var best := 0
		var best_distance := INF
		for index in range(0, count, 4):
			var distance := points[index].distance_squared_to(position)
			if distance < best_distance:
				best_distance = distance
				best = index
		hint = best
	var current := hint
	var current_distance := points[current].distance_squared_to(position)
	var improved := true
	while improved:
		improved = false
		for step in [-3, -1, 1, 3]:
			var candidate := clampi(current + step, 0, count - 1)
			var distance := points[candidate].distance_squared_to(position)
			if distance < current_distance:
				current = candidate
				current_distance = distance
				improved = true
	return current


func lateral_offset(position: Vector3, index: int) -> float:
	return (position - points[index]).dot(rights[index])


func racing_line_offset(index: int, tier := 0) -> float:
	var curvature := curvatures[index]
	if absf(curvature) < 0.0003:
		return 0.0 if tier == 0 else tier_center_offset(index, tier, 1.0)
	return tier_center_offset(index, tier, -signf(curvature))


func build_mesh() -> ArrayMesh:
	var columns := _columns.size()
	var total := columns * count
	var vertices := PackedVector3Array()
	var normals := PackedVector3Array()
	var colors := PackedColorArray()
	var heights := PackedFloat32Array()
	var indices := PackedInt32Array()
	vertices.resize(total)
	normals.resize(total)
	colors.resize(total)
	heights.resize(total)
	for row in count:
		for column in columns:
			var u := _columns[column]
			var h := profile(u, row)
			heights[row * columns + column] = h
			vertices[row * columns + column] = point(row, u, h)
	for row in count:
		var previous_row := maxi(row - 1, 0)
		var next_row := mini(row + 1, count - 1)
		for column in columns:
			var previous_column := maxi(column - 1, 0)
			var next_column := mini(column + 1, columns - 1)
			var along := vertices[next_row * columns + column] - vertices[previous_row * columns + column]
			var across := vertices[row * columns + next_column] - vertices[row * columns + previous_column]
			var normal := across.cross(along).normalized()
			var index := row * columns + column
			normals[index] = normal
			colors[index] = _color_at(_columns[column], heights[index], row, normal)
	indices.resize((count - 1) * (columns - 1) * 6)
	var flip := false
	var a0 := vertices[0]
	var b0 := vertices[1]
	var c0 := vertices[columns]
	if (b0 - a0).cross(c0 - a0).dot(normals[0]) > 0.0:
		flip = true
	var cursor := 0
	for row in count - 1:
		for column in columns - 1:
			var a := row * columns + column
			var b := a + 1
			var c := a + columns
			var d := c + 1
			if flip:
				indices[cursor] = a
				indices[cursor + 1] = c
				indices[cursor + 2] = b
				indices[cursor + 3] = b
				indices[cursor + 4] = c
				indices[cursor + 5] = d
			else:
				indices[cursor] = a
				indices[cursor + 1] = b
				indices[cursor + 2] = c
				indices[cursor + 3] = b
				indices[cursor + 4] = d
				indices[cursor + 5] = c
			cursor += 6
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = vertices
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_COLOR] = colors
	arrays[Mesh.ARRAY_INDEX] = indices
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	return mesh


func _color_at(u: float, h: float, index: int, normal: Vector3) -> Color:
	var hw := half_widths[index]
	var w := absf(u) - hw
	var s := float(index) * STEP
	if w <= 0.0:
		var river := Color(0.16, 0.5, 0.55)
		var sand := Color(0.93, 0.8, 0.5)
		return river.lerp(sand, smoothstep(14.0, 36.0, absf(u)))
	var tier_t := clampf(h / PLATEAU_HEIGHT, 0.0, 1.0)
	var palette := [
		Color(0.8, 0.36, 0.24),
		Color(0.9, 0.55, 0.28),
		Color(0.52, 0.26, 0.38),
		Color(0.82, 0.42, 0.28),
	]
	var band_height := 9.0
	var band := int(floorf(h / band_height))
	var base: Color = palette[posmod(band, palette.size())]
	var within := fposmod(h, band_height) / band_height
	base = base.lightened(_noise.get_noise_2d(u * 0.1, s * 0.05) * 0.06)
	if within < 0.07:
		base = base.darkened(0.28)
	var shade := clampf(normal.dot(Vector3(-0.4, 0.8, -0.4).normalized()), 0.0, 1.0)
	base = base.lerp(Color(0.38, 0.3, 0.5), (1.0 - shade) * 0.35)
	var grass := Color(0.36, 0.74, 0.3).lerp(Color(0.62, 0.88, 0.36), clampf(_noise.get_noise_2d(u * 0.05, s * 0.04) * 0.5 + 0.5, 0.0, 1.0))
	var flat_amount := smoothstep(0.82, 0.97, normal.y)
	if h > 6.0:
		base = base.lerp(grass, flat_amount)
	var ledge_rim := smoothstep(0.6, 0.82, normal.y) * (1.0 - flat_amount)
	base = base.lerp(Color(1.0, 0.95, 0.7), ledge_rim * 0.15)
	return base
