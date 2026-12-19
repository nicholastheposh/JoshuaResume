class_name Tuning
extends RefCounted

# One table drives the F1 slider panel, the live values the game reads, and the
# saved user://tuning.cfg. Entry layout:
#   [key, label, min, max, step, default, target, who]
# target: "d:prop" FlightDynamics, "c:prop" FrisbeeController, "m:prop" MeleeCombat,
#         "s:slug:prop" SpellDefinition, "r" read at runtime by game code.
# who: "player", "npc" or "both" (which combatants the value is applied to).

const SAVE_PATH := "user://tuning.cfg"
const SPELL_PROPS := ["damage", "speed", "max_speed", "homing_rate", "cooldown", "cost", "lifetime", "pellets", "spread_degrees", "steal_height", "projectile_radius"]

static var version := 0
static var skip_saved := false
static var values := {}

static var _table: Array = []
static var _defaults := {}
static var _bases := {}


static func groups() -> Array:
	_build()
	return _table


static func v(key: String) -> float:
	_build()
	return float(values.get(key, _defaults.get(key, 0.0)))


static func default_of(key: String) -> float:
	_build()
	return float(_defaults.get(key, 0.0))


static func set_value(key: String, value: float) -> void:
	_build()
	values[key] = value
	version += 1


static func reset_all() -> void:
	_build()
	values = _defaults.duplicate()
	version += 1


static func save() -> void:
	_build()
	var config := ConfigFile.new()
	for key in values:
		config.set_value("tuning", key, values[key])
	config.save(SAVE_PATH)


static func load_saved() -> void:
	_build()
	if skip_saved:
		return
	var config := ConfigFile.new()
	if config.load(SAVE_PATH) != OK:
		return
	for key in _defaults:
		if config.has_section_key("tuning", key):
			values[key] = float(config.get_value("tuning", key))
	version += 1


static func _build() -> void:
	if not _table.is_empty():
		return
	_table = [
		{"name": "1  SPEED (YOU)", "items": [
			["move.max_speed", "Max speed", 60, 500, 5, 190, "d:maximum_speed", "player"],
			["move.gravity", "Gravity", 6, 45, 0.5, 18, "d:gravity", "player"],
			["move.trim_load", "Glide hold (lift trim)", 0.7, 1.15, 0.005, 0.985, "d:trim_load", "player"],
			["move.forward_drag", "Forward drag", 0.00005, 0.003, 0.00005, 0.00028, "d:forward_drag", "player"],
			["move.heavy_mass", "Ctrl heavy mass", 1.0, 4.0, 0.05, 2.2, "d:heavy_mass", "player"],
			["move.heavy_gravity", "Ctrl heavy gravity x", 1.0, 2.0, 0.02, 1.12, "d:heavy_gravity_scale", "player"],
			["move.climb_free_speed", "Free-climb speed", 0, 190, 5, 95, "c:climb_free_speed", "player"],
		]},
		{"name": "2  STEERING (YOU)", "items": [
			["move.yaw_rate", "Turn rate (A/D)", 0.2, 2.5, 0.05, 0.85, "d:yaw_rate", "player"],
			["move.max_bank", "Max bank", 0.1, 1.2, 0.05, 0.7, "d:max_bank", "player"],
			["move.strafe_base", "Strafe slide (base)", 0, 30, 0.5, 6, "d:strafe_base", "player"],
			["move.strafe_per_speed", "Strafe slide per m/s", 0, 0.5, 0.01, 0.15, "d:strafe_per_speed", "player"],
			["move.side_drag", "Sideslip drag", 0.001, 0.02, 0.0005, 0.006, "d:side_drag", "player"],
			["move.thrust_accel", "W thrust power", 0, 60, 1, 12, "d:thrust_accel", "player"],
			["move.thrust_turn", "W turn toward mouse", 0.2, 5, 0.1, 1.6, "d:thrust_turn_rate", "player"],
			["move.thrust_vector", "W bend velocity", 0.1, 3, 0.05, 0.75, "d:thrust_vector_rate", "player"],
			["move.thrust_limit", "W bend limit", 5, 120, 1, 28, "d:thrust_lateral_limit", "player"],
			["move.brake", "S brake", 5, 80, 1, 30, "d:brake_decel", "player"],
		]},
		{"name": "3  BOOST AND CLIMB (YOU)", "items": [
			["boost.accel", "Shift boost power", 10, 200, 1, 62, "d:boost_accel", "player"],
			["boost.drain", "Boost bar drain / s", 5, 80, 1, 26, "c:boost_drain_per_second", "player"],
			["boost.gain_ride", "Boost earned grinding / s", 0, 60, 1, 18, "c:boost_gain_ride", "player"],
			["boost.gain_hit", "Boost earned per hit", 0, 60, 1, 12, "c:boost_gain_hit", "player"],
			["boost.gain_kill", "Boost earned per kill", 0, 100, 1, 50, "c:boost_gain_kill", "player"],
			["boost.thrust_cap", "W top speed (full)", 40, 190, 5, 130, "c:thrust_cap_full", "player"],
			["boost.fade_seconds", "Seconds to fade to 30%", 5, 120, 1, 30, "c:momentum_fade_seconds", "player"],
			["boost.regain_ride", "Top speed regain grinding / s", 0.05, 1.5, 0.05, 0.4, "c:momentum_ride_gain", "player"],
			["boost.cost", "Climb cost / s (W uphill)", 0, 60, 0.5, 22, "c:boost_cost_per_second", "player"],
			["boost.min_height", "Boost min height", 0, 40, 1, 8, "c:boost_minimum_height", "player"],
			["boost.rise_accel", "Space rise power", 5, 100, 1, 34, "d:rise_accel", "player"],
			["boost.rise_cost", "Space rise cost / s", 0, 60, 0.5, 14, "c:rise_cost_per_second", "player"],
		]},
		{"name": "4  WALL RIDING (YOU)", "items": [
			["ride.acceleration", "Ride acceleration", 0, 120, 1, 34, "c:ride_acceleration", "player"],
			["ride.speed_cap", "Ride speed cap", 60, 500, 5, 190, "c:ride_speed_cap", "player"],
			["ride.hover", "Hover distance", 1, 8, 0.1, 2.8, "c:ride_hover", "player"],
			["ride.range", "Wall detect range", 6, 30, 0.5, 13, "c:ride_range", "player"],
			["ride.snap", "Auto-snap distance", 2, 15, 0.5, 7, "c:ride_snap_distance", "player"],
			["ride.min_speed", "Min ride speed", 10, 100, 1, 28, "c:ride_min_speed", "player"],
			["ride.charge_rate", "Spin charge rate", 0.1, 2, 0.05, 0.6, "c:ride_charge_rate", "player"],
		]},
		{"name": "5  CAMERA AND MOUSE", "items": [
			["cam.distance", "Chase distance", 4, 18, 0.25, 7.5, "r", "both"],
			["cam.height", "Chase height", 0, 8, 0.1, 2.3, "r", "both"],
			["cam.fov", "Base field of view", 50, 110, 1, 74, "r", "both"],
			["cam.sensitivity", "Mouse sensitivity", 0.0008, 0.008, 0.0001, 0.0024, "r", "both"],
		]},
		{"name": "6  YOUR MISSILE (Seeker, LMB)", "items": [
			["spell.seeker_missile.damage", "Damage", 1, 100, 1, 22, "s:seeker_missile:damage", "both"],
			["spell.seeker_missile.speed", "Launch speed", 10, 250, 1, 48, "s:seeker_missile:speed", "both"],
			["spell.seeker_missile.max_speed", "Top speed", 10, 300, 1, 95, "s:seeker_missile:max_speed", "both"],
			["spell.seeker_missile.homing_rate", "Homing turn rate", 0, 8, 0.1, 2.4, "s:seeker_missile:homing_rate", "both"],
			["spell.seeker_missile.lifetime", "Lifetime", 1, 15, 0.1, 6.5, "s:seeker_missile:lifetime", "both"],
			["spell.seeker_missile.projectile_radius", "Hit radius", 0.2, 4, 0.1, 0.9, "s:seeker_missile:projectile_radius", "both"],
			["spell.seeker_missile.cost", "Height cost", 0, 50, 1, 15, "s:seeker_missile:cost", "both"],
			["spell.seeker_missile.cooldown", "Cooldown", 0.2, 15, 0.1, 4, "s:seeker_missile:cooldown", "both"],
		]},
		{"name": "7  YOUR SCATTERSHOT (3 / duel RMB)", "items": [
			["spell.scattershot.damage", "Damage per pellet", 0.5, 20, 0.1, 2.6, "s:scattershot:damage", "both"],
			["spell.scattershot.pellets", "Pellets", 1, 24, 1, 9, "s:scattershot:pellets", "both"],
			["spell.scattershot.spread_degrees", "Spread (deg)", 0, 25, 0.5, 6.5, "s:scattershot:spread_degrees", "both"],
			["spell.scattershot.speed", "Pellet speed", 20, 300, 1, 105, "s:scattershot:speed", "both"],
			["spell.scattershot.lifetime", "Lifetime", 0.2, 5, 0.1, 0.9, "s:scattershot:lifetime", "both"],
			["spell.scattershot.steal_height", "Height stolen per hit", 0, 8, 0.1, 1.3, "s:scattershot:steal_height", "both"],
			["spell.scattershot.cost", "Height cost", 0, 50, 1, 12, "s:scattershot:cost", "both"],
			["spell.scattershot.cooldown", "Cooldown", 0.2, 15, 0.1, 2.6, "s:scattershot:cooldown", "both"],
		]},
		{"name": "8  DUEL, DODGE AND MELEE", "items": [
			["duel.dodge_distance", "Dodge distance", 4, 30, 0.5, 14, "r", "both"],
			["duel.dodge_time", "Dodge duration", 0.2, 1.5, 0.05, 0.6, "r", "both"],
			["duel.dodge_cooldown", "Dodge cooldown", 0.1, 3, 0.05, 0.75, "r", "both"],
			["melee.slam_reach", "Hammer reach", 8, 80, 1, 36, "m:slam_reach", "both"],
			["melee.whip_reach", "Whip reach", 8, 80, 1, 32, "m:whip_reach", "both"],
			["melee.telegraph", "Melee slow-mo time (s)", 0.2, 2, 0.05, 0.7, "m:telegraph_time", "both"],
			["melee.cooldown", "Melee cooldown", 0.2, 5, 0.1, 1.1, "m:cooldown", "both"],
		]},
		{"name": "9  NPC MOVEMENT", "items": [
			["npc.max_speed", "NPC max speed", 40, 400, 5, 190, "d:maximum_speed", "npc"],
			["npc.boost_accel", "NPC boost power", 10, 200, 1, 62, "d:boost_accel", "npc"],
			["npc.yaw_rate", "NPC turn rate", 0.2, 2.5, 0.05, 0.85, "d:yaw_rate", "npc"],
			["npc.boost_gap", "NPC boosts beyond (m)", 50, 600, 10, 260, "r", "both"],
		]},
		{"name": "10  NPC WEAPONS AND REACTIONS", "items": [
			["npc.damage_mult", "NPC damage x", 0.1, 4, 0.05, 1, "r", "both"],
			["npc.speed_mult", "NPC projectile speed x", 0.2, 3, 0.05, 1, "r", "both"],
			["npc.homing_mult", "NPC homing x", 0, 4, 0.05, 1, "r", "both"],
			["npc.cooldown_mult", "NPC cooldown x", 0.2, 4, 0.05, 1, "r", "both"],
			["ai.spell_interval", "NPC fire gap x (flight)", 0.2, 4, 0.05, 1, "r", "both"],
			["ai.fire_min", "NPC duel fire gap min (s)", 0.4, 8, 0.1, 2.4, "r", "both"],
			["ai.fire_max", "NPC duel fire gap max (s)", 0.6, 12, 0.1, 4.2, "r", "both"],
			["ai.dodge_chance", "NPC dodge chance", 0, 1, 0.05, 0.55, "r", "both"],
			["ai.guard_chance", "NPC correct-guard chance", 0, 1, 0.05, 0.45, "r", "both"],
			["ai.melee_chance", "NPC duel melee chance", 0, 0.5, 0.01, 0.05, "r", "both"],
		]},
	]
	for group in _table:
		for item in group["items"]:
			_defaults[item[0]] = item[5]
	values = _defaults.duplicate()


static func apply_to_frisbee(frisbee: FrisbeeController) -> void:
	_build()
	var wants := "player" if frisbee.is_player else "npc"
	for group in _table:
		for item in group["items"]:
			var target: String = item[6]
			var who: String = item[7]
			if target == "r" or target.begins_with("s:") or (who != "both" and who != wants):
				continue
			var value := v(item[0])
			if target.begins_with("d:"):
				frisbee.dynamics.set(target.substr(2), value)
			elif target.begins_with("c:"):
				frisbee.set(target.substr(2), value)
			elif target.begins_with("m:") and frisbee.melee != null:
				frisbee.melee.set(target.substr(2), value)
	apply_spells(frisbee)


static func slug_of(spell: SpellDefinition) -> String:
	return spell.display_name.to_lower().replace(" ", "_")


static func apply_spells(frisbee: FrisbeeController) -> void:
	_build()
	if frisbee.spell_caster == null:
		return
	for spell in frisbee.spell_caster.loadout:
		if spell == null:
			continue
		var base: Dictionary = _spell_base(spell)
		var props := base.duplicate()
		var prefix := "spell.%s." % slug_of(spell)
		for prop in SPELL_PROPS:
			if values.has(prefix + prop):
				props[prop] = v(prefix + prop)
		if not frisbee.is_player:
			props["damage"] = float(props["damage"]) * v("npc.damage_mult")
			props["speed"] = float(props["speed"]) * v("npc.speed_mult")
			props["max_speed"] = float(props["max_speed"]) * v("npc.speed_mult")
			props["homing_rate"] = float(props["homing_rate"]) * v("npc.homing_mult")
			props["cooldown"] = float(props["cooldown"]) * v("npc.cooldown_mult")
		for prop in props:
			var value = props[prop]
			spell.set(prop, int(value) if prop == "pellets" else float(value))


static func _spell_base(spell: SpellDefinition) -> Dictionary:
	var key := slug_of(spell)
	if not _bases.has(key):
		var snapshot := {}
		for prop in SPELL_PROPS:
			snapshot[prop] = spell.get(prop)
		_bases[key] = snapshot
	return _bases[key]
