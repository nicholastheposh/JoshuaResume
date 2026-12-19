extends SceneTree

# Autopilot bench: flies the canyon with scripted inputs and reports feel metrics.

var game: GameFlow
var autopilot: Autopilot


func _initialize() -> void:
	call_deferred("_run")


func _run() -> void:
	OS.set_environment("X", "1")
	game = load("res://scenes/main.tscn").instantiate()
	root.add_child(game)
	await physics_frame
	game._on_launch_requested()
	for index in 40:
		await physics_frame
	await _fly("TIER-0", true, false, 1500, 0)
	await _fly("TIER-2", true, false, 1500, 2)
	await _fly("CENTRE-LINE", false, false, 1500, 0)
	game.queue_free()
	quit()


func _fly(label: String, ride: bool, boost: bool, frames: int, tier := 0) -> void:
	var canyon := game.level as CanyonLevel
	var player := game.player
	player.height_resource._initialize()
	player.relaunch(canyon.spawn_transform, canyon.spawn_velocity)
	player.set_size_scale(1.0)
	autopilot = Autopilot.new()
	autopilot.path = canyon.path
	autopilot.ride_walls = ride
	autopilot.boost_enabled = boost
	autopilot.tier = tier
	player.input_provider.queue_free()
	player.input_provider = autopilot
	player.add_child(autopilot)
	var riding_frames := 0
	var peak := 0.0
	var damage_before := 100.0 - player.height_resource.get_total()
	var charge_peak := 0.0
	for frame in frames:
		await physics_frame
		if player.riding:
			riding_frames += 1
		peak = maxf(peak, player.velocity.length())
		charge_peak = maxf(charge_peak, player.ride_charge)
		if frame % 300 == 0:
			var index := canyon.path.locate(player.global_position, autopilot.hint)
			print("  %s t=%.1fs speed=%.0f idx=%d u=%.0f ride=%s charge=%.2f total=%.0f" % [label, frame / 60.0, player.velocity.length(), index, canyon.path.lateral_offset(player.global_position, index), player.riding, player.ride_charge, player.height_resource.get_total()])
		if player.is_destroyed:
			print("  DESTROYED at frame ", frame)
			break
	var final_index := canyon.path.locate(player.global_position, autopilot.hint)
	print("%s: reached idx=%d of %d  peak=%.0f m/s  riding=%.0f%%  charge_peak=%.2f  height_lost=%.0f" % [label, final_index, canyon.path.count, peak, 100.0 * riding_frames / frames, charge_peak, damage_before + 100.0 - player.height_resource.get_total()])
