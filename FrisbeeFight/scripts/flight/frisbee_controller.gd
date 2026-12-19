class_name FrisbeeController
extends CharacterBody3D

signal state_changed(state_name: String)
signal recovered
signal destroyed(frisbee: FrisbeeController)
signal message(text: String, color: Color)
signal hit_taken(amount: float, critical: bool)
signal style_hit(strength: float, color: Color)

enum FlightState { GLIDING, HEAVY_DIVE, POWERED_RISE, BOOSTING, RIDING, RECOVERING, STALLED }
enum HitResult { HIT, REFLECTED }

const DIAMETER := 2.6

@export var display_name := "Frisbee"
@export var team := 0
@export var is_player := false
@export var body_color := Color(0.96, 0.36, 0.14)
@export var hit_radius := 1.3
@export var rise_cost_per_second := 14.0
@export var boost_cost_per_second := 22.0
@export var boost_minimum_height := 8.0
@export var boost_drain_per_second := 26.0
@export var boost_gain_ride := 18.0
@export var boost_gain_hit := 12.0
@export var boost_gain_kill := 50.0
@export var boost_min_energy := 6.0
@export var thrust_cap_full := 130.0
@export var momentum_fade_seconds := 30.0
@export var momentum_ride_gain := 0.4
@export var momentum_floor := 0.12
@export var recovery_altitude := 4.5
@export var recovery_launch_speed := 34.0
@export var recovery_lift_acceleration := 34.0
@export var recovery_lift_duration := 1.1
@export var emergency_recovery_armed := true
@export var duel_diameters := 70.0
@export var ignite_threshold := 26.0
@export var burn_damage_per_second := 2.2
@export var burn_reward_per_second := 5.5
@export var burn_duration := 6.0
@export var kill_height := -100000.0
@export var ride_enabled := true
@export var ride_range := 13.0
@export var ride_snap_distance := 7.0
@export var ride_hover := 2.8
@export var ride_min_speed := 28.0
@export var ride_acceleration := 34.0
@export var ride_speed_cap := 190.0
@export var climb_free_speed := 95.0
@export var ride_charge_rate := 0.6
@export var ride_decay := 1.2

var height_resource: HeightResource
var dynamics := FlightDynamics.new()
var input_provider: InputProvider
var spell_caster: SpellCaster
var melee: MeleeCombat

var clock := 0.0
var flight_state := FlightState.GLIDING
var environmental_acceleration := Vector3.ZERO
var weather_active := false
var height_above_ground := 1000.0
var grounded := false
var is_destroyed := false
var rising := false
var boosting := false
var boost_energy := 35.0
var boost_max := 100.0
var momentum := 1.0
var last_attacker: FrisbeeController
var _momentum_warn_time := 0.0
var riding := false
var ride_charge := 0.0
var ride_roll := 0.0
var ride_normal := Vector3.UP
var ride_point := Vector3.ZERO
var duel_target: FrisbeeController
var duel_blend := 0.0
var duel_arena: DuelArena
var duel_cooldown := 0.0
var eye_shield: EyeShield
var melee_guard := -1
var guard_time := 0.0
var dodge_cooldown := 0.0
var _tuning_version := -1
var climb_draining := false
var recovery_cooldown := 0.0
var recovery_lift_time := 0.0
var updraft_effect_time := 0.0
var stun_time := 0.0
var burning_time := 0.0
var burn_source: FrisbeeController
var recent_damage := 0.0
var slipstream_until := 0.0
var aegis_until := 0.0
var shake_amount := 0.0
var size_scale := 1.0
var last_input := FlightInput.new()

var _visual: Node3D
var _collider_shape: SphereShape3D
var _base_hit_radius := 1.3
var _stripe_material: StandardMaterial3D
var _spin_angle := 0.0
var _duel_rotation := Quaternion.IDENTITY
var _updraft_particles: GPUParticles3D
var _updraft_light: OmniLight3D
var _fire_particles: GPUParticles3D
var _fire_light: OmniLight3D
var _grind_sparks: GPUParticles3D
var _grind_light: OmniLight3D
var _trail_particles: GPUParticles3D
var _boost_particles: GPUParticles3D
var _air_streaks: GPUParticles3D
var _aura: MeshInstance3D
var _guard_flat: MeshInstance3D
var _guard_wall: MeshInstance3D
var _shield: MeshInstance3D
var _fire_plume: UpdraftColumn
var _wind_player: AudioStreamPlayer
var _grind_player: AudioStreamPlayer
var _pending_weather := Vector3(1.0, 1.0, 1.0)
var _was_riding := false
var _was_boosting := false
var _flash := 0.0
var _body_material: StandardMaterial3D


func _ready() -> void:
	add_to_group("combatants")
	if is_player:
		add_to_group("player")
	collision_layer = 2
	collision_mask = 1
	motion_mode = CharacterBody3D.MOTION_MODE_FLOATING
	var collider := CollisionShape3D.new()
	_collider_shape = SphereShape3D.new()
	_collider_shape.radius = 1.05
	collider.shape = _collider_shape
	add_child(collider)
	_base_hit_radius = hit_radius

	height_resource = HeightResource.new()
	height_resource._initialize()
	height_resource.depleted.connect(_on_depleted)

	_build_visual()
	_build_effects()
	if is_player:
		_build_audio()
	ride_enabled = ride_enabled and is_player

	spell_caster = SpellCaster.new()
	spell_caster.name = "SpellCaster"
	add_child(spell_caster)
	melee = MeleeCombat.new()
	melee.name = "MeleeCombat"
	add_child(melee)
	if is_player:
		input_provider = PlayerInput.new()
		spell_caster.set_loadout(SpellLibrary.storm_duelist())
	else:
		input_provider = FrisbeeBrain.new()
		spell_caster.set_loadout(SpellLibrary.radiant_hunter())
	input_provider.name = "InputProvider"
	add_child(input_provider)
	if is_player:
		eye_shield = EyeShield.new()
		eye_shield.name = "EyeShield"
		eye_shield.owner_body = self
		add_child(eye_shield)

	dynamics.face_direction(-global_transform.basis.z)
	_set_fire_visible(false)


func get_forward() -> Vector3:
	return -global_transform.basis.z


func get_aim_direction() -> Vector3:
	if last_input.aim.length() > 0.5:
		return last_input.aim
	return get_forward()


func get_balance() -> float:
	var value := 1.0
	value -= absf(dynamics.roll) / maxf(dynamics.max_bank, 0.01) * 0.35
	value -= clampf(dynamics.slip * 1.4, 0.0, 0.35)
	if stun_time > 0.0:
		value -= 0.4
	if riding:
		value -= 0.15
	return clampf(value, 0.1, 1.0)


func get_speed() -> float:
	return velocity.length()


func has_aegis() -> bool:
	return clock < aegis_until


func has_slipstream() -> bool:
	return clock < slipstream_until


func is_burning() -> bool:
	return burning_time > 0.0


func get_duel_range() -> float:
	return duel_diameters * DIAMETER * size_scale


func request_shake(amount: float) -> void:
	shake_amount = maxf(shake_amount, amount)


func add_environmental_acceleration(acceleration: Vector3) -> void:
	environmental_acceleration += acceleration


func apply_weather(drag: float, control: float, lift: float) -> void:
	if has_aegis() or has_slipstream():
		return
	_pending_weather.x = maxf(_pending_weather.x, drag) if drag > 1.0 else minf(_pending_weather.x, drag)
	_pending_weather.y = minf(_pending_weather.y, control) if control < 1.0 else maxf(_pending_weather.y, control)
	_pending_weather.z = minf(_pending_weather.z, lift)
	weather_active = drag > 1.0


func receive_impulse(impulse: Vector3) -> void:
	velocity += impulse / dynamics.mass


func boost_impulse(strength: float) -> void:
	var direction := velocity.normalized() if velocity.length() > 5.0 else get_forward()
	velocity += direction * strength
	trigger_updraft_effect(0.4)
	request_shake(0.35)
	if is_player:
		SoundBank.play(self, SoundBank.boost(), -4.0, 1.15)
		message.emit("SPEED RING!", Color(0.4, 1.0, 0.9))


func stun(seconds: float) -> void:
	stun_time = maxf(stun_time, seconds)


func siphon_resource(amount: float) -> float:
	return height_resource.siphon(amount)


func gain_resource(amount: float) -> void:
	height_resource.gain(amount)


func set_size_scale(value: float) -> void:
	size_scale = maxf(value, 0.01)
	if _collider_shape != null:
		_collider_shape.radius = 1.05 * size_scale
	hit_radius = _base_hit_radius * size_scale


func grow_from(start_scale: float, seconds: float) -> void:
	set_size_scale(start_scale)
	var tween := create_tween()
	tween.tween_method(set_size_scale, start_scale, 1.0, seconds).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)


func receive_damage(amount: float, impulse := Vector3.ZERO, source: FrisbeeController = null, critical := false) -> void:
	if is_destroyed:
		return
	if source != null and source != self:
		last_attacker = source
	height_resource.damage(amount)
	velocity += impulse / dynamics.mass
	recent_damage += amount
	if source != null and source != self and burning_time <= 0.0 and recent_damage >= ignite_threshold:
		ignite(source)
	request_shake(clampf(amount / 25.0, 0.1, 0.8))
	_flash = 1.0
	hit_taken.emit(amount, critical)
	style_hit.emit(clampf(amount / 18.0, 0.15, 1.0), Color(1.0, 0.9, 0.5) if not critical else Color(1.0, 1.0, 0.4))


func take_spell_hit(spell: SpellDefinition, amount: float, direction: Vector3, source: FrisbeeController, projectile: Node = null) -> int:
	if is_destroyed:
		return HitResult.HIT
	if has_aegis() and projectile != null:
		message.emit("BARRIER REFLECT", Color(0.6, 0.85, 1.0))
		return HitResult.REFLECTED
	var final_amount := amount * (0.5 if has_slipstream() else 1.0)
	receive_damage(final_amount, direction * spell.impulse, source)
	if spell.steal_height > 0.0:
		var stolen := siphon_resource(spell.steal_height)
		if source != null:
			source.gain_resource(stolen)
	if spell.ignites and source != null:
		ignite(source)
	if source != null and source != self:
		source.earn_boost(source.boost_gain_hit, 0.12)
	return HitResult.HIT


func ignite(source: FrisbeeController) -> void:
	if is_destroyed:
		return
	if burning_time <= 0.0:
		message.emit("ON FIRE", Color(1.0, 0.5, 0.2))
		if source != null:
			source.message.emit("%s IGNITED - HEIGHT SIPHON" % display_name.to_upper(), Color(1.0, 0.65, 0.25))
	burning_time = burn_duration
	burn_source = source
	_set_fire_visible(true)


func extinguish() -> void:
	if burning_time > 0.0:
		burning_time = 0.0
		burn_source = null
		_set_fire_visible(false)


func activate_defense(spell: SpellDefinition) -> void:
	if spell.defense_kind == SpellDefinition.DefenseKind.SLIPSTREAM:
		slipstream_until = clock + spell.duration
		velocity += get_forward() * spell.speed_burst
		extinguish()
		message.emit("SLIPSTREAM GUARD", spell.color)
		_tint_shield(spell.color)
	elif spell.defense_kind == SpellDefinition.DefenseKind.AEGIS:
		aegis_until = clock + spell.duration
		message.emit("AEGIS BARRIER", spell.color)
		_tint_shield(spell.color)
	Fx.burst(get_parent(), global_position, spell.color, 0.9, 22, 10.0)


func play_melee_effect(_overhead: bool, _reach := 30.0) -> void:
	_spin_angle += TAU * 0.5


func relaunch(at: Transform3D, launch_velocity: Vector3, with_effect := true) -> void:
	global_transform = Transform3D(Basis.IDENTITY, at.origin)
	velocity = launch_velocity
	dynamics.velocity = launch_velocity
	dynamics.face_direction(launch_velocity.normalized() if launch_velocity.length() > 1.0 else -at.basis.z)
	recovery_cooldown = 1.2
	stun_time = 0.0
	ride_charge = 0.0
	if with_effect:
		trigger_updraft_effect(1.2, true)
		recovery_lift_time = recovery_lift_duration * 0.5
	reset_physics_interpolation()


func respawn(at: Transform3D, launch_velocity: Vector3) -> void:
	is_destroyed = false
	visible = true
	height_resource._initialize()
	burning_time = 0.0
	recent_damage = 0.0
	_set_fire_visible(false)
	relaunch(at, launch_velocity)


func trigger_updraft_effect(duration: float, ring := false) -> void:
	updraft_effect_time = maxf(updraft_effect_time, duration)
	if ring:
		var shock := MeshInstance3D.new()
		var torus := TorusMesh.new()
		torus.inner_radius = 1.2
		torus.outer_radius = 1.5
		shock.mesh = torus
		shock.material_override = Build.glow(Color(0.35, 0.95, 1.0), 2.5, 0.9, true)
		add_child(shock)
		shock.position = Vector3(0.0, -0.6, 0.0)
		var tween := shock.create_tween()
		tween.set_parallel(true)
		tween.tween_property(shock, "scale", Vector3(5.0, 1.0, 5.0), 0.7)
		tween.tween_property(shock.material_override, "albedo_color:a", 0.0, 0.7)
		tween.chain().tween_callback(shock.queue_free)


func _physics_process(delta: float) -> void:
	if is_destroyed:
		return
	if _tuning_version != Tuning.version:
		_tuning_version = Tuning.version
		Tuning.apply_to_frisbee(self)
	clock += delta
	recovery_cooldown = maxf(recovery_cooldown - delta, 0.0)
	recovery_lift_time = maxf(recovery_lift_time - delta, 0.0)
	updraft_effect_time = maxf(updraft_effect_time - delta, 0.0)
	stun_time = maxf(stun_time - delta, 0.0)
	shake_amount = move_toward(shake_amount, 0.0, delta * 1.6)
	recent_damage *= exp(-delta / 3.0)
	duel_cooldown = maxf(duel_cooldown - delta, 0.0)
	dodge_cooldown = maxf(dodge_cooldown - delta, 0.0)
	guard_time = maxf(guard_time - delta / maxf(Engine.time_scale, 0.05), 0.0)
	if guard_time <= 0.0:
		melee_guard = -1
	if duel_arena != null:
		_physics_duel(delta)
		return

	var input := input_provider.read(self)
	last_input = input
	if input.guard >= 0:
		melee_guard = input.guard
		guard_time = 1.2
	_update_duel(delta)
	_handle_actions(input)
	if eye_shield != null:
		eye_shield.update(delta, input.shield_hold)
	_update_height_above_ground()
	_tick_burning(delta)

	var total := height_resource.get_total()
	rising = input.rise and total > 0.5 and stun_time <= 0.0
	var can_boost := not is_player or boost_energy > (0.0 if _was_boosting else boost_min_energy)
	boosting = input.boost and stun_time <= 0.0 and can_boost
	var climbing_cost := 0.0
	climb_draining = false
	if input.thrust > 0.05 and input.aim.y > 0.08 and stun_time <= 0.0 and velocity.length() < climb_free_speed:
		if total <= boost_minimum_height:
			input.thrust = 0.0
		else:
			climbing_cost = boost_cost_per_second * input.aim.y * input.thrust
			climb_draining = true
	dynamics.drag_scale = _pending_weather.x
	dynamics.control_scale = _pending_weather.y * (0.25 if stun_time > 0.0 else 1.0)
	dynamics.lift_scale = _pending_weather.z
	_pending_weather = Vector3(1.0, 1.0, 1.0)
	if not (dynamics.drag_scale > 1.0):
		weather_active = false

	var external := environmental_acceleration
	environmental_acceleration = Vector3.ZERO
	if recovery_lift_time > 0.0:
		external += Vector3.UP * recovery_lift_acceleration * clampf(recovery_lift_time / recovery_lift_duration + 0.2, 0.0, 1.0)

	dynamics.velocity = velocity
	dynamics.thrust_speed_cap = thrust_cap_full * momentum if is_player else 100000.0
	dynamics.step(input, delta, external, height_above_ground, rising, boosting)
	velocity = dynamics.velocity

	if boosting:
		if is_player:
			boost_energy = maxf(boost_energy - boost_drain_per_second * delta, 0.0)
		if not _was_boosting and is_player:
			SoundBank.play(self, SoundBank.boost(), -6.0)
	if rising:
		height_resource.spend(rise_cost_per_second * delta)
		trigger_updraft_effect(0.12)
	elif climbing_cost > 0.0:
		height_resource.spend(climbing_cost * delta)
	else:
		var regeneration := 1.6 if velocity.y < -2.0 else 1.0
		if riding:
			regeneration = 2.2
		height_resource.regenerate(delta, regeneration)
	_was_boosting = boosting

	_ride(delta, input)
	if is_player:
		_update_momentum(delta)
	global_transform = Transform3D(dynamics.get_basis(), global_position)
	_move(delta)
	_check_recovery()
	_update_effects(delta)
	_update_audio(delta)
	_update_state()


func _physics_duel(delta: float) -> void:
	if eye_shield != null:
		eye_shield.clear()
	if is_player:
		last_input = input_provider.read(self)
		if last_input.guard >= 0:
			melee_guard = last_input.guard
			guard_time = 1.2
		_handle_actions(last_input)
	if duel_target != null:
		duel_blend = move_toward(duel_blend, 1.0, delta * 2.2)
	height_resource.regenerate(delta, 1.0)
	_tick_burning(delta)
	rising = false
	boosting = false
	riding = false
	climb_draining = false
	_update_effects(delta)
	_update_audio(delta)


func _update_duel(delta: float) -> void:
	var best: FrisbeeController
	var best_distance := get_duel_range()
	if duel_cooldown > 0.0:
		best_distance = 0.0
	for node in get_tree().get_nodes_in_group("combatants"):
		var other := node as FrisbeeController
		if other == null or other == self or other.is_destroyed or other.team == team:
			continue
		var distance := global_position.distance_to(other.global_position)
		if distance < best_distance:
			best_distance = distance
			best = other
	if best != duel_target and best != null and is_player:
		message.emit("DUEL!", Color(1.0, 0.4, 0.3))
	duel_target = best
	duel_blend = move_toward(duel_blend, 1.0 if best != null else 0.0, delta * 2.2)


func _handle_actions(input: FlightInput) -> void:
	if stun_time > 0.0:
		return
	if input.slam:
		melee.attack(MeleeCombat.AttackKind.OVERHEAD_SLAM)
	elif input.whip:
		melee.attack(MeleeCombat.AttackKind.SIDE_WHIP)
	for slot in 4:
		if input.cast[slot]:
			spell_caster.cast_slot(slot)


func _update_height_above_ground() -> void:
	var query := PhysicsRayQueryParameters3D.create(global_position, global_position + Vector3.DOWN * 600.0, 1)
	var result := get_world_3d().direct_space_state.intersect_ray(query)
	height_above_ground = global_position.distance_to(result.position) if not result.is_empty() else 1000.0


func _tick_burning(delta: float) -> void:
	if burning_time <= 0.0:
		return
	burning_time -= delta
	height_resource.damage(burn_damage_per_second * delta)
	if burn_source != null and is_instance_valid(burn_source) and not burn_source.is_destroyed:
		burn_source.gain_resource(burn_reward_per_second * delta)
	if burning_time <= 0.0:
		extinguish()
	elif _fire_plume != null:
		_fire_plume.global_position = global_position + Vector3(0.0, 6.0, 0.0)


func _ride(delta: float, input: FlightInput) -> void:
	riding = false
	var speed := velocity.length()
	var best_distance := INF
	var best_normal := Vector3.UP
	var best_point := Vector3.ZERO
	if ride_enabled and speed > ride_min_speed and stun_time <= 0.0:
		var space := get_world_3d().direct_space_state
		var right := Basis(Vector3.UP, dynamics.yaw).x
		var probes: Array[Vector3] = [
			right, -right,
			(right + Vector3.DOWN).normalized(), (-right + Vector3.DOWN).normalized(),
			(right + Vector3.UP).normalized(), (-right + Vector3.UP).normalized(),
			Vector3.DOWN,
		]
		for direction in probes:
			var result := space.intersect_ray(PhysicsRayQueryParameters3D.create(global_position, global_position + direction * ride_range, 1))
			if result.is_empty():
				continue
			var normal: Vector3 = result.normal
			if normal.y > 0.9 or normal.y < -0.5:
				continue
			var point: Vector3 = result.position
			var distance := global_position.distance_to(point)
			if distance < best_distance:
				best_distance = distance
				best_normal = normal
				best_point = point
		if best_distance < INF:
			var toward := (-best_normal).dot(right) * input.steer
			if input.thrust > 0.0 and input.aim.length() > 0.5:
				toward = maxf(toward, (-best_normal).dot(input.aim) * 0.6)
			var wants := _was_riding or best_distance < ride_snap_distance or toward > 0.2
			if not wants:
				best_distance = INF
	if best_distance < INF:
		riding = true
		var plane_distance := (global_position - best_point).dot(best_normal)
		var normal_speed := velocity.dot(best_normal)
		if plane_distance < ride_hover * 2.2 and normal_speed < 0.0:
			var kept_speed := velocity.length()
			velocity -= best_normal * normal_speed
			if velocity.length() > 1.0:
				velocity = velocity.normalized() * kept_speed
		var pull := clampf((ride_hover - plane_distance) * 14.0 - maxf(velocity.dot(best_normal), 0.0) * 4.0, -55.0, 55.0)
		velocity += best_normal * pull * delta
		var tangent := velocity - best_normal * velocity.dot(best_normal)
		if tangent.length() > 1.0 and tangent.length() < ride_speed_cap:
			velocity += tangent.normalized() * ride_acceleration * (0.35 + 0.65 * ride_charge) * delta
		velocity += Vector3.UP * dynamics.gravity * 0.7 * delta
		ride_charge = minf(ride_charge + ride_charge_rate * delta, 1.0)
		ride_normal = best_normal
		ride_point = best_point
		var heading := velocity.normalized()
		var target_yaw := atan2(-heading.x, -heading.z)
		dynamics.yaw = lerp_angle(dynamics.yaw, target_yaw, minf(7.0 * delta, 1.0))
		dynamics.pitch = lerpf(dynamics.pitch, asin(clampf(heading.y, -1.0, 1.0)), minf(7.0 * delta, 1.0))
		var right_axis := Basis(Vector3.UP, dynamics.yaw).x
		ride_roll = asin(clampf(-best_normal.dot(right_axis), -1.0, 1.0))
		dynamics.roll = lerpf(dynamics.roll, ride_roll, minf(8.0 * delta, 1.0))
	else:
		ride_charge = move_toward(ride_charge, 0.0, ride_decay * delta)
		ride_roll = lerpf(ride_roll, 0.0, minf(5.0 * delta, 1.0))
	_was_riding = riding


func earn_boost(amount: float, momentum_amount := 0.0) -> void:
	if not is_player:
		return
	boost_energy = minf(boost_energy + amount, boost_max)
	momentum = minf(momentum + momentum_amount, 1.0)


func _update_momentum(delta: float) -> void:
	if riding:
		momentum = minf(momentum + momentum_ride_gain * delta, 1.0)
		boost_energy = minf(boost_energy + boost_gain_ride * (0.4 + 0.6 * ride_charge) * delta, boost_max)
	else:
		momentum = maxf(momentum - 0.7 / maxf(momentum_fade_seconds, 1.0) * delta, momentum_floor)
	_momentum_warn_time = maxf(_momentum_warn_time - delta, 0.0)
	if momentum <= 0.3 and _momentum_warn_time <= 0.0:
		_momentum_warn_time = 6.0
		message.emit("TOP SPEED FADING - GRIND A WALL!", Color(1.0, 0.45, 0.25))
	elif momentum > 0.45:
		_momentum_warn_time = 0.0


func _move(delta: float) -> void:
	var pre_velocity := velocity
	move_and_slide()
	grounded = false
	var strongest_impact := 0.0
	for index in get_slide_collision_count():
		var contact := get_slide_collision(index)
		var normal := contact.get_normal()
		strongest_impact = maxf(strongest_impact, -pre_velocity.dot(normal))
		if normal.y > 0.7:
			grounded = true
	if strongest_impact > 45.0:
		receive_damage(minf((strongest_impact - 45.0) * 0.35, 35.0))
		request_shake(0.8)
	if grounded:
		velocity.x *= 1.0 - 0.6 * delta
		velocity.z *= 1.0 - 0.6 * delta


func _check_recovery() -> void:
	if global_position.y < kill_height:
		height_resource.damage(1000.0)
		return
	if not emergency_recovery_armed or recovery_cooldown > 0.0:
		return
	var crash_normal := _crash_ahead()
	var in_danger := (grounded and not riding) or (height_above_ground < recovery_altitude and velocity.y < 2.0 and not riding) or crash_normal != Vector3.ZERO
	if not in_danger:
		return
	if height_resource.trigger_emergency_recovery():
		if crash_normal != Vector3.ZERO:
			velocity = velocity.slide(crash_normal) * 0.85 + crash_normal * 26.0 + Vector3.UP * 16.0
		else:
			velocity.y = maxf(velocity.y, recovery_launch_speed)
		recovery_lift_time = recovery_lift_duration
		recovery_cooldown = 1.8
		trigger_updraft_effect(1.2, true)
		request_shake(0.5)
		recovered.emit()
		message.emit("RESERVE RECOVERY", Color(0.35, 0.95, 1.0))
		if is_player:
			SoundBank.play(self, SoundBank.chime(), -4.0)
	elif grounded:
		height_resource.damage(1000.0)


func _crash_ahead() -> Vector3:
	var speed := velocity.length()
	if speed < 45.0 or riding:
		return Vector3.ZERO
	var look := speed * 0.11 + 4.0
	var query := PhysicsRayQueryParameters3D.create(global_position, global_position + velocity.normalized() * look, 1)
	var result := get_world_3d().direct_space_state.intersect_ray(query)
	if result.is_empty():
		return Vector3.ZERO
	var normal: Vector3 = result.normal
	return normal if -velocity.dot(normal) > 38.0 else Vector3.ZERO


func _on_depleted() -> void:
	if is_destroyed:
		return
	is_destroyed = true
	if last_attacker != null and is_instance_valid(last_attacker):
		last_attacker.earn_boost(last_attacker.boost_gain_kill, 0.6)
		last_attacker.message.emit("KILL  +BOOST", Color(0.5, 1.0, 1.0))
	var parent := get_parent()
	Fx.burst(parent, global_position, Color(1.0, 0.5, 0.15), 3.0, 90, 26.0, 2.2)
	var base_y := global_position.y - minf(height_above_ground, 18.0)
	UpdraftColumn.spawn(parent, Vector3(global_position.x, base_y, global_position.z), 9.0, 58.0, 26.0, Color(1.0, 0.5, 0.15), 14.0, true)
	extinguish()
	visible = false
	velocity = Vector3.ZERO
	message.emit("DESTROYED", Color(1.0, 0.3, 0.25))
	style_hit.emit(1.0, Color(1.0, 0.6, 0.2))
	destroyed.emit(self)


func _update_state() -> void:
	var next := FlightState.GLIDING
	if recovery_lift_time > 0.0:
		next = FlightState.RECOVERING
	elif riding:
		next = FlightState.RIDING
	elif boosting:
		next = FlightState.BOOSTING
	elif rising:
		next = FlightState.POWERED_RISE
	elif dynamics.heavy_blend > 0.5:
		next = FlightState.HEAVY_DIVE
	elif stun_time > 0.0 or dynamics.stalled:
		next = FlightState.STALLED
	if next != flight_state:
		flight_state = next
		state_changed.emit(FlightState.keys()[flight_state].replace("_", " "))


func _build_visual() -> void:
	_visual = Node3D.new()
	_visual.name = "Visual"
	add_child(_visual)
	_body_material = Build.toon(body_color, 0.45, 0.03)
	var trim_material := Build.toon(Color(0.97, 0.94, 0.84), 0.3, 0.03)
	_stripe_material = Build.glow(Color(0.3, 0.9, 1.0), 2.2)

	var disk := CylinderMesh.new()
	disk.top_radius = 1.05
	disk.bottom_radius = 1.3
	disk.height = 0.24
	disk.radial_segments = 40
	disk.rings = 1
	var disk_node := MeshInstance3D.new()
	disk_node.mesh = disk
	disk_node.material_override = _body_material
	_visual.add_child(disk_node)

	var rim := TorusMesh.new()
	rim.inner_radius = 1.18
	rim.outer_radius = 1.44
	rim.rings = 40
	rim.ring_segments = 10
	var rim_node := MeshInstance3D.new()
	rim_node.mesh = rim
	rim_node.material_override = trim_material
	rim_node.position = Vector3(0.0, -0.06, 0.0)
	_visual.add_child(rim_node)

	var stripe := TorusMesh.new()
	stripe.inner_radius = 0.74
	stripe.outer_radius = 0.84
	stripe.rings = 40
	stripe.ring_segments = 6
	var stripe_node := MeshInstance3D.new()
	stripe_node.mesh = stripe
	stripe_node.material_override = _stripe_material
	stripe_node.position = Vector3(0.0, 0.125, 0.0)
	_visual.add_child(stripe_node)

	var dome := SphereMesh.new()
	dome.radius = 0.52
	dome.height = 0.52
	dome.is_hemisphere = true
	dome.radial_segments = 24
	dome.rings = 8
	var dome_node := MeshInstance3D.new()
	dome_node.mesh = dome
	dome_node.material_override = trim_material
	dome_node.position = Vector3(0.0, 0.12, 0.0)
	_visual.add_child(dome_node)

	for index in 3:
		var angle := TAU * float(index) / 3.0
		var fin := MeshInstance3D.new()
		var fin_mesh := BoxMesh.new()
		fin_mesh.size = Vector3(0.45, 0.14, 0.22)
		fin.mesh = fin_mesh
		fin.material_override = trim_material
		fin.position = Vector3(cos(angle) * 1.28, 0.0, sin(angle) * 1.28)
		fin.rotation.y = -angle
		_visual.add_child(fin)

	_shield = MeshInstance3D.new()
	var sphere := SphereMesh.new()
	sphere.radius = 2.5
	sphere.height = 5.0
	_shield.mesh = sphere
	_shield.material_override = Build.glow(Color(0.5, 0.75, 1.0), 1.4, 0.2, true)
	_shield.visible = false
	add_child(_shield)

	_aura = MeshInstance3D.new()
	var aura_mesh := SphereMesh.new()
	aura_mesh.radius = 2.4
	aura_mesh.height = 4.8
	_aura.mesh = aura_mesh
	_aura.material_override = Build.glow(Color(0.35, 0.8, 1.0), 2.0, 0.0, true)
	_aura.visible = false
	add_child(_aura)

	_guard_flat = MeshInstance3D.new()
	var flat_mesh := CylinderMesh.new()
	flat_mesh.top_radius = 7.0
	flat_mesh.bottom_radius = 7.0
	flat_mesh.height = 0.35
	flat_mesh.radial_segments = 40
	_guard_flat.mesh = flat_mesh
	_guard_flat.material_override = Build.glow(Color(1.0, 0.85, 0.4), 1.8, 0.45, true)
	_guard_flat.top_level = true
	_guard_flat.visible = false
	add_child(_guard_flat)
	_guard_wall = MeshInstance3D.new()
	var wall_mesh := CylinderMesh.new()
	wall_mesh.top_radius = 7.0
	wall_mesh.bottom_radius = 7.0
	wall_mesh.height = 0.35
	wall_mesh.radial_segments = 40
	_guard_wall.mesh = wall_mesh
	_guard_wall.material_override = Build.glow(Color(0.5, 0.95, 1.0), 1.8, 0.45, true)
	_guard_wall.top_level = true
	_guard_wall.visible = false
	add_child(_guard_wall)


func _tint_shield(color: Color) -> void:
	var material := _shield.material_override as StandardMaterial3D
	material.albedo_color = Color(color.r * 1.4, color.g * 1.4, color.b * 1.4, 0.2)


func _streak_process(color: Color, velocity_min: float, velocity_max: float, direction: Vector3, spread: float) -> ParticleProcessMaterial:
	var process := ParticleProcessMaterial.new()
	process.direction = direction
	process.spread = spread
	process.initial_velocity_min = velocity_min
	process.initial_velocity_max = velocity_max
	process.gravity = Vector3.ZERO
	process.particle_flag_align_y = true
	process.color_ramp = Fx.fade_ramp(color)
	return process


func _build_effects() -> void:
	var up_process := ParticleProcessMaterial.new()
	up_process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_RING
	up_process.emission_ring_axis = Vector3.UP
	up_process.emission_ring_height = 0.3
	up_process.emission_ring_radius = 1.5
	up_process.emission_ring_inner_radius = 0.4
	up_process.direction = Vector3.DOWN
	up_process.spread = 6.0
	up_process.initial_velocity_min = 4.0
	up_process.initial_velocity_max = 9.0
	up_process.gravity = Vector3.ZERO
	up_process.scale_min = 0.7
	up_process.scale_max = 1.3
	up_process.color_ramp = Fx.fade_ramp(Color(0.3, 0.95, 1.0, 0.9))
	_updraft_particles = Fx.emitter(70, 0.6, Fx.quad(0.1, 2.0), Fx.particle_material(Color(2.0, 2.0, 2.0, 1.0), BaseMaterial3D.BILLBOARD_FIXED_Y), up_process, false, 30.0)
	_updraft_particles.position = Vector3(0.0, -0.9, 0.0)
	_updraft_particles.emitting = false
	add_child(_updraft_particles)
	_updraft_light = Build.point_light(self, Vector3(0.0, -1.5, 0.0), Color(0.25, 0.9, 1.0), 0.0, 8.0)

	var fire_process := ParticleProcessMaterial.new()
	fire_process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	fire_process.emission_sphere_radius = 1.0
	fire_process.direction = Vector3.UP
	fire_process.spread = 25.0
	fire_process.initial_velocity_min = 3.0
	fire_process.initial_velocity_max = 7.0
	fire_process.gravity = Vector3(0.0, 4.0, 0.0)
	fire_process.scale_min = 1.0
	fire_process.scale_max = 2.2
	fire_process.color_ramp = Fx.fade_ramp(Color(1.0, 0.45, 0.1, 0.9))
	_fire_particles = Fx.emitter(60, 0.9, Fx.quad(1.0, 1.0), Fx.particle_material(Color(2.0, 1.3, 0.8, 1.0)), fire_process, false, 40.0)
	_fire_particles.emitting = false
	add_child(_fire_particles)
	_fire_light = Build.point_light(self, Vector3(0.0, 0.5, 0.0), Color(1.0, 0.45, 0.12), 0.0, 12.0)

	var spark_process := ParticleProcessMaterial.new()
	spark_process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	spark_process.emission_sphere_radius = 0.8
	spark_process.direction = Vector3.UP
	spark_process.spread = 55.0
	spark_process.initial_velocity_min = 25.0
	spark_process.initial_velocity_max = 80.0
	spark_process.gravity = Vector3(0.0, -18.0, 0.0)
	spark_process.damping_min = 4.0
	spark_process.damping_max = 10.0
	spark_process.particle_flag_align_y = true
	spark_process.scale_min = 0.6
	spark_process.scale_max = 1.8
	spark_process.color_ramp = Fx.fade_ramp(Color(1.0, 0.8, 0.35, 1.0), 0.02)
	var spark_material := Fx.particle_material(Color(4.0, 2.6, 1.0, 1.0), BaseMaterial3D.BILLBOARD_DISABLED)
	_grind_sparks = Fx.emitter(320, 0.55, Fx.quad(0.09, 1.1), spark_material, spark_process, false, 90.0)
	_grind_sparks.top_level = true
	_grind_sparks.emitting = false
	add_child(_grind_sparks)
	_grind_light = Build.point_light(self, Vector3.ZERO, Color(1.0, 0.65, 0.25), 0.0, 24.0)
	_grind_light.top_level = true

	var trail_process := ParticleProcessMaterial.new()
	trail_process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_RING
	trail_process.emission_ring_axis = Vector3.UP
	trail_process.emission_ring_height = 0.1
	trail_process.emission_ring_radius = 1.3
	trail_process.emission_ring_inner_radius = 1.25
	trail_process.gravity = Vector3.ZERO
	trail_process.scale_min = 0.8
	trail_process.scale_max = 1.0
	trail_process.color_ramp = Fx.fade_ramp(Color(0.85, 0.95, 1.0, 0.55), 0.05)
	_trail_particles = Fx.emitter(80, 0.9, Fx.quad(0.16, 0.16), Fx.particle_material(Color(1.8, 1.8, 1.8, 1.0)), trail_process, false, 90.0)
	_trail_particles.emitting = false
	add_child(_trail_particles)

	var boost_process := _streak_process(Color(0.45, 0.95, 1.0, 1.0), 20.0, 40.0, Vector3.BACK, 10.0)
	boost_process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	boost_process.emission_sphere_radius = 0.9
	boost_process.scale_min = 1.0
	boost_process.scale_max = 2.6
	_boost_particles = Fx.emitter(140, 0.4, Fx.quad(0.18, 1.8), Fx.particle_material(Color(3.0, 3.0, 3.5, 1.0), BaseMaterial3D.BILLBOARD_DISABLED), boost_process, false, 90.0)
	_boost_particles.top_level = true
	_boost_particles.emitting = false
	add_child(_boost_particles)

	var streak_process := _streak_process(Color(0.95, 1.0, 1.0, 0.85), 0.5, 1.5, Vector3.FORWARD, 0.0)
	streak_process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	streak_process.emission_box_extents = Vector3(42.0, 24.0, 55.0)
	streak_process.scale_min = 1.0
	streak_process.scale_max = 3.0
	_air_streaks = Fx.emitter(110, 0.45, Fx.quad(0.07, 5.0), Fx.particle_material(Color(2.0, 2.0, 2.2, 1.0), BaseMaterial3D.BILLBOARD_DISABLED), streak_process, false, 140.0)
	_air_streaks.top_level = true
	_air_streaks.emitting = false
	add_child(_air_streaks)

	_fire_plume = UpdraftColumn.new()
	_fire_plume.force_kind = ForceVolume.ForceKind.UPDRAFT
	_fire_plume.radius = 7.0
	_fire_plume.height = 40.0
	_fire_plume.strength = 22.0
	_fire_plume.excluded = self
	_fire_plume.top_level = true
	add_child(_fire_plume)
	_fire_plume._build(Color(1.0, 0.5, 0.15), true)
	_fire_plume.monitoring = false
	_fire_plume.visible = false


func _build_audio() -> void:
	_wind_player = AudioStreamPlayer.new()
	_wind_player.stream = SoundBank.wind_loop()
	_wind_player.volume_db = -60.0
	add_child(_wind_player)
	_wind_player.play()
	_grind_player = AudioStreamPlayer.new()
	_grind_player.stream = SoundBank.grind_loop()
	_grind_player.volume_db = -60.0
	add_child(_grind_player)
	_grind_player.play()


func _set_fire_visible(active: bool) -> void:
	if _fire_particles == null:
		return
	_fire_particles.emitting = active
	_fire_light.light_energy = 3.0 if active else 0.0
	_fire_plume.visible = active
	_fire_plume.set_deferred("monitoring", active)
	if active:
		_fire_plume.global_position = global_position + Vector3(0.0, 6.0, 0.0)


func _update_effects(delta: float) -> void:
	var speed := velocity.length()
	var spin_rate := 4.0 + speed * 0.12 + ride_charge * 38.0 + (14.0 if boosting else 0.0)
	_spin_angle += delta * spin_rate
	_flash = move_toward(_flash, 0.0, delta * 8.0)

	var duel_quat := Quaternion.IDENTITY
	if duel_target != null and duel_blend > 0.01:
		var local_direction := global_transform.basis.inverse() * (duel_target.global_position - global_position).normalized()
		duel_quat = Quaternion.IDENTITY.slerp(Quaternion(Vector3.DOWN, local_direction), duel_blend)
	_duel_rotation = _duel_rotation.slerp(duel_quat, 1.0 - exp(-10.0 * delta))
	var heavy := dynamics.heavy_blend
	var visual_scale := size_scale * (1.0 + 0.1 * heavy)
	_visual.transform = Transform3D(Basis(_duel_rotation) * Basis(Vector3.UP, _spin_angle) * Basis.from_scale(Vector3.ONE * visual_scale), Vector3.ZERO)

	var stripe_color := Color(0.3, 0.9, 1.0).lerp(Color(0.8, 0.35, 1.0), heavy).lerp(Color(1.0, 1.0, 1.0), clampf(_flash, 0.0, 1.0))
	if boosting:
		stripe_color = Color(0.7, 1.0, 1.0)
	_stripe_material.albedo_color = stripe_color * 2.4
	_body_material.emission_enabled = _flash > 0.05
	_body_material.emission = Color(1.0, 1.0, 1.0) * _flash
	_body_material.emission_energy_multiplier = 3.0

	var updraft_active := rising or updraft_effect_time > 0.0
	_updraft_particles.emitting = updraft_active
	_updraft_light.light_energy = move_toward(_updraft_light.light_energy, 3.5 if updraft_active else 0.0, delta * 14.0)

	var grinding := riding and speed > ride_min_speed
	_grind_sparks.emitting = grinding
	if grinding:
		_grind_sparks.global_position = ride_point
		var away := ride_normal + (-velocity.normalized()) * 1.2
		_grind_sparks.global_transform = Transform3D(Basis.looking_at(away.normalized(), Vector3.UP), ride_point)
		_grind_sparks.amount_ratio = clampf(0.35 + ride_charge * 0.65, 0.2, 1.0)
		_grind_light.global_position = ride_point + ride_normal * 1.5
		_grind_light.light_energy = 3.0 + ride_charge * 6.0 + sin(clock * 60.0) * 1.0
		request_shake(0.1 + ride_charge * 0.18)
	else:
		_grind_light.light_energy = move_toward(_grind_light.light_energy, 0.0, delta * 30.0)

	_aura.visible = ride_charge > 0.15
	if _aura.visible:
		var aura_material := _aura.material_override as StandardMaterial3D
		aura_material.albedo_color = Color(0.25, 0.75, 1.3, ride_charge * 0.1)
		_aura.scale = Vector3.ONE * (1.0 + 0.12 * sin(clock * 40.0)) * size_scale

	_trail_particles.emitting = speed > 40.0
	_boost_particles.emitting = boosting
	if boosting and speed > 1.0:
		_boost_particles.global_transform = Transform3D(Basis.looking_at(velocity.normalized(), Vector3.UP), global_position - velocity.normalized() * 1.4)

	var streaks_active := speed > 55.0 and is_player
	_air_streaks.emitting = streaks_active
	if streaks_active:
		var direction := velocity.normalized()
		var up_vector := Vector3.UP if absf(direction.y) < 0.98 else Vector3.RIGHT
		_air_streaks.global_transform = Transform3D(Basis.looking_at(direction, up_vector), global_position + direction * 50.0)
		_air_streaks.amount_ratio = clampf((speed - 55.0) / 200.0, 0.15, 1.0)

	if burning_time > 0.0:
		_fire_light.light_energy = 3.0 + sin(clock * 22.0) * 0.8
	var shield_active := has_aegis() or has_slipstream()
	_shield.visible = shield_active
	if shield_active:
		_shield.scale = Vector3.ONE * size_scale * (1.0 + sin(clock * 12.0) * 0.03)
	_update_guard_visuals()


func _update_guard_visuals() -> void:
	var showing := melee_guard >= 0 and guard_time > 0.0
	_guard_flat.visible = showing and melee_guard == 0
	_guard_wall.visible = showing and melee_guard == 1
	if not showing:
		return
	if melee_guard == 0:
		_guard_flat.global_transform = Transform3D(Basis.IDENTITY, global_position + Vector3.UP * 4.5)
	else:
		var toward := get_forward()
		if duel_target != null:
			toward = (duel_target.global_position - global_position).normalized()
		var flat := Vector3(toward.x, 0.0, toward.z)
		flat = flat.normalized() if flat.length() > 0.01 else Vector3.FORWARD
		var wall_basis := Basis.looking_at(flat, Vector3.UP) * Basis(Vector3.RIGHT, PI * 0.5)
		_guard_wall.global_transform = Transform3D(wall_basis, global_position + flat * 4.5)


func _update_audio(delta: float) -> void:
	if _wind_player == null:
		return
	var speed := velocity.length()
	var wind_target := lerpf(-38.0, -4.0, clampf(speed / 220.0, 0.0, 1.0))
	_wind_player.volume_db = move_toward(_wind_player.volume_db, wind_target, delta * 60.0)
	_wind_player.pitch_scale = 0.65 + clampf(speed / 260.0, 0.0, 1.0) * 1.1
	var grind_target := -60.0
	if riding:
		grind_target = lerpf(-14.0, -3.0, ride_charge)
	_grind_player.volume_db = move_toward(_grind_player.volume_db, grind_target, delta * 120.0)
	_grind_player.pitch_scale = 0.55 + ride_charge * 3.2
