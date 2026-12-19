class_name DuelBullet
extends Node3D

# Bullet-hell shot for duels. Each pellet travels along the surface of the sphere
# that links the two disc bottoms, from the shooter's pole to the target's pole,
# at its own azimuth around the link axis. They all converge on the target's
# resting position, so a well-timed dodge makes them miss.

var arena: DuelArena
var shooter: FrisbeeController
var target: FrisbeeController
var spell: SpellDefinition
var azimuth := 0.0
var delay := 0.0
var duration := 1.5
var wobble := 0.0
var t := 0.0
var done := false

var _visual: MeshInstance3D


static func basis_x(axis: Vector3) -> Vector3:
	var reference := Vector3.UP if absf(axis.dot(Vector3.UP)) < 0.95 else Vector3.RIGHT
	return reference.cross(axis).normalized()


static func azimuth_of(axis: Vector3, direction: Vector3) -> float:
	var x := basis_x(axis)
	var y := axis.cross(x)
	return atan2(direction.dot(y), direction.dot(x))


func setup(p_arena: DuelArena, p_shooter: FrisbeeController, p_target: FrisbeeController, p_spell: SpellDefinition, p_azimuth: float, p_delay: float, p_wobble := 0.0) -> void:
	arena = p_arena
	shooter = p_shooter
	target = p_target
	spell = p_spell
	azimuth = p_azimuth
	delay = p_delay
	wobble = p_wobble
	duration = randf_range(1.42, 1.48)


func _ready() -> void:
	_visual = MeshInstance3D.new()
	var mesh := SphereMesh.new()
	mesh.radius = 0.55
	mesh.height = 1.1
	mesh.radial_segments = 10
	mesh.rings = 6
	_visual.mesh = mesh
	_visual.material_override = Build.glow(spell.color, 3.0)
	_visual.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_visual)
	visible = false


func _physics_process(delta: float) -> void:
	if done:
		return
	if not is_instance_valid(arena) or not is_instance_valid(shooter) or not is_instance_valid(target) or target.is_destroyed:
		_finish()
		return
	if delay > 0.0:
		delay -= delta
		return
	visible = true
	t += delta / duration
	var a := arena.base_position(shooter)
	var b := arena.base_position(target)
	var link := b - a
	var radius := maxf(link.length() * 0.5, 1.0)
	var axis := link / (radius * 2.0)
	var x := basis_x(axis)
	var y := axis.cross(x)
	var phi := azimuth + wobble * sin(t * TAU * 1.5)
	var perp := x * cos(phi) + y * sin(phi)
	var theta := PI * clampf(t, 0.0, 1.0)
	global_position = (a + b) * 0.5 + (-axis * cos(theta) + perp * sin(theta)) * radius
	if t > 0.68 and global_position.distance_to(target.global_position) < target.hit_radius + 1.5:
		_hit()
		return
	if t >= 1.0:
		_finish()


func _hit() -> void:
	var direction := (target.global_position - shooter.global_position).normalized()
	if target.has_aegis():
		Fx.burst(get_parent(), global_position, Color(0.6, 0.85, 1.0), 0.5, 10, 8.0)
	else:
		target.take_spell_hit(spell, spell.damage * 0.9, direction, shooter, null)
		Fx.burst(get_parent(), global_position, spell.color, 0.6, 12, 10.0)
	_finish()


func _finish() -> void:
	if done:
		return
	done = true
	if is_instance_valid(arena):
		arena.bullets.erase(self)
	queue_free()
