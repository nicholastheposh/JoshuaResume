class_name Spinner
extends Node3D

@export var axis := Vector3.UP
@export var speed := 3.0


func _process(delta: float) -> void:
	rotate_object_local(axis.normalized(), speed * delta)
