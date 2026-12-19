class_name SpellDefinition
extends Resource

enum Kind { AREA, MISSILE, BULLET, SHOTGUN, DEFENSE }
enum DefenseKind { NONE, SLIPSTREAM, AEGIS }

@export var display_name := "Spell"
@export var slot_label := "OFFENSE"
@export var kind := Kind.MISSILE
@export var element: StringName = &"missile"
@export var counters: Array[StringName] = []
@export var cost := 12.0
@export var cooldown := 3.0
@export var cast_time := 0.1
@export var damage := 10.0
@export var impulse := 10.0
@export var speed := 60.0
@export var max_speed := 60.0
@export var lifetime := 4.0
@export var radius := 20.0
@export var duration := 10.0
@export var homing_rate := 0.0
@export var pellets := 1
@export var spread_degrees := 0.0
@export var burst_count := 1
@export var burst_interval := 0.08
@export var steal_height := 0.0
@export var ignites := false
@export var defense_kind := DefenseKind.NONE
@export var speed_burst := 0.0
@export var projectile_radius := 0.25
@export var color := Color.WHITE
