class_name FanWall
extends Node3D

# A hovering perimeter wall. Underside jets blast a downdraft hazard, and
# large face fans drive a sky current into the arena.

@export var width := 280.0
@export var wall_height := 200.0
@export var thickness := 30.0
@export var facing := Vector3.BACK


func build() -> void:
	var stone := Build.toon(Color(0.5, 0.46, 0.5), 0.3, 0.0, 0.8)
	var gold := Build.toon(Color(0.92, 0.7, 0.3), 0.5, 0.0, 0.35)
	var dark := Build.toon(Color(0.18, 0.18, 0.24), 0.2)
	var lit := Build.glow(Color(1.0, 0.82, 0.45), 1.8)

	Build.box(self, Vector3.ZERO, Vector3(width, wall_height, thickness), stone, true)
	for band in 5:
		var y := -wall_height * 0.5 + wall_height * float(band + 1) / 6.0
		Build.box(self, Vector3(0.0, y, thickness * 0.5 + 0.4), Vector3(width + 2.0, 3.0, 1.2), gold, false)
	for column in int(width / 26.0):
		var x := -width * 0.5 + 13.0 + float(column) * 26.0
		Build.box(self, Vector3(x, wall_height * 0.12, thickness * 0.5 + 0.8), Vector3(4.0, wall_height * 0.6, 0.6), lit, false)
		Build.box(self, Vector3(x, -wall_height * 0.5 + 4.0, thickness * 0.5 + 0.8), Vector3(16.0, 8.0, 1.0), dark, false)

	var fan_count := int(width / 56.0)
	for index in fan_count:
		var x := -width * 0.5 + 28.0 + float(index) * 56.0
		_build_jet(Vector3(x, -wall_height * 0.5 - 0.5, 0.0), gold, dark)
	for index in 3:
		var x := -width * 0.5 + width * (0.2 + 0.3 * float(index))
		_build_face_fan(Vector3(x, 0.0, thickness * 0.5 + 1.5), gold, dark)


func _build_jet(position: Vector3, gold: Material, dark: Material) -> void:
	var pivot := Node3D.new()
	pivot.position = position
	add_child(pivot)
	var ring := TorusMesh.new()
	ring.inner_radius = 12.0
	ring.outer_radius = 13.5
	var ring_node := MeshInstance3D.new()
	ring_node.mesh = ring
	ring_node.material_override = gold
	pivot.add_child(ring_node)
	var spinner := Spinner.new()
	spinner.axis = Vector3.UP
	spinner.speed = 9.0
	pivot.add_child(spinner)
	for blade_index in 8:
		var angle := TAU * float(blade_index) / 8.0
		var blade := MeshInstance3D.new()
		var mesh := BoxMesh.new()
		mesh.size = Vector3(10.5, 0.4, 2.6)
		blade.mesh = mesh
		blade.material_override = dark
		blade.position = Vector3(cos(angle) * 6.0, 0.0, sin(angle) * 6.0)
		blade.rotation = Vector3(0.4, -angle, 0.0)
		spinner.add_child(blade)
	Build.cylinder(pivot, Vector3.ZERO, 2.4, 1.6, gold, false)

	var process := ParticleProcessMaterial.new()
	process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_RING
	process.emission_ring_axis = Vector3.UP
	process.emission_ring_height = 0.5
	process.emission_ring_radius = 9.0
	process.emission_ring_inner_radius = 2.0
	process.direction = Vector3.DOWN
	process.spread = 4.0
	process.initial_velocity_min = 38.0
	process.initial_velocity_max = 52.0
	process.gravity = Vector3.ZERO
	process.scale_min = 2.5
	process.scale_max = 5.5
	process.color_ramp = Fx.fade_ramp(Color(1.0, 0.62, 0.25, 0.7), 0.05)
	var flame := Fx.emitter(70, 1.4, Fx.quad(1.0, 1.0), Fx.particle_material(Color(2.0, 1.4, 0.8, 1.0)), process, true, 90.0)
	pivot.add_child(flame)
	Build.point_light(pivot, Vector3(0.0, -8.0, 0.0), Color(1.0, 0.6, 0.25), 4.0, 45.0)

	var downdraft := ForceVolume.new()
	downdraft.force_kind = ForceVolume.ForceKind.DOWNDRAFT
	downdraft.radius = 13.0
	downdraft.height = 80.0
	downdraft.strength = 34.0
	downdraft.position = Vector3(0.0, -42.0, 0.0)
	pivot.add_child(downdraft)
	var collider := CollisionShape3D.new()
	var shape := CylinderShape3D.new()
	shape.radius = 13.0
	shape.height = 80.0
	collider.shape = shape
	downdraft.add_child(collider)


func _build_face_fan(position: Vector3, gold: Material, dark: Material) -> void:
	var pivot := Node3D.new()
	pivot.position = position
	pivot.rotation_degrees = Vector3(90.0, 0.0, 0.0)
	add_child(pivot)
	var ring := TorusMesh.new()
	ring.inner_radius = 17.0
	ring.outer_radius = 19.0
	var ring_node := MeshInstance3D.new()
	ring_node.mesh = ring
	ring_node.material_override = gold
	pivot.add_child(ring_node)
	var spinner := Spinner.new()
	spinner.axis = Vector3.UP
	spinner.speed = 5.0
	pivot.add_child(spinner)
	for blade_index in 7:
		var angle := TAU * float(blade_index) / 7.0
		var blade := MeshInstance3D.new()
		var mesh := BoxMesh.new()
		mesh.size = Vector3(15.0, 0.5, 4.0)
		blade.mesh = mesh
		blade.material_override = dark
		blade.position = Vector3(cos(angle) * 8.5, 0.0, sin(angle) * 8.5)
		blade.rotation = Vector3(0.35, -angle, 0.0)
		spinner.add_child(blade)
	Build.cylinder(pivot, Vector3.ZERO, 3.5, 2.5, gold, false)
	var start := to_global(position + Vector3(0.0, 0.0, 6.0))
	var end := start + global_transform.basis * Vector3.BACK * 150.0
	SkyCurrent.spawn(get_parent(), start, end, 28.0, 22.0, Color(0.75, 0.95, 1.0))
