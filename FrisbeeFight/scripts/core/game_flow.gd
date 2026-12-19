class_name GameFlow
extends Node

var player: FrisbeeController
var camera: ChaseCamera
var hud: GameHud
var level: Node3D
var enemies: Array[FrisbeeController] = []

var _loadout_index := 0
var _transitioning := false
var _loadouts: Array = []
var _loadout_names := ["STORM DUELIST", "RADIANT HUNTER"]
var _stop_token := 0
var _base_time_scale := 1.0
var _arena: DuelArena
var _tuning_panel: TuningPanel
var _pause_menu: PauseMenu


func _ready() -> void:
	add_to_group("game_flow")
	Tuning.load_saved()
	_tuning_panel = TuningPanel.new()
	add_child(_tuning_panel)
	_pause_menu = PauseMenu.new()
	add_child(_pause_menu)
	_pause_menu.tuning_requested.connect(_tuning_panel.toggle)
	_pause_menu.restart_requested.connect(func(): get_tree().reload_current_scene())
	_loadouts = [SpellLibrary.storm_duelist(), SpellLibrary.radiant_hunter()]
	hud = GameHud.new()
	add_child(hud)
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	var args := OS.get_cmdline_user_args()
	if "--canyon" in args:
		_start_canyon_directly()
	else:
		_start_train()


func _exit_tree() -> void:
	Engine.time_scale = 1.0
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE


func _physics_process(_delta: float) -> void:
	if player == null or _arena != null or _transitioning or not level is CanyonLevel:
		return
	if player.is_destroyed or player.duel_target == null or player.duel_cooldown > 0.0:
		return
	var foe := player.duel_target
	if foe.is_destroyed or foe.duel_arena != null:
		return
	_start_duel(foe)


func _start_duel(foe: FrisbeeController) -> void:
	_arena = DuelArena.new()
	_arena.name = "DuelArena"
	add_child(_arena)
	_arena.setup(player, foe, level)
	_arena.finished.connect(_on_duel_finished)
	_base_time_scale = DuelArena.TIME_SCALE
	Engine.time_scale = _base_time_scale
	hud.show_banner("DUEL", Color(0.75, 0.92, 1.0), 1.8)


func _on_duel_finished(winner: FrisbeeController) -> void:
	_arena = null
	_base_time_scale = 1.0
	Engine.time_scale = 1.0
	if camera != null:
		camera.snap()
	if winner == player:
		hud.show_banner("DUEL WON", Color(1.0, 0.9, 0.5), 2.0)
	elif winner != null:
		hud.show_banner("DUEL LOST", Color(1.0, 0.4, 0.35), 2.0)


func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	elif what == NOTIFICATION_APPLICATION_FOCUS_IN:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_F1:
		_tuning_panel.toggle()
		return
	if event.is_action_pressed("ui_cancel"):
		if _tuning_panel.visible:
			_tuning_panel.close()
		else:
			_pause_menu.open()
	elif event.is_action_pressed("restart"):
		get_tree().reload_current_scene()
	elif event.is_action_pressed("toggle_help"):
		hud.toggle_help()
	elif event.is_action_pressed("swap_loadout") and player != null:
		_loadout_index = (_loadout_index + 1) % _loadouts.size()
		player.spell_caster.set_loadout(_loadouts[_loadout_index])
		hud.show_message("LOADOUT: %s" % _loadout_names[_loadout_index], Color(1.0, 0.95, 0.6))
	elif event.is_action_pressed("skip_train") and level is TrainLevel and not _transitioning:
		_on_launch_requested()
	elif event is InputEventKey and event.pressed and event.keycode == KEY_V and camera != null:
		camera.recenter()
	elif event is InputEventMouseButton and event.pressed and Input.mouse_mode != Input.MOUSE_MODE_CAPTURED:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED


func _make_player() -> void:
	player = FrisbeeController.new()
	player.name = "Player"
	player.is_player = true
	player.display_name = "You"
	player.team = 0
	player.body_color = Color(0.96, 0.36, 0.14)
	add_child(player)
	camera = ChaseCamera.new()
	camera.target = player
	player.add_child(camera)
	player.destroyed.connect(_on_player_destroyed)
	player.style_hit.connect(_on_style_hit)
	hud.bind_player(player)
	_loadout_index = 0
	player.spell_caster.set_loadout(_loadouts[0])


func _start_train() -> void:
	var train := TrainLevel.new()
	train.name = "Level"
	level = train
	add_child(train)
	_make_player()
	train.configure_player(player)
	player.relaunch(train.spawn_transform, train.spawn_velocity, false)
	train.launch_requested.connect(_on_launch_requested)
	hud.set_level_name(train.level_name)
	hud.show_banner("THE TRAIN HEIST", Color(1.0, 0.85, 0.5), 2.8)
	hud.show_message("Reach the engine fire at the front", Color(1.0, 0.95, 0.8))


func _start_canyon_directly() -> void:
	var canyon := CanyonLevel.new()
	canyon.name = "Level"
	level = canyon
	add_child(canyon)
	_make_player()
	player.relaunch(canyon.spawn_transform, canyon.spawn_velocity)
	player.grow_from(0.1, 2.2)
	camera.snap()
	hud.set_level_name(canyon.level_name)
	_spawn_enemies(canyon)
	if "--autopilot" in OS.get_cmdline_user_args():
		var pilot := Autopilot.new()
		pilot.path = canyon.path
		player.input_provider.queue_free()
		player.input_provider = pilot
		player.add_child(pilot)


func _on_launch_requested() -> void:
	if _transitioning:
		return
	_transitioning = true
	player.message.emit("FIRED FROM THE SMOKESTACK!", Color(1.0, 0.7, 0.3))
	await hud.fade(1.0, 0.6)
	var train := level as TrainLevel
	if train != null:
		train.release_player(player)
	level.queue_free()
	var canyon := CanyonLevel.new()
	canyon.name = "Level"
	level = canyon
	add_child(canyon)
	await get_tree().physics_frame
	player.relaunch(canyon.spawn_transform, canyon.spawn_velocity)
	player.grow_from(0.1, 2.2)
	camera.snap()
	Fx.burst(canyon, canyon.spawn_transform.origin, Color(0.92, 0.92, 0.98), 4.0, 70, 20.0)
	hud.set_level_name(canyon.level_name)
	_spawn_enemies(canyon)
	hud.show_banner("GILDED CANYON", Color(1.0, 0.9, 0.6), 2.8)
	await hud.fade(0.0, 0.9)
	_transitioning = false


func _spawn_enemies(canyon: CanyonLevel) -> void:
	for index in canyon.enemy_spawns.size():
		var spawn := canyon.enemy_spawns[index]
		var enemy := FrisbeeController.new()
		enemy.name = "Raider%d" % (index + 1)
		enemy.display_name = "Raider %d" % (index + 1)
		enemy.team = 1
		enemy.body_color = Color(0.55, 0.25, 0.85) if index % 2 == 0 else Color(0.15, 0.55, 0.9)
		add_child(enemy)
		var brain := enemy.input_provider as FrisbeeBrain
		if brain != null:
			brain.level = canyon
			brain.station = canyon.enemy_stations[index]
		if index % 2 == 1:
			enemy.spell_caster.set_loadout(SpellLibrary.storm_duelist())
		enemy.relaunch(spawn, -spawn.basis.z * 30.0, false)
		enemies.append(enemy)
		enemy.destroyed.connect(_on_enemy_destroyed.bind(spawn))
		enemy.message.connect(_on_enemy_message.bind(enemy))
		enemy.style_hit.connect(_on_style_hit)


func on_melee_telegraph(attacker: FrisbeeController, target: FrisbeeController, duration: float) -> void:
	if attacker != player and target != player:
		return
	_stop_token += 1
	var token := _stop_token
	Engine.time_scale = 0.12
	await get_tree().create_timer(duration, true, false, true).timeout
	if token == _stop_token:
		Engine.time_scale = _base_time_scale


func _on_style_hit(strength: float, _color: Color) -> void:
	if camera != null:
		camera.punch(strength)
	if strength >= 0.3:
		SoundBank.play(self, SoundBank.hit(strength > 0.6), -3.0, randf_range(0.9, 1.1))
	if strength >= 0.4:
		_stop_token += 1
		var token := _stop_token
		Engine.time_scale = 0.05 if strength > 0.7 else 0.2
		hud.impact_frames(strength)
		await get_tree().create_timer(0.05 + 0.08 * strength, true, false, true).timeout
		if token == _stop_token:
			Engine.time_scale = _base_time_scale


func _on_enemy_message(text: String, _color: Color, enemy: FrisbeeController) -> void:
	if text == "DESTROYED":
		hud.show_message("%s DEFEATED" % enemy.display_name.to_upper(), Color(1.0, 0.85, 0.4))


func _on_enemy_destroyed(enemy: FrisbeeController, spawn: Transform3D) -> void:
	await get_tree().create_timer(8.0).timeout
	if is_instance_valid(enemy) and level is CanyonLevel:
		enemy.respawn(spawn, -spawn.basis.z * 30.0)


func _on_player_destroyed(_frisbee: FrisbeeController) -> void:
	hud.show_banner("DEFEATED", Color(1.0, 0.35, 0.3), 2.4)
	await get_tree().create_timer(2.6).timeout
	if not is_instance_valid(player) or level == null:
		return
	if level is TrainLevel:
		var train := level as TrainLevel
		player.respawn(train.spawn_transform, train.spawn_velocity)
		player.relaunch(train.spawn_transform, train.spawn_velocity, false)
	elif level is CanyonLevel:
		var canyon := level as CanyonLevel
		player.respawn(canyon.spawn_transform, canyon.spawn_velocity)
	camera.snap()
