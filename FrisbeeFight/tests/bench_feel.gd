extends SceneTree

# Feel bench: prints speed metrics for the pure flight model.


func _initialize() -> void:
	_glide_level()
	_dive(false)
	_dive(true)
	_boost()
	_strafe(26.0)
	_strafe(120.0)
	_pull_up()
	quit()


func _make(speed: float, pitch_deg := 0.0) -> FlightDynamics:
	var model := FlightDynamics.new()
	var direction := Vector3(0.0, sin(deg_to_rad(pitch_deg)), -cos(deg_to_rad(pitch_deg)))
	model.velocity = direction * speed
	model.face_direction(direction)
	return model


func _run(model: FlightDynamics, input: FlightInput, seconds: float, boosting := false) -> Vector3:
	var position := Vector3.ZERO
	var t := 0.0
	while t < seconds:
		model.step(input, 1.0 / 60.0, Vector3.ZERO, 1000.0, false, boosting)
		position += model.velocity / 60.0
		t += 1.0 / 60.0
	return position


func _glide_level() -> void:
	var model := _make(40.0)
	var p := _run(model, FlightInput.new(), 15.0)
	print("GLIDE 15s from 40: speed=%.1f drop=%.1f forward=%.1f" % [model.velocity.length(), -p.y, -p.z])


func _dive(heavy: bool) -> void:
	var model := _make(50.0, -40.0)
	var input := FlightInput.new()
	input.heavy = heavy
	var p := _run(model, input, 8.0)
	print("DIVE -40deg heavy=%s 8s: speed=%.1f drop=%.1f" % [heavy, model.velocity.length(), -p.y])


func _boost() -> void:
	var model := _make(50.0)
	var p := _run(model, FlightInput.new(), 5.0, true)
	print("BOOST 5s from 50: speed=%.1f dist=%.1f" % [model.velocity.length(), -p.z])


func _strafe(speed: float) -> void:
	var model := _make(speed)
	var input := FlightInput.new()
	input.steer = -1.0
	var p := _run(model, input, 1.5)
	var vel_heading := rad_to_deg(atan2(-model.velocity.x, -model.velocity.z))
	print("STRAFE v=%.0f 1.5s: lateral=%.1f yaw=%.1f vel_heading=%.1f speed=%.1f" % [speed, p.x, rad_to_deg(model.yaw), vel_heading, model.velocity.length()])


func _pull_up() -> void:
	var model := _make(160.0, -10.0)
	var input := FlightInput.new()
	input.pitch = 1.0
	var p := _run(model, input, 2.0)
	input.pitch = 0.0
	p += _run(model, input, 3.0)
	print("PULL-UP from 160: speed=%.1f climbed=%.1f vy=%.1f" % [model.velocity.length(), p.y, model.velocity.y])
