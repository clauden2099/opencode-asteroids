# AGENTS.md

## Project
- Static browser game (Asteroids clone): plain HTML5 Canvas + one JS file, no package manager, bundler, or dependencies.
- Run locally by opening `index.html` in a browser, or serve the folder statically (README example: `npx serve .`).
- No build, lint, test, or CI commands/config exist. Verify changes by running the game in a browser.

## Architecture
- `index.html`: 800x600 `<canvas id="canvas">` and loads `game.js`.
- `game.js` contains all game logic/state (single global script, no modules):
  - Globals: `ship`, `bullets`, `asteroids`, `particles`, `powerUps`, `shootingStars`, `score`, `lives`, `level`, `state` (`'playing' | 'dead' | 'gameover'`), `deadTimer`, `shootingStarTimer`.
  - Loop: `requestAnimationFrame(loop)` -> `update(dt)` then `draw()` (`dt` in seconds, clamped to `0.05`).
  - Entities/helpers: `Bullet`, `Asteroid`, `Ship`, `Particle`, `PowerUp`, `ShootingStar`, `spawnAsteroids()`, `initGame()`, `nextLevel()`, `explode()`, `killShip()`.
  - Input: `keys`/`justPressed`; `pressed(code)` is one-shot. `Space` shoots/restarts. Movement: arrows or `WASD` (`W` thrust, `A/D` rotate, `S` brake).
- Core gameplay rules (from code): toroidal wrap (`wrap()`), 3 lives, 3s respawn invincibility, asteroids split `3 -> 2 -> 1` via `RADII/SPEEDS/POINTS` tables (index 0 unused), level clears when no asteroids remain (`spawnAsteroids(3 + level)`). `ShootingStar` spawns on a timer, moves fast, has TTL, gives 150 points, does not split, and damages ship on contact.

## Conventions / gotchas
- Keep changes dependency-free and vanilla (Canvas + browser JS). Match existing style: classes + top-level functions, English identifiers, some Spanish UI/comments.
- Gameplay constants are hardcoded in `game.js` (`W/H`, speeds, radii, cooldowns, spawn counts); update related draw/collision/input assumptions together.
- `README.md` mentions power-ups / a "shooting star" asteroid; `game.js` now implements a `speed` power-up (`VEL`, 15% spawn on asteroid destroy, 2x thrust for 5s) but no "shooting star" asteroid type. Keep README/code claims aligned when adding features.
