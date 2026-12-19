class_name SpellCaster
extends Node3D

signal cast_started(slot: int, spell: SpellDefinition)
signal cast_failed(slot: int, reason: String)
signal state_changed(state_name: String)

enum CastState { READY, WINDUP, FIRING, RECOVERING }

var loadout: Array[SpellDefinition] = []
var cooldowns: Array[float] = [0.0, 0.0, 0.0, 0.0]
var state := CastState.READY
var lock_target: FrisbeeController

var _owner_body: FrisbeeController
var _pending_slot := -1
var _windup_left := 0.0
var _burst_spell: SpellDefinition
var _burst_left := 0
var _burst_timer := 0.0
var _recover_left := 0.0
var _lock_timer := 0.0
var _duel_spiral := -1


func _ready() -> void:
	_owner_body = get_parent() as FrisbeeController


func set_loadout(spells: Array[SpellDefinition]) -> void:
	loadout = spells
	for index in cooldowns.size():
		cooldowns[index] = 0.0
	if _owner_body != null:
		Tuning.apply_spells(_owner_body)


func _physics_process(delta: float) -> void:
	if _owner_body == null:
		return
	for index in cooldowns.size():
		cooldowns[index] = maxf(cooldowns[index] - delta, 0.0)
	_lock_timer -= delta
	if _lock_timer <= 0.0:
		_lock_timer = 0.1
		_update_lock()
	match state:
		CastState.WINDUP:
			_windup_left -= delta
			if _windup_left <= 0.0:
				_release(loadout[_pending_slot])
		CastState.FIRING:
			_burst_timer -= delta
			if _burst_timer <= 0.0 and _burst_left > 0:
				_fire_projectile(_burst_spell, _burst_spell.spread_degrees)
				_burst_left -= 1
				_burst_timer = _burst_spell.burst_interval
			if _burst_left <= 0:
				_begin_recovery(0.15)
		CastState.RECOVERING:
			_recover_left -= delta
			if _recover_left <= 0.0:
				_set_state(CastState.READY)


func cast_slot(slot: int) -> bool:
	if _owner_body == null or _owner_body.is_destroyed:
		return false
	if slot < 0 or slot >= loadout.size():
		cast_failed.emit(slot, "Empty slot")
		return false
	if state != CastState.READY:
		cast_failed.emit(slot, "Casting")
		return false
	if cooldowns[slot] > 0.0:
		cast_failed.emit(slot, "Cooling down")
		return false
	var spell := loadout[slot]
	if _owner_body.height_resource.get_total() <= spell.cost + 4.0:
		cast_failed.emit(slot, "Not enough height")
		_owner_body.message.emit("NOT ENOUGH HEIGHT", Color(1.0, 0.45, 0.35))
		return false
	_owner_body.height_resource.spend(spell.cost)
	cooldowns[slot] = spell.cooldown
	_pending_slot = slot
	_windup_left = spell.cast_time
	_set_state(CastState.WINDUP)
	cast_started.emit(slot, spell)
	return true


func get_cooldown(slot: int) -> float:
	return cooldowns[slot] if slot >= 0 and slot < cooldowns.size() else 0.0


func get_cooldown_ratio(slot: int) -> float:
	if slot < 0 or slot >= loadout.size():
		return 0.0
	return cooldowns[slot] / maxf(loadout[slot].cooldown, 0.01)


func is_ready(slot: int) -> bool:
	if slot < 0 or slot >= loadout.size():
		return false
	var spell := loadout[slot]
	return state == CastState.READY and cooldowns[slot] <= 0.0 and _owner_body.height_resource.get_total() > spell.cost + 4.0


func _release(spell: SpellDefinition) -> void:
	match spell.kind:
		SpellDefinition.Kind.AREA:
			_cast_area(spell)
			_begin_recovery(0.25)
		SpellDefinition.Kind.MISSILE:
			_fire_projectile(spell, 0.0)
			_begin_recovery(0.25)
		SpellDefinition.Kind.BULLET:
			_burst_spell = spell
			_burst_left = spell.burst_count
			_burst_timer = 0.0
			_duel_spiral = -1
			_set_state(CastState.FIRING)
		SpellDefinition.Kind.SHOTGUN:
			if _owner_body.duel_arena != null:
				_owner_body.duel_arena.fire_pattern(_owner_body, spell)
			else:
				for pellet in spell.pellets:
					_fire_projectile(spell, spell.spread_degrees)
				_owner_body.receive_impulse(-_owner_body.get_aim_direction() * 4.0 * (1.0 + (1.0 - _owner_body.get_balance())))
			_begin_recovery(0.25)
		SpellDefinition.Kind.DEFENSE:
			_owner_body.activate_defense(spell)
			_begin_recovery(0.2)


func _cast_area(spell: SpellDefinition) -> void:
	var forward := _owner_body.get_aim_direction()
	var flat_forward := Vector3(forward.x, 0.0, forward.z).normalized()
	var center := _owner_body.global_position
	if spell.element == &"light":
		center += flat_forward * 12.0
	else:
		center += flat_forward * 55.0
		if lock_target != null:
			center = lock_target.global_position
		center.y = maxf(center.y, _owner_body.global_position.y) + 16.0
	SpellZone.spawn(_owner_body.get_parent(), spell, _owner_body, center)
	_owner_body.message.emit(spell.display_name.to_upper(), spell.color)


func _fire_projectile(spell: SpellDefinition, spread: float) -> void:
	if _owner_body.duel_arena != null:
		if spell.kind == SpellDefinition.Kind.BULLET:
			_duel_spiral += 1
			_owner_body.duel_arena.fire_pattern(_owner_body, spell, _duel_spiral)
		else:
			_owner_body.duel_arena.fire(_owner_body, spell)
		return
	var direction := _aim_direction(spell, spread)
	var projectile := SpellProjectile.new()
	projectile.configure(spell, _owner_body, direction, lock_target)
	_owner_body.get_parent().add_child(projectile)
	projectile.global_position = _owner_body.global_position + direction * 2.2 * _owner_body.size_scale
	if spell.kind != SpellDefinition.Kind.SHOTGUN:
		_owner_body.receive_impulse(-direction * spell.impulse * 0.12)
	if _owner_body.is_player and spell.kind != SpellDefinition.Kind.SHOTGUN:
		SoundBank.play(_owner_body, SoundBank.shot(spell.kind == SpellDefinition.Kind.MISSILE), -8.0)


func _aim_direction(spell: SpellDefinition, spread: float) -> Vector3:
	var direction := _owner_body.get_aim_direction()
	if lock_target != null and is_instance_valid(lock_target):
		var distance := _owner_body.global_position.distance_to(lock_target.global_position)
		var predicted := lock_target.global_position + lock_target.velocity * (distance / maxf(spell.speed, 1.0))
		direction = (predicted - _owner_body.global_position).normalized()
	var off_balance := (1.0 - _owner_body.get_balance()) * 9.0
	var total_spread := spread + off_balance
	if total_spread > 0.05:
		var up := Vector3.UP if absf(direction.y) < 0.98 else Vector3.RIGHT
		var aim_basis := Basis.looking_at(direction, up)
		var angle := deg_to_rad(total_spread) * sqrt(randf())
		var roll := randf() * TAU
		var cone := Vector3(sin(angle) * cos(roll), sin(angle) * sin(roll), -cos(angle))
		direction = (aim_basis * cone).normalized()
	return direction


func _update_lock() -> void:
	var target := _owner_body.duel_target
	if target != null and (target.is_destroyed or target.has_slipstream()):
		target = null
	lock_target = target


func _begin_recovery(seconds: float) -> void:
	_recover_left = seconds
	_set_state(CastState.RECOVERING)


func _set_state(next_state: CastState) -> void:
	if state == next_state:
		return
	state = next_state
	state_changed.emit(CastState.keys()[state].capitalize())
