class_name MeleeFx
extends RefCounted


static func impact(parent: Node, position: Vector3, overhead: bool, reach: float) -> void:
	var color := Color(1.0, 0.85, 0.35) if overhead else Color(0.55, 0.95, 1.0)
	Fx.burst(parent, position, color, 3.0, 80, 30.0, 1.6)
	Fx.burst(parent, position, Color(1.0, 1.0, 1.0), 1.0, 30, 50.0, 1.6)
	var shock := MeshInstance3D.new()
	var torus := TorusMesh.new()
	torus.inner_radius = 0.97
	torus.outer_radius = 1.0
	torus.rings = 48
	torus.ring_segments = 6
	shock.mesh = torus
	shock.material_override = Build.glow(color, 1.6, 0.7, true)
	parent.add_child(shock)
	shock.global_position = position
	shock.rotation_degrees = Vector3(78.0, 0.0, 0.0) if overhead else Vector3.ZERO
	shock.scale = Vector3.ONE * 2.0
	var tween := shock.create_tween()
	tween.set_parallel(true)
	tween.tween_property(shock, "scale", Vector3.ONE * reach * 0.8, 0.35)
	tween.tween_property(shock.material_override, "albedo_color:a", 0.0, 0.35)
	tween.chain().tween_callback(shock.queue_free)


static func block(parent: Node, position: Vector3, overhead: bool) -> void:
	Fx.burst(parent, position, Color(0.6, 0.95, 1.0), 2.0, 60, 36.0, 2.0)
	Fx.burst(parent, position, Color(1.0, 1.0, 1.0), 0.8, 30, 55.0, 2.0)
