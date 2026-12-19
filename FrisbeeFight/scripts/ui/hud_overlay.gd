class_name HudOverlay
extends Control

var player: FrisbeeController
var _time := 0.0


func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func _process(delta: float) -> void:
	_time += delta
	queue_redraw()


func _draw() -> void:
	if player == null or not is_instance_valid(player) or player.is_destroyed:
		return
	var camera := get_viewport().get_camera_3d()
	if camera == null:
		return
	var font := ThemeDB.fallback_font
	if player.duel_arena == null:
		_draw_crosshair()
		_draw_velocity_marker(camera)
	var warned := false
	for node in get_tree().get_nodes_in_group("projectiles"):
		var projectile := node as SpellProjectile
		if projectile != null and projectile.target == player:
			warned = true
	for node in get_tree().get_nodes_in_group("combatants"):
		var other := node as FrisbeeController
		if other == null or other == player or other.is_destroyed or other.team == player.team:
			continue
		if player.duel_arena != null and other != player.duel_arena.foe:
			continue
		_draw_enemy(camera, font, other)
	if warned and fmod(_time, 0.5) < 0.3:
		_t(font, Vector2(size.x * 0.5 - 130.0, 150.0), "MISSILE INCOMING", 24, Color(1.0, 0.3, 0.25), 260.0)
	if player.duel_arena != null:
		_draw_duel_panel(font)
	elif player.duel_target != null:
		_draw_duel_banner(font)
	_draw_threats(camera, font)
	_draw_melee_prompt(font)
	_draw_speed_panel(font)
	_draw_spell_bar(font)


func _t(font: Font, position: Vector2, text: String, font_size: int, color: Color, width := -1.0) -> void:
	draw_string_outline(font, position, text, HORIZONTAL_ALIGNMENT_CENTER if width > 0.0 else HORIZONTAL_ALIGNMENT_LEFT, width, font_size, 6, Color(0.0, 0.0, 0.0, 0.92))
	draw_string(font, position, text, HORIZONTAL_ALIGNMENT_CENTER if width > 0.0 else HORIZONTAL_ALIGNMENT_LEFT, width, font_size, color)


func _draw_threats(camera: Camera3D, font: Font) -> void:
	var shield := player.eye_shield
	if player.duel_arena != null:
		var arena := player.duel_arena
		var incoming := arena.incoming_for(player).size() + arena.incoming_bullets(player).size()
		if incoming > 0:
			var flash := 0.6 + 0.4 * sin(_time * 16.0)
			draw_rect(Rect2(Vector2.ZERO, size), Color(1.0, 0.1, 0.1, 0.07 * flash), false, 18.0)
			_t(font, Vector2(size.x * 0.5 - 200.0, 150.0), "INCOMING - DODGE  (W A S D)", 26, Color(1.0, 0.45, 0.35, flash), 400.0)
		return
	if shield == null:
		return
	if shield.threat_count > 0:
		var point := player.global_position + shield.threat_direction * EyeShield.DISTANCE
		_draw_world_marker(camera, font, point, Color(1.0, 0.25, 0.2), "BLOCK HERE  (hold RMB)" if not shield.active else "MOVE SHIELD HERE")
	if shield.active:
		var color := Color(0.4, 1.0, 0.55) if shield.aligned else Color(0.4, 0.9, 1.0)
		_draw_world_marker(camera, font, shield.center(), color, "ALIGNED" if shield.aligned else "SHIELD")


func _draw_world_marker(camera: Camera3D, font: Font, point: Vector3, color: Color, label: String) -> void:
	var screen := size * 0.5
	if camera.is_position_behind(point):
		var local := camera.global_transform.affine_inverse() * point
		var direction := Vector2(local.x, -local.y)
		direction = direction.normalized() if direction.length() > 0.01 else Vector2.DOWN
		screen = size * 0.5 + direction * minf(size.x, size.y) * 0.38
	else:
		screen = _warp(camera.unproject_position(point))
	screen = screen.clamp(Vector2(60.0, 60.0), size - Vector2(60.0, 60.0))
	draw_arc(screen, 26.0, 0.0, TAU, 32, color, 4.0)
	draw_arc(screen, 14.0, 0.0, TAU, 24, color, 2.0)
	_t(font, screen + Vector2(-110.0, -38.0), label, 16, color, 220.0)


func _draw_melee_prompt(font: Font) -> void:
	for node in get_tree().get_nodes_in_group("combatants"):
		var attacker := node as FrisbeeController
		if attacker == null or attacker == player or attacker.melee == null or not attacker.melee.pending or attacker.melee.pending_target != player:
			continue
		var hammer := attacker.melee.pending_kind == MeleeCombat.AttackKind.OVERHEAD_SLAM
		var needed := "Z  HORIZONTAL GUARD" if hammer else "X  VERTICAL GUARD"
		var color := Color(1.0, 0.85, 0.35) if hammer else Color(0.55, 0.95, 1.0)
		var progress := clampf(1.0 - attacker.melee.pending_left / attacker.melee.telegraph_time, 0.0, 1.0)
		var center := Vector2(size.x * 0.5, size.y * 0.3)
		draw_rect(Rect2(center - Vector2(260.0, 58.0), Vector2(520.0, 116.0)), Color(0.02, 0.03, 0.06, 0.82), true)
		draw_rect(Rect2(center - Vector2(260.0, 58.0), Vector2(520.0, 116.0)), color, false, 3.0)
		_t(font, center + Vector2(-250.0, -14.0), "HAMMER INCOMING" if hammer else "WHIP INCOMING", 34, color, 500.0)
		_t(font, center + Vector2(-250.0, 26.0), needed, 28, Color.WHITE, 500.0)
		draw_rect(Rect2(center + Vector2(-240.0, 42.0), Vector2(480.0 * progress, 8.0)), color, true)
		var guarded := player.melee_guard >= 0
		if guarded:
			var correct := player.melee_guard == (0 if hammer else 1)
			_t(font, center + Vector2(-250.0, 82.0), "GUARD UP - CORRECT" if correct else "GUARD UP - WRONG TYPE", 18, Color(0.5, 1.0, 0.6) if correct else Color(1.0, 0.45, 0.35), 500.0)
		return


func _draw_duel_panel(font: Font) -> void:
	var arena := player.duel_arena
	var pulse := 0.75 + 0.25 * sin(_time * 5.0)
	_t(font, Vector2(size.x * 0.5 - 160.0, 70.0), "- DUEL -", 36, Color(0.75, 0.92, 1.0, pulse), 320.0)
	var distance := Vector2(player.global_position.x - arena.foe.global_position.x, player.global_position.z - arena.foe.global_position.z).length()
	var melee_ready := distance < player.melee.whip_reach
	_t(font, Vector2(size.x * 0.5 - 330.0, 96.0), "WASD dodge   MOUSE aim arc   LMB missile   RMB scatter   Q hammer  E whip%s" % ("  (IN RANGE)" if melee_ready else ""), 14, Color(1.0, 0.95, 0.7) if melee_ready else Color(0.85, 0.92, 1.0), 660.0)
	var dial_center := Vector2(size.x - 130.0, size.y - 200.0)
	draw_arc(dial_center, 56.0, 0.0, TAU, 48, Color(0.85, 0.95, 1.0, 0.8), 2.0)
	draw_line(dial_center + Vector2(-56.0, 0.0), dial_center + Vector2(56.0, 0.0), Color(1.0, 1.0, 1.0, 0.2), 1.0)
	draw_line(dial_center + Vector2(0.0, -56.0), dial_center + Vector2(0.0, 56.0), Color(1.0, 1.0, 1.0, 0.2), 1.0)
	var dot := dial_center + Vector2(arena.mouse_aim.x, -arena.mouse_aim.y) * 56.0
	draw_line(dial_center, dot, Color(1.0, 0.85, 0.4, 0.8), 2.0)
	draw_circle(dot, 6.0, Color(1.0, 0.85, 0.4))
	_t(font, dial_center + Vector2(-60.0, 80.0), "FIRE ARC (360)", 13, Color(0.9, 0.95, 1.0), 120.0)
	var dodge_ready := player.dodge_cooldown <= 0.0
	_t(font, dial_center + Vector2(-80.0, -68.0), "DODGE READY" if dodge_ready else "dodge %.1fs" % player.dodge_cooldown, 16, Color(0.5, 1.0, 0.7) if dodge_ready else Color(0.8, 0.8, 0.85), 160.0)
	if arena.breakout > 0.02:
		var progress := clampf(arena.breakout / 0.9, 0.0, 1.0)
		draw_arc(size * 0.5, 60.0, -PI * 0.5, -PI * 0.5 + TAU * progress, 40, Color(1.0, 0.6, 0.3), 5.0)
		_t(font, size * 0.5 + Vector2(-80.0, 90.0), "BREAKING OUT", 16, Color(1.0, 0.7, 0.4), 160.0)
	else:
		_t(font, Vector2(size.x * 0.5 - 160.0, 120.0), "hold SHIFT to break out", 13, Color(0.8, 0.9, 1.0, 0.8), 320.0)


func _warp(point: Vector2) -> Vector2:
	var uv := point / size
	var t := smoothstep(GameHud.LENS_START, 1.0, uv.y)
	var k := 1.0 - GameHud.LENS_STRENGTH * t
	uv.x = 0.5 + (uv.x - 0.5) / k
	return uv * size


func _draw_crosshair() -> void:
	var center := size * 0.5
	var balance := player.get_balance()
	var spread := 12.0 + (1.0 - balance) * 26.0
	var color := Color(1.0, 1.0, 1.0, 0.8) if balance > 0.6 else Color(1.0, 0.65, 0.3, 0.9)
	draw_arc(center, spread, 0.0, TAU, 40, color, 1.6)
	for index in 4:
		var angle := TAU * float(index) / 4.0 + PI * 0.25
		draw_line(center + Vector2(cos(angle), sin(angle)) * (spread - 6.0), center + Vector2(cos(angle), sin(angle)) * (spread + 4.0), color, 2.0)
	draw_circle(center, 2.0, color)


func _draw_velocity_marker(camera: Camera3D) -> void:
	if player.velocity.length() < 5.0:
		return
	var point := player.global_position + player.velocity.normalized() * 200.0
	if camera.is_position_behind(point):
		return
	var screen := _warp(camera.unproject_position(point))
	var color := Color(0.4, 1.0, 0.9, 0.85)
	draw_arc(screen, 9.0, 0.0, TAU, 20, color, 1.5)
	draw_line(screen + Vector2(-20.0, 0.0), screen + Vector2(-9.0, 0.0), color, 1.5)
	draw_line(screen + Vector2(20.0, 0.0), screen + Vector2(9.0, 0.0), color, 1.5)
	draw_line(screen + Vector2(0.0, -9.0), screen + Vector2(0.0, -18.0), color, 1.5)


func _draw_enemy(camera: Camera3D, font: Font, other: FrisbeeController) -> void:
	if camera.is_position_behind(other.global_position):
		_draw_edge_arrow(camera, other)
		return
	var screen := _warp(camera.unproject_position(other.global_position))
	var distance := player.global_position.distance_to(other.global_position)
	var duel := player.duel_target == other
	var color := Color(1.0, 0.3, 0.25) if duel else Color(1.0, 0.75, 0.3, 0.85)
	var half := clampf(1100.0 / maxf(distance, 20.0), 12.0, 50.0)
	var rect := Rect2(screen - Vector2(half, half), Vector2(half, half) * 2.0)
	var corner := half * 0.45
	for sx in [-1.0, 1.0]:
		for sy in [-1.0, 1.0]:
			var anchor := screen + Vector2(half * sx, half * sy)
			draw_line(anchor, anchor - Vector2(corner * sx, 0.0), color, 2.0)
			draw_line(anchor, anchor - Vector2(0.0, corner * sy), color, 2.0)
	var ratio := other.height_resource.get_ratio()
	var bar_origin := Vector2(rect.position.x, rect.end.y + 6.0)
	draw_rect(Rect2(bar_origin, Vector2(rect.size.x, 5.0)), Color(0.0, 0.0, 0.0, 0.6), true)
	draw_rect(Rect2(bar_origin, Vector2(rect.size.x * ratio, 5.0)), Color(0.35, 1.0, 0.55) if ratio > 0.35 else Color(1.0, 0.4, 0.3), true)
	var label := "%s  %dm" % [other.display_name, int(distance)]
	if other.is_burning():
		label += "  BURNING"
	draw_string(font, Vector2(rect.position.x - 20.0, rect.position.y - 8.0), label, HORIZONTAL_ALIGNMENT_CENTER, rect.size.x + 40.0, 14, color)
	if duel:
		draw_arc(screen, half * 1.35, 0.0, TAU, 32, Color(1.0, 0.3, 0.25), 2.0)
		draw_line(size * 0.5, screen, Color(1.0, 0.3, 0.25, 0.25), 1.5)


func _draw_edge_arrow(camera: Camera3D, other: FrisbeeController) -> void:
	var local := camera.global_transform.affine_inverse() * other.global_position
	var direction := Vector2(local.x, -local.y).normalized() if absf(local.x) + absf(local.y) > 0.01 else Vector2.DOWN
	var center := size * 0.5
	var tip := center + direction * (minf(size.x, size.y) * 0.42)
	var side := Vector2(-direction.y, direction.x)
	draw_colored_polygon(PackedVector2Array([tip, tip - direction * 22.0 + side * 10.0, tip - direction * 22.0 - side * 10.0]), Color(1.0, 0.45, 0.3, 0.85))


func _draw_duel_banner(font: Font) -> void:
	var pulse := 0.75 + 0.25 * sin(_time * 6.0)
	var text := "- DUEL -"
	draw_string(font, Vector2(size.x * 0.5 - 120.0, 78.0), text, HORIZONTAL_ALIGNMENT_CENTER, 240.0, 34, Color(1.0, 0.35, 0.28, pulse))
	var distance := player.global_position.distance_to(player.duel_target.global_position)
	draw_string(font, Vector2(size.x * 0.5 - 120.0, 98.0), "%d m   (%d discs)" % [int(distance), int(distance / FrisbeeController.DIAMETER)], HORIZONTAL_ALIGNMENT_CENTER, 240.0, 14, Color(1.0, 0.85, 0.7, 0.9))


func _draw_speed_panel(font: Font) -> void:
	var speed := player.velocity.length()
	var center_x := size.x * 0.5
	var bottom := size.y - 118.0
	var speed_color := Color(1.0, 1.0, 1.0).lerp(Color(0.4, 1.0, 0.95), clampf(speed / 220.0, 0.0, 1.0))
	draw_string(font, Vector2(center_x - 140.0, bottom), "%d" % int(speed), HORIZONTAL_ALIGNMENT_CENTER, 280.0, 54, speed_color)
	draw_string(font, Vector2(center_x - 140.0, bottom + 18.0), "METERS / SEC", HORIZONTAL_ALIGNMENT_CENTER, 280.0, 12, Color(0.8, 0.9, 1.0, 0.8))
	var bar_width := 300.0
	var bar_x := center_x - bar_width * 0.5
	var boost_y := bottom - 98.0
	var boost_fraction := clampf(player.boost_energy / player.boost_max, 0.0, 1.0)
	var boost_color := Color(0.35, 0.95, 1.0) if not player.boosting else Color(1.0, 1.0, 1.0)
	draw_rect(Rect2(Vector2(bar_x - 2.0, boost_y - 2.0), Vector2(bar_width + 4.0, 16.0)), Color(0.0, 0.0, 0.0, 0.7), true)
	draw_rect(Rect2(Vector2(bar_x, boost_y), Vector2(bar_width * boost_fraction, 12.0)), boost_color, true)
	_t(font, Vector2(bar_x - 72.0, boost_y + 12.0), "BOOST", 14, Color(0.6, 1.0, 1.0))
	var shift_text := "SHIFT" if boost_fraction > 0.06 else "GRIND TO EARN"
	_t(font, Vector2(bar_x + bar_width + 8.0, boost_y + 12.0), shift_text, 12, Color(0.8, 0.95, 1.0))
	var top_y := boost_y - 22.0
	var low := player.momentum <= 0.3
	var blink := 0.55 + 0.45 * sin(_time * 10.0) if low else 1.0
	var top_color := Color(1.0, 0.8, 0.3).lerp(Color(1.0, 0.25, 0.2), clampf((0.6 - player.momentum) / 0.4, 0.0, 1.0))
	top_color.a = blink
	draw_rect(Rect2(Vector2(bar_x - 2.0, top_y - 2.0), Vector2(bar_width + 4.0, 16.0)), Color(0.0, 0.0, 0.0, 0.7), true)
	draw_rect(Rect2(Vector2(bar_x, top_y), Vector2(bar_width * player.momentum, 12.0)), top_color, true)
	draw_line(Vector2(bar_x + bar_width * 0.3, top_y - 2.0), Vector2(bar_x + bar_width * 0.3, top_y + 14.0), Color(1.0, 1.0, 1.0, 0.8), 2.0)
	_t(font, Vector2(bar_x - 72.0, top_y + 12.0), "TOP SPD", 14, Color(1.0, 0.85, 0.5))
	_t(font, Vector2(bar_x + bar_width + 8.0, top_y + 12.0), "%d%%" % int(player.momentum * 100.0), 14, top_color)
	if low:
		_t(font, Vector2(center_x - 200.0, top_y - 14.0), "TOP SPEED FADING - GRIND A WALL!", 22, Color(1.0, 0.35, 0.25, blink), 400.0)
	var bar_origin := Vector2(center_x - bar_width * 0.5, bottom + 26.0)
	draw_rect(Rect2(bar_origin, Vector2(bar_width, 7.0)), Color(0.0, 0.0, 0.0, 0.55), true)
	draw_rect(Rect2(bar_origin, Vector2(bar_width * clampf(speed / 320.0, 0.0, 1.0), 7.0)), speed_color, true)
	if player.ride_charge > 0.02:
		var charge_origin := bar_origin + Vector2(0.0, 11.0)
		draw_rect(Rect2(charge_origin, Vector2(bar_width, 5.0)), Color(0.0, 0.0, 0.0, 0.55), true)
		draw_rect(Rect2(charge_origin, Vector2(bar_width * player.ride_charge, 5.0)), Color(1.0, 0.7, 0.25), true)
		draw_string(font, charge_origin + Vector2(bar_width + 8.0, 6.0), "SPIN", HORIZONTAL_ALIGNMENT_LEFT, -1.0, 11, Color(1.0, 0.8, 0.4))
	if player.boosting:
		draw_string(font, Vector2(center_x - 100.0, bottom - 62.0), "BOOST", HORIZONTAL_ALIGNMENT_CENTER, 200.0, 20, Color(0.5, 1.0, 1.0))


func _draw_spell_bar(font: Font) -> void:
	var caster := player.spell_caster
	if caster == null:
		return
	var slot_size := Vector2(186.0, 64.0)
	var gap := 10.0
	var total_width := slot_size.x * 4.0 + gap * 3.0
	var origin := Vector2((size.x - total_width) * 0.5, size.y - slot_size.y - 26.0)
	for slot in caster.loadout.size():
		var spell := caster.loadout[slot]
		var position := origin + Vector2((slot_size.x + gap) * slot, 0.0)
		var ready := caster.is_ready(slot)
		draw_rect(Rect2(position, slot_size), Color(0.04, 0.06, 0.1, 0.78), true)
		draw_rect(Rect2(position, Vector2(5.0, slot_size.y)), spell.color, true)
		var cooldown := caster.get_cooldown_ratio(slot)
		if cooldown > 0.0:
			draw_rect(Rect2(position + Vector2(5.0, 0.0), Vector2((slot_size.x - 5.0) * cooldown, slot_size.y)), Color(0.0, 0.0, 0.0, 0.55), true)
		var border := spell.color if ready else Color(0.5, 0.5, 0.55)
		draw_rect(Rect2(position, slot_size), border, false, 2.0)
		var key_label := "[%d]" % (slot + 1)
		if slot == 1:
			key_label = "[2/LMB]"
		elif slot == 2:
			key_label = "[3]"
		draw_string(font, position + Vector2(14.0, 20.0), "%s %s" % [key_label, spell.display_name], HORIZONTAL_ALIGNMENT_LEFT, slot_size.x - 20.0, 14, Color.WHITE if ready else Color(0.7, 0.7, 0.75))
		draw_string(font, position + Vector2(14.0, 40.0), spell.slot_label, HORIZONTAL_ALIGNMENT_LEFT, -1.0, 12, spell.color)
		draw_string(font, position + Vector2(14.0, 56.0), "COST %d" % int(spell.cost), HORIZONTAL_ALIGNMENT_LEFT, -1.0, 12, Color(0.75, 0.85, 0.95))
		if cooldown > 0.0:
			draw_string(font, position + Vector2(slot_size.x - 52.0, 56.0), "%.1fs" % caster.get_cooldown(slot), HORIZONTAL_ALIGNMENT_RIGHT, 44.0, 13, Color(1.0, 0.85, 0.4))
