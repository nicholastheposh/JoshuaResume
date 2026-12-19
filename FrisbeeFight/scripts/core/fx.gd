class_name Fx
extends RefCounted


static var _soft_texture: GradientTexture2D


static func soft_texture() -> GradientTexture2D:
	if _soft_texture == null:
		var gradient := Gradient.new()
		gradient.offsets = PackedFloat32Array([0.0, 0.5, 1.0])
		gradient.colors = PackedColorArray([Color(1, 1, 1, 1), Color(1, 1, 1, 0.4), Color(1, 1, 1, 0)])
		_soft_texture = GradientTexture2D.new()
		_soft_texture.gradient = gradient
		_soft_texture.fill = GradientTexture2D.FILL_RADIAL
		_soft_texture.fill_from = Vector2(0.5, 0.5)
		_soft_texture.fill_to = Vector2(1.0, 0.5)
		_soft_texture.width = 64
		_soft_texture.height = 64
	return _soft_texture


static func particle_material(color := Color.WHITE, billboard := BaseMaterial3D.BILLBOARD_ENABLED, additive := true) -> StandardMaterial3D:
	var material := StandardMaterial3D.new()
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	material.vertex_color_use_as_albedo = true
	material.albedo_color = color
	material.albedo_texture = soft_texture()
	material.billboard_mode = billboard
	material.billboard_keep_scale = true
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	if additive:
		material.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	return material


static func fade_ramp(color: Color, peak := 0.12) -> GradientTexture1D:
	var gradient := Gradient.new()
	gradient.offsets = PackedFloat32Array([0.0, peak, 0.65, 1.0])
	gradient.colors = PackedColorArray([
		Color(color.r, color.g, color.b, 0.0),
		color,
		Color(color.r, color.g, color.b, color.a * 0.7),
		Color(color.r, color.g, color.b, 0.0),
	])
	var texture := GradientTexture1D.new()
	texture.gradient = gradient
	return texture


static func emitter(amount: int, lifetime: float, mesh: Mesh, material: Material, process: ParticleProcessMaterial, local := true, extent := 60.0) -> GPUParticles3D:
	var particles := GPUParticles3D.new()
	particles.amount = amount
	particles.lifetime = lifetime
	particles.local_coords = local
	particles.process_material = process
	particles.draw_pass_1 = mesh
	particles.material_override = material
	particles.visibility_aabb = AABB(Vector3(-extent, -extent, -extent), Vector3(extent, extent, extent) * 2.0)
	return particles


static func quad(width: float, height: float) -> QuadMesh:
	var mesh := QuadMesh.new()
	mesh.size = Vector2(width, height)
	return mesh


static func bolt(parent: Node, from: Vector3, to: Vector3, color: Color) -> void:
	if parent == null or not parent.is_inside_tree():
		return
	var holder := Node3D.new()
	parent.add_child(holder)
	holder.global_position = Vector3.ZERO
	var material := Build.glow(color, 3.5)
	var segments := 8
	var previous := from
	for index in range(1, segments + 1):
		var t := float(index) / float(segments)
		var point := from.lerp(to, t)
		if index < segments:
			point += Vector3(randf_range(-2.2, 2.2), 0.0, randf_range(-2.2, 2.2))
		var length := previous.distance_to(point)
		if length > 0.05:
			var piece := MeshInstance3D.new()
			var mesh := BoxMesh.new()
			mesh.size = Vector3(0.32, 0.32, length)
			piece.mesh = mesh
			piece.material_override = material
			holder.add_child(piece)
			var mid := (previous + point) * 0.5
			var direction := (point - previous).normalized()
			var up := Vector3.UP if absf(direction.y) < 0.98 else Vector3.RIGHT
			piece.global_transform = Transform3D(Basis.looking_at(direction, up), mid)
		previous = point
	var flash := Build.point_light(holder, to, color, 6.0, 40.0)
	flash.global_position = to
	var tween := holder.create_tween()
	tween.tween_interval(0.16)
	tween.tween_callback(holder.queue_free)
	burst(parent, to, color, 0.9, 16, 10.0)


static func burst(parent: Node, position: Vector3, color: Color, size := 1.0, amount := 36, speed := 14.0, energy := 1.6) -> void:
	if parent == null or not parent.is_inside_tree():
		return
	var process := ParticleProcessMaterial.new()
	process.direction = Vector3.UP
	process.spread = 180.0
	process.initial_velocity_min = speed * 0.35
	process.initial_velocity_max = speed
	process.gravity = Vector3(0.0, -5.0, 0.0)
	process.damping_min = 2.0
	process.damping_max = 4.0
	process.scale_min = 0.5 * size
	process.scale_max = 1.3 * size
	process.color_ramp = fade_ramp(color)
	var material := particle_material(Color(energy, energy, energy, 1.0))
	var particles := emitter(amount, 0.85, quad(0.5, 0.5), material, process, false, 30.0)
	particles.one_shot = true
	particles.explosiveness = 1.0
	particles.emitting = false
	parent.add_child(particles)
	particles.global_position = position
	particles.restart()
	particles.emitting = true
	var timer := particles.get_tree().create_timer(1.8)
	timer.timeout.connect(particles.queue_free)

	var light := OmniLight3D.new()
	light.light_color = color
	light.light_energy = 4.0 * size
	light.omni_range = 14.0 * size
	parent.add_child(light)
	light.global_position = position
	var tween := light.create_tween()
	tween.tween_property(light, "light_energy", 0.0, 0.35)
	tween.tween_callback(light.queue_free)
