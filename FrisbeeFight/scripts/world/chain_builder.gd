class_name ChainBuilder
extends RefCounted


static func build(parent: Node3D, from: Vector3, to: Vector3, material: Material) -> MultiMeshInstance3D:
	var length := from.distance_to(to)
	var link_pitch := 1.5
	var count := maxi(int(length / link_pitch), 1)
	var direction := (to - from).normalized()
	var side := direction.cross(Vector3.RIGHT if absf(direction.x) < 0.9 else Vector3.UP).normalized()
	var depth := side.cross(direction)
	var orient := Basis(side, direction, depth)
	var link := TorusMesh.new()
	link.inner_radius = 0.16
	link.outer_radius = 0.34
	link.rings = 10
	link.ring_segments = 6
	var multimesh := MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.mesh = link
	multimesh.instance_count = count
	for index in count:
		var alternate := Basis(Vector3.UP, PI * 0.5 * float(index % 2))
		var link_basis := orient * alternate * Basis.from_scale(Vector3(1.0, 1.9, 1.0)) * Basis(Vector3.RIGHT, PI * 0.5)
		multimesh.set_instance_transform(index, Transform3D(link_basis, from + direction * (float(index) + 0.5) * link_pitch))
	var instance := MultiMeshInstance3D.new()
	instance.multimesh = multimesh
	instance.material_override = material
	parent.add_child(instance)
	return instance
