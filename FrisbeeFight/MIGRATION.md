# Frisbee Fight - Migration and Handoff

## Current State

The project is an executable Godot 4.8 vertical slice, nested inside the larger Nuxt repository and not connected to the Nuxt application.

Verified baseline:

- The project imports and runs with Godot 4.8 Standard.
- `127` system checks pass in the headless test suite.
- A rendered canyon frame was produced with the autopilot.
- The train, canyon, flight, spells, duels, melee, wall riding, HUD, tuning panel, and pause menu exist.
- All scenery, particles, terrain, textures, and synthesized sounds are generated at runtime. No external art or audio assets are currently required.

The project is playable as a prototype, but it is not feature complete and should not be described as polished or visually final.

## Project Goal

Frisbee Fight is a momentum-first aerial combat game inspired by EXO One and the visual style of Last Exile. The player flies a responsive physical disc through a vertical steam-punk canyon, builds speed by diving and grinding, fights other discs, and enters close-range duel arenas.

The intended feel is speed, weight, strafing, wall curves, momentum conversion, readable combat, and dramatic anime-style impact.

## Architecture

### Entry and Game Flow

- `project.godot` configures the Godot application and main scene.
- `scenes/main.tscn` starts `scripts/core/game_flow.gd`.
- `GameFlow` owns the player, active level, HUD, enemies, tuning panel, pause menu, loadouts, and duel transitions.
- It starts in `TrainLevel`, or starts `CanyonLevel` when launched with `--canyon`.
- `Esc` opens the pause menu. `F1` opens live tuning.

### Flight

- `flight/frisbee_controller.gd` is the central `CharacterBody3D` controller.
- `flight/flight_dynamics.gd` is the aerodynamic/momentum model.
- `flight/flight_input.gd` is the normalized input shape.
- `flight/player_input.gd` reads keyboard and mouse input.
- `flight/input_provider.gd` defines the input provider contract.
- `flight/frisbee_brain.gd` controls NPC flight behavior.
- `flight/autopilot.gd` provides scripted bench and demo behavior.
- `flight/chase_camera.gd` owns mouse look, chase position, lens feel, FOV, and shake.

Flight combines gliding, lift trim, drag, heavy diving, W thrust, strafing, braking, wall riding, boosts, recovery, and external environmental forces.

### Resources

- `flight/height_resource.gd` models the Height Bar.
- The top portion is stamina and the bottom portion is health.
- The bar regenerates while descending or gliding and is spent by powered rise and old climbing actions.
- Low altitude or ground impacts trigger reserve recovery.

The latest boost redesign adds a separate resource:

- `boost_energy` is the Shift boost bar.
- `boost_gain_ride`, `boost_gain_hit`, and `boost_gain_kill` control earned boost.
- Boost no longer spends the Height Bar.
- `momentum` represents the player's available W thrust top speed.
- Grinding restores momentum and boost.
- Without grinding, momentum drops toward a 30% threshold and warns the player.
- Hits and kills restore momentum as well.

NPCs do not currently use the separate boost resource.

### Combat

- `combat/spell_definition.gd` defines spell data.
- `combat/spell_library.gd` supplies loadouts.
- `combat/spell_caster.gd` handles cooldowns, costs, casting, and spell selection.
- `combat/spell_projectile.gd` handles regular missiles and projectiles.
- `combat/spell_zone.gd` handles area effects.
- `combat/duel_arena.gd`, `duel_missile.gd`, and `duel_bullet.gd` implement the close-range arena and bullet hell.
- `combat/melee_combat.gd` and `combat/melee_visual.gd` implement hammer and whip attacks.
- `combat/melee_fx.gd` implements impact and block style effects.

The duel is simplified into a fixed ring with health-based disc height, slow motion, dodge movement, arc scatter, missiles, hammer/whip attacks, and Z/X guard choices.

### Defense

The eye-shield implementation exists in `flight/eye_shield.gd`, but it is scheduled to be replaced. The README explicitly records that right mouse will no longer open the eye shield; it will become target lock and close-range duel activation.

The old shield system should be removed or isolated before implementing the replacement so its input and threat code do not create conflicting behavior.

### World

- `world/train_level.gd` creates the coaster-sized three-car introductory stage.
- `world/canyon_level.gd` creates the Gilded Canyon.
- `world/canyon_path.gd` defines the curved canyon path.
- `world/anime_environment.gd` builds the wider Last Exile-inspired presentation.
- `world/island_builder.gd` creates chained floating islands.
- `world/steamship.gd` creates flying ships.
- `world/fan_wall.gd` creates propulsive perimeter walls.
- `world/updraft_column.gd` and `world/force_volume.gd` create thermal and environmental forces.
- `world/boost_ring.gd` creates speed rings.
- `world/sky_current.gd` creates sky currents.

The world is mostly runtime-generated, with no external asset dependency.

### Presentation

- `ui/height_bar.gd` expands on damage and shows reserve/health zones.
- `ui/hud_overlay.gd` draws the crosshair, threats, enemy indicators, duel prompts, speed, boost, momentum, and spell bar.
- `ui/game_hud.gd` owns camera lens/post-processing, messages, help, banners, and impact frames.
- `ui/tuning_panel.gd` provides live sliders.
- `ui/pause_menu.gd` provides pause/resume/restart/quit.
- `shaders/` contains sky, cloud, wind, water, impact, lens, and tornado effects.
- `core/sound_bank.gd` synthesizes audio.
- `core/fx.gd` and `core/build.gd` provide common effects and runtime mesh helpers.

## Controls

Primary controls:

- Mouse: look and aim.
- Left mouse: missile.
- Right mouse: currently eye shield in normal flight and scatter shot in duels. This is temporary and scheduled for redesign.
- W: thrust toward the mouse aim.
- S: brake.
- A/D: steer and strafe.
- Shift: boost using the separate boost bar.
- Space: powered rise.
- Ctrl: heavy dive.
- Q: hammer/overhead slam.
- E: side whip.
- Z: horizontal guard.
- X: vertical guard.
- WASD in duels: dodge.
- F1: tuning sliders.
- Tab: swap loadout.
- Esc: pause menu.
- V: recenter camera.

## Tuning System

`scripts/core/tuning.gd` contains the central tuning table and applies values live. It currently organizes values into ordered groups:

1. Player speed
2. Steering
3. Boost and climb
4. Wall riding
5. Camera and mouse
6. Your missile
7. Your scattershot
8. Duel, dodge, and melee
9. NPC movement
10. NPC weapons and reactions

The tuning panel reads saved values from `user://tuning.cfg`. The test suite disables saved tuning with `Tuning.skip_saved = true` and resets every value.

## Tests and Benchmarks

Run after adding scripts:

```text
godot --headless --path FrisbeeFight --editor --quit
```

Run the system suite:

```text
godot --headless --path FrisbeeFight --script res://tests/test_systems.gd
```

Other tests:

```text
godot --headless --path FrisbeeFight --script res://tests/bench_feel.gd
godot --headless --path FrisbeeFight --script res://tests/bench_canyon.gd
godot --headless --path FrisbeeFight --script res://tests/shot_demo.gd
```

There is no external test dependency. Use one headless import before new scripts to register Godot global classes.

## Known Documentation Drift

The README contains an old boost description and an old right-mouse eye-shield description. It should be updated to match the current implementation and pending redesign.

Current implementation mismatch:

- Shift boost now drains `boost_energy`, not the Height Bar.
- W top speed now fades as separate `momentum`.
- The old eye shield is still implemented, but right mouse is intended to become lock-on/duel activation.
- The README still says W/climb drains Height Bar and boost passes 300 m/s.
- The README still says RMB eye shield.
- Several older tuning and speed descriptions need to be made consistent with the new resources.

## Intended Next Step: Replace the Eye Shield

Remove the eye-shield mechanic and change right mouse to target lock:

1. Remove or disable `EyeShield` threat scanning and RMB hold behavior.
2. Find the nearest enemy ahead of or close to the player's aim.
3. Establish a right-mouse lock-on target at usable lock range.
4. Add clear lock-on states: acquiring, locked, lost, and out of range.
5. Use right mouse held to retain lock; mouse movement no longer moves a shield.
6. In the duel range, lock-on should activate or confirm the duel rather than firing the shield.
7. Keep missile firing on left mouse or the existing missile slot.
8. Move scatter shot to a clear duel-only control instead of an old RMB scatter default.
9. Remove red shield threat markers from the HUD and replace them with lock arcs, range indication, and target bracket states.

This is the highest-priority migration because it directly conflicts with existing input and HUD code.

## Next Playtest Priorities

The next testing pass should validate only major feel categories:

1. Does W top speed begin to decrease too quickly or too slowly?
2. Does 30 seconds feel like an achievable rhythm rather than a penalty timer?
3. Is the warning at 30% readable and urgent without being annoying?
4. Is the 130 m/s full W top speed enough in the canyon?
5. Can the player reliably earn boost by grinding once every 30 seconds?
6. Does boost feel like a separate resource or just a resettable speed buff?
7. Does boost bar gain from hits and kills feel meaningful?
8. Does the new right-mouse lock-on feel obvious and predictable?
9. Are wall curves readable enough to motivate repeated grinding?
10. Does the HUD remain readable with the two resource bars and duel alerts?

## Remaining Product Work

- Tune human feel rather than adding more mechanics.
- Replace the eye shield and redesign right mouse.
- Fix or strengthen missile lock behavior.
- Improve target, lock, duel, missile, and threat readability.
- Improve AI variety and combat spacing.
- Add procedural enemy encounter and reward rules.
- Add a full first-level train-to-canyon transition test.
- Improve canyon visual quality and remove accidental color banding.
- Add stronger wind/audio feedback around high-speed grinding.
- Add title screen and save-system design if the project becomes a full game.
- Replace generated placeholder assets with licensed or hand-authored assets only after feel is locked.
- Expose all important tuning values for player-facing settings only after developer tuning is complete.

## Migration Caution

Before changing architecture, preserve these working layers:

- Keep `FlightInput` as the bridge between keyboard/mouse and flight physics.
- Keep `FrisbeeController` responsible for body state, resources, and event effects.
- Keep `FlightDynamics` as a reusable velocity-and-attitude model.
- Keep the tuning table as the source of developer parameter names.
- Keep test bodies and enemies as `FrisbeeController` instances.
- Do not couple lock-on directly to `EyeShield`; implement a separate target/lock component.
- Do not change boost and momentum defaults until human playtest data exists.
- Use the existing test suite after every control or resource migration.
