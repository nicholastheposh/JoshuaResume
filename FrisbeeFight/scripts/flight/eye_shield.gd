class_name EyeShield
extends Node3D

# Hold right mouse in normal flight to freeze the camera and steer a floating
# spherical-arc shield (an eye) around the disc with the mouse. Incoming
# projectiles show a red ghost where the shield has to be to block them.

const DISTANCE := 10.0
const RADIUS := 5.4
const DRAIN := 7.0
const BLOCK_COST := 4.0
const MOUSE_SENSITIVITY := 0.006

var owner_body: FrisbeeController
var active := false
var yaw := 0.0
var pitch := 0.0
var threat_direction := Vector3.ZERO
var threat_time := INF
var threat_count := 0
var aligned := false
var blocks_made := 0

var _time := 0.0
var _eye: Node3D
var _ghost: Node3D
var _eye_material: StandardMaterial3D
var _ghost_material: StandardMaterial3D
var _pupil_material: StandardMaterial3D


func _ready() -> void:
	top_level = true
	_eye = _build_dome(Color(0.35, 0.85, 1.0), true)
	add_child(_eye)
	_ghost = _build_dome(Color(1.0, 0.18, 0.12), false)
	add_child(_ghost)
	_eye.visible = false
	_ghost.visible = false


func _build_dome(color: Color, with_eye: bool) -> Node3D:
	var root := Node3D.new()
	var dome := MeshInstance3D.new()
	var mesh := SphereMesh.new()
	mesh.radius = RADIUS
	mesh.height = RADIUS * 2.0
	mesh.is_hemisphere = true
	mesh.radial_segments = 32
	mesh.rings = 12
	dome.mesh = mesh
	var shell := Build.glow(color, 1.1, 0.22, true)
	dome.material_override = shell
	dome.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(dome)
	var rim := MeshInstance3D.new()
	var rim_mesh := TorusMesh.new()
	rim_mesh.inner_radius = RADIUS - 0.18
	rim_mesh.outer_radius = RADIUS
	rim_mesh.rings = 48
	rim_mesh.ring_segments = 6
	rim.mesh = rim_mesh
	var rim_material := Build.glow(color, 2.2, 0.9, true)
	rim.material_override = rim_material
	rim.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(rim)
	if with_eye:
		_eye_material = rim_material
		var iris := MeshInstance3D.new()
		var iris_mesh := TorusMesh.new()
		iris_mesh.inner_radius = 1.5
		iris_mesh.outer_radius = 2.0
		iris_mesh.rings = 32
		iris_mesh.ring_segments = 6
		iris.mesh = iris_mesh
		iris.position = Vector3(0.0, RADIUS * 0.97, 0.0)
		iris.material_override = Build.glow(color, 2.4, 0.9, true)
		root.add_child(iris)
		var pupil := MeshInstance3D.new()
		var pupil_mesh := SphereMesh.new()
		pupil_mesh.radius = 0.8
		pupil_mesh.height = 1.6
		pupil.mesh = pupil_mesh
		pupil.position = Vector3(0.0, RADIUS * 0.97, 0.0)
		_pupil_material = Build.glow(Color(1.0, 1.0, 1.0), 2.6, 1.0)
		pupil.material_override = _pupil_material
		root.add_child(pupil)
	else:
		_ghost_material = rim_material
	return root


func direction() -> Vector3:
	var camera := get_viewport().get_camera_3d()
	var forward := owner_body.get_forward()
	if camera != null:
		forward = -camera.global_basis.z
	var turned := forward.rotated(Vector3.UP, yaw)
	var right := turned.cross(Vector3.UP)
	if right.length() < 0.01:
		right = Vector3.RIGHT
	return turned.rotated(right.normalized(), pitch).normalized()


func center() -> Vector3:
	return owner_body.global_position + direction() * DISTANCE


func add_mouse(relative: Vector2) -> void:
	yaw -= relative.x * MOUSE_SENSITIVITY
	pitch = clampf(pitch - relative.y * MOUSE_SENSITIVITY, -1.45, 1.45)


func set_active(value: bool) -> void:
	if value == active:
		return
	active = value
	if active:
		yaw = 0.0
		pitch = 0.0
	_eye.visible = active


func blocks(from: Vector3, to: Vector3) -> bool:
	if not active:
		return false
	var segment := to - from
	var length_squared := segment.length_squared()
	var point := center()
	var t := 0.0
	if length_squared > 0.0001:
		t = clampf((point - from).dot(segment) / length_squared, 0.0, 1.0)
	return (from + segment * t).distance_to(point) < RADIUS + 0.4


func on_block(point: Vector3) -> void:
	blocks_made += 1
	owner_body.height_resource.spend(BLOCK_COST)
	Fx.burst(owner_body.get_parent(), point, Color(0.6, 0.95, 1.0), 0.8, 20, 12.0, 1.6)
	owner_body.request_shake(0.25)
	owner_body.message.emit("BLOCKED", Color(0.6, 0.95, 1.0))
	if owner_body.is_player:
		SoundBank.play(owner_body, SoundBank.hit(false), -6.0, 1.6)


func update(delta: float, hold: bool) -> void:
	_time += delta
	_scan_threats()
	var wants := hold and not owner_body.is_destroyed and owner_body.height_resource.get_total() > 8.0 and owner_body.stun_time <= 0.0
	set_active(wants)
	if active:
		owner_body.height_resource.spend(DRAIN * delta)
	aligned = threat_count > 0 and active and threat_direction.angle_to(direction()) < atan(RADIUS / DISTANCE) + 0.05
	_update_visuals()


func clear() -> void:
	threat_count = 0
	threat_time = INF
	aligned = false
	set_active(false)
	_ghost.visible = false


func _scan_threats() -> void:
	threat_time = INF
	threat_direction = Vector3.ZERO
	threat_count = 0
	var best := INF
	var origin := owner_body.global_position
	for node in get_tree().get_nodes_in_group("projectiles"):
		var projectile := node as SpellProjectile
		if projectile == null or projectile.source == null or projectile.source.team == owner_body.team:
			continue
		var speed := projectile.velocity.length()
		if speed < 1.0:
			continue
		var travel := projectile.velocity / speed
		var to_me := origin - projectile.global_position
		var closing := to_me.dot(travel)
		if closing < 2.0:
			continue
		var miss := (to_me - travel * closing).length()
		if miss > 18.0 + owner_body.hit_radius:
			continue
		var arrival := closing / speed
		if arrival > 4.0:
			continue
		threat_count += 1
		if arrival < best:
			best = arrival
			threat_time = arrival
			threat_direction = (projectile.global_position - origin).normalized()


func _update_visuals() -> void:
	var origin := owner_body.global_position
	if active:
		var dir := direction()
		_eye.global_transform = Transform3D(_basis_with_y(dir), origin + dir * DISTANCE)
		var good := aligned
		var color := Color(0.4, 1.0, 0.55) if good else Color(0.35, 0.85, 1.0)
		_eye_material.albedo_color = Color(color.r * 2.2, color.g * 2.2, color.b * 2.2, 0.9)
		_pupil_material.albedo_color = Color(2.6, 2.6, 2.6, 1.0) if not good else Color(1.5, 3.0, 1.6, 1.0)
	var show_ghost := threat_count > 0 and not aligned
	_ghost.visible = show_ghost
	if show_ghost:
		var pulse := 0.6 + 0.4 * sin(_time * 14.0)
		_ghost.global_transform = Transform3D(_basis_with_y(threat_direction), origin + threat_direction * DISTANCE)
		_ghost_material.albedo_color = Color(2.4, 0.4, 0.3, 0.5 + 0.4 * pulse)


func _basis_with_y(axis: Vector3) -> Basis:
	var reference := Vector3.UP if absf(axis.dot(Vector3.UP)) < 0.95 else Vector3.RIGHT
	var x_axis := reference.cross(axis).normalized()
	var z_axis := x_axis.cross(axis).normalized()
	return Basis(x_axis, axis, z_axis)
