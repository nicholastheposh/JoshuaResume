class_name DuelArena
extends Node3D

# A duel cuts the pair off from the world inside a tornado of wind. Both discs
# circle a shared centre in slow motion, each at an altitude set by its health.
# A sphere links their bottoms until a missile is fired. The 2D mouse position
# picks the direction (360 degrees around the circle implied between the two
# bottoms) that the missile's arc bows toward.

signal finished(winner: FrisbeeController)

const TORNADO_SHADER := preload("res://shaders/tornado.gdshader")
const HEIGHT_SCALE := 50.0
const TORNADO_RADIUS := 85.0
const TIME_SCALE := 0.45
const PREVIEW_POINTS := 26
const DODGE_TIME := 0.6
const DODGE_DISTANCE := 14.0
const DODGE_COOLDOWN := 0.75

var player: FrisbeeController
var foe: FrisbeeController
var center := Vector3.ZERO
var radius := 15.0
var mouse_aim := Vector2(0.0, 0.7)
var missiles: Array[DuelMissile] = []
var bullets: Array[DuelBullet] = []
var breakout := 0.0
var ended := false
var angle_player := 0.0
var angle_foe := PI
var omega_player := 0.42
var omega_foe := -0.45

var _dodges := {}
var _base_player := Vector3.ZERO
var _base_foe := Vector3.ZERO
var _ai_dodge_timer := 0.0
var _intro := 0.0
var _time := 0.0
var _start_player := Vector3.ZERO
var _start_foe := Vector3.ZERO
var _y_player := 0.0
var _y_foe := 0.0
var _previous_player := Vector3.ZERO
var _previous_foe := Vector3.ZERO
var _ai_orbit_timer := 1.0
var _ai_fire_timer := 2.5
var _ai_target_omega := -0.5
var _tornado: Node3D
var _sphere: MeshInstance3D
var _beam: MeshInstance3D
var _ring: MeshInstance3D
var _preview: MultiMeshInstance3D
var _light: OmniLight3D


func setup(p_player: FrisbeeController, p_foe: FrisbeeController, level: Node = null) -> void:
	player = p_player
	foe = p_foe
	_start_player = player.global_position
	_start_foe = foe.global_position
	center = (_start_player + _start_foe) * 0.5
	if level != null and level.has_method("duel_center"):
		center = level.duel_center(center)
	var offset := _start_player - center
	angle_player = atan2(offset.z, offset.x) if Vector2(offset.x, offset.z).length() > 1.0 else randf() * TAU
	angle_foe = angle_player + PI
	_y_player = _health_height(player)
	_y_foe = _health_height(foe)
	_previous_player = _start_player
	_previous_foe = _start_foe
	_base_player = _start_player
	_base_foe = _start_foe
	player.duel_arena = self
	foe.duel_arena = self
	player.duel_target = foe
	foe.duel_target = player
	player.destroyed.connect(_on_destroyed)
	foe.destroyed.connect(_on_destroyed)
	_build_tornado()
	_build_link()
	player.message.emit("DUEL - THE WORLD FALLS AWAY", Color(0.7, 0.9, 1.0))


func add_mouse(relative: Vector2) -> void:
	mouse_aim += Vector2(relative.x, -relative.y) * 0.006
	if mouse_aim.length() > 1.0:
		mouse_aim = mouse_aim.normalized()


func midpoint() -> Vector3:
	return (player.global_position + foe.global_position) * 0.5


func predict(body: FrisbeeController, seconds: float) -> Vector3:
	var is_player := body == player
	var angle := (angle_player if is_player else angle_foe) + _effective_omega(body) * seconds
	return _ring_position(angle, _y_player if is_player else _y_foe)


func incoming_for(body: FrisbeeController) -> Array[DuelMissile]:
	var result: Array[DuelMissile] = []
	for missile in missiles:
		if is_instance_valid(missile) and missile.target == body and not missile.done:
			result.append(missile)
	return result


func compute_bow(shooter: FrisbeeController) -> Vector4:
	var target := foe if shooter == player else player
	var axis := (target.global_position - shooter.global_position).normalized()
	if shooter == player:
		var camera := get_viewport().get_camera_3d()
		var vector := Vector3.ZERO
		if camera != null:
			vector = camera.global_basis.x * mouse_aim.x + camera.global_basis.y * mouse_aim.y
		vector -= axis * vector.dot(axis)
		if vector.length() < 0.05:
			vector = _any_perpendicular(axis)
		var bow := vector.normalized()
		return Vector4(bow.x, bow.y, bow.z, clampf(mouse_aim.length(), 0.35, 1.0))
	var random_bow := _any_perpendicular(axis).rotated(axis, randf() * TAU)
	return Vector4(random_bow.x, random_bow.y, random_bow.z, randf_range(0.5, 1.0))


func fire(shooter: FrisbeeController, spell: SpellDefinition, jitter := 0.0) -> void:
	if ended:
		return
	var target := foe if shooter == player else player
	var bow4 := compute_bow(shooter)
	var bow := Vector3(bow4.x, bow4.y, bow4.z)
	if jitter != 0.0:
		var axis := (target.global_position - shooter.global_position).normalized()
		bow = bow.rotated(axis, randf_range(-jitter, jitter))
	var missile := DuelMissile.new()
	missile.setup(self, shooter, target, spell, bow, bow4.w)
	add_child(missile)
	missiles.append(missile)


func reflect(missile: DuelMissile) -> void:
	if ended:
		return
	var back := DuelMissile.new()
	back.setup(self, missile.target, missile.shooter, missile.spell, missile.bow_direction, missile.magnitude, true)
	add_child(back)
	missiles.append(back)


func finish(winner: FrisbeeController, breakout_exit := false) -> void:
	if ended:
		return
	ended = true
	for body_variant in [player, foe]:
		var body := body_variant as FrisbeeController
		if body == null or not is_instance_valid(body):
			continue
		var heading := Vector3(body.velocity.x, 0.0, body.velocity.z)
		var outward: Vector3 = body.global_position - center
		outward.y = 0.0
		var direction: Vector3 = outward.normalized() if outward.length() > 1.0 else Vector3.FORWARD
		body.duel_arena = null
		body.duel_target = null
		body.duel_blend = 0.0
		body.duel_cooldown = 5.0
		if body.is_destroyed:
			continue
		var launch: Vector3 = heading.normalized() * 55.0 if heading.length() > 5.0 else direction * 55.0
		if breakout_exit and body == player:
			launch = direction * 95.0 + Vector3.UP * 8.0
		body.velocity = launch + Vector3.UP * 4.0
		body.dynamics.velocity = body.velocity
		body.dynamics.face_direction(body.velocity.normalized())
		body.recovery_cooldown = 1.2
		body.trigger_updraft_effect(0.8, true)
	for missile in missiles.duplicate():
		if is_instance_valid(missile):
			missile.queue_free()
	missiles.clear()
	for bullet in bullets.duplicate():
		if is_instance_valid(bullet):
			bullet.queue_free()
	bullets.clear()
	if _tornado != null:
		var tween := create_tween()
		tween.tween_property(_tornado, "scale", Vector3(2.2, 0.05, 2.2), 0.7)
		tween.tween_callback(queue_free)
	else:
		queue_free()
	for node in [_sphere, _beam, _ring, _preview, _light]:
		if node != null:
			node.queue_free()
	finished.emit(winner)


func _physics_process(delta: float) -> void:
	if ended:
		return
	if not is_instance_valid(player) or not is_instance_valid(foe):
		finish(null)
		return
	if player.is_destroyed or foe.is_destroyed:
		finish(foe if player.is_destroyed else player)
		return
	_time += delta
	_intro = minf(_intro + delta / 0.9, 1.0)
	var real_delta := delta / maxf(Engine.time_scale, 0.05)
	_update_player_controls(delta)
	_update_ai(delta)
	_tick_dodges(delta)
	_place_bodies(delta)
	_update_link(delta)
	_update_breakout(real_delta)
	_push_outsiders()


func _health_height(body: FrisbeeController) -> float:
	return (body.height_resource.get_ratio() - 0.5) * HEIGHT_SCALE


func _ring_position(angle: float, y: float) -> Vector3:
	return center + Vector3(cos(angle), 0.0, sin(angle)) * radius + Vector3.UP * y


func _effective_omega(body: FrisbeeController) -> float:
	var omega := omega_player if body == player else omega_foe
	return omega * (0.25 if body.stun_time > 0.0 else 1.0)


func _any_perpendicular(axis: Vector3) -> Vector3:
	var reference := Vector3.UP if absf(axis.dot(Vector3.UP)) < 0.95 else Vector3.RIGHT
	return axis.cross(reference).cross(axis).normalized()


func _update_player_controls(delta: float) -> void:
	var input := player.last_input
	omega_player = move_toward(omega_player, 0.42 * signf(omega_player if omega_player != 0.0 else 1.0), 2.5 * delta)
	if input.dodge != Vector2.ZERO:
		dodge(player, input.dodge)


func dodge(body: FrisbeeController, direction: Vector2) -> bool:
	if ended or body.dodge_cooldown > 0.0 or body.height_resource.get_total() < 12.0 or body.stun_time > 0.0:
		return false
	var other := foe if body == player else player
	var axis := (other.global_position - body.global_position).normalized()
	var right := DuelBullet.basis_x(axis)
	var up := axis.cross(right)
	var camera := get_viewport().get_camera_3d()
	if body == player and camera != null:
		right = camera.global_basis.x
		up = camera.global_basis.y
	var vector := right * direction.x + up * direction.y
	vector -= axis * vector.dot(axis)
	if vector.length() < 0.1:
		return false
	_dodges[body] = {"dir": vector.normalized(), "t": 0.0}
	body.dodge_cooldown = Tuning.v("duel.dodge_cooldown")
	body.height_resource.spend(7.0)
	Fx.burst(self, body.global_position, Color(0.5, 0.95, 1.0), 0.8, 18, 12.0, 1.8)
	if body == player:
		SoundBank.play(player, SoundBank.boost(), -10.0, 1.6)
	return true


func dodge_offset(body: FrisbeeController) -> Vector3:
	if not _dodges.has(body):
		return Vector3.ZERO
	var entry: Dictionary = _dodges[body]
	var bump := sin(PI * clampf(float(entry["t"]) / Tuning.v("duel.dodge_time"), 0.0, 1.0))
	return (entry["dir"] as Vector3) * Tuning.v("duel.dodge_distance") * bump


func is_dodging(body: FrisbeeController) -> bool:
	return _dodges.has(body)


func base_position(body: FrisbeeController) -> Vector3:
	return _base_player if body == player else _base_foe


func _tick_dodges(delta: float) -> void:
	for body in _dodges.keys():
		var entry: Dictionary = _dodges[body]
		entry["t"] = float(entry["t"]) + delta
		if float(entry["t"]) >= Tuning.v("duel.dodge_time"):
			_dodges.erase(body)


func fire_pattern(shooter: FrisbeeController, spell: SpellDefinition, spiral_index := -1) -> void:
	if ended:
		return
	var target := foe if shooter == player else player
	var axis := (base_position(target) - base_position(shooter)).normalized()
	var bow4 := compute_bow(shooter)
	var bow := Vector3(bow4.x, bow4.y, bow4.z)
	var center_azimuth := DuelBullet.azimuth_of(axis, bow)
	if spiral_index >= 0:
		var bullet := DuelBullet.new()
		bullet.setup(self, shooter, target, spell, center_azimuth + float(spiral_index) * 0.9, 0.0, 0.25)
		add_child(bullet)
		bullets.append(bullet)
		return
	var count := spell.pellets + 5
	for index in count:
		var fan := (float(index) / float(count - 1) - 0.5) * deg_to_rad(150.0)
		var bullet := DuelBullet.new()
		bullet.setup(self, shooter, target, spell, center_azimuth + fan, float(index) * 0.02, 0.3 * (1.0 if index % 2 == 0 else -1.0))
		add_child(bullet)
		bullets.append(bullet)


func incoming_bullets(body: FrisbeeController) -> Array[DuelBullet]:
	var result: Array[DuelBullet] = []
	for bullet in bullets:
		if is_instance_valid(bullet) and bullet.target == body and not bullet.done and bullet.delay <= 0.0:
			result.append(bullet)
	return result


func _update_ai(delta: float) -> void:
	_ai_orbit_timer -= delta
	if _ai_orbit_timer <= 0.0:
		_ai_orbit_timer = randf_range(2.0, 4.5)
		var gap := wrapf(angle_player - angle_foe, -PI, PI)
		var aggressive := foe.height_resource.get_ratio() >= player.height_resource.get_ratio() or randf() < 0.35
		_ai_target_omega = signf(gap) * randf_range(0.8, 1.25) if aggressive else -signf(gap) * randf_range(0.6, 1.1)
	omega_foe = move_toward(omega_foe, _ai_target_omega, 1.5 * delta)
	_ai_fire_timer -= delta
	if _ai_fire_timer <= 0.0:
		_ai_fire_timer = randf_range(Tuning.v("ai.fire_min"), maxf(Tuning.v("ai.fire_max"), Tuning.v("ai.fire_min") + 0.1))
		var slots: Array[int] = []
		for slot in [1, 2]:
			if foe.spell_caster.is_ready(slot):
				slots.append(slot)
		if not slots.is_empty():
			foe.spell_caster.cast_slot(slots[randi() % slots.size()])
	for missile in incoming_for(foe):
		if missile.t > 0.3 and missile.t < 0.8 and foe.spell_caster.is_ready(3) and randf() < 0.02:
			foe.spell_caster.cast_slot(3)
	_ai_dodge_timer -= delta
	if _ai_dodge_timer <= 0.0 and foe.dodge_cooldown <= 0.0:
		var threatened := false
		for missile in incoming_for(foe):
			if missile.t > 0.62 and missile.t < 0.85:
				threatened = true
		for bullet in incoming_bullets(foe):
			if bullet.t > 0.45 and bullet.t < 0.8:
				threatened = true
		if threatened and randf() < Tuning.v("ai.dodge_chance"):
			_ai_dodge_timer = 0.5
			dodge(foe, Vector2(randf_range(-1.0, 1.0), randf_range(-1.0, 1.0)))
	var chord := foe.global_position.distance_to(player.global_position)
	if chord < 30.0 and foe.melee.cooldown_left <= 0.0 and randf() < Tuning.v("ai.melee_chance"):
		var above := foe.global_position.y > player.global_position.y + 2.0
		foe.melee.attack(MeleeCombat.AttackKind.OVERHEAD_SLAM if above else MeleeCombat.AttackKind.SIDE_WHIP)


func _place_bodies(delta: float) -> void:
	angle_player += _effective_omega(player) * delta
	angle_foe += _effective_omega(foe) * delta
	var smoothing := minf(3.0 * delta, 1.0)
	_y_player = lerpf(_y_player, _health_height(player), smoothing)
	_y_foe = lerpf(_y_foe, _health_height(foe), smoothing)
	var eased := smoothstep(0.0, 1.0, _intro)
	_base_player = _start_player.lerp(_ring_position(angle_player, _y_player), eased)
	_base_foe = _start_foe.lerp(_ring_position(angle_foe, _y_foe), eased)
	var position_player := _base_player + dodge_offset(player)
	var position_foe := _base_foe + dodge_offset(foe)
	var safe_delta := maxf(delta, 0.0001)
	player.velocity = (position_player - _previous_player) / safe_delta
	foe.velocity = (position_foe - _previous_foe) / safe_delta
	_previous_player = position_player
	_previous_foe = position_foe
	player.global_transform = Transform3D(Basis.IDENTITY, position_player)
	foe.global_transform = Transform3D(Basis.IDENTITY, position_foe)


func _update_breakout(real_delta: float) -> void:
	var holding := player.last_input.boost and player.boost_energy > 0.0
	if holding:
		breakout += real_delta
		player.boost_energy = maxf(player.boost_energy - 30.0 * real_delta, 0.0)
	else:
		breakout = move_toward(breakout, 0.0, real_delta * 2.0)
	if breakout >= 0.9:
		finish(null, true)


func _push_outsiders() -> void:
	for node in get_tree().get_nodes_in_group("combatants"):
		var other := node as FrisbeeController
		if other == null or other == player or other == foe or other.is_destroyed:
			continue
		var offset := other.global_position - center
		var flat := Vector3(offset.x, 0.0, offset.z)
		if flat.length() < TORNADO_RADIUS + 25.0:
			var direction := flat.normalized() if flat.length() > 1.0 else Vector3.RIGHT
			other.add_environmental_acceleration(direction * 140.0)


func _build_tornado() -> void:
	_tornado = Node3D.new()
	_tornado.position = center
	add_child(_tornado)
	var inner := ShaderMaterial.new()
	inner.shader = TORNADO_SHADER
	var outer := ShaderMaterial.new()
	outer.shader = TORNADO_SHADER
	outer.set_shader_parameter("base_color", Color(0.45, 0.65, 0.95))
	outer.set_shader_parameter("speed", 0.55)
	outer.set_shader_parameter("opacity", 0.45)
	outer.set_shader_parameter("swirl_twist", -4.0)
	for layer in 2:
		var mesh := CylinderMesh.new()
		mesh.top_radius = TORNADO_RADIUS + 7.0 * float(layer)
		mesh.bottom_radius = TORNADO_RADIUS + 7.0 * float(layer)
		mesh.height = 900.0
		mesh.radial_segments = 64
		mesh.rings = 1
		mesh.cap_top = false
		mesh.cap_bottom = false
		var wall := MeshInstance3D.new()
		wall.mesh = mesh
		wall.material_override = inner if layer == 0 else outer
		wall.position = Vector3(0.0, 80.0, 0.0)
		wall.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		_tornado.add_child(wall)
	var floor_mesh := CylinderMesh.new()
	floor_mesh.top_radius = TORNADO_RADIUS + 8.0
	floor_mesh.bottom_radius = TORNADO_RADIUS + 8.0
	floor_mesh.height = 2.0
	var floor_disc := MeshInstance3D.new()
	floor_disc.mesh = floor_mesh
	floor_disc.material_override = inner
	floor_disc.position = Vector3(0.0, -200.0, 0.0)
	floor_disc.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_tornado.add_child(floor_disc)
	_light = Build.point_light(self, center, Color(0.7, 0.88, 1.0), 0.8, 140.0)
	_tornado.scale = Vector3(1.9, 0.2, 1.9)
	var tween := create_tween()
	tween.tween_property(_tornado, "scale", Vector3.ONE, 0.9).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)


func _build_link() -> void:
	_sphere = MeshInstance3D.new()
	var sphere_mesh := SphereMesh.new()
	sphere_mesh.radius = 1.0
	sphere_mesh.height = 2.0
	_sphere.mesh = sphere_mesh
	_sphere.material_override = Build.glow(Color(0.4, 0.75, 1.0), 0.9, 0.12, true)
	_sphere.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_sphere)
	_beam = MeshInstance3D.new()
	var beam_mesh := CylinderMesh.new()
	beam_mesh.top_radius = 0.12
	beam_mesh.bottom_radius = 0.12
	beam_mesh.height = 1.0
	_beam.mesh = beam_mesh
	_beam.material_override = Build.glow(Color(0.7, 0.95, 1.0), 1.4, 0.45, true)
	_beam.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_beam)
	_ring = MeshInstance3D.new()
	var ring_mesh := TorusMesh.new()
	ring_mesh.inner_radius = 0.985
	ring_mesh.outer_radius = 1.0
	ring_mesh.rings = 64
	ring_mesh.ring_segments = 6
	_ring.mesh = ring_mesh
	_ring.material_override = Build.glow(Color(0.9, 0.97, 1.0), 1.3, 0.4, true)
	_ring.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_ring)
	var dot := SphereMesh.new()
	dot.radius = 0.4
	dot.height = 0.8
	var preview_multimesh := MultiMesh.new()
	preview_multimesh.transform_format = MultiMesh.TRANSFORM_3D
	preview_multimesh.mesh = dot
	preview_multimesh.instance_count = PREVIEW_POINTS
	_preview = MultiMeshInstance3D.new()
	_preview.multimesh = preview_multimesh
	_preview.material_override = Build.glow(Color(1.0, 0.85, 0.4), 2.6)
	_preview.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_preview)


func _update_link(delta: float) -> void:
	var position_player := player.global_position
	var position_foe := foe.global_position
	var distance := maxf(position_player.distance_to(position_foe), 0.5)
	var axis := (position_foe - position_player) / distance
	var middle := (position_player + position_foe) * 0.5
	var link_basis := _basis_with_y(axis)
	var connected := missiles.is_empty()
	var pulse := 1.0 + 0.08 * sin(_time * 6.0)
	var sphere_target := maxf(distance * 0.22, 1.2) * pulse if connected else 0.01
	_sphere.position = middle
	_sphere.scale = _sphere.scale.lerp(Vector3.ONE * sphere_target, minf(14.0 * delta, 1.0))
	_beam.visible = connected
	_beam.global_transform = Transform3D(link_basis * Basis.from_scale(Vector3(1.0, distance, 1.0)), middle)
	_ring.visible = connected
	_ring.global_transform = Transform3D(link_basis * Basis.from_scale(Vector3.ONE * distance * 0.5), middle)
	_preview.visible = connected
	if connected:
		var bow4 := compute_bow(player)
		var bow := Vector3(bow4.x, bow4.y, bow4.z)
		var start_point := position_player + axis * 1.1
		var end_point := position_foe - axis * 1.1
		var control := (start_point + end_point) * 0.5 + bow * start_point.distance_to(end_point) * bow4.w
		for index in PREVIEW_POINTS:
			var param := float(index) / float(PREVIEW_POINTS - 1)
			var inverse := 1.0 - param
			var point := start_point * inverse * inverse + control * 2.0 * inverse * param + end_point * param * param
			var size := 0.5 + 0.8 * sin(PI * param)
			_preview.multimesh.set_instance_transform(index, Transform3D(Basis.from_scale(Vector3.ONE * size), point))


func _basis_with_y(axis: Vector3) -> Basis:
	var reference := Vector3.UP if absf(axis.dot(Vector3.UP)) < 0.95 else Vector3.RIGHT
	var x_axis := reference.cross(axis).normalized()
	var z_axis := x_axis.cross(axis).normalized()
	return Basis(x_axis, axis, z_axis)


func _on_destroyed(body: FrisbeeController) -> void:
	finish(foe if body == player else player)
