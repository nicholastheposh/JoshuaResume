class_name HeightResource
extends Resource

signal resource_changed(total: float, health: float, stamina: float)
signal depleted

@export var max_health := 50.0
@export var max_stamina := 50.0
@export var stamina_regeneration := 8.0
@export var emergency_cost := 20.0

var health := 50.0
var stamina := 50.0
var _depleted := false


func _initialize() -> void:
	health = max_health
	stamina = max_stamina
	_depleted = false
	_emit_changed()


func get_total() -> float:
	return health + stamina


func get_ratio() -> float:
	return get_total() / (max_health + max_stamina)


func spend(amount: float) -> bool:
	if amount <= 0.0:
		return true
	var from_stamina := minf(stamina, amount)
	stamina -= from_stamina
	var overdraw := amount - from_stamina
	health = maxf(health - overdraw, 0.0)
	_emit_changed()
	return overdraw <= 0.0


func damage(amount: float) -> void:
	health = maxf(health - maxf(amount, 0.0), 0.0)
	_emit_changed()


func siphon(amount: float) -> float:
	var before := get_total()
	var from_stamina := minf(stamina, amount)
	stamina -= from_stamina
	health = maxf(health - (amount - from_stamina) * 0.5, 0.0)
	_emit_changed()
	return before - get_total()


func gain(amount: float) -> void:
	var remaining := maxf(amount, 0.0)
	var health_gap := max_health - health
	var to_health := minf(health_gap, remaining)
	health += to_health
	remaining -= to_health
	stamina = minf(max_stamina, stamina + remaining)
	if health > 0.0:
		_depleted = false
	_emit_changed()


func regenerate(delta: float, multiplier := 1.0) -> void:
	if stamina >= max_stamina:
		return
	stamina = minf(max_stamina, stamina + stamina_regeneration * multiplier * delta)
	_emit_changed()


func can_emergency_recover() -> bool:
	return health > 0.0 and get_total() >= emergency_cost


func trigger_emergency_recovery() -> bool:
	if not can_emergency_recover():
		return false
	spend(emergency_cost)
	return true


func _emit_changed() -> void:
	resource_changed.emit(get_total(), health, stamina)
	if health <= 0.0 and not _depleted:
		_depleted = true
		depleted.emit()
