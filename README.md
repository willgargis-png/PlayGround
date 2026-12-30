# Rotor City — Urban Flight Test Range

A browser-based 3D flight and crash sandbox. Take a modeled utility helicopter or turboprop trainer over a procedural metro district with roads, buildings, moving traffic, pedestrians, a runway and a rooftop helipad. Aircraft flight response, airframe integrity, impacts, debris and smoke are simulated in real time.

## Play

Serve this folder over HTTP and open `index.html` in a modern browser. Three.js is loaded from jsDelivr, so an internet connection is needed on first load.

## Controls

- **W / S** — pitch and move forward/back (helicopter); pitch (plane)
- **A / D** — yaw (helicopter); bank and turn (plane)
- **Space** — increase helicopter collective / climb
- **Shift / Ctrl** — increase/decrease engine throttle (plane) or collective (helicopter)
- **R** — recover/reset the selected aircraft
- **1 / 2** — select helicopter / trainer plane
- **Mouse drag / wheel** — orbit and zoom the chase camera
- **Test impact** — stress the airframe and observe the crash response

The game is self-contained in `index.html` and `game.js`; it does not require a build step.
