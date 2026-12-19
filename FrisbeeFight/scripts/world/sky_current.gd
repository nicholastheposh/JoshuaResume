class_name SkyCurrent
extends ForceVolume

const WIND_SHADER := preload("res://shaders/wind.gdshader")


static func spawn(parent: Node, start: Vector3, end: Vector3, width: float, p_strength: float, color := Color(0.7, 0.95, 1.0)) -> SkyCurrent:
	var current := SkyCurrent.new()
	current.force_kind = ForceKind.SKY_CURRENT
	current.force_direction = Vector3.FORWARD
	current.strength = p_strength
	parent.add_child(current)
	var direction := (end - start).normalized()
	var up := Vector3.UP if absf(direction.y) < 0.98 else Vector3.RIGHT
	current.global_transform = Transform3D(Basis.looking_at(direction, up), (start + end) * 0.5)
	current._build(start.distance_to(end), width, color)
	return current


func _build(length: float, width: float, color: Color) -> void:
	var collider := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(width, width * 0.7, length)
	collider.shape = shape
	add_child(collider)

	var tube_mesh := CylinderMesh.new()
	tube_mesh.top_radius = width * 0.5
	tube_mesh.bottom_radius = width * 0.5
	tube_mesh.height = length
	tube_mesh.radial_segments = 20
	tube_mesh.rings = 1
	var material := ShaderMaterial.new()
	material.shader = WIND_SHADER
	material.set_shader_parameter("tint", Color(color.r, color.g, color.b, 0.55))
	material.set_shader_parameter("speed", 2.0)
	var tube := MeshInstance3D.new()
	tube.mesh = tube_mesh
	tube.material_override = material
	tube.rotation_degrees = Vector3(90.0, 0.0, 0.0)
	tube.scale = Vector3(1.0, 1.0, 0.7)
	add_child(tube)

	var flow_time := 2.4
	var process := ParticleProcessMaterial.new()
	process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	process.emission_box_extents = Vector3(width * 0.45, width * 0.3, 0.5)
	process.direction = Vector3.FORWARD
	process.spread = 0.0
	process.initial_velocity_min = length / flow_time
	process.initial_velocity_max = length / flow_time * 1.05
	process.gravity = Vector3.ZERO
	process.color_ramp = Fx.fade_ramp(Color(color.r, color.g, color.b, 0.85), 0.08)
	var streak := BoxMesh.new()
	streak.size = Vector3(0.07, 0.07, 4.5)
	var streaks := Fx.emitter(int(width * 5.0) + 30, flow_time, streak, Fx.particle_material(Color(2.0, 2.0, 2.0, 1.0), BaseMaterial3D.BILLBOARD_DISABLED), process, true, maxf(length, width) * 0.6 + 20.0)
	streaks.position = Vector3(0.0, 0.0, length * 0.5)
	add_child(streaks)
