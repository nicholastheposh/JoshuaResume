class_name Autopilot
extends InputProvider

# Scripted pilot used for benches and demo captures. It follows the canyon's
# racing line, hugging the outside of each bend so the disc rides the walls.

var path: CanyonPath
var ride_walls := true
var boost_enabled := false
var tier := 0
var hint := 0


func read(frisbee: Node3D) -> FlightInput:
	input.reset()
	var body := frisbee as FrisbeeController
	hint = path.locate(body.global_position, hint)
	var ahead := mini(hint + 14 + int(body.velocity.length() / 14.0), path.count - 1)
	var line := path.racing_line_offset(ahead, tier) if ride_walls else 0.0
	var target := path.floor_point(ahead, line) + path.ups[ahead] * (18.0 if ride_walls else 14.0)
	var to_target := target - body.global_position
	var yaw_basis := Basis(Vector3.UP, body.dynamics.yaw)
	var local := yaw_basis.inverse() * to_target
	input.steer = clampf(atan2(local.x, -local.z) * 2.0, -1.0, 1.0)
	var speed := maxf(body.velocity.length(), 10.0)
	var path_pitch := asin(clampf(body.velocity.y / speed, -1.0, 1.0))
	var wanted := clampf(to_target.y / maxf(Vector2(to_target.x, to_target.z).length(), 1.0), -0.6, 0.6)
	input.pitch = clampf((wanted - path_pitch) * 2.5, -1.0, 1.0)
	input.heavy = true
	input.boost = boost_enabled and body.height_resource.stamina > 20.0
	return input
