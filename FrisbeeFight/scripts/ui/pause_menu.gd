class_name PauseMenu
extends CanvasLayer

# Esc opens this menu and pauses the game. It keeps processing while paused so
# Esc or the Resume button can close it again.

signal tuning_requested
signal restart_requested

var _holder: Control


func _ready() -> void:
	layer = 60
	process_mode = Node.PROCESS_MODE_ALWAYS
	visible = false
	_holder = Control.new()
	_holder.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(_holder)
	var dim := ColorRect.new()
	dim.color = Color(0.02, 0.04, 0.08, 0.72)
	dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	_holder.add_child(dim)
	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	_holder.add_child(center)
	var panel := PanelContainer.new()
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.05, 0.08, 0.14, 0.97)
	style.border_color = Color(0.55, 0.85, 1.0)
	style.set_border_width_all(3)
	style.set_corner_radius_all(10)
	style.set_content_margin_all(28)
	panel.add_theme_stylebox_override("panel", style)
	center.add_child(panel)
	var column := VBoxContainer.new()
	column.custom_minimum_size = Vector2(380.0, 0.0)
	column.add_theme_constant_override("separation", 12)
	panel.add_child(column)
	var title := Label.new()
	title.text = "PAUSED"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 36)
	title.add_theme_color_override("font_color", Color(0.75, 0.93, 1.0))
	column.add_child(title)
	for entry in [["Resume", close], ["Tuning sliders  (F1)", _on_tuning], ["Restart", _on_restart], ["Quit", _on_quit]]:
		var button := Button.new()
		button.text = entry[0]
		button.custom_minimum_size = Vector2(0.0, 44.0)
		button.add_theme_font_size_override("font_size", 20)
		button.pressed.connect(entry[1])
		column.add_child(button)
	var hint := Label.new()
	hint.text = "WASD steer   Shift boost   Space updraft   Ctrl dive\nLMB missile   RMB shield (scatter in duels)   Q hammer   E whip\nZ / X horizontal / vertical guard   F1 tuning   H help"
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint.add_theme_font_size_override("font_size", 14)
	hint.add_theme_color_override("font_color", Color(0.75, 0.82, 0.92))
	column.add_child(hint)


func _input(event: InputEvent) -> void:
	if visible and event.is_action_pressed("ui_cancel"):
		close()
		get_viewport().set_input_as_handled()


func open() -> void:
	visible = true
	get_tree().paused = true
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE


func close() -> void:
	visible = false
	get_tree().paused = false
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED


func _on_tuning() -> void:
	close()
	tuning_requested.emit()


func _on_restart() -> void:
	close()
	restart_requested.emit()


func _on_quit() -> void:
	get_tree().quit()
