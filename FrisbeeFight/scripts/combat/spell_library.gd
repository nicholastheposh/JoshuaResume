class_name SpellLibrary
extends RefCounted


static func bad_weather() -> SpellDefinition:
	var spell := SpellDefinition.new()
	spell.display_name = "Bad Weather"
	spell.slot_label = "AOE"
	spell.kind = SpellDefinition.Kind.AREA
	spell.element = &"storm"
	spell.counters = [&"light"]
	spell.cost = 24.0
	spell.cooldown = 16.0
	spell.cast_time = 0.45
	spell.damage = 7.0
	spell.radius = 26.0
	spell.duration = 16.0
	spell.color = Color(0.42, 0.52, 0.82)
	return spell


static func god_rays() -> SpellDefinition:
	var spell := SpellDefinition.new()
	spell.display_name = "God Rays"
	spell.slot_label = "AOE"
	spell.kind = SpellDefinition.Kind.AREA
	spell.element = &"light"
	spell.counters = [&"storm"]
	spell.cost = 24.0
	spell.cooldown = 16.0
	spell.cast_time = 0.45
	spell.radius = 24.0
	spell.duration = 14.0
	spell.color = Color(1.0, 0.88, 0.45)
	return spell


static func seeker_missile() -> SpellDefinition:
	var spell := SpellDefinition.new()
	spell.display_name = "Seeker Missile"
	spell.slot_label = "OFFENSE"
	spell.kind = SpellDefinition.Kind.MISSILE
	spell.element = &"missile"
	spell.cost = 15.0
	spell.cooldown = 4.0
	spell.cast_time = 0.15
	spell.damage = 22.0
	spell.impulse = 14.0
	spell.speed = 48.0
	spell.max_speed = 95.0
	spell.lifetime = 6.5
	spell.homing_rate = 2.4
	spell.projectile_radius = 0.9
	spell.color = Color(1.0, 0.5, 0.2)
	return spell


static func scattershot() -> SpellDefinition:
	var spell := SpellDefinition.new()
	spell.display_name = "Scattershot"
	spell.slot_label = "OFFENSE"
	spell.kind = SpellDefinition.Kind.SHOTGUN
	spell.element = &"bullet"
	spell.cost = 12.0
	spell.cooldown = 2.6
	spell.cast_time = 0.08
	spell.damage = 2.6
	spell.impulse = 3.0
	spell.speed = 105.0
	spell.max_speed = 105.0
	spell.lifetime = 0.9
	spell.pellets = 9
	spell.spread_degrees = 6.5
	spell.steal_height = 1.3
	spell.projectile_radius = 0.2
	spell.color = Color(0.75, 0.95, 1.0)
	return spell


static func tracer_burst() -> SpellDefinition:
	var spell := SpellDefinition.new()
	spell.display_name = "Tracer Burst"
	spell.slot_label = "OFFENSE"
	spell.kind = SpellDefinition.Kind.BULLET
	spell.element = &"bullet"
	spell.cost = 10.0
	spell.cooldown = 2.0
	spell.cast_time = 0.05
	spell.damage = 4.2
	spell.impulse = 2.0
	spell.speed = 150.0
	spell.max_speed = 150.0
	spell.lifetime = 1.2
	spell.burst_count = 6
	spell.burst_interval = 0.07
	spell.spread_degrees = 0.8
	spell.projectile_radius = 0.2
	spell.color = Color(1.0, 0.92, 0.35)
	return spell


static func ember_lance() -> SpellDefinition:
	var spell := SpellDefinition.new()
	spell.display_name = "Ember Lance"
	spell.slot_label = "OFFENSE"
	spell.kind = SpellDefinition.Kind.MISSILE
	spell.element = &"fire"
	spell.cost = 17.0
	spell.cooldown = 5.0
	spell.cast_time = 0.2
	spell.damage = 20.0
	spell.impulse = 20.0
	spell.speed = 115.0
	spell.max_speed = 115.0
	spell.lifetime = 2.4
	spell.homing_rate = 0.4
	spell.ignites = true
	spell.projectile_radius = 0.9
	spell.color = Color(1.0, 0.35, 0.08)
	return spell


static func slipstream_guard() -> SpellDefinition:
	var spell := SpellDefinition.new()
	spell.display_name = "Slipstream Guard"
	spell.slot_label = "DEFENSE"
	spell.kind = SpellDefinition.Kind.DEFENSE
	spell.element = &"guard"
	spell.defense_kind = SpellDefinition.DefenseKind.SLIPSTREAM
	spell.cost = 14.0
	spell.cooldown = 9.0
	spell.cast_time = 0.05
	spell.duration = 3.0
	spell.speed_burst = 15.0
	spell.color = Color(0.35, 1.0, 0.7)
	return spell


static func aegis_barrier() -> SpellDefinition:
	var spell := SpellDefinition.new()
	spell.display_name = "Aegis Barrier"
	spell.slot_label = "DEFENSE"
	spell.kind = SpellDefinition.Kind.DEFENSE
	spell.element = &"barrier"
	spell.defense_kind = SpellDefinition.DefenseKind.AEGIS
	spell.cost = 16.0
	spell.cooldown = 10.0
	spell.cast_time = 0.05
	spell.duration = 1.8
	spell.color = Color(0.5, 0.75, 1.0)
	return spell


static func storm_duelist() -> Array[SpellDefinition]:
	return [bad_weather(), seeker_missile(), scattershot(), slipstream_guard()]


static func radiant_hunter() -> Array[SpellDefinition]:
	return [god_rays(), tracer_burst(), ember_lance(), aegis_barrier()]
