class_name IslandBuilder
extends RefCounted


static func build(parent: Node3D, position: Vector3, radius: float, seed_value: int) -> StaticBody3D:
	var noise := FastNoiseLite.new()
	noise.seed = seed_value
	noise.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	noise.frequency = 0.09
	var random := RandomNumberGenerator.new()
	random.seed = seed_value

	var profile: Array[Vector3] = []
	var colors: Array[Color] = []
	var grass_a := Color(0.4, 0.8, 0.36)
	var grass_b := Color(0.62, 0.9, 0.4)
	for step in 7:
		var r := radius * float(step) / 6.0
		profile.append(Vector3(r, 2.4 * (1.0 - pow(r / radius, 2.0)) + 0.4, 0.0))
		colors.append(grass_b.lerp(grass_a, float(step) / 6.0))
	profile.append(Vector3(radius * 1.02, -0.7, 0.0))
	colors.append(Color(0.55, 0.38, 0.24))
	var under := [
		Vector3(radius * 0.94, -radius * 0.14, 0.0),
		Vector3(radius * 0.78, -radius * 0.34, 0.0),
		Vector3(radius * 0.58, -radius * 0.58, 0.0),
		Vector3(radius * 0.36, -radius * 0.84, 0.0),
		Vector3(radius * 0.16, -radius * 1.05, 0.0),
		Vector3(0.0, -radius * 1.2, 0.0),
	]
	var under_colors := [
		Color(0.62, 0.44, 0.34),
		Color(0.58, 0.4, 0.38),
		Color(0.52, 0.36, 0.42),
		Color(0.46, 0.33, 0.46),
		Color(0.4, 0.3, 0.48),
		Color(0.36, 0.28, 0.5),
	]
	for index in under.size():
		profile.append(under[index])
		colors.append(under_colors[index])

	var segments := 36
	var vertices := PackedVector3Array()
	var vertex_colors := PackedColorArray()
	for ring in profile.size():
		var point := profile[ring]
		for segment in segments:
			var angle := TAU * float(segment) / float(segments)
			var disturbance := noise.get_noise_3d(cos(angle) * radius, point.y * 1.3, sin(angle) * radius)
			var is_under := ring > 7
			var r := point.x * (1.0 + (0.16 if is_under else 0.04) * disturbance)
			var y := point.y + (disturbance * radius * 0.07 if is_under else disturbance * 0.5)
			vertices.append(Vector3(cos(angle) * r, y, sin(angle) * r))
			vertex_colors.append(colors[ring].lerp(Color(0.3, 0.24, 0.4), clampf(disturbance * 0.3 + 0.1, 0.0, 0.4)) if is_under else colors[ring])
	var indices := PackedInt32Array()
	for ring in profile.size() - 1:
		for segment in segments:
			var next_segment := (segment + 1) % segments
			var a := ring * segments + segment
			var b := ring * segments + next_segment
			var c := (ring + 1) * segments + segment
			var d := (ring + 1) * segments + next_segment
			indices.append_array([a, b, c, b, d, c])
	indices = Build.orient_triangles(vertices, indices, Vector3(0.0, -radius * 0.45, 0.0))
	var surface := SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	for index in vertices.size():
		surface.set_color(vertex_colors[index])
		surface.add_vertex(vertices[index])
	for index in indices:
		surface.add_index(index)
	surface.generate_normals()
	var mesh := surface.commit()

	var body := StaticBody3D.new()
	body.collision_layer = 1
	body.collision_mask = 0
	body.position = position
	parent.add_child(body)
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	instance.material_override = Build.vertex_toon(0.2, 0.7)
	body.add_child(instance)
	var collider := CollisionShape3D.new()
	collider.shape = mesh.create_trimesh_shape()
	body.add_child(collider)

	_add_trees(body, radius, random)
	_add_cottage(body, radius, random)
	return body


static func top_height(radius: float, r: float) -> float:
	return 2.4 * (1.0 - pow(clampf(r / radius, 0.0, 1.0), 2.0)) + 0.4


static func _add_trees(body: Node3D, radius: float, random: RandomNumberGenerator) -> void:
	var count := int(radius * 0.7) + 6
	var trunk_mesh := CylinderMesh.new()
	trunk_mesh.top_radius = 0.22
	trunk_mesh.bottom_radius = 0.32
	trunk_mesh.height = 2.0
	trunk_mesh.radial_segments = 6
	var crown_mesh := SphereMesh.new()
	crown_mesh.radius = 1.6
	crown_mesh.height = 3.4
	crown_mesh.radial_segments = 10
	crown_mesh.rings = 6
	var trunks := MultiMesh.new()
	trunks.transform_format = MultiMesh.TRANSFORM_3D
	trunks.mesh = trunk_mesh
	trunks.instance_count = count
	var crowns := MultiMesh.new()
	crowns.transform_format = MultiMesh.TRANSFORM_3D
	crowns.mesh = crown_mesh
	crowns.instance_count = count
	for index in count:
		var angle := random.randf() * TAU
		var r := sqrt(random.randf()) * radius * 0.82
		var scale := random.randf_range(0.8, 1.7)
		var base := Vector3(cos(angle) * r, top_height(radius, r), sin(angle) * r)
		trunks.set_instance_transform(index, Transform3D(Basis.from_scale(Vector3.ONE * scale), base + Vector3(0.0, scale, 0.0)))
		crowns.set_instance_transform(index, Transform3D(Basis.from_scale(Vector3(scale, scale * 1.15, scale)), base + Vector3(0.0, scale * 3.3, 0.0)))
	var trunk_instance := MultiMeshInstance3D.new()
	trunk_instance.multimesh = trunks
	trunk_instance.material_override = Build.toon(Color(0.4, 0.26, 0.18), 0.1)
	body.add_child(trunk_instance)
	var crown_instance := MultiMeshInstance3D.new()
	crown_instance.multimesh = crowns
	crown_instance.material_override = Build.toon(Color(0.28, 0.68, 0.3), 0.35, 0.0, 0.5)
	body.add_child(crown_instance)


static func _add_cottage(body: Node3D, radius: float, random: RandomNumberGenerator) -> void:
	if radius < 16.0:
		return
	var angle := random.randf() * TAU
	var r := radius * 0.3
	var base := Vector3(cos(angle) * r, top_height(radius, r), sin(angle) * r)
	var wall_material := Build.toon(Color(0.96, 0.9, 0.78), 0.3, 0.04)
	var roof_material := Build.toon(Color(0.78, 0.28, 0.2), 0.3, 0.04)
	Build.box(body, base + Vector3(0.0, 1.8, 0.0), Vector3(5.5, 3.6, 4.4), wall_material, false)
	Build.cylinder(body, base + Vector3(0.0, 5.2, 0.0), 4.4, 3.2, roof_material, false, Vector3(0.0, 45.0, 0.0), 0.0)
	Build.box(body, base + Vector3(0.0, 1.0, 2.25), Vector3(1.1, 2.0, 0.15), roof_material, false)
	Build.box(body, base + Vector3(1.8, 2.2, 2.25), Vector3(1.0, 1.0, 0.15), Build.glow(Color(1.0, 0.85, 0.5), 1.6), false)
	Build.point_light(body, base + Vector3(0.0, 3.0, 4.0), Color(1.0, 0.8, 0.5), 1.2, 12.0)
