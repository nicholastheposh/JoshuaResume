class_name TuningPanel
extends CanvasLayer

# F1 opens a live slider panel. Every slider writes to Tuning, which the game
# reads immediately. Groups are ordered for tuning movement first, then your
# weapons, then the NPCs.

var _rows := {}
var _panel: PanelContainer


func _ready() -> void:
	layer = 40
	visible = false
	_panel = PanelContainer.new()
	_panel.anchor_left = 1.0
	_panel.anchor_right = 1.0
	_panel.anchor_top = 0.0
	_panel.anchor_bottom = 1.0
	_panel.offset_left = -500.0
	_panel.offset_right = -12.0
	_panel.offset_top = 12.0
	_panel.offset_bottom = -12.0
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.03, 0.05, 0.09, 0.94)
	style.border_color = Color(0.45, 0.8, 1.0, 0.9)
	style.set_border_width_all(2)
	style.set_corner_radius_all(8)
	style.set_content_margin_all(10)
	_panel.add_theme_stylebox_override("panel", style)
	add_child(_panel)
	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation", 6)
	_panel.add_child(column)

	var header := HBoxContainer.new()
	column.add_child(header)
	var title := Label.new()
	title.text = "TUNING  (F1)"
	title.add_theme_font_size_override("font_size", 20)
	title.add_theme_color_override("font_color", Color(0.7, 0.92, 1.0))
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	header.add_child(title)
	for entry in [["Reset all", _on_reset_all], ["Save", _on_save], ["Close", close]]:
		var button := Button.new()
		button.text = entry[0]
		button.pressed.connect(entry[1])
		header.add_child(button)

	var hint := Label.new()
	hint.text = "Changes apply instantly. Order: your speed, steering, boost, wall riding, camera, your weapons, melee, NPC."
	hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hint.add_theme_font_size_override("font_size", 12)
	hint.add_theme_color_override("font_color", Color(0.75, 0.82, 0.92))
	column.add_child(hint)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	column.add_child(scroll)
	var list := VBoxContainer.new()
	list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list.add_theme_constant_override("separation", 4)
	scroll.add_child(list)

	var first := true
	for group in Tuning.groups():
		var body := VBoxContainer.new()
		body.add_theme_constant_override("separation", 3)
		body.visible = first
		var toggle := Button.new()
		toggle.text = ("v  " if first else ">  ") + group["name"]
		toggle.alignment = HORIZONTAL_ALIGNMENT_LEFT
		toggle.add_theme_font_size_override("font_size", 15)
		toggle.pressed.connect(_toggle_group.bind(toggle, body, group["name"]))
		list.add_child(toggle)
		list.add_child(body)
		for item in group["items"]:
			body.add_child(_make_row(item))
		first = false


func _make_row(item: Array) -> Control:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 6)
	var label := Label.new()
	label.text = item[1]
	label.custom_minimum_size = Vector2(190.0, 0.0)
	label.add_theme_font_size_override("font_size", 13)
	row.add_child(label)
	var slider := HSlider.new()
	slider.min_value = item[2]
	slider.max_value = item[3]
	slider.step = item[4]
	slider.value = Tuning.v(item[0])
	slider.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	slider.custom_minimum_size = Vector2(130.0, 20.0)
	row.add_child(slider)
	var value_label := Label.new()
	value_label.custom_minimum_size = Vector2(58.0, 0.0)
	value_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	value_label.add_theme_font_size_override("font_size", 13)
	value_label.add_theme_color_override("font_color", Color(1.0, 0.9, 0.55))
	row.add_child(value_label)
	var reset := Button.new()
	reset.text = "R"
	reset.tooltip_text = "Reset to default"
	row.add_child(reset)
	var key: String = item[0]
	var step: float = item[4]
	_show_value(value_label, slider.value, step)
	slider.value_changed.connect(func(value: float):
		Tuning.set_value(key, value)
		_show_value(value_label, value, step))
	reset.pressed.connect(func(): slider.value = Tuning.default_of(key))
	_rows[key] = {"slider": slider, "label": value_label, "step": step}
	return row


func _show_value(label: Label, value: float, step: float) -> void:
	var decimals := 0
	if step < 1.0:
		decimals = clampi(int(ceil(-log(step) / log(10.0))), 1, 5)
	label.text = String.num(value, decimals)


func _toggle_group(button: Button, body: Control, group_name: String) -> void:
	body.visible = not body.visible
	button.text = ("v  " if body.visible else ">  ") + group_name


func _on_reset_all() -> void:
	Tuning.reset_all()
	for key in _rows:
		var entry: Dictionary = _rows[key]
		(entry["slider"] as HSlider).set_value_no_signal(Tuning.v(key))
		_show_value(entry["label"], Tuning.v(key), entry["step"])


func _on_save() -> void:
	Tuning.save()


func open() -> void:
	visible = true
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE


func close() -> void:
	visible = false
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED


func toggle() -> void:
	if visible:
		close()
	else:
		open()
