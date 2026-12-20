# Disc Raider multiplayer

## Arenas and flight pickups

Select an arena before hosting or starting offline practice. The host sets the arena for everyone, including subsequent Elimination rounds. Use matching builds on all devices.

- Gilded Canyon has branching river channels, sandstone shelves and four grindable frigates.
- Frostfang Pass has a snowy central peak, forested valleys and downdrafts along the rim.
- Floating City uses the campaign's daylight streets, towers and bridges.
- City After Dark uses Gothic districts with a moonlit skyline and zeppelin searchlights. The lights do not summon enemies in PvP.

Green updrafts launch the disc and restore lift, including during a stall. Blue Angel Wings pickups grant 3.6 seconds of aim-directed flight. Each pilot has independent pickup cooldowns of 5 seconds for updrafts and 24 seconds for wings. A pickup returns when its cooldown ends.

## No-server Wi-Fi / peer-to-peer

Open the rebuilt Play.html on each device. Select Multiplayer, then Host Wi-Fi / P2P on the host and Join Wi-Fi / P2P on the guest.

1. The host selects Add Wi-Fi peer and sends the offer text to the guest.
2. The guest pastes it into Host offer, selects Create answer, and sends the answer text back.
3. The host pastes the answer and selects Connect. Repeat for each guest.
4. Everyone selects Ready. The host selects Start match.

The host browser runs the authoritative simulation. Keep its tab open and preferably in the foreground. Use the same Wi-Fi/LAN with client isolation disabled. Offers and answers are long, one-use connection descriptions. Exchange them through a trusted channel. This mode has no automatic discovery or short room codes. Internet connections across different networks may require signaling and TURN infrastructure that direct mode does not provide.

Choose primary and backup weapons before spawning. Both slots cycle independently and swap if you choose the same weapon. Escape lets you set your next spawn loadout. Every pilot also carries two slower locking rockets and can call bombing runs. After controller input, mouse motion is ignored until you click or press a key.

For solo practice select Solo test (offline) and choose 1–7 opponents.

## Optional Node server

```sh
npm install
npm run build
npm run multiplayer
```

Open http://localhost:8080/Play.html in two browser windows. Select Multiplayer, host a lobby, join by code or invite, mark both pilots ready and start. Single-player remains available from the main menu and the rebuilt Play.html can be opened offline.

For LAN play, bind to the network interface with `HOST=0.0.0.0` and open the host's LAN IP and port 8080 on each device. In PowerShell run `$env:HOST='0.0.0.0'; npm run multiplayer`. The host firewall must allow incoming connections. Set PORT to change the port.

Solo practice and direct Wi-Fi play do not require Node. The optional WebSocket service supports short room codes and invite links. WebRTC connects browsers directly using manually exchanged connection descriptions.

## Controls

WASD moves, mouse aims, Space lifts, C dives, Shift boosts, Q/E dodges, F switches weapons, left click fires, and right click holds missile locks and releases them. Hold and release fire to charge the lance. Hold B to preview a bombing run, release to call it, and X to cancel. Xbox controls use the sticks, A for lift, left stick click for boost, shoulders for dodge, triggers for firing and locking, X for dive, Y for weapon switching, and D-pad up for a bombing run. B cancels the call. Escape opens flight settings while the match continues with neutral input.

## Hosting

Run the Node service on a persistent host behind an HTTPS reverse proxy. Forward WebSocket upgrades on /pvp to the service. A static Nuxt host alone cannot run the authoritative simulation. Set DISC_RAIDER_PUBLIC_URL to the full public game page URL, including any deployment base path, for copied invites. Set DISC_RAIDER_ORIGINS to a comma-separated list of permitted cross-origin game origins. Same-host origins are allowed by default. Set DISC_RAIDER_ALLOW_FILE=0 to reject file origins in production. When the game is hosted separately, enter the public WSS endpoint in the multiplayer screen or set globalThis.DISC_RAIDER_WS before the game module loads.

The service stores rooms in memory. Restarting it closes rooms. It serves the standalone game at / and /Play.html. Copy the rebuilt Play.html to the Nuxt public/games/disc-raider/Play.html location for the existing embed, and configure its WebSocket endpoint to the persistent service. No public deployment is performed by the build.

## Checks

```sh
node pvp/smoke.mjs
node pvp/stress.mjs
node pvp/browser-test.mjs
node pvp/peer-test.mjs
node controller-browser-test.mjs
node city-test.mjs
```

Browser tests require Playwright and Microsoft Edge. The stress test uses eight sockets and simulated input delays with jitter. /metrics reports simulation tick timings and overruns. The stress test does not emulate full bidirectional network latency.

## Implementation and verification limits

Campaign and multiplayer both run Flight.step, rideSlope and wallContact. The arena supplies terrain and wind and pins stock flight settings for every peer. Client prediction and acknowledged snapshot deltas are implemented. The host delay is an approximation based on measured socket RTT. Full historical hitbox rewind, complete controller UI verification, and exhaustive end-to-end match, reconnect and fairness tests remain open. The bombing run has a marked target area and server-simulated bombs, with limited aircraft presentation. Treat public competitive balance as provisional.
