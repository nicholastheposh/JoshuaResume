extends SceneTree

class ScriptedInput extends InputProvider:
	var scripted := FlightInput.new()

	func read(_frisbee: Node3D) -> FlightInput:
		return scripted


var failures := 0
var checks := 0


func _initialize() -> void:
	call_deferred("_run")


func _run() -> void:
	Tuning.skip_saved = true
	Tuning.reset_all()
	if "--quick" in OS.get_cmdline_user_args():
		await _test_duel_arena()
		await _test_duel_dodge_and_bullets()
		await _test_eye_shield()
		print("%d checks, %d failures" % [checks, failures])
		quit(1 if failures > 0 else 0)
		return
	_test_flight_model()
	_test_height_resource()
	await _test_pitch_boost_and_space_costs()
	await _test_recovery_and_updraft_effect()
	await _test_duel_lock_and_fire()
	await _test_climb_drain()
	await _test_duel_arena()
	await _test_duel_dodge_and_bullets()
	await _test_eye_shield()
	await _test_melee_guard()
	await _test_tuning()
	await _test_counters_and_weather()
	await _test_reflect()
	await _test_melee()
	await _test_style_hit_signal()
	await _test_canyon_riding()
	await _test_full_game()
	print("%d checks, %d failures" % [checks, failures])
	quit(1 if failures > 0 else 0)


func _expect(condition: bool, message: String) -> void:
	checks += 1
	if not condition:
		failures += 1
		push_error("FAILED: " + message)


func _frames(count: int) -> void:
	for index in count:
		await physics_frame


func _sim(model: FlightDynamics, input: FlightInput, seconds: float, boosting := false) -> Vector3:
	var travelled := Vector3.ZERO
	var elapsed := 0.0
	while elapsed < seconds:
		model.step(input, 1.0 / 60.0, Vector3.ZERO, 1000.0, false, boosting)
		travelled += model.velocity / 60.0
		elapsed += 1.0 / 60.0
	return travelled


func _model(speed: float, pitch_deg := 0.0) -> FlightDynamics:
	var model := FlightDynamics.new()
	var direction := Vector3(0.0, sin(deg_to_rad(pitch_deg)), -cos(deg_to_rad(pitch_deg)))
	model.velocity = direction * speed
	model.face_direction(direction)
	return model


func _test_flight_model() -> void:
	var glide := _model(40.0)
	var drop := _sim(glide, FlightInput.new(), 10.0)
	_expect(-drop.y < 40.0 and -drop.z > 380.0, "level glide holds altitude and speed (drop %.1f, forward %.1f)" % [-drop.y, -drop.z])

	var dive := _model(50.0, -40.0)
	_sim(dive, FlightInput.new(), 8.0)
	_expect(dive.velocity.length() > 110.0, "a dive builds real speed (%.1f m/s)" % dive.velocity.length())

	var heavy_input := FlightInput.new()
	heavy_input.heavy = true
	var heavy := _model(50.0, -40.0)
	_sim(heavy, heavy_input, 8.0)
	_expect(heavy.velocity.length() > dive.velocity.length(), "heavy mass dives faster (%.1f vs %.1f)" % [heavy.velocity.length(), dive.velocity.length()])

	var boosted := _model(50.0)
	_sim(boosted, FlightInput.new(), 4.0, true)
	_expect(boosted.velocity.length() > 150.0, "boost reaches high speed (%.1f m/s)" % boosted.velocity.length())
	_expect(boosted.velocity.length() <= 190.5, "speed is capped at 190 m/s (%.1f)" % boosted.velocity.length())

	var strafe := _model(26.0)
	var input := FlightInput.new()
	input.steer = -1.0
	var moved := _sim(strafe, input, 1.5)
	_expect(moved.x < -10.0 and rad_to_deg(strafe.yaw) > 25.0, "holding A both slides left (%.1f m) and steers (%.1f deg)" % [moved.x, rad_to_deg(strafe.yaw)])
	var fast := _model(120.0)
	var fast_moved := _sim(fast, input, 1.5)
	_expect(fast_moved.x < -30.0 and fast.velocity.length() > 100.0, "strafe-glide keeps speed at 120 m/s (%.1f m)" % fast_moved.x)

	var pull := _model(160.0, -10.0)
	var pull_input := FlightInput.new()
	pull_input.pitch = 1.0
	var climbed := _sim(pull, pull_input, 2.0)
	_expect(climbed.y > 60.0 and pull.velocity.length() > 90.0, "pulling up converts speed into height (%.1f m)" % climbed.y)

	var thrust_model := _model(60.0)
	var thrust_input := FlightInput.new()
	thrust_input.thrust = 1.0
	thrust_input.aim = Vector3(sin(deg_to_rad(40.0)), 0.25, -cos(deg_to_rad(40.0))).normalized()
	var thrust_start := thrust_model.velocity.length()
	_sim(thrust_model, thrust_input, 1.5)
	_expect(thrust_model.velocity.normalized().angle_to(thrust_input.aim) < deg_to_rad(20.0), "W vectors the velocity toward the mouse direction (%.1f deg off)" % rad_to_deg(thrust_model.velocity.normalized().angle_to(thrust_input.aim)))
	_expect(thrust_model.velocity.length() > thrust_start, "W adds a mild boost along the aim direction")
	var coast := _model(60.0)
	var brake_input := FlightInput.new()
	brake_input.brake = true
	_sim(coast, brake_input, 1.5)
	_expect(coast.velocity.length() < 40.0, "S brakes (%.1f m/s)" % coast.velocity.length())


func _test_height_resource() -> void:
	var resource := HeightResource.new()
	resource._initialize()
	resource.spend(65.0)
	_expect(is_equal_approx(resource.stamina, 0.0) and is_equal_approx(resource.health, 35.0), "overspending drains stamina then health")
	resource.regenerate(2.0)
	_expect(resource.stamina > 10.0 and is_equal_approx(resource.health, 35.0), "gliding regenerates stamina only")
	var fired := [false]
	resource.depleted.connect(func(): fired[0] = true)
	resource.damage(100.0)
	_expect(fired[0], "depleting health emits depleted")
	var fresh := HeightResource.new()
	fresh._initialize()
	_expect(fresh.trigger_emergency_recovery() and is_equal_approx(fresh.get_total(), 80.0), "emergency recovery spends reserve")


func _spawn(position: Vector3, velocity: Vector3, is_player: bool, team: int) -> FrisbeeController:
	var frisbee := FrisbeeController.new()
	frisbee.is_player = is_player
	frisbee.team = team
	root.add_child(frisbee)
	frisbee.input_provider.queue_free()
	var scripted := ScriptedInput.new()
	frisbee.input_provider = scripted
	frisbee.add_child(scripted)
	frisbee.relaunch(Transform3D(Basis.looking_at(Vector3.FORWARD, Vector3.UP), position), velocity, false)
	return frisbee


func _cleanup() -> void:
	for child in root.get_children():
		child.queue_free()
	await physics_frame
	await physics_frame


func _scripted(frisbee: FrisbeeController) -> FlightInput:
	return (frisbee.input_provider as ScriptedInput).scripted


func _test_pitch_boost_and_space_costs() -> void:
	var player := _spawn(Vector3(0, 800, 0), Vector3(0, 0, -40), true, 0)
	await _frames(2)
	var before := player.height_resource.get_total()
	_scripted(player).pitch = 1.0
	await _frames(60)
	_expect(player.height_resource.get_total() >= before - 0.01, "pitching never uses the height bar")
	_scripted(player).pitch = 0.0

	var start_speed := player.velocity.length()
	_scripted(player).boost = true
	player.boost_energy = 100.0
	var boost_start := player.height_resource.get_total()
	await _frames(60)
	_expect(player.boosting and player.boost_energy < 85.0, "Shift boost drains its own boost bar (%.0f left)" % player.boost_energy)
	_expect(player.height_resource.get_total() >= boost_start - 0.5, "boost does not touch the height bar")
	_expect(player.velocity.length() > start_speed + 30.0, "boost adds real speed (%.1f -> %.1f)" % [start_speed, player.velocity.length()])
	_expect(player._boost_particles.emitting, "boost shows its effect")
	_scripted(player).boost = false

	player.height_resource.stamina = 30.0
	var start_total := player.height_resource.get_total()
	_scripted(player).rise = true
	await _frames(45)
	_expect(player.height_resource.get_total() < start_total - 5.0, "Space spends the height bar")
	_expect(player.rising and player._updraft_particles.emitting, "Space shows updraft effects")
	_scripted(player).rise = false
	player.boost_energy = 0.0
	_scripted(player).boost = true
	await _frames(5)
	_expect(not player.boosting, "boost needs earned boost bar")
	player.earn_boost(40.0, 0.0)
	await _frames(5)
	_expect(player.boosting, "earning boost lets Shift fire again")
	_scripted(player).boost = false
	player.momentum = 1.0
	player._momentum_warn_time = 0.0
	var warned := [false]
	player.message.connect(func(text: String, _c: Color): if text.begins_with("TOP SPEED FADING"): warned[0] = true)
	player.momentum_fade_seconds = 3.0
	await _frames(240)
	_expect(player.momentum < 0.31 and warned[0], "top speed fades without grinding and warns at 30%% (%.2f)" % player.momentum)
	_expect(player.dynamics.thrust_speed_cap < player.thrust_cap_full * 0.35, "the W top speed shrinks with the fade (%.0f)" % player.dynamics.thrust_speed_cap)
	player.earn_boost(0.0, 0.5)
	_expect(player.momentum > 0.5, "kills and hits restore top speed")
	await _cleanup()


func _test_recovery_and_updraft_effect() -> void:
	var floor_body := StaticBody3D.new()
	var shape := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(600, 1, 600)
	shape.shape = box
	floor_body.add_child(shape)
	floor_body.position = Vector3(0, -0.5, 0)
	root.add_child(floor_body)
	var player := _spawn(Vector3(0, 12, 0), Vector3(0, -14, -18), true, 0)
	player.emergency_recovery_armed = true
	player.recovery_cooldown = 0.0
	var recovered := [false]
	player.recovered.connect(func(): recovered[0] = true)
	var before := player.height_resource.get_total()
	await _frames(40)
	_expect(recovered[0], "falling below the cutoff fires the reserve recovery")
	_expect(player.height_resource.get_total() < before, "recovery consumes reserve height")
	_expect(player._updraft_particles.emitting, "recovery plays the updraft effects")
	await _frames(240)
	_expect(player.global_position.y > 1.0 and not player.is_destroyed, "the frisbee is saved from the ground")
	await _cleanup()


func _test_duel_lock_and_fire() -> void:
	var player := _spawn(Vector3(0, 800, 0), Vector3(0, 0, -26), true, 0)
	var enemy := _spawn(Vector3(0, 800, 90), Vector3(0, 0, -26), false, 1)
	player.spell_caster.set_loadout(SpellLibrary.radiant_hunter())
	await _frames(14)
	_expect(player.duel_target == enemy, "an enemy within about 70 discs starts a duel even when behind you")
	_expect(player.spell_caster.lock_target == enemy, "the duel locks weapons onto the foe")
	await _frames(40)
	_expect(player._duel_rotation.angle_to(Quaternion.IDENTITY) > 0.5, "in a duel the disc bottom turns to face the foe")
	_expect(player.spell_caster.cast_slot(2), "Ember Lance can be cast")
	await _frames(160)
	_expect(enemy.height_resource.health < 50.0, "the lance found its target behind the player")
	_expect(enemy.is_burning(), "a strong hit sets the enemy on fire")
	_expect(enemy._fire_plume.monitoring, "a burning enemy generates an updraft plume")
	enemy.height_resource.damage(1000.0)
	await _frames(3)
	_expect(enemy.is_destroyed, "the enemy is defeated")
	var found := false
	for child in root.get_children():
		if child is UpdraftColumn and (child as UpdraftColumn).lifetime > 0.0:
			found = true
	_expect(found, "a defeated frisbee leaves a fire updraft below")
	await _cleanup()

	var far_player := _spawn(Vector3(0, 800, 0), Vector3(0, 0, -26), true, 0)
	var far_enemy := _spawn(Vector3(0, 800, -700), Vector3(0, 0, -26), false, 1)
	await _frames(10)
	_expect(far_player.duel_target == null and far_enemy.duel_target == null, "enemies beyond duel range are not locked")
	await _cleanup()


func _test_climb_drain() -> void:
	var slow := _spawn(Vector3(0, 800, 0), Vector3(0, 0, -40), true, 0)
	_scripted(slow).thrust = 1.0
	_scripted(slow).aim = Vector3(0, 0.7, -0.7).normalized()
	var before := slow.height_resource.get_total()
	await _frames(40)
	_expect(slow.climb_draining and slow.height_resource.get_total() < before - 6.0, "climbing with W below the free-climb speed drains the bar")
	await _cleanup()

	var fast := _spawn(Vector3(0, 800, 0), Vector3(0, 0, -140), true, 0)
	_scripted(fast).thrust = 1.0
	_scripted(fast).aim = Vector3(0, 0.7, -0.7).normalized()
	var fast_before := fast.height_resource.get_total()
	await _frames(20)
	_expect(not fast.climb_draining and fast.height_resource.get_total() >= fast_before - 0.5, "climbing on collected speed is free")
	var level_slow := _spawn(Vector3(500, 800, 0), Vector3(0, 0, -40), true, 0)
	_scripted(level_slow).thrust = 1.0
	_scripted(level_slow).aim = Vector3(0, -0.2, -1.0).normalized()
	var level_before := level_slow.height_resource.get_total()
	await _frames(30)
	_expect(not level_slow.climb_draining and level_slow.height_resource.get_total() >= level_before - 0.5, "thrusting level or downward costs nothing")
	await _cleanup()


func _quiet_ai(arena: DuelArena) -> void:
	arena._ai_fire_timer = 999.0
	arena.foe.spell_caster.cooldowns[3] = 999.0
	Tuning.set_value("ai.dodge_chance", 0.0)
	Tuning.set_value("ai.melee_chance", 0.0)


func _test_duel_arena() -> void:
	var player := _spawn(Vector3(0, 800, 0), Vector3(0, 0, -30), true, 0)
	var foe := _spawn(Vector3(0, 800, -100), Vector3(0, 0, -30), false, 1)
	var arena := DuelArena.new()
	root.add_child(arena)
	arena.setup(player, foe)
	_quiet_ai(arena)
	var winner := [null]
	arena.finished.connect(func(who): winner[0] = who)
	foe.height_resource.damage(10.0)
	await _frames(90)
	var offset_player := player.global_position - arena.center
	var offset_foe := foe.global_position - arena.center
	_expect(player.duel_arena == arena and foe.duel_arena == arena, "both combatants are bound to the duel")
	_expect(is_equal_approx(Vector2(offset_player.x, offset_player.z).length(), arena.radius) and is_equal_approx(Vector2(offset_foe.x, offset_foe.z).length(), arena.radius), "both discs circle on the shared ring")
	_expect(foe.global_position.y < player.global_position.y - 3.0, "a damaged disc sits lower than a healthy one")
	_expect(arena._tornado != null and arena._sphere.scale.x > 2.0 and arena._sphere.visible, "a tornado surrounds the duel and a sphere links the bottoms")
	_expect(player._duel_rotation.angle_to(Quaternion.IDENTITY) > 0.3, "the disc bottoms turn toward each other")
	var foe_health := foe.height_resource.health
	arena.mouse_aim = Vector2(0.8, 0.3)
	_expect(player.spell_caster.cast_slot(1), "a missile can be cast in the duel")
	var max_bow := 0.0
	var linked_after_fire := true
	for frame in 260:
		await physics_frame
		for missile in arena.missiles:
			if is_instance_valid(missile):
				var along := (arena.base_position(foe) - arena.base_position(player)).normalized()
				var from_start := missile.global_position - arena.base_position(player)
				var off_line := (from_start - along * from_start.dot(along)).length()
				max_bow = maxf(max_bow, off_line)
				if arena._sphere.scale.x > 1.0 and missile.t > 0.5:
					linked_after_fire = false
	_expect(max_bow > 2.0, "the missile flies a bowed arc (%.1f m off the straight line)" % max_bow)
	_expect(linked_after_fire, "the link sphere is gone while a missile is in flight")
	_expect(foe.height_resource.health < foe_health, "the arced missile hit the foe (%.1f -> %.1f, missiles left %d)" % [foe_health, foe.height_resource.health, arena.missiles.size()])

	await _frames(3)
	foe.height_resource._initialize()
	var close_distance := Vector2(player.global_position.x - foe.global_position.x, player.global_position.z - foe.global_position.z).length()
	player.melee.cooldown_left = 0.0
	var foe_total := foe.height_resource.get_total()
	_expect(close_distance < 32.0 and player.melee.attack(MeleeCombat.AttackKind.OVERHEAD_SLAM), "the hammer works in a duel at the fixed ring distance (%.1f m)" % close_distance)
	await _frames(70)
	_expect(foe.height_resource.get_total() < foe_total, "the duel hammer lands after its telegraph")
	player.melee.cooldown_left = 0.0
	_expect(player.melee.attack(MeleeCombat.AttackKind.SIDE_WHIP), "the whip works in a duel when the discs are close")
	await _frames(70)

	foe.height_resource.damage(1000.0)
	await _frames(4)
	_expect(winner[0] == player and player.duel_arena == null and foe.duel_arena == null, "the duel ends when a disc is defeated")
	await _cleanup()

	var far_player := _spawn(Vector3(0, 800, 0), Vector3(0, 0, -30), true, 0)
	var far_foe := _spawn(Vector3(0, 800, -100), Vector3(0, 0, -30), false, 1)
	var breakout_arena := DuelArena.new()
	root.add_child(breakout_arena)
	breakout_arena.setup(far_player, far_foe)
	_scripted(far_player).boost = true
	await _frames(120)
	_expect(not is_instance_valid(breakout_arena) or breakout_arena.ended, "holding Shift breaks out of the duel")
	_expect(far_player.duel_arena == null, "the player is released from the duel")
	_expect(far_player.velocity.length() > 60.0 and far_player.duel_cooldown > 0.0, "a breakout launches the player and prevents an instant re-duel")
	await _cleanup()


func _test_counters_and_weather() -> void:
	var caster := _spawn(Vector3(300, 800, 0), Vector3(0, 0, -26), true, 0)
	var victim := _spawn(Vector3(0, 850, 0), Vector3(0, 0, -3), false, 1)
	var storm := SpellZone.spawn(root, SpellLibrary.bad_weather(), caster, Vector3(0, 900, 0))
	await _frames(90)
	_expect(victim.dynamics.drag_scale > 1.4 and victim.dynamics.control_scale < 0.8, "rain slows speed and controllability")
	_expect(storm.is_in_group("spell_zones"), "the storm is active")
	SpellZone.spawn(root, SpellLibrary.god_rays(), caster, Vector3(0, 880, 0))
	await _frames(5)
	_expect(not storm.is_in_group("spell_zones"), "God Rays counter and dispel Bad Weather")
	await _cleanup()


func _test_reflect() -> void:
	var player := _spawn(Vector3(0, 800, 0), Vector3(0, 0, -26), true, 0)
	var enemy := _spawn(Vector3(0, 800, -60), Vector3(0, 0, -26), false, 1)
	player.spell_caster.set_loadout(SpellLibrary.storm_duelist())
	enemy.spell_caster.set_loadout(SpellLibrary.radiant_hunter())
	await _frames(12)
	enemy.spell_caster.cast_slot(3)
	await _frames(12)
	_expect(enemy.has_aegis(), "Aegis Barrier is active")
	var health_before := enemy.height_resource.health
	player.spell_caster.cast_slot(1)
	await _frames(160)
	_expect(is_equal_approx(enemy.height_resource.health, health_before), "the barrier blocks the missile")
	_expect(player.height_resource.health < 50.0, "the missile is reflected back at its sender")
	await _cleanup()


func _test_tuning() -> void:
	Tuning.reset_all()
	_expect(Tuning.groups().size() == 10, "the tuning table has ten ordered groups")
	var player := _spawn(Vector3(0, 800, 0), Vector3(0, 0, -30), true, 0)
	var npc := _spawn(Vector3(0, 900, 0), Vector3(0, 0, -30), false, 1)
	await _frames(3)
	_expect(is_equal_approx(player.dynamics.maximum_speed, 190.0), "defaults match the shipped movement values")
	Tuning.set_value("move.max_speed", 120.0)
	Tuning.set_value("npc.max_speed", 80.0)
	Tuning.set_value("boost.cost", 40.0)
	Tuning.set_value("spell.seeker_missile.damage", 60.0)
	Tuning.set_value("npc.damage_mult", 2.0)
	await _frames(3)
	_expect(is_equal_approx(player.dynamics.maximum_speed, 120.0) and is_equal_approx(npc.dynamics.maximum_speed, 80.0), "player and NPC speed sliders apply independently and live")
	_expect(is_equal_approx(player.boost_cost_per_second, 40.0), "boost cost slider applies to the controller")
	player.spell_caster.set_loadout(SpellLibrary.storm_duelist())
	npc.spell_caster.set_loadout(SpellLibrary.storm_duelist())
	_expect(is_equal_approx(player.spell_caster.loadout[1].damage, 60.0), "missile damage slider applies to your spell")
	_expect(is_equal_approx(npc.spell_caster.loadout[1].damage, 120.0), "NPC damage multiplier stacks on the slider value")
	Tuning.reset_all()
	await _frames(3)
	_expect(is_equal_approx(player.dynamics.maximum_speed, 190.0) and is_equal_approx(player.spell_caster.loadout[1].damage, 22.0), "reset restores defaults")
	await _cleanup()


func _test_melee() -> void:
	var attacker := _spawn(Vector3(0, 800, 0), Vector3(0, -8, -26), true, 0)
	var victim := _spawn(Vector3(0, 795, -1), Vector3(0, 0, -26), false, 1)
	await _frames(2)
	var victim_before := victim.height_resource.get_total()
	attacker.height_resource.stamina = 10.0
	var attacker_before := attacker.height_resource.get_total()
	_expect(attacker.melee.attack(MeleeCombat.AttackKind.OVERHEAD_SLAM), "overhead slam connects from above")
	_expect(attacker.melee.pending and is_equal_approx(victim.height_resource.get_total(), victim_before), "the hammer telegraphs before it lands")
	await _frames(60)
	_expect(victim.height_resource.get_total() < victim_before - 14.0, "the slam siphons a large share of height")
	_expect(attacker.height_resource.get_total() > attacker_before + 10.0, "the slammer gains that height")
	await _frames(40)
	var side_target := _spawn(Vector3(5, attacker.global_position.y, attacker.global_position.z), Vector3(0, 0, -30), false, 1)
	side_target.velocity = Vector3(0, 0, -30)
	var own_speed := attacker.velocity.length()
	attacker.melee.cooldown_left = 0.0
	_expect(attacker.melee.attack(MeleeCombat.AttackKind.SIDE_WHIP), "side whip connects beside the target")
	await _frames(60)
	_expect(Vector2(side_target.velocity.x, side_target.velocity.z).length() < 15.0, "the whip stalls the target")
	_expect(attacker.velocity.length() > own_speed - 1.0, "the whipper steals forward speed")
	await _cleanup()


func _test_melee_guard() -> void:
	var attacker := _spawn(Vector3(0, 800, 0), Vector3(0, -8, -26), false, 1)
	var defender := _spawn(Vector3(0, 795, -1), Vector3(0, 0, -26), true, 0)
	await _frames(2)
	var before := defender.height_resource.get_total()
	var strengths := []
	defender.style_hit.connect(func(strength: float, _color: Color): strengths.append(strength))
	_scripted(defender).guard = 0
	_expect(attacker.melee.attack(MeleeCombat.AttackKind.OVERHEAD_SLAM), "a hammer swing starts against a guarding player")
	await _frames(6)
	_expect(defender.melee_guard == 0 and defender._guard_flat.visible, "pressing Z raises a horizontal guard")
	_scripted(defender).guard = -1
	await _frames(60)
	_expect(is_equal_approx(defender.height_resource.get_total(), before), "a horizontal guard stops the hammer")
	_expect(attacker.stun_time > 0.0, "a blocked attacker is staggered")

	attacker.melee.cooldown_left = 0.0
	attacker.stun_time = 0.0
	attacker.global_position = defender.global_position + Vector3(0.0, 5.0, 0.0)
	attacker.velocity = defender.velocity
	attacker.dynamics.velocity = defender.velocity
	_scripted(defender).guard = 1
	_expect(attacker.melee.attack(MeleeCombat.AttackKind.OVERHEAD_SLAM), "a second hammer swing starts")
	await _frames(4)
	_scripted(defender).guard = -1
	await _frames(60)
	_expect(defender.height_resource.get_total() < before - 10.0, "a vertical guard does not stop the hammer")

	attacker.melee.cooldown_left = 0.0
	attacker.stun_time = 0.0
	var side_before := defender.height_resource.get_total()
	defender.stun_time = 0.0
	_scripted(defender).guard = 1
	attacker.global_position = defender.global_position + Vector3(4.0, 1.0, 0.0)
	_expect(attacker.melee.attack(MeleeCombat.AttackKind.SIDE_WHIP), "a whip swing starts")
	await _frames(4)
	_scripted(defender).guard = -1
	await _frames(60)
	_expect(defender.height_resource.get_total() >= side_before - 0.5, "a vertical guard stops the whip")
	await _cleanup()


func _test_eye_shield() -> void:
	var player := _spawn(Vector3(0, 800, 0), Vector3(0, 0, -30), true, 0)
	var shooter := _spawn(Vector3(0, 800, -200), Vector3(0, 0, 30), false, 1)
	shooter.spell_caster.set_loadout(SpellLibrary.storm_duelist())
	await _frames(2)
	_expect(shooter.spell_caster.cast_slot(1), "the foe fires a missile at the player")
	await _frames(30)
	_expect(player.eye_shield.threat_count > 0, "an incoming missile is detected as a threat")
	_expect(player.eye_shield.threat_direction.z < -0.5, "the red ghost shows where the missile comes from (%s)" % player.eye_shield.threat_direction)
	_expect(player.eye_shield._ghost.visible, "the red threat indicator is visible")
	_scripted(player).shield_hold = true
	await _frames(3)
	_expect(player.eye_shield.active, "holding right mouse raises the eye shield")
	var health_before := player.height_resource.health
	var blocked_before := player.eye_shield.blocks_made
	await _frames(150)
	_expect(player.eye_shield.blocks_made > blocked_before and player.height_resource.health >= health_before, "the eye shield blocks the missile when it is placed correctly")
	_scripted(player).shield_hold = false
	await _frames(3)
	_expect(not player.eye_shield.active, "releasing right mouse drops the shield")
	await _cleanup()

	var open := _spawn(Vector3(0, 800, 0), Vector3(0, 0, -30), true, 0)
	var gunner := _spawn(Vector3(0, 800, -200), Vector3(0, 0, 30), false, 1)
	gunner.spell_caster.set_loadout(SpellLibrary.storm_duelist())
	_scripted(open).shield_hold = true
	await _frames(2)
	open.eye_shield.yaw = PI * 0.5
	open.eye_shield.pitch = 0.0
	gunner.spell_caster.cast_slot(1)
	await _frames(40)
	open.eye_shield.yaw = PI * 0.5
	open.eye_shield.pitch = 0.0
	for frame in 200:
		await physics_frame
		open.eye_shield.yaw = PI * 0.5
	_expect(open.eye_shield.blocks_made == 0, "a misplaced shield does not block the missile (blocks %d)" % open.eye_shield.blocks_made)
	await _cleanup()


func _test_duel_dodge_and_bullets() -> void:
	var player := _spawn(Vector3(0, 800, 0), Vector3(0, 0, -30), true, 0)
	var foe := _spawn(Vector3(0, 800, -100), Vector3(0, 0, -30), false, 1)
	foe.spell_caster.set_loadout(SpellLibrary.storm_duelist())
	var arena := DuelArena.new()
	root.add_child(arena)
	arena.setup(player, foe)
	_quiet_ai(arena)
	await _frames(60)
	var base := arena.base_position(player)
	var before := player.height_resource.get_total()
	_scripted(player).dodge = Vector2(1, 0)
	await _frames(1)
	_scripted(player).dodge = Vector2.ZERO
	await _frames(14)
	_expect(arena.is_dodging(player) and player.global_position.distance_to(arena.base_position(player)) > 6.0, "W/A/S/D starts a dodge that moves the disc off its ring position")
	_expect(player.height_resource.get_total() < before, "a dodge costs a little height")
	_expect(player.dodge_cooldown > 0.0, "a dodge has a cooldown")
	await _frames(40)
	_expect(not arena.is_dodging(player) and player.global_position.distance_to(arena.base_position(player)) < 1.0, "the disc returns to its ring after a dodge")

	foe.height_resource._initialize()
	var player_health := player.height_resource.health
	player.dodge_cooldown = 0.0
	_expect(foe.spell_caster.cast_slot(2), "the foe fires a scattershot")
	await _frames(20)
	_expect(arena.bullets.size() >= 10, "the scattershot spawns a bullet-hell fan (%d bullets)" % arena.bullets.size())
	var radius_ok := true
	var on_sphere := false
	for frame in 90:
		await physics_frame
		for bullet in arena.bullets:
			if is_instance_valid(bullet) and bullet.visible and bullet.t > 0.1 and bullet.t < 0.5:
				var mid := (arena.base_position(foe) + arena.base_position(player)) * 0.5
				var sphere_radius := arena.base_position(foe).distance_to(arena.base_position(player)) * 0.5
				if absf(bullet.global_position.distance_to(mid) - sphere_radius) > 1.5:
					radius_ok = false
				on_sphere = true
	_expect(on_sphere and radius_ok, "bullets travel along the sphere that connects the disc bottoms")
	await _frames(120)
	_expect(player.height_resource.health < player_health, "bullets that are not dodged hit the player")

	await _frames(100)
	var first_loss := player_health - player.height_resource.health
	player.height_resource._initialize()
	foe.spell_caster.cooldowns[2] = 0.0
	foe.height_resource._initialize()
	player.dodge_cooldown = 0.0
	var health_start := player.height_resource.health
	foe.spell_caster.cast_slot(2)
	var dodged := false
	for frame in 220:
		await physics_frame
		if not dodged:
			for bullet in arena.bullets:
				if is_instance_valid(bullet) and bullet.t > 0.72:
					arena.dodge(player, Vector2(0, 1))
					dodged = true
					break
	await _frames(80)
	var second_loss := health_start - player.height_resource.health
	_expect(dodged and second_loss < first_loss * 0.85, "a well-timed dodge avoids part of the bullet hell (%.1f vs %.1f damage)" % [second_loss, first_loss])
	await _cleanup()

	var p2 := _spawn(Vector3(0, 800, 0), Vector3(0, 0, -30), true, 0)
	var f2 := _spawn(Vector3(0, 800, -100), Vector3(0, 0, -30), false, 1)
	var arena2 := DuelArena.new()
	root.add_child(arena2)
	arena2.setup(p2, f2)
	_quiet_ai(arena2)
	await _frames(40)
	p2.spell_caster.set_loadout(SpellLibrary.storm_duelist())
	f2.height_resource._initialize()
	var f2_health := f2.height_resource.health
	p2.spell_caster.cast_slot(1)
	var dodged_missile := false
	for frame in 300:
		await physics_frame
		if not dodged_missile:
			for missile in arena2.missiles:
				if is_instance_valid(missile) and missile.t > 0.8:
					_expect(arena2.dodge(f2, Vector2(0, 1)), "the AI can dodge too")
					dodged_missile = true
					break
	await _frames(40)
	_expect(dodged_missile and is_equal_approx(f2.height_resource.health, f2_health), "a well-timed dodge makes a missile miss")
	await _cleanup()


func _test_style_hit_signal() -> void:
	var frisbee := _spawn(Vector3(0, 800, 0), Vector3(0, 0, -26), true, 0)
	var strengths: Array[float] = []
	frisbee.style_hit.connect(func(strength: float, _color: Color): strengths.append(strength))
	frisbee.receive_damage(3.0)
	frisbee.receive_damage(30.0)
	_expect(strengths.size() == 2 and strengths[1] > strengths[0], "damage emits impact-frame events scaled by the hit")
	_expect(strengths[1] >= 0.9, "a heavy hit asks for full impact frames")
	await _cleanup()


func _test_canyon_riding() -> void:
	var canyon := CanyonLevel.new()
	root.add_child(canyon)
	await _frames(2)
	_expect(canyon.path.count > 1000, "the canyon path is long (%d samples)" % canyon.path.count)
	var player := FrisbeeController.new()
	player.is_player = true
	root.add_child(player)
	player.relaunch(canyon.spawn_transform, canyon.spawn_velocity, false)
	var pilot := Autopilot.new()
	pilot.path = canyon.path
	player.input_provider.queue_free()
	player.input_provider = pilot
	player.add_child(pilot)
	var riding_frames := 0
	var peak := 0.0
	var charge := 0.0
	var sparks_seen := false
	for frame in 1200:
		await physics_frame
		if player.riding:
			riding_frames += 1
			if player._grind_sparks.emitting:
				sparks_seen = true
		peak = maxf(peak, player.velocity.length())
		charge = maxf(charge, player.ride_charge)
		if player.is_destroyed:
			break
	_expect(not player.is_destroyed, "the rider survives a run down the canyon")
	_expect(riding_frames > 60, "the curved walls can be ridden (%d frames)" % riding_frames)
	_expect(peak > 170.0, "riding and diving reach very high speed (%.0f m/s)" % peak)
	_expect(charge > 0.9, "riding charges the spin meter (%.2f)" % charge)
	_expect(sparks_seen, "wall riding throws sparks")
	var index := canyon.path.locate(player.global_position)
	_expect(index > 300, "the rider covered real distance (index %d)" % index)
	canyon.queue_free()
	await _cleanup()


func _test_full_game() -> void:
	var game: GameFlow = load("res://scenes/main.tscn").instantiate()
	root.add_child(game)
	await _frames(90)
	_expect(game.level is TrainLevel and not game.player.is_destroyed, "the train tutorial starts with a living player")
	game._on_launch_requested()
	await _frames(200)
	_expect(game.level is CanyonLevel, "the firebox launches the player into the canyon")
	_expect(game.enemies.size() == 3, "the canyon spawns three opponents")
	_expect(game.player.global_position.is_finite() and not game.player.is_destroyed, "the player survives the ejection")
	_expect(absf(game.player.size_scale - 1.0) < 0.05, "the frisbee grows to full size outside the train")
	await _frames(200)
	for enemy in game.enemies:
		_expect(enemy.global_position.is_finite(), "AI frisbees keep flying")
	var foe := game.enemies[0]
	var forward := game.player.get_forward()
	foe.relaunch(Transform3D(Basis.looking_at(-forward, Vector3.UP), game.player.global_position + forward * 90.0), game.player.velocity, false)
	game.player.duel_cooldown = 0.0
	await _frames(60)
	_expect(game._arena != null and game.player.duel_arena != null, "approaching an enemy starts a tornado duel in the real game")
	_expect(Engine.time_scale < 0.8, "the duel runs in slow motion")
	game._arena.finish(null, true)
	await _frames(5)
	_expect(is_equal_approx(Engine.time_scale, 1.0) and game.player.duel_arena == null, "leaving the duel restores normal time")
	game.queue_free()
	await _frames(2)
