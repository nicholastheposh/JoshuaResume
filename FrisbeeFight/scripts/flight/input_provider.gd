class_name InputProvider
extends Node

var input := FlightInput.new()


func read(_frisbee: Node3D) -> FlightInput:
	input.reset()
	return input
