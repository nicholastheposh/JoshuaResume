class_name PlayerInput
extends InputProvider

const EXTRA_ACTIONS := {
	"shield_horizontal": KEY_Z,
	"shield_vertical": KEY_X,
}

var _mouse_left_prev := false
var _mouse_right_prev := false


func _init() -> void:
	for action in EXTRA_ACTIONS:
		if not InputMap.has_action(action):
			InputMap.add_action(action)
			var event := InputEventKey.new()
			event.physical_keycode = EXTRA_ACTIONS[action]
			InputMap.action_add_event(action, event)


func read(frisbee: Node3D) -> FlightInput:
	var body := frisbee as FrisbeeController
	var dueling := body != null and body.duel_arena != null
	input.steer = Input.get_axis("move_left", "move_right")
	input.thrust = maxf(Input.get_axis("move_backward", "move_forward"), 0.0)
	input.brake = Input.get_axis("move_backward", "move_forward") < -0.1
	input.rise = Input.is_action_pressed("rise")
	input.heavy = Input.is_action_pressed("dive")
	input.boost = Input.is_action_pressed("boost")
	input.slam = Input.is_action_just_pressed("overhead_slam")
	input.whip = Input.is_action_just_pressed("side_whip")
	for slot in 4:
		input.cast[slot] = Input.is_action_just_pressed("spell_%d" % (slot + 1))
	if Input.is_action_just_pressed("shield_horizontal"):
		input.guard = 0
	elif Input.is_action_just_pressed("shield_vertical"):
		input.guard = 1
	if dueling:
		var dodge_x := int(Input.is_action_just_pressed("move_right")) - int(Input.is_action_just_pressed("move_left"))
		var dodge_y := int(Input.is_action_just_pressed("move_forward")) - int(Input.is_action_just_pressed("move_backward"))
		input.dodge = Vector2(dodge_x, dodge_y)
	var left := Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT) and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED
	var right := Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT) and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED
	if left and not _mouse_left_prev:
		input.cast[1] = true
	if dueling:
		if right and not _mouse_right_prev:
			input.cast[2] = true
	else:
		input.shield_hold = right
	_mouse_left_prev = left
	_mouse_right_prev = right
	var camera := get_viewport().get_camera_3d()
	if camera != null:
		var far_point := camera.global_position - camera.global_basis.z * 300.0
		input.aim = (far_point - frisbee.global_position).normalized()
	return input
