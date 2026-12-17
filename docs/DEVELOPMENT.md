# Development notes

## Current architecture

Stick Brawl is a static HTML5 Canvas browser game. The page and styling live in `index.html` and `styles.css`; JavaScript is split into focused files under `src/`.

The code is organised by responsibility:

- Core: tuning, shared game state, menus, rounds and the frame driver.
- Physics: active ragdoll integration, fighter control and collision solving.
- AI: tactical decisions, target selection and arena-specific planners.
- Combat: hit detection, damage, blocking, parrying and knockdowns.
- Weapons: weapon use, rarity, pickups and projectile behaviour.
- Arenas: terrain, hazards, moving crates and map-specific simulation.
- Audio and rendering: sound, Canvas drawing, HUD and visual effects.

## Script loading and shared state

The game currently uses ordered classic browser scripts with `defer`, rather than ES modules. This is intentional for this migration: the original game was written inside one shared closure, with many systems referring directly to the same state and helper functions. Keeping the scripts in a single global lexical environment preserves those relationships without rewriting the game logic.

Keep the script order in `index.html` unchanged unless dependencies are reviewed. Do not add another top-level `let` or `const` with a name already declared by another script.

## Safe update workflow

1. Pull the latest `main` branch before editing.
2. Identify the owning system and edit its file under `src/`.
3. Avoid changing unrelated mechanics in the same update.
4. Run `node --check` on the changed JavaScript files.
5. Serve the repository locally and test the affected mechanic in a browser.
6. Smoke-test other modes, arenas and weapons for regressions.
7. Commit only after the checks have passed.

## Running locally

Because the game loads separate JavaScript and CSS files, use a local static web server from the repository root:

```bash
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000). No build tool or package installation is needed.

## GitHub Pages

Keep the root `index.html` in place. GitHub Pages serves the page, stylesheet and source files as static assets.
