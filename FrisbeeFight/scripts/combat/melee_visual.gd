class_name MeleeVisual
extends Node3D

# Windup visual for a melee attack, driven by a 0..1 progress value so it matches
# the slow-motion telegraph. The whip is a spinning weed-whacker: crossed trimmer
# lines that spin faster and faster inside a reach ring. The hammer is raised
# overhead and slammed down on strike().

var overhead := false
var reach := 30.0

var _hub: Node3D
var _lines: Array[MeshInstance3D] = []
var _tips: Array[MeshInstance3D] = []
var _line_material: StandardMaterial3D
var _ring_material: StandardMaterial3D
var _head: Node3D
var _head_material: StandardMaterial3D
var _sparks: GPUParticles3D
var _struck := false


static func create(owner_body: Node3D, p_overhead: bool, p_reach: float) -> MeleeVisual:
	var visual := MeleeVisual.new()
	visual.overhead = p_overhead
	visual.reach = p_reach
	visual.top_level = true
	owner_body.get_parent().add_child(visual)
	visual.global_position = owner_body.global_position
	return visual


func _ready() -> void:
	var color := Color(1.0, 0.85, 0.35) if overhead else Color(0.55, 0.95, 1.0)
	_ring_material = Build.glow(color, 1.4, 0.35, true)
	var ring := MeshInstance3D.new()
	var torus := TorusMesh.new()
	torus.inner_radius = reach * 0.495
	torus.outer_radius = reach * 0.5
	torus.rings = 64
	torus.ring_segments = 4
	ring.mesh = torus
	ring.material_override = _ring_material
	ring.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	if overhead:
		ring.rotation_degrees = Vector3(90.0, 0.0, 0.0)
		ring.position = Vector3(0.0, reach * 0.5, 0.0)
	add_child(ring)
	if overhead:
		_build_hammer(color)
	else:
		_build_weed_whacker(color)


func _build_weed_whacker(color: Color) -> void:
	_hub = Node3D.new()
	add_child(_hub)
	_line_material = Build.glow(color, 2.2, 0.9, true)
	var hub_mesh := MeshInstance3D.new()
	var hub_cylinder := CylinderMesh.new()
	hub_cylinder.top_radius = 1.2
	hub_cylinder.bottom_radius = 1.2
	hub_cylinder.height = 0.8
	hub_mesh.mesh = hub_cylinder
	hub_mesh.material_override = Build.glow(Color(1.0, 1.0, 1.0), 2.0)
	_hub.add_child(hub_mesh)
	for index in 4:
		var angle := TAU * float(index) / 4.0
		var line := MeshInstance3D.new()
		var box := BoxMesh.new()
		box.size = Vector3(reach * 0.5, 0.22, 0.22)
		line.mesh = box
		line.material_override = _line_material
		line.position = Vector3(cos(angle), 0.0, -sin(angle)) * reach * 0.25
		line.rotation.y = angle
		line.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		_hub.add_child(line)
		_lines.append(line)
		var tip := MeshInstance3D.new()
		var ball := SphereMesh.new()
		ball.radius = 0.9
		ball.height = 1.8
		tip.mesh = ball
		tip.material_override = Build.glow(Color(1.0, 1.0, 1.0), 2.8)
		tip.position = Vector3(cos(angle), 0.0, -sin(angle)) * reach * 0.5
		_hub.add_child(tip)
		_tips.append(tip)
	var process := ParticleProcessMaterial.new()
	process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_RING
	process.emission_ring_axis = Vector3.UP
	process.emission_ring_height = 0.2
	process.emission_ring_radius = reach * 0.5
	process.emission_ring_inner_radius = reach * 0.45
	process.direction = Vector3.UP
	process.spread = 60.0
	process.initial_velocity_min = 6.0
	process.initial_velocity_max = 18.0
	process.gravity = Vector3.ZERO
	process.color_ramp = Fx.fade_ramp(Color(0.7, 1.0, 1.0, 1.0), 0.05)
	_sparks = Fx.emitter(120, 0.5, Fx.quad(0.18, 0.8), Fx.particle_material(Color(2.4, 2.4, 2.8, 1.0), BaseMaterial3D.BILLBOARD_DISABLED), process, true, reach)
	_sparks.emitting = true
	add_child(_sparks)


func _build_hammer(color: Color) -> void:
	_head = Node3D.new()
	_head.position = Vector3(0.0, reach * 0.3, 0.0)
	add_child(_head)
	_head_material = Build.glow(color, 1.8, 0.8, true)
	var block := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(reach * 0.34, reach * 0.16, reach * 0.16)
	block.mesh = box
	block.material_override = _head_material
	block.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_head.add_child(block)
	var haft := MeshInstance3D.new()
	var haft_mesh := CylinderMesh.new()
	haft_mesh.top_radius = reach * 0.03
	haft_mesh.bottom_radius = reach * 0.03
	haft_mesh.height = reach * 0.8
	haft.mesh = haft_mesh
	haft.material_override = _head_material
	haft.position = Vector3(0.0, reach * 0.48, 0.0)
	haft.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_head.add_child(haft)


func set_progress(progress: float) -> void:
	if _struck:
		return
	var eased := progress * progress
	if overhead:
		_head.position.y = lerpf(reach * 0.3, reach * 0.62, smoothstep(0.0, 1.0, progress))
		_head.rotation.z = sin(progress * 14.0) * 0.04 * progress
		_head_material.albedo_color.a = 0.5 + 0.5 * progress
	else:
		_hub.rotation.y = TAU * 12.0 * eased
		_line_material.albedo_color.a = 0.45 + 0.55 * progress
		_ring_material.albedo_color.a = 0.2 + 0.35 * progress
		_sparks.amount_ratio = 0.3 + 0.7 * progress


func strike(blocked: bool) -> void:
	if _struck:
		return
	_struck = true
	var tween := create_tween()
	if overhead:
		tween.tween_property(_head, "position:y", -reach * 0.2, 0.12).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_IN)
		tween.tween_interval(0.2)
	else:
		tween.set_parallel(true)
		tween.tween_property(_hub, "scale", Vector3(1.4, 1.0, 1.4), 0.2)
		tween.tween_property(_line_material, "albedo_color:a", 0.0, 0.3)
		_sparks.emitting = false
		tween.chain().tween_interval(0.1)
	tween.tween_callback(queue_free)
