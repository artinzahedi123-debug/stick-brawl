# Source code

The game source is now organised into focused browser JavaScript files:

- `core/` — configuration, match setup, round logic and frame driver.
- `physics/` — active ragdoll, fighter movement and collision solving.
- `ai/` — tactical AI and specialised arena planners.
- `combat/` — hit detection, damage and knockdowns.
- `weapons/` — weapons, pickups, projectiles and status effects.
- `arenas/` — map geometry and environmental mechanics.
- `audio/` — music and sound effects.
- `rendering/` — Canvas drawing, HUD and visual effects.

The game still runs directly in the browser. The files are loaded in order by deferred classic script tags in the root `index.html`. This deliberately preserves the original shared state and function interfaces while making each subsystem easier to locate and maintain.

Keep the load order in `index.html` in sync with the dependency order. See [../docs/DEVELOPMENT.md](../docs/DEVELOPMENT.md) before changing the runtime structure.
