class_name GameHud
extends CanvasLayer

const IMPACT_SHADER := preload("res://shaders/impact.gdshader")
const LENS_SHADER := preload("res://shaders/lens.gdshader")
const LENS_STRENGTH := 0.3
const LENS_START := 0.42

var player: FrisbeeController

var _lens_layer: CanvasLayer
var _height_bar: HeightBar
var _overlay: HudOverlay
var _info: Label
var _level_label: Label
var _messages: VBoxContainer
var _help: Label
var _fade: ColorRect
var _banner: Label
var _impact: ColorRect
var _impact_material: ShaderMaterial


func _ready() -> void:
	layer = 10
	_lens_layer = CanvasLayer.new()
	_lens_layer.layer = 5
	add_child(_lens_layer)
	var lens := ColorRect.new()
	lens.set_anchors_preset(Control.PRESET_FULL_RECT)
	lens.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var lens_material := ShaderMaterial.new()
	lens_material.shader = LENS_SHADER
	lens_material.set_shader_parameter("strength", LENS_STRENGTH)
	lens_material.set_shader_parameter("start", LENS_START)
	lens.material = lens_material
	_lens_layer.add_child(lens)
	var root := Control.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(root)

	_overlay = HudOverlay.new()
	root.add_child(_overlay)

	_height_bar = HeightBar.new()
	root.add_child(_height_bar)
	_anchor(_height_bar, 0.0, 1.0, 20.0, -400.0, 210.0, -30.0)

	_info = Label.new()
	_info.position = Vector2(24.0, 20.0)
	_info.add_theme_font_size_override("font_size", 16)
	_info.add_theme_color_override("font_color", Color.WHITE)
	_info.add_theme_color_override("font_outline_color", Color(0.0, 0.0, 0.0, 0.8))
	_info.add_theme_constant_override("outline_size", 5)
	root.add_child(_info)

	_level_label = Label.new()
	_level_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	_level_label.add_theme_font_size_override("font_size", 18)
	_level_label.add_theme_color_override("font_outline_color", Color(0.0, 0.0, 0.0, 0.8))
	_level_label.add_theme_constant_override("outline_size", 5)
	root.add_child(_level_label)
	_anchor(_level_label, 1.0, 0.0, -320.0, 20.0, -20.0, 50.0)

	_messages = VBoxContainer.new()
	_messages.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(_messages)
	_anchor(_messages, 0.5, 0.0, -220.0, 190.0, 220.0, 400.0)

	_help = Label.new()
	_help.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	_help.add_theme_font_size_override("font_size", 13)
	_help.add_theme_color_override("font_outline_color", Color(0.0, 0.0, 0.0, 0.85))
	_help.add_theme_constant_override("outline_size", 4)
	_help.text = "MOUSE  look / aim      LMB  missile      HOLD RMB  eye shield (mouse moves it)\nW  thrust toward mouse   S  brake   A/D  steer + strafe\nSHIFT  BOOST (earn it: grind, hits, kills)   SPACE  updraft   CTRL  heavy dive\nGRIND A WALL every ~30 s or W top speed fades\nQ  hammer   E  whip   Z / X  horizontal / vertical guard\nDUEL: WASD dodge   mouse = arc direction   LMB missile   RMB scatter\nF1  TUNING SLIDERS   TAB  loadout   H  help   K  skip train   R  restart"
	root.add_child(_help)
	_anchor(_help, 1.0, 0.0, -560.0, 56.0, -20.0, 230.0)

	_banner = Label.new()
	_banner.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_banner.add_theme_font_size_override("font_size", 42)
	_banner.add_theme_color_override("font_outline_color", Color(0.0, 0.0, 0.0, 0.9))
	_banner.add_theme_constant_override("outline_size", 8)
	root.add_child(_banner)
	_anchor(_banner, 0.5, 0.5, -300.0, -120.0, 300.0, -40.0)

	_fade = ColorRect.new()
	_fade.set_anchors_preset(Control.PRESET_FULL_RECT)
	_fade.color = Color(1.0, 0.85, 0.6, 0.0)
	_fade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(_fade)

	_impact = ColorRect.new()
	_impact.set_anchors_preset(Control.PRESET_FULL_RECT)
	_impact.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_impact_material = ShaderMaterial.new()
	_impact_material.shader = IMPACT_SHADER
	_impact.material = _impact_material
	_impact.visible = false
	root.add_child(_impact)


func _anchor(control: Control, anchor_x: float, anchor_y: float, left: float, top: float, right: float, bottom: float) -> void:
	control.anchor_left = anchor_x
	control.anchor_right = anchor_x
	control.anchor_top = anchor_y
	control.anchor_bottom = anchor_y
	control.offset_left = left
	control.offset_top = top
	control.offset_right = right
	control.offset_bottom = bottom


func bind_player(frisbee: FrisbeeController) -> void:
	player = frisbee
	_overlay.player = frisbee
	_height_bar.bind(frisbee.height_resource)
	frisbee.message.connect(show_message)


func _process(_delta: float) -> void:
	if player == null or not is_instance_valid(player):
		return
	var altitude := player.height_above_ground
	var altitude_text := "%d m" % int(altitude) if altitude < 900.0 else "---"
	_info.text = "ALT     %s\nFLIGHT  %s\nBALANCE %d%%\nMASS    %.1f%s" % [
		altitude_text,
		FrisbeeController.FlightState.keys()[player.flight_state].replace("_", " "),
		int(player.get_balance() * 100.0),
		player.dynamics.mass,
		"   BURNING" if player.is_burning() else "",
	]


func toggle_help() -> void:
	_help.visible = not _help.visible


func set_level_name(text: String) -> void:
	_level_label.text = text.to_upper()


func show_banner(text: String, color: Color, seconds := 2.2) -> void:
	_banner.text = text
	_banner.add_theme_color_override("font_color", color)
	_banner.modulate.a = 1.0
	var tween := create_tween()
	tween.tween_interval(seconds)
	tween.tween_property(_banner, "modulate:a", 0.0, 0.5)


func show_message(text: String, color: Color) -> void:
	var label := Label.new()
	label.text = text
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.add_theme_font_size_override("font_size", 22)
	label.add_theme_color_override("font_color", color)
	label.add_theme_color_override("font_outline_color", Color(0.0, 0.0, 0.0, 0.9))
	label.add_theme_constant_override("outline_size", 6)
	_messages.add_child(label)
	while _messages.get_child_count() > 5:
		var oldest := _messages.get_child(0)
		_messages.remove_child(oldest)
		oldest.queue_free()
	var tween := label.create_tween()
	tween.tween_interval(1.4)
	tween.tween_property(label, "modulate:a", 0.0, 0.6)
	tween.tween_callback(label.queue_free)


func fade(target_alpha: float, seconds: float) -> void:
	var tween := create_tween()
	tween.tween_property(_fade, "color:a", target_alpha, seconds)
	await tween.finished


func impact_frames(strength: float) -> void:
	_impact_material.set_shader_parameter("seed_value", randf() * 10.0)
	_impact_material.set_shader_parameter("amount", 1.0 if strength > 0.55 else 0.55)
	_impact.visible = true
	var hold := 0.05 + 0.04 * strength
	await get_tree().create_timer(hold, true, false, true).timeout
	_impact.visible = false
