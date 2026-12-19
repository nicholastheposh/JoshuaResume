class_name UpdraftColumn
extends ForceVolume

const WIND_SHADER := preload("res://shaders/wind.gdshader")


static func spawn(parent: Node, base: Vector3, p_radius: float, p_height: float, p_strength: float, color: Color, life := 0.0, fire := false) -> UpdraftColumn:
	var column := UpdraftColumn.new()
	column.force_kind = ForceKind.UPDRAFT
	column.radius = p_radius
	column.height = p_height
	column.strength = p_strength
	column.lifetime = life
	parent.add_child(column)
	column.global_position = base + Vector3(0.0, p_height * 0.5, 0.0)
	column._build(color, fire)
	return column


func _build(color: Color, fire: bool) -> void:
	var collider := CollisionShape3D.new()
	var shape := CylinderShape3D.new()
	shape.radius = radius
	shape.height = height
	collider.shape = shape
	add_child(collider)

	var mesh := CylinderMesh.new()
	mesh.bottom_radius = radius
	mesh.top_radius = radius * 0.7
	mesh.height = height
	mesh.radial_segments = 28
	mesh.rings = 1
	var material := ShaderMaterial.new()
	material.shader = WIND_SHADER
	material.set_shader_parameter("tint", color)
	material.set_shader_parameter("speed", 1.6 if fire else 1.0)
	material.set_shader_parameter("scroll_direction", -1.0)
	var tube := MeshInstance3D.new()
	tube.mesh = mesh
	tube.material_override = material
	add_child(tube)

	var process := ParticleProcessMaterial.new()
	process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_RING
	process.emission_ring_axis = Vector3.UP
	process.emission_ring_height = 1.0
	process.emission_ring_radius = radius * 0.9
	process.emission_ring_inner_radius = 0.0
	process.direction = Vector3.UP
	process.spread = 4.0
	process.initial_velocity_min = 9.0 if not fire else 12.0
	process.initial_velocity_max = 15.0 if not fire else 20.0
	process.gravity = Vector3.ZERO
	process.scale_min = 0.5
	process.scale_max = 1.4
	process.color_ramp = Fx.fade_ramp(Color(color.r, color.g, color.b, 0.9))
	var lifetime_seconds := height / 12.0
	var motes := Fx.emitter(int(radius * 9.0) + 24, lifetime_seconds, Fx.quad(0.45, 0.45), Fx.particle_material(Color(2.0, 2.0, 2.0, 1.0)), process, true, maxf(height, radius) + 10.0)
	motes.position = Vector3(0.0, -height * 0.5, 0.0)
	add_child(motes)
	var base_light := Build.point_light(self, Vector3(0.0, -height * 0.5 + 3.0, 0.0), color, 2.2 if not fire else 4.0, radius * 2.0)
	base_light.light_specular = 0.0
