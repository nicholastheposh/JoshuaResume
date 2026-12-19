class_name SpellZone
extends Node3D

# Area spell volume. "storm" (Bad Weather) and "light" (God Rays) counter each
# other: the newer opposing zone dispels any overlapping older one.

var element: StringName = &"storm"
var spell: SpellDefinition
var caster: FrisbeeController
var radius := 24.0
var duration := 16.0
var infinite := false
var age := 0.0

var _lightning_timer := 1.0
var _dispelled := false
var _blobs: Array[Node3D] = []
var _visual_root: Node3D


static func spawn(parent: Node, p_spell: SpellDefinition, p_caster: FrisbeeController, center: Vector3, ambient := false) -> SpellZone:
	var zone := SpellZone.new()
	zone.spell = p_spell
	zone.element = p_spell.element
	zone.caster = p_caster
	zone.radius = p_spell.radius
	zone.duration = p_spell.duration
	zone.infinite = ambient
	parent.add_child(zone)
	zone.global_position = center
	zone._counter_overlapping()
	return zone


func _ready() -> void:
	add_to_group("spell_zones")
	_lightning_timer = randf_range(0.6, 1.2)
	_visual_root = Node3D.new()
	add_child(_visual_root)
	if element == &"storm":
		_build_storm()
	else:
		_build_light()


func _counter_overlapping() -> void:
	for node in get_tree().get_nodes_in_group("spell_zones"):
		var other := node as SpellZone
		if other == null or other == self or other._dispelled:
			continue
		if not spell.counters.has(other.element):
			continue
		var flat := Vector2(other.global_position.x - global_position.x, other.global_position.z - global_position.z).length()
		if flat < other.radius + radius * 0.5:
			other.dispel()
			duration *= 0.7
			if caster != null:
				caster.message.emit("%s DISPELLED" % String(other.element).to_upper(), spell.color)


func dispel() -> void:
	if _dispelled:
		return
	_dispelled = true
	remove_from_group("spell_zones")
	var tween := create_tween()
	tween.tween_property(_visual_root, "scale", Vector3.ZERO, 0.9)
	tween.tween_callback(queue_free)


func _physics_process(delta: float) -> void:
	if _dispelled:
		return
	age += delta
	if not infinite and age >= duration:
		dispel()
		return
	var strength := clampf(age / 1.2, 0.0, 1.0)
	if not infinite:
		strength = minf(strength, clampf((duration - age) / 2.0, 0.0, 1.0))
	for node in get_tree().get_nodes_in_group("combatants"):
		var other := node as FrisbeeController
		if other == null or other.is_destroyed:
			continue
		var offset := other.global_position - global_position
		if Vector2(offset.x, offset.z).length() > radius:
			continue
		if element == &"storm":
			if offset.y < 8.0 and offset.y > -110.0:
				other.apply_weather(1.0 + 1.0 * strength, 1.0 - 0.5 * strength, 1.0 - 0.15 * strength)
		elif offset.y > -60.0 and offset.y < 80.0 and caster != null and other.team == caster.team:
			other.apply_weather(1.0 - 0.25 * strength, 1.0 + 0.15 * strength, 1.0)
			other.height_resource.regenerate(delta, 2.2 * strength)
			other.extinguish()
	if element == &"storm":
		_lightning_timer -= delta
		if _lightning_timer <= 0.0 and strength > 0.6:
			_lightning_timer = randf_range(0.9, 1.7)
			_strike()


func _strike() -> void:
	var candidates: Array[FrisbeeController] = []
	for node in get_tree().get_nodes_in_group("combatants"):
		var other := node as FrisbeeController
		if other == null or other.is_destroyed:
			continue
		var offset := other.global_position - global_position
		if Vector2(offset.x, offset.z).length() <= radius and offset.y < 8.0 and offset.y > -110.0:
			candidates.append(other)
	if candidates.is_empty():
		return
	var victim := candidates[randi() % candidates.size()]
	var critical := randf() < 0.3
	var top := victim.global_position + Vector3(randf_range(-4.0, 4.0), maxf(global_position.y - victim.global_position.y, 12.0), randf_range(-4.0, 4.0))
	Fx.bolt(get_parent(), top, victim.global_position, Color(0.85, 0.9, 1.0))
	if victim.has_aegis():
		victim.message.emit("LIGHTNING BLOCKED", Color(0.6, 0.85, 1.0))
		return
	var amount := spell.damage * (3.0 if critical else 1.0)
	victim.receive_damage(amount, Vector3.DOWN * 5.0, caster, critical)
	if critical:
		victim.message.emit("CRITICAL LIGHTNING!", Color(1.0, 0.9, 0.3))


func _build_storm() -> void:
	var cloud_material := Build.toon(Color(0.34, 0.38, 0.5), 0.25, 0.0, 0.9)
	var angle_offset := randf() * TAU
	for index in 3:
		var angle := angle_offset + TAU * float(index) / 3.0
		var blob := Node3D.new()
		blob.position = Vector3(cos(angle), 0.0, sin(angle)) * radius * 0.42
		_visual_root.add_child(blob)
		_blobs.append(blob)
		for puff in 6:
			var size := randf_range(5.5, 9.0)
			var offset := Vector3(randf_range(-6.0, 6.0), randf_range(-1.5, 2.5), randf_range(-6.0, 6.0))
			Build.ellipsoid(blob, offset, Vector3(size * 2.0, size * 1.3, size * 2.0), cloud_material)
		var process := ParticleProcessMaterial.new()
		process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
		process.emission_box_extents = Vector3(radius * 0.38, 0.5, radius * 0.38)
		process.direction = Vector3.DOWN
		process.spread = 3.0
		process.initial_velocity_min = 42.0
		process.initial_velocity_max = 56.0
		process.gravity = Vector3(0.0, -10.0, 0.0)
		process.color_ramp = Fx.fade_ramp(Color(0.7, 0.85, 1.0, 0.7), 0.05)
		var drop := Fx.quad(0.07, 1.6)
		var rain := Fx.emitter(380, 1.8, drop, Fx.particle_material(Color(1.0, 1.0, 1.0, 1.0), BaseMaterial3D.BILLBOARD_FIXED_Y, false), process, true, 70.0)
		rain.position = Vector3(0.0, -4.0, 0.0)
		blob.add_child(rain)
	_visual_root.scale = Vector3.ZERO
	var tween := create_tween()
	tween.tween_property(_visual_root, "scale", Vector3.ONE, 1.2)


func _build_light() -> void:
	var beam_material := Build.glow(spell.color, 1.5, 0.11, true)
	for index in 6:
		var angle := TAU * float(index) / 6.0
		var beam := MeshInstance3D.new()
		var cone := CylinderMesh.new()
		cone.top_radius = 1.2
		cone.bottom_radius = randf_range(3.0, 5.0)
		cone.height = 150.0
		cone.radial_segments = 12
		beam.mesh = cone
		beam.material_override = beam_material
		beam.position = Vector3(cos(angle), 0.0, sin(angle)) * radius * 0.55 + Vector3(0.0, 25.0, 0.0)
		beam.rotation_degrees = Vector3(sin(angle) * 10.0, 0.0, -cos(angle) * 10.0)
		_visual_root.add_child(beam)
	var process := ParticleProcessMaterial.new()
	process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	process.emission_box_extents = Vector3(radius * 0.8, 40.0, radius * 0.8)
	process.direction = Vector3.UP
	process.spread = 10.0
	process.initial_velocity_min = 2.0
	process.initial_velocity_max = 5.0
	process.gravity = Vector3.ZERO
	process.scale_min = 0.6
	process.scale_max = 1.4
	process.color_ramp = Fx.fade_ramp(Color(1.0, 0.95, 0.6, 0.9))
	var motes := Fx.emitter(90, 4.0, Fx.quad(0.4, 0.4), Fx.particle_material(Color(2.0, 1.8, 1.2, 1.0)), process, true, 90.0)
	_visual_root.add_child(motes)
	Build.point_light(_visual_root, Vector3(0.0, 8.0, 0.0), spell.color, 2.5, radius * 1.3)
	_visual_root.scale = Vector3(1.0, 0.01, 1.0)
	var tween := create_tween()
	tween.tween_property(_visual_root, "scale", Vector3.ONE, 0.8)
