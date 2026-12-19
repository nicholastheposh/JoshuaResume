class_name BoostRing
extends Area3D

# A speed ring. Flying through it adds a forward impulse. Rings are chained along
# the outside of each bend to pull the player up the banked wall.

@export var strength := 42.0

var _mesh_root: Node3D
var _used := false


func _ready() -> void:
	collision_layer = 4
	collision_mask = 2
	monitoring = true
	monitorable = false
	var shape := CollisionShape3D.new()
	var sphere := SphereShape3D.new()
	sphere.radius = 9.5
	shape.shape = sphere
	add_child(shape)
	_mesh_root = Node3D.new()
	add_child(_mesh_root)
	var torus := TorusMesh.new()
	torus.inner_radius = 7.2
	torus.outer_radius = 8.2
	torus.rings = 36
	torus.ring_segments = 8
	var ring := MeshInstance3D.new()
	ring.mesh = torus
	ring.rotation_degrees = Vector3(90.0, 0.0, 0.0)
	ring.material_override = Build.glow(Color(0.35, 1.0, 0.9), 2.4)
	_mesh_root.add_child(ring)
	var disc := CylinderMesh.new()
	disc.top_radius = 7.2
	disc.bottom_radius = 7.2
	disc.height = 0.05
	var film := MeshInstance3D.new()
	film.mesh = disc
	film.rotation_degrees = Vector3(90.0, 0.0, 0.0)
	film.material_override = Build.glow(Color(0.4, 1.0, 1.0), 1.2, 0.1, true)
	_mesh_root.add_child(film)
	body_entered.connect(_on_body_entered)


func _process(delta: float) -> void:
	_mesh_root.rotate_object_local(Vector3.FORWARD, delta * 1.4)
	_mesh_root.scale = _mesh_root.scale.lerp(Vector3.ONE, minf(delta * 5.0, 1.0))


func _on_body_entered(body: Node3D) -> void:
	var frisbee := body as FrisbeeController
	if frisbee == null or not frisbee.is_player:
		return
	frisbee.boost_impulse(strength)
	_mesh_root.scale = Vector3.ONE * 1.5
	Fx.burst(get_parent(), global_position, Color(0.4, 1.0, 0.9), 1.2, 24, 14.0)
