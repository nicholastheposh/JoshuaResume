class_name DuelMissile
extends Node3D

# A duel missile flies an arc from one disc's bottom to the other's. The arc is
# a quadratic curve whose bow sits on the circle implied between the two
# bottoms; the fire direction is the angle around that circle.

var arena: DuelArena
var shooter: FrisbeeController
var target: FrisbeeController
var spell: SpellDefinition
var bow_direction := Vector3.UP
var magnitude := 0.8
var reflected := false
var t := 0.0
var duration := 1.5
var start_point := Vector3.ZERO
var end_point := Vector3.ZERO
var control := Vector3.ZERO
var done := false

var _axis_offset := 1.1


func setup(p_arena: DuelArena, p_shooter: FrisbeeController, p_target: FrisbeeController, p_spell: SpellDefinition, p_bow: Vector3, p_magnitude: float, p_reflected := false) -> void:
	arena = p_arena
	shooter = p_shooter
	target = p_target
	spell = p_spell
	bow_direction = p_bow
	magnitude = p_magnitude
	reflected = p_reflected
	var axis := (target.global_position - shooter.global_position).normalized()
	start_point = shooter.global_position + axis * _axis_offset
	var distance := shooter.global_position.distance_to(target.global_position)
	duration = clampf(distance / 38.0, 1.1, 2.4)
	end_point = arena.predict(target, duration) - axis * _axis_offset
	control = (start_point + end_point) * 0.5 + bow_direction * start_point.distance_to(end_point) * magnitude


func _ready() -> void:
	global_position = start_point
	var material := Build.glow(spell.color, 2.8)
	var body := MeshInstance3D.new()
	var capsule := CapsuleMesh.new()
	capsule.radius = 0.4
	capsule.height = 2.6
	body.mesh = capsule
	body.rotation_degrees = Vector3(90.0, 0.0, 0.0)
	body.material_override = material
	add_child(body)
	Build.point_light(self, Vector3.ZERO, spell.color, 2.4, 14.0)
	var process := ParticleProcessMaterial.new()
	process.gravity = Vector3.ZERO
	process.scale_min = 0.8
	process.scale_max = 1.6
	process.color_ramp = Fx.fade_ramp(spell.color)
	var trail := Fx.emitter(60, 0.7, Fx.quad(1.0, 1.0), Fx.particle_material(Color(2.2, 2.2, 2.2, 1.0)), process, false, 70.0)
	add_child(trail)


func position_at(param: float, final_end: Vector3) -> Vector3:
	var inverse := 1.0 - param
	return start_point * inverse * inverse + control * 2.0 * inverse * param + final_end * param * param


func _physics_process(delta: float) -> void:
	if done or not is_instance_valid(target) or not is_instance_valid(shooter):
		_finish()
		return
	t += delta / duration
	var param := clampf(t, 0.0, 1.0)
	var actual := _actual_end()
	var correction := (actual - end_point) * smoothstep(0.35, 1.0, param)
	var final_end := end_point + correction
	var new_position := position_at(param, final_end)
	var tangent := new_position - global_position
	global_position = new_position
	if tangent.length() > 0.001:
		var up := Vector3.UP if absf(tangent.normalized().y) < 0.98 else Vector3.RIGHT
		global_transform = Transform3D(Basis.looking_at(tangent.normalized(), up), new_position)
	if t >= 1.0:
		_resolve(actual)


func _actual_end() -> Vector3:
	var axis := (arena.base_position(target) - arena.base_position(shooter)).normalized()
	return arena.base_position(target) - axis * _axis_offset


func _resolve(actual: Vector3) -> void:
	if target.is_destroyed:
		_finish()
		return
	var parent := get_parent()
	var offset := target.global_position.distance_to(arena.base_position(target))
	if offset > 4.0 + target.hit_radius:
		shooter.message.emit("DODGED" if target.is_player else "MISSED", Color(0.8, 0.85, 1.0))
		if target.is_player:
			target.message.emit("DODGED!", Color(0.5, 1.0, 0.8))
		Fx.burst(parent, global_position, spell.color, 0.8, 16, 10.0)
		_finish()
		return
	if target.has_slipstream():
		target.message.emit("EVADED", Color(0.4, 1.0, 0.7))
		_finish()
		return
	var direction := (target.global_position - start_point).normalized()
	var result := target.take_spell_hit(spell, spell.damage * 1.25, direction, shooter, self)
	if result == FrisbeeController.HitResult.REFLECTED and not reflected:
		arena.reflect(self)
	else:
		Fx.burst(parent, target.global_position, spell.color, 2.4, 60, 24.0, 2.2)
	_finish()


func _finish() -> void:
	if done:
		return
	done = true
	if is_instance_valid(arena):
		arena.missiles.erase(self)
	queue_free()
