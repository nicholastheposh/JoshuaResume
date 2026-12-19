class_name FlightDynamics
extends RefCounted

# Glider model tuned for speed. With no pitch input the disc trims its angle of
# attack so lift just balances gravity at the current speed (constant load), so
# speed never balloons into lift. Gravity along the flight path is the engine;
# dives, heavy mass, boost and surface riding are what build real velocity.

var gravity := 18.0
var base_mass := 1.0
var heavy_mass := 2.2
var heavy_gravity_scale := 1.12
var mass_response := 3.0

var camber_lift := 0.38
var lift_slope := 3.6
var negative_slope_factor := 0.55
var stall_aoa := 0.42
var lift_coefficient := 0.0415
var max_load := 5.0
var pitch_command_aoa := 0.34
var pitch_follow := 3.6
var trim_load := 0.985
var forward_drag := 0.00028
var side_drag := 0.006
var vertical_drag := 0.006
var induced_ratio := 0.05

var yaw_rate := 0.85
var max_bank := 0.7
var roll_response := 5.0
var strafe_base := 6.0
var strafe_per_speed := 0.15
var stall_speed := 14.0
var rise_accel := 34.0
var rise_forward_push := 6.0
var boost_accel := 62.0
var thrust_accel := 12.0
var thrust_speed_cap := 100000.0
var thrust_turn_rate := 1.6
var thrust_vector_rate := 0.75
var thrust_lateral_limit := 28.0
var brake_decel := 30.0
var assist_speed := 0.0
var assist_accel := 8.0
var maximum_speed := 190.0
var ground_effect_height := 6.0

var yaw := 0.0
var pitch := 0.0
var roll := 0.0
var velocity := Vector3.ZERO
var mass := 1.0

var drag_scale := 1.0
var control_scale := 1.0
var lift_scale := 1.0

var angle_of_attack := 0.0
var lift_coefficient_now := 0.0
var stalled := false
var heavy_blend := 0.0
var slip := 0.0


func get_basis() -> Basis:
	return Basis.from_euler(Vector3(pitch, yaw, roll))


func get_forward() -> Vector3:
	return -get_basis().z


func face_direction(direction: Vector3) -> void:
	var flat := Vector3(direction.x, 0.0, direction.z)
	if flat.length() > 0.001:
		yaw = atan2(-flat.x, -flat.z)
	pitch = asin(clampf(direction.normalized().y, -1.0, 1.0))
	roll = 0.0


func step(input: FlightInput, delta: float, external_accel := Vector3.ZERO, height_above_ground := 1000.0, powered_rise := false, boosting := false) -> void:
	var dt := minf(delta, 0.05)
	var speed := velocity.length()
	var low_speed := clampf(0.35 + speed / 18.0, 0.35, 1.0)
	var high_speed := 40.0 / (40.0 + speed * 0.55)
	var authority := control_scale * low_speed

	var target_mass := heavy_mass if input.heavy else base_mass
	mass = lerpf(mass, target_mass, 1.0 - exp(-mass_response * dt))
	var agility := 1.0 / sqrt(mass)
	heavy_blend = clampf((mass - base_mass) / maxf(heavy_mass - base_mass, 0.001), 0.0, 1.0)
	var effective_gravity := gravity * lerpf(1.0, heavy_gravity_scale, heavy_blend)

	yaw -= input.steer * yaw_rate * authority * agility * high_speed * dt

	var thrusting := input.thrust > 0.01 and input.aim.length() > 0.5
	var aim_direction := input.aim.normalized() if input.aim.length() > 0.5 else get_forward()
	if thrusting:
		var aim_yaw := atan2(-aim_direction.x, -aim_direction.z)
		yaw = lerp_angle(yaw, aim_yaw, minf(thrust_turn_rate * authority * agility * dt, 1.0))

	var path_pitch := pitch
	if speed > 2.0:
		path_pitch = asin(clampf(velocity.y / speed, -1.0, 1.0))
	var required_lift := trim_load * effective_gravity * mass * cos(path_pitch)
	var dynamic_lift := maxf(lift_coefficient * speed * speed * lift_scale, 1.0)
	var trim_aoa := 0.0
	for iteration in 3:
		var needed_cl := (required_lift - vertical_drag * speed * speed * sin(trim_aoa) * drag_scale) / dynamic_lift
		var trim_slope := lift_slope if needed_cl >= camber_lift else lift_slope * negative_slope_factor
		trim_aoa = clampf((needed_cl - camber_lift) / trim_slope, -0.4, stall_aoa * 0.95)
	var commanded_aoa := trim_aoa
	if not powered_rise:
		commanded_aoa += input.pitch * pitch_command_aoa
	var target_pitch := commanded_aoa if powered_rise else clampf(path_pitch, -1.25, 1.25) + commanded_aoa
	if thrusting and not powered_rise:
		target_pitch = clampf(asin(aim_direction.y), -1.25, 1.25)
	pitch = move_toward(pitch, target_pitch, pitch_follow * authority * agility * dt)
	if speed < stall_speed:
		pitch -= (1.0 - speed / stall_speed) * 1.1 * dt
	pitch = clampf(pitch, -1.45, 1.45)
	roll = lerpf(roll, -input.steer * max_bank * clampf(authority, 0.4, 1.0), 1.0 - exp(-roll_response * dt))

	var basis := get_basis()
	var local_velocity := basis.inverse() * velocity
	var forward_speed := -local_velocity.z
	var dynamic_pressure := forward_speed * forward_speed if forward_speed > 0.0 else 0.0
	var cl := 0.0
	angle_of_attack = 0.0
	stalled = speed < stall_speed
	if forward_speed > 0.5:
		angle_of_attack = atan2(-local_velocity.y, forward_speed)
		var clamped_aoa := clampf(angle_of_attack, -stall_aoa, stall_aoa)
		var slope := lift_slope if clamped_aoa > 0.0 else lift_slope * negative_slope_factor
		cl = camber_lift + slope * clamped_aoa
		var excess := maxf(angle_of_attack - stall_aoa, 0.0)
		if excess > 0.0:
			cl *= clampf(1.0 - excess / 0.6, 0.25, 1.0)
			stalled = true
		cl = maxf(cl, -0.3)
	lift_coefficient_now = cl
	slip = absf(local_velocity.x) / maxf(speed, 1.0)

	var ground_effect := 1.0 + 0.35 * clampf(1.0 - height_above_ground / ground_effect_height, 0.0, 1.0)
	var lift_accel := cl * lift_coefficient * dynamic_pressure * lift_scale * ground_effect / mass
	var load_limit := effective_gravity * max_load
	lift_accel = clampf(lift_accel, -load_limit, load_limit)
	var aero := Vector3(0.0, lift_accel * mass, 0.0)
	aero += Vector3(
		-side_drag * local_velocity.x * speed,
		-vertical_drag * local_velocity.y * speed,
		-forward_drag * local_velocity.z * speed
	) * drag_scale
	aero.z += induced_ratio * absf(lift_accel) * mass * drag_scale
	var acceleration := basis * aero / mass

	var yaw_basis := Basis(Vector3.UP, yaw)
	acceleration += yaw_basis * Vector3.RIGHT * input.steer * (strafe_base + strafe_per_speed * speed) * authority * agility
	acceleration += Vector3.DOWN * effective_gravity
	if powered_rise:
		acceleration += Vector3.UP * rise_accel + yaw_basis * Vector3.FORWARD * rise_forward_push
	if boosting:
		var boost_direction := get_forward()
		if input.aim.length() > 0.5 and input.aim.normalized().dot(boost_direction) > 0.2:
			boost_direction = (boost_direction * 0.4 + aim_direction * 0.6).normalized()
		acceleration += boost_direction * boost_accel / sqrt(mass)
	if thrusting:
		var thrust_room := clampf((thrust_speed_cap - speed) / 12.0, 0.0, 1.0)
		acceleration += aim_direction * thrust_accel * input.thrust * thrust_room / sqrt(mass)
	if input.brake and speed > 8.0:
		acceleration -= velocity / speed * brake_decel
	if assist_speed > 0.0 and forward_speed < assist_speed:
		acceleration += get_forward() * assist_accel
	acceleration += external_accel

	velocity += acceleration * dt
	if thrusting:
		var current_speed := velocity.length()
		if current_speed > 5.0:
			var current_direction := velocity / current_speed
			var angle := current_direction.angle_to(aim_direction)
			if angle > 0.001:
				var rate := minf(thrust_vector_rate, thrust_lateral_limit / current_speed) * input.thrust * authority
				var axis := current_direction.cross(aim_direction)
				if axis.length() > 0.0001:
					velocity = velocity.rotated(axis.normalized(), minf(angle, rate * dt))
	velocity = velocity.limit_length(maximum_speed)
