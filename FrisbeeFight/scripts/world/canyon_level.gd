class_name CanyonLevel
extends Node3D

const WATER_SHADER := preload("res://shaders/water.gdshader")
const CLOUD_SHADER := preload("res://shaders/cloud.gdshader")

@export var world_seed := 7

var path: CanyonPath
var spawn_transform := Transform3D.IDENTITY
var spawn_velocity := Vector3.ZERO
var enemy_spawns: Array[Transform3D] = []
var enemy_stations: Array[int] = []
var level_name := "Gilded Canyon"
var kill_y := 0.0

var _sun_direction := Vector3(-0.45, 0.5, -0.62).normalized()
var _random := RandomNumberGenerator.new()
var _island_data: Array[Dictionary] = []
var _hints := {}


func _ready() -> void:
	_random.seed = world_seed
	path = CanyonPath.new(world_seed)
	kill_y = path.min_y - 400.0
	AnimeEnvironment.build(self, _sun_direction, 0.00035, 0.38, 900.0)
	_build_terrain()
	_build_water()
	_build_islands()
	_build_ships()
	_build_fan_walls()
	_build_rings()
	_build_thermals()
	_build_storms()
	_build_plateau_trees()
	_build_clouds()
	_build_backdrop()
	_build_locomotive()
	_build_enemy_spawns()


func duel_center(pos: Vector3) -> Vector3:
	var index := path.locate(pos)
	var height := clampf((pos - path.points[index]).dot(path.ups[index]), 150.0, 700.0)
	return path.points[index] + path.ups[index] * height


func ai_point(index: int, altitude: float) -> Vector3:
	var clamped := clampi(index, 0, path.count - 1)
	return path.points[clamped] + path.ups[clamped] * altitude


func _physics_process(_delta: float) -> void:
	for node in get_tree().get_nodes_in_group("combatants"):
		var body := node as FrisbeeController
		if body == null or body.is_destroyed:
			continue
		var key := body.get_instance_id()
		var index := path.locate(body.global_position, int(_hints.get(key, -1)))
		_hints[key] = index
		var offset := path.lateral_offset(body.global_position, index)
		var push := Vector3.ZERO
		if absf(offset) > CanyonPath.HALF_SPAN - 15.0:
			push += -path.rights[index] * signf(offset) * 60.0
		if body.global_position.y > path.points[index].y + 1150.0:
			push.y = -45.0
		if index <= 4:
			push += -path.forwards[index] * 60.0
		elif index >= path.count - 6:
			push += path.forwards[index] * 90.0
		if push != Vector3.ZERO:
			body.add_environmental_acceleration(push)
		body.kill_height = kill_y


func _build_terrain() -> void:
	var mesh := path.build_mesh()
	var body := StaticBody3D.new()
	body.name = "Terrain"
	body.collision_layer = 1
	body.collision_mask = 0
	add_child(body)
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	instance.material_override = Build.terrain_material()
	body.add_child(instance)
	var collider := CollisionShape3D.new()
	var shape := mesh.create_trimesh_shape() as ConcavePolygonShape3D
	shape.backface_collision = true
	collider.shape = shape
	body.add_child(collider)


func _build_water() -> void:
	var vertices := PackedVector3Array()
	var normals := PackedVector3Array()
	var indices := PackedInt32Array()
	for index in path.count:
		var half := path.half_widths[index] * 0.6
		vertices.append(path.point(index, -half, 0.3))
		vertices.append(path.point(index, half, 0.3))
		normals.append(path.ups[index])
		normals.append(path.ups[index])
	for index in path.count - 1:
		var a := index * 2
		indices.append_array([a, a + 1, a + 2, a + 1, a + 3, a + 2])
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = vertices
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_INDEX] = indices
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	var material := ShaderMaterial.new()
	material.shader = WATER_SHADER
	var water := MeshInstance3D.new()
	water.mesh = mesh
	water.material_override = material
	water.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(water)


func _build_islands() -> void:
	var chain_material := Build.toon(Color(0.28, 0.28, 0.34), 0.35, 0.0, 0.45)
	var count := 14
	for island_index in count:
		var index := int(lerpf(220.0, float(path.count - 140), (float(island_index) + _random.randf()) / float(count)))
		var side := -1.0 if island_index % 2 == 0 else 1.0
		var offset := side * _random.randf_range(30.0, 90.0)
		var altitude := _random.randf_range(120.0, 380.0)
		var radius := _random.randf_range(16.0, 34.0)
		var floor_position := path.floor_point(index, offset)
		var position := floor_position + Vector3.UP * altitude
		IslandBuilder.build(self, position, radius, world_seed * 31 + island_index)
		_island_data.append({"index": index, "position": position, "radius": radius})
		for anchor in 3:
			var angle := TAU * float(anchor) / 3.0 + _random.randf() * 0.6
			var top := position + Vector3(cos(angle), 0.0, sin(angle)) * radius * 0.6 + Vector3(0.0, -radius * 0.5, 0.0)
			var ground_u := offset + _random.randf_range(-14.0, 14.0)
			var ground := path.floor_point(clampi(index + _random.randi_range(-3, 3), 0, path.count - 1), ground_u)
			if top.y - ground.y < 12.0:
				continue
			ChainBuilder.build(self, ground + Vector3(0.0, 0.5, 0.0), top, chain_material)
			Build.cylinder(self, ground + Vector3(0.0, 0.3, 0.0), 1.6, 1.2, chain_material, false)


func _build_ships() -> void:
	var specs := [Vector3(700.0, 330.0, 8.0), Vector3(2300.0, 380.0, 7.0), Vector3(4200.0, 310.0, 6.0), Vector3(5600.0, 360.0, 7.0)]
	for index in specs.size():
		var spec: Vector3 = specs[index]
		var ship := Steamship.new()
		ship.path = path
		ship.path_index = spec.x / CanyonPath.STEP
		ship.altitude = spec.y
		ship.drift_speed = spec.z
		ship.lateral_offset = _random.randf_range(-60.0, 60.0)
		ship.hull_scale = 1.4 + 0.3 * float(index % 3)
		add_child(ship)


func _build_fan_walls() -> void:
	var tail := path.count - 1
	var end_wall := FanWall.new()
	end_wall.name = "EndFanWall"
	end_wall.width = 1400.0
	end_wall.wall_height = 1100.0
	add_child(end_wall)
	end_wall.global_transform = Transform3D(Basis(path.rights[tail], path.ups[tail], -path.forwards[tail]), path.points[tail] + path.forwards[tail] * 70.0 + path.ups[tail] * 450.0)
	end_wall.build()

	var start_wall := FanWall.new()
	start_wall.name = "StartFanWall"
	start_wall.width = 1400.0
	start_wall.wall_height = 1100.0
	add_child(start_wall)
	start_wall.global_transform = Transform3D(Basis(-path.rights[0], path.ups[0], path.forwards[0]), path.points[0] - path.forwards[0] * 140.0 + path.ups[0] * 450.0)
	start_wall.build()


func _build_rings() -> void:
	var ring_number := 0
	for index in range(60, path.count - 20, 20):
		var tier := ring_number % 3
		ring_number += 1
		var line := path.racing_line_offset(index, tier)
		var ring := BoostRing.new()
		add_child(ring)
		var height := path.profile(line, index)
		var position := path.point(index, line, height) + path.ups[index] * 9.0
		ring.global_transform = Transform3D(Basis(path.rights[index], path.ups[index], -path.forwards[index]).orthonormalized(), position)


func _build_thermals() -> void:
	for index in range(160, path.count - 100, 150):
		var base := path.floor_point(index, _random.randf_range(-12.0, 12.0))
		UpdraftColumn.spawn(self, base, 14.0, 520.0, 26.0, Color(0.35, 0.95, 1.0))


func _build_storms() -> void:
	var storm := SpellLibrary.bad_weather()
	for index in [int(path.count * 0.42), int(path.count * 0.8)]:
		var center := path.points[index] + path.ups[index] * 330.0
		SpellZone.spawn(self, storm, null, center, true)


func _build_plateau_trees() -> void:
	var trunk_mesh := CylinderMesh.new()
	trunk_mesh.top_radius = 0.5
	trunk_mesh.bottom_radius = 0.7
	trunk_mesh.height = 5.0
	trunk_mesh.radial_segments = 6
	var crown_mesh := SphereMesh.new()
	crown_mesh.radius = 3.4
	crown_mesh.height = 8.0
	crown_mesh.radial_segments = 10
	crown_mesh.rings = 6
	var total := 900
	var trunks := MultiMesh.new()
	trunks.transform_format = MultiMesh.TRANSFORM_3D
	trunks.mesh = trunk_mesh
	trunks.instance_count = total
	var crowns := MultiMesh.new()
	crowns.transform_format = MultiMesh.TRANSFORM_3D
	crowns.mesh = crown_mesh
	crowns.instance_count = total
	for tree in total:
		var index := _random.randi_range(10, path.count - 10)
		var side := -1.0 if _random.randf() < 0.5 else 1.0
		var tier := _random.randi_range(0, CanyonPath.TIERS)
		var u := path.ledge_offset(index, tier, side) + side * _random.randf_range(-8.0, 8.0)
		if tier >= CanyonPath.TIERS:
			u = side * (path.half_widths[index] + float(CanyonPath.TIERS) * path.tier_period(index) + _random.randf_range(10.0, 100.0))
		var base := path.floor_point(index, u)
		var scale := _random.randf_range(0.8, 1.8)
		trunks.set_instance_transform(tree, Transform3D(Basis.from_scale(Vector3.ONE * scale), base + Vector3(0.0, 2.5 * scale, 0.0)))
		crowns.set_instance_transform(tree, Transform3D(Basis.from_scale(Vector3(scale, scale * 1.2, scale)), base + Vector3(0.0, 8.0 * scale, 0.0)))
	var trunk_instance := MultiMeshInstance3D.new()
	trunk_instance.multimesh = trunks
	trunk_instance.material_override = Build.toon(Color(0.42, 0.26, 0.18), 0.1)
	add_child(trunk_instance)
	var crown_instance := MultiMeshInstance3D.new()
	crown_instance.multimesh = crowns
	crown_instance.material_override = Build.toon(Color(0.28, 0.68, 0.3), 0.35, 0.0, 0.5)
	add_child(crown_instance)


func _build_clouds() -> void:
	var material := ShaderMaterial.new()
	material.shader = CLOUD_SHADER
	material.set_shader_parameter("light_direction", _sun_direction)
	var mesh := SphereMesh.new()
	mesh.radius = 0.5
	mesh.height = 1.0
	mesh.radial_segments = 14
	mesh.rings = 8
	var clusters := 160
	var puffs := 7
	var multimesh := MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.mesh = mesh
	multimesh.instance_count = clusters * puffs
	var cursor := 0
	for cluster in clusters:
		var index := _random.randi_range(0, path.count - 1)
		var interior := cluster < 24
		var lower_layer := not interior and _random.randf() < 0.45
		var lateral := _random.randf_range(-1600.0, 1600.0)
		var vertical := 0.0
		if interior:
			lateral = _random.randf_range(-260.0, 260.0)
			vertical = _random.randf_range(90.0, 380.0)
		elif lower_layer:
			vertical = _random.randf_range(-700.0, -350.0)
		else:
			vertical = _random.randf_range(560.0, 1000.0)
			if absf(lateral) < 700.0:
				lateral = signf(lateral if lateral != 0.0 else 1.0) * 760.0
		var center := path.points[index] + path.rights[index] * lateral + Vector3.UP * vertical
		var size := _random.randf_range(60.0, 120.0) if not interior else _random.randf_range(30.0, 60.0)
		for puff in puffs:
			var offset := Vector3(_random.randf_range(-1.6, 1.6), _random.randf_range(-0.3, 0.5), _random.randf_range(-1.0, 1.0)) * size
			var scale := Vector3(1.0, 0.62, 0.9) * size * _random.randf_range(0.8, 1.5)
			multimesh.set_instance_transform(cursor, Transform3D(Basis.from_scale(scale), center + offset))
			cursor += 1
	var instance := MultiMeshInstance3D.new()
	instance.multimesh = multimesh
	instance.material_override = material
	instance.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(instance)


func _build_backdrop() -> void:
	var material := Build.toon(Color(0.52, 0.5, 0.66), 0.1, 0.0, 0.9)
	for index in 22:
		var path_index := int(float(index) / 22.0 * float(path.count - 1))
		var side := -1.0 if index % 2 == 0 else 1.0
		var base := path.points[path_index] + path.rights[path_index] * side * _random.randf_range(1100.0, 1700.0)
		var height := _random.randf_range(900.0, 1500.0)
		var radius := _random.randf_range(180.0, 340.0)
		Build.cylinder(self, base + Vector3(0.0, height * 0.2 - 300.0, 0.0), radius, height, material, false, Vector3.ZERO, radius * 0.22)


func _build_locomotive() -> void:
	var index := 30
	var basis := Basis(path.rights[index], path.ups[index], -path.forwards[index]).orthonormalized()
	var root := Node3D.new()
	root.name = "Locomotive"
	root.transform = Transform3D(basis, path.floor_point(index, 0.0))
	add_child(root)
	var pad_y := 3.0
	var stone := Build.toon(Color(0.55, 0.5, 0.52), 0.25, 0.04, 0.8)
	var iron := Build.toon(Color(0.16, 0.17, 0.22), 0.4, 0.05, 0.4)
	var green := Build.toon(Color(0.12, 0.38, 0.32), 0.45, 0.05, 0.45)
	var brass := Build.toon(Color(0.95, 0.74, 0.3), 0.5, 0.04, 0.3)
	Build.box(root, Vector3(0.0, pad_y - 1.5, 0.0), Vector3(22.0, 3.0, 56.0), stone, true)
	for rail_x in [-2.2, 2.2]:
		Build.box(root, Vector3(rail_x, pad_y + 0.2, 0.0), Vector3(0.35, 0.4, 56.0), iron, false)
	Build.cylinder(root, Vector3(0.0, pad_y + 3.6, 0.0), 3.0, 15.0, green, true, Vector3(90.0, 0.0, 0.0))
	Build.box(root, Vector3(0.0, pad_y + 5.0, 10.5), Vector3(6.2, 6.6, 6.0), green, true)
	Build.box(root, Vector3(0.0, pad_y + 8.6, 10.5), Vector3(7.0, 0.5, 7.0), iron, false)
	var stack_z := -6.0
	Build.cylinder(root, Vector3(0.0, pad_y + 8.4, stack_z), 1.1, 5.0, iron, false)
	Build.cylinder(root, Vector3(0.0, pad_y + 11.2, stack_z), 1.6, 0.8, brass, false)
	for wheel in 4:
		for side in [-1.0, 1.0]:
			Build.cylinder(root, Vector3(side * 3.0, pad_y + 1.3, -5.0 + wheel * 4.5), 1.4, 0.5, brass, false, Vector3(0.0, 0.0, 90.0))
	var steam_process := ParticleProcessMaterial.new()
	steam_process.direction = Vector3(0.0, 1.0, 0.2)
	steam_process.spread = 10.0
	steam_process.initial_velocity_min = 8.0
	steam_process.initial_velocity_max = 13.0
	steam_process.gravity = Vector3(0.0, 0.5, 0.0)
	steam_process.scale_min = 2.5
	steam_process.scale_max = 6.0
	steam_process.color_ramp = Fx.fade_ramp(Color(0.95, 0.95, 1.0, 0.55), 0.15)
	var steam := Fx.emitter(36, 4.0, Fx.quad(1.0, 1.0), Fx.particle_material(Color.WHITE, BaseMaterial3D.BILLBOARD_ENABLED, false), steam_process, false, 80.0)
	steam.position = Vector3(0.0, pad_y + 11.8, stack_z)
	root.add_child(steam)
	Build.point_light(root, Vector3(0.0, pad_y + 11.0, stack_z), Color(1.0, 0.5, 0.15), 4.0, 22.0)

	var stack_top := root.transform * Vector3(0.0, pad_y + 12.5, stack_z)
	var forward := path.forwards[index]
	spawn_transform = Transform3D(Basis.looking_at(forward, Vector3.UP), stack_top)
	spawn_velocity = forward * 96.0 + Vector3.UP * 9.0


func _build_enemy_spawns() -> void:
	for station in [330, 640, 940]:
		var index := clampi(station, 0, path.count - 1)
		var position := path.points[index] + path.ups[index] * _random.randf_range(140.0, 260.0) + path.rights[index] * _random.randf_range(-30.0, 30.0)
		enemy_spawns.append(Transform3D(Basis.looking_at(-path.forwards[index], Vector3.UP), position))
		enemy_stations.append(index)
