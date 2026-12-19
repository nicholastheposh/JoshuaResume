class_name Build
extends RefCounted


static func toon(color: Color, rim := 0.3, outline := 0.0, roughness := 0.55) -> StandardMaterial3D:
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.diffuse_mode = BaseMaterial3D.DIFFUSE_TOON
	material.specular_mode = BaseMaterial3D.SPECULAR_TOON
	material.roughness = roughness
	if rim > 0.0:
		material.rim_enabled = true
		material.rim = rim
		material.rim_tint = 0.4
	if outline > 0.0:
		material.next_pass = outline_material(outline)
	return material


static func vertex_toon(rim := 0.15, roughness := 0.7) -> StandardMaterial3D:
	var material := toon(Color.WHITE, rim, 0.0, roughness)
	material.vertex_color_use_as_albedo = true
	material.vertex_color_is_srgb = true
	return material


static func terrain_material() -> StandardMaterial3D:
	var material := StandardMaterial3D.new()
	material.diffuse_mode = BaseMaterial3D.DIFFUSE_TOON
	material.specular_mode = BaseMaterial3D.SPECULAR_DISABLED
	material.roughness = 1.0
	material.vertex_color_use_as_albedo = true
	material.vertex_color_is_srgb = true
	var noise := FastNoiseLite.new()
	noise.seed = 3
	noise.noise_type = FastNoiseLite.TYPE_CELLULAR
	noise.frequency = 0.035
	noise.cellular_return_type = FastNoiseLite.RETURN_DISTANCE2_SUB
	noise.fractal_type = FastNoiseLite.FRACTAL_FBM
	noise.fractal_octaves = 3
	var ramp := Gradient.new()
	ramp.colors = PackedColorArray([Color(0.7, 0.7, 0.74), Color(0.98, 0.97, 0.95)])
	var texture := NoiseTexture2D.new()
	texture.noise = noise
	texture.seamless = true
	texture.width = 512
	texture.height = 512
	texture.color_ramp = ramp
	material.albedo_texture = texture
	material.uv1_triplanar = true
	material.uv1_scale = Vector3(0.045, 0.045, 0.045)
	return material


static func outline_material(thickness: float) -> StandardMaterial3D:
	var material := StandardMaterial3D.new()
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.albedo_color = Color(0.06, 0.05, 0.1)
	material.cull_mode = BaseMaterial3D.CULL_FRONT
	material.grow = true
	material.grow_amount = thickness
	return material


static func glow(color: Color, energy := 2.0, alpha := 1.0, additive := false) -> StandardMaterial3D:
	var material := StandardMaterial3D.new()
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.albedo_color = Color(color.r * energy, color.g * energy, color.b * energy, alpha)
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	if alpha < 1.0 or additive:
		material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	if additive:
		material.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	return material


static func solid(parent: Node, mesh: Mesh, shape: Shape3D, material: Material, pos := Vector3.ZERO, rot_deg := Vector3.ZERO, animatable := false) -> Node3D:
	if shape == null:
		var instance := MeshInstance3D.new()
		instance.mesh = mesh
		instance.material_override = material
		instance.position = pos
		instance.rotation_degrees = rot_deg
		parent.add_child(instance)
		return instance
	var holder: PhysicsBody3D
	if animatable:
		var animatable_body := AnimatableBody3D.new()
		animatable_body.sync_to_physics = true
		holder = animatable_body
	else:
		holder = StaticBody3D.new()
	holder.collision_layer = 1
	holder.collision_mask = 0
	holder.position = pos
	holder.rotation_degrees = rot_deg
	parent.add_child(holder)
	if mesh != null:
		var visual := MeshInstance3D.new()
		visual.mesh = mesh
		visual.material_override = material
		holder.add_child(visual)
	var collider := CollisionShape3D.new()
	collider.shape = shape
	holder.add_child(collider)
	return holder


static func box(parent: Node, pos: Vector3, size: Vector3, material: Material, collide := true, rot_deg := Vector3.ZERO, animatable := false) -> Node3D:
	var mesh := BoxMesh.new()
	mesh.size = size
	var shape: BoxShape3D = null
	if collide:
		shape = BoxShape3D.new()
		shape.size = size
	return solid(parent, mesh, shape, material, pos, rot_deg, animatable)


static func cylinder(parent: Node, pos: Vector3, radius: float, height: float, material: Material, collide := true, rot_deg := Vector3.ZERO, top_radius := -1.0) -> Node3D:
	var mesh := CylinderMesh.new()
	mesh.bottom_radius = radius
	mesh.top_radius = radius if top_radius < 0.0 else top_radius
	mesh.height = height
	mesh.radial_segments = 24
	mesh.rings = 1
	var shape: CylinderShape3D = null
	if collide:
		shape = CylinderShape3D.new()
		shape.radius = radius
		shape.height = height
	return solid(parent, mesh, shape, material, pos, rot_deg)


static func ellipsoid(parent: Node, pos: Vector3, radii: Vector3, material: Material, collide := false) -> Node3D:
	var mesh := SphereMesh.new()
	mesh.radius = 0.5
	mesh.height = 1.0
	mesh.radial_segments = 24
	mesh.rings = 12
	var node: Node3D
	if collide:
		var shape := SphereShape3D.new()
		shape.radius = 0.5
		node = solid(parent, mesh, shape, material, pos)
	else:
		node = solid(parent, mesh, null, material, pos)
	node.scale = radii
	return node


static func point_light(parent: Node, pos: Vector3, color: Color, energy: float, range_m: float) -> OmniLight3D:
	var light := OmniLight3D.new()
	light.position = pos
	light.light_color = color
	light.light_energy = energy
	light.omni_range = range_m
	light.shadow_enabled = false
	parent.add_child(light)
	return light


static func orient_triangles(vertices: PackedVector3Array, indices: PackedInt32Array, inside_point: Vector3) -> PackedInt32Array:
	var fixed := PackedInt32Array()
	fixed.resize(indices.size())
	for i in range(0, indices.size(), 3):
		var a := vertices[indices[i]]
		var b := vertices[indices[i + 1]]
		var c := vertices[indices[i + 2]]
		var face_normal := (b - a).cross(c - a)
		var outward := (a + b + c) / 3.0 - inside_point
		if face_normal.dot(outward) > 0.0:
			fixed[i] = indices[i]
			fixed[i + 1] = indices[i + 2]
			fixed[i + 2] = indices[i + 1]
		else:
			fixed[i] = indices[i]
			fixed[i + 1] = indices[i + 1]
			fixed[i + 2] = indices[i + 2]
	return fixed
