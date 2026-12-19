class_name TrainLevel
extends Node3D

signal launch_requested

# The train is built in "design units" (a 14 m wide car) and multiplied by S,
# so the normal-sized frisbee reads like a coaster on a table inside it.
const S := 7.0
const CAR_WIDTH := 14.0
const CAR_HEIGHT := 9.0
const CAR_LENGTH := 26.0
const CAR_SPACING := 29.0

var level_name := "The Train Heist"
var spawn_transform := Transform3D(Basis.looking_at(Vector3(0.0, 0.0, -1.0), Vector3.UP), Vector3(0.0, 22.0, 9.0 * S))
var spawn_velocity := Vector3(0.0, 1.0, -16.0)
var scroll_speed := 36.0 * S

var _sun_direction := Vector3(-0.35, 0.55, 0.5).normalized()
var _scrollers: Array[Dictionary] = []
var _launched := false

var _iron: StandardMaterial3D
var _wood: StandardMaterial3D
var _brass: StandardMaterial3D
var _crate: StandardMaterial3D
var _warm: StandardMaterial3D


func _ready() -> void:
	var outline := 0.04 * S
	_iron = Build.toon(Color(0.2, 0.24, 0.3), 0.4, outline, 0.45)
	_wood = Build.toon(Color(0.52, 0.28, 0.14), 0.3, outline, 0.7)
	_brass = Build.toon(Color(0.95, 0.74, 0.3), 0.5, outline, 0.3)
	_crate = Build.toon(Color(0.72, 0.48, 0.24), 0.3, outline, 0.7)
	_warm = Build.glow(Color(1.0, 0.8, 0.45), 1.8)
	AnimeEnvironment.build(self, _sun_direction, 0.0016 / S, 0.7, 700.0)
	for index in 3:
		_build_car(-float(index) * CAR_SPACING, index)
	_build_connectors()
	_build_rear_wall()
	_build_front()
	_build_obstacles()
	_build_scenery()


func configure_player(player: FrisbeeController) -> void:
	player.emergency_recovery_armed = false
	player.dynamics.assist_speed = 22.0
	player.dynamics.assist_accel = 9.0


func release_player(player: FrisbeeController) -> void:
	player.emergency_recovery_armed = true
	player.dynamics.assist_speed = 0.0


func _process(delta: float) -> void:
	for entry in _scrollers:
		var node: Node3D = entry["node"]
		node.position.z += scroll_speed * float(entry["factor"]) * delta
		if node.position.z > float(entry["wrap"]):
			node.position.z -= float(entry["span"])


func _box(parent: Node, pos: Vector3, size: Vector3, material: Material, collide := true, rot := Vector3.ZERO, animatable := false) -> Node3D:
	return Build.box(parent, pos * S, size * S, material, collide, rot, animatable)


func _cylinder(parent: Node, pos: Vector3, radius: float, height: float, material: Material, collide := true, rot := Vector3.ZERO, top_radius := -1.0) -> Node3D:
	return Build.cylinder(parent, pos * S, radius * S, height * S, material, collide, rot, top_radius * S if top_radius >= 0.0 else -1.0)


func _ellipsoid(parent: Node, pos: Vector3, radii: Vector3, material: Material) -> Node3D:
	return Build.ellipsoid(parent, pos * S, radii * S, material)


func _light(parent: Node, pos: Vector3, color: Color, energy: float, range_m: float) -> OmniLight3D:
	return Build.point_light(parent, pos * S, color, energy * 2.0, range_m * S)


func _collider(pos: Vector3, size: Vector3) -> void:
	var shape := BoxShape3D.new()
	shape.size = size * S
	Build.solid(self, null, shape, null, pos * S)


func _build_car(z: float, index: int) -> void:
	_box(self, Vector3(0.0, -0.5, z), Vector3(CAR_WIDTH, 1.0, CAR_LENGTH), _iron)
	_box(self, Vector3(0.0, 0.02, z), Vector3(CAR_WIDTH - 1.0, 0.08, CAR_LENGTH - 0.5), _wood, false)
	_box(self, Vector3(0.0, CAR_HEIGHT + 0.3, z), Vector3(CAR_WIDTH + 1.0, 0.6, CAR_LENGTH), _iron)
	for side in [-1.0, 1.0]:
		var wall_x: float = side * (CAR_WIDTH * 0.5 + 0.25)
		_collider(Vector3(wall_x, CAR_HEIGHT * 0.5, z), Vector3(0.5, CAR_HEIGHT, CAR_LENGTH))
		_box(self, Vector3(wall_x, 1.1, z), Vector3(0.5, 2.2, CAR_LENGTH), _wood, false)
		_box(self, Vector3(wall_x, 8.0, z), Vector3(0.5, 2.0, CAR_LENGTH), _wood, false)
		for pillar in 5:
			var pillar_z := z - CAR_LENGTH * 0.5 + 0.5 + float(pillar) * (CAR_LENGTH - 1.0) / 4.0
			_box(self, Vector3(wall_x, 4.5, pillar_z), Vector3(0.6, 5.0, 0.9), _iron, false)
		_box(self, Vector3(wall_x * 0.99, 4.5, z), Vector3(0.1, 5.0, CAR_LENGTH), Build.glow(Color(0.6, 0.8, 1.0), 0.5, 0.1), false)
	for lamp in 3:
		var lamp_z := z - 8.0 + float(lamp) * 8.0
		_cylinder(self, Vector3(0.0, CAR_HEIGHT - 0.6, lamp_z), 0.35, 0.8, _warm, false)
		_light(self, Vector3(0.0, CAR_HEIGHT - 1.2, lamp_z), Color(1.0, 0.78, 0.5), 1.6, 12.0)
	for rib in 4:
		_box(self, Vector3(0.0, CAR_HEIGHT - 0.2, z - 9.0 + float(rib) * 6.0), Vector3(CAR_WIDTH, 0.4, 0.5), _wood, false)
	if index < 2:
		_door_wall(z - CAR_LENGTH * 0.5 - 0.25)
	if index > 0:
		_door_wall(z + CAR_LENGTH * 0.5 + 0.25)


func _door_wall(z: float) -> void:
	var door_half := 4.0
	var side_width := CAR_WIDTH * 0.5 - door_half
	for side in [-1.0, 1.0]:
		var x: float = side * (door_half + side_width * 0.5)
		_box(self, Vector3(x, CAR_HEIGHT * 0.5, z), Vector3(side_width, CAR_HEIGHT, 0.5), _iron)
	_box(self, Vector3(0.0, 8.0, z), Vector3(door_half * 2.0, 2.0, 0.5), _iron)
	_box(self, Vector3(0.0, 6.9, z), Vector3(door_half * 2.0 + 0.4, 0.3, 0.7), _brass, false)


func _build_connectors() -> void:
	for index in 2:
		var z := -float(index) * CAR_SPACING - CAR_SPACING * 0.5
		var length := CAR_SPACING - CAR_LENGTH
		_box(self, Vector3(0.0, -0.5, z), Vector3(CAR_WIDTH, 1.0, length + 0.6), _iron)
		_box(self, Vector3(0.0, CAR_HEIGHT + 0.3, z), Vector3(CAR_WIDTH + 1.0, 0.6, length + 0.6), _iron)
		for side in [-1.0, 1.0]:
			_box(self, Vector3(side * (CAR_WIDTH * 0.5 + 0.25), CAR_HEIGHT * 0.5, z), Vector3(0.5, CAR_HEIGHT, length + 0.6), _iron)


func _build_rear_wall() -> void:
	_box(self, Vector3(0.0, CAR_HEIGHT * 0.5, CAR_LENGTH * 0.5 + 0.25), Vector3(CAR_WIDTH, CAR_HEIGHT, 0.5), _wood)
	_box(self, Vector3(0.0, 5.5, CAR_LENGTH * 0.5 - 0.1), Vector3(4.0, 3.0, 0.2), Build.glow(Color(0.75, 0.9, 1.0), 0.8, 0.5), false)
	_box(self, Vector3(0.0, 3.0, CAR_LENGTH * 0.5 - 0.1), Vector3(5.0, 0.4, 0.3), _brass, false)


func _build_front() -> void:
	var front_z := -2.0 * CAR_SPACING - CAR_LENGTH * 0.5 - 0.25
	var mouth_half := 3.2
	var side_width := CAR_WIDTH * 0.5 - mouth_half
	for side in [-1.0, 1.0]:
		var x: float = side * (mouth_half + side_width * 0.5)
		_box(self, Vector3(x, CAR_HEIGHT * 0.5, front_z), Vector3(side_width, CAR_HEIGHT, 0.5), _iron)
	_box(self, Vector3(0.0, 8.0, front_z), Vector3(mouth_half * 2.0, CAR_HEIGHT - 7.0, 0.5), _iron)
	_box(self, Vector3(0.0, 0.5, front_z), Vector3(mouth_half * 2.0, 1.0, 0.5), _iron)

	var furnace_z := front_z - 5.0
	var fire_material := Build.glow(Color(1.0, 0.38, 0.06), 2.6)
	_box(self, Vector3(0.0, 4.0, furnace_z - 2.0), Vector3(mouth_half * 2.0 + 2.0, 8.0, 10.0), fire_material, false)
	_box(self, Vector3(0.0, CAR_HEIGHT + 4.0, furnace_z), Vector3(10.0, 10.0, 12.0), _iron, true)
	_light(self, Vector3(0.0, 4.0, front_z - 1.0), Color(1.0, 0.4, 0.1), 9.0, 28.0)
	var process := ParticleProcessMaterial.new()
	process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	process.emission_box_extents = Vector3(mouth_half, 2.5, 0.5) * S
	process.direction = Vector3(0.0, 0.5, 1.0)
	process.spread = 25.0
	process.initial_velocity_min = 4.0 * S
	process.initial_velocity_max = 9.0 * S
	process.gravity = Vector3(0.0, 2.0 * S, 0.0)
	process.scale_min = 1.2
	process.scale_max = 2.6
	process.color_ramp = Fx.fade_ramp(Color(1.0, 0.5, 0.1, 0.9))
	var flames := Fx.emitter(80, 1.2, Fx.quad(S, S), Fx.particle_material(Color(2.2, 1.4, 0.7, 1.0)), process, true, 40.0 * S)
	flames.position = Vector3(0.0, 3.5, front_z - 1.5) * S
	add_child(flames)

	var suction := ForceVolume.new()
	suction.force_kind = ForceVolume.ForceKind.ATTRACT
	suction.radius = 17.0 * S
	suction.strength = 24.0
	suction.position = Vector3(0.0, 3.8, front_z - 2.5) * S
	add_child(suction)
	var suction_shape := CollisionShape3D.new()
	var sphere := SphereShape3D.new()
	sphere.radius = 17.0 * S
	suction_shape.shape = sphere
	suction.add_child(suction_shape)

	var trigger := Area3D.new()
	trigger.collision_layer = 4
	trigger.collision_mask = 2
	trigger.position = Vector3(0.0, 3.8, front_z - 2.5) * S
	add_child(trigger)
	var trigger_shape := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(mouth_half * 2.0, 6.0, 3.0) * S
	trigger_shape.shape = box
	trigger.add_child(trigger_shape)
	trigger.body_entered.connect(_on_furnace_entered)


func _on_furnace_entered(body: Node3D) -> void:
	var frisbee := body as FrisbeeController
	if _launched or frisbee == null or not frisbee.is_player:
		return
	_launched = true
	launch_requested.emit()


func _build_obstacles() -> void:
	var z0 := 0.0
	_box(self, Vector3(-3.8, 1.3, z0 + 8.0), Vector3(3.2, 2.6, 3.2), _crate)
	_box(self, Vector3(-3.8, 3.4, z0 + 8.0), Vector3(2.2, 1.6, 2.2), _crate)
	_box(self, Vector3(3.8, 0.9, z0 + 2.5), Vector3(3.4, 1.8, 3.0), _crate)
	_box(self, Vector3(0.0, 7.0, z0 - 4.0), Vector3(CAR_WIDTH - 0.5, 1.4, 1.2), _wood)
	_box(self, Vector3(-3.0, 1.6, z0 - 9.0), Vector3(3.4, 3.2, 3.0), _crate)

	var z1 := -CAR_SPACING
	_box(self, Vector3(-3.4, 6.6, z1 + 8.0), Vector3(2.8, 4.8, 2.8), _iron)
	_box(self, Vector3(3.6, 1.6, z1 + 3.0), Vector3(3.2, 3.2, 3.2), _crate)
	_box(self, Vector3(2.8, 6.4, z1 - 2.0), Vector3(3.0, 5.2, 3.0), _iron)
	_box(self, Vector3(-3.6, 1.8, z1 - 6.0), Vector3(3.2, 3.6, 3.4), _crate)
	_box(self, Vector3(0.0, 7.2, z1 - 10.0), Vector3(CAR_WIDTH - 0.5, 1.2, 1.0), _wood)
	var piston_material := Build.toon(Color(0.6, 0.62, 0.7), 0.5, 0.04 * S, 0.35)
	for piston_x in [-2.5, 3.5]:
		var piston_z: float = z1 - 12.0 if piston_x < 0.0 else z1 + 12.0
		var piston := _box(self, Vector3(piston_x, 5.0, piston_z), Vector3(2.4, 6.0, 2.4), piston_material, true, Vector3.ZERO, true)
		var low := 2.0 * S
		var high := 7.0 * S
		var tween := create_tween().set_loops()
		tween.set_process_mode(Tween.TWEEN_PROCESS_PHYSICS)
		tween.tween_property(piston, "position:y", low if piston_x < 0.0 else high, 1.3).set_trans(Tween.TRANS_SINE)
		tween.tween_property(piston, "position:y", high if piston_x < 0.0 else low, 1.3).set_trans(Tween.TRANS_SINE)
	var vent := ForceVolume.new()
	vent.force_kind = ForceVolume.ForceKind.UPDRAFT
	vent.radius = 3.0 * S
	vent.height = 8.0 * S
	vent.strength = 38.0
	vent.position = Vector3(0.0, 4.0, z1 - 3.0) * S
	add_child(vent)
	var vent_shape := CollisionShape3D.new()
	var cylinder := CylinderShape3D.new()
	cylinder.radius = 3.0 * S
	cylinder.height = 8.0 * S
	vent_shape.shape = cylinder
	vent.add_child(vent_shape)
	_cylinder(self, Vector3(0.0, 0.1, z1 - 3.0), 2.6, 0.2, _brass, false)
	var vent_process := ParticleProcessMaterial.new()
	vent_process.direction = Vector3.UP
	vent_process.spread = 8.0
	vent_process.initial_velocity_min = 6.0 * S
	vent_process.initial_velocity_max = 10.0 * S
	vent_process.gravity = Vector3.ZERO
	vent_process.scale_min = 1.2
	vent_process.scale_max = 2.4
	vent_process.color_ramp = Fx.fade_ramp(Color(0.9, 0.95, 1.0, 0.45))
	var steam := Fx.emitter(30, 1.1, Fx.quad(S, S), Fx.particle_material(Color.WHITE, BaseMaterial3D.BILLBOARD_ENABLED, false), vent_process, true, 20.0 * S)
	steam.position = Vector3(0.0, 0.4, z1 - 3.0) * S
	add_child(steam)

	var z2 := -2.0 * CAR_SPACING
	var soot := Build.toon(Color(0.1, 0.1, 0.12), 0.2, 0.04 * S, 0.9)
	_box(self, Vector3(-4.2, 1.5, z2 + 6.0), Vector3(5.0, 3.0, 5.0), soot)
	_box(self, Vector3(4.2, 1.2, z2 + 1.0), Vector3(4.0, 2.4, 4.0), soot)
	_box(self, Vector3(0.0, 6.2, z2 - 1.0), Vector3(CAR_WIDTH - 0.5, 1.4, 1.2), _brass)
	_box(self, Vector3(0.0, 1.0, z2 - 6.0), Vector3(CAR_WIDTH - 0.5, 2.0, 1.2), _iron)
	_box(self, Vector3(-4.8, 5.0, z2 - 9.0), Vector3(3.0, 3.0, 3.0), _iron)


func _build_scenery() -> void:
	var ground := Build.toon(Color(0.36, 0.62, 0.34), 0.05, 0.0, 0.9)
	_box(self, Vector3(0.0, -9.0, -30.0), Vector3(900.0, 1.0, 700.0), ground, false)
	var rail := Build.toon(Color(0.22, 0.22, 0.28), 0.3, 0.0, 0.4)
	for rail_x in [-4.0, 4.0]:
		_box(self, Vector3(rail_x, -2.4, -30.0), Vector3(0.5, 0.6, 700.0), rail, false)
	var span := 240.0
	for index in 60:
		_add_scroller(_box(self, Vector3(0.0, -2.9, -span * 0.5 + float(index) * 4.0), Vector3(11.0, 0.5, 1.0), _wood, false), 1.0, span, 120.0)
	var pole_material := Build.toon(Color(0.35, 0.22, 0.14), 0.2)
	for index in 14:
		for side in [-1.0, 1.0]:
			var pole_root := Node3D.new()
			pole_root.position = Vector3(side * 24.0, -9.0, -float(index) * 34.0 + 60.0) * S
			add_child(pole_root)
			_box(pole_root, Vector3(0.0, 8.0, 0.0), Vector3(0.7, 16.0, 0.7), pole_material, false)
			_box(pole_root, Vector3(0.0, 15.0, 0.0), Vector3(8.0, 0.5, 0.5), pole_material, false)
			_add_scroller(pole_root, 1.0, 14.0 * 34.0, 70.0)
	var tree_trunk := Build.toon(Color(0.42, 0.26, 0.18), 0.1)
	var tree_crown := Build.toon(Color(0.3, 0.7, 0.32), 0.35, 0.0, 0.5)
	var random := RandomNumberGenerator.new()
	random.seed = 11
	for index in 40:
		var side := -1.0 if index % 2 == 0 else 1.0
		var tree := Node3D.new()
		tree.position = Vector3(side * random.randf_range(34.0, 130.0), -9.0, random.randf_range(-440.0, 60.0)) * S
		add_child(tree)
		var scale := random.randf_range(1.5, 3.2)
		_cylinder(tree, Vector3(0.0, 2.0 * scale, 0.0), 0.5 * scale, 4.0 * scale, tree_trunk, false)
		_ellipsoid(tree, Vector3(0.0, 6.0 * scale, 0.0), Vector3(5.0, 6.0, 5.0) * scale, tree_crown)
		_add_scroller(tree, 1.0, 500.0, 70.0)
	var far_material := Build.toon(Color(0.5, 0.56, 0.78), 0.1, 0.0, 0.9)
	for index in 12:
		var side := -1.0 if index % 2 == 0 else 1.0
		var mountain := _cylinder(self, Vector3(side * random.randf_range(300.0, 520.0), 60.0, random.randf_range(-480.0, 60.0)), random.randf_range(60.0, 110.0), random.randf_range(160.0, 280.0), far_material, false, Vector3.ZERO, 10.0)
		_add_scroller(mountain, 0.1, 540.0, 90.0)


func _add_scroller(node: Node3D, factor: float, span: float, wrap: float) -> void:
	_scrollers.append({"node": node, "factor": factor, "span": span * S, "wrap": wrap * S})
