# Frisbee Fight — Godot 4 Vertical Slice

Momentum-flight aerial combat. Open `FrisbeeFight/project.godot` in Godot 4.8 (Standard build) and press **F5**.

## Flow

1. **The Train Heist** — you start coaster-sized inside a huge three-car train. Fly to the engine fire at the front and get fired out of the smokestack (**K** skips the train).
2. You grow to full size and drop into the **Gilded Canyon**, a 7 km winding, descending canyon whose walls are 460 m tall. Each wall is four 5 or 3 stacked tiers: a concave bank that curves up to a lip and a ledge, then the next bank, so there are layers of curves to ride at every height and floating island above to reach with heigh speed and floating walls to target to maintain speed. It also has a river, chained floating islands, steamships, fan-and-jet perimeter walls, thermals, storms and speed rings on the banks. Three AI raiders hunt you.

Launch straight into the canyon with `godot --path FrisbeeFight -- --canyon`. Add `--autopilot` to watch the scripted rider.

## Controls

| Input | Action |
| --- | --- |
| Mouse | Look around and aim (spells fire where the crosshair points) |
| LMB | Fire missile (slot 2) |
right mouse RMB will be changed as the shield mechanic will be removed. The new functionality will be to lock onto a target for missle lock and to activate duel at close range
 RMB (hold) | **Eye shield**: the camera freezes and the mouse steers a floating spherical-arc shield; a red ghost dome shows where it must sit to block an incoming missile. In a duel RMB fires the scattershot instead |
will be removed as it is not a fun defense system| Z / X | Horizontal guard (stops the hammer) / vertical guard (stops the whip); time slows while a swing winds up |
| WASD in a duel | Dodge in that direction (costs a little height, has a cooldown) |
| F1 | Live tuning sliders (speed, steering, boost, wall riding, camera, your weapons, melee, NPCs); Save keeps them between runs |
| Esc | Pause menu (resume, tuning, restart, quit) |
| Note | these are non duel ccontrols 
| W | Thrust toward the mouse direction (mild; climbing below 95 m/s drains the Height Bar, so climb on collected speed) |
| S | Brake |
| A / D | Steer and strafe-glide |
| **Shift** | **Boost** — big acceleration, drains the Height Bar |
| Space | Powered updraft (drains the Height Bar) |
| Ctrl | Heavy dive — more mass, more carried momentum |
will be changed to dodgeing instead of attacks| Q / E | Overhead slam (siphon height) / side whip (steal speed) |
will be changed to just missle at the moment| 1-4 | Spells (AoE, offense, offense, defense) |
| V | Recentre the view |
| Y / H / K / t | Invert mouse Y / help / skip train / restart |

## Systems

- **Speed** (`flight_dynamics.gd`): glider model that trims angle of attack to hold constant load, G-limited lift, command-based pitch, anisotropic drag, variable mass. Dives reach 130-150 m/s, boost passes 300 m/s.
- **Riding** (`frisbee_controller.gd`): hug a curved wall and the disc hover-rides it losslessly, gains speed along the surface, and builds a spin charge. Charge drives the disc spin rate, an aura, spark volume and the pitch of a synthesised grind whine. Leaving a convex lip launches you.
- **Canyon** (`canyon_path.gd`, `canyon_level.gd`): a path with curvature, descent and banking, extruded with a half-pipe cross-section into a ribbon mesh and trimesh collider. Everything else is placed along the path.
- **Duel**: This will be changed as instructed in the promped given to Codex. Depricated: any enemy within about 70 disc diameters (about 180 m) pulls both discs into a slow-motion **tornado arena** that cuts off the outside world. The discs circle a fixed ring (radius 15 m) at heights set by their health, bottoms facing, linked by a glowing sphere until something is fired. The mouse picks a 360 degree fire direction; the missile arcs along a bow on that circle. **Dodge with WASD**: missiles and bullets only hit if you are still near your ring position when they land, so a dodge timed about 0.3 s before impact makes them miss. RMB fires a **scattershot** (bullet-hell fan) along the surface of the link sphere. Q/E hammer and whip always reach in a duel (hammer 36 m, whip 32 m); guard with Z/X. Holding Shift breaks out. The other raiders are pushed away.
- **Speed**: capped at 190 m/s. W is a mild thrust; climbing with it below 95 m/s drains the Height Bar like boost, so go up on speed collected from wall riding, dives and hits.
- **Camera**: close chase camera with a lens that widens the picture toward the bottom of the screen.
- **Balance**: banked, slipping, stunned or riding discs are off balance. Off-balance shots spread more and recoil pushes you around.
- **Style**: heavy hits trigger hit-stop, an inverted black-and-white impact frame with burst lines, camera punch and a synthesised thud. Speed streaks, FOV and camera lean scale with speed.
- **Height Bar**: top half stamina, bottom half health. Boost, Space and spells spend stamina first, then health. Falling to the ground or about to crash fires an automatic reserve recovery with updraft effects.
- **Spells and fire**: will change the weapons system later but jsut now focus on duels and missle and dodges. OLD idea: Bad Weather and God Rays counter each other, seeker missile, scattershot, tracer burst, ember lance, slipstream guard and aegis barrier. Fire creates updrafts and siphons height.

## Assets
I want to change  this so that only some assets are now generated procedurally at runtime,I want the Starting Train to be highquality and pre-made, rather than procedurally generated.
 terrain colours and rock texture from noise, shaders for sky, water, wind and clouds, and all audio from synthesis (`scripts/core/sound_bank.gd`). 

## Tests and tools

```text
godot --headless --path FrisbeeFight --editor --quit
godot --headless --path FrisbeeFight --script res://tests/test_systems.gd
godot --headless --path FrisbeeFight --script res://tests/bench_feel.gd
godot --headless --path FrisbeeFight --script res://tests/bench_canyon.gd
```

`bench_feel` prints dive, boost, strafe and pull-up numbers. `bench_canyon` flies the canyon with an autopilot and reports peak speed and riding percentage. Run the first command once after adding scripts so Godot registers new class names.
