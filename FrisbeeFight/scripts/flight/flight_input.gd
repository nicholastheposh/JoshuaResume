class_name FlightInput
extends RefCounted

var steer := 0.0
var pitch := 0.0
var thrust := 0.0
var brake := false
var rise := false
var heavy := false
var boost := false
var slam := false
var whip := false
var aim := Vector3.ZERO
var dodge := Vector2.ZERO
var guard := -1
var shield_hold := false
var cast: Array[bool] = [false, false, false, false]


func reset() -> void:
	steer = 0.0
	pitch = 0.0
	thrust = 0.0
	brake = false
	rise = false
	heavy = false
	boost = false
	slam = false
	whip = false
	aim = Vector3.ZERO
	dodge = Vector2.ZERO
	guard = -1
	shield_hold = false
	for index in cast.size():
		cast[index] = false
