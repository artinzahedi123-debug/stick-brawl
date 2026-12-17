# AGENTS.md — Stick Brawl working rules

This file is the working agreement for any coding agent, including Codex, that edits this repository. Read it before changing anything. When in doubt, preserve the project and ask the owner.

## 1. Permission comes first

The owner must remain in control of the project. Do not make unrequested changes.

- Only implement the work the owner explicitly requested. A request to fix one mechanic is not permission to redesign nearby mechanics, rebalance unrelated weapons, change the UI, or refactor other systems.
- Do not add features, remove features, change controls, alter game balance, change physics values, replace assets, rename files, or restructure the project unless the owner has asked for that work.
- Do not overwrite, delete, move, rename, or mass-replace existing files unless that exact operation is necessary for the explicitly requested task.
- Do not make speculative "cleanup", stylistic, performance, or quality-of-life changes alongside a requested fix. List a useful extra idea separately and wait for permission.
- If a request is ambiguous in a way that could materially change the result, ask one focused question before taking that step. Do not use ambiguity as a reason to stall when the requested scope is clear.
- The request to edit a specific file or feature authorizes the necessary, narrowly scoped edits to complete that request. It does not authorize unrelated work.
- Never claim a change was made, tested, committed, pushed, or deployed unless that action actually succeeded. Report what was changed and what was not verified.

### Git and deployment permissions

- Inspect `git status`, the current branch and recent history before editing. Fetch/pull the latest intended base before starting when network access is available.
- Never discard the owner's uncommitted work. Do not run destructive commands such as `git reset --hard`, `git clean -fd`, force-push, history rewriting, or broad checkout/restore commands unless the owner explicitly authorizes that exact operation after being told what it will discard.
- Do not push to `main`, force-push, merge, create a release, or deploy to GitHub Pages unless the owner explicitly authorizes the relevant publish action. Editing files locally and publishing them are separate actions.
- Prefer a focused branch and a small, reviewable diff for substantial changes. Do not bundle unrelated work into one commit.
- Before committing, inspect the diff and confirm it contains only the authorized scope. Use a clear commit message.
- After a push, verify the remote branch head and the changed file paths. Do not say GitHub Pages has updated unless deployment has been confirmed.

## 2. Project identity and design intent

- The game is **Stick Brawl**, an original browser-based, physics-driven stick-figure arena brawler.
- Its gameplay inspiration is **Stick Fight: The Game**: fast, chaotic, readable stick-figure combat, weapons, hazards and arena-driven fights. This is an inspiration reference, not permission to copy its code, artwork, branding, sounds or other proprietary assets.
- Preserve Stick Brawl's own systems, content, visual identity and established decisions. Do not turn it into a different genre or a generic platform fighter.
- See `GAME_DESIGN.md` for the fuller design brief, mechanics and owner requirements.

## 3. Non-negotiable physics and presentation principles

- Fighters are active, physics-driven ragdolls. Their joints are simulated and connected by constraints, while muscle-like springs drive them toward controllable poses.
- Do not replace the active ragdoll with fixed animations, a sprite-based character, or a rigid character controller.
- Preserve physical reactions: momentum, collisions, recoil, impacts, knockdowns, recovery, and interaction with terrain and hazards.
- The intended look is clean, simple and readable: a simple head and torso with smooth stick-like limbs. The character should not look like a detailed anatomical human. The visual design target has no prominent visible neck; this does not mean deleting the neck node from the physics skeleton.
- Visual effects should communicate hits and hazards without obscuring the fighters or making the game difficult to read.

## 4. Architecture: preserve the existing system

Stick Brawl is a static HTML5 Canvas game using HTML, CSS and classic browser JavaScript. It has no required build step, package installation or game-engine dependency.

Main areas:

- `index.html`: page, menus, Canvas and ordered script loading.
- `styles.css`: page, menus, HUD shell and responsive styling.
- `src/core/`: shared configuration, match setup, game loop and startup.
- `src/physics/`: active ragdoll, fighter controls and collision solving.
- `src/ai/`: tactical decisions and arena-aware planning.
- `src/combat/`: hit detection, damage, guard, parry and knockdown logic.
- `src/weapons/`: weapon behaviour, recoil, pickups and projectiles.
- `src/arenas/`: arena geometry, hazards and moving environment mechanics.
- `src/audio/`: audio playback, music and sound effects.
- `src/rendering/`: Canvas drawing, fighter visuals, HUD and effects.
- `assets/`: media used by the game.
- `docs/` and `tests/`: development documentation and manual acceptance checklists.

### JavaScript loading rules

- The game uses ordered classic scripts with `defer`, not ES modules. The scripts intentionally share a game-wide lexical scope.
- **Do not casually reorder script tags in `index.html`.** Functions and state are shared between files and load order matters.
- Do not introduce duplicate top-level `let` or `const` declarations across scripts.
- Do not migrate to modules, a bundler, a framework or a game engine without explicit owner approval.
- Keep changes in the file that owns the affected system. Avoid unrelated cross-system rewrites.

## 5. Gameplay invariants to protect

Unless the owner explicitly requests a change, preserve:

- 1 Player mode: human player versus an adaptive AI opponent.
- 2 Players mode: local, same-keyboard head-to-head.
- Classic mode: four-way free-for-all, one human against three AI fighters; the current menu describes first to 11.
- The six existing arenas and their distinct layouts/hazards.
- The weapon catalogue, rarity/drop system and current weapon behaviour.
- The world/physics simulation, fixed-step update and active-ragdoll architecture.
- Existing controls and the distinction between grounded and airborne movement.
- The weapon pickup limit and cooldown.
- The existing SOUND toggle, background music behaviour and non-weapon sound effects.
- The current GitHub Pages static-site deployment structure.

The owner has explicitly said they do **not** want online multiplayer added as an assumed feature. Local 2-player mode is intentional. Do not add network multiplayer without a direct request.

## 6. Audio asset fidelity is important

The owner supplied original MP3 recordings for the three firearms/launcher. The required source files and in-game paths are:

| Weapon | Source file | Repository path |
|---|---|---|
| Assault rifle | `sovetsky-rastov72-assault-rifle.mp3` | `assets/audio/sovetsky-rastov72-assault-rifle.mp3` |
| Pistol | `mrfriends-pistol.mp3` | `assets/audio/mrfriends-pistol.mp3` |
| RPG launch | `1218-rpg-launch.mp3` | `assets/audio/1218-rpg-launch.mp3` |

Owner requirements:

- Use the original recordings, not lower-quality derivatives.
- Do not re-encode, trim, normalize, compress, denoise, time-stretch or otherwise process these originals unless the owner explicitly requests it.
- Keep each weapon event connected to the correct clip: each rifle bullet, each pistol shot and one RPG launch clip per rocket launched.
- Holding automatic fire must produce the intended repeated/continuous rifle-fire sound at the existing firing cadence.
- The RPG launch sound and RPG impact/explosion sound are separate. Do not replace the impact effect with the launch recording.
- Preserve the existing SOUND toggle and leave unrelated music, melee sounds and other sound effects alone.
- A volume multiplier in code is playback gain, not permission to alter the source audio. Do not change the current volume settings unless asked.

**Important correction to an older note:** the README's Version 33 note says the rifle and pistol samples had their leading silence removed. The owner's later explicit requirement is to restore/use the untouched original source files at their original quality. That newer instruction supersedes the earlier trimming choice. Do not treat trimming as the desired final state.

## 7. Movement and combat design principles

- Movement should feel physical and expressive, not like a conventional rigid platform-game controller.
- Preserve responsive running, jumping, double-jumping, dashing, wall-bouncing and airborne fast-fall behaviour.
- Punches and kicks are committed physical actions: the attack should drive the fighter's body forward, not just play a limb animation.
- Preserve follow-through and momentum carry, with sensible limits and recovery.
- Airborne punches can help maintain travel; repeated air-jab boosts should remain controlled rather than becoming unlimited acceleration.
- Guard and parry are distinct: guarding reduces/blocks incoming attacks, while a correctly timed parry can reverse or interrupt an attack.
- Hits, recoil and environmental impacts should cause readable physical reactions. Knockdown and get-up recovery are part of the fight.
- Do not tune values by guesswork. Change one related group at a time and compare the result in the same arena/mode when practical.

## 8. Weapons and arena safety

- The weapon pickup system currently caps the map at four weapon pickups and applies a three-second pickup cooldown. Preserve those rules unless asked.
- Weapon changes must account for damage, fire/swing cadence, range, recoil, ammunition, knockback, rarity and interactions with AI and arena hazards.
- AI must account for projectile danger and arena-specific hazards. Do not make AI blindly run through laser paths, crusher zones or other hazards.
- Preserve safe-zone and shelter logic in arenas where it exists.
- Avoid changes that let players or AI get trapped in repeated wall-jump, dash or movement loops.

## 9. Required development and verification workflow

For each authorized code change:

1. Read this file and the relevant sections of `GAME_DESIGN.md`.
2. Inspect the current code and identify the owning file(s). Check the current branch, recent commits and working tree.
3. Make the smallest complete change that satisfies the request. Do not modify neighbouring systems just because they could be improved.
4. Run `node --check` on every changed JavaScript file.
5. Run the game from a local static server, for example `python -m http.server 8000`, and test the affected feature in a browser when possible.
6. Run the relevant manual checks in `tests/`. At minimum, watch for regressions in the three game modes, all six arenas and all weapons when the change could affect them.
7. Inspect the final diff. Confirm there are no accidental edits, deleted assets, debug leftovers or unrequested changes.
8. Report exactly what was changed, what tests were run, what passed/failed and what remains unverified.

For documentation-only changes, do not change the in-game version label. For a user-authorized gameplay release, update the version only when that is part of the requested project workflow.

## 10. How to handle uncertainty

- Treat the live source code as authoritative for what is currently implemented.
- Treat direct owner instructions as authoritative for desired future behaviour.
- Treat `GAME_DESIGN.md` as the accumulated design brief, but distinguish a design requirement from a feature verified in code.
- Existing README notes, old commits and old test checklists can become stale. When they conflict with a newer explicit owner instruction, follow the newer instruction and flag the documentation that needs updating rather than silently assuming.
- Never invent a mechanic, test result, file, asset, balance value or completed implementation.
- If an item in the design brief is not present in current code, describe it as requested/planned rather than implemented.
