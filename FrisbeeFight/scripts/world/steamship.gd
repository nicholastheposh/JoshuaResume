class_name Steamship
extends AnimatableBody3D

var path: CanyonPath
var path_index := 0.0
var drift_speed := 6.0
var altitude := 200.0
var lateral_offset := 0.0
var hull_scale := 1.0

var _time := 0.0


func _ready() -> void:
	collision_layer = 1
	collision_mask = 0
	sync_to_physics = true
	_build()
	_apply_motion()


func _physics_process(delta: float) -> void:
	_time += delta
	path_index = clampf(path_index + drift_speed / CanyonPath.STEP * delta, 0.0, float(path.count - 2))
	_apply_motion()


func _apply_motion() -> void:
	var index := clampi(int(path_index), 0, path.count - 2)
	var position := path.points[index] + path.ups[index] * (altitude + sin(_time * 0.4) * 3.0) + path.rights[index] * lateral_offset
	global_transform = Transform3D(Basis.looking_at(path.forwards[index], Vector3.UP), position)


func _build() -> void:
	var hull_material := Build.toon(Color(0.58, 0.2, 0.16), 0.4, 0.05)
	var gold_material := Build.toon(Color(0.95, 0.74, 0.32), 0.5, 0.04, 0.35)
	var deck_material := Build.toon(Color(0.94, 0.89, 0.76), 0.3, 0.04)
	var dark_material := Build.toon(Color(0.2, 0.2, 0.27), 0.2, 0.04)
	var root := Node3D.new()
	root.scale = Vector3.ONE * hull_scale
	add_child(root)

	var collider := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(9.0, 6.0, 38.0) * hull_scale
	collider.shape = shape
	add_child(collider)

	Build.ellipsoid(root, Vector3(0.0, 0.0, 0.0), Vector3(9.0, 6.0, 40.0), hull_material)
	Build.box(root, Vector3(0.0, 2.9, 0.0), Vector3(7.2, 0.5, 30.0), deck_material, false)
	Build.box(root, Vector3(0.0, 4.6, 6.0), Vector3(5.0, 3.0, 9.0), deck_material, false)
	Build.box(root, Vector3(0.0, 6.9, 6.0), Vector3(5.6, 0.5, 9.6), gold_material, false)
	Build.box(root, Vector3(0.0, 7.6, -4.0), Vector3(3.6, 3.0, 4.0), deck_material, false)
	Build.box(root, Vector3(0.0, 9.5, -4.0), Vector3(4.2, 0.5, 4.6), gold_material, false)
	Build.box(root, Vector3(0.0, 0.0, 0.0), Vector3(9.4, 0.6, 38.0), gold_material, false)
	Build.cylinder(root, Vector3(0.0, 0.0, -24.0), 2.4, 9.0, gold_material, false, Vector3(-90.0, 0.0, 0.0), 0.15)

	for side in [-1.0, 1.0]:
		var wing := Build.box(root, Vector3(side * 15.0, 1.0, 4.0), Vector3(22.0, 0.5, 9.0), hull_material, false, Vector3(0.0, side * -12.0, side * 4.0))
		wing.name = "Wing"
		Build.box(root, Vector3(side * 24.5, 1.4, 6.5), Vector3(1.0, 0.6, 3.0), Build.glow(Color(1.0, 0.25, 0.2) if side < 0.0 else Color(0.25, 1.0, 0.4), 2.0), false)
		var fan_pivot := Node3D.new()
		fan_pivot.position = Vector3(side * 21.0, 0.8, -1.0)
		fan_pivot.rotation_degrees = Vector3(90.0, 0.0, 0.0)
		root.add_child(fan_pivot)
		var ring := TorusMesh.new()
		ring.inner_radius = 5.0
		ring.outer_radius = 5.6
		var ring_node := MeshInstance3D.new()
		ring_node.mesh = ring
		ring_node.material_override = gold_material
		fan_pivot.add_child(ring_node)
		var blades := Spinner.new()
		blades.axis = Vector3.UP
		blades.speed = 7.0 * -side
		fan_pivot.add_child(blades)
		for blade_index in 6:
			var angle := TAU * float(blade_index) / 6.0
			var blade := MeshInstance3D.new()
			var blade_mesh := BoxMesh.new()
			blade_mesh.size = Vector3(4.6, 0.12, 1.3)
			blade.mesh = blade_mesh
			blade.material_override = dark_material
			blade.position = Vector3(cos(angle) * 2.5, 0.0, sin(angle) * 2.5)
			blade.rotation = Vector3(0.35, -angle, 0.0)
			blades.add_child(blade)
		Build.cylinder(fan_pivot, Vector3.ZERO, 0.9, 0.8, gold_material, false)

	for stack_z in [-9.0, -2.0]:
		Build.cylinder(root, Vector3(0.0, 6.2, stack_z - 4.0), 0.9, 6.0, dark_material, false)
		Build.cylinder(root, Vector3(0.0, 9.3, stack_z - 4.0), 1.15, 0.7, gold_material, false)
		var process := ParticleProcessMaterial.new()
		process.direction = Vector3(0.0, 1.0, 0.6)
		process.spread = 12.0
		process.initial_velocity_min = 4.0
		process.initial_velocity_max = 7.0
		process.gravity = Vector3(0.0, 0.8, 0.0)
		process.scale_min = 3.0
		process.scale_max = 7.0
		process.color_ramp = Fx.fade_ramp(Color(0.92, 0.92, 0.95, 0.5), 0.2)
		var smoke := Fx.emitter(26, 4.5, Fx.quad(1.0, 1.0), Fx.particle_material(Color.WHITE, BaseMaterial3D.BILLBOARD_ENABLED, false), process, false, 90.0)
		smoke.position = Vector3(0.0, 9.9, stack_z - 4.0)
		root.add_child(smoke)

	var rear := Build.glow(Color(1.0, 0.6, 0.2), 2.5)
	Build.cylinder(root, Vector3(0.0, 0.0, 21.0), 2.2, 1.4, rear, false, Vector3(90.0, 0.0, 0.0))
	Build.point_light(root, Vector3(0.0, 1.0, 24.0), Color(1.0, 0.55, 0.2), 3.0, 30.0)
	Build.box(root, Vector3(0.0, 7.0, 21.0), Vector3(0.6, 9.0, 8.0), hull_material, false)
