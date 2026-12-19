class_name SpellProjectile
extends Node3D

var spell: SpellDefinition
var source: FrisbeeController
var target: FrisbeeController
var velocity := Vector3.ZERO
var speed_now := 0.0
var age := 0.0
var reflected := false
var _finished := false


func configure(p_spell: SpellDefinition, p_source: FrisbeeController, direction: Vector3, p_target: FrisbeeController) -> void:
	spell = p_spell
	source = p_source
	target = p_target if spell.homing_rate > 0.0 else null
	speed_now = spell.speed
	velocity = direction.normalized() * speed_now


func _ready() -> void:
	add_to_group("projectiles")
	_build_visual()
	_orient()


func _build_visual() -> void:
	var material := Build.glow(spell.color, 2.6)
	var mesh_instance := MeshInstance3D.new()
	if spell.kind == SpellDefinition.Kind.MISSILE:
		var capsule := CapsuleMesh.new()
		capsule.radius = 0.24
		capsule.height = 1.5
		mesh_instance.mesh = capsule
		mesh_instance.rotation_degrees = Vector3(90.0, 0.0, 0.0)
		var light := OmniLight3D.new()
		light.light_color = spell.color
		light.light_energy = 1.6
		light.omni_range = 9.0
		add_child(light)
		_add_trail(spell.color, 28, 0.55, 0.55)
	else:
		var streak := BoxMesh.new()
		streak.size = Vector3(0.09, 0.09, 1.4)
		mesh_instance.mesh = streak
	mesh_instance.material_override = material
	add_child(mesh_instance)


func _add_trail(color: Color, amount: int, lifetime: float, size: float) -> void:
	var process := ParticleProcessMaterial.new()
	process.gravity = Vector3.ZERO
	process.scale_min = size
	process.scale_max = size * 1.5
	process.color_ramp = Fx.fade_ramp(color)
	var trail := Fx.emitter(amount, lifetime, Fx.quad(0.6, 0.6), Fx.particle_material(Color(2.0, 2.0, 2.0, 1.0)), process, false, 40.0)
	add_child(trail)


func _physics_process(delta: float) -> void:
	if _finished:
		return
	age += delta
	if age >= spell.lifetime:
		_finish(global_position, false)
		return

	if spell.homing_rate > 0.0 and target != null and is_instance_valid(target) and not target.is_destroyed and not target.has_slipstream():
		var desired := (target.global_position - global_position).normalized()
		var current := velocity.normalized()
		var angle := current.angle_to(desired)
		var axis := current.cross(desired)
		if angle > 0.0001 and axis.length() > 0.0001:
			current = current.rotated(axis.normalized(), minf(angle, spell.homing_rate * delta))
		velocity = current * speed_now
	if spell.max_speed > speed_now:
		speed_now = minf(spell.max_speed, speed_now + (spell.max_speed - spell.speed) * delta * 1.2)
		velocity = velocity.normalized() * speed_now

	var from := global_position
	var to := from + velocity * delta
	for node in get_tree().get_nodes_in_group("combatants"):
		var defender := node as FrisbeeController
		if defender != null and defender.eye_shield != null and defender != source and defender.team != source.team and defender.eye_shield.blocks(from, to):
			defender.eye_shield.on_block(global_position)
			_finish(global_position, true)
			return
	var hit := _find_combatant_hit(from, to)
	if hit != null:
		_on_hit(hit)
		return
	var query := PhysicsRayQueryParameters3D.create(from, to, 1)
	var result := get_world_3d().direct_space_state.intersect_ray(query)
	if not result.is_empty():
		_finish(result.position, true)
		return
	global_position = to
	_orient()


func _orient() -> void:
	var direction := velocity.normalized()
	if direction.length() < 0.5 or not is_inside_tree():
		return
	var up := Vector3.UP if absf(direction.y) < 0.98 else Vector3.RIGHT
	global_transform = Transform3D(Basis.looking_at(direction, up), global_position)


func _find_combatant_hit(from: Vector3, to: Vector3) -> FrisbeeController:
	var best: FrisbeeController
	var best_distance := INF
	for node in get_tree().get_nodes_in_group("combatants"):
		var other := node as FrisbeeController
		if other == null or other.is_destroyed or other == source or other.team == source.team:
			continue
		var reach := other.hit_radius + spell.projectile_radius
		var distance := _segment_distance(from, to, other.global_position)
		if distance <= reach and from.distance_to(other.global_position) < best_distance:
			best = other
			best_distance = from.distance_to(other.global_position)
	return best


func _segment_distance(a: Vector3, b: Vector3, point: Vector3) -> float:
	var ab := b - a
	var length_squared := ab.length_squared()
	if length_squared < 0.0001:
		return a.distance_to(point)
	var t := clampf((point - a).dot(ab) / length_squared, 0.0, 1.0)
	return (a + ab * t).distance_to(point)


func _on_hit(victim: FrisbeeController) -> void:
	var result := victim.take_spell_hit(spell, spell.damage, velocity.normalized(), source, self)
	if result == FrisbeeController.HitResult.REFLECTED:
		_reflect(victim)
		return
	_finish(global_position, true)


func _reflect(reflector: FrisbeeController) -> void:
	var original_source := source
	source = reflector
	reflected = true
	target = original_source if spell.homing_rate > 0.0 else null
	var back := (original_source.global_position - reflector.global_position).normalized()
	velocity = back * maxf(speed_now, 50.0)
	global_position = reflector.global_position + back * (reflector.hit_radius + 1.2)
	age = minf(age, spell.lifetime * 0.5)
	Fx.burst(get_parent(), global_position, Color(0.6, 0.85, 1.0), 0.8, 20, 9.0)
	_orient()


func _finish(position: Vector3, impact: bool) -> void:
	_finished = true
	if impact:
		var size := 1.4 if spell.kind == SpellDefinition.Kind.MISSILE else 0.35
		Fx.burst(get_parent(), position, spell.color, size, 26 if size > 1.0 else 8, 12.0)
	queue_free()
