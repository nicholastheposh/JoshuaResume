class_name MeleeCombat
extends Node3D

signal attack_resolved(kind: String, target: FrisbeeController, amount: float)
signal telegraphed(kind: String, target: FrisbeeController)

enum AttackKind { OVERHEAD_SLAM, SIDE_WHIP }

# Guard values: 0 = horizontal shield (stops the hammer), 1 = vertical shield
# (stops the whip).
const HAMMER_GUARD := 0
const WHIP_GUARD := 1

@export var slam_reach := 36.0
@export var whip_reach := 32.0
@export var slam_steal_ratio := 0.42
@export var cooldown := 1.1
@export var telegraph_time := 0.7

var cooldown_left := 0.0
var pending := false
var pending_kind := AttackKind.OVERHEAD_SLAM
var pending_target: FrisbeeController
var pending_left := 0.0

var _owner_body: FrisbeeController
var _visual: MeleeVisual


func _ready() -> void:
	_owner_body = get_parent() as FrisbeeController


func _physics_process(delta: float) -> void:
	cooldown_left = maxf(cooldown_left - delta, 0.0)
	if not pending:
		return
	if _owner_body.is_destroyed or pending_target == null or not is_instance_valid(pending_target) or pending_target.is_destroyed:
		_cancel()
		return
	pending_left -= delta / maxf(Engine.time_scale, 0.05)
	var progress := clampf(1.0 - pending_left / telegraph_time, 0.0, 1.0)
	if _visual != null and is_instance_valid(_visual):
		_visual.global_position = _owner_body.global_position
		_visual.set_progress(progress)
	if pending_left <= 0.0:
		_resolve()


func attack(kind: AttackKind) -> bool:
	if _owner_body == null or _owner_body.is_destroyed or cooldown_left > 0.0 or pending:
		return false
	cooldown_left = cooldown
	var overhead := kind == AttackKind.OVERHEAD_SLAM
	var reach := slam_reach if overhead else whip_reach
	var target := _find_target(kind)
	if target == null:
		cooldown_left = cooldown * 0.5
		var whiff := MeleeVisual.create(_owner_body, overhead, reach)
		whiff.set_progress(1.0)
		whiff.strike(false)
		return false
	pending = true
	pending_kind = kind
	pending_target = target
	pending_left = telegraph_time
	_visual = MeleeVisual.create(_owner_body, overhead, reach)
	_owner_body.request_shake(0.25)
	if target.input_provider is FrisbeeBrain:
		var needed := HAMMER_GUARD if overhead else WHIP_GUARD
		target.melee_guard = needed if randf() < Tuning.v("ai.guard_chance") else (1 - needed if randf() < 0.5 else -1)
		target.guard_time = telegraph_time + 0.4
	else:
		target.message.emit("HAMMER INCOMING - Z: horizontal guard" if overhead else "WHIP INCOMING - X: vertical guard", Color(1.0, 0.8, 0.4))
	telegraphed.emit("hammer" if overhead else "whip", target)
	get_tree().call_group("game_flow", "on_melee_telegraph", _owner_body, target, telegraph_time)
	return true


func _cancel() -> void:
	pending = false
	if _visual != null and is_instance_valid(_visual):
		_visual.queue_free()
	_visual = null
	pending_target = null


func _resolve() -> void:
	pending = false
	var target := pending_target
	var kind := pending_kind
	var overhead := kind == AttackKind.OVERHEAD_SLAM
	var reach := slam_reach if overhead else whip_reach
	pending_target = null
	var distance := Vector2(_owner_body.global_position.x - target.global_position.x, _owner_body.global_position.z - target.global_position.z).length() if _owner_body.duel_arena != null else _owner_body.global_position.distance_to(target.global_position)
	var needed := HAMMER_GUARD if overhead else WHIP_GUARD
	var blocked := target.melee_guard == needed
	if _visual != null and is_instance_valid(_visual):
		_visual.strike(blocked)
	_visual = null
	if distance > reach * 1.6:
		_owner_body.message.emit("TOO FAR", Color(0.8, 0.85, 1.0))
		return
	if blocked:
		_blocked(target, overhead)
		return
	if target.melee_guard >= 0:
		target.message.emit("WRONG GUARD!", Color(1.0, 0.5, 0.35))
	target.melee_guard = -1
	if overhead:
		_slam(target)
	else:
		_whip(target)


func _blocked(target: FrisbeeController, overhead: bool) -> void:
	target.melee_guard = -1
	target.guard_time = 0.0
	_owner_body.stun(1.0)
	_owner_body.receive_impulse(-(target.global_position - _owner_body.global_position).normalized() * 12.0)
	MeleeFx.block(_owner_body.get_parent(), (target.global_position + _owner_body.global_position) * 0.5, overhead)
	_owner_body.message.emit("BLOCKED!", Color(1.0, 0.6, 0.4))
	target.message.emit("PERFECT GUARD!", Color(0.5, 1.0, 0.8))
	_owner_body.request_shake(0.7)
	target.request_shake(0.7)
	target.style_hit.emit(0.65, Color(0.6, 0.95, 1.0))
	attack_resolved.emit("blocked", target, 0.0)


func _slam(target: FrisbeeController) -> void:
	var closing := maxf(-_owner_body.velocity.y, 0.0)
	var wanted := clampf(target.height_resource.get_total() * slam_steal_ratio, 14.0, 46.0)
	var stolen := target.siphon_resource(wanted)
	_owner_body.gain_resource(stolen)
	_owner_body.earn_boost(_owner_body.boost_gain_hit * 1.5, 0.2)
	target.receive_impulse(Vector3.DOWN * (24.0 + closing * 0.5))
	target.stun(0.8)
	target.receive_damage(5.0 + closing * 0.2, Vector3.ZERO, _owner_body)
	_owner_body.velocity.y = maxf(_owner_body.velocity.y, 6.0)
	MeleeFx.impact(_owner_body.get_parent(), target.global_position, true, slam_reach)
	_owner_body.message.emit("OVERHEAD SLAM  +%d HEIGHT" % int(stolen), Color(1.0, 0.85, 0.4))
	target.message.emit("HEIGHT SIPHONED", Color(1.0, 0.45, 0.35))
	_owner_body.request_shake(1.0)
	target.style_hit.emit(1.0, Color(1.0, 0.9, 0.4))
	attack_resolved.emit("slam", target, stolen)


func _whip(target: FrisbeeController) -> void:
	var offset := target.global_position - _owner_body.global_position
	var side := signf(_owner_body.global_transform.basis.x.dot(offset))
	var target_flat := Vector3(target.velocity.x, 0.0, target.velocity.z)
	var stolen_speed := target_flat.length() * 0.65
	target.receive_impulse(-target_flat * 0.78)
	target.stun(1.1)
	_owner_body.earn_boost(_owner_body.boost_gain_hit * 1.5, 0.2)
	target.receive_damage(4.0, Vector3.ZERO, _owner_body)
	_owner_body.receive_impulse(_owner_body.get_forward() * stolen_speed + _owner_body.global_transform.basis.x * side * 3.0)
	MeleeFx.impact(_owner_body.get_parent(), target.global_position, false, whip_reach)
	_owner_body.message.emit("SIDE WHIP  +%d SPEED" % int(stolen_speed), Color(0.6, 0.95, 1.0))
	target.message.emit("STALLED", Color(1.0, 0.45, 0.35))
	_owner_body.request_shake(0.8)
	target.style_hit.emit(0.85, Color(0.6, 0.95, 1.0))
	attack_resolved.emit("whip", target, stolen_speed)


func _find_target(kind: AttackKind) -> FrisbeeController:
	var best: FrisbeeController
	var best_distance := INF
	for node in get_tree().get_nodes_in_group("combatants"):
		var other := node as FrisbeeController
		if other == null or other == _owner_body or other.is_destroyed or other.team == _owner_body.team:
			continue
		var offset := other.global_position - _owner_body.global_position
		var dueling := _owner_body.duel_arena != null
		var distance := Vector2(offset.x, offset.z).length() if dueling else offset.length()
		if kind == AttackKind.OVERHEAD_SLAM:
			if distance > slam_reach or offset.y > -0.6 or (not dueling and Vector2(offset.x, offset.z).length() > 14.0):
				continue
		elif distance > whip_reach or (not dueling and absf(offset.y) > 9.0):
			continue
		if distance < best_distance:
			best_distance = distance
			best = other
	return best
