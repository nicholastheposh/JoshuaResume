extends SceneTree

# Renders real frames (needs a display): chase view, tornado duel, melee effects.


func _initialize() -> void:
	call_deferred("_run")


func _save(name: String) -> void:
	await process_frame
	await process_frame
	var image := root.get_texture().get_image()
	image.save_png("C:/Users/beder/.copilot/session-state/2b5bb92d-7f4b-4e68-a16d-e2468688d6c6/files/shots/%s.png" % name)


func _run() -> void:
	var game: GameFlow = load("res://scenes/main.tscn").instantiate()
	root.add_child(game)
	await physics_frame
	game._on_launch_requested()
	for index in 140:
		await physics_frame
	await _save("chase")
	var player := game.player
	var foe := game.enemies[0]
	var forward := player.get_forward()
	foe.relaunch(Transform3D(Basis.looking_at(-forward, Vector3.UP), player.global_position + forward * 110.0), player.velocity, false)
	foe.height_resource.damage(12.0)
	player.duel_cooldown = 0.0
	for index in 150:
		await physics_frame
	await _save("duel1")
	player.spell_caster.cast_slot(1)
	for index in 140:
		await physics_frame
	await _save("duel_missile")
	var arena := game._arena
	if arena != null:
		arena.radius = 9.0
		arena.angle_foe = arena.angle_player + 0.4
		arena.omega_foe = arena.omega_player
		for index in 8:
			await physics_frame
		player.melee.cooldown_left = 0.0
		player.melee.attack(MeleeCombat.AttackKind.OVERHEAD_SLAM)
		for index in 6:
			await physics_frame
		await _save("hammer")
		player.melee.cooldown_left = 0.0
		for index in 20:
			await physics_frame
		player.melee.attack(MeleeCombat.AttackKind.SIDE_WHIP)
		for index in 5:
			await physics_frame
		await _save("whip")
	print("arena=", arena != null)
	quit()
