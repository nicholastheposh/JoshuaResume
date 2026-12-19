class_name FrisbeeBrain
extends InputProvider

enum Mode { PATROL, ENGAGE }

var mode := Mode.PATROL
var skill := 0.75

var _patrol_center := Vector3.ZERO
var _patrol_altitude := 90.0
var _patrol_angle := 0.0
var _patrol_radius := 110.0
var _initialized := false
var _spell_timer := 2.0
var _melee_timer := 0.0
var _time := 0.0

var level: CanyonLevel
var station := 0


func read(frisbee: Node3D) -> FlightInput:
	input.reset()
	var body := frisbee as FrisbeeController
	if body == null or body.is_destroyed:
		return input
	var delta := get_physics_process_delta_time()
	if not _initialized:
		_initialized = true
		_patrol_center = body.global_position
		_patrol_altitude = body.global_position.y
		_patrol_angle = randf() * TAU
	_time += delta
	_spell_timer -= delta
	_melee_timer -= delta

	var target := _find_target(body)
	var aim_point := _patrol_point(body, delta)
	var desired_altitude := aim_point.y
	mode = Mode.PATROL
	if target != null and body.global_position.distance_to(target.global_position) < 700.0:
		mode = Mode.ENGAGE
		aim_point = target.global_position + target.velocity * 0.5
		desired_altitude = target.global_position.y + 8.0
		input.aim = (target.global_position - body.global_position).normalized()
		var gap := body.global_position.distance_to(target.global_position)
		input.boost = gap > Tuning.v("npc.boost_gap") and body.height_resource.stamina > 35.0

	var to_aim := aim_point - body.global_position
	var yaw_basis := Basis(Vector3.UP, body.dynamics.yaw)
	var local := yaw_basis.inverse() * to_aim
	input.steer = clampf(atan2(local.x, -local.z) * 1.8, -1.0, 1.0)

	var altitude_error := desired_altitude - body.global_position.y
	var speed := maxf(body.velocity.length(), 10.0)
	var path_pitch := asin(clampf(body.velocity.y / speed, -1.0, 1.0))
	var wanted_pitch := clampf(altitude_error * 0.004, -0.3, 0.3)
	input.pitch = clampf((wanted_pitch - path_pitch) * 3.0, -1.0, 1.0)
	input.rise = (altitude_error > 14.0 or body.height_above_ground < 30.0) and body.height_resource.stamina > 16.0
	input.heavy = altitude_error < -45.0 and body.height_above_ground > 50.0
	_avoid_terrain(body)

	if target != null and mode == Mode.ENGAGE:
		_fight(body, target)
	return input


func _find_target(body: FrisbeeController) -> FrisbeeController:
	var best: FrisbeeController
	var best_distance := INF
	for node in get_tree().get_nodes_in_group("combatants"):
		var other := node as FrisbeeController
		if other == null or other.is_destroyed or other.team == body.team:
			continue
		var distance := body.global_position.distance_to(other.global_position)
		if distance < best_distance:
			best_distance = distance
			best = other
	return best


func _patrol_point(body: FrisbeeController, delta: float) -> Vector3:
	if level != null:
		return level.ai_point(station + int(36.0 * sin(_time * 0.1)), 150.0)
	_patrol_angle += delta * 0.1
	return _patrol_center + Vector3(cos(_patrol_angle), 0.0, sin(_patrol_angle)) * _patrol_radius


func _avoid_terrain(body: FrisbeeController) -> void:
	var space := body.get_world_3d().direct_space_state
	var forward := body.get_forward()
	forward.y = clampf(forward.y, -0.3, 0.3)
	forward = forward.normalized()
	var origin := body.global_position
	var look_ahead := body.velocity.length() * 1.2 + 45.0
	var query := PhysicsRayQueryParameters3D.create(origin, origin + forward * look_ahead, 1)
	var result := space.intersect_ray(query)
	if result.is_empty():
		return
	var left_dir := forward.rotated(Vector3.UP, 0.7)
	var right_dir := forward.rotated(Vector3.UP, -0.7)
	var left_hit := space.intersect_ray(PhysicsRayQueryParameters3D.create(origin, origin + left_dir * look_ahead, 1))
	var right_hit := space.intersect_ray(PhysicsRayQueryParameters3D.create(origin, origin + right_dir * look_ahead, 1))
	var left_room := look_ahead if left_hit.is_empty() else origin.distance_to(left_hit.position)
	var right_room := look_ahead if right_hit.is_empty() else origin.distance_to(right_hit.position)
	input.steer = -1.0 if left_room > right_room else 1.0
	input.pitch = maxf(input.pitch, 0.5)
	input.rise = body.height_resource.stamina > 10.0


func _fight(body: FrisbeeController, target: FrisbeeController) -> void:
	var offset := target.global_position - body.global_position
	var distance := offset.length()
	var aligned := body.duel_target == target or body.get_forward().angle_to(offset) < 0.32

	if distance < 18.0 and offset.y < -0.8 and body.melee.cooldown_left <= 0.0:
		input.slam = true
		return
	if distance < 16.0 and absf(offset.y) < 5.0 and body.melee.cooldown_left <= 0.0 and _melee_timer <= 0.0:
		input.whip = true
		_melee_timer = 2.0
		return

	if _incoming_threat(body) and body.spell_caster.is_ready(3) and randf() < 0.1:
		input.cast[3] = true
		return
	if not aligned or _spell_timer > 0.0:
		return
	var options: Array[int] = []
	for slot in 3:
		if not body.spell_caster.is_ready(slot):
			continue
		var spell := body.spell_caster.loadout[slot]
		match spell.kind:
			SpellDefinition.Kind.AREA:
				if distance < 100.0 and offset.y < 10.0 and spell.element == &"storm":
					options.append(slot)
				elif spell.element == &"light" and body.weather_active:
					options.append(slot)
			SpellDefinition.Kind.MISSILE:
				if distance > 25.0 and distance < 150.0:
					options.append(slot)
			SpellDefinition.Kind.BULLET:
				if distance < 90.0:
					options.append(slot)
			SpellDefinition.Kind.SHOTGUN:
				if distance < 55.0:
					options.append(slot)
	if options.is_empty():
		return
	input.cast[options[randi() % options.size()]] = true
	_spell_timer = randf_range(1.4, 3.0) / skill * Tuning.v("ai.spell_interval")


func _incoming_threat(body: FrisbeeController) -> bool:
	for node in get_tree().get_nodes_in_group("projectiles"):
		var projectile := node as SpellProjectile
		if projectile != null and projectile.target == body and projectile.global_position.distance_to(body.global_position) < 55.0:
			return true
	return false
