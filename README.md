# Stick Brawl

A browser-based ragdoll fighting game built with HTML5 Canvas, CSS and JavaScript.

## Run locally

From the repository root, start a static web server:

```bash
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

There is no build step, package installation or game-engine dependency. GitHub Pages serves the same static files directly.

## Project layout

- `index.html` — browser page, menus and Canvas element; loads the game scripts in their required order.
- `styles.css` — page layout, menus, HUD shell and responsive styling.
- `src/core/` — configuration, match setup, game loop and animation-frame driver.
- `src/physics/` — active ragdoll, fighter controls and collision solvers.
- `src/ai/` — tactical AI and arena-specific planning.
- `src/combat/` — melee hit detection, damage, blocking, parrying and knockdowns.
- `src/weapons/` — weapon behaviour, rarity, pickups and projectiles.
- `src/arenas/` — arena geometry, hazards and moving environment mechanics.
- `src/audio/` — music and sound effects.
- `src/rendering/` — Canvas rendering, fighter visuals, HUD and effects.
- `assets/` — reserved for project-owned media.
- `docs/` — architecture and development notes.
- `tests/` — manual gameplay smoke-test checklist.

## Script loading

The JavaScript is split into focused files and loaded as ordered, deferred browser scripts. They deliberately share the existing game-wide lexical scope, so the refactor does not require a bundler or change the original system interfaces. **Keep the script order in `index.html` intact** unless you also update and test the dependencies.

## Development

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) and [docs/PROJECT-STRUCTURE.md](docs/PROJECT-STRUCTURE.md).

## Live game

https://artinzahedi123-debug.github.io/stick-brawl/


## Background music

The game uses **Gravel Groove Engine** by WSOS as its low-volume background music.
The track is dedicated to the public domain under **CC0 1.0 Universal**:
https://wsos.app/music/gravel-groove-engine


## Version 32 weapon audio

- **Assault rifle:** uses the supplied Sovetsky Rastov72 clip, restarted for each bullet so holding fire produces repeated automatic-fire audio.
- **Pistol:** uses the supplied MrFriends clip, restarted for each bullet.
- **RPG:** uses the supplied `1218.MP3` clip once for each rocket launch.
- The weapon clips are stored in `assets/audio/` and follow the existing SOUND toggle. The RPG impact/explosion sound remains separate.


## Version 33 weapon audio timing

The rifle and pistol samples have their short leading-silence sections removed so the shot transient starts immediately on each bullet event. The RPG retains the full `1218.MP3` recording for each launch.
