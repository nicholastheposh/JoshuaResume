class_name HeightBar
extends Control

# The Height Bar grows wider and brighter when you are hurt, shows a white
# "ghost" of the height you just lost, and floats the damage number beside it.

var _resource: HeightResource
var _pulse := 0.0
var _expand := 0.0
var _ghost_total := 100.0
var _last_total := 100.0
var _floaters: Array[Dictionary] = []
var _flash := 0.0


func _init() -> void:
	custom_minimum_size = Vector2(120.0, 340.0)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func bind(resource: HeightResource) -> void:
	_resource = resource
	_last_total = resource.get_total()
	_ghost_total = _last_total
	if not resource.resource_changed.is_connected(_on_changed):
		resource.resource_changed.connect(_on_changed)
	queue_redraw()


func _process(delta: float) -> void:
	_pulse += delta
	_expand = move_toward(_expand, 0.0, delta * 0.45)
	_flash = move_toward(_flash, 0.0, delta * 3.0)
	if _resource != null:
		_ghost_total = move_toward(_ghost_total, _resource.get_total(), delta * 14.0) if _ghost_total > _resource.get_total() else _resource.get_total()
	for floater in _floaters:
		floater["age"] = float(floater["age"]) + delta
	_floaters = _floaters.filter(func(entry): return float(entry["age"]) < 1.4)
	queue_redraw()


func _on_changed(total: float, _health: float, _stamina: float) -> void:
	var lost := _last_total - total
	if lost > 3.0:
		_expand = 1.0
		_flash = 1.0
		_floaters.append({"text": "-%d" % int(lost), "age": 0.0})
	_last_total = total
	queue_redraw()


func _outline_text(font: Font, position: Vector2, text: String, size: int, color: Color, width := -1.0, alignment := HORIZONTAL_ALIGNMENT_LEFT) -> void:
	draw_string_outline(font, position, text, alignment, width, size, 5, Color(0.0, 0.0, 0.0, 0.9))
	draw_string(font, position, text, alignment, width, size, color)


func _draw() -> void:
	var font := ThemeDB.fallback_font
	var grow := smoothstep(0.0, 1.0, _expand)
	var width := 34.0 + 26.0 * grow
	var height := 300.0 + 40.0 * grow
	var origin := Vector2(18.0 - 10.0 * grow, 24.0 - 20.0 * grow)
	draw_rect(Rect2(origin - Vector2(6, 6), Vector2(width, height) + Vector2(12, 12)), Color(0.03, 0.05, 0.09, 0.82), true)
	if _resource == null:
		return
	var size := Vector2(width, height)
	var half := size.y * 0.5
	var stamina_height := half * (_resource.stamina / _resource.max_stamina)
	var health_height := half * (_resource.health / _resource.max_health)
	var total_max := _resource.max_health + _resource.max_stamina
	var ghost_extra := clampf((_ghost_total - _resource.get_total()) / total_max, 0.0, 1.0) * size.y
	if ghost_extra > 1.0:
		var ghost_top := origin.y + size.y - (health_height + stamina_height * 0.0) - ghost_extra
		draw_rect(Rect2(Vector2(origin.x, maxf(ghost_top, origin.y)), Vector2(size.x, ghost_extra)), Color(1.0, 1.0, 1.0, 0.75), true)
	draw_rect(Rect2(origin + Vector2(0.0, half - stamina_height), Vector2(size.x, stamina_height)), Color(0.2, 0.85, 1.0, 0.95), true)
	var danger := _resource.health < _resource.max_health * 0.3
	var health_color := Color(1.0, 0.28, 0.25, 0.95)
	if danger:
		health_color = health_color.lerp(Color(1.0, 0.85, 0.3), 0.5 + 0.5 * sin(_pulse * 10.0))
	health_color = health_color.lerp(Color(1.0, 1.0, 1.0), _flash * 0.6)
	draw_rect(Rect2(origin + Vector2(0.0, size.y - health_height), Vector2(size.x, health_height)), health_color, true)
	draw_rect(Rect2(origin, size), Color(1.0, 1.0, 1.0, 0.85), false, 2.0 + 2.0 * grow)
	draw_line(origin + Vector2(-8.0, half), origin + Vector2(size.x + 8.0, half), Color(1.0, 1.0, 1.0, 0.95), 2.0)
	var recovery_ratio := clampf(_resource.emergency_cost / total_max, 0.0, 1.0)
	var recovery_y := origin.y + size.y - size.y * recovery_ratio
	draw_line(Vector2(origin.x - 10.0, recovery_y), Vector2(origin.x + size.x + 10.0, recovery_y), Color(1.0, 0.85, 0.3, 0.95), 3.0)
	_outline_text(font, Vector2(origin.x - 6.0, origin.y - 12.0), "HEIGHT %d" % int(_resource.get_total()), 16, Color.WHITE)
	var label_x := origin.x + size.x + 12.0
	_outline_text(font, Vector2(label_x, origin.y + 18.0), "STAMINA", 14, Color(0.45, 0.95, 1.0))
	_outline_text(font, Vector2(label_x, origin.y + size.y - 8.0), "HEALTH", 14, Color(1.0, 0.55, 0.5))
	_outline_text(font, Vector2(label_x, recovery_y + 5.0), "RESERVE", 13, Color(1.0, 0.85, 0.3))
	for floater in _floaters:
		var age: float = floater["age"]
		var rise := age * 70.0
		_outline_text(font, Vector2(label_x, origin.y + half - rise), floater["text"], int(26 + 10.0 * (1.0 - age)), Color(1.0, 0.45, 0.35, clampf(1.6 - age, 0.0, 1.0)))
