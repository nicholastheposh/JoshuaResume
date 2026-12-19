class_name ForceVolume
extends Area3D

enum ForceKind { UPDRAFT, SKY_CURRENT, DOWNDRAFT, ATTRACT }

@export var force_kind := ForceKind.UPDRAFT
@export var force_direction := Vector3.FORWARD
@export var strength := 24.0
@export var radius := 0.0
@export var height := 0.0
@export var lifetime := 0.0

var excluded: Node
var _age := 0.0


func _ready() -> void:
	collision_layer = 4
	collision_mask = 2
	monitoring = true
	monitorable = false


func _physics_process(delta: float) -> void:
	if not monitoring:
		return
	var fade := 1.0
	if lifetime > 0.0:
		_age += delta
		if _age >= lifetime:
			queue_free()
			return
		fade = clampf(minf(_age / 1.0, (lifetime - _age) / 2.0), 0.0, 1.0)
	for body in get_overlapping_bodies():
		if body == excluded or not body.has_method("add_environmental_acceleration"):
			continue
		var target := body as Node3D
		var local := to_local(target.global_position)
		var accel := Vector3.ZERO
		if force_kind == ForceKind.UPDRAFT or force_kind == ForceKind.DOWNDRAFT:
			var falloff := 1.0
			if radius > 0.0:
				var radial := Vector2(local.x, local.z).length() / radius
				falloff = clampf(1.15 - 0.55 * radial * radial, 0.35, 1.0)
			if height > 0.0:
				var along := (local.y + height * 0.5) / height
				var far_fraction := (1.0 - along) if force_kind == ForceKind.UPDRAFT else along
				falloff *= clampf(far_fraction / 0.2, 0.0, 1.0)
			var vertical := Vector3.UP if force_kind == ForceKind.UPDRAFT else Vector3.DOWN
			accel = vertical * strength * falloff
		elif force_kind == ForceKind.SKY_CURRENT:
			var direction := (global_transform.basis * force_direction).normalized()
			accel = direction * strength
			var lateral := local - local.project(force_direction.normalized())
			accel -= global_transform.basis * lateral * 0.5
		else:
			var to_center := global_position - target.global_position
			var distance := maxf(to_center.length(), 0.5)
			accel = to_center / distance * strength * clampf(1.4 - distance / maxf(radius, 1.0), 0.15, 1.0)
		body.add_environmental_acceleration(accel * fade)
