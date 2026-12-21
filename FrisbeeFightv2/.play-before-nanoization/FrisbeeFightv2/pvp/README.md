# Multiplayer

Install dependencies with `npm install`, then run `npm run build` and `node pvp/server.js`. Open `http://localhost:8080/Play.html` in two browser windows. Select Multiplayer, host a room, join with its code, mark both pilots ready and start.

For LAN play, use the host machine's LAN address and port 8080. Allow the port through the host firewall as appropriate. Set `PORT` to change the listening port. The game can also be played offline through Play.html.

Run `node pvp/smoke.mjs` for the server smoke check. The server keeps rooms in memory and loses them on restart.

For public hosting, run the Node service behind a persistent HTTPS reverse proxy and forward WebSocket upgrades on /pvp. A static Nuxt deployment alone cannot host the socket service. If the game is hosted separately, enter its public WSS endpoint in the multiplayer screen. The game page and its invite URL must be reachable by all players. Configure `globalThis.DISC_RAIDER_WS` before the game module to set a default endpoint.

The initial controls use WASD for movement, mouse for aim, Space for lift, Shift for boost, Q/E for dodge, left click for fire and B for a bombing call.
