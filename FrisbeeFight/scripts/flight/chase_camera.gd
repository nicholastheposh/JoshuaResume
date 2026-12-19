class_name ChaseCamera
extends Camera3D

@export var target: FrisbeeController
@export var distance := 7.5
@export var height := 2.3
@export var base_fov := 74.0
@export var mouse_sensitivity := 0.0024
@export var recenter_delay := 3.0
@export var recenter_speed := 1.4

var look_yaw := 0.0
var look_pitch := 0.0
var invert_y := false

var _direction := Vector3.FORWARD
var _smoothed_position := Vector3.ZERO
var _initialized := false
var _shake_time := 0.0
var _idle := 0.0
var _punch := 0.0
var _roll := 0.0


func _ready() -> void:
	top_level = true
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	current = true
	near = 0.3
	far = 7000.0


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("invert_pitch"):
		invert_y = not invert_y
	if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		var motion := event as InputEventMouseMotion
		if target != null and target.duel_arena != null:
			target.duel_arena.add_mouse(motion.relative)
			return
		if target != null and target.eye_shield != null and target.eye_shield.active:
			target.eye_shield.add_mouse(motion.relative * (-1.0 if invert_y else 1.0))
			_idle = 0.0
			return
		look_yaw -= motion.relative.x * mouse_sensitivity
		look_pitch = clampf(look_pitch - motion.relative.y * mouse_sensitivity * (-1.0 if invert_y else 1.0), -1.2, 1.2)
		_idle = 0.0


func punch(amount: float) -> void:
	_punch = maxf(_punch, amount)


func recenter() -> void:
	look_yaw = 0.0
	look_pitch = 0.0


func snap() -> void:
	_initialized = false
	recenter()


func _process(delta: float) -> void:
	if target == null or not is_instance_valid(target):
		return
	distance = Tuning.v("cam.distance")
	height = Tuning.v("cam.height")
	base_fov = Tuning.v("cam.fov")
	mouse_sensitivity = Tuning.v("cam.sensitivity")
	_idle += delta
	if target.duel_arena != null:
		_update_duel_camera(delta)
		return
	if target.eye_shield != null and target.eye_shield.active:
		_idle = 0.0
	if _idle > recenter_delay and target.duel_target == null:
		look_yaw = move_toward(look_yaw, 0.0, recenter_speed * delta)
		look_pitch = move_toward(look_pitch, 0.0, recenter_speed * delta)
	_punch = move_toward(_punch, 0.0, delta * 3.0)

	var tf := target.get_global_transform_interpolated()
	var position := tf.origin
	var heading := -tf.basis.z
	var speed := target.velocity.length()
	var wanted := heading
	if speed > 12.0:
		wanted = (heading * 0.35 + target.velocity.normalized() * 0.65).normalized()
	if target.duel_target != null and target.duel_blend > 0.01:
		var to_foe := (target.duel_target.global_position - position).normalized()
		wanted = wanted.slerp(to_foe, 0.55 * target.duel_blend).normalized()
	wanted.y = clampf(wanted.y, -0.85, 0.85)
	wanted = wanted.normalized()
	if not _initialized:
		_direction = wanted
		_smoothed_position = position
		_initialized = true
	_direction = _direction.slerp(wanted, 1.0 - exp(-4.0 * delta)).normalized()
	var follow := 1.0 - exp(-24.0 * delta)
	_smoothed_position = _smoothed_position.lerp(position, follow)

	var view := _direction.rotated(Vector3.UP, look_yaw)
	var view_right := view.cross(Vector3.UP)
	if view_right.length() < 0.01:
		view_right = Vector3.RIGHT
	view = view.rotated(view_right.normalized(), look_pitch).normalized()

	var pull_back := distance + speed * 0.018 + target.ride_charge * 2.0
	var lift := height + clampf(-target.velocity.y * 0.02, -1.0, 2.5)
	var wanted_position := _smoothed_position - view * pull_back + Vector3.UP * lift
	var space := get_world_3d().direct_space_state
	var hit := space.intersect_ray(PhysicsRayQueryParameters3D.create(_smoothed_position, wanted_position, 1))
	if not hit.is_empty():
		wanted_position = hit.position + hit.normal * 0.5

	var shake := Vector3.ZERO
	if target.shake_amount > 0.01:
		_shake_time += delta * 60.0
		shake = Vector3(sin(_shake_time * 1.7), cos(_shake_time * 2.3), sin(_shake_time * 3.1)) * target.shake_amount * 0.4
	global_position = wanted_position + shake

	_roll = lerpf(_roll, target.dynamics.roll * 0.3 + target.ride_roll * 0.18, 1.0 - exp(-5.0 * delta))
	var up_vector := Vector3.UP.rotated(view, _roll)
	var look_point := position + view * 10.0 + Vector3.UP * 3.4
	if global_position.distance_to(look_point) > 0.1:
		look_at(look_point, up_vector)
	var speed_fov := clampf(speed - 30.0, 0.0, 330.0) * 0.2
	var boost_fov := 9.0 if target.boosting else 0.0
	fov = lerpf(fov, base_fov + speed_fov + boost_fov + _punch * 14.0, 1.0 - exp(-4.5 * delta))


func _update_duel_camera(delta: float) -> void:
	var arena := target.duel_arena
	var smoothing := 1.0 - exp(-5.0 * delta / maxf(Engine.time_scale, 0.1))
	var radial := target.global_position - arena.center
	radial.y = 0.0
	radial = radial.normalized() if radial.length() > 0.5 else Vector3.BACK
	var wanted := target.global_position + radial * 15.0 + Vector3.UP * 7.0
	global_position = global_position.lerp(wanted, smoothing)
	var focus := arena.midpoint() + Vector3.UP * 1.5
	if global_position.distance_to(focus) > 0.1:
		look_at(focus, Vector3.UP)
	fov = lerpf(fov, 64.0, smoothing)
